// Kâğıttaki kişisel kaşe izi ve üstüne taşan imza: iki ana ekranda ve epikrizde aynıdır.
import { imzayiHazirla, dilimCiz, sonuncu } from '../imza.js'
import { kisiselKase } from '../kase.js'
import { sesCal, titret } from '../ses.js'
import { KASE_INIS, kaseIndir, nesne, sakin } from './hareket.js'
import { IMZA_KALINLIGI, imzaAt, kalemTuvali } from './imzaAt.js'
import { dugme, el, yenile } from './ortak.js'

const KALEM_BOYU = 236 // kâğıdın yanında gerçek bir kalem kadar
const KALEM_GELIS = 130
const ACI = -7

let yazilacak = false // tur bitti: ana ekrana ilk dönüşte imza yeniden yazılır

export const imzaBeklet = () => { yazilacak = true }
export function imzaSirasi() {
  const sonuc = yazilacak
  yazilacak = false
  return sonuc
}

// durum: ozet() çıktısı, imza: imzaOku() çıktısı. -> { oge, kaseyiBas, imzala }
export function kaseVeImza(depo, { durum, tarih, imza }) {
  const kaseYeri = dugme('', () => kaseyiBas({ canli: true }), {
    class: 'kase-yeri',
    'aria-label': `Kaşen: ${durum.ogrenilen} soru öğrenildi, toplam ${durum.toplamSoru}. ${durum.turSayisi} tur çözüldü.`,
  })
  const imzaYeri = el('div', { class: 'imza-kutusu' })
  const oge = el('div', { class: 'kase-imza' }, kaseYeri, el('span', { class: 'imza-cizgisi', 'aria-hidden': 'true' }, 'İmza'), imzaYeri)

  if (imza) {
    imzaYeri.append(dugme('', () => imzala(true), { class: 'imza', 'aria-label': 'İmzan' }))
  } else {
    imzaYeri.append(dugme('İmzanı at', async () => {
      const yeni = await imzaAt(depo)
      if (!yeni) return
      if (!oge.isConnected) return yenile() // pencere açıkken ekran yeniden çizilmiş (telefon dönmüş)
      imza = yeni
      imzaYeri.replaceChildren(dugme('', () => imzala(true), { class: 'imza', 'aria-label': 'İmzan' }))
      imzaYeri.firstChild.focus({ preventScroll: true })
      imzala(true)
    }, { class: 'imza-at yazi-dugme' }))
  }

  // canli değilse iz doğrudan görünür.
  async function kaseyiBas({ canli, sarsilan, degince = () => {} }) {
    // Açılışta önce ekran görünsün, kaşenin çizimi ayrı bir iş olsun.
    if (!canli) await new Promise(devam => requestAnimationFrame(() => setTimeout(devam)))
    const en = kaseYeri.offsetWidth
    const iz = await kisiselKase(en, { ...durum, tarih })
    if (!kaseYeri.isConnected) return
    kaseYeri.querySelector('.kase')?.remove()
    kaseIndir({ yer: kaseYeri, iz, x: 0, y: 0, aci: ACI, yukseklik: .5, canli, sarsilan, degince() {
      titret(14)
      degince()
    } })
    if (canli) sesCal('kase', sakin() ? 0 : KASE_INIS, durum.turSayisi)
  }

  function imzala(canli) {
    if (imza) imzaYaz(imzaYeri.firstChild, imza, canli)
  }

  return { oge, kaseyiBas, imzala }
}

// canli: atıldığı hareketle ve ritimle yazılır, kalemin ucu çizgiyi izler.
function imzaYaz(yer, imza, canli) {
  yer.replaceChildren()
  const [en, boy] = [yer.clientWidth, yer.clientHeight]
  const [tuval, c] = kalemTuvali(en, boy)
  tuval.className = 'imza-izi'
  yer.append(tuval)
  const { sure, cizgiler } = imzayiHazirla(imza, { en: en - 8, boy: boy - 8 })
  c.translate(4, 4)
  if (!canli || sakin()) {
    for (const { dilimler } of cizgiler) for (const dilim of dilimler) dilimCiz(c, dilim, IMZA_KALINLIGI)
    return
  }

  const kalem = nesne('kalem', 'kalem-nesnesi')
  kalem.style.width = `${KALEM_BOYU}px`
  yer.append(kalem)
  const konum = (x, y) => `translate(${x + 4}px, ${y + 4 - KALEM_BOYU}px)`
  const uclar = cizgiler.map(({ dilimler }) => ({ bas: dilimler[0], son: sonuncu(dilimler) }))
  const ilk = uclar[0].bas
  kalem.style.transform = konum(ilk.x0, ilk.y0)
  kalem.animate([{ transform: konum(ilk.x0 + 26, ilk.y0 - 34), opacity: 0 }, { transform: konum(ilk.x0, ilk.y0), opacity: 1 }],
    { duration: KALEM_GELIS, easing: 'ease-out' })
  sesCal('imza', KALEM_GELIS, cizgiler)

  const baslangic = performance.now() + KALEM_GELIS
  let sira = 0
  let dilimSirasi = 0
  requestAnimationFrame(function kare(simdi) {
    if (!tuval.isConnected) return
    const gecen = simdi - baslangic
    let son
    while (sira < cizgiler.length) {
      const { dilimler } = cizgiler[sira]
      while (dilimSirasi < dilimler.length && dilimler[dilimSirasi].t <= gecen) {
        son = dilimler[dilimSirasi++]
        dilimCiz(c, son, IMZA_KALINLIGI)
      }
      if (dilimSirasi < dilimler.length) break
      sira++
      dilimSirasi = 0
    }
    if (son) kalem.style.transform = konum(son.x1, son.y1)
    else if (sira > 0 && sira < cizgiler.length && dilimSirasi === 0) {
      // Kalem havada, sonraki çizginin başına gider.
      const { son: onceki } = uclar[sira - 1]
      const { bas } = uclar[sira]
      const pay = Math.min(1, Math.max(0, (gecen - cizgiler[sira - 1].son) / Math.max(1, cizgiler[sira].bas - cizgiler[sira - 1].son)))
      const kalkis = 7 * Math.sin(Math.PI * pay)
      kalem.style.transform = konum(onceki.x1 + (bas.x0 - onceki.x1) * pay + kalkis, onceki.y1 + (bas.y0 - onceki.y1) * pay - kalkis)
    }
    if (gecen < sure || sira < cizgiler.length) return requestAnimationFrame(kare)
    const { x1, y1 } = sonuncu(uclar).son
    kalem.animate([{ transform: konum(x1, y1), opacity: 1 }, { transform: konum(x1 + 12, y1 - 20), opacity: 1, offset: .4 }, { transform: konum(x1 + 70, y1 - 96), opacity: 0 }],
      { duration: 380, easing: 'ease-in', fill: 'forwards' }).onfinish = () => kalem.remove()
  })
}
