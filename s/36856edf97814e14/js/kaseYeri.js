// Cevap kaşesinin yeri (saf işlev): yazının üstüne asla binmez, doğru şıkka en yakın boşluğa iner, gerekirse küçülür.
const OLCEKLER = [1, .88, .77, .67, .58, .5]
const KENAR = 6

// engeller: [{ sol, sag, ust, alt }] yazı satırları; alan: kâğıdın ölçüsü; hedef: doğru şıkkın orta yüksekliği;
// kase: { en, boy } eğik duruşuyla kapladığı kutu. -> { x, y, olcek, bedel } | null (hiç boşluk yok); bedel uzaklıkla ve küçülmeyle artar
export function kaseYeri({ engeller, alan, hedef, kase }) {
  let enIyi = null
  for (const olcek of OLCEKLER) {
    const en = kase.en * olcek
    const boy = kase.boy * olcek
    const kucukluk = (1 - olcek) * 320
    for (let x = alan.en - en - KENAR; x >= KENAR; x -= 10) {
      const bedelX = kucukluk + (alan.en - en - KENAR - x) * .3
      for (let y = KENAR; y <= alan.boy - boy - KENAR; y += 5) {
        const bedel = bedelX + Math.abs(y + boy / 2 - hedef)
        if (enIyi && bedel >= enIyi.bedel) continue
        const biner = engeller.some(e => e.sag > x && e.sol < x + en && e.alt > y && e.ust < y + boy)
        if (!biner) enIyi = { bedel, x, y, olcek }
      }
    }
  }
  return enIyi
}
