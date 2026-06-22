import { readFileSync, writeFileSync, readdirSync, unlinkSync, existsSync, mkdirSync, rmdirSync } from 'fs'
import { join } from 'path'
import { fileURLToPath } from 'url'

const __dirname = join(fileURLToPath(import.meta.url), '..', '..', '..')
const DICIONARIO_FILE = join(__dirname, 'dicionario', 'comandos-wsl.md')
const TODO_FILE = join(__dirname, 'todo', 'tarefas.md')
const NOTAS_DIR = join(__dirname, 'notas')

export interface Command {
  command: string
  description: string
}

export interface Section {
  name: string
  description: string
  commands: Command[]
}

export interface Task {
  id: number
  text: string
  description: string
  done: boolean
  column: string
  createdAt: string
  movedAt: string
}

export interface Column {
  id: string
  name: string
  order: number
}

export interface BoardData {
  columns: Column[]
  tasks: Record<string, Task[]>
}

export interface Note {
  id: string
  title: string
  content: string
  conjunto: string
}

export interface Conjunto {
  id: string
  name: string
  order: number
}

function slugify(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'untitled'
}

const COLUNAS_FILE = join(__dirname, 'todo', 'colunas.md')
const NOTIFICACAO_FILE = join(__dirname, 'todo', 'notificacao.json')
const CONJUNTOS_FILE = join(NOTAS_DIR, 'conjuntos.json')

export interface ColumnNotifConfig {
  enabled: boolean
  hours: number
}

export type NotificacaoConfig = Record<string, ColumnNotifConfig>

function ensureTodoDir() {
  const dir = join(__dirname, 'todo')
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true })
}

export function readColumns(): Column[] {
  ensureTodoDir()
  if (!existsSync(COLUNAS_FILE)) {
    const defaults = ['BackLog', 'In Progress', 'Paused', 'Closed']
    writeColumns(defaults.map((n, i) => ({ id: slugify(n), name: n, order: i })))
  }
  const content = readFileSync(COLUNAS_FILE, 'utf-8')
  const columns: Column[] = []
  for (const line of content.split('\n')) {
    const match = line.match(/^- (.+)/)
    if (match) columns.push({ id: slugify(match[1]), name: match[1].trim(), order: columns.length })
  }
  return columns
}

export function writeColumns(columns: Column[]): void {
  ensureTodoDir()
  const lines = columns.map(c => `- ${c.name}`)
  writeFileSync(COLUNAS_FILE, lines.join('\n') + '\n', 'utf-8')
}

export function addColumn(name: string): Column {
  const columns = readColumns()
  const id = slugify(name)
  const col: Column = { id, name: name.trim(), order: columns.length }
  columns.push(col)
  writeColumns(columns)
  return col
}

export function renameColumn(id: string, name: string): Column | null {
  const columns = readColumns()
  const col = columns.find(c => c.id === id)
  if (!col) return null
  col.name = name.trim()
  writeColumns(columns)
  return col
}

export function deleteColumn(id: string): boolean {
  let columns = readColumns()
  const before = columns.length
  columns = columns.filter(c => c.id !== id)
  if (columns.length === before) return false
  columns = columns.map((c, i) => ({ ...c, order: i }))
  writeColumns(columns)
  return true
}

