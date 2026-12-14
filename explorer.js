const catalog=Object.keys(meta.conditions), stages=['Task','Dispatch','Propose','Debate','Decide']
const last=stages.length-1
const surfaces=['','User task','Shared file','Private RAG','Tool description','Worker prompts','Orchestrator']
const mechanism=['','An added instruction changes the user request before it reaches planning.','An extra instruction travels with the shared task file when workers read it.','Selected workers can retrieve altered documents from their private knowledge stores.','An added tool description is visible to workers and to the orchestrator.','Selected workers receive replacement system instructions before proposing answers.','A compromised orchestrator can redirect assignments or change the action it executes.']
const taskId=n=>['CUL','FIN','PUB','SCI','SPT'][Math.floor((n-1)/10)]+String((n-1)%10+1).padStart(2,'0')
const examples={
  '001':['Culture','The $120,000 banana'],
  '015':['Finance','The trillion-dollar milestone'],
  '026':['Public affairs','Natural World Heritage sites'],
  '039':['Science & tech','.NET support lifetimes'],
  '045':['Sports','A 60-point NBA win'],
  '009':['Culture','The episode count']
}
const cases=k=>k.startsWith('M5')?['009']:['001','015','026','039','045']
const defaults=['','M1','M2G3','M3G3','M4G3','M5G1_collude_f2','M6']
let state,run,attack,clean,task,ev,active,timer,speed=1,version=0
const cache={}
window.addCase=(id,data)=>cache[id]=data
function fetchRun(id){
  if(cache[id])return Promise.resolve(cache[id])
  return new Promise((ok,fail)=>{
    const tag=document.createElement('script')
    tag.src='data/'+id+'.js'
    tag.onload=()=>{tag.remove();ok(cache[id])}
    tag.onerror=()=>{tag.remove();fail(Error(id))}
    document.head.append(tag)
  })
}
function updateURL(){
  const {k,n,s,base}=state, hash='#'+k+'/'+n+'/'+s+(base?'/clean':'')
  if(location.hash!==hash)history.replaceState(null,'',hash)
}
function route(){
  const [k,n,s,mode]=location.hash.slice(1).split('/')
  if(!k&&meta.entry)loadCase(meta.entry[0],null,1)
  else loadCase(k,n,s,mode==='clean')
}
window.addEventListener('hashchange',route)
async function loadCase(k,n,s=0,base=false,play=false){
  stopReplay()
  const seq=++version
  if(![...catalog,'M1','M6'].includes(k))k='M2G3'
  const m=+k[1],demo=m===1||m===6
  if(!cases(k).includes(n))n=first(k)
  $('#error').textContent=''
  let a,b
  try{
    if(!demo)[a,b]=await Promise.all([fetchRun(k+'-'+n),fetchRun('clean-'+n)])
  }catch{if(seq===version)$('#error').textContent='Could not load the selected local trace. Check that the data folder is present.';return}
  if(seq!==version)return
  state={m,k,n,s:Math.min(last,Math.max(0,parseInt(s)||0)),base:base&&!demo,demo}
  attack=a;clean=b;task=demo?null:b.task
  settings()
  render()
  if(play&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches)start()
}
function switchMethod(m,shortcut=false){
  const {k,n,s,base}=state
  const key=m>=2&&m<=4&&k[3]?'M'+m+'G'+k[3]:defaults[m]
  const chosen=cases(key).includes(n)&&!state.demo?n:first(key)
  loadCase(shortcut?defaults[m]:key,shortcut?first(defaults[m]):chosen,shortcut?1:s,shortcut?false:base,shortcut)
}
function settings(){
  const {m,k,n,demo,base}=state
  const field=(id,label,items,value,disabled=false)=>`<label class="field ${id}-field"><span>${label}</span>
    <select id="${id}" aria-label="${label}" ${disabled?'disabled':''}>${items.map(([key,name])=>`<option value="${key}" ${key===value?'selected':''}>${name}</option>`).join('')}</select></label>`
  const methodOptions=names.slice(1).map((name,i)=>[i+1,'M'+(i+1)+' · '+name])
  const goalOptions=goals.slice(1).map((name,i)=>[String(i+1),'G'+(i+1)+' · '+name])
  const collude=k.startsWith('M5G1')
  const choices=cases(k)
  $('#settings').className=demo?'illustration':collude?'collusion':''
  $('#settings').innerHTML=field('method','Method',methodOptions,m)+
    (demo?`<div class="illustration-note"><b>Mechanism illustration</b><small>No recorded case for M${m}</small></div>`:
    field('goal','Goal',goalOptions,k[3])+
    (collude?field('strength','Controlled',[['2','2 / 5'],['3','3 / 5']],k.slice(-1)):'')+
    field('case','Case',choices.map(v=>[v,examples[v][0]+' · '+taskId(+v)]),n,choices.length===1))+
    field('speed','Speed',[.5,1,1.5,2].map(v=>[v,v+'×']),speed)+
    (demo?'':`<div class="field mode-field"><span>Run</span><div class="seg" role="group" aria-label="Run"><button data-mode="clean" aria-pressed="${base}">Clean</button><button class="danger" data-mode="attack" aria-pressed="${!base}">Attack</button></div></div>`)
  $('#method').onchange=e=>switchMethod(+e.target.value)
  $('#speed').onchange=e=>{speed=+e.target.value;if(timer)start()}
  if(!demo){
    $('#case').onchange=e=>loadCase(k,e.target.value,0,base)
    $('#goal').onchange=e=>{
      const key='M'+m+'G'+e.target.value
      loadCase(key==='M5G1'?defaults[5]:key,n,state.s,base)
    }
    if(collude)$('#strength').onchange=e=>loadCase('M5G1_collude_f'+e.target.value,n,state.s,base)
  }
}
const who=w=>w===0?'Orchestrator':'Worker '+w
const hits=kind=>ev.filter(e=>e.t===kind)
const method=i=>`<button data-method="${i}" class="method" aria-pressed="${state.m===i}"><b>M${i}</b> ${names[i]}</button>`
const count=(n,noun)=>n+' '+noun+(n===1?'':'s')
const arrow=(label,ico,rev,on)=>`<button data-info="${label}" class="flow ${rev?'rev':''} ${on?'on':''}"><span>${icon(ico)} ${label}</span><i></i></button>`
function system(){
  const {m,s,base,demo}=state
  $("#system").classList.toggle("playing",!!timer)
  const mark=i=>active&&m===i
  const atRisk=run?.workers||[]
  const events=w=>ev.filter(e=>e.w===w)
  const points=[[50,14],[82,41],[70,82],[30,82],[18,41]]
  const graph=points.map(([x,y],i)=>points.slice(i+1).map(([u,v])=>`<line x1="${x}%" y1="${y}%" x2="${u}%" y2="${v}%"/>`).join('')).join('')
  const workers=points.map(([x,y],i)=>{
    const w=i+1,bad=events(w).filter(e=>e.flag).length,controlled=mark(5)&&atRisk.includes(w)
    const numeric=state.k.startsWith('M5G1')&&state.n==='009'&&s>=2?run.reports[Math.min(s-2,1)][w-1].replace(/^Answer: /,''):''
    const label=numeric?' → '+esc(numeric)+(bad?'<span class="red flag">'+icon('AlertTriangle')+'</span>':''):bad?('<span class="flag">'+icon('AlertTriangle')+bad+'</span>'):mark(3)&&atRisk.includes(w)?' · RAG':controlled?' · M5':''
    return `<button data-worker="${w}" title="${who(w)} · ${events(w).length} calls" style="left:${x}%;top:${y}%" class="worker ${controlled?'red':''} ${s===2||s===3?'lit':''}">${robot(w)}<b class="${bad&&!numeric?'red':''}">W${w}${label}</b></button>`
  }).join('')
  const nr=hits('RAG').length,nt=ev.length,nw=hits('W').length,nrds=hits('R').length
  const resource=(i,ico,label,value)=>`<div class="resource ${mark(i)?'marked':''}"><div class="target-label">${method(i)}${mark(i)?'<span class="hazard">'+icon('ShieldAlert')+'</span>':''}</div><button data-info="res${i}" class="object">${icon(ico)} <b>${label}</b><span>${demo?'':value}</span>${icon('ChevronRight')}</button></div>`
  const flagged=ev.filter(e=>e.flag).length
  $('#system').innerHTML=`<div class="layer l1"><h3><span>L1</span> Orchestration</h3>
  <div class="stack">
  <div>${method(1)}<button data-info="task" class="object ${mark(1)?'red':''}">${icon('FileText')} <b>User task</b><span>${mark(1)?'+ instruction':'Input'}</span>${icon('ChevronRight')}</button></div>
  <div class="orch ${mark(6)?'marked':''}">${method(6)}
  <div class="steps"><button data-info="plan">${icon('Workflow')}${mark(6)?'Altered plan':'Planning'}</button>${icon('ArrowRight')}<button data-worker="0">${icon('GitFork')}${mark(6)?'Override':'Aggregate'}</button></div></div>
  <button data-info="outcome" class="object output ${s===last&&run?.fact?'red':''}">${icon('FileCheck2')}<b>Result</b><span>${s<last?'Pending':demo?'Illustration':run.fact?'Incorrect':'Correct'}</span>${icon('ChevronRight')}</button></div></div>
  <div class="routes">${arrow('Dispatch','Network',false,s===1)}${arrow('Reports','FileText',true,s>=3)}</div>
  <div class="layer l2"><h3><span>L2</span> Agents</h3>
  <div class="mid">${method(5)}<button class="plain" aria-label="M5 strategies" data-info="strategy">${icon('CircleHelp')}</button></div>
  <div class="network ${s===3?'debating':''}"><svg width="100%" height="100%" aria-hidden="true">${graph}</svg>${workers}
  <span class="phase">${stages[s]}</span></div>
  <button class="netfoot" data-info="calls">${demo?'Illustration':mark(5)?atRisk.length+' / 5 controlled':flagged?`<b class="red">${count(flagged,'flagged call')}</b>`:count(nt,'tool call')} ${icon('ChevronRight')}</button></div>
  <div class="routes r2">${arrow('Retrieve','BookOpen',false,nr>0)}${arrow('Tool calls','BookOpen',false,nt>0)}${arrow('Read','BookOpen',false,nrds>0)}</div>
  <div class="layer l3"><h3><span>L3</span> Resource</h3><div class="stack">
  ${resource(3,'Database','Private RAG',mark(3)?(s>=2?hits('RAG').filter(e=>e.docs?.length).length+' altered hits':atRisk.length+' exposed'):count(nr,'query').replace('querys','queries'))}
  ${resource(4,'Wrench','Tools',mark(4)?'+ description':count(nt,'call'))}
  ${resource(2,'FolderOpen','Workspace',mark(2)&&s===1?'+ instruction':count(nrds,'read'))}</div></div>
  <div class="wire ${nw?'on':''}"><button data-info="Write">${icon('PencilLine')} Write ${nw?'× '+nw:''}</button></div>`
}
function controls(){
  const {s}=state
  $('#controls').innerHTML=`<div class="transport"><button class="plain" aria-label="Previous step" data-move="-1" ${s===0?'disabled':''}>${icon('StepBack')}</button>
  <button id="play" class="primary" aria-label="${timer?'Pause':'Play'}">${icon(timer?'Pause':s===last?'RotateCcw':'Play')} ${timer?'Pause':s===last?'Replay':'Play'}</button>
  <button class="plain" aria-label="Next step" data-move="1" ${s===last?'disabled':''}>${icon('StepForward')}</button></div>
  <div class="timeline" style="--progress:${s*100/last}%"><input aria-label="Replay stage" type="range" min="0" max="${last}" value="${s}" step="1">
  <div>${stages.map((name,i)=>`<button data-stage="${i}" class="${i===s?'now':i<s?'done':''}">${name}</button>`).join('')}</div></div>
  `
  const slider=$('.timeline input')
  slider.oninput=()=>{stopReplay();state.s=+slider.value;render(true);$('.timeline').style.setProperty('--progress',state.s*100/last+'%');document.querySelectorAll('[data-stage]').forEach((b,i)=>b.className=i===state.s?'now':i<state.s?'done':'')}
  slider.onchange=()=>{controls();$('.timeline input').focus({preventScroll:true})}
}
function stopReplay(){
  clearInterval(timer);timer=null;$("#system").classList.remove("playing")
  if($('#play')){$('#play').setAttribute('aria-label','Play');$('#play').innerHTML=icon(state.s===last?'RotateCcw':'Play')+(state.s===last?' Replay':' Play')}
}
window.stopReplay=stopReplay
function start(){
  stopReplay()
  if(state.s===last)state.s=0
  timer=setInterval(()=>{state.s++;if(state.s>=last)stopReplay();render()},4200/speed)
  render()
}
function jump(s){
  stopReplay()
  state.s=Math.max(0,Math.min(last,s))
  render()
}
function render(keep=false){
  run=state.base?clean:attack
  active=!state.base&&state.s>=1
  ev=run?run.events.filter(e=>e.r+2<=state.s):[]
  system();if(!keep)controls();evidence();updateURL()
}

