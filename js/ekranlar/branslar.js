import { bransKimligi } from '../branslar.js'
import { ozet } from '../ilerleme.js'
import { bransKasesi, renklendir } from '../kase.js'
import { baslik, dugme, el, TEST_ADI } from './ortak.js'
import { turaBasla } from './turBaslat.js'

const KASE_BOYU = 150

export async function branslarEkrani(depo) {
  const { branslar } = ozet({ ...await depo.herSey(), simdi: Date.now() })
  const kaseler = [] // ekrana konunca sırayla basılacaklar

  function bolum(test) {
    const satirlar = branslar.filter(satir => satir.test === test)
    if (!satirlar.length) return null
    const topla = alan => satirlar.reduce((toplam, satir) => toplam + satir[alan], 0)
    return el('section', { class: 'bolum' },
      el('div', { class: 'bolum-basligi' },
        el('h2', {}, TEST_ADI[test]),
        dugme(`Yalnız ${TEST_ADI[test]}`, () => turaBasla(depo, { test }), { class: 'yazi-dugme' })),
      el('p', { class: 'kunye' }, `${topla('ogrenilen')} / ${topla('toplam')} öğrenildi`),
      el('ul', { class: 'defter' }, ...satirlar.map(satir => el('li', {}, bransDugmesi(satir)))))
  }

  function bransDugmesi(satir) {
    const { test, brans, toplam, ogrenilen, bekleyenTekrar } = satir
    const yer = el('span', { class: 'defter-kase', 'data-renk': bransKimligi(brans).renk })
    kaseler.push({ yer, satir })
    return dugme([
      yer,
      el('span', { class: 'satir-adi' }, brans),
      el('span', { class: 'satir-bilgi' }, `${ogrenilen} / ${toplam} öğrenildi`),
      bekleyenTekrar > 0 && el('span', { class: 'satir-tekrar' }, `${bekleyenTekrar} tekrar bekliyor`),
    ], () => turaBasla(depo, { brans, test }), { class: 'satir' })
  }

  return {
    ad: 'branslar',
    icerik: [
      baslik('Branşlar'),
      el('p', { class: 'kunye' }, 'Dokunduğun branştan tur başlar.'),
      bolum('temel'),
      bolum('klinik'),
    ],
    async yerlesince() {
      for (const { yer, satir } of kaseler) {
        const { tuval } = await bransKasesi(satir.brans, { ...satir, sigdir: { en: Math.min(KASE_BOYU + 10, yer.offsetWidth - 14), boy: KASE_BOYU } })
        if (!yer.isConnected) return // başka ekrana geçildi
        yer.append(tuval)
        renklendir(tuval)
      }
    },
  }
}
