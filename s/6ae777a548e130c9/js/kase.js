// Kaşe izleri: kalıbı tuvale çizer, mürekkep motorundan geçirir, sonucu önbellekte tutar.
// Tuvalde yalnız alfa vardır; mürekkebin rengi CSS'teki "color" değerinden gelir (renklendir).
import { bransKimligi } from './branslar.js'
import { cizimliKalip, KALIPLAR, kisiselKalip } from './kaliplar.js'
import { resmiMurekkeple } from './murekkep.js'

const EN_COK_IZ = 60
const izler = new Map()
const cizimler = new Map()

function tuvalAc(en, boy, ozellikler) {
  const tuval = document.createElement('canvas')
  tuval.width = en
  tuval.height = boy
  return [tuval, tuval.getContext('2d', ozellikler)]
}

// Mürekkep hesabı işçide döner; işçi açılamazsa burada yapılır.
const bekleyenler = new Map()
let isci
let sira = 0

function isciAl() {
  if (isci !== undefined) return isci
  try {
    isci = new Worker(new URL('murekkepIsci.js', import.meta.url), { type: 'module' })
    isci.addEventListener('message', ({ data: { no, veri } }) => {
      bekleyenler.get(no)?.coz(veri)
      bekleyenler.delete(no)
    })
    isci.addEventListener('error', () => {
      isci = null
      for (const { basaDon } of bekleyenler.values()) basaDon()
      bekleyenler.clear()
    })
  } catch {
    isci = null
  }
  return isci
}

function murekkebeBas(tuval, c, secenekler) {
  const { width: en, height: boy } = tuval
  const oku = () => c.getImageData(0, 0, en, boy)
  const burada = () => {
    const resim = oku()
    resmiMurekkeple(resim.data, en, boy, secenekler)
    return resim.data
  }
  return new Promise((coz, reddet) => {
    const basaDon = () => {
      try {
        coz(burada())
      } catch (hata) {
        reddet(hata)
      }
    }
    if (!isciAl()) return basaDon()
    const { data: veri } = oku()
    const no = ++sira
    bekleyenler.set(no, { coz, basaDon })
    try {
      isci.postMessage({ no, veri, en, boy, secenekler }, [veri.buffer])
    } catch {
      bekleyenler.delete(no)
      basaDon()
    }
  }).then(veri => c.putImageData(new ImageData(veri, en, boy), 0, 0))
}

async function izHesapla({ w, h, en, pay, olcek, ciz, murekkep }) {
  const oran = en * olcek / w
  const bosluk = Math.round(pay * olcek)
  const [tuval, c] = tuvalAc(Math.round(w * oran) + 2 * bosluk, Math.round(h * oran) + 2 * bosluk, { willReadFrequently: true })
  c.setTransform(oran, 0, 0, oran, bosluk, bosluk)
  c.lineJoin = 'round'
  ciz(c)
  await murekkebeBas(tuval, c, { olcek, ...murekkep })
  return { tuval, en: tuval.width / olcek, boy: tuval.height / olcek }
}

// Aynı kaşe aynı boyutta bir kez hesaplanır; her çağrı ekrana konacak yeni bir kopya verir.
// w, h: kalıp birimi; en: ekrandaki genişlik (px); pay: kenarda mürekkebin taşacağı boşluk (px).
// -> { tuval, en, boy, kalip } (en ve boy: pay dahil CSS pikseli; kalip: lastiğin kendi ölçüsü)
async function izBas({ ad, w, h, en, ciz, pay = 5, olcek = Math.min(2, Math.max(1.5, devicePixelRatio)), ...murekkep }) {
  const anahtar = JSON.stringify([ad, w, h, en, pay, olcek, murekkep])
  const hesap = izler.get(anahtar) ?? izHesapla({ w, h, en, pay, olcek, ciz, murekkep })
  // Sona alınan en yeni sayılır; sınır aşılınca en eski iz atılır.
  izler.delete(anahtar)
  izler.set(anahtar, hesap)
  // Başarısız hesap saklanmaz: sonraki çağrı yeniden dener.
  hesap.catch(() => izler.get(anahtar) === hesap && izler.delete(anahtar))
  if (izler.size > EN_COK_IZ) izler.delete(izler.keys().next().value)

  const iz = await hesap
  const [kopya, c] = tuvalAc(iz.tuval.width, iz.tuval.height)
  c.drawImage(iz.tuval, 0, 0)
  kopya.className = 'iz'
  kopya.setAttribute('aria-hidden', 'true')
  kopya.style.width = `${iz.en}px`
  kopya.style.height = `${iz.boy}px`
  return { tuval: kopya, en: iz.en, boy: iz.boy, kalip: { en, boy: h * en / w } }
}

