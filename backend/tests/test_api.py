"""Testes das regras de negócio e permissões da API (banco em memória com os dados de demonstração)."""

import base64
import io

import pytest
from PIL import Image

LIDER = "davi.torres@senac.edu.br"  # u1: lidera e1 (futsal) e e5 (vôlei)
OUTRO_LIDER = "marina.kaori@senac.edu.br"  # u2: lidera e2 e e7
MEMBRO = "ana.souza@senac.edu.br"  # u7
MEMBRO_COMUM = "membro.exemplo@example.com"  # u8, sem equipe
COMITE = "comite@senac.edu.br"
ADMIN = "admin@senac.edu.br"


def foto_data_url(cor=(16, 68, 158), tamanho=(1200, 1600), exif_gps=False):
    img = Image.new("RGB", tamanho, cor)
    buf = io.BytesIO()
    kwargs = {}
    if exif_gps:
        exif = Image.Exif()
        exif[0x8825] = {1: "S", 2: (23.0, 33.0, 0.0)}
        kwargs["exif"] = exif
    img.save(buf, "JPEG", **kwargs)
    return "data:image/jpeg;base64," + base64.b64encode(buf.getvalue()).decode()


# ------------------------------------------------------------------ autenticação

def test_login_sucesso_nao_devolve_senha(cli):
    u = cli.entrar(LIDER, "lider")
    assert u["perfil"] == "lider" and "senha" not in u and "senhaHash" not in u
    st, me = cli.get("/api/auth/me")
    assert st == 200 and me["email"] == LIDER


def test_login_senha_errada(cli):
    st, c = cli.post("/api/auth/login", {"email": LIDER, "senha": "errada", "perfil": "lider"})
    assert st == 401 and c["mensagem"] == "E-mail ou senha inválidos."


def test_login_perfil_errado(cli):
    st, c = cli.post("/api/auth/login", {"email": LIDER, "senha": "123456", "perfil": "membro"})
    assert st == 403 and "Esta conta é de líder" in c["mensagem"]


def test_comite_entra_por_qualquer_opcao(cli):
    assert cli.entrar(COMITE, "lider")["perfil"] == "comite"


def test_login_bloqueia_apos_varias_falhas(cli):
    for _ in range(8):
        cli.post("/api/auth/login", {"email": LIDER, "senha": "x", "perfil": "lider"})
    st, c = cli.post("/api/auth/login", {"email": LIDER, "senha": "123456", "perfil": "lider"})
    assert st == 429


def test_logout_encerra_sessao(cli):
    cli.entrar(LIDER, "lider")
    cli.post("/api/auth/logout")
    assert cli.get("/api/auth/me")[0] == 401


def test_requisicao_sem_json_e_recusada(app):
    r = app.test_client().post("/api/auth/login", data="email=x", content_type="application/x-www-form-urlencoded")
    assert r.status_code == 415


def test_cadastro_e_duplicidade(cli):
    dados = {"nome": "Nova Pessoa", "email": "Nova@Senac.edu.br", "matricula": "2025100001", "turma": "Engenharia de Software", "semestre": "2", "senha": "abcdef", "perfil": "lider"}
    st, u = cli.post("/api/auth/cadastro", dados)
    assert st == 201 and u["email"] == "nova@senac.edu.br" and u["semestre"] == 2
    assert cli.post("/api/auth/cadastro", dados)[0] == 409
    st, c = cli.post("/api/auth/cadastro", {**dados, "email": "outra@senac.edu.br"})
    assert st == 409 and "matrícula" in c["mensagem"]


def test_cadastro_nao_cria_comite(cli):
    st, _ = cli.post("/api/auth/cadastro", {"nome": "Ha Ker", "email": "h@senac.edu.br", "matricula": "2025100002", "turma": "Engenharia de Software", "semestre": 1, "senha": "abcdef", "perfil": "comite"})
    assert st == 400


def test_alterar_nome_so_muda_nome(cli, db):
    cli.entrar(LIDER, "lider")
    st, u = cli.patch("/api/usuarios/me", {"nome": "  Davi   Torres Silva ", "perfil": "admin", "email": "x@y.com"})
    assert st == 200 and u["nome"] == "Davi Torres Silva" and u["perfil"] == "lider" and u["email"] == LIDER


