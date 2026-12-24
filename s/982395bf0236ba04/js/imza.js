// Kullanıcının kendi imzası: kayıt, denetim ve atıldığı ritimle yeniden çizim (saf işlevler; çizim verilen tuvale yapılır).
// Biçim: { en, boy, cizgiler: [[x, y, t, x, y, t, …], …] }; ölçü birimi imza alanının eninin binde biri, t milisaniye.
export const EN_COK_NOKTA = 1500
export const EN_COK_CIZGI = 40
const EN_COK_OLCU = 3000
const EN_COK_SURE = 600_000
const EN_COK_ARA = 400 // kayıtta iki çizgi arasındaki uzun beklemeler buna iner, süre sınırı aşılmasın (ms)
const KALEM_ARASI = 90 // yeniden yazarken iki çizgi arasında en çok bu kadar durulur (ms)

export const sonuncu = dizi => dizi[dizi.length - 1] // dizinin "at" işlevi eski tarayıcıda yok

// noktalar: [[{ x, y, t }, …], …] -> kaydedilecek imza | null (çizgi yoksa). Boş kenarlar kırpılır.
export function imzaOlustur(noktaCizgileri, alanEni) {
  const cizgiler = noktaCizgileri.filter(cizgi => cizgi.length)
  if (!cizgiler.length) return null
  const hepsi = cizgiler.flat()
  const birim = 1000 / alanEni
  const enAz = alan => hepsi.reduce((deger, nokta) => Math.min(deger, nokta[alan]), Infinity)
  const enCok = alan => hepsi.reduce((deger, nokta) => Math.max(deger, nokta[alan]), -Infinity)
  const [x0, y0, t0] = [enAz('x'), enAz('y'), enAz('t')]
  let ileri = 0
  let onceki = t0
  return {
    en: Math.max(1, Math.round((enCok('x') - x0) * birim)),
    boy: Math.max(1, Math.round((enCok('y') - y0) * birim)),
    cizgiler: cizgiler.map(cizgi => {
      ileri += Math.max(0, cizgi[0].t - onceki - EN_COK_ARA)
      onceki = sonuncu(cizgi).t
      return cizgi.flatMap(({ x, y, t }) =>
        [Math.round((x - x0) * birim), Math.round((y - y0) * birim), Math.round(t - t0 - ileri)])
    }),
  }
}

// Depodan gelen imza bozuk ya da aşırı büyükse yok sayılır.
export function imzaDenetle(imza) {
  const arada = (deger, enAz, enCok) => Number.isFinite(deger) && deger >= enAz && deger <= enCok
  if (!imza || !arada(imza.en, 1, EN_COK_OLCU) || !arada(imza.boy, 1, EN_COK_OLCU)) return null
  const { en, boy, cizgiler } = imza
  if (!Array.isArray(cizgiler) || !arada(cizgiler.length, 1, EN_COK_CIZGI)) return null
  let onceki = 0
  let adet = 0
  for (const cizgi of cizgiler) {
    if (!Array.isArray(cizgi) || !cizgi.length || cizgi.length % 3) return null
    adet += cizgi.length / 3
    if (adet > EN_COK_NOKTA) return null
    for (let i = 0; i < cizgi.length; i += 3) {
      if (!arada(cizgi[i], 0, en + 1) || !arada(cizgi[i + 1], 0, boy + 1) || !arada(cizgi[i + 2], onceki, EN_COK_SURE)) return null
      onceki = cizgi[i + 2]
    }
  }
  return { en, boy, cizgiler }
}

// Çizim dilimleri: her dilim iki orta nokta arasında bir eğridir, hızlı yerde ince. İlk ve son dilim uca kadar uzanır.
// cizgi: [{ x, y, t }], hizBirimi: "ortalama" sayılan hız (birim/ms) -> [{ x0, y0, cx, cy, x1, y1, kalin, t }]
export function dilimle(cizgi, hizBirimi) {
  if (cizgi.length === 1) {
    const [{ x, y, t }] = cizgi
    return [{ x0: x, y0: y, cx: x, cy: y, x1: x, y1: y, kalin: 1.15, t }]
  }
  const dilimler = []
  let kalin = .9
  let x0 = cizgi[0].x
  let y0 = cizgi[0].y
  for (let i = 1; i < cizgi.length; i++) {
    const once = cizgi[i - 1]
    const { x, y, t } = cizgi[i]
    const hiz = Math.hypot(x - once.x, y - once.y) / Math.max(1, t - once.t) / hizBirimi
    kalin += (1.3 / (1 + .45 * hiz) - kalin) * .3
    const son = i === cizgi.length - 1
    const x1 = son ? x : (once.x + x) / 2
    const y1 = son ? y : (once.y + y) / 2
    dilimler.push({ x0, y0, cx: once.x, cy: once.y, x1, y1, kalin, t })
    x0 = x1
    y0 = y1
  }
  return dilimler
}

export function dilimCiz(c, { x0, y0, cx, cy, x1, y1, kalin }, kalinlik) {
  c.lineWidth = kalin * kalinlik
  c.beginPath()
  c.moveTo(x0, y0)
  c.quadraticCurveTo(cx, cy, x1, y1 + (x0 === x1 && y0 === y1 ? .01 : 0))
  c.stroke()
}

// İmzayı en × boy kutusuna sığdırır ve ritmini en çok enCokSure ms'ye sıkıştırır.
// -> { sure, cizgiler: [{ bas, son, dilimler }] }; zamanlar sıfırdan başlar.
export function imzayiHazirla(imza, { en, boy, enCokSure = 1200 }) {
  const oran = Math.min(en / imza.en, boy / imza.boy)
  const payX = (en - imza.en * oran) / 2
  const payY = (boy - imza.boy * oran) / 2
  let ileri = 0 // kalem havadayken atılan süre
  let onceki = 0
  const cizgiler = imza.cizgiler.map(duz => {
    ileri += Math.max(0, duz[2] - onceki - KALEM_ARASI)
    const cizgi = []
    for (let i = 0; i < duz.length; i += 3) cizgi.push({ x: payX + duz[i] * oran, y: payY + duz[i + 1] * oran, t: duz[i + 2] - ileri })
    onceki = sonuncu(duz)
    return cizgi
  })
  const sure = sonuncu(sonuncu(cizgiler)).t
  const hizlanma = Math.min(1, enCokSure / Math.max(1, sure))
  return {
    sure: sure * hizlanma,
    cizgiler: cizgiler.map(cizgi => ({
      bas: cizgi[0].t * hizlanma,
      son: sonuncu(cizgi).t * hizlanma,
      dilimler: dilimle(cizgi, en / 700).map(dilim => ({ ...dilim, t: dilim.t * hizlanma })),
    })),
  }
}
