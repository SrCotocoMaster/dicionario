import { useState, useEffect, useCallback, useRef } from 'react'
import { MarkdownEditor, renderMarkdown } from './MarkdownEditor'

interface Task {
  id: number
  text: string
  description: string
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

interface ColumnNotifConfig {
  enabled: boolean
  hours: number
}

type NotifConfig = Record<string, ColumnNotifConfig>

type ResizeDir = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw'

const RESIZE_DIRS: ResizeDir[] = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw']

function formatDate(iso: string): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' }) +
    ' ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
}

function timeSince(iso: string, staleHours: number): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (isNaN(d.getTime())) return ''
  const diff = Date.now() - d.getTime()
  const hours = Math.floor(diff / (1000 * 60 * 60))
  if (hours < 1) return 'agora'
  if (hours < staleHours) return `há ${hours}h`
  const days = Math.floor(hours / 24)
  return `há ${days}d ${hours % 24}h`
}

function isStale(iso: string, staleHours: number): boolean {
  if (!iso) return false
  const d = new Date(iso)
  if (isNaN(d.getTime())) return false
  return Date.now() - d.getTime() > staleHours * 60 * 60 * 1000
}

function parseDuration(input: string): number {
  const m = input.trim().match(/^(\d+(?:\.\d+)?)\s*(d|dia|h|horas?|m|min|minutos?|s|seg|segundos?)$/i)
  if (!m) return 24
  const v = parseFloat(m[1])
  switch (m[2][0].toLowerCase()) {
    case 'd': return v * 24
    case 'h': return v
    case 'm': return v / 60
    case 's': return v / 3600
    default: return v
  }
}

function formatDuration(hours: number): string {
  if (!hours || hours <= 0) return '24h'
  if (hours >= 24) {
    const days = hours / 24
    if (Number.isInteger(days)) return `${days}d`
    return `${days.toFixed(1)}d`
  }
  if (hours >= 1) return `${hours}h`
  const mins = Math.round(hours * 60)
  if (mins >= 1) return `${mins}m`
  return `${Math.round(hours * 3600)}s`
}

async function api<T>(url: string, opts?: RequestInit): Promise<T> {
  const res = await fetch(url, opts)
  return res.json()
}

interface TaskFormData {
  title: string
  description: string
}

function ResizeHandles({ panelRef }: { panelRef: React.RefObject<HTMLDivElement | null> }) {
  const resizeRef = useRef<{ dir: ResizeDir; startX: number; startY: number; startW: number; startH: number } | null>(null)

  const onPointerDown = (dir: ResizeDir) => (e: React.PointerEvent) => {
    e.stopPropagation()
    e.preventDefault()
    const el = e.currentTarget as HTMLElement
    const panel = panelRef.current
    if (!panel) return
    const rect = panel.getBoundingClientRect()
    resizeRef.current = { dir, startX: e.clientX, startY: e.clientY, startW: rect.width, startH: rect.height }
    el.setPointerCapture(e.pointerId)
  }

  const onPointerMove = (e: React.PointerEvent) => {
    const r = resizeRef.current
    if (!r) return
    const panel = panelRef.current
    if (!panel) return
    let dw = 0, dh = 0
    if (r.dir.includes('e')) dw = e.clientX - r.startX
    if (r.dir.includes('w')) dw = r.startX - e.clientX
    if (r.dir.includes('s')) dh = e.clientY - r.startY
    if (r.dir.includes('n')) dh = r.startY - e.clientY
    panel.style.width = `${Math.max(400, r.startW + dw)}px`
    panel.style.height = `${Math.max(300, r.startH + dh)}px`
  }

  const onPointerUp = () => {
    resizeRef.current = null
  }

  return (
    <>
      {RESIZE_DIRS.map(dir => (
        <div key={dir} className={`resize-handle resize-handle-${dir}`}
          onPointerDown={onPointerDown(dir)}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp} />
      ))}
    </>
  )
}

function TaskEditorModal({ column, onSave, onCancel }: {
  column: Column
  onSave: (data: TaskFormData) => void
  onCancel: () => void
}) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const dialogRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  const handleSave = () => {
    if (!title.trim()) return
    onSave({ title: title.trim(), description: description.trim() })
  }

  return (
    <div className="dialog-overlay" onClick={e => { if (e.target === e.currentTarget) onCancel() }}>
      <div className="dialog-box task-editor-dialog" ref={dialogRef}>
        <ResizeHandles panelRef={dialogRef} />
        <div className="task-editor-header">
          <h3>Nova tarefa em {column.name}</h3>
        </div>
        <div className="task-editor-body">
          <input type="text" placeholder="Título da tarefa..." className="task-editor-title"
            value={title} onChange={e => setTitle(e.target.value)}
            ref={inputRef}
            onKeyDown={e => e.key === 'Enter' && handleSave()} />
          <MarkdownEditor body={description} onBodyChange={setDescription} minHeight="200px" />
        </div>
        <div className="task-editor-actions">
          <button className="btn-primary" onClick={handleSave}>Adicionar</button>
          <button className="btn-cancel" onClick={onCancel}>Cancelar</button>
        </div>
      </div>
    </div>
  )
}

