// Özet sayfasındaki şıklar: dokununca altında o şıkkın neden doğru olduğu ya da neden cevap olmadığı açılır.
import { sesCal } from '../ses.js'
import { sakin } from './hareket.js'
import { el } from './ortak.js'
import { svg } from './simge.js'
import { sikIcerigi, sikIsaretle } from './soru.js'

export function acilirSiklar(soru, secim) {
  const siklar = el('ul', { class: 'siklar' }, ...Object.entries(soru.siklar).map(([harf, metin]) => {
    const aciklama = soru.aciklama?.[harf]
    const oge = aciklama ? aciklamaliSik(aciklama, harf, metin, harf === soru.dogru) : el('li', { class: 'sik' }, ...sikIcerigi(harf, metin))
    sikIsaretle(aciklama ? oge.firstChild : oge, harf, soru.dogru, secim, 'Doğru cevabın')
    return oge
  }))
  if (!soru.aciklama) return [siklar]
  return [
    el('p', { class: 'kunye' }, 'Şıkka dokun, nedenini oku.'),
    siklar,
    el('p', { class: 'kunye aciklama-notu' }, 'Açıklamaları yapay zekâ yazdı, hata olabilir.'),
  ]
}

function aciklamaliSik({ neden, olsaydi }, harf, metin, dogruMu) {
  const cizgi = svg('svg', { class: `kalem ${dogruMu ? 'yesil' : ''}`, viewBox: '0 0 8 100', preserveAspectRatio: 'none', 'aria-hidden': 'true' },
    svg('path', { d: 'M5,0C2.5,18 6,41 4,63S5.5,88 3.5,100', 'vector-effect': 'non-scaling-stroke' }))
  const yazi = el('div', {},
    el('h3', {}, dogruMu ? 'Neden doğru cevap' : 'Neden cevap değil'), el('p', {}, neden),
    ...(olsaydi && !dogruMu ? [el('h3', {}, 'Hangi durumda cevap olurdu'), el('p', {}, olsaydi)] : []))
  const kutu = el('div', { class: 'sik-notu', 'data-dogru': dogruMu, hidden: true }, cizgi, yazi)
  const dugme = el('button', { type: 'button', class: 'sik', 'data-sik': harf, 'aria-expanded': 'false', onclick: degistir }, ...sikIcerigi(harf, metin))
  return el('li', {}, dugme, kutu)

  function degistir() {
    const ac = kutu.hidden
    kutu.hidden = !ac
    dugme.setAttribute('aria-expanded', String(ac))
    sesCal('sec')
    if (!ac) return
    if (!sakin()) {
      cizgi.animate([{ transform: 'scaleY(0)' }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.45,.1,.3,1)' })
      yazi.animate([{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }], { duration: 200, easing: 'ease-out' })
    }
    gorunurYap()
  }

  // Açılan yazı ekranın ya da alt çubuğun altında kalmasın (yatay ekranda çubuk yapışmaz); sığmıyorsa şıkkın kendisi en üstte dursun.
  function gorunurYap() {
    const sinir = Math.min(window.innerHeight, document.querySelector('.alt-cubuk').getBoundingClientRect().top) - 12
    const tasan = kutu.getBoundingClientRect().bottom - sinir
    if (tasan > 0) window.scrollBy({ top: Math.min(tasan, dugme.getBoundingClientRect().top - 12), behavior: sakin() ? 'auto' : 'smooth' })
  }
}
