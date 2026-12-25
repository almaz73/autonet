import {withCache} from "@/js/apibase_cache.js"
import {fetchWithTimeout} from '@/js/global-func.js'


export function api_postEmail(params) {
    let request = '/api/postEmail'

    // собираем текст для письма
    let letter = ''
    if (params.fio || params.name) letter += 'Имя: ' + (params.fio || params.name) + '\n'
    if (params.phone) letter += 'Телефон: ' + params.phone + '\n'
    if (params.city) letter += 'Город: ' + params.city + '\n'
    if (params.email) letter += 'Email: ' + params.email + '\n'
    if (params.aboutYourself) letter += 'О себе: ' + params.aboutYourself + '\n'
    if (params.credit) letter += 'Сумма кредита: ' + params.credit.replaceAll('&nbsp;', ' ') + '\n'
    if (params.payment) letter += 'Первый платеж: ' + params.payment.replaceAll('&nbsp;', ' ') + '\n'
    if (params.yearCred) letter += 'Год кредита: ' + params.yearCred + '\n'
    if (params.forMonth) letter += 'Платеж в месяц: ' + params.forMonth.replaceAll('&nbsp;', ' ') + '\n'
    if (params.price) letter += 'Стоимость автомобиля: ' + params.price.replaceAll('&nbsp;', ' ') + '\n'
    if (params.text) letter += 'Текст: ' + params.text + '\n'
    if (params.selection) letter += 'Выбор сервиса: ' + params.selection + '\n'
    if (params.brand) letter += 'Марка: ' + params.brand + '\n'
    if (params.model) letter += 'Модель: ' + params.model + '\n'
    if (params.year) letter += 'Год: ' + params.year + '\n'
    if (params.osago) letter += 'Автострахование: ' + params.osago + '\n'
    if (params.agree) letter += 'Согласие на рекламу: ДА' + '\n'
    if (params.link) letter += 'Ссылка: ' + params.link + '\n'
    if (params.autoAdress) letter += 'Авто адрес: ' + params.autoAdress + '\n'

    return fetchWithTimeout(request, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json;charset=utf-8'
        },
        body: JSON.stringify({type: params.type || 10, text: letter, captchaToken: window.__captchaToken || ''})
    }, 10000)
        .then(res => res.json())
        .then(res => {
            showPreloader(false)
            return res
        })
        .catch(() => sendMessage('Сервер не принял письмо!', 'error'));
}


export function api_postEmailWithAttachement(params) {
    // - Отправка файла резюме
    let request = '/api/postEmailWithAttachement'

    // 2. Создаем FormData и добавляем файл
    const formData = new FormData();

    formData.append('type', 11);

    // собираем текст для письма
    let letter = ''
    if (params.fio || params.name) letter += 'Имя: ' + (params.fio || params.name) + '\n'
    if (params.phone) letter += 'Телефон: ' + params.phone + '\n'
    if (params.city) letter += 'Город: ' + params.city + '\n'
    if (params.email) letter += 'Email: ' + params.email + '\n'
    if (params.aboutYourself) letter += 'О себе: ' + params.aboutYourself + '\n'
    if (params.agree) letter += 'Согласие на рекламу: ДА'


    formData.append('text', letter);
    formData.append('captchaToken', window.__captchaToken || '');
    formData.append('file', params.resume);

      return fetchWithTimeout(request, {
        method: 'POST',
        body: formData //   body:  JSON.stringify(param)
    }, 10000)
        .then(res => res.json())
        .then(res => {
            showPreloader(false)
            return res
        })
        .catch(err => console.log(err.message));
}


////////////////////// ниже используем КЭШ //////////////////////////

// фильтровые параметры общие для выдачи и для счётчика
function filterQuery(params) {
    let request = ''
    // if (params.brandId) request += '&brandId=' + params.brandId
    if (params.brand) request += '&brand=' + params.brand
    if (params.model) request += '&model=' + encodeURIComponent(params.model)
    if (params.modelId) request += '&modelId=' + params.modelId
    // посадочная модели фильтрует сразу по всему кластеру вариантов
    if (Array.isArray(params.models)) {
        params.models.forEach(model => request += '&models=' + encodeURIComponent(model))
    }
    if (params.city && params.city !== 'Все') request += '&city=' + params.city
    if (params.gearboxType) request += '&gearboxType=' + params.gearboxType
    if (params.engineType) request += '&engineType=' + params.engineType
    if (params.driveType) request += '&driveType=' + params.driveType
    if (params.wheelType) request += '&wheelType=' + params.wheelType
    if (params.bodyType) request += '&bodyType=' + params.bodyType
    if (params.color) request += '&color=' + params.color

    if (params.yearReleasedFrom) request += '&yearReleasedFrom=' + params.yearReleasedFrom
    if (params.yearReleasedTo) request += '&yearReleasedTo=' + params.yearReleasedTo
    if (params.priceTo) request += '&priceTo=' + params.priceTo
    if (params.priceFrom) request += '&priceFrom=' + params.priceFrom
    if (params.milleageFrom) request += '&milleageFrom=' + params.milleageFrom
    if (params.milleageTo) request += '&milleageTo=' + params.milleageTo
    if (params.engineCapacity) request += '&engineCapacity=' + params.engineCapacity
    if (params.autoType) request += '&autoType=' + params.autoType

    return request
}

