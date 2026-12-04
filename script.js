const LS_KEY='milkData_v1', SET_KEY='milkSettings_v1';
let data = JSON.parse(localStorage.getItem(LS_KEY)||'{}');
let settings = JSON.parse(localStorage.getItem(SET_KEY)||'{"price":56}');
let viewDate = new Date();
let selectedDate = new Date();

function pad(n){return n.toString().padStart(2,'0')}
function keyOf(d){return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`}
function dmy(d){return `${pad(d.getDate())}/${pad(d.getMonth()+1)}/${d.getFullYear()}`}
function todayKey(){return keyOf(new Date())}
function save(){localStorage.setItem(LS_KEY,JSON.stringify(data))}
function saveSet(){localStorage.setItem(SET_KEY,JSON.stringify(settings))}
function toast(msg){const t=document.getElementById('toast');t.textContent=msg;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),1800)}

function setStatus(key,status){
  const existing = data[key]||{};
  data[key]={status, reason: status==='missed'?(existing.reason||''):''};
  save(); toast(status==='received'?'Milk marked received 🥛':'Marked as not received');
  render();
}
function saveReason(key){
  if(!data[key]) data[key]={status:'missed'};
  data[key].reason=document.getElementById('reasonSel').value;
  save();
}

function changeMonth(delta){
  viewDate.setMonth(viewDate.getMonth()+delta);
  renderCalendar(); renderSummary(); renderHistory();
}

function toggleTheme(){
  const html=document.documentElement;
  const cur=html.getAttribute('data-theme');
  html.setAttribute('data-theme', cur==='dark'?'light':'dark');
  localStorage.setItem('milkTheme', html.getAttribute('data-theme'));
}

function renderToday(){
  const d=new Date();
  document.getElementById('todayDate').textContent=dmy(d)+' (Evening delivery)';
  const rec=data[todayKey()];
  const statusEl=document.getElementById('todayStatus');
  const reasonBox=document.getElementById('reasonBox');
  if(!rec){statusEl.textContent='No entry yet for today.'; reasonBox.style.display='none';}
  else if(rec.status==='received'){statusEl.textContent='✅ Milk received today (1L, ₹'+settings.price+')'; reasonBox.style.display='none';}
  else{statusEl.textContent='❌ Not received today'; reasonBox.style.display='block'; document.getElementById('reasonSel').value=rec.reason||'';}
}

function monthEntries(year,month){
  return Object.keys(data).filter(k=>{
    const [y,m]=k.split('-').map(Number);
    return y===year && m===month+1;
  });
}

function renderCards(){
  const y=viewDate.getFullYear(), m=viewDate.getMonth();
  const keys=monthEntries(y,m);
  let litres=0, received=0, missed=0;
  keys.forEach(k=>{if(data[k].status==='received'){litres+=1;received++;}else missed++;});
  const amount=litres*settings.price;
  const c=document.getElementById('cards');
  c.innerHTML=`
    <div class="card"><div>🥛</div><h2>${litres}L</h2><span>Total Milk Received</span></div>
    <div class="card"><div>💰</div><h2>₹${amount}</h2><span>Total Amount</span></div>
    <div class="card"><div>📅</div><h2>${received}</h2><span>Delivery Days</span></div>
    <div class="card"><div>⚠️</div><h2>${missed}</h2><span>Missed Deliveries</span></div>`;
}

function renderSummary(){
  const y=viewDate.getFullYear(), m=viewDate.getMonth();
  const daysInMonth=new Date(y,m+1,0).getDate();
  const keys=monthEntries(y,m);
  const recorded=keys.length;
  const received=keys.filter(k=>data[k].status==='received').length;
  const remaining=daysInMonth-recorded;
  const avg=(received/daysInMonth).toFixed(2);
  document.getElementById('monthSummary').innerHTML=
    `Calendar days: <b>${daysInMonth}</b> · Recorded: <b>${recorded}</b> · Unrecorded: <b>${remaining}</b> · Avg litres/day: <b>${avg}L</b>`;
}

function renderCalendar(){
  const y=viewDate.getFullYear(), m=viewDate.getMonth();
  document.getElementById('calTitle').textContent=
    viewDate.toLocaleString('default',{month:'long'})+' '+y;
  const grid=document.getElementById('calGrid');
  grid.innerHTML='';
  ['S','M','T','W','T','F','S'].forEach(d=>{
    const el=document.createElement('div'); el.className='dow'; el.textContent=d; grid.appendChild(el);
  });
  const firstDay=new Date(y,m,1).getDay();
  const daysInMonth=new Date(y,m+1,0).getDate();
  for(let i=0;i<firstDay;i++){const e=document.createElement('div');e.className='daycell empty';grid.appendChild(e);}
  const today=new Date();
  for(let day=1;day<=daysInMonth;day++){
    const cellDate=new Date(y,m,day);
    const k=keyOf(cellDate);
    const cell=document.createElement('div');
    cell.className='daycell'+(cellDate.toDateString()===today.toDateString()?' today':'');
    cell.textContent=day;
    const rec=data[k];
    const dot=document.createElement('div');
    dot.className='dot '+(rec? (rec.status==='received'?'g':'r') : 'grey');
    cell.appendChild(dot);
    cell.onclick=()=>openDayModalForEdit(cellDate,k);
    grid.appendChild(cell);
  }
}

function openDayModalForEdit(dateObj,key){
  const rec=data[key];
  const status = rec? (rec.status==='received'?'Received ✅':'Not Received ❌'+(rec.reason?' - '+rec.reason:'')) : 'No entry';
  document.getElementById('modalTitle').textContent=dmy(dateObj);
  document.getElementById('modalText').innerHTML=`Status: <b>${status}</b><br><br>
    <button class="okbtn" style="width:100%;margin-bottom:8px" onclick="quickSet('${key}','received')">Mark Received</button>
    <button class="warnbtn" style="width:100%" onclick="quickSet('${key}','missed')">Mark Not Received</button>`;
  document.getElementById('modalConfirmBtn').style.display='none';
  document.getElementById('modalBg').style.display='flex';
}
function quickSet(key,status){setStatus(key,status); closeModal();}
function closeModal(){document.getElementById('modalBg').style.display='none'; document.getElementById('modalConfirmBtn').style.display='inline-block';}

function renderHistory(){
  const months={};
  Object.keys(data).forEach(k=>{
    const [y,m]=k.split('-');
    const mk=`${y}-${m}`;
    if(!months[mk]) months[mk]={litres:0,received:0,missed:0,y,m};
    if(data[k].status==='received'){months[mk].litres+=1;months[mk].received++;}
    else months[mk].missed++;
  });
  const h=document.getElementById('history');
  const sorted=Object.keys(months).sort().reverse();
  if(sorted.length===0){h.innerHTML='<p class="statusline">No history yet.</p>';return;}
  h.innerHTML=sorted.map(mk=>{
    const d=months[mk];
    const label=new Date(d.y,d.m-1,1).toLocaleString('default',{month:'long',year:'numeric'});
    return `<div class="histrow"><span>${label}</span><span>${d.litres}L · ₹${d.litres*settings.price} · ${d.missed} missed</span></div>`;
  }).join('');
}

function askConfirm(type){
  const titles={day:"Reset Today's Record",month:'Clear Current Month',all:'Reset ALL Data'};
  const texts={
    day:"This will permanently delete today's milk entry. This cannot be undone.",
    month:'This will permanently delete all entries for '+viewDate.toLocaleString('default',{month:'long',year:'numeric'})+'. This cannot be undone.',
    all:'This will permanently delete ALL saved milk records and settings. This cannot be undone.'
  };
  document.getElementById('modalTitle').textContent=titles[type];
  document.getElementById('modalText').textContent=texts[type];
  const btn=document.getElementById('modalConfirmBtn');
  btn.style.display='inline-block';
  btn.onclick=()=>{
    if(type==='day'){delete data[todayKey()]; save(); toast("Today's record reset");}
    if(type==='month'){
      const y=viewDate.getFullYear(), m=viewDate.getMonth();
      monthEntries(y,m).forEach(k=>delete data[k]); save(); toast('Month cleared');
    }
    if(type==='all'){
      if(confirm('Final confirmation: delete EVERYTHING?')){data={}; save(); toast('All data reset');}
    }
    closeModal(); render();
  };
  document.getElementById('modalBg').style.display='flex';
}

function exportCSV(){
  let csv='Date,Status,Reason,Litres,Amount\n';
  Object.keys(data).sort().forEach(k=>{
    const r=data[k];
    const litres=r.status==='received'?1:0;
    csv+=`${k},${r.status},${r.reason||''},${litres},${litres*settings.price}\n`;
  });
  const blob=new Blob([csv],{type:'text/csv'});
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob); a.download='milk-records.csv'; a.click();
}

function saveSettings(){
  const p=parseFloat(document.getElementById('priceInput').value);
  if(p>0){settings.price=p; saveSet(); toast('Settings saved'); render();}
}

function render(){
  document.getElementById('welcome').textContent='Welcome! Track your family milk, the simple way 💚';
  document.getElementById('priceInput').value=settings.price;
  renderToday(); renderCards(); renderCalendar(); renderSummary(); renderHistory();
}

(function init(){
  const th=localStorage.getItem('milkTheme');
  if(th) document.documentElement.setAttribute('data-theme',th);
  render();
})();
