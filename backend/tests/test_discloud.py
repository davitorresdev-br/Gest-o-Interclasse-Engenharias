"""Servidor de produção (site + API) e MCP da Discloud com a API simulada."""

import json
import zipfile

import pytest
from mcp.client import Client

import empacotar
import mcp_discloud
from servidor import criar_app_producao


# ------------------------------------------------------------------ servidor de produção

@pytest.fixture
def site(tmp_path):
    (tmp_path / "assets").mkdir()
    (tmp_path / "index.html").write_text("<html>INTERCLASSE</html>")
    (tmp_path / "assets" / "app-123.js").write_text("console.log(1)")
    app = criar_app_producao({"MONGODB_URI": "mongomock://", "MONGODB_DB": "t", "SECRET_KEY": "x"}, pasta_site=tmp_path)
    return app.test_client()


def test_serve_site_api_e_rotas_do_react(site):
    assert b"INTERCLASSE" in site.get("/").data
    assert b"INTERCLASSE" in site.get("/lider/cadastro").data  # rota do React -> index.html
    r = site.get("/assets/app-123.js")
    assert r.status_code == 200 and "immutable" in r.headers["Cache-Control"]
    assert site.get("/api/saude").get_json() == {"ok": True}
    assert site.get("/api/nao-existe").status_code == 404  # API não cai no index.html
    assert b"INTERCLASSE" in site.get("/../../etc/passwd").data  # sem path traversal


# ------------------------------------------------------------------ empacotamento

def test_empacotar_valida_configuracao():
    env_ok = {"MONGODB_URI": "mongodb+srv://u:p@h/", "MONGODB_DB": "interclasse", "SECRET_KEY": "k", "FLASK_ENV_PRODUCAO": "1"}
    assert empacotar.validar(env_ok, {"TYPE": "site", "ID": "interclasse"}) == []
    erros = empacotar.validar({**env_ok, "FLASK_ENV_PRODUCAO": "0", "MONGODB_URI": "mongomock://"}, {"TYPE": "bot", "ID": "<sub>"})
    assert len(erros) == 3


def test_empacotar_gera_zip(tmp_path, monkeypatch):
    back = tmp_path / "backend"
    (back / "app").mkdir(parents=True)
    (back / "app" / "__init__.py").write_text("")
    for n in ("servidor.py", "seed.py", "dados_demo.json"):
        (back / n).write_text("x")
    (back / ".env.producao").write_text("MONGODB_URI=mongodb+srv://u:p@h/\nMONGODB_DB=interclasse\nSECRET_KEY=k\nFLASK_ENV_PRODUCAO=1\n")
    (back / "discloud.config").write_text("NAME=Interclasse\nTYPE=site\nMAIN=servidor.py\nRAM=512\nID=interclasse\n")
    (back / "_build_site").mkdir()
    (back / "_build_site" / "index.html").write_text("<html/>")
    monkeypatch.setattr(empacotar, "BACKEND", back)
    monkeypatch.setattr(empacotar, "SAIDA", back / "_deploy")
    monkeypatch.setattr(empacotar, "ZIP", back / "x.zip")
    z = empacotar.empacotar(sem_build=True)
    nomes = set(zipfile.ZipFile(z).namelist())
    assert {"servidor.py", "discloud.config", ".env", "requirements.txt", "site/index.html", "app/__init__.py"} <= nomes
    requisitos = zipfile.ZipFile(z).read("requirements.txt").decode()
    assert "gevent" in requisitos and "webauthn" in requisitos
    assert "SITE_URL=https://interclasse.discloud.dev" in zipfile.ZipFile(z).read(".env").decode()  # passkey presa a este endereço


# ------------------------------------------------------------------ MCP da Discloud (API simulada)

class Resp:
    def __init__(self, dados, status=200):
        self._d, self.status_code, self.text = dados, status, json.dumps(dados)

    def json(self):
        return self._d


