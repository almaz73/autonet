import {
    api_getBodyTypes,
    api_GetCarCount,
    api_getCities,
    api_getDriveTypes,
    api_getEngineTypes,
    api_getGearboxTypes,
    api_GetModelList,
    api_getWheelTypes,
    api_getColorList,

} from "@/js/apibase.js"
import {clearGlobalValues, getBrandRus, getUrlParam, globalValues} from '@/js/global-func.js'
import {eventBus} from '@/js/global-func.js'
import {enToRu, ruToEn, ruAsEn} from '@/js/global-constants.js'


// В зависимости от состояния фильтра загружаем кобобоксы
let extention = false
export let setExtention = function (val) {
    extention = val
    getDatas()
}

// выбранный тип авто: '' — все, 'new' — новые, 'used' — с пробегом
export function syncAutoTypeButtons(type) {
    const active = type || ''
    document.querySelectorAll('.auto-type-switch').forEach(switcher => {
        switcher.dataset.active = active
    })
    document.querySelectorAll('.auto-type-button').forEach(button => {
        button.classList.toggle('active', (button.dataset.autoType || '') === active)
    })
    // на главной у каждой вкладки свой список марок
    document.querySelectorAll('[data-brand-type]').forEach(list => {
        list.hidden = (list.dataset.brandType || '') !== active
    })
    const newCarsSections = document.querySelector('#new-cars-sections')
    if (newCarsSections) newCarsSections.hidden = active !== 'new'
}

// выбор «Все / Новые / С пробегом» запоминаем между заходами на главную и в каталог
const AUTO_TYPE_KEY = 'AUTO_TYPE'

export function readSavedAutoType() {
    const value = localStorage.getItem(AUTO_TYPE_KEY)
    return value === 'new' || value === 'used' ? value : ''
}

export function saveAutoType(type) {
    const value = type === 'new' || type === 'used' ? type : ''
    if (value) localStorage.setItem(AUTO_TYPE_KEY, value)
    else localStorage.removeItem(AUTO_TYPE_KEY)
}

// тип, под который сейчас заполняются комбобоксы: его выставляет SSR и переключатель
function currentAutoType() {
    const value = window.ssr_autoType
    return value === 'new' || value === 'used' ? value : ''
}


export const items = {}; // некоторые поля нужно запросить с обновляемой базы
let items_memory = {}

// при перезаполнении словаря сохраняем уже выбранное значение, иначе подпись комбобокса сбросится
function setItems(name, list) {
    const previous = items[name]
    list.value = previous && previous.value || ''
    items[name] = list
}
items['Марка'] = [] //
items['Марка'].value = ''; // тут будут выбранные значения
items['Модель'] = ['Не выбрана марка '] //
items['Город'] = [] //
items['Тип кузова'] = [] //
items['Цвет'] = [] //
items['Тип КПП'] = []
items['Тип двигателя'] = [] // 'Все', 'Бензиновый', 'Гибридный', 'Дизельный', 'Электро'
items['Тип привода'] = []// ['Все', 'Задний', 'Передний', 'Полный']
items['Руль'] = [] //
let selectElemCount = -1
let selectElems = null
let selectScrollPlace = 0

// items['Диски'] = ['Все', 'Отсутствуют']
// items['Производитель'] = ['Amtel', 'Bfgoodrich', 'Cordiant', 'Formula', 'Gislaved', 'Hankook', 'Kormoran', 'Kumho', 'Nokian'];
// items['Ширина профиля'] = ['Все', '155', '185', '195', '205', '215', '225'];
// items['Высота профиля'] = ['Все', '45', '55', '60', '65', '70']
// items['Диаметр'] = ['Все', '13', '14', '15', '16', '17']
// items['Сезон'] = ['Все', 'Зима Шип', 'Лето']

///////////////////////////

