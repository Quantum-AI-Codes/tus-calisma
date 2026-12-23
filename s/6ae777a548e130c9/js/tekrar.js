import { createEmptyCard, fsrs, Rating } from '../vendor/ts-fsrs.mjs'

export const EN_COK_ARALIK = 60 // gün

const planlayici = fsrs({
  enable_short_term: false,
  enable_fuzz: false,
  request_retention: 0.9,
  maximum_interval: EN_COK_ARALIK,
})

export function gunBasi(ms) {
  return gunKaydir(ms, 0)
}

export function gunKaydir(ms, fark) {
  const gun = new Date(ms)
  gun.setDate(gun.getDate() + fark)
  gun.setHours(0, 0, 0, 0)
  return gun.getTime()
}

// Saati koruyarak yerel takvimde gün ekler; saat değişiminde gün kaymaz.
export function gunEkle(ms, gun) {
  const zaman = new Date(ms)
  zaman.setDate(zaman.getDate() + gun)
  return zaman.getTime()
}

// FSRS geçen günü UTC tarihiyle sayar: ona yerel günün UTC öğleni verilir.
function gunOgleni(ms) {
  const gun = new Date(ms)
  return new Date(Date.UTC(gun.getFullYear(), gun.getMonth(), gun.getDate(), 12))
}

export function vadesiGeldi(kart, simdi) {
  return gunBasi(kart.due) <= gunBasi(simdi)
}

export function kartGuncelle(kart, dogruMu, simdi) {
  if (dogruMu && (!kart || !vadesiGeldi(kart, simdi))) return kart

  const zamanMs = kart ? Math.max(simdi, kart.last_review) : simdi
  const zaman = gunOgleni(zamanMs)
  const onceki = kart
    ? { ...kart, due: gunOgleni(kart.due), last_review: gunOgleni(kart.last_review) }
    : createEmptyCard(zaman)
  const { card: yeni } = planlayici.next(onceki, zaman, dogruMu ? Rating.Good : Rating.Again)
  // FSRS "doğru" aralığını "zor"dan uzun tutmak için kendi üst sınırını bir gün aşabilir.
  const aralik = dogruMu ? Math.min(yeni.scheduled_days, EN_COK_ARALIK) : 1
  return { ...yeni, scheduled_days: aralik, due: gunEkle(zamanMs, aralik), last_review: zamanMs }
}