def test_redefinir_senha_fluxo_completo(cli, novo_cli):
    st, r = cli.post("/api/auth/redefinir-senha/solicitar", {"email": LIDER})
    assert st == 200 and len(r["codigoSimulado"]) == 6
    _, r2 = cli.post("/api/auth/redefinir-senha/solicitar", {"email": "naoexiste@senac.edu.br"})
    # Mesma resposta exista ou não a conta (só muda o código, que em produção nunca aparece)
    assert r2 == {"enviado": True, "codigoSimulado": None, "envioDisponivel": False}
    assert r["envioDisponivel"] is False
    assert cli.post("/api/auth/redefinir-senha/confirmar", {"email": LIDER, "codigo": "000000", "novaSenha": "nova123"})[0] == 400

    sessao_antiga = novo_cli()
    sessao_antiga.entrar(LIDER, "lider")
    assert cli.post("/api/auth/redefinir-senha/confirmar", {"email": LIDER, "codigo": r["codigoSimulado"], "novaSenha": "nova123"})[0] == 200
    assert sessao_antiga.get("/api/auth/me")[0] == 401  # trocar a senha derruba sessões antigas
    assert cli.post("/api/auth/redefinir-senha/confirmar", {"email": LIDER, "codigo": r["codigoSimulado"], "novaSenha": "outra1"})[0] == 400
    cli.entrar(LIDER, "lider", senha="nova123")


# ------------------------------------------------------------------ equipes e membros

def test_equipes_publicas_sem_dados_pessoais(cli):
    st, eqs = cli.get("/api/equipes")
    assert st == 200 and len(eqs) == 8
    assert set(eqs[0]) == {"id", "nome", "modalidade", "turma", "semestre", "liderId"}


def test_lider_ve_so_a_propria_equipe(cli):
    cli.entrar(LIDER, "lider")
    assert cli.get("/api/membros?equipeId=e1")[0] == 200
    assert cli.get("/api/membros?equipeId=e2")[0] == 403


def test_grupos_so_comite(cli):
    cli.entrar(LIDER, "lider")
    assert cli.get("/api/grupos")[0] == 403
    cli.entrar(COMITE, "comite")
    st, g = cli.get("/api/grupos")
    e1 = next(x for x in g if x["id"] == "e1")
    assert st == 200 and e1["liderNome"] == "Davi Torres" and any(m["temConta"] for m in e1["membros"])


def test_regra_matricula_mesma_modalidade(cli):
    cli.entrar(LIDER, "lider")
    # Eduarda (m7) está no futsal da e2: não pode entrar no futsal da e1...
    st, c = cli.get("/api/membros/conflito?equipeId=e1&matricula=2023102186")
    assert c["conflito"]["id"] == "e2"
    st, c = cli.post("/api/equipes/e1/membros", {"nome": "Eduarda Pires", "matricula": "2023102186"})
    assert st == 409 and c["mensagem"] == "Este membro já está cadastrado em uma equipe desta modalidade"
    # ...mas pode entrar no vôlei da e5 (modalidade diferente)
    st, m = cli.post("/api/equipes/e5/membros", {"nome": "Eduarda Pires", "matricula": "2023102186"})
    assert st == 201 and m["funcao"] == "membro"
    st, c = cli.post("/api/equipes/e5/membros", {"nome": "Eduarda Pires", "matricula": "2023102186"})
    assert st == 409


def test_lider_nao_cadastra_em_equipe_alheia(cli):
    cli.entrar(OUTRO_LIDER, "lider")
    assert cli.post("/api/equipes/e1/membros", {"nome": "Intruso Silva", "matricula": "2025999999"})[0] == 403


def test_membro_nao_cadastra(cli):
    cli.entrar(MEMBRO, "membro")
    assert cli.post("/api/equipes/e1/membros", {"nome": "X Y", "matricula": "2025999998"})[0] == 403


