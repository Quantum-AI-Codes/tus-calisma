// Reçete: matbu form, tükenmez kalemle yazılmış gerçek sayılar, altta kaşe ve imza.
import { elYazisi } from '../elYazisi.js'
import { enCokBekle } from '../nesneler.js'
import { el, gizli } from './ortak.js'

const YAZI_BOYU = 21 // kök yazı 16 px iken bir rakamın boyu

// { simdi, durum, turNo, soruSayisi, kaseImza } -> { oge }
export async function receteSahnesi({ simdi, durum, turNo, soruSayisi, kaseImza }) {
  const gun = new Date(simdi)
  const iki = sayi => String(sayi).padStart(2, '0')
  const tarih = `${iki(gun.getDate())}.${iki(gun.getMonth() + 1)}.${gun.getFullYear()}`
  const buyutme = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16

  // Yazı görseli gelene kadar (ya da hiç gelmezse) düz metin durur.
  const yazilar = []
  function kalemle(metin, boy = YAZI_BOYU) {
    const yer = el('span', { 'aria-hidden': 'true' }, String(metin))
    yazilar.push(elYazisi(String(metin), boy * buyutme).then(tuval => yer.replaceWith(tuval), () => {}))
    return yer
  }
  function alan(ad, deger, anahtar) {
    return el('div', {}, el('dt', {}, ad), el('dd', { 'data-sayi': anahtar }, gizli(String(deger)), kalemle(deger)))
  }

  const oge = el('section', { class: 'recete kagit', 'aria-label': 'Bugünkü durum' },
    el('p', { class: 'seri-no' }, 'Seri No ', el('b', {}, String(durum.toplamCevap).padStart(6, '0'))),
    el('dl', { class: 'tablo' },
      alan(`Tarih, ${gun.toLocaleDateString('tr', { weekday: 'long' })}`, tarih),
      alan('Tur No', turNo),
      alan('Dün çözülen', durum.dunCevap, 'dun'),
      alan('Bugün çözülen', durum.bugunCevap, 'bugun'),
      alan('Tekrar bekleyen', durum.bekleyenTekrar, 'bekleyen')),
    el('p', { class: 'rp' }, gizli(`Sıradaki tur: ${soruSayisi} soru.`), kalemle('Rp', 27), kalemle(soruSayisi ? `${soruSayisi} soru` : '-', 25)),
    kaseImza.oge,
    el('p', { class: 'kucuk-baski' }, 'Bu kâğıt reçete yerine geçmez.'))
  await enCokBekle(Promise.all(yazilar))
  return { oge }
}
