import { bransKimligi } from '../branslar.js'
import { KullaniciHatasi } from '../hata.js'
import { ozet } from '../ilerleme.js'
import { onayKasesi, onayOlcusu } from '../kase.js'
import { kaseYeri } from '../kaseYeri.js'
import { sesCal, titret } from '../ses.js'
import { halkaYolu, kalemCiz, KASE_INIS, kaseIndir, sakin } from './hareket.js'
import { baslik, bildir, biraBekle, bosKalinca, dugme, el, git, gizli, ikili, sesDugmesi, yenile } from './ortak.js'
import { simge } from './simge.js'
import { sikIcerigi, sikIsaretle, soruGovdesi, soruKunyesi } from './soru.js'
import { turSirasi } from './turBaslat.js'
import { turSonu } from './turSonu.js'

const UZAK_KASE = 240 // kaseYeri bedeli; bundan uzaktaki boşluk doğru şıkla ilişkisiz durur
const DAR_YER_OLCEGI = .67

// Şeritteki "Fizyoloji: 10 / 18 öğrenildi" için branş sayıları; tur açılınca bir kez okunur, cevaplarla güncellenir.
let sayim = null
window.addEventListener('hashchange', () => { sayim = null })

// Uygulama iki yerde açıkken depo bu ekranın ilerisine geçmiş olabilir: ekran depodaki tura göre yeniden çizilir.
function geriKaldi(hata) {
  if (!(hata instanceof KullaniciHatasi)) throw hata
  sayim = null
  yenile()
}

async function sayimOku(depo) {
  const veri = await depo.herSey()
  const { branslar } = ozet({ ...veri, simdi: Date.now() })
  const sonlar = new Map()
  for (const cevap of veri.cevaplar) {
    if ((sonlar.get(cevap.soruId)?.tarih ?? 0) <= cevap.tarih) sonlar.set(cevap.soruId, cevap)
  }
  return {
    ogrenilenler: new Set([...sonlar.values()].filter(cevap => cevap.dogruMu).map(cevap => cevap.soruId)),
    branslar: new Map(branslar.map(({ test, brans, ogrenilen, toplam }) => [`${test}:${brans}`, { ogrenilen, toplam }])),
  }
}

