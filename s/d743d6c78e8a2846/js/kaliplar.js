// Yazılı kaşe kalıpları. ciz(c, ana, alt, onay): ana satırlar, küçük alt satır; onay: cevap kaşesi ("DOĞRU").
// w ve h kalıp birimidir.
import { altigen, blok, cizgi, cokgen, dikeyYazi, dolgu, elips, kavis, kutu, noktalar, oy, tirtil } from './dizgi.js'

export const KALIPLAR = {
  oval: {
    w: 200, h: 128, ana: ['ANATOMİ'],
    ciz(c, ana, alt) {
      cizgi(c, elips(100, 64, 95.5, 59.5), 6)
      cizgi(c, elips(100, 64, 86, 50.5), 1.8)
      blok(c, ana[0], 100, 66, 138, 33, 850)
      blok(c, alt, 100, 98, 60, 10.5, 750)
      cizgi(c, 'M68,26H132', 2.2)
      noktalar(c, [[22, 64, 3.2], [178, 64, 3.2]])
    },
  },

  altigen: {
    w: 196, h: 168, ana: ['HİSTOLOJİ', 'VE EMBRİYOLOJİ'],
    ciz(c, ana, alt) {
      cizgi(c, cokgen([[51.5, 4], [144.5, 4], [191.5, 84], [144.5, 164], [51.5, 164], [4.5, 84]]), 6)
      dolgu(c, altigen(98, 29, 11.5))
      for (const [x, y] of [[98, 53], [77.5, 41], [118.5, 41]]) cizgi(c, altigen(x, y, 11.5), 2)
      if (ana.length > 1) {
        blok(c, ana[0], 98, 86, 140, 23, 850)
        blok(c, ana[1], 98, 115, 136, 15, 750)
      } else blok(c, ana[0], 98, 96, 140, 38, 850)
      blok(c, alt, 98, 143, 78, 10, 750)
    },
  },

  nabiz: {
    w: 200, h: 108, ana: ['FİZYOLOJİ'],
    ciz(c, ana, alt) {
      dolgu(c, kutu(0, 0, 200, 108, 9))
      oy(c, () => {
        cizgi(c, kutu(6, 6, 188, 96, 5), 1.8)
        blok(c, ana[0], 100, 40, 166, 31, 850)
        cizgi(c, 'M16,79H52l5,-7 5,7h7l5,5 8,-24 9,34 6,-15h8l7,-8 7,8H122', 2.6)
        blok(c, alt, 154, 80, 56, 10.5, 750)
      })
    },
  },

  elmas: {
    w: 200, h: 164, ana: ['BİYOKİMYA'],
    ciz(c, ana, alt) {
      cizgi(c, 'M61,55L100,8.5L139,55M61,109L100,155.5L139,109', 5.5)
      dolgu(c, kutu(1, 55, 198, 54, 4))
      oy(c, () => {
        cizgi(c, 'M8,60.5V103.5M192,60.5V103.5', 1.8)
        blok(c, ana[0], 100, 85.5, 166, 27, 850)
      })
      cizgi(c, altigen(100, 38, 12, Math.PI / 6), 2.6)
      cizgi(c, elips(100, 38, 5.6, 5.6), 2)
      blok(c, alt, 100, 122, 46, 10, 750)
    },
  },

  petri: {
    w: 164, h: 164, ana: ['TIBBİ MİKROBİYOLOJİ'],
    ciz(c, ana, alt, onay) {
      cizgi(c, elips(82, 82, 78.5, 78.5), 6)
      cizgi(c, elips(82, 82, 50, 50), 2)
      if (onay) {
        kavis(c, alt, 82, 82, 63, 13.5, { ara: 1.2 })
        dolgu(c, kutu(11, 58, 142, 46, 3))
        oy(c, () => blok(c, ana[0], 82, 84.5, 120, 25, 850))
        noktalar(c, [[69, 49, 3.6], [83, 45, 5], [96, 50, 2.8], [78, 118, 4.6], [91, 115, 3]])
        return
      }
      kavis(c, ana[0], 82, 82, 63, 14.2, { ara: 1.6 })
      kavis(c, alt, 82, 82, 63, 13, { altta: true, ara: 2 })
      noktalar(c, [[62, 68, 10], [88, 60, 6.5], [106, 78, 11.5], [78, 86, 5], [56, 96, 6], [80, 106, 11], [100, 102, 4.5]])
      oy(c, () => noktalar(c, [[106, 78, 5], [80, 106, 4.5], [62, 68, 4]]))
    },
  },

  lam: {
    w: 200, h: 92, ana: ['TIBBİ', 'PATOLOJİ'],
    ciz(c, ana, alt) {
      cizgi(c, kutu(2.5, 2.5, 195, 87, 5), 5)
      dolgu(c, kutu(0, 0, 50, 92, 5))
      oy(c, () => dikeyYazi(c, alt, 25.5, 46, 68, 12.5))
      if (ana.length > 1) {
        blok(c, ana[0], 83, 30, 46, 12, 750)
        blok(c, ana[1], 123, 57, 126, 27, 850)
        cizgi(c, 'M114,30H186', 1.8)
      } else blok(c, ana[0], 123, 46, 126, 36, 850)
    },
  },

  kapsul: {
    w: 220, h: 82, ana: ['FARMA', 'KOLOJİ'],
    ciz(c, ana, alt, onay) {
      cizgi(c, kutu(3, 3, 214, 76, 38), 6)
      dolgu(c, 'M41,0H107V82H41a41,41 0 0 1 0,-82z')
      if (onay) {
        c.lineCap = 'round'
        oy(c, () => cizgi(c, 'M41,42L55.5,55.5L79,26.5', 8))
        blok(c, ana[0], 157, 36, 82, 25, 850)
        blok(c, alt, 155, 60, 62, 9, 750)
        return
      }
      oy(c, () => {
        blok(c, ana[0], 63, 41, 72, 25, 850)
        blok(c, 'TIBBİ', 66, 19, 30, 8.5, 750)
      })
      blok(c, ana[1], 154, 41, 80, 25, 850)
      blok(c, alt, 152, 63, 28, 8.5, 750)
    },
  },

  sekizgen: {
    w: 158, h: 158, ana: ['DAHİLİYE'],
    ciz(c, ana, alt) {
      cizgi(c, cokgen([[48, 4], [110, 4], [154, 48], [154, 110], [110, 154], [48, 154], [4, 110], [4, 48]]), 6.5)
      cizgi(c, cokgen([[51.5, 12.5], [106.5, 12.5], [145.5, 51.5], [145.5, 106.5],
        [106.5, 145.5], [51.5, 145.5], [12.5, 106.5], [12.5, 51.5]]), 1.8)
      blok(c, ana[0], 79, 79, 122, 46, 850)
      cizgi(c, 'M34,45H124M34,113H124', 2.4)
      blok(c, alt, 79, 128, 54, 10.5, 750)
      dolgu(c, 'M75,20h8v6h6v8h-6v6h-8v-6h-6v-8h6z')
    },
  },

  bilet: {
    w: 204, h: 112, ana: ['KÜÇÜK', 'STAJLAR'],
    ciz(c, ana, alt) {
      cizgi(c, 'M9,3H141a12.5,12.5 0 0 0 24,0H195a6,6 0 0 1 6,6V103a6,6 0 0 1 -6,6H165a12.5,12.5 0 0 0 -24,0H9a6,6 0 0 1 -6,-6V9a6,6 0 0 1 6,-6z', 5.5)
      c.setLineDash([5, 5.5])
      cizgi(c, 'M153,20V94', 2.4)
      c.setLineDash([])
      if (ana.length > 1) {
        blok(c, ana[0], 76, 38, 116, 24, 850)
        blok(c, ana[1], 76, 75, 116, 27, 850)
      } else {
        blok(c, ana[0], 76, 56, 120, 38, 850)
        cizgi(c, 'M18,24H134M18,88H134', 2)
      }
      dikeyYazi(c, alt, 178, 56, alt.length > 6 ? 82 : 46, 11.5)
    },
  },

  tirtil: {
    w: 172, h: 172, ana: ['ÇOCUK', 'SAĞLIĞI VE', 'HASTALIKLARI'],
    ciz(c, ana, alt, onay) {
      dolgu(c, tirtil(86, 86, 76, 16))
      oy(c, () => {
        cizgi(c, elips(86, 86, 67, 67), 2)
        if (ana.length > 1) {
          blok(c, ana[0], 86, 61, 104, 27, 850)
          blok(c, ana[1], 86, 94, 106, 13.5, 750)
          blok(c, ana[2], 86, 116, 104, 13.5, 750)
        } else blok(c, ana[0], 86, 86, 116, 36, 850)
        if (onay) blok(c, alt, 86, 123, 60, 12, 750)
        else blok(c, alt, 86, 137, 34, 9, 750)
      })
    },
  },

  dikis: {
    w: 204, h: 112, ana: ['GENEL', 'CERRAHİ'],
    ciz(c, ana, alt) {
      cizgi(c, kutu(8, 10, 188, 92, 10), 3)
      c.lineCap = 'round'
      for (let x = 26; x <= 178; x += 19) cizgi(c, `M${x - 2.5},3.5L${x + 2.5},16.5M${x - 2.5},95.5L${x + 2.5},108.5`, 3)
      for (let y = 28; y <= 84; y += 18.6) cizgi(c, `M1.8,${y + 2}L14.5,${y - 2}M189.5,${y + 2}L202,${y - 2}`, 3)
      if (ana.length > 1) {
        blok(c, ana[0], 70, 38, 86, 14, 750)
        blok(c, alt, 151, 38, 38, 11, 750)
        blok(c, ana[1], 102, 70, 156, 32, 850)
      } else {
        blok(c, ana[0], 102, 50, 150, 36, 850)
        blok(c, alt, 102, 82, 90, 10, 750)
      }
    },
  },

  kemer: {
    w: 146, h: 172, ana: ['KADIN', 'HASTALIKLARI', 'VE DOĞUM'],
    ciz(c, ana, alt) {
      cizgi(c, 'M3,169V73a70,70 0 0 1 140,0V169z', 6)
      for (const [r, kalinlik] of [[56, 4.5], [45, 2], [34, 2], [23, 2]]) {
        cizgi(c, `M${73 - r},76a${r},${r} 0 0 1 ${2 * r},0`, kalinlik)
      }
      noktalar(c, [[73, 68, 9]])
      cizgi(c, 'M12,84H134', 2.4)
      if (ana.length > 1) {
        blok(c, ana[0], 73, 105, 112, 22, 850)
        blok(c, ana[1], 73, 128, 112, 12.5, 750)
        blok(c, ana[2], 73, 147, 74, 12.5, 750)
      } else {
        blok(c, ana[0], 73, 114, 114, 30, 850)
        blok(c, alt, 73, 147, 90, 10, 750)
      }
    },
  },

  // Tanınmayan branşlar: düz çift çizgili kaşe.
  genel: {
    w: 200, h: 104, ana: [],
    ciz(c, ana, alt) {
      cizgi(c, kutu(3, 3, 194, 98, 12), 6)
      cizgi(c, kutu(11, 11, 178, 82, 7), 1.8)
      if (ana.length > 1) {
        const y = alt ? 34 : 39
        blok(c, ana[0], 100, y, 156, 20, 850)
        blok(c, ana[1], 100, y + 25, 156, 20, 850)
        if (alt) blok(c, alt, 100, 81, 110, 9, 750)
      } else {
        blok(c, ana[0], 100, alt ? 45 : 52, 160, 32, 850)
        if (alt) blok(c, alt, 100, 77, 110, 10.5, 750)
      }
    },
  },
}

