importScripts('sw-dosyalar.js')

const kapsam = self.registration.scope
const onek = `tus-calisma:${encodeURIComponent(kapsam)}:`
const onbellekAdi = onek + SW_SURUM

self.addEventListener('install', olay => {
  olay.waitUntil(indir(Object.keys(SW_DOSYALAR)))
})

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
    if (!self.registration.installing && !self.registration.waiting) {
      const adlar = await caches.keys()
      await Promise.all(adlar.filter(ad => ad.startsWith(onek) && ad !== onbellekAdi).map(ad => caches.delete(ad)))
    }
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', olay => {
  const istek = olay.request
  if (istek.method !== 'GET' || new URL(istek.url).origin !== new URL(kapsam).origin) return
  olay.respondWith((async () => {
    const onbellek = await caches.open(onbellekAdi)
    const kayitli = await onbellek.match(istek.mode === 'navigate' ? new URL('index.html', kapsam) : istek)
    return kayitli ?? fetch(istek)
  })())
})
