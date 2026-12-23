// Branş adından kaşenin mürekkebini, biçimini ve çizimini bulur.
// "aranan" branş adında geçer; "kisa" kaşeye yazılır; çizim ikonlar/brans/<cizim>.webp dosyasıdır.
const TANINANLAR = [
  { aranan: 'anatomi', kisa: 'Anatomi', renk: 'kirmizi', kalip: 'oval', cizim: 'anatomi' },
  { aranan: 'histoloji', kisa: 'Histoloji', renk: 'mavi', kalip: 'altigen', cizim: 'histoloji' },
  { aranan: 'fizyoloji', kisa: 'Fizyoloji', renk: 'turuncu', kalip: 'nabiz', cizim: 'fizyoloji' },
  { aranan: 'biyokimya', kisa: 'Biyokimya', renk: 'mor', kalip: 'elmas', cizim: 'biyokimya' },
  { aranan: 'mikrobiyoloji', kisa: 'Mikrobiyoloji', renk: 'yesil', kalip: 'petri', cizim: 'mikrobiyoloji' },
  { aranan: 'patoloji', kisa: 'Patoloji', renk: 'mavi', kalip: 'lam', cizim: 'patoloji' },
  { aranan: 'farmakoloji', kisa: 'Farmakoloji', renk: 'kirmizi', kalip: 'kapsul', cizim: 'farmakoloji' },
  { aranan: 'dahiliye', kisa: 'Dahiliye', renk: 'mavi', kalip: 'sekizgen', cizim: 'dahiliye' },
  { aranan: 'küçük staj', kisa: 'Küçük Stajlar', renk: 'mor', kalip: 'bilet', cizim: 'kucuk-stajlar' },
  { aranan: 'çocuk', kisa: 'Çocuk', renk: 'turuncu', kalip: 'tirtil', cizim: 'cocuk' },
  { aranan: 'genel cerrahi', kisa: 'Genel Cerrahi', renk: 'yesil', kalip: 'dikis', cizim: 'genel-cerrahi' },
  { aranan: 'kadın', kisa: 'Kadın Doğum', renk: 'kirmizi', kalip: 'kemer', cizim: 'kadin-dogum' },
]

export const RENKLER = ['turuncu', 'yesil', 'kirmizi', 'mor', 'mavi']

// -> { no, kisa, renk, kalip, cizim }; tanınmayan branşta no 0, cizim null
export function bransKimligi(brans) {
  const ad = brans.toLocaleLowerCase('tr')
  const sira = TANINANLAR.findIndex(({ aranan }) => ad.includes(aranan))
  if (sira >= 0) return { no: sira + 1, ...TANINANLAR[sira] }
  return { no: 0, kisa: brans, renk: 'mavi', kalip: 'genel', cizim: null }
}

export function turRengi(turNo) {
  return RENKLER[turNo % RENKLER.length]
}
