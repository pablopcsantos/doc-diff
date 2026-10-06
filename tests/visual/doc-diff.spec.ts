import path from 'node:path'
import { expect, test } from '@playwright/test'

test('workspace de comparação permanece visualmente estável', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('doc-diff-language', 'pt-BR'))
  await page.goto('/')

  const original = path.resolve('tests/visual/generated/original.docx')
  const modified = path.resolve('tests/visual/generated/modificado.docx')
  const inputs = page.locator('input[type="file"]')

  await inputs.nth(0).setInputFiles(original)
  await inputs.nth(1).setInputFiles(modified)
  await page.getByTestId('compare-button').click()

  await expect(page.locator('.workspace')).toBeVisible()
  await expect(page.locator('.render-status')).toHaveCount(0, { timeout: 30_000 })
  await expect(page.locator('section.docx-old')).toHaveCount(2)
  await expect(page.locator('section.docx-new')).toHaveCount(2)
  await expect(page.locator('.change-card')).not.toHaveCount(0)

  await page.evaluate(() => {
    document.querySelectorAll<HTMLElement>('*').forEach((element) => {
      element.style.setProperty('animation', 'none', 'important')
      element.style.setProperty('transition', 'none', 'important')
    })
  })

  await expect(page.locator('.workspace')).toHaveScreenshot('comparison-workspace.png', {
    animations: 'disabled',
    caret: 'hide',
    maxDiffPixelRatio: 0.015,
  })
})
