import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import RotaProtegida from './components/RotaProtegida'
import LayoutLider from './components/LayoutLider'
import Login from './pages/Login'
import CadastroMembros from './pages/CadastroMembros'
import Chaveamento from './pages/Chaveamento'
import Regulamento from './pages/Regulamento'
import EstatisticasGerais from './pages/EstatisticasGerais'
import EstatisticasLider from './pages/EstatisticasLider'
import PainelComite from './pages/PainelComite'
import CriarConta from './pages/CriarConta'
import RedefinirSenha from './pages/RedefinirSenha'
import { PERFIS } from './data/constantes'

// BASE_URL pode ser uma URL absoluta (ambiente de preview); o roteador precisa só do caminho
const basename = new URL(import.meta.env.BASE_URL, window.location.href).pathname.replace(/\/$/, '') || '/'

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter basename={basename}>
        <Routes>
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/login" element={<Login />} />
          <Route path="/criar-conta" element={<CriarConta />} />
          <Route path="/redefinir-senha" element={<RedefinirSenha />} />
          <Route path="/estatisticas" element={<EstatisticasGerais />} />
          <Route
            path="/membro"
            element={
              <RotaProtegida perfis={[PERFIS.MEMBRO]}>
                <LayoutLider perfil="membro" />
              </RotaProtegida>
            }
          >
            <Route index element={<Navigate to="chaveamento" replace />} />
            <Route path="chaveamento" element={<Chaveamento />} />
            <Route path="regulamento" element={<Regulamento />} />
          </Route>
          <Route
            path="/lider"
            element={
              <RotaProtegida perfis={[PERFIS.LIDER]}>
                <LayoutLider />
              </RotaProtegida>
            }
          >
            <Route index element={<Navigate to="cadastro" replace />} />
            <Route path="cadastro" element={<CadastroMembros />} />
            <Route path="chaveamento" element={<Chaveamento />} />
            <Route path="regulamento" element={<Regulamento />} />
            <Route path="estatisticas" element={<EstatisticasLider />} />
          </Route>
          <Route
            path="/comite"
            element={
              <RotaProtegida perfis={[PERFIS.COMITE]}>
                <PainelComite />
              </RotaProtegida>
            }
          />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
