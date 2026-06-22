import notifier from 'node-notifier'
import { readBoard, readNotificacaoConfig, readColumns } from './utils/md.js'

const NOTIFIED_TASKS = new Set<number>()
const CHECK_INTERVAL = 5 * 60 * 1000

let intervalId: ReturnType<typeof setInterval> | null = null

function getConfig() {
  try { return readNotificacaoConfig() }
  catch { return {} }
}

function formatDuration(ms: number): string {
  const hours = Math.floor(ms / (1000 * 60 * 60))
  const mins = Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60))
  if (hours >= 24) {
    const days = Math.floor(hours / 24)
    return `${days}d ${hours % 24}h`
  }
  return `${hours}h ${mins}m`
}

function checkStaleTasks() {
  try {
    const config = getConfig()
    const board = readBoard()
    const now = Date.now()

    for (const col of readColumns()) {
      const colConfig = config[col.id]
      if (!colConfig || !colConfig.enabled) continue
      const staleThreshold = colConfig.hours * 60 * 60 * 1000
      const tasks = board.tasks[col.id] || []

      for (const task of tasks) {
        if (task.done || NOTIFIED_TASKS.has(task.id)) continue
        const movedTime = new Date(task.movedAt).getTime()
        if (isNaN(movedTime)) continue
        const elapsed = now - movedTime
        if (elapsed >= staleThreshold) {
          NOTIFIED_TASKS.add(task.id)
          const duration = formatDuration(elapsed)
          notifier.notify({
            title: `⏰ Tarefa parada (${colConfig.hours}h em "${col.name}")!`,
            message: `"${task.text}" — há ${duration}`,
            sound: true,
            wait: false,
            timeout: 10
          })
        }
      }
    }

    const LIMIT = 500
    if (NOTIFIED_TASKS.size > LIMIT) {
      const toDelete = [...NOTIFIED_TASKS].slice(0, NOTIFIED_TASKS.size - LIMIT)
      toDelete.forEach(id => NOTIFIED_TASKS.delete(id))
    }
  } catch (err) {
    console.error('[Notifier] Error:', err)
  }
}

export function startNotifier() {
  checkStaleTasks()
  intervalId = setInterval(checkStaleTasks, CHECK_INTERVAL)
  const config = getConfig()
  const enabled = Object.values(config).some(c => c.enabled)
  console.log(`  \x1b[38;5;214m📬 Notificações (${enabled ? 'ativadas' : 'desativadas'}, a cada ${CHECK_INTERVAL / 60000} min)\x1b[0m`)
}

export function stopNotifier() {
  if (intervalId) {
    clearInterval(intervalId)
    intervalId = null
  }
}
