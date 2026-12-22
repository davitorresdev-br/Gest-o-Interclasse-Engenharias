"""Popula o banco.

  python seed.py demo           -> dados de demonstração (os mesmos mocks do front), senha 123456
                                   Recusa rodar no banco "interclasse" (produção) sem --forcar.
  python seed.py institucional  -> cria a conta do Comitê e a do Administrador, pedindo as senhas
                                   (--so-admin cria apenas o Administrador)
"""

from __future__ import annotations

import argparse
import getpass
import json
import os
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

from dotenv import load_dotenv
from werkzeug.security import generate_password_hash

from app.db import criar_cliente, preparar_indices
from app.regras import Perfis, nome_equipe_por_semestre

AQUI = Path(__file__).resolve().parent


def _db():
    load_dotenv(AQUI / ".env")
    uri = os.environ.get("MONGODB_URI", "mongomock://")
    nome = os.environ.get("MONGODB_DB", "interclasse")
    return criar_cliente(uri)[nome], nome


def carregar_demo(db) -> dict:
    dados = json.loads((AQUI / "dados_demo.json").read_text(encoding="utf-8"))
    base = datetime.now(timezone.utc).replace(tzinfo=None)
    for col in ("usuarios", "equipes", "membros", "partidas", "partidas_excluidas", "destaques", "fotos", "codigos_redefinicao", "passkeys", "desafios"):
        db[col].delete_many({})
    preparar_indices(db)

    senha = generate_password_hash("123456")
    usuarios = {}
    for u in dados["usuarios"]:
        doc = {"_id": u["id"], "nome": u["nome"], "email": u["email"].lower(), "matricula": u.get("matricula"), "turma": u.get("turma"),
               "semestre": u.get("semestre"), "perfil": u["perfil"], "senhaHash": senha, "versaoSessao": 0, "criadoEm": base}
        usuarios[u["id"]] = doc
    db.usuarios.insert_many(list(usuarios.values()))

    equipes = {}
    for e in dados["equipes"]:
        equipes[e["id"]] = {"_id": e["id"], "nome": nome_equipe_por_semestre(e["turma"], e["semestre"]), "modalidade": e["modalidade"],
                            "turma": e["turma"], "semestre": e["semestre"], "liderId": e["liderId"], "criadoEm": base}
    db.equipes.insert_many(list(equipes.values()))

    membros = []
    for i, m in enumerate(dados["membros"]):
        eq = equipes[m["equipeId"]]
        matricula = m["matricula"]
        if m["funcao"] == "lider":  # o registro do líder usa a matrícula da conta dele
            matricula = usuarios[eq["liderId"]]["matricula"]
        membros.append({"_id": m["id"], "equipeId": eq["_id"], "modalidade": eq["modalidade"], "nome": m["nome"], "matricula": matricula,
                        "email": m.get("email") or "", "funcao": m["funcao"], "fotoVersao": None, "criadoEm": base + timedelta(seconds=i)})
    db.membros.insert_many(membros)

    db.partidas.insert_many([{**{k: v for k, v in p.items() if k != "id"}, "_id": p["id"]} for p in dados["partidas"]])
    db.destaques.insert_one({"_id": "atual", "lista": dados["destaques"]})
    return {"usuarios": len(usuarios), "equipes": len(equipes), "membros": len(membros), "partidas": len(dados["partidas"])}


def criar_institucionais(db, senha_comite: str | None, senha_admin: str) -> list[str]:
    preparar_indices(db)
    criadas = []
    contas = [("admin@senac.edu.br", "Administrador", Perfis.ADMIN, senha_admin)]
    if senha_comite:
        contas.insert(0, ("comite@senac.edu.br", "Comitê das Engenharias", Perfis.COMITE, senha_comite))
    for email, nome, perfil, senha in contas:
        if db.usuarios.find_one({"email": email}):
            continue
        db.usuarios.insert_one({"_id": f"inst-{perfil}", "nome": nome, "email": email, "matricula": None, "turma": None, "semestre": None,
                                "perfil": perfil, "senhaHash": generate_password_hash(senha), "versaoSessao": 0,
                                "criadoEm": datetime.now(timezone.utc).replace(tzinfo=None)})
        criadas.append(email)
    return criadas


def _pedir_senha(rotulo: str) -> str:
    while True:
        s = getpass.getpass(f"Senha para {rotulo} (mín. 10 caracteres): ")
        if len(s) >= 10 and s == getpass.getpass("Repita a senha: "):
            return s
        print("Senhas diferentes ou curtas demais. Tente de novo.")


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("comando", choices=["demo", "institucional"])
    p.add_argument("--forcar", action="store_true", help="permite carregar a demo no banco de produção")
    p.add_argument("--so-admin", action="store_true", help="institucional: cria só a conta do Admin")
    a = p.parse_args()
    db, nome = _db()
    if a.comando == "demo":
        if nome == "interclasse" and not a.forcar:
            sys.exit("Recusado: MONGODB_DB=interclasse é o banco oficial. Use MONGODB_DB=interclasse_dev para a demonstração.")
        print("Demo carregada:", carregar_demo(db), f"(banco {nome}, senha de todos: 123456)")
    else:
        existe = lambda email: db.usuarios.find_one({"email": email}) is not None  # noqa: E731
        if existe("admin@senac.edu.br") and (a.so_admin or existe("comite@senac.edu.br")):
            print("Contas já existem: nenhuma senha foi alterada.")
            return
        comite = None if a.so_admin or existe("comite@senac.edu.br") else _pedir_senha("comite@senac.edu.br")
        admin = "x" * 10 if existe("admin@senac.edu.br") else _pedir_senha("admin@senac.edu.br")  # já existe: não é usada
        criadas = criar_institucionais(db, comite, admin)
        print("Contas criadas:", criadas or "nenhuma (já existiam)")


if __name__ == "__main__":
    main()