def test_foto_reencodada_redimensionada_sem_exif(cli, db):
    cli.entrar(LIDER, "lider")
    st, m = cli.post("/api/equipes/e1/membros", {"nome": "Foto Teste", "matricula": "2025100100", "foto": foto_data_url(exif_gps=True)})
    assert st == 201 and m["foto"].startswith(f"/api/membros/{m['id']}/foto?v=")
    r = cli.c.get(m["foto"])
    assert r.status_code == 200 and r.mimetype == "image/jpeg"
    img = Image.open(io.BytesIO(r.data))
    assert max(img.size) <= 720 and not img.getexif().get(0x8825)


def test_foto_invalida(cli):
    cli.entrar(LIDER, "lider")
    falsa = "data:image/png;base64," + base64.b64encode(b"<script>alert(1)</script>").decode()
    st, c = cli.post("/api/equipes/e1/membros", {"nome": "Foto Falsa", "matricula": "2025100101", "foto": falsa})
    assert st == 400 and "imagem" in c["mensagem"]


def test_foto_exige_login(cli, app):
    cli.entrar(LIDER, "lider")
    _, m = cli.post("/api/equipes/e1/membros", {"nome": "Foto Teste", "matricula": "2025100102", "foto": foto_data_url()})
    assert app.test_client().get(m["foto"]).status_code == 401


def test_foto_do_lider_replica_em_todas_as_equipes(cli, db):
    cli.entrar(LIDER, "lider")
    st, _ = cli.put("/api/membros/m1/foto", {"foto": foto_data_url()})
    assert st == 200
    lideres = list(db.membros.find({"funcao": "lider", "equipeId": {"$in": ["e1", "e5"]}}))
    assert len(lideres) == 2 and all(m["fotoVersao"] for m in lideres)


def test_criar_equipe(cli, novo_cli):
    c = novo_cli()
    c.post("/api/auth/cadastro", {"nome": "Lia Nova", "email": "lia@senac.edu.br", "matricula": "2025200001", "turma": "Engenharia de Produção", "semestre": 4, "senha": "abcdef", "perfil": "lider"})
    c.entrar("lia@senac.edu.br", "lider", senha="abcdef")
    st, e = c.post("/api/equipes", {"modalidade": "futsal"})
    assert st == 201 and e["nome"] == "Eng. Produção · 4º Semestre"
    assert c.post("/api/equipes", {"modalidade": "futsal"})[0] == 409
    _, membros = c.get(f"/api/membros?equipeId={e['id']}")
    assert membros[0]["funcao"] == "lider" and membros[0]["matricula"] == "2025200001"
    cli.entrar(MEMBRO, "membro")
    assert cli.post("/api/equipes", {"modalidade": "volei"})[0] == 403


def test_nome_de_equipe_repetido_na_modalidade(cli, novo_cli):
    c = novo_cli()
    c.post("/api/auth/cadastro", {"nome": "Gêmeo Turma", "email": "g@senac.edu.br", "matricula": "2025200002", "turma": "Engenharia de Software", "semestre": 5, "senha": "abcdef", "perfil": "lider"})
    c.entrar("g@senac.edu.br", "lider", senha="abcdef")
    st, r = c.post("/api/equipes", {"modalidade": "futsal"})  # e1 já é Eng. Software · 5º no futsal
    assert st == 409 and "Já existe uma equipe" in r["mensagem"]


def test_promover_lider_e_remover(cli, db):
    cli.entrar(COMITE, "comite")
    # m2 (Ana Clara) tem conta (u7, membro) -> vira líder de e1; Davi continua líder de e5
    st, r = cli.put("/api/equipes/e1/lider", {"membroId": "m2"})
    assert st == 200 and r["liderId"] == "u7"
    assert db.usuarios.find_one({"_id": "u7"})["perfil"] == "lider"
    assert db.usuarios.find_one({"_id": "u1"})["perfil"] == "lider"
    assert db.membros.find_one({"_id": "m1"})["funcao"] == "membro"
    # m3 não tem conta
    st, r = cli.put("/api/equipes/e1/lider", {"membroId": "m3"})
    assert st == 409 and "não tem conta" in r["mensagem"]
    # líder não pode ser removido; membro comum pode
    assert cli.delete("/api/equipes/e1/membros/m2")[0] == 409
    assert cli.delete("/api/equipes/e1/membros/m3")[0] == 200
    cli.entrar(LIDER, "lider")
    assert cli.delete("/api/equipes/e1/membros/m4")[0] == 403


