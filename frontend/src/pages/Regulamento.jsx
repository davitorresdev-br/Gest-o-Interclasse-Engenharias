import Card from '../components/Card'
import Selo from '../components/Selo'
import Aviso from '../components/Aviso'
import TituloPagina from '../components/TituloPagina'
import { regulamento } from '../data/regulamento'

export default function Regulamento() {
  return (
    <div className="mx-auto max-w-3xl">
      <TituloPagina sobretitulo={regulamento.versao} titulo="Regulamento Oficial">
        <Selo tom="verde">✓ Acesso ilimitado liberado</Selo>
      </TituloPagina>
      <div className="mb-6">
        <Aviso tom="ouro">Texto provisório. O regulamento oficial será redigido após o levantamento de interesse das turmas.</Aviso>
      </div>
      <Card semPadding>
        <ol className="divide-y divide-borda">
          {regulamento.regras.map((r, i) => (
            <li key={r.titulo} className="flex gap-5 px-6 py-6 md:px-8">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primario text-sm font-bold text-white">{i + 1}</span>
              <div>
                <h2 className="font-semibold text-marinho">{r.titulo}</h2>
                <p className="mt-1.5 text-[15px] leading-relaxed text-cinza">{r.texto}</p>
              </div>
            </li>
          ))}
        </ol>
      </Card>
      <p className="mt-4 text-right text-xs text-cinza">Atualizado em {regulamento.atualizadoEm}</p>
    </div>
  )
}
