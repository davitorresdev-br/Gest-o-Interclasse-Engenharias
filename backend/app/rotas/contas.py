"""Autenticação, cadastro, perfil e redefinição de senha."""

from __future__ import annotations

import hashlib
import hmac
import secrets
from datetime import datetime, timedelta, timezone

from flask import Blueprint, current_app, jsonify, request, session
from pymongo.errors import DuplicateKeyError
from werkzeug.security import check_password_hash, generate_password_hash

from ..db import get_db, novo_id
from ..erros import ErroAPI
from ..regras import RE_EMAIL, RE_MATRICULA, SEMESTRES, TURMAS, Perfis, limpar_nome, normalizar_email
from ..seguranca import corpo_json, eh_comite, exigir_login, iniciar_sessao, limitador_login, usuario_atual, usuario_publico

bp = Blueprint("contas", __name__)

# Hash fixo para gastar o mesmo tempo quando o e-mail não existe (não revela contas)
_HASH_FALSO = generate_password_hash("senha-inexistente-para-tempo-constante")
NOME_PERFIL = {Perfis.LIDER: "líder", Perfis.MEMBRO: "membro"}


def _agora():
    return datetime.now(timezone.utc).replace(tzinfo=None)


@bp.post("/auth/login")
def login():
    d = corpo_json()
    email = normalizar_email(d.get("email"))
    senha = d.get("senha") or ""
    perfil = d.get("perfil")
    chave = f"{request.remote_addr}|{email}"
    if limitador_login.bloqueado(chave):
        raise ErroAPI("Muitas tentativas. Aguarde alguns minutos e tente de novo.", 429)

    u = get_db().usuarios.find_one({"email": email}) if email else None
    if not check_password_hash(u["senhaHash"] if u else _HASH_FALSO, senha) or not u:
        limitador_login.registrar_falha(chave)
        raise ErroAPI("E-mail ou senha inválidos.", 401)
    # O perfil escolhido na tela precisa bater com o da conta (Comitê institucional e Admin entram por qualquer opção;
    # líder ou membro que também é do Comitê entra pela opção do seu perfil ou pela do Comitê)
    if perfil == Perfis.COMITE and u["perfil"] not in (Perfis.COMITE, Perfis.ADMIN) and not eh_comite(u):
        raise ErroAPI("Esta conta não faz parte do Comitê das Engenharias.", 403)
    if perfil and perfil != Perfis.COMITE and u["perfil"] not in (Perfis.COMITE, Perfis.ADMIN) and u["perfil"] != perfil:
        raise ErroAPI(f"Esta conta é de {NOME_PERFIL.get(u['perfil'], u['perfil'])}. Selecione a opção correta acima.", 403)

    limitador_login.zerar(chave)
    iniciar_sessao(u)
    return jsonify(usuario_publico(u))


@bp.post("/auth/logout")
def logout():
    session.clear()
    return jsonify(ok=True)


@bp.get("/auth/me")
@exigir_login
def me():
    return jsonify(usuario_publico(usuario_atual()))


@bp.post("/auth/cadastro")
def cadastro():
    d = corpo_json()
    perfil = d.get("perfil")
    if perfil not in (Perfis.LIDER, Perfis.MEMBRO):
        raise ErroAPI("Perfil inválido.", 400)
    nome = limpar_nome(d.get("nome"))
    email = normalizar_email(d.get("email"))
    matricula = str(d.get("matricula") or "").strip()
    turma = d.get("turma")
    senha = d.get("senha") or ""
    try:
        semestre = int(d.get("semestre"))
    except (TypeError, ValueError):
        semestre = 0

    if len(nome.split(" ")) < 2 or len(nome) > 80:
        raise ErroAPI("Informe nome e sobrenome (até 80 caracteres).", 400)
    if not RE_EMAIL.match(email):
        raise ErroAPI("Informe um e-mail válido.", 400)
    if not RE_MATRICULA.match(matricula):
        raise ErroAPI("RA/Matrícula: use apenas números (6 a 12 dígitos).", 400)
    if turma not in TURMAS:
        raise ErroAPI("Turma inválida.", 400)
    if semestre not in SEMESTRES:
        raise ErroAPI("Selecione o semestre.", 400)
    if len(senha) < 6:
        raise ErroAPI("A senha precisa ter ao menos 6 caracteres.", 400)

    db = get_db()
    if db.usuarios.find_one({"email": email}):
        raise ErroAPI("Já existe uma conta com este e-mail.", 409)
    if db.usuarios.find_one({"matricula": matricula}):
        raise ErroAPI("Já existe uma conta com esta matrícula.", 409)
    novo = {
        "_id": novo_id(), "nome": nome, "email": email, "matricula": matricula, "turma": turma,
        "semestre": semestre, "perfil": perfil, "senhaHash": generate_password_hash(senha),
        "versaoSessao": 0, "criadoEm": _agora(),
    }
    try:
        db.usuarios.insert_one(novo)
    except DuplicateKeyError:
        raise ErroAPI("Já existe uma conta com este e-mail ou matrícula.", 409)
    return jsonify(usuario_publico(novo)), 201


