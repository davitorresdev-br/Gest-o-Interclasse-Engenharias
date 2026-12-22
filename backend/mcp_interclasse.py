"""Servidor MCP do Interclasse das Engenharias (somente leitura).

Dá ao Claude ferramentas com as regras do campeonato já aplicadas: classificação,
chaveamento 1º x 4º / 2º x 3º, elencos, inscrição por modalidade e auditoria dos dados.
Usa as mesmas funções da API (app/regras.py), então os números sempre batem com o site.

Variáveis: INTERCLASSE_MONGODB_URI (usuário só de leitura) e INTERCLASSE_DB (padrão: interclasse).
"""

from __future__ import annotations

import os
from collections import Counter, defaultdict
from datetime import date
from pathlib import Path
from typing import Annotated, Literal

from dotenv import load_dotenv
from mcp.server.mcpserver import MCPServer
from mcp.server.mcpserver.exceptions import ToolError
from mcp.types import ToolAnnotations
from pydantic import Field

from app.db import criar_cliente
from app.regras import (
    MODALIDADES, TURMAS, Status, calcular_classificacao, calcular_kpis, chaveamento, estatisticas_da_equipe,
    nome_modalidade, validar_data_partida,
)

load_dotenv(Path(__file__).resolve().parent / ".env.mcp")

mcp = MCPServer(
    name="interclasse",
    version="1.0.0",
    instructions=(
        "Dados do Interclasse das Engenharias (futsal e vôlei; turmas de Eng. da Computação, Produção e Software). "
        "Use para classificação, chaveamento, partidas, elencos, checar se uma matrícula pode entrar numa equipe "
        "e auditar inconsistências. Somente leitura: alterações são feitas pelo site. "
        "Evite expor matrículas e e-mails sem necessidade."
    ),
)

LEITURA = ToolAnnotations(read_only_hint=True, destructive_hint=False, idempotent_hint=True, open_world_hint=False)
Modalidade = Literal["futsal", "volei"]
_cliente = None


def _db():
    global _cliente
    uri = os.environ.get("INTERCLASSE_MONGODB_URI") or os.environ.get("MONGODB_URI")
    if not uri:
        raise ToolError("Configure INTERCLASSE_MONGODB_URI com a connection string de leitura do MongoDB.")
    if _cliente is None:
        _cliente = criar_cliente(uri)
    return _cliente[os.environ.get("INTERCLASSE_DB", "interclasse")]


def _equipes(db) -> list[dict]:
    return [{"id": e["_id"], **{k: e[k] for k in ("nome", "modalidade", "turma", "semestre", "liderId")}} for e in db.equipes.find()]


def _partidas(db) -> list[dict]:
    return [{**{k: v for k, v in p.items() if k != "_id"}, "id": p["_id"]} for p in db.partidas.find()]


def _achar_equipe(db, equipe: str, modalidade: str | None = None) -> dict:
    """Aceita o id ou parte do nome (ex.: 'Software 5', 'Eng. Computação · 3º')."""
    e = db.equipes.find_one({"_id": equipe})
    if e:
        return e
    termo = equipe.lower().replace("º", "").replace("semestre", "").replace("eng.", "").replace("·", " ")
    palavras = [p for p in termo.split() if p]
    candidatas = [
        x for x in db.equipes.find({"modalidade": modalidade} if modalidade else {})
        if all(p in x["nome"].lower().replace("º", "") for p in palavras)
    ]
    if len(candidatas) == 1:
        return candidatas[0]
    if not candidatas:
        raise ToolError(f"Nenhuma equipe encontrada para '{equipe}'. Use interclasse_equipes para ver os nomes.")
    nomes = ", ".join(f"{c['nome']} ({nome_modalidade(c['modalidade'])}, id {c['_id']})" for c in candidatas)
    raise ToolError(f"Mais de uma equipe corresponde a '{equipe}': {nomes}. Informe a modalidade ou o id.")


def _tabela(db, modalidade: str | None):
    equipes = _equipes(db)
    nomes = {e["id"]: e["nome"] for e in equipes}
    linhas = calcular_classificacao(_partidas(db), equipes)
    if modalidade:
        linhas = [l for l in linhas if l["modalidade"] == modalidade]
    pos = Counter()
    saida = []
    for l in linhas:
        pos[l["modalidade"]] += 1
        saida.append({"posicao": pos[l["modalidade"]], "equipe": nomes[l["equipeId"]], "equipeId": l["equipeId"],
                      "modalidade": nome_modalidade(l["modalidade"]), "jogos": l["j"], "vitorias": l["v"], "empates": l["e"],
                      "derrotas": l["d"], "pro": l["pro"], "contra": l["contra"], "saldo": l["pro"] - l["contra"], "pontos": l["pts"]})
    return saida, linhas, nomes


