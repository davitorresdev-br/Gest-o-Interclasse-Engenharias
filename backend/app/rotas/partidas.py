"""Partidas, resultados, estatísticas e destaques."""

from __future__ import annotations

from datetime import datetime, timezone

from flask import Blueprint, jsonify, request
from pymongo.errors import DuplicateKeyError

from ..db import get_db, novo_id
from ..erros import ErroAPI
from ..regras import MODALIDADES, Perfis, Status, calcular_classificacao, calcular_kpis, estatisticas_da_equipe, limpar_nome, validar_agenda, validar_data_partida
from ..seguranca import corpo_json, eh_comite, exigir_login, exigir_perfil, usuario_atual
from ..servicos import listar_destaques, listar_equipes, listar_partidas, partida_publica

bp = Blueprint("partidas", __name__)

SEM_PERMISSAO = "Somente o Comitê das Engenharias pode gerenciar partidas e estatísticas."


def _inteiro(valor, campo: str, minimo: int = 0, maximo: int = 999) -> int:
    try:
        n = int(valor)
    except (TypeError, ValueError):
        raise ErroAPI(f"{campo}: informe um número.", 400)
    if n < minimo or n > maximo:
        raise ErroAPI(f"{campo}: valor fora do permitido.", 400)
    return n


def _agenda(d: dict) -> dict:
    hora, local = d.get("hora") or "", d.get("local") or ""
    erro = validar_agenda(hora, local)
    if erro:
        raise ErroAPI(erro, 400)
    return {"hora": hora, "local": limpar_nome(local)}


@bp.get("/partidas")
def partidas():
    modalidade = request.args.get("modalidade") or None
    return jsonify(listar_partidas(modalidade=modalidade))


@bp.post("/partidas")
@exigir_perfil(Perfis.COMITE, mensagem=SEM_PERMISSAO)
def criar_partida():
    d = corpo_json()
    modalidade = d.get("modalidade")
    if modalidade not in MODALIDADES:
        raise ErroAPI("Modalidade inválida.", 400)
    rodada = _inteiro(d.get("rodada"), "Rodada", 1, 99)
    erro_data = validar_data_partida(d.get("data"))
    if erro_data:
        raise ErroAPI(erro_data, 400)
    agenda = _agenda(d)
    time_a, time_b = d.get("timeA"), d.get("timeB")
    if not time_a or not time_b:
        raise ErroAPI("Preencha equipes e data.", 400)
    if time_a == time_b:
        raise ErroAPI("Escolha duas equipes diferentes.", 400)
    db = get_db()
    if db.equipes.count_documents({"_id": {"$in": [time_a, time_b]}, "modalidade": modalidade}) != 2:
        raise ErroAPI("As duas equipes precisam existir e ser da modalidade escolhida.", 400)
    nova = {
        "_id": novo_id(), "modalidade": modalidade, "rodada": rodada, "data": d["data"], **agenda, "timeA": time_a, "timeB": time_b,
        "placarA": None, "placarB": None, "status": Status.AGENDADA, "cartoes": {"amarelos": 0, "vermelhos": 0},
    }
    db.partidas.insert_one(nova)
    return jsonify(partida_publica(nova)), 201


@bp.put("/partidas/<partida_id>")
@exigir_perfil(Perfis.COMITE, mensagem=SEM_PERMISSAO)
def salvar_resultado(partida_id):
    db = get_db()
    p = db.partidas.find_one({"_id": partida_id})
    if not p:
        raise ErroAPI("Partida não encontrada.", 404)
    d = corpo_json()
    status = d.get("status")
    if status not in Status.TODOS:
        raise ErroAPI("Status inválido.", 400)
    if status == Status.AGENDADA:  # "Desfazer" de uma partida começada por engano: volta sem placar
        novos = {"placarA": None, "placarB": None, "status": status, "cartoes": {"amarelos": 0, "vermelhos": 0}}
        db.partidas.update_one({"_id": partida_id}, {"$set": novos})
        return jsonify(partida_publica({**p, **novos}))
    placar_a = _inteiro(d.get("placarA"), "Placar do time A")
    placar_b = _inteiro(d.get("placarB"), "Placar do time B")
    if p["modalidade"] == "volei" and status == Status.ENCERRADA and placar_a == placar_b:
        raise ErroAPI("No vôlei não há empate: informe os sets vencidos por cada equipe.", 400)
    cartoes = {"amarelos": 0, "vermelhos": 0}
    if p["modalidade"] == "futsal":
        c = d.get("cartoes") or p.get("cartoes") or {}
        cartoes = {"amarelos": _inteiro(c.get("amarelos", 0), "Cartões amarelos"), "vermelhos": _inteiro(c.get("vermelhos", 0), "Cartões vermelhos")}
    novos = {"placarA": placar_a, "placarB": placar_b, "status": status, "cartoes": cartoes}
    db.partidas.update_one({"_id": partida_id}, {"$set": novos})
    return jsonify(partida_publica({**p, **novos}))