/*** Получение автомобилей по заданным фильтрам ***/
export function api_getList(params, callback) {
    let request = '/api/getList?limit=' + params.limit + filterQuery(params)
    if (params.offset) request += '&offset=' + params.offset
    if (params.priceOrder !== null && params.priceOrder !== undefined) request += '&priceOrder=' + params.priceOrder

    return withCache(request, callback, null) // ЗВ 10 минут авто не подменят
}

/*** Только количество предложений по фильтрам (счётчик на главной) ***/
export function api_getListCount(params, callback) {
    const query = filterQuery(params)
    return withCache('/api/getListCount' + (query ? '?' + query.slice(1) : ''), callback, 5)
}

export function api_getSpecials(city, callback) {
    let request = '/api/getSpecials?city=' + encodeURIComponent(city || '')
    return withCache(request, callback, 60) // ЗВ 10 минут авто не подменят
}

export function api_getLatestCarArrivials(page, city, autoType, callback) {
    let request = '/api/getLatestCarArrivials?page=' + page
    if (city) request += '&city=' + encodeURIComponent(city)
    if (autoType === 'new' || autoType === 'used') request += '&autoType=' + autoType
    return withCache(request, callback, 60) // ЗВ 10 минут авто не подменят
}

/*** Какие авто из списка сравнения ещё есть в каталоге (id — guid карточки) ***/
export function api_getExistingCarIds(ids, callback) {
    const request = '/api/getExistingCarIds?ids=' + ids.slice(0, 50).join(',')
    return fetchWithTimeout(request, {}, 120000)
        .then((res) => (res.ok ? res.json() : null))
        .then((res) => callback(res && Array.isArray(res.ids) ? res.ids : null))
        .catch(() => callback(null))
}

/*** Все данные по одной машине ***/
export function api_getAutoByParams(brand, model, linkId, isSmallPhoto, callback) {
    let request = `/api/getAutoByParams?brand=${brand}&model=${model}&linkId=${linkId}&isSmallPhoto=${isSmallPhoto}`
    return withCache(request, callback, 5) // ЗВ 10 минут авто не подменят
}

/*** Получение кол-во автомобилей разбитых по бренду. Отсортировано от большего к меньшему ***/
export function api_GetCarCount(callback) {
    // types=1 — новый ключ кэша: в нём есть разбивка count/newCount/usedCount
    let request = '/api/getCarCount?types=1'
    return withCache(request, callback, 5) // тут 5 минут только кешируем
}

/** Получение брендов автомобилей (поменяли) */
// export function api_GetBrandList(callback) {
//     let request = '/api/getBrandList'
//     return withCache(request, callback, 60) // дальше уже кеширование на час, редко обновляются
// }

/** Получение моделей автомобилей по бренду (для среза autoType — только модели с такими авто) */
export function api_GetModelList(brand, brandId, autoType, callback) {
    let request = '/api/getModelList?brand=' + encodeURIComponent(brand || '')
    if (brandId) request += '&brandId=' + encodeURIComponent(brandId)
    if (autoType) request += '&autoType=' + autoType
    return withCache(request, callback, 60)
}

// словари комбобоксов: с типом — только значения, которые встречаются у таких авто
function autoTypeQuery(autoType) {
    return autoType === 'new' || autoType === 'used' ? '?autoType=' + autoType : ''
}

export function api_getFilterData(autoType, callback) {
    let request = '/api/getFilterData' + autoTypeQuery(autoType)
    return withCache(request, callback, 60)
}

export function api_getCities(autoType, callback) {
    let request = '/api/getCities' + autoTypeQuery(autoType)
    return withCache(request, callback, 60)
}

export function api_getGearboxTypes(autoType, callback) {
    let request = '/api/getGearboxTypes' + autoTypeQuery(autoType)
    return withCache(request, callback, 60)
}

export function api_getEngineTypes(autoType, callback) {
    let request = '/api/getEngineTypes' + autoTypeQuery(autoType)
    return withCache(request, callback, 60)
}

export function api_getDriveTypes(autoType, callback) {
    let request = '/api/getDriveTypes' + autoTypeQuery(autoType)
    return withCache(request, callback, 60)
}

export function api_getWheelTypes(autoType, callback) {
    let request = '/api/getWheelTypes' + autoTypeQuery(autoType)
    return withCache(request, callback, 60)
}

export function api_getBodyTypes(autoType, callback) {
    let request = '/api/getBodyTypes' + autoTypeQuery(autoType)
    return withCache(request, callback, 60)
}
export function api_getYearGap(callback) {
    let request = '/api/getYearGap'
    return withCache(request, callback, 60)
}

export function api_getColorList(autoType, callback) {
    let request = '/api/getColorList' + autoTypeQuery(autoType)
    return withCache(request, callback, 60)
}

export function api_get_mainBanners(callback) {
    let request = '/api/getMainBanners'
    return withCache(request, callback, 0)
}

export function api_get_activeBanners(callback) {
    let request = '/api/getActiveBanners'
    return withCache(request, callback, 0)
}

