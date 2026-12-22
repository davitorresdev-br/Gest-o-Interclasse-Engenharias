import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app import create_app  # noqa: E402
from app import db as dbmod  # noqa: E402
from app.seguranca import limitador_login  # noqa: E402
from seed import carregar_demo  # noqa: E402


@pytest.fixture
def app():
    app = create_app({"MONGODB_URI": "mongomock://", "MONGODB_DB": "teste", "SECRET_KEY": "chave-de-teste", "SITE_URL": "http://localhost:8443", "TESTING": True})
    carregar_demo(dbmod._clientes["mongomock://"]["teste"])
    limitador_login._falhas.clear()
    return app


@pytest.fixture
def db(app):
    return dbmod._clientes["mongomock://"]["teste"]


class Cliente:
    def __init__(self, flask_client):
        self.c = flask_client

    def _req(self, metodo, url, json=None):
        r = getattr(self.c, metodo)(url, json=json if json is not None else ({} if metodo != "get" else None))
        return r.status_code, r.get_json(silent=True)

    def get(self, url):
        return self._req("get", url)

    def post(self, url, json=None):
        return self._req("post", url, json)

    def put(self, url, json=None):
        return self._req("put", url, json)

    def patch(self, url, json=None):
        return self._req("patch", url, json)

    def delete(self, url):
        return self._req("delete", url)

    def entrar(self, email, perfil=None, senha="123456"):
        st, corpo = self.post("/api/auth/login", {"email": email, "senha": senha, "perfil": perfil})
        assert st == 200, corpo
        return corpo


@pytest.fixture
def cli(app):
    return Cliente(app.test_client())


@pytest.fixture
def novo_cli(app):
    return lambda: Cliente(app.test_client())
