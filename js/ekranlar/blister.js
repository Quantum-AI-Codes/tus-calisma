// Blister: 10 cevapta bir tablet açılır, 10 tablette yeni kutuya geçilir. Altındaki kâğıtta kaşe ve imza durur.
import { BLISTER, enCokBekle, gorselYukle } from '../nesneler.js'
import { baskiyiYerlestir, HARF_ENI, noktaBas } from '../noktaBaski.js'
import { sesCal, titret } from '../ses.js'
import { nesne, sakin } from './hareket.js'
import { el } from './ortak.js'

export const TABLET_CEVAP = 10
const KUTU_TABLET = 10
const TABLET_ARASI = 430
const YIRTILMA = 130
const KUTU_KAYMA = 300
const BASKI_RENGI = '#3a2c97'
const GUNLER = ['PAZ', 'PZT', 'SAL', 'ÇAR', 'PER', 'CUM', 'CMT']
const yuzde = oran => `${(oran * 100).toFixed(3)}%`

export const tabletSayisi = cevapSayisi => Math.floor(cevapSayisi / TABLET_CEVAP)

const iki = sayi => String(sayi).padStart(2, '0')
const gunAy = ms => `${iki(new Date(ms).getDate())}.${iki(new Date(ms).getMonth() + 1)}`
const tamTarih = ms => `${gunAy(ms)}.${new Date(ms).getFullYear()}`

// Folyonun üstündeki iki satır.
export const baskiSatirlari = (simdi, kutuNo, durum) => [
  [`${tamTarih(simdi)} ${GUNLER[new Date(simdi).getDay()]}`, `KUTU ${kutuNo}`],
  [`BUGÜN ${durum.bugunCevap}`, `DÜN ${durum.dunCevap}`, `TEKRAR ${durum.bekleyenTekrar}`],
]

