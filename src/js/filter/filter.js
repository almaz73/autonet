import {fill} from '@/js/filter/cards.js';
import {api_getSpecials, api_getListCount, api_getLatestCarArrivials} from "@/js/apibase.js"
import {
    prepareCars,
    declOfNum,
    globalValues,
    setPriceOrder,
    carCountText,
    cleanCarsWithoutPhoto,
    eventBus,
    brandSlug,
    citySlug,
    getUrlParam
} from '@/js/global-func.js'
import {fillCars, clearAddressBarCombValues, countPerPage, updateVitrinaHeading} from '@/js/filter/filCars.js'
import {getModelList, setExtention, refreshCombos, items, syncAutoTypeButtons, readSavedAutoType, saveAutoType} from '@/js/filter/filter-ctrl-filling.js'
import {loadCities, resolveSelectedCity} from '@/js/cities.js'
import {showFilterEmpty, hasFilterCity} from '@/js/filter/emptyState.js'
import {tyresForList} from "@/js/global-constants.js";
import {preparePagerSPA} from '@/js/pagination.js'
import {rememberFilter} from '@/js/my-filters.js'

export function filter_changed(items, name) {
    if (name === 'Марка') {
        let brand = globalValues.brandsIds.find(el => el.name === items[name].value)

        window.globalCurrentBrandName = brand.name
        window.globalCurrentModel = ''
        // прошлая посадочная модели/города больше не действует
        window.ssr_modelSlug = ''
        window.ssr_modelName = ''
        window.ssr_citySlug = ''
        window.ssr_cityName = ''
        window.ssr_landing = null
        if (brand) {
            filterParams['brand'] = brand.name
            filterParams['modelId'] = ''
            filterParams['model'] = ''
            filterParams['models'] = []
        }
        getModelList(items[name].value)

        // При смене марки обновляем хлебные крошки
        let pathElem = document.querySelector('#path')
        if (pathElem) pathElem.innerHTML = brand.name
    }
    if (name === 'Модель') {
        let model = globalValues.modelsIds.find(el => el.name === items[name].value)
        if (model) {
            // у новых авто раздел каталога не заполнен — фильтруем по названию модели
            filterParams['modelId'] = model.id && filterParams.autoType !== 'new' ? model.id : ''
            filterParams['model'] = model.name
            // выбрана конкретная модель — кластер прошлой посадочной больше не нужен
            filterParams['models'] = []
        }
        window.globalCurrentModel = model.name
    }
    if (name === 'Город') filterParams.city = items[name].value
    if (name === 'Тип КПП') {
        let element = globalValues.gearboxTypes.find(el => el.title === items[name].value)
        filterParams.gearboxType = element.title
    }
    if (name === 'Тип двигателя') {
        let element = globalValues.engineTypes.find(el => el.title === items[name].value)
        filterParams.engineType = element.title
    }
    if (name === 'Тип привода') {
        let element = globalValues.driveTypes.find(el => el.title === items[name].value)
        filterParams.driveType = element.title
    }
    if (name === 'Руль') {
        let element = globalValues.wheelTypes.find(el => el.title === items[name].value)
        filterParams.wheelType = element.title
    }
    if (name === 'Тип кузова') {
        let element = globalValues.bodyTypes.find(el => el.title === items[name].value)
        filterParams.bodyType = element.title
    }
    if (name === 'Цвет') {
        let element = globalValues.bodyColors.find(el => el.title === items[name].value)
        filterParams.color = element.title
    }


    getVitrina('ishandEvent')
}

export function filter_changed_text(type, val) {
    filterParams[type] = val
    getVitrina('ishandEvent')
}