def test_lider_anterior_vira_membro_quando_nao_lidera_mais(cli, db):
    cli.entrar(COMITE, "comite")
    # e3 (Rafael, u3) é a única equipe dele; m12 não tem conta -> criar conta de membro antes
    db.usuarios.insert_one({"_id": "u99", "nome": "Isabela Quintana", "email": "isabela.quintana@senac.edu.br", "matricula": "2023101950", "perfil": "membro", "senhaHash": "x", "versaoSessao": 0})
    assert cli.put("/api/equipes/e3/lider", {"membroId": "m12"})[0] == 200
    assert db.usuarios.find_one({"_id": "u3"})["perfil"] == "membro"


# ------------------------------------------------------------------ partidas e estatísticas

def test_partidas_regras_e_permissoes(cli):
    cli.entrar(LIDER, "lider")
    base = {"modalidade": "futsal", "rodada": 5, "data": "2027-04-03", "timeA": "e1", "timeB": "e2"}
    assert cli.post("/api/partidas", base)[0] == 403
    cli.entrar(COMITE, "comite")
    assert cli.post("/api/partidas", {**base, "data": "2027-04-02"})[1]["mensagem"] == "As partidas acontecem apenas aos sábados."
    assert "novembro" in cli.post("/api/partidas", {**base, "data": "2027-11-06"})[1]["mensagem"]
    assert cli.post("/api/partidas", {**base, "timeB": "e1"})[0] == 400
    assert cli.post("/api/partidas", {**base, "timeB": "e5"})[0] == 400  # e5 é de vôlei
    st, p = cli.post("/api/partidas", base)
    assert st == 201 and p["status"] == "agendada"
    st, p = cli.put(f"/api/partidas/{p['id']}", {"placarA": 3, "placarB": 1, "status": "encerrada", "cartoes": {"amarelos": 2, "vermelhos": 0}})
    assert st == 200 and p["placarA"] == 3
    assert cli.delete(f"/api/partidas/{p['id']}")[0] == 200


def test_excluir_e_restaurar_partida(cli, db):
    cli.entrar(COMITE, "comite")
    antes = next(p for p in cli.get("/api/partidas")[1] if p["id"] == "p1")
    tabela = cli.get("/api/estatisticas")[1]["classificacao"]
    assert cli.delete("/api/partidas/p1")[0] == 200
    assert "p1" not in {p["id"] for p in cli.get("/api/partidas")[1]}
    assert db.partidas_excluidas.find_one({"_id": "p1"})["excluidaEm"]
    st, p = cli.post("/api/partidas/p1/restaurar")
    assert st == 200 and p == antes  # volta idêntica, com placar e cartões
    assert cli.get("/api/estatisticas")[1]["classificacao"] == tabela
    assert "excluidaEm" not in db.partidas.find_one({"_id": "p1"})


def test_restaurar_so_comite(cli):
    cli.entrar(COMITE, "comite")
    cli.delete("/api/partidas/p1")
    cli.entrar(LIDER, "lider")
    assert cli.post("/api/partidas/p1/restaurar")[0] == 403


def test_restaurar_duas_vezes(cli, db):
    cli.entrar(COMITE, "comite")
    cli.delete("/api/partidas/p1")
    assert cli.post("/api/partidas/p1/restaurar")[0] == 200
    assert cli.post("/api/partidas/p1/restaurar")[0] == 404
    assert db.partidas.count_documents({"_id": "p1"}) == 1


def test_restaurar_sem_equipe(cli, db):
    cli.entrar(COMITE, "comite")
    cli.delete("/api/partidas/p1")
    db.equipes.delete_one({"_id": "e3"})
    st, r = cli.post("/api/partidas/p1/restaurar")
    assert st == 409 and r["mensagem"] == "Uma das equipes desta partida não existe mais."
    assert db.partidas_excluidas.find_one({"_id": "p1"})  # continua na lixeira


