import {brandSlug} from '@/js/global-func.js'
import {loadCities} from '@/js/cities.js'

export const MY_FILTERS_KEY = 'MyFilters'
export const MY_FILTERS_LIMIT = 10
export const SUBSCRIPTIONS_KEY = 'MyFilterSubscriptions'

const MONEY = new Intl.NumberFormat('ru-RU')

const BRAND_TITLES = {
    'vaz-lada': 'ВАЗ (LADA)',
    lada: 'LADA',
    bmw: 'BMW',
    kia: 'Kia',
    'mercedes-benz': 'Mercedes-Benz',
    'land-rover': 'Land Rover',
    'great-wall': 'Great Wall',
    'alfa-romeo': 'Alfa Romeo',
    exeed: 'EXEED',
}

const GEARBOX_TITLES = {
    'Автоматическая': 'автоматическая коробка',
    'Механическая': 'механическая коробка',
    'Вариатор': 'вариатор',
    'Роботизированная': 'роботизированная коробка',
}

const ENGINE_TITLES = {
    'Бензин': 'бензиновый двигатель',
    'Дизель': 'дизельный двигатель',
    'Гибрид': 'гибридный двигатель',
    'Электро': 'электродвигатель',
}

// фильтр храним как путь каталога: /cars/... + query без домена и якоря
function normalizeFilterUrl(url) {
    try {
        const parsed = new URL(url, location.origin)
        if (parsed.pathname !== '/cars' && !parsed.pathname.startsWith('/cars/')) return null
        return parsed.pathname + parsed.search
    } catch {
        return null
    }
}

export function getMyFilters() {
    try {
        const raw = JSON.parse(localStorage.getItem(MY_FILTERS_KEY) || '[]')
        if (!Array.isArray(raw)) return []
        // подписанные фильтры могут превышать лимит: их не обрезаем, удаление — только кнопкой
        return raw.filter(item => typeof item === 'string' && item)
    } catch {
        return []
    }
}

// адреса фильтров, на которые оформлена подписка на этом устройстве
function subscribedFilters() {
    try {
        const raw = JSON.parse(localStorage.getItem(SUBSCRIPTIONS_KEY) || '{}')
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return new Set()
        return new Set(Object.keys(raw).map(item => normalizeFilterUrl(item) || item))
    } catch {
        return new Set()
    }
}

// повторный фильтр поднимаем наверх; при переполнении вытесняем самые старые,
// но подписки не трогаем: они удаляются только кнопкой «Удалить» или очисткой кэша
export function rememberFilter(url) {
    const normalized = normalizeFilterUrl(url)
    if (!normalized) return getMyFilters()

    const list = getMyFilters().filter(item => item !== normalized)
    list.unshift(normalized)

    let next = list
    if (list.length > MY_FILTERS_LIMIT) {
        const subscribed = subscribedFilters()
        next = list.slice()
        // с конца, не трогая только что добавленный фильтр в начале списка
        for (let i = next.length - 1; i > 0 && next.length > MY_FILTERS_LIMIT; i--) {
            if (!subscribed.has(normalizeFilterUrl(next[i]) || next[i])) next.splice(i, 1)
        }
    }
    try {
        localStorage.setItem(MY_FILTERS_KEY, JSON.stringify(next))
    } catch {
        return next
    }
    return next
}

export function removeMyFilter(url) {
    const normalized = normalizeFilterUrl(url) || url
    const next = getMyFilters().filter(item => (normalizeFilterUrl(item) || item) !== normalized)
    try {
        localStorage.setItem(MY_FILTERS_KEY, JSON.stringify(next))
    } catch {
        return next
    }
    return next
}

function prettySlug(slug) {
    return String(slug)
        .split('-')
        .filter(Boolean)
        .map(part => part[0].toUpperCase() + part.slice(1))
        .join(' ')
}

function brandTitle(slug) {
    const key = String(slug).toLowerCase()
    return BRAND_TITLES[key] || prettySlug(key)
}

function formatMoney(value) {
    const number = Number(String(value).replace(/\s/g, '').replace(',', '.'))
    return Number.isFinite(number) ? MONEY.format(number) + ' ₽' : String(value)
}

function lowerFirst(value) {
    const text = String(value)
    return text ? text[0].toLowerCase() + text.slice(1) : text
}

let cityMapPromise = null

// посадочные городов в адресе лежат слагами: almetevsk → Альметьевск
function cityNameBySlug(slug) {
    if (!cityMapPromise) {
        cityMapPromise = loadCities()
            .then(cities => {
                const map = {}
                cities.forEach(name => {
                    const key = brandSlug(name).toLowerCase()
                    if (key) map[key] = name
                })
                return map
            })
            .catch(() => ({}))
    }
    return cityMapPromise.then(map => map[String(slug).toLowerCase()] || null)
}

function formatRange(from, to, render) {
    if (from && to) return render(from) + ' – ' + render(to)
    if (from) return 'от ' + render(from)
    if (to) return 'до ' + render(to)
    return ''
}

