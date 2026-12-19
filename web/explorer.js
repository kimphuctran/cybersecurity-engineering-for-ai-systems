'use strict';
const $=id=>document.getElementById(id);
const groups={
 Learning:['XAI & HCLM','M3 5h6v5H3z M15 14h6v5h-6z M9 7h6v9 M6 10v6h9'],
 Operations:['Industrial systems','M3 20V9l6 3V9l6 3V4h5l1 16z M6 16h2m3 0h2m3 0h2'],
 Assurance:['AI assurance','M12 2l9 4v6q0 6-9 10Q3 18 3 12V6z M8 12l3 3 5-6'],
 Recovery:['Recovery','M4 10a8 8 0 1 1 2 8 M4 4v6h6 M12 7v5l3 2'],
 Design:['Design problems','M4 3h16v18H4z M8 8h8 M8 12h8 M8 16h4']
};
const lessonOrder=['bridge','xai','fidelity','hclm','risk','promotion','federation'];
catalog.sort((a,b)=>(lessonOrder.indexOf(a.id)+1||99)-(lessonOrder.indexOf(b.id)+1||99));
const byGroup=g=>catalog.filter(c=>c.group===g);
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const num=n=>typeof n==='number'?(Math.abs(n)<.000000001?'0':Math.abs(n)<.01?Number(n.toPrecision(3)).toString():n.toLocaleString('en',{maximumFractionDigits:2})):n;
const controlValue=(v,d)=>d[1]===''&&d[2]===0&&d[3]===1&&d[4]===1?(v?'Yes':'No'):v+(d[1]==='%'?'':' ')+d[1];
const seriesColours=['#008678','#456bd0','#d17421'];
const states={pass:['Pass','#6de3c0'],review:['Review','#ffd184'],hold:['Hold','#ffac8d']};
let current,values,baseline,out,caseCache=new Map();
function svgChart(p){
 const W=Math.max(254,Math.floor($('plot').clientWidth)||620),H=W<425?220:210;
 let svg='<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="'+esc(p.title)+'" viewBox="0 0 '+W+' '+H+'" fill="#4a6474" font-size="12">';
 const line=(x,y,u,v,col='#dfE7ec',extra='')=>svg+='<path d="M'+x+' '+y+' L'+u+' '+v+'" stroke="'+col+'" '+extra+'/>';
 const txt=(x,y,str,anchor='start',extra='')=>svg+='<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" '+extra+'>'+esc(str)+'</text>';
 if(p.bars){
   const data=p.bars.map(b=>b[1]),a=Math.min(0,...data),b=Math.max(0,...data),span=b-a||1;
   const left=Math.min(W*.41,Math.max(...p.bars.map(k=>k[0].length))*6.8+14),right=W-68,X=v=>left+(right-left)*(v-a)/span;
   const row=(H-12)/data.length,h=Math.min(22,row*.53);
   $('legend').textContent='';
   p.bars.forEach(([label,v],i)=>{
     const y=6+(i+.5)*row,col=v<0?'#d97143':i===0||current.id==='xai'&&i===1?'#008678':'#5279be';
     txt(0,y+4,label,'start',label.length*6.6>left-6?'font-size="'+Math.min(12,(left-4)*1.8/label.length)+'"':'');
     svg+='<rect x="'+left+'" y="'+(y-h/2)+'" width="'+(right-left)+'" height="'+h+'" rx="4" fill="#eef3f6"/>';
     svg+='<rect x="'+Math.min(X(0),X(v))+'" y="'+(y-h/2)+'" width="'+Math.abs(X(v)-X(0))+'" height="'+h+'" rx="3" fill="'+col+'"/>';
     txt(W-2,y+4,num(v),'end','font-weight="650" fill="#1d3d53"');
   });
   line(X(0),8,X(0),H-8,'#718b99');
 }else{
   $('legend').innerHTML=p.lines.map(([label],i)=>'<span><i style="background:'+seriesColours[i]+'"></i>'+esc(label)+'</span>').join('');
   const data=p.lines.flatMap(s=>s[1]),min=Math.min(...data),max=Math.max(...data),spread=max-min||Math.abs(max)||1;
   const lo=min>=0&&min<spread*.3?0:min-spread*.09,hi=max+spread*.1;
   const ticks=Array.from({length:5},(_,i)=>lo+i*(hi-lo)/4);
   const L=Math.max(36,...ticks.map(n=>String(num(n)).length*7.7+12)),R=W-22,B=H-48,X=i=>L+(R-L)*i/(p.labels.length-1),Y=y=>B-(B-14)*(y-lo)/(hi-lo);
   ticks.forEach(v=>{line(L,Y(v),R,Y(v));txt(L-8,Y(v)+4,num(v),'end')});
   if(min<0&&max>0)line(L,Y(0),R,Y(0),'#92a7b3','stroke-dasharray="4 3"');
   const intervals=Math.min(p.labels.length-1,Math.max(1,Math.floor((R-L)/67)));
   for(let j=0;j<=intervals;j++){
     const i=Math.round(j*(p.labels.length-1)/intervals);
     txt(X(i),B+19,p.labels[i],i===p.labels.length-1?'end':i===0?'start':'middle');
   }
   txt((L+R)/2,H-3,p.x,'middle');
   const cursor={bridge:0,robot:1,triton:0,value:1}[current.id];
   if(cursor!==undefined){
     const x0=Number(p.labels[0]),end=Number(p.labels[p.labels.length-1]);
     const x=L+(R-L)*(values[cursor]-x0)/(end-x0);
     if(x>=L&&x<=R)line(x,10,x,B,'#68899c','stroke-dasharray="3 3"');
   }
   p.lines.forEach(([label,series],i)=>{
     const col=seriesColours[i],d=series.map((v,k)=>(k?'L':'M')+X(k)+' '+Y(v)).join(' ');
     if(i===0)svg+='<path d="'+d+' V'+B+'H'+L+'Z" fill="'+col+'" opacity=".06"/>';
     svg+='<path d="'+d+'" stroke="'+col+'" fill="none" stroke-width="2.8" stroke-linejoin="round" '+(i===2||/limit|threshold|ceiling|target/i.test(label)?'stroke-dasharray="6 4"':'')+'/>';
     series.forEach((v,k)=>{if(series.length<12||k===series.length-1)svg+='<circle cx="'+X(k)+'" cy="'+Y(v)+'" r="3.8" fill="'+col+'" stroke="white" stroke-width="1.4"/>'});
   });
 }
 $('plot').innerHTML=svg+'</svg>';
}
function record(){
 return {case:current.id,section:current.section,inputs:current.controls.map(([name,unit],i)=>({name,value:values[i],unit})),output:out};
}
function render(){
 out=current.run([...values]);
 current.controls.forEach((ctrl,i)=>{
   const el=$('c'+i);$('v'+i).textContent=controlValue(values[i],ctrl);
   el.style.setProperty('--fill',100*(values[i]-ctrl[2])/(ctrl[3]-ctrl[2])+'%');
 });
 $('metrics').innerHTML=out.metrics.map(([name,value,unit])=>'<div><small>'+esc(name)+'</small><span class="num '+(String(num(value)).length>7?'long':'')+'">'+esc(num(value))+' <small>'+esc(unit)+'</small></span></div>').join('');
 $('chartTitle').textContent=out.plot.title;$('unit').textContent=out.plot.unit;
 svgChart(out.plot);
 const [name,col]=states[out.status];$('verdict').style.setProperty('--accent',col);
 $('verdict').innerHTML='<div class="micro">● &nbsp;'+name+'</div><strong>'+esc(out.verdict)+'</strong><p>'+esc(out.reason)+'</p>';
 $('steps').innerHTML=out.steps.map(([head,text,ok])=>'<div class="step"><i class="'+(ok==null?'info':ok?'yes':'no')+'">'+(ok==null?'i':ok?'✓':'×')+'</i><b>'+esc(head)+'</b><span>'+esc(text)+'</span></div>').join('');
 $('formula').textContent=out.formula;$('note').textContent=[out.note,out.details].filter(Boolean).join(' ');
 $('pin').textContent=baseline?'Clear pin':'Pin run';$('delta').hidden=!baseline;
 if(baseline)$('delta').textContent='Pinned → current   ·   '+baseline.output.verdict+' → '+out.verdict+'   |   '+out.metrics.map(([label,v,u],i)=>label+' '+num(baseline.output.metrics[i][1])+' → '+num(v)+' '+u).join('   ·   ');
}
function selectCase(id,reset=false){
 current=catalog.find(c=>c.id===id)||catalog[0];
 const c=current;
 if(reset)caseCache.delete(c.id);
 if(!caseCache.has(c.id))caseCache.set(c.id,{values:c.controls.map(f=>f[5]),baseline:null});
 ({values,baseline}=caseCache.get(c.id));
 $('section').textContent=groups[c.group][0]+'   /   § '+c.section;
 $('title').textContent=c.title;$('context').textContent=c.context;$('exercise').textContent=c.exercise;
 $('counter').textContent=catalog.length+' interactive cases';
 $('groups').innerHTML=Object.entries(groups).map(([g,[name,path]])=>'<button data-id="'+byGroup(g)[0].id+'" aria-current="'+(g===c.group)+'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="'+path+'"/></svg>'+name+'<span>'+byGroup(g).length+'</span></button>').join('');
 $('groupName').textContent='Choose a case';
 $('cases').innerHTML=byGroup(c.group).map((item,i)=>'<button data-id="'+item.id+'" aria-current="'+(item===c)+'"><b>'+String(i+1).padStart(2,'0')+'</b>'+esc(item.short)+'</button>').join('');
 for(const id of ['cases','groups']){
  const bar=$(id),active=bar.querySelector('[aria-current=true]');
  if(bar.scrollWidth>bar.clientWidth)bar.scrollLeft=Math.max(0,active.offsetLeft-bar.offsetLeft-24);
 }
 $('controls').innerHTML=c.controls.map(([title,unit,min,max,step],i)=>{
   const toggle=min===0&&max===1&&step===1&&!unit;
   const reader='<output id="v'+i+'" for="c'+i+'"></output>';
   const input='<input aria-label="'+esc(title)+'" id="c'+i+'" '+(toggle?'type="checkbox" '+(values[i]?'checked':''):'type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+values[i]+'"')+'>';
   return '<label><span class="line"><span>'+esc(title)+'</span>'+(toggle?'<span class="toggle">'+reader+input+'</span>':reader)+'</span>'+(toggle?'':input)+'</label>';
 }).join('');
 c.controls.forEach((_,i)=>$('c'+i).oninput=e=>{const el=e.target;values[i]=el.type==='checkbox'?Number(el.checked):Number(el.value);render()});
 render();
}
document.querySelector('aside').onclick=e=>{
 const b=e.target.closest('button');
 if(b){const id=b.dataset.id;if(location.hash!=='#'+id)location.hash=id;else selectCase(id)}
};
$('reset').onclick=()=>selectCase(current.id,true);
$('pin').onclick=()=>{baseline=baseline?null:record();caseCache.get(current.id).baseline=baseline;render()};
$('export').onclick=()=>{
 const link=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify({book:document.querySelector('.pub strong').textContent,version:1,baseline,current:record()},null,2)],{type:'application/json'}));
 link.href=url;link.download='CyberLab-'+current.id+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1200);
};
window.addEventListener('resize',()=>svgChart(out.plot));
window.addEventListener('hashchange',()=>selectCase(location.hash.slice(1)));
if(location.protocol==='file:' || document.body.hasAttribute('data-offline'))$('python').hidden=true;
selectCase(location.hash.slice(1));
