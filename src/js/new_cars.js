// заявка с карточек брендов на странице новых автомобилей: открывает правую панель
// с формой, марку подставляет из нажатой карточки
import {initCaptcha} from "@/js/captcha.js";
import {checkFormFields, constructorForm} from "@/js/global-func.js";
import {api_postEmail} from "@/js/apibase.js";

const FORM_NAME = 'newBrand'

document.addEventListener('DOMContentLoaded', () => {
    const panelContent = document.querySelector('#right_panel_content')
    if (!panelContent) return

    document.querySelectorAll('.nc-brand').forEach(card => {
        const brand = card.querySelector('b')?.textContent.trim()
        card.setAttribute('role', 'button')
        card.setAttribute('tabindex', '0')

        const openForm = () => {
            openRightPanel()
            panelContent.innerHTML = constructorForm(FORM_NAME,
                ['name*', 'phone*', 'city*', 'brand'],
                'sendBrandBid',
                'Отправить заявку',
                'Заказать <span class="red">новый бренд</span>')

            const brandInput = panelContent.querySelector(`.${FORM_NAME} [name="brand"]`)
            if (brandInput && brand) brandInput.value = brand
            initCaptcha(panelContent)
        }

        card.addEventListener('click', openForm)
        card.addEventListener('keydown', e => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                openForm()
            }
        })
    })
})

window.sendBrandBid = function (fName) {
    const form = document.querySelector(`.${fName}`)
    if (!form) return false

    const capcthadiv = form.querySelector('.capctha-div')
    const name = form.querySelector('[name="name"]')
    const phone = form.querySelector('[name="phone"]')
    const city = form.querySelector('[name="city"]')
    const brand = form.querySelector('[name="brand"]')
    const checkbox = form.querySelector('[type="checkbox"]')
    const agree = form.querySelector('[name="agree"]')
    const button = form.querySelector('button')

    if (checkFormFields([capcthadiv, name, city, phone, checkbox, agree])) return false

    const params = {
        name: name.value,
        phone: phone.value,
        city: city.value,
        agree: agree.checked,
        type: 19
    }
    if (brand && brand.value) params.brand = brand.value

    showPreloader(true, button)
    api_postEmail(params).then(res => {
        showPreloader(false, button)
        if (res && res.error) return sendMessage('Ошибка ' + res.error, 'error')
        if (res) {
            setTimeout(() => sendMessage('Ваша заявка успешно отправлена'), 500)
            form.querySelector('.formBlock').innerHTML =
                '<br>Спасибо! Ваша заявка успешно отправлена, в ближайшее время мы выйдем с Вами на связь.<br><br><br>'
        }
    })
}