export async function turEkrani(depo) {
  const tur = await depo.aktifTur()
  if (!tur) return git('#/')
  if (tur.siradaki >= tur.soruIdleri.length) return turSonu(depo, tur)

  sayim ??= await sayimOku(depo)
  const { ogrenilenler, branslar } = sayim
  const soru = await depo.soru(tur.soruIdleri[tur.siradaki])
  const kimlik = bransKimligi(soru.brans)
  let secim = null
  let sonuc = tur.sonuclar[soru.id] ?? null

  const siklar = Object.entries(soru.siklar).map(([harf, metin]) =>
    el('button', { type: 'button', class: 'sik', 'data-sik': harf, 'aria-pressed': 'false', onclick: () => sec(harf) },
      ...sikIcerigi(harf, metin)))
  const haneler = el('ol', { class: 'haneler', 'aria-label': `Soru ${turSirasi(tur)}` })
  const kocan = el('header', { class: 'kocan' },
    el('div', { class: 'kocan-ust' },
      dugme(simge('kapat'), () => git('#/'), { class: 'simge-dugme', 'aria-label': 'Ana ekran' }),
      haneler,
      sesDugmesi(depo)),
    baslik(gizli(`${turSirasi(tur)} · `), soru.brans),
    el('p', {}, soruKunyesi(soru)))
  const kagit = el('article', { 'data-soru-id': soru.id },
    soruGovdesi(soru),
    el('div', { class: 'siklar', role: 'group', 'aria-label': 'Şıklar' }, ...siklar))
  const sonucYazisi = el('div', { class: 'sonuc', 'aria-live': 'polite' })
  const cevaplaDugmesi = dugme('Cevapla', () => cevapla(secim), { class: 'asil', disabled: true })
  const dugmeler = ikili(el('div', { class: 'dugmeler' },
    biraBekle(dugme('Bilmiyorum', () => cevapla(null), { class: 'ikincil' })), cevaplaDugmesi))
  const altCubuk = el('div', { class: 'alt-cubuk' }, sonucYazisi, dugmeler)
  hanele()
  if (sonuc) sonucuYaz()

  function hanele() {
    haneler.replaceChildren(...tur.soruIdleri.map((id, i) => {
      const cevap = id === soru.id ? sonuc : tur.sonuclar[id]
      const ozellik = { class: cevap ? (cevap.dogruMu ? 'dogru' : 'yarin') : null, 'aria-current': i === tur.siradaki && 'step' }
      if (!cevap) return el('li', ozellik, String(i + 1))
      return el('li', ozellik, simge(cevap.dogruMu ? 'tik' : 'ileri'), gizli(cevap.dogruMu ? 'doğru' : 'yarına kaldı'))
    }))
  }

  function sec(harf) {
    if (sonuc || secim === harf) return
    secim = harf
    for (const sik of siklar) {
      const secili = sik.dataset.sik === harf
      sik.setAttribute('aria-pressed', String(secili))
      if (secili) harfiHalkala(sik, true)
      else sik.querySelector('.kalem')?.remove()
    }
    cevaplaDugmesi.disabled = false
    sesCal('sec')
  }

  async function cevapla(verilen) {
    if (sonuc) return
    sonuc = { secim: verilen } // ikinci dokunuş yeni cevap başlatmasın
    try {
      const { tur: guncel } = await depo.cevapla({ turId: tur.id, soruId: soru.id, secim: verilen, simdi: Date.now() })
      sonuc = guncel.sonuclar[soru.id]
    } catch (hata) {
      sonuc = null
      geriKaldi(hata)
      return bildir('Bu tur başka bir pencerede değişti.')
    }
    sayimaIsle()
    sonucuYaz()
    if (kagit.isConnected) sonucuCiz(true)
  }

  function sayimaIsle() {
    if (sonuc.dogruMu === ogrenilenler.has(soru.id)) return
    ogrenilenler[sonuc.dogruMu ? 'add' : 'delete'](soru.id)
    branslar.get(`${soru.test}:${soru.brans}`).ogrenilen += sonuc.dogruMu ? 1 : -1
  }

  // Yazılar, işaretler ve düğme: ölçü istemez, sayfaya konmadan da çalışır.
  function sonucuYaz() {
    const { secim: verilen, dogruMu } = sonuc
    for (const sik of siklar) {
      sik.disabled = true
      sik.setAttribute('aria-pressed', String(sik.dataset.sik === verilen))
      if (sik.dataset.sik !== verilen) sik.querySelector('.kalem')?.remove()
      sikIsaretle(sik, sik.dataset.sik, soru.dogru, verilen)
    }
    hanele()
    altCubuk.dataset.sonuc = dogruMu ? 'dogru' : 'yarin'
    const { ogrenilen, toplam } = branslar.get(`${soru.test}:${soru.brans}`)
    sonucYazisi.replaceChildren(el('p', {},
      !dogruMu && verilen && gizli('Yanlış. '),
      el('strong', {}, dogruMu ? 'Doğru' : `Doğru cevap ${soru.dogru}`), gizli('. '),
      el('span', {}, dogruMu ? `${kimlik.kisa}: ${ogrenilen} / ${toplam} öğrenildi` : 'Bu soru yarın tekrar gelecek.')))
    dugmeler.replaceChildren(biraBekle(dugme('Sonraki', async () => {
      try {
        await depo.sonraki(tur.id, soru.id)
      } catch (hata) {
        return geriKaldi(hata)
      }
      yenile()
    }, { class: 'asil' })))
  }

  let cizimSirasi = 0

  // Kalem ve kaşe: öğelerin sayfadaki yerine göre çizilir. canli değilse hareket ve ses yok.
  async function sonucuCiz(canli) {
    const sira = ++cizimSirasi
    const dogruSik = siklar.find(sik => sik.dataset.durum === 'dogru')
    const secilen = siklar.find(sik => sik.dataset.sik === sonuc.secim)
    if (canli) {
      dugmeler.firstChild.focus({ preventScroll: true })
      if (!sakin()) {
        sonucYazisi.animate([{ transform: 'translateY(26px)', opacity: 0 }, { transform: 'none', opacity: 1 }],
          { duration: 240, delay: sonuc.dogruMu ? 90 : 0, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' })
      }
    }
    if (secilen && !secilen.querySelector('.kalem')) harfiHalkala(secilen, false)

    if (sonuc.dogruMu) {
      const { x, y, aci, en, boy, olcek } = kaseYeriniBul(dogruSik)
      const iz = await onayKasesi(soru.brans, tur.siradaki, olcek)
      if (sira !== cizimSirasi || !kagit.isConnected) return // bu arada yeniden çizildiyse kaşeyi o basar
      const kagitUstu = kagit.getBoundingClientRect().top
      gorunurYap(kagitUstu + y, kagitUstu + y + boy)
      gorunurYap(dogruSik.getBoundingClientRect().top, dogruSik.getBoundingClientRect().bottom)
      kaseIndir({ yer: kagit, iz, x: x + (en - iz.kalip.en) / 2, y: y + (boy - iz.kalip.boy) / 2, aci, sarsilan: kagit, canli, degince: () => titret(16) })
      if (canli) sesCal('kase', sakin() ? 0 : KASE_INIS, tur.siradaki)
      return
    }

    dogruCevabiHalkala(dogruSik, canli)
    if (secilen) gorunurYap(secilen.getBoundingClientRect().top, secilen.getBoundingClientRect().bottom)
    gorunurYap(dogruSik.getBoundingClientRect().top, dogruSik.getBoundingClientRect().bottom)
    if (!canli) return
    sesCal('yanlis', 40)
    titret([8, 50, 8])
  }

  // Aralık başlıkla alt çubuğun arasında kalsın; sığmıyorsa üstü görünsün.
  function gorunurYap(ust, alt) {
    const sinirUst = Math.max(0, kocan.getBoundingClientRect().bottom) + 10
    const sinirAlt = Math.min(window.innerHeight, altCubuk.getBoundingClientRect().top) - 10
    if (alt > sinirAlt) window.scrollBy(0, Math.min(alt - sinirAlt, ust - sinirUst))
    else if (ust < sinirUst) window.scrollBy(0, ust - sinirUst)
  }

  // Kaşe hiçbir yazıya binmez: doğru şıkka en yakın boşluk aranır, yakında yoksa şıkkın altında yer açılır.
  // en, boy: eğik kaşenin kapladığı kutu.
  function kaseYeriniBul(dogruSik) {
    const aci = -9 + (tur.siradaki % 3) * 3.5
    const { en, boy } = onayOlcusu(soru.brans)
    const [sin, cos] = [Math.sin(Math.abs(aci) * Math.PI / 180), Math.cos(aci * Math.PI / 180)]
    const kase = { en: en * cos + boy * sin, boy: boy * cos + en * sin }
    let yer = bosluk()
    if (!yer || yer.bedel > UZAK_KASE) {
      dogruSik.style.paddingBottom = `${Math.ceil(kase.boy * DAR_YER_OLCEGI) + 14}px`
      yer = bosluk()
    }
    return { ...yer, aci, en: kase.en * yer.olcek, boy: kase.boy * yer.olcek }

    function bosluk() {
      const { left, top } = kagit.getBoundingClientRect()
      const engeller = [...kagit.querySelectorAll('.kok, .ad, .harf, img')].flatMap(oge => {
        const aralik = document.createRange()
        if (oge.matches('img')) aralik.selectNode(oge)
        else aralik.selectNodeContents(oge)
        return [...aralik.getClientRects()].map(r => ({ sol: r.left - left - 3, sag: r.right - left + 3, ust: r.top - top, alt: r.bottom - top }))
      })
      return kaseYeri({
        engeller, kase, alan: { en: kagit.offsetWidth, boy: kagit.offsetHeight }, hedef: dogruSik.offsetTop + dogruSik.offsetHeight / 2,
      })
    }
  }

  return {
    ad: 'tur',
    renk: kimlik.renk,
    icerik: [kocan, kagit, altCubuk],
    yerlesince() {
      if (sonuc) return sonucuCiz(false)
      // Cevap anında hesap beklenmesin: kaşe soru okunurken hazırlanır.
      bosKalinca(() => {
        const dogruSik = siklar.find(sik => sik.dataset.sik === soru.dogru)
        if (!kagit.isConnected || sonuc) return
        onayKasesi(soru.brans, tur.siradaki, kaseYeriniBul(dogruSik).olcek)
        dogruSik.style.paddingBottom = '' // cevaptan önce yer açılmaz
      })
    },
    // Satırlar yeniden kırılınca kalem ve kaşe izleri yeni yerlerine çizilir.
    boyutDegisti() {
      kagit.querySelectorAll('.kalem, .kase, .kase-govdesi, .kase-golgesi').forEach(iz => iz.remove())
      for (const sik of siklar) sik.style.paddingBottom = ''
      if (sonuc?.dogruMu !== undefined) return sonucuCiz(false)
      const secilen = siklar.find(sik => sik.dataset.sik === secim)
      if (secilen) harfiHalkala(secilen, false)
    },
  }
}

function harfiHalkala(sik, canli) {
  const harf = sik.querySelector('.harf')
  kalemCiz(harf, halkaYolu(harf.offsetWidth + 2, harf.offsetHeight - 1), { x: -1, y: .5, sure: 190, canli })
}

// Tek satırlık şıkkın bütünü, uzun şıkkın yalnız harfi yeşil kalemle çevrilir.
function dogruCevabiHalkala(sik, canli) {
  const harf = sik.querySelector('.harf')
  const ad = sik.querySelector('.ad')
  const bas = harf.offsetLeft - 3
  const en = ad.offsetLeft + ad.offsetWidth - bas + 14
  const tekSatir = ad.offsetHeight < 1.8 * parseFloat(getComputedStyle(ad).lineHeight)
  const secenek = { sinif: 'yesil', sure: 360, bekle: 60, canli }
  if (tekSatir && en < sik.offsetWidth * .8) {
    kalemCiz(sik, halkaYolu(en, sik.offsetHeight - 7, { tasma: .4, oynama: .8 }), { ...secenek, x: bas, y: 3 })
  } else {
    kalemCiz(harf, halkaYolu(harf.offsetWidth + 6, harf.offsetHeight + 4, { tasma: .4 }), { ...secenek, x: -3, y: -2 })
  }
}
