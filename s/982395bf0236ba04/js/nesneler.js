// Fotoğraf nesneleri (ikonlar/nesne/*.webp) ve üzerlerindeki yerler.
const gorseller = new Map()

export const gorselAdresi = ad => new URL(`../ikonlar/nesne/${ad}.webp`, import.meta.url).href

// Görseli bir kez yükler ve çözer; hazır olan görsel ilk karede görünür.
export function gorselYukle(ad) {
  if (!gorseller.has(ad)) {
    const resim = new Image()
    resim.src = gorselAdresi(ad)
    gorseller.set(ad, resim.decode().then(() => resim))
  }
  return gorseller.get(ad)
}

// Süs görselleri ekranı bekletmez: en çok bu kadar beklenir, sonrası gelince yerleşir.
export const enCokBekle = (soz, ms = 800) => Promise.race([soz, new Promise(tamam => setTimeout(tamam, ms))])

// yazi.webp parçaları: [x, y, en, boy, satır çizgisi]. "b": aynı rakamın ikinci yazılışı.
export const YAZI = {
  0: [0, 0, 68, 108, 97], 1: [72, 0, 57, 108, 97], 2: [133, 0, 80, 108, 97], 3: [217, 0, 64, 108, 97],
  4: [285, 0, 70, 108, 97], 5: [359, 0, 77, 108, 97], 6: [440, 0, 61, 108, 97], 7: [505, 0, 60, 108, 97],
  8: [569, 0, 59, 108, 97], 9: [632, 0, 72, 108, 97], '0b': [708, 0, 69, 134, 101], '1b': [781, 0, 50, 134, 101],
  '2b': [835, 0, 105, 134, 101], '3b': [944, 0, 66, 134, 101], '4b': [1014, 0, 76, 134, 101], '5b': [1094, 0, 94, 134, 101],
  '6b': [1192, 0, 61, 134, 101], '7b': [1257, 0, 64, 134, 101], '8b': [1325, 0, 93, 134, 101], '9b': [1422, 0, 57, 134, 101],
  nokta: [1483, 0, 20, 140, 92], bolu: [1507, 0, 60, 140, 92], tire: [95, 144, 80, 140, 94], Rp: [203, 144, 219, 140, 94],
  soru: [426, 144, 214, 153, 100],
}
