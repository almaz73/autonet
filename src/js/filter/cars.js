import {getUrlParam} from "@/js/global-func.js";
import {api_getYearGap} from "@/js/apibase.js";
import {isMobileFilter} from "@/js/filter/mobile-filter.js";
import "@/js/new_cars.js";

const whiteFilter = `<div class="filter-auto-type" id="filter_auto_type">
    <div class="auto-type-switch" data-active="">
        <span class="auto-type-switch__thumb"></span>
        <button type="button" class="auto-type-button active" data-auto-type="">Все</button>
        <button type="button" class="auto-type-button" data-auto-type="new">Новые</button>
        <button type="button" class="auto-type-button" data-auto-type="used">С пробегом</button>
    </div>
</div>

<div  class="filter-white">
<div class="filter-white-back filter-fields">
        <div class="frame-filter__item">
            <span class='comb' data-placeholder='Город' />
        </div>
        <div class="frame-filter__item">
            <span class='comb' data-placeholder='Марка' />
        </div>
        <div class="frame-filter__item">
            <span class='comb' data-placeholder='Модель' />
        </div>
        <div style="flex-grow: 1">
            <div class="big-combo control-flex" onmousedown="onCard(this)">
                <span style="width: 60px">Год от:</span>
                <input class="big-comb__input" style="width: 80px" 
                 oninput="input_on('yearReleasedFrom', this.value)"  
                 onchange="input_chamged('yearReleasedFrom', this.value)">
            </div>
        </div> 

        <div class="no_advanced">
            <div class="big-combo control-flex" onmousedown="onCard(this)">
                <span style="width: 60px">Год до:</span>
                <input class="big-comb__input" style="width: 80px" 
                  oninput="input_on('yearReleasedTo', this.value)"  
                  onchange="input_chamged('yearReleasedTo', this.value)" onclick="this.select()">
            </div>
        </div>
        
        <div class="frame-filter__item no_advanced">
            <span class='comb' data-placeholder='Цвет' />
        </div> 

        <div class="no_advanced">
            <div class="big-combo control-flex">
                <span style="width: 80px">Цена от: </span>
                 <input class="big-comb__input" style="width: 80px" 
                oninput="input_on('priceFrom', this.value)"  
                onchange="input_chamged('priceFrom', this.value)" onclick="this.select()">                
            </div>
        </div>

        
            <div class="big-combo control-flex">
                <span style="width: 80px">Цена до: </span>
                 <input class="big-comb__input" style="width: 80px" 
                  oninput="input_on('priceTo', this.value)" 
                onchange="input_chamged('priceTo', this.value)" onclick="this.select()">                
            </div>
        

        <div class="no_advanced">
            <div class="big-combo control-flex">
                <span>Пробег от:</span>
                 <input class="big-comb__input" style="width: 78px" 
                   oninput="input_on('milleageFrom', this.value)"  
                   onchange="input_chamged('milleageFrom', this.value)" onclick="this.select()">      
            </div>
        </div>
        
        <div class="no_advanced">
            <div class="big-combo control-flex">
                <span style="width: 90px">Пробег до:&nbsp;</span>
                 <input class="big-comb__input" style="width: 70px" 
                  oninput="input_on('milleageTo', this.value)"  
                  onchange="input_chamged('milleageTo', this.value)" onclick="this.select()">                    
            </div>
        </div>

        <div class="frame-filter__item no_advanced">
            <span class='comb' data-placeholder='Тип кузова'/>
        </div>



        <div class="frame-filter__item no_advanced">
            <span class='comb' data-placeholder='Тип КПП'/>
        </div>

        <div class="frame-filter__item no_advanced">
            <span class='comb' data-placeholder='Тип двигателя'/>
        </div>

        <div class="no_advanced">
           <div class="big-combo control-flex">
            <span style="width: 165px">Объем двигателя до:&nbsp;</span>
             <input class="big-comb__input" style="width: 70px" 
              oninput="input_on('engineCapacity', this.value)"  
              onchange="input_chamged('engineCapacity', this.value)" onclick="this.select()">      
          </div>
        </div>

<!--        <div class="no_advanced">-->
<!--            <div class="big-combo control-flex">-->
<!--                <span style="width: 187px">Мощность двигателя до: </span>-->
<!--                <input class="big-comb__input" style="width: 60px" value="" onclick="this.select()">-->
<!--            </div>-->
<!--        </div>-->

        <div class="frame-filter__item no_advanced">
            <span class='comb' data-placeholder='Тип привода'/>
        </div>

        <div class="frame-filter__item no_advanced">
            <span class='comb' data-placeholder='Руль'/>
        </div>
    </div>

    <div class="frame-filter__controls">
        <button class="frame-filter__controls-advanced">
            <span class="frame-filter__controls-advanced-icon"></span>
            <span class="frame-filter__controls-advanced-text">Расширенный фильтр</span>
        </button>

        <a href="javascript:void(0)" onclick="clearFilter()" class="frame-filter__controls-reset">Сбросить</a>

        <button class="frame-filter__submit" id="set_filter" onclick="goToCars()">
            <span class="filter_city" hidden></span>Найдено&nbsp;<span class="filter_number"></span>
        </button>
    </div>
</div>

<div  class="date-list" id="list1"></div>
<div  class="date-list" id="list2"></div>

<div id="deleter" title="Очистить">x</div>`
const carVitrina = `<div class="car_vitrina">
        <h1 id="vitrina_name">Автомобили</h1>

        <span class="view_buttons">
            <span class='type_views'>
                <div class='dot8'>
                    <img src='/st/svg/dot8.svg' alt="">
                </div>
                <div class='dot4'>
                    <img src='/st/svg/dot4.svg' alt="">
                </div>
                <div class='dot1'>
                    <img src='/st/svg/dot1.svg' alt="">
                </div>
            </span>

            <span class='coin' title="Сортировать по цене">
                <span><span class='coin__text'>Сортировать по цене</span> <img class='coin__arrow'
                 src="/st/svg/arrow-down.svg" alt="" loading="lazy" width='10' style="display: none"></span>
            </span>
        </span>
    </div><cards class='cards dot4' data-col='dot4'></cards>`


