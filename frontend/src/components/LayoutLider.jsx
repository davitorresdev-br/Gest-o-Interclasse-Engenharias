import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import TopBar from './TopBar'
import Botao from './Botao'
import { useAuth } from '../context/AuthContext'

const ITENS_MEMBRO = [
  { para: '/membro/chaveamento', rotulo: 'Chaveamento' },
  { para: '/membro/regulamento', rotulo: 'Regulamento' },
  { para: '/estatisticas', rotulo: 'Estatísticas' },
]

const ITENS_LIDER = [
  { para: '/lider/cadastro', rotulo: 'Cadastro' },
  { para: '/lider/chaveamento', rotulo: 'Chaveamento' },
  { para: '/lider/regulamento', rotulo: 'Regulamento' },
  { para: '/lider/estatisticas', rotulo: 'Estatísticas' },
]

// Layout das áreas de líder e de membro (membro tem menu reduzido e somente leitura)
export default function LayoutLider({ perfil = 'lider' }) {
  const { usuario, sair } = useAuth()
  const ehMembro = perfil === 'membro'
  const itens = ehMembro ? ITENS_MEMBRO : ITENS_LIDER
  const navigate = useNavigate()
  return (
    <div className="min-h-screen bg-fundo">
      <TopBar
        title={`Interclasse das Engenharias — ${ehMembro ? 'Área do Membro' : 'Painel do Líder'}`}
        right={
          <>
            <span className="hidden sm:inline">{ehMembro ? 'Membro' : 'Líder'}: <strong className="font-semibold text-white">{usuario.nome}</strong></span>
            <Botao variante="fantasma" className="h-9 px-3" onClick={() => { sair(); navigate('/login') }}>Sair</Botao>
          </>
        }
      />
      <nav aria-label="Menu do líder" className="border-b border-borda bg-white">
        <ul className="mx-auto flex max-w-[1440px] gap-1 overflow-x-auto px-5 md:px-10">
          {itens.map((i) => (
            <li key={i.para}>
              <NavLink
                to={i.para}
                className={({ isActive }) =>
                  `relative block whitespace-nowrap px-4 py-4 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-destaque ${
                    isActive ? 'text-primario after:absolute after:inset-x-3 after:bottom-0 after:h-[3px] after:rounded-t after:bg-primario' : 'text-cinza hover:text-marinho'
                  }`
                }
              >
                {i.rotulo}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <main className="mx-auto max-w-[1440px] px-5 py-8 md:px-10 md:py-10">
        <Outlet />
      </main>
    </div>
  )
}