def test_voltar_partida_para_agendada(cli):
    cli.entrar(COMITE, "comite")
    cli.put("/api/partidas/p7", {"placarA": 2, "placarB": 1, "status": "ao vivo", "cartoes": {"amarelos": 1, "vermelhos": 0}})
    st, p = cli.put("/api/partidas/p7", {"placarA": None, "placarB": None, "status": "agendada"})
    assert st == 200 and p["status"] == "agendada"
    assert p["placarA"] is None and p["placarB"] is None and p["cartoes"] == {"amarelos": 0, "vermelhos": 0}
    # ao vivo e encerrada continuam exigindo placar
    assert cli.put("/api/partidas/p7", {"placarA": None, "placarB": 1, "status": "ao vivo"})[0] == 400


def test_volei_sem_empate(cli):
    cli.entrar(COMITE, "comite")
    st, c = cli.put("/api/partidas/p12", {"placarA": 1, "placarB": 1, "status": "encerrada"})
    assert st == 400 and "não há empate" in c["mensagem"]


def test_estatisticas_publicas_refletem_resultado(cli):
    _, antes = cli.get("/api/estatisticas")
    e1 = next(c for c in antes["classificacao"] if c["equipeId"] == "e1")
    cli.entrar(COMITE, "comite")
    cli.put("/api/partidas/p7", {"placarA": 0, "placarB": 2, "status": "encerrada", "cartoes": {"amarelos": 0, "vermelhos": 0}})
    _, depois = cli.get("/api/estatisticas")
    e1d = next(c for c in depois["classificacao"] if c["equipeId"] == "e1")
    assert e1d["pts"] == e1["pts"] + 3 and e1d["j"] == e1["j"] + 1
    assert depois["kpis"][1]["valor"] == str(int(antes["kpis"][1]["valor"]) + 1)


def test_classificacao_bate_com_calculo_manual(cli):
    _, d = cli.get("/api/estatisticas")
    futsal = [c for c in d["classificacao"] if c["modalidade"] == "futsal"]
    # Partidas encerradas do futsal: p1 e1 4x2 e3, p2 e2 3x3 e4, p3 e1 1x2 e2, p4 e3 0x2 e4, p5 e1 5x1 e4
    pts = {c["equipeId"]: c["pts"] for c in futsal}
    assert pts == {"e1": 6, "e2": 4, "e3": 0, "e4": 4}
    assert [c["equipeId"] for c in futsal][0] == "e1"


def test_estatisticas_da_equipe_so_lider(cli):
    cli.entrar(OUTRO_LIDER, "lider")
    assert cli.get("/api/estatisticas/equipe/e1")[0] == 403
    cli.entrar(LIDER, "lider")
    st, d = cli.get("/api/estatisticas/equipe/e1")
    assert st == 200 and d["kpis"]["jogos"] == 3 and d["kpis"]["vitorias"] == 2 and d["kpis"]["golsPro"] == 10


def test_destaques(cli):
    cli.entrar(COMITE, "comite")
    lista = [{"nome": f"Atleta {i}", "equipeId": "e1", "marca": f"{i} gols"} for i in range(7)]
    st, r = cli.put("/api/estatisticas/destaques", {"destaques": lista})
    assert st == 200 and len(r) == 5
    assert cli.put("/api/estatisticas/destaques", {"destaques": [{"nome": "X", "equipeId": "nao-existe", "marca": "1"}]})[0] == 400


