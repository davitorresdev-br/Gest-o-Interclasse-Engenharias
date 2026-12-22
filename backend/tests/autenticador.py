"""Autenticador de passkey em software, para testar sem digital nem Windows Hello.

Faz o papel do navegador + aparelho: gera a chave, monta as respostas e assina os desafios."""

import hashlib
import json
import secrets
import struct

import cbor2
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.asymmetric import ec
from webauthn.helpers import base64url_to_bytes as de_b64
from webauthn.helpers import bytes_to_base64url as b64

PRESENTE, VERIFICADO, COM_CHAVE = 0x01, 0x04, 0x40


class Autenticador:
    def __init__(self, origem="http://localhost:8443", verifica=True):
        self.origem, self.verifica = origem, verifica
        self.chave = ec.generate_private_key(ec.SECP256R1())
        self.id = secrets.token_bytes(32)
        self.usuario, self.contador = None, 0

    def _cliente(self, tipo, desafio):
        return json.dumps({"type": tipo, "challenge": desafio, "origin": self.origem, "crossOrigin": False}).encode()

    def _dados(self, rp_id, extras=0):
        self.contador += 1
        marcas = PRESENTE | (VERIFICADO if self.verifica else 0) | extras
        return hashlib.sha256(rp_id.encode()).digest() + struct.pack(">BI", marcas, self.contador)

    def _resposta(self, **campos):
        return {"id": b64(self.id), "rawId": b64(self.id), "type": "public-key", "clientExtensionResults": {},
                "response": {k: b64(v) if isinstance(v, bytes) else v for k, v in campos.items()}}

    def criar(self, opcoes):
        self.usuario = de_b64(opcoes["user"]["id"])
        n = self.chave.public_key().public_numbers()
        cose = cbor2.dumps({1: 2, 3: -7, -1: 1, -2: n.x.to_bytes(32, "big"), -3: n.y.to_bytes(32, "big")})
        dados = self._dados(opcoes["rp"]["id"], COM_CHAVE) + bytes(16) + struct.pack(">H", len(self.id)) + self.id + cose
        return self._resposta(clientDataJSON=self._cliente("webauthn.create", opcoes["challenge"]),
                              attestationObject=cbor2.dumps({"fmt": "none", "attStmt": {}, "authData": dados}), transports=["internal"])

    def assinar(self, opcoes):
        cliente, dados = self._cliente("webauthn.get", opcoes["challenge"]), self._dados(opcoes["rpId"])
        assinatura = self.chave.sign(dados + hashlib.sha256(cliente).digest(), ec.ECDSA(hashes.SHA256()))
        return self._resposta(clientDataJSON=cliente, authenticatorData=dados, signature=assinatura, userHandle=self.usuario)
