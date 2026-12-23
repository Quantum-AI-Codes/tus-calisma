import { depoAc } from './depo.js'
import { KullaniciHatasi } from './hata.js'
import { kalemSesiniIsit, sesCal } from './ses.js'
import { gunBasi } from './tekrar.js'
import { anaEkrani } from './ekranlar/ana.js'
import { ayarlarEkrani } from './ekranlar/ayarlar.js'
import { branslarEkrani } from './ekranlar/branslar.js'
import { cevrimdisiBaslat } from './ekranlar/cevrimdisi.js'
import { ilerlemeEkrani } from './ekranlar/ilerleme.js'
import { kurmaBaslat } from './ekranlar/kurma.js'
import { kurulumEkrani } from './ekranlar/kurulum.js'
import { yaprakKopar } from './ekranlar/hareket.js'
import { ayarlariUygula, bildir, bosKalinca, dugme, el, git, hataGoster, renkleriYenile, temaUygula } from './ekranlar/ortak.js'
import { simge } from './ekranlar/simge.js'
import { turEkrani } from './ekranlar/tur.js'
import { yarimTur } from './ekranlar/turBaslat.js'
import { gorselYukle } from './nesneler.js'

const EKRANLAR = {
  '#/': anaEkrani,
  '#/tur': turEkrani,
  '#/branslar': branslarEkrani,
  '#/ilerleme': ilerlemeEkrani,
  '#/ayarlar': ayarlarEkrani,
}
const GEZINTI = [
  ['#/', 'Ana ekran', 'ana'],
  ['#/branslar', 'Branşlar', 'branslar'],
  ['#/ilerleme', 'İlerleme', 'ilerleme'],
  ['#/ayarlar', 'Ayarlar', 'ayarlar'],
]

const main = document.getElementById('ekran')
const gezinti = document.getElementById('gezinti')
let depo
let sonCizim = 0
let cizilenGun = 0
let boyutDegisti // açık ekran genişlik değişimini kendi karşılıyorsa

async function ekraniCiz() {
  const cizim = ++sonCizim
  try {
    let ekran = EKRANLAR[location.hash] ?? anaEkrani
    const paketVar = (await depo.paketler()).length > 0
    if (!paketVar && ekran !== ayarlarEkrani) ekran = kurulumEkrani

    const sayfa = await ekran(depo)
    // Beklerken başka ekrana geçildiyse eski ekranı üstüne yazma.
    if (cizim !== sonCizim || !sayfa) return

    const goster = () => {
      if (cizim === sonCizim) sayfayiKoy(ekran, sayfa)
    }
    // Turda her yeni soru, reçete bloğunun bir sonraki yaprağıdır.
    if (ekran === turEkrani && cizilenGun) {
      sesCal('yaprak')
      await yaprakKopar(goster)
    } else goster()
  } catch (hata) {
    if (!cizilenGun && window.acilis) return window.acilis.hata(hata) // ilk ekran gelmedi
    hataGoster(hata)
  }
}

// Ekran işlevleri { ad, icerik, renk, yerlesince, boyutDegisti } döndürür.
// renk: reçete rengi (css: data-renk). yerlesince: ölçü isteyen işler, öğeler sayfaya konduktan sonra çalışır.
function sayfayiKoy(ekran, { ad, icerik, renk = '', yerlesince, boyutDegisti: degisince }) {
  boyutDegisti = degisince
  Object.assign(document.documentElement.dataset, { ekran: ad, renk })
  main.replaceChildren(...icerik.filter(Boolean))
  gezintiyiCiz(ekran)
  window.acilis?.bitti()
  cizilenGun = gunBasi(Date.now())
  window.scrollTo(0, 0)
  main.querySelector('h1').focus({ preventScroll: true })
  yerlesince?.()
  renkleriYenile()
}

function gezintiyiCiz(ekran) {
  gezinti.hidden = ekran === turEkrani || ekran === kurulumEkrani
  gezinti.replaceChildren(...GEZINTI.map(([yol, ad, cizim]) =>
    dugme([simge(cizim), ad], () => git(yol), { 'aria-current': EKRANLAR[yol] === ekran && 'page' })))
}

window.addEventListener('hashchange', () => {
  bildir('')
  document.querySelector('dialog[open]')?.close()
  ekraniCiz()
})
window.addEventListener('yenile', ekraniCiz)
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => temaUygula())

// Kaşeler ekran genişliğine göre çizilir: telefon dönünce ya da pencere değişince yeniden bas.
let cizilenEn = window.innerWidth
window.addEventListener('resize', () => {
  if (cizilenEn === window.innerWidth) return
  cizilenEn = window.innerWidth
  if (boyutDegisti) boyutDegisti()
  else if (cizilenGun && location.hash !== '#/tur') ekraniCiz()
})

// Uygulama ertesi güne kadar açık kaldıysa bugünün sayıları eskimiştir.
document.addEventListener('visibilitychange', () => {
  const gunDegisti = cizilenGun && cizilenGun !== gunBasi(Date.now())
  if (!document.hidden && gunDegisti && location.hash !== '#/tur') ekraniCiz()
})

// Kaşelerin yazısı tuvale çizilir: yazı tipi gelmeden çizilen kaşe öyle kalır. Gelmezse yedek yazı tipiyle sürer.
function yaziTipleriniBekle() {
  return Promise.race([
    Promise.all([document.fonts.load('850 40px Archivo', 'DOĞRUİŞ'), document.fonts.load('1em "Source Sans 3"', 'ağşı')]).catch(() => {}),
    new Promise(tamam => setTimeout(tamam, 1500)),
  ])
}

async function basla() {
  temaUygula('sistem') // seçilen tema depodan gelene kadar
  try {
    depo = await depoAc()
    await ayarlariUygula(depo)
    await yaziTipleriniBekle()
  } catch (hata) {
    console.error(hata)
    document.documentElement.dataset.ekran = 'acilamadi'
    main.replaceChildren(
      el('h1', {}, 'Veriler açılamadı'),
      el('p', {}, hata instanceof KullaniciHatasi ? hata.message : 'Uygulamayı kapatıp yeniden aç. Gizli sekmede açtıysan normal sekmede dene.'),
      dugme('Yeniden dene', () => location.reload(), { class: 'asil' }),
    )
    window.acilis?.bitti()
    return
  }

  kurmaBaslat(depo)
  // İlk basışta ve ilk imzada görsel ve ses beklenmesin.
  bosKalinca(() => {
    for (const ad of ['kase', 'kalem']) gorselYukle(ad).catch(() => {})
    kalemSesiniIsit()
  })
  if (location.hash === '' || location.hash === '#/') {
    history.replaceState(null, '', '#/')
    if (await yarimTur(depo)) return git('#/tur')
  }
  await ekraniCiz()
}

basla()
cevrimdisiBaslat()
