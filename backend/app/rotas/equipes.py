"""Equipes, membros (álbum de figurinhas) e gestão de elenco pelo Comitê."""

from __future__ import annotations

from datetime import datetime, timezone

from flask import Blueprint, Response, jsonify, request
from pymongo.errors import DuplicateKeyError

from ..db import get_db, novo_id
from ..erros import ErroAPI
from ..fotos import processar_data_url
from ..regras import MODALIDADES, MSG_DUPLICADO_MODALIDADE, RE_MATRICULA, Perfis, Status, limpar_nome, nome_equipe_por_semestre
from ..seguranca import corpo_json, eh_comite, exigir_login, exigir_perfil, usuario_atual
from ..servicos import conta_do_membro, equipe_publica, listar_equipes, membro_publico, membros_da_conta

bp = Blueprint("equipes", __name__)

SO_COMITE_LIDER = "Somente o Comitê das Engenharias pode trocar o líder de uma equipe."
SO_COMITE_REMOVER = "Somente o Comitê das Engenharias pode remover membros de uma equipe."
RA_VINCULADO = "Este RA já está ligado a uma conta do site. Para trocá-lo, procure o Comitê das Engenharias."
SO_COMITE_EXCLUIR = "Somente o Comitê das Engenharias pode excluir uma equipe."


def _agora():
    return datetime.now(timezone.utc).replace(tzinfo=None)


def _equipe(equipe_id: str) -> dict:
    e = get_db().equipes.find_one({"_id": equipe_id})
    if not e:
        raise ErroAPI("Equipe não encontrada.", 404)
    return e


def _pode_gerenciar(u: dict, equipe: dict) -> bool:
    return eh_comite(u) or equipe["liderId"] == u["_id"]


def _conflito(matricula: str, equipe: dict) -> dict | None:
    """Equipe DIFERENTE da mesma modalidade onde a matrícula já está, ou None."""
    m = get_db().membros.find_one({"matricula": matricula, "modalidade": equipe["modalidade"], "equipeId": {"$ne": equipe["_id"]}})
    return get_db().equipes.find_one({"_id": m["equipeId"]}) if m else None


def _nome_e_matricula(d: dict) -> tuple[str, str]:
    nome = limpar_nome(d.get("nome"))
    matricula = str(d.get("matricula") or "").strip()
    if len(nome) < 3 or len(nome) > 80:
        raise ErroAPI("Informe o nome completo (3 a 80 caracteres).", 400)
    if not RE_MATRICULA.match(matricula):
        raise ErroAPI("RA/Matrícula: use apenas números (6 a 12 dígitos).", 400)
    return nome, matricula


def _recusar_repetida(matricula: str, equipe: dict) -> None:
    if _conflito(matricula, equipe):
        raise ErroAPI(MSG_DUPLICADO_MODALIDADE, 409)
    if get_db().membros.find_one({"equipeId": equipe["_id"], "matricula": matricula}):
        raise ErroAPI("Esta matrícula já faz parte da sua equipe.", 409)


@bp.get("/equipes")
def equipes():
    """Lista pública (nome, modalidade, turma, semestre): usada no chaveamento e nas estatísticas."""
    return jsonify(listar_equipes())


@bp.get("/usuarios/me/equipes")
@exigir_login
def minhas_equipes():
    """Em que elencos a pessoa logada está. É como o membro confere se o líder já o adicionou."""
    funcoes = {m["equipeId"]: m["funcao"] for m in membros_da_conta(usuario_atual())}
    return jsonify([{**e, "funcao": funcoes[e["id"]]} for e in listar_equipes() if e["id"] in funcoes])