def test_comite_exclui_equipe(cli, app):
    from app.db import get_db
    cli.entrar(LIDER, "lider")
    assert cli.delete("/api/equipes/e1")[0] == 403  # líder não exclui
    cli.entrar(COMITE, "comite")
    assert cli.delete("/api/equipes/nao-existe")[0] == 404
    # e1 já tem partida encerrada: recusa
    st, r = cli.delete("/api/equipes/e1")
    assert st == 409 and "Exclua essas partidas" in r["mensagem"]
    # o Comitê exclui antes as partidas disputadas; as agendadas saem junto com a equipe
    _, partidas = cli.get("/api/partidas")
    alvo = next(p["timeA"] for p in partidas if p["status"] == "agendada")
    for p in partidas:
        if p["status"] != "agendada" and alvo in (p["timeA"], p["timeB"]):
            assert cli.delete(f"/api/partidas/{p['id']}")[0] == 200
    with app.app_context():
        lider_id = get_db().equipes.find_one({"_id": alvo})["liderId"]
    st, r = cli.delete(f"/api/equipes/{alvo}")
    assert st == 200 and r["ok"] is True
    assert alvo not in {e["id"] for e in cli.get("/api/equipes")[1]}
    assert not any(alvo in (p["timeA"], p["timeB"]) for p in cli.get("/api/partidas")[1])
    with app.app_context():
        db = get_db()
        assert db.membros.count_documents({"equipeId": alvo}) == 0
        assert db.usuarios.find_one({"_id": lider_id}) is not None


# ------------------------------------------------------------------ admin

def test_admin_define_comite(cli):
    cli.entrar(COMITE, "comite")
    assert cli.get("/api/admin/contas")[0] == 403
    cli.entrar(ADMIN)
    _, contas = cli.get("/api/admin/contas")
    assert {c["perfil"] for c in contas} == {"membro", "lider", "comite"}
    assert next(c for c in contas if c["email"] == COMITE)["institucional"] is True
    st, r = cli.put("/api/admin/contas/u8/comite", {"comite": True})
    assert st == 200 and r["perfil"] == "membro" and r["comite"] is True
    assert cli.put("/api/admin/contas/c1/comite", {"comite": False})[0] == 409
    r = cli.put("/api/admin/contas/u8/comite", {"comite": False})[1]
    assert r["perfil"] == "membro" and r["comite"] is False


def test_lider_tambem_no_comite(cli, novo_cli):
    lider = novo_cli()
    lider.entrar(LIDER, "lider")
    assert lider.get("/api/grupos")[0] == 403
    assert lider.post("/api/auth/login", {"email": LIDER, "senha": "123456", "perfil": "comite"})[1]["mensagem"] == "Esta conta não faz parte do Comitê das Engenharias."
    cli.entrar(ADMIN)
    st, r = cli.put("/api/admin/contas/u1/comite", {"comite": True})
    assert st == 200 and r["perfil"] == "lider" and r["comite"] is True
    # continua líder (equipe dele) e ganha o Painel do Comitê, sem novo login
    assert lider.get("/api/grupos")[0] == 200
    me = lider.get("/api/auth/me")[1]
    assert me["perfil"] == "lider" and me["comite"] is True
    # pode entrar pela opção Comitê ou pela de líder
    assert lider.post("/api/auth/login", {"email": LIDER, "senha": "123456", "perfil": "comite"})[0] == 200
    assert lider.post("/api/auth/login", {"email": LIDER, "senha": "123456", "perfil": "lider"})[0] == 200
    assert lider.post("/api/auth/login", {"email": LIDER, "senha": "123456", "perfil": "membro"})[0] == 403


def test_migra_comite_antigo(app):
    from app.db import get_db, migrar_comite
    with app.app_context():
        db = get_db()
        db.usuarios.update_one({"_id": "u8"}, {"$set": {"perfil": "comite"}})
        migrar_comite(db)
        u = db.usuarios.find_one({"_id": "u8"})
        assert u["perfil"] == "membro" and u["comite"] is True
        assert db.usuarios.find_one({"email": COMITE})["perfil"] == "comite"  # institucional não muda


def test_promocao_vale_na_hora_sem_novo_login(cli, novo_cli):
    membro = novo_cli()
    membro.entrar(MEMBRO_COMUM, "membro")
    assert membro.get("/api/grupos")[0] == 403
    cli.entrar(ADMIN)
    cli.put("/api/admin/contas/u8/comite", {"comite": True})
    assert membro.get("/api/grupos")[0] == 200


