// İlaç folyosundaki püskürtme yazı: 5 × 7 nokta matrisi, Türkçe işaretler üstte üç, altta iki sıra taşar.
const HARFLER = {
  0: [14, 17, 17, 17, 17, 17, 14], 1: [4, 12, 4, 4, 4, 4, 14], 2: [14, 17, 1, 2, 4, 8, 31], 3: [31, 2, 4, 2, 1, 17, 14],
  4: [2, 6, 10, 18, 31, 2, 2], 5: [31, 16, 30, 1, 1, 17, 14], 6: [6, 8, 16, 30, 17, 17, 14], 7: [31, 1, 2, 4, 8, 8, 8],
  8: [14, 17, 17, 14, 17, 17, 14], 9: [14, 17, 17, 15, 1, 2, 12], '.': [0, 0, 0, 0, 0, 12, 12],
  A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30], C: [14, 17, 16, 16, 16, 17, 14], D: [28, 18, 17, 17, 17, 18, 28],
  E: [31, 16, 16, 30, 16, 16, 31], G: [14, 17, 16, 23, 17, 17, 15], I: [14, 4, 4, 4, 4, 4, 14], K: [17, 18, 20, 24, 20, 18, 17],
  L: [16, 16, 16, 16, 16, 16, 31], M: [17, 27, 21, 21, 17, 17, 17], N: [17, 17, 25, 21, 19, 17, 17], O: [14, 17, 17, 17, 17, 17, 14],
  P: [30, 17, 17, 30, 16, 16, 16], R: [30, 17, 17, 30, 20, 18, 17], S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14], Z: [31, 1, 2, 4, 8, 16, 31],
}
const ISARETLER = { // [satır, noktalar]; satır 0 harfin üst sırasıdır
  Ü: ['U', [-2, 10]], Ö: ['O', [-2, 10]], İ: ['I', [-2, 4]], Ğ: ['G', [-3, 17], [-2, 14]],
  Ş: ['S', [7, 4], [8, 12]], Ç: ['C', [7, 4], [8, 12]],
}
export const HARF_ENI = 6 // aradaki boşlukla, nokta sayısı

// Metnin nokta yerleri: [sütun, satır]
export function noktalariBul(metin) {
  const noktalar = []
  for (const [i, harf] of [...metin].entries()) {
    if (harf === ' ') continue
    const [asil, ...isaretler] = ISARETLER[harf] ?? [harf]
    const satirlar = [...HARFLER[asil].entries(), ...isaretler]
    for (const [satir, bitler] of satirlar) {
      for (let sutun = 0; sutun < 5; sutun++) {
        if (bitler & (16 >> sutun)) noktalar.push([i * HARF_ENI + sutun, satir])
      }
    }
  }
  return noktalar
}

const KENAR = .055 // folyonun enine göre
const EN_BUYUK_ARALIK = .0061
const YAZI_ARASI = 2 // en az bu kadar harf

// Yazıları iki kenar arasına eşit boşlukla dizer; bütün satırlar aynı boydadır, en uzunu belirler.
// -> { aralik, yerler: satır başına yazıların x'leri }
export function baskiyiYerlestir(satirlar, en) {
  const ic = en * (1 - 2 * KENAR)
  const uzunluk = Math.max(...satirlar.map(satir => satir.join('').length + (satir.length - 1) * YAZI_ARASI))
  const aralik = Math.min(en * EN_BUYUK_ARALIK, ic / (uzunluk * HARF_ENI))
  const yerler = satirlar.map(satir => {
    const enler = satir.map(yazi => (yazi.length * HARF_ENI - 1) * aralik)
    const bosluk = (ic - enler.reduce((toplam, x) => toplam + x)) / (satir.length - 1)
    let x = en * KENAR
    return enler.map(yaziEni => {
      const yer = x
      x += yaziEni + bosluk
      return yer
    })
  })
  return { aralik, yerler }
}

// (x, y) harflerin sol üst köşesi, aralik: iki nokta arası (px). Püskürtme başlığı hafifçe titrer.
export function noktaBas(c, metin, x, y, aralik) {
  let s = metin.length * 7919 + Math.round(x * 31 + y * 17) + 1
  const rastgele = () => (s = (s * 16807) % 2147483647) / 2147483647
  for (const [sutun, satir] of noktalariBul(metin)) {
    const kayma = Math.sin(sutun * .11 + y) * .16
    c.globalAlpha = .8 + .2 * rastgele()
    c.beginPath()
    c.arc(x + (sutun + .5 + (rastgele() - .5) * .16) * aralik, y + (satir + .5 + kayma + (rastgele() - .5) * .2) * aralik,
      aralik * (.52 + .1 * rastgele()), 0, 7)
    c.fill()
  }
  c.globalAlpha = 1
}
