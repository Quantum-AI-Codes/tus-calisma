import { KullaniciHatasi } from './hata.js'
import { EN_COK_ARALIK, gunEkle } from './tekrar.js'

// İmza bilerek yoktur: yalnız telefonda kalır.
export const YEDEKLENEN_AYARLAR = ['tema', 'anaEkran', 'ses', 'titresim']
const SECENEKLER = { tema: ['sistem', 'acik', 'koyu'], anaEkran: ['recete', 'blister'] }
const secimler = [null, 'A', 'B', 'C', 'D', 'E']

function nesne(deger, alan) {
  if (deger === null || typeof deger !== 'object' || Array.isArray(deger)) {
    throw new KullaniciHatasi(`${alan} nesne olmalı.`)
  }
  return deger
}

function metin(deger, alan) {
  if (typeof deger !== 'string' || !deger.trim() || deger !== deger.trim()) {
    throw new KullaniciHatasi(`${alan} başında ve sonunda boşluk olmayan bir metin olmalı.`)
  }
  return deger
}

function sayi(deger, alan, { enAz = 0, enCok = Number.MAX_SAFE_INTEGER, tam = true } = {}) {
  if (!Number.isFinite(deger) || deger < enAz || deger > enCok || (tam && !Number.isSafeInteger(deger))) {
    throw new KullaniciHatasi(`${alan} geçerli bir sayı olmalı.`)
  }
  return deger
}

function tarih(deger, alan) {
  return sayi(deger, alan, { enCok: 8_640_000_000_000_000 })
}

function liste(deger, alan, temizle, anahtar) {
  if (!Array.isArray(deger)) throw new KullaniciHatasi(`${alan} bir liste olmalı.`)
  const gorulen = new Set()
  return Array.from(deger, (oge, sira) => {
    const konum = `${alan}, ${sira + 1}. kayıt`
    const temiz = temizle(nesne(oge, konum), konum)
    if (gorulen.has(temiz[anahtar])) throw new KullaniciHatasi(`${konum}: kimlik tekrarlanmış.`)
    gorulen.add(temiz[anahtar])
    return temiz
  })
}

function cevapTemizle(cevap, alan) {
  const { id, turId, soruId, secim, dogruMu } = cevap
  metin(turId, `${alan}: turId`)
  metin(soruId, `${alan}: soruId`)
  if (turId.includes(':') || id !== `${turId}:${soruId}`) {
    throw new KullaniciHatasi(`${alan}: cevap kimliği geçersiz.`)
  }
  if (!secimler.includes(secim)) throw new KullaniciHatasi(`${alan}: seçim geçersiz.`)
  if (typeof dogruMu !== 'boolean' || (secim === null && dogruMu)) {
    throw new KullaniciHatasi(`${alan}: dogruMu geçersiz.`)
  }
  return { id, turId, soruId, secim, dogruMu, tarih: tarih(cevap.tarih, `${alan}: tarih`) }
}

function kartTemizle(kart, alan) {
  let due = tarih(kart.due, `${alan}: due`)
  const last_review = tarih(kart.last_review, `${alan}: last_review`)
  if (due < last_review) throw new KullaniciHatasi(`${alan}: vade son cevaptan önce olamaz.`)
  let scheduled_days = sayi(kart.scheduled_days, `${alan}: scheduled_days`, { enAz: 1, enCok: EN_COK_ARALIK + 1 })
  // Eski sürüm sınırı bir gün aşan kart yazabiliyordu: aralık ve vade birlikte sınıra iner.
  if (scheduled_days > EN_COK_ARALIK) {
    scheduled_days = EN_COK_ARALIK
    due = tarih(gunEkle(last_review, EN_COK_ARALIK), `${alan}: due`)
  }
  const reps = sayi(kart.reps, `${alan}: reps`, { enAz: 1 })
  return {
    soruId: metin(kart.soruId, `${alan}: soruId`), due, last_review, reps,
    stability: sayi(kart.stability, `${alan}: stability`, { enAz: 0.001, enCok: 36_500, tam: false }),
    difficulty: sayi(kart.difficulty, `${alan}: difficulty`, { enAz: 1, enCok: 10, tam: false }),
    elapsed_days: sayi(kart.elapsed_days, `${alan}: elapsed_days`),
    scheduled_days,
    learning_steps: sayi(kart.learning_steps, `${alan}: learning_steps`, { enCok: 0 }),
    lapses: sayi(kart.lapses, `${alan}: lapses`, { enCok: reps }),
    state: sayi(kart.state, `${alan}: state`, { enAz: 2, enCok: 2 }),
  }
}