@bp.post("/equipes")
@exigir_perfil(Perfis.LIDER, mensagem="Somente líderes podem criar equipes.")
def criar_equipe():
    u = usuario_atual()
    modalidade = corpo_json().get("modalidade")
    if modalidade not in MODALIDADES:
        raise ErroAPI("Modalidade inválida.", 400)
    db = get_db()
    nome = nome_equipe_por_semestre(u["turma"], u["semestre"])
    if db.equipes.find_one({"liderId": u["_id"], "modalidade": modalidade}):
        raise ErroAPI("Você já lidera uma equipe nesta modalidade.", 409)
    if db.equipes.find_one({"modalidade": modalidade, "nome": nome}):
        raise ErroAPI(f"Já existe uma equipe {nome} nesta modalidade.", 409)
    if db.membros.find_one({"matricula": u["matricula"], "modalidade": modalidade}):
        raise ErroAPI(MSG_DUPLICADO_MODALIDADE, 409)

    equipe = {"_id": novo_id(), "nome": nome, "modalidade": modalidade, "turma": u["turma"], "semestre": u["semestre"], "liderId": u["_id"], "criadoEm": _agora()}
    # A foto do líder é a mesma em todas as equipes que ele lidera
    foto_existente = db.membros.find_one({"matricula": u["matricula"], "funcao": "lider", "fotoVersao": {"$ne": None}})
    lider = {
        "_id": novo_id(), "equipeId": equipe["_id"], "modalidade": modalidade, "nome": u["nome"], "matricula": u["matricula"],
        "email": u["email"], "funcao": "lider", "fotoVersao": None, "criadoEm": _agora(),
    }
    try:
        db.equipes.insert_one(equipe)
        try:
            db.membros.insert_one(lider)
        except DuplicateKeyError:
            db.equipes.delete_one({"_id": equipe["_id"]})
            raise ErroAPI(MSG_DUPLICADO_MODALIDADE, 409)
    except DuplicateKeyError:
        raise ErroAPI("Já existe uma equipe com este nome nesta modalidade.", 409)
    if foto_existente:
        foto = db.fotos.find_one({"_id": foto_existente["_id"]})
        if foto:
            _salvar_foto(lider["_id"], foto["dados"])
    return jsonify(equipe_publica(equipe)), 201


@bp.get("/grupos")
@exigir_perfil(Perfis.COMITE, mensagem="Somente o Comitê das Engenharias pode ver todos os grupos.")
def grupos():
    db = get_db()
    usuarios = {u["_id"]: u for u in db.usuarios.find({}, {"nome": 1, "email": 1, "matricula": 1})}
    emails = {u["email"] for u in usuarios.values()}
    matriculas = {u.get("matricula") for u in usuarios.values() if u.get("matricula")}
    por_equipe: dict[str, list] = {}
    for m in db.membros.find().sort("criadoEm", 1):
        tem_conta = bool((m.get("email") and m["email"].lower() in emails) or m["matricula"] in matriculas)
        por_equipe.setdefault(m["equipeId"], []).append({**membro_publico(m), "temConta": tem_conta})
    saida = []
    for e in db.equipes.find().sort([("modalidade", 1), ("nome", 1)]):
        lider = usuarios.get(e["liderId"], {})
        saida.append({**equipe_publica(e), "liderNome": lider.get("nome"), "liderEmail": lider.get("email"), "membros": por_equipe.get(e["_id"], [])})
    return jsonify(saida)


@bp.put("/equipes/<equipe_id>/lider")
@exigir_perfil(Perfis.COMITE, mensagem=SO_COMITE_LIDER)
def promover_lider(equipe_id):
    """Quando o líder tranca o curso ou desiste, outro membro do elenco assume a equipe."""
    db = get_db()
    equipe = _equipe(equipe_id)
    membro = db.membros.find_one({"_id": corpo_json().get("membroId"), "equipeId": equipe_id})
    if not membro:
        raise ErroAPI("Membro não encontrado nesta equipe.", 404)
    if membro["funcao"] == "lider":
        raise ErroAPI("Este membro já é o líder da equipe.", 409)
    conta = conta_do_membro(membro)
    if not conta:
        raise ErroAPI(f"{membro['nome']} ainda não tem conta na plataforma. Peça para criar uma conta de membro antes da promoção.", 409)
    if conta["perfil"] not in (Perfis.MEMBRO, Perfis.LIDER):
        raise ErroAPI("A conta institucional do Comitê e a da administração não podem liderar equipes.", 409)
    if db.equipes.find_one({"_id": {"$ne": equipe_id}, "liderId": conta["_id"], "modalidade": equipe["modalidade"]}):
        raise ErroAPI(f"{conta['nome']} já lidera outra equipe nesta modalidade.", 409)

    lider_anterior = equipe["liderId"]
    db.equipes.update_one({"_id": equipe_id}, {"$set": {"liderId": conta["_id"]}})
    db.membros.update_many({"equipeId": equipe_id, "funcao": "lider"}, {"$set": {"funcao": "membro"}})
    db.membros.update_one({"_id": membro["_id"]}, {"$set": {"funcao": "lider"}})
    db.usuarios.update_one({"_id": conta["_id"]}, {"$set": {"perfil": Perfis.LIDER}})
    if not db.equipes.find_one({"liderId": lider_anterior}):
        db.usuarios.update_one({"_id": lider_anterior, "perfil": Perfis.LIDER}, {"$set": {"perfil": Perfis.MEMBRO}})
    return jsonify(equipeId=equipe_id, liderId=conta["_id"], liderNome=conta["nome"])


