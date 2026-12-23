// Satır içi simgeler. Hepsi 24 × 24; "dolu" olanlar çizgiyle değil yüzeyle çizilir.
const YOLLAR = {
  ses: 'M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4.2 4.2 0 0 1 0 6M18 6.2a8.2 8.2 0 0 1 0 11.6',
  sessiz: 'M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16 9.5l5 5M21 9.5l-5 5',
  kapat: 'M6 6l12 12M18 6L6 18',
  tik: 'M5 12.5l4.8 5L19.5 6.5',
  ileri: 'M5 12h13M12.5 6l6 6-6 6',
  ana: 'M4 11.5L12 4.5l8 7M6 10v10h12V10',
  branslar: 'M4 7.5a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0M14 4h6.5v7H14zM4 14.5h7V20H4zM17.3 14l3.7 6.5h-7.4z',
  ilerleme: 'M4 20V13h4v7zM10 20V8h4v12zM16 20V4h4v16z',
  ayarlar: 'M4 7h9M19 7h1M4 17h1M11 17h9M13.4 7a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0-5.2 0M5.4 17a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0-5.2 0',
}

export function svg(etiket, ozellikler = {}, ...cocuklar) {
  const oge = document.createElementNS('http://www.w3.org/2000/svg', etiket)
  for (const [ad, deger] of Object.entries(ozellikler)) oge.setAttribute(ad, deger)
  oge.append(...cocuklar)
  return oge
}

export function simge(ad) {
  return svg('svg', { class: 'simge', viewBox: '0 0 24 24', 'aria-hidden': 'true' }, svg('path', { d: YOLLAR[ad] }))
}
