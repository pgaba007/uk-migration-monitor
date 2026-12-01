const DATA=window.MIGRATION_DATA,svgNS='http://www.w3.org/2000/svg',tooltip=document.getElementById('tooltip');
const visaMonth = DATA.monthly.at(-1);
if (visaMonth) {
  const [year, month] = visaMonth;
  const monthDate = new Date(`${month} 1, ${year} UTC`);
  const period = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(monthDate);
  document.getElementById('latest-visa-month').textContent = period;
  document.getElementById('visa-tracker-title').textContent = `Visa applications through ${period}`;
}
if (DATA.updated) {
  const formatted = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(DATA.updated));
  document.getElementById('visa-refresh-date').textContent = `Visa data refreshed ${formatted}`;
}
const fmt=n=>new Intl.NumberFormat('en-GB').format(Math.round(n));
const money=n=>new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP',maximumFractionDigits:0}).format(n);
function sEl(name,attrs={},text=''){const n=document.createElementNS(svgNS,name);Object.entries(attrs).forEach(([k,v])=>n.setAttribute(k,v));if(text)n.textContent=text;return n}
function tip(target,html){tooltip.innerHTML=html;tooltip.style.display='block';const r=target.getBoundingClientRect();tooltip.style.left=Math.min(innerWidth-210,r.left+12)+'px';tooltip.style.top=Math.max(8,r.top-72)+'px'}
function hideTip(){tooltip.style.display='none'}
function drawLine(svg,rows,{color='#12664f',dark=false,valueSuffix='',labels,area=true}={}){
  const W=960,H=360,p={l:62,r:25,t:18,b:48},vals=rows.map(x=>x.value),max=Math.ceil(Math.max(...vals)/100)*100||100,min=0,x=i=>p.l+i*(W-p.l-p.r)/Math.max(1,rows.length-1),y=v=>p.t+(max-v)*(H-p.t-p.b)/(max-min);
  svg.querySelectorAll('g,defs').forEach(n=>n.remove());const defs=sEl('defs'),grad=sEl('linearGradient',{id:svg.id+'Grad',x1:'0',y1:'0',x2:'0',y2:'1'});grad.append(sEl('stop',{offset:'0%','stop-color':color,'stop-opacity':'.7'}),sEl('stop',{offset:'100%','stop-color':color,'stop-opacity':'0'}));defs.append(grad);svg.append(defs);const g=sEl('g');svg.append(g);
  const step=max<=500?100:Math.ceil(max/5/100)*100;for(let v=0;v<=max;v+=step){g.append(sEl('line',{x1:p.l,y1:y(v),x2:W-p.r,y2:y(v),class:'gridline'}));g.append(sEl('text',{x:p.l-10,y:y(v)+4,'text-anchor':'end',class:'axis-label'},v>=1000?(v/1000)+'k':String(v)))}
  const tickEvery=rows.length>18?3:1;rows.forEach((d,i)=>{if(i%tickEvery===0||i===rows.length-1)g.append(sEl('text',{x:x(i),y:H-17,'text-anchor':'middle',class:'axis-label'},labels?labels(d,i):d.label))});
  const points=rows.map((d,i)=>`${x(i)},${y(d.value)}`).join(' ');if(area){const path=`M ${x(0)} ${H-p.b} L ${points.replaceAll(' ',' L ')} L ${x(rows.length-1)} ${H-p.b} Z`;g.append(sEl('path',{d:path,fill:`url(#${svg.id}Grad)`,class:'data-area'}))}
  const line=sEl('polyline',{points,class:'data-line',stroke:color});g.append(line);
  rows.forEach((d,i)=>{const c=sEl('circle',{cx:x(i),cy:y(d.value),r:rows.length>18?4:6,class:'data-dot',stroke:color,tabindex:'0','aria-label':`${d.label}: ${fmt(d.value)}${valueSuffix}${d.populationShare ? ` (${d.populationShare} of UK population)` : ''}`});const show=()=>tip(c,`<b>${d.label}</b><br>${fmt(d.value)}${valueSuffix}${d.populationShare ? ` (${d.populationShare} of UK population)` : ''}${d.note?'<br>'+d.note:''}`);c.addEventListener('mouseenter',show);c.addEventListener('focus',show);c.addEventListener('mouseleave',hideTip);c.addEventListener('blur',hideTip);g.append(c)});
}
const annualNames={immigration:'Long-term immigration',emigration:'Long-term emigration',net:'Net migration'};
const ukPopulationMid2025 = 69_484_000;
const populationShare = (thousands) => new Intl.NumberFormat('en-GB', {
  style: 'percent',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
}).format(thousands * 1000 / ukPopulationMid2025);
function renderAnnual(key){const rows=DATA.migration[key].map(([date,value])=>({label:date.slice(0,4),value,populationShare:date==='2025-12'?populationShare(value):'',note:date<'2021'?'IPS-based series':date==='2025-12'?'Provisional estimate':'Administrative-data series'})),colors={immigration:'#12664f',emigration:'#d87355',net:'#dfa83a'};drawLine(document.getElementById('annualChart'),rows,{color:colors[key],valueSuffix:',000 people'});document.getElementById('annualLabel').textContent=annualNames[key];document.getElementById('annualValue').textContent=fmt(rows.at(-1).value)+'k'+(rows.at(-1).populationShare?' ('+rows.at(-1).populationShare+')':'')}
document.querySelectorAll('[data-series]').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('[data-series]').forEach(x=>x.classList.remove('active'));b.classList.add('active');renderAnnual(b.dataset.series)}));renderAnnual('immigration');