@bp.delete("/equipes/<equipe_id>/membros/<membro_id>")
@exigir_perfil(Perfis.COMITE, mensagem=SO_COMITE_REMOVER)
def remover_membro(equipe_id, membro_id):
    """Remove só o vínculo com a equipe; a conta da pessoa continua existindo."""
    db = get_db()
    membro = db.membros.find_one({"_id": membro_id, "equipeId": equipe_id})
    if not membro:
        raise ErroAPI("Membro não encontrado nesta equipe.", 404)
    if membro["funcao"] == "lider":
        raise ErroAPI("O líder não pode ser removido. Promova outro membro a líder antes.", 409)
    db.membros.delete_one({"_id": membro_id})
    db.fotos.delete_one({"_id": membro_id})
    return jsonify(ok=True)


@bp.delete("/equipes/<equipe_id>")
@exigir_perfil(Perfis.COMITE, mensagem=SO_COMITE_EXCLUIR)
def excluir_equipe(equipe_id):
    """Exclui a equipe, o elenco (e as fotos) e as partidas ainda agendadas dela.
    As contas das pessoas continuam existindo; o líder pode criar outra equipe.
    Equipe com partida já disputada ou ao vivo não é excluída, para não alterar a classificação sem querer."""
    db = get_db()
    equipe = _equipe(equipe_id)
    da_equipe = {"$or": [{"timeA": equipe_id}, {"timeB": equipe_id}]}
    disputadas = db.partidas.count_documents({**da_equipe, "status": {"$ne": Status.AGENDADA}})
    if disputadas:
        raise ErroAPI(f"{equipe['nome']} ({MODALIDADES.get(equipe['modalidade'], equipe['modalidade'])}) já tem {disputadas} partida(s) ao vivo ou encerrada(s). "
                      "Exclua essas partidas em Partidas antes de excluir a equipe.", 409)
    ids_membros = [m["_id"] for m in db.membros.find({"equipeId": equipe_id}, {"_id": 1})]
    agendadas = db.partidas.delete_many(da_equipe).deleted_count
    db.fotos.delete_many({"_id": {"$in": ids_membros}})
    db.membros.delete_many({"equipeId": equipe_id})
    destaques = db.destaques.find_one({"_id": "atual"})
    if destaques:
        db.destaques.update_one({"_id": "atual"}, {"$set": {"lista": [d for d in destaques.get("lista", []) if d.get("equipeId") != equipe_id]}})
    db.equipes.delete_one({"_id": equipe_id})
    return jsonify(ok=True, equipe=equipe["nome"], membrosRemovidos=len(ids_membros), partidasAgendadasRemovidas=agendadas)


@bp.get("/membros")
@exigir_login
def listar_membros():
    equipe = _equipe(request.args.get("equipeId", ""))
    if not _pode_gerenciar(usuario_atual(), equipe):
        raise ErroAPI("Você só pode ver os membros da sua própria equipe.", 403)
    return jsonify([membro_publico(m) for m in get_db().membros.find({"equipeId": equipe["_id"]}).sort("criadoEm", 1)])


@bp.get("/membros/conflito")
@exigir_login
def verificar_conflito():
    """Checagem em tempo real do formulário: matrícula já está em OUTRA equipe da MESMA modalidade?"""
    equipe = _equipe(request.args.get("equipeId", ""))
    if not _pode_gerenciar(usuario_atual(), equipe):
        raise ErroAPI("Você só pode cadastrar membros na sua própria equipe.", 403)
    matricula = (request.args.get("matricula") or "").strip()
    c = _conflito(matricula, equipe) if matricula else None
    return jsonify(conflito={"id": c["_id"], "nome": c["nome"]} if c else None)


