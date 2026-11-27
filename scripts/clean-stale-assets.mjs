// Vite не очищает front/assets (outDir вне корня проекта), поэтому старые
// хешированные бандлы копятся. Удаляем всё, на что больше нет ссылок:
// манифест билда, html-страницы и сами бандлы (динамические импорты, url(...) в css).
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const dryRun = process.argv.includes('--dry')
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const frontDir = path.resolve(root, '..', 'front')
const assetsDir = path.join(frontDir, 'assets')
const manifestPath = path.join(frontDir, '.vite', 'manifest.json')

if (!fs.existsSync(assetsDir)) process.exit(0)
if (!fs.existsSync(manifestPath)) {
    console.error('Нет front/.vite/manifest.json — запустите сборку Vite')
    process.exit(1)
}

const ASSET_EXT = 'js|css|map|png|jpe?g|gif|webp|svg|ico|woff2?|ttf|otf|eot|mp4|webm|mov'
const FILE_TOKEN = new RegExp(`[A-Za-z0-9_.\\-]+\\.(?:${ASSET_EXT})`, 'g')

function walk(dir, accept) {
    const result = []
    for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
        const abs = path.join(dir, entry.name)
        if (entry.isDirectory()) result.push(...walk(abs, accept))
        else if (accept(abs)) result.push(abs)
    }
    return result
}

const assetFiles = new Map() // имя файла -> абсолютный путь
for (const abs of walk(assetsDir, () => true)) assetFiles.set(path.basename(abs), abs)

const keep = new Set()
const keepName = (name) => {
    if (assetFiles.has(name)) keep.add(name)
}

const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'))
for (const entry of Object.values(manifest)) {
    if (entry.file) keepName(path.posix.basename(entry.file))
    for (const file of entry.css || []) keepName(path.posix.basename(file))
    for (const file of entry.assets || []) keepName(path.posix.basename(file))
}

const htmlFiles = walk(frontDir, (abs) => /\.(html|ejs)$/i.test(abs))
for (const html of htmlFiles) {
    const content = fs.readFileSync(html, 'utf-8')
    for (const match of content.matchAll(FILE_TOKEN)) keepName(match[0])
}

// динамические импорты и url(...) внутри бандлов ссылаются на другие файлы по имени
let changed = true
while (changed) {
    changed = false
    for (const name of [...keep]) {
        const abs = assetFiles.get(name)
        if (!/\.(js|css)$/i.test(name)) continue
        const content = fs.readFileSync(abs, 'utf-8')
        for (const match of content.matchAll(FILE_TOKEN)) {
            if (assetFiles.has(match[0]) && !keep.has(match[0])) {
                keep.add(match[0])
                changed = true
            }
        }
    }
}

const stale = [...assetFiles.keys()].filter((name) => !keep.has(name))
if (!keep.size) {
    console.error('Манифест не дал ни одной ссылки — очистку отменяю')
    process.exit(1)
}

let bytes = 0
for (const name of stale) {
    const abs = assetFiles.get(name)
    bytes += fs.statSync(abs).size
    if (!dryRun) fs.rmSync(abs, {force: true})
}

if (!dryRun) {
    removeEmptyDirs(assetsDir)
}

function removeEmptyDirs(dir) {
    for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
        if (entry.isDirectory()) removeEmptyDirs(path.join(dir, entry.name))
    }
    if (dir !== assetsDir && !fs.readdirSync(dir).length) fs.rmdirSync(dir)
}

const mb = (bytes / 1024 / 1024).toFixed(1)
console.log(`${dryRun ? '[dry] ' : ''}Ассеты: оставлено ${keep.size}, удалено ${stale.length} (${mb} МБ)`)
if (dryRun && process.argv.includes('--list')) {
    console.log([...keep].sort().join('\n'))
}
