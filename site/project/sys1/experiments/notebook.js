(() => {
  const sidebar = document.querySelector('.side')
  if (matchMedia('(max-width: 760px)').matches) sidebar.open = false
  const links = [...sidebar.querySelectorAll('.toc a')]
  const sections = links.map(a => document.getElementById(a.hash.slice(1)))
  let current = -1
  function mark() {
    const index = sections.findLastIndex(node => node.getBoundingClientRect().top <= 125)
    if (index === current) return
    current = index
    links.forEach((a, i) => a.classList.toggle('active', i === index))
  }
  addEventListener('scroll',mark,{passive:true})
  mark()
  for (const figure of document.querySelectorAll('.viewer')) {
    const buttons = [...figure.querySelectorAll('[data-at]')]
    const panels = [...figure.querySelectorAll('.instant')]
    for (const button of buttons) button.addEventListener('click', () => {
      buttons.forEach(b => b.setAttribute('aria-pressed', String(b === button)))
      panels.forEach((p,i) => { p.hidden = i !== Number(button.dataset.at) })
    })
  }
  const scores = JSON.parse(document.getElementById('scores').textContent)
  const select = document.getElementById('task')
  const result = document.getElementById('bycase')
  function showTask() {
    const labels = ['初态','原生 SPAR','无意义材料','V3 Context']
    const table = document.createElement('table')
    const header = table.createTHead().insertRow()
    labels.forEach(label => {
      const th = document.createElement('th')
      th.textContent = label
      th.scope = 'col'
      header.append(th)
    })
    const body = table.createTBody()
    for (let i=0;i<5;i++) {
      const row = body.insertRow()
      row.insertCell().textContent = '初态 ' + i
      scores[select.value+'_'+i].forEach((n,j) => {
        const cell = row.insertCell()
        cell.dataset.col = labels[j+1]
        cell.className = n > 0 ? 'yes' : 'no'
        cell.textContent = (n > 0 ? '成功' : '失败') + ' · ' + Math.abs(n) + ' 轮'
      })
    }
    result.replaceChildren(table)
  }
  select.value = 'o02'
  select.addEventListener('change',showTask)
  showTask()
})()
