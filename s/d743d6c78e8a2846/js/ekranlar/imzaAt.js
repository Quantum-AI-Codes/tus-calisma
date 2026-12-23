// İmza alanı: parmakla bir kez atılan imza yalnız bu telefona kaydedilir.
import { dilimCiz, dilimle, EN_COK_CIZGI, EN_COK_NOKTA, imzaDenetle, imzaOlustur, sonuncu } from '../imza.js'
import { canliKalem } from '../ses.js'
import { dugme, el, ikili } from './ortak.js'

export const IMZA_KALINLIGI = 1.9 // px
export const IMZA_RENGI = '#1e2e96'
const HIZLI_CIZIS = 1 / 450 // olağan hızlı bir imzada parmak alanın enini 450 ms'de geçer
const EN_AZ_ADIM = 1.2 // px; daha yakın noktalar atılır

// Tek noktadan ibaret imza ince kalemle görünmez.
export const imzaKalinligi = imza => Math.max(imza.en, imza.boy) < 5 ? 3 * IMZA_KALINLIGI : IMZA_KALINLIGI

export async function imzaOku(depo) {
  return imzaDenetle(await depo.ayarOku('imza', null))
}

export function kalemTuvali(en, boy) {
  const olcek = Math.max(2, devicePixelRatio)
  const tuval = el('canvas', { width: Math.round(en * olcek), height: Math.round(boy * olcek), 'aria-hidden': 'true' })
  const c = tuval.getContext('2d')
  c.scale(olcek, olcek)
  c.lineCap = c.lineJoin = 'round'
  c.strokeStyle = IMZA_RENGI
  return [tuval, c]
}

// -> kaydedilen imza ya da null (vazgeçildi)
export function imzaAt(depo) {
  return new Promise(sonuc => {
    let cizgiler = []
    let cizgi = null
    let kalem = null // çizen parmağın kimliği
    let kaydedilen = null
    let tuval, c, en, boy
    const ses = canliKalem()

    const alan = el('div', { class: 'imza-alani' })
    const uyari = el('p', { role: 'alert', hidden: true }, 'Bu imza kaydedilemedi. Temizle’ye basıp daha kısa bir imza at.')
    const kaydet = dugme('Kaydet', async () => {
      const aday = imzaDenetle(imzaOlustur(cizgiler, alan.clientWidth))
      uyari.hidden = Boolean(aday)
      if (!aday) return
      kaydedilen = aday
      await depo.ayarYaz('imza', kaydedilen)
      pencere.close()
    }, { class: 'asil', disabled: true })
    const pencere = el('dialog', { class: 'imza-penceresi', 'aria-labelledby': 'imza-basligi' },
      el('div', { class: 'imza-ustu' },
        el('h2', { id: 'imza-basligi' }, 'İmzanı at'),
        dugme('Vazgeç', () => pencere.close(), { class: 'yazi-dugme' })),
      el('div', { class: 'imza-kagidi kagit' }, alan),
      uyari,
      ikili(el('div', { class: 'dugmeler' }, dugme('Temizle', temizle, { class: 'ikincil' }), kaydet)))

    function temizle() {
      cizgiler = []
      cizgi = null
      kaydet.disabled = true
      uyari.hidden = true
      ;[en, boy] = [alan.clientWidth, alan.clientHeight]
      ;[tuval, c] = kalemTuvali(en, boy)
      alan.replaceChildren(tuval)
    }

    // Yalnız yeni gelen parçalar çizilir; son nokta, çizgi bitene kadar yarım kalır.
    function ciz(once, bitti) {
      const dilimler = dilimle(cizgi, alan.clientWidth / 700)
      const bas = Math.max(0, once - 2)
      for (const dilim of dilimler.slice(bas, bitti ? undefined : -1)) dilimCiz(c, dilim, IMZA_KALINLIGI * 1.3)
    }

    function ekle(olay) {
      const { left, top } = alan.getBoundingClientRect()
      const once = cizgi.length
      const adet = cizgiler.reduce((toplam, { length }) => toplam + length, 0)
      const olaylar = olay.getCoalescedEvents?.() ?? []
      for (const { clientX, clientY, timeStamp } of olaylar.length ? olaylar : [olay]) {
        const x = Math.max(0, Math.min(alan.clientWidth, clientX - left))
        const y = Math.max(0, Math.min(alan.clientHeight, clientY - top))
        const son = sonuncu(cizgi)
        if (son && Math.hypot(x - son.x, y - son.y) < EN_AZ_ADIM) continue
        if (adet + cizgi.length - once >= EN_COK_NOKTA) break
        cizgi.push({ x, y, t: Math.max(son?.t ?? 0, timeStamp) })
      }
      if (cizgi.length === once) return
      ciz(once, false)
      if (!once) return ses.degdi()
      const [ilk, son] = [cizgi[once - 1], sonuncu(cizgi)]
      ses.ilerledi(son.x - ilk.x, son.y - ilk.y, son.t - ilk.t, alan.clientWidth * HIZLI_CIZIS)
    }

    alan.addEventListener('pointerdown', olay => {
      if (cizgi || cizgiler.length >= EN_COK_CIZGI) return
      olay.preventDefault()
      kalem = olay.pointerId
      alan.setPointerCapture(kalem)
      cizgi = []
      cizgiler.push(cizgi)
      ekle(olay)
    })
    alan.addEventListener('pointermove', olay => {
      if (cizgi && olay.pointerId === kalem) ekle(olay)
    })
    for (const ad of ['pointerup', 'pointercancel']) {
      alan.addEventListener(ad, olay => {
        if (!cizgi || olay.pointerId !== kalem) return
        if (cizgi.length) ciz(cizgi.length, true)
        ses.kalkti()
        cizgi = null
        cizgiler = cizgiler.filter(({ length }) => length)
        kaydet.disabled = !cizgiler.some(({ length }) => length > 4)
      })
    }

    // Alanın ölçüsü değişince eski çizgiler yeni yere oturmaz: baştan atılır.
    const dinleme = new AbortController()
    window.addEventListener('resize', () => {
      if (alan.clientWidth !== en || alan.clientHeight !== boy) temizle()
    }, { signal: dinleme.signal })

    pencere.addEventListener('close', () => {
      dinleme.abort()
      ses.kapat()
      pencere.remove()
      sonuc(kaydedilen)
    })
    document.body.append(pencere)
    pencere.showModal()
    temizle()
  })
}
