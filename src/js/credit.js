import {declOfNum, formatterShowPrice, checkFormFields} from '@/js/global-func.js'
import {api_postEmail} from "@/js/apibase.js";


const slider0 = document.querySelector('.slider__ui.slider0');
const sliderRange0 = document.querySelector('.slider__ui.slider0 .slider__ui-range');
const sliderHandle0 = document.querySelector('.slider__ui.slider0 .slider__ui-handle');
/** slide1 **/
const slider1 = document.querySelector('.slider__ui.slider1');
const sliderRange1 = document.querySelector('.slider__ui.slider1 .slider__ui-range');
const sliderHandle1 = document.querySelector('.slider__ui.slider1 .slider__ui-handle');
/** slide2 **/
const slider2 = document.querySelector('.slider__ui.slider2');
const sliderRange2 = document.querySelector('.slider__ui.slider2 .slider__ui-range');
const sliderHandle2 = document.querySelector('.slider__ui.slider2 .slider__ui-handle');
/** fields **/
const field0 = document.querySelector('#field0')
const field1 = document.querySelector('#field1')
const field2 = document.querySelector('#field2')
const field3 = document.querySelector('#field3')
const field4 = document.querySelector('#field4')

const bid_for_car = document.querySelector('.bid')

function setSliderCenter(slider, sliderRange, sliderHandle, center) {
    if (!slider || !sliderRange || !sliderHandle) return 0
    const width = slider.clientWidth
    const clamped = Math.min(width, Math.max(0, center))
    sliderRange.style.width = clamped + 'px'
    sliderHandle.style.left = (clamped - sliderHandle.offsetWidth / 2) + 'px'
    return clamped
}

function setSliderRatio(slider, sliderRange, sliderHandle, ratio) {
    if (!slider || !sliderRange || !sliderHandle) return
    const width = slider.clientWidth
    setSliderCenter(slider, sliderRange, sliderHandle, width * Math.min(1, Math.max(0, ratio)))
}

// одну функцию для оживления дважды используем
slider_mover(slider0, sliderRange0, sliderHandle0, 'zero')
slider_mover(slider1, sliderRange1, sliderHandle1, 'first')
slider_mover(slider2, sliderRange2, sliderHandle2, 'second')

function slider_mover(slider, sliderRange, sliderHandle, type) {
    if (!slider || !sliderRange || !sliderHandle) return false

    let activePointer = null
    let grabOffset = 0
    let trackLeft = 0
    let trackWidth = 0
    let animationTimer = null

    function stopAnimation() {
        clearTimeout(animationTimer)
        slider.classList.remove('slider__ui--animated')
    }

    function renderSlider(center) {
        setSliderCenter(slider, sliderRange, sliderHandle, center)
        if (!trackWidth) return

        const ratio = center / trackWidth
        if (type === 'zero') {
            changeStart(ratio)
        } else if (type === 'second') {
            const nextYear = Math.min(5, Math.max(1, Math.round(ratio * 4) + 1))
            if (nextYear !== year) changeYear(nextYear)
        } else {
            changePrice(ratio)
        }
    }

    function applyPointer(clientX) {
        renderSlider(clientX - trackLeft + grabOffset)
    }

    function onPointerDown(e) {
        if (e.pointerType === 'mouse' && e.button !== 0) return

        stopAnimation()
        const rect = slider.getBoundingClientRect()
        trackLeft = rect.left + slider.clientLeft
        trackWidth = slider.clientWidth
        if (!trackWidth) return

        const pointerX = e.clientX - trackLeft
        const onHandle = e.target === sliderHandle || sliderHandle.contains(e.target)
        if (onHandle) {
            const handleRect = sliderHandle.getBoundingClientRect()
            const handleCenter = handleRect.left + handleRect.width / 2 - trackLeft
            grabOffset = pointerX - handleCenter
        } else {
            grabOffset = 0
        }

        activePointer = e.pointerId
        slider.classList.add('slider__ui--dragging')
        if (slider.setPointerCapture) slider.setPointerCapture(e.pointerId)

        if (!onHandle) {
            const center = Math.min(trackWidth, Math.max(0, pointerX))
            renderSlider(center)
        }
        e.preventDefault()
    }

    function onPointerMove(e) {
        if (e.pointerId !== activePointer) return
        applyPointer(e.clientX)
    }

    function onPointerEnd(e) {
        if (e.pointerId !== activePointer) return
        activePointer = null
        slider.classList.remove('slider__ui--dragging')
        if (slider.releasePointerCapture) slider.releasePointerCapture(e.pointerId)

        if (type === 'second') {
            slider.classList.add('slider__ui--animated')
            const yearIndex = Math.min(5, Math.max(1, year)) - 1
            setSliderCenter(slider, sliderRange, sliderHandle, trackWidth * yearIndex / 4)
            animationTimer = setTimeout(() => slider.classList.remove('slider__ui--animated'), 220)
        }
    }

    slider.addEventListener('pointerdown', onPointerDown)
    slider.addEventListener('pointermove', onPointerMove)
    slider.addEventListener('pointerup', onPointerEnd)
    slider.addEventListener('pointercancel', onPointerEnd)
}

