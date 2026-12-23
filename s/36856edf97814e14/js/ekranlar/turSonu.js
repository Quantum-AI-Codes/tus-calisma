import { turRengi } from '../branslar.js'
import { ozet } from '../ilerleme.js'
import { sesCal } from '../ses.js'
import { gunBasi } from '../tekrar.js'
import { sakin } from './hareket.js'
import { imzaOku } from './imzaAt.js'
import { imzaBeklet, kaseVeImza } from './kaseImza.js'
import { baslik, biraBekle, dugme, el, git, gizli, ikili, tarihYaz, TEST_ADI } from './ortak.js'
import { kokParcalari, sikIcerigi, sikIsaretle, soruGovdesi, soruKunyesi } from './soru.js'
import { turaBasla } from './turBaslat.js'

const KISA_KOK = 90

export async function turSonu(depo, tur) {
  const sorular = await Promise.all(tur.soruIdleri.map(id => depo.soru(id)))
  const yanlislar = sorular.filter(soru => !tur.sonuclar[soru.id].dogruMu)
  const dogrular = sorular.filter(soru => tur.sonuclar[soru.id].dogruMu)
  const kapsam = tur.brans ?? (tur.test && `Yalnız ${TEST_ADI[tur.test]}`)

  const simdi = Date.now()
  const veri = await depo.herSey()
  const durum = ozet({ ...veri, simdi })
  const once = ozet({ ...veri, simdi, cevaplar: veri.cevaplar.filter(cevap => cevap.turId !== tur.id) })
  const cikis = veri.cevaplar.reduce((son, cevap) => cevap.turId === tur.id ? Math.max(son, cevap.tarih) : son, tur.baslangic)
  const bugunBitti = gunBasi(cikis) === gunBasi(simdi)

  const kaseImza = kaseVeImza(depo, { durum, tarih: cikis, imza: await imzaOku(depo) })
  imzaBeklet()
  const epikriz = el('article', { class: 'epikriz kagit' },
    el('div', { class: 'epikriz-basligi' }, baslik(gizli('Tur bitti: '), 'Epikriz'), el('span', {}, `Tur ${durum.turSayisi}`)),
    el('p', { class: 'epikriz-zamani' }, `${tarihYaz(cikis)}, ${[...new Set([saat(tur.baslangic), saat(cikis)])].join('–')}`),
    el('p', { class: 'tur-sonucu' },
      el('strong', {}, `${dogrular.length}/${sorular.length}`),
      el('span', {}, yanlislar.length ? `${dogrular.length} doğru, ${yanlislar.length} soru tekrar gelecek.` : 'Hepsi doğru.',
        kapsam && el('small', {}, kapsam))),
    // Yanlışlar uzasa da kaşe ilk ekranda basılsın.
    el('section', { class: 'onay' },
      el('p', {}, `${kaseFarki(durum.ogrenilen - once.ogrenilen)} Şimdi ${durum.ogrenilen}\u00a0/\u00a0${durum.toplamSoru}.`),
      kaseImza.oge),
    yanlislar.length > 0 && el('section', {},
      el('h2', {}, bugunBitti ? 'Yarın tekrar gelecek' : 'Tekrar gelecek'),
      ...yanlislar.map(soru => yanlisSoru(soru, tur.sonuclar[soru.id].secim))),
    dogrular.length > 0 && el('section', {}, el('h2', {}, 'Doğru cevapladıkların'), el('p', {}, bransSayilari(dogrular))))

  let asama = 'yazicida' // sonra 'basiliyor', kaşe değince 'basildi'
  let enDegisti = false
  const muhurle = () => {
    asama = 'basiliyor'
    enDegisti = false // kaşe şimdiki ene göre basılır
    return kaseImza.kaseyiBas({
      canli: true,
      sarsilan: epikriz,
      degince() {
        asama = 'basildi'
        if (enDegisti) return yenidenYerlestir()
        setTimeout(() => kaseImza.imzala(!enDegisti), sakin() ? 0 : 280)
      },
    })
  }
  function yenidenYerlestir() {
    epikriz.querySelectorAll('.kase-govdesi, .kase-golgesi').forEach(oge => oge.remove())
    kaseImza.kaseyiBas({ canli: false })
    kaseImza.imzala(false)
  }

  return {
    ad: 'epikriz',
    renk: turRengi(durum.turSayisi),
    icerik: [
      el('div', { class: 'yazici-agzi' }, epikriz),
      el('div', { class: 'alt-cubuk' },
        ikili(el('div', { class: 'dugmeler' },
          biraBekle(dugme('Ana ekran', () => git('#/'), { class: 'ikincil' })),
          biraBekle(dugme('Yeni tur', () => turaBasla(depo, tur), { class: 'asil' }))))),
    ],
    yerlesince() {
      sesCal('yazici', sakin() ? 0 : 200)
      if (sakin()) return muhurle()
      epikriz.animate([{ transform: 'translateY(-100%)' }, { transform: 'none' }],
        { duration: 480, delay: 170, easing: 'steps(11, end)', fill: 'backwards' }).onfinish = muhurle
    },
    // Kaşe ve imza yeni ene göre, hareketsiz yeniden konur; kaşe henüz basılmadıysa sırası gelince.
    boyutDegisti() {
      enDegisti = true
      if (asama === 'basildi') yenidenYerlestir()
    },
  }
}

function kaseFarki(fark) {
  if (fark > 0) return `Kaşene ${fark} soru eklendi.`
  if (fark < 0) return `Kaşenden ${-fark} soru çıktı; doğru cevaplayınca geri gelir.`
  return 'Kaşendeki sayı değişmedi.'
}

function saat(ms) {
  return new Date(ms).toLocaleTimeString('tr', { hour: '2-digit', minute: '2-digit' }).replace(':', '.')
}

function bransSayilari(sorular) {
  const sayilar = new Map()
  for (const { brans } of sorular) sayilar.set(brans, (sayilar.get(brans) ?? 0) + 1)
  return [...sayilar].map(([brans, sayi]) => sayi > 1 ? `${brans} (${sayi})` : brans).join(', ')
}

function yanlisSoru(soru, secim) {
  return el('details', {},
    el('summary', {},
      el('b', {}, soru.brans),
      el('span', { class: 'ozet-kok' }, ...ozetKok(soru)),
      el('span', { class: 'ozet-cevap' }, `Doğrusu ${soru.dogru}: ${soru.siklar[soru.dogru]}`)),
    el('p', { class: 'kunye' }, soruKunyesi(soru)),
    soruGovdesi(soru),
    el('ul', { class: 'siklar' }, ...Object.entries(soru.siklar).map(([harf, metin]) => {
      const sik = el('li', { class: 'sik' }, ...sikIcerigi(harf, metin))
      sikIsaretle(sik, harf, soru.dogru, secim)
      return sik
    })),
    secim === null && el('p', { class: 'kunye' }, 'Bilmiyorum dedin.'))
}

// Kökün sözcük sınırında kesilmiş başı. Satır sonlarını tarayıcı kendisi boşluğa çevirir; metin değişmediği için
// vurgu konumları kaymaz.
function ozetKok(soru) {
  let uzunluk = -1
  let son = 0
  for (const sozcuk of soru.kok.matchAll(/\S+/g)) {
    uzunluk += sozcuk[0].length + 1
    if (uzunluk > KISA_KOK) return [...kokParcalari(soru, son), '…']
    son = sozcuk.index + sozcuk[0].length
  }
  return kokParcalari(soru)
}