let brandName = getUrlParam('brand');
const hasId = getUrlParam('id');

// На SSR-странице фильтр и витрина уже отрисованы сервером — не пересоздаём их,
// иначе происходит layout shift. В dev-режиме разметки нет, тогда вставляем шаблон.
if (!hasId && !document.querySelector('#filter_cars .filter-white-back')) {
    document.querySelector('#filter_cars').innerHTML = whiteFilter
}
if (!hasId && !document.querySelector('#car-vitrina .car_vitrina')) {
    document.querySelector('#car-vitrina').innerHTML = carVitrina
}

if (brandName && !hasId) {
    if (brandName.includes('/')) brandName = brandName.split('/')[0]
    if (brandName) document.querySelector('#path').innerHTML = brandName.toUpperCase()
    // document.querySelector('#vitrina_name').innerHTML = brandName.toUpperCase() + ' с пробегом — выбрать и купить в Автосеть.рф'
}

if (hasId) {
    // document.querySelector('#alone').innerHTML = alone


}

let deleter = document.querySelector('#deleter')
let currentInput = null
let currentComb = null
let yearGap = []
api_getYearGap(res => yearGap = res)

let datelist1 = document.querySelector('#list1')
let datelist2 = document.querySelector('#list2')

window.addEventListener("click", () => {
    if (datelist1) datelist1.style.left = '-1000px'
    if (datelist2) datelist2.style.left = '-1000px'
})

