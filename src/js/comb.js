import {loadCities, resolveSelectedCity, applyPageCity, suggestDetectedCity} from "@/js/cities.js"

let option_div = document.querySelector('.comb__items');
let comb_field = document.querySelector('.comb_field');
let select_div = document.querySelector('.comb__selected');
let cityButton = document.querySelector('.footer-city-button');
let cityB_contacts = document.querySelector('#city-contacts')
let comb_arrow = document.querySelector('.comb_field img');
let mySwiper = document.querySelector('.mySwiper')

// на странице города фиксируем его как выбранный — дальше всё читает localStorage
applyPageCity();
let selectedCity = localStorage.getItem('selectedCity');

if (option_div) option_div.innerHTML = ''

if (comb_field) {
  select_div.innerHTML = selectedCity || 'Россия';
  document.addEventListener('click', () => openOptions(false));
  comb_field.addEventListener('click', event => openComb(event));
  option_div.addEventListener('click', event => getCity(event));

  loadCities()
    .then(async cities => {
      option_div.innerHTML = cities
        .map(city => `<div class="comb__item">${city}</div>`)
        .join('')

      const actual = await resolveSelectedCity(cities)
      if (actual !== (selectedCity || 'Россия')) {
        applyCity(actual)
        return
      }
      // город ещё не задан — на главной предлагаем определённый по IP
      if (actual === 'Россия') suggestDetectedCity(cities, applyCity)
    })
    .catch(error => console.error(error))
}

function applyCity(city) {
  selectedCity = city
  select_div.innerHTML = city
  if (cityButton) cityButton.innerHTML = city
  if (cityB_contacts) cityB_contacts.innerHTML = city
  window.setCity && window.setCity(city)
}

function getCity(e) {
  let val = e.target.innerText;
  if (val.length > 30) return false;
  select_div.innerHTML = cityButton.innerHTML = val
  if (cityB_contacts) cityB_contacts.innerHTML = val
  localStorage.setItem('selectedCity', val);
  window.setCity && window.setCity(val)
}

function openComb(e) {
  openOptions(option_div.style.display !== 'block');
  e.stopPropagation();
}

function openOptions(isOpen) {
  if (option_div) option_div.style.display = isOpen ? 'block' : 'none';
  if (comb_arrow) comb_arrow.style.rotate = isOpen ? '180deg' : '0deg';
  if (mySwiper) mySwiper.style.zIndex = isOpen ? -1 : 0
}
