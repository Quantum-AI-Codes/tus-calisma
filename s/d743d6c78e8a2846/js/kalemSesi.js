// Tükenmez kalemin kâğıttaki sesi (saf işlevler). Ses imzanın hareketinden doğar: uç yol aldıkça kâğıdın pürüzlerine çarpar,
// her çarpma kalemi, kâğıdı ve masayı tınlatır. Aynı motor canlı çizimde de çalışır (kalemIsci.js).
// Hızlar bağıldır: 1, imzanın hızlı yerlerindeki hızdır.
const TEPE = .11
const EN_COK_KAZANC = .035 // yalnız noktadan oluşan imza bağırmasın
const EN_HIZLI = 1.8
const KUYRUK = .16 // son kalkıştan sonra odanın sönüşü (sn)
const TANE_SIKLIGI = 5000 // hız 1 iken saniyede çarpılan pürüz sayısı
// Tınlayıcılar [frekans, sönüm süresi (sn), kazanç]: önce kalemin ucu, sonra kâğıt ve masa.
// Ucun tınısı dar tutulur; geniş bantlı sürtünme zımpara, keçeli kalem ya da fırça gibi duyulur.
const TINILAR = [[1400, .00035, .5], [3000, .0006, .9], [4700, .0004, .8], [205, .011, .8], [335, .009, .9], [520, .006, .6]]
const UC_SAYISI = 3
const UC_BOYU = UC_SAYISI * 6
const TINI_BOYU = TINILAR.length * 6
const LIF_ORANI = .01 // kabarık bir life takılan çarpmaların payı
export const BASKI_FARKI = .35 // aşağı çekişte kalem daha çok basar, yukarı itişte hafifler
const ADIM = 2 // hız eğrisi bu aralıkla okunur (ms)
const YUMUSAMA = 2 // iki yana kaç adım
const PARCA = 20 // adım; uzun hesap bu aralıkla duraklatılabilir
const DILIM = 32 // süzgeçler bu kadar örnekte bir yenilenir

