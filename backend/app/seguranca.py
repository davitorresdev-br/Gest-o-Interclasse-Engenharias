"""Sessão, permissões e proteção básica contra abuso."""

from __future__ import annotations

import threading
import time
from collections import defaultdict, deque
from functools import wraps

from flask import g, request, session

from .db import get_db
from .erros import ErroAPI

SEM_SESSAO = "Sessão inválida ou expirada. Entre novamente."


def eh_comite(u: dict | None) -> bool:
    """Faz parte do Comitê: conta institucional do Comitê ou líder/membro marcado pelo Admin."""
    return bool(u) and (u.get("perfil") == "comite" or u.get("comite") is True)


def usuario_publico(u: dict) -> dict:
    """Dados da conta que podem ir para o front (nunca o hash da senha)."""
    return {
        "id": u["_id"],
        "nome": u["nome"],
        "email": u["email"],
        "matricula": u.get("matricula"),
        "turma": u.get("turma"),
        "semestre": u.get("semestre"),
        "perfil": u["perfil"],
        "comite": eh_comite(u),
    }


def usuario_atual() -> dict | None:
    if "usuario" not in g:
        uid = session.get("uid")
        g.usuario = get_db().usuarios.find_one({"_id": uid}) if uid else None
        # Senha trocada depois do login invalida as sessões antigas
        if g.usuario and session.get("ver") != g.usuario.get("versaoSessao", 0):
            session.clear()
            g.usuario = None
    return g.usuario


def iniciar_sessao(u: dict) -> None:
    session.clear()
    session.permanent = True
    session["uid"] = u["_id"]
    session["ver"] = u.get("versaoSessao", 0)
    g.usuario = u


def exigir_login(f):
    @wraps(f)
    def interno(*args, **kwargs):
        if not usuario_atual():
            raise ErroAPI(SEM_SESSAO, 401)
        return f(*args, **kwargs)
    return interno


def exigir_perfil(*perfis: str, mensagem: str = "Você não tem permissão para esta ação."):
    def deco(f):
        @wraps(f)
        def interno(*args, **kwargs):
            u = usuario_atual()
            if not u:
                raise ErroAPI(SEM_SESSAO, 401)
            if u["perfil"] not in perfis and not ("comite" in perfis and eh_comite(u)):
                raise ErroAPI(mensagem, 403)
            return f(*args, **kwargs)
        return interno
    return deco


def corpo_json() -> dict:
    dados = request.get_json(silent=True)
    if not isinstance(dados, dict):
        raise ErroAPI("Envie os dados em JSON.", 400)
    return dados


def proteger_csrf(app):
    """Requisições que alteram dados precisam ser JSON. Um formulário de outro site
    não consegue enviar JSON com cookie sem passar pelo CORS, que não está liberado."""

    @app.before_request
    def _checar():
        if request.method in ("POST", "PUT", "PATCH", "DELETE") and request.path.startswith("/api/"):
            tipo = (request.content_type or "").split(";")[0].strip().lower()
            if tipo != "application/json":
                raise ErroAPI("Envie os dados em JSON.", 415)


class LimitadorTentativas:
    """Limite simples em memória: N falhas por chave dentro de uma janela de tempo.
    Suficiente para um único processo; com vários servidores, trocar por Redis/Mongo."""

    def __init__(self, maximo: int, janela_segundos: int):
        self.maximo = maximo
        self.janela = janela_segundos
        self._falhas: dict[str, deque] = defaultdict(deque)
        self._trava = threading.Lock()

    def _limpar(self, chave: str, agora: float) -> deque:
        fila = self._falhas[chave]
        while fila and agora - fila[0] > self.janela:
            fila.popleft()
        return fila

    def bloqueado(self, chave: str) -> bool:
        with self._trava:
            return len(self._limpar(chave, time.monotonic())) >= self.maximo

    def registrar_falha(self, chave: str) -> None:
        with self._trava:
            self._limpar(chave, time.monotonic()).append(time.monotonic())

    def zerar(self, chave: str) -> None:
        with self._trava:
            self._falhas.pop(chave, None)


limitador_login = LimitadorTentativas(maximo=8, janela_segundos=15 * 60)
