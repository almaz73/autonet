import {getMyFilters, describeFilter, removeMyFilter, SUBSCRIPTIONS_KEY} from '@/js/my-filters.js'
import {initCaptcha} from '@/js/captcha.js'

// Оформленные подписки помним в браузере по адресу фильтра: на сервере они лежат в таблице
// subscription, но у личной комнаты нет аккаунта, поэтому статус показываем из localStorage.

function getSubscriptions() {
    try {
        const raw = JSON.parse(localStorage.getItem(SUBSCRIPTIONS_KEY) || '{}')
        return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}
    } catch {
        return {}
    }
}

function saveSubscription(filter, email) {
    try {
        const map = getSubscriptions()
        map[filter] = {email, at: Date.now()}
        localStorage.setItem(SUBSCRIPTIONS_KEY, JSON.stringify(map))
    } catch {
        // приватный режим может запрещать storage — статус просто не запомнится
    }
}

function subscriptionStatusText(email) {
    return 'Подписка оформлена' + (email ? ' на ' + email : '')
        + ': письмо придёт, если в подборке появятся новые автомобили. '
        + 'Отписаться можно по ссылке в письме.'
}

function buildSubscribeForm(item, onSubscribed) {
    const form = document.createElement('form')
    form.className = 'personal-subscribe'
    form.hidden = true

    const title = document.createElement('div')
    title.className = 'personal-subscribe__title'
    title.textContent = 'Подписка на новые автомобили'
    form.append(title)

    const text = document.createElement('p')
    text.className = 'personal-subscribe__text'
    text.textContent = 'Пришлём письмо, когда в этой подборке появятся новые автомобили. '
        + 'Обычно — не чаще одного письма в день. Отписаться можно по ссылке в любом письме.'
    form.append(text)

    const emailLabel = document.createElement('label')
    emailLabel.className = 'personal-subscribe__field'
    const emailTitle = document.createElement('span')
    emailTitle.textContent = 'Ваш e-mail'
    const email = document.createElement('input')
    email.type = 'email'
    email.name = 'email'
    email.required = true
    email.maxLength = 200
    email.autocomplete = 'email'
    email.placeholder = 'name@example.com'
    emailLabel.append(emailTitle, email)
    form.append(emailLabel)

    const consentLabel = document.createElement('label')
    consentLabel.className = 'personal-subscribe__consent'
    const consent = document.createElement('input')
    consent.type = 'checkbox'
    consent.name = 'consent'
    consent.required = true
    const consentText = document.createElement('span')
    consentText.append('Согласен на обработку персональных данных в соответствии с ')
    const policy = document.createElement('a')
    policy.href = '/privacy-policy/'
    policy.target = '_blank'
    policy.rel = 'noopener'
    policy.textContent = 'политикой конфиденциальности'
    consentText.append(policy)
    consentLabel.append(consent, consentText)
    form.append(consentLabel)

    const submitRow = document.createElement('div')
    submitRow.className = 'personal-subscribe__submit'
    const captcha = document.createElement('div')
    captcha.className = 'capctha-div'
    const submit = document.createElement('button')
    submit.type = 'submit'
    submit.className = 'personal-subscribe__button'
    submit.textContent = 'Подписаться'
    submit.disabled = true
    const cancel = document.createElement('button')
    cancel.type = 'button'
    cancel.className = 'personal-subscribe__cancel'
    cancel.textContent = 'Отмена'
    submitRow.append(captcha, submit, cancel)
    form.append(submitRow)

    const error = document.createElement('div')
    error.className = 'personal-subscribe__error'
    error.setAttribute('role', 'alert')
    error.hidden = true
    form.append(error)

    const syncCaptcha = () => {
        // submit.disabled = !captcha.classList.contains('checked')
        checkDisabled()
    }

    function checkDisabled(){
        submit.disabled = !captcha.classList.contains('checked')
    }

    captcha.addEventListener('captcha:verified', syncCaptcha)

    cancel.addEventListener('click', () => {
        form.hidden = true
        error.hidden = true
        const trigger = form.closest('.personal-filter')?.querySelector('.personal-filter__subscribe')
        if (trigger) trigger.setAttribute('aria-expanded', 'false')
    })

    form.addEventListener('submit', async (event) => {
        event.preventDefault()
        error.hidden = true
        submit.disabled = true
        try {
            const response = await fetch('/api/subscription', {
                method: 'POST',
                headers: {'Content-Type': 'application/json;charset=utf-8'},
                body: JSON.stringify({
                    email: email.value.trim(),
                    filter: item.url,
                    consent: consent.checked,
                    captchaToken: captcha.dataset.captchaToken || '',
                }),
            })
            const result = await response.json().catch(() => ({}))
            if (!response.ok) throw new Error(result.error || 'Не удалось оформить подписку')

            onSubscribed(email.value.trim())
        } catch (errorMessage) {
            error.textContent = errorMessage.message || 'Не удалось оформить подписку'
            error.hidden = false
        } finally {
            syncCaptcha()
        }
    })

    email.addEventListener('input', () => {
        error.hidden = true
    })

    return form
}