@bp.post("/equipes/<equipe_id>/membros")
@exigir_login
def cadastrar_membro(equipe_id):
    u = usuario_atual()
    db = get_db()
    equipe = db.equipes.find_one({"_id": equipe_id})
    if not equipe or not _pode_gerenciar(u, equipe):
        raise ErroAPI("Você só pode cadastrar membros na sua própria equipe.", 403)
    d = corpo_json()
    nome, matricula = _nome_e_matricula(d)
    _recusar_repetida(matricula, equipe)
    foto = processar_data_url(d["foto"]) if d.get("foto") else None

    novo = {
        "_id": novo_id(), "equipeId": equipe_id, "modalidade": equipe["modalidade"], "nome": nome, "matricula": matricula,
        "email": "", "funcao": "membro", "fotoVersao": None, "criadoEm": _agora(),
    }
    try:
        db.membros.insert_one(novo)
    except DuplicateKeyError:
        raise ErroAPI(MSG_DUPLICADO_MODALIDADE, 409)
    if foto:
        novo["fotoVersao"] = _salvar_foto(novo["_id"], foto)
    return jsonify(membro_publico(novo)), 201


@bp.patch("/membros/<membro_id>")
@exigir_login
def corrigir_membro(membro_id):
    """Corrige nome ou RA digitados errado. Remover alguém continua sendo só do Comitê."""
    u = usuario_atual()
    db = get_db()
    membro = db.membros.find_one({"_id": membro_id})
    equipe = db.equipes.find_one({"_id": membro["equipeId"]}) if membro else None
    if not membro or not equipe or not _pode_gerenciar(u, equipe):
        raise ErroAPI("Você só pode corrigir membros da sua própria equipe.", 403)
    if membro["funcao"] == "lider":
        raise ErroAPI("Os dados do líder vêm da conta dele. O nome é alterado na aba Conta.", 409)
    nome, matricula = _nome_e_matricula(corpo_json())
    if matricula != membro["matricula"]:
        # Um RA que já é de alguém não é erro de digitação: trocar seria substituir o jogador
        if not eh_comite(u) and conta_do_membro(membro):
            raise ErroAPI(RA_VINCULADO, 409)
        _recusar_repetida(matricula, equipe)
    try:
        db.membros.update_one({"_id": membro_id}, {"$set": {"nome": nome, "matricula": matricula}})
    except DuplicateKeyError:
        raise ErroAPI(MSG_DUPLICADO_MODALIDADE, 409)
    return jsonify(membro_publico({**membro, "nome": nome, "matricula": matricula}))


def _salvar_foto(membro_id: str, dados: bytes) -> int:
    db = get_db()
    versao = int(datetime.now(timezone.utc).timestamp() * 1000)
    db.fotos.replace_one({"_id": membro_id}, {"_id": membro_id, "dados": dados, "tipo": "image/jpeg", "versao": versao}, upsert=True)
    db.membros.update_one({"_id": membro_id}, {"$set": {"fotoVersao": versao}})
    return versao


@bp.put("/membros/<membro_id>/foto")
@exigir_login
def atualizar_foto(membro_id):
    """O líder troca fotos da própria equipe. A foto do próprio líder é replicada
    em todas as equipes que ele lidera."""
    u = usuario_atual()
    db = get_db()
    membro = db.membros.find_one({"_id": membro_id})
    equipe = db.equipes.find_one({"_id": membro["equipeId"]}) if membro else None
    if not membro or not equipe or not _pode_gerenciar(u, equipe):
        raise ErroAPI("Você só pode alterar fotos da sua própria equipe.", 403)
    dados = processar_data_url(corpo_json().get("foto"))

    eh_o_proprio_lider = membro["funcao"] == "lider" and equipe["liderId"] == u["_id"]
    alvos = [membro_id]
    if eh_o_proprio_lider:
        ids_equipes = [e["_id"] for e in db.equipes.find({"liderId": u["_id"]}, {"_id": 1})]
        alvos = [m["_id"] for m in db.membros.find({"funcao": "lider", "matricula": membro["matricula"], "equipeId": {"$in": ids_equipes}}, {"_id": 1})]
    for alvo in alvos:
        _salvar_foto(alvo, dados)
    return jsonify(membro_publico(db.membros.find_one({"_id": membro_id})))


@bp.get("/membros/<membro_id>/foto")
@exigir_login
def foto(membro_id):
    f = get_db().fotos.find_one({"_id": membro_id})
    if not f:
        raise ErroAPI("Foto não encontrada.", 404)
    resp = Response(bytes(f["dados"]), mimetype=f.get("tipo", "image/jpeg"))
    # A URL muda a cada troca de foto (?v=), então pode ficar em cache no navegador
    resp.headers["Cache-Control"] = "private, max-age=31536000, immutable"
    return resp
