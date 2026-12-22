// Reduz a foto no navegador antes do envio (o servidor reprocessa e remove metadados)
const LADO_MAX = 900

export const lerImagem = (arquivo) =>
  new Promise((resolve, reject) => {
    if (!arquivo?.type.startsWith('image/')) return reject(new Error('Envie um arquivo de imagem.'))
    if (arquivo.size > 15 * 1024 * 1024) return reject(new Error('Imagem muito grande (máx. 15 MB).'))
    const url = URL.createObjectURL(arquivo)
    const img = new Image()
    img.onload = () => {
      const escala = Math.min(1, LADO_MAX / Math.max(img.width, img.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(img.width * escala)
      canvas.height = Math.round(img.height * escala)
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
      URL.revokeObjectURL(url)
      resolve(canvas.toDataURL('image/jpeg', 0.85))
    }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Não foi possível ler esta imagem.')) }
    img.src = url
  })