function TaskViewModal({ task, boardCols, onSave, onCancel }: {
  task: Task
  boardCols: Column[]
  onSave: (id: number, description: string) => void
  onCancel: () => void
}) {
  const [description, setDescription] = useState(task.description)
  const dialogRef = useRef<HTMLDivElement>(null)

  const colName = boardCols.find(c => c.id === task.column)?.name || task.column

  return (
    <div className="dialog-overlay" onClick={e => { if (e.target === e.currentTarget) onCancel() }}>
      <div className="dialog-box task-view-dialog" ref={dialogRef}>
        <ResizeHandles panelRef={dialogRef} />
        <div className="task-view-header">
          <h3>{task.text}</h3>
        </div>
        <div className="task-view-meta">
          <span className="task-view-col">{colName}</span>
          <span className="task-view-date">Criada: {formatDate(task.createdAt)}</span>
        </div>
        <div className="task-view-body">
          <MarkdownEditor body={description} onBodyChange={setDescription} minHeight="200px" />
        </div>
        <div className="task-editor-actions">
          <button className="btn-primary" onClick={() => onSave(task.id, description)}>Salvar</button>
          <button className="btn-cancel" onClick={onCancel}>Fechar</button>
        </div>
      </div>
    </div>
  )
}

export function Todo() {
  const [board, setBoard] = useState<BoardData | null>(null)
  const [notifConfig, setNotifConfig] = useState<NotifConfig>({})
  const dragTaskId = useRef<number | null>(null)
  const [editorColumn, setEditorColumn] = useState<Column | null>(null)
  const [viewTask, setViewTask] = useState<Task | null>(null)

  const refresh = useCallback(async () => {
    const [b, n] = await Promise.all([
      api<BoardData>('/api/todo/board'),
      api<NotifConfig>('/api/todo/notificacao').catch(() => ({}))
    ])
    setBoard(b)
    setNotifConfig(n)
  }, [])

  useEffect(() => {
    refresh()
    const id = setInterval(refresh, 30000)
    return () => clearInterval(id)
  }, [refresh])

  const handleAddTask = useCallback(async (text: string, description: string, col: string) => {
    await api('/api/todo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, description, column: col })
    })
    await refresh()
  }, [refresh])

  const handleToggle = useCallback(async (id: number) => {
    await api(`/api/todo/${id}`, { method: 'PUT' })
    await refresh()
  }, [refresh])

  const handleDeleteTask = useCallback(async (id: number) => {
    await api(`/api/todo/${id}`, { method: 'DELETE' })
    await refresh()
  }, [refresh])

  const handleMove = useCallback(async (id: number, column: string) => {
    await api(`/api/todo/${id}/move`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ column })
    })
    await refresh()
  }, [refresh])

  const handleNotifChange = useCallback(async (column: string, enabled: boolean, hours: number) => {
    const cfg = await api<NotifConfig>('/api/todo/notificacao', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ column, enabled, hours })
    })
    setNotifConfig(cfg)
  }, [])

  const handleEditorSave = (data: TaskFormData) => {
    if (!editorColumn) return
    handleAddTask(data.title, data.description, editorColumn.id)
    setEditorColumn(null)
  }

  const handleUpdateDescription = useCallback(async (id: number, description: string) => {
    await api(`/api/todo/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ description })
    })
    setViewTask(null)
    await refresh()
  }, [refresh])

  if (!board) return <section id="tab-todo" className="tab-content active"><div className="tab-header"><h2>Board de Tarefas</h2></div></section>

  const sortedCols = [...board.columns].sort((a, b) => a.order - b.order)

  return (
    <section id="tab-todo" className="tab-content active">
      <div className="tab-header">
        <h2>Board de Tarefas</h2>
      </div>
      <div id="board-container" className="board-container">
        {sortedCols.map(col => (
          <BoardColumn
            key={col.id}
            column={col}
            tasks={board.tasks[col.id] || []}
            notifConfig={notifConfig[col.id] || { enabled: false, hours: 24 }}
            dragTaskId={dragTaskId}
            onAddTaskClick={() => setEditorColumn(col)}
            onToggle={handleToggle}
            onDeleteTask={handleDeleteTask}
            onMove={handleMove}
            onNotifChange={handleNotifChange}
            onViewTask={setViewTask}
          />
        ))}
      </div>
      {editorColumn && (
        <TaskEditorModal
          column={editorColumn}
          onSave={handleEditorSave}
          onCancel={() => setEditorColumn(null)} />
      )}
      {viewTask && (
        <TaskViewModal
          task={viewTask}
          boardCols={board.columns}
          onSave={handleUpdateDescription}
          onCancel={() => setViewTask(null)} />
      )}
    </section>
  )
}

interface ColumnProps {
  column: Column
  tasks: Task[]
  notifConfig: ColumnNotifConfig
  dragTaskId: React.MutableRefObject<number | null>
  onAddTaskClick: () => void
  onToggle: (id: number) => void
  onDeleteTask: (id: number) => void
  onMove: (id: number, col: string) => void
  onNotifChange: (col: string, enabled: boolean, hours: number) => void
  onViewTask: (task: Task) => void
}

function BoardColumn({ column, tasks, notifConfig, dragTaskId, onAddTaskClick, onToggle, onDeleteTask, onMove, onNotifChange, onViewTask }: ColumnProps) {
  const [hoursText, setHoursText] = useState(() => formatDuration(notifConfig.hours))

  useEffect(() => {
    setHoursText(formatDuration(notifConfig.hours))
  }, [notifConfig.hours])

  const commitHours = () => {
    const parsed = parseDuration(hoursText)
    if (parsed > 0) onNotifChange(column.id, notifConfig.enabled, parsed)
    else setHoursText(formatDuration(notifConfig.hours))
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.currentTarget.classList.remove('drag-over')
    const id = dragTaskId.current
    if (id === null) return
    dragTaskId.current = null
    onMove(id, column.id)
  }

  return (
    <div className="board-col" data-col={column.id}>
      <div className="board-col-header">
        <span className="board-col-title-static">{column.name}</span>
        <span className="board-col-count">{tasks.length}</span>
      </div>
      <div className="board-col-notif">
        <label className="notif-config-label">🔔</label>
        <input type="checkbox" className="notif-checkbox" checked={notifConfig.enabled}
          onChange={e => onNotifChange(column.id, e.target.checked, parseDuration(hoursText))} />
        <input type="text" className="notif-hours" value={hoursText}
          onChange={e => setHoursText(e.target.value)}
          onBlur={commitHours}
          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); (e.target as HTMLElement).blur() } }} />
      </div>
      <div className="board-col-body" data-col={column.id}
        onDragOver={e => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; e.currentTarget.classList.add('drag-over') }}
        onDragLeave={e => e.currentTarget.classList.remove('drag-over')}
        onDrop={handleDrop}
      >
        {tasks.length === 0
          ? <div className="empty-state" style={{ padding: '20px 8px', fontSize: '0.8rem' }}>Vazio</div>
          : tasks.map(t => (
            <BoardCard key={t.id} task={t} notifConfig={notifConfig}
              dragTaskId={dragTaskId} onToggle={onToggle} onDelete={onDeleteTask}
              onViewTask={onViewTask} />
          ))
        }
      </div>
      <div className="board-col-footer" style={{ display: 'flex', justifyContent: 'center', padding: '10px' }}>
        <button className="col-add-btn" onClick={onAddTaskClick} style={{ width: '100%' }}>+ Adicionar tarefa</button>
      </div>
    </div>
  )
}

interface CardProps {
  task: Task
  notifConfig: ColumnNotifConfig
  dragTaskId: React.MutableRefObject<number | null>
  onToggle: (id: number) => void
  onDelete: (id: number) => void
  onViewTask: (task: Task) => void
}

function BoardCard({ task, notifConfig, dragTaskId, onToggle, onDelete, onViewTask }: CardProps) {
  const stale = !task.done && isStale(task.movedAt, notifConfig.hours)

  const handleClick = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement
    if (target.closest('.card-check') || target.closest('.card-delete')) return
    onViewTask(task)
  }

  return (
    <div className={'board-card' + (task.done ? ' done' : '')} draggable
      data-id={task.id} data-col={task.column}
      onClick={handleClick}
      onDragStart={e => {
        dragTaskId.current = task.id
        e.currentTarget.classList.add('dragging')
        e.dataTransfer.setData('text/plain', String(task.id))
        e.dataTransfer.effectAllowed = 'move'
      }}
      onDragEnd={e => e.currentTarget.classList.remove('dragging')}
    >
      <button className="card-check" onClick={e => { e.stopPropagation(); onToggle(task.id) }}>{task.done ? '✓' : ''}</button>
      <div className="card-text-wrap">
        <span className="card-text">{task.text}</span>
        <span className={'card-date' + (stale ? ' stale' : '')}>
          {formatDate(task.createdAt)}
          {!task.done && task.column === 'in-progress' ? ' · ' + timeSince(task.movedAt, notifConfig.hours) : ''}
          {stale ? ' ⚠️ +' + notifConfig.hours + 'h' : ''}
        </span>
      </div>
      <button className="card-delete" title="Remover" onClick={e => { e.stopPropagation(); onDelete(task.id) }}>✕</button>
    </div>
  )
}
