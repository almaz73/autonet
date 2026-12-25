import {api_get_mainBanners} from "@/js/apibase.js";
import {initSwipper} from "@/js/swiper-starter.js";

function fillSwiper(val) {
    const main_swiper = document.querySelector('#main_swiper')
    main_swiper.innerHTML = `
<section class='mainPage swiper mySwiper'>
  <div class='swiper-wrapper'>
    ${val}
  </div>
  <div class='swiper-button-next'></div>
  <div class='swiper-button-prev'></div>
  <div class='swiper-pagination'></div>
</section>`}


// одна картинка под текущую ширину: <source media> выбирает вариант,
// иначе браузер скачивал все три (горизонтальные и вертикальный) сразу
function bannerSlide(el, first) {
    const priority = first ? " fetchpriority='high'" : " loading='lazy'"
    return `
    <div class='swiper-slide'>
      <a href='/promo/${el.code}'>
        <picture>
          <source media="(min-width: 1001px)" srcset="/pub_promo/${el.photo585}?v=1">
          <source media="(min-width: 500px)" srcset="/pub_promo/${el.photo1200}?v=1">
          <img class='hero_banner' src='/pub_promo/${el.photo278}?v=1' alt='${el.name}'${priority}>
        </picture>
      </a>
    </div>`
}

api_get_mainBanners(res => {
    let banners = ''
    res && res.forEach((el, ind) => {
        banners += bannerSlide(el, ind === 0)
    })


    fillSwiper(banners)
    setTimeout(initSwipper)
})

//// только для главной страницы
const VITRINA_TITLES = {
    specials: 'Специальные предложения по цене',
    latest: 'Свежие поступления авто с пробегом'
}

function isNewAutoType() {
    return window.ssr_autoType === 'new'
}

function setVitrinaVisible(visible) {
    const section = document.querySelector('#main_vitrina')
    if (section) {
        section.hidden = !visible
        return
    }
    const title = document.querySelector('#vitrina_name')
    const container = title && title.closest('.container')
    if (container) container.hidden = !visible
    const more = document.querySelector('.page__link.page')
    if (more) more.hidden = !visible
}

document.addEventListener('DOMContentLoaded', () => {
    const tabs = Array.from(document.querySelectorAll('.vitrina_tab'))
    if (!tabs.length) return

    let savedLatest = localStorage.getItem('triggerFirstPage') === 'true'
    let activeLatest = savedLatest
    let wasNewMode = isNewAutoType()

    if (wasNewMode) {
        activeLatest = true
        setVitrinaVisible(false)
    }

    renderTab(activeLatest)
    window.getLatestCars(activeLatest)

    tabs.forEach((tab) => {
        tab.addEventListener('click', () => selectTab(tab.dataset.tab === 'latest'))

        // клавиатурная навигация, ожидаемая от tablist
        tab.addEventListener('keydown', (event) => {
            const shownTabs = tabs.filter(item => !item.hidden)
            const index = shownTabs.indexOf(tab)
            if (index === -1) return

            const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
            let nextIndex = null
            if (step) nextIndex = (index + step + shownTabs.length) % shownTabs.length
            if (event.key === 'Home') nextIndex = 0
            if (event.key === 'End') nextIndex = shownTabs.length - 1
            if (nextIndex === null) return

            event.preventDefault()
            shownTabs[nextIndex].focus()
            selectTab(shownTabs[nextIndex].dataset.tab === 'latest')
        })
    })

    const pager = document.querySelector('.pager')
    if (pager) pager.style.display = 'none'

    function selectTab(latest) {
        const newMode = isNewAutoType()
        if (newMode) latest = true
        if (latest === activeLatest) return
        activeLatest = latest
        if (!newMode) {
            savedLatest = latest
            // витрина запоминается между заходами и используется при смене города
            localStorage.setItem('triggerFirstPage', JSON.stringify(latest))
        }
        renderTab(activeLatest)
        window.getLatestCars(activeLatest)
    }

    function renderTab(latest) {
        const newMode = isNewAutoType()
        const activeTab = newMode || latest ? 'latest' : 'specials'

        tabs.forEach(tab => {
            const isSpecial = tab.dataset.tab === 'specials'
            tab.hidden = newMode && isSpecial
            const active = tab.dataset.tab === activeTab
            tab.classList.toggle('active', active)
            tab.setAttribute('aria-selected', active ? 'true' : 'false')
            tab.tabIndex = active ? 0 : -1
        })

        const title = document.querySelector('#vitrina_name')
        if (title) {
            const latestTitle = newMode
                ? 'Свежие поступления новых автомобилей'
                : VITRINA_TITLES.latest
            title.textContent = activeTab === 'latest' ? latestTitle : VITRINA_TITLES[activeTab]
        }

        const cards = document.querySelector('#main_vitrina_cards')
        if (cards) cards.setAttribute('aria-labelledby', 'vitrina_tab_' + activeTab)

        // «Показать еще» листает только свежие поступления
        const more = document.querySelector('.page__link.page')
        if (more) more.style.display = activeTab === 'latest' ? '' : 'none'
    }

    window.addEventListener('autoTypeChanged', () => {
        if (location.pathname !== '/') return
        const newMode = isNewAutoType()

        if (newMode) {
            if (wasNewMode) return
            wasNewMode = true
            activeLatest = true
            setVitrinaVisible(false)
            renderTab(true)
            window.getLatestCars(true)
            return
        }

        if (wasNewMode) {
            wasNewMode = false
            activeLatest = savedLatest
            setVitrinaVisible(true)
            renderTab(activeLatest)
            window.getLatestCars(activeLatest)
            return
        }
    })

    window.addEventListener('latestCarsLoaded', (event) => {
        if (location.pathname !== '/' || !isNewAutoType()) return
        const detail = event.detail || {}
        if (detail.autoType !== 'new') return
        setVitrinaVisible(Boolean(detail.hasItems))
    })
})