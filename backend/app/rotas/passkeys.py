"""Entrar sem senha (passkey / WebAuthn): digital, rosto ou PIN do aparelho.

O aparelho guarda a chave privada e só assina um desafio depois de conferir a pessoa; aqui fica apenas a
chave pública. A digital nunca sai do aparelho. A senha continua funcionando como alternativa.
"""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
from urllib.parse import urlsplit

import webauthn
from flask import Blueprint, current_app, jsonify, request, session
from pymongo.errors import DuplicateKeyError
from webauthn.helpers import base64url_to_bytes, bytes_to_base64url, generate_challenge, options_to_json_dict
from webauthn.helpers.exceptions import WebAuthnException
from webauthn.helpers.structs import (AuthenticatorSelectionCriteria, PublicKeyCredentialDescriptor, ResidentKeyRequirement,
                                      UserVerificationRequirement)
from werkzeug.security import check_password_hash

from ..db import get_db, novo_id
from ..erros import ErroAPI
from ..regras import limpar_nome
from ..seguranca import corpo_json, exigir_login, iniciar_sessao, limitador_login, usuario_atual, usuario_publico

bp = Blueprint("passkeys", __name__)

VALIDADE = timedelta(minutes=5)
MAXIMO = 10
ENTRAR, ATIVAR = "entrar", "ativar"
# A biblioteca recusa com WebAuthnException; dados malformados podem estourar antes, ao decodificar
INVALIDA = (WebAuthnException, ValueError, KeyError, TypeError, AttributeError)


def _agora():
    return datetime.now(timezone.utc).replace(tzinfo=None)


def _site() -> tuple[str, str]:
    """(domínio, origem). A passkey só vale neste endereço: é o que barra sites falsos."""
    url = (current_app.config.get("SITE_URL") or "").rstrip("/")
    if not url:
        raise ErroAPI("A entrada sem senha não está disponível agora. Entre com sua senha.", 503)
    return urlsplit(url).hostname, url


def _novo_desafio(tipo: str) -> bytes:
    valor = generate_challenge()
    id_ = novo_id()
    get_db().desafios.insert_one({"_id": id_, "tipo": tipo, "valor": bytes_to_base64url(valor), "expiraEm": _agora() + VALIDADE})
    session["desafio"] = id_
    return valor


def _gastar_desafio(tipo: str) -> bytes:
    """Fica no banco, e não só no cookie, para valer uma única vez mesmo se alguém copiar os dois."""
    d = get_db().desafios.find_one_and_delete({"_id": session.pop("desafio", None)})
    if not d or d["tipo"] != tipo or d["expiraEm"] < _agora():
        raise ErroAPI("O pedido expirou. Tente de novo.", 400)
    return base64url_to_bytes(d["valor"])


def _credencial() -> dict:
    c = corpo_json().get("credencial")
    if not isinstance(c, dict) or not isinstance(c.get("id"), str):
        raise ErroAPI("Resposta do aparelho inválida. Tente de novo.", 400)
    return c


def _publica(p: dict) -> dict:
    iso = lambda d: d.isoformat(timespec="seconds") + "Z" if d else None  # noqa: E731
    return {"id": p["_id"], "nome": p["nome"], "criadoEm": iso(p["criadoEm"]), "usadoEm": iso(p.get("usadoEm"))}


# ------------------------------------------------------------------ entrar

@bp.post("/auth/passkey/opcoes")
def opcoes_entrar():
    dominio, _ = _site()
    # Sem lista de credenciais: o aparelho mostra as contas que tem, e nada revela quem está cadastrado
    return jsonify(options_to_json_dict(webauthn.generate_authentication_options(
        rp_id=dominio, challenge=_novo_desafio(ENTRAR), user_verification=UserVerificationRequirement.REQUIRED)))


