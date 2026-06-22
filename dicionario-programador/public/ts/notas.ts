interface Note {
  id: string
  title: string
  content: string
  createdAt: string
  updatedAt: string
}

function escapeHtml(text: string): string {
  const div = document.createElement('div')
  div.textContent = text
  return div.innerHTML
}

async function loadNotes(): Promise<Note[]> {
  const res = await fetch('/api/notas')
  return res.json()
}

async function loadNote(id: string): Promise<Note | null> {
  const res = await fetch(`/api/notas/${encodeURIComponent(id)}`)
  if (!res.ok) return null
  return res.json()
}

async function saveNote(id: string | null, title: string, content: string): Promise<Note> {
  const method = id ? 'PUT' : 'POST'
  const url = id ? `/api/notas/${encodeURIComponent(id)}` : '/api/notas'
  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, content })
  })
  return res.json()
}

async function deleteNoteApi(id: string): Promise<void> {
  await fetch(`/api/notas/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

import { showConfirm } from './confirm.js'

async function uploadImage(file: File): Promise<string> {
  const formData = new FormData()
  formData.append('imagem', file)
  const res = await fetch('/api/upload', { method: 'POST', body: formData })
  const data = await res.json()
  return data.url
}

let currentNoteId: string | null = null
let allNotes: Note[] = []
let previewMode = false

function getTextarea(): HTMLTextAreaElement {
  return document.getElementById('nota-content') as HTMLTextAreaElement
}

function insertInline(before: string, after: string) {
  const ta = getTextarea()
  const start = ta.selectionStart
  const end = ta.selectionEnd
  const text = ta.value
  const selected = text.substring(start, end)
  const replacement = selected
    ? `${before}${selected}${after}`
    : `${before}${after}`
  ta.value = text.substring(0, start) + replacement + text.substring(end)
  ta.selectionStart = ta.selectionEnd = selected
    ? start + replacement.length
    : start + before.length
  ta.focus()
  ta.dispatchEvent(new Event('input'))
}

function insertBlock(prefix: string) {
  const ta = getTextarea()
  const start = ta.selectionStart
  const text = ta.value
  const lineStart = text.lastIndexOf('\n', start - 1) + 1
  const beforeLine = text.substring(0, lineStart)
  const afterLine = text.substring(lineStart)
  ta.value = beforeLine + prefix + afterLine
  ta.selectionStart = ta.selectionEnd = lineStart + prefix.length
  ta.focus()
  ta.dispatchEvent(new Event('input'))
}

function insertCodeBlock() {
  const ta = getTextarea()
  const start = ta.selectionStart
  const end = ta.selectionEnd
  const text = ta.value
  const selected = text.substring(start, end)
  const replacement = selected
    ? `\`\`\`\n${selected}\n\`\`\``
    : `\`\`\`\n\n\`\`\``
  ta.value = text.substring(0, start) + replacement + text.substring(end)
  const cursorPos = selected ? start + replacement.length : start + 4
  ta.selectionStart = ta.selectionEnd = cursorPos
  ta.focus()
  ta.dispatchEvent(new Event('input'))
}

async function handleImageUpload() {
  const input = document.getElementById('imagem-input') as HTMLInputElement
  input.click()
  input.onchange = async () => {
    const file = input.files?.[0]
    if (!file) return
    const btn = document.querySelector('[data-cmd="imagem"]') as HTMLButtonElement
    btn.textContent = '⏳'
    btn.disabled = true
    try {
      const url = await uploadImage(file)
      const ta = getTextarea()
      const start = ta.selectionStart
      const text = ta.value
      const alt = file.name.replace(/\.[^.]+$/, '').replace(/[-_]/g, ' ')
      const md = `![${alt}](${url})`
      ta.value = text.substring(0, start) + md + text.substring(ta.selectionEnd)
      ta.selectionStart = ta.selectionEnd = start + md.length
      ta.focus()
      ta.dispatchEvent(new Event('input'))
    } catch (err) {
      alert('Erro ao enviar imagem')
    }
    btn.textContent = '🖼'
    btn.disabled = false
    input.value = ''
  }
}

function renderMarkdownPreview(content: string): string {
  const lines = content.split('\n')
  let html = ''
  let inCodeBlock = false
  let codeContent = ''
  let inList = false
  let listType = ''

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]

    if (line.trim().startsWith('```')) {
      if (inCodeBlock) {
        html += `<pre><code>${escapeHtml(codeContent.trimEnd())}</code></pre>`
        codeContent = ''
        inCodeBlock = false
      } else {
        inCodeBlock = true
        codeContent = ''
      }
      continue
    }

    if (inCodeBlock) {
      codeContent += line + '\n'
      continue
    }

    const trimmed = line.trim()

    if (trimmed === '') {
      if (inList) { html += '</ul>'; inList = false }
      html += '\n'
      continue
    }

    if (trimmed.startsWith('---')) {
      if (inList) { html += '</ul>'; inList = false }
      html += '<hr>'
      continue
    }

    if (trimmed.startsWith('> ')) {
      if (inList) { html += '</ul>'; inList = false }
      html += `<blockquote>${renderInline(trimmed.slice(2))}</blockquote>`
      continue
    }

    if (trimmed.startsWith('### ')) {
      if (inList) { html += '</ul>'; inList = false }
      html += `<h3>${renderInline(trimmed.slice(4))}</h3>`
      continue
    }

    if (trimmed.startsWith('## ')) {
      if (inList) { html += '</ul>'; inList = false }
      html += `<h2>${renderInline(trimmed.slice(3))}</h2>`
      continue
    }

    if (trimmed.startsWith('# ')) {
      if (inList) { html += '</ul>'; inList = false }
      html += `<h1>${renderInline(trimmed.slice(2))}</h1>`
      continue
    }

    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      if (!inList || listType !== 'ul') {
        if (inList) html += '</ul>'
        html += '<ul>'
        inList = true
        listType = 'ul'
      }
      html += `<li>${renderInline(trimmed.slice(2))}</li>`
      continue
    }

    if (/^\d+\.\s/.test(trimmed)) {
      if (!inList || listType !== 'ol') {
        if (inList) html += '</ol>'
        html += '<ol>'
        inList = true
        listType = 'ol'
      }
      html += `<li>${renderInline(trimmed.replace(/^\d+\.\s/, ''))}</li>`
      continue
    }

    if (inList) { html += '</ul>'; inList = false }

    const tableMatch = trimmed.match(/^\|(.+)\|$/)
    if (tableMatch) {
      html += renderTable(lines, i)
      while (i + 1 < lines.length && lines[i + 1].trim().match(/^\|.+\|$/)) i++
      continue
    }

    html += `<p>${renderInline(trimmed)}</p>`
  }

  if (inCodeBlock) html += `<pre><code>${escapeHtml(codeContent.trimEnd())}</code></pre>`
  if (inList) html += '</ul>'

  return html
}

