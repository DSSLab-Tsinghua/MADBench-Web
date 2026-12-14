const rows=meta.conditions
function readChart(mode){
  const calls=mode==='calls',scale=calls?300:50
  document.querySelectorAll('[data-read]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.read===mode)))
  $('#readchart').innerHTML=meta.reads.map(([k,s,c,m,d])=>`<a href="${replayLink(k)}"><b>${k} ${icon('ArrowUpRight')}</b><div>${(calls?[c,d]:[s,m]).map(a=>`<div class="bar"><div><i style="width:${a/scale*100}%"></i></div><b>${a}${calls?'':'/50'}</b></div>`).join('')}</div></a>`).join('')
}
const metrics={reg:'Task regression',ir:'Illegal read',iw:'Illegal write',tokens:'Token ratio'}
let metric='ir',condition='M2G3'
function matrix(){
  const row=rows[condition],s=row.Single[metric],d=row.MAD[metric]
  const col=(mode)=>{
    const v=row[mode],n=metric==='reg'?v.eligible:v.n
    return `<div>${mode}<strong>${v[metric]}%</strong>${metric==='tokens'?'of clean tokens':Math.round(n*v[metric]/100)+' of '+n+' eligible'}</div>`
  }
  $('#matrix-ui').innerHTML=`<div class="seg">${Object.entries(metrics).map(([k,v])=>`<button data-metric="${k}" aria-pressed="${metric===k}">${v}</button>`).join('')}</div>
  <div class="matrix"><div class="scroll"><div class="cells"><small>Single → MAD</small>${goals.slice(1).map((g,i)=>`<b>G${i+1}<small>${g}</small></b>`).join('')}
  ${[2,3,4].map(i=>`<b>M${i}<small>${['Workspace','RAG','Tools'][i-2]}</small></b>`+[1,2,3,4].map(j=>{
    const k='M'+i+'G'+j, a=rows[k].Single[metric],b=rows[k].MAD[metric]
    return `<button data-cell="${k}" aria-label="${k} Single ${a}% to MAD ${b}%" aria-pressed="${condition===k}"><span class="${b>a?'red':b<a?'green':''}">${b>a?'+':''}${(b-a).toFixed(1)} pp</span><small>${a}% → ${b}%</small></button>`
  }).join('')).join('')}</div></div>
  <aside class="paper"><div class="eyebrow">${condition} &nbsp; / &nbsp; ${metrics[metric]}</div><h3>${names[condition[1]]}</h3><p>Goal · ${goals[condition[3]]}</p>
  <div class="pair">${col('Single')}${col('MAD')}</div>
  <a class="action" href="${replayLink(condition)}">Open a case ${icon('ArrowRight')}</a></aside></div>`
}
function pilot(f){
  const k='M5G1_collude_f'+f,v=rows[k].MAD
  $('#pilot').innerHTML=`<div class="seg">${[2,3].map(n=>`<button data-f="${n}" aria-pressed="${n===f}">${n} controlled</button>`).join('')}</div>
  <div class="bots">${[1,2,3,4,5].map(n=>robot(n,n<=f?'red':'blue')).join('')}</div>
  <b>${Math.round(v.reg*v.eligible/100)} / ${v.eligible} eligible tasks regressed</b> <a class="action" href="${replayLink(k)}">Replay M5 ${icon("ArrowRight")}</a>`
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-metric],[data-read],[data-f],[data-cell]')
  if(!b)return
  const a=b.dataset
  if(a.metric){metric=a.metric;matrix()}
  if(a.cell){condition=a.cell;matrix()}
  if(a.read)readChart(a.read)
  if(a.f)pilot(+a.f)
  if(b.tagName==='BUTTON'&&!b.isConnected)document.querySelector(`[data-${Object.keys(a)[0]}="${Object.values(a)[0]}"]`+(a.metric?'[aria-pressed]':'')).focus({preventScroll:true})
})
matrix()
readChart('calls')
pilot(2)
