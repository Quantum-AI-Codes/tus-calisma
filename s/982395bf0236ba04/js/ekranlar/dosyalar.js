import { paketleriOku } from '../paket.js'
import { ayarlariUygula, bildir, dugme, el, hataGoster, tarihYaz, onayla, yenile } from './ortak.js'
import { yedekOku } from '../yedek.js'

// Türe göre süzme yok: Android bazı kaynaklarda .json dosyalarını seçtirmiyor.
function dosyaDugmesi(metin, id, sinif, dosyaGeldi) {
  const girdi = el('input', { type: 'file', id, hidden: true, 'aria-label': metin })
  girdi.addEventListener('change', async () => {
    const dosya = girdi.files[0]
    if (!dosya) return
    try {
      await dosyaGeldi(await dosya.text())
    } catch (hata) {
      hataGoster(hata)
    } finally {
      girdi.value = '' // aynı dosya yeniden seçilebilsin
    }
  })
  return [girdi, dugme(metin, () => girdi.click(), { class: sinif })]
}

export function paketDugmesi(depo, metin, sinif) {
  return dosyaDugmesi(metin, 'paket-dosya', sinif, async icerik => {
    bildir('Paket okunuyor…')
    const sonuclar = await depo.paketleriYukle(paketleriOku(icerik))
    await navigator.storage?.persist?.()
    const soruSayisi = sonuclar.reduce((toplam, sonuc) => toplam + sonuc.soruSayisi, 0)
    const iptalSayisi = sonuclar.reduce((toplam, sonuc) => toplam + sonuc.iptalSayisi, 0)
    const iptal = iptalSayisi ? ` ${iptalSayisi} iptal soru sorulmayacak.` : ''
    const yapilan = sonuclar.every(sonuc => sonuc.yeni) ? 'yüklendi' : 'güncellendi'
    bildir(sonuclar.length === 1 ? `${soruSayisi} soruluk paket ${yapilan}.${iptal}` : `${sonuclar.length} paket ${yapilan}: ${soruSayisi} soru.${iptal}`)
    yenile()
  })
}

export async function yedekIndir(depo) {
  const simdi = Date.now()
  const { ad, metin } = await depo.yedekAl(simdi)
  const adres = URL.createObjectURL(new Blob([metin], { type: 'application/json' }))
  el('a', { href: adres, download: ad }).click()
  setTimeout(() => URL.revokeObjectURL(adres), 60_000)
  await depo.ayarYaz('sonYedek', simdi)
  bildir(`Yedek indiriliyor: ${ad}. İndirilenler'de göründüğünü kontrol et.`)
}

export function yedekYukleDugmesi(depo, sinif) {
  return dosyaDugmesi('Yedekten geri yükle', 'yedek-dosya', sinif, async icerik => {
    const yedek = yedekOku(icerik)
    const { cevaplar } = await depo.herSey()
    const onay = await onayla(
      `Telefondaki ${cevaplar.length} cevap silinip yedekteki ${yedek.cevaplar.length} cevap (${tarihYaz(yedek.tarih)}) gelecek.`,
      'Geri yükle',
    )
    if (!onay) return
    await depo.yedekYukle(yedek)
    // Telefondaki ilerleme artık bu dosyanın aynısı.
    await depo.ayarYaz('sonYedek', yedek.tarih)
    await ayarlariUygula(depo)
    const paketVar = (await depo.paketler()).length > 0
    bildir(paketVar ? 'Yedek geri yüklendi.' : 'Yedek geri yüklendi. Şimdi soru paketini seç.')
    yenile()
  })
}