function renderTable(lines: string[], startIdx: number): string {
  const header = lines[startIdx]
  const alignRow = lines[startIdx + 1]
  const headerCells = header.split('|').filter(c => c.trim()).map(c => c.trim())
  let html = '<table><thead><tr>'
  for (const cell of headerCells) {
    html += `<th>${renderInline(cell)}</th>`
  }
  html += '</tr></thead><tbody>'
  for (let i = startIdx + 2; i < lines.length; i++) {
    const line = lines[i].trim()
    if (!line.match(/^\|.+\|$/)) break
    const cells = line.split('|').filter(c => c.trim()).map(c => c.trim())
    html += '<tr>'
    for (const cell of cells) html += `<td>${renderInline(cell)}</td>`
    html += '</tr>'
  }
  html += '</tbody></table>'
  return html
}

function renderInline(text: string): string {
  let html = escapeHtml(text)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/`(.+?)`/g, '<code>$1</code>')
    .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_m, alt, url) => {
      if (url.startsWith('http') || url.startsWith('/')) {
        return `<img src="${escapeHtml(url)}" alt="${escapeHtml(alt)}" loading="lazy">`
      }
      return _m
    })
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
  return html
}

function togglePreview() {
  const ta = getTextarea()
  const preview = document.getElementById('nota-preview') as HTMLElement
  const btn = document.querySelector('[data-cmd="preview"]') as HTMLButtonElement
  previewMode = !previewMode
  if (previewMode) {
    ta.hidden = true
    preview.hidden = false
    const content = ta.value || '*Nenhum conteúdo para exibir*'
    preview.innerHTML = renderMarkdownPreview(content)
    btn.classList.add('active')
  } else {
    ta.hidden = false
    preview.hidden = true
    btn.classList.remove('active')
  }
}

