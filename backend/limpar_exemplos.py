"""Apaga os dados de exemplo do banco configurado no .env, mantendo só a(s) conta(s) de Admin.

Uso: uv run limpar_exemplos.py            (mostra o que seria apagado)
     uv run limpar_exemplos.py --confirmar
"""

import sys

from app import create_app
from app.db import _clientes

app = create_app()
db = _clientes[app.config["MONGODB_URI"]][app.config["MONGODB_DB"]]

filtros = {
    "usuarios": {"perfil": {"$ne": "admin"}},
    "equipes": {}, "membros": {}, "partidas": {}, "partidas_excluidas": {}, "fotos": {}, "destaques": {}, "codigos_redefinicao": {}, "passkeys": {}, "desafios": {},
}
print(f"Banco: {app.config['MONGODB_DB']}")
print("Antes:", {c: db[c].count_documents({}) for c in filtros})
if "--confirmar" not in sys.argv:
    print("Simulação. Rode com --confirmar para apagar.")
    sys.exit(0)

for colecao, filtro in filtros.items():
    db[colecao].delete_many(filtro)
print("Depois:", {c: db[c].count_documents({}) for c in filtros})
print("Contas restantes:", [(u["email"], u["perfil"]) for u in db.usuarios.find({}, {"email": 1, "perfil": 1})])
