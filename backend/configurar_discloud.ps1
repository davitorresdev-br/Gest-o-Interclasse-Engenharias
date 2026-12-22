# Prepara a publicacao do Interclasse na Discloud e registra o MCP "discloud" no Claude Code.
# Nada e publicado aqui: a publicacao e feita depois, pelo Claude (discloud_publicar) ou por: uv run empacotar.py
$pasta = $PSScriptRoot
Set-Location $pasta

function Pare($msg) { Write-Host $msg -ForegroundColor Red; Read-Host "Nada mais foi alterado. Enter para sair"; exit 1 }

Write-Host ""
Write-Host "=== Interclasse na Discloud ===" -ForegroundColor Cyan
if (-not (Test-Path ".env")) { Pare "Falta backend\.env (rode o configurar.bat antes)." }

# 1) Token da API
Write-Host "1) No site da Discloud, abra o Dashboard > API (ou Config) e copie o seu API Token."
Read-Host "   Depois volte aqui e aperte Enter"
$token = (Get-Clipboard -Raw); if ($token) { $token = $token.Trim() }
if (-not $token) { Pare "Area de transferencia vazia." }
$env:DISCLOUD_TOKEN = $token
$verifica = @"
import os, requests
r = requests.get('https://api.discloud.app/v2/user', headers={'api-token': os.environ['DISCLOUD_TOKEN']}, timeout=20)
d = r.json() if r.headers.get('content-type','').startswith('application/json') else {}
u = d.get('user') or {}
print('OK' if r.ok and u else 'ERRO', u.get('plan'), u.get('totalRamMb'), u.get('ramUsedMb'), len(u.get('apps') or []))
"@
$res = ($verifica | uv run --quiet python - 2>&1 | Select-Object -Last 1)
Remove-Item Env:DISCLOUD_TOKEN
if ("$res" -notlike "OK*") { $token = $null; Pare "Token recusado pela Discloud: $res" }
$p = "$res".Split(" ")
Write-Host ("   Conta OK: plano {0}, RAM {1} MB (em uso {2} MB), {3} app(s)." -f $p[1], $p[2], $p[3], $p[4]) -ForegroundColor Green
if ($p[1] -notmatch "Platinum|Diamond|Ruby|Sapphire|Krypton|Enterprise|Gold") {
    Write-Host "   Atencao: sites exigem plano Platinum ou superior e 512 MB livres." -ForegroundColor Yellow
}

# 2) Subdominio
Write-Host "2) O subdominio precisa estar criado no Dashboard da Discloud (aba Dominios > Criar Subdominio)."
$sub = Read-Host "   Subdominio (vira https://SUBDOMINIO.discloud.dev) [interclasse]"
if (-not $sub) { $sub = "interclasse" }
$sub = $sub.Trim().ToLower()
if ($sub -notmatch '^[a-z0-9][a-z0-9-]{1,19}$') { Pare "Subdominio invalido: ate 20 letras minusculas, numeros e hifen." }
(Get-Content "discloud.config.exemplo" -Raw).Replace("<subdominio>", $sub) | Set-Content "discloud.config" -Encoding ASCII
Write-Host "   discloud.config criado (ID=$sub)." -ForegroundColor Green

# 3) .env de producao: mesma conexao do app, banco oficial "interclasse", chave nova
$uri = (Get-Content ".env" | Where-Object { $_ -like "MONGODB_URI=*" }) -replace '^MONGODB_URI=', ''
$chave = -join ((1..32) | ForEach-Object { '{0:x2}' -f (Get-Random -Maximum 256) })
@"
MONGODB_URI=$uri
MONGODB_DB=interclasse
SECRET_KEY=$chave
FLASK_ENV_PRODUCAO=1
"@ | Set-Content ".env.producao" -Encoding UTF8
Remove-Variable uri, chave
Write-Host "3) .env.producao criado (banco oficial: interclasse; fora do Git)." -ForegroundColor Green

# 4) Conta do Admin no banco oficial, com senha forte
Write-Host "4) Criando a conta do Admin no banco oficial (se ainda nao existir)." -ForegroundColor Cyan
$env:MONGODB_DB = "interclasse"
uv run --quiet seed.py institucional --so-admin
Remove-Item Env:MONGODB_DB

# 5) MCP "discloud" e MCP "interclasse" apontando para o banco oficial
cmd /c "claude mcp remove discloud -s user >NUL 2>&1"
claude mcp add discloud --scope user -e "DISCLOUD_TOKEN=$token" -- uv run --quiet --directory "$pasta" mcp_discloud.py | Out-Null
$token = $null
$cfg = Get-Content "$env:USERPROFILE\.claude.json" -Raw | ConvertFrom-Json
$leitura = $cfg.mcpServers.interclasse.env.INTERCLASSE_MONGODB_URI
if ($leitura) {
    cmd /c "claude mcp remove interclasse -s user >NUL 2>&1"
    claude mcp add interclasse --scope user -e "INTERCLASSE_MONGODB_URI=$leitura" -e "INTERCLASSE_DB=interclasse" -- uv run --quiet --directory "$pasta" mcp_interclasse.py | Out-Null
    Remove-Variable leitura
}
Set-Clipboard -Value " "
Write-Host "5) MCPs registrados: 'discloud' e 'interclasse' (agora no banco oficial)." -ForegroundColor Green

Write-Host ""
Write-Host "Pronto para publicar em https://$sub.discloud.dev" -ForegroundColor Cyan
Write-Host "Peca ao Claude: 'publique o Interclasse na Discloud' (ele mostra o plano e pede confirmacao)."
Read-Host "Enter para fechar"
