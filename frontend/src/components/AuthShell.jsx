import { Link } from 'react-router-dom'
import wordmark from '../assets/wordmark-engenharias.png'
import Icone from './Icone'

// Moldura comum das telas de acesso (entrar, criar conta, redefinir senha)
export default function AuthShell({ titulo, subtitulo, children, rodape, voltar = { para: '/jogos', rotulo: 'Jogos' } }) {
  return (
    <main className="mx-auto min-h-dvh w-full max-w-[460px] px-4 pb-10 pt-[calc(8px+env(safe-area-inset-top))] lateral:pt-10">
      <Link to={voltar.para} className="-ml-2 inline-flex min-h-11 items-center gap-0.5 pr-3 text-destaque"><Icone nome="voltar" />{voltar.rotulo}</Link>
      <img src={wordmark} alt="Engenharias Senac" className="mb-5 mt-4 h-12 w-auto mix-blend-multiply" />
      <h1 className="titulo">{titulo}</h1>
      {subtitulo && <p className="mt-1 text-[15px] text-texto-2">{subtitulo}</p>}
      <div className="mt-6">{children}</div>
      {rodape && <div className="mt-6 text-center text-[15px] text-texto-2">{rodape}</div>}
    </main>
  )
}