@mcp.tool(annotations=LEITURA)
def interclasse_resumo() -> dict:
    """Visão geral: KPIs do campeonato, equipes por modalidade, partidas ao vivo e as próximas agendadas."""
    db = _db()
    equipes, partidas = _equipes(db), _partidas(db)
    nomes = {e["id"]: e["nome"] for e in equipes}
    membros = list(db.membros.find({}, {"equipeId": 1, "matricula": 1}))
    fmt = lambda p: f"{nome_modalidade(p['modalidade'])} · {p['rodada']}ª rodada · {p['data']}: {nomes.get(p['timeA'])} x {nomes.get(p['timeB'])}"  # noqa: E731
    agendadas = sorted((p for p in partidas if p["status"] == Status.AGENDADA), key=lambda p: p["data"])
    return {
        "kpis": {k["rotulo"]: f"{k['valor']}{'/' + k['total'] if k.get('total') else ''} ({k['detalhe']})" for k in calcular_kpis(partidas, equipes, membros)},
        "equipes_por_modalidade": {nome_modalidade(m): n for m, n in Counter(e["modalidade"] for e in equipes).items()},
        "contas": {p: n for p, n in Counter(u["perfil"] for u in db.usuarios.find({}, {"perfil": 1})).items()},
        "no_comite": db.usuarios.count_documents({"$or": [{"perfil": "comite"}, {"comite": True}]}),
        "ao_vivo": [f"{fmt(p)} ({p['placarA']} x {p['placarB']})" for p in partidas if p["status"] == Status.AO_VIVO],
        "proximas": [fmt(p) for p in agendadas[:5]],
    }


@mcp.tool(annotations=LEITURA)
def interclasse_classificacao(
    modalidade: Annotated[Modalidade | None, Field(description="futsal ou volei; vazio = todas")] = None,
) -> list[dict]:
    """Classificação calculada das partidas encerradas: vitória 3 pts, empate 1 (só futsal).
    Desempate: pontos, depois vitórias, depois saldo."""
    return _tabela(_db(), modalidade)[0]


@mcp.tool(annotations=LEITURA)
def interclasse_chaveamento(modalidade: Modalidade) -> dict:
    """Confrontos da fase eliminatória pela classificação atual: 1º x 4º e 2º x 3º."""
    tabela, linhas, nomes = _tabela(_db(), modalidade)
    confrontos = chaveamento([l for l in linhas if l["modalidade"] == modalidade])
    if not confrontos:
        return {"modalidade": nome_modalidade(modalidade), "confrontos": [], "aviso": f"São necessárias 4 equipes; há {len(tabela)}."}
    return {
        "modalidade": nome_modalidade(modalidade),
        "confrontos": [
            {"jogo": c["titulo"], "equipe_a": f"{c['a']['pos']}º {nomes[c['a']['equipeId']]} ({c['a']['pts']} pts)",
             "equipe_b": f"{c['b']['pos']}º {nomes[c['b']['equipeId']]} ({c['b']['pts']} pts)"}
            for c in confrontos
        ],
    }


@mcp.tool(annotations=LEITURA)
def interclasse_partidas(
    modalidade: Annotated[Modalidade | None, Field(description="futsal ou volei")] = None,
    status: Annotated[Literal["agendada", "ao vivo", "encerrada"] | None, Field(description="Filtrar pelo status")] = None,
    equipe: Annotated[str | None, Field(description="Id ou parte do nome de uma equipe")] = None,
) -> list[dict]:
    """Partidas com nomes das equipes, data, horário, local, placar, status e cartões (futsal)."""
    db = _db()
    nomes = {e["_id"]: e["nome"] for e in db.equipes.find()}
    filtro: dict = {}
    if modalidade:
        filtro["modalidade"] = modalidade
    if status:
        filtro["status"] = status
    if equipe:
        eid = _achar_equipe(db, equipe, modalidade)["_id"]
        filtro["$or"] = [{"timeA": eid}, {"timeB": eid}]
    return [
        {"id": p["_id"], "modalidade": nome_modalidade(p["modalidade"]), "rodada": p["rodada"], "data": p["data"],
         "hora": p.get("hora") or None, "local": p.get("local") or None,
         "time_a": nomes.get(p["timeA"], p["timeA"]), "time_b": nomes.get(p["timeB"], p["timeB"]),
         "placar": f"{p['placarA']} x {p['placarB']}" if p.get("placarA") is not None else None, "status": p["status"],
         **({"cartoes": p.get("cartoes")} if p["modalidade"] == "futsal" else {})}
        for p in db.partidas.find(filtro).sort([("data", 1), ("rodada", 1)])
    ]


