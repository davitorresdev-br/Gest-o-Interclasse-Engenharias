"""API do Interclasse das Engenharias (Flask + MongoDB)."""

from __future__ import annotations

import os
from datetime import timedelta

from dotenv import load_dotenv
from flask import Flask, jsonify

from . import erros
from .db import criar_cliente, migrar_comite, preparar_indices
from .seguranca import proteger_csrf


def create_app(config: dict | None = None) -> Flask:
    load_dotenv()
    app = Flask(__name__)
    producao = os.environ.get("FLASK_ENV_PRODUCAO", "0") == "1"
    app.config.update(
        MONGODB_URI=os.environ.get("MONGODB_URI", "mongomock://"),
        MONGODB_DB=os.environ.get("MONGODB_DB", "interclasse"),
        SECRET_KEY=os.environ.get("SECRET_KEY"),
        # Em desenvolvimento o código de redefinição de senha aparece na tela
        EXIBIR_CODIGO_REDEFINICAO=os.environ.get("EXIBIR_CODIGO_REDEFINICAO", "0" if producao else "1") == "1",
        # Endereço público do site. A passkey fica presa a ele; em produção, sem isso, a entrada sem senha fica desligada
        SITE_URL=os.environ.get("SITE_URL") or (None if producao else "http://localhost:8443"),
        # Ainda não há serviço de e-mail: a tela orienta a procurar o Comitê em vez de prometer uma mensagem
        ENVIO_EMAIL_DISPONIVEL=False,
        SESSION_COOKIE_NAME="interclasse_sessao",
        SESSION_COOKIE_HTTPONLY=True,
        SESSION_COOKIE_SAMESITE="Lax",
        SESSION_COOKIE_SECURE=producao,
        PERMANENT_SESSION_LIFETIME=timedelta(days=7),
        MAX_CONTENT_LENGTH=8 * 1024 * 1024,
        JSON_SORT_KEYS=False,
    )
    if config:
        app.config.update(config)
    if not app.config["SECRET_KEY"]:
        raise RuntimeError("Defina SECRET_KEY no arquivo .env (veja .env.example).")
    app.json.ensure_ascii = False
    app.json.sort_keys = False

    erros.registrar(app)
    proteger_csrf(app)

    from .rotas import admin, contas, equipes, partidas, passkeys

    for bp in (contas.bp, passkeys.bp, equipes.bp, partidas.bp, admin.bp):
        app.register_blueprint(bp, url_prefix="/api")

    from . import ao_vivo

    ao_vivo.registrar(app)

    @app.get("/api/saude")
    def saude():
        return jsonify(ok=True)

    @app.after_request
    def cabecalhos(resp):
        resp.headers.setdefault("X-Content-Type-Options", "nosniff")
        resp.headers.setdefault("Referrer-Policy", "same-origin")
        if resp.mimetype == "application/json":
            resp.headers.setdefault("Cache-Control", "no-store")
        return resp

    with app.app_context():
        cliente = criar_cliente(app.config["MONGODB_URI"])
        from . import db as _db

        _db._clientes[app.config["MONGODB_URI"]] = cliente
        preparar_indices(cliente[app.config["MONGODB_DB"]])
        migrar_comite(cliente[app.config["MONGODB_DB"]])
    return app
