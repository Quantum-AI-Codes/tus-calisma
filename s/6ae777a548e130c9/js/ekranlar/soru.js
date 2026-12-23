import { el, gizli, TEST_ADI } from './ortak.js'

export function soruKunyesi(soru) {
  return [TEST_ADI[soru.test], soru.donem, `Soru ${soru.no}`, soru.bransTahmini && 'branş: tahmin']
    .filter(Boolean).join(' · ')
}

// Kökün ilk `son` karakteri; kitapçıkta altı çizili yerler <u> içinde. Metin yalnız metin düğümü olarak eklenir.
export function kokParcalari({ kok, vurgu = [] }, son = kok.length) {
  const parcalar = []
  let konum = 0
  for (const [bas, bit] of vurgu) {
    if (bas >= son) break
    parcalar.push(kok.slice(konum, bas), el('u', {}, kok.slice(bas, Math.min(bit, son))))
    konum = Math.min(bit, son)
  }
  return [...parcalar, kok.slice(konum, son)]
}

export function soruGovdesi(soru) {
  return el('div', { class: 'soru' },
    el('p', { class: 'kok' }, ...kokParcalari(soru)),
    soru.gorsel && el('img', { src: soru.gorsel, alt: 'Sorunun görseli' }))
}

export function sikIcerigi(harf, metin) {
  return [
    el('span', { class: 'harf' }, harf),
    el('span', { class: 'sik-metni' }, el('span', { class: 'ad' }, metin)),
  ]
}

// Doğru şıkkı ve yanlış seçimi yazıyla işaretler. oge: sikIcerigi taşıyan şık öğesi.
// dogruSecim: doğru seçilen şıktaki yazı; tur ekranında yoktur, orada kalem işareti ve DOĞRU kaşesi gösterir.
export function sikIsaretle(oge, harf, dogru, verilen, dogruSecim) {
  if (harf !== dogru && harf !== verilen) return
  oge.dataset.durum = harf === dogru ? 'dogru' : 'yanlis'
  const secilenDogru = harf === dogru && harf === verilen
  oge.querySelector('.sik-metni').append(secilenDogru && !dogruSecim
    ? gizli('Doğru cevap, senin seçimin')
    : el('strong', { class: 'isaret' }, secilenDogru ? dogruSecim : harf === dogru ? 'Doğru cevap' : 'Cevabın'))
}