// тип авто канонически живёт последним сегментом пути: /cars/kia/used, /cars/2/kia/used.
// владельцы фильтровых посадочных тип в пути не поддерживают — там остаётся query
function updateAutoTypePath(value) {
    const onCars = location.pathname === '/cars' || location.pathname.startsWith('/cars/')
    if (!onCars || window.ssr_landing) return
    const base = location.pathname.replace(/\/(?:used|new)\/?$/, '')
    const target = base + (value ? '/' + value : '')
    if (target === location.pathname) return
    const params = new URLSearchParams(location.search)
    params.delete('autoType')
    const query = params.toString()
    history.replaceState(null, '', target + (query ? '?' + query : ''))
}

// тип авто из кнопок «Все / Новые / С пробегом»
export function setAutoType(type) {
    const value = type === 'new' || type === 'used' ? type : ''
    if (value) filterParams.autoType = value
    else delete filterParams.autoType
    // у новых авто section не заполнен — фильтр по модели идёт по названию
    if (value) filterParams.modelId = ''
    saveAutoType(value)
    syncAutoTypeButtons(value)
    window.ssr_autoType = value
    window.dispatchEvent(new CustomEvent('autoTypeChanged', {detail: {autoType: value}}))
    updateAutoTypePath(value)
    updateVitrinaHeading(
        value,
        filterParams.brand || '',
        filterParams.model || '',
        filterParams.city || ''
    )
    refreshCombos()
    getVitrina('ishandEvent')
}

let filterParams = {}
let priceOrderState = null // null — без сортировки, false — по возрастанию, true — по убыванию

/** Запрос сервера и отображения витрины **/
function getVitrina(ishandEvent) {
    let cars_link = document.querySelector('.cars_link')

    if (location.pathname === '/') {
        if (cars_link) cars_link.style.display = 'block'
        localStorage.removeItem('TYPE_VIEW')
        // сбрасываем и cookie: SSR /cars рисует сетку по ней, после главной должен быть dot8
        document.cookie = 'TYPE_VIEW=; path=/; max-age=0'
    } else {
        if (cars_link) cars_link.style.display = 'none'
        if (!localStorage.getItem('TYPE_VIEW')) localStorage.setItem('TYPE_VIEW', 'dot8')
    }

// в зависимости от страницы, запрашиваем нужные данные
    let cars
    if (location.pathname === '/') {
        if (!ishandEvent) setExtention(false)

        let bt = document.querySelector('#set_filter')
        showPreloader(true, bt)

        // на главной из getList нужен только totalCount — берём лёгкий счётчик
        api_getListCount(filterParams, res => {
            showPreloader(false, bt)
            declOfNum(res.totalCount, ['предложение', 'предложений', 'предложений'])
            carCountText(res.totalCount, filterParams.city)
            showFilterEmpty(
                document.querySelector('.filter__wrapper'),
                res.totalCount === 0 && hasFilterCity(filterParams.city)
            )
        })

    } else if (location.pathname === '/tyres/') {
        document.querySelector('#vitrina_name').innerHTML = 'Каталог шин'
        cars = tyresForList
        setTimeout(() => fill(cars))
    } else if (location.pathname.includes('/cars') || location.pathname.includes('/cars/')) {
        fillCars(cars, ishandEvent, filterParams, fill).then(totalPages => {
            window.totalPages = totalPages

            // восстановленный из памяти тип авто меняет число страниц — пересобираем пейджер
            if (ishandEvent || window.__autoTypeFilterApplied) {
                window.isSPAquestion = true
                if (window.totalPages) preparePagerSPA(filterParams, window.__carsPageTotal || Math.ceil(window.totalPages / countPerPage))
                window.__autoTypeFilterApplied = false
            }
        })


    } else if (location.pathname === '/personal/favorite-cars/') {
        document.querySelector('#vitrina_name').innerHTML = 'Избранные автомобили'

        cars = localStorage.getItem('FavoriteCars')
        cars = cars ? JSON.parse(cars) : []
    }
    // else {
    // document.querySelector('#vitrina_name').innerHTML = 'Автомобили'
    // console.log(' тут карточек нет, либо не сформированы')
    // }
}

window.getVitrina = getVitrina