@pytest.fixture
def api(monkeypatch, tmp_path):
    chamadas = []
    respostas = {
        ("GET", "/user"): {"status": "ok", "user": {"plan": "Platinum", "totalRamMb": 1024, "ramUsedMb": 512, "apps": ["123"],
                                                     "subdomains": ["interclasse"]}},
        ("GET", "/app/123/status"): {"status": "ok", "apps": {"id": "123", "container": "Online", "memory": "120MB/512MB"}},
        ("GET", "/app/123/logs"): {"status": "ok", "apps": {"id": "123", "terminal": {"big": "\n".join(f"linha {i}" for i in range(200)), "url": "https://x"}}},
        ("PUT", "/app/123/restart"): {"status": "ok", "message": "reiniciado"},
        ("PUT", "/app/123/stop"): {"status": "ok", "message": "parado"},
        ("PUT", "/app/123/ram"): {"status": "ok", "message": "ram alterada"},
    }

    def fake(metodo, url, headers=None, timeout=None, **kw):
        caminho = url.replace(mcp_discloud.API, "")
        chamadas.append((metodo, caminho, headers))
        if headers.get("api-token") != "tok":
            return Resp({"status": "error", "message": "unauthorized"}, 401)
        return Resp(respostas.get((metodo, caminho), {"status": "error", "message": "not found"}), 200 if (metodo, caminho) in respostas else 404)

    monkeypatch.setattr(mcp_discloud.requests, "request", fake)
    monkeypatch.setenv("DISCLOUD_TOKEN", "tok")
    monkeypatch.setenv("DISCLOUD_APP_ID", "123")
    monkeypatch.setattr(mcp_discloud, "_subdominio", lambda: "interclasse")
    monkeypatch.setattr(mcp_discloud, "_endereco", lambda sub: f"https://{sub}.discloud.dev")
    return chamadas


async def chamar(nome, args=None):
    async with Client(mcp_discloud.mcp) as c:
        r = await c.call_tool(nome, args or {})
        if r.is_error:
            return {"erro": r.content[0].text}
        d = r.structured_content or json.loads(r.content[0].text)
        return d


async def test_status_logs_conta(api):
    assert (await chamar("discloud_status"))["container"] == "Online"
    logs = await chamar("discloud_logs", {"linhas": 10})
    assert logs["logs"].splitlines()[-1] == "linha 199" and len(logs["logs"].splitlines()) == 10
    assert (await chamar("discloud_conta"))["plano"] == "Platinum"
    assert all(h["api-token"] == "tok" for _, _, h in api)


async def test_parar_e_publicar_exigem_confirmacao(api):
    r = await chamar("discloud_parar")
    assert r["executado"] is False and not any(c[1].endswith("/stop") for c in api)
    assert (await chamar("discloud_parar", {"confirmar": True}))["resultado"] == "parado"
    p = await chamar("discloud_publicar")
    assert p["executado"] is False and "atualizar o app 123" in p["plano"] and "interclasse.discloud.dev" in p["plano"]


async def test_publicar_recusa_subdominio_nao_criado(api, monkeypatch):
    monkeypatch.setattr(mcp_discloud, "_subdominio", lambda: "outro-nome")
    assert "não está criado na conta" in (await chamar("discloud_publicar", {"confirmar": True}))["erro"]


async def test_token_invalido(api, monkeypatch):
    monkeypatch.setenv("DISCLOUD_TOKEN", "errado")
    assert "Token da Discloud inválido" in (await chamar("discloud_status"))["erro"]


async def test_sem_token(monkeypatch):
    monkeypatch.delenv("DISCLOUD_TOKEN", raising=False)
    assert "DISCLOUD_TOKEN" in (await chamar("discloud_status"))["erro"]


async def test_ajustar_ram(api, monkeypatch, tmp_path):
    cfg = tmp_path / "discloud.config"
    cfg.write_text("TYPE=site\nRAM=512\nID=interclasse\n", encoding="utf-8")
    monkeypatch.setattr(mcp_discloud, "BACKEND", tmp_path)
    r = await chamar("discloud_ajustar_ram", {"mb": 2048})
    assert r["resultado"] == "ram alterada" and "RAM=2048" in cfg.read_text()
    assert "erro" in await chamar("discloud_ajustar_ram", {"mb": 100})
