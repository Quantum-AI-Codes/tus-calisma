// Uygulamayı telefona kurma. Tarayıcı izin veriyorsa kendi kurma penceresi açılır, vermiyorsa adımlar söylenir.
// beforeinstallprompt olayını js/acilis.js yakalar (window.kurmaOlayi); navigator.install Chrome 158 ile geldi.
import { bildir, dugme, el, ikili, yenile } from './ortak.js'
import { simge } from './simge.js'

const OLAY_BEKLEME = 35_000 // ms; Chrome olayı sayfaya bir dokunuşa ve toplam 30 sn kalınmasına bağlar
const EN_HIZLI_VAZGECME = 1000 // ms; bundan çabuk gelen AbortError kullanıcının değil tarayıcınındır
const KAPALI = 'kurmaKapali' // ayar: ana ekrandaki satır kapatıldı ya da uygulama kuruldu

// WhatsApp, Instagram gibi uygulamaların içindeki tarayıcı kuramaz.
const UYGULAMA_ICI = /; wv\)|FBAN|FBAV|FB_IAB|Instagram|\bLine\/|WhatsApp|Snapchat|musical_ly|TikTok|Telegram|Twitter|LinkedInApp|GSA\//

// Tarayıcı yanlış tanınsa da adımlar anlamlı kalır. adres: başka tarayıcı önerilir, adres kopyalanır.
const TARIFLER = {
  chromium: { adimlar: ['Tarayıcının menüsünü (⋮ ya da ☰) aç.', '“Ana ekrana ekle” ya da “Uygulamayı yükle”ye dokun; “Yükle” sorulursa onu seç.'] },
  firefox: { adimlar: ['⋮ menüsünü aç.', '“Ana ekrana ekle”ye dokun.'] },
  // iOS'ta ana ekrandaki uygulama Safari'deki veriyi görmez.
  ios: {
    adimlar: ['Paylaş düğmesine dokun.', '“Ana Ekrana Ekle”yi seç.'],
    veriVarsa: 'Ana ekrandaki uygulama boş açılır: önce Ayarlar’dan yedek al, kurduktan sonra soru paketini seçip yedeği geri yükle.',
  },
  uygulama: {
    once: 'Bu sayfa başka bir uygulamanın içinde açık.',
    adimlar: ['Bağlantıyı tarayıcında aç: menüde “Tarayıcıda aç” varsa ona dokun, yoksa adresi kopyala.', 'Açılan sayfada “Telefona kur”a dokun.'],
    adres: true,
  },
  diger: {
    adimlar: ['Tarayıcının menüsünü aç.', '“Ana ekrana ekle” ya da “Uygulamayı yükle”yi seç.'],
    sonra: 'Menüde bu seçenek yoksa bu tarayıcı desteklemiyor; bağlantıyı başka bir tarayıcıda aç.',
    adres: true,
  },
}

