// Mürekkep hesabını ana iş parçacığının dışında yapar; ekran bu sırada takılmaz.
import { resmiMurekkeple } from './murekkep.js'

addEventListener('message', ({ data: { no, veri, en, boy, secenekler } }) => {
  resmiMurekkeple(veri, en, boy, secenekler)
  postMessage({ no, veri }, [veri.buffer])
})
