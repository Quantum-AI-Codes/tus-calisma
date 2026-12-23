import { turRengi } from '../branslar.js'
import { ozet } from '../ilerleme.js'
import { vadesiGeldi } from '../tekrar.js'
import { turSec, TUR_UZUNLUGU } from '../tur.js'
import { blisterSahnesi, tabletSayisi } from './blister.js'
import { cevrimdisiSatiri } from './cevrimdisi.js'
import { yedekIndir } from './dosyalar.js'
import { imzaOku } from './imzaAt.js'
import { imzaSirasi, kaseVeImza } from './kaseImza.js'
import { biraBekle, dugme, el, git, hataGoster, yenile } from './ortak.js'
import { receteSahnesi } from './recete.js'
import { turaBasla, turSirasi, yarimTur } from './turBaslat.js'

const YEDEK_CEVAP_SINIRI = 50
const YEDEK_GUN_SINIRI = 7

export async function anaEkrani(depo) {
  const simdi = Date.now()
  const veri = await depo.herSey()
  const durum = ozet({ ...veri, simdi })
  const tur = await yarimTur(depo)
  const secilenler = turSec({ ...veri, simdi })
  const yeniTur = () => turaBasla(depo)
  const kaseImza = kaseVeImza(depo, { durum, tarih: simdi, imza: await imzaOku(depo) })
  const kalan = tur?.soruIdleri.filter(id => !tur.sonuclar[id]).length
  const sonYedek = await depo.ayarOku('sonYedek', 0)
  let turBitti = false

  let sahne
  if (await depo.ayarOku('anaEkran', 'recete') === 'blister') {
    const tablet = tabletSayisi(veri.cevaplar.length)
    const kayitli = await depo.ayarOku('gosterilenTablet', tablet)
    sahne = await blisterSahnesi({
      simdi, durum, cevaplar: veri.cevaplar, kaseImza,
      gosterilen: Math.max(tablet - TUR_UZUNLUGU, Math.min(kayitli, tablet)),
      // Sahne ekrana konup açılış başlarken yazılır: iptal olan çizim hakkı yemez, yarıda kapanan açılış yinelenmez.
      basliyor: () => depo.ayarYaz('gosterilenTablet', tablet).catch(hataGoster),
      bitince: () => turBitti && kaseImza.imzala(true),
    })
  } else {
    sahne = await receteSahnesi({
      simdi, durum, kaseImza,
      turNo: durum.turSayisi + (tur && veri.cevaplar.some(cevap => cevap.turId === tur.id) ? 0 : 1),
      soruSayisi: tur ? kalan : secilenler.length,
    })
  }

  // Buradan sonra beklenmez: çevrimdışı satırı ekrana konmadan bayatlamasın.
  return {
    ad: 'ana',
    renk: turRengi(durum.turSayisi + 1),
    icerik: [
      el('h1', { class: 'gizli', tabindex: '-1' }, 'TUS Çalışma'),
      el('div', { class: 'sahne' }, sahne.oge),
      cevrimdisiSatiri(),
      yedekHatirlatmasi(depo, veri.cevaplar, sonYedek, simdi),
      el('div', { class: tur ? 'ana-dugmeler yan-yana' : 'ana-dugmeler' },
        tur && dugme('Yeni tur', yeniTur, { class: 'ikincil' }),
        biraBekle(tur
          ? baslatDugmesi(kalan ? `Devam et · ${turSirasi(tur)}` : 'Turu bitir', kalan ? `${kalan} soru kaldı` : 'Bütün soruları cevapladın', () => git('#/tur'))
          : baslatDugmesi(`${TUR_UZUNLUGU} soruluk tur`, turIcerigi(secilenler, veri, simdi), yeniTur))),
    ],
    yerlesince() {
      turBitti = imzaSirasi()
      kaseImza.kaseyiBas({ canli: false })
      if (!turBitti) kaseImza.imzala(false)
      if (sahne.yerlesince) sahne.yerlesince()
      else if (turBitti) kaseImza.imzala(true)
    },
  }
}

function baslatDugmesi(ad, aciklama, islem) {
  return dugme([
    el('span', { id: 'baslat-adi' }, ad), el('small', { id: 'baslat-aciklama' }, aciklama),
  ], islem, { class: 'asil buyuk', 'aria-labelledby': 'baslat-adi', 'aria-describedby': 'baslat-aciklama' })
}

// Şimdi başlayacak turda ne var: "6 tekrar, 4 yeni soru"
function turIcerigi(secilenler, veri, simdi) {
  const cevaplananlar = new Set(veri.cevaplar.map(cevap => cevap.soruId))
  const kartlilar = new Set(veri.kartlar.filter(kart => vadesiGeldi(kart, simdi)).map(kart => kart.soruId))
  const sayilar = { tekrar: 0, 'yeni soru': 0, 'eski soru': 0 }
  for (const id of secilenler) sayilar[kartlilar.has(id) ? 'tekrar' : cevaplananlar.has(id) ? 'eski soru' : 'yeni soru']++
  const parcalar = Object.entries(sayilar).filter(([, sayi]) => sayi > 0).map(([ad, sayi]) => `${sayi} ${ad}`)
  return parcalar.join(', ') || 'Bugünlük soru kalmadı'
}

function yedekHatirlatmasi(depo, cevaplar, sonYedek, simdi) {
  const yedeksiz = cevaplar.filter(cevap => cevap.tarih > sonYedek)
  if (!yedeksiz.length) return null

  // Hiç yedek alınmadıysa süre ilk cevaptan başlar.
  const baslangic = sonYedek || yedeksiz.reduce((enEski, cevap) => Math.min(enEski, cevap.tarih), simdi)
  const gun = (simdi - baslangic) / 86_400_000
  if (yedeksiz.length <= YEDEK_CEVAP_SINIRI && gun <= YEDEK_GUN_SINIRI) return null

  return el('div', { class: 'hatirlatma' },
    el('p', {}, `${yedeksiz.length} cevap yedeklenmedi.`),
    dugme('Yedek al', async () => {
      await yedekIndir(depo)
      yenile()
    }, { class: 'yazi-dugme' }))
}
