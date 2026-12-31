import {api_getAutoByParams} from "@/js/apibase.js"
import {brandSlug, formatterShowPrice, prepareCars} from "@/js/global-func.js";
import {initSwipper} from "@/js/swiper-starter.js";

import {calculator} from "@/js/credit.js"
import "@/js/car_panels.js"


let path = location.pathname.split('/')
const brand = path[2]
const model = path[3]
const linkId = path[4]


let autoName = ''
let photoAltBase = ''

const CAR_PHOTO_FALLBACK = '/st/photo/nophoto.webp'

function isPlaceholderPhoto(url) {
    return !url || url === CAR_PHOTO_FALLBACK
}

function setPhotoLayout(hasPhotos, count) {
    const big = document.querySelector('.big')
    if (!big) return
    big.classList.toggle('big--empty', !hasPhotos)
    big.classList.toggle('big--single', hasPhotos && count < 2)
}

function escapeAttr(value) {
    return String(value || '')
        .replace(/&/g, '&amp;')
        .replace(/"/g, '&quot;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
}

function getPhotoAlt(index) {
    const base = photoAltBase || 'Автомобиль'
    return index === 0 ? `${base}, общий вид` : `${base}, фото ${index + 1}`
}

document.addEventListener('DOMContentLoaded', () => {
    document.querySelector('#share').addEventListener('click', copyUrlToClipboard) // делиться ссылкой
    document.querySelectorAll('.reserving').forEach(el => el.addEventListener('click', reserve))

    const autoSwip = document.querySelector('#auto-swip')

    // let small_image = localStorage.getItem('CAR_SMALL_PHOTO')
    // if (small_image) setPhotosInSwiper([small_image])


    function preloadAndShowPhotos(urls) {
        if (!urls.length) return false
        // тут хотелось сразу показать маленькие уже загруженные фотки, а потом только после загрузки показать большие
        const pending = urls.slice(0, 5)
        if (pending.length === 1) {
            setPhotosInSwiper(urls)
            return true
        }
        let settled = 0
        let isAlready = false
        const finish = () => {
            settled++
            if (settled === pending.length && !isAlready) {
                isAlready = true
                setPhotosInSwiper(urls)
            }
        }
        for (const url of pending) {
            const photo = new Image();
            photo.src = url;
            photo.onload = finish;
            photo.onerror = finish;
        }
        setTimeout(() => {
            if (!isAlready) {
                isAlready = true
                setPhotosInSwiper(urls, true)
            }
        }, 7000)
    }

    function setPhotosInSwiper(urls) {
        const photos = (urls || []).filter(url => !isPlaceholderPhoto(url))
        const hasPhotos = photos.length > 0
        setPhotoLayout(hasPhotos, photos.length)

        // Если только одна фотка или её нет - показываю без swiper
        if (!hasPhotos || photos.length === 1) {
            const src = hasPhotos ? photos[0] : CAR_PHOTO_FALLBACK
            const alt = hasPhotos
                ? escapeAttr(getPhotoAlt(0))
                : escapeAttr(`Фото ${photoAltBase || 'автомобиля'} скоро появятся`)
            const zoom = hasPhotos ? ' ondblclick="toBig(\'big\')" style="cursor: zoom-in"' : ''
            autoSwip.innerHTML = `<img class="big__image${hasPhotos ? '' : ' big__placeholder'}" src="${src}" onerror="this.onerror=null;this.src='${CAR_PHOTO_FALLBACK}'" alt="${alt}"${zoom}>`
            return false
        }

        autoSwip.innerHTML = ''
        photos.forEach((el, index) => {
            autoSwip.innerHTML += `<div class="swiper-slide" style="height: fit-content" ondblclick="toBig('big')"><img src="${el}" alt="${escapeAttr(getPhotoAlt(index))}" onerror="this.onerror=null;this.src='${CAR_PHOTO_FALLBACK}'"></div>`
        })
        initSwipper()
        return true
    }

    // проверяем наличие фотки, если нет, меняет ссылку фото с small на big
    function checkImage(url) {
        return new Promise((resolve) => {
            const img = new Image();
            img.onload = () => resolve(true);   // Картинка есть и загрузилась
            img.onerror = () => resolve(false);  // Ошибка (нет файла, 404, неверный формат)
            img.src = url;
        });
    }

    // если нет фотки, меняем ссылку
    async function replaceLink(images) {
        let newImages = []
        if (!images || !images.length) return []
        for (const url of images) {
            let isExist = await checkImage(url) // не все фотки переведены в маленький формат, для них по прежнему показываем большие
            let newUrl = isExist ? url : url.replace('_small.webp', '_big.webp')
            newImages.push(newUrl)
        }
        return newImages
    }

    setTimeout(() => {
        showPreloader(true)
        let isSmallPhoto = window.innerWidth < 900

        api_getAutoByParams(brand, model, linkId, isSmallPhoto, async function (res)  {
            showPreloader(false)
                /** Имя и характеристики и Хлебные крошки */
                {
                    if (!res || !res.brand) sendConfirm('☹ ВОЗМОЖНО АВТОМОБИЛЬ СНЯТ С ПРОДАЖИ')

                    photoAltBase = [res.brand, res.model, res.yearReleased].filter(Boolean).join(' ')
                    autoName = document.querySelectorAll('.auto-name')
                    autoName[0].innerHTML = autoName[1].innerHTML = autoName[2].innerHTML = (res.brand || '') + ' ' + (res.model || '') + ', ' + (res.yearReleased || '')

                    // крошки ведут в срез самой карточки: тип из пути важнее запомненного «все/новые/с пробегом»
                    const crumbIsNew = Number(res.old) === 0
                    const crumbTypeSuffix = crumbIsNew ? '/new' : '/used'
                    const brandBase = '/cars/' + brandSlug(res.brand)

                    let brandLink = document.querySelector('#auto-brand-link')
                    if (brandLink) {
                        brandLink.href = brandBase + crumbTypeSuffix
                        brandLink.innerHTML = crumbIsNew
                            ? `Новые автомобили ${res.brand}`
                            : `Автомобили ${res.brand} с пробегом`
                    }

                    let modelLink = document.querySelector('#auto-model-link')
                    if (modelLink && res.model) {
                        modelLink.href = `${brandBase}/${brandSlug(res.model)}${crumbTypeSuffix}`
                        modelLink.innerHTML = `${res.brand} ${res.model}`
                    }

                    let autoPrice = document.querySelectorAll('.auto-price')
                    autoPrice[0].innerHTML = autoPrice[1].innerHTML = formatterShowPrice(res.price) + ' ₽'

                    let autoPriceMonth = document.querySelectorAll('.auto-price-month')
                    autoPriceMonth[0].innerHTML = autoPriceMonth[1].innerHTML = 'от ' + parseInt(parseInt(res.price / 90.12)) + ' ₽/мес'

                    let autoYear = document.querySelectorAll('.auto-year')
                    autoYear[0].innerHTML = autoYear[1].innerHTML = autoYear[1].innerHTML = res.yearReleased + ' год'

                    let autoMill = document.querySelectorAll('.auto-mill')
                    const mileageText = Number(res.old) === 0
                        ? 'Новый'
                        : (Number(res.milleage) > 0 ? formatterShowPrice(res.milleage) + ' км' : '—')
                    autoMill[0].innerHTML = autoMill[1].innerHTML = mileageText

                    let autoEngine = document.querySelectorAll('.auto-engine')
                    autoEngine[0].innerHTML = autoEngine[1].innerHTML = (res.engineCapacity / 1000) + ' л / ' + res.enginePower + ' л.с / ' + res.engineType

                    let autoGear = document.querySelectorAll('.auto-gear')
                    autoGear[0].innerHTML = autoGear[1].innerHTML = res.gearboxType || ''

                    let autoDrive = document.querySelectorAll('.auto-drive')
                    autoDrive[0].innerHTML = autoDrive[1].innerHTML = res.driveType || ''

                    let autoRule = document.querySelectorAll('.auto-rule')
                    autoRule[0].innerHTML = autoRule[1].innerHTML = res.wheelType || ''

                    let autoBody = document.querySelectorAll('.auto-body')
                    autoBody[0].innerHTML = autoBody[1].innerHTML = res.bodyType || ''

                    let autoColor = document.querySelectorAll('.auto-color')
                    autoColor[0].innerHTML = autoColor[1].innerHTML = res.color || ''

                    let addr = document.querySelector('.main__card-product--top .address')
                    addr.addEventListener('click', () => openInMap(res.city + ' ' + (res.fullAddress || '')))

                    addr.innerHTML = res.city + ' ' + (res.fullAddress || '')
                }

                /** Фотки */
                {
                    let autoMore = document.querySelector('#auto-more')
                    const realImages = (res.images || []).filter(url => !isPlaceholderPhoto(url))

                    if (!realImages.length) {
                        setPhotosInSwiper([])
                        if (autoMore) autoMore.style.display = 'none'
                    } else {
                        if (autoMore) {
                            if (realImages.length > 1) {
                                // миниатюры показываем сразу, не дожидаясь проверки и загрузки всех фото
                                autoMore.style.display = ''
                                autoMore.innerHTML = `<div class="fotos_black" onclick="showMore()">${realImages.length} фото</div>`
                                realImages.forEach((el, index) => {
                                    const thumb = el.replace('_big.webp', '_small.webp')
                                    autoMore.innerHTML += `<div onClick="showSlide(${index})"><img src="${thumb}" alt="${escapeAttr(getPhotoAlt(index))}" loading="lazy" decoding="async" onerror="this.onerror=null;this.src=this.src.replace('_small.webp','_big.webp')"></div>`
                                })
                            } else {
                                autoMore.innerHTML = ''
                                autoMore.style.display = 'none'
                            }
                        }

                        res.images = await replaceLink(realImages)
                        preloadAndShowPhotos(res.images)
                    }
                }

                /** комплектация и дополнительная информация */
                {
                    // запятые внутри скобок не разделяют опции: "(BAS, EBD)"
                    const splitOptions = (value) => {
                        const items = []
                        let depth = 0
                        let current = ''
                        for (const char of String(value || '')) {
                            if (char === '(') depth++
                            else if (char === ')') depth = Math.max(0, depth - 1)
                            if (char === ',' && depth === 0) {
                                items.push(current)
                                current = ''
                                continue
                            }
                            current += char
                        }
                        items.push(current)
                        return items.map(item => item.trim()).filter(Boolean)
                    }
                    const options = splitOptions(res.configuration)
                    const fill = (list) => {
                        if (!list) return
                        list.innerHTML = ''
                        options.forEach(item => {
                            const li = document.createElement('li')
                            li.textContent = item
                            list.append(li)
                        })
                    }
                    // у новых авто описание занимает «Доступно», опции уходят в «Комплектацию»
                    if (res.description) fill(document.querySelector('#auto-extra-list'))
                    else fill(document.querySelector('#auto-equipment'))
                }

                /** выбранные и сравниваемые*/
                {
                    let favorite_chosen = document.querySelector('#favorite_chosen')
                    if (favorite_chosen) {
                        favorite_chosen.innerHTML = `
<a href="javascript:addCompare('${res.id}')" ondblclick="dblCompare('${res.id}')">
<img id="compareId_${res.id}" src='/st/icons/compare_cars.svg' alt='' style="width: 23px; margin-right: 18px"></a>
<a href="javascript:addFavorite('${res.id}')"><img id="favoriteId_${res.id}" src='/st/icons/penta.svg' alt='' style="width: 20px"></a>`
                    }

                    window.favorCars = prepareCars([res])
                    window.compareCars = [res]

                    initFavotite()
                    initChosen()
                    calculator(res.price) // покажем на слайдере
                }
            })
        }
    )

    function openInMap(address) {
        const mapUrl = `https://2gis.ru/search/${encodeURIComponent(address)}`;
        window.open(mapUrl, '_blank');
    }
    if (window.outerWidth < 500) {
        setTimeout(() => {
          window.scrollTo(0, document.querySelector('.big').offsetTop - 100);
          if (document.querySelector('#auto-more .fotos_black')) {
            window.showMore();
            setTimeout(window.showMore, 500);
          }
        }, 100);
    }
})


async function copyUrlToClipboard() {
    if (navigator.clipboard) {
        const url = window.location.href;
        try {
            await navigator.clipboard.writeText(url);
            showShareText()
        } catch (err) {
            console.error('Не удалось скопировать URL: ', err);
        }
    } else {
        const url = window.location.href;
        const tempInput = document.createElement('input');
        tempInput.value = url;
        document.body.appendChild(tempInput);
        tempInput.select();
        document.execCommand('copy'); // Копируем (устаревший метод)
        document.body.removeChild(tempInput);
        showShareText()
    }
}

function showShareText() {
    document.querySelector('.link #share_text').style.display = 'block'
    setTimeout(() => {
        document.querySelector('.link #share_text').style.display = 'none'
    }, 3000)
}


function reserve() {
    /* бронирование */
    let link = '?name=' + autoName[0].innerHTML + '&auto=' + brand + '/' + model + '/' + linkId
    location.href = '/reserve' + link
}