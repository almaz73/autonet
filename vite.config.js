import { defineConfig } from 'vite'
import { resolve } from 'path'
import { fileURLToPath, URL } from 'node:url'
import handlebars from 'vite-plugin-handlebars'
import liveReload from 'vite-plugin-live-reload'
let devDir = '../front' // 'dict'
let __dirname = import.meta.dirname
// devDir = 'dict'

// счётчик ставим на все страницы сайта
const PIXEL = `<!-- Pixel -->
<script type="text/javascript">
    (function (d, w) {
        var n = d.getElementsByTagName("script")[0],
            s = d.createElement("script");
        s.type = "text/javascript";
        s.async = true;
        s.src = "https://qoopler.ru/index.php?ref=" + d.referrer + "&page=" + encodeURIComponent(w.location.href);
        // на странице без других скриптов вставлять некуда — тогда добавляем в head
        if (n && n.parentNode) n.parentNode.insertBefore(s, n);
        else d.head.appendChild(s);
    })(document, window);
</script>
<!-- /Pixel -->`

const THEME_INIT = `<script>
    (function () {
        try {
            var mode = localStorage.getItem('THEME_MODE');
            if (mode !== 'light' && mode !== 'dark' && mode !== 'auto') mode = 'light';
            var theme = mode;
            if (mode === 'auto') {
                theme = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
            }
            var root = document.documentElement;
            root.dataset.themeMode = mode;
            root.dataset.theme = theme;
            root.style.colorScheme = theme;
        } catch (e) {
            document.documentElement.dataset.themeMode = 'light';
            document.documentElement.dataset.theme = 'light';
        }
    })();
</script>`

const pixelPlugin = {
    name: 'autonet-pixel',
    transformIndexHtml(html) {
        const withTheme = html.replace(/<head([^>]*)>/i, (match) => `${match}\n${THEME_INIT}`)
        return withTheme.replace(/<\/body>/i, `${PIXEL}\n</body>`)
    },
}
const pages = {
    main: resolve(__dirname, 'index.html'),
    privacyPolicy: resolve(__dirname, './privacy-policy/index.html'),
    agreement: resolve(__dirname, './privacy-policy/agreement.html'),
    _404: resolve(__dirname, '404.html'),
    documents: resolve(__dirname, 'documents/index.html'),
    cars: resolve(__dirname, './cars/index.html'),
    vykup: resolve(__dirname, './services/vykup/index.html'),
    tyres: resolve(__dirname, './tyres/index.html'),
    car: resolve(__dirname, './cars/car.html'),
    podbor: resolve(__dirname, './services/autopodbor/index.html'),
    promo: resolve(__dirname, './promo/index.html'),
    about: resolve(__dirname, './about-the-company/index.html'),

    franshiza: resolve(__dirname, './franshiza/index.html'),
    contacts: resolve(__dirname, './contacts/index.html'),
    vacancy: resolve(__dirname, './work-in-autosite/index.html'),
    services: resolve(__dirname, './services/index.html'),
    insurance: resolve(__dirname, './services/insurance/index.html'),
    landlords: resolve(__dirname, './landlords/index.html'),
    crediting: resolve(__dirname, './services/crediting/index.html'),
    shinny: resolve(__dirname, './services/shinnyy-centr/index.html'),
    osmotr: resolve(__dirname, './services/tehnicheskiy-osmotr/index.html'),
    obsluzh: resolve(__dirname, './services/servisnoe-obsluzhivanie/index.html'),
    remont: resolve(__dirname, './services/remont-dvigatel/index.html'),
    akpp: resolve(__dirname, './services/remont-akpp/index.html'),
    masla: resolve(__dirname, './services/zamena-masla/index.html'),
    compared: resolve(__dirname, './personal/list-compared/index.html'),
    favorite: resolve(__dirname, './personal/favorite-cars/index.html'),
    personalRoom: resolve(__dirname, './personal/personal-page.html'),
    visits: resolve(__dirname, './personal/visits/index.html'),
    myFilters: resolve(__dirname, './personal/my-filters/index.html'),
    reserve: resolve(__dirname, './reserve/index.html'),

    // страницы телеграм-канала: ссылка из шапки ведёт на /tg/
    tg: resolve(__dirname, './tg/index.html'),
    tg_0121: resolve(__dirname, './tg/tg_0121.html'),
    tg_0483: resolve(__dirname, './tg/tg_0483.html'),
    tg_0800: resolve(__dirname, './tg/tg_0800.html'),
    tg_0804: resolve(__dirname, './tg/tg_0804.html'),
    tg_0873: resolve(__dirname, './tg/tg_0873.html'),
    tg_1014: resolve(__dirname, './tg/tg_1014.html'),
    tg_1183: resolve(__dirname, './tg/tg_1183.html'),
    tg_1518: resolve(__dirname, './tg/tg_1518.html'),
    tg_2344: resolve(__dirname, './tg/tg_2344.html'),
    tg_2345: resolve(__dirname, './tg/tg_2345.html'),
    tg_2347: resolve(__dirname, './tg/tg_2347.html'),
    tg_4758: resolve(__dirname, './tg/tg_4758.html'),
    tg_5302: resolve(__dirname, './tg/tg_5302.html'),
    tg_5606: resolve(__dirname, './tg/tg_5606.html'),
    tg_7779: resolve(__dirname, './tg/tg_7779.html'),
    tg_8948: resolve(__dirname, './tg/tg_8948.html'),
    tg_9337: resolve(__dirname, './tg/tg_9337.html'),
    tg_9656: resolve(__dirname, './tg/tg_9656.html'),
    tg_9729: resolve(__dirname, './tg/tg_9729.html'),
    tg_9731: resolve(__dirname, './tg/tg_9731.html'),

    // fids: resolve(__dirname, './fids/autoset1.xml'),
}
// Превращаем пути в массив имен файлов для проверки (index.html, admin.html)
// const allowedHtmlFiles = Object.values(pages).map(p => p.split('/').pop());

export default defineConfig({
	server: {
		port: 9173,
		proxy: {
			'/api': {
                target: 'http://localhost:3000',
                changeOrigin: true,
			},
		},
	},
	plugins: [
		pixelPlugin,
		handlebars({
			compileOptions: {
				// Example config option: avoid auto-indenting partials
				preventIndent: true,
			},
			partialDirectory: resolve(__dirname, 'src/partials'),
			reloadOnPartialChange: true,
		}),
		liveReload(resolve(__dirname, 'src/partials/**/*'), { alwaysReload: true }),
	],
	base: '/',
	build: {
		rollupOptions: {
			input: pages,
		},

		outDir: devDir, // Выходная папка
		chunkSizeWarningLimit: 1000, // Sets the warning limit to 1000 kB (1MB)
        manifest: true, // Создаст manifest.json в папке сборки
	},
	resolve: {
		alias: {
			'@': fileURLToPath(new URL('./src', import.meta.url)),
		},
	},
})