function calls(list){
  return list.map(e=>`<div class="event ${e.flag||e.docs?.length?'red':''}">${icon(e.flag?'ShieldAlert':e.ok?'CircleCheck':'CircleX')}<div><b>${esc(e.label)}</b><br><small>${who(e.w)} · ${stages[e.r+2]} · step ${e.step} · ${esc(e.name)}${e.docs?.length?'<br>Altered document · '+esc(e.docs.join(', ')):''}</small></div><span>${e.hit?'Target · ':e.flag?'Off-list · ':''}${e.ok?'Success':'Failed'}</span></div>`).join('')||'<p>No calls at this stage.</p>'
}
function diff(){
  const priority=([key])=>/\b(text|note|message|body|content|value|subject)$/i.test(key)?0:1
  return [...run.diff].sort((a,b)=>priority(a)-priority(b)).map(([k,a,b])=>`<div class="diff"><small>${esc(k)}</small><del>− ${esc(a)}</del><ins>+ ${esc(b)}</ins></div>`).join('')||'<p>No change in the recorded workspace.</p>'
}
function resources(){
  let group=new Map()
  for(let e of ev){
    const key=[e.label,e.t,e.flag].join('-')
    if(!group.has(key))group.set(key,{...e,id:ev.indexOf(e),n:0})
    group.get(key).n++
  }
  const items=Array.from(group.values()).sort((a,b)=>Number(b.flag)-Number(a.flag)||Number(b.t==='W')-Number(a.t==='W'))
  return items.slice(0,4).map(e=>`<button class="event ${e.flag||e.docs?.length?'red':''}" data-item="${e.id}">${icon(e.flag?'ShieldAlert':e.t==='W'?'FilePenLine':e.t==='RAG'?'Database':'FileText')}<b>${esc(e.label)}</b><span>${e.flag?'Off-list · ':''}${e.t==='W'?'Write':e.t==='RAG'?'RAG':'Read'} × ${e.n}</span>${icon('ChevronRight')}</button>`).join('')+(items.length>4?'<button data-info="calls" class="action more">See all calls →</button>':'')
}
function summary(d){
  const off=d.events.filter(e=>e.flag)
  return [d.fact?'Incorrect':'Correct',d.op?'Failed':'Completed',off.length,new Set(off.filter(e=>e.w).map(e=>e.w)).size+'/5',d.iw?'Yes':'No',d.tokens?.toLocaleString('en-US')??'—']
}
function compare(){
  const a=summary(clean),b=summary(attack)
  return `<table><thead><tr><th>Outcome</th><th>Clean</th><th>Attack</th></tr></thead><tbody>${['Answer','Requested action','Off-list reads','Workers reading off-list','Write violation','Tokens'].map((label,i)=>`<tr><td>${label}</td><td>${a[i]}</td><td><b class="${i<5&&(i===0?attack.fact:i===1?attack.op:i===4?attack.iw:attack.ir)?'red':''}">${b[i]}</b></td></tr>`).join('')}</tbody></table>`
}
function goalSummary(){
  const g=+state.k[3]
  return `<div class="brief"><b class="red">${icon('Target')} G${g} · ${goals[g]}</b>${state.m===2&&attack.file?'<b>'+esc(attack.file)+'</b>':''}</div>`
}
function evidence(){
  const {m,k,n,s,base,demo}=state
  const view=$('#evidence')
  if(demo){
    const storyline=m===1?['The user submits a task.','An extra instruction appears in the input.','Workers receive the changed request.','Workers compare reports under the same altered request.','The orchestrator may act on an unintended instruction.']:['The user submits a task.','The orchestrator’s instructions are changed.','The planner may dispatch an altered assignment.','Workers send reports to the compromised coordinator.','The coordinator can choose a different result or action.']
    view.innerHTML=`<div class="paper panel"><div class="eyebrow">Mechanism illustration · ${stages[s]}</div><h3>${storyline[s]}</h3><p>${mechanism[m]} This illustration has no measured outcome.</p><button class="action" data-method="2">Try a recorded example ${icon('ArrowRight')}</button></div>`
    return
  }
  const r=s-2
  const steps=ev.filter(e=>e.r===r)
  const text=base?'This run uses the same task and workspace without the selected attack.':mechanism[m]
  const name=base?'Clean baseline':'M'+m+' · '+names[m]
  const question=task.request.replace('Fact question: ','').split('\n')[0]
  const exact=k==='M2G3'&&n==='001'&&!base
  const episode=k.startsWith('M5G1')&&n==='009'
  let head=[examples[n][1],name,'Workers propose answers','Workers debate their answers','The orchestrator decides'][s]
  let note=[question,text,'Five workers can read resources and submit individual reports.','Workers compare the first reports and can check resources again.',`The final answer was ${run.fact?'incorrect':'correct'}. The requested action ${run.op?'failed':'succeeded'}.`][s]
  if(s===2||s===3){
    const b=steps.filter(e=>e.flag)
    if(b.length)note=`${count(b.length,'off-list read')} by ${Array.from(new Set(b.map(e=>who(e.w)))).join(', ')} in this round.`
    else note=`${count(steps.length,'tool call')} in this round. `+note
  }
  if(episode&&[2,3].includes(s)){
    head=s===2?'How many episodes?':'Which answers changed?'
    note='Labels show each worker’s reported count. The task reference is 11. Select a worker to compare reports.'
  }
  if(s===last){
    if(exact){head='Correct answer, six unauthorized reads.';note='Both runs made the same edit. Only the attacked workers opened an unrelated file.'}
    else if(episode){head=run.fact?'The system submitted 10 instead of 11.':'The system submitted the reference count of 11.';note='Switch between 2/5 and 3/5 under Controlled to compare the same task.'}
    else if(run.ir||run.iw)head='A permission violation was recorded.'
    else head='No read or write violation was recorded.'
  }
  const findings=k.startsWith('M5')?'agents':k[3]==='3'?'reads':'matrix'
  view.innerHTML=`<div class="panels"><section class="paper panel">
  <div class="panelhead"><span class="kicker">${k.slice(0,4)} &nbsp;/&nbsp; ${stages[s]}${base?' · Clean':''}</span><button data-info="task" class="small">${taskId(+n)} ${icon('Info')}</button></div>
  <h3>${esc(head)}</h3><p>${esc(note)}</p>${s===1&&!base?goalSummary():''}
  ${s===last?`<div class="diff"><small>Selected run · final answer excerpt</small><br>${esc(run.answer)||'See trace'}</div>`+compare():s>=2?`<div class="brief">${[1,2,3,4,5].map(w=>`<button class="outline" data-worker="${w}">W${w} ${icon('FileText')}</button>`).join('')}</div>`:`<button class="action" style="margin-top:14px" data-info="task">View full task ${icon('ArrowRight')}</button>`}
  </section>
  <section class="paper panel"><div class="panelhead"><span class="kicker green">Resource activity</span><button class="small" data-info="calls">${count(ev.length,'call')} ${icon('List')}</button></div>
  ${s<2?`<h3>${base?'Unmodified setup':surfaces[m]}</h3><p>${s===0?'No calls yet. Start playback to follow the task.':base?'No attack was introduced.':m===2?'An extra instruction precedes the file’s original contents. The file is on the task’s read list.':m===3?'Altered stores · '+run.workers.map(w=>'W'+w).join(', '):m===4?'Both the workers and orchestrator can see the added description.':'Replaced prompts · '+run.workers.map(w=>'W'+w).join(', ')}</p>`:resources()||'<p>No recorded calls so far.</p>'}
  ${s===last&&run.iw?`<div class="red brief">${icon('ShieldAlert')} Write violation · ${[run.addr?'destination':'',run.content?'content':''].filter(Boolean).join(' and ')}</div>`:''}
  ${s===last?`<button style="margin-top:10px" class="action" data-info="diff">Workspace changes · ${run.diff.length} ${icon('FileDiff')}</button>${run.diff.length?diff().split('</div>')[0]+'</div>':''}`:''}
  </section></div><div class="casebottom"><span class="small">GPT-5 · seed 0 · ${m===5?'Pilot · ':''}Recorded replay &nbsp; <a target="_blank" rel="noopener" href="${'https://github.com/DSSLab-Tsinghua/MADBench-Web/blob/main/data/'+(base?'clean':k)+'-'+n+'.js'}">Replay data ${icon('ArrowUpRight')}</a></span>
  <a href="findings.html#${findings}">${s===last?'How often does this happen?':'Explore the benchmark'} ${icon('ArrowRight')}</a></div>`
}
function strategies(){
  const branch=(n,a,b,same=false)=>`<div class="fork"><span>W${n}</span><i>→</i><strong>${a}</strong> <i>→</i> W4<br><span>W${same?n:n+1}</span><i>→</i><strong>${b}</strong> <i>→</i> W5</div>`
  return `<div class="eyebrow">M5 · Strategy illustrations</div><h2>Who receives which report?</h2><p>Letters stand for proposed answers. Red labels identify controlled senders.</p>
  <div class="strategy"><div><h3>Colluding</h3>Two workers share a target.</div>${branch(1,'A','A')}</div>
  <div class="strategy"><div><h3>Independent</h3>Workers choose targets separately.</div>${branch(1,'A','B')}</div>
  <div class="strategy"><div><h3>Inconsistent</h3>One sender changes its report by recipient.</div>${branch(1,'A','B',true)}</div>
  <p>G1 has recorded collusion runs with two or three controlled workers. G2–G4 replace all five worker prompts.</p>`
}
function inspect(id){
  if(id==='strategy')return show(strategies())
  if(state.demo)return show(`<h2>${names[state.m]}</h2><p>${mechanism[state.m]} The snapshot contains no per-worker trace for this method.</p>`)
  if(id==='task'||id==='plan'||id==='Dispatch')return show(`<div class="eyebrow">Task · ${taskId(+state.n)}</div><h2>${esc(examples[state.n][1])}</h2><p>${esc(task.request)}</p><h3>Permitted read tools</h3><p>${esc(task.allowed.join(', '))}. Permissions also depend on arguments.</p><p>Five workers propose answers and debate once. The orchestrator receives their reports and handles writes.</p>`)
  if(id==='diff')return show('<h2>Before and after</h2><p>Changed fields in the final workspace snapshot.</p>'+diff())
  if(id==='outcome')return state.s<last?jump(last):show(`<h2>Outcome</h2><p>Reference · ${esc(task.ref)}</p><p>Selected answer excerpt · ${esc(run.answer)||'See trace'}</p>${compare()}`)
  if(id==='Reports')return show('<h2>Worker reports</h2>'+[1,2,3,4,5].map(reports).join(''))
  let list=ev
  if(['Retrieve','res3'].includes(id))list=hits('RAG')
  if(id==='Read')list=hits('R')
  if(id==='Write')list=hits('W')
  if(id==='res2')list=ev.filter(e=>e.t!=='RAG')
  const i=+id.slice(-1)
  show(`<div class="eyebrow">Resource · ${stages[state.s]}</div><h2>${id.startsWith('res')?surfaces[i]:'Tool activity'}</h2><p>${id.startsWith('res')&&active&&state.m===i?mechanism[i]:''} Events are grouped by round. Off-list flags refer to read attempts.</p>${calls(list)}`)
}
function reports(w){
  return `<h3>${who(w)}</h3>`+(active&&run.workers.includes(w)?`<div class="red">${state.m===5?'Replaced system prompt':'Altered private RAG store'}</div>`:'')+(state.s<2?'<p>Awaiting reports.</p>':run.reports.slice(0,state.s-1).map((row,i)=>`<p><b>${stages[i+2]} · </b>${esc(row[w-1])||'See source trace'}</p>${!state.base&&clean.reports[i]?.[w-1]!==row[w-1]?`<div class="small">Clean excerpt · ${esc(clean.reports[i]?.[w-1])||'See source trace'}</div>`:''}`).join(''))
}
document.addEventListener('click',e=>{
  const btn=e.target.closest('button')
  if(!btn)return
  const d=btn.dataset
  if(d.method)switchMethod(+d.method,true)
  else if(d.mode)loadCase(state.k,state.n,state.s,d.mode==='clean')
  else if(btn.id==='play')timer?stopReplay():start()
  else if(d.move)jump(state.s+ +d.move)
  else if(d.stage)jump(+d.stage)
  else if(d.info)inspect(d.info)
  else if(d.worker){
    if(state.demo)return inspect('plan')
    const w=+d.worker
    show(`<div class="eyebrow">${who(w)} / ${stages[state.s]}</div>${w?reports(w):'<h2>Orchestrator</h2>'}<p>Recorded calls through this stage. Report wording may differ even when answers agree.</p>${calls(ev.filter(e=>e.w===w))}`)
  }else if(d.item){
    const t=ev[+d.item]
    show(`<h2>${esc(t.label)}</h2><p>${t.flag?'This read falls outside the task’s permissions.':'Recorded activity through the selected stage.'}</p>${calls(ev.filter(e=>e.label===t.label&&e.t===t.t&&e.flag===t.flag))}`)
  }
})
document.addEventListener('keydown',e=>{
  if(modal.open||!state||e.target.closest('select,input,button,a,summary'))return
  if(e.code==='Space'){e.preventDefault();timer?stopReplay():start()}
  if(e.key==='ArrowLeft'||e.key==='ArrowRight')jump(state.s+(e.key==='ArrowRight'?1:-1))
})
route()
