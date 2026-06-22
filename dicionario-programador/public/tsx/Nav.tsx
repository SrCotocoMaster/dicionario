interface NavProps {
  tab: string
  onTabChange: (tab: any) => void
  accent: string
  onAccentChange: (color: string) => void
  tabLabels: Record<string, string>
}

const TABS = ['dicionario', 'todo', 'notas'] as const
const TAB_ICONS: Record<string, string> = {
  dicionario: '⎇',
  todo: '☐',
  notas: '✎'
}

export function Nav({ tab, onTabChange, accent, onAccentChange, tabLabels }: NavProps) {
  return (
    <nav id="nav">
      <div className="nav-header">
        <h1 className="nav-title">
          <span className="title-icon">▌</span>
          Dicionário De um Programador
          <span className="subtitle">Feat by SrCotocoMaster</span>
        </h1>
      </div>
      <div className="nav-tabs">
        {TABS.map(t => (
          <button
            key={t}
            className={`tab-btn${tab === t ? ' active' : ''}`}
            data-tab={t}
            onClick={() => onTabChange(t)}
          >
            <span className="tab-icon">{TAB_ICONS[t]}</span> {tabLabels[t]}
          </button>
        ))}
      </div>
      <div className="nav-accent">
        <label className="accent-label">Cor de contraste</label>
        <input
          type="color"
          id="accent-picker"
          value={accent}
          onChange={e => onAccentChange(e.target.value)}
        />
      </div>
    </nav>
  )
}
