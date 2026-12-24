import { ozet } from '../ilerleme.js'
import { baslik, el, TEST_ADI, yuzde } from './ortak.js'
import { simge, svg } from './simge.js'

const HAFTA_HEDEFI = 5
const SUTUN_BOYU = 100
const SUTUN_ENI = 40

export async function ilerlemeEkrani(depo) {
  const durum = ozet({ ...await depo.herSey(), simdi: Date.now() })
  const haftaCevabi = durum.son7Gun.reduce((toplam, { dogru, yanlis }) => toplam + dogru + yanlis, 0)

  return {
    ad: 'ilerleme',
    icerik: [
      baslik('İlerleme'),
      el('p', { class: 'buyuk-sayi' },
        el('b', {}, String(durum.ogrenilen)), el('span', {}, 'soru öğrenildi, ', el('br'), `toplam ${durum.toplamSoru}`)),
      haftalikHedef(durum.haftaGunu),
      bolum('Son 7 gün', `${haftaCevabi} cevap`, ...grafik(durum.son7Gun)),
      bolum('Sorular', '', el('dl', {},
        bilgi('Çözülen soru', `${durum.cozulenSoru} / ${durum.toplamSoru}`),
        bilgi('İlk denemede doğru', yuzde(durum.ilkDenemeDogru, durum.ilkDenemeToplam)),
        bilgi('Bugün bekleyen tekrar', durum.bekleyenTekrar),
        bilgi('Yarın gelecek tekrar', durum.yarinTekrar))),
      bolum('Branşlarda ilk deneme doğruluğu', '',
        ...['temel', 'klinik'].flatMap(test => bransTablosu(test, durum.branslar))),
    ],
  }
}

function bolum(ad, ozeti, ...icerik) {
  return el('section', { class: 'bolum' },
    el('div', { class: 'bolum-basligi' }, el('h2', {}, ad), ozeti && el('span', {}, ozeti)),
    ...icerik)
}

// Dolan kutular bu hafta çalışılan günlerdir; hangi günün boş geçtiği özellikle gösterilmez.
function haftalikHedef(gun) {
  const kutular = Array.from({ length: Math.max(HAFTA_HEDEFI, gun) }, (_, i) =>
    el('li', { class: i < gun ? 'dolu' : null }, i < gun && simge('tik')))
  return bolum('Bu hafta', `${gun} / ${HAFTA_HEDEFI} gün`,
    el('ul', { class: 'hafta', 'aria-hidden': 'true' }, ...kutular),
    gun >= HAFTA_HEDEFI && el('p', { class: 'kunye' }, 'Haftalık hedef tamam.'))
}

function bilgi(ad, deger) {
  return el('div', { class: 'bilgi' }, el('dt', {}, ad), el('dd', {}, String(deger)))
}

function bransTablosu(test, branslar) {
  const satirlar = branslar.filter(satir => satir.test === test)
  if (!satirlar.length) return []
  return [
    el('h3', {}, TEST_ADI[test]),
    el('dl', {}, ...satirlar.map(satir =>
      bilgi(satir.brans, yuzde(satir.ilkDenemeDogru, satir.ilkDenemeToplam)))),
  ]
}

function grafik(gunler) {
  const enCok = Math.max(30, ...gunler.map(({ dogru, yanlis }) => dogru + yanlis))
  const gunAdi = (gun, weekday) => new Date(gun).toLocaleDateString('tr', { weekday })

  return [
    el('div', { class: 'grafik', 'aria-hidden': 'true' }, ...gunler.map(({ gun, dogru, yanlis }, i) =>
      el('div', {},
        el('b', {}, String(dogru + yanlis)),
        sutun(dogru, yanlis, enCok),
        el('span', {}, i === gunler.length - 1 ? 'Bugün' : gunAdi(gun, 'short'))))),
    el('p', { class: 'aciklama', 'aria-hidden': 'true' },
      el('span', { class: 'renk-dogru' }, 'Doğru'), el('span', { class: 'renk-yanlis' }, 'Yanlış ya da bilmiyorum')),
    el('details', {},
      el('summary', {}, 'Günlük sayılar'),
      el('table', {},
        el('thead', {}, el('tr', {}, ...['Gün', 'Doğru', 'Yanlış'].map(ad => el('th', { scope: 'col' }, ad)))),
        el('tbody', {}, ...gunler.map(({ gun, dogru, yanlis }) => el('tr', {},
          el('th', { scope: 'row' }, gunAdi(gun, 'long')), el('td', {}, String(dogru)), el('td', {}, String(yanlis))))))),
  ]
}

// Onarlık bloklar halinde sütun: altta doğrular dolu, üstte yanlışlar çerçeveli.
function sutun(dogru, yanlis, enCok) {
  const cizim = svg('svg', { viewBox: `0 0 ${SUTUN_ENI} ${SUTUN_BOYU + 2}`, preserveAspectRatio: 'none' })
  if (!dogru && !yanlis) cizim.append(svg('path', { class: 'bos', d: `M6,${SUTUN_BOYU}H${SUTUN_ENI - 6}` }))
  const blok = enCok > 80 ? 50 : 10
  const birim = (SUTUN_BOYU - 2) / enCok
  let y = SUTUN_BOYU + 2
  for (const [sinif, sayi] of [['dogru', dogru], ['yanlis', yanlis]]) {
    for (let kalan = sayi; kalan > 0; kalan -= blok) {
      const boy = Math.max(2, Math.min(blok, kalan) * birim)
      y -= boy
      const pay = sinif === 'yanlis' ? 1 : 0 // çerçevenin yarısı dışarı taşar
      cizim.append(svg('rect', { class: sinif, x: pay, y: y + pay, width: SUTUN_ENI - 2 * pay, height: Math.max(1, boy - 2 - 2 * pay), rx: 2 }))
    }
  }
  return cizim
}