@bp.post("/auth/passkey/entrar")
def entrar():
    dominio, origem = _site()
    c = _credencial()
    desafio = _gastar_desafio(ENTRAR)
    recusada = ErroAPI("Não reconhecemos este aparelho. Entre com sua senha.", 401)
    db = get_db()
    p = db.passkeys.find_one({"_id": c["id"]})
    u = db.usuarios.find_one({"_id": p["uid"]}) if p else None
    if not u:
        raise recusada
    try:
        dono = base64url_to_bytes(c["response"]["userHandle"])
        v = webauthn.verify_authentication_response(
            credential=c, expected_challenge=desafio, expected_rp_id=dominio, expected_origin=origem,
            credential_public_key=p["chavePublica"], credential_current_sign_count=p["contador"], require_user_verification=True)
    except INVALIDA:
        raise recusada
    if dono != u["_id"].encode():
        raise recusada
    db.passkeys.update_one({"_id": p["_id"]}, {"$set": {"contador": v.new_sign_count, "usadoEm": _agora()}})
    iniciar_sessao(u)
    return jsonify(usuario_publico(u))


# ------------------------------------------------------------------ gerenciar (na conta)

@bp.get("/usuarios/me/passkeys")
@exigir_login
def listar():
    return jsonify([_publica(p) for p in get_db().passkeys.find({"uid": usuario_atual()["_id"]}).sort("criadoEm", 1)])


@bp.post("/usuarios/me/passkeys/opcoes")
@exigir_login
def opcoes_ativar():
    """Pede a senha: sem isso, quem achasse a conta aberta num computador criaria um acesso permanente."""
    dominio, _ = _site()
    u = usuario_atual()
    chave = f"{request.remote_addr}|{u['email']}"
    if limitador_login.bloqueado(chave):
        raise ErroAPI("Muitas tentativas. Aguarde alguns minutos e tente de novo.", 429)
    if not check_password_hash(u["senhaHash"], str(corpo_json().get("senha") or "")):
        limitador_login.registrar_falha(chave)
        raise ErroAPI("Senha incorreta.", 400)
    limitador_login.zerar(chave)
    atuais = list(get_db().passkeys.find({"uid": u["_id"]}, {"_id": 1}))
    if len(atuais) >= MAXIMO:
        raise ErroAPI(f"Limite de {MAXIMO} aparelhos. Remova um que você não usa mais.", 409)
    return jsonify(options_to_json_dict(webauthn.generate_registration_options(
        rp_id=dominio, rp_name="Interclasse das Engenharias", user_id=u["_id"].encode(), user_name=u["email"], user_display_name=u["nome"],
        challenge=_novo_desafio(ATIVAR), exclude_credentials=[PublicKeyCredentialDescriptor(id=base64url_to_bytes(p["_id"])) for p in atuais],
        authenticator_selection=AuthenticatorSelectionCriteria(
            resident_key=ResidentKeyRequirement.REQUIRED, user_verification=UserVerificationRequirement.REQUIRED))))


@bp.post("/usuarios/me/passkeys")
@exigir_login
def ativar():
    dominio, origem = _site()
    c = _credencial()
    desafio = _gastar_desafio(ATIVAR)
    try:
        v = webauthn.verify_registration_response(
            credential=c, expected_challenge=desafio, expected_rp_id=dominio, expected_origin=origem, require_user_verification=True)
    except INVALIDA:
        raise ErroAPI("Não foi possível ativar neste aparelho. Tente de novo.", 400)
    nova = {
        "_id": bytes_to_base64url(v.credential_id), "uid": usuario_atual()["_id"], "chavePublica": v.credential_public_key, "contador": v.sign_count,
        "nome": limpar_nome(str(corpo_json().get("nome") or ""))[:60] or "Aparelho", "criadoEm": _agora(), "usadoEm": None,
    }
    try:
        get_db().passkeys.insert_one(nova)
    except DuplicateKeyError:
        raise ErroAPI("A entrada sem senha já está ativa neste aparelho.", 409)
    return jsonify(_publica(nova)), 201


@bp.delete("/usuarios/me/passkeys/<passkey_id>")
@exigir_login
def remover(passkey_id):
    if not get_db().passkeys.delete_one({"_id": passkey_id, "uid": usuario_atual()["_id"]}).deleted_count:
        raise ErroAPI("Aparelho não encontrado.", 404)
    return jsonify(ok=True)
