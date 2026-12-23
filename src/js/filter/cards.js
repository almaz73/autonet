// создает визитки, встраивает рекламные и информационные баннеры
import {preparePager} from '@/js/pagination.js'


let cards = document.querySelector('cards');

// размер слота под фото повторяет сетку: 4 колонки, 2 колонки или одна
function cardSizes() {
    if (!cards) return '(max-width: 660px) 100vw, 50vw'
    if (cards.classList.contains('dot8')) return '(max-width: 660px) 100vw, 25vw'
    if (cards.classList.contains('dot1')) return '100vw'
    return '(max-width: 660px) 100vw, 50vw'
}

function createNode(item, N) {
    let txt
    if (!isNaN(N)) {
        // у заглушки nophoto нет _big — srcset не строим
        const small = item.images && item.images[0] ? item.images[0] : '/st/photo/nophoto.webp'
        const big = small.endsWith('_small.webp') ? small.replace(/_small\.webp$/, '_big.webp') : ''
        // размеры знаем только у фото витрины и заглушки; у шин оставляем как было
        const dims = big ? 'width="600" height="400"' : (small.endsWith('nophoto.webp') ? 'width="630" height="420"' : '')
        const sizeAttrs = big
            ? `srcset="${small} 600w, ${big} 1200w" sizes="${cardSizes()}" ${dims}`
            : dims
        // удалённое авто не ведём на редирект: показываем пометку и гасим ссылку карточки
        const linkAttrs = item.deleted
            ? `href="javascript:void(0)" onclick="return false"`
            : `href="${item.href}" onclick="openCar('${item.href}','${item.images[0]}')" data-href="${item.href}"`
        txt = `<div class='cart' id='galery_${N}' >
              <div class='cart__slide'>
                  <span class='dark-fon'></span>
                  <div class="fast_show">Быстрый просмотр</div>
                  ${!item.deleted ? (`<img class='photo' alt="${item.name}, ${item.yearReleased}" src="${small}" ${sizeAttrs} ${N === 1 ? 'loading="eager" fetchpriority="high"' : 'loading="lazy"'} decoding="async"><div class='cart__blank'>${item.address}</div>` +
            "<div class='field'><div class='red'></div></div>") : "<div style='margin:0 40px'> <br><br><br>☹ <br><br>АВТОМОБИЛЬ <br>СНЯТ <br>С ПРОДАЖИ </div>"}
              </div>
              <a class="big_link" 
                 ${linkAttrs}
                 title="Перейти к характеристикам автомобиля">
                  <div class='name'>
                      <br>                      
                      ${item.name}, ${item.yearReleased}
                      ${item.deleted ? '<span class="car-removed-note">снят с продажи</span>' : ''}
                  </div>
                       
                  <div class='cart__price'>
                      <div class='total'>${item.price ? item.price + ' ₽' : ''} </div>
                      <div class='cart__of'>${item.fromPerMonth ? 'ot ' + item.fromPerMonth + '  ₽/мес' : ''}</div>
                  </div>
                  <div class='cart__info'>
                      ${item.info}
                  </div>
                  <div class='cart__box--bottom' style="display: ${item.type === 'tyres' ? 'none' : ''}">
                      <a href="javascript:addCompare('${item.id}')"
                      title="Добавить в список сравнения" 
                        ondblclick="dblCompare('${item.id}')">
                          <img id="compareId_${item.id}" src='/st/icons/compare_cars.svg' alt=''>
                      </a>
                      <a href="javascript:addFavorite('${item.id}')" title="Добавить в избранные">
                          <img id="favoriteId_${item.id}" src='/st/icons/penta.svg' alt=''>
                      </a>
                  </div>
              </a>
          </div>`;
    }

    /* вкрапливаем другими баннерами*/

    if (N === 'abdul') {
        if (document.documentElement.classList.contains('cars-blocks-hidden')) return
        txt = `<abdul></abdul>`
        setTimeout(window.reloadAbdul)
    }
    if (N === 'swiper_buy') {
        if (document.documentElement.classList.contains('cars-blocks-hidden')) return
        txt = `<div class="cars-promo-slot" style="min-width: 200px; max-width: 730px"><swiper_buy></swiper_buy></div>`
        setTimeout(window.reloadLittleSwiper)
    }

    cards.innerHTML += txt;
}

