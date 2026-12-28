import {api_getYearGap} from '@/js/apibase.js'

const MOBILE_QUERY = '(max-width: 640px), (pointer: coarse)'
const NUMERIC_ONCHANGE = /input_chamged\('([^']+)'/

const PRICE_VALUES = [500000, 75000, 1000000, 1250000, 1500000, 1750000, 2000000, 2500000, 3000000, 4000000, 5000000]
const MILEAGE_VALUES = [10000, 25000, 50000, 75000, 100000, 150000, 200000, 300000]
const ENGINE_VALUES = ['1', '1.2', '1.4', '1.6', '1.8', '2', '2.5', '3', '4']

const FIELD_CONFIG = {
    yearReleasedFrom: {title: 'Год от', kind: 'year'},
    yearReleasedTo: {title: 'Год до', kind: 'year'},
    priceFrom: {title: 'Цена от', kind: 'price'},
    priceTo: {title: 'Цена до', kind: 'price'},
    milleageFrom: {title: 'Пробег от', kind: 'mileage'},
    milleageTo: {title: 'Пробег до', kind: 'mileage'},
    engineCapacity: {title: 'Объем двигателя до', kind: 'engine'},
}

let yearGap = {from: new Date().getFullYear() - 30, to: new Date().getFullYear()}
let picker = null
let listEl = null
let titleEl = null
let sheetEl = null
let activeInput = null
let activeName = ''

api_getYearGap(res => {
    const from = Number(res && res.from)
    const to = Number(res && res.to)
    if (!from || !to) return
    yearGap = {from: Math.min(from, to), to: Math.max(from, to)}
    if (activeName.startsWith('year') && picker && picker.classList.contains('is-open')) renderOptions()
})

export function isMobileFilter() {
    return typeof window !== 'undefined' && window.matchMedia(MOBILE_QUERY).matches
}

function getNumericFieldName(input) {
    if (!input || !input.classList.contains('big-comb__input')) return ''
    const match = (input.getAttribute('onchange') || '').match(NUMERIC_ONCHANGE)
    return match ? match[1] : ''
}

export function lockMobileFilterInputs(scope = document) {
    if (!isMobileFilter()) return
    scope.querySelectorAll('.filter .big-comb__input, .filter-white .big-comb__input').forEach(input => {
        input.readOnly = true
        input.setAttribute('inputmode', 'none')
    })
}

function formatNumber(value) {
    const number = Number(value)
    return Number.isFinite(number) ? number.toLocaleString('ru-RU') : String(value)
}

function formatValue(name, value) {
    const config = FIELD_CONFIG[name]
    if (!config) return String(value)
    if (config.kind === 'price') return `${formatNumber(value)} ₽`
    if (config.kind === 'mileage') return `${formatNumber(value)} км`
    if (config.kind === 'engine') return `${String(value).replace('.', ',')} л`
    return String(value)
}

function buildOptions(name) {
    const config = FIELD_CONFIG[name]
    if (!config) return []
    if (config.kind === 'year') {
        const values = []
        for (let year = yearGap.to; year >= yearGap.from; year--) values.push(String(year))
        return values.map(value => ({value, label: value}))
    }
    const values = config.kind === 'price'
        ? PRICE_VALUES
        : config.kind === 'mileage'
            ? MILEAGE_VALUES
            : ENGINE_VALUES
    return values.map(value => ({
        value: String(value),
        label: formatValue(name, value),
    }))
}

function createOption(value, label, active) {
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'mobile-filter-picker__option' + (active ? ' is-active' : '')
    button.textContent = label
    button.addEventListener('click', () => selectOption(value))
    return button
}

function renderOptions() {
    if (!listEl || !activeInput) return
    const current = String(activeInput.value || '')
    const options = buildOptions(activeName)
    if (current && !options.some(option => option.value === current)) {
        options.unshift({value: current, label: formatValue(activeName, current)})
    }
    listEl.textContent = ''
    listEl.appendChild(createOption('', 'Не важно', current === ''))
    options.forEach(option => {
        listEl.appendChild(createOption(option.value, option.label, option.value === current))
    })
}

function ensurePicker() {
    if (picker) return
    picker = document.createElement('div')
    picker.className = 'mobile-filter-picker'
    picker.setAttribute('role', 'dialog')
    picker.setAttribute('aria-modal', 'true')
    picker.innerHTML = `
        <div class="mobile-filter-picker__backdrop"></div>
        <div class="mobile-filter-picker__sheet" tabindex="-1">
            <div class="mobile-filter-picker__header">
                <span class="mobile-filter-picker__title"></span>
                <button type="button" class="mobile-filter-picker__close">Закрыть</button>
            </div>
            <div class="mobile-filter-picker__list"></div>
        </div>`
    document.body.appendChild(picker)
    listEl = picker.querySelector('.mobile-filter-picker__list')
    titleEl = picker.querySelector('.mobile-filter-picker__title')
    sheetEl = picker.querySelector('.mobile-filter-picker__sheet')
    picker.querySelector('.mobile-filter-picker__backdrop').addEventListener('click', closePicker)
    picker.querySelector('.mobile-filter-picker__close').addEventListener('click', closePicker)
}

export function openMobilePicker(input) {
    if (!isMobileFilter() || !input) return
    const name = getNumericFieldName(input)
    if (!name || !FIELD_CONFIG[name]) return
    if (picker && picker.classList.contains('is-open') && activeInput === input) return
    ensurePicker()
    activeInput = input
    activeName = name
    titleEl.textContent = FIELD_CONFIG[name].title
    renderOptions()
    picker.classList.add('is-open')
    document.body.classList.add('mobile-filter-picker-open')
    if (document.activeElement === input) input.blur()
    sheetEl.focus({preventScroll: true})
    const activeOption = listEl.querySelector('.is-active')
    if (activeOption) requestAnimationFrame(() => activeOption.scrollIntoView({block: 'center'}))
}

function selectOption(value) {
    const input = activeInput
    const name = activeName
    if (!input) return
    input.value = value
    input.classList.toggle('bold', Boolean(value))
    closePicker()
    input.blur()
    if (typeof window.input_chamged === 'function') window.input_chamged(name, value)
}

function closePicker() {
    if (!picker || !picker.classList.contains('is-open')) return
    picker.classList.remove('is-open')
    document.body.classList.remove('mobile-filter-picker-open')
    activeInput = null
    activeName = ''
}

document.addEventListener('click', event => {
    if (!isMobileFilter()) return
    const target = event.target instanceof Element ? event.target.closest('input.big-comb__input') : null
    if (!target) return
    const name = getNumericFieldName(target)
    if (!name) return
    event.preventDefault()
    event.stopPropagation()
    openMobilePicker(target)
}, true)

document.addEventListener('keydown', event => {
    if (event.key === 'Escape') closePicker()
})

function initMobileFilter() {
    lockMobileFilterInputs()
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initMobileFilter)
} else {
    initMobileFilter()
}
