// export let global_brandsIds= [];
import {api_getExistingCarIds} from "@/js/apibase.js"

export const eventBus = {
    // Хранилище событий: { 'event_name': [callback1, callback2] }
    events: {},

    // Подписка на событие
    on(event, callback) {
        if (!this.events[event]) {
            this.events[event] = [];
        }
        this.events[event].push(callback);
    },

    // Отправка события (вызов всех подписчиков)
    emit(event, data) {
        if (this.events[event]) {
            this.events[event].forEach(callback => callback(data));
        }
    },

    // Отписка от события
    off(event, callbackToRemove) {
        if (this.events[event]) {
            this.events[event] = this.events[event].filter(
                callback => callback !== callbackToRemove
            );
        }
    }
};

export let globalValues = {
    brandsIds: [],
    modelsIds: [],
    gearboxTypes: [],
    engineTypes: [],
    driveTypes: [],
    wheelTypes: [],
    bodyTypes: [],
    bodyColors: []
}

export function clearGlobalValues() {
    globalValues = {
        brandsIds: [],
        modelsIds: [],
        gearboxTypes: [],
        engineTypes: [],
        driveTypes: [],
        wheelTypes: [],
        bodyTypes: [],
        bodyColors: []
    }
}

export function formatterShowPrice(val) {
    return parseInt(val).toLocaleString('ru-RU')
}

function transliterate(text) {
    const converter = {
        'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd', 'е': 'e', 'ё': 'yo',
        'ж': 'zh', 'з': 'z', 'и': 'i', 'й': 'y', 'к': 'k', 'л': 'l', 'м': 'm',
        'н': 'n', 'о': 'o', 'п': 'p', 'р': 'r', 'с': 's', 'т': 't', 'у': 'u',
        'ф': 'f', 'х': 'kh', 'ц': 'ts', 'ч': 'ch', 'ш': 'sh', 'щ': 'shch',
        'ъ': '', 'ы': 'y', 'ь': '', 'э': 'e', 'ю': 'yu', 'я': 'ya'
    };

    if (!text) return ''
    return text.split('').map(char => {
        // Проверяем регистр, чтобы сохранить его в латинице
        const isUpperCase = char === char.toUpperCase();
        const lowerChar = char.toLowerCase();

        if (converter[lowerChar] !== undefined) {
            const converted = converter[lowerChar];
            return isUpperCase ? converted.charAt(0).toUpperCase() + converted.slice(1) : converted;
        }

        return char; // Оставляем без изменений (например, цифры или знаки)
    }).join('');
}

function makeFrendly(el) {
    // адрес уже собран сервером по правилам БД: у новых он «...-new-vin»,
    // пересчёт из полей дал бы всем новым одинаковый «0км»
    if (el.linkId) return el.linkId
    let frendly = el.yearReleased + '-' + el.city + '-' + el.price + '-' + el.milleage + 'km'
    frendly = frendly.replaceAll(" ", "");
    return transliterate(frendly)
}

// канонический адрес карточки авто: бренд и модель — те же слаги, что у посадочных
export function carHref(el) {
    return `/cars/${brandSlug(el.brand)}/${brandSlug(el.model || '')}/${makeFrendly(el)}`
}

export function prepareCars(res) {
    let cars = []
    res && res.forEach(el => {
        if (!el) return false
        // у нового авто пробега нет — вместо «0 км» пишем «Новый»
        const mileageText = Number(el.old) === 0 ? 'Новый' : formatterShowPrice(el.milleage) + ' км'
        let info = mileageText + ', '
        if (el.engineCapacity) info += el.engineCapacity
        if (el.gearboxType) info += ' ' + el.gearboxType
        if (el.enginePower) info += ' (' + el.enginePower + '&nbsp;л.с)'
        if (el.bodyType) info += ', ' + el.bodyType
        info += ', ' + el.driveType
        if (el.engineType) info += ', ' + el.engineType

        let fromPerMonth = formatterShowPrice(parseInt(el.price / 90.12))

        cars.push({
            address: el.city + ' ' + (el.fullAddress || ''),
            id: el.id,
            name: el.brand + ' ' + el.model,
            href: `${location.origin}${carHref(el)}`,
            price: formatterShowPrice(el.price),
            fromPerMonth: fromPerMonth,
            info: info,
            images: el.images,
            yearReleased: el.yearReleased
        })
    })
    return cars
}