@mcp.tool(annotations=LEITURA)
def interclasse_equipes(
    modalidade: Annotated[Modalidade | None, Field(description="futsal ou volei")] = None,
    turma: Annotated[str | None, Field(description="Parte do nome da turma, ex.: Computação")] = None,
) -> list[dict]:
    """Equipes inscritas com líder, tamanho do elenco e quantas figurinhas já têm foto."""
    db = _db()
    lideres = {u["_id"]: u["nome"] for u in db.usuarios.find({"perfil": {"$in": ["lider", "membro"]}}, {"nome": 1})}
    elenco = defaultdict(lambda: [0, 0])
    for m in db.membros.find({}, {"equipeId": 1, "fotoVersao": 1}):
        elenco[m["equipeId"]][0] += 1
        elenco[m["equipeId"]][1] += 1 if m.get("fotoVersao") else 0
    filtro = {"modalidade": modalidade} if modalidade else {}
    return [
        {"id": e["_id"], "equipe": e["nome"], "modalidade": nome_modalidade(e["modalidade"]), "turma": e["turma"], "semestre": e["semestre"],
         "lider": lideres.get(e["liderId"], "—"), "membros": elenco[e["_id"]][0], "com_foto": elenco[e["_id"]][1]}
        for e in db.equipes.find(filtro).sort([("modalidade", 1), ("nome", 1)])
        if not turma or turma.lower() in e["turma"].lower()
    ]


@mcp.tool(annotations=LEITURA)
def interclasse_elenco(
    equipe: Annotated[str, Field(description="Id ou parte do nome da equipe, ex.: 'Software 5'")],
    modalidade: Annotated[Modalidade | None, Field(description="Ajuda a desambiguar o nome")] = None,
    incluir_matricula: Annotated[bool, Field(description="Mostrar o RA dos atletas (dado pessoal: só quando necessário)")] = False,
) -> dict:
    """Elenco (álbum de figurinhas) de uma equipe: função, se tem foto e se tem conta na plataforma."""
    db = _db()
    e = _achar_equipe(db, equipe, modalidade)
    contas_email = {u["email"] for u in db.usuarios.find({}, {"email": 1})}
    contas_ra = {u.get("matricula") for u in db.usuarios.find({}, {"matricula": 1}) if u.get("matricula")}
    membros = []
    for m in db.membros.find({"equipeId": e["_id"]}).sort("criadoEm", 1):
        item = {"nome": m["nome"], "funcao": m["funcao"], "tem_foto": bool(m.get("fotoVersao")),
                "tem_conta": bool((m.get("email") or "").lower() in contas_email or m["matricula"] in contas_ra)}
        if incluir_matricula:
            item["matricula"] = m["matricula"]
        membros.append(item)
    return {"equipe": e["nome"], "modalidade": nome_modalidade(e["modalidade"]), "turma": e["turma"], "membros": membros}


@mcp.tool(annotations=LEITURA)
def interclasse_verificar_inscricao(
    matricula: Annotated[str, Field(description="RA/matrícula do aluno")],
) -> dict:
    """Em quais equipes a matrícula está e em quais modalidades ainda pode se inscrever.
    Regra: no máximo uma equipe por modalidade; modalidades diferentes são permitidas."""
    db = _db()
    nomes = {e["_id"]: e["nome"] for e in db.equipes.find()}
    atuais = list(db.membros.find({"matricula": matricula.strip()}))
    ocupadas = {m["modalidade"] for m in atuais}
    return {
        "matricula": matricula.strip(),
        "equipes_atuais": [{"equipe": nomes.get(m["equipeId"]), "modalidade": nome_modalidade(m["modalidade"]), "funcao": m["funcao"]} for m in atuais],
        "pode_entrar_em": [nome_modalidade(m) for m in MODALIDADES if m not in ocupadas],
        "bloqueado_em": [nome_modalidade(m) for m in MODALIDADES if m in ocupadas],
        "tem_conta": bool(db.usuarios.find_one({"matricula": matricula.strip()})),
    }


