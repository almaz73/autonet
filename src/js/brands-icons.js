import {api_GetCarCount} from "@/js/apibase.js"
import {brandSlug, eventBus, getUrlParam, globalValues} from "@/js/global-func.js"
import {readSavedAutoType} from "@/js/filter/filter-ctrl-filling.js"

const hasBrand = getUrlParam('brand');

document.addEventListener('DOMContentLoaded', () => {
    let brands_dynamic = document.querySelector('#brands_dynamic')
    if (!brands_dynamic || hasBrand) return false

    // на главной список марок разложен по вкладкам «Все / Новые / С пробегом»,
    // переключает их фильтр, который стоит выше по странице
    const hasTabs = Boolean(brands_dynamic.querySelector('[data-brand-type]'))

    let brandDatas = [
        {url: "/cars/vaz-lada", imgSrc: "/st/icons/lada.png", text: "ВАЗ (LADA)"},
        {url: "/cars/acura", imgSrc: "/st/icons/acura.png", text: "ACURA"},
        {url: "/cars/aito", imgSrc: "/st/icons/aito.png", text: "AITO"},
        {url: "/cars/alfa-romeo", imgSrc: "/st/icons/alfa-romeo.png", text: "ALFA ROMEO"},
        {url: "/cars/arcfox", imgSrc: "/st/icons/arcfox.png", text: "ARCFOX"},
        {url: "/cars/audi", imgSrc: "/st/icons/audi.png", text: "AUDI"},
        {url: "/cars/baic", imgSrc: "/st/icons/baic.png", text: "BAIC"},
        {url: "/cars/belgee", imgSrc: "/st/icons/belgee.png", text: "BELGEE"},
        {url: "/cars/bentley", imgSrc: "/st/icons/bentley.png", text: "BENTLEY"},
        {url: "/cars/bmw", imgSrc: "/st/icons/bmw.png", text: "BMW"},
        {url: "/cars/brilliance", imgSrc: "/st/icons/brilliance.png", text: "BRILLIANCE"},
        {url: "/cars/byd", imgSrc: "/st/icons/byd.png", text: "BYD"},
        {url: "/cars/cadillac", imgSrc: "/st/icons/cadillac.png", text: "CADILLAC"},
        {url: "/cars/changan", imgSrc: "/st/icons/changan.png", text: "CHANGAN"},
        {url: "/cars/changhe", imgSrc: "/st/icons/changhe.png", text: "CHANGHE"},
        {url: "/cars/chery", imgSrc: "/st/icons/chery.png", text: "CHERY"},
        {url: "/cars/cheryexeed", imgSrc: "/st/icons/exeed.png", text: "CHERYEXEED"},
        {url: "/cars/chevrolet", imgSrc: "/st/icons/chevrolet.png", text: "CHEVROLET"},
        {url: "/cars/citroen", imgSrc: "/st/icons/citroen.png", text: "CITROEN"},
        {url: "/cars/dacia", imgSrc: "/st/icons/dacia.png", text: "DACIA"},
        {url: "/cars/daewoo", imgSrc: "/st/icons/daewoo.png", text: "DAEWOO"},
        {url: "/cars/daihatsu", imgSrc: "/st/icons/daihatsu.png", text: "DAIHATSU"},
        {url: "/cars/datsun", imgSrc: "/st/icons/datsun.png", text: "DATSUN"},
        {url: "/cars/deepal", imgSrc: "/st/icons/deepal.png", text: "DEEPAL"},
        {url: "/cars/dodge", imgSrc: "/st/icons/dodge.png", text: "DODGE"},
        {url: "/cars/exeed", imgSrc: "/st/icons/exeed.png", text: "EXEED"},
        {url: "/cars/faw", imgSrc: "/st/icons/faw.png", text: "FAW"},
        {url: "/cars/fiat", imgSrc: "/st/icons/fiat.png", text: "FIAT"},
        {url: "/cars/ford", imgSrc: "/st/icons/ford.png", text: "FORD"},
        {url: "/cars/forland", imgSrc: "/st/icons/forland.png", text: "FORLAND"},
        {url: "/cars/gac", imgSrc: "/st/icons/gac.png", text: "GAC"},
        {url: "/cars/gaz", imgSrc: "/st/icons/gaz.png", text: "ГАЗ"},
        {url: "/cars/geely", imgSrc: "/st/icons/geely.png", text: "GEELY"},
        {url: "/cars/great-wall", imgSrc: "/st/icons/great-wall.png", text: "GREAT WALL"},
        {url: "/cars/haima", imgSrc: "/st/icons/haima.png", text: "HAIMA"},
        {url: "/cars/hanteng", imgSrc: "/st/icons/hanteng.png", text: "HANTENG"},
        {url: "/cars/haval", imgSrc: "/st/icons/haval.png", text: "HAVAL"},
        {url: "/cars/honda", imgSrc: "/st/icons/honda.png", text: "HONDA"},
        {url: "/cars/hongqi", imgSrc: "/st/icons/hongqi.png", text: "HONGQI"},
        {url: "/cars/hummer", imgSrc: "/st/icons/hummer.png", text: "HUMMER"},
        {url: "/cars/hyundai", imgSrc: "/st/icons/hyundai.png", text: "HYUNDAI"},
        {url: "/cars/infiniti", imgSrc: "/st/icons/infiniti.png", text: "INFINITI"},
        {url: "/cars/jac", imgSrc: "/st/icons/jac.png", text: "JAC"},
        {url: "/cars/jaecoo", imgSrc: "/st/icons/jaecoo.png", text: "JAECOO"},
        {url: "/cars/jaguar", imgSrc: "/st/icons/jaguar.png", text: "JAGUAR"},
        {url: "/cars/jeep", imgSrc: "/st/icons/jeep.png", text: "JEEP"},
        {url: "/cars/jetour", imgSrc: "/st/icons/jetour.png", text: "JETOUR"},
        {url: "/cars/jetta", imgSrc: "/st/icons/jetta.png", text: "JETTA"},
        {url: "/cars/kaiyi", imgSrc: "/st/icons/kaiyi.png", text: "KAIYI"},
        {url: "/cars/kgm", imgSrc: "/st/icons/kgm.png", text: "KGM"},
        {url: "/cars/kia", imgSrc: "/st/icons/kia.png", text: "KIA"},
        {url: "/cars/kyc", imgSrc: "/st/icons/kyc.png", text: "KYC"},
        {url: "/cars/land-rover", imgSrc: "/st/icons/land-rover.png", text: "LAND ROVER"},
        {url: "/cars/landwind", imgSrc: "/st/icons/landwind.png", text: "LANDWIND"},
        {url: "/cars/lexus", imgSrc: "/st/icons/lexus.png", text: "LEXUS"},
        {url: "/cars/lifan", imgSrc: "/st/icons/lifan.png", text: "LIFAN"},
        {url: "/cars/lincoln", imgSrc: "/st/icons/lincoln.png", text: "LINCOLN"},
        {url: "/cars/livan", imgSrc: "/st/icons/livan.png", text: "LIVAN"},
        {url: "/cars/maple", imgSrc: "/st/icons/maple.png", text: "MAPLE"},
        {url: "/cars/mazda", imgSrc: "/st/icons/mazda.png", text: "MAZDA"},
        {url: "/cars/mercedes-benz", imgSrc: "/st/icons/mercedes-benz.png", text: "MERCEDES-BENZ"},
        {url: "/cars/mg", imgSrc: "/st/icons/mg.png", text: "MG"},
        {url: "/cars/mitsubishi", imgSrc: "/st/icons/mitsubishi.png", text: "MITSUBISHI"},
        {url: "/cars/moskvich", imgSrc: "/st/icons/moskvich.png", text: "МОСКВИЧ"},
        {url: "/cars/nissan", imgSrc: "/st/icons/nissan.png", text: "NISSAN"},
        {url: "/cars/omoda", imgSrc: "/st/icons/omoda.png", text: "OMODA"},
        {url: "/cars/opel", imgSrc: "/st/icons/opel.png", text: "OPEL"},
        {url: "/cars/oshan", imgSrc: "/st/icons/oshan.png", text: "OSHAN"},
        {url: "/cars/peugeot", imgSrc: "/st/icons/peugeot.png", text: "PEUGEOT"},
        {url: "/cars/plymouth", imgSrc: "/st/icons/plymouth.png", text: "PLYMOUTH"},
        {url: "/cars/polestar", imgSrc: "/st/icons/polestar.png", text: "POLESTAR"},
        {url: "/cars/porsche", imgSrc: "/st/icons/porsche.png", text: "PORSCHE"},
        {url: "/cars/qoros", imgSrc: "/st/icons/qoros.png", text: "QOROS"},
        {url: "/cars/ravon", imgSrc: "/st/icons/ravon.png", text: "RAVON"},
        {url: "/cars/renault", imgSrc: "/st/icons/renault.png", text: "RENAULT"},
        {url: "/cars/rising-auto", imgSrc: "/st/icons/rising-auto.png", text: "RISING AUTO"},
        {url: "/cars/saturn", imgSrc: "/st/icons/saturn.png", text: "SATURN"},
        {url: "/cars/skoda", imgSrc: "/st/icons/skoda.png", text: "SKODA"},
        {url: "/cars/solaris", imgSrc: "/st/icons/solaris.png", text: "SOLARIS"},
        {url: "/cars/soueast", imgSrc: "/st/icons/soueast.png", text: "SOUEAST"},
        {url: "/cars/ssangyong", imgSrc: "/st/icons/ssangyong.png", text: "SSANGYONG"},
        {url: "/cars/subaru", imgSrc: "/st/icons/subaru.png", text: "SUBARU"},
        {url: "/cars/suzuki", imgSrc: "/st/icons/suzuki.png", text: "SUZUKI"},
        {url: "/cars/tatra", imgSrc: "/st/icons/tatra.png", text: "TATRA"},
        {url: "/cars/tenet", imgSrc: "/st/icons/tenet.png", text: "TENET"},
        {url: "/cars/toyota", imgSrc: "/st/icons/toyota.png", text: "TOYOTA"},
        {url: "/cars/trumpchi", imgSrc: "/st/icons/trumpchi.png", text: "TRUMPCHI"},
        {url: "/cars/uaz", imgSrc: "/st/icons/uaz.png", text: "УАЗ"},
        {url: "/cars/vauxhall", imgSrc: "/st/icons/vauxhall.png", text: "VAUXHALL"},
        {url: "/cars/vis", imgSrc: "/st/icons/vis.png", text: "ВИС"},
        {url: "/cars/volkswagen", imgSrc: "/st/icons/volkswagen.png", text: "VOLKSWAGEN"},
        {url: "/cars/volvo", imgSrc: "/st/icons/volvo.png", text: "VOLVO"},
        {url: "/cars/xcite", imgSrc: "/st/icons/xcite.png", text: "XCITE"},
        {url: "/cars/zaz", imgSrc: "/st/icons/zaz.png", text: "ЗАЗ"},
        {url: "/cars/zotye", imgSrc: "/st/icons/zotye.png", text: "ZOTYE"},
    ]


    function brandRow(item) {
        return ` <div>
              <a href='${item.url}'>
                  <span class='icon'>
                      <img src='${item.imgSrc}' alt='' class='d-block' loading='lazy'>
                  </span>
                  <span class='text'>${item.text}</span>
                  <span class='total'>${item.total}</span>
              </a>
          </div>`
    }

    function brandList(list, type) {
        // вне главной вкладок нет: там остаётся один общий список
        const attr = hasTabs ? ` data-brand-type='${type}'${type ? ' hidden' : ''}` : ''
        return `<div class='list_brands'${attr}>`
            + list.slice(0, 20).map(brandRow).join('')
            + `</div>`
    }

    function currentAutoType() {
        const fromUrl = getUrlParam('autoType')
        if (fromUrl === 'new' || fromUrl === 'used') return fromUrl
        return readSavedAutoType()
    }

    function syncBrandType(type) {
        brands_dynamic.querySelectorAll('[data-brand-type]').forEach(list => {
            list.hidden = (list.dataset.brandType || '') !== (type || '')
        })
    }

    function filler(lists) {
        brands_dynamic.innerHTML = brandList(lists.all, '')
            + (hasTabs ? brandList(lists.new, 'new') + brandList(lists.used, 'used') : '')
        syncBrandType(currentAutoType())
    }

    eventBus.on('dataUpdated', filBrands); // событие загрузки всех комбобоксов из сервера
    function filBrands() {
        const res = globalValues.brandsIds || []
        const mapped = res.map(row => {
            const brandName = String(row.name || '').toUpperCase()
            const brand = brandDatas.find(el => el.text === brandName)
            return {
                text: brandName,
                imgSrc: brand ? brand.imgSrc : "/st/icons/compare_cars.svg",
                url: brand ? brand.url : `/cars/${brandSlug(brandName)}`,
                count: Number(row.count) || 0,
                newCount: Number(row.newCount) || 0,
                usedCount: Number(row.usedCount) || 0,
            }
        })

        // у каждой вкладки — свой порядок и ссылка с фильтром типа
        const top = (key, type) => mapped
            .filter(el => el[key] > 0)
            .sort((a, b) => b[key] - a[key])
            .map(el => ({
                text: el.text,
                imgSrc: el.imgSrc,
                total: el[key],
                url: el.url + (type ? `?autoType=${type}` : '')
            }))

        filler({
            all: top('count', ''),
            new: top('newCount', 'new'),
            used: top('usedCount', 'used'),
        })
    }

})