// выбранный пользователем город подставляем в фильтр, если он не задан адресом
async function getSelectedCity() {
    try {
        const cities = await loadCities()
        const city = await resolveSelectedCity(cities)
        return city && city !== 'Россия' ? city : ''
    } catch (error) {
        console.error(error)
        return ''
    }
}

async function bootFilter() {
    const city = await getSelectedCity()
    // посадочная сама задаёт набор фильтров — город из шапки в него не подмешиваем
    const cityInAddress = getUrlParam('city') || window.ssr_cityName || window.ssr_landing
    if (city && !cityInAddress) filterParams.city = city
    // главная восстанавливает тип авто из прошлого нажатия «Все / Новые / С пробегом»
    if (location.pathname === '/') {
        const urlAutoType = getUrlParam('autoType')
        const autoType = urlAutoType === 'new' || urlAutoType === 'used' ? urlAutoType : readSavedAutoType()
        if (autoType) filterParams.autoType = autoType
        window.ssr_autoType = autoType || ''
        syncAutoTypeButtons(autoType)
        window.dispatchEvent(new CustomEvent('autoTypeChanged', {detail: {autoType: autoType || ''}}))
    }
    getVitrina()
}

function setCityComb(city) {
    const placeholder = document.querySelector('.comb[data-placeholder="Город"] .big-comb__placeholder')
    if (!placeholder) return
    placeholder.innerText = city || 'Город'
    placeholder.classList.toggle('bold', Boolean(city))
}

// после каждой перерисовки комбобоксов показываем город, который реально в фильтре
eventBus.on('dataUpdated', () => setCityComb(filterParams.city))

document.addEventListener('selectedCityChanged', (event) => {
    const city = event.detail && event.detail.city
    // посадочные, которые сами задают город, не переопределяем
    const cityInAddress = getUrlParam('city') || window.ssr_cityName
    if (!cityInAddress) {
        filterParams.city = city && city !== 'Россия' ? city : ''
        setCityComb(filterParams.city)
        getVitrina('ishandEvent')
    }
    // витрина главной тоже показывает авто выбранного города
    if (location.pathname === '/') {
        const latest = latestAutoType() === 'new' || localStorage.getItem('triggerFirstPage') === 'true'
        window.getLatestCars(latest)
    }
})

// первичное заполнение комбобоксов и счётчика при загрузке страницы:
// без этого фильтр не раскрывается до нажатия «Расширенный фильтр»
bootFilter()


function buildCarsUrl() {
    const params = new URLSearchParams()
    // модель отправляем id в query: сервер сам решит, тянуть ли её в путь посадочной.
    // в путь модель попадает только если id не нашёлся в разделах
    // у новых авто раздела нет — фильтр по названию, поэтому modelId не отправляем
    let modelId = filterParams.autoType === 'new' ? '' : filterParams.modelId
    if (!modelId && filterParams.model) {
        const model = globalValues.modelsIds.find(el => el.name === filterParams.model)
        if (model) modelId = model.id
    }
    if (modelId) params.set('modelId', modelId)
    if (filterParams.gearboxType) params.set('gearboxType', filterParams.gearboxType)
    if (filterParams.engineType) params.set('engineType', filterParams.engineType)
    if (filterParams.driveType) params.set('driveType', filterParams.driveType)
    if (filterParams.wheelType) params.set('wheelType', filterParams.wheelType)
    if (filterParams.bodyType) params.set('bodyType', filterParams.bodyType)
    if (filterParams.color) params.set('color', filterParams.color)
    if (filterParams.yearReleasedFrom) params.set('yearReleasedFrom', filterParams.yearReleasedFrom)
    if (filterParams.yearReleasedTo) params.set('yearReleasedTo', filterParams.yearReleasedTo)
    if (filterParams.priceTo) params.set('priceTo', filterParams.priceTo)
    if (filterParams.priceFrom) params.set('priceFrom', filterParams.priceFrom)
    if (filterParams.milleageFrom) params.set('milleageFrom', filterParams.milleageFrom)
    if (filterParams.milleageTo) params.set('milleageTo', filterParams.milleageTo)
    if (filterParams.engineCapacity) params.set('engineCapacity', filterParams.engineCapacity)
    if (filterParams.priceOrder !== null && filterParams.priceOrder !== undefined) params.set('priceOrder', filterParams.priceOrder)

    const brand = filterParams.brand || filterParams['Марка']
    // «Все» — отсутствие фильтра по городу, а не город; в адресе город — латиницей
    let cityForPath = filterParams.city && filterParams.city !== 'Все' ? citySlug(filterParams.city) : ''
    let path = ''
    if (brand) {
        // город + марка без модели — городской срез марки, город впереди
        if (cityForPath && !filterParams.model) {
            path = '/' + cityForPath + '/' + brandSlug(brand)
            cityForPath = ''
        } else {
            path = '/' + brandSlug(brand)
            if (filterParams.model && !modelId) path += '/' + brandSlug(filterParams.model)
        }
    }
    if (cityForPath) params.set('city', cityForPath)
    // тип авто — сегментом пути, как в канонических ссылках каталога
    if (filterParams.autoType) path += '/' + filterParams.autoType
    const query = params.toString()
    return '/cars' + path + (query ? '?' + query : '')
}

