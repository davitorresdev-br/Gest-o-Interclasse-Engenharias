"""Atualização ao vivo (SSE): quem acompanha recebe um aviso quando o Comitê mexe nas partidas."""

import json

from app.ao_vivo import Transmissor, transmissor

COMITE = "comite@senac.edu.br"
LIDER = "davi.torres@senac.edu.br"


def _abrir(app):
    resp = app.test_client().get("/api/ao-vivo", buffered=False)
    assert resp.status_code == 200 and resp.mimetype == "text/event-stream"
    assert "no-cache" in resp.headers["Cache-Control"] and resp.headers["X-Accel-Buffering"] == "no"
    it = iter(resp.response)
    assert next(it).startswith(b"retry:")
    assert next(it).startswith(b"event: conectado")
    return resp, it


def _evento(it) -> dict:
    bloco = next(it).decode()
    assert bloco.startswith("event: atualizacao"), bloco
    return json.loads(bloco.split("data: ", 1)[1])


def test_aviso_ao_salvar_placar(app, cli):
    resp, it = _abrir(app)
    antes = transmissor.conectados
    assert antes >= 1
    cli.entrar(COMITE, "comite")
    p = cli.get("/api/partidas")[1][0]
    st, _ = cli.put(f"/api/partidas/{p['id']}", {"placarA": 9, "placarB": 8, "status": "ao vivo", "cartoes": p["cartoes"]})
    assert st == 200
    assert _evento(it)["tipo"] == "partidas"
    resp.close()  # fechar a conexão libera a vaga
    assert transmissor.conectados == antes - 1


def test_aviso_ao_restaurar(app, cli):
    cli.entrar(COMITE, "comite")
    assert cli.delete("/api/partidas/p1")[0] == 200
    resp, it = _abrir(app)
    assert cli.post("/api/partidas/p1/restaurar")[0] == 200
    assert _evento(it)["tipo"] == "partidas"
    resp.close()


def test_falha_ou_leitura_nao_avisa(app, cli):
    resp, it = _abrir(app)
    cli.entrar(LIDER, "lider")
    p = cli.get("/api/partidas")[1][0]
    assert cli.put(f"/api/partidas/{p['id']}", {"placarA": 1, "placarB": 0, "status": "ao vivo"})[0] == 403
    cli.entrar(COMITE, "comite")
    cli.put("/api/estatisticas/destaques", {"destaques": []})
    assert _evento(it)["tipo"] == "estatisticas"  # o 403 e os GETs não geraram aviso antes deste
    resp.close()


def test_limite_de_conexoes():
    t = Transmissor(limite=1)
    q = t.inscrever()
    assert q is not None and t.inscrever() is None
    t.publicar("partidas")
    assert q.get_nowait()["tipo"] == "partidas"
    t.sair(q)
    assert t.conectados == 0
