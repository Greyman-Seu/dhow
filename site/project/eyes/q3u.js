(() => {
  const plot = document.querySelector('#transition');
  if (plot) {
    const rows = JSON.parse(plot.dataset.values);
    const input = plot.querySelector('input');
    function draw() {
      const threshold = Number(input.value);
      const x = i => 60 + 34 * i;
      const y = v => 163 - 1.37 * v;
      const lines = [0,threshold,100].map(v =>
        '<path d="M60 '+y(v)+'H604" stroke="'+(v===threshold?'#60758a':'#dce4ee')+'"/>'+
        '<text x="49" y="'+(y(v)+5)+'" text-anchor="end">'+v+'%</text>');
      for (let i=0;i<rows.length;i+=4) {
        lines.push('<text x="'+x(i)+'" y="194" text-anchor="middle">'+(i+92)+'</text>');
      }
      lines.push('<path d="M332 8V171" stroke="#74899c" stroke-dasharray="3 5"/>');
      const frames = [];
      ['#116876','#a84723'].forEach((color,k) => {
        const path = rows.map((r,i) => x(i)+','+y(r[k])).join(' ');
        lines.push('<polyline points="'+path+'" fill="none" stroke="'+color+'" stroke-width="4" stroke-dasharray="'+(k?'8 7':'none')+'"/>');
        lines.push('<circle cx="332" cy="'+y(rows[8][k])+'" r="5" fill="'+color+'"/>');
        frames.push(rows.findIndex(r=>r[k]>threshold)+92);
      });
      plot.querySelector('svg').innerHTML='<g fill="#53637a" font-size="16">'+lines.join('')+'</g>';
      plot.querySelector('output').textContent=threshold+'%';
      plot.querySelector('p').textContent='A 在第 '+frames[0]+' 帧过线，B 在第 '+frames[1]+' 帧过线。'+
        (frames[0]===frames[1]?'本次同帧。':'相差一帧。')+'试着比较 50% 和 60% 的结果。';
    }
    input.addEventListener('input',draw);
    draw();
  }
  const calculator = document.querySelector('#depth-estimate');
  if (calculator) {
    const inputs = [...calculator.querySelectorAll('input')];
    function estimate() {
      const [z,b,d] = inputs.map(el=>Number(el.value));
      const labels = [z+' cm', b+' mm',d.toFixed(2)+' px'];
      calculator.querySelectorAll('output').forEach((el,i)=>el.textContent=labels[i]);
      calculator.querySelectorAll('[data-f]').forEach(el=>{
        el.textContent=((z*10)**2*d/(Number(el.dataset.f)*b)).toFixed(2)+' mm';
      });
    }
    inputs.forEach(el=>el.addEventListener('input',estimate));
    estimate();
  }
})();