// Sayfaya konmuş izi, bulunduğu yerdeki mürekkep rengine boyar. Tema değişince yeniden çağrılır.
export function renklendir(tuval) {
  const c = tuval.getContext('2d')
  c.globalCompositeOperation = 'source-in'
  c.fillStyle = getComputedStyle(tuval).color
  c.fillRect(0, 0, tuval.width, tuval.height)
}

export function izleriRenklendir() {
  document.querySelectorAll('canvas.iz').forEach(renklendir)
}

// Branş çizimi: alfa kanalı kaşenin maskesidir. Dosya yoksa null; o zaman yazılı kalıp kullanılır.
function cizimYukle(ad) {
  if (!cizimler.has(ad)) {
    const resim = new Image()
    resim.src = new URL(`../ikonlar/brans/${ad}.webp`, import.meta.url).href
    cizimler.set(ad, resim.decode().then(() => resim, () => null))
  }
  return cizimler.get(ad)
}

function buyuk(metin) {
  return metin.toLocaleUpperCase('tr')
}

// Uzun adı iki dengeli satıra böler.
function satirlar(ad) {
  const kelimeler = buyuk(ad).split(' ')
  if (ad.length < 14 || kelimeler.length < 2) return [kelimeler.join(' ')]
  const farklar = kelimeler.slice(1).map((_, i) =>
    Math.abs(kelimeler.slice(0, i + 1).join(' ').length - kelimeler.slice(i + 1).join(' ').length))
  const kesim = farklar.indexOf(Math.min(...farklar)) + 1
  return [kelimeler.slice(0, kesim).join(' '), kelimeler.slice(kesim).join(' ')]
}

// Branşlar ekranındaki kaşe; öğrenildikçe mürekkebi koyulaşır. sigdir: { en, boy } (px)
export async function bransKasesi(brans, { ogrenilen, toplam, sigdir }) {
  const kimlik = bransKimligi(brans)
  const alt = kimlik.no ? `NO ${kimlik.no}` : ''
  const dolu = Math.min(1, .25 + 1.2 * ogrenilen / toplam)
  const resim = kimlik.cizim && await cizimYukle(kimlik.cizim)
  const { w, h, ciz, leke } = resim
    ? { w: 200, h: 200, ciz: cizimliKalip(kimlik.kalip, resim, buyuk(kimlik.kisa)), leke: .5 }
    : yaziliKalip(KALIPLAR[kimlik.kalip], kimlik.no ? null : satirlar(brans), alt)
  const en = Math.floor(Math.min(sigdir.en, sigdir.boy * w / h))
  return izBas({ ad: `brans:${brans}:${Boolean(resim)}`, w, h, en, ciz, dolu, leke, tohum: kimlik.no * 3 + 2 })
}

function yaziliKalip({ w, h, ana, ciz }, baskaAd, alt) {
  return { w, h, ciz: c => ciz(c, baskaAd ?? ana, alt, false), leke: 1 }
}

// Doğru cevabın kaşesinin ekrandaki ölçüsü.
export function onayOlcusu(brans) {
  const { w, h } = KALIPLAR[bransKimligi(brans).kalip]
  const en = w >= 190 ? 176 : 148
  return { en, boy: h * en / w }
}

// Doğru cevabın kaşesi; olcek: yer darsa küçültmek için.
export function onayKasesi(brans, basilis, olcek = 1) {
  const { kisa, kalip: ad } = bransKimligi(brans)
  const kalip = KALIPLAR[ad]
  return izBas({
    ad: `onay:${brans}`, w: kalip.w, h: kalip.h, en: Math.round(onayOlcusu(brans).en * olcek), dolu: .96, tohum: basilis % 3 + 2,
    ciz: c => kalip.ciz(c, ['DOĞRU'], buyuk(kisa), true),
  })
}

// Kişinin kendi kaşesi; içindeki bütün sayılar dışarıdan gelir.
export function kisiselKase(en, { ogrenilen, toplamSoru, turSayisi, tarih }) {
  const tarihYazisi = buyuk(new Date(tarih).toLocaleDateString('tr', { day: 'numeric', month: 'short', year: 'numeric' }))
  const bilgi = { ogrenilen, toplam: toplamSoru, turSayisi, tarihYazisi }
  return izBas({ ad: `kisisel:${JSON.stringify(bilgi)}`, w: 320, h: 320, en, tohum: 7, dolu: .9, ciz: kisiselKalip(bilgi) })
}
