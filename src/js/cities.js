const CITIES_API = '/api/auto/getCities'
const GEO_CITY_API = '/api/geo/city'

// подсказку города показываем не чаще раза в неделю после отказа
const CITY_PROMPT_SKIP_KEY = 'citySuggestionSkippedAt'
const CITY_PROMPT_SKIP_MS = 7 * 24 * 60 * 60 * 1000

let citiesPromise = null
let geoCityPromise = null

export const loadCities = () => {
    if (!citiesPromise) {
        citiesPromise = fetch(CITIES_API)
            .then((response) => {
                if (!response.ok) throw new Error(`Не удалось загрузить города: HTTP ${response.status}`)
                return response.json()
            })
            .then((data) => {
                const list = Array.isArray(data) ? data : data.items
                const cities = [...new Set((list ?? [])
                    .map(city => String(city).trim())
                    .filter(city => city && city !== '-'))]
                // «Россия» — значение по умолчанию, ставим её первой
                return cities.sort((a, b) => {
                    if (a === 'Россия') return -1
                    if (b === 'Россия') return 1
                    return a.localeCompare(b, 'ru')
                })
            })
            .catch((error) => {
                citiesPromise = null
                throw error
            })
    }
    return citiesPromise
}

// городская страница сама задаёт город: сохраняем его как выбранный,
// тогда шапка, фильтр и контакты внизу берут его из localStorage без особых условий
export function applyPageCity() {
    const name = typeof window !== 'undefined' && typeof window.ssr_cityName === 'string'
        ? window.ssr_cityName.trim()
        : ''
    if (name) localStorage.setItem('selectedCity', name)
    return name
}

// город посетителя по IP; спрашиваем только когда действительно нужна подсказка,
// при ошибке просто не подставляем ничего
function loadGeoCity() {
    if (!geoCityPromise) {
        geoCityPromise = fetch(GEO_CITY_API)
            .then((response) => {
                if (!response.ok) throw new Error(`HTTP ${response.status}`)
                return response.json()
            })
            .then((data) => {
                const city = data && data.city
                return String((city && (city.cityRu || city.cityEn)) || '').trim()
            })
            .catch(() => '')
    }
    return geoCityPromise
}

// выбранный город мог пропасть из базы вместе с последними авто этого города:
// тогда откатываемся на «Россию», чтобы селекторы не показывали город, которого уже нет
export async function resolveSelectedCity(cities) {
    const saved = localStorage.getItem('selectedCity')
    if (saved && saved !== 'Россия') {
        if (Array.isArray(cities) && cities.includes(saved)) return saved
        localStorage.setItem('selectedCity', 'Россия')
    }
    return 'Россия'
}

function isHomePage() {
    const path = window.location.pathname
    return path === '/' || path === '/index.html'
}

function skippedRecently() {
    const skippedAt = Number(localStorage.getItem(CITY_PROMPT_SKIP_KEY))
    return skippedAt > 0 && Date.now() - skippedAt < CITY_PROMPT_SKIP_MS
}

// определение города по IP — отдельным вызовом с главной страницы:
// только если город не выбран (или стоит «Россия») и пользователь не отказался за последнюю неделю.
// onAccept вызываем, когда пользователь согласился переключиться
export async function suggestDetectedCity(cities, onAccept) {
    if (!isHomePage()) return
    if (window.ssr_cityName) return

    const saved = localStorage.getItem('selectedCity')
    if (saved && saved !== 'Россия') return
    if (skippedRecently()) return

    const detected = await loadGeoCity()
    if (!detected || !Array.isArray(cities) || !cities.includes(detected)) return

    showCityPrompt(detected, {
        onAccept() {
            localStorage.removeItem(CITY_PROMPT_SKIP_KEY)
            localStorage.setItem('selectedCity', detected)
            onAccept(detected)
        },
        onDecline() {
            localStorage.setItem(CITY_PROMPT_SKIP_KEY, String(Date.now()))
        },
    })
}

function showCityPrompt(city, {onAccept, onDecline}) {
    const wrapper = document.createElement('div')
    wrapper.className = 'city-suggest'
    wrapper.setAttribute('role', 'dialog')
    wrapper.setAttribute('aria-modal', 'true')
    wrapper.setAttribute('aria-labelledby', 'city-suggest-title')
    wrapper.innerHTML = `
        <div class="city-suggest__backdrop"></div>
        <div class="city-suggest__card">
            <p class="city-suggest__title" id="city-suggest-title">
                Ваш город — <span class="city-suggest__name"></span>?
            </p>
            <p class="city-suggest__text">Переключиться на него, чтобы видеть автомобили и контакты этого города?</p>
            <div class="city-suggest__actions">
                <button type="button" class="city-suggest__button city-suggest__button--yes">Да, переключиться</button>
                <button type="button" class="city-suggest__button city-suggest__button--no">Нет</button>
            </div>
        </div>`
    wrapper.querySelector('.city-suggest__name').textContent = city

    const close = (accepted) => {
        document.removeEventListener('keydown', onKeydown)
        wrapper.remove()
        if (accepted) onAccept()
        else onDecline()
    }
    const onKeydown = (event) => {
        if (event.key === 'Escape') close(false)
    }

    wrapper.querySelector('.city-suggest__button--yes').addEventListener('click', () => close(true))
    wrapper.querySelector('.city-suggest__button--no').addEventListener('click', () => close(false))
    wrapper.querySelector('.city-suggest__backdrop').addEventListener('click', () => close(false))
    document.addEventListener('keydown', onKeydown)

    document.body.appendChild(wrapper)
    wrapper.querySelector('.city-suggest__button--yes').focus()
}