function fillFields(onlyModels) {
    let combs = document.querySelectorAll('.comb');
    let isMobile = document.body.clientWidth < 500;
    combs.forEach(comb => {
        if (onlyModels && comb.dataset.placeholder !== 'Модель') return false
        let comb_name = comb.dataset.placeholder
        let the_Items = items[comb_name];
        if (the_Items) {
            let items_list = createFiledsForList(the_Items, comb_name)
            comb.innerHTML = `<div class='big-combo' tabindex='1' title="${the_Items.value || comb_name}">
    <span class='big-comb__selected'>
      <span class='big-comb__placeholder'>${the_Items.value || comb_name}</span>
      <input class='big-comb__input' type="text" ${isMobile ? 'inputmode="none"' : ''}>
    </span>
    <img src='/st/svg/arrow-down.svg' alt='arrow' loading='lazy' width='10' height='18'>            
    <div class='big_comb__items' onclick='big_comb_select(event)'>
        ${items_list.join('')}
    </div>
</div>`
        }

        let bigCombo = comb.querySelector('.big-combo')
        let bigCombItems = comb.querySelector('.big_comb__items')
        let bigCombInput = comb.querySelector('.big-comb__input')
        let bigCombPlaceholder = comb.querySelector('.big-comb__placeholder')
        let comb_field_img = comb.querySelector('.big-combo img')
        bigCombo && bigCombo.addEventListener('focus', () => {
            bigCombItems.style.visibility = 'visible'
            bigCombInput.style.display = 'inline'
            if (bigCombPlaceholder) bigCombPlaceholder.style.display = 'none'
            comb_field_img.style.rotate = '180deg'
            bigCombInput.focus()
            bigCombInput.select()
            selectElemCount = -1
            selectElems = bigCombItems.querySelectorAll('[data-parent="' + comb_name + '"]')
        })

        if (bigCombInput) {
            bigCombInput.addEventListener('blur', () => blur())
            bigCombInput.addEventListener('click', () => blur())
            bigCombInput.addEventListener('keydown', (e) => {
                if (e.key === 'Escape') blur()
                if (e.key === 'ArrowDown') selectChoiseWithArrows(1)
                if (e.key === 'ArrowUp') selectChoiseWithArrows(-1)
                if (e.key === 'Enter') {
                    if (selectElems[selectElemCount]) selectElems[selectElemCount].click()
                }
            })
            bigCombInput.addEventListener('input', val => {
                let tx = val.target.value
                if (!items_memory['Марка']) items_memory = JSON.parse(JSON.stringify(items))
                items[comb_name] = findWithAnyFont(val.target.value)
                if (tx) bigCombItems.innerHTML = createFiledsForList(items[comb_name], comb_name).join('')
                else bigCombItems.innerHTML = createFiledsForList(items_memory[comb_name], comb_name).join('')
                selectElemCount = -1
                selectScrollPlace = 0
                selectElems = bigCombItems.querySelectorAll('[data-parent="' + comb_name + '"]')
            })
        }

        function selectChoiseWithArrows(val) {
            selectElemCount += val
            if (selectElemCount < 0) selectElemCount = 0
            if (selectElemCount > selectElems.length - 1) selectElemCount = selectElems.length - 1

            if (selectElemCount - selectScrollPlace / 38 < 6 && selectElemCount - selectScrollPlace / 38 > 1) {
            } else if (selectElemCount > 5 && val > 0) selectScrollPlace = selectElemCount * 38 - 200
            else if (val < 0) selectScrollPlace = selectElemCount * 38

            bigCombItems.scrollTo(0, selectScrollPlace)
            selectElems.forEach(el => el.classList.remove('selectedSel'))
            selectElems[selectElemCount].classList.add('selectedSel')
        }

        function findWithAnyFont(value) {
            let enQuery = ''
            let ruQuery = ''
            let ruAs = ''
            for (const char of value.toLowerCase()) {
                enQuery += ruToEn[char] || char;
                ruQuery += enToRu[char] || char;
                ruAs += ruAsEn[char] || char;
            }
            let ruTxt = items_memory[comb_name].filter(el => el.toLowerCase().includes(enQuery)) || []
            let enTxt = items_memory[comb_name].filter(el => el.toLowerCase().includes(ruQuery))
            let asTxt = items_memory[comb_name].filter(el => el.toLowerCase().includes(ruAs))
            let arr = [...ruTxt, ...enTxt]
            if (asTxt.length) asTxt.forEach(el => !arr.includes(el) && arr.push(el))
            return arr
        }

        function blur() {
            if (bigCombItems) bigCombItems.style.visibility = 'hidden'
            if (bigCombInput) bigCombInput.style.display = 'none'
            if (comb_field_img) comb_field_img.style.rotate = '0deg'
            if (bigCombPlaceholder) bigCombPlaceholder.style.display = ''
            setTimeout(()=> bigCombItems.scrollTo(0, 0), 200)
        }

        if (bigCombPlaceholder && ![
            'Марка',
            'Тип кузова',
            'Тип КПП',
            'Тип двигателя',
            'Тип привода',
            'Руль',
            'Модель',
            'Город',
            'Цвет',
            'Производитель',
            'Ширина профиля',
            'Высота профиля',
            'Диаметр',
            'Сезон',
            'Диски',
        ].includes(bigCombPlaceholder.innerText)) {
            bigCombPlaceholder.classList.add('bold')
        }
    })
    eventBus.emit('dataUpdated', {});
}

function createFiledsForList(list, comb_name) {
    return list && list.map(item => '<div data-parent="' + comb_name + '">' + item + '</div>')
}

