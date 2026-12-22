import { gunBasi, vadesiGeldi } from './tekrar.js'

export const TUR_UZUNLUGU = 10

export function turSec({ sorular, kartlar, cevaplar, simdi, brans = null, test = null, rastgele = Math.random }) {
  const soruKartlari = new Map(kartlar.map(kart => [kart.soruId, kart]))
  const sonCevaplar = new Map()
  for (const cevap of cevaplar) {
    const onceki = sonCevaplar.get(cevap.soruId)
    if (!onceki || onceki.tarih <= cevap.tarih) sonCevaplar.set(cevap.soruId, cevap)
  }

  const tekrar = []
  const yeni = []
  const eski = []
  const bugun = gunBasi(simdi)
  for (const soru of sorular) {
    if (soru.iptal || (brans !== null && brans !== soru.brans) || (test !== null && test !== soru.test)) continue
    const kart = soruKartlari.get(soru.id)
    const cevap = sonCevaplar.get(soru.id)
    if (kart && vadesiGeldi(kart, simdi)) {
      tekrar.push({ id: soru.id, tarih: kart.due })
    } else if (!cevap && !kart) {
      yeni.push(soru.id)
    } else if (cevap && (cevap.dogruMu || gunBasi(cevap.tarih) !== bugun)) {
      eski.push({ id: soru.id, tarih: cevap.tarih })
    }
  }

  for (let i = yeni.length - 1; i > 0; i--) {
    const j = Math.floor(rastgele() * (i + 1))
    const onceki = yeni[i]
    yeni[i] = yeni[j]
    yeni[j] = onceki
  }
  tekrar.sort((a, b) => a.tarih - b.tarih)
  eski.sort((a, b) => a.tarih - b.tarih)
  return [...tekrar.map(soru => soru.id), ...yeni, ...eski.map(soru => soru.id)].slice(0, TUR_UZUNLUGU)
}
