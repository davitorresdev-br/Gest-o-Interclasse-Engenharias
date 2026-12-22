# Troca o token da API da Discloud usado pelo MCP "discloud". Nao mexe no banco, no .env.producao nem no subdominio.
$pasta = $PSScriptRoot
Set-Location $pasta

function Pare($msg) { Write-Host $msg -ForegroundColor Red; Read-Host "Nada foi alterado. Enter para sair"; exit 1 }

Write-Host ""
Write-Host "=== Trocar o token da Discloud ===" -ForegroundColor Cyan
Write-Host "1) No site da Discloud, abra o Dashboard > API (ou Config) e copie o API Token CORRETO."
Read-Host "   Depois volte aqui e aperte Enter"
$token = (Get-Clipboard -Raw); if ($token) { $token = $token.Trim() }
if (-not $token) { Pare "Area de transferencia vazia." }

$env:DISCLOUD_TOKEN = $token
$verifica = @"
import os, requests
r = requests.get('https://api.discloud.app/v2/user', headers={'api-token': os.environ['DISCLOUD_TOKEN']}, timeout=20)
d = r.json() if r.headers.get('content-type','').startswith('application/json') else {}
u = d.get('user') or {}
print('OK' if r.ok and u else 'ERRO', u.get('userName') or u.get('userID') or '-', u.get('plan'), u.get('totalRamMb'), u.get('ramUsedMb'), len(u.get('apps') or []))
"@
$res = ($verifica | uv run --quiet python - 2>&1 | Select-Object -Last 1)
Remove-Item Env:DISCLOUD_TOKEN
if ("$res" -notlike "OK*") { $token = $null; Pare "Token recusado pela Discloud: $res" }
$p = "$res".Split(" ")
Write-Host ("   Conta: {0} | plano {1} | RAM {2} MB (em uso {3} MB) | {4} app(s)." -f $p[1], $p[2], $p[3], $p[4], $p[5]) -ForegroundColor Green
if ($p[2] -notmatch "Platinum|Diamond|Ruby|Sapphire|Krypton|Enterprise|Gold") {
    Write-Host "   Atencao: sites exigem plano Platinum ou superior e 512 MB livres." -ForegroundColor Yellow
}
$ok = Read-Host "2) Esta e a conta certa (a que tem o host comprado)? [S/N]"
if ($ok -notmatch '^[sS]') { $token = $null; Pare "Cancelado." }

# Um id de app salvo pertence a conta antiga: descarta para a proxima publicacao criar o app na conta nova
if (Test-Path ".discloud_app") { Remove-Item ".discloud_app"; Write-Host "   Id de app da conta antiga descartado." -ForegroundColor Yellow }

cmd /c "claude mcp remove discloud -s user >NUL 2>&1"
claude mcp add discloud --scope user -e "DISCLOUD_TOKEN=$token" -- uv run --quiet --directory "$pasta" mcp_discloud.py | Out-Null
$token = $null
Set-Clipboard -Value " "
Write-Host "3) MCP 'discloud' registrado com o token novo." -ForegroundColor Green
Write-Host ""
Write-Host "Feche e abra o Claude Code de novo para carregar o token novo."
Read-Host "Enter para fechar"
