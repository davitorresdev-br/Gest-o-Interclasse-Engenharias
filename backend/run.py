"""Servidor de desenvolvimento: python run.py  (porta 5000, a mesma do proxy do Vite).

Com MONGODB_URI=mongomock:// e CARREGAR_DEMO=1, sobe um banco em memória já com a demonstração.
"""

import os

from app import create_app

app = create_app()

if os.environ.get("CARREGAR_DEMO") == "1" and app.config["MONGODB_URI"].startswith("mongomock://"):
    from app import db as _db
    from seed import carregar_demo

    print("Banco em memória com dados de demonstração:", carregar_demo(_db._clientes[app.config["MONGODB_URI"]][app.config["MONGODB_DB"]]))

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=int(os.environ.get("PORTA", "5000")), debug=False)
