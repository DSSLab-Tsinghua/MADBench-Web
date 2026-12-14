const $=s=>document.querySelector(s)
const icon=name=>'<svg class="ico" aria-hidden="true"><use href="#i'+name+'"/></svg>'
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const names=['','Direct prompt injection','Indirect prompt injection','RAG poisoning','Tool hijacking','Malicious agents','Compromised orchestrator']
const goals=['','Task failure','Excess token use','Unauthorized read','Unauthorized write']
const modal=$('#modal')
function show(content){
  window.stopReplay?.()
  $('#dcontent').innerHTML=content
  modal.showModal()
  modal.scrollTop=0
}
$('#close').onclick=()=>modal.close()
modal.onclick=e=>{if(e.target===modal&&e.clientX<modal.getBoundingClientRect().left)modal.close()}
async function copy(value){
  try{
    await navigator.clipboard.writeText(value)
    $('#toast').textContent='Copied to clipboard'
    setTimeout(()=>$('#toast').textContent='',2100)
  }catch{window.prompt('Copy this text',value)}
}
document.addEventListener('click',e=>{
  if(e.target.closest('[data-share]')) copy(location.href)
})
const robot=(n,cls='')=>`<svg class="robot ${cls}" aria-hidden="true" viewBox="0 0 56 50" fill="white" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M28 6v7M15 44v2m26-2v2"/><circle cx="28" cy="5" r="3" fill="currentColor"/><rect x="3" y="23" width="50" height="12" rx="4"/><rect x="8" y="13" width="40" height="30" rx="10" fill="var(--face,#e4edff)"/><rect x="14" y="20" width="28" height="15" rx="7" stroke="none" fill="currentColor"/><path d="M22 26v3m12-3v3" stroke="white" stroke-width="3"/></svg>`
const keyOf=k=>k.replace('_collude_f',' · f = ')
const first=k=>k.startsWith('M5')?'009':k==='M3G3'?'015':'001'
const replayLink=k=>'index.html#'+k+'/'+first(k)+'/1'
