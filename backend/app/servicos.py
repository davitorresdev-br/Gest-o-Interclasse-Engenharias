"""Conversão de documentos do Mongo para o formato que o front espera."""

from __future__ import annotations

from .db import get_db
from .regras import normalizar_email, ordem_no_dia


def equipe_publica(e: dict) -> dict:
    return {
        "id": e["_id"],
        "nome": e["nome"],
        "modalidade": e["modalidade"],
        "turma": e["turma"],
        "semestre": e["semestre"],
        "liderId": e["liderId"],
    }


def url_foto(m: dict) -> str | None:
    v = m.get("fotoVersao")
    return f"/api/membros/{m['_id']}/foto?v={v}" if v else None


def membro_publico(m: dict) -> dict:
    return {
        "id": m["_id"],
        "nome": m["nome"],
        "matricula": m["matricula"],
        "email": m.get("email") or "",
        "foto": url_foto(m),
        "equipeId": m["equipeId"],
        "funcao": m["funcao"],
    }


def partida_publica(p: dict) -> dict:
    return {
        "id": p["_id"],
        "modalidade": p["modalidade"],
        "rodada": p["rodada"],
        "data": p["data"],
        "hora": p.get("hora") or "",
        "local": p.get("local") or "",
        "timeA": p["timeA"],
        "timeB": p["timeB"],
        "placarA": p.get("placarA"),
        "placarB": p.get("placarB"),
        "status": p["status"],
        "cartoes": p.get("cartoes") or {"amarelos": 0, "vermelhos": 0},
    }


def conta_do_membro(m: dict, db=None) -> dict | None:
    """Conta de usuário correspondente a um membro do elenco (por e-mail ou matrícula)."""
    db = db if db is not None else get_db()
    filtros = []
    if m.get("email"):
        filtros.append({"email": normalizar_email(m["email"])})
    if m.get("matricula"):
        filtros.append({"matricula": m["matricula"]})
    return db.usuarios.find_one({"$or": filtros}) if filtros else None


def membros_da_conta(u: dict, db=None) -> list[dict]:
    """O caminho inverso de conta_do_membro: em que elencos a pessoa desta conta está."""
    db = db if db is not None else get_db()
    if not u.get("matricula"):  # contas institucionais (Comitê, Admin) não jogam
        return []
    return list(db.membros.find({"$or": [{"matricula": u["matricula"]}, {"email": u["email"]}]}))


def listar_equipes(db=None) -> list[dict]:
    db = db if db is not None else get_db()
    return [equipe_publica(e) for e in db.equipes.find().sort([("modalidade", 1), ("nome", 1)])]


def listar_partidas(db=None, modalidade: str | None = None) -> list[dict]:
    db = db if db is not None else get_db()
    filtro = {"modalidade": modalidade} if modalidade else {}
    return [partida_publica(p) for p in sorted(db.partidas.find(filtro), key=ordem_no_dia)]


def listar_destaques(db=None) -> list[dict]:
    db = db if db is not None else get_db()
    doc = db.destaques.find_one({"_id": "atual"})
    return doc["lista"] if doc else []
