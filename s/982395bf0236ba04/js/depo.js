import { KullaniciHatasi } from './hata.js'
import { paketDogrula } from './paket.js'
import { kartGuncelle } from './tekrar.js'
import { turSec } from './tur.js'
import { YEDEKLENEN_AYARLAR, yedekDogrula, yedekOlustur } from './yedek.js'

const veriDepolari = ['sorular', 'kartlar', 'cevaplar']
const aktifAnahtar = 'aktif'
const TELEFONDA_KALAN = ['imza', 'kurmaKapali'] // ayarlar: yedekte yoktur, geri yüklemede silinmez
const ACILIS_SINIRI = 6000 // ms

function istekSonucu(istek) {
  return new Promise((resolve, reject) => {
    istek.onsuccess = () => resolve(istek.result)
    istek.onerror = () => reject(istek.error)
  })
}

function turGorunumu(tur) {
  return { ...tur, sonuclar: Object.assign(Object.create(null), tur.sonuclar) }
}

function turKimligi() {
  const sayilar = crypto.getRandomValues(new Uint8Array(16))
  return Array.from(sayilar, sayi => sayi.toString(16).padStart(2, '0')).join('')
}

function turuDenetle(aktif, id) {
  if (!aktif || aktif.tur.id !== id) throw new KullaniciHatasi('Bu tur artık açık değil.')
}

function bitisiDenetle(tur) {
  if (tur.siradaki === tur.soruIdleri.length) throw new KullaniciHatasi('Bu tur bitmiş.')
}

async function verileriOku({ sorular, kartlar, cevaplar }) {
  const [soruKayitlari, kartKayitlari, cevapKayitlari] = await Promise.all([
    istekSonucu(sorular.getAll()), istekSonucu(kartlar.getAll()), istekSonucu(cevaplar.getAll()),
  ])
  return { sorular: soruKayitlari.map(kayit => kayit.soru), kartlar: kartKayitlari, cevaplar: cevapKayitlari }
}

async function turuTemizle({ turlar, sorular }, cikacaklar = new Set()) {
  const aktif = await istekSonucu(turlar.get(aktifAnahtar))
  if (!aktif) return
  const { tur, ilkYanitlar } = aktif
  const kayitlar = await Promise.all(tur.soruIdleri.map(id => istekSonucu(sorular.get(id))))
  const kalanlar = tur.soruIdleri.filter((id, i) => kayitlar[i] && !kayitlar[i].soru.iptal && !cikacaklar.has(id))
  if (kalanlar.length === tur.soruIdleri.length) return
  if (kalanlar.length === 0) {
    turlar.delete(aktifAnahtar)
    return
  }
  const kalanSet = new Set(kalanlar)
  tur.siradaki = tur.soruIdleri.slice(0, tur.siradaki).filter(id => kalanSet.has(id)).length
  tur.soruIdleri = kalanlar
  tur.sonuclar = Object.fromEntries(Object.entries(tur.sonuclar).filter(([id]) => kalanSet.has(id)))
  for (const id of ilkYanitlar.keys()) {
    if (!kalanSet.has(id)) ilkYanitlar.delete(id)
  }
  turlar.put(aktif, aktifAnahtar)
}

async function paketSorulariniSil(sorular, paketId) {
  const anahtarlar = await istekSonucu(sorular.index('paketId').getAllKeys(paketId))
  for (const id of anahtarlar) sorular.delete(id)
}

// Başka sekmedeki eski bağlantı (blocked) ya da takılan tarayıcı deposu isteği sonsuza dek yanıtsız bırakabilir.
// Bir paketi açık işlemde yerine koyar. Aynı id'li eski paketin yerine geçer; ilerleme soru id'sine bağlı olduğu için kalır.
async function paketiKoy(depolar, { id, ad, kaynak, sorular: yeniSorular }) {
  const { paketler, sorular } = depolar
  const soruSayisi = yeniSorular.length
  const iptalSayisi = yeniSorular.filter(soru => soru.iptal).length
  const eski = await istekSonucu(paketler.get(id))
  const varOlanlar = await Promise.all(yeniSorular.map(soru => istekSonucu(sorular.get(soru.id))))
  const cakisan = varOlanlar.find(kayit => kayit && kayit.paketId !== id)
  if (cakisan) throw new KullaniciHatasi(`Soru id başka bir pakette var: ${cakisan.id}`)

  // Doğru şıkkı değişen soru açık turdan çıkar; verilmiş cevabı kalır.
  const sikkiDegisen = new Set(yeniSorular.filter((soru, i) => varOlanlar[i] && varOlanlar[i].soru.dogru !== soru.dogru).map(soru => soru.id))

  if (eski) await paketSorulariniSil(sorular, id)
  for (const soru of yeniSorular) sorular.put({ id: soru.id, paketId: id, soru })
  paketler.put({ id, ad, kaynak, soruSayisi, iptalSayisi, yuklenme: Date.now() })
  await turuTemizle(depolar, sikkiDegisen)
  return { yeni: !eski, soruSayisi, iptalSayisi }
}