// Çizimli branş kaşeleri: biçimleri farklı, adı taşıyan dolu şerit hepsinde ortak. 200 × 200 birim.
// cizim: resmin ortası ve boyu [x, y, boy].
export const CERCEVELER = {
  oval: { cizim: [100, 78, 122], cerceve: c => {
    cizgi(c, elips(100, 100, 80, 96), 6)
  } },
  altigen: { cizim: [100, 78, 118], cerceve: c => {
    cizgi(c, cokgen([[100, 4], [184, 50], [184, 150], [100, 196], [16, 150], [16, 50]]), 6)
  } },
  nabiz: { cizim: [100, 76, 134], cerceve: c => {
    cizgi(c, kutu(12, 6, 176, 188, 14), 6)
    cizgi(c, kutu(20, 14, 160, 172, 8), 1.8)
  } },
  elmas: { cizim: [100, 76, 122], cerceve: c => {
    cizgi(c, 'M20,5H180V118C180,160 146,184 100,196C54,184 20,160 20,118Z', 6)
  } },
  petri: { cizim: [100, 79, 120], cerceve: c => {
    cizgi(c, elips(100, 100, 95, 95), 6)
    cizgi(c, elips(100, 100, 87, 87), 1.8)
  } },
  lam: { cizim: [107, 76, 126], cerceve: c => {
    cizgi(c, kutu(14, 6, 172, 188, 5), 5)
    dolgu(c, kutu(12, 4, 24, 192, 5))
  } },
  kapsul: { cizim: [100, 78, 126], cerceve: c => {
    cizgi(c, kutu(9, 6, 182, 188, 64), 6)
  } },
  sekizgen: { cizim: [100, 77, 122], cerceve: c => {
    cizgi(c, cokgen([[58, 5], [142, 5], [195, 58], [195, 142], [142, 195], [58, 195], [5, 142], [5, 58]]), 6)
    cizgi(c, cokgen([[61, 13], [139, 13], [187, 61], [187, 139], [139, 187], [61, 187], [13, 139], [13, 61]]), 1.8)
  } },
  bilet: { cizim: [100, 77, 140], cerceve: c => {
    cizgi(c, 'M18,6H88a12,12 0 0 0 24,0H182a8,8 0 0 1 8,8V186a8,8 0 0 1 -8,8H112a12,12 0 0 0 -24,0H18a8,8 0 0 1 -8,-8V14a8,8 0 0 1 8,-8z', 6)
  } },
  tirtil: { cizim: [100, 79, 116], cerceve: c => {
    cizgi(c, tirtil(100, 100, 87, 18), 6)
  } },
  dikis: { cizim: [100, 77, 122], cerceve: c => {
    cizgi(c, kutu(15, 11, 170, 178, 12), 3)
    c.lineCap = 'round'
    for (let i = 34; i <= 166; i += 22) cizgi(c, `M${i - 3},4L${i + 3},18M${i - 3},182L${i + 3},196`, 3)
    for (let i = 36; i <= 130; i += 22) cizgi(c, `M8,${i + 3}L22,${i - 3}M178,${i + 3}L192,${i - 3}`, 3)
  } },
  kemer: { cizim: [100, 84, 126], cerceve: c => {
    cizgi(c, 'M16,194V88a84,84 0 0 1 168,0V194z', 6)
  } },
}

