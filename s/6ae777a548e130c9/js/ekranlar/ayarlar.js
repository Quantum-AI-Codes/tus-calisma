// Ayarlar matbu bir form gibidir: çizgili hanelerde seçenekler basılıdır, seçilen sözcük kalemle daire içine alınır.
import { dilimCiz, imzayiHazirla } from '../imza.js'
import { sesAyarla, sesCal, titresimAyarla, titret } from '../ses.js'
import { cevrimdisiBolumu } from './cevrimdisi.js'
import { paketDugmesi, yedekIndir, yedekYukleDugmesi } from './dosyalar.js'
import { halkaYolu, kalemCiz } from './hareket.js'
import { imzaAt, imzaKalinligi, imzaOku, kalemTuvali } from './imzaAt.js'
import { kurmaDugmesi } from './kurma.js'
import { baslik, bildir, dugme, el, onayla, tarihYaz, temaUygula, yenile } from './ortak.js'

const TEMALAR = [['sistem', 'Sistem'], ['acik', 'Açık'], ['koyu', 'Koyu']]
const IMZA_ONIZLEME = { en: 116, boy: 40 }

export async function ayarlarEkrani(depo) {
  const paketler = await depo.paketler()
  const sonYedek = await depo.ayarOku('sonYedek', 0)
  const kalici = await navigator.storage?.persisted?.()
  const sonYedekYazisi = el('p', { class: 'kunye' }, sonYedek ? `Son yedek: ${tarihYaz(sonYedek)}` : 'Henüz yedek alınmadı.')

  const icerik = [
    baslik('Ayarlar'),

    bolum('Görünüm ve ses',
      await secenekler(depo, 'tema', 'Tema', TEMALAR, temaUygula),
      await acKapa(depo, 'ses', 'Ses', acik => {
        sesAyarla(acik)
        sesCal('sec')
      }),
      await acKapa(depo, 'titresim', 'Titreşim', acik => {
        titresimAyarla(acik)
        titret(16)
      })),

    bolum('İmzam', ...await imzaAyari(depo)),

    bolum('Soru paketleri',
      el('ul', { class: 'liste' }, ...paketler.map(paket => paketSatiri(depo, paket))),
      ...paketDugmesi(depo, 'Soru paketi ekle', 'eylem')),

    bolum('Yedek',
      sonYedekYazisi,
      dugme('Yedek al', async () => {
        await yedekIndir(depo)
        sonYedekYazisi.textContent = `Son yedek: ${tarihYaz(Date.now())}`
      }, { class: 'asil' }),
      ...yedekYukleDugmesi(depo, 'eylem')),

    bolum('Uygulama',
      kurmaDugmesi(depo, 'eylem'),
      cevrimdisiBolumu(),
      el('p', {}, kalici
        ? 'Kalıcı depolama: verildi. Telefon yer açmak için verileri kendiliğinden silmez.'
        : 'Kalıcı depolama: verilmedi. Telefon yer açmak için verileri silebilir; arada yedek al.')),

    el('p', { class: 'kunye dipnot' }, 'Sorular ÖSYM’ye aittir. Bu uygulama yalnız kişisel kullanım içindir.'),
  ]
  return {
    ad: 'ayarlar',
    icerik,
    yerlesince: () => document.querySelectorAll('.sozcuk.secili').forEach(oge => daireyeAl(oge, false)),
  }
}

function bolum(ad, ...icerik) {
  return el('section', { class: 'bolum' }, el('h2', {}, ad), el('div', { class: 'matbu' }, ...icerik))
}

const sozcuk = (yazi, secili) => el('span', { class: secili ? 'sozcuk secili' : 'sozcuk' }, yazi)

function sozcukSec(sozcukler, secilen) {
  for (const oge of sozcukler) {
    oge.classList.toggle('secili', oge === secilen)
    oge.querySelector('.kalem')?.remove()
  }
  daireyeAl(secilen, true)
}

