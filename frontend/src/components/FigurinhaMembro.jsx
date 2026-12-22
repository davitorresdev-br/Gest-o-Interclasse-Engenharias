import { useState } from 'react'
import { iniciais } from './Avatar'
import Icone, { Marca } from './Icone'

/** Figurinha do álbum. Com `onFoto`, a figurinha inteira é o botão de trocar a foto (funciona no toque). */
export default function FigurinhaMembro({ nome, matricula, foto, numero, lider = false, onFoto, enviando = false }) {
  const rotulo = enviando ? 'Enviando…' : foto ? 'Trocar foto' : 'Adicionar foto'
  const [fotoInicial] = useState(foto) // só "cola" quando a foto muda, não a cada visita
  const Raiz = onFoto ? 'label' : 'div'
  return (
    <Raiz
      key={foto ?? 'sem-foto'}
      className={`figurinha ${foto && foto !== fotoInicial ? 'colou' : ''} relative block rounded-[18px] p-1 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[#2a6fe1] ${onFoto ? 'cursor-pointer' : ''} ${lider ? 'bg-gradient-to-br from-ouro via-[#e6c766] to-ouro' : 'bg-gradient-to-br from-destaque to-[#2a6fe1]'}`}
    >
      <span className="block overflow-hidden rounded-[14px] bg-white">
        <span className="relative block aspect-[4/5] bg-claro">
          {foto
            ? <img src={foto} alt={`Foto de ${nome}`} className="h-full w-full object-cover" />
            : <span className="grid h-full w-full place-items-center text-[40px] font-bold tracking-tight text-destaque/80">{iniciais(nome) || <Marca className="h-14 w-12 fill-destaque/20" />}</span>}
          {numero != null && <span className="absolute left-2 top-2 rounded-lg bg-marinho px-1.5 py-0.5 text-[12px] font-bold tabular-nums text-white">{String(numero).padStart(2, '0')}</span>}
          {lider && <span className="absolute right-2 top-2 rounded-full bg-ouro px-2 py-0.5 text-[12px] font-bold text-marinho">Líder</span>}
          {onFoto && (
            <span className="absolute inset-x-2 bottom-2 flex min-h-8 items-center justify-center gap-1.5 rounded-full bg-white/90 px-2 text-[13px] font-semibold text-destaque">
              <Icone nome="camera" className="!h-4 !w-4" />{rotulo}
            </span>
          )}
        </span>
        <span className={`block px-3 py-2 ${lider ? 'bg-marinho text-white' : ''}`}>
          <span className="block truncate text-[15px] font-semibold">{nome || 'Nome do atleta'}</span>
          <span className={`block text-[12px] tabular-nums ${lider ? 'text-[#b9c4da]' : 'text-texto-2'}`}>RA {matricula || '—'}</span>
        </span>
      </span>
      {onFoto && <input type="file" accept="image/*" className="sr-only" disabled={enviando} aria-label={`${rotulo} de ${nome}`} onChange={(e) => { onFoto(e.target.files?.[0]); e.target.value = '' }} />}
    </Raiz>
  )
}
