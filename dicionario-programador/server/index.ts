import express from 'express'
import { join } from 'path'
import { fileURLToPath } from 'url'
import { dicionarioRouter } from './routes/dicionario.js'
import { todoRouter } from './routes/todo.js'
import { notasRouter } from './routes/notas.js'
import { uploadRouter } from './routes/upload.js'
import { startNotifier } from './notifier.js'

const __dirname = join(fileURLToPath(import.meta.url), '..', '..')
const PORT = 3007

const app = express()

app.use(express.json())
app.use(express.static(join(__dirname, 'public')))
app.use('/imagens', express.static(join(__dirname, 'notas', 'imagens')))

app.use('/api/dicionario', dicionarioRouter)
app.use('/api/todo', todoRouter)
app.use('/api/notas', notasRouter)
app.use('/api/upload', uploadRouter)

app.get('*', (_req, res) => {
  res.sendFile(join(__dirname, 'public', 'index.html'))
})

app.listen(PORT, () => {
  console.log(`\x1b[38;5;214m╔══════════════════════════════════════╗`)
  console.log(`║   Dicionário De um Programador       ║`)
  console.log(`║   Feat by SrCotocoMaster             ║`)
  console.log(`║                                      ║`)
  console.log(`║   \x1b[38;5;117mhttp://localhost:${PORT}\x1b[38;5;214m             ║`)
  console.log(`╚══════════════════════════════════════╝\x1b[0m`)
  startNotifier()
})
