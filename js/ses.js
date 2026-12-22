// Sesler WebAudio ile üretilir: kısa, kısık, yumuşak. Buradaki hiçbir hata uygulamayı etkilemez.
import { folyoSesi } from './folyoSesi.js'

const NOTALAR = [392, 440, 523.25, 493.88, 587.33]
let ax = null
let hisirtiVerisi
let sesAcikMi = true
let titresimAcikMi = true

export const sesAcik = () => sesAcikMi
export const sesAyarla = acik => {
  sesAcikMi = acik
  if (acik && navigator.userActivation?.hasBeenActive) uyandir()
}
export const titresimAyarla = acik => { titresimAcikMi = acik }

// Tarayıcı sesi ancak bir dokunuştan sonra açar; telefon uygulamayı uyutunca da yeniden gerekir.
function uyandir() {
  if (!sesAcikMi) return
  try {
    ax ??= new AudioContext()
    if (ax.state !== 'running') ax.resume().catch(() => {})
  } catch { /* ses yoksa sessiz devam */ }
}
if (globalThis.addEventListener) {
  addEventListener('pointerdown', uyandir, true)
  addEventListener('pointerup', uyandir, true)
  addEventListener('keydown', uyandir, true)
}

function zarf(t, tepe, sure, giris) {
  const kazanc = ax.createGain()
  kazanc.gain.setValueAtTime(0, t)
  kazanc.gain.linearRampToValueAtTime(tepe, t + giris)
  kazanc.gain.exponentialRampToValueAtTime(tepe * .004, t + sure)
  kazanc.gain.linearRampToValueAtTime(0, t + sure + .012)
  kazanc.connect(ax.destination)
  return kazanc
}

function ton(t, f0, f1, tepe, sure, { tip = 'sine', giris = .005, kayma = sure * .6 } = {}) {
  const kaynak = ax.createOscillator()
  kaynak.type = tip
  kaynak.frequency.setValueAtTime(f0, t)
  if (f1 !== f0) kaynak.frequency.exponentialRampToValueAtTime(f1, t + kayma)
  kaynak.connect(zarf(t, tepe, sure, giris))
  kaynak.start(t)
  kaynak.stop(t + sure + .015)
}

function hisirtiAl() {
  if (hisirtiVerisi) return hisirtiVerisi
  hisirtiVerisi = ax.createBuffer(1, Math.floor(ax.sampleRate / 2), ax.sampleRate)
  const veri = hisirtiVerisi.getChannelData(0)
  for (let i = 0; i < veri.length; i++) veri[i] = Math.random() * 2 - 1
  return hisirtiVerisi
}

function hisirti(t, f, q, tepe, sure, { tip = 'bandpass', giris = .004, f2 = f, bas = 0 } = {}) {
  const kaynak = ax.createBufferSource()
  kaynak.buffer = hisirtiAl()
  kaynak.loop = true // uzun imza çizgisi yarım saniyelik tampondan taşar
  const suzgec = ax.createBiquadFilter()
  suzgec.type = tip
  suzgec.Q.value = q
  suzgec.frequency.setValueAtTime(f, t)
  if (f2 !== f) suzgec.frequency.linearRampToValueAtTime(f2, t + sure)
  kaynak.connect(suzgec).connect(zarf(t, tepe, sure, giris))
  kaynak.start(t, bas, sure + .015)
}

const SESLER = {
  // Lastik kâğıda iner, ahşap sap tınlar, kaşe kalkarken mürekkep hafifçe bırakır.
  kase(t, sira) {
    const nota = NOTALAR[sira % NOTALAR.length]
    ton(t, 158, 60, .105, .19, { giris: .004, kayma: .085 })
    ton(t, 300, 165, .06, .1, { giris: .004, kayma: .05 })
    hisirti(t, 620, .7, .17, .05, { tip: 'lowpass', giris: .003 })
    ton(t + .002, 520, 430, .03, .075, { tip: 'triangle' })
    hisirti(t + .13, 1500, 1.1, .016, .07, { giris: .02, f2: 2300 })
    ton(t + .035, nota, nota, .042, .38, { giris: .014 })
    ton(t + .035, nota * 2, nota * 2, .008, .22, { giris: .014 })
  },
  // Tükenmezin yuvarlak çizişi ve alçak, yumuşak bir ton.
  yanlis(t) {
    hisirti(t, 1700, 1.4, .09, .15, { giris: .035, f2: 2500 })
    hisirti(t + .13, 2300, 1.4, .07, .13, { giris: .03, f2: 1500, bas: .2 })
    ton(t, 220, 196, .06, .26, { giris: .02 })
    ton(t, 440, 392, .014, .2, { giris: .02 })
  },
  // Yazıcı kâğıdı sürer: altı kısa adım, sonra iki sesli kapanış.
  yazici(t) {
    for (let i = 0; i < 6; i++) {
      hisirti(t + i * .038, 900 + i * 70, 1.6, .11, .026, { giris: .006, bas: i * .05 })
      ton(t + i * .038, 120 + i * 7, 110 + i * 7, .03, .03)
    }
    ton(t + .16, 392, 392, .06, .22, { giris: .014 })
    ton(t + .21, 587.33, 587.33, .06, .19, { giris: .014 })
  },
  sec(t) {
    hisirti(t, 2100, 1.3, .07, .075, { giris: .014, f2: 2900 })
  },
  yaprak(t) {
    hisirti(t, 1100, .8, .06, .17, { giris: .05, f2: 3000 })
  },
  // Kalem ucu kâğıtta: her çizgi için kısık bir sürtünme. cizgiler: [{ bas, son }] (ms)
  imza(t, cizgiler) {
    for (const { bas, son } of cizgiler) {
      hisirti(t + bas / 1000, 2600, .9, .03, Math.max(.05, (son - bas) / 1000), { giris: .02, f2: 3400, bas: Math.random() * .1 })
    }
  },
  // Açılan tablet (guc 1) ya da dokunulan boş folyo.
  folyo(t, guc) {
    const veri = folyoSesi(ax.sampleRate, { guc })
    const kaynak = ax.createBufferSource()
    kaynak.buffer = ax.createBuffer(1, veri.length, ax.sampleRate)
    kaynak.buffer.copyToChannel(veri, 0)
    kaynak.connect(ax.destination)
    kaynak.start(t)
  },
}

// deger: sesin kendine özgü bilgisi (kaşede sıra, folyoda güç, imzada çizgiler).
export function sesCal(ad, gecikme = 0, deger = 0) {
  if (!sesAcikMi || ax?.state !== 'running') return
  try {
    SESLER[ad](ax.currentTime + .012 + gecikme / 1000, deger)
  } catch (hata) {
    console.warn('Ses çalınamadı:', hata)
  }
}

export function titret(desen) {
  if (titresimAcikMi && navigator.userActivation?.hasBeenActive) navigator.vibrate?.(desen)
}
