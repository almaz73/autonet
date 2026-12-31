let swiper
let big = document.querySelector('.big')
let swiperSection = document.querySelector('.swiper.mySwiper')
let isCarPage = document.querySelector('.alone')
const isMainPage = location.pathname === '/'

// isCarPage = true // todo   приостанавливает прокрутку баннеров


document.addEventListener('DOMContentLoaded', () => {
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            const fotos = document.querySelector('.alone .fotos')
            if (fotos) {
                fotos.classList.remove('fotos--expanded')
                updateFotosButton(fotos, false)
                setTimeout(() => swiperSection && swiperSection.classList.remove('rotated'))
                window.toBig()
            }
        }
        if (e.key === 'ArrowRight' && swiper) swiper.slideNext()
        if (e.key === 'ArrowLeft' && swiper) swiper.slidePrev()
    });

})

let isInited = false
// если слайды дорисовали после инициализации (баннеры акций приходят с API),
// Swiper нужно попросить перечитать разметку
export function updateSwipper() {
    if (swiper) swiper.update()
}

export function initSwipper() {
    if (isCarPage && (swiper || isInited)) return false
    isInited = true

    let params = {
        spaceBetween: 30,
        loop: true,
        autoplay: {delay: 6000, enabled: true, pauseOnMouseEnter: true},
        waitForTransition: true, // Ждать завершения анимации
        autoHeight: true,
        centeredSlides: true,
        pagination: {
            el: '.swiper-pagination',
            clickable: true
        },
        navigation: {
            nextEl: '.swiper-button-next',
            prevEl: '.swiper-button-prev'
        },
        effect: 'fade',
        fadeEffect: {
            crossFade: true // Предыдущий слайд плавно исчезает одновременно с появлением нового
        },
    }


    function ewcursiveWaitswiper() {
        swiper = new Swiper('.mySwiper', params)
        if (!swiper) {
            setTimeout(ewcursiveWaitswiper, 730)
            return
        }
        swiper.autoplay.start()
    }

    setTimeout(ewcursiveWaitswiper, 4000)
}


window.showSlide = val => {
    if (swiper) swiper.slideTo(val + 1)
}

function updateFotosButton(fotos, expanded) {
    const button = fotos && fotos.querySelector('.fotos_black')
    if (!button) return
    const count = fotos.querySelectorAll(':scope > div:not(.fotos_black)').length
    button.textContent = expanded ? 'Свернуть' : `${count} фото`
}

window.showMore = function () {
    const fotos = document.querySelector('.alone .fotos')
    if (!fotos) return
    const expanded = fotos.classList.toggle('fotos--expanded')
    updateFotosButton(fotos, expanded)
}

window.toBig = function (val) {
    if (!big) return
    if (val) big.classList.add('big_viewer')
    else {
        big.classList.remove('big_viewer')
    }
}