// прокрутка к каталогу после перехода: якорь #vitrina_name больше не пишем в адрес
const CARS_SCROLL_KEY = 'scrollToCars'

window.requestCarsScroll = () => sessionStorage.setItem(CARS_SCROLL_KEY, '1')

// «Все предложения» на главной ведёт в каталог — после загрузки прокрутим к списку
document.addEventListener('click', (event) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    if (event.target.closest?.('a.cars_link')) window.requestCarsScroll()
})

function scrollToCarsIfRequested() {
    if (sessionStorage.getItem(CARS_SCROLL_KEY) !== '1') return
    sessionStorage.removeItem(CARS_SCROLL_KEY)
    if (!location.pathname.startsWith('/cars')) return
    // ждём кадр, чтобы SSR-разметка заняла свою высоту
    requestAnimationFrame(() => {
        const target = document.querySelector('#car-vitrina') || document.querySelector('.car_vitrina')
        if (target) target.scrollIntoView({behavior: 'smooth', block: 'start'})
    })
}

window.goToCars = function () {
    const url = buildCarsUrl()
    // «Найдено … предложений» запоминаем в личной комнате
    rememberFilter(filterRecordUrl(url))
    // после перехода каталог сам прокрутится к списку автомобилей
    window.requestCarsScroll()
    location.href = url
}

// в личной комнате модель показываем путём, как в итоговом адресе: /cars/ford/focus
function filterRecordUrl(url) {
    if (!filterParams.model) return url
    const parsed = new URL(url, location.origin)
    if (!parsed.searchParams.has('modelId')) return url
    // заменяем query-модель на путь только когда марка уже есть в пути
    if (parsed.pathname.split('/').filter(Boolean).length !== 2) return url
    parsed.pathname += '/' + brandSlug(filterParams.model)
    parsed.searchParams.delete('modelId')
    return parsed.pathname + parsed.search
}
// сброс полей фильтра: комбобоксы возвращаются к подписям-заглушкам, числовые поля пустеют
function resetFilterControls() {
    // выбранные значения хранятся и в items — иначе они вернутся при перерисовке комбобоксов
    Object.values(items).forEach((list) => {
        if (Array.isArray(list)) list.value = ''
    })
    document.querySelectorAll('.filter-white .comb').forEach((comb) => {
        const placeholder = comb.querySelector('.big-comb__placeholder')
        if (!placeholder) return
        placeholder.innerText = comb.dataset.placeholder || ''
        placeholder.classList.remove('bold')
    })
    document.querySelectorAll('.filter-white .big-comb__input').forEach((input) => {
        input.value = ''
        input.classList.remove('bold')
    })
}

