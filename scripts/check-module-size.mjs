/** Check production module length without hiding tests or changing source behavior. */
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'

const MAX_LINES = 200

async function sourceFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true })
  const files = []
  for (const entry of entries) {
    const path = join(dir, entry.name)
    if (entry.isDirectory() && entry.name !== 'test') files.push(...await sourceFiles(path))
    if (entry.isFile() && /\.tsx?$/.test(path) && !/\.(test|spec|d)\.tsx?$/.test(path)) files.push(path)
  }
  return files
}

const files = (await Promise.all(['src', 'api'].map(sourceFiles))).flat()
const measured = await Promise.all(files.map(async file => ({
  file, lines: (await readFile(file, 'utf8')).trimEnd().split(/\r?\n/).length,
})))
const oversized = measured.filter(entry => entry.lines > MAX_LINES)
if (oversized.length) {
  console.error('Split oversized modules by responsibility:\n' + oversized.map(entry => `${entry.file}: ${entry.lines} lines`).join('\n'))
  process.exitCode = 1
} else {
  console.log(`${files.length} production modules checked; maximum ${Math.max(...measured.map(entry => entry.lines))} lines.`)
}
