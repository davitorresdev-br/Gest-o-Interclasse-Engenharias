"""Regras de negócio do Interclasse, sem dependência de Flask.

Usadas pela API e pelo servidor MCP, para que os dois calculem tudo do mesmo jeito.
Espelham o que o front já fazia em src/data/constantes.js e src/services/calculos.js.
"""

from __future__ import annotations

import re
from datetime import date

MODALIDADES = {"futsal": "Futsal", "volei": "Vôlei"}
UNIDADE = {"futsal": "Gols", "volei": "Sets"}
TURMAS = ["Engenharia da Computação", "Engenharia de Produção", "Engenharia de Software"]
SEMESTRES = range(1, 11)


class Perfis:
    MEMBRO = "membro"
    LIDER = "lider"
    COMITE = "comite"
    ADMIN = "admin"


class Status:
    AGENDADA = "agendada"
    AO_VIVO = "ao vivo"
    ENCERRADA = "encerrada"
    TODOS = ("agendada", "ao vivo", "encerrada")


TURMA_CURTA = {
    "Engenharia da Computação": "Eng. Computação",
    "Engenharia de Produção": "Eng. Produção",
    "Engenharia de Software": "Eng. Software",
}

RE_MATRICULA = re.compile(r"^\d{6,12}$")
RE_HORA = re.compile(r"^([01]\d|2[0-3]):[0-5]\d$")
LOCAL_MAX = 60
RE_EMAIL = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")

MSG_DUPLICADO_MODALIDADE = "Este membro já está cadastrado em uma equipe desta modalidade"


def nome_modalidade(mod: str) -> str:
    return MODALIDADES.get(mod, mod)


def nome_equipe_por_semestre(turma: str, semestre: int) -> str:
    return f"{TURMA_CURTA.get(turma, turma)} · {semestre}º Semestre"


def normalizar_email(email: str) -> str:
    return (email or "").strip().lower()


def limpar_nome(nome: str) -> str:
    return re.sub(r"\s+", " ", (nome or "").strip())


def validar_data_partida(texto: str) -> str | None:
    """Regulamento: jogos apenas aos sábados e nunca em novembro (Semana das Engenharias).
    Devolve a mensagem de erro, ou None se a data for válida."""
    try:
        d = date.fromisoformat(texto)
    except (TypeError, ValueError):
        return "Informe uma data válida (AAAA-MM-DD)."
    if d.weekday() != 5:
        return "As partidas acontecem apenas aos sábados."
    if d.month == 11:
        return "Não há jogos em novembro (Semana das Engenharias)."
    return None


def validar_agenda(hora, local) -> str | None:
    """Horário e local são opcionais (o Comitê pode definir depois), mas se vierem precisam ser válidos.
    Devolve a mensagem de erro, ou None."""
    if hora and not (isinstance(hora, str) and RE_HORA.match(hora)):
        return "Informe um horário válido (HH:MM)."
    if local and not (isinstance(local, str) and len(limpar_nome(local)) <= LOCAL_MAX):
        return f"O local pode ter no máximo {LOCAL_MAX} caracteres."
    return None


def ordem_no_dia(p: dict) -> tuple:
    """Data, horário (sem horário definido fica por último) e rodada."""
    return (p["data"], p.get("hora") or "99:99", p["rodada"])


# ---------------------------------------------------------------- estatísticas

def _encerradas(partidas):
    return [p for p in partidas if p.get("status") == Status.ENCERRADA and p.get("placarA") is not None and p.get("placarB") is not None]


def calcular_classificacao(partidas: list[dict], equipes: list[dict]) -> list[dict]:
    """Vitória 3 pontos, empate 1 (só ocorre no futsal), derrota 0.
    Desempate: pontos > vitórias > saldo."""
    tabela = {
        e["id"]: {"equipeId": e["id"], "modalidade": e["modalidade"], "j": 0, "v": 0, "e": 0, "d": 0, "pro": 0, "contra": 0, "pts": 0}
        for e in equipes
    }
    for p in _encerradas(partidas):
        a, b = tabela.get(p["timeA"]), tabela.get(p["timeB"])
        if not a or not b:
            continue
        pa, pb = p["placarA"], p["placarB"]
        a["j"] += 1
        b["j"] += 1
        a["pro"] += pa
        a["contra"] += pb
        b["pro"] += pb
        b["contra"] += pa
        if pa > pb:
            a["v"] += 1; b["d"] += 1; a["pts"] += 3
        elif pb > pa:
            b["v"] += 1; a["d"] += 1; b["pts"] += 3
        else:
            a["e"] += 1; b["e"] += 1; a["pts"] += 1; b["pts"] += 1
    return sorted(tabela.values(), key=lambda t: (-t["pts"], -t["v"], -(t["pro"] - t["contra"])))