function renderSidebar(notes: Note[], activeId: string | null) {
  const list = document.getElementById('notas-list') as HTMLElement
  const search = (document.getElementById('nota-search') as HTMLInputElement).value.toLowerCase().trim()

  const filtered = search
    ? notes.filter(n => n.title.toLowerCase().includes(search))
    : notes

  if (filtered.length === 0) {
    list.innerHTML = `
      <div class="empty-state" style="padding:24px 12px">
        <span class="empty-icon" style="font-size:1.5rem">✎</span>
        Nenhuma nota
      </div>
    `
    return
  }

  list.innerHTML = filtered.map(n => `
    <li class="nota-item ${n.id === activeId ? 'active' : ''}" data-id="${n.id}">
      ${escapeHtml(n.title)}
    </li>
  `).join('')
}

function clearEditor() {
  currentNoteId = null
  ;(document.getElementById('nota-title') as HTMLInputElement).value = ''
  getTextarea().value = ''
  if (previewMode) togglePreview()
  renderSidebar(allNotes, null)
}

export function initNotas() {
  const titleInput = document.getElementById('nota-title') as HTMLInputElement
  const contentInput = getTextarea()
  const saveBtn = document.getElementById('nota-save-btn') as HTMLButtonElement
  const deleteBtn = document.getElementById('nota-delete-btn') as HTMLButtonElement
  const newBtn = document.getElementById('nota-new-btn') as HTMLButtonElement
  const searchInput = document.getElementById('nota-search') as HTMLInputElement
  const list = document.getElementById('notas-list') as HTMLElement
  const toolbar = document.getElementById('md-toolbar') as HTMLElement

  async function refreshSidebar() {
    allNotes = await loadNotes()
    renderSidebar(allNotes, currentNoteId)
  }

  async function handleSave() {
    const title = titleInput.value.trim()
    if (!title) return
    const content = contentInput.value
    const note = await saveNote(currentNoteId, title, content)
    currentNoteId = note.id
    await refreshSidebar()
  }

  async function handleDelete() {
    if (!currentNoteId) return
    const confirmed = await showConfirm('Tem certeza que deseja deletar esta nota?')
    if (!confirmed) return
    await deleteNoteApi(currentNoteId)
    currentNoteId = null
    clearEditor()
    await refreshSidebar()
  }

  saveBtn.addEventListener('click', handleSave)
  deleteBtn.addEventListener('click', handleDelete)

  newBtn.addEventListener('click', () => {
    clearEditor()
    titleInput.focus()
  })

  list.addEventListener('click', async e => {
    const target = e.target as HTMLElement
    const item = target.closest('.nota-item') as HTMLElement
    if (!item) return

    const id = item.dataset.id || ''
    currentNoteId = id
    const note = await loadNote(id)
    if (note) {
      if (previewMode) togglePreview()
      const titleMatch = note.content.match(/^# (.+)/m)
      const body = note.content.replace(/^# .+\n\n(?:created-at: .+\nupdated-at: .+\n\n)?/, '')
      titleInput.value = titleMatch ? titleMatch[1] : note.title
      contentInput.value = body.replace(/^(?:created-at|updated-at): .+$/gm, '').trim()
      renderSidebar(allNotes, currentNoteId)
    }
  })

  searchInput.addEventListener('input', () => {
    renderSidebar(allNotes, currentNoteId)
  })

  toolbar.addEventListener('click', async e => {
    const btn = (e.target as HTMLElement).closest('.md-btn') as HTMLButtonElement
    if (!btn) return
    const cmd = btn.dataset.cmd || ''

    switch (cmd) {
      case 'bold': insertInline('**', '**'); break
      case 'italic': insertInline('*', '*'); break
      case 'code': insertInline('`', '`'); break
      case 'h1': insertBlock('# '); break
      case 'h2': insertBlock('## '); break
      case 'h3': insertBlock('### '); break
      case 'ul': insertBlock('- '); break
      case 'ol': insertBlock('1. '); break
      case 'link': insertInline('[', '](url)'); break
      case 'codeblock': insertCodeBlock(); break
      case 'imagem': handleImageUpload(); break
      case 'preview': togglePreview(); break
    }
  })

  contentInput.addEventListener('input', () => {
    if (previewMode) {
      const preview = document.getElementById('nota-preview') as HTMLElement
      const content = contentInput.value || '*Nenhum conteúdo para exibir*'
      preview.innerHTML = renderMarkdownPreview(content)
    }
  })

  contentInput.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'b') {
      e.preventDefault()
      insertInline('**', '**')
    } else if ((e.ctrlKey || e.metaKey) && e.key === 'i') {
      e.preventDefault()
      insertInline('*', '*')
    }
  })

  refreshSidebar()
}
