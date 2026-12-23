import { KullaniciHatasi } from '../hata.js'
import { izleriRenklendir } from '../kase.js'
import { sesAcik, sesAyarla, sesCal, titresimAyarla } from '../ses.js'
import { simge } from './simge.js'

export const TEST_ADI = { temel: 'Temel', klinik: 'Klinik' }
const EN_AZ_CEVAP = 5

export function el(etiket, ozellikler = {}, ...cocuklar) {
  const oge = document.createElement(etiket)
  for (const [ad, deger] of Object.entries(ozellikler)) {
    if (ad.startsWith('on')) oge.addEventListener(ad.slice(2), deger)
    else if (deger === true) oge.setAttribute(ad, '')
    else if (deger !== false && deger != null) oge.setAttribute(ad, deger)
  }
  oge.append(...cocuklar.filter(cocuk => cocuk != null && cocuk !== false))
  return oge
}

export function baslik(...icerik) {
  return el('h1', { tabindex: '-1' }, ...icerik)
}

// Yalnız ekran okuyucunun duyacağı metin.
export function gizli(metin) {
  return el('span', { class: 'gizli' }, metin)
}

// İşlem bitmeden gelen ikinci dokunmayı yok sayar, hatayı ekranda gösterir.
export function dugme(icerik, islem, ozellikler = {}) {
  let mesgul = false
  const oge = el('button', { type: 'button', ...ozellikler }, ...[icerik].flat())
  oge.addEventListener('click', async () => {
    if (mesgul || oge.getAttribute('aria-disabled') === 'true') return
    mesgul = true
    try {
      await islem()
    } catch (hata) {
      hataGoster(hata)
    } finally {
      mesgul = false
    }
  })
  return oge
}

// İkili düğme (boş kupon + asıl) büyük yazıda alt alta düşerse koparma çizgisi ve köşeler değişir; CSS sarılmayı göremez.
export function ikili(oge) {
  if (globalThis.ResizeObserver) {
    // Sınıf boyu da değiştirir: aynı karede yapılırsa tarayıcı "ResizeObserver loop" hatası verir.
    new ResizeObserver(() => requestAnimationFrame(() => {
      const { firstElementChild: ilk, lastElementChild: son } = oge
      oge.classList.toggle('alt-alta', Boolean(ilk) && son.offsetTop > ilk.offsetTop)
    })).observe(oge)
  }
  return oge
}

// Çift dokunmanın ikincisi, aynı yerde yeni beliren düğmeye gitmesin.
export function biraBekle(oge) {
  oge.setAttribute('aria-disabled', 'true')
  setTimeout(() => oge.removeAttribute('aria-disabled'), 400)
  return oge
}

// Beklemesi sorun olmayan hesapları ekran boştayken yapar.
export function bosKalinca(is) {
  if (window.requestIdleCallback) requestIdleCallback(is, { timeout: 900 })
  else setTimeout(is, 350)
}

export function bildir(metin, tur = 'bilgi') {
  const yer = document.getElementById('bildirim')
  if (!metin) return yer.replaceChildren()
  yer.dataset.tur = tur
  yer.replaceChildren(el('p', {}, metin), dugme('Kapat', () => bildir('')))
}

export function hataGoster(hata) {
  if (hata instanceof KullaniciHatasi) return bildir(hata.message, 'hata')
  console.error(hata)
  bildir('Beklenmeyen bir sorun oldu. Uygulamayı kapatıp yeniden aç.', 'hata')
}

export function onayla(metin, onayMetni) {
  return new Promise(sonuc => {
    const pencere = el('dialog', { 'aria-labelledby': 'onay-metni' },
      el('p', { id: 'onay-metni' }, metin),
      ikili(el('div', { class: 'dugmeler' },
        dugme('Vazgeç', () => pencere.close(), { class: 'ikincil' }),
        dugme(onayMetni, () => pencere.close('evet'), { class: 'asil' }))),
    )
    pencere.addEventListener('close', () => {
      pencere.remove()
      sonuc(pencere.returnValue === 'evet')
    })
    document.body.append(pencere)
    pencere.showModal()
  })
}

// Ana ekran geçmişin kökünde, öbür ekranlar hep onun bir üstünde durur,
// böylece Android geri tuşu nereden basılırsa basılsın ana ekrana döner.
export function git(yol) {
  if (yol === location.hash) return yenile()
  if (yol === '#/' && history.state?.anadanGelindi) return history.back()
  if (location.hash === '#/') history.pushState({ anadanGelindi: true }, '', yol)
  else history.replaceState(history.state, '', yol)
  window.dispatchEvent(new Event('hashchange'))
}

export function yenile() {
  window.dispatchEvent(new Event('yenile'))
}

export async function ayarlariUygula(depo) {
  temaUygula(await depo.ayarOku('tema', 'sistem'))
  sesAyarla(await depo.ayarOku('ses', true))
  titresimAyarla(await depo.ayarOku('titresim', true))
}

// Seçilen temayı ve ondan çıkan koyu/açık halini köke yazar; seçim verilmezse cihazın teması değişmiştir.
export function temaUygula(tema = document.documentElement.dataset.tema) {
  const kok = document.documentElement
  kok.dataset.tema = tema
  kok.toggleAttribute('data-koyu', tema === 'koyu' || (tema === 'sistem' && matchMedia('(prefers-color-scheme: dark)').matches))
  renkleriYenile()
}

// Kaşe izleri ve durum çubuğu rengini CSS'ten alır; tema ya da ekran değişince güncellenir.
export function renkleriYenile() {
  izleriRenklendir()
  const ust = document.querySelector('.kocan') ?? document.documentElement
  document.querySelector('meta[name="theme-color"]').content = getComputedStyle(ust).backgroundColor
}

export function sesDugmesi(depo) {
  const oge = dugme('', async () => {
    const acik = !sesAcik()
    sesAyarla(acik)
    goster()
    await depo.ayarYaz('ses', acik)
    sesCal('sec')
  }, { class: 'simge-dugme', 'aria-label': 'Ses' })
  function goster() {
    oge.setAttribute('aria-pressed', String(sesAcik()))
    oge.replaceChildren(simge(sesAcik() ? 'ses' : 'sessiz'))
  }
  goster()
  return oge
}

export function yuzde(dogru, toplam) {
  return toplam < EN_AZ_CEVAP ? 'az veri' : `%${Math.round((100 * dogru) / toplam)}`
}

export function tarihYaz(ms) {
  return new Date(ms).toLocaleDateString('tr', { day: 'numeric', month: 'long', year: 'numeric' })
}
