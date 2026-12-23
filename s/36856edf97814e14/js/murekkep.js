// Mürekkep motoru (saf işlev): kalıbın alfa değerlerini kâğıda basılmış lastik kaşe izine çevirir.
// Kenar dağılır, kenarda mürekkep birikir, içeride basınç ve kuruluk farkı kalır.
const DOKU_BOYU = 512 // ikinin kuvveti: "& 511" ile başa sarılır
let dokular

// Hücre büyüklüğünde rastgele noktalar arasında yumuşak geçiş: kâğıdın ve lastiğin düzensizliği.
function dokuKatmani(hucre, tohum) {
  const kare = DOKU_BOYU / hucre
  const noktalar = new Float32Array(kare * kare)
  let s = tohum
  for (let i = 0; i < noktalar.length; i++) {
    s = (s * 16807) % 2147483647
    noktalar[i] = s / 2147483647
  }
  const katman = new Float32Array(DOKU_BOYU * DOKU_BOYU)
  for (let y = 0; y < DOKU_BOYU; y++) {
    const satir = Math.floor(y / hucre)
    const ty = y / hucre - satir
    const sy = ty * ty * (3 - 2 * ty)
    const ust = satir * kare
    const alt = ((satir + 1) % kare) * kare
    for (let x = 0; x < DOKU_BOYU; x++) {
      const sutun = Math.floor(x / hucre)
      const sonraki = (sutun + 1) % kare
      const tx = x / hucre - sutun
      const sx = tx * tx * (3 - 2 * tx)
      const u = noktalar[ust + sutun] + (noktalar[ust + sonraki] - noktalar[ust + sutun]) * sx
      const v = noktalar[alt + sutun] + (noktalar[alt + sonraki] - noktalar[alt + sutun]) * sx
      katman[y * DOKU_BOYU + x] = u + (v - u) * sy
    }
  }
  return katman
}

// İki eksende kayan ortalama.
function bulanik(alfa, en, boy, r) {
  const ara = new Float32Array(alfa.length)
  const sonuc = new Float32Array(alfa.length)
  const pay = 1 / (2 * r + 1)
  for (let y = 0; y < boy; y++) {
    const i = y * en
    let toplam = 0
    for (let x = -r; x <= r; x++) toplam += alfa[i + Math.min(en - 1, Math.max(0, x))]
    for (let x = 0; x < en; x++) {
      ara[i + x] = toplam * pay
      toplam += alfa[i + Math.min(en - 1, x + r + 1)] - alfa[i + Math.max(0, x - r)]
    }
  }
  // Satır satır ilerler: sütun sütun gezmek bellekte çok daha yavaş.
  const toplamlar = new Float32Array(en)
  for (let y = -r; y <= r; y++) {
    const i = Math.min(boy - 1, Math.max(0, y)) * en
    for (let x = 0; x < en; x++) toplamlar[x] += ara[i + x]
  }
  for (let y = 0; y < boy; y++) {
    const i = y * en
    const giren = Math.min(boy - 1, y + r + 1) * en
    const cikan = Math.max(0, y - r) * en
    for (let x = 0; x < en; x++) {
      sonuc[i + x] = toplamlar[x] * pay
      toplamlar[x] += ara[giren + x] - ara[cikan + x]
    }
  }
  return sonuc
}

function yumusak(bas, son, x) {
  const t = Math.min(1, Math.max(0, (x - bas) / (son - bas)))
  return t * t * (3 - 2 * t)
}

// alfa: 0–1 değerler. olcek: bir CSS pikselindeki tuval pikseli. dolu: 0 kuru … 1 taze mürekkep.
// tohum: aynı kaşenin farklı basılışları. leke: içerideki kusurların gücü. -> yeni alfa (0–1)
export function murekkeple(alfa, en, boy, { olcek = 2, dolu = 1, tohum = 1, leke = 1 } = {}) {
  dokular ??= [dokuKatmani(64, 11), dokuKatmani(8, 23), dokuKatmani(2, 37)]
  const [genis, orta, ince] = dokular
  const yayilan = bulanik(alfa, en, boy, Math.max(1, Math.round(.6 * olcek)))
  const komsu = bulanik(alfa, en, boy, Math.round(3.2 * olcek))
  const sonuc = new Float32Array(alfa.length)
  const kuru = 1 - dolu
  const yonX = Math.cos(tohum * 2.4)
  const yonY = Math.sin(tohum * 2.4)
  const adim = 2 / olcek

  for (let y = 0; y < boy; y++) {
    const dokuY = ((y * adim + tohum * 311) & 511) * DOKU_BOYU
    for (let x = 0; x < en; x++) {
      const i = y * en + x
      if (yayilan[i] <= .04) continue
      const n = dokuY + ((x * adim + tohum * 197) & 511)
      const kenar = yumusak(.3, .72, yayilan[i] + (orta[n] - .5) * .34 + (ince[n] - .5) * .2)
      const biriken = 1 - yumusak(.45, .98, komsu[i])
      const basinc = ((x / en - .5) * yonX + (y / boy - .5) * yonY) * .22 // eğik basış
      const bosluk = ince[n] * .55 + orta[n] * .3 + genis[n] * .35 // kâğıdın almadığı noktalar
      let yogunluk = .86 + .14 * biriken + basinc * (.35 + kuru) - yumusak(.5, .95, genis[n]) * (.1 + .4 * kuru) * leke
      yogunluk *= 1 - yumusak(.85 - .27 * kuru - basinc * .2, .97 - .2 * kuru, bosluk) * (.7 + .3 * kuru) * leke
      sonuc[i] = kenar * Math.min(1, Math.max(0, yogunluk)) * (.5 + .5 * dolu)
    }
  }
  return sonuc
}

// Tuval verisinin (RGBA) yalnız alfa kanalını yerinde değiştirir.
export function resmiMurekkeple(veri, en, boy, secenekler) {
  const alfa = new Float32Array(en * boy)
  for (let i = 0; i < alfa.length; i++) alfa[i] = veri[i * 4 + 3] / 255
  const basili = murekkeple(alfa, en, boy, secenekler)
  for (let i = 0; i < alfa.length; i++) veri[i * 4 + 3] = basili[i] * 255
}
