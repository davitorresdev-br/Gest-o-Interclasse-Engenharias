"""Atualização ao vivo (Server-Sent Events).

Quem está na página pública abre uma conexão em GET /api/ao-vivo e recebe um aviso sempre que
o Comitê cria, edita ou exclui uma partida (ou muda equipes/destaques). O aviso só diz O QUE mudou;
a página busca os dados de novo pelas rotas públicas de sempre, então nada sensível trafega aqui.

Funciona com um único processo do servidor (o caso da Discloud). Em produção o servidor roda com
gevent, que mantém milhares de conexões abertas sem gastar uma thread do sistema por pessoa.
"""

from __future__ import annotations

import json
import queue
import re
import threading
import time

from flask import Blueprint, Response, request

from .erros import ErroAPI

bp = Blueprint("ao_vivo", __name__)

PING_S = 20  # comentário periódico: mantém a conexão viva em proxies (Discloud/Cloudflare)
DURACAO_MAX_S = 30 * 60  # recicla a conexão; o navegador reconecta sozinho
LIMITE_CONEXOES = 3000

# Alterações que interessam a quem acompanha (só respostas de sucesso)
_GATILHOS = [
    (re.compile(r"^/api/partidas(/[^/]+(/restaurar)?)?$"), "partidas"),
    (re.compile(r"^/api/estatisticas/destaques$"), "estatisticas"),
    (re.compile(r"^/api/equipes(/[^/]+)?$"), "equipes"),
]


class Transmissor:
    def __init__(self, limite: int = LIMITE_CONEXOES):
        self._inscritos: set[queue.Queue] = set()
        self._trava = threading.Lock()
        self.limite = limite
        self.versao = 0

    def inscrever(self) -> queue.Queue | None:
        with self._trava:
            if len(self._inscritos) >= self.limite:
                return None
            q: queue.Queue = queue.Queue(maxsize=50)
            self._inscritos.add(q)
            return q

    def sair(self, q: queue.Queue) -> None:
        with self._trava:
            self._inscritos.discard(q)

    def publicar(self, tipo: str) -> None:
        with self._trava:
            self.versao += 1
            evento = {"tipo": tipo, "versao": self.versao}
            for q in self._inscritos:
                try:
                    q.put_nowait(evento)
                except queue.Full:
                    pass  # cliente lento: ele recarrega tudo no próximo aviso de qualquer jeito

    @property
    def conectados(self) -> int:
        with self._trava:
            return len(self._inscritos)


transmissor = Transmissor()


def _sse(evento: str, dados: dict) -> str:
    return f"event: {evento}\ndata: {json.dumps(dados, ensure_ascii=False)}\n\n"


@bp.get("/ao-vivo")
def fluxo():
    q = transmissor.inscrever()
    if q is None:
        raise ErroAPI("Muitas pessoas conectadas agora. A página continua atualizando a cada 30 segundos.", 503)

    def gerar():
        inicio = time.monotonic()
        try:
            yield "retry: 5000\n\n"  # se cair, o navegador tenta de novo em 5 s
            yield _sse("conectado", {"versao": transmissor.versao})
            while time.monotonic() - inicio < DURACAO_MAX_S:
                try:
                    evento = q.get(timeout=PING_S)
                except queue.Empty:
                    yield ": ping\n\n"
                    continue
                yield _sse("atualizacao", evento)
        finally:
            transmissor.sair(q)

    return Response(
        gerar(),
        mimetype="text/event-stream",
        headers={"Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no"},
    )


def registrar(app) -> None:
    app.register_blueprint(bp, url_prefix="/api")

    @app.after_request
    def avisar_mudanca(resp):
        if request.method in ("POST", "PUT", "PATCH", "DELETE") and resp.status_code < 400:
            for padrao, tipo in _GATILHOS:
                if padrao.match(request.path):
                    transmissor.publicar(tipo)
                    break
        return resp