@bp.patch("/partidas/<partida_id>")
@exigir_perfil(Perfis.COMITE, mensagem=SEM_PERMISSAO)
def mudar_agenda(partida_id):
    """Só horário e local: placar, status e cartões têm a rota própria (PUT)."""
    db = get_db()
    p = db.partidas.find_one({"_id": partida_id})
    if not p:
        raise ErroAPI("Partida não encontrada.", 404)
    agenda = _agenda(corpo_json())
    db.partidas.update_one({"_id": partida_id}, {"$set": agenda})
    return jsonify(partida_publica({**p, **agenda}))


@bp.delete("/partidas/<partida_id>")
@exigir_perfil(Perfis.COMITE, mensagem=SEM_PERMISSAO)
def excluir_partida(partida_id):
    """Vai para uma lixeira separada, apagada sozinha depois de 24 h (índice em db.py).
    Como sai da coleção `partidas`, classificação, site e MCP deixam de contá-la na hora."""
    db = get_db()
    p = db.partidas.find_one({"_id": partida_id})
    if not p:
        raise ErroAPI("Partida não encontrada.", 404)
    db.partidas_excluidas.replace_one({"_id": partida_id}, {**p, "excluidaEm": datetime.now(timezone.utc).replace(tzinfo=None)}, upsert=True)
    db.partidas.delete_one({"_id": partida_id})
    return jsonify(ok=True)


@bp.post("/partidas/<partida_id>/restaurar")
@exigir_perfil(Perfis.COMITE, mensagem=SEM_PERMISSAO)
def restaurar_partida(partida_id):
    db = get_db()
    p = db.partidas_excluidas.find_one({"_id": partida_id})
    if not p:
        raise ErroAPI("Partida não encontrada.", 404)
    if db.equipes.count_documents({"_id": {"$in": [p["timeA"], p["timeB"]]}}) != 2:
        raise ErroAPI("Uma das equipes desta partida não existe mais.", 409)
    p.pop("excluidaEm")
    try:
        db.partidas.insert_one(p)
    except DuplicateKeyError:  # toque duplo: a primeira chamada já restaurou
        raise ErroAPI("Partida não encontrada.", 404)
    db.partidas_excluidas.delete_one({"_id": partida_id})
    return jsonify(partida_publica(p))


@bp.get("/estatisticas")
def estatisticas():
    """Visão pública: KPIs, classificação calculada das partidas e destaques."""
    db = get_db()
    equipes = listar_equipes(db)
    partidas_ = listar_partidas(db)
    membros = list(db.membros.find({}, {"equipeId": 1, "matricula": 1}))
    return jsonify(
        kpis=calcular_kpis(partidas_, equipes, membros),
        classificacao=calcular_classificacao(partidas_, equipes),
        destaques=listar_destaques(db),
    )


@bp.get("/estatisticas/equipe/<equipe_id>")
@exigir_login
def estatisticas_equipe(equipe_id):
    """Estatísticas privadas: visíveis só para o líder da equipe e para o Comitê."""
    u = usuario_atual()
    equipe = get_db().equipes.find_one({"_id": equipe_id})
    if not equipe:
        raise ErroAPI("Equipe não encontrada.", 404)
    if not eh_comite(u) and equipe["liderId"] != u["_id"]:
        raise ErroAPI("As estatísticas da equipe são visíveis apenas para o líder dela.", 403)
    return jsonify(estatisticas_da_equipe(equipe_id, listar_partidas()))


@bp.put("/estatisticas/destaques")
@exigir_perfil(Perfis.COMITE, mensagem=SEM_PERMISSAO)
def salvar_destaques():
    lista = corpo_json().get("destaques")
    if not isinstance(lista, list):
        raise ErroAPI("Envie a lista de destaques.", 400)
    db = get_db()
    ids = {e["_id"] for e in db.equipes.find({}, {"_id": 1})}
    limpos = []
    for d in lista:
        if not isinstance(d, dict) or not str(d.get("nome", "")).strip():
            continue
        nome, marca, equipe = str(d["nome"]).strip()[:80], str(d.get("marca", "")).strip()[:40], d.get("equipeId")
        if equipe not in ids or not marca:
            raise ErroAPI("Preencha nome, equipe e marca de todos os destaques.", 400)
        limpos.append({"nome": nome, "equipeId": equipe, "marca": marca})
    limpos = limpos[:5]
    db.destaques.replace_one({"_id": "atual"}, {"_id": "atual", "lista": limpos}, upsert=True)
    return jsonify(limpos)
