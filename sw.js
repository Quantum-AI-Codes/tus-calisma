importScripts('sw-dosyalar.js')

const kapsam = self.registration.scope
const onek = `tus-calisma:${encodeURIComponent(kapsam)}:`
const onbellekAdi = onek + SW_SURUM

const etkinlesme = new URL('etkinlesme', kapsam) // önbellekteki iz: o sürümün etkinleştiği an

self.addEventListener('install', olay => {
  olay.waitUntil((async () => {
    await indir(Object.keys(SW_DOSYALAR))
    // Yayının sürüm klasörü olmayan ilk düzeninde sayfa kendini onaramaz, beyaz kalmış olabilir: "Yenile"yi beklemeden geçilir.
    // Açık sayfa yenilenmez. Bundan sonraki sürümler "Yenile"yi bekler.
    const surumlu = Object.keys(SW_DOSYALAR).some(dosya => dosya.startsWith('s/'))
    if (surumlu && (await oncekiSurum())?.an === 0) {
      self.skipWaiting()
      setTimeout(() => self.skipWaiting(), 300) // Chromium, kurulum sürerken yapılan çağrıda çalışan eski sürümü bekletiyor
    }
  })())
})

async function digerOnbellekler() {
  return (await caches.keys()).filter(ad => ad.startsWith(onek) && ad !== onbellekAdi)
}

// Sürüm klasörü olmayan düzen: sayfası js/app.js'i kökten ister. Önbelleğin bir kısmı silinmiş olabilir, ikisinden biri yeter.
async function eskiDuzenMi(onbellek) {
  if (await onbellek.match(new URL('js/app.js', kapsam))) return true
  const sayfa = await onbellek.match(new URL('index.html', kapsam))
  return Boolean(sayfa) && (await sayfa.text()).includes('"js/app.js"')
}

// En son etkinleşmiş öteki sürüm: { ad, an }. İzi olmayan ya eski düzendendir (an: 0) ya da hiç etkinleşmemiştir (sayılmaz).
async function oncekiSurum() {
  let onceki
  for (const ad of await digerOnbellekler()) {
    const onbellek = await caches.open(ad)
    const iz = await onbellek.match(etkinlesme)
    if (!iz && !await eskiDuzenMi(onbellek)) continue
    const an = iz ? Number(await iz.text()) : 0
    if (!onceki || an > onceki.an) onceki = { ad, an }
  }
  return onceki
}

// Özeti tutmayan tek dosya kurulumu düşürür; eski sürüm çalışmayı sürdürür.
async function indir(dosyalar) {
  const onbellek = await caches.open(onbellekAdi)
  await onbellek.addAll(dosyalar.map(dosya =>
    new Request(new URL(dosya, kapsam), { cache: 'reload', integrity: SW_DOSYALAR[dosya] })))
}

async function eksikler() {
  const onbellek = await caches.open(onbellekAdi)
  const olanlar = new Set((await onbellek.keys()).map(istek => istek.url))
  return Object.keys(SW_DOSYALAR).filter(dosya => !olanlar.has(new URL(dosya, kapsam).href))
}

let onarim // süren onarım; aynı anda soran pencereler bunu paylaşır

// Eksik dosyaları indirmeyi dener. -> önbellek tam mı
function onar() {
  onarim ??= (async () => {
    const eksik = await eksikler()
    if (!eksik.length) return true
    await indir(eksik).catch(() => {})
    return (await eksikler()).length === 0
  })().finally(() => { onarim = undefined })
  return onarim
}

// 'gec': bekleyen sürüm hemen devreye girer. 'durum': eksik önbelleği tamamlamayı dener, { surum, hazir } döner.
self.addEventListener('message', olay => {
  olay.waitUntil((async () => {
    if (olay.data === 'gec') return self.skipWaiting()
    olay.ports[0].postMessage({ surum: SW_SURUM, hazir: await onar() })
  })())
})

self.addEventListener('activate', olay => {
  olay.waitUntil((async () => {
    // Sırada başka sürüm varsa onun önbelleği de listededir: eskileri silmek ona kalır.
    // Bir önceki sürüm kalır: başka pencerede hâlâ açık olabilir.
    if (!self.registration.installing && !self.registration.waiting) {
      const onceki = await oncekiSurum()
      await Promise.all((await digerOnbellekler()).filter(ad => ad !== onceki?.ad).map(ad => caches.delete(ad)))
    }
    await (await caches.open(onbellekAdi)).put(etkinlesme, new Response(String(Date.now())))
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', olay => {
  const istek = olay.request
  // 'reload': js/acilis.js önbelleği değil ağı soruyor.
  if (istek.method !== 'GET' || istek.cache === 'reload' || new URL(istek.url).origin !== new URL(kapsam).origin) return
  olay.respondWith(istek.mode === 'navigate' ? sayfaVer(istek) : dosyaVer(istek))
})

// '?yeniden': "Açılmazsa buraya dokun" bağlantısı; önbellekteki sayfa açılmamıştır, önce ağa bakılır.
async function sayfaVer(istek) {
  const kayitli = await (await caches.open(onbellekAdi)).match(new URL('index.html', kapsam))
  if (!kayitli) return fetch(istek)
  if (!new URL(istek.url).searchParams.has('yeniden')) return kayitli
  const yeni = await fetch(kapsam, { cache: 'reload' }).catch(() => {})
  return yeni?.ok ? yeni : kayitli
}

// Önceki sürümle açık kalmış pencerenin dosyaları o sürümün önbelleğindedir.
async function dosyaVer(istek) {
  for (const ad of [onbellekAdi, ...await digerOnbellekler()]) {
    const kayitli = await (await caches.open(ad)).match(istek)
    if (kayitli) return kayitli
  }
  return fetch(istek)
}