function daireyeAl(oge, canli) {
  kalemCiz(oge, halkaYolu(oge.offsetWidth + 20, oge.offsetHeight + 8, { oynama: .7 }), { x: -10, y: -4, sure: 220, canli })
}

async function acKapa(depo, anahtar, ad, uygula) {
  let acik = await depo.ayarOku(anahtar, true)
  const sozcukler = [sozcuk('Açık', acik), sozcuk('Kapalı', !acik)]
  const oge = dugme([haneAdi(ad), el('span', { class: 'sozcukler', 'aria-hidden': 'true' }, ...sozcukler)], async () => {
    acik = !acik
    oge.setAttribute('aria-pressed', String(acik))
    sozcukSec(sozcukler, sozcukler[acik ? 0 : 1])
    await depo.ayarYaz(anahtar, acik)
    uygula(acik)
  }, { class: 'ac-kapa', 'aria-pressed': String(acik) })
  return oge
}

function haneAdi(ad, ozellikler = {}) {
  return el('span', { class: 'hane-adi', ...ozellikler }, ad)
}

function paketSatiri(depo, { id, ad, kaynak, soruSayisi, iptalSayisi }) {
  return el('li', { class: 'paket' },
    el('div', {},
      el('strong', {}, ad),
      el('p', { class: 'kunye' }, `${soruSayisi} soru${iptalSayisi ? ` · ${iptalSayisi} iptal` : ''}`),
      kaynak && el('p', { class: 'kunye' }, kaynak)),
    dugme('Sil', async () => {
      if (!await onayla(`“${ad}” silinecek. İlerlemen kalır; paketi yeniden eklersen kaldığın yerden sürer.`, 'Paketi sil')) return
      await depo.paketSil(id)
      bildir('Paket silindi. İlerlemen duruyor.')
      yenile()
    }, { class: 'sil', 'aria-label': `Sil: ${ad}` }))
}

async function secenekler(depo, ayar, ad, liste, uygula) {
  const secili = await depo.ayarOku(ayar, liste[0][0])
  const sozcukler = liste.map(([deger, yazi]) => sozcuk(yazi, deger === secili))
  const dugmeler = liste.map(([deger], sira) => dugme(sozcukler[sira], async () => {
    await depo.ayarYaz(ayar, deger)
    uygula(deger)
    dugmeler.forEach((oge, i) => oge.setAttribute('aria-pressed', String(i === sira)))
    sozcukSec(sozcukler, sozcukler[sira])
  }, { 'aria-pressed': String(deger === secili) }))
  return el('div', { class: 'secenekler', role: 'group', 'aria-label': ad }, haneAdi(ad, { 'aria-hidden': 'true' }), ...dugmeler)
}

async function imzaAyari(depo) {
  const imza = await imzaOku(depo)
  const imzala = async () => {
    if (await imzaAt(depo)) yenile()
  }
  return [
    imza
      ? el('div', { class: 'imza-satiri' },
        imzaOnizleme(imza),
        dugme('Değiştir', imzala, { 'aria-label': 'Değiştir: imza' }),
        dugme('Sil', async () => {
          if (!await onayla('İmzan silinecek; istersen yeniden atarsın.', 'İmzayı sil')) return
          await depo.ayarYaz('imza', null)
          yenile()
        }, { class: 'sil', 'aria-label': 'Sil: imza' }))
      : dugme('İmzanı at', imzala, { class: 'eylem' }),
    el('p', { class: 'kunye' }, 'Yalnız bu telefonda durur, yedeğe girmez. Gerçek imzan olmak zorunda değil.'),
  ]
}

function imzaOnizleme(imza) {
  const { en, boy } = IMZA_ONIZLEME
  const [tuval, c] = kalemTuvali(en, boy)
  c.translate(2, 2)
  for (const { dilimler } of imzayiHazirla(imza, { en: en - 4, boy: boy - 4 }).cizgiler) {
    for (const dilim of dilimler) dilimCiz(c, dilim, imzaKalinligi(imza))
  }
  return el('div', { class: 'imza-onizleme' }, tuval)
}
