// Kâğıttaki kişisel kaşe izi ve sağ altındaki çizgiye oturan imza: ana ekranda ve epikrizde aynıdır.
import { imzayiHazirla, dilimCiz, sonuncu } from '../imza.js'
import { kisiselKase } from '../kase.js'
import { imzaSesi, sesCal, titret } from '../ses.js'
import { KASE_INIS, kaseIndir, nesne, sakin } from './hareket.js'
import { imzaAt, imzaKalinligi, kalemTuvali } from './imzaAt.js'
import { dugme, el, yenile } from './ortak.js'

const KALEM_BOYU = 236 // kâğıdın yanında gerçek bir kalem kadar
const KALEM_GELIS = 130
const ACI = -7
const KASE_ARASI = 7 // imza kaşeye bundan çok yaklaşmaz (px)
const IMZA_PAYI = 5 // imzanın çevresinde, kalem kalınlığı ve dokunma için (px)
const EN_COK_SARKMA = 18 // imzanın kuyruğu çizginin altına en çok bu kadar iner (px)
const EN_COK_BUYUTME = .3 // küçük atılmış imza dev gibi büyümesin
const EN_AZ_OLCU = 24 // ama nokta gibi kalan da görünsün: uzun kenarı en az bu kadar (px)
const BASIK = 14 // px; bundan basık imza (düz çizgi) kâğıdın çizgisine karışmasın diye üstünde durur
const BASIK_ARASI = 9 // px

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
    // Epikrizde gecikmeyle çağrılır: ekrandan çıkılmış olabilir, sayfadan kopuk kutunun ölçüsü yoktur.
    if (imza && oge.isConnected) imzaYaz(imzaYeri.firstChild, imza, canli)
  }

  return { oge, kaseyiBas, imzala }
}

// İmzanın kutudaki yeri: çizginin (kutunun altı) üstünde, sağa yaslı, kaşenin dairesine değmeyen en büyük ölçü.
// Gerçek imzadaki gibi yalnız en alttaki ince kuyruk çizgiyi biraz geçer; düz çizgi ya da nokta gibi imza çizginin üstünde kalır.
function imzaninYeri(imza, { en, boy, kase }) {
  const yukseklikler = imza.cizgiler.flatMap(cizgi => cizgi.filter((_, i) => i % 3 === 1)).sort((a, b) => a - b)
  const kuyruk = imza.boy - yukseklikler[Math.floor(yukseklikler.length * .88)]
  const yaricap = kase / 2
  let oran = Math.min(en / imza.en, boy / imza.boy, Math.max(EN_COK_BUYUTME, EN_AZ_OLCU / Math.max(imza.en, imza.boy)))
  for (;; oran *= .97) {
    const w = imza.en * oran
    const h = imza.boy * oran
    const x = en - w - Math.max(0, (en - kase - w) / 2) // dar imza kaşenin sağındaki boşluğu ortalar
    const basik = h < BASIK || Math.max(w, h) <= EN_AZ_OLCU
    const y = boy - h + (basik ? -BASIK_ARASI : Math.min(kuyruk * oran, EN_COK_SARKMA))
    // Ölçüsü olmayan kutuda koşul hiç sağlanmaz: döngü yine de biter.
    if (oran < .001 || Math.hypot(Math.max(0, x - yaricap), Math.max(0, y - yaricap)) >= yaricap + KASE_ARASI) return { x, y, en: w, boy: h, oran }
  }
}

// canli: atıldığı hareketle ve ritimle yazılır, kalemin ucu çizgiyi izler.
function imzaYaz(yer, imza, canli) {
  const kutu = yer.parentElement
  const { x, y, en, boy, oran } = imzaninYeri(imza, { en: kutu.clientWidth, boy: kutu.clientHeight, kase: kutu.parentElement.firstChild.offsetWidth })
  Object.assign(yer.style, { left: `${x - IMZA_PAYI}px`, top: `${y - IMZA_PAYI}px`, width: `${en + 2 * IMZA_PAYI}px`, height: `${boy + 2 * IMZA_PAYI}px` })
  const [tuval, c] = kalemTuvali(en + 2 * IMZA_PAYI, boy + 2 * IMZA_PAYI)
  tuval.className = 'imza-izi'
  yer.replaceChildren(tuval)
  // Kalınlık hıza göre değişir, hız da imza alanının enine (1000 birim) göredir: imza o en içinde ortalı hazırlanır.
  const alanEni = Math.max(1000, imza.en) * oran
  const { sure, cizgiler } = imzayiHazirla(imza, { en: alanEni, boy })
  const solPay = IMZA_PAYI - (alanEni - en) / 2
  c.translate(solPay, IMZA_PAYI)
  const kalinlik = imzaKalinligi(imza)
  if (!canli || sakin()) {
    for (const { dilimler } of cizgiler) for (const dilim of dilimler) dilimCiz(c, dilim, kalinlik)
    return
  }

  const kalem = nesne('kalem', 'kalem-nesnesi')
  kalem.style.width = `${KALEM_BOYU}px`
  yer.append(kalem)
  const konum = (x, y) => `translate(${x + solPay}px, ${y + IMZA_PAYI - KALEM_BOYU}px)`
  const uclar = cizgiler.map(({ dilimler }) => ({ bas: dilimler[0], son: sonuncu(dilimler) }))
  const ilk = uclar[0].bas
  kalem.style.transform = konum(ilk.x0, ilk.y0)
  kalem.animate([{ transform: konum(ilk.x0 + 26, ilk.y0 - 34), opacity: 0 }, { transform: konum(ilk.x0, ilk.y0), opacity: 1 }],
    { duration: KALEM_GELIS, easing: 'ease-out' })
  const baslangic = performance.now() + KALEM_GELIS
  const sesiKes = imzaSesi(KALEM_GELIS, cizgiler)
  let sira = 0
  let dilimSirasi = 0
  requestAnimationFrame(function kare(simdi) {
    if (!tuval.isConnected) return sesiKes()
    const gecen = simdi - baslangic
    let son
    while (sira < cizgiler.length) {
      const { dilimler } = cizgiler[sira]
      while (dilimSirasi < dilimler.length && dilimler[dilimSirasi].t <= gecen) {
        son = dilimler[dilimSirasi++]
        dilimCiz(c, son, kalinlik)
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
