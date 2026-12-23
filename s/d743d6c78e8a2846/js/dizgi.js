// Kaşe kalıplarının çizim araçları: kutuya sığan yazı, kavisli yazı, yol biçimleri.
const GENISLIKLER = ['extra-condensed', 'condensed', 'semi-condensed', 'normal', 'semi-expanded', 'expanded']
const BUYUK_HARF = .69 // Archivo'da büyük harf yüksekliği / punto

export function yaziTipi(c, punto, genislik = 'normal', kalinlik = 800) {
  c.font = `${kalinlik} ${punto}px Archivo, "Arial Narrow", Arial, sans-serif`
  c.fontStretch = genislik
}

// Bir satırı (x, y) ortalı en × boy kutusuna doldurur: önce harf genişliği, sonra küçük bir ölçek payı.
export function blok(c, metin, x, y, en, boy, kalinlik = 800) {
  let punto = boy / BUYUK_HARF
  let genislik = GENISLIKLER[0]
  let olculen = 0
  for (const aday of GENISLIKLER) {
    yaziTipi(c, punto, aday, kalinlik)
    const olcu = c.measureText(metin).width
    if (olculen && olcu > en * 1.01) break
    genislik = aday
    olculen = olcu
  }
  let oran = en / olculen
  if (oran < .88) {
    punto *= oran / .88
    oran = .88
  }
  yaziTipi(c, punto, genislik, kalinlik)
  c.save()
  c.translate(x, y + punto * BUYUK_HARF / 2)
  c.scale(Math.min(oran, 1.1), 1)
  c.textAlign = 'center'
  c.textBaseline = 'alphabetic'
  c.fillText(metin, 0, 0)
  c.restore()
}

// Metni (x, y) merkezli r yarıçaplı çembere dizer; altta ise harfler çemberin altında düz durur.
export function kavis(c, metin, x, y, r, punto, { altta = false, ara = 1.5, kalinlik = 750 } = {}) {
  yaziTipi(c, punto, 'semi-expanded', kalinlik)
  c.textAlign = 'center'
  c.textBaseline = 'alphabetic'
  const enler = [...metin].map(harf => c.measureText(harf).width + ara)
  const cizgi = altta ? r + punto * BUYUK_HARF / 2 : punto * BUYUK_HARF / 2 - r
  const yon = altta ? -1 : 1
  let aci = -enler.reduce((toplam, en) => toplam + en, 0) / 2 / r
  for (const [i, harf] of [...metin].entries()) {
    c.save()
    c.translate(x, y)
    c.rotate(yon * (aci + enler[i] / 2 / r))
    c.fillText(harf, 0, cizgi)
    c.restore()
    aci += enler[i] / r
  }
}

// Dolu yüzeyden oyar (negatif çizim).
export function oy(c, ciz) {
  c.save()
  c.globalCompositeOperation = 'destination-out'
  ciz()
  c.restore()
}

export function cizgi(c, yol, kalinlik) {
  c.lineWidth = kalinlik
  c.stroke(new Path2D(yol))
}

export function dolgu(c, yol) {
  c.fill(new Path2D(yol))
}

export function noktalar(c, liste) {
  for (const [x, y, r] of liste) {
    c.beginPath()
    c.arc(x, y, r, 0, 7)
    c.fill()
  }
}

export function kutu(x, y, w, h, r) {
  return `M${x + r},${y}h${w - 2 * r}a${r},${r} 0 0 1 ${r},${r}v${h - 2 * r}a${r},${r} 0 0 1 ${-r},${r}` +
    `h${2 * r - w}a${r},${r} 0 0 1 ${-r},${-r}v${2 * r - h}a${r},${r} 0 0 1 ${r},${-r}z`
}

export function elips(x, y, rx, ry) {
  return `M${x - rx},${y}a${rx},${ry} 0 1 0 ${2 * rx},0a${rx},${ry} 0 1 0 ${-2 * rx},0z`
}

export function cokgen(koseler) {
  return `M${koseler.map(kose => kose.join()).join('L')}z`
}

export function altigen(x, y, r, donus = 0) {
  return cokgen([0, 1, 2, 3, 4, 5].map(i =>
    [x + r * Math.cos(i * Math.PI / 3 + donus), y + r * Math.sin(i * Math.PI / 3 + donus)]))
}

export function tirtil(x, y, r, sayi) {
  const yay = r * Math.sin(Math.PI / sayi) * 1.04
  let yol = ''
  for (let i = 0; i <= sayi; i++) {
    const aci = i / sayi * 2 * Math.PI - Math.PI / 2
    yol += i ? `A${yay},${yay} 0 0 1 ` : 'M'
    yol += `${(x + r * Math.cos(aci)).toFixed(2)},${(y + r * Math.sin(aci)).toFixed(2)}`
  }
  return `${yol}z`
}

export function dikeyYazi(c, metin, x, y, en, boy) {
  c.save()
  c.translate(x, y)
  c.rotate(-Math.PI / 2)
  blok(c, metin, 0, 0, en, boy, 750)
  c.restore()
}