// после фильтрации через findWithAnyFont items[combName] перезаписан усечённым массивом — восстанавливаем полный
export function restoreFullList(combName, listElem) {
    let full = items_memory[combName]
    if (!full) return
    if (items[combName] && items[combName].value) full.value = items[combName].value
    items[combName] = full
    if (listElem) listElem.innerHTML = createFiledsForList(items[combName], combName).join('')
}

///////////////////////////

export function getModelList(brandName) {
    const autoType = currentAutoType()
    let brand = globalValues.brandsIds.find(el => el.name.toUpperCase() === getBrandRus(brandName).toUpperCase())
    if (!brand) {
        items['Модель'] = ['Неизвестный бренд']
        return
    }

    api_GetModelList(brand.name, brand.brandId, autoType, res => {
        setItems('Модель', res.map(el => el.name))
        items_memory = {}
        globalValues.modelsIds.push(...res)

        if (window.globalCurrentModel_Id) {
            let brandName = globalValues.modelsIds.find(el => el.id == window.globalCurrentModel_Id)
            if (brandName) setTimeout(() => {
                document.querySelector('[title="Модель"] .big-comb__placeholder').innerText = brandName.name
                document.querySelector('#vitrina_name').innerText+=' '+ brandName.name
            })
        }

        fillFields('onlyModel')
    })
}


// счётчик запросов: быстрое переключение типа не должно оставить списки от прошлого среза
let dataRequestId = 0

function getDatas(silent) {
    const requestId = ++dataRequestId
    const autoType = currentAutoType()
    const countKey = autoType === 'new' ? 'newCount' : autoType === 'used' ? 'usedCount' : 'count'
    if (!silent) showPreloader(true)
    clearGlobalValues()
    items_memory = {}

    Promise.all([
        new Promise(resolve => {
            api_GetCarCount(res => {
                if (!res.length) return resolve()

                // вкладкам главной нужны все марки с их счётчиками,
                // а в комбобоксе — только марки, где есть авто выбранного типа
                globalValues.brandsIds.push(...res.filter(el => Number(el.count) > 0))
                setItems('Марка', res
                    .filter(el => (Number(el[countKey]) || 0) > 0)
                    .map(el => el.name))

                let brand = getUrlParam('brand') || window.ssr_brandSearch || items['Марка'].value || ''
                if (!brand) {
                    // /cars[/N]/<brand>[/<model>[/<city>]] — бренд первый нечисловой сегмент
                    const segs = location.pathname.split('/').slice(2).filter(part => part && !/^\d+$/.test(part))
                    brand = segs[0] && segs[0] !== 'used' && segs[0] !== 'new' ? getBrandRus(segs[0]) : ''
                }
                if (brand) getModelList(brand)

                resolve()
            })
        }),
        new Promise(resolve => {
            api_getCities(autoType, res => {
                if (!res.length) return resolve()
                if (!res.includes('Все')) res.unshift('Все')
                setItems('Город', res)
                resolve()
            })
        }), extention && new Promise(resolve => {
            api_getGearboxTypes(autoType, res => {
                setItems('Тип КПП', res.map(el => el.title))
                globalValues.gearboxTypes.push(...res)
                resolve()
            })
        }), extention && new Promise(resolve => {
            api_getEngineTypes(autoType, res => {
                setItems('Тип двигателя', res.map(el => el.title))
                globalValues.engineTypes.push(...res)
                resolve()
            })
        }), extention && new Promise(resolve => {
            api_getDriveTypes(autoType, res => {
                setItems('Тип привода', res.map(el => el.title))
                globalValues.driveTypes.push(...res)
                resolve()
            })
        }), extention && new Promise(resolve => {
            api_getWheelTypes(autoType, res => {
                setItems('Руль', res.map(el => el.title))
                globalValues.wheelTypes.push(...res)
                resolve()
            })
        }), extention && new Promise(resolve => {
            api_getBodyTypes(autoType, res => {
                setItems('Тип кузова', res.map(el => el.title))
                globalValues.bodyTypes.push(...res)
                resolve()
            })
        }), extention && new Promise(resolve => {
            api_getColorList(autoType, res => {
                setItems('Цвет', res.map(el => el.title))
                globalValues.bodyColors.push(...res)
                resolve()
            })
        }),


    ]).then(() => {
        if (requestId !== dataRequestId) return // ответ устарел: тип уже переключили
        fillFields() // вот это должно сработать в конце
        if (!silent) showPreloader(false)
    }).catch(error => {
        console.error('Произошла ошибка:', error);
    });
}

// переключили «Все / Новые / С пробегом» — перечитываем словари комбобоксов
export function refreshCombos() {
    getDatas(true)
}
