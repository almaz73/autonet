import {initCaptcha} from "@/js/captcha.js";
import {checkFormFields, constructorForm} from "@/js/global-func.js";
import {api_postEmail} from "@/js/apibase.js";


// фоновые картинки блоков ниже первого экрана ставим при подходе к области просмотра
function initLazyBackgrounds() {
    const nodes = document.querySelectorAll('[data-bg]')
    if (!nodes.length) return

    const apply = (el) => {
        el.style.backgroundImage = `url(${el.dataset.bg})`
        el.removeAttribute('data-bg')
    }

    if (!('IntersectionObserver' in window)) {
        nodes.forEach(apply)
        return
    }

    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return
            apply(entry.target)
            observer.unobserve(entry.target)
        })
    }, {rootMargin: '0px'})

    nodes.forEach((el) => observer.observe(el))
}

document.addEventListener('DOMContentLoaded', () => {
    initLazyBackgrounds()

    let stateForrm1 = document.querySelector('.formBlock.v1')
    let stateForrm2 = document.querySelector('.formBlock.v2')
    stateForrm1.innerHTML = constructorForm('st1',
        ['name*', 'phone*', 'city*'],
        'sendBid',
        'Перезвоните мне',
        'Оставьте заявку на <span class="red">техосмотр</span> автомобиля'
    )
    stateForrm2.innerHTML = constructorForm('st2',
        ['name*', 'phone*', 'city*'],
        'sendBid',
        'Перезвоните мне',
        'Оставьте заявку на <span class="red">техосмотр</span> автомобиля'
    )

    initCaptcha()
})


window.sendBid = function (fName) {
    const capcthadiv = document.querySelector(`.${fName} .capctha-div`)
    const name = document.querySelector(`.${fName} [name="name"]`)
    const phone = document.querySelector(`.${fName} [name="phone"]`)
    const city = document.querySelector(`.${fName} [name="city"]`)
    const checkbox = document.querySelector(`.${fName} [type="checkbox"]`)
    const agree = document.querySelector(`.${fName} [name="agree"]`)
    const button = document.querySelector(`.${fName} button`)

    if (checkFormFields([capcthadiv, name, city, phone, checkbox, agree])) return false

    const params = {
        // form: '/services/tehnicheskiy-osmotr/',
        // description: 'Техосмотр. ',
        type: 4,
        name: name.value,
        phone: phone.value,
        city: city.value,
        agree: agree.checked
    }
    showPreloader(true, button)
    api_postEmail(params).then(res => {
        showPreloader(false, button)
        if (res.error) return sendMessage('Ошибка '+res.error, 'error')
        if (res) {
            setTimeout(() => sendMessage('Ваша заявка успешно отправлена'), 500);
            document.querySelector(`.${fName} .formBlock`).innerHTML =
                '<br>Спасибо! Ваша заявка успешно отправлена, в ближайшее время мы выйдем с Вами на связь.<br><br><br>'
        }
    })
}