// gosterilen: açılışı daha önce izlenen tablet sayısı; aradaki tabletler sırayla açılır, sonra bitince() çalışır.
// basliyor: sahne sayfaya konunca, açılış başlamadan hemen önce çalışır.
// -> { oge, yerlesince }
export async function blisterSahnesi({ simdi, durum, cevaplar, gosterilen, kaseImza, basliyor, bitince }) {
  const tablet = tabletSayisi(cevaplar.length)
  const zamanlar = cevaplar.map(cevap => cevap.tarih).sort((a, b) => a - b)
  const tarih = `${tamTarih(simdi)} ${new Date(simdi).toLocaleDateString('tr', { weekday: 'long' })}`
  const kutuNo = adet => Math.floor(adet / KUTU_TABLET) + 1
  const acilan = adet => adet % KUTU_TABLET
  // Fotoğraf gecikirse ekran beklemez: kutu o gelene kadar düz bir zeminle durur, baskısı okunur.
  let hazir = false
  let kutu
  const foto = gorselYukle('blister').then(() => {
    hazir = true
    kutu?.classList.remove('gorselsiz')
  })
  await enCokBekle(Promise.allSettled([foto, gorselYukle('blister-bos')]))

  let adet = gosterilen
  kutu = kutuKur()
  let suren = null // oynayan açılışı hemen bitiren işlev
  const yer = el('div', { class: 'blister-yeri', 'aria-hidden': 'true' }, kutu)
  yer.addEventListener('click', olay => {
    if (!olay.target.closest('.goz')) return
    sesCal('folyo', 0, .45)
    titret(5)
  })

  function kutuKur() {
    const oge = el('div', { class: hazir ? 'blister' : 'blister gorselsiz' }, nesne('blister', 'blister-foto'))
    for (let i = 0; i < acilan(adet); i++) oge.append(gozKur(i))
    oge.append(el('canvas', { class: 'baski' }))
    return oge
  }

  function gozKur(i) {
    const [x, y] = BLISTER.merkezler[i]
    const oge = el('div', { class: 'goz' })
    Object.assign(oge.style, {
      left: yuzde(x - BLISTER.goz), top: yuzde(y - BLISTER.goz * BLISTER.oran), width: yuzde(2 * BLISTER.goz),
      backgroundPosition: `${i % 5 * 25}% ${i < 5 ? 0 : 100}%`,
    })
    return oge
  }

  // Blisterin fotoğrafından kesilen yuvarlak parça: tablet ya da gözün tamamı.
  function parcaKur(i, r, sinif) {
    const [x, y] = BLISTER.merkezler[i]
    const oge = el('div', { class: sinif })
    Object.assign(oge.style, {
      left: yuzde(x - r), top: yuzde(y - r * BLISTER.oran), width: yuzde(2 * r), backgroundSize: yuzde(1 / (2 * r)),
      backgroundPosition: `${yuzde((x - r) / (1 - 2 * r))} ${yuzde((y - r * BLISTER.oran) / (1 - 2 * r * BLISTER.oran))}`,
    })
    return oge
  }

  function baskiyiYaz() {
    const tuval = kutu.querySelector('.baski')
    const [en, boy] = [kutu.offsetWidth, kutu.offsetHeight]
    const olcek = Math.max(2, devicePixelRatio)
    tuval.width = en * olcek
    tuval.height = boy * olcek
    const c = tuval.getContext('2d')
    c.scale(olcek, olcek)
    c.fillStyle = BASKI_RENGI
    const satirlar = baskiSatirlari(simdi, kutuNo(adet), durum)
    const { aralik, yerler } = baskiyiYerlestir(satirlar, en)
    for (const [i, satir] of satirlar.entries()) {
      for (const [j, yazi] of satir.entries()) noktaBas(c, yazi, yerler[i][j], boy * [.042, .148][i], aralik)
    }
    const kucuk = en * .0037
    const ilk = adet - acilan(adet)
    for (let i = 0; i < acilan(adet); i++) {
      const [x, y] = BLISTER.merkezler[i]
      const yazi = gunAy(zamanlar[(ilk + i + 1) * TABLET_CEVAP - 1])
      noktaBas(c, yazi, x * en - (yazi.length * HARF_ENI - 1) * kucuk / 2, (y + (BLISTER.goz + .005) * BLISTER.oran) * boy, kucuk)
    }
  }

  // Kutuyu "adet" kadar tableti açılmış haliyle yeniden kurar.
  function kutuyuYenile() {
    const yeni = kutuKur()
    kutu.replaceWith(yeni)
    kutu = yeni
    baskiyiYaz()
  }

  function sonDurum() {
    adet = tablet
    kutuyuYenile()
  }

  // Göz çöker, folyo yırtılır, tablet yukarı fırlar.
  async function tabletAc(bekle) {
    const i = acilan(adet)
    const cukur = parcaKur(i, BLISTER.goz, 'cukur')
    const hap = parcaKur(i, BLISTER.hap, 'hap')
    const baski = kutu.querySelector('.baski')
    baski.before(cukur)
    kutu.append(hap)
    const cokme = [{ transform: 'none', filter: 'none' }, { transform: 'scale(.93)', filter: 'brightness(.72)' }]
    cukur.animate(cokme, { duration: YIRTILMA, easing: 'ease-in', fill: 'forwards' })
    hap.animate([{ transform: 'none' }, { transform: 'scale(.95)' }], { duration: YIRTILMA, easing: 'ease-in', fill: 'forwards' })
    sesCal('folyo', YIRTILMA - 26, 1)
    if (!await bekle(YIRTILMA)) return

    titret(12)
    const goz = gozKur(i)
    baski.before(goz)
    cukur.remove()
    goz.animate([{ transform: 'scale(.94)' }, { transform: 'scale(1.03)', offset: .4 }, { transform: 'none' }], { duration: 190, easing: 'ease-out' })
    const yon = i % 2 ? 1 : -1
    hap.animate([
      { transform: 'scale(.95)', opacity: 1, easing: 'cubic-bezier(.15,.6,.4,1)' },
      { transform: `translate(${yon * 9}px, -74px) rotate(${yon * 24}deg) scale(1.42)`, opacity: 1, offset: .6, easing: 'ease-in' },
      { transform: `translate(${yon * 15}px, -108px) rotate(${yon * 46}deg) scale(1.55)`, opacity: 0 },
    ], { duration: 330, fill: 'forwards' }).onfinish = () => hap.remove()
    adet++
    if (acilan(adet)) baskiyiYaz()
    await bekle(TABLET_ARASI - YIRTILMA)
  }

  async function kutuDegistir(bekle) {
    if (!await bekle(260)) return
    const eski = kutu
    eski.animate([{ transform: 'none' }, { transform: 'translateX(-125%) rotate(-7deg)' }], { duration: KUTU_KAYMA, easing: 'cubic-bezier(.6,0,.9,.5)', fill: 'forwards' })
    if (!await bekle(KUTU_KAYMA)) return
    kutuyuYenile()
    kutu.animate([{ transform: 'translateX(125%) rotate(7deg)' }, { transform: 'none' }], { duration: KUTU_KAYMA, easing: 'cubic-bezier(.1,.6,.2,1)' })
    await bekle(KUTU_KAYMA)
  }

  async function oynat() {
    let atlandi = false
    const bekle = ms => new Promise(coz => {
      const devam = () => coz(!atlandi && kutu.isConnected)
      const sayac = setTimeout(devam, ms)
      suren = () => {
        atlandi = true
        clearTimeout(sayac)
        devam()
      }
    })
    const atla = () => suren()
    addEventListener('pointerdown', atla, true)
    if (await bekle(380)) {
      while (adet < tablet && !atlandi && kutu.isConnected) {
        await tabletAc(bekle)
        if (!acilan(adet) && !atlandi && kutu.isConnected) await kutuDegistir(bekle)
      }
    }
    removeEventListener('pointerdown', atla, true)
    if (!kutu.isConnected) return
    if (atlandi) sonDurum()
    bitince()
  }

  return {
    oge: el('section', { class: 'blister-sahnesi', 'aria-label': 'Bugünkü durum' },
      el('dl', { class: 'gizli' },
        bilgi('Tarih', tarih), bilgi('Bugün çözülen', durum.bugunCevap, 'bugun'), bilgi('Dün çözülen', durum.dunCevap, 'dun'),
        bilgi('Tekrar bekleyen', durum.bekleyenTekrar, 'bekleyen'),
        bilgi('Kutu', kutuNo(tablet), 'kutu'), bilgi('Bu kutuda açılan tablet', acilan(tablet), 'tablet')),
      yer,
      el('div', { class: 'altlik kagit' }, kaseImza.oge)),
    yerlesince() {
      basliyor()
      baskiyiYaz()
      if (adet === tablet) return bitince()
      if (sakin()) {
        sonDurum()
        return bitince()
      }
      oynat()
    },
  }
}

function bilgi(ad, deger, anahtar) {
  return el('div', {}, el('dt', {}, ad), el('dd', { 'data-sayi': anahtar }, String(deger)))
}
