import { sesAyarla, sesCal, titresimAyarla, titret } from '../ses.js'
import { cevrimdisiBolumu } from './cevrimdisi.js'
import { imzaAt, imzaOku } from './imzaAt.js'
import { paketDugmesi, yedekIndir, yedekYukleDugmesi } from './dosyalar.js'
import { baslik, bildir, dugme, el, onayla, tarihYaz, temaUygula, yenile } from './ortak.js'

const TEMALAR = [['sistem', 'Sistem'], ['acik', 'Açık'], ['koyu', 'Koyu']]
const ANA_EKRANLAR = [['recete', 'Reçete'], ['blister', 'Blister']]

export async function ayarlarEkrani(depo) {
  const paketler = await depo.paketler()
  const sonYedek = await depo.ayarOku('sonYedek', 0)
  const kalici = await navigator.storage?.persisted?.()
  const sonYedekYazisi = el('p', { class: 'kunye' }, sonYedek ? `Son yedek: ${tarihYaz(sonYedek)}` : 'Henüz yedek alınmadı.')

  const icerik = [
    baslik('Ayarlar'),

    bolum('Ana ekran', await secenekler(depo, 'anaEkran', 'Ana ekran', ANA_EKRANLAR)),
    bolum('İmzam', ...await imzaAyari(depo)),
    bolum('Tema', await secenekler(depo, 'tema', 'Tema', TEMALAR, temaUygula)),

    bolum('Soru paketleri',
      el('ul', { class: 'liste' }, ...paketler.map(paket => paketSatiri(depo, paket))),
      ...paketDugmesi(depo, 'Soru paketi ekle', 'ikincil')),

    bolum('Yedek',
      sonYedekYazisi,
      dugme('Yedek al', async () => {
        await yedekIndir(depo)
        sonYedekYazisi.textContent = `Son yedek: ${tarihYaz(Date.now())}`
      }, { class: 'ikincil' }),
      ...yedekYukleDugmesi(depo)),

    bolum('Ses ve titreşim',
      await acKapa(depo, 'ses', 'Ses', acik => {
        sesAyarla(acik)
        sesCal('sec')
      }),
      await acKapa(depo, 'titresim', 'Titreşim', acik => {
        titresimAyarla(acik)
        titret(16)
      })),

    bolum('Kalıcı depolama',
      el('p', {}, kalici
        ? 'Verildi. Telefon yer açmak için verileri kendiliğinden silmez.'
        : 'Verilmedi. Telefon yer açmak için verileri silebilir; arada yedek al.')),

    bolum('Uygulama', cevrimdisiBolumu()),

    el('p', { class: 'kunye dipnot' }, 'Sorular ÖSYM’ye aittir. Bu uygulama yalnız kişisel kullanım içindir.'),
  ]
  return { ad: 'ayarlar', icerik }
}

function bolum(ad, ...icerik) {
  return el('section', { class: 'bolum' }, el('h2', {}, ad), ...icerik)
}

async function acKapa(depo, anahtar, ad, uygula) {
  let acik = await depo.ayarOku(anahtar, true)
  const oge = dugme([el('span', {}, ad), el('span', { class: 'surgu', 'aria-hidden': 'true' })], async () => {
    acik = !acik
    oge.setAttribute('aria-pressed', String(acik))
    await depo.ayarYaz(anahtar, acik)
    uygula(acik)
  }, { class: 'ac-kapa', 'aria-pressed': String(acik) })
  return oge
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
    }, { class: 'yazi-dugme', 'aria-label': `Sil: ${ad}` }))
}

async function secenekler(depo, ayar, ad, liste, uygula = () => {}) {
  const secili = await depo.ayarOku(ayar, liste[0][0])
  const dugmeler = liste.map(([deger, yazi]) => dugme(yazi, async () => {
    await depo.ayarYaz(ayar, deger)
    uygula(deger)
    for (const oge of dugmeler) oge.setAttribute('aria-pressed', String(oge.textContent === yazi))
  }, { 'aria-pressed': String(deger === secili) }))
  return el('div', { class: 'secenekler', role: 'group', 'aria-label': ad }, ...dugmeler)
}

async function imzaAyari(depo) {
  const imzaVar = Boolean(await imzaOku(depo))
  return [
    el('div', { class: 'dugmeler' },
      dugme(imzaVar ? 'Değiştir' : 'İmzanı at', async () => {
        if (await imzaAt(depo)) yenile()
      }, { class: 'ikincil' }),
      imzaVar && dugme('Sil', async () => {
        await depo.ayarYaz('imza', null)
        yenile()
      }, { class: 'ikincil', 'aria-label': 'Sil: imza' })),
    el('p', { class: 'kunye' }, 'Yalnız bu telefonda durur, yedeğe girmez. Gerçek imzan olmak zorunda değil.'),
  ]
}
