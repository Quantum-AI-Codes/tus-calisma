// Folyo sesi (saf işlev): düzensiz aralıklı kısa çıtırtılar, çöken kabarcığın tok "pıt"ı ve yırtılma anındaki parlak hışırtı.
// Her çağrı biraz farklıdır. guc: 0–1; hafif dokunuşta yalnız birkaç çıtırtı kalır.
const TEPE = .19

// Dar bir banttan geçen, hızla sönen tek gürültü tanesi.
function tane(veri, bas, hiz, frekans, tepe, sure, rastgele) {
  const n = Math.min(veri.length - bas, Math.round(sure * 5 * hiz))
  const r = Math.exp(-Math.PI * frekans * .45 / hiz) // geniş bant: ıslık değil çıtırtı
  const a1 = 2 * r * Math.cos(2 * Math.PI * frekans / hiz)
  const a2 = -r * r
  let y1 = 0
  let y2 = 0
  for (let i = 0; i < n; i++) {
    const y = (rastgele() * 2 - 1) * (1 - r) + a1 * y1 + a2 * y2
    y2 = y1
    y1 = y
    veri[bas + i] += y * tepe * Math.min(1, i / (hiz * .0002)) * Math.exp(-i / (sure * hiz))
  }
}

export function folyoSesi(hiz, { guc = 1, rastgele = Math.random } = {}) {
  const arasi = (enAz, enCok) => enAz + (enCok - enAz) * rastgele()
  const sure = arasi(.27, .34) * (guc < 1 ? .6 : 1)
  const veri = new Float32Array(Math.round((sure + .06) * hiz))
  const taneSayisi = Math.round(arasi(36, 56) * (guc < 1 ? .4 : 1))
  const yirtilma = arasi(.02, .032)

  // Taneler yırtılmada sıktır, sonra üstel seyrekleşir; birkaç güçlü çıtırtı öbürlerinden ayrılır.
  for (let i = 0; i < taneSayisi; i++) {
    const an = yirtilma + Math.min(sure - .02, -Math.log(1 - rastgele() * .97) * sure * .3)
    const guclu = rastgele() < .16
    const tepe = (guclu ? arasi(.7, 1) : arasi(.08, .4)) * Math.exp(-(an - yirtilma) / sure * 1.5)
    tane(veri, Math.round(an * hiz), hiz, arasi(2200, 8800), tepe, guclu ? arasi(.0016, .004) : arasi(.0005, .002), rastgele)
  }
  if (guc === 1) {
    tane(veri, Math.round(yirtilma * hiz), hiz, 6200, .55, .011, rastgele)
    const f0 = arasi(195, 220)
    const n = Math.round(.045 * hiz)
    let evre = 0
    for (let i = 0; i < n; i++) {
      const t = i / hiz
      evre += 2 * Math.PI * (150 + (f0 - 150) * Math.exp(-t / .008)) / hiz
      veri[i] += Math.sin(evre) * .4 * Math.min(1, t / .0012) * Math.exp(-t / .0095)
    }
  }
  const enBuyuk = veri.reduce((tepe, deger) => Math.max(tepe, Math.abs(deger)), 1e-6)
  const kazanc = TEPE * guc / enBuyuk
  for (let i = 0; i < veri.length; i++) veri[i] *= kazanc
  return veri
}
