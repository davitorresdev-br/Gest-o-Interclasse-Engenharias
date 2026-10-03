import logo from '../assets/logo-engenharias-senac.png'

export default function TopBar({ title, right, badge }) {
  return (
    <header className="sticky top-0 z-30 bg-marinho text-white">
      <div className="mx-auto flex h-[72px] max-w-[1440px] items-center gap-4 px-5 md:px-10">
        <img src={logo} alt="Engenharias" className="h-8 w-8 shrink-0 rounded-[6px] bg-white object-contain p-0.5" />
        <h1 className="min-w-0 truncate text-[15px] font-semibold tracking-tight md:text-base">{title}</h1>
        {badge}
        <div className="ml-auto flex shrink-0 items-center gap-3 text-sm text-white/85">{right}</div>
      </div>
      <div className="h-[3px] bg-gradient-to-r from-ouro via-ouro/60 to-transparent" />
    </header>
  )
}