export function declOfNum(number, titles) {
    const cases = [2, 0, 1, 1, 1, 2];
    return titles[(number % 100 > 4 && number % 100 < 20) ? 2 : cases[(number % 10 < 5) ? number % 10 : 5]];
}

export function getUrlParam(val) {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get(val)
}

export function setPriceOrder(statePriceOrder) {
    const price_order = document.querySelector('.coin')
    if (!price_order) return

    const label = price_order.querySelector('.coin__text')
    const arrow = price_order.querySelector('.coin__arrow')
    if (!label || !arrow) return

    if (statePriceOrder === false) {
        label.textContent = 'Цена по возрастанию'
        arrow.style.display = ''
        arrow.style.transform = 'rotate(180deg)'
    } else if (statePriceOrder === true) {
        label.textContent = 'Цена по убыванию'
        arrow.style.display = ''
        arrow.style.transform = 'rotate(0deg)'
    } else {
        label.textContent = 'Сортировать по цене'
        arrow.style.display = 'none'
    }

    price_order.classList.toggle('coin--active', statePriceOrder === true || statePriceOrder === false)
    price_order.title = label.textContent
}


export const formattingPhone = function (self) {
    let val = self.value

    if (!val) return ''

    let txt = val.replace(/\D/g, ''),
        res = "";

    if (val.length < 2) return txt

    if (["7", "8", "9"].indexOf(txt[0]) > -1) {
        if (txt[0] === "9") txt = "7" + txt;
        const firstSymbols = (txt[0] === "8") ? "8" : "+7";
        res = firstSymbols + " ";
        if (txt.length > 1) res += '(' + txt.substring(1, 4);
        if (txt.length >= 5) res += ') ' + txt.substring(4, 7);
        if (txt.length >= 8) res += '-' + txt.substring(7, 9);
        if (txt.length >= 10) res += '-' + txt.substring(9, 11);
    } else {
        res = txt.substring(0, 11)
    }
    self.value = res
}
window.formattingPhone = formattingPhone

// телефон должен состоять только из цифр
export const simplePhone = function (val) {
    if (!val) return ''
    if (val.slice(0, 2) === '+7') val = val.replaceAll('+7', '8')
    return val.replaceAll(' ', '').replaceAll('+', '').replaceAll('(', '').replaceAll(')', '').replaceAll('-', '')
}

export const emailValidate = function (val) {
    const EMAIL_REGEXP = /^(([^<>()[\].,;:\s@"]+(\.[^<>()[\].,;:\s@"]+)*)|(".+"))@(([^<>()[\].,;:\s@"]+\.)+[^<>()[\].,;:\s@"]{2,})$/iu;
    const err = EMAIL_REGEXP.test(val)
    if (!err && val) return sendMessage('Ошибочный Email ', 'error')
}

export function checkFormFields(arr) {
    let exist = false
    let forAttention = false
    arr.forEach(el => {
        if (el && el.required) {
            el.style.border = !el.value ? '1px solid red' : ''
            if (!el.value) exist = true

            el.addEventListener('change', filled)

            function filled() {
                el.style.background = ''
                el.removeEventListener('change', filled)
            }
        }
        if (el && el.classList.contains('capctha-div')) {
            // токен выдаёт /api/captcha/verify, заявка без него не пройдёт
            window.__captchaToken = el.dataset.captchaToken || ''
            if (!el.classList.contains('checked')) {
                el.style.border = '1px solid red';
                exist = true
            }
        }
        if (el && el.type === 'checkbox') {
            let checked = el.checked
            el.parentNode.style.border = checked ? '' : '1px solid red';
            if (!checked) exist = true
            forAttention = exist
        }

        if (el && el.classList.contains('attent')) el.style.display = forAttention ? 'block' : 'none'
        if (el && el.name === 'email' && el.value && emailValidate(el.value)) exist = true
        if (el && el.name === 'phone' && el.value && simplePhone(el.value).length !== 11) {
            sendMessage('Телефон неправильный', 'warning')
            el.style.border = '1px solid red';
            exist = true
        }
    })

    if (exist) sendMessage('Заполните обязательные поля', 'warning')
    return exist
}

