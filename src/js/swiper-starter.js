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
            setTimeout(() => swiperSection.classList.remove('rotated'))
            window.toBig()
        }
        if (e.key === 'ArrowRight') { swiper.slideNext(); swiper.autoplay.start() }
        if (e.key === 'ArrowLeft') { swiper.slidePrev(); swiper.autoplay.start() }
    });

})

let isInited = false
// если слайды дорисовали после инициализации (баннеры акций приходят с API),
// Swiper нужно попросить перечитать разметку
export function updateSwipper() {
    if (swiper) swiper.update()
}

// Карусель листается сама, но наведение или клик по баннеру (фото) её выключают.
// Стрелки влево/вправо снова включают автопрокрутку.
function bindAutoplayControl(sw) {
    sw.autoplay.start()

    sw.el.addEventListener('mouseenter', () => sw.autoplay.stop())
    sw.el.addEventListener('click', (event) => {
        if (event.target.closest('.swiper-button-next, .swiper-button-prev')) return
        sw.autoplay.stop()
    })

    const start = () => sw.autoplay.start()
    if (sw.navigation?.nextEl) sw.navigation.nextEl.addEventListener('click', start)
    if (sw.navigation?.prevEl) sw.navigation.prevEl.addEventListener('click', start)
}

export function initSwipper() {
    if (isCarPage && (swiper || isInited)) return false
    isInited = true

    let params = {
        spaceBetween: 30,
        loop: true,
        autoplay: {delay: 6000},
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
        bindAutoplayControl(swiper)
    }

    setTimeout(ewcursiveWaitswiper, 4000)
}


window.showSlide = val => swiper.slideTo(val + 1)

window.showMore = function () {
    if (fotos.style.height === 'inherit') fotos.style.height = '73px'
    else fotos.style.height = 'inherit';
    if (fotos_black) fotos_black.style.display = 'none'
}

window.toBig = function (val) {
    if (val) big.classList.add('big_viewer')
    else {
        big.classList.remove('big_viewer')
    }
}