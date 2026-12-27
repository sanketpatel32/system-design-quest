type Art = 'ready' | 'default' | 'missing' | 'loading'

/** A silent player. The same illustration also appears in the process experiment. */
export function PlayerDisplay({ art, playing, title, subtitle }: {
  art: Art; playing: boolean; title: string; subtitle?: string
}) {
  return (
    <div className="flex items-center gap-3">
      <svg className="size-14 shrink-0" aria-hidden viewBox="0 0 72 72">
        <rect width="72" height="72" rx="12" fill={art === 'missing' ? 'var(--color-rail)' : 'var(--color-teal-shadow)'} />
        {art === 'ready' ? <>
          <circle cx="47" cy="22" r="11" fill="var(--color-gold-soft-2)" />
          <path d="M0 44L22 21L72 62Q72 72 62 72H10Q0 72 0 62Z" fill="var(--color-sky-edge)" />
          <path d="M10 72L53 34L72 51V62Q72 72 62 72Z" fill="var(--color-right-edge-soft)" />
        </> : art === 'missing' ? <path d="M25 25l22 22M47 25L25 47" stroke="var(--color-chalk)" strokeWidth="5" strokeLinecap="round" /> :
          art === 'loading' ? [21, 36, 51].map(x => <circle key={x} cx={x} cy="36" r="4" fill="var(--color-card)" />) :
            <>
              <circle cx="36" cy="36" r="26" fill="var(--color-sky)" />
              <circle cx="36" cy="36" r="15" fill="var(--color-lilac-shadow)" />
              <circle cx="36" cy="36" r="4" fill="var(--color-card)" />
              <path d="M17 36Q19 21 33 17M39 55Q54 51 55 38" fill="none" stroke="var(--color-card)" strokeWidth="4" strokeLinecap="round" />
            </>}
      </svg>
      <div className="min-w-0 grow">
        <p className="font-display text-lg">{title}</p>
        {subtitle && <p className="text-sm font-bold text-dim">{subtitle}</p>}
        <div className="flex items-center gap-0.5 h-7" aria-hidden>
          {[3, 5, 8, 4, 6, 9, 6, 2, 5, 4, 8, 7, 3, 5, 9, 6, 3, 7, 6, 8, 3, 4, 6, 2, 4].map((h, i) =>
            <i key={i} className="bg-teal-shadow rounded-sm flex-1 max-w-1.5" style={{ height: (playing ? h * 3 : 3) + 'px' }} />)}
        </div>
      </div>
    </div>
  )
}
