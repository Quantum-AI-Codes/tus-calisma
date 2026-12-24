import { KullaniciHatasi } from './hata.js'

const siklar = ['A', 'B', 'C', 'D', 'E']
const gorselOneki = /^(?:data:image\/(?:png|jpeg|webp);base64,)/u
const base64Bicimi = /^[A-Za-z0-9+/]+={0,2}$/u

function nesneMi(deger) {
  return deger !== null && typeof deger === 'object' && !Array.isArray(deger)
}

function metin(deger, alan, hata) {
  if (typeof deger !== 'string') hata(`${alan} metin olmalı`)
  const temiz = deger.trim()
  if (!temiz) hata(`${alan} boş`)
  return temiz
}

// Kökteki altı çizili [baş, son) aralıkları; son dahil değil. kayma: kökün başından kırpılan boşluk.
function vurguAraliklari(deger, kok, kayma, hata) {
  if (!Array.isArray(deger)) hata('vurgu bir liste olmalı')
  let onceki = 0
  return deger.map(aralik => {
    if (!Array.isArray(aralik) || aralik.length !== 2 || !aralik.every(Number.isSafeInteger)) {
      hata('vurgu aralığı iki tam sayıdan oluşmalı')
    }
    const [bas, son] = aralik.map(konum => konum - kayma)
    if (bas < 0 || son > kok.length || bas >= son) hata('vurgu aralığı kok içinde kalmalı ve boş olmamalı')
    if (bas < onceki) hata('vurgu aralıkları sıralı ve çakışmasız olmalı')
    onceki = son
    return [bas, son]
  })
}

// Şıkların açıklaması: neden doğru ya da neden cevap değil; olsaydi, o şıkkın hangi durumda cevap olacağı (yoksa yazılmaz).
function sikAciklamalari(deger, hata) {
  if (!nesneMi(deger)) hata('aciklama bir nesne olmalı')
  return Object.fromEntries(siklar.map(sik => {
    if (!nesneMi(deger[sik])) hata(`aciklama ${sik} şıkkını da içermeli`)
    const { neden, olsaydi } = deger[sik]
    return [sik, {
      neden: metin(neden, `aciklama ${sik} neden`, hata),
      ...(olsaydi !== undefined && { olsaydi: metin(olsaydi, `aciklama ${sik} olsaydi`, hata) }),
    }]
  }))
}

