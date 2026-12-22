"""Servidor MCP da Discloud para o Interclasse: status, logs, reinício e publicação do site.

Variáveis:
  DISCLOUD_TOKEN   token da API (Dashboard da Discloud > Config/API)
  DISCLOUD_APP_ID  id da aplicação; se vazio, a primeira publicação cria o app e salva o id em .discloud_app

Publicar e parar exigem confirmar=true: o Claude deve mostrar o que vai fazer e pedir o ok antes.
"""

from __future__ import annotations

import os
import subprocess
import sys
from pathlib import Path
from typing import Annotated

import requests
from mcp.server.mcpserver import MCPServer
from mcp.server.mcpserver.exceptions import ToolError
from mcp.types import ToolAnnotations
from pydantic import Field

BACKEND = Path(__file__).resolve().parent
API = "https://api.discloud.app/v2"
ARQ_APP = BACKEND / ".discloud_app"

mcp = MCPServer(
    name="discloud",
    version="1.0.0",
    instructions=(
        "Hospedagem do site do Interclasse na Discloud. Use discloud_status e discloud_logs para diagnosticar; "
        "discloud_publicar empacota o front + API e envia uma nova versão (peça confirmação ao usuário antes); "
        "discloud_verificar_site confere se o site está respondendo."
    ),
)

LEITURA = ToolAnnotations(read_only_hint=True, destructive_hint=False, idempotent_hint=True, open_world_hint=True)
ACAO = ToolAnnotations(read_only_hint=False, destructive_hint=False, idempotent_hint=True, open_world_hint=True)
DESTRUTIVA = ToolAnnotations(read_only_hint=False, destructive_hint=True, idempotent_hint=False, open_world_hint=True)


def _token() -> str:
    t = os.environ.get("DISCLOUD_TOKEN", "").strip()
    if not t:
        raise ToolError("DISCLOUD_TOKEN não configurado. Rode backend\\configurar_discloud.bat.")
    return t


def _app_id(obrigatorio: bool = True) -> str | None:
    _token()  # sem token, nada funciona: avisa isso primeiro
    app = os.environ.get("DISCLOUD_APP_ID", "").strip() or (ARQ_APP.read_text().strip() if ARQ_APP.is_file() else "")
    if not app and obrigatorio:
        raise ToolError("Ainda não há app na Discloud. Use discloud_publicar(confirmar=true) para criar.")
    return app or None


def _subdominio() -> str | None:
    cfg = BACKEND / "discloud.config"
    if cfg.is_file():
        for linha in cfg.read_text(encoding="utf-8-sig").splitlines():
            if linha.strip().upper().startswith("ID="):
                return linha.split("=", 1)[1].strip() or None
    return None


DOMINIOS = ("discloud.dev", "discloud.app")  # a Discloud informa .discloud.dev ao publicar (conta do Interclasse); .app fica como alternativa


def _endereco(sub: str) -> str:
    """Endereço público do site: o primeiro domínio da Discloud que resolve para o subdomínio."""
    import socket
    for dom in DOMINIOS:
        try:
            socket.getaddrinfo(f"{sub}.{dom}", 443)
            return f"https://{sub}.{dom}"
        except OSError:
            continue
    return f"https://{sub}.{DOMINIOS[0]}"


def _chamar(metodo: str, caminho: str, **kwargs) -> dict:
    try:
        r = requests.request(metodo, f"{API}{caminho}", headers={"api-token": _token()}, timeout=kwargs.pop("timeout", 60), **kwargs)
    except requests.RequestException as e:
        raise ToolError(f"Sem conexão com a Discloud: {type(e).__name__}") from e
    try:
        dados = r.json()
    except ValueError:
        dados = {"message": r.text[:300]}
    if r.status_code >= 400 or dados.get("status") == "error":
        msg = dados.get("message") or f"HTTP {r.status_code}"
        if r.status_code == 401:
            msg = "Token da Discloud inválido ou expirado."
        raise ToolError(f"Discloud recusou: {msg}")
    return dados


def _um(dados: dict) -> dict:
    apps = dados.get("apps")
    return apps[0] if isinstance(apps, list) and apps else apps or {}


@mcp.tool(annotations=LEITURA)
def discloud_conta() -> dict:
    """Plano da conta Discloud, RAM total/em uso e a lista de apps hospedados."""
    d = _chamar("GET", "/user").get("user", {})
    return {
        "plano": d.get("plan"), "expira_em": d.get("planDataEnd"),
        "ram_total_mb": d.get("totalRamMb"), "ram_em_uso_mb": d.get("ramUsedMb"),
        "apps": d.get("apps"), "app_do_interclasse": _app_id(obrigatorio=False), "subdominio": _subdominio(),
        "subdominios_criados": d.get("subdomains"),
    }


@mcp.tool(annotations=LEITURA)
def discloud_status() -> dict:
    """Status do app do Interclasse: se está rodando, CPU, memória, disco, rede e último reinício."""
    a = _um(_chamar("GET", f"/app/{_app_id()}/status"))
    return {k: a.get(k) for k in ("id", "container", "cpu", "memory", "ssd", "netIO", "last_restart", "startedAt")}


@mcp.tool(annotations=LEITURA)
def discloud_logs(
    linhas: Annotated[int, Field(ge=10, le=400, description="Quantas linhas finais do terminal mostrar")] = 80,
) -> dict:
    """Últimas linhas do terminal do app (erros de inicialização, requisições, tracebacks)."""
    a = _um(_chamar("GET", f"/app/{_app_id()}/logs"))
    term = a.get("terminal") or {}
    texto = term.get("big") or term.get("small") or ""
    return {"logs": "\n".join(texto.splitlines()[-linhas:]), "ver_online": term.get("url")}