export function cizimliKalip(ad, resim, isim) {
  const { cizim: [x, y, boy], cerceve } = CERCEVELER[ad]
  return c => {
    cerceve(c)
    c.drawImage(resim, x - boy / 2, y - boy / 2, boy, boy)
    oy(c, () => c.fillRect(0, 142, 200, 40))
    dolgu(c, kutu(1, 146, 198, 32, 4))
    oy(c, () => blok(c, isim, 100, 162, 178, 18, 850))
  }
}

const DIS_SAYISI = 88

// Kişisel kaşe: çevredeki dişler, öğrenilen sorular paketlerin toplamına yaklaştıkça uzar.
export function kisiselKalip({ ogrenilen, toplam, turSayisi, tarihYazisi }) {
  const dolanDis = toplam ? ogrenilen / toplam * DIS_SAYISI : 0
  return c => {
    for (let i = 0; i < DIS_SAYISI; i++) {
      const pay = Math.max(0, Math.min(1, dolanDis - i))
      c.save()
      c.translate(160, 160)
      c.rotate(i / DIS_SAYISI * 2 * Math.PI)
      if (pay > 0) c.fillRect(-3.9, -157, 7.8, 8 + 13 * pay)
      else c.fillRect(-1.1, -143, 2.2, 7)
      c.restore()
    }
    cizgi(c, elips(160, 160, 130, 130), 5)
    cizgi(c, elips(160, 160, 95, 95), 2)
    kavis(c, `${ogrenilen} SORU ÖĞRENİLDİ`, 160, 160, 112.5, 22, { ara: 2.2, kalinlik: 800 })
    kavis(c, `TOPLAM ${toplam}`, 160, 160, 112.5, 17, { altta: true, ara: 3 })
    noktalar(c, [[53, 203, 4], [267, 203, 4]])
    blok(c, 'Dr.', 160, 113, 150, 59, 900)
    oy(c, () => c.fillRect(20, 151, 280, 46))
    dolgu(c, kutu(24, 155, 272, 38, 4))
    oy(c, () => blok(c, tarihYazisi, 160, 174, 216, 22, 800))
    blok(c, `TUR ${turSayisi}`, 160, 217, 74, 21, 850)
  }
}