function suresindeAc(acilis) {
  return new Promise((resolve, reject) => {
    const sayac = setTimeout(() => {
      acilis.onsuccess = () => acilis.result.close()
      reject(new KullaniciHatasi('Uygulama başka bir sekmede açık kalmış olabilir. Öteki sekmeleri kapat.'))
    }, ACILIS_SINIRI)
    istekSonucu(acilis).then(resolve, reject).finally(() => clearTimeout(sayac))
  })
}

export async function depoAc(ad = 'tus-calisma') {
  const acilis = indexedDB.open(ad, 1)
  acilis.onupgradeneeded = () => {
    const db = acilis.result
    db.createObjectStore('paketler', { keyPath: 'id' })
    db.createObjectStore('sorular', { keyPath: 'id' }).createIndex('paketId', 'paketId')
    db.createObjectStore('kartlar', { keyPath: 'soruId' })
    db.createObjectStore('cevaplar', { keyPath: 'id' })
    db.createObjectStore('turlar')
    db.createObjectStore('ayarlar')
  }
  const db = await suresindeAc(acilis)
  db.onversionchange = () => db.close()

  async function islem(adlar, kip, calistir) {
    const tx = db.transaction(adlar, kip)
    const bitis = new Promise((resolve, reject) => {
      tx.oncomplete = resolve
      tx.onabort = () => reject(tx.error ?? new Error('Veritabanı işlemi iptal edildi.'))
    })
    bitis.catch(() => {})
    const depolar = Object.fromEntries(adlar.map(ad => [ad, tx.objectStore(ad)]))
    let sonuc
    try {
      sonuc = await calistir(depolar)
    } catch (hata) {
      if (kip === 'readwrite') {
        try { tx.abort() } catch { /* İşlem zaten iptal edilmiş olabilir. */ }
      }
      await bitis.catch(() => {})
      throw hata
    }
    await bitis
    return sonuc
  }

  return {
    async paketler() {
      return islem(['paketler'], 'readonly', ({ paketler }) => istekSonucu(paketler.getAll()))
    },

    async paketYukle(paket) {
      return (await this.paketleriYukle([paket]))[0]
    },

    // Paketlerin hepsi tek işlemde yüklenir: biri reddedilirse hiçbiri yüklenmez.
    async paketleriYukle(paketler) {
      const temizler = paketler.map(paketDogrula)
      return islem(['paketler', 'sorular', 'turlar'], 'readwrite', async depolar => {
        const sonuclar = []
        for (const paket of temizler) sonuclar.push(await paketiKoy(depolar, paket))
        return sonuclar
      })
    },

    async paketSil(id) {
      return islem(['paketler', 'sorular', 'turlar'], 'readwrite', async depolar => {
        await paketSorulariniSil(depolar.sorular, id)
        depolar.paketler.delete(id)
        await turuTemizle(depolar)
      })
    },

    async herSey() {
      return islem(veriDepolari, 'readonly', verileriOku)
    },

    async soru(id) {
      return islem(['sorular'], 'readonly', async ({ sorular }) => {
        const kayit = await istekSonucu(sorular.get(id))
        return kayit?.soru
      })
    },

    async aktifTur() {
      return islem(['turlar'], 'readonly', async ({ turlar }) => {
        const aktif = await istekSonucu(turlar.get(aktifAnahtar))
        return aktif ? turGorunumu(aktif.tur) : null
      })
    },

    async turBaslat({ brans = null, test = null, simdi, rastgele }) {
      return islem([...veriDepolari, 'turlar'], 'readwrite', async depolar => {
        const veri = await verileriOku(depolar)
        const soruIdleri = turSec({ ...veri, brans, test, simdi, rastgele })
        if (soruIdleri.length === 0) return null
        const tur = { id: turKimligi(), baslangic: simdi, brans, test, soruIdleri, siradaki: 0, sonuclar: {} }
        depolar.turlar.put({ tur, ilkYanitlar: new Map() }, aktifAnahtar)
        return turGorunumu(tur)
      })
    },

    async cevapla({ turId, soruId, secim, simdi }) {
      return islem([...veriDepolari, 'turlar'], 'readwrite', async ({ sorular, kartlar, cevaplar, turlar }) => {
        const aktif = await istekSonucu(turlar.get(aktifAnahtar))
        turuDenetle(aktif, turId)
        const { tur, ilkYanitlar } = aktif
        bitisiDenetle(tur)
        const ilk = ilkYanitlar.get(soruId)
        if (ilk) return { ...ilk, tur: turGorunumu(ilk.tur) }
        if (tur.soruIdleri[tur.siradaki] !== soruId) throw new KullaniciHatasi('Bu soru şu anda sırada değil.')
        if (![null, 'A', 'B', 'C', 'D', 'E'].includes(secim)) throw new KullaniciHatasi('Geçersiz cevap seçimi.')

        const [kayit, kart] = await Promise.all([
          istekSonucu(sorular.get(soruId)), istekSonucu(kartlar.get(soruId)),
        ])
        const dogru = kayit.soru.dogru
        const dogruMu = secim === dogru
        const yeniKart = kartGuncelle(kart ?? null, dogruMu, simdi)
        if (yeniKart && yeniKart !== kart) kartlar.put({ ...yeniKart, soruId })
        cevaplar.add({ id: `${turId}:${soruId}`, turId, soruId, secim, dogruMu, tarih: simdi })

        tur.sonuclar = { ...tur.sonuclar, [soruId]: { secim, dogruMu } }
        const sonuc = { dogruMu, dogru, tur: turGorunumu(tur) }
        ilkYanitlar.set(soruId, sonuc)
        turlar.put(aktif, aktifAnahtar)
        return sonuc
      })
    },

    async sonraki(turId, soruId) {
      return islem(['turlar'], 'readwrite', async ({ turlar }) => {
        const aktif = await istekSonucu(turlar.get(aktifAnahtar))
        turuDenetle(aktif, turId)
        const { tur } = aktif
        bitisiDenetle(tur)
        if (tur.soruIdleri[tur.siradaki] !== soruId) throw new KullaniciHatasi('Bu soru şu anda sırada değil.')
        if (!Object.keys(tur.sonuclar).includes(soruId)) {
          throw new KullaniciHatasi('Önce sıradaki soruyu cevapla.')
        }
        tur.siradaki++
        turlar.put(aktif, aktifAnahtar)
        return turGorunumu(tur)
      })
    },

    async turKapat(turId) {
      return islem(['turlar'], 'readwrite', async ({ turlar }) => {
        turuDenetle(await istekSonucu(turlar.get(aktifAnahtar)), turId)
        turlar.delete(aktifAnahtar)
      })
    },

    async ayarOku(ad, varsayilan) {
      return islem(['ayarlar'], 'readonly', async ({ ayarlar }) => {
        const deger = await istekSonucu(ayarlar.get(ad))
        return deger === undefined ? varsayilan : deger
      })
    },

    async ayarYaz(ad, deger) {
      return islem(['ayarlar'], 'readwrite', ({ ayarlar }) => {
        ayarlar.put(deger, ad)
      })
    },

    async yedekAl(simdi) {
      return islem(['cevaplar', 'kartlar', 'ayarlar', 'paketler'], 'readonly', async depolar => {
        const [cevaplar, kartlar, paketler, ...degerler] = await Promise.all([
          istekSonucu(depolar.cevaplar.getAll()), istekSonucu(depolar.kartlar.getAll()),
          istekSonucu(depolar.paketler.getAll()),
          ...YEDEKLENEN_AYARLAR.map(ad => istekSonucu(depolar.ayarlar.get(ad))),
        ])
        const ayarlar = Object.fromEntries(YEDEKLENEN_AYARLAR
          .map((ad, i) => [ad, degerler[i]]).filter(([, deger]) => deger !== undefined))
        return yedekOlustur({ cevaplar, kartlar, ayarlar, paketler, simdi })
      })
    },

    async yedekYukle(yedek) {
      const { cevaplar, kartlar, ayarlar } = yedekDogrula(yedek)
      return islem(['cevaplar', 'kartlar', 'ayarlar', 'turlar'], 'readwrite', async depolar => {
        const kalanlar = await Promise.all(TELEFONDA_KALAN.map(ad => istekSonucu(depolar.ayarlar.get(ad))))
        depolar.cevaplar.clear()
        depolar.kartlar.clear()
        depolar.ayarlar.clear()
        depolar.turlar.delete(aktifAnahtar)
        for (const cevap of cevaplar) depolar.cevaplar.add(cevap)
        for (const kart of kartlar) depolar.kartlar.add(kart)
        for (const [ad, deger] of Object.entries(ayarlar)) depolar.ayarlar.put(deger, ad)
        TELEFONDA_KALAN.forEach((ad, i) => kalanlar[i] !== undefined && depolar.ayarlar.put(kalanlar[i], ad))
      })
    },
  }
}