@mcp.tool(annotations=ACAO)
def discloud_reiniciar() -> dict:
    """Reinicia o app (ex.: depois de mudar variáveis ou se o site travar)."""
    return {"resultado": _chamar("PUT", f"/app/{_app_id()}/restart").get("message")}


@mcp.tool(annotations=ACAO)
def discloud_iniciar() -> dict:
    """Liga o app se ele estiver parado."""
    return {"resultado": _chamar("PUT", f"/app/{_app_id()}/start").get("message")}


def _gravar_ram_no_config(mb: int) -> None:
    cfg = BACKEND / "discloud.config"
    if cfg.is_file():
        linhas = cfg.read_text(encoding="utf-8-sig").splitlines()
        linhas = [f"RAM={mb}" if l.strip().upper().startswith("RAM=") else l for l in linhas]
        cfg.write_text("\n".join(linhas) + "\n", encoding="utf-8")


@mcp.tool(annotations=ACAO)
def discloud_ajustar_ram(
    mb: Annotated[int, Field(ge=512, le=16384, description="Memória do app em MB (sites: mínimo 512)")],
) -> dict:
    """Muda a memória (RAM) reservada para o app do Interclasse e grava o valor no discloud.config.
    O app reinicia sozinho; o site fica alguns segundos fora do ar."""
    resultado = _chamar("PUT", f"/app/{_app_id()}/ram", json={"ramMB": mb}).get("message")
    _gravar_ram_no_config(mb)
    return {"ram_mb": mb, "resultado": resultado}


@mcp.tool(annotations=DESTRUTIVA)
def discloud_parar(
    confirmar: Annotated[bool, Field(description="Precisa ser true: tira o site do ar")] = False,
) -> dict:
    """Desliga o app: o site fica fora do ar até discloud_iniciar. Confirme com o usuário antes."""
    if not confirmar:
        return {"executado": False, "mensagem": "Isso tira o site do ar. Peça confirmação e chame com confirmar=true."}
    return {"executado": True, "resultado": _chamar("PUT", f"/app/{_app_id()}/stop").get("message")}


@mcp.tool(annotations=DESTRUTIVA)
def discloud_publicar(
    confirmar: Annotated[bool, Field(description="Precisa ser true: substitui a versão no ar")] = False,
    sem_build: Annotated[bool, Field(description="Reaproveitar o último build do front")] = False,
) -> dict:
    """Compila o front, empacota com a API e envia para a Discloud (cria o app na primeira vez,
    depois atualiza). Sem confirmar=true só mostra o que seria feito."""
    app = _app_id(obrigatorio=False)
    sub = _subdominio()
    criados = _chamar("GET", "/user").get("user", {}).get("subdomains")
    if not sub or (isinstance(criados, list) and sub not in criados):
        raise ToolError(f"O subdomínio '{sub}' do discloud.config não está criado na conta (criados: {criados}). "
                        "Crie no Dashboard da Discloud (Domínios) ou troque o ID no discloud.config.")
    acao = f"atualizar o app {app}" if app else "criar o app na Discloud"
    if not confirmar:
        return {"executado": False, "plano": f"Compilar o front, gerar interclasse-discloud.zip e {acao} (endereço: {_endereco(sub)}).",
                "mensagem": "Confirme com o usuário e chame de novo com confirmar=true."}

    cmd = [sys.executable, str(BACKEND / "empacotar.py")] + (["--sem-build"] if sem_build else [])
    r = subprocess.run(cmd, cwd=BACKEND, capture_output=True, text=True, encoding="utf-8", errors="replace")
    if r.returncode != 0:
        raise ToolError("Falha ao empacotar:\n" + (r.stderr or r.stdout)[-1500:])
    zip_path = BACKEND / "interclasse-discloud.zip"

    with zip_path.open("rb") as f:
        arquivos = {"file": ("interclasse-discloud.zip", f, "application/zip")}
        if app:
            dados = _chamar("PUT", f"/app/{app}/commit", files=arquivos, timeout=300)
        else:
            dados = _chamar("POST", "/upload", files=arquivos, timeout=300)
            novo = (dados.get("app") or {}).get("id")
            if novo:
                ARQ_APP.write_text(novo)
                app = novo
    return {"executado": True, "app": app, "mensagem": dados.get("message"), "tamanho_kb": round(zip_path.stat().st_size / 1024),
            "endereco": _endereco(sub) if sub else None,
            "proximo_passo": "Aguarde ~1 min e use discloud_verificar_site; se falhar, veja discloud_logs."}


@mcp.tool(annotations=LEITURA)
def discloud_verificar_site() -> dict:
    """Confere se o site publicado responde: página inicial e /api/saude (conexão da API)."""
    sub = _subdominio()
    if not sub:
        raise ToolError("Defina ID (subdomínio) no backend/discloud.config.")
    base = _endereco(sub)
    saida = {"endereco": base}
    for nome, url in (("site", base + "/login"), ("api", base + "/api/saude"), ("dados", base + "/api/equipes")):
        try:
            r = requests.get(url, timeout=20)
            saida[nome] = f"{r.status_code} {'OK' if r.ok else 'ERRO'}"
        except requests.RequestException as e:
            saida[nome] = f"sem resposta ({type(e).__name__})"
    return saida


if __name__ == "__main__":
    mcp.run("stdio")
