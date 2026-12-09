/* случайно вытаскивает 4 банера для раздела промо-акции */

import {api_get_activeBanners} from "@/js/apibase.js";
import {initSwipper, updateSwipper} from "@/js/swiper-starter.js";

let links = ''
let promos = []

function set4rondomBaner() {
    for (let i = 0; i < 4; i++) {
        const num = Math.floor(Math.random() * promos.length);
        const el = promos[num];
        links += (el)
        promos.splice(num, 1);
    }

    let div = document.querySelector('.promo-photos')
    if (div) div.innerHTML = links
}

function showBigBannerval(el) {
    if (!el) return false
    let conditions = `<div class="inscription" style="${el.styles || ''}"></div>`
    let bigBanner = `${conditions}<a href='/promo/${el.code}'>
            <img src='/pub_promo/${el.id + '_h_m'}.webp?v=1' alt='${el.name}' class='big'>
            <img src='/pub_promo/${el.id + '_v_b'}.webp?v=1' alt='${el.name}' class='small'>
        </a>`
    if (document.querySelector('.container.promo-banner')) {
        document.querySelector('.container.promo-banner').innerHTML = bigBanner
    }
}

let littleBanners = ` <section class="swiper mySwiper buy_swiper" style="z-index: 1">
    <div class="swiper-wrapper">`
let littleBannersReady = false
let isAllBanners = isNaN(parseInt(location.pathname.split('/promo/')[1]))

// ориентацию баннера задаёт вид сетки (.dot8 — вертикальный, .dot4/.dot1 — горизонтальный),
// а не ширина экрана, поэтому рисуем один <img> и меняем src при смене вида
const isDot8View = () => !!document.querySelector('cards.dot8')


api_get_activeBanners(res => {
    let listPromo = []
    let count = 0
    const dot8View = isDot8View()


    if (res && isAllBanners) {
        showBigBannerval(res.splice(0, 1)[0])
    }
    res.forEach((el, ind) => {
        let orientattion = '' // ver/hor

        count++
        if (count < 5) orientattion = 'ver'
        if (count === 5 || count === 6) orientattion = 'hor'
        if (count > 5) count = 0
        if (orientattion === 'ver') {
            listPromo += `<a class="pr-ban-ver" href='/promo/${el.code}' class='ver'><img style="max-width: 275px;"
src='/pub_promo/${el.id + '_v_l'}.webp' loading='lazy' alt='${el.name}'></a>`
        } else {
            listPromo += `<a class="pr-ban-ver" href='/promo/${el.code}' class='hor'><img src='/pub_promo/${el.id + '_h_l'}.webp' 
loading='lazy' alt='${el.name}'></a>`
        }
        promos.push(`<a href='/promo/${el.code}' class='ver'> <img style="max-width: 275px;"
src='/pub_promo/${el.id + '_v_l'}.webp' loading='lazy' alt='${el.name}'></a>`)
        // один <img> на слайд: второй вариант запрашивается только при смене вида
        littleBanners += ` <div class="swiper-slide">
            <a href='/promo/${el.code}' style="position: relative"> 
            
            <img class="buy_banner" src="/pub_promo/${el.id + (dot8View ? '_v_l' : '_h_l')}.webp"
                 data-src-dot8="/pub_promo/${el.id + '_v_l'}.webp"
                 data-src-dot4="/pub_promo/${el.id + '_h_l'}.webp"
                 loading="lazy" decoding="async" alt="${el.name}">
            </a>
        </div>`
    })

    littleBanners += `</div>
    <div class="swiper-button-next"></div>
    <div class="swiper-button-prev"></div>
    <div class="swiper-pagination"></div>
</section>`

    if (isAllBanners && document.querySelector('.container.promo-photos')) {
        document.querySelector('.container.promo-photos').innerHTML = listPromo
    } else {
        set4rondomBaner()
    }

    littleBannersReady = true
    // на /cars разметка уже отрисована сервером: <swiper_buy> есть сразу,
    // а баннеры приходят позже — дорисовываем карусель, когда данные загрузились
    if (document.querySelector('swiper_buy')) window.reloadLittleSwiper()
})

/** для страницк cars*/
window.reloadLittleSwiper = function () {
    let swiper_buy = document.querySelector('swiper_buy')
    if (!swiper_buy || !littleBannersReady || swiper_buy.dataset.rendered) return false
    swiper_buy.dataset.rendered = '1'
    swiper_buy.innerHTML = littleBanners
    initSwipper()
    updateSwipper()
}

// пользователь сменил вид сетки — баннер карусели меняет ориентацию
window.reloadBuyBanners = function () {
    if (!littleBannersReady) return
    const dot8View = isDot8View()
    document.querySelectorAll('.buy_swiper img.buy_banner').forEach((img) => {
        const next = dot8View ? img.dataset.srcDot8 : img.dataset.srcDot4
        if (next && img.getAttribute('src') !== next) img.src = next
    })
    updateSwipper()
}