@mcp.tool(annotations=LEITURA)
def interclasse_estatisticas_equipe(
    equipe: Annotated[str, Field(description="Id ou parte do nome da equipe")],
    modalidade: Annotated[Modalidade | None, Field(description="Ajuda a desambiguar o nome")] = None,
) -> dict:
    """Desempenho de uma equipe: jogos, vitórias, empates, derrotas, gols/sets e histórico rodada a rodada."""
    db = _db()
    e = _achar_equipe(db, equipe, modalidade)
    nomes = {x["_id"]: x["nome"] for x in db.equipes.find()}
    est = estatisticas_da_equipe(e["_id"], _partidas(db))
    if not est:
        return {"equipe": e["nome"], "aviso": "Ainda não há partidas encerradas para esta equipe."}
    for h in est["historico"]:
        h["adversario"] = nomes.get(h.pop("adversarioId"))
    est.pop("jogadores", None)
    return {"equipe": e["nome"], "modalidade": nome_modalidade(e["modalidade"]), **est}


@mcp.tool(annotations=LEITURA)
def interclasse_auditoria() -> dict:
    """Procura inconsistências nos dados: matrícula em duas equipes da mesma modalidade, equipe sem líder no
    elenco, líder com duas equipes na mesma modalidade, partidas fora de sábado ou em novembro, empate no vôlei,
    partidas com equipe inexistente ou de outra modalidade, turmas fora das três participantes."""
    db = _db()
    equipes = {e["_id"]: e for e in db.equipes.find()}
    problemas: list[str] = []

    por_mod = defaultdict(set)
    for m in db.membros.find():
        chave = (m["modalidade"], m["matricula"])
        por_mod[chave].add(m["equipeId"])
        if m["equipeId"] not in equipes:
            problemas.append(f"Membro {m['nome']} aponta para equipe inexistente ({m['equipeId']}).")
    for (mod, ra), eqs in por_mod.items():
        if len(eqs) > 1:
            problemas.append(f"Matrícula {ra} está em {len(eqs)} equipes de {nome_modalidade(mod)}: " + ", ".join(equipes[e]["nome"] for e in eqs if e in equipes))

    lideres_no_elenco = {m["equipeId"] for m in db.membros.find({"funcao": "lider"})}
    contagem_lider = Counter((e["liderId"], e["modalidade"]) for e in equipes.values())
    for e in equipes.values():
        if e["_id"] not in lideres_no_elenco:
            problemas.append(f"Equipe {e['nome']} ({nome_modalidade(e['modalidade'])}) não tem líder no elenco.")
        if not db.usuarios.find_one({"_id": e["liderId"]}):
            problemas.append(f"Equipe {e['nome']} tem liderId sem conta correspondente.")
        if e["turma"] not in TURMAS:
            problemas.append(f"Equipe {e['nome']} é de uma turma fora das participantes: {e['turma']}.")
    for (lider, mod), n in contagem_lider.items():
        if n > 1:
            problemas.append(f"Líder {lider} lidera {n} equipes de {nome_modalidade(mod)}.")

    for p in db.partidas.find():
        rotulo = f"Partida {p['_id']} ({nome_modalidade(p['modalidade'])}, {p['data']})"
        erro = validar_data_partida(p["data"])
        if erro:
            problemas.append(f"{rotulo}: {erro}")
        for t in (p["timeA"], p["timeB"]):
            if t not in equipes:
                problemas.append(f"{rotulo}: equipe {t} não existe.")
            elif equipes[t]["modalidade"] != p["modalidade"]:
                problemas.append(f"{rotulo}: {equipes[t]['nome']} é de outra modalidade.")
        if p["modalidade"] == "volei" and p["status"] == Status.ENCERRADA and p.get("placarA") == p.get("placarB"):
            problemas.append(f"{rotulo}: vôlei encerrado com empate.")
        if p["status"] == Status.ENCERRADA and p.get("placarA") is None:
            problemas.append(f"{rotulo}: encerrada sem placar.")
        if p["status"] == Status.AGENDADA and p["data"] < date.today().isoformat():
            problemas.append(f"{rotulo}: data já passou e continua agendada.")

    return {"ok": not problemas, "problemas": problemas, "verificado": {"equipes": len(equipes), "partidas": db.partidas.count_documents({}), "membros": db.membros.count_documents({})}}


if __name__ == "__main__":
    mcp.run("stdio")
