const CITIES_API = '/api/auto/getCities'

let citiesPromise = null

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

// выбранный город мог пропасть из базы вместе с последними авто этого города:
// тогда откатываемся на «Россию», чтобы селекторы не показывали город, которого уже нет
export function resolveSelectedCity(cities) {
    const saved = localStorage.getItem('selectedCity')
    if (!saved || saved === 'Россия') return 'Россия'
    if (Array.isArray(cities) && cities.includes(saved)) return saved
    localStorage.setItem('selectedCity', 'Россия')
    return 'Россия'
}
