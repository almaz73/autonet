import {api_postEmailWithAttachement} from "@/js/apibase.js";
import {loadCities, resolveSelectedCity} from "@/js/cities.js";
import {vacanciesList} from "@/js/global-constants.js"
import {checkFormFields, formatterShowPrice} from "@/js/global-func.js";
import {initCaptcha} from "@/js/captcha.js";

async function initChangeCity() {
    let comb = document.querySelector('.choice_comb .comb');
    if (!comb) return
    let items = {'Город': []}

    try {
        items['Город'] = await loadCities()
    } catch (error) {
        console.error(error)
    }

    // выбранный город мог исчезнуть из базы — тогда показываем «Россию»
    items['Город'].value = await resolveSelectedCity(items['Город'])

    selectedCity(items['Город'].value)

    let comb_name = comb.dataset.placeholder
    let the_Items = items[comb_name];

    if (the_Items) {
        let items_list = the_Items.map(item => '<div data-parent="' + comb_name + '">' + item + '</div>')
        comb.innerHTML = `<div class='big-combo' tabindex='1'>
        <span class='big-comb__selected'>
          <span class='big-comb__placeholder'>${the_Items.value || comb_name}</span>
          <input class='big-comb__input' type="text">
        </span>
        <img src='/st/svg/arrow-down.svg' alt='arrow' loading='lazy' width='10' height='18'>            
        <div class='big_comb__items'>
            ${items_list.join('')}
        </div>
    </div>`
    }

    document.querySelector('.big_comb__items').addEventListener('click', function vacancyCitySelected(val) {
        let combName = 'Город'
        let value = val.srcElement.innerText

        items[combName].value = value
        selectedCity(items[combName].value)

        document.querySelector('.big-comb__placeholder').innerText = value
        document.querySelector('.big-comb__placeholder').classList.add('bold')
        document.querySelector('.big-comb__input').value = value
        document.querySelector('.big-comb__input').blur()

        // высветить нужную вакансию
    })

    function selectedCity(city) {
        let bigCombo = document.querySelector('.big-combo')
        bigCombo && bigCombo.blur()
        setTimeout(() => initVacancies(city))
    }
}

function initVacancies(city) {
    let html = ''
    initListeners(false)
    let newDatas
    if (!city || city === 'Россия') newDatas = vacanciesList
    else newDatas = vacanciesList.filter(el => el.city === city)

    newDatas.forEach((item, ind) => {
        let formVacancy = `
<div class="request_vac">
            <div class="ttl_a">Откликнуться на вакансию</div>
            <div class="smForm fff${ind}">
                <div class="details"><input placeholder="Ваше имя *" required name="fio"></div>
                <div class="details"><input placeholder="Телефон *" required name="phone" oninput="formattingPhone(this)"></div>
                <div class="details"><input placeholder="E-mail" name="email"></div>
                <div class="details">
                <span class="fileLabel">
                    <input placeholder="Резюме *" type="file" name="resume" accept=".doc, .docx, .odt, .pdf, .rtf, .tex, .wpd">
                    Резюме
                    <span class="filePlace"> Выберите файл </span>
                </span>
                </div>
                <div class="details">
                  <textarea placeholder="Дополнительная информация и контактные данные" rows="5" name="text"></textarea>
                </div>
                <div class="details checkbox-line">
                    <label class="cont">
                      <input type="checkbox" id="d${ind}">
                    </label>
                    <div class="check text"><label for="d${ind}">Отправляя данные, вы даете согласие на обработку
                        персональных <a href="/privacy-policy/" target="_blank">данных</a> в соответствии с политикой&nbsp;конфиденциальности.</label>
                    </div>
                </div>
                <div class='details checkbox-line'>
                    <label class="cont">
                      <input type="checkbox" name="agree"  id="ds${ind}">
                    </label>
                    <div class="check text"><label for="ds${ind}">
                      Согласие на рекламную <a href="/privacy-policy/agreement.html" target="_blank">коммуникацию</a>
                    </div>
                </div>
                <button class="vacansyButton"  onclick="sendResume('fff${ind}')"
                        class="uk-button a-button-add a-button-warning ng-scope punch-button">
                    Отправить отклик
                </button>
            </div>
        </div>`

        html += `<div class="vacancy_item fff${ind}">
        <div class="fst_desc">
            <div class="ttl">
                <span>${item.vacancyName}</span>
            </div>
            <div class="zp">
                от <span>${formatterShowPrice(item.salary)} ₽</span>
            </div>
            <span class="show_detail">
                <img src="/st/red_arrow.svg" loading='lazy' alt='' >
                Подробнее
            </span>
        </div>
        <div class="content">
            ${document.body.offsetWidth > 992 ? formVacancy : ''}
            <div class="detail">
               ${item.content}
            </div>
           ${document.body.offsetWidth > 992 ? '' : formVacancy}
        </div>
    </div>`

    })
    document.querySelector('#vacancyPlace').innerHTML = html
    initListeners(true) // слушатели снова добавляем
}

