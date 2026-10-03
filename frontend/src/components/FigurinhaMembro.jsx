import logo from '../assets/logo-engenharias-senac.png'
import { iniciais } from './Avatar'

// Card no estilo "álbum de figurinhas"
export default function FigurinhaMembro({ nome, matricula, foto, numero, lider = false, modalidade, vazia = false, acao }) {
  return (
    <article
      className={`group relative rounded-xl p-[5px] transition-transform duration-200 hover:-translate-y-1 hover:rotate-[-0.6deg] ${
        lider ? 'bg-gradient-to-br from-ouro via-[#e6c766] to-ouro' : 'bg-gradient-to-br from-primario to-destaque'
      } shadow-card hover:shadow-card-hover`}
    >
      <div className="overflow-hidden rounded-[9px] bg-white">
        <div className="relative aspect-[4/5] overflow-hidden bg-claro">
          {foto ? (
            <img src={foto} alt={`Foto de ${nome}`} className="h-full w-full object-cover" />
          ) : (
            <div className="grid h-full w-full place-items-center bg-[radial-gradient(circle_at_50%_35%,#ffffff_0%,#e2ecfa_70%)]">
              {vazia ? (
                <span className="px-4 text-center text-xs font-medium text-cinza">Sua foto aparece aqui</span>
              ) : (
                <span className="text-4xl font-bold tracking-tight text-primario/80">{iniciais(nome)}</span>
              )}
            </div>
          )}
          <img src={logo} alt="" className="absolute right-2 top-2 h-6 w-6 rounded bg-white/90 p-0.5" />
          {numero != null && (
            <span className="absolute left-2 top-2 rounded-md bg-marinho px-1.5 py-0.5 text-[11px] font-bold tabular-nums text-white">
              {String(numero).padStart(2, '0')}
            </span>
          )}
          {acao}
          {lider && (
            <span className="absolute left-2 top-8 rounded-full bg-ouro px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-marinho">Líder</span>
          )}
        </div>
        <div className={`px-3 py-2.5 ${lider ? 'bg-marinho text-white' : 'bg-white'}`}>
          <p className="truncate text-sm font-semibold">{nome || 'Nome do atleta'}</p>
          <p className={`text-[11px] tabular-nums ${lider ? 'text-white/70' : 'text-cinza'}`}>
            RA {matricula || '——————'}{modalidade ? ` · ${modalidade}` : ''}
          </p>
        </div>
      </div>
    </article>
  )
}
