"""Entrada sem senha (passkey): o que o servidor precisa garantir."""

import pytest

from app import create_app
from app.seguranca import limitador_login
from tests.autenticador import Autenticador

LIDER, OUTRO, SENHA = "davi.torres@senac.edu.br", "marina.kaori@senac.edu.br", "123456"
MINHAS = "/api/usuarios/me/passkeys"


def ativar(cli, aparelho, senha=SENHA, nome="Windows · Chrome"):
    st, opcoes = cli.post(f"{MINHAS}/opcoes", {"senha": senha})
    assert st == 200, opcoes
    return cli.post(MINHAS, {"credencial": aparelho.criar(opcoes), "nome": nome})


def entrar_sem_senha(cli, aparelho):
    _, opcoes = cli.post("/api/auth/passkey/opcoes")
    return cli.post("/api/auth/passkey/entrar", {"credencial": aparelho.assinar(opcoes)})


@pytest.fixture
def aparelho(cli):
    a = Autenticador()
    cli.entrar(LIDER)
    st, p = ativar(cli, a)
    assert st == 201, p
    return a


def test_ativa_e_entra_sem_digitar_email_nem_senha(aparelho, novo_cli):
    c = novo_cli()
    st, u = entrar_sem_senha(c, aparelho)
    assert st == 200 and u["email"] == LIDER and "senhaHash" not in u
    assert c.get("/api/auth/me")[1]["email"] == LIDER
    assert entrar_sem_senha(novo_cli(), aparelho)[0] == 200  # e continua valendo nas próximas vezes


def test_ativar_exige_login_e_a_senha_da_conta(cli, novo_cli):
    assert novo_cli().post(f"{MINHAS}/opcoes", {"senha": SENHA})[0] == 401
    cli.entrar(LIDER)
    st, c = cli.post(f"{MINHAS}/opcoes", {"senha": "errada"})
    assert st == 400 and "Senha" in c["mensagem"]  # 400, não 401: a sessão continua valendo
    assert cli.get("/api/auth/me")[0] == 200


def test_chutar_a_senha_ao_ativar_tambem_bloqueia(cli):
    cli.entrar(LIDER)
    for _ in range(limitador_login.maximo):
        cli.post(f"{MINHAS}/opcoes", {"senha": "errada"})
    assert cli.post(f"{MINHAS}/opcoes", {"senha": SENHA})[0] == 429


def test_lista_nao_expoe_a_chave(cli, aparelho):
    st, lista = cli.get(MINHAS)
    assert st == 200 and set(lista[0]) == {"id", "nome", "criadoEm", "usadoEm"} and lista[0]["nome"] == "Windows · Chrome"


def test_desafio_vale_uma_vez_so(aparelho, novo_cli):
    c = novo_cli()
    _, opcoes = c.post("/api/auth/passkey/opcoes")
    cookie = c.c.get_cookie("interclasse_sessao").value
    resposta = {"credencial": aparelho.assinar(opcoes)}
    assert c.post("/api/auth/passkey/entrar", resposta)[0] == 200
    # quem copiou a resposta E o cookie de antes não consegue repetir a entrada
    ladrao = novo_cli()
    ladrao.c.set_cookie("interclasse_sessao", cookie)
    assert ladrao.post("/api/auth/passkey/entrar", resposta)[0] == 400


def test_desafio_vencido_e_recusado(aparelho, novo_cli, db):
    from datetime import datetime
    c = novo_cli()
    _, opcoes = c.post("/api/auth/passkey/opcoes")
    db.desafios.update_many({}, {"$set": {"expiraEm": datetime(2020, 1, 1)}})
    assert c.post("/api/auth/passkey/entrar", {"credencial": aparelho.assinar(opcoes)})[0] == 400


def test_desafio_de_ativar_nao_serve_para_entrar(cli, aparelho):
    _, criacao = cli.post(f"{MINHAS}/opcoes", {"senha": SENHA})
    falso = {"challenge": criacao["challenge"], "rpId": criacao["rp"]["id"]}
    assert cli.post("/api/auth/passkey/entrar", {"credencial": aparelho.assinar(falso)})[0] == 400


@pytest.mark.parametrize("quebra", ["outro_site", "sem_digital", "outra_chave", "outro_dono"])
def test_recusa_entrada_adulterada(aparelho, novo_cli, quebra):
    if quebra == "outro_site":
        aparelho.origem = "https://interclasse-falso.example"
    if quebra == "sem_digital":  # aparelho destravado, mas sem conferir digital, rosto ou PIN
        aparelho.verifica = False
    if quebra == "outra_chave":
        aparelho.chave = Autenticador().chave
    if quebra == "outro_dono":
        aparelho.usuario = b"u2"
    st, c = entrar_sem_senha(novo_cli(), aparelho)
    assert st == 401 and "senha" in c["mensagem"]


def test_aparelho_desconhecido_nao_entra(cli, novo_cli):
    a = Autenticador()
    a.usuario = b"u1"
    assert entrar_sem_senha(novo_cli(), a)[0] == 401


@pytest.mark.parametrize("corpo", [{}, {"credencial": "x"}, {"credencial": {"id": 1}}, {"credencial": {"id": {"$ne": None}}}])
def test_corpo_invalido_nao_derruba_o_servidor(novo_cli, corpo):
    c = novo_cli()
    c.post("/api/auth/passkey/opcoes")
    assert c.post("/api/auth/passkey/entrar", corpo)[0] in (400, 401)


def test_ativar_exige_digital_rosto_ou_pin(cli):
    cli.entrar(LIDER)
    assert ativar(cli, Autenticador(verifica=False))[0] == 400


def test_mesmo_aparelho_nao_ativa_duas_vezes(cli, aparelho):
    _, opcoes = cli.post(f"{MINHAS}/opcoes", {"senha": SENHA})
    assert [c["id"] for c in opcoes["excludeCredentials"]]  # o navegador já avisa que existe
    assert cli.post(MINHAS, {"credencial": aparelho.criar(opcoes), "nome": "de novo"})[0] == 409


def test_remover_encerra_a_entrada_e_so_o_dono_remove(cli, aparelho, novo_cli):
    pid = cli.get(MINHAS)[1][0]["id"]
    outro = novo_cli()
    outro.entrar(OUTRO)
    assert outro.get(MINHAS) == (200, [])
    assert outro.delete(f"{MINHAS}/{pid}")[0] == 404
    assert cli.delete(f"{MINHAS}/{pid}")[0] == 200
    assert entrar_sem_senha(novo_cli(), aparelho)[0] == 401


def test_redefinir_a_senha_remove_as_passkeys(cli, aparelho, novo_cli):
    """Quem redefine pode ter tido a conta invadida: nenhum acesso antigo continua valendo."""
    c = novo_cli()
    _, r = c.post("/api/auth/redefinir-senha/solicitar", {"email": LIDER})
    assert c.post("/api/auth/redefinir-senha/confirmar", {"email": LIDER, "codigo": r["codigoSimulado"], "novaSenha": "nova-senha"})[0] == 200
    assert entrar_sem_senha(novo_cli(), aparelho)[0] == 401


def test_sem_endereco_configurado_a_passkey_fica_desligada(monkeypatch):
    monkeypatch.setenv("FLASK_ENV_PRODUCAO", "1")
    monkeypatch.delenv("SITE_URL", raising=False)
    app = create_app({"MONGODB_URI": "mongomock://", "MONGODB_DB": "sem_url", "SECRET_KEY": "k", "TESTING": True})
    assert app.test_client().post("/api/auth/passkey/opcoes", json={}).status_code == 503