# ------------------------------------------------------------------ horário e local dos jogos

BASE_PARTIDA = {"modalidade": "futsal", "rodada": 5, "data": "2027-04-03", "timeA": "e1", "timeB": "e2"}


def test_partida_com_horario_e_local(cli):
    cli.entrar(COMITE, "comite")
    st, p = cli.post("/api/partidas", {**BASE_PARTIDA, "hora": "14:30", "local": "  Quadra   1 "})
    assert st == 201 and (p["hora"], p["local"]) == ("14:30", "Quadra 1")
    publica = next(x for x in cli.get("/api/partidas")[1] if x["id"] == p["id"])
    assert (publica["hora"], publica["local"]) == ("14:30", "Quadra 1")


def test_partida_sem_horario_e_local_continua_valida(cli, db):
    cli.entrar(COMITE, "comite")
    st, p = cli.post("/api/partidas", BASE_PARTIDA)
    assert st == 201 and (p["hora"], p["local"]) == ("", "")
    db.partidas.update_one({"_id": "p1"}, {"$unset": {"hora": "", "local": ""}})  # partida gravada antes desta versão
    antiga = next(x for x in cli.get("/api/partidas")[1] if x["id"] == "p1")
    assert (antiga["hora"], antiga["local"]) == ("", "")


@pytest.mark.parametrize("hora", ["25:00", "14:60", "9:00", "14h30", 1430])
def test_partida_recusa_horario_invalido(cli, hora):
    cli.entrar(COMITE, "comite")
    st, c = cli.post("/api/partidas", {**BASE_PARTIDA, "hora": hora})
    assert st == 400 and "horário" in c["mensagem"]


def test_partida_recusa_local_longo(cli):
    cli.entrar(COMITE, "comite")
    st, c = cli.post("/api/partidas", {**BASE_PARTIDA, "local": "x" * 61})
    assert st == 400 and "local" in c["mensagem"]


def test_comite_muda_horario_sem_mexer_no_placar(cli):
    cli.entrar(COMITE, "comite")
    antes = next(p for p in cli.get("/api/partidas")[1] if p["id"] == "p1")
    st, p = cli.patch("/api/partidas/p1", {"hora": "10:00", "local": "Ginásio"})
    assert st == 200 and p == {**antes, "hora": "10:00", "local": "Ginásio"}
    # lançar o resultado depois não apaga o horário
    st, p = cli.put("/api/partidas/p1", {"placarA": 1, "placarB": 0, "status": "encerrada"})
    assert (p["hora"], p["local"]) == ("10:00", "Ginásio")
    assert cli.patch("/api/partidas/nao-existe", {"hora": "10:00", "local": ""})[0] == 404


def test_so_comite_muda_horario(cli):
    cli.entrar(LIDER, "lider")
    assert cli.patch("/api/partidas/p1", {"hora": "10:00", "local": ""})[0] == 403


def test_partidas_do_mesmo_dia_em_ordem_de_horario(cli):
    cli.entrar(COMITE, "comite")
    ids = {h: cli.post("/api/partidas", {**BASE_PARTIDA, "hora": h})[1]["id"] for h in ("", "16:00", "09:00")}
    ordem = [p["id"] for p in cli.get("/api/partidas")[1] if p["data"] == BASE_PARTIDA["data"]]
    assert ordem == [ids["09:00"], ids["16:00"], ids[""]]  # sem horário definido fica por último


# ------------------------------------------------------------------ equipes de quem está logado

def test_membro_ve_em_que_equipes_esta(cli):
    cli.entrar(MEMBRO, "membro")
    st, minhas = cli.get("/api/usuarios/me/equipes")
    assert st == 200 and {e["id"] for e in minhas} == {"e1", "e5"}  # ligada pelo e-mail, como em conta_do_membro
    assert set(minhas[0]) == {"id", "nome", "modalidade", "turma", "semestre", "liderId", "funcao"}


