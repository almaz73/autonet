// создает визитки, встраивает рекламные и информационные баннеры
import {preparePager} from '@/js/pagination.js'


let cards = document.querySelector('cards');

// размер слота под фото повторяет сетку: 4 колонки, 2 колонки или одна
function cardSizes() {
    if (!cards) return '(max-width: 660px) 100vw, 23vw'
    if (cards.classList.contains('dot8')) return '(max-width: 660px) 100vw, 25vw'
    if (cards.classList.contains('dot1')) return '(max-width: 660px) 100vw, 47vw'
    return '(max-width: 660px) 100vw, 23vw'
}

function createNode(item, N) {
    let txt
    if (!isNaN(N)) {
        // у заглушки nophoto нет _big — srcset не строим
        const small = item.images && item.images[0] ? item.images[0] : '/st/photo/nophoto.webp'
        const big = small.endsWith('_small.webp') ? small.replace(/_small\.webp$/, '_big.webp') : ''
        // размеры знаем только у фото витрины и заглушки; у шин оставляем как было
        const dims = big ? 'width="480" height="320"' : (small.endsWith('nophoto.webp') ? 'width="630" height="420"' : '')
        const srcsetAttrs = big
            ? `srcset="${small} 480w, ${big} 1200w" sizes="${cardSizes()}"`
            : ''
        const loadAttrs = `${N === 1 ? 'loading="eager" fetchpriority="high"' : 'loading="lazy"'} decoding="async"`
        const imgTag = `<img class='photo' alt="${item.name}, ${item.yearReleased}" src="${small}" ${srcsetAttrs} ${dims} ${loadAttrs}>`
        const photoTag = big
            ? `<picture><source media="(max-width: 660px)" srcset="${small}">${imgTag}</picture>`
            : imgTag
        // удалённое авто не ведём на редирект: показываем пометку и гасим ссылку карточки
        const linkAttrs = item.deleted
            ? `href="javascript:void(0)" onclick="return false"`
            : `href="${item.href}" onclick="openCar('${item.href}','${item.images[0]}')" data-href="${item.href}"`
        txt = `<div class='cart' id='galery_${N}' >
              <div class='cart__slide'>
                  ${!item.deleted ? (`${photoTag}<div class='cart__blank'>${item.address}</div>` +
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
        if (!url) return
        const img = new Image();
        img.src = url;
    });
}

function galeryEvents(id, images, preload = true) {
    const gallery = document.querySelector('#galery_' + id + ' .cart__slide');

    if (!gallery) return false;
    const photo = gallery.querySelector('.photo');
    const red = gallery.querySelector('.red');
    let offset1, offset2, i = 0;
    let z_zona = 0 // чтобы менять фотку, если только меняем зону

    if (!photo) return false

    // при наличии picture/source или srcset браузер игнорирует смену src — убираем их
    const swapPhoto = src => {
        const source = photo.closest('picture')?.querySelector('source')
        if (source) source.remove()
        photo.removeAttribute('srcset')
        photo.removeAttribute('sizes')
        photo.src = src
    }

    photo.src = images[0];
    let shownSrc = images[0];
    photo.onerror = () => {
        swapPhoto('/st/photo/tmp_auto.webp')
        shownSrc = '/st/photo/tmp_auto.webp'
    }

    let fade = gallery.querySelector('.photo-fade');
    if (!fade) {
        fade = document.createElement('img');
        fade.className = 'photo photo-fade';
        fade.alt = photo.alt || '';
        fade.decoding = 'async';
        fade.setAttribute('aria-hidden', 'true');
        (photo.closest('picture') || photo).insertAdjacentElement('afterend', fade);
    }

    let fadeSrc = '';
    let fadeToken = 0;
    let fadeTimer = 0;

    const hideFade = () => {
        fade.style.transition = 'none';
        fade.classList.remove('is-visible');
        void fade.offsetWidth;
        fade.style.transition = '';
    };

    const showImage = src => {
        if (!src || src === (fadeSrc || shownSrc)) return;
        const token = ++fadeToken;
        clearTimeout(fadeTimer);

        // если предыдущий кроссфейд ещё виден — сначала прячем его в базовый слой без скачка
        if (fadeSrc) {
            swapPhoto(fadeSrc);
            shownSrc = fadeSrc;
            fadeSrc = '';
            hideFade();
        }

        let applied = false;
        const apply = () => {
            if (applied || token !== fadeToken) return;
            applied = true;
            fadeSrc = src;
            fade.classList.add('is-visible');
            fadeTimer = setTimeout(() => {
                if (token !== fadeToken) return;
                swapPhoto(src);
                shownSrc = src;
                fadeSrc = '';
                hideFade();
            }, 200);
        };

        fade.onload = null;
        fade.onerror = null;
        fade.onload = () => setTimeout(apply, 16);
        fade.onerror = () => {
            if (token === fadeToken) {
                fadeSrc = '';
                hideFade();
            }
        };
        fade.src = src;
        if (fade.complete && fade.naturalWidth) setTimeout(apply, 16);
    };

    if (preload) {
        preloadImages([images[1], images[2], images[3], images[4]]);
    } else {
        gallery.addEventListener('mouseenter', () => preloadImages(images.slice(1)), {once: true});
    }
    function mouseMoved(e) {
        const width = gallery.clientWidth || 1
        let z = parseInt(e.layerX * 99.9 / width / 20);
        if (!Number.isFinite(z) || z < 0) z = 0;
        if (z > images.length - 1) z = images.length - 1;
        if (z_zona !== z) {
            showImage(images[z] || images[0]);
            z_zona = z
        }
        if (red) red.style.left = z * 20 + '%';
    }

    photo.addEventListener('mousemove', mouseMoved);
    gallery.addEventListener('touchstart', e => offset1 = e.targetTouches[0].pageX - gallery.offsetLeft);
    gallery.addEventListener('touchmove', e => offset2 = e.targetTouches[0].pageX - gallery.offsetLeft);
    gallery.addEventListener('touchend', () => {
        if (offset1 > offset2) i++;
        else i--;
        if (i > images.length - 1) i = images.length - 1;
        if (i < 0) i = 0;
        showImage(images[i] || images[0]);
        if (red) red.style.left = i * 20 + '%';
    });
    if (gallery.tagName !== 'A') {
        gallery.addEventListener('click', () => {
            window.openCar(document.querySelector('#galery_' + id + ' .big_link').dataset.href, images && images[0])
        });
    }
}

function initHomeGalleries() {
    document.querySelectorAll('[data-home-cars] .cart[data-images]').forEach(cart => {
        let images = []
        try {
            images = JSON.parse(cart.dataset.images || '[]')
        } catch (error) {
            return
        }
        if (images.length) galeryEvents(cart.id.replace(/^galery_/, ''), images, false)
    })
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initHomeGalleries)
else initHomeGalleries()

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

function setTypeView(e) {
    // выбор варианта отображения галерии
    if (!e || !cards) return false
    cards.classList = [];
    if (e.srcElement.classList.value.includes('dot8')) cards.classList.add('cards', 'dot8');
    if (e.srcElement.classList.value.includes('dot4')) cards.classList.add('cards', 'dot4');
    if (e.srcElement.classList.value.includes('dot1')) cards.classList.add('cards', 'dot1');
    cards.querySelectorAll('.photo[srcset]').forEach(img => img.setAttribute('sizes', cardSizes()))
    if (window.reloadBuyBanners) window.reloadBuyBanners()

    if (e.srcElement.classList.add) {
        for (let childrenKey in type_views.children) type_views.children[childrenKey].classList && type_views.children[childrenKey].classList.remove('active');
        e.srcElement.classList.add('active');
    }
}

