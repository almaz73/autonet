import {checkDeletedCars} from "@/js/global-func.js";
import {fill} from "@/js/filter/cards.js";

window.addFavorite = function (val) {
    let currentCar = window.favorCars && window.favorCars.find(el => el.id === val)
    let cars = getFavoriteCars()
    let favoriteButton = document.querySelector("#favoriteId_" + val)
    let isChosen = favoriteButton.classList.contains('chosen')
    let isExist = cars.find(el => el && el.id === val)

    if (!isChosen) {
        favoriteButton.classList.add('chosen')
        if (!isExist) cars.push(currentCar)
    } else if (location.pathname === '/personal/favorite-cars/') {
        favoriteButton.classList.remove('chosen')
        cars = cars.filter(el => el.id !== val)

        localStorage.setItem('FavoriteCars', JSON.stringify(cars))
        location.reload()
    } else {
        location.href = '/personal/favorite-cars/'
    }

    if (cars) {
        cars = cars.filter(el => el)
        localStorage.setItem('FavoriteCars', JSON.stringify(cars))
        initFavotite(cars)
    }
    showCountButton(cars)
}

document.addEventListener('DOMContentLoaded', () => {
    console.log('11 = ',11)
    let bt = document.querySelector('#noFavotite')
    let noFavotiteDelete = document.querySelector('#noFavotiteDelete')
    if (!bt) return false
    let cars = getFavoriteCars()
    if (!cars.length) {
        bt.style.display = 'block'
        noFavotiteDelete.style.display = 'none'
    }
    else bt.style.display = 'none'

    setTimeout(()=>document.querySelector('.abdul').style.display='none')
    console.log('3333 = ',222222)
})

export function initFavotite(cars_) {
    let cars = cars_ || getFavoriteCars()
    cars.forEach(el => {
        let favoriteButton = el && document.querySelector("#favoriteId_" + el.id)
        if (favoriteButton) favoriteButton.classList.add('chosen')
    })

   // showPreloader(false)
}

function getFavoriteCars() {
    let cars = localStorage.getItem('FavoriteCars')
    if (cars) cars = JSON.parse(cars)
    else cars = []
    showCountButton(cars)
    return cars
}

window.deleteAllFavoriteCar = function () {
    localStorage.setItem('FavoriteCars', JSON.stringify([]))
    location.reload()
}

function showCountButton(cars) {
    let countDiv = document.querySelector('#favoriteCount')
    if (countDiv && cars.length) {
        countDiv.innerHTML = '<img src="/st/icons/penta.svg" alt="">' + cars.length
        countDiv.style.display = 'flex'
    } else if (countDiv) countDiv.style.display = 'none'
}
if (location.pathname === '/personal/favorite-cars/') checkDeletedCars(getFavoriteCars(), fill)
window.initFavotite = initFavotite
setTimeout(initFavotite)