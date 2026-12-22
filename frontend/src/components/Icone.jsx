const DESENHOS = {
  jogos: <><circle cx="12" cy="12" r="9" /><path d="M12 8l3.8 2.8-1.5 4.4H9.7l-1.5-4.4zM12 3v5M20.6 9.5l-4.8 1.3M17.3 19.3l-3-4.1M6.7 19.3l3-4.1M3.4 9.5l4.8 1.3" /></>,
  tabela: <path d="M4 20v-6h5v6M9 20V5h6v15M15 20v-9h5v9M2.5 20h19" />,
  chaves: <path d="M3 5h6v5H3M3 19h6v-5M9 7.5h4v9H9M13 12h8" />,
  regras: <path d="M6 3h9l4 4v14H6zM9.5 11h6M9.5 15h6" />,
  conta: <><circle cx="12" cy="8" r="4" /><path d="M4 21c.6-4.3 3.8-6.5 8-6.5s7.4 2.2 8 6.5" /></>,
  equipes: <path d="M4 4h16v11l-8 6-8-6zM12 8v6M9 11h6" />,
  destaques: <path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z" />,
  seta: <path d="M9 5l7 7-7 7" />,
  voltar: <path d="M15 5l-7 7 7 7" />,
  mais: <path d="M12 5v14M5 12h14" />,
  menos: <path d="M5 12h14" />,
  cima: <path d="M12 19V5M6 11l6-6 6 6" />,
  baixo: <path d="M12 5v14M6 13l6 6 6-6" />,
  fechar: <path d="M6 6l12 12M18 6L6 18" />,
  relogio: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3.5 2" /></>,
  digital: <path d="M5 9.500a7.500 7.500 0 0 1 13.500-2.500M19.500 10.500v2c0 1.500-.1 3-.5 4.500M4.500 13v2.500M8 19.500c-.5-1.500-.5-3-.5-7a4.500 4.500 0 0 1 9 0c0 3 0 5.500-1.200 8M12 12.500c0 4 0 6-1 8.500" />,
  camera: <><path d="M3 8h4l2-3h6l2 3h4v11H3z" /><circle cx="12" cy="13" r="3.5" /></>,
  comite: <path d="M12 3l8 3v6c0 4.5-3.2 7.600-8 9-4.800-1.400-8-4.500-8-9V6zM8.500 12l2.500 2.500 4.500-5" />,
}

export default function Icone({ nome, className = '' }) {
  return <svg viewBox="0 0 24 24" className={`ic ${className}`} aria-hidden="true">{DESENHOS[nome]}</svg>
}

// Divisa em "V" da marca das Engenharias
export function Marca({ className = 'marca' }) {
  return (
    <svg viewBox="120 54 270 406" className={className} aria-hidden="true">
      <path d="M120 85l108 62 162-93v63l-162 93-108-63zM120 210l108 62 108-62v62l-108 63-108-63zM120 335l108 62 162-93v62l-162 94-108-63z" />
    </svg>
  )
}
