// Modüllerden önce ve onlardan bağımsız çalışır. Uygulama açılamazsa bir kez kendini onarır, olmazsa okunur bir ekran gösterir.
// Klasik betik, ES5: eski tarayıcı da okuyabilsin. IndexedDB'ye (ilerleme, paketler) dokunmaz.
(function () {
  'use strict'
  var EKRAN_SINIRI = 10 // saniye; ilk ekran bu sürede gelmeli
  var SESSIZLIK = 7 // saniye; yavaş bağlantıda dosyalar hâlâ iniyorsa son dosyadan sonra bu kadar daha beklenir
  var ONARIM_SINIRI = 30 // saniye
  var IZ = 'tus-onarildi' // onarımın bir kez denendiğini yeni yüklemeye taşır

  var kok = location.href.replace(/[?#].*/, '').replace(/[^\/]*$/, '')
  var betik = document.currentScript ? document.currentScript.src : ''
  var surum = (betik.match(/\/s\/(\w{7})/) || [])[1]
  // replaceChildren Chrome 86 ile geldi; ondan eskisi uygulamanın sözdizimini de okuyamaz.
  var cokEski = !('noModule' in document.createElement('script')) || !('replaceChildren' in document.documentElement)
  var onarilmis = onarildi() // bu yükleme bir onarımın ardından geldi
  var hatalar = []
  var geldi = false // ilk ekran kondu
  var stilYok = false
  var ugrasiyor = cokEski // onarım sürüyor ya da hata ekranı açık

  // Uygulama seçilen temayı uygulayana kadar cihazınki geçerlidir.
  if (matchMedia('(prefers-color-scheme: dark)').matches) document.documentElement.setAttribute('data-koyu', '')

  // app.js kullanır: bitti() ilk ekran konunca, hata() ilk ekran çizilemeyince.
  window.acilis = {
    bitti: function () {
      if (geldi) return
      geldi = true
      // Onarımı yapan sayfa kendi izini silmez: silerse yenilenen sayfa yeniden onarır, döngü olur.
      if (onarilmis) iziSil()
      if (location.search) history.replaceState(history.state, '', location.pathname + location.hash)
    },
    hata: function (hata) { sorun(metni(hata)) },
  }

  // Kurma olayı bir kez ve erken gelir; düğme hazır olana kadar burada bekler.
  window.addEventListener('beforeinstallprompt', function (olay) {
    olay.preventDefault()
    kurmaDegisti(olay)
  })
  window.addEventListener('appinstalled', function () {
    window.kuruldu = true
    kurmaDegisti(null)
  })
  function kurmaDegisti(olay) {
    window.kurmaOlayi = olay
    window.dispatchEvent(new Event('kurma-degisti'))
  }

  if (cokEski) return ekran()

  // Tarayıcının sayfaya eklediği betiklerin hatası yalnız not edilir; uygulama yine de açılabilir.
  window.addEventListener('error', function (olay) {
    var oge = olay.target
    if (oge === window || !oge) {
      var yer = olay.filename ? ' (' + kisalt(olay.filename) + ':' + olay.lineno + ')' : ''
      return sorun(olay.message + yer, !bizim(olay.filename))
    }
    var stil = oge.tagName === 'LINK' && oge.rel === 'stylesheet'
    if (!stil && oge.tagName !== 'SCRIPT') return
    var adres = oge.src || oge.href
    if (stil && bizim(adres)) stilYok = true
    sorun(kisalt(adres) + ' yüklenemedi', !bizim(adres))
  }, true)
  window.addEventListener('unhandledrejection', function (olay) {
    sorun(metni(olay.reason), !bizim(olay.reason && olay.reason.stack))
  })

  var gecen = 0
  var sessiz = 0
  var gelen = 0
  saniyeSay(function () {
    if (geldi || ugrasiyor) return false
    var dosya = performance.getEntriesByType('resource').length
    sessiz = dosya === gelen ? sessiz + 1 : 0
    gelen = dosya
    if (++gecen >= EKRAN_SINIRI && sessiz >= SESSIZLIK) sorun('İlk ekran ' + gecen + ' saniyede gelmedi')
  })

  // is() false döndürene kadar saniyede bir çalışır. Sekme gizliyken ya da telefon uykudayken süre işlemez.
  function saniyeSay(is) {
    var sayac = setInterval(function () { if (!document.hidden && is() === false) clearInterval(sayac) }, 1000)
  }

  function bizim(metin) {
    return String(metin || '').split(kok).slice(1).some(function (parca) { return /^[\w\/-]+\.(js|mjs|css)/.test(parca) })
  }
  function kisalt(adres) { return String(adres).replace(kok, '') }
  function metni(hata) { return String((hata && hata.message) || hata) }

  function sorun(metin, yalnizNot) {
    if (geldi && !stilYok) return
    if (hatalar.length < 4 && hatalar.indexOf(metin) < 0) hatalar.push(metin)
    if (yalnizNot || ugrasiyor) return
    ugrasiyor = true
    yarimStiliBirak()
    onar()
  }

  // Önce yeni sürümün bütün dosyaları ağdan alınır. Biri bile gelmezse, özeti tutmazsa ya da sayfa ile liste
  // ayrı sürümlerdense (yayın sürüyor olabilir) hiçbir şey silinmez.
  function onar() {
    if (onarilmis || navigator.onLine === false || !window.fetch) return ekran()
    var yazi = document.querySelector('.aciliyor')
    if (yazi) yazi.textContent = 'Dosyalar yenileniyor…'
    var klasor
    var kalan = ONARIM_SINIRI
    var bitti = false
    saniyeSay(function () {
      if (!bitti && --kalan <= 0) vazgec(Error('Dosyalar ' + ONARIM_SINIRI + ' saniyede inmedi'))
      return !bitti
    })
    function vazgec(hata) {
      if (bitti) return
      bitti = true
      hatalar.push(metni(hata))
      ekran()
    }
    // Uygulama bu arada açıldıysa onarım gereksizdir; stilsiz açıldıysa sürer.
    function gereksiz() { return bitti || (geldi && !stilYok) }

    indir(location.href.replace(/#.*/, '')).then(function (sayfa) {
      var betik = sayfa.match(/"(s\/\w+\/)?js\/acilis\.js"/)
      if (!betik) throw Error('Ağdan başka bir sayfa geldi')
      klasor = betik[1] || ''
      return indir(kok + 'sw-dosyalar.js')
    }).then(function (liste) {
      if (liste.indexOf('"' + klasor + 'js/acilis.js"') < 0) throw Error('Sayfa ile dosya listesi ayrı sürümlerden')
      var inenler = []
      liste.replace(/"([^"]+)": "(sha256-[^"]+)"/g, function (_, yol, ozet) { inenler.push(indir(kok + yol, ozet)) })
      return Promise.all(inenler)
    }).then(function () {
      if (gereksiz()) return
      var sorgu = iziKoy() ? location.search : '?' + IZ
      // Silme başladıysa geri dönüş yok: uygulama bu arada açılsa da yenilenir ki internetsiz kopya yeniden kurulsun.
      function ac() { yenidenAc(sorgu) }
      return onbellegiSil().then(ac, ac)
    }).catch(vazgec)
  }

  function indir(adres, ozet) {
    return fetch(adres, { cache: 'reload', integrity: ozet || '' }).then(function (yanit) {
      if (!yanit.ok) throw Error(kisalt(adres) + ' alınamadı: ' + yanit.status)
      return yanit.text()
    }, function () { throw Error(kisalt(adres) + ' alınamadı') })
  }

  // Aynı adreste (github.io) başka uygulamalar da olabilir: yalnız bu klasörün kaydı ve önbellekleri silinir.
  function onbellegiSil() {
    var onek = 'tus-calisma:' + encodeURIComponent(kok) + ':'
    return Promise.all([
      navigator.serviceWorker && navigator.serviceWorker.getRegistrations().then(function (kayitlar) {
        return Promise.all(kayitlar.map(function (kayit) { return kayit.scope === kok && kayit.unregister() }))
      }),
      window.caches && caches.keys().then(function (adlar) {
        return Promise.all(adlar.map(function (ad) { return ad.indexOf(onek) === 0 && caches.delete(ad) }))
      }),
    ])
  }

  function adresteIz() { return location.search.indexOf(IZ) > 0 }
  function onarildi() {
    try {
      return adresteIz() || Boolean(sessionStorage.getItem(IZ))
    } catch (hata) {
      return false
    }
  }
  function iziKoy() {
    try {
      sessionStorage.setItem(IZ, '1')
      return true
    } catch (hata) {
      return false
    }
  }
  function iziSil() {
    try { sessionStorage.removeItem(IZ) } catch (hata) { /* depo kapalı: iz adrestedir */ }
  }

  // Yalnız # sonrası değişen adres sayfayı yeniden yüklemez; o yüzden sorgu aynıysa reload.
  function yenidenAc(sorgu) {
    if (location.search === sorgu) location.reload()
    else location.replace(location.pathname + sorgu + location.hash)
  }

  function oge(etiket, metin, sinif) {
    var yeni = document.createElement(etiket)
    yeni.textContent = metin
    if (sinif) yeni.className = sinif
    return yeni
  }

  // İnmesi süren stil dosyası sayfanın çizilmesini durdurur: ekran o gelene kadar bembeyazdır.
  function yarimStiliBirak() {
    Array.prototype.forEach.call(document.querySelectorAll('link[rel=stylesheet]'), function (stil) {
      if (stil.sheet) return
      stilYok = true
      stil.parentNode.removeChild(stil)
    })
  }

  function ekran() {
    var yer = document.getElementById('ekran')
    if (!yer) return setTimeout(ekran, 50) // sayfa henüz okunuyor
    if (geldi) return
    var bilgi = oge('p', hatalar.concat(surum ? 'Sürüm ' + surum : 'Sürümsüz', navigator.userAgent).join(' · '), 'teknik')
    var yeniden = oge('button', 'Yeniden dene', 'asil')
    yeniden.onclick = function () {
      iziSil()
      yenidenAc(adresteIz() ? '' : location.search)
    }
    var kopyala = oge('button', 'Bilgiyi kopyala', 'yazi-dugme')
    kopyala.onclick = function () { kopyalaMetni(bilgi, kopyala) }

    document.documentElement.setAttribute('data-ekran', 'acilamadi')
    while (yer.firstChild) yer.removeChild(yer.firstChild)
    var icerik = cokEski
      ? [oge('h1', 'Bu tarayıcı çok eski'), oge('p', 'Tarayıcını güncelle ya da uygulamayı başka bir tarayıcıda aç.')]
      : [oge('h1', 'Uygulama açılamadı'), oge('p', 'İlerlemen silinmedi.'), yeniden]
    icerik.concat(bilgi, kopyala).forEach(function (parca) { yer.appendChild(parca) })
  }

  function kopyalaMetni(bilgi, dugme) {
    function oldu() { dugme.textContent = 'Kopyalandı' }
    function elle() { // seçili kalır; kopyalanamazsa kullanıcı kendisi kopyalar
      getSelection().selectAllChildren(bilgi)
      if (document.execCommand('copy')) oldu()
    }
    if (navigator.clipboard) navigator.clipboard.writeText(bilgi.textContent).then(oldu, elle)
    else elle()
  }
})()
