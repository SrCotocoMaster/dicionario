import { Router } from 'express'
import { readTodo, writeTodo, readBoard, addTask, moveTask, readColumns, readNotificacaoConfig, saveNotificacaoConfig } from '../utils/md.js'

export const todoRouter = Router()

todoRouter.get('/board', (_req, res) => {
  try {
    const board = readBoard()
    res.json(board)
  } catch (err) {
    res.status(500).json({ error: 'Erro ao ler board' })
  }
})

todoRouter.get('/', (_req, res) => {
  try {
    const tasks = readTodo()
    res.json(tasks)
  } catch (err) {
    res.status(500).json({ error: 'Erro ao ler tarefas' })
  }
})

todoRouter.post('/', (req, res) => {
  try {
    const { text, description, column } = req.body
    if (!text || !text.trim()) {
      return res.status(400).json({ error: 'Texto da tarefa é obrigatório' })
    }
    const cols = readColumns()
    const col = column || cols[0]?.id || 'backlog'
    const task = addTask(text, col, description || '')
    res.status(201).json(task)
  } catch (err) {
    res.status(500).json({ error: 'Erro ao criar tarefa' })
  }
})

todoRouter.get('/notificacao', (_req, res) => {
  try {
    res.json(readNotificacaoConfig())
  } catch (err) {
    res.status(500).json({ error: 'Erro ao ler config' })
  }
})

todoRouter.put('/notificacao', (req, res) => {
  try {
    const { column, enabled, hours } = req.body
    if (!column || typeof enabled !== 'boolean' || typeof hours !== 'number' || hours < 1) {
      return res.status(400).json({ error: 'column, enabled (bool) e hours (number >= 1) são obrigatórios' })
    }
    const config = readNotificacaoConfig()
    config[column] = { enabled, hours }
    saveNotificacaoConfig(config)
    res.json(config)
  } catch (err) {
    res.status(500).json({ error: 'Erro ao salvar config' })
  }
})

todoRouter.put('/:id', (req, res) => {
  try {
    const id = parseInt(req.params.id)
    const tasks = readTodo()
    const task = tasks.find(t => t.id === id)
    if (!task) return res.status(404).json({ error: 'Tarefa não encontrada' })
    const { description } = req.body
    if (description !== undefined) {
      task.description = description
    } else {
      task.done = !task.done
    }
    writeTodo(tasks)
    res.json(task)
  } catch (err) {
    res.status(500).json({ error: 'Erro ao atualizar tarefa' })
  }
})

todoRouter.put('/:id/move', (req, res) => {
  try {
    const id = parseInt(req.params.id)
    const { column } = req.body
    if (!column) return res.status(400).json({ error: 'Coluna é obrigatória' })
    const task = moveTask(id, column)
    if (!task) return res.status(404).json({ error: 'Tarefa não encontrada' })
    res.json(task)
  } catch (err) {
    res.status(500).json({ error: 'Erro ao mover tarefa' })
  }
})

todoRouter.delete('/:id', (req, res) => {
  try {
    const id = parseInt(req.params.id)
    let tasks = readTodo()
    const before = tasks.length
    tasks = tasks.filter(t => t.id !== id)
    if (tasks.length === before) return res.status(404).json({ error: 'Tarefa não encontrada' })
    writeTodo(tasks)
    res.json({ message: 'Tarefa removida' })
  } catch (err) {
    res.status(500).json({ error: 'Erro ao remover tarefa' })
  }
})

todoRouter.get('/colunas', (_req, res) => {
  try {
    const columns = readColumns()
    res.json(columns)
  } catch (err) {
    res.status(500).json({ error: 'Erro ao ler colunas' })
  }
})