/* Работа с sub_field **/
export function initSubField() {
    let with_sub_field = document.querySelectorAll('.with_sub_field')

    with_sub_field.forEach(item => {
        let select = item.querySelector('.with_sub_field .select')
        select.querySelectorAll('.field').forEach(el => {
            el.addEventListener('click', res => newSelect(res.target.innerHTML))
        })

        function newSelect(value) {
            select.querySelectorAll('.field').forEach(el => {
                el && el.classList.contains('active') && el.classList.remove('active')
            })
            select.querySelectorAll('.field').forEach(el => {
                el && el.innerHTML === value && el.classList.add('active')
            })
            item.querySelector('input').value = value
        }

        item.addEventListener('click', () => {
            let state = select.style.display !== 'block'
            select.style.display = state ? 'block' : 'none'
        })

    })


}

/** Конструктор полей форм*/
export function constructorForm(fName, fields, methodNAme, buttonText, legenda) {
    buttonText = buttonText || 'Отправить заявку'
    legenda = legenda || `_ _ _ _ _ _ `

    let random = parseInt(Math.random() * 1000)
    let html = `<div class="wrap ${fName}"><h3>${legenda}</h3><div><div class="formBlock">`
    let titles = {
        'name': 'Имя',
        "name*": 'Ваше имя *',
        'year': 'Год выпуска',
        'year*': 'Год выпуска *',
        'city': 'Город',
        'city*': 'Город *',
        'price': 'Цена',
        'brand': 'Марка',
        'brand*': 'Марка *',
        'model': 'Модель',
        'model*': 'Модель *',
        'phone': 'Телефон',
        'phone*': 'Ваш телефон *',
        'message': 'Сообщение',
        'message*': 'Сообщение *',
        'email': 'E-mail',
        'email*': 'E-mail *',
        'osago': 'ОСАГО',
        'select': 'Выберите услугу',

    }


    fields.forEach(el => {
        let required = el.includes('*')
        let field = required ? el.slice(0, -1) : el
        if (el === 'osago') {
            html += `<div class="form__modal--group" style="position: relative">
                            <div class="form__group with_sub_field">
                                <input name="osago"  value="ОСАГО">
                                <div class="select">
                                    <div class="field">КАСКО</div>
                                    <div class="field active">ОСАГО</div>
                                </div>
                            </div>
                        </div>`
        } else if (el === 'select') {
            html += `<div class="form__modal--group">                
                <div class="form__group with_sub_field">
                    <input name="selection"  placeholder="Выберите услугу">
                    <div class="select">
                        <div class="field">Диагностика</div>
                        <div class="field ">Техническое обслуживание</div>
                        <div class="field">Ремонт двигателя</div>
                        <div class="field">Ремонт трансмиссии</div>
                        <div class="field">Ремонт подвески</div>
                        <div class="field">Ремонт рулевого управления</div>
                        <div class="field">Ремонт тормозной системы</div>
                    </div>
                </div>
            </div>`
        } else {
            html += `<div class="form__modal--group">
                <div class="form__group">
                  <input name="${field}" ${required ? 'required' : ''} autocomplete="off" placeholder="${titles[el]}" 
${field === 'phone' ? 'oninput="formattingPhone(this)"' : ''}>
                </div>
            </div>`
        }
    })

    html += `
<div class="form__modal--group">
              <div class="capctha-div"></div>
            </div>
            <button class="page__btn page__btn--current" onclick="${methodNAme}('${fName}')">
                <span> ${buttonText} </span>
            </button>
            <div class="modal__personal">
                <input type="checkbox" id="dd${random}">
                <label for="dd${random}" style="cursor: pointer">
                    Нажав кнопку «Отправить заявку» я даю согласие
                    на обработку
                    персональных <a href="/privacy-policy/" target="_blank">данных</a>
                </label>
            </div>
            <div class="modal__personal">
                <input type="checkbox" name="agree" id="dd${random + 1}">
                <label for="dd${random + 1}" style="cursor: pointer">
                    Согласие на рекламную <a href="/privacy-policy/agreement.html" target="_blank">коммуникацию</a>
                </label>
            </div>
            </div></div></div>`
    return html
}

