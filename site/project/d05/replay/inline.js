const replay = document.querySelector('.d05-replay iframe')
window.addEventListener('message', event => {
  if (event.origin !== location.origin || event.source !== replay.contentWindow) return
  const msg = event.data
  if (msg?.kind !== 'd05-replay' || !Number.isFinite(msg.height)) return
  replay.style.height = Math.min(3000, Math.max(500, msg.height + 3)) + 'px'
})
