import { Router } from 'express'
import multer from 'multer'
import { join } from 'path'
import { existsSync, mkdirSync } from 'fs'
import { fileURLToPath } from 'url'

const __dirname = join(fileURLToPath(import.meta.url), '..', '..', '..')
const IMAGENS_DIR = join(__dirname, 'notas', 'imagens')

if (!existsSync(IMAGENS_DIR)) {
  mkdirSync(IMAGENS_DIR, { recursive: true })
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, IMAGENS_DIR),
  filename: (_req, file, cb) => {
    const ext = file.originalname.split('.').pop() || 'png'
    const name = Date.now() + '-' + Math.random().toString(36).slice(2, 8)
    cb(null, `${name}.${ext}`)
  }
})

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true)
    } else {
      cb(new Error('Apenas imagens são permitidas'))
    }
  }
})

export const uploadRouter = Router()

uploadRouter.post('/', upload.single('imagem'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Nenhuma imagem enviada' })
    }
    const url = `/imagens/${req.file.filename}`
    res.json({ url, filename: req.file.filename })
  } catch (err) {
    res.status(500).json({ error: 'Erro ao fazer upload' })
  }
})
