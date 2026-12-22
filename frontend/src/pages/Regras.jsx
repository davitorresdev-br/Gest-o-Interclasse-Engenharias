import Cabecalho from '../components/Cabecalho'
import Aviso from '../components/Aviso'
import { regulamento } from '../data/regulamento'

export default function Regras() {
  return (
    <div className="max-w-[720px]">
      <Cabecalho titulo="Regras" sub={`${regulamento.versao} · ${regulamento.atualizadoEm}`} />
      <Aviso tom="ouro">Texto provisório. O regulamento oficial será redigido após o levantamento de interesse das turmas.</Aviso>
      <div className="mt-5 grid gap-3">
        {regulamento.regras.map((r) => (
          <section key={r.titulo} className="cx p-4">
            <h2 className="font-semibold">{r.titulo}</h2>
            <p className="mt-1 text-[16px] leading-relaxed text-texto-2">{r.texto}</p>
          </section>
        ))}
      </div>
    </div>
  )
}
