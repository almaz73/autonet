const STORAGE_KEY = 'THEME_MODE';
const MODES = ['light', 'dark', 'auto'];
const media = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
let transitionTimer = null;

function normalizeMode(value) {
    return MODES.includes(value) ? value : 'light';
}

function getStoredMode() {
    try {
        return normalizeMode(localStorage.getItem(STORAGE_KEY));
    } catch (e) {
        return 'light';
    }
}

function resolveTheme(mode) {
    if (mode === 'auto') return media && media.matches ? 'dark' : 'light';
    return mode;
}

function syncSwitch(mode) {
    document.querySelectorAll('.theme-switch').forEach(switcher => {
        switcher.dataset.active = mode;
    });
    document.querySelectorAll('.theme-switch__button').forEach(button => {
        const active = normalizeMode(button.dataset.themeMode) === mode;
        button.classList.toggle('active', active);
        button.setAttribute('aria-pressed', String(active));
    });
}

function startTransition() {
    const root = document.documentElement;
    root.classList.add('theme-transition');
    clearTimeout(transitionTimer);
    transitionTimer = setTimeout(() => root.classList.remove('theme-transition'), 420);
}

function applyTheme(mode, { animate = false } = {}) {
    const normalized = normalizeMode(mode);
    const theme = resolveTheme(normalized);
    const root = document.documentElement;
    const changed = root.dataset.theme !== theme || root.dataset.themeMode !== normalized;

    if (animate && changed) startTransition();

    root.dataset.themeMode = normalized;
    root.dataset.theme = theme;
    root.style.colorScheme = theme;
    syncSwitch(normalized);
}

export function initTheme() {
    applyTheme(getStoredMode());

    document.addEventListener('click', (event) => {
        const button = event.target instanceof Element && event.target.closest('.theme-switch__button');
        if (!button) return;
        const mode = normalizeMode(button.dataset.themeMode);
        try {
            localStorage.setItem(STORAGE_KEY, mode);
        } catch (e) {}
        applyTheme(mode, { animate: true });
        if (window.close_all) window.close_all();
    });

    if (media) {
        const onSystemChange = () => {
            if (document.documentElement.dataset.themeMode === 'auto') {
                applyTheme('auto', { animate: true });
            }
        };
        if (media.addEventListener) media.addEventListener('change', onSystemChange);
        else if (media.addListener) media.addListener(onSystemChange);
    }

    window.addEventListener('storage', (event) => {
        if (event.key !== STORAGE_KEY) return;
        applyTheme(getStoredMode(), { animate: true });
    });
}

initTheme();