function describeQuery(searchParams, details, state) {
    const push = text => {
        if (text && !details.includes(text)) details.push(text)
    }

    // город в адресе латиницей — в описании показываем кириллическое имя
    const city = state.cityQueryName || searchParams.get('city')
    if (city && city !== 'Все' && !state.cityMentioned) push('город ' + city)

    const bodyType = searchParams.get('bodyType')
    if (bodyType) push('кузов ' + lowerFirst(bodyType))

    const gearbox = searchParams.get('gearboxType')
    if (gearbox) push(GEARBOX_TITLES[gearbox] || lowerFirst(gearbox) + ' коробка')

    const engine = searchParams.get('engineType')
    if (engine) push(ENGINE_TITLES[engine] || lowerFirst(engine) + ' двигатель')

    const drive = searchParams.get('driveType')
    if (drive) push(lowerFirst(drive) + ' привод')

    const wheel = searchParams.get('wheelType')
    if (wheel) push(lowerFirst(wheel) + ' руль')

    const color = searchParams.get('color')
    if (color) push('цвет ' + lowerFirst(color))

    const year = formatRange(searchParams.get('yearReleasedFrom'), searchParams.get('yearReleasedTo'), v => v)
    if (year) push('год выпуска ' + year)

    const mileage = formatRange(
        searchParams.get('milleageFrom'),
        searchParams.get('milleageTo'),
        v => MONEY.format(Number(v)) + ' км',
    )
    if (mileage) push('пробег ' + mileage)

    const price = formatRange(searchParams.get('priceFrom'), searchParams.get('priceTo'), formatMoney)
    if (price) push('цена ' + price)

    const capacity = searchParams.get('engineCapacity')
    if (capacity) push('объём двигателя до ' + capacity + ' л')

    const priceOrder = searchParams.get('priceOrder')
    if (priceOrder === 'true') push('сортировка по цене, по убыванию')
    else if (priceOrder === 'false') push('сортировка по цене, по возрастанию')

    const autoType = searchParams.get('autoType')
    if (autoType === 'new') push('новые автомобили')
    else if (autoType === 'used') push('с пробегом')
}

// текст для личной комнаты: «Ford Focus — город Альметьевск, автоматическая коробка, левый руль»
export async function describeFilter(url) {
    const parsed = new URL(url, location.origin)
    const segments = parsed.pathname.split('/').filter(Boolean)
    const path = segments[0] === 'cars' ? segments.slice(1) : segments
    // тип авто канонически лежит последним сегментом пути: /cars/kia/used
    const lastSegment = path[path.length - 1]
    const pathAutoType = lastSegment === 'used' || lastSegment === 'new' ? path.pop() : ''
    const details = []
    const state = {cityMentioned: false, cityQueryName: ''}

    // query-город приходит слагом: возвращаем кириллицу для описания
    const citySlugParam = parsed.searchParams.get('city')
    if (citySlugParam && citySlugParam !== 'Все') {
        state.cityQueryName = await cityNameBySlug(citySlugParam) || citySlugParam
    }

    let title = 'Все автомобили'

    if (path.length) {
        const cityName = await cityNameBySlug(path[0])
        if (cityName) {
            title = 'Автомобили в городе ' + cityName
            state.cityMentioned = true
            if (path[1]) details.push(prettySlug(path.slice(1).join(' ')))
        } else {
            title = brandTitle(path[0])
            if (path[1]) {
                title += ' ' + prettySlug(path[1])
                if (path[2]) details.push(prettySlug(path.slice(2).join(' ')))
            }
        }
    }

    describeQuery(parsed.searchParams, details, state)

    const autoTypeText = pathAutoType === 'new' ? 'новые автомобили' : pathAutoType === 'used' ? 'с пробегом' : ''
    if (autoTypeText && !details.includes(autoTypeText)) details.push(autoTypeText)

    return {
        url: parsed.pathname + parsed.search,
        title,
        details,
        text: title + (details.length ? ' — ' + details.join(', ') : ''),
    }
}

// на странице каталога подсказываем про личную комнату, если фильтры уже есть
const PERSONAL_FILTERS_LINK_ID = 'personal_filters_link'

function mountPersonalFiltersLink() {
    if (!/^\/cars(\/|$)/.test(location.pathname)) return
    const host = document.querySelector('#filter_cars')
    if (!host) return

    const count = getMyFilters().length
    const existing = document.getElementById(PERSONAL_FILTERS_LINK_ID)
    if (!count) {
        if (existing) existing.remove()
        return
    }

    const wrap = document.createElement('div')
    wrap.className = 'personal-filters-link'
    wrap.id = PERSONAL_FILTERS_LINK_ID

    const link = document.createElement('a')
    link.className = 'personal-filters-link__button'
    link.href = '/personal/my-filters/#my-filters-list'
    link.append('Мои фильтры ')
    wrap.append(link)
    // тип авто и «Мои фильтры» стоят одной строкой
    const row = document.getElementById('filter_auto_type')
    if (row) row.append(wrap)
    else host.prepend(wrap)
}

document.addEventListener('DOMContentLoaded', mountPersonalFiltersLink)

// «Топ 20 марок по продаже»: запоминаем марку по клику, как бы ссылка ни выглядела
document.addEventListener('click', (event) => {
    const link = event.target instanceof Element && event.target.closest('#brands_dynamic a[href]')
    if (!link) return
    rememberFilter(link.getAttribute('href'))
}, true)
