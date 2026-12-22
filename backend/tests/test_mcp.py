"""Testes do servidor MCP, chamando as ferramentas pelo protocolo (cliente em memória)."""

import json

import mongomock
import pytest
from mcp.client import Client

import mcp_interclasse
from seed import carregar_demo


@pytest.fixture
def banco(monkeypatch):
    cliente = mongomock.MongoClient()
    carregar_demo(cliente["interclasse"])
    monkeypatch.setenv("INTERCLASSE_MONGODB_URI", "mongomock://")
    monkeypatch.setattr(mcp_interclasse, "_cliente", cliente)
    return cliente["interclasse"]


async def chamar(nome, args=None):
    async with Client(mcp_interclasse.mcp) as c:
        r = await c.call_tool(nome, args or {})
        if r.is_error:
            return {"erro": r.content[0].text}
        dados = r.structured_content or json.loads(r.content[0].text)
        return dados["result"] if isinstance(dados, dict) and set(dados) == {"result"} else dados


async def test_lista_ferramentas(banco):
    async with Client(mcp_interclasse.mcp) as c:
        nomes = {t.name for t in (await c.list_tools()).tools}
    assert {"interclasse_classificacao", "interclasse_chaveamento", "interclasse_auditoria", "interclasse_verificar_inscricao"} <= nomes


async def test_classificacao_e_chaveamento(banco):
    tab = await chamar("interclasse_classificacao", {"modalidade": "futsal"})
    assert tab[0]["equipe"] == "Eng. Software · 5º Semestre" and tab[0]["pontos"] == 6
    ch = await chamar("interclasse_chaveamento", {"modalidade": "futsal"})
    assert ch["confrontos"][0]["jogo"].startswith("Semifinal 1") and "1º Eng. Software" in ch["confrontos"][0]["equipe_a"]


async def test_elenco_por_nome_sem_matricula(banco):
    r = await chamar("interclasse_elenco", {"equipe": "Software 5", "modalidade": "futsal"})
    assert r["equipe"] == "Eng. Software · 5º Semestre" and "matricula" not in r["membros"][0]
    ambiguo = await chamar("interclasse_elenco", {"equipe": "Software 5"})
    assert "Mais de uma equipe" in ambiguo["erro"]


async def test_verificar_inscricao(banco):
    r = await chamar("interclasse_verificar_inscricao", {"matricula": "2023102186"})  # Eduarda, futsal e2
    assert r["bloqueado_em"] == ["Futsal"] and r["pode_entrar_em"] == ["Vôlei"]


async def test_auditoria_acha_problema_plantado(banco):
    limpa = await chamar("interclasse_auditoria")
    base = set(limpa["problemas"])
    banco.partidas.insert_one({"_id": "px", "modalidade": "volei", "rodada": 9, "data": "2027-11-03", "timeA": "e5", "timeB": "e1",
                               "placarA": 1, "placarB": 1, "status": "encerrada", "cartoes": {}})
    novos = set((await chamar("interclasse_auditoria"))["problemas"]) - base
    texto = " ".join(novos)
    assert "sábados" in texto and "outra modalidade" in texto and "empate" in texto


async def test_resumo(banco):
    r = await chamar("interclasse_resumo")
    assert r["equipes_por_modalidade"] == {"Futsal": 4, "Vôlei": 4} and r["ao_vivo"]


async def test_partidas_trazem_horario_e_local(banco):
    banco.partidas.update_one({"_id": "p1"}, {"$set": {"hora": "14:30", "local": "Quadra 1"}})
    p1 = next(p for p in await chamar("interclasse_partidas") if p["id"] == "p1")
    assert (p1["hora"], p1["local"]) == ("14:30", "Quadra 1")
