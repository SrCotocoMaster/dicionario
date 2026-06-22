import { useRef, useState, useCallback, useEffect } from 'react'

type Cmd = 'bold' | 'italic' | 'h1' | 'h2' | 'h3' | 'code' | 'codeblock' | 'ul' | 'ol' | 'link' | 'imagem'
type ViewMode = 'code' | 'split' | 'preview'

export function renderMarkdown(md: string): string {
  const esc = (s: string) => { const d = document.createElement('div'); d.textContent = s; return d.innerHTML }
  let html = esc(md)
  html = html.replace(/^### (.+)$/gm, '<h3>$1</h3>')
  html = html.replace(/^## (.+)$/gm, '<h2>$1</h2>')
  html = html.replace(/^# (.+)$/gm, '<h1>$1</h1>')
  html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  html = html.replace(/\*(.+?)\*/g, '<em>$1</em>')
  html = html.replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>')
  html = html.replace(/`(.+?)`/g, '<code>$1</code>')
  html = html.replace(/^- (.+)/gm, '<li>$1</li>')
  html = html.replace(/^\d+\. (.+)/gm, '<li>$1</li>')
  html = html.replace(/(<li>.*<\/li>\n?)+/g, '<ul>$&</ul>')
  html = html.replace(/!\[(.*?)\]\((.+?)\)\s*=(?:\s*(\d+))?/g, (_m: string, alt: string, src: string, w: string) => {
    const width = w || '300'
    return `<span class="img-wrapper img-resizable" style="width:${width}px"><img src="${esc(src)}" alt="${esc(alt)}"><button class="img-remove" data-img-src="${esc(src)}" title="Remover imagem">✕</button></span>`
  })
  html = html.replace(/!\[(.*?)\]\((.+?)\)/g, (_m: string, alt: string, src: string) => {
    return `<span class="img-wrapper"><img src="${esc(src)}" alt="${esc(alt)}"><button class="img-remove" data-img-src="${esc(src)}" title="Remover imagem">✕</button></span>`
  })
  html = html.replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
  html = html.replace(/\n/g, '<br>')
  return html
}

interface MarkdownEditorProps {
  body: string
  onBodyChange: (value: string) => void
  minHeight?: string
  className?: string
}

export function MarkdownEditor({ body, onBodyChange, minHeight, className }: MarkdownEditorProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('preview')
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const previewRef = useRef<HTMLDivElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const bodyRef = useRef(body)
  bodyRef.current = body

  const applyCmd = useCallback((cmd: Cmd) => {
    const ta = textareaRef.current
    if (!ta) return
    const start = ta.selectionStart
    const end = ta.selectionEnd
    const sel = body.substring(start, end)

    switch (cmd) {
      case 'bold': onBodyChange(body.substring(0, start) + `**${sel || 'texto'}**` + body.substring(end)); break
      case 'italic': onBodyChange(body.substring(0, start) + `*${sel || 'texto'}*` + body.substring(end)); break
      case 'h1': onBodyChange(body.substring(0, start) + `# ${sel || 'Título 1'}\n` + body.substring(end)); break
      case 'h2': onBodyChange(body.substring(0, start) + `## ${sel || 'Título 2'}\n` + body.substring(end)); break
      case 'h3': onBodyChange(body.substring(0, start) + `### ${sel || 'Título 3'}\n` + body.substring(end)); break
      case 'code': onBodyChange(body.substring(0, start) + '`' + (sel || 'código') + '`' + body.substring(end)); break
      case 'codeblock': onBodyChange(body.substring(0, start) + '```\n' + (sel || 'código') + '\n```\n' + body.substring(end)); break
      case 'ul': onBodyChange(body.substring(0, start) + '- ' + (sel || 'item') + body.substring(end)); break
      case 'ol': onBodyChange(body.substring(0, start) + '1. ' + (sel || 'item') + body.substring(end)); break
      case 'link': onBodyChange(body.substring(0, start) + `[${sel || 'texto'}](url)` + body.substring(end)); break
      case 'imagem': fileInputRef.current?.click(); return
    }
    ta.focus()
  }, [body, onBodyChange])

  const uploadImage = async (file: File) => {
    const form = new FormData()
    form.append('imagem', file)
    const res = await fetch('/api/upload', { method: 'POST', body: form })
    return res.json()
  }

  const insertImage = (url: string, alt: string) => {
    const ta = textareaRef.current
    if (ta) {
      const start = ta.selectionStart
      const currentBody = ta.value || bodyRef.current
      onBodyChange(currentBody.substring(0, start) + `![${alt}](${url})\n` + currentBody.substring(start))
    } else {
      onBodyChange(bodyRef.current + `\n![${alt}](${url})`)
    }
  }

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const data = await uploadImage(file)
    insertImage(data.url, file.name)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const handlePaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData.items
    for (let i = 0; i < items.length; i++) {
      const item = items[i]
      if (item.kind === 'file' && item.type.startsWith('image/')) {
        e.preventDefault()
        const file = item.getAsFile()
        if (!file) continue
        uploadImage(file).then(data => {
          if (data.url) insertImage(data.url, file.name)
        })
        return
      }
    }
  }

  const handlePreviewClick = useCallback((e: React.MouseEvent) => {
    const target = e.target as HTMLElement
    const removeBtn = target.closest('.img-remove')
    if (!removeBtn) return
    const src = removeBtn.getAttribute('data-img-src')
    if (!src) return
    const escaped = src.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const regex = new RegExp(`!\\[.*?\\]\\(${escaped}\\)\\n?`)
    onBodyChange(bodyRef.current.replace(regex, ''))
  }, [onBodyChange])

  useEffect(() => {
    const handle = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'b') { e.preventDefault(); applyCmd('bold') }
      if ((e.ctrlKey || e.metaKey) && e.key === 'i') { e.preventDefault(); applyCmd('italic') }
    }
    window.addEventListener('keydown', handle)
    return () => window.removeEventListener('keydown', handle)
  }, [body])

  const showEditor = viewMode === 'code' || viewMode === 'split'
  const showPreview = viewMode === 'preview' || viewMode === 'split'

  return (
    <div className={'markdown-editor' + (className ? ' ' + className : '')} onPaste={handlePaste}>
      <div className="md-toolbar">
        {(['bold', 'italic'] as Cmd[]).map(c => (
          <button key={c} className="md-btn" onClick={() => applyCmd(c)}
            title={c === 'bold' ? 'Negrito (Ctrl+B)' : 'Itálico (Ctrl+I)'}>
            {c === 'bold' ? <strong>B</strong> : <em>I</em>}
          </button>
        ))}
        <span className="md-sep"></span>
        {(['h1', 'h2', 'h3'] as Cmd[]).map(c => (
          <button key={c} className="md-btn" onClick={() => applyCmd(c)}
            title={`Título ${c[1]}`}>{c.toUpperCase()}</button>
        ))}
        <span className="md-sep"></span>
        <button className="md-btn" onClick={() => applyCmd('code')} title="Código inline">&lt;/&gt;</button>
        <button className="md-btn" onClick={() => applyCmd('codeblock')} title="Bloco de código">{'{"}'}</button>
        <span className="md-sep"></span>
        <button className="md-btn" onClick={() => applyCmd('ul')} title="Lista">•</button>
        <button className="md-btn" onClick={() => applyCmd('ol')} title="Lista numerada">1.</button>
        <span className="md-sep"></span>
        <button className="md-btn" onClick={() => applyCmd('link')} title="Link">🔗</button>
        <button className="md-btn" onClick={() => applyCmd('imagem')} title="Inserir imagem">🖼</button>
        <input type="file" accept="image/*" hidden ref={fileInputRef} onChange={handleImageUpload} />
        <div className="view-mode-toggle">
          {(['code', 'split', 'preview'] as ViewMode[]).map(m => (
            <button key={m} className={`view-mode-btn${viewMode === m ? ' active' : ''}`}
              onClick={() => setViewMode(m)}>
              {m === 'code' ? 'Código' : m === 'split' ? 'Dividido' : 'Visualizar'}
            </button>
          ))}
        </div>
      </div>
      <div className={'notas-editor-body' + (viewMode === 'split' ? ' editor-split' : '')}
        style={minHeight ? { minHeight } : undefined}>
        {showEditor && (
          <textarea className="nota-content" placeholder="Escreva seu conteúdo em markdown..."
            ref={textareaRef} value={body} onChange={e => onBodyChange(e.target.value)} />
        )}
        {showPreview && (
          <div className="nota-preview"
            ref={previewRef} onClick={handlePreviewClick}
            dangerouslySetInnerHTML={{ __html: renderMarkdown(body) }} />
        )}
      </div>
    </div>
  )
}
