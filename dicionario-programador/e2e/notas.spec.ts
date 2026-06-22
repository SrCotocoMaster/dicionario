import { test, expect } from '@playwright/test'

test.describe('Bloco de Notas - E2E', () => {

  async function switchToCode(page: any) {
    await page.click('.view-mode-btn:has-text("Código")')
    await page.waitForSelector('.nota-content')
  }

  test.beforeEach(async ({ page }) => {
    const notes = await (await fetch('http://localhost:3007/api/notas')).json()
    for (const n of notes) {
      const qs = n.conjunto ? `?conjunto=${encodeURIComponent(n.conjunto)}` : ''
      await fetch(`http://localhost:3007/api/notas/${encodeURIComponent(n.id)}${qs}`, { method: 'DELETE' })
    }
    const conjuntos = await (await fetch('http://localhost:3007/api/notas/conjuntos')).json()
    for (const c of conjuntos) {
      await fetch(`http://localhost:3007/api/notas/conjuntos/${encodeURIComponent(c.id)}`, { method: 'DELETE' })
    }

    await page.goto('/')
    await page.click('button[data-tab="notas"]')
    await page.waitForSelector('#tab-notas')
  })

  test('deve criar uma nova nota e exibir no editor', async ({ page }) => {
    await page.click('#nota-new-btn')
    await page.waitForSelector('#nota-title')

    await expect(page.locator('#nota-title')).toHaveValue('Nova nota')
    await expect(page.locator('.nota-preview')).toBeVisible()
    await expect(page.locator('.nota-content')).toBeHidden()

    await switchToCode(page)
    await expect(page.locator('.nota-content')).toHaveValue('')

    const listItems = page.locator('.nota-item')
    await expect(listItems).toHaveCount(1)
    await expect(listItems.first()).toContainText('Nova nota')
  })

  test('deve criar multiplas notas e lista-las corretamente', async ({ page }) => {
    const titles = ['Nota Alpha', 'Nota Beta', 'Nota Gamma']
    for (const t of titles) {
      const res = await fetch('http://localhost:3007/api/notas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: t, content: '' })
      })
      await res.json()
    }

    await page.reload()
    await page.click('button[data-tab="notas"]')
    await page.waitForSelector('.nota-item')

    const items = page.locator('.nota-item')
    await expect(items).toHaveCount(3)
    for (const t of titles) {
      await expect(items.filter({ hasText: t })).toBeVisible()
    }
  })

  test('deve editar titulo e conteudo e salvar', async ({ page }) => {
    const res = await fetch('http://localhost:3007/api/notas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Rascunho', content: 'conteudo inicial' })
    })
    const note = await res.json()

    await page.goto('/')
    await page.click('button[data-tab="notas"]')
    await page.waitForSelector('.nota-item')

    await page.click('.nota-item')
    await page.waitForSelector('#nota-title')

    await switchToCode(page)
    await page.fill('#nota-title', 'Rascunho Editado')
    await page.fill('.nota-content', 'conteudo atualizado apos edicao')

    await page.click('#nota-save-btn')
    await page.waitForTimeout(500)

    await page.reload()
    await page.click('button[data-tab="notas"]')
    await page.waitForSelector('.nota-item')
    await page.click('.nota-item')
    await switchToCode(page)

    await expect(page.locator('#nota-title')).toHaveValue('Rascunho Editado')
    await expect(page.locator('.nota-content')).toHaveValue('conteudo atualizado apos edicao')
  })

  test('deve persistir nota apos reload da pagina', async ({ page }) => {
    await page.click('#nota-new-btn')
    await page.waitForSelector('#nota-title')
    await switchToCode(page)
    await page.fill('#nota-title', 'Nota Persistente')
    await page.fill('.nota-content', 'Este conteudo deve sobreviver a um reload')
    await page.click('#nota-save-btn')
    await page.waitForTimeout(500)

    await page.reload()
    await page.click('button[data-tab="notas"]')
    await page.waitForSelector('.nota-item')

    await expect(page.locator('.nota-item')).toHaveCount(1)
    await expect(page.locator('.nota-item')).toContainText('Nota Persistente')

    await page.click('.nota-item')
    await switchToCode(page)
    await expect(page.locator('#nota-title')).toHaveValue('Nota Persistente')
    await expect(page.locator('.nota-content')).toHaveValue('Este conteudo deve sobreviver a um reload')
  })

  test('deve criar um conjunto e move nota para ele', async ({ page }) => {
    const res = await fetch('http://localhost:3007/api/notas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Nota Teste Conjunto', content: 'conteudo' })
    })
    await res.json()

    await page.goto('/')
    await page.click('button[data-tab="notas"]')
    await page.waitForSelector('.nota-item')

    // Create a conjunto via UI
    await page.click('.notas-conjuntos-header .btn-sm')
    await page.waitForSelector('.conjunto-input')
    await page.fill('.conjunto-input', 'Estudos')
    await page.press('.conjunto-input', 'Enter')
    await page.waitForTimeout(500)

    await expect(page.locator('.notas-conjunto-item')).toContainText(['Estudos', 'Todas as notas'])

    // Click the note and move it to "Estudos"
    await page.click('.nota-item')
    await page.waitForSelector('.conjunto-select')
    await page.selectOption('.conjunto-select', 'estudos')
    await page.waitForTimeout(500)

    // Reload and verify
    await page.reload()
    await page.click('button[data-tab="notas"]')
    await page.waitForSelector('.nota-item')
    const item = page.locator('.nota-item')
    await expect(item).toContainText('Nota Teste Conjunto')
    await expect(item.locator('.nota-conjunto-badge')).toContainText('Estudos')
  })

  test('deve deletar nota', async ({ page }) => {
    const res = await fetch('http://localhost:3007/api/notas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Nota Para Deletar', content: 'vai ser removida' })
    })
    await res.json()

    await page.goto('/')
    await page.click('button[data-tab="notas"]')
    await page.waitForSelector('.nota-item')
    await page.click('.nota-item')

    await page.click('#nota-delete-btn')
    await page.waitForSelector('.dialog-box')
    await page.click('.btn-dialog-confirm')
    await page.waitForTimeout(500)

    await expect(page.locator('.nota-item')).toHaveCount(0)
  })

  test('deve mostrar placeholder quando nenhuma nota estiver selecionada', async ({ page }) => {
    await expect(page.locator('.nota-placeholder')).toContainText('Selecione ou crie uma nota')
  })

  test('toolbar markdown deve aplicar formatacao no textarea', async ({ page }) => {
    await page.click('#nota-new-btn')
    await switchToCode(page)

    await page.fill('.nota-content', 'texto simples')
    await page.locator('.nota-content').selectText()
    await page.click('.md-btn[title="Negrito (Ctrl+B)"]')
    await expect(page.locator('.nota-content')).toHaveValue('**texto simples**')

    await page.fill('.nota-content', '')
    await page.fill('.nota-content', 'titulo')
    await page.locator('.nota-content').selectText()
    await page.click('.md-btn:has-text("H1")')
    await expect(page.locator('.nota-content')).toHaveValue('# titulo\n')
  })

  test('preview toggle deve mostrar/converter html', async ({ page }) => {
    await page.click('#nota-new-btn')
    await switchToCode(page)
    await page.fill('.nota-content', '# Titulo Teste\n\n**negrito** e *italico*')
    await page.click('.view-mode-btn:has-text("Visualizar")')

    const preview = page.locator('.nota-preview')
    await expect(preview).toBeVisible()
    await expect(preview).toContainText('Titulo Teste')
    await expect(preview).toContainText('negrito')
    await expect(preview).toContainText('italico')
  })

  test('deve limpar o editor ao clicar em + nova nota com outra nota selecionada', async ({ page }) => {
    const res = await fetch('http://localhost:3007/api/notas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Nota Original', content: 'conteudo da nota original' })
    })
    await res.json()

    await page.goto('/')
    await page.click('button[data-tab="notas"]')
    await page.waitForSelector('.nota-item')

    await page.click('.nota-item')
    await page.waitForSelector('#nota-title')
    await expect(page.locator('#nota-title')).toHaveValue('Nota Original')
    await switchToCode(page)
    await expect(page.locator('.nota-content')).toHaveValue('conteudo da nota original')

    await page.click('#nota-new-btn')
    await switchToCode(page)

    await expect(page.locator('#nota-title')).toHaveValue('Nova nota')
    await expect(page.locator('.nota-content')).toHaveValue('')

    await page.fill('#nota-title', 'Segunda Nota')
    await page.fill('.nota-content', 'conteudo da segunda nota')
    await page.click('#nota-save-btn')
    await page.waitForTimeout(500)

    await expect(page.locator('.nota-item')).toHaveCount(2)
  })

  test('deve criar multiplas notas pelo botao + sem conflito', async ({ page }) => {
    await page.click('#nota-new-btn')
    await switchToCode(page)

    await expect(page.locator('#nota-title')).toHaveValue('Nova nota')
    await expect(page.locator('.nota-content')).toHaveValue('')
    await page.fill('#nota-title', 'Primeira Nota')
    await page.fill('.nota-content', 'primeira')
    await page.click('#nota-save-btn')
    await page.waitForTimeout(500)

    await page.click('#nota-new-btn')
    await switchToCode(page)

    await expect(page.locator('#nota-title')).toHaveValue('Nova nota')
    await expect(page.locator('.nota-content')).toHaveValue('')
    await page.fill('#nota-title', 'Segunda Nota')
    await page.fill('.nota-content', 'segunda')
    await page.click('#nota-save-btn')
    await page.waitForTimeout(500)

    await expect(page.locator('.nota-item')).toHaveCount(2)
    await expect(page.locator('.nota-item').filter({ hasText: 'Primeira Nota' })).toBeVisible()
    await expect(page.locator('.nota-item').filter({ hasText: 'Segunda Nota' })).toBeVisible()
  })

  test('deve buscar notas pelo campo de busca', async ({ page }) => {
    const titles = ['Typescript Avancado', 'React Hooks', 'Node.js Basico']
    for (const t of titles) {
      await fetch('http://localhost:3007/api/notas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: t, content: '' })
      })
    }

    await page.goto('/')
    await page.click('button[data-tab="notas"]')
    await page.waitForSelector('.nota-item')
    await expect(page.locator('.nota-item')).toHaveCount(3)

    await page.fill('#nota-search', 'React')
    await expect(page.locator('.nota-item')).toHaveCount(1)
    await expect(page.locator('.nota-item')).toContainText('React Hooks')
  })
})