function initListeners(state) {
    document.querySelectorAll('.vacancy_item').forEach(block => {
        // Сохраняем исходную высоту для анимации
        const firstLine = block.querySelector('.fst_desc');
        const firstLineHeight = firstLine && firstLine.offsetHeight;

        block.style.maxHeight = firstLineHeight + 'px';
        if (state) block.querySelector('.fst_desc').addEventListener('click', openVacancy);
        else block.querySelector('.fst_desc').removeEventListener('click', openVacancy);

        function openVacancy() {
            if (block.classList.contains('expanded')) {
                block.classList.remove('expanded');
                block.style.maxHeight = firstLineHeight + 'px';
            } else {
                block.classList.add('expanded');
                block.style.maxHeight = 'inherit'
            }
        }
    });
}

function toSmall() {
    initVacancies()
    document.querySelectorAll('.vacancy_item').forEach(block => {
        block.classList.remove('expanded');
        const firstLine = block.querySelector('.fst_desc');
        const firstLineHeight = firstLine.offsetHeight;
        block.style.maxHeight = firstLineHeight + 'px';
    });
}

window.addEventListener('DOMContentLoaded', () => {
    initChangeCity()
    initVacancies()
    initCaptcha()

    window.addEventListener('resize', toSmall);

    // Функция для добавления слушателей
    function addFileInputListeners() {
        console.log(0)
        const resumes = document.querySelectorAll(`[name="resume"]`);
        resumes.forEach((resume) => {
            resume.addEventListener('change', function () {
                const filePlace = this.closest('.details').querySelector('.filePlace');
                if (this.files && this.files[0] && filePlace) {
                    filePlace.textContent = this.files[0].name;
                    resume.parentNode.parentNode.style.border = ''
                    resume.parentNode.style.border = ''
                }
            });
        });
    }

    setTimeout(addFileInputListeners, 500)

    // нажатие кнопок отправки
    window.sendResume = function (fName) {
        const capcthadiv = document.querySelector(`.${fName} .capctha-div`)
        const fio = document.querySelector(`.${fName} [name="fio"]`)
        const city = document.querySelector(`.${fName} [name="city"]`)
        const phone = document.querySelector(`.${fName} [name="phone"]`)
        const email = document.querySelector(`.${fName} [name="email"]`)
        const text = document.querySelector(`.${fName} [name="text"]`)
        const resume = document.querySelector(`.${fName} [name="resume"]`)
        const checkbox = document.querySelector(`.${fName} [type="checkbox"]`)
        const agree = document.querySelector(`.${fName} [name="agree"]`)
        const button =  document.querySelector(`.${fName} button`)


        if (fName === 'generalForm') {
            const modal__error = document.querySelector('.modal__error')
            modal__error.style.display = checkbox.checked ? 'none' : 'block'
        }

        if (resume && !resume.files[0]) {
            if (fName === 'generalForm') resume.parentNode.parentNode.style.border = '1px solid red'
            else resume.parentNode.style.border = '1px solid red'
        }
        if (checkFormFields([capcthadiv, fio, city, phone, checkbox, agree])) return false
        if (resume && !resume.files[0]) return sendMessage('Прикрепите файл с резюме', 'warning')

        let params = {
            fio: fio.value,
            phone: phone.value,
            resume: resume && resume.files[0],
            agree: agree.checked
        }
        if (city && city.value) params.city = city.value
        if (text && text.value) params.aboutYourself = text.value
        if (email && email.value) params.email = email.value

        showPreloader(true, button)
        api_postEmailWithAttachement(params).then(res => {
            showPreloader(false, button)
            if (res.error) return sendMessage('Ошибка '+res.error, 'error')
            if (res) {
                setTimeout(() => sendMessage('Ваше резюме успешно отправлена'), 500);
                document.querySelector(`.${fName}`).innerHTML =
                    '<br>Спасибо! Ваша заявка успешно отправлена, в ближайшее время мы выйдем с Вами на связь.<br><br><br>'
            }
        })

    }
})



