/* Read-only anatomical training distribution. Original schematic, not a medical illustration. */
(function(root){
'use strict';
const labels={chest:'Göğüs',back:'Sırt',shoulder:'Omuz',biceps:'Biceps',triceps:'Triceps',forearm:'Ön kol',legs:'Bacak',core:'Karın',other:'Diğer'};
const ids=Object.keys(labels);
const normalize=v=>String(v??'').trim().toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i');
const aliases={gogus:'chest',chest:'chest',sirt:'back',back:'back',omuz:'shoulder',shoulder:'shoulder',shoulders:'shoulder','on kol':'biceps',biceps:'biceps','arka kol':'triceps',triceps:'triceps',onkol:'forearm',forearm:'forearm',forearms:'forearm',bacak:'legs',leg:'legs',legs:'legs',karin:'core',abs:'core',core:'core'};
const groupFor=e=>{const key=normalize(e?.muscle);return Object.hasOwn(aliases,key)?aliases[key]:'other'};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const number=n=>Math.round(n).toLocaleString('tr-TR');
const weight=(n,unit)=>number(unit==='lb'?n*2.20462262:n);
const exactWeight=(n,unit)=>(unit==='lb'?n*2.20462262:n).toLocaleString('tr-TR',{maximumFractionDigits:2});
const volumeFor=(e,s)=>e.duration?0:Number(s.kg)*Number(s.reps)*(e.factor===2?2:1);
function collect(rows,validSets){
 const groups=Object.fromEntries(ids.map(id=>[id,{id,label:labels[id],sets:0,volume:0,movements:[]}]));
 const byGroup=Object.fromEntries(ids.map(id=>[id,new Map()]));
 for(const [date,d] of rows){
  if(d?.kind!=='workout'||!d.finished)continue;
  for(const e of d.exercises||[]){
   if(!e)continue;
   const valid=validSets(e);if(!valid.length)continue;
   const id=groupFor(e),g=groups[id],factor=e.factor===2?2:1,duration=!!e.duration;
   const key=JSON.stringify([String(e.name||'İsimsiz hareket'),e.type||'external',e.equipment||'',factor,duration]);
   let m=byGroup[id].get(key);
   if(!m){m={name:String(e.name||'İsimsiz hareket'),equipment:String(e.equipment||''),duration,sets:0,volume:0,points:[]};byGroup[id].set(key,m)}
   let point=m.points.find(p=>p.date===date);
   if(!point){point={date,sets:0,weight:0,reps:0,volume:0,logs:[]};m.points.push(point)}
   for(const s of valid){
    const vol=volumeFor(e,s);
    g.sets++;g.volume+=vol;m.sets++;m.volume+=vol;point.sets++;point.volume+=vol;point.logs.push({kg:duration?null:Number(s.kg),reps:Number(s.reps),rir:s.rir==null||s.rir===''?null:Number(s.rir)});
    if(!duration)point.weight=Math.max(point.weight,Number(s.kg));
    point.reps=Math.max(point.reps,Number(s.reps));
   }
  }
 }
 for(const id of ids){groups[id].movements=[...byGroup[id].values()].sort((a,b)=>b.sets-a.sets||a.name.localeCompare(b.name,'tr'));for(const m of groups[id].movements)m.points.sort((a,b)=>a.date.localeCompare(b.date))}
 return {groups,total:ids.reduce((sum,id)=>sum+groups[id].sets,0),max:Math.max(0,...ids.filter(id=>id!=='other').map(id=>groups[id].sets))};
}
function color(count,max){if(!count||!max)return 'var(--mm-neutral)';const level=count/max;return level<=.25?'#d5e5d9':level<=.5?'#a9c7b2':level<=.75?'#779f85':'#47785b'}
/* Symmetrical broad muscle regions; no claim of individual muscle activation. */
const outline='M70 10 C58 10 53 20 54 34 Q55 43 62 48 L62 53 Q43 54 30 65 Q22 76 19 99 L12 140 Q9 152 10 166 L13 180 Q18 184 22 178 L26 161 L35 133 L42 101 L46 128 Q46 145 40 160 Q36 182 42 203 L46 233 L49 257 L46 289 Q45 301 49 310 L61 311 Q65 307 63 297 L64 280 L68 246 L70 213 L72 246 L76 280 L77 297 Q75 307 79 311 L91 310 Q95 301 94 289 L91 257 L94 233 L98 203 Q104 182 100 160 Q94 145 94 128 L98 101 L105 133 L114 161 L118 178 Q122 184 127 180 L130 166 Q131 152 128 140 L121 99 Q118 76 110 65 Q97 54 78 53 L78 48 Q86 43 86 34 C87 20 82 10 70 10Z';
const front={
 shoulder:['M39 64 Q29 67 26 81 L24 94 Q34 91 42 79 L47 65Z'],
 chest:['M47 70 Q57 64 68 72 L68 98 Q56 104 45 95 L43 83Z'],
 biceps:['M25 96 Q34 91 40 83 L37 111 Q34 127 27 133 L20 130Z'],
 forearm:['M19 134 L27 135 L25 151 L19 171 L14 170 L14 152Z'],
 core:['M54 104 Q61 101 68 104 L68 148 Q61 146 56 138 L51 119Z','M44 100 L52 106 L50 139 L45 151 L44 124Z'],
 legs:['M45 154 Q56 160 67 151 L67 199 L62 236 L48 233 L43 204 Q38 184 42 169Z','M49 240 L62 240 L62 271 L58 294 L51 294 L50 275Z']
};
const rear={
 shoulder:['M39 65 Q29 67 26 81 L24 94 Q33 94 41 84 L47 66Z'],
 back:['M64 56 Q55 57 46 63 L42 81 L48 96 L55 115 L58 142 L68 148 L68 61Z','M48 99 L43 112 L48 140 L56 150 L55 124Z'],
 triceps:['M24 95 Q33 95 40 84 L36 112 L28 134 L20 130Z'],
 forearm:['M19 134 L27 135 L25 151 L19 171 L14 170 L14 152Z'],
 legs:['M44 153 Q57 148 68 151 L67 183 Q55 190 43 183 L40 169Z','M43 187 Q54 193 66 185 L63 224 L60 237 L48 234 L43 207Z','M49 241 L62 241 L62 270 L57 294 L50 294 L50 275Z']
};
function figure(side,model,selected){
 const paths=side==='front'?front:rear;
 return '<svg class="mm-figure" viewBox="0 0 140 320" role="group" aria-label="'+(side==='front'?'Ön görünüm':'Arka görünüm')+'"><path class="mm-outline" d="'+outline+'"/>'+Object.entries(paths).map(([id,shapes])=>{
  const g=model.groups[id],fill=color(g.sets,model.max),label=labels[id]+' · '+g.sets+' set';
  const path=shapes.map(d=>'<path d="'+d+'"/>').join('');
  return '<g class="mm-region" data-muscle="'+id+'" role="button" tabindex="0" aria-pressed="'+(selected===id)+'" aria-label="'+esc(label)+'" onclick="selectMuscleMap(\''+id+'\',this)" onkeydown="muscleMapKey(event,\''+id+'\',this)" fill="'+fill+'">'+path+'<g transform="translate(140 0) scale(-1 1)">'+path+'</g></g>';
 }).join('')+'<path class="mm-seam" d="M70 56V149 M54 31 Q70 36 86 31 M60 49 Q70 53 80 49"/></svg>';
}
function chart(m,mode,unit){
 const key=m.duration?'reps':['weight','reps','volume'].includes(mode)?mode:'weight';
 const caption=m.duration?'En uzun set (sn)':key==='weight'?'Maks. '+unit:key==='reps'?'Maks. tekrar':'Hacim ('+unit+')';
 const vals=m.points.map(p=>p[key]);const max=Math.max(1,...vals);
 const display=x=>key==='reps'?number(x):key==='weight'?exactWeight(x,unit):weight(x,unit);
 const xy=vals.map((v,i)=>[34+(vals.length===1?116:i*232/(vals.length-1)),106-v/max*80]);
 return '<div class="mm-chart"><small>'+caption+'</small><svg viewBox="0 0 280 132" role="img" aria-label="'+esc(m.name+' · '+caption)+'"><path d="M34 20V106H270" fill="none" stroke="var(--line)"/><text x="3" y="19">'+display(max)+'</text><text x="5" y="106">0</text><polyline points="'+xy.map(p=>p.join(',')).join(' ')+'" fill="none" stroke="#47785b" stroke-width="2.3"/>'+xy.map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="3.6" fill="#47785b"/>').join('')+'<text x="34" y="125">'+esc(m.points[0].date.slice(5))+'</text><text x="270" y="125" text-anchor="end">'+esc(m.points.at(-1).date.slice(5))+'</text></svg><details><summary>Grafik değerleri</summary>'+m.points.map(p=>'<div class="mm-point"><span>'+esc(p.date)+'</span><b>'+display(p[key])+'</b></div>').join('')+'</details><details><summary>Tamamlanan setler</summary>'+[...m.points].reverse().map(p=>'<div class="mm-set-date"><b>'+esc(p.date)+'</b>'+p.logs.map((s,i)=>'<div class="mm-point"><span>Set '+(i+1)+'</span><b>'+(m.duration?number(s.reps)+' sn':exactWeight(s.kg,unit)+' '+unit+' × '+number(s.reps))+(s.rir===null?'':' · RIR '+number(s.rir))+'</b></div>').join('')+'</div>').join('')+'</details></div>';
}
function render(model,options){
 const {period,selected,exercise,mode,unit,dateLabel}=options;
 const group=model.groups[selected]||model.groups.chest,active=group.id;
 const periods=[['latest','Son antrenman'],['week','Bu hafta'],['month','Bu ay'],['all','Tüm geçmiş']];
 return '<section class="mm-panel" aria-label="Kas anatomisi"><div class="mm-head"><h2>Kas anatomisi</h2><small>'+esc(dateLabel)+'</small></div><div class="mm-period" aria-label="Dönem">'+periods.map(([id,label])=>'<button type="button" data-mm-period="'+id+'" aria-pressed="'+(period===id)+'" onclick="setMuscleMapPeriod(\''+id+'\')">'+label+'</button>').join('')+'</div><div class="mm-total"><strong>'+model.total+' tamamlanan set</strong><small>Birincil kas grubuna göre</small></div><div class="mm-bodies"><div>'+figure('front',model,active)+'<small>Ön</small></div><div>'+figure('back',model,active)+'<small>Arka</small></div></div><div class="mm-legend"><span>0 set</span><i style="background:var(--mm-neutral)"></i><i style="background:#d5e5d9"></i><i style="background:#a9c7b2"></i><i style="background:#779f85"></i><i style="background:#47785b"></i><span>'+model.max+' set (maks.)</span></div><p class="mm-note">Renkler dönem içindeki set dağılımını gösterir; kas gelişimi veya toparlanma yüzdesi değildir.</p><div class="mm-groups" aria-label="Kas grupları">'+ids.filter(id=>id!=='other'||model.groups.other.sets).map(id=>'<button type="button" data-mm-group="'+id+'" aria-pressed="'+(active===id)+'" onclick="selectMuscleMap(\''+id+'\')"><i style="background:'+(id==='other'?'var(--mm-neutral)':color(model.groups[id].sets,model.max))+'"></i><span>'+labels[id]+'</span><b>'+model.groups[id].sets+'</b></button>').join('')+'</div><section class="mm-detail" aria-label="'+esc(group.label)+' detayları"><div class="mm-detail-head"><h3>'+esc(group.label)+'</h3><span>'+group.sets+' set · '+weight(group.volume,unit)+' '+unit+' hacim</span></div>'+(group.movements.length?group.movements.map((m,i)=>'<div class="mm-movement"><button type="button" class="mm-movement-button" data-mm-exercise="'+i+'" aria-expanded="'+(exercise===i)+'" onclick="selectMuscleMapExercise('+i+')"><span><b>'+esc(m.name)+'</b><small>'+esc(m.equipment)+'</small></span><span>'+m.sets+' set · '+weight(m.volume,unit)+' '+unit+' '+(exercise===i?'⌃':'›')+'</span></button>'+(exercise===i?'<div class="mm-movement-detail">'+(m.duration?'':('<div class="mm-period" aria-label="Grafik ölçütü">'+[['weight','Maks. '+unit],['reps','Tekrar'],['volume','Hacim']].map(([id,label])=>'<button type="button" data-mm-mode="'+id+'" aria-pressed="'+(id===mode)+'" onclick="setMuscleMapChart(\''+id+'\')">'+label+'</button>').join('')+'</div>'))+chart(m,mode,unit)+'</div>':'')+'</div>').join(''):'<p class="empty">Bu dönemde bu kas grubu için tamamlanmış set yok.</p>')+'</section><p class="mm-note">Kol: eski “Ön kol” kayıtları Biceps olarak gösterilir. Genel Bacak verisi alt kaslara ayrılmaz; bilinmeyen gruplar Diğer altında kalır.</p></section>';
}
root.GymMuscleMap=Object.freeze({collect,render,groupFor,color,labels});
})(globalThis);
