/**
 * colunas: [{ chave, titulo, alinhar?: 'left'|'center'|'right', render?: (linha) => node }]
 */
export default function Tabela({ colunas, linhas, chaveLinha = 'id', onLinhaClick, linhaSelecionada, vazio = 'Nenhum registro encontrado.' }) {
  const alinhamento = { left: 'text-left', center: 'text-center', right: 'text-right' }
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[560px] border-collapse text-sm">
        <thead>
          <tr className="bg-fundo">
            {colunas.map((c) => (
              <th key={c.chave} scope="col" className={`px-5 py-3 text-xs font-semibold uppercase tracking-wider text-cinza ${alinhamento[c.alinhar ?? 'left']}`}>
                {c.titulo}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {linhas.length === 0 && (
            <tr>
              <td colSpan={colunas.length} className="px-5 py-10 text-center text-cinza">{vazio}</td>
            </tr>
          )}
          {linhas.map((linha) => {
            const id = linha[chaveLinha]
            const selecionada = linhaSelecionada === id
            return (
              <tr
                key={id}
                onClick={onLinhaClick ? () => onLinhaClick(linha) : undefined}
                onKeyDown={onLinhaClick ? (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onLinhaClick(linha)) : undefined}
                tabIndex={onLinhaClick ? 0 : undefined}
                aria-selected={onLinhaClick ? selecionada : undefined}
                className={`border-t border-borda transition-colors ${onLinhaClick ? 'cursor-pointer hover:bg-claro/50 focus-visible:bg-claro/60 focus-visible:outline-none' : ''} ${selecionada ? 'bg-claro/70 shadow-[inset_3px_0_0_var(--color-primario)]' : ''}`}
              >
                {colunas.map((c) => (
                  <td key={c.chave} className={`px-5 py-3.5 text-marinho ${alinhamento[c.alinhar ?? 'left']}`}>
                    {c.render ? c.render(linha) : linha[c.chave]}
                  </td>
                ))}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