def test_conta_nova_entra_na_lista_quando_o_lider_adiciona_o_ra(cli, novo_cli):
    c = novo_cli()
    c.post("/api/auth/cadastro", {"nome": "Joana Nova", "email": "joana@senac.edu.br", "matricula": "2099000001", "turma": "Engenharia de Software", "semestre": 5, "senha": "abcdef", "perfil": "membro"})
    c.entrar("joana@senac.edu.br", senha="abcdef")
    assert c.get("/api/usuarios/me/equipes") == (200, [])
    cli.entrar(LIDER, "lider")
    cli.post("/api/equipes/e1/membros", {"nome": "Joana Nova", "matricula": "2099000001"})
    assert [e["id"] for e in c.get("/api/usuarios/me/equipes")[1]] == ["e1"]


def test_minhas_equipes_exige_login_e_nao_quebra_sem_matricula(cli, novo_cli):
    assert novo_cli().get("/api/usuarios/me/equipes")[0] == 401
    cli.entrar(COMITE, "comite")
    assert cli.get("/api/usuarios/me/equipes") == (200, [])


# ------------------------------------------------------------------ correção de nome e RA

def _novo_membro(cli, matricula="2099000011", equipe="e1"):
    return cli.post(f"/api/equipes/{equipe}/membros", {"nome": "Joana Nvoa", "matricula": matricula})[1]


def test_lider_corrige_nome_e_ra(cli, db):
    cli.entrar(LIDER, "lider")
    m = _novo_membro(cli)
    st, r = cli.patch(f"/api/membros/{m['id']}", {"nome": " Joana  Nova ", "matricula": "2099000001"})
    assert st == 200 and (r["id"], r["nome"], r["matricula"]) == (m["id"], "Joana Nova", "2099000001")
    assert db.membros.count_documents({"equipeId": "e1", "nome": "Joana Nova"}) == 1


def test_correcao_valida_os_dados(cli):
    cli.entrar(LIDER, "lider")
    m = _novo_membro(cli)
    assert cli.patch(f"/api/membros/{m['id']}", {"nome": "J", "matricula": "2099000001"})[0] == 400
    assert cli.patch(f"/api/membros/{m['id']}", {"nome": "Joana Nova", "matricula": "12"})[0] == 400


def test_correcao_respeita_a_regra_de_modalidade(cli):
    cli.entrar(LIDER, "lider")
    m = _novo_membro(cli)
    st, c = cli.patch(f"/api/membros/{m['id']}", {"nome": "Joana Nova", "matricula": "2023102186"})  # futsal da e2
    assert st == 409 and c["mensagem"] == "Este membro já está cadastrado em uma equipe desta modalidade"
    st, c = cli.patch(f"/api/membros/{m['id']}", {"nome": "Joana Nova", "matricula": "2023106305"})  # Ana Clara, já na própria e1
    assert st == 409 and "sua equipe" in c["mensagem"]


def test_ra_com_conta_vinculada_so_o_comite_muda(cli):
    """Sem isso, corrigir o RA viraria um jeito de o líder trocar um jogador por outro."""
    cli.entrar(LIDER, "lider")
    st, c = cli.patch("/api/membros/m2", {"nome": "Ana Clara Souza", "matricula": "2099000001"})
    assert st == 409 and "Comitê" in c["mensagem"]
    assert cli.patch("/api/membros/m2", {"nome": "Ana Clara de Souza", "matricula": "2023106305"})[0] == 200  # só o nome
    cli.entrar(COMITE, "comite")
    assert cli.patch("/api/membros/m2", {"nome": "Ana Clara Souza", "matricula": "2099000001"})[0] == 200


def test_correcao_nao_vale_para_o_lider_nem_para_equipe_alheia(cli):
    cli.entrar(LIDER, "lider")
    assert cli.patch("/api/membros/m1", {"nome": "Outro Nome", "matricula": "2099000001"})[0] == 409
    assert cli.patch("/api/membros/nao-existe", {"nome": "Outro Nome", "matricula": "2099000001"})[0] == 403
    m = _novo_membro(cli)
    cli.entrar(OUTRO_LIDER, "lider")
    assert cli.patch(f"/api/membros/{m['id']}", {"nome": "Joana Nova", "matricula": "2099000001"})[0] == 403