function renderItem(item) {
    const li = document.createElement('li')
    li.className = 'personal-filter'

    const text = document.createElement('div')
    text.className = 'personal-filter__text'

    const title = document.createElement('span')
    title.className = 'personal-filter__title'
    title.textContent = item.title
    text.append(title)

    if (item.details.length) {
        const details = document.createElement('span')
        details.className = 'personal-filter__details'
        details.textContent = item.details.join(', ')
        text.append(details)
    }

    const status = document.createElement('span')
    status.className = 'personal-filter__status'
    status.hidden = true
    text.append(status)

    const actions = document.createElement('div')
    actions.className = 'personal-filter__actions'

    const subscribe = document.createElement('button')
    subscribe.type = 'button'
    subscribe.className = 'personal-filter__subscribe'
    subscribe.textContent = 'Присылать на e-mail'
    subscribe.title = 'Присылать письмо, когда в подборке появятся новые автомобили'
    subscribe.setAttribute('aria-expanded', 'false')

    const link = document.createElement('a')
    link.className = 'personal-filter__button'
    link.href = item.url
    link.textContent = 'Открыть фильтр'

    const remove = document.createElement('button')
    remove.type = 'button'
    remove.className = 'personal-filter__delete'
    remove.title = 'Удалить фильтр'
    remove.setAttribute('aria-label', 'Удалить фильтр «' + item.title + '»')
    remove.textContent = 'Удалить'
    remove.addEventListener('click', () => {
        removeMyFilter(item.url)
        li.remove()
        const empty = document.querySelector('#my-filters-empty')
        if (empty && !list.children.length) empty.hidden = false
    })

    const form = buildSubscribeForm(item, (email) => {
        saveSubscription(item.url, email)
        form.remove()
        subscribe.remove()
        status.textContent = subscriptionStatusText(email)
        status.hidden = false
        if (window.sendMessage) window.sendMessage('Подписка оформлена — письмо-подтверждение отправлено')
    })

    subscribe.addEventListener('click', () => {
        const willOpen = form.hidden
        form.hidden = !willOpen
        subscribe.setAttribute('aria-expanded', String(willOpen))
        if (!willOpen) return
        // форма была скрыта, поэтому капчу запускаем только теперь — у неё уже есть размеры
        initCaptcha(form)
        form.querySelector('input[name="email"]').focus()
    })

    actions.append(subscribe, link, remove)
    li.append(text, actions, form)
    return li
}

document.addEventListener('DOMContentLoaded', async () => {
    const list = document.querySelector('#my-filters-list')
    if (!list) return

    const empty = document.querySelector('#my-filters-empty')
    const filters = getMyFilters()

    if (!filters.length) {
        if (empty) empty.hidden = false
        return
    }

    const described = await Promise.all(filters.map(url => describeFilter(url)))
    list.append(...described.map(renderItem))
    if (empty) empty.hidden = true

    // подписки, оформленные раньше на этом устройстве: показываем статус вместо кнопки
    const subscriptions = getSubscriptions()
    list.querySelectorAll('.personal-filter').forEach((li, index) => {
        const subscription = subscriptions[described[index].url]
        if (!subscription) return
        const subscribe = li.querySelector('.personal-filter__subscribe')
        if (subscribe) subscribe.remove()
        const status = li.querySelector('.personal-filter__status')
        if (status) {
            status.textContent = subscriptionStatusText(subscription.email)
            status.hidden = false
        }
    })

    // пришли с кнопки «Мои фильтры» в каталоге — сразу показываем список, а не личную комнату
    if (location.hash === '#my-filters-list') {
        // глобальный scroll-behavior: smooth не даёт прыгнуть к списку до первого кадра
        const html = document.documentElement
        const behavior = html.style.scrollBehavior
        html.style.scrollBehavior = 'auto'
        list.scrollIntoView({block: 'start'})
        html.style.scrollBehavior = behavior
    }
})
