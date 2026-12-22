(() => {
  const oldIntro = {
    's1-1':'method.html#s2-1', 's1-2':'index.html#s7-1', 's1-3':'index.html#position',
    history:'experiments.html#history',r0:'experiments.html#r0',
    r1:'experiments.html#r1',r2:'experiments.html#r2'
  }
  const nav = [...document.querySelectorAll('.side a.sub')]
  const blocks = nav.map(a => document.getElementById(a.hash.slice(1)))
  function mark() {
    let active = null
    for (const el of blocks) {
      if (el && el.getClientRects().length && el.getBoundingClientRect().top < 120) active = el
    }
    nav.forEach((a,i) => a.classList.toggle('active', !!active && blocks[i] === active))
  }
  function reveal() {
    const id = location.hash.slice(1)
    if (!id) return
    if (document.querySelector('.ch0') && Object.prototype.hasOwnProperty.call(oldIntro,id)) {
      location.replace(oldIntro[id])
      return
    }
    if (document.querySelector('.ch3') && ['split','signals','s3-3','s3-4'].includes(id)) {
      location.replace('datasets.html#' + id)
      return
    }
    let target = document.getElementById(id)
    if (!target) return
    if (target.matches('input[type=radio]')) {
      target.checked = true
      target = target.closest('figure') || target.closest('section')
    }
    for (let el = target; el; el = el.parentElement) {
      if (el.tagName === 'DETAILS') el.open = true
    }
    requestAnimationFrame(() => {
      target.scrollIntoView({block:'start', behavior:'instant'})
      mark()
    })
  }
  window.addEventListener('hashchange',reveal)
  window.addEventListener('scroll',mark,{passive:true})
  window.addEventListener('resize',mark)
  document.addEventListener('toggle',mark,true)
  document.addEventListener('click',event => {
    const a = event.target.closest('a[href]')
    if (a && location.hash && a.href === location.href) reveal()
  })
  mark()
  reveal()

  const bar = document.querySelector('.checkbar')
  if (!bar) return
  const tasks = [...document.querySelectorAll('[data-item]')]
  const status = document.getElementById('count')
  const pending = document.getElementById('pending')
  const progress = document.getElementById('progress')
  const key = 'dhow.d07.tasks.v6'
  function warn() {
    document.getElementById('persist').textContent = '无法访问浏览器存储，进度仅本次有效。'
  }
  function render() {
    const checked = tasks.filter(el => el.checked)
    status.textContent = '已完成 ' + checked.length + ' / ' + tasks.length
    progress.max = tasks.length
    progress.value = checked.length
    tasks.forEach(el => {
      const item = el.closest('li')
      item.hidden = pending.checked && el.checked
      item.classList.toggle('done',el.checked)
    })
    for (const list of document.querySelectorAll('.checklist')) {
      list.classList.toggle('complete',!list.querySelector('li:not([hidden])'))
    }
    return checked.map(el => el.dataset.item)
  }
  try {
    const saved = new Set(JSON.parse(localStorage.getItem(key) || '[]'))
    tasks.forEach(el => {el.checked = saved.has(el.dataset.item)})
  } catch { warn() }
  tasks.forEach(el => el.addEventListener('change',() => {
    const ids = render()
    try { localStorage.setItem(key,JSON.stringify(ids)) } catch { warn() }
  }))
  pending.addEventListener('change',render)
  bar.hidden = false
  render()
})()
