// Tükenmez kalemle yazılmış sayı ve sözcükler: yazi.webp'deki gerçek yazı parçaları yan yana dizilir.
import { gorselYukle, YAZI } from './nesneler.js'

const ADLAR = { '.': 'nokta', '/': 'bolu', '-': 'tire' }
const RAKAM_BOYU = 88 // atlasta bir rakamın boyu
const USTU = 101
const ALTI = 42
const ARA = 3
const KELIME_ARASI = 44

// "22.12" → parça adları. Yan yana aynı rakamlar iki ayrı yazılışla gelir ki basılmış gibi durmasın.
export function parcalar(metin) {
  let onceki = ''
  return metin.split(' ').map(kelime => kelime in YAZI && !/^\d/.test(kelime) ? [kelime] : [...kelime].map(harf => {
    if (!/\d/.test(harf)) return ADLAR[harf]
    onceki = onceki === harf ? `${harf}b` : harf
    return onceki
  }))
}

// boy: bir rakamın ekrandaki boyu (px). -> tuval; satır çizgisi altından boy × ALTI / RAKAM_BOYU yukarıdadır.
export async function elYazisi(metin, boy) {
  const atlas = await gorselYukle('yazi')
  const dizi = parcalar(metin)
  const oran = boy / RAKAM_BOYU
  const en = dizi.flat().reduce((toplam, ad) => toplam + YAZI[ad][2] - 8 + ARA, 8) + (dizi.length - 1) * KELIME_ARASI
  const olcek = oran * Math.max(2, devicePixelRatio)
  const tuval = document.createElement('canvas')
  tuval.width = Math.ceil(en * olcek)
  tuval.height = Math.ceil((USTU + ALTI) * olcek)
  tuval.className = 'el-yazisi'
  tuval.setAttribute('aria-hidden', 'true')
  tuval.style.width = `${en * oran}px`
  tuval.style.height = `${(USTU + ALTI) * oran}px`
  const c = tuval.getContext('2d')
  c.scale(olcek, olcek)
  c.imageSmoothingQuality = 'high'
  let x = 0
  for (const kelime of dizi) {
    for (const ad of kelime) {
      const [sx, sy, w, h, taban] = YAZI[ad]
      // Küçülen ince çizgi solmasın diye iki kat basılır.
      for (let kat = 0; kat < 2; kat++) c.drawImage(atlas, sx, sy, w, h, x, USTU - taban, w, h)
      x += w - 8 + ARA
    }
    x += KELIME_ARASI
  }
  return tuval
}