export function paketDogrula(nesne) {
  const hata = mesaj => { throw new KullaniciHatasi(mesaj) }
  if (!nesneMi(nesne) || nesne.bicim !== 'tus-paket' || nesne.surum !== 1) {
    hata('Paket biçimi tus-paket, sürümü 1 olmalı.')
  }
  const id = metin(nesne.id, 'Paket id', hata)
  const ad = metin(nesne.ad, 'Paket adı', hata)
  const kaynak = metin(nesne.kaynak, 'Paket kaynağı', hata)
  if (!Array.isArray(nesne.sorular)) hata('Sorular bir liste olmalı.')
  if (nesne.sorular.length > 10_000) hata('Bir pakette en fazla 10.000 soru olabilir.')

  const kimlikler = new Set()
  const numaralar = new Set()
  const sorular = Array.from(nesne.sorular, (soru, sira) => {
    const soruHatasi = mesaj => hata(`${sira + 1}. soru: ${mesaj}`)
    if (!nesneMi(soru)) soruHatasi('soru nesne olmalı')
    const id = metin(soru.id, 'id', soruHatasi)
    if (kimlikler.has(id)) soruHatasi('id daha önce kullanılmış')
    kimlikler.add(id)

    const test = metin(soru.test, 'test', soruHatasi)
    if (test !== 'temel' && test !== 'klinik') soruHatasi('test temel veya klinik olmalı')
    const { no, bransTahmini, iptal } = soru
    if (!Number.isSafeInteger(no) || no < 1) soruHatasi('no pozitif tam sayı olmalı')
    const numara = `${test}:${no}`
    if (numaralar.has(numara)) soruHatasi('test ve no daha önce kullanılmış')
    numaralar.add(numara)
    if (typeof bransTahmini !== 'boolean') soruHatasi('bransTahmini doğru veya yanlış olmalı')
    if (typeof iptal !== 'boolean') soruHatasi('iptal doğru veya yanlış olmalı')

    if (!nesneMi(soru.siklar)) soruHatasi('şıklara bir nesne verilmeli')
    const temizSiklar = Object.fromEntries(siklar.map(sik => [
      sik, metin(soru.siklar[sik], `${sik} şıkkı`, soruHatasi),
    ]))
    const dogru = soru.dogru === null ? null : metin(soru.dogru, 'dogru', soruHatasi)
    if (!(iptal && dogru === null) && !siklar.includes(dogru)) {
      soruHatasi('dogru A–E olmalı veya iptal edilen soruda null olabilir')
    }

    const gorsel = soru.gorsel === null ? null : metin(soru.gorsel, 'gorsel', soruHatasi)
    const virgul = gorsel?.indexOf(',') ?? -1
    const veri = virgul < 0 ? '' : gorsel.slice(virgul + 1)
    if (gorsel !== null && (!gorselOneki.test(gorsel.slice(0, virgul + 1)) || !base64Bicimi.test(veri) || veri.length % 4 !== 0)) {
      soruHatasi('gorsel base64 biçiminde PNG, JPEG veya WebP olmalı')
    }
    const kok = metin(soru.kok, 'kok', soruHatasi)
    const vurgu = soru.vurgu === undefined ? []
      : vurguAraliklari(soru.vurgu, kok, soru.kok.length - soru.kok.trimStart().length, soruHatasi)
    return {
      id, donem: metin(soru.donem, 'donem', soruHatasi), test, no,
      brans: metin(soru.brans, 'brans', soruHatasi), bransTahmini,
      kok, ...(vurgu.length > 0 && { vurgu }), siklar: temizSiklar, dogru,
      ...(soru.aciklama !== undefined && { aciklama: sikAciklamalari(soru.aciklama, soruHatasi) }), gorsel, iptal,
      kaynak: metin(soru.kaynak, 'kaynak', soruHatasi),
    }
  })
  return { bicim: 'tus-paket', surum: 1, id, ad, kaynak, sorular }
}

function jsonOku(metin) {
  try {
    return JSON.parse(metin)
  } catch {
    throw new KullaniciHatasi('Paket geçerli bir JSON dosyası değil.')
  }
}

export function paketOku(metin) {
  return paketDogrula(jsonOku(metin))
}

// Dosyada tek paket ya da birkaç paketi birden taşıyan set olabilir: { bicim: 'tus-paket-seti', surum: 1, paketler: [...] }.
// -> doğrulanmış paketler; set içinde paket id'si ve soru id'si tekil olmalı.
export function paketleriOku(metin) {
  const nesne = jsonOku(metin)
  if (!nesneMi(nesne) || nesne.bicim !== 'tus-paket-seti') return [paketDogrula(nesne)]
  if (nesne.surum !== 1 || !Array.isArray(nesne.paketler) || nesne.paketler.length === 0) {
    throw new KullaniciHatasi('Paket setinin sürümü 1 olmalı ve en az bir paket içermeli.')
  }
  const paketKimlikleri = new Set()
  const soruKimlikleri = new Set()
  return nesne.paketler.map((paket, i) => {
    let temiz
    try {
      temiz = paketDogrula(paket)
    } catch (hata) {
      throw new KullaniciHatasi(`${i + 1}. paket: ${hata.message}`)
    }
    if (paketKimlikleri.has(temiz.id)) throw new KullaniciHatasi(`${i + 1}. paket: id daha önce kullanılmış`)
    paketKimlikleri.add(temiz.id)
    for (const soru of temiz.sorular) {
      if (soruKimlikleri.has(soru.id)) throw new KullaniciHatasi(`${i + 1}. paket: soru id başka pakette de var: ${soru.id}`)
      soruKimlikleri.add(soru.id)
    }
    return temiz
  })
}