function paketTemizle(paket, alan) {
  const soruSayisi = sayi(paket.soruSayisi, `${alan}: soruSayisi`, { enCok: 10_000 })
  return {
    id: metin(paket.id, `${alan}: id`),
    ad: metin(paket.ad, `${alan}: ad`),
    kaynak: metin(paket.kaynak, `${alan}: kaynak`),
    soruSayisi,
    iptalSayisi: sayi(paket.iptalSayisi, `${alan}: iptalSayisi`, { enCok: soruSayisi }),
    yuklenme: tarih(paket.yuklenme, `${alan}: yuklenme`),
  }
}

export function yedekDogrula(yedek) {
  nesne(yedek, 'Yedek')
  const ayarlar = {}
  const gelenAyarlar = nesne(yedek.ayarlar, 'Yedek ayarları')
  for (const [ad, secenekler] of Object.entries(SECENEKLER)) {
    if (!Object.hasOwn(gelenAyarlar, ad)) continue // eski yedeklerde yok
    if (!secenekler.includes(gelenAyarlar[ad])) throw new KullaniciHatasi(`Yedekte ${ad} geçersiz.`)
    ayarlar[ad] = gelenAyarlar[ad]
  }
  for (const ad of ['ses', 'titresim']) {
    if (!Object.hasOwn(gelenAyarlar, ad)) continue // eski yedeklerde yok
    if (typeof gelenAyarlar[ad] !== 'boolean') throw new KullaniciHatasi(`Yedekte ${ad} ayarı geçersiz.`)
    ayarlar[ad] = gelenAyarlar[ad]
  }
  return {
    tarih: tarih(yedek.tarih, 'Yedek tarihi'),
    cevaplar: liste(yedek.cevaplar, 'Cevaplar', cevapTemizle, 'id'),
    kartlar: liste(yedek.kartlar, 'Kartlar', kartTemizle, 'soruId'),
    ayarlar,
    paketler: liste(yedek.paketler, 'Paketler', paketTemizle, 'id'),
  }
}

export function yedekOlustur({ cevaplar, kartlar, ayarlar, paketler, simdi }) {
  const yedek = yedekDogrula({ tarih: simdi, cevaplar, kartlar, ayarlar, paketler })
  const gun = new Date(simdi)
  const yil = String(gun.getFullYear()).padStart(4, '0')
  const ay = String(gun.getMonth() + 1).padStart(2, '0')
  const gunNo = String(gun.getDate()).padStart(2, '0')
  return {
    ad: `tus-yedek-${yil}-${ay}-${gunNo}.json`,
    metin: JSON.stringify({ bicim: 'tus-yedek', surum: 1, ...yedek }, null, 2),
  }
}

export function yedekOku(metin) {
  let yedek
  try {
    yedek = JSON.parse(metin)
  } catch {
    throw new KullaniciHatasi('Yedek geçerli bir JSON dosyası değil.')
  }
  if (yedek?.bicim !== 'tus-yedek' || yedek.surum !== 1) {
    throw new KullaniciHatasi('Yedek biçimi tus-yedek, sürümü 1 olmalı.')
  }
  return yedekDogrula(yedek)
}
