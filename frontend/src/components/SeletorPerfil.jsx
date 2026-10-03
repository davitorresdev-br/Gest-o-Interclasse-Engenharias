import { PERFIS } from '../data/constantes'

const OPCOES = [
  { id: PERFIS.LIDER, nome: 'Líder', descricao: 'Gerencia a equipe' },
  { id: PERFIS.MEMBRO, nome: 'Membro', descricao: 'Joga pela equipe' },
]

// Alternador segmentado Líder / Membro usado no login e no cadastro
export default function SeletorPerfil({ valor, onChange, rotulo = 'Entrar como' }) {
  return (
    <fieldset className="mt-6">
      <legend className="mb-2 text-sm font-medium text-marinho">{rotulo}</legend>
      <div className="grid grid-cols-2 gap-1 rounded-xl bg-fundo p-1 ring-1 ring-borda">
        {OPCOES.map((o) => {
          const ativo = valor === o.id
          return (
            <label
              key={o.id}
              className={`cursor-pointer rounded-lg px-3 py-2.5 text-center transition has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-destaque ${
                ativo ? 'bg-primario text-white shadow-[0_2px_8px_rgba(16,68,158,0.3)]' : 'text-marinho hover:bg-white'
              }`}
            >
              <input type="radio" name="perfil" value={o.id} checked={ativo} onChange={() => onChange(o.id)} className="sr-only" />
              <span className="block text-sm font-semibold">{o.nome}</span>
              <span className={`block text-[11px] ${ativo ? 'text-white/75' : 'text-cinza'}`}>{o.descricao}</span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
