"""Servidor de produção (Discloud): API + site no mesmo endereço, porta 8080, com gevent.

O front compilado fica na pasta `site/` ao lado deste arquivo (o empacotar.py coloca lá).
Rotas /api/* vão para o Flask; qualquer outra rota devolve o arquivo pedido ou o index.html
(o React Router cuida das telas).
"""

from __future__ import annotations

if __name__ == "__main__":
    # gevent precisa entrar antes de qualquer outro import: deixa a rede e as filas cooperativas,
    # para as conexões ao vivo (/api/ao-vivo) não ocuparem uma thread cada
    from gevent import monkey

    monkey.patch_all()

import os
from pathlib import Path

from flask import abort, send_from_directory
from werkzeug.middleware.proxy_fix import ProxyFix

from app import create_app

SITE = Path(__file__).resolve().parent / "site"


def criar_app_producao(config: dict | None = None, pasta_site: Path = SITE):
    app = create_app(config)
    # A Discloud fica na frente como proxy HTTPS: confia no IP e no protocolo que ela repassa
    app.wsgi_app = ProxyFix(app.wsgi_app, x_for=1, x_proto=1)

    @app.get("/")
    @app.get("/<path:caminho>")
    def site(caminho: str = ""):
        if caminho.startswith("api/"):
            abort(404)
        arquivo = pasta_site / caminho
        if caminho and arquivo.is_file() and pasta_site in arquivo.resolve().parents:
            resp = send_from_directory(pasta_site, caminho)
            if caminho.startswith("assets/"):  # arquivos com hash no nome: cache longo
                resp.headers["Cache-Control"] = "public, max-age=31536000, immutable"
            return resp
        if caminho.startswith("assets/") or "." in caminho.rsplit("/", 1)[-1]:
            abort(404)  # arquivo estático inexistente não deve virar a página do site
        if not (pasta_site / "index.html").is_file():
            return "Site não compilado: rode empacotar.py", 503
        resp = send_from_directory(pasta_site, "index.html")
        resp.headers["Cache-Control"] = "no-cache"
        return resp

    return app


if __name__ == "__main__":
    from gevent.pywsgi import WSGIServer

    porta = int(os.environ.get("PORT", "8080"))
    print(f"Interclasse no ar em 0.0.0.0:{porta} (gevent, atualização ao vivo ativa)", flush=True)
    WSGIServer(("0.0.0.0", porta), criar_app_producao(), log=None).serve_forever()
