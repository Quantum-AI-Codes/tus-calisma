// Kalem çizgileri ve inen kaşe. Yalnız transform, opacity ve çizgi boyu oynar; azaltılmış harekette sonuç hemen görünür.
import { renklendir } from '../kase.js'
import { gorselAdresi } from '../nesneler.js'
import { el } from './ortak.js'
import { svg } from './simge.js'

export const KASE_INIS = 165 // ms; kaşe sesi ve titreşim bu ana denk gelir
const KASE_DURUS = 65
const KASE_KALKIS = 250

export function sakin() {
  return matchMedia('(prefers-reduced-motion: reduce)').matches
}

// Elle çizilmiş, ucu taşan halka. tasma: başlangıcı ne kadar geçtiği (radyan), oynama: elin titrekliği.
export function halkaYolu(w, h, { tasma = .55, oynama = 1 } = {}) {
  const adim = 44
  let yol = ''
  for (let i = 0; i <= adim; i++) {
    const oran = i / adim
    const aci = -2.2 + oran * (2 * Math.PI + tasma)
    const sapma = 1 + oynama * (.035 * Math.sin(aci * 2 + 1) - .05 * (1 - oran) + .045 * oran)
    yol += `${i ? 'L' : 'M'}${(w / 2 * (1 + sapma * Math.cos(aci))).toFixed(1)},${(h / 2 * (1 + sapma * Math.sin(aci))).toFixed(1)}`
  }
  return yol
}

export function kalemCiz(yer, d, { x = 0, y = 0, sinif = '', sure = 240, bekle = 0, canli = true } = {}) {
  const yol = svg('path', { d })
  const cizim = svg('svg', { class: `kalem ${sinif}`, width: 1, height: 1, 'aria-hidden': 'true' }, yol)
  cizim.style.left = `${x}px`
  cizim.style.top = `${y}px`
  yer.append(cizim)
  if (canli && !sakin()) {
    const boy = yol.getTotalLength()
    yol.style.strokeDasharray = `${boy} ${boy + 9}`
    yol.animate([{ strokeDashoffset: boy + 4 }, { strokeDashoffset: 0 }],
      { duration: sure, delay: bekle, easing: 'cubic-bezier(.45,.1,.3,1)', fill: 'backwards' })
      .onfinish = () => { yol.style.strokeDasharray = '' }
  }
  return cizim
}

// Fotoğraf nesnesi olarak bir görsel (kaşe, kalem).
export function nesne(ad, sinif) {
  return el('img', { src: gorselAdresi(ad), class: sinif, alt: '', decoding: 'sync', draggable: 'false' })
}

// Kaşe hızla iner, değer, kalkar; altında iz kalır. x, y: kalıbın sol üst köşesi (px).
// sarsilan: değince hafifçe çöken öğe. yukseklik: büyük kaşe daha alçaktan iner (0–1).
// canli değilse iz doğrudan görünür.
export function kaseIndir({ yer, iz, x, y, aci, sarsilan, yukseklik = 1, canli = true, degince = () => {} }) {
  const { tuval, kalip: { en, boy } } = iz
  tuval.classList.add('kase')
  tuval.style.left = `${x - (iz.en - en) / 2}px`
  tuval.style.top = `${y - (iz.boy - boy) / 2}px`
  tuval.style.transform = `rotate(${aci}deg)`
  yer.append(tuval)
  renklendir(tuval)
  if (!canli) return
  if (sakin()) return degince()

  // Yuvarlak kaşe izin tamamını örter.
  const cap = Math.max(en, boy) * 1.06
  const koy = oge => {
    Object.assign(oge.style, { left: `${x + (en - cap) / 2}px`, top: `${y + (boy - cap) / 2}px`, width: `${cap}px`, height: `${cap}px` })
    yer.append(oge)
    return oge
  }
  const golge = koy(el('div', { class: 'kase-golgesi' }))
  const govde = koy(nesne('kase', 'kase-govdesi'))
  const sure = KASE_INIS + KASE_DURUS + KASE_KALKIS
  const degme = KASE_INIS / sure
  const kalkma = (KASE_INIS + KASE_DURUS) / sure
  const konum = (kx, ky, donus, buyume) =>
    `translate(${kx}px,${ky}px) rotate(${aci + donus}deg) scale(${1 + buyume * yukseklik})`

  govde.animate([
    { transform: konum(0, -190, 20, .75), opacity: 0, easing: 'cubic-bezier(.45,.02,.85,.5)' },
    { transform: konum(-4, -128, 14, .5), opacity: 1, offset: degme * .35, easing: 'cubic-bezier(.5,.1,.9,.6)' },
    { transform: konum(0, -3, 0, 0), opacity: 1, offset: degme, easing: 'ease-out' },
    { transform: `rotate(${aci}deg) scale(.972)`, opacity: 1, offset: (degme + kalkma) / 2, easing: 'ease-in-out' },
    { transform: konum(0, -3, 0, 0), opacity: 1, offset: kalkma, easing: 'cubic-bezier(.3,0,.5,1)' },
    { transform: konum(-4, -120, 9, .38), opacity: 1, offset: kalkma + (1 - kalkma) * .6 },
    { transform: konum(6, -210, 15, .6), opacity: 0 },
  ], { duration: sure, fill: 'forwards' }).onfinish = () => govde.remove()
  // Yüksekte geniş ve soluk, değerken dar ve koyu.
  golge.animate([
    { transform: konum(24, 96, 0, .5), opacity: 0, easing: 'cubic-bezier(.45,.02,.85,.5)' },
    { transform: konum(3, 9, 0, .02), opacity: .75, offset: degme },
    { transform: konum(3, 9, 0, .02), opacity: .75, offset: kalkma, easing: 'ease-out' },
    { transform: konum(24, 96, 0, .5), opacity: 0 },
  ], { duration: sure, fill: 'forwards' }).onfinish = () => golge.remove()
  tuval.animate([{ opacity: 0 }, { opacity: 0, offset: .999 }, { opacity: 1 }], { duration: KASE_INIS, fill: 'backwards' })
  sarsilan?.animate([
    { transform: 'none' },
    { transform: 'translateY(3px) scale(.988)', offset: .25 },
    { transform: 'translateY(-1px) scale(1.002)', offset: .62 },
    { transform: 'none' },
  ], { duration: 230, delay: KASE_INIS, easing: 'ease-out' })
  setTimeout(degince, KASE_INIS)
}

// Eski yaprak bloktan kopup yukarı gider (css: ::view-transition-old). Desteklenmiyorsa doğrudan geçer.
export async function yaprakKopar(ciz) {
  if (!document.startViewTransition || document.hidden || sakin()) return ciz()
  // Yalnız eski yaprağın görüntüsü alınır: yeni soru altta canlıdır, geçiş bitmeden de dokunulabilir.
  document.body.style.viewTransitionName = 'yaprak'
  const gecis = document.startViewTransition(() => {
    document.body.style.viewTransitionName = ''
    ciz()
  })
  gecis.ready.catch(() => {}) // geçiş atlanabilir; ekran yine çizilir
  gecis.finished.catch(() => {})
  await gecis.updateCallbackDone
}
