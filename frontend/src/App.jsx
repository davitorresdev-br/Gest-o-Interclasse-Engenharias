import { BrowserRouter, Navigate, Route, Routes, useLocation, useSearchParams } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { AvisosProvider } from './context/AvisosContext'
import { EquipesProvider } from './context/EquipesContext'
import Casca from './components/Casca'
import RotaProtegida from './components/RotaProtegida'
import Jogos from './pages/Jogos'
import Classificacao from './pages/Classificacao'
import Chaves from './pages/Chaves'
import Regras from './pages/Regras'
import Conta from './pages/Conta'
import MinhaEquipe from './pages/MinhaEquipe'
import Partidas from './pages/comite/Partidas'
import EquipesComite from './pages/comite/Equipes'
import Destaques from './pages/comite/Destaques'
import Contas from './pages/Contas'
import Login from './pages/Login'
import CriarConta from './pages/CriarConta'
import RedefinirSenha from './pages/RedefinirSenha'

// BASE_URL pode ser uma URL absoluta (ambiente de preview); o roteador precisa só do caminho
const basename = new URL(import.meta.env.BASE_URL, window.location.href).pathname.replace(/\/$/, '') || '/'

// Endereços da versão anterior: links já compartilhados continuam funcionando
const ANTIGOS = {
  '/estatisticas': '/classificacao', '/comite': '/comite/partidas',
  '/membro': '/jogos', '/membro/chaveamento': '/chaves', '/membro/regulamento': '/regras', '/membro/perfil': '/conta',
  '/lider': '/equipe', '/lider/cadastro': '/equipe', '/lider/chaveamento': '/chaves', '/lider/regulamento': '/regras',
  '/lider/estatisticas': '/equipe?ver=desempenho', '/lider/perfil': '/conta',
}
const ABA_ANTIGA = { classificacao: '/classificacao', chaveamento: '/chaves' }

function AcompanharAntigo() {
  const [params] = useSearchParams()
  return <Navigate to={ABA_ANTIGA[params.get('aba')] ?? '/jogos'} replace />
}
function Desconhecida() {
  const { pathname } = useLocation()
  return <Navigate to={ANTIGOS[pathname.replace(/\/$/, '')] ?? '/jogos'} replace />
}

export default function App() {
  return (
    <AuthProvider>
      <EquipesProvider>
        <AvisosProvider>
          <BrowserRouter basename={basename}>
            <Routes>
              <Route element={<Casca />}>
                <Route path="/jogos" element={<Jogos />} />
                <Route path="/classificacao" element={<Classificacao />} />
                <Route path="/chaves" element={<Chaves />} />
                <Route path="/regras" element={<Regras />} />
                <Route path="/conta" element={<Conta />} />
                <Route element={<RotaProtegida />}>
                  <Route path="/equipe" element={<MinhaEquipe />} />
                  <Route path="/comite/partidas" element={<Partidas />} />
                  <Route path="/comite/equipes" element={<EquipesComite />} />
                  <Route path="/comite/destaques" element={<Destaques />} />
                  <Route path="/admin" element={<Contas />} />
                </Route>
              </Route>
              <Route path="/login" element={<Login />} />
              <Route path="/criar-conta" element={<CriarConta />} />
              <Route path="/redefinir-senha" element={<RedefinirSenha />} />
              <Route path="/acompanhar" element={<AcompanharAntigo />} />
              <Route path="*" element={<Desconhecida />} />
            </Routes>
          </BrowserRouter>
        </AvisosProvider>
      </EquipesProvider>
    </AuthProvider>
  )
}
