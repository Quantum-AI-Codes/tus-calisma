import { gunBasi, gunKaydir, vadesiGeldi } from './tekrar.js'

export function ozet({ sorular, kartlar, cevaplar, simdi }) {
  const gecerliSorular = new Map(sorular.filter(soru => !soru.iptal).map(soru => [soru.id, soru]))
  const son7Gun = Array.from({ length: 7 }, (_, i) => ({
    gun: gunKaydir(simdi, i - 6), dogru: 0, yanlis: 0,
  }))
  const gunler = new Map(son7Gun.map(gun => [gun.gun, gun]))
  const bugun = gunler.get(gunBasi(simdi))
  const yarin = gunKaydir(simdi, 1)
  const haftaBasi = gunKaydir(simdi, -((new Date(simdi).getDay() + 6) % 7)) // pazartesi
  const ilkCevaplar = new Map()
  const sonCevaplar = new Map()
  for (const cevap of cevaplar) {
    if (!gecerliSorular.has(cevap.soruId)) continue
    const onceki = ilkCevaplar.get(cevap.soruId)
    if (!onceki || cevap.tarih < onceki.tarih) ilkCevaplar.set(cevap.soruId, cevap)
    const sonraki = sonCevaplar.get(cevap.soruId)
    if (!sonraki || sonraki.tarih <= cevap.tarih) sonCevaplar.set(cevap.soruId, cevap)
    const gun = gunler.get(gunBasi(cevap.tarih))
    if (gun) gun[cevap.dogruMu ? 'dogru' : 'yanlis']++
  }

  const bekleyenler = new Set()
  let yarinTekrar = 0
  for (const kart of kartlar) {
    if (!gecerliSorular.has(kart.soruId)) continue
    if (vadesiGeldi(kart, simdi)) bekleyenler.add(kart.soruId)
    if (gunBasi(kart.due) === yarin) yarinTekrar++
  }

  const branslar = new Map()
  let ilkDenemeDogru = 0
  let ogrenilen = 0
  for (const { id, test, brans } of gecerliSorular.values()) {
    const anahtar = `${test}:${brans}`
    if (!branslar.has(anahtar)) {
      branslar.set(anahtar, {
        test, brans, toplam: 0, cozulen: 0, ogrenilen: 0,
        ilkDenemeDogru: 0, ilkDenemeToplam: 0, bekleyenTekrar: 0,
      })
    }
    const satir = branslar.get(anahtar)
    satir.toplam++
    if (bekleyenler.has(id)) satir.bekleyenTekrar++
    if (sonCevaplar.get(id)?.dogruMu) {
      satir.ogrenilen++
      ogrenilen++
    }
    const ilk = ilkCevaplar.get(id)
    if (ilk) {
      satir.cozulen++
      satir.ilkDenemeToplam++
      if (ilk.dogruMu) {
        satir.ilkDenemeDogru++
        ilkDenemeDogru++
      }
    }
  }

  const cevapSayisi = gun => gun.dogru + gun.yanlis
  return {
    toplamSoru: gecerliSorular.size, cozulenSoru: ilkCevaplar.size, ogrenilen,
    ilkDenemeDogru, ilkDenemeToplam: ilkCevaplar.size,
    bugunCevap: cevapSayisi(bugun), dunCevap: cevapSayisi(son7Gun.at(-2)),
    // Tur numarası ve tablet sayısı geriye gitmesin: paketi silinmiş soruların cevapları da sayılır.
    toplamCevap: cevaplar.length,
    turSayisi: new Set(cevaplar.map(cevap => cevap.turId)).size,
    haftaGunu: son7Gun.filter(gun => gun.gun >= haftaBasi && cevapSayisi(gun) > 0).length,
    bekleyenTekrar: bekleyenler.size, yarinTekrar, son7Gun,
    branslar: [...branslar.values()].sort((a, b) =>
      b.test.localeCompare(a.test, 'tr') || a.brans.localeCompare(b.brans, 'tr')),
  }
}