window.onCard = function (val) {
    if (isMobileFilter()) return
    let inp = val.querySelector('input')
    let xy = val.getBoundingClientRect()

    currentInput = null
    currentComb = null
    if (inp) {
        let value = val.querySelector('input').value
        if (value) {
            currentInput = inp.onchange && inp.onchange.toString().slice(42, -16)
            deleter.style.left = xy.x + 'px'
            deleter.style.top = (xy.y + window.scrollY) + 'px'
        }
    }
    let select = val.querySelector('.big-comb__selected')

    if (select && select.querySelector('span').classList.contains('bold')) {
        deleter.style.left = xy.x + 'px'
        deleter.style.top = (xy.y + window.scrollY) + 'px'
        currentComb = select.parentElement
    }


    // Если поля годов, показываем панели
    if (val.querySelector('span') &&
        val.querySelector('span').innerHTML &&
        ['Год от:'].includes(val.querySelector('span').innerHTML)) {
        if (!datelist1.innerHTML) {
            for (let i = +yearGap.from; i <= +yearGap.to; i++) {
                datelist1.innerHTML += `<a>${i}</a>`
            }
            let yearsList = datelist1.querySelectorAll('a')
            yearsList.forEach(el => {
                el.addEventListener('click', val => {
                    inp.value = val.target.innerText
                    input_chamged('yearReleasedFrom', val.target.innerText)
                })
            })
        }
        setTimeout(() => {
            datelist1.style.left = xy.x + 'px'
            datelist1.style.top = (45 + xy.y + window.scrollY) + 'px'
        }, 100)

    } else if (val.querySelector('span') &&
        val.querySelector('span').innerHTML &&
        ['Год до:'].includes(val.querySelector('span').innerHTML)) {
        if (!datelist2.innerHTML) {
            for (let i = +yearGap.from; i <= +yearGap.to; i++) {
                datelist2.innerHTML += `<a>${i}</a>`
            }
            let yearsList = datelist2.querySelectorAll('a')
            yearsList.forEach(el => {
                el.addEventListener('click', val => {
                    inp.value = val.target.innerText
                    input_chamged('yearReleasedTo', val.target.innerText)
                    datelist2.style.left = '-1000px'
                })
            })
        }
        setTimeout(() => {
            datelist2.style.left = xy.x + 'px'
            datelist2.style.top = (45 + xy.y + window.scrollY) + 'px'
        }, 100)
    }
    if (val.querySelector('input')) val.querySelector('input').focus()

}
document.querySelector('#deleter').addEventListener('click', () => {
    if (currentInput) {
        input_chamged(currentInput, '')
        cleanImpField(currentInput)
    }
    if (currentComb) {
        currentComb.querySelector('.big-comb__placeholder').innerText = ''
        if (currentComb.title === 'Марка') {
            document.querySelector('[data-placeholder="Модель"] .big-comb__placeholder').innerText = ''
        }
        cleanCombField(currentComb.title)
    }
})

function cleanImpField(name) {
    let inp = document.querySelector(`[onchange="input_chamged('${name}', this.value)"]`)
    if (inp) inp.value = ''
    let comb = document.querySelector(`[data-placeholder="${name}"]`)
    if (comb) comb.querySelector('.big-comb__placeholder').innerText = ''
}

function cleanCombField(name) {
    let parts = location.search.split('&')
    if (name === 'Марка') {
        parts[getPartByName(parts, 'brand=')] = '?'
        // parts[getPartByName(parts, 'brandId=')] = ''
        parts[getPartByName(parts, 'model=')] = ''
        parts[getPartByName(parts, 'modelId=')] = ''
    }
    if (name === 'Модель') {
        parts[getPartByName(parts, 'model=')] = ''
        parts[getPartByName(parts, 'modelId=')] = ''
    }
    if (name === 'Тип двигателя') parts[getPartByName(parts, 'engineType=')] = ''
    if (name === 'Город') parts[getPartByName(parts, 'city=')] = ''
    if (name === 'Тип КПП') parts[getPartByName(parts, 'gearboxType=')] = ''
    if (name === 'Тип привода') parts[getPartByName(parts, 'driveType=')] = ''
    if (name === 'Руль') parts[getPartByName(parts, 'wheelType=')] = ''
    if (name === 'Тип кузова') parts[getPartByName(parts, 'bodyType=')] = ''
    if (name === 'Цвет') {
        parts[getPartByName(parts, 'color=')] = ''
        parts[getPartByName(parts, 'colorId=')] = ''
    }

    location.href = location.origin + '/cars/' + parts.join('&')
}

function getPartByName(parts, name) {
    return parts.findIndex(el => el.includes(name))
}

