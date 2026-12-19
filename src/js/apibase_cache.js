import {fetchWithTimeout} from '@/js/global-func.js'

const CACHE_KEY = 'CACHE_SERV'
let CACHE = {}

function pruneCache() {
    const now = Date.now()
    let changed = false
    Object.keys(CACHE).forEach(key => {
        const entry = CACHE[key]
        // записи без срока не читаются из кеша — удаляем накопленные ранее
        if (!entry || !entry.hour || entry.hour < now) {
            delete CACHE[key]
            changed = true
        }
    })
    return changed
}

function saveCache() {
    pruneCache()
    try {
        if (Object.keys(CACHE).length) localStorage.setItem(CACHE_KEY, JSON.stringify(CACHE))
        else localStorage.removeItem(CACHE_KEY)
    } catch (error) {
        console.error('Не удалось сохранить кеш:', error)
    }
}

let dirty = false
try {
    const raw = localStorage.getItem(CACHE_KEY)
    if (raw) {
        const parsed = JSON.parse(raw)
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) CACHE = parsed
        else dirty = true
    }
} catch {
    CACHE = {}
    dirty = true
}
if (pruneCache() || dirty) saveCache()


/**************************************/
/* Некоторые методы кэшируем на определенное время, задаем в минутах*/

/* Некоторые методы кэшируем пока не загрузится основной, для мгновенного показа, если нет времени ожидания */

// одинаковые запросы, отправленные одновременно (например, год выпуска на главной),
// выполняем один раз и раздаём результат всем подписчикам
const PENDING = new Map()

export function withCache(request, callback, hour) {
    if (hour && CACHE[request] && !location.href.includes('localhost')) {
        if (CACHE[request].hour > Date.now()) {
            return callback(CACHE[request].data)
        }
        delete CACHE[request]
    }

    // console.warn('Н А  С Е Р В Е Р   ! ! !')
    // без собственного таймаута: тяжёлый getList на главной не должен обрываться
    let pending = PENDING.get(request)
    if (!pending) {
        pending = fetchWithTimeout(request).then(res => {
            if (!res.ok) console.log(`HTTP error! status: ${res.status}`)
            showPreloader(false)
            return res.json && res.json();
        }).finally(() => {
            if (PENDING.get(request) === pending) PENDING.delete(request)
        })
        PENDING.set(request, pending)
    }

    return pending
        .then(res => {
            if (!hour) return callback(res)

            CACHE[request] = {data: res, hour: Date.now() + hour * 60 * 1000}
            if (res && Object.keys(res).length) saveCache()

            return callback(res)
        })
        .catch(error => console.error('Произошла ошибка:', error));
}
