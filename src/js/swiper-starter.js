let swiper
let fotos = document.querySelector('.alone .fotos')
let fotos_black = document.querySelector('.fotos_black')
let big = document.querySelector('.big')
let swiperSection = document.querySelector('.swiper.mySwiper')
let isCarPage = document.querySelector('.alone')
const isMainPage = location.pathname === '/'

// isCarPage = true // todo   приостанавливает прокрутку баннеров


document.addEventListener('DOMContentLoaded', () => {
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && fotos) {
            fotos.style.height = '76px';
            if (fotos_black) fotos_black.style.display = 'grid'
            setTimeout(() => swiperSection && swiperSection.classList.remove('rotated'))
            window.toBig()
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

window.showMore = function () {
    if (!fotos) return
    if (fotos.style.height === 'inherit') fotos.style.height = '73px'
    else fotos.style.height = 'inherit';
    if (fotos_black) fotos_black.style.display = 'none'
}

window.toBig = function (val) {
    if (!big) return
    if (val) big.classList.add('big_viewer')
    else {
        big.classList.remove('big_viewer')
    }
}