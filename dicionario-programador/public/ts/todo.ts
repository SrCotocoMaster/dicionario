interface Task {
  id: number
  text: string
  done: boolean
  column: string
  createdAt: string
  movedAt: string
}

interface Column {
  id: string
  name: string
  order: number
}

interface BoardData {
  columns: Column[]
  tasks: Record<string, Task[]>
}

interface NotifConfig {
  enabled: boolean
  hours: number
}

function escapeHtml(text: string): string {
  const div = document.createElement('div')
  div.textContent = text
  return div.innerHTML
}

let dragTaskId: number | null = null
let editMode = false
let notifConfig: NotifConfig = { enabled: true, hours: 24 }

function formatDate(iso: string): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' }) +
    ' ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
}

function timeSince(iso: string): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (isNaN(d.getTime())) return ''
  const diff = Date.now() - d.getTime()
  const hours = Math.floor(diff / (1000 * 60 * 60))
  if (hours < 1) return 'agora'
  if (hours < notifConfig.hours) return `há ${hours}h`
  const days = Math.floor(hours / 24)
  return `há ${days}d ${hours % 24}h`
}

function isStale(iso: string): boolean {
  if (!iso) return false
  const d = new Date(iso)
  if (isNaN(d.getTime())) return false
  return Date.now() - d.getTime() > notifConfig.hours * 60 * 60 * 1000
}

async function loadBoard(): Promise<BoardData> {
  const res = await fetch('/api/todo/board')
  return res.json()
}

async function createTask(text: string, column: string): Promise<Task> {
  const res = await fetch('/api/todo', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, column })
  })
  return res.json()
}

async function toggleTask(id: number): Promise<Task> {
  const res = await fetch(`/api/todo/${id}`, { method: 'PUT' })
  return res.json()
}

async function deleteTaskApi(id: number): Promise<void> {
  await fetch(`/api/todo/${id}`, { method: 'DELETE' })
}

async function moveTask(id: number, column: string): Promise<Task> {
  const res = await fetch(`/api/todo/${id}/move`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ column })
  })
  return res.json()
}

async function addColumnApi(name: string): Promise<Column> {
  const res = await fetch('/api/todo/colunas', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name })
  })
  return res.json()
}