export function tarayiciTuru({ userAgent, platform, maxTouchPoints }) {
  const ios = /iPhone|iPad|iPod/.test(userAgent) || (platform === 'MacIntel' && maxTouchPoints > 1) // iPad kendini Mac gösterir
  if (UYGULAMA_ICI.test(userAgent) || (ios && !userAgent.includes('Safari/'))) return 'uygulama'
  if (ios) return 'ios'
  if (/Android.+Firefox\//.test(userAgent)) return 'firefox'
  return /Chrom(e|ium)\//.test(userAgent) ? 'chromium' : 'diger'
}

// Samsung Internet, Opera gibi Chromium tarayıcılarının menüsünde kurma seçeneği olmayabilir; Chrome'da hep vardır.
const gercekChrome = () => Boolean(navigator.userAgentData?.brands.some(({ brand }) => brand === 'Google Chrome'))

const kuruluMu = () => Boolean(window.kuruldu || navigator.standalone || matchMedia('(display-mode: standalone)').matches)

// Kurulunca bir kez haber verir ve ekrandaki kurma düğmelerini kaldırır.
export function kurmaBaslat(depo) {
  let soylendi = false
  window.addEventListener('kurma-degisti', () => {
    if (!window.kuruldu || soylendi) return
    soylendi = true
    document.querySelector('.kurma-penceresi')?.close()
    bildir('Kuruldu. Ana ekrandaki simgeden aç.')
    depo.ayarYaz(KAPALI, true).catch(() => {})
    if (location.hash !== '#/tur') yenile()
  })
}

// Kurulu uygulamada düğme yoktur.
export function kurmaDugmesi(depo, sinif) {
  return !kuruluMu() && dugme('Telefona kur', () => kur(depo), { class: sinif })
}

// Ana ekrandaki hatırlatma; kapatılınca bir daha çıkmaz.
export async function kurmaSatiri(depo) {
  if (kuruluMu() || await depo.ayarOku(KAPALI, false)) return null
  const satir = el('div', { class: 'hatirlatma kurma-satiri' },
    el('div', {}, el('p', {}, 'Uygulama gibi açılsın.'), kurmaDugmesi(depo, 'yazi-dugme')),
    dugme(simge('kapat'), async () => {
      await depo.ayarYaz(KAPALI, true)
      satir.remove() // altındaki yedek hatırlatması görünür olur
    }, { class: 'simge-dugme', 'aria-label': 'Kurma satırını kapat' }))
  return satir
}

async function kur(depo) {
  if (!window.kurmaOlayi && navigator.install) {
    const baslangic = performance.now()
    try {
      await navigator.install()
      window.kuruldu = true
      window.dispatchEvent(new Event('kurma-degisti'))
      return
    } catch (hata) {
      if (hata.name === 'AbortError' && performance.now() - baslangic >= EN_HIZLI_VAZGECME) return // vazgeçti
      console.warn('Kurulamadı:', hata)
    }
  }
  if (!await olayiKullan()) await adimPenceresi(depo)
}

// Tarayıcının kurma penceresini açar; vazgeçmek de cevaptır. -> pencere açıldı mı
async function olayiKullan() {
  const olay = window.kurmaOlayi
  if (!olay) return false
  window.kurmaOlayi = null // bir olayda prompt() bir kez çağrılır
  try {
    await olay.prompt()
    return true
  } catch (hata) {
    console.warn('Kurma penceresi açılamadı:', hata)
    return false
  }
}

async function adimPenceresi(depo) {
  const tur = tarayiciTuru(navigator)
  const { once, adimlar, sonra, adres, veriVarsa } = TARIFLER[tur]
  const { sorular, cevaplar } = await depo.herSey()

  const durum = el('p', { role: 'status' })
  const adresYazisi = el('p', { class: 'adres' }, new URL('./', location.href).href)
  const tasimaUyarisi = cevaplar.length > 0 && el('p', {}, 'İlerlemen bu tarayıcıda kalır; taşımak için Ayarlar’dan yedek alıp orada geri yükle.')
  const tamam = dugme('Tamam', () => pencere.close(), { class: 'asil' })
  const dugmeler = ikili(el('div', { class: 'dugmeler' }, tamam))
  const kurDugmesi = dugme('Kur', async () => {
    if (await olayiKullan()) pencere.close()
    else kuruKaldir()
  }, { class: 'asil' })
  const yanina = oge => {
    tamam.className = 'ikincil'
    dugmeler.append(oge)
  }
  const kopyala = dugme('Adresi kopyala', async () => {
    kopyala.textContent = await panoya(adresYazisi) ? 'Kopyalandı' : 'Adres seçildi'
  }, { class: 'asil' })
  function baskaTarayiciOner() {
    durum.after(...[tasimaUyarisi, adresYazisi].filter(Boolean))
    yanina(kopyala)
  }
  function kuruKaldir() {
    kurDugmesi.remove()
    tamam.className = 'asil'
    durum.textContent = '“Kur” açılmadı; menüden kurabilirsin.'
    const cikmaz = tur === 'chromium' && !gercekChrome()
    if (cikmaz) durum.append(' Menüde bu seçenek yoksa sayfayı başka bir tarayıcıda, örneğin Chrome’da aç.')
    if (cikmaz || adres) baskaTarayiciOner()
  }

  const basligi = el('h2', { id: 'kurma-basligi', tabindex: '-1' }, 'Telefona kur')
  const pencere = el('dialog', { class: 'kurma-penceresi', 'aria-labelledby': 'kurma-basligi' },
    basligi,
    once && el('p', {}, once),
    veriVarsa && sorular.length + cevaplar.length > 0 && el('p', {}, veriVarsa),
    el('ol', { class: 'adimlar' }, ...adimlar.map(adim => el('li', {}, adim))),
    sonra && el('p', {}, sonra),
    durum,
    dugmeler)
  if (adres) baskaTarayiciOner()

  // Chrome olayı geç verebilir: o ana kadar düğme kapalı bekler.
  let sayac
  if (tur === 'chromium') {
    kurDugmesi.disabled = true
    yanina(kurDugmesi)
    durum.textContent = 'Tarayıcı izin verirse “Kur” düğmesi açılır; yarım dakika kadar sürebilir.'
    sayac = setTimeout(kuruKaldir, Math.max(5000, OLAY_BEKLEME - performance.now()))
  }
  function olayGeldi() {
    if (!window.kurmaOlayi) return
    clearTimeout(sayac)
    kopyala.remove()
    kurDugmesi.disabled = false
    yanina(kurDugmesi)
    durum.textContent = 'Hazır: “Kur”a dokun.'
  }
  window.addEventListener('kurma-degisti', olayGeldi)
  pencere.addEventListener('close', () => {
    clearTimeout(sayac)
    window.removeEventListener('kurma-degisti', olayGeldi)
    pencere.remove()
  })
  document.body.append(pencere)
  pencere.showModal()
  // Tarayıcı ilk düğmeye odaklanır; uzun pencere bu yüzden aşağı kaymış açılır.
  basligi.focus({ preventScroll: true })
  pencere.scrollTop = 0
  olayGeldi() // pencere hazırlanırken gelmiş olabilir
}

// Pano kapalıysa (uygulama içi tarayıcılarda olur) adres seçili kalır. -> kopyalandı mı
async function panoya(oge) {
  try {
    await navigator.clipboard.writeText(oge.textContent)
    return true
  } catch {
    getSelection().selectAllChildren(oge)
    return document.execCommand('copy')
  }
}
