import { bildir, git, onayla } from './ortak.js'

let basliyor = false

export async function yarimTur(depo) {
  const tur = await depo.aktifTur()
  return tur && tur.siradaki < tur.soruIdleri.length ? tur : null
}

export function turSirasi(tur) {
  return `${tur.siradaki + 1}/${tur.soruIdleri.length}`
}

export async function turaBasla(depo, { brans = null, test = null } = {}) {
  if (basliyor) return
  basliyor = true
  try {
    const yarim = await yarimTur(depo)
    if (yarim) {
      const onay = await onayla(
        `Yarım kalan tur (${turSirasi(yarim)}) kapanacak. Verdiğin cevaplar kalır.`, 'Yeni tura başla')
      if (!onay) return
    }
    const tur = await depo.turBaslat({ brans, test, simdi: Date.now(), rastgele: Math.random })
    if (tur) return git('#/tur')
    bildir('Bugün burada sorulacak soru kalmadı.')
  } finally {
    basliyor = false
  }
}