@bp.patch("/usuarios/me")
@exigir_login
def atualizar_nome():
    """Somente o NOME pode ser alterado pelo próprio usuário; o id vem da sessão."""
    nome = limpar_nome(corpo_json().get("nome"))
    if len(nome) < 3:
        raise ErroAPI("Informe um nome com pelo menos 3 caracteres.", 400)
    if len(nome) > 80:
        raise ErroAPI("O nome pode ter no máximo 80 caracteres.", 400)
    u = usuario_atual()
    get_db().usuarios.update_one({"_id": u["_id"]}, {"$set": {"nome": nome}})
    return jsonify(usuario_publico({**u, "nome": nome}))


def _hash_codigo(email: str, codigo: str) -> str:
    chave = current_app.config["SECRET_KEY"].encode()
    return hmac.new(chave, f"{email}|{codigo}".encode(), hashlib.sha256).hexdigest()


@bp.post("/auth/redefinir-senha/solicitar")
def solicitar_redefinicao():
    """A resposta é a mesma exista ou não a conta, para não revelar e-mails cadastrados."""
    email = normalizar_email(corpo_json().get("email"))
    db = get_db()
    codigo = None
    if RE_EMAIL.match(email) and db.usuarios.find_one({"email": email}):
        codigo = f"{secrets.randbelow(900000) + 100000}"
        db.codigos_redefinicao.replace_one(
            {"_id": email},
            {"_id": email, "hash": _hash_codigo(email, codigo), "tentativas": 0, "expiraEm": _agora() + timedelta(minutes=15)},
            upsert=True,
        )
        # Sem serviço de e-mail configurado, o código aparece no terminal do servidor
        current_app.logger.warning("Código de redefinição para %s: %s", email, codigo)
    exibir = current_app.config["EXIBIR_CODIGO_REDEFINICAO"]
    return jsonify(enviado=True, codigoSimulado=codigo if exibir else None, envioDisponivel=current_app.config["ENVIO_EMAIL_DISPONIVEL"])


@bp.post("/auth/redefinir-senha/confirmar")
def redefinir_senha():
    d = corpo_json()
    email = normalizar_email(d.get("email"))
    codigo = str(d.get("codigo") or "").strip()
    nova = d.get("novaSenha") or ""
    if len(nova) < 6:
        raise ErroAPI("A senha precisa ter ao menos 6 caracteres.", 400)
    db = get_db()
    reg = db.codigos_redefinicao.find_one({"_id": email})
    invalido = ErroAPI("Código inválido ou expirado.", 400)
    if not reg or reg["expiraEm"] < _agora() or reg.get("tentativas", 0) >= 5:
        raise invalido
    if not hmac.compare_digest(reg["hash"], _hash_codigo(email, codigo)):
        db.codigos_redefinicao.update_one({"_id": email}, {"$inc": {"tentativas": 1}})
        raise invalido
    db.codigos_redefinicao.delete_one({"_id": email})
    # Trocar a senha encerra as sessões abertas em outros navegadores
    db.usuarios.update_one({"email": email}, {"$set": {"senhaHash": generate_password_hash(nova)}, "$inc": {"versaoSessao": 1}})
    # E remove as passkeys: se a conta foi invadida, nenhum acesso antigo continua valendo
    u = db.usuarios.find_one({"email": email}, {"_id": 1})
    if u:
        db.passkeys.delete_many({"uid": u["_id"]})
    return jsonify(ok=True)
