// Passkey (WebAuthn): conversa com o leitor de digital, o rosto ou o PIN do aparelho.
// O servidor fala em texto (base64url) e o navegador em bytes; aqui só há a conversão e as mensagens de erro.

export const suportaPasskey = () => !!(window.PublicKeyCredential && navigator.credentials?.create)

const paraBytes = (texto) => Uint8Array.from(atob(texto.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))
const paraTexto = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const comBytes = (lista) => (lista ?? []).map((c) => ({ ...c, id: paraBytes(c.id) }))

const MENSAGENS = {
  InvalidStateError: 'A entrada sem senha já está ativa neste aparelho.',
  NotSupportedError: 'Este aparelho não tem digital, rosto ou PIN configurado.',
  SecurityError: 'A entrada sem senha não funciona neste endereço.',
}
async function pedir(acao, cancelado) {
  try {
    return await acao()
  } catch (err) {
    throw new Error(MENSAGENS[err.name] ?? cancelado)
  }
}

const resposta = (c, campos) => ({
  id: c.id, rawId: paraTexto(c.rawId), type: c.type, clientExtensionResults: c.getClientExtensionResults(),
  response: Object.fromEntries(campos.map((k) => [k, c.response[k] && paraTexto(c.response[k])])),
})

export async function criarPasskey(opcoes) {
  const publicKey = { ...opcoes, challenge: paraBytes(opcoes.challenge), user: { ...opcoes.user, id: paraBytes(opcoes.user.id) }, excludeCredentials: comBytes(opcoes.excludeCredentials) }
  return resposta(await pedir(() => navigator.credentials.create({ publicKey }), 'A ativação não foi concluída. Tente de novo.'), ['clientDataJSON', 'attestationObject'])
}

export async function usarPasskey(opcoes) {
  const publicKey = { ...opcoes, challenge: paraBytes(opcoes.challenge), allowCredentials: comBytes(opcoes.allowCredentials) }
  const c = await pedir(() => navigator.credentials.get({ publicKey }), 'Entrada não concluída. Se você ainda não ativou neste aparelho, entre com a senha e ative em Conta.')
  return resposta(c, ['clientDataJSON', 'authenticatorData', 'signature', 'userHandle'])
}

/** "Windows · Chrome": para a pessoa reconhecer o aparelho na lista */
export function nomeDoAparelho() {
  const ua = navigator.userAgent
  const achar = (pares) => pares.find(([re]) => re.test(ua))?.[1]
  const sistema = achar([[/iPhone/, 'iPhone'], [/iPad/, 'iPad'], [/Android/, 'Android'], [/Windows/, 'Windows'], [/Mac OS/, 'Mac'], [/Linux/, 'Linux']])
  const navegador = achar([[/Edg\//, 'Edge'], [/OPR\//, 'Opera'], [/Firefox\/|FxiOS/, 'Firefox'], [/Chrome\/|CriOS/, 'Chrome'], [/Safari\//, 'Safari']])
  return [sistema, navegador].filter(Boolean).join(' · ') || 'Aparelho'
}