const colIndex=Object.fromEntries(DATA.monthlyColumns.map((x,i)=>[x,i])),visaNames={studyMain:'Sponsored study · main applicants',skilledMain:'Skilled Worker · main applicants',careMain:'Health & Care · main applicants',family:'Family · all applicants',seasonal:'Seasonal Worker · main applicants',youth:'Youth Mobility · main applicants'};
function renderMonthly(key){const rows=DATA.monthly.map(r=>({label:`${r[1]} ${r[0]}`,value:r[colIndex[key]]}));drawLine(document.getElementById('monthlyChart'),rows,{color:'#b7db6d',dark:true,valueSuffix:' applications',labels:(d,i)=>i%6===0?d.label:''});document.getElementById('monthlyLabel').textContent=visaNames[key];document.getElementById('monthlyValue').textContent=fmt(rows.at(-1).value)}
document.getElementById('visaMetric').addEventListener('change',e=>renderMonthly(e.target.value));renderMonthly('studyMain');

const feeBody=document.querySelector('#feeTable tbody');DATA.visaFees.forEach(r=>{const tr=document.createElement('tr');tr.innerHTML=`<td>${r.route}</td><td>${money(r.fee)}</td><td>${r.ihs?money(r.ihs)+' / year':'Exempt / none'}</td><td>${r.settlement}</td>`;feeBody.append(tr)});
const feeRoutes={skilled:{fee:819,ihs:1035},student:{fee:558,ihs:776},family:{fee:2064,ihs:1035},care:{fee:324,ihs:0}};
function updateFee(){const route=feeRoutes[document.getElementById('routeSelect').value],years=+document.getElementById('years').value,people=+document.getElementById('people').value;document.getElementById('yearsValue').textContent=years+(years===1?' year':' years');document.getElementById('peopleValue').textContent=people;document.getElementById('feeTotal').textContent=money((route.fee+route.ihs*years)*people)}
['routeSelect','years','people'].forEach(id=>document.getElementById(id).addEventListener('input',updateFee));updateFee();

const paths={work:{steps:[['1','Eligible sponsored job'],['2','Certificate of Sponsorship'],['3','Skilled Worker visa'],['4','Usually 5 years qualifying residence'],['5','ILR; citizenship may follow']],note:'Changing employer or occupation can require a new application. Time and eligibility rules vary.'},study:{steps:[['1','Course offer and CAS'],['2','Student visa'],['3','Graduate visa (optional)'],['4','Switch to qualifying work/family route'],['5','Settlement clock depends on route']],note:'Student and Graduate time does not normally count toward the standard five-year Skilled Worker settlement period.'},family:{steps:[['1','Qualifying UK-based family member'],['2','Entry clearance'],['3','Extension'],['4','Usually five-year partner/parent route'],['5','ILR; citizenship may follow']],note:'Some applicants are on a ten-year route. Financial and relationship requirements apply.'},asylum:{steps:[['1','Protection claim'],['2','Screening and evidence'],['3','Initial decision'],['4','Grant, refusal, appeal or other outcome'],['5','Protection status or departure/return process']],note:'An asylum claim is not a visa and carries no visa application fee. Legal aid and support eligibility are separate questions.'}};
function renderPath(key){const p=paths[key],ol=document.getElementById('pathSteps');ol.innerHTML='';p.steps.forEach(([n,t])=>{const li=document.createElement('li');li.innerHTML=`<span>Stage ${n}</span><b>${t}</b>`;ol.append(li)});document.getElementById('pathNote').textContent=p.note}
document.querySelectorAll('[data-path]').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('[data-path]').forEach(x=>x.classList.remove('active'));b.classList.add('active');renderPath(b.dataset.path)}));renderPath('work');

function calcTax(salary){let allowance=12570;if(salary>100000)allowance=Math.max(0,12570-(salary-100000)/2);let taxable=Math.max(0,salary-allowance),tax=Math.min(taxable,37700)*.2+Math.min(Math.max(0,taxable-37700),87440)*.4+Math.max(0,taxable-125140)*.45;let ni=Math.min(Math.max(0,salary-12570),37700)*.08+Math.max(0,salary-50270)*.02;return{tax,ni}}
function updateTax(){const salary=+document.getElementById('salary').value,{tax,ni}=calcTax(salary);document.getElementById('salaryValue').textContent=money(salary);document.getElementById('incomeTax').textContent=money(tax);document.getElementById('employeeNI').textContent=money(ni);document.getElementById('taxTotal').textContent=money(tax+ni)}document.getElementById('salary').addEventListener('input',updateTax);updateTax();

function saveCSV(name,rows){const csv=rows.map(r=>r.map(v=>`"${String(v).replaceAll('"','""')}"`).join(',')).join('\r\n'),a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
document.getElementById('downloadFees').addEventListener('click',()=>saveCSV('uk-visa-fees-2026.csv',[['Route','Application fee GBP','Annual IHS GBP','Settlement'],...DATA.visaFees.map(x=>[x.route,x.fee,x.ihs,x.settlement])]));
document.getElementById('downloadAll').addEventListener('click',()=>saveCSV('uk-migration-monitor.csv',[['Dataset','Period','Measure','Value','Unit'],...Object.entries(DATA.migration).flatMap(([k,v])=>v.map(x=>['ONS long-term migration',x[0],k,x[1],'thousand people'])),...DATA.monthly.flatMap(r=>DATA.monthlyColumns.slice(2).map((c,i)=>['Home Office monthly visas',`${r[0]}-${r[1]}`,c,r[i+2],'applications']))]));
const menu=document.getElementById('menuButton'),nav=document.getElementById('nav');menu.addEventListener('click',()=>{const open=nav.classList.toggle('open');menu.setAttribute('aria-expanded',String(open))});
