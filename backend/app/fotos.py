"""Fotos das figurinhas: validadas, redimensionadas e reencodadas como JPEG.

Reencodar com o Pillow garante que o arquivo é mesmo uma imagem e remove metadados
(EXIF, inclusive localização GPS de fotos tiradas no celular).
"""

from __future__ import annotations

import base64
import binascii
import io

from PIL import Image, ImageOps, UnidentifiedImageError

from .erros import ErroAPI

TAMANHO_MAX_ENTRADA = 5 * 1024 * 1024
LADO_MAX = 720
TIPOS = {"image/jpeg", "image/png", "image/webp", "image/gif"}


def processar_data_url(data_url: str) -> bytes:
    if not isinstance(data_url, str) or not data_url.startswith("data:") or ";base64," not in data_url:
        raise ErroAPI("Envie a foto como imagem (JPG ou PNG).", 400)
    cabecalho, conteudo = data_url.split(",", 1)
    tipo = cabecalho[5:].split(";")[0].lower()
    if tipo not in TIPOS:
        raise ErroAPI("Formato de imagem não suportado. Use JPG ou PNG.", 400)
    try:
        bruto = base64.b64decode(conteudo, validate=True)
    except (binascii.Error, ValueError):
        raise ErroAPI("Não foi possível ler a imagem enviada.", 400)
    if len(bruto) > TAMANHO_MAX_ENTRADA:
        raise ErroAPI("Foto muito grande. Envie uma imagem de até 5 MB.", 413)
    try:
        img = Image.open(io.BytesIO(bruto))
        img.load()
    except (UnidentifiedImageError, OSError, Image.DecompressionBombError):
        raise ErroAPI("O arquivo enviado não é uma imagem válida.", 400)
    img = ImageOps.exif_transpose(img).convert("RGB")
    img.thumbnail((LADO_MAX, LADO_MAX))
    saida = io.BytesIO()
    img.save(saida, "JPEG", quality=85, optimize=True)
    return saida.getvalue()