async function renameColumnApi(id: string, name: string): Promise<Column> {
  const res = await fetch(`/api/todo/colunas/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name })
  })
  return res.json()
}

async function deleteColumnApi(id: string): Promise<void> {
  await fetch(`/api/todo/colunas/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

function renderBoard(board: BoardData) {
  const container = document.getElementById('board-container') as HTMLElement
  const sorted = [...board.columns].sort((a, b) => a.order - b.order)

  if (editMode) container.classList.add('edit-mode')
  else container.classList.remove('edit-mode')

  container.innerHTML = sorted.map(col => {
    const colTasks = board.tasks[col.id] || []
    const cardsHtml = colTasks.map(t => {
      const stale = !t.done && t.column === 'in-progress' && isStale(t.movedAt)
      return `
      <div class="board-card ${t.done ? 'done' : ''}" draggable="true" data-id="${t.id}" data-col="${col.id}">
        <button class="card-check">${t.done ? '✓' : ''}</button>
        <div class="card-text-wrap">
          <span class="card-text">${escapeHtml(t.text)}</span>
          <span class="card-date ${stale ? 'stale' : ''}">
            ${t.done ? '✓ ' : ''}${formatDate(t.createdAt)}
            ${t.column === 'in-progress' && !t.done ? ' · ' + timeSince(t.movedAt) : ''}
            ${stale ? ` ⚠️ +${notifConfig.hours}h` : ''}
          </span>
        </div>
        <button class="card-delete" title="Remover">✕</button>
      </div>`
    }).join('')

    return `
      <div class="board-col" data-col="${col.id}">
        <div class="board-col-header">
          <input class="board-col-title" value="${escapeHtml(col.name)}" data-col-id="${col.id}" maxlength="40" ${editMode ? '' : 'readonly'}>
          <span class="board-col-count">${colTasks.length}</span>
          <button class="board-col-del" title="Deletar coluna">✕</button>
        </div>
        <div class="board-col-body" data-col="${col.id}">
          ${cardsHtml || `<div class="empty-state" style="padding:20px 8px;font-size:0.8rem">Vazio</div>`}
        </div>
        <div class="board-col-footer">
          <input type="text" placeholder="+ Adicionar tarefa..." class="col-add-input" data-col="${col.id}">
        </div>
      </div>`
  }).join('')

  attachEvents(container, board)
}

function attachEvents(container: HTMLElement, board: BoardData) {
  container.querySelectorAll('.board-col-title').forEach(el => {
    el.addEventListener('blur', async e => {
      const input = e.target as HTMLInputElement
      if (input.readOnly) return
      const colId = input.dataset.colId || ''
      const name = input.value.trim()
      if (!name) { input.value = board.columns.find(c => c.id === colId)?.name || ''; return }
      if (name !== board.columns.find(c => c.id === colId)?.name) {
        await renameColumnApi(colId, name)
        const newBoard = await loadBoard()
        renderBoard(newBoard)
      }
    })
    el.addEventListener('keydown', e => {
      if (e.key === 'Enter') (e.target as HTMLInputElement).blur()
    })
  })

  container.querySelectorAll('.board-col-del').forEach(el => {
    el.addEventListener('click', async () => {
      const col = (el as HTMLElement).closest('.board-col') as HTMLElement
      const colId = col.dataset.col || ''
      const colName = board.columns.find(c => c.id === colId)?.name || ''
      if (!confirm(`Deletar coluna "${colName}" e todas as tarefas?`)) return
      await deleteColumnApi(colId)
      const newBoard = await loadBoard()
      renderBoard(newBoard)
    })
  })

  container.querySelectorAll('.col-add-input').forEach(el => {
    const input = el as HTMLInputElement
    input.addEventListener('keydown', async e => {
      if (e.key !== 'Enter') return
      const text = input.value.trim()
      if (!text) return
      input.value = ''
      input.disabled = true
      const col = input.dataset.col || ''
      await createTask(text, col)
      const newBoard = await loadBoard()
      renderBoard(newBoard)
    })
  })

  container.querySelectorAll('.card-check').forEach(el => {
    el.addEventListener('click', async e => {
      e.stopPropagation()
      const card = (e.target as HTMLElement).closest('.board-card') as HTMLElement
      const id = parseInt(card.dataset.id || '0')
      await toggleTask(id)
      const newBoard = await loadBoard()
      renderBoard(newBoard)
    })
  })

  container.querySelectorAll('.card-delete').forEach(el => {
    el.addEventListener('click', async e => {
      e.stopPropagation()
      const card = (e.target as HTMLElement).closest('.board-card') as HTMLElement
      const id = parseInt(card.dataset.id || '0')
      await deleteTaskApi(id)
      const newBoard = await loadBoard()
      renderBoard(newBoard)
    })
  })

  container.querySelectorAll('.board-card').forEach(el => {
    el.addEventListener('dragstart', e => {
      const card = e.target as HTMLElement
      dragTaskId = parseInt(card.dataset.id || '0')
      card.classList.add('dragging')
      e.dataTransfer?.setData('text/plain', card.dataset.id || '')
      e.dataTransfer!.effectAllowed = 'move'
    })
    el.addEventListener('dragend', e => {
      const card = e.target as HTMLElement
      card.classList.remove('dragging')
      dragTaskId = null
      container.querySelectorAll('.board-col-body').forEach(b => b.classList.remove('drag-over'))
    })
  })

  container.querySelectorAll('.board-col-body').forEach(el => {
    el.addEventListener('dragover', e => {
      e.preventDefault()
      e.dataTransfer!.dropEffect = 'move'
      el.classList.add('drag-over')
    })
    el.addEventListener('dragleave', () => {
      el.classList.remove('drag-over')
    })
    el.addEventListener('drop', async e => {
      e.preventDefault()
      el.classList.remove('drag-over')
      const colBody = el as HTMLElement
      const toCol = colBody.dataset.col || ''
      const taskId = dragTaskId
      if (!taskId || !toCol) return
      const task = Object.values(board.tasks).flat().find(t => t.id === taskId)
      if (task && task.column === toCol) return
      await moveTask(taskId, toCol)
      const newBoard = await loadBoard()
      renderBoard(newBoard)
    })
  })
}

async function loadNotifConfig(): Promise<NotifConfig> {
  const res = await fetch('/api/todo/notificacao')
  return res.json()
}

async function saveNotifConfig(config: NotifConfig): Promise<NotifConfig> {
  const res = await fetch('/api/todo/notificacao', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(config)
  })
  return res.json()
}

export async function initTodo() {
  const editBtn = document.getElementById('board-edit-btn') as HTMLButtonElement
  const colInput = document.getElementById('coluna-input') as HTMLInputElement
  const colAddBtn = document.getElementById('coluna-add-btn') as HTMLButtonElement
  const editBar = document.getElementById('coluna-edit-bar') as HTMLElement
  const notifCheck = document.getElementById('notif-enabled') as HTMLInputElement
  const notifHours = document.getElementById('notif-hours') as HTMLInputElement

  async function refresh() {
    const board = await loadBoard()
    renderBoard(board)
  }

  async function loadConfig() {
    try {
      notifConfig = await loadNotifConfig()
      notifCheck.checked = notifConfig.enabled
      notifHours.value = String(notifConfig.hours)
    } catch {}
    refresh()
  }

  async function applyNotifConfig() {
    notifConfig = await saveNotifConfig({
      enabled: notifCheck.checked,
      hours: parseInt(notifHours.value) || 24
    })
    refresh()
  }

  editBtn.addEventListener('click', () => {
    editMode = !editMode
    editBtn.classList.toggle('active', editMode)
    editBar.hidden = !editMode
    loadConfig()
  })

  colAddBtn.addEventListener('click', async () => {
    const name = colInput.value.trim()
    if (!name) return
    colInput.value = ''
    await addColumnApi(name)
    await refresh()
  })

  colInput.addEventListener('keydown', async e => {
    if (e.key === 'Enter') colAddBtn.click()
  })

  notifCheck.addEventListener('change', applyNotifConfig)
  notifHours.addEventListener('change', applyNotifConfig)

  setInterval(refresh, 30000)
  refresh()
}
