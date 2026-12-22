@echo off
chcp 65001 >nul
cd /d "%~dp0"

echo Encerrando execucoes antigas nas portas 5000 e 8443 (se houver)...
powershell -NoProfile -Command "Get-NetTCPConnection -LocalPort 5000,8443 -State Listen -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }"

echo Iniciando o back-end (API) e o front-end...
start "Interclasse - API (porta 5000)" cmd /k "cd /d "%~dp0backend" && uv run run.py"
start "Interclasse - Site (porta 8443)" cmd /k "cd /d "%~dp0frontend" && npx vite"

timeout /t 6 >nul
start "" http://localhost:8443