// head и посадочные блоки в SSR описывают прежнюю выборку — приводим страницу к состоянию /cars
function resetCatalogPage() {
    const vitrinaName = document.querySelector('#vitrina_name')
    if (vitrinaName) vitrinaName.innerHTML = 'Автомобили'
    document.querySelectorAll('.vitrina_intro, .vitrina_links').forEach((el) => el.remove())
    const brands = document.querySelector('#brands_dynamic')
    if (brands) brands.style.display = ''
    const filterWhite = document.querySelector('.filter-white')
    if (filterWhite) filterWhite.style.marginBottom = ''

    const catalogUrl = location.origin + '/cars'
    document.title = 'Автомобили с пробегом и новые — купить авто в автосалонах Казани и всей России - Автосеть.РФ'
    const canonical = document.querySelector('link[rel="canonical"]')
    if (canonical) canonical.href = catalogUrl
    const ogUrl = document.querySelector('meta[property="og:url"]')
    if (ogUrl) ogUrl.content = catalogUrl
    const robots = document.querySelector('meta[name="robots"]')
    if (robots) robots.content = 'index, follow'
    const description = document.querySelector('meta[name="description"]')
    if (description) {
        description.content = 'Все автомобили (с пробегом и новые) в Казани и других городах России. ✔ Большой выбор марок и моделей '
            + 'в автосалонах Автосеть.РФ — проверка, кредит, обмен. ☎ 8-800-500-11-56.'
    }
}

window.clearFilter = function () {
    window.clearAllFilter = true
    window.ssr_landing = null
    // фильтры посадочной заданы адресом и SSR-переменными — иначе они вернутся в filterParams
    window.ssr_brandSearch = ''
    window.ssr_brandSlug = ''
    window.ssr_brandDbName = ''
    window.ssr_modelSlug = ''
    window.ssr_modelName = ''
    window.ssr_citySlug = ''
    window.ssr_cityName = ''
    window.ssr_models = []
    window.globalCurrentBrandName = ''
    window.globalCurrentModel = ''
    window.globalCurrentModel_Id = ''
    // 'reset' — fillCars не читает фильтры из адресной строки и не скрывает блок марок
    const onCarsPage = location.pathname.startsWith('/cars')
    // каталог и после сброса остаётся отсортированным по возрастанию цены
    filterParams = onCarsPage ? {limit: countPerPage, offset: 0, priceOrder: false} : {limit: countPerPage, offset: 0}
    priceOrderState = onCarsPage ? false : null
    setPriceOrder(priceOrderState)
    window.ssr_autoType = ''
    syncAutoTypeButtons('')
    saveAutoType('')
    getVitrina(onCarsPage ? 'reset' : undefined)
    // на главной setExtention внутри getVitrina уже перечитает словари
    if (onCarsPage) refreshCombos()
    clearAddressBarCombValues()
    eventBus.emit('dataUpdated', {});
    resetFilterControls()
    const vitrinaName = document.querySelector('#vitrina_name')
    const path = document.querySelector('#path')
    if (vitrinaName && location.pathname !== '/') vitrinaName.innerHTML = 'Все автомобили'
    if (path) path.innerHTML = ``
    if (onCarsPage) {
        resetCatalogPage()
        // крошки посадочной больше не описывают выборку — оставляем «Главная / Автомобили»
        const crumbs = document.querySelector('.bread_cranbs')
        const carsLink = crumbs && crumbs.querySelectorAll(':scope > a')[1]
        while (carsLink && carsLink.nextSibling) crumbs.removeChild(carsLink.nextSibling)
    }
    // адрес каталога приводим к /cars без перезагрузки, иначе F5 и ссылки вернут фильтр посадочной
    if (onCarsPage && (location.pathname !== '/cars' || location.search)) {
        history.replaceState(null, '', '/cars')
    }
    window.dispatchEvent(new CustomEvent('autoTypeChanged', {detail: {autoType: ''}}))

    setTimeout(() => {
        if (window.totalPages) preparePagerSPA(filterParams, window.__carsPageTotal || Math.ceil(window.totalPages / countPerPage))
        window.clearAllFilter = false
    }, 3000)
}

