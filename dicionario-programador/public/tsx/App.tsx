import { useState, useEffect } from 'react'
import { Nav } from './Nav'
import { Dicionario } from './Dicionario'
import { Todo } from './Todo'
import { Notas } from './Notas'
import { ConfirmProvider } from './ConfirmDialog'

type Tab = 'dicionario' | 'todo' | 'notas'

const TAB_LABELS: Record<Tab, string> = {
  dicionario: 'Dicionário',
  todo: 'Tarefas',
  notas: 'Notas'
}

function loadAccent(): string {
  try {
    const saved = localStorage.getItem('accent-color')
    if (saved && /^#[0-9a-f]{6}$/i.test(saved)) return saved
  } catch {}
  return '#fab283'
}

function saveAccent(color: string) {
  try { localStorage.setItem('accent-color', color) } catch {}
}

function iconSvgDataUrl(color: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="512" height="512"><path fill="${color}" d="m1.878 5.121-1.585-1.585 1.414-1.414 1.586 1.585a1.023 1.023 0 0 0 1.414 0l3.586-3.585 1.414 1.414-3.586 3.585a3 3 0 0 1 -4.243 0zm10.122-.121h12v-2h-12zm-8 9a2.978 2.978 0 0 0 2.121-.879l3.586-3.585-1.414-1.414-3.586 3.585a1.023 1.023 0 0 1 -1.414 0l-1.586-1.585-1.414 1.414 1.585 1.585a2.982 2.982 0 0 0 2.122.879zm8-1h12v-2h-12zm-8 9a2.978 2.978 0 0 0 2.121-.879l3.586-3.585-1.414-1.414-3.586 3.585a1.023 1.023 0 0 1 -1.414 0l-1.586-1.585-1.414 1.414 1.585 1.585a2.982 2.982 0 0 0 2.122.879zm8-1h12v-2h-12z"/></svg>`
  return `data:image/svg+xml;base64,${btoa(svg)}`
}

export function App() {
  const [tab, setTab] = useState<Tab>('dicionario')
  const [accent, setAccent] = useState(loadAccent)

  useEffect(() => {
    document.documentElement.style.setProperty('--accent', accent)
    document.documentElement.style.setProperty('--primary', accent)
    saveAccent(accent)
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) meta.setAttribute('content', accent)
    const url = iconSvgDataUrl(accent)
    const configs = [
      { rel: 'icon', type: 'image/svg+xml' },
      { rel: 'shortcut icon', type: 'image/svg+xml' },
      { rel: 'apple-touch-icon' }
    ]
    for (const c of configs) {
      const old = document.querySelector<HTMLLinkElement>(`link[rel="${c.rel}"]`)
      if (old) old.remove()
      const link = document.createElement('link')
      link.rel = c.rel
      if (c.type) link.type = c.type
      link.href = url
      document.head.appendChild(link)
    }
  }, [accent])

  return (
    <ConfirmProvider>
      <Nav
        tab={tab}
        onTabChange={setTab}
        accent={accent}
        onAccentChange={setAccent}
        tabLabels={TAB_LABELS}
      />
      <main id="main">
        {tab === 'dicionario' && <Dicionario />}
        {tab === 'todo' && <Todo />}
        {tab === 'notas' && <Notas />}
      </main>
      <footer id="footer">
        <span>Dicionário De um Programador v1.0</span>
        <span className="footer-dot">•</span>
        <span>Feat by <span className="footer-author">SrCotocoMaster</span></span>
        <span className="footer-dot">•</span>
        <a className="footer-link" href="https://github.com/SrCotocoMaster" target="_blank" rel="noopener">
          <svg viewBox="0 0 16 16"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8"/></svg>
          SrCotocoMaster
        </a>
        <span className="footer-dot">•</span>
        <span id="status-indicator" className="status-online">online</span>
      </footer>
    </ConfirmProvider>
  )
}
