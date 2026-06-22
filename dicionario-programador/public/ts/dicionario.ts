interface Command {
  command: string
  description: string
}

interface Section {
  name: string
  description: string
  commands: Command[]
}

const categoryColors: Record<string, string> = {
  'comandos linux básicos': '#5c9cf5',
  'node.js': '#7fd88f',
  'python': '#e5c07b',
  'git': '#f5a742',
  'docker': '#56b6c2',
  'tmux': '#9d7cd8',
  'nano': '#e06c75',
  'vs code': '#5c9cf5',
  'opencode': '#fab283',
  'utilitários': '#7fd88f',
}

function getCategoryColor(name: string): string {
  const lower = name.toLowerCase().trim()
  for (const [key, color] of Object.entries(categoryColors)) {
    if (lower.startsWith(key)) return color
  }
  return 'var(--accent)'
}

let allSections: Section[] = []
let searchTimeout: number | null = null

function renderCard(section: Section): string {
  const color = getCategoryColor(section.name)
  let commandsHtml = section.commands.map(c => `
    <div class="command-row">
      <div class="command-code" data-cmd="${escapeHtml(c.command)}" title="Clique para copiar">
        <span class="prompt">$</span>
        <span class="cmd-text">${escapeHtml(c.command)}</span>
      </div>
      <div class="command-desc">${escapeHtml(c.description)}</div>
    </div>
  `).join('')

  const descHtml = section.description
    ? `<div class="category-description">${escapeHtml(section.description)}</div>`
    : ''

  return `
    <div class="category-card">
      <div class="category-header">
        <span class="cat-dot" style="background:${color}"></span>
        ${escapeHtml(section.name)}
      </div>
      ${descHtml}
      ${commandsHtml}
    </div>
  `
}

function escapeHtml(text: string): string {
  const div = document.createElement('div')
  div.textContent = text
  return div.innerHTML
}

function renderDicionario(sections: Section[]) {
  const container = document.getElementById('dicionario-content')
  if (!container) return

  if (sections.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <span class="empty-icon">⌕</span>
        Nenhum comando encontrado
      </div>
    `
    return
  }

  container.innerHTML = sections.map(renderCard).join('')

  container.querySelectorAll('.command-code').forEach(el => {
    el.addEventListener('click', () => {
      const cmd = el.getAttribute('data-cmd') || ''
      navigator.clipboard.writeText(cmd).then(() => {
        showCopyFeedback('Copiado!')
      }).catch(() => {
        showCopyFeedback('Erro ao copiar')
      })
    })
  })
}

function showCopyFeedback(msg: string) {
  let feedback = document.querySelector('.copy-feedback') as HTMLElement
  if (!feedback) {
    feedback = document.createElement('div')
    feedback.className = 'copy-feedback'
    document.body.appendChild(feedback)
  }
  feedback.textContent = msg
  feedback.classList.add('show')
  clearTimeout(feedback.dataset.timeout ? parseInt(feedback.dataset.timeout) : undefined)
  const id = window.setTimeout(() => feedback.classList.remove('show'), 1500)
  feedback.dataset.timeout = String(id)
}

export function initDicionario() {
  const searchInput = document.getElementById('search-input') as HTMLInputElement

  async function loadDicionario(query?: string) {
    try {
      const url = query
        ? `/api/dicionario?q=${encodeURIComponent(query)}`
        : '/api/dicionario'
      const res = await fetch(url)
      allSections = await res.json()
      renderDicionario(allSections)
    } catch (err) {
      console.error('Erro ao carregar dicionário:', err)
    }
  }

  searchInput.addEventListener('input', () => {
    if (searchTimeout) clearTimeout(searchTimeout)
    searchTimeout = window.setTimeout(() => {
      const q = searchInput.value.trim()
      loadDicionario(q || undefined)
    }, 250)
  })

  loadDicionario()
}
