// İnternetsiz kullanım ve yeni sürüm: service worker'ı izler; ana ekrandaki satırı ve Ayarlar'daki bölümü çizer.
import { dugme, el } from './ortak.js'

const SAAT = 3_600_000
const YANIT_SINIRI = 8000 // ms
const CIZIMLER = { 'cevrimdisi-satiri': cevrimdisiSatiri, 'cevrimdisi-bolumu': cevrimdisiBolumu }
let kayit
let durum = 'hazırlanıyor' // 'hazır' | 'hazırlanıyor' | 'kurulamadı'
let surum = '' // bu pencerede çalışan sürüm
let eskiKaldi = false // sürüm başka pencerede değişti, bu pencere eski kodla sürüyor
let sonSoru = 0
let sonBakis = 0

export function cevrimdisiBaslat() {
  kur()
  // İlk kurulumda sayfa sonradan denetime girer; bu sürüm değişikliği değildir.
  let denetleniyor = Boolean(navigator.serviceWorker?.controller)
  navigator.serviceWorker?.addEventListener('controllerchange', () => {
    eskiKaldi = denetleniyor
    denetleniyor = true
    satirlariCiz()
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden || !navigator.onLine || Date.now() - sonBakis < SAAT) return
    sonBakis = Date.now()
    kayit?.update().catch(() => {}) // ulaşılamadıysa sonra yine bakılır
  })
}

async function kur() {
  durumYaz('hazırlanıyor')
  sonBakis = Date.now() // kayıt, yeni sürüme kendisi de bakar
  try {
    // sw.js'in importScripts ile okuduğu sw-dosyalar.js HTTP önbelleğinden gelirse güncelleme fark edilmez.
    kayit = await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
    kayit.addEventListener('updatefound', kurulaniIzle)
    kurulaniIzle()
    await durumaBak()
  } catch (hata) {
    console.warn('Çevrimdışı kullanım açılamadı:', hata)
    durumYaz('kurulamadı')
  }
}

function kurulaniIzle() {
  for (const isci of [kayit.installing, kayit.waiting]) isci?.addEventListener('statechange', durumaBak)
}

async function durumaBak() {
  const soru = ++sonSoru
  if (!kayit.active) return durumYaz(kayit.installing || kayit.waiting ? 'hazırlanıyor' : 'kurulamadı')
  satirlariCiz() // yeni sürüm yanıtı beklemez
  const yanit = await durumSor(kayit.active)
  if (soru !== sonSoru) return // daha yenisi soruldu
  if (yanit) {
    surum ||= yanit.surum.slice(0, 7)
    durumYaz(yanit.hazir ? 'hazır' : 'kurulamadı')
  } else if (durum === 'hazırlanıyor') durumYaz('kurulamadı') // "Yeniden dene" yeniden sorar
}

// -> { surum, hazir }; süresinde yanıt gelmezse undefined
function durumSor(isci) {
  return new Promise(tamam => {
    const { port1, port2 } = new MessageChannel()
    const bitir = yanit => {
      clearTimeout(sayac)
      port1.close()
      tamam(yanit)
    }
    const sayac = setTimeout(bitir, YANIT_SINIRI)
    port1.onmessage = olay => bitir(olay.data)
    isci.postMessage('durum', [port2])
  })
}

function durumYaz(yeni) {
  durum = yeni
  satirlariCiz()
}

// Ekrandaki satır ya da bölüm varsa yerinde yenilenir; tur ekranında ikisi de yoktur.
function satirlariCiz() {
  for (const [sinif, ciz] of Object.entries(CIZIMLER)) document.querySelector(`.${sinif}`)?.replaceWith(ciz())
}

// Yalnız yapılacak bir şey varsa doludur.
export function cevrimdisiSatiri() {
  return el('div', { class: 'cevrimdisi-satiri' },
    yeniSurum() || (durum === 'kurulamadı' && satir('İnternetsiz kullanım kurulamadı.', 'Yeniden dene', kur)))
}

export function cevrimdisiBolumu() {
  const yazi = `İnternetsiz kullanım: ${durum}`
  const [, motor] = navigator.userAgent.match(/Chrome\/(\d+)/) ?? []
  const kunye = [surum && `Sürüm ${surum}`, motor && `Chrome ${motor}`].filter(Boolean).join(' · ')
  return el('div', { class: 'cevrimdisi-bolumu' },
    durum === 'kurulamadı' ? satir(yazi, 'Yeniden dene', kur) : el('p', {}, yazi),
    yeniSurum(),
    kunye && el('p', { class: 'kunye' }, kunye))
}

function yeniSurum() {
  return (eskiKaldi || (kayit?.active && kayit.waiting)) && satir('Yeni sürüm hazır.', 'Yenile', surumeGec)
}

function satir(metin, ad, islem) {
  return el('div', { class: 'hatirlatma' }, el('p', {}, metin), dugme(ad, islem, { class: 'yazi-dugme' }))
}

const yenidenAc = () => location.reload()

function surumeGec() {
  if (!kayit?.waiting) return yenidenAc() // başka pencerede geçilmiş
  navigator.serviceWorker.addEventListener('controllerchange', yenidenAc, { once: true })
  kayit.waiting.postMessage('gec')
}
