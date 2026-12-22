"""Conexão com o MongoDB e criação de índices.

MONGODB_URI aceita "mongomock://" para desenvolvimento e testes sem servidor.
"""

from __future__ import annotations

from bson import ObjectId
from flask import current_app, g
from pymongo import ASCENDING, MongoClient
from pymongo.errors import OperationFailure

_clientes: dict[str, MongoClient] = {}


def criar_cliente(uri: str):
    if uri.startswith("mongomock://"):
        import mongomock

        return mongomock.MongoClient()
    return MongoClient(uri, serverSelectionTimeoutMS=15000, appname="interclasse-api", tz_aware=False)


def get_db():
    if "db" not in g:
        uri = current_app.config["MONGODB_URI"]
        if uri not in _clientes:
            _clientes[uri] = criar_cliente(uri)
        g.db = _clientes[uri][current_app.config["MONGODB_DB"]]
    return g.db


def novo_id() -> str:
    return str(ObjectId())


def migrar_comite(db) -> None:
    """Antes, quem era promovido ao Comitê trocava de perfil. Agora o perfil (líder/membro) fica
    e o Comitê é uma marcação extra, para um líder poder ser do Comitê também."""
    db.usuarios.update_many({"perfil": "comite", "matricula": {"$type": "string"}},
                            {"$set": {"perfil": "membro", "comite": True}})


def preparar_indices(db) -> None:
    """Índices que garantem as regras mesmo com requisições simultâneas."""
    db.usuarios.create_index([("email", ASCENDING)], unique=True, name="email_unico")
    try:
        db.usuarios.create_index(
            [("matricula", ASCENDING)], unique=True, name="matricula_unica",
            partialFilterExpression={"matricula": {"$type": "string"}},
        )
    except (OperationFailure, NotImplementedError, TypeError):
        pass  # mongomock não suporta índice parcial; a API também checa em código
    # Um líder tem no máximo uma equipe por modalidade, e o nome é único na modalidade
    db.equipes.create_index([("liderId", ASCENDING), ("modalidade", ASCENDING)], unique=True, name="lider_modalidade_unico")
    db.equipes.create_index([("modalidade", ASCENDING), ("nome", ASCENDING)], unique=True, name="nome_modalidade_unico")
    # Regra central: uma matrícula não pode estar em duas equipes da MESMA modalidade
    db.membros.create_index([("modalidade", ASCENDING), ("matricula", ASCENDING)], unique=True, name="matricula_modalidade_unica")
    db.membros.create_index([("equipeId", ASCENDING)], name="por_equipe")
    db.partidas.create_index([("modalidade", ASCENDING), ("rodada", ASCENDING)], name="por_modalidade_rodada")
    db.partidas_excluidas.create_index([("excluidaEm", ASCENDING)], expireAfterSeconds=24 * 3600, name="expira")
    db.passkeys.create_index([("uid", ASCENDING)], name="por_usuario")
    db.desafios.create_index([("expiraEm", ASCENDING)], expireAfterSeconds=0, name="expira")
    db.codigos_redefinicao.create_index([("expiraEm", ASCENDING)], expireAfterSeconds=0, name="expira")