def calcular_kpis(partidas: list[dict], equipes: list[dict], membros: list[dict]) -> list[dict]:
    fim = _encerradas(partidas)
    amarelos = sum((p.get("cartoes") or {}).get("amarelos", 0) for p in partidas)
    vermelhos = sum((p.get("cartoes") or {}).get("vermelhos", 0) for p in partidas)
    placares = sum(p["placarA"] + p["placarB"] for p in fim)
    ids = {e["id"] for e in equipes}
    atletas = len({m["matricula"] for m in membros if m.get("equipeId") in ids})
    modalidades = len({e["modalidade"] for e in equipes})
    pct = round(len(fim) / len(partidas) * 100) if partidas else 0
    media = f"média de {placares / len(fim):.1f} por jogo".replace(".", ",") if fim else "sem jogos encerrados"
    return [
        {"id": "equipes", "rotulo": "Equipes inscritas", "valor": str(len(equipes)), "detalhe": f"{modalidades} modalidades"},
        {"id": "partidas", "rotulo": "Partidas realizadas", "valor": str(len(fim)), "total": str(len(partidas)), "detalhe": f"{pct}% da tabela"},
        {"id": "gols", "rotulo": "Gols/sets", "valor": str(placares), "detalhe": media},
        {"id": "participantes", "rotulo": "Participantes", "valor": str(atletas), "detalhe": "atletas cadastrados"},
        {"id": "cartoes", "rotulo": "Cartões", "valor": str(amarelos + vermelhos), "detalhe": f"{amarelos} amarelos · {vermelhos} vermelhos"},
    ]


def estatisticas_da_equipe(equipe_id: str, partidas: list[dict]) -> dict | None:
    """Estatísticas privadas de uma equipe, derivadas das partidas encerradas.
    Os cartões são lançados por partida (somando as duas equipes), então o total
    exibido é o das partidas em que a equipe jogou."""
    jogos = sorted(
        (p for p in _encerradas(partidas) if equipe_id in (p["timeA"], p["timeB"])),
        key=lambda p: (p.get("rodada", 0), p.get("data", "")),
    )
    if not jogos:
        return None
    k = {"jogos": 0, "vitorias": 0, "empates": 0, "derrotas": 0, "golsPro": 0, "golsContra": 0, "amarelos": 0, "vermelhos": 0}
    historico = []
    for p in jogos:
        casa = p["timeA"] == equipe_id
        pro, contra = (p["placarA"], p["placarB"]) if casa else (p["placarB"], p["placarA"])
        resultado = "vitoria" if pro > contra else "derrota" if pro < contra else "empate"
        k["jogos"] += 1
        k[{"vitoria": "vitorias", "derrota": "derrotas", "empate": "empates"}[resultado]] += 1
        k["golsPro"] += pro
        k["golsContra"] += contra
        k["amarelos"] += (p.get("cartoes") or {}).get("amarelos", 0)
        k["vermelhos"] += (p.get("cartoes") or {}).get("vermelhos", 0)
        historico.append({
            "partidaId": p["id"],
            "rodada": p.get("rodada"),
            "adversarioId": p["timeB"] if casa else p["timeA"],
            "placar": f"{pro} x {contra}",
            "resultado": resultado,
        })
    return {"kpis": k, "historico": historico, "jogadores": []}


def chaveamento(classificacao_modalidade: list[dict]) -> list[dict]:
    """Confronto direto por colocação: 1º x 4º e 2º x 3º."""
    t = classificacao_modalidade
    if len(t) < 4:
        return []
    return [
        {"titulo": "Semifinal 1 · 1º x 4º", "a": {**t[0], "pos": 1}, "b": {**t[3], "pos": 4}},
        {"titulo": "Semifinal 2 · 2º x 3º", "a": {**t[1], "pos": 2}, "b": {**t[2], "pos": 3}},
    ]
