/// <reference types="node" />
/* @vitest-environment node */
import { readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const SRC_ROOT = resolve(process.cwd(), 'src')

function readSrcFile(relativePath: string): string {
  return readFileSync(resolve(SRC_ROOT, relativePath), 'utf8')
}

describe('modular CSS architecture and HAVEN spatial frosted-glass theme', () => {
  const expectedModules = [
    'styles/tokens.css',
    'styles/base.css',
    'styles/layout.css',
    'styles/components.css',
    'styles/pages/dashboard.css',
    'styles/pages/air-quality.css',
    'styles/pages/planner.css',
    'styles/pages/indoor-impact.css',
    'styles/pages/family-advisor-settings.css',
    'styles/modals.css',
  ]

  it('keeps src/index.css as a concise manifest importing modular stylesheets', () => {
    const indexCss = readSrcFile('index.css')
    const lines = indexCss.trim().split(/\r?\n/)

    expect(lines.length).toBeLessThanOrEqual(20)
    expect(indexCss).toContain('@import "tailwindcss";')

    for (const mod of expectedModules) {
      expect(indexCss).toContain(`@import "./${mod}";`)
    }
  })

  it('keeps every CSS module and Dashboard.tsx under the 200-line handbook limit', () => {
    for (const mod of expectedModules) {
      const content = readSrcFile(mod)
      const lineCount = content.split(/\r?\n/).length
      expect(lineCount).toBeGreaterThan(20)
      expect(lineCount).toBeLessThanOrEqual(200)
    }

    const dashboardLines = readSrcFile('pages/Dashboard.tsx').split(/\r?\n/).length
    expect(dashboardLines).toBeLessThanOrEqual(200)
  })

  it('defines the HAVEN mint/teal/lime tokens, frosted glass, and Manrope typography', () => {
    const tokens = readSrcFile('styles/tokens.css')

    expect(tokens).toContain('color-scheme: dark;')
    expect(tokens).toContain('--grad: linear-gradient(135deg, #e3fbb0 0%, #8ef0d6 45%, #3cc4b4 100%);')
    expect(tokens).toContain('--m2: #7ee8d0;')
    expect(tokens).toContain('--m3: #3cc4b4;')
    expect(tokens).toContain('--glass-bg: rgba(86, 90, 82, 0.38);')
    expect(tokens).toContain("'Manrope'")
    expect(tokens).toContain('.glass')
    expect(tokens).toContain('backdrop-filter: blur(28px) saturate(1.35);')
  })

  it('imports @fontsource/manrope in main.tsx', () => {
    const mainTsx = readSrcFile('main.tsx')

    expect(mainTsx).toContain("import '@fontsource/manrope/400.css'")
    expect(mainTsx).toContain("import '@fontsource/manrope/500.css'")
    expect(mainTsx).toContain("import '@fontsource/manrope/600.css'")
    expect(mainTsx).toContain("import '@fontsource/manrope/700.css'")
  })

  it('preserves reduced-motion accessibility and avoids background video elements', () => {
    const baseCss = readSrcFile('styles/base.css')
    expect(baseCss).toContain('@media (prefers-reduced-motion: reduce)')

    const pageFiles = readdirSync(resolve(SRC_ROOT, 'pages')).filter((name: string) => name.endsWith('.tsx'))
    expect(pageFiles.length).toBeGreaterThan(0)
    for (const file of pageFiles) {
      const content = readSrcFile(`pages/${file}`)
      expect(content).not.toMatch(/<video[\s>]/i)
    }
  })
})