function preloadImages(urls) {
    // фсе фотки заранее подгружаю
    urls.forEach(url => {
        const img = new Image();
        img.src = url;
    });
}

function galeryEvents(id, images) {
    const gallery = document.querySelector('#galery_' + id + ' .cart__slide');
    const fastShowBt = gallery.querySelector('.fast_show')
    const dark_fon = gallery.querySelector('.dark-fon')

    window.current_slide = null;

    if (!gallery) return false;
    const photo = gallery.querySelector('.photo');
    const red = gallery.querySelector('.cart .red');
    let offset1, offset2, i = 0;
    let z_zona = 0 // чтобы менять фотку, если только меняем зону

    if (!photo) return false

    // при наличии srcset браузер игнорирует смену src — для галереи по наведению убираем его
    const swapPhoto = src => {
        photo.removeAttribute('srcset')
        photo.removeAttribute('sizes')
        photo.src = src
    }

    photo.src = images[0];
    photo.onerror = () => photo.src = '/st/photo/tmp_auto.webp'

    preloadImages([images[1], images[2], images[3], images[4]]);
    function mouseMoved(e) {
        let z = parseInt(e.layerX * 99.9 / pieceWidth / 20);
        if (z_zona !== z) {
            getWidth()
            photo.style.opacity = '0'; // мигаем
            setTimeout(() => {
                photo.style.opacity = '1';
                swapPhoto('/st/photo/tmp_auto.webp ')
                swapPhoto(images[z]);// Новая картинка
            }, 73);
            photo.onerror = () => swapPhoto('/st/photo/tmp_auto.webp ')
            z_zona = z
        }
        red.style.left = z * 20 + '%';
    }

    photo.addEventListener('mousemove', mouseMoved);
    gallery.addEventListener('touchstart', e => offset1 = e.targetTouches[0].pageX - gallery.offsetLeft);
    gallery.addEventListener('touchmove', e => offset2 = e.targetTouches[0].pageX - gallery.offsetLeft);
    gallery.addEventListener('touchend', () => {
        if (offset1 > offset2) i++;
        else i--;
        if (i > 4) i = 4;
        if (i < 0) i = 0;
        swapPhoto(images[i]);
        red.style.left = i * 20 + '%';
    });
    gallery.addEventListener('click', () => {
        window.openCar(document.querySelector('#galery_' + id + ' .big_link').dataset.href, images && images[0])
    });

    fastShowBt.addEventListener('click', e => {
        e.stopPropagation()
        if (document.body.clientWidth < 500) return false;
        gallery.classList.toggle('watch');
        window.current_slide = gallery;
        getWidth();
    })

    dark_fon.addEventListener('click', e => {
        e.stopPropagation()
        gallery.classList.remove('watch')
    })
}

window.openCar = function (href, linkPhoto) {
    // localStorage.setItem('CAR_SMALL_PHOTO', linkPhoto)
    setTimeout(() => location.href = href)
}

function bindTypeViews() {
    type_views = document.querySelector('.type_views');
    if (!type_views || type_views.dataset.bound) return
    type_views.dataset.bound = '1'
    type_views.addEventListener('click', (e) => {
        setTypeView(e)
        saveView(e.srcElement.classList.value.slice(0, 4))
    })
}

function createSectionTitle(text) {
    cards.innerHTML += `<h2 class="cards__section-title">${text}</h2>`
}

