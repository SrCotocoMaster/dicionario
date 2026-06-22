import { test, expect } from '@playwright/test'
import { execSync } from 'child_process'

test.describe('Dicionario - E2E', () => {

  test.afterEach(() => {
    try {
      execSync(`sed -i '/test-e2e-command/d' dicionario/comandos-wsl.md`, { cwd: process.cwd() })
    } catch { /* ignore */ }
  })

  test.beforeEach(async ({ page }) => {
    await page.goto('/')
    await page.click('button[data-tab="dicionario"]')
    await page.waitForSelector('.category-card')
  })

  test('deve exibir categorias e comandos carregados', async ({ page }) => {
    const cards = page.locator('.category-card')
    const count = await cards.count()
    expect(count).toBeGreaterThanOrEqual(5)

    const firstHeader = cards.first().locator('.category-header')
    await expect(firstHeader).toContainText('Comandos Linux')

    const commands = page.locator('.command-row')
    await expect(commands.first()).toBeVisible()
    const cmdCount = await commands.count()
    expect(cmdCount).toBeGreaterThan(0)
  })

  test('deve filtrar comandos pela busca', async ({ page }) => {
    await page.fill('#search-input', 'docker')
    await page.waitForTimeout(300)

    const commands = page.locator('.command-row')
    const count = await commands.count()
    expect(count).toBeGreaterThan(0)

    const texts = await commands.allTextContents()
    for (const t of texts) {
      expect(t.toLowerCase()).toContain('docker')
    }
  })

  test('busca sem resultados deve mostrar area vazia', async ({ page }) => {
    await page.fill('#search-input', 'xyznonexistent123456')
    await page.waitForTimeout(300)

    await expect(page.locator('.category-card')).toHaveCount(0)
  })

  test('deve adicionar novo comando via formulario', async ({ page }) => {
    await page.click('button:has-text("Novo Comando")')
    await page.waitForSelector('.add-cmd-form')

    const inputs = page.locator('.cmd-input')
    await inputs.nth(0).fill('test-e2e-command')
    await inputs.nth(1).fill('Comando de teste E2E')
    await page.locator('.cmd-select').selectOption('Comandos Linux Básicos')
    await page.click('button:has-text("Adicionar")')
    await page.waitForTimeout(500)

    await expect(page.locator('.command-row:has-text("test-e2e-command")')).toBeVisible()
    await expect(page.locator('.command-row:has-text("test-e2e-command") .command-desc')).toContainText('Comando de teste E2E')
  })

  test('formulario de novo comando deve validar campos obrigatorios', async ({ page }) => {
    await page.click('button:has-text("Novo Comando")')
    await page.waitForSelector('.add-cmd-form')

    const rowsBefore = await page.locator('.command-row').count()

    await page.click('button:has-text("Adicionar")')
    await page.waitForTimeout(300)

    await page.click('button:has-text("Cancelar")')
    await page.waitForTimeout(300)

    const rowsAfter = await page.locator('.command-row').count()
    expect(rowsAfter).toBe(rowsBefore)
  })

  test('deve copiar comando ao clicar', async ({ page }) => {
    const firstCmd = page.locator('.command-code').first()
    await firstCmd.click()

    const cmdText = (await firstCmd.textContent()) || ''
    expect(cmdText.trim().length).toBeGreaterThan(0)
  })
})