export function carCountText(totalCount, city) {
    let field = document.querySelector('#set_filter span.filter_number')
    if (field) field.innerHTML = totalCount
        + ' ' + declOfNum(totalCount, ['предложение', 'предложения', 'предложений'])

    // выбранный город показываем перед «Найдено», чтобы было видно, по какому городу счёт
    const cityField = document.querySelector('#set_filter .filter_city')
    if (cityField) {
        const name = city && city !== 'Все' && city !== 'Россия' ? String(city).trim() : ''
        // неразрывный пробел: кнопка — flex-контейнер, обычный пробел в конце схлопнется
        cityField.textContent = name ? name + '.\u00A0' : ''
        cityField.hidden = !name
    }
}

export function cleanCarsWithoutPhoto(items) {
    if (!items.length) return false //console.error(items)

    // убираем авто без фоток
    let startLength = items.length
    let newitems = items.filter(el => el && el.images.length)
    let startLength2 = newitems.length
    if (startLength !== startLength2) console.log("%c без фоток БЫЛО / СТАЛО ", "background: orange; color: black", startLength + '/' + startLength2)

    return newitems
}

export function acceptWithoutPhoto(items) {
    // Если нет фоток, теперь подставляю временную фотку, чтобы не было проблем с версткой и не отсеивались авто
    return items && items.map(el => {
        if (el && el.images) {
            el.images = el.images.map(item => item || '/st/photo/nophoto.webp')
            if (!el.images.length) el.images = ['/st/photo/nophoto.webp']
        }
        return el
    })
}

/* какие авто из сохранённого списка ещё есть в каталоге — остальные помечаем удалёнными */
export function checkDeletedCars(cars, callback) {
    if (!cars.length) return callback(cars, cars)

    api_getExistingCarIds(cars.map(el => el.id), (existing) => {
        // каталог недоступен — не показываем ложное «снят с продажи»
        if (Array.isArray(existing)) {
            const alive = new Set(existing.map(String))
            cars.forEach(el => {
                el.deleted = !alive.has(String(el.id))
            })
        }
        callback(cars, cars)
    })
}

const RussianBrandsRus = ['ВАЗ (LADA)', 'ЗАЗ', 'УАЗ', 'ИЖ', 'Богдан', 'ГАЗ', 'Атом', 'Москвич', 'ЛуАЗ', 'ВИС', 'ЗиС']
const RussianBrandsLat = ['VAZ(LADA)', 'ZAZ', 'UAZ', 'IZH', 'Bogdan', 'GAZ', 'Atom', 'Moskvich', 'Luaz', 'VIS', 'ZiS']

export function getBrandLat(brandName) {
    let placeRusBrand = RussianBrandsRus.findIndex(el => el === brandName)
    if (placeRusBrand !== -1) brandName = RussianBrandsLat[placeRusBrand]
    return brandName
}

// slug бренда для адресов каталога: «ВАЗ (LADA)» → vaz-lada, «Mercedes-Benz» → mercedes-benz
export function brandSlug(brandName) {
    return transliterate(String(brandName || ''))
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
}

// в адресе город живёт латиницей: «Казань» → kazan; сервер вернёт кириллицу для фильтра
export function citySlug(cityName) {
    return brandSlug(cityName)
}

export function getBrandRus(brandName) {
    let placeLAtBrand = RussianBrandsLat.findIndex(el => el === brandName)
    if (placeLAtBrand !== -1) brandName = RussianBrandsRus[placeLAtBrand]
    return brandName
}

export async function fetchWithTimeout(url, options = {}, timeout = 180000) {
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), timeout);

    try {
        const response = await fetch(url, {
            ...options,
            signal: controller.signal
        });
        clearTimeout(id);
        return response;
    } catch (error) {
        clearTimeout(id);
        if (error.name === 'AbortError') {
           // sendMessage('Не удалось загрузить данные: похоже, пропала связь. Проверьте интернет и попробуйте ещё раз.', 'warning')
            throw new Error('!!! Превышено время ожидания запроса');
        }
        throw error;
    }
}