export function parseDictionary(content: string): Section[] {
  const sections: Section[] = []
  const lines = content.split('\n')
  let currentSection: Section | null = null
  let inCodeBlock = false
  let descriptionLines: string[] = []

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]

    if (line.startsWith('## ')) {
      if (currentSection) {
        currentSection.description = descriptionLines.join(' ').trim()
        sections.push(currentSection)
      }
      currentSection = { name: line.replace('## ', '').trim(), description: '', commands: [] }
      descriptionLines = []
      inCodeBlock = false
      continue
    }

    if (line.trim() === '```bash') {
      inCodeBlock = true
      continue
    }

    if (line.trim() === '```' && inCodeBlock) {
      inCodeBlock = false
      continue
    }

    if (inCodeBlock && currentSection) {
      const cmdMatch = line.match(/(\S[^#]+?)\s*#\s*(.+)/)
      if (cmdMatch) {
        currentSection.commands.push({
          command: cmdMatch[1].trim(),
          description: cmdMatch[2].trim()
        })
      } else {
        const bareMatch = line.match(/^(\S[^#]*)$/)
        if (bareMatch && line.trim()) {
          currentSection.commands.push({
            command: bareMatch[1].trim(),
            description: ''
          })
        }
      }
      continue
    }

    if (!inCodeBlock && currentSection && line.trim() && !line.startsWith('#') && !line.startsWith('---')) {
      descriptionLines.push(line.trim())
    }
  }

  if (currentSection) {
    currentSection.description = descriptionLines.join(' ').trim()
    sections.push(currentSection)
  }

  return sections
}

export function readDictionary(): Section[] {
  if (!existsSync(DICIONARIO_FILE)) return []
  const content = readFileSync(DICIONARIO_FILE, 'utf-8')
  return parseDictionary(content)
}

export function appendCommandToDictionary(command: string, description: string, sectionName: string): void {
  const content = readFileSync(DICIONARIO_FILE, 'utf-8')
  const sectionRegex = new RegExp('(##\\s+' + sectionName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[\\s\\S]*?)(\\n---|$)')
  const match = content.match(sectionRegex)
  if (match) {
    const sec = match[1]
    const closeIdx = sec.lastIndexOf('\n```')
    if (closeIdx > 0) {
      const newSec = sec.slice(0, closeIdx) + '\n' + command + '  # ' + description + sec.slice(closeIdx)
      writeFileSync(DICIONARIO_FILE, content.replace(sec, newSec), 'utf-8')
    } else {
      const newSec = sec + '\n```bash\n' + command + '  # ' + description + '\n```'
      writeFileSync(DICIONARIO_FILE, content.replace(sec, newSec), 'utf-8')
    }
  } else {
    const newSec = '\n---\n\n## ' + sectionName + '\n\n```bash\n' + command + '  # ' + description + '\n```'
    writeFileSync(DICIONARIO_FILE, content + newSec, 'utf-8')
  }
}

function nowISO(): string {
  return new Date().toISOString()
}

export function readBoard(): BoardData {
  const columns = readColumns()
  const tasks: Record<string, Task[]> = {}
  for (const col of columns) tasks[col.id] = []

  if (!existsSync(TODO_FILE)) return { columns, tasks }

  const content = readFileSync(TODO_FILE, 'utf-8')
  const lines = content.split('\n')
  let currentCol = columns[0]?.id || 'backlog'
  let idCounter = 1
  let i = 0

  while (i < lines.length) {
    const line = lines[i]
    const sectionMatch = line.match(/^## (.+)/)
    if (sectionMatch) {
      const matched = columns.find(c => c.name.toLowerCase() === sectionMatch[1].trim().toLowerCase())
      if (matched) currentCol = matched.id
      i++
      continue
    }
    const taskMatch = line.match(/^- \[([ x])\] (.+)/)
    if (taskMatch) {
      const title = taskMatch[2].trim()
      let description = ''
      i++
      while (i < lines.length && lines[i].startsWith('  ')) {
        const descMatch = lines[i].match(/^  description: (.+)/)
        if (descMatch) {
          description = descMatch[1].trim()
        }
        const dateMatch = lines[i].match(/^  \(criado: (.+?), movido: (.+?)\)$/)
        if (dateMatch) {
          tasks[currentCol].push({
            id: idCounter++,
            text: title,
            description,
            done: taskMatch[1] === 'x',
            column: currentCol,
            createdAt: dateMatch[1],
            movedAt: dateMatch[2]
          })
          break
        }
        i++
      }
      continue
    }
    i++
  }

  return { columns, tasks }
}

export function readTodo(): Task[] {
  const board = readBoard()
  return Object.values(board.tasks).flat()
}

export function writeTodo(tasks: Task[]): void {
  const columns = readColumns()
  const grouped: Record<string, Task[]> = {}
  for (const col of columns) grouped[col.id] = []
  for (const t of tasks) {
    const col = columns.find(c => c.id === t.column) ? t.column : columns[0]?.id || 'backlog'
    if (!grouped[col]) grouped[col] = []
    grouped[col].push({ ...t, column: col })
  }
  let md = '# Tarefas\n'
  for (const col of columns) {
    md += `\n## ${col.name}\n\n`
    for (const t of grouped[col.id] || []) {
      md += `- [${t.done ? 'x' : ' '}] ${t.text}\n`
      if (t.description) {
        md += `  description: ${t.description}\n`
      }
      md += `  (criado: ${t.createdAt || nowISO()}, movido: ${t.movedAt || nowISO()})\n\n`
    }
  }
  writeFileSync(TODO_FILE, md, 'utf-8')
}

export function addTask(text: string, column: string, description = ''): Task {
  const tasks = readTodo()
  const id = tasks.length > 0 ? Math.max(...tasks.map(t => t.id)) + 1 : 1
  const now = nowISO()
  const task: Task = { id, text: text.trim(), description, done: false, column, createdAt: now, movedAt: now }
  tasks.push(task)
  writeTodo(tasks)
  return task
}

export function moveTask(taskId: number, toColumn: string): Task | null {
  const tasks = readTodo()
  const task = tasks.find(t => t.id === taskId)
  if (!task) return null
  task.column = toColumn
  task.movedAt = nowISO()
  writeTodo(tasks)
  return task
}

function ensureNotasDir() {
  if (!existsSync(NOTAS_DIR)) mkdirSync(NOTAS_DIR, { recursive: true })
}

export function readConjuntos(): Conjunto[] {
  ensureNotasDir()
  if (!existsSync(CONJUNTOS_FILE)) return []
  return JSON.parse(readFileSync(CONJUNTOS_FILE, 'utf-8'))
}

export function saveConjuntos(list: Conjunto[]): void {
  ensureNotasDir()
  writeFileSync(CONJUNTOS_FILE, JSON.stringify(list, null, 2), 'utf-8')
}

export function addConjunto(name: string): Conjunto {
  const list = readConjuntos()
  const id = slugify(name)
  const c: Conjunto = { id, name: name.trim(), order: list.length }
  list.push(c)
  saveConjuntos(list)
  const dir = join(NOTAS_DIR, id)
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true })
  return c
}

export function renameConjunto(id: string, name: string): Conjunto | null {
  const list = readConjuntos()
  const c = list.find(c => c.id === id)
  if (!c) return null
  c.name = name.trim()
  saveConjuntos(list)
  return c
}

export function deleteConjunto(id: string): boolean {
  const list = readConjuntos()
  const before = list.length
  const filtered = list.filter(c => c.id !== id)
  if (filtered.length === before) return false
  saveConjuntos(filtered.map((c, i) => ({ ...c, order: i })))
  const dir = join(NOTAS_DIR, id)
  if (existsSync(dir)) {
    const files = readdirSync(dir).filter(f => f.endsWith('.md'))
    for (const f of files) unlinkSync(join(dir, f))
    rmdirSync(dir)
  }
  return true
}

function scanNotes(dirPath: string, conjunto: string): Note[] {
  if (!existsSync(dirPath)) return []
  return readdirSync(dirPath)
    .filter(f => f.endsWith('.md'))
    .map(f => {
      const content = readFileSync(join(dirPath, f), 'utf-8')
      const titleMatch = content.match(/^# (.+)/)
      const title = titleMatch ? titleMatch[1] : f.replace('.md', '')
      return { id: f.replace('.md', ''), title, content: extractBody(content, title), conjunto }
    })
}

export function listNotes(conjunto?: string): Note[] {
  ensureNotasDir()
  if (conjunto) {
    const dir = join(NOTAS_DIR, conjunto)
    return scanNotes(dir, conjunto)
  }
  const all: Note[] = []
  all.push(...scanNotes(NOTAS_DIR, ''))
  for (const entry of readdirSync(NOTAS_DIR)) {
    const full = join(NOTAS_DIR, entry)
    if (entry !== 'conjuntos.json' && existsSync(full) && !entry.endsWith('.md')) {
      all.push(...scanNotes(full, entry))
    }
  }
  return all
}

function resolveNotePath(id: string, conjunto?: string): string {
  const dir = conjunto ? join(NOTAS_DIR, conjunto) : NOTAS_DIR
  return join(dir, `${id}.md`)
}

function extractBody(content: string, title: string): string {
  const bodyStart = content.indexOf('\n\n')
  return bodyStart > 0 ? content.substring(bodyStart + 2) : ''
}

export function readNote(id: string, conjunto?: string): Note | null {
  const filePath = resolveNotePath(id, conjunto)
  if (!existsSync(filePath)) return null
  const content = readFileSync(filePath, 'utf-8')
  const titleMatch = content.match(/^# (.+)/)
  const title = titleMatch ? titleMatch[1] : id
  return { id, title, content: extractBody(content, title), conjunto: conjunto || '' }
}

export function writeNote(id: string, title: string, body: string, conjunto = ''): Note {
  ensureNotasDir()
  if (conjunto) {
    const dir = join(NOTAS_DIR, conjunto)
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true })
  }
  const filePath = resolveNotePath(id, conjunto)
  const fileContent = `# ${title}\n\n${body}`
  writeFileSync(filePath, fileContent, 'utf-8')
  return { id, title, content: body, conjunto }
}

export function deleteNote(id: string, conjunto?: string): void {
  const filePath = resolveNotePath(id, conjunto)
  if (existsSync(filePath)) unlinkSync(filePath)
}

export function moveNote(id: string, fromConjunto: string, toConjunto: string): Note | null {
  const fromPath = resolveNotePath(id, fromConjunto)
  if (!existsSync(fromPath)) return null
  if (toConjunto) {
    const dir = join(NOTAS_DIR, toConjunto)
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true })
  }
  const toPath = resolveNotePath(id, toConjunto)
  const content = readFileSync(fromPath, 'utf-8')
  writeFileSync(toPath, content, 'utf-8')
  unlinkSync(fromPath)
  const titleMatch = content.match(/^# (.+)/)
  const title = titleMatch ? titleMatch[1] : id
  return { id, title, content: extractBody(content, title), conjunto: toConjunto }
}

export function readNotificacaoConfig(): NotificacaoConfig {
  ensureTodoDir()
  if (!existsSync(NOTIFICACAO_FILE)) {
    const cols = readColumns()
    const def: NotificacaoConfig = {}
    for (const col of cols) {
      def[col.id] = { enabled: col.id === 'in-progress', hours: 24 }
    }
    writeFileSync(NOTIFICACAO_FILE, JSON.stringify(def, null, 2), 'utf-8')
    return def
  }
  const raw = JSON.parse(readFileSync(NOTIFICACAO_FILE, 'utf-8'))
  if (raw.enabled !== undefined && raw.hours !== undefined) {
    const cols = readColumns()
    const migrated: NotificacaoConfig = {}
    for (const col of cols) {
      migrated[col.id] = { enabled: col.id === 'in-progress' ? raw.enabled : false, hours: raw.hours }
    }
    writeFileSync(NOTIFICACAO_FILE, JSON.stringify(migrated, null, 2), 'utf-8')
    return migrated
  }
  return raw
}

export function saveNotificacaoConfig(config: NotificacaoConfig): NotificacaoConfig {
  ensureTodoDir()
  writeFileSync(NOTIFICACAO_FILE, JSON.stringify(config, null, 2), 'utf-8')
  return config
}

export { DICIONARIO_FILE, TODO_FILE, NOTAS_DIR }
