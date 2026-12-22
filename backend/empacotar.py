"""Gera o pacote .zip para a Discloud: API + site compilado + discloud.config + .env de produção.

Uso: uv run empacotar.py            (lê .env.producao e discloud.config.exemplo)
     uv run empacotar.py --sem-build   (reaproveita o build do front já existente)

O .env de produção vai DENTRO do zip (a Discloud lê o .env da aplicação); o zip nunca vai para o Git.
"""

from __future__ import annotations

import argparse
import shutil
import subprocess
import sys
import zipfile
from pathlib import Path

BACKEND = Path(__file__).resolve().parent
FRONTEND = BACKEND.parent / "frontend"
SAIDA = BACKEND / "_deploy"
ZIP = BACKEND / "interclasse-discloud.zip"

REQUISITOS = """flask>=3.1,<4
pymongo>=4.10,<5
python-dotenv>=1.0
pillow>=11
gevent>=25.0
webauthn>=3,<4
"""
OBRIGATORIAS = ("MONGODB_URI", "MONGODB_DB", "SECRET_KEY")


def ler_env(caminho: Path) -> dict:
    valores = {}
    for linha in caminho.read_text(encoding="utf-8-sig").splitlines():
        linha = linha.strip()
        if linha and not linha.startswith("#") and "=" in linha:
            k, v = linha.split("=", 1)
            valores[k.strip()] = v.strip()
    return valores


def validar(env: dict, config: dict) -> list[str]:
    erros = [f".env.producao sem {k}" for k in OBRIGATORIAS if not env.get(k)]
    if env.get("FLASK_ENV_PRODUCAO") != "1":
        erros.append(".env.producao precisa de FLASK_ENV_PRODUCAO=1")
    if env.get("MONGODB_URI", "").startswith("mongomock"):
        erros.append("MONGODB_URI aponta para banco em memória")
    if config.get("TYPE") != "site" or not config.get("ID") or "<" in config.get("ID", ""):
        erros.append("discloud.config precisa de TYPE=site e ID (subdomínio) preenchido")
    return erros


def compilar_front() -> Path:
    destino = BACKEND / "_build_site"
    npx = "npx.cmd" if sys.platform == "win32" else "npx"
    subprocess.run([npx, "vite", "build", "--outDir", str(destino), "--emptyOutDir"], cwd=FRONTEND, check=True)
    return destino


def empacotar(sem_build: bool = False) -> Path:
    env_prod = BACKEND / ".env.producao"
    cfg_arq = BACKEND / "discloud.config"
    if not env_prod.is_file():
        raise SystemExit("Falta backend/.env.producao (o configurar_discloud cria).")
    if not cfg_arq.is_file():
        raise SystemExit("Falta backend/discloud.config (copie de discloud.config.exemplo).")
    env, cfg = ler_env(env_prod), ler_env(cfg_arq)
    erros = validar(env, cfg)
    if erros:
        raise SystemExit("Pacote não gerado:\n- " + "\n- ".join(erros))

    site = BACKEND / "_build_site"
    if not sem_build or not (site / "index.html").is_file():
        site = compilar_front()

    if SAIDA.exists():
        shutil.rmtree(SAIDA)
    shutil.copytree(BACKEND / "app", SAIDA / "app", ignore=shutil.ignore_patterns("__pycache__"))
    shutil.copytree(site, SAIDA / "site")
    for nome in ("servidor.py", "seed.py", "dados_demo.json"):
        shutil.copy2(BACKEND / nome, SAIDA / nome)
    shutil.copy2(cfg_arq, SAIDA / "discloud.config")
    texto_env = env_prod.read_text(encoding="utf-8-sig")
    if not env.get("SITE_URL"):  # a passkey fica presa ao endereço público do site
        texto_env = f"{texto_env.rstrip()}\nSITE_URL=https://{cfg['ID']}.discloud.dev\n"
    (SAIDA / ".env").write_text(texto_env, encoding="utf-8")
    (SAIDA / "requirements.txt").write_text(REQUISITOS, encoding="utf-8")

    if ZIP.exists():
        ZIP.unlink()
    with zipfile.ZipFile(ZIP, "w", zipfile.ZIP_DEFLATED) as z:
        for arq in sorted(SAIDA.rglob("*")):
            if arq.is_file():
                z.write(arq, arq.relative_to(SAIDA).as_posix())
    return ZIP


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--sem-build", action="store_true")
    z = empacotar(p.parse_args().sem_build)
    print(f"Pacote pronto: {z} ({z.stat().st_size / 1024:.0f} KB)")