let totalPages = 0
let latestPage = 0
let latestRequestId = 0
let memoryMoreCars = []
let memoryMoreRes = []

function latestAutoType() {
    const value = window.ssr_autoType
    return value === 'new' || value === 'used' ? value : ''
}

function updateMoreLink() {
    const more = document.querySelector('.page__link.page')
    if (more) more.style.display = latestPage > 0 && latestPage < totalPages ? '' : 'none'
}

window.goToMore = async function () { // догрузка свежих поступлений по 5 авто без перезагрузки
    if (!latestPage || latestPage >= totalPages) {
        updateMoreLink()
        return
    }
    const nextPage = latestPage + 1
    const requestId = ++latestRequestId
    const city = await getSelectedCity()
    if (requestId !== latestRequestId) return
    api_getLatestCarArrivials(nextPage, city, latestAutoType(), res => {
        if (requestId !== latestRequestId) return
        if (!res || !Array.isArray(res.items)) return // база ещё не обновлена, сервер вернул null
        totalPages = res.totalPages || totalPages
        latestPage = nextPage
        const items = cleanCarsWithoutPhoto(res.items)
        const cars = prepareCars(items)

        memoryMoreCars.push(...cars)
        memoryMoreRes.push(...items)

        fill(memoryMoreCars, memoryMoreRes)
        updateMoreLink()
    })
}

window.getLatestCars = async function (triggerFirstPage) {
    const requestId = ++latestRequestId
    const city = await getSelectedCity()
    if (requestId !== latestRequestId) return

    if (triggerFirstPage) {
        latestPage = 0
        totalPages = 0
        api_getLatestCarArrivials(1, city, latestAutoType(), res => {
            if (requestId !== latestRequestId) return // тип или город уже переключили
            const items = res && Array.isArray(res.items) ? cleanCarsWithoutPhoto(res.items) : []
            totalPages = res && res.totalPages ? res.totalPages : 0
            latestPage = totalPages > 0 ? 1 : 0
            memoryMoreCars = prepareCars(items)
            memoryMoreRes = items
            fill(memoryMoreCars, memoryMoreRes)
            updateMoreLink()
            window.dispatchEvent(new CustomEvent('latestCarsLoaded', {
                detail: { autoType: latestAutoType(), hasItems: items.length > 0 }
            }))
        })
    } else {
        api_getSpecials(city, res => { // возвращаем Спец предложения по цене
            if (requestId !== latestRequestId) return
            if (!Array.isArray(res)) return // база ещё не обновлена, сервер вернул null
            res = cleanCarsWithoutPhoto(res)
            let cars = prepareCars(res)
            fill(cars, res)
        })
    }
}

document.addEventListener('DOMContentLoaded', () => {
    // страница могла открыться с сортировкой в адресе — продолжаем цикл с неё
    const priceOrderFromUrl = getUrlParam('priceOrder')
    if (priceOrderFromUrl === 'true' || priceOrderFromUrl === 'false') {
        priceOrderState = priceOrderFromUrl === 'true'
    } else if (location.pathname.startsWith('/cars')) {
        // на каталоге сортировка по возрастанию цены включена всегда
        priceOrderState = false
    }
    if (location.pathname.startsWith('/cars')) setPriceOrder(priceOrderState)

    const price_order = document.querySelector('.coin');
    price_order && price_order.addEventListener('click', () => {
        if (priceOrderState === false) priceOrderState = true
        else if (priceOrderState === null) priceOrderState = false
        else priceOrderState = null
        setPriceOrder(priceOrderState)
        filter_changed_text('priceOrder', priceOrderState)
    });

    // переход из «Найдено …» или «Все предложения»: прокрутка к каталогу вместо якоря в адресе
    scrollToCarsIfRequested()
})
