import wordmark from '../assets/wordmark-engenharias.png'

// Moldura comum das telas de acesso (login, criar conta, redefinir senha)
export default function AuthShell({ titulo, subtitulo, children, rodape, largura = 'max-w-[440px]' }) {
  return (
    <main className="relative grid min-h-screen place-items-center overflow-hidden bg-claro px-5 py-12">
      <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-[420px] w-[420px] rotate-12 opacity-[0.07]">
        {[0, 1, 2].map((i) => (
          <div key={i} className="mb-6 h-24 w-full bg-marinho [clip-path:polygon(0_0,50%_55%,100%_0,100%_45%,50%_100%,0_45%)]" />
        ))}
      </div>
      <div className={`relative w-full ${largura}`}>
        <div className="rounded-2xl bg-white p-8 shadow-card sm:p-10">
          <img src={wordmark} alt="Engenharias" className="mb-8 h-10 w-auto" />
          <h1 className="text-2xl font-bold tracking-tight text-marinho">{titulo}</h1>
          {subtitulo && <p className="mt-1 text-sm text-cinza">{subtitulo}</p>}
          {children}
        </div>
        {rodape && <div className="mt-6 text-center text-sm text-cinza">{rodape}</div>}
        <p className="mt-4 text-center text-xs text-cinza">Organização: Comitê das Engenharias · Centro Universitário Senac</p>
      </div>
    </main>
  )
}
