import { test, expect } from '@playwright/test'

test.describe('Todo Board - E2E', () => {

  test.afterEach(async () => {
    const board = await (await fetch('http://localhost:3007/api/todo/board')).json()
    const cols = board.columns as Array<{ id: string }>
    for (const col of cols) {
      await fetch('http://localhost:3007/api/todo/notificacao', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ column: col.id, enabled: col.id === 'in-progress', hours: 24 })
      })
    }
  })

  test.beforeEach(async ({ page }) => {
    const tasks = await (await fetch('http://localhost:3007/api/todo')).json()
    for (const t of tasks) {
      await fetch(`http://localhost:3007/api/todo/${t.id}`, { method: 'DELETE' })
    }

    await page.goto('/')
    await page.click('button[data-tab="todo"]')
    await page.waitForSelector('#tab-todo')
  })

  test('deve exibir 4 colunas do board', async ({ page }) => {
    const cols = page.locator('.board-col')
    await expect(cols).toHaveCount(4)

    const expected = ['BackLog', 'In Progress', 'Paused', 'Closed']
    for (let i = 0; i < expected.length; i++) {
      await expect(cols.nth(i).locator('.board-col-title-static')).toHaveText(expected[i])
    }
  })

  test('deve adicionar tarefa via modal', async ({ page }) => {
    await page.locator('.board-col').nth(0).locator('.col-add-btn').click()
    await page.waitForSelector('.task-editor-dialog')

    await page.locator('.task-editor-title').fill('Tarefa Teste')
    await page.locator('.view-mode-btn:has-text("Código")').click()
    await page.waitForSelector('.nota-content')
    await page.locator('.nota-content').fill('Descricao da tarefa')
    await page.locator('.task-editor-actions .btn-primary').click()
    await page.waitForTimeout(500)

    const card = page.locator('.board-col').nth(0).locator('.board-card')
    await expect(card).toContainText('Tarefa Teste')
  })

  test('deve marcar tarefa como concluida', async ({ page }) => {
    await fetch('http://localhost:3007/api/todo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'Tarefa para concluir', description: '', column: 'backlog' })
    })

    await page.reload()
    await page.click('button[data-tab="todo"]')
    await page.waitForSelector('.board-card')

    await page.locator('.card-check').click()
    await page.waitForTimeout(300)

    await expect(page.locator('.board-card')).toHaveClass(/done/)
  })

  test('deve deletar tarefa', async ({ page }) => {
    await fetch('http://localhost:3007/api/todo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'Tarefa para deletar', description: '', column: 'backlog' })
    })

    await page.reload()
    await page.click('button[data-tab="todo"]')
    await page.waitForSelector('.board-card')

    await page.locator('.card-delete').click()
    await page.waitForTimeout(500)

    await expect(page.locator('.board-card')).toHaveCount(0)
  })

  test('deve mostrar data de criacao no card', async ({ page }) => {
    await page.locator('.board-col').nth(0).locator('.col-add-btn').click()
    await page.waitForSelector('.task-editor-dialog')
    await page.locator('.task-editor-title').fill('Tarefa com data')
    await page.locator('.task-editor-actions .btn-primary').click()
    await page.waitForTimeout(500)

    const card = page.locator('.board-col').nth(0).locator('.board-card')
    await expect(card.locator('.card-date')).not.toBeEmpty()
  })

  test('deve mover tarefa entre colunas via drag and drop', async ({ page }) => {
    await fetch('http://localhost:3007/api/todo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'Tarefa mover', description: '', column: 'backlog' })
    })

    await page.reload()
    await page.click('button[data-tab="todo"]')
    await page.waitForSelector('.board-card')

    const card = page.locator('.board-card').first()
    const targetCol = page.locator('.board-col-body[data-col="in-progress"]')

    const dataTransfer = await page.evaluateHandle(() => new DataTransfer())
    await card.dispatchEvent('dragstart', { dataTransfer })
    await targetCol.dispatchEvent('dragover', { dataTransfer })
    await targetCol.dispatchEvent('drop', { dataTransfer })
    await card.dispatchEvent('dragend', { dataTransfer })
    await page.waitForTimeout(500)

    await expect(targetCol.locator('.board-card')).toContainText('Tarefa mover')
    await expect(page.locator('.board-col-body[data-col="backlog"] .board-card')).toHaveCount(0)
  })

  test('deve alterar configuracao de notificacao por coluna', async ({ page }) => {
    const firstCol = page.locator('.board-col').first()
    const checkbox = firstCol.locator('.notif-checkbox')
    const hoursInput = firstCol.locator('.notif-hours')

    await checkbox.click()
    await page.waitForTimeout(300)
    await expect(checkbox).toBeChecked()

    await hoursInput.fill('2d')
    await hoursInput.evaluate(el => el.blur())
    await page.waitForTimeout(500)

    await page.reload()
    await page.click('button[data-tab="todo"]')
    await page.waitForSelector('.board-col')

    const reloadedCol = page.locator('.board-col').first()
    await expect(reloadedCol.locator('.notif-checkbox')).toBeChecked()
    await expect(reloadedCol.locator('.notif-hours')).toHaveValue('2d')
  })
})
