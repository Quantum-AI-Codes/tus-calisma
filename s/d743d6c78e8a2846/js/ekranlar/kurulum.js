import { paketDugmesi, yedekYukleDugmesi } from './dosyalar.js'
import { nesne } from './hareket.js'
import { kurmaDugmesi } from './kurma.js'
import { baslik, el } from './ortak.js'

export async function kurulumEkrani(depo) {
  return {
    ad: 'kurulum',
    renk: 'turuncu',
    icerik: [
      baslik('TUS Çalışma'),
      el('p', { class: 'giris' }, 'Başlamak için telefonundaki soru paketi dosyasını seç; her şey bu telefonda kalır.'),
      el('div', { class: 'sahne' }, el('div', { class: 'duran-kase' }, nesne('kase'))),
      // Kurmak isteğe bağlıdır; yedekten geri yükleme daha geride durur.
      el('div', { class: 'ana-dugmeler alt-alta' },
        kurmaDugmesi(depo, 'ikincil'),
        ...paketDugmesi(depo, 'Soru paketi seç', 'asil')),
      ...yedekYukleDugmesi(depo, 'yazi-dugme'),
    ],
  }
}