let price = 2000000
let year = 5
let credit = 0
let forMonth = 0
if (field0) {
    field0.innerHTML = formatterShowPrice(price) + ' ₽'
    setSliderRatio(slider0, sliderRange0, sliderHandle0, 1)
    calculator(2000000)
}

function renderMonthlyPayment(value) {
    field3.innerHTML = 'от ' + formatterShowPrice(value) + ' <span class="cred-unit">₽/мес</span>'
}

export function calculator(val) {
    price = parseInt(val)
    credit = price / 2
    field1.innerHTML = formatterShowPrice(price / 2) + ' ₽'
    field2.innerHTML = formatterShowPrice(credit) + ' ₽'
    forMonth = credit / 60 * 1.149
    renderMonthlyPayment(forMonth)
    if (price) setSliderRatio(slider1, sliderRange1, sliderHandle1, (credit / price - 0.1) / 0.9)
}


function changePrice(val) {
    credit = (price / 10) + (price - price / 10) * val
    field2.innerHTML = formatterShowPrice(credit) + ' ₽'
    field1.innerHTML = formatterShowPrice(price - credit) + ' ₽'

    changeYear()
}

function changeStart(val) {
    credit = (price / 10) + (price - price / 10) * val
    field0.innerHTML = formatterShowPrice(credit) + ' ₽'
    changePrice(val)
}

function changeYear(val) {
    if (!val) val = year
    field4.innerHTML = val + declOfNum(val, [' год', ' года', ' лет'])
    if (val === 1) renderMonthlyPayment(credit / 12 * 1.03056)
    if (val === 2) renderMonthlyPayment(credit / 24 * 1.05936)
    if (val === 3) renderMonthlyPayment(credit / 36 * 1.089)
    if (val === 4) renderMonthlyPayment(credit / 48 * 1.1184)
    if (val === 5) renderMonthlyPayment(credit / 60 * 1.149)
    year = val
}


bid_for_car && bid_for_car.addEventListener('click', () => {
    const input_name = document.querySelector('.main_cred-col.name input')
    const input_tel = document.querySelector('.main_cred-col.tel input')
    const captcha = document.querySelector('.capctha-div.n3')
    const button = document.querySelector('.main_cred-col button')
    const checkbox = document.getElementById('n3')
    const agree = document.querySelector(`[name="agree"]`)
    const attent = document.querySelector('.attent.n3')

    if (checkFormFields([input_name, input_tel, captcha, checkbox, attent, agree])) return false

    const params = {
        type: 6,
        price: formatterShowPrice(price) + ' ₽',
        credit: field2.innerHTML,
        forMonth: field3.textContent,
        payment: field1.innerHTML,
        yearCred: field4.innerHTML,
        fio: input_name.value,
        phone: input_tel.value,
        agree: agree.checked,
        link: location.href,
        autoAdress: document.querySelector('.address') && document.querySelector('.address').innerHTML
    }
    showPreloader(true, button)
    api_postEmail(params).then(res => {
        showPreloader(false, button)
        if (res.error) return sendMessage('Ошибка '+res.error, 'error')
        if (res) {
            setTimeout(() => sendMessage('Ваша заявка успешно отправлена'), 500);
            document.querySelector(`.fileds`).innerHTML =
                '<br>Спасибо! Ваша заявка успешно отправлена, в ближайшее время мы выйдем с Вами на связь.<br><br><br>'
            clearFields()
        }
    })

    function clearFields() {
        input_name.value = ''
        input_tel.value = ''
    }

})

