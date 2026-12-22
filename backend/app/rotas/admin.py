"""Administração: a única função do Admin é definir quem faz parte do Comitê."""

from __future__ import annotations

from flask import Blueprint, jsonify

from ..db import get_db
from ..erros import ErroAPI
from ..regras import Perfis
from ..seguranca import corpo_json, exigir_perfil, usuario_publico

bp = Blueprint("admin", __name__)

SEM_PERMISSAO_ADMIN = "Somente o administrador pode definir os membros do Comitê."


def _institucional(u: dict) -> bool:
    """Conta institucional do Comitê (sem matrícula) nunca perde o cargo."""
    return u["perfil"] == Perfis.COMITE and not u.get("matricula")


def _conta(u: dict) -> dict:
    return {**usuario_publico(u), "institucional": _institucional(u)}


@bp.get("/admin/contas")
@exigir_perfil(Perfis.ADMIN, mensagem=SEM_PERMISSAO_ADMIN)
def contas():
    lista = get_db().usuarios.find({"perfil": {"$in": [Perfis.MEMBRO, Perfis.LIDER, Perfis.COMITE]}}).sort("nome", 1)
    return jsonify([_conta(u) for u in lista])


@bp.put("/admin/contas/<conta_id>/comite")
@exigir_perfil(Perfis.ADMIN, mensagem=SEM_PERMISSAO_ADMIN)
def definir_comite(conta_id):
    """Líderes e membros podem fazer parte do Comitê sem deixar de ser líder/membro."""
    comite = corpo_json().get("comite")
    if not isinstance(comite, bool):
        raise ErroAPI("Informe comite: true ou false.", 400)
    db = get_db()
    conta = db.usuarios.find_one({"_id": conta_id})
    if not conta:
        raise ErroAPI("Conta não encontrada.", 404)
    if conta["perfil"] not in (Perfis.MEMBRO, Perfis.LIDER):
        raise ErroAPI("Esta conta não pode ser removida do Comitê." if conta["perfil"] == Perfis.COMITE
                      else "Somente líderes e membros podem fazer parte do Comitê.", 409)
    db.usuarios.update_one({"_id": conta_id}, {"$set": {"comite": comite}})
    return jsonify(_conta({**conta, "comite": comite}))
