// Главная, документы, каталог и старая карточка авто должны обрабатываться сервером (SSR):
// статические index.html/car.html перехватывают их на nginx.
// /cars/car.html с прежнего сайта должен отдавать 410 через legacyCarPage.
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
    // каталог рендерится SSR: /cars/ не должен отдаваться статическим index.html
    path.join(root, 'dict', 'cars', 'index.html'),
    path.resolve(root, '..', 'front', 'cars', 'index.html'),
    // устаревшие ссылки /cars/car.html?id=... отдают 410 в роутере
    path.join(root, 'dict', 'cars', 'car.html'),
    path.resolve(root, '..', 'front', 'cars', 'car.html'),
    // контакты рендерятся SSR со списком дилеров: статический index.html даёт CLS и перехватывает /contacts/
    path.join(root, 'dict', 'contacts', 'index.html'),
    path.resolve(root, '..', 'front', 'contacts', 'index.html'),
    // старый лендинг новых авто переехал в каталог: /new-cars/ отдаёт 301 на /cars/new
    path.join(root, 'dict', 'new-cars', 'index.html'),
    path.resolve(root, '..', 'front', 'new-cars', 'index.html'),
]

for (const file of targets) {
    fs.rmSync(file, {force: true})
    console.log(`Удалён статический ${file}`)
}
