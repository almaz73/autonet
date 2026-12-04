// Главная и документы должны рендериться сервером (SSR): статические index.html
// перехватывают их на nginx, и посетители не видят данные из базы.
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const targets = [
    path.join(root, 'dict', 'index.html'),
    path.resolve(root, '..', 'front', 'index.html'),
    // документы рендерятся SSR из таблицы documents
    path.join(root, 'dict', 'documents', 'index.html'),
    path.resolve(root, '..', 'front', 'documents', 'index.html'),
]

for (const file of targets) {
    fs.rmSync(file, {force: true})
    console.log(`Удалён статический ${file}`)
}
