// Canlı çizimde kalem sesi: ses iş parçacığında çalışır, parmağın hızıyla beslenir (kalemSesi.js ile aynı motor).
import { kalemMotoru } from './kalemSesi.js'

const KAZANC = .008
const TAVAN = .1
const BEKLEME = .045 // bu süre yeni hareket gelmezse parmak duruyor sayılır (sn)
const KUYRUK = .25

registerProcessor('kalem', class extends AudioWorkletProcessor {
  constructor({ processorOptions } = {}) {
    super()
    this.motor = kalemMotoru(sampleRate, { kaynak: processorOptions?.kaynak ?? null })
    this.hiz = 0
    this.baski = 1
    this.sonHareket = -1
    this.kapali = false
    // { vur } uç değdi ya da kalktı, { hiz, baski } uç ilerledi, { kapat } iş bitti
    this.port.onmessage = ({ data }) => {
      if (data.kapat) this.kapali = true
      if (data.vur) this.motor.vur(data.vur)
      this.hiz = data.hiz ?? 0
      this.baski = data.baski ?? 1
      this.sonHareket = currentTime
    }
  }

  process(_, [[kanal]]) {
    const gecen = currentTime - this.sonHareket
    if (this.sonHareket < 0 || gecen > BEKLEME + KUYRUK) return !this.kapali
    this.motor.isle(kanal, 0, kanal.length, gecen > BEKLEME ? 0 : this.hiz, this.baski)
    for (let i = 0; i < kanal.length; i++) kanal[i] = Math.tanh(kanal[i] * KAZANC / TAVAN) * TAVAN
    return true
  }
})