export function fill(cars, currentCars, totalPages, split) {
    cards = document.querySelector('cards');

    window.compareCars = currentCars
    window.favorCars = cars
    if (!cards) return false
    cards.innerHTML = ''

    if (split) {
        const newCars = cars.slice(0, split.newCount)
        const usedCars = cars.slice(split.newCount)
        let idx = 0
        if (newCars.length) {
            createSectionTitle('Новые автомобили')
            newCars.forEach((el, i) => {
                createNode(el, ++idx)
                if (i === 0 && (location.pathname !== '/')) createNode(null, 'swiper_buy')
            })
        }
        if (usedCars.length) {
            createSectionTitle('Автомобили с пробегом')
            usedCars.forEach((el, i) => {
                createNode(el, ++idx)
                if (i === 0) createNode(null, 'abdul')
            })
        }
    } else {
        cars.forEach((el, i) => {
            createNode(el, i + 1)
            if (i === 2 && (location.pathname !== '/personal/favorite-cars/')) createNode(null, 'abdul')
            if (i === 0 && (location.pathname !== '/')) createNode(null, 'swiper_buy')
        }); // прикручиваем html
    }

    if (!cars.length && !document.documentElement.classList.contains('cars-blocks-hidden')) {
        cards.innerHTML += `<abdul></abdul>`
        setTimeout(window.reloadAbdul)
    }


    if (location.pathname !== '/' && location.pathname !== '/personal/favorite-cars/') {
        cards.innerHTML += `<div class="pager">Страницы: <span id="pager"></span></div>`
    }

    if (!window.isSPAquestion) preparePager(totalPages)
    initChosen()
    initFavotite()

    cars.forEach((el, i) => galeryEvents(i + 1, el.images)); // прикрепляем события
    bindTypeViews()
    setDot()
}

/**
 * Гидратация серверной разметки: DOM уже на месте, навешиваем только события.
 * Перерисовка здесь дала бы layout shift.
 */
export function hydrate(cars, currentCars, totalPages, split) {
    cards = document.querySelector('cards');

    window.compareCars = currentCars
    window.favorCars = cars
    if (!cards || !cards.querySelector('.cart')) return fill(cars, currentCars, totalPages, split)

    if (!window.isSPAquestion) preparePager(totalPages)
    initChosen()
    initFavotite()

    cars.forEach((el, i) => galeryEvents(i + 1, el.images));
    bindTypeViews()
    setDot()

    if (!document.documentElement.classList.contains('cars-blocks-hidden')) {
        setTimeout(() => window.reloadAbdul && window.reloadAbdul())
        setTimeout(() => window.reloadLittleSwiper && window.reloadLittleSwiper())
    }
}

function saveView(TYPE_VIEW) {
    localStorage.setItem('TYPE_VIEW', TYPE_VIEW)
    // дублируем в cookie, чтобы SSR сразу отрисовал нужный вид и не было сдвига
    document.cookie = 'TYPE_VIEW=' + TYPE_VIEW + '; path=/; max-age=31536000'
}

function setDot() {
    let TYPE_VIEW = localStorage.getItem('TYPE_VIEW') || 'dot4'
    // на главной вид не запоминаем: после неё /cars должен открыться с dot8
    if (location.pathname !== '/') saveView(TYPE_VIEW)
    let dot = document.querySelector('.' + TYPE_VIEW)
    dot && dot.classList.add('active')
    setTimeout(() => dot && setTypeView({srcElement: {classList: {value: TYPE_VIEW}}}))
}

let type_views;
let pieceWidth = 285;
let getWidth = () => {
    let cart__slide = document.querySelector('cards .cart__slide')
    if (cart__slide) pieceWidth = cart__slide.clientWidth;

    if (window.current_slide) pieceWidth = window.current_slide.clientWidth;
};
// document.addEventListener('DOMContentLoaded', () => setTimeout(getWidth, 500));
window.addEventListener('resize', () => window.current_slide && window.current_slide.classList.remove('watch'));



function setTypeView(e) {
    // выбор варианта отображения галерии
    if (!e || !cards) return false
    cards.classList = [];
    getWidth();
    if (e.srcElement.classList.value.includes('dot8')) cards.classList.add('cards', 'dot8');
    if (e.srcElement.classList.value.includes('dot4')) cards.classList.add('cards', 'dot4');
    if (e.srcElement.classList.value.includes('dot1')) cards.classList.add('cards', 'dot1');
    if (window.reloadBuyBanners) window.reloadBuyBanners()

    if (e.srcElement.classList.add) {
        for (let childrenKey in type_views.children) type_views.children[childrenKey].classList && type_views.children[childrenKey].classList.remove('active');
        e.srcElement.classList.add('active');
    }
}

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && window.current_slide) {
        window.current_slide.classList.remove('watch')
        getWidth();
    }
});