// Aynı tohum aynı sesi verir.
export function rastgeleKur(tohum) {
  const durum = new Int32Array([tohum])
  return () => {
    const a = durum[0] += 0x6D2B79F5
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// kaynak: verilmezse sürtünme sentezlenir; { veri: Float32Array, hiz } verilirse o kayıttan taneler çalınır.
export function kalemMotoru(ornekHizi, { rastgele = Math.random, kaynak = null } = {}) {
  const arasi = (enAz, enCok) => enAz + (enCok - enAz) * rastgele()
  const normal = () => rastgele() + rastgele() + rastgele() + rastgele() - 2
  const yaklasma = sure => 1 - Math.exp(-1 / (sure * ornekHizi)) // tek kutuplu izleyicinin adımı

  // Tınlayıcılar: her birinin altı sayısı yan yana durur [a1, a2, kazanç, y1, y2, renk]
  const cinlar = new Float64Array(TINI_BOYU)
  const akort = arasi(.93, 1.07) // her çalışta kalemin ve masanın tınısı biraz değişir
  const sonumler = TINILAR.map(([, sonum]) => Math.exp(-1 / (sonum * ornekHizi)))
  function akortla(sira, oynama) {
    const w = 2 * Math.PI * TINILAR[sira][0] * akort * oynama / ornekHizi
    const r = sonumler[sira]
    cinlar[sira * 6] = 2 * r * Math.cos(w)
    cinlar[sira * 6 + 1] = -r * r
    cinlar[sira * 6 + 2] = TINILAR[sira][2] * Math.sin(w)
  }
  TINILAR.forEach((_, sira) => {
    akortla(sira, 1)
    cinlar[sira * 6 + 5] = 1 // renk: tınının o anki gücü
  })

  // Yakın masa ve duvar yansımaları
  const oda = new Float32Array(2 ** Math.ceil(Math.log2(.04 * ornekHizi)))
  const maske = oda.length - 1
  const [g1, g2, g3, g4, g5] = [.0031, .0074, .0127, .0211, .0293].map(sure => Math.round(sure * arasi(.9, 1.1) * ornekHizi))

  // Üç yavaş dalga birlikte 1/f benzeri bir düzensizlik verir; yolla ilerler.
  const dalgalar = [7, 23, 70].map(siklik => ({ siklik, kalan: 0, hedef: 0, deger: 0 }))

  // Örnek örnek değişen durum; işlerken yerel değişkenlere alınır (dört kat hızlı).
  const durum = {
    hiz: 0, elHizi: 0, el1: 0, el2: 0, kalanYol: 0, alcak1: 0, alcak2: 0, dip: 0,
    vurus: 0, vurusKalan: 0, vurusBoyu: 1, suzgec: 0, siddet: 0, sayac: 0, odaYeri: 0, odaAlcak: 0,
  }
  const kafalar = [{ yer: 0, i: 0 }, { yer: 0, i: 0 }]
  const pencere = kaynak ? Math.round(.036 * ornekHizi) : 0
  let kayitOlcegi = 0 // kayıt ne kadar kısık olursa olsun sentezle aynı düzeyde duyulsun
  if (kaynak) {
    kafalar[1].i = pencere >> 1
    kayitOlcegi = 4.5 / Math.sqrt(kaynak.veri.reduce((toplam, deger) => toplam + deger * deger, 1e-9) / kaynak.veri.length)
  }

  // Kayıttan üst üste binen iki tane; hızlı harekette biraz daha tiz okunur.
  function kayittan(hiz) {
    const adim = (.85 + .25 * hiz) * kaynak.hiz / ornekHizi
    let toplam = 0
    for (const kafa of kafalar) {
      if (kafa.i === 0) kafa.yer = rastgele() * Math.max(0, kaynak.veri.length - pencere * 1.4 * kaynak.hiz / ornekHizi)
      const tam = Math.floor(kafa.yer)
      const once = kaynak.veri[tam] || 0
      toplam += (once + ((kaynak.veri[tam + 1] || 0) - once) * (kafa.yer - tam)) * (.5 - .5 * Math.cos(2 * Math.PI * kafa.i / pencere))
      kafa.yer += adim
      kafa.i = (kafa.i + 1) % pencere
    }
    return toplam
  }

  // -> [süzgeç adımı, şiddet]
  function dilimiAyarla(hiz, baski) {
    const suzgec = 1 - Math.exp(-2 * Math.PI * Math.min(.45 * ornekHizi, (1800 + 9000 * hiz) * baski) / ornekHizi)
    let duzensiz = 0
    dalgalar.forEach((dalga, n) => {
      dalga.kalan -= DILIM / ornekHizi * dalga.siklik * (.4 + hiz)
      if (dalga.kalan <= 0) {
        dalga.kalan = arasi(.4, 1.6)
        dalga.hedef = normal() * .6
      }
      dalga.deger += (dalga.hedef - dalga.deger) * Math.min(1, dalga.siklik * 6 * DILIM / ornekHizi)
      duzensiz += dalga.deger
      cinlar[n * 6 + 5] = Math.exp(dalga.deger)
      // Ucun tınısı yerinde durmaz: hızla incelir, bastırınca kalınlaşır.
      akortla(n, (.88 + .14 * hiz) * (1 - .25 * (baski - 1)) * (1 + .12 * dalga.deger))
    })
    return [suzgec, hiz ** 1.15 * Math.exp(duzensiz * .5) * baski]
  }

  return {
    // Ucun kâğıda değmesi ya da kalkması; her seferinde masanın başka bir yeri tınlar.
    vur(guc) {
      durum.vurus = guc * arasi(.7, 1.2)
      durum.vurusBoyu = durum.vurusKalan = Math.round(ornekHizi * arasi(.0005, .0011))
      for (let sira = UC_SAYISI; sira < TINILAR.length; sira++) akortla(sira, arasi(.88, 1.14))
    },
    // cikti[bas..son) doldurulur. hedefHiz: bağıl hız, baski: 1 olağan; aşağı çekişte artar
    isle(cikti, bas, son, hedefHiz, baski = 1) {
      let { hiz, elHizi, el1, el2, kalanYol, alcak1, alcak2, dip, vurusKalan, suzgec, siddet, sayac, odaYeri, odaAlcak } = durum
      const { vurus, vurusBoyu } = durum
      const hedef = Math.min(EN_HIZLI, Math.max(0, hedefHiz))
      const izleme = yaklasma(.005)
      const elIzleme = yaklasma(.06)
      // Masadan gelen uğultu kesilir: kalın ses fırça ya da kâğıt yırtılması gibi duyulur, kalem incedir.
      const dipIzleme = yaklasma(1 / (2 * Math.PI * 500))
      const tizIzleme = yaklasma(1 / (2 * Math.PI * 2200))
      const pesIzleme = yaklasma(1 / (2 * Math.PI * 350))
      const taneOlcegi = TANE_SIKLIGI / ornekHizi
      for (let i = bas; i < son; i++) {
        hiz += (hedef - hiz) * izleme
        elHizi += (hiz - elHizi) * elIzleme
        if (sayac-- <= 0) {
          sayac = DILIM - 1
          ;[suzgec, siddet] = dilimiAyarla(hiz, baski)
        }
        const beyaz = rastgele() * 2 - 1

        let itme = 0
        if (kaynak) itme = kayittan(hiz) * siddet * kayitOlcegi
        else {
          itme = beyaz * siddet * .3
          kalanYol -= hiz * taneOlcegi
          if (kalanYol <= 0) {
            kalanYol += -Math.log(1 - rastgele())
            const lif = rastgele() < LIF_ORANI ? 3 : 1 // arada bir uç kabarık bir life takılır
            itme += (rastgele() < .5 ? -1 : 1) * Math.exp(normal() * .75) * siddet * 1.6 * lif
          }
        }
        alcak1 += (itme - alcak1) * suzgec
        alcak2 += (alcak1 - alcak2) * suzgec
        const tik = vurusKalan > 0 ? vurus * Math.sin(Math.PI * vurusKalan-- / vurusBoyu) : 0

        let ses = alcak2 * (kaynak ? 1 : .12)
        const ucItme = (kaynak ? 0 : alcak2) + tik * .08
        const govdeItme = (kaynak ? 0 : alcak2 * .04) + tik * .11
        for (let n = 0; n < TINI_BOYU; n += 6) {
          const y = (n < UC_BOYU ? ucItme : govdeItme) * cinlar[n + 2] + cinlar[n] * cinlar[n + 3] + cinlar[n + 1] * cinlar[n + 4]
          cinlar[n + 4] = cinlar[n + 3]
          cinlar[n + 3] = y
          ses += y * cinlar[n + 5]
        }

        // Elin yanı kâğıda sürünür: kısık, boğuk, kalemden ağır davranan bir hışırtı
        el1 += (beyaz * .5 * elHizi - el1) * tizIzleme
        el2 += (el1 - el2) * pesIzleme
        ses += el1 - el2
        dip += (ses - dip) * dipIzleme
        ses -= dip

        odaAlcak += (oda[(odaYeri - g5) & maske] - odaAlcak) * .35
        oda[odaYeri] = ses + odaAlcak * .18
        cikti[i] = ses + .4 * (oda[(odaYeri - g1) & maske] * .3 - oda[(odaYeri - g2) & maske] * .2
          + oda[(odaYeri - g3) & maske] * .16 + oda[(odaYeri - g4) & maske] * .11 + odaAlcak * .1)
        odaYeri = (odaYeri + 1) & maske
      }
      Object.assign(durum, { hiz, elHizi, el1, el2, kalanYol, alcak1, alcak2, dip, vurusKalan, suzgec, siddet, sayac, odaYeri, odaAlcak })
    },
  }
}

// cizgiler: imzayiHazirla() çıktısı -> her çizgi için [{ t, hiz, baski, keskin }] (ms, bağıl hız)
export function hizEgrisi(cizgiler) {
  const egriler = cizgiler.map(({ bas, dilimler }) => {
    let once = bas
    let onceAci = null
    return dilimler.map(({ x0, y0, x1, y1, t }) => {
      const dx = x1 - x0
      const dy = y1 - y0
      const yol = Math.hypot(dx, dy)
      const sure = Math.max(1, t - once)
      const aci = yol ? Math.atan2(dy, dx) : onceAci
      const donus = onceAci === null || aci === null ? 0 : Math.abs(Math.atan2(Math.sin(aci - onceAci), Math.cos(aci - onceAci)))
      const nokta = { t: (once + t) / 2, sure, hiz: yol / sure, baski: 1 + BASKI_FARKI * (yol ? dy / yol : 0), keskin: donus }
      once = t
      onceAci = aci
      return nokta
    })
  })
  // Birim: sürenin en hızlı beşte birinin eşiği
  const hepsi = egriler.flat().filter(({ hiz }) => hiz > 0).sort((a, b) => a.hiz - b.hiz)
  const toplam = hepsi.reduce((t, { sure }) => t + sure, 0)
  let gecen = 0
  const birim = hepsi.find(({ sure }) => (gecen += sure) >= toplam * .8)?.hiz ?? 1
  for (const egri of egriler) for (const nokta of egri) nokta.hiz /= birim
  return egriler
}

// Eğriyi eşit adımlara böler ve yumuşatır. İmza yazılırken hızlandırılır; bir elin yapamayacağı kadar sık
// dalgalanan hız, kalem değil fermuar gibi duyulur; fazla yumuşatılırsa da vuruşlar silgi gibi yayılır.
function ornekle(egri, bas, son) {
  const adet = Math.ceil((son - bas) / ADIM)
  let n = 0
  const ham = Array.from({ length: adet }, (_, k) => {
    const t = bas + k * ADIM
    let donus = false
    while (n < egri.length && egri[n].t <= t) donus = egri[n++].keskin > 1.1 || donus
    const once = egri[n - 1] ?? { t: bas, hiz: 0, baski: 1 }
    const sonra = egri[n] ?? { t: son, hiz: once.hiz * .5, baski: 1 }
    const pay = Math.min(1, (t - once.t) / Math.max(1, sonra.t - once.t))
    return { t, donus, hiz: once.hiz + (sonra.hiz - once.hiz) * pay, baski: once.baski + (sonra.baski - once.baski) * pay }
  })
  const ortala = (alan, bos) => {
    const dizi = ham.map(nokta => nokta[alan])
    ham.forEach((nokta, k) => {
      let toplam = 0
      for (let m = k - YUMUSAMA; m <= k + YUMUSAMA; m++) toplam += dizi[m] ?? bos
      nokta[alan] = toplam / (2 * YUMUSAMA + 1)
    })
  }
  ortala('hiz', 0)
  ortala('hiz', 0)
  ortala('baski', 1)
  return ham
}

// Bütün imzanın sesi; ilk örnek ilk çizginin başıdır. tohum aynıysa ses de aynıdır.
export function kalemSesi(...girdi) {
  const hesap = kalemSesiHesabi(...girdi)
  for (;;) {
    const { done, value } = hesap.next()
    if (done) return value
  }
}

// Aynı hesap, arada durabilen haliyle: ekranı bekletmeden parça parça yürütülür, sonunda sesi döndürür.
export function* kalemSesiHesabi(ornekHizi, cizgiler, tohum = Math.random() * 2 ** 32, { kaynak = null } = {}) {
  if (!cizgiler.length) return new Float32Array(0)
  const motor = kalemMotoru(ornekHizi, { rastgele: rastgeleKur(tohum), kaynak })
  const yer = ms => Math.round(ms / 1000 * ornekHizi)
  const sonu = cizgiler[cizgiler.length - 1].son
  const veri = new Float32Array(yer(sonu) + Math.round(KUYRUK * ornekHizi))
  yield
  const egriler = hizEgrisi(cizgiler)
  yield
  let i = 0
  const sur = (bitis, hiz, baski) => {
    const son = Math.min(veri.length, bitis)
    if (son > i) motor.isle(veri, i, son, hiz, baski)
    i = Math.max(i, son)
  }

  let adim = 0
  for (const [sira, { bas, son }] of cizgiler.entries()) {
    sur(yer(bas), 0, 1)
    motor.vur(sira ? .8 : 1)
    const adimlar = ornekle(egriler[sira], bas, son)
    yield
    for (const { t, hiz, baski, donus } of adimlar) {
      if (donus) motor.vur(.22) // keskin dönüşte uç kâğıda takılır
      sur(Math.min(yer(son), yer(t + ADIM)), hiz, baski)
      if (++adim % PARCA === 0) yield
    }
    if (son - bas > 15) motor.vur(.35) // noktada tek vuruş yeter
  }
  sur(veri.length, 0, 1)
  yield

  // Tek tük sivri tepeler yumuşatılır, yoksa sesin geri kalanı duyulmaz.
  let guc = 1e-12
  for (let j = 0; j < veri.length; j++) guc += veri[j] * veri[j]
  const esik = veri.length / (36 * guc) // etkin değerin altı katı
  let enBuyuk = 1e-6
  for (let j = 0; j < veri.length; j++) {
    const deger = veri[j] / Math.sqrt(1 + veri[j] * veri[j] * esik)
    veri[j] = deger
    if (deger > enBuyuk || -deger > enBuyuk) enBuyuk = Math.abs(deger)
  }
  yield
  const kazanc = Math.min(EN_COK_KAZANC, TEPE / enBuyuk)
  const sonus = Math.round(.03 * ornekHizi)
  for (let j = 0; j < veri.length; j++) veri[j] *= kazanc
  for (let j = 0; j < sonus; j++) veri[veri.length - 1 - j] *= j / sonus
  return veri
}
