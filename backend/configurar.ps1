# Configura o back-end do Interclasse e registra o MCP no Claude Code.
# 1) Le a senha do usuario interclasse-app da area de transferencia (botao Copy do Atlas)
# 2) Testa leitura e escrita no banco interclasse_dev
# 3) Grava backend\.env (com SECRET_KEY aleatoria), carrega a demonstracao e registra o MCP "interclasse"

$ErrorActionPreference = "Stop"
$pasta = $PSScriptRoot
$cluster = "natasha.zznlab3.mongodb.net"
Set-Location $pasta

Write-Host ""
Write-Host "=== Back-end do Interclasse ===" -ForegroundColor Cyan
Write-Host "1) No Atlas, clique em Copy ao lado da senha do usuario interclasse-app."
Read-Host "2) Volte aqui e aperte Enter"

$senha = (Get-Clipboard -Raw)
if ($senha) { $senha = $senha.Trim() }
if (-not $senha) { Write-Host "Area de transferencia vazia. Nada foi alterado." -ForegroundColor Yellow; Read-Host "Enter para sair"; exit 1 }
$uri = "mongodb+srv://interclasse-app:$([Uri]::EscapeDataString($senha))@$cluster/?appName=Natasha"

Write-Host "Testando login, leitura e escrita no banco interclasse_dev..." -ForegroundColor Cyan
$env:TESTE_URI = $uri
$teste = @"
import os, sys
from pymongo import MongoClient
c = MongoClient(os.environ['TESTE_URI'], serverSelectionTimeoutMS=15000)
try:
    db = c['interclasse_dev']
    db['_teste_conexao'].insert_one({'ok': 1})
    db['_teste_conexao'].drop()
    print('OK')
except Exception as e:
    print('ERRO: ' + type(e).__name__ + ' - ' + str(e).split(', full error')[0][:300])
    sys.exit(1)
"@
$resultado = $teste | uv run --quiet python - 2>&1
$codigo = $LASTEXITCODE
Remove-Item Env:TESTE_URI
if ($codigo -ne 0) {
    Write-Host "Falhou: $resultado" -ForegroundColor Red
    Write-Host "Confira: senha copiada certa? Usuario com readWrite em interclasse_dev? Rede liberando a porta 27017?" -ForegroundColor Yellow
    Read-Host "Nada foi salvo. Enter para sair"; exit 1
}
Write-Host "Conexao OK (leitura e escrita)." -ForegroundColor Green

$chave = -join ((1..32) | ForEach-Object { '{0:x2}' -f (Get-Random -Maximum 256) })
@"
MONGODB_URI=$uri
MONGODB_DB=interclasse_dev
SECRET_KEY=$chave
FLASK_ENV_PRODUCAO=0
"@ | Set-Content -LiteralPath (Join-Path $pasta ".env") -Encoding UTF8
Remove-Variable senha, uri, chave
Set-Clipboard -Value " "
Write-Host "Arquivo backend\.env criado (fora do Git)." -ForegroundColor Green

Write-Host "Carregando a demonstracao no banco interclasse_dev..." -ForegroundColor Cyan
uv run --quiet seed.py demo

# MCP: reaproveita a conexao SOMENTE LEITURA ja configurada no servidor mongodb-interclasse
$cfg = Get-Content "$env:USERPROFILE\.claude.json" -Raw | ConvertFrom-Json
$leitura = $cfg.mcpServers.'mongodb-interclasse'.env.MDB_MCP_CONNECTION_STRING
if ($leitura) {
    $ErrorActionPreference = "Continue"
    cmd /c "claude mcp remove interclasse -s user >NUL 2>&1"
    claude mcp add interclasse --scope user -e "INTERCLASSE_MONGODB_URI=$leitura" -e "INTERCLASSE_DB=interclasse_dev" -- uv run --quiet --directory "$pasta" mcp_interclasse.py | Out-Null
    Remove-Variable leitura
    Write-Host "MCP 'interclasse' registrado (somente leitura, banco interclasse_dev)." -ForegroundColor Green
} else {
    Write-Host "Nao achei a conexao do mongodb-interclasse; o MCP 'interclasse' nao foi registrado." -ForegroundColor Yellow
}

Write-Host ""
Write-Host "Pronto! Para rodar o site:" -ForegroundColor Cyan
Write-Host "  Terminal 1:  cd backend ;  uv run run.py"
Write-Host "  Terminal 2:  cd frontend ; npx vite"
Write-Host "  Abra http://localhost:8443  (login de teste: davi.torres@senac.edu.br / 123456)"
Read-Host "Enter para fechar"
