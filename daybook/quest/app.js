'use strict';
(function(){
var K=Bloom,LIVE=location.hostname.endsWith('github.io')||location.search.indexOf('live')>-1;
var KEY='daybook-quest-v1',PASS='daybook-garmin-pass',START=K.START,RACE=K.RACE,add=K.add,diff=K.diff,date=K.date;
function $(i){return document.getElementById(i)}
/* build elements; text always goes in as text */
function h(tag,props){
  var e=document.createElement(tag);
  Object.keys(props||{}).forEach(function(k){var v=props[k];if(v==null||v===false)return;if(k==='class')e.className=v;else if(k.slice(0,2)==='on')e[k]=v;else e.setAttribute(k,v===true?'':v)});
  for(var i=2;i<arguments.length;i++){var c=arguments[i];if(c!=null&&c!==false)e.append(c)}
  return e;
}
function svg(s){var d=document.createElement('div');d.innerHTML=s;return d.firstChild} /* only ever given the fixed drawings in this file and flower.js */
function plural(n,w){return n+' '+w+(n===1?'':'s')}
function fmt(k,o){return date(k).toLocaleDateString('en-GB',o||{day:'numeric',month:'short'})}
/* in a preview (not the live site) ?day=2027-01-10 shows Bloom on another day */
var fake=!LIVE&&(location.search.match(/day=(\d{4}-\d\d-\d\d)/)||[])[1];
function now(){return fake||K.iso(new Date())}

/* ---------- what is stored ---------- */
var raw=null,broken=false;
try{var text=localStorage.getItem(KEY);if(text)raw=JSON.parse(text)}catch(e){broken=true}
if(broken){try{localStorage.setItem(KEY+'-unreadable',localStorage.getItem(KEY))}catch(e){}}
var S=K.tidy(raw),C=K.Core(S),P={};
if(!LIVE&&!S.seeded){S.manual.push({id:'seed',date:START,type:'run',km:5.1,min:37});S.seeded=1}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S));return true}catch(e){toast("That didn't save. This device is out of room for Bloom.");return false}}

/* photos sit in IndexedDB, which has far more room than localStorage */
var db=null;
function openDb(){return new Promise(function(ok,no){if(!window.indexedDB)return no(new Error('no db'));var q=indexedDB.open('bloom',1);q.onupgradeneeded=function(){q.result.createObjectStore('photos')};q.onsuccess=function(){ok(q.result)};q.onerror=function(){no(q.error)}})}
function tx(mode,work){return new Promise(function(ok,no){var t=db.transaction('photos',mode);work(t.objectStore('photos'));t.oncomplete=function(){ok()};t.onerror=t.onabort=function(){no(t.error)}})}
async function loadPhotos(){
  var old=S.photos;Object.assign(P,old);
  try{
    db=await openDb();
    await tx('readonly',function(st){st.openCursor().onsuccess=function(e){var c=e.target.result;if(c){P[c.key]=c.value;c.continue()}}});
    if(Object.keys(old).length){await tx('readwrite',function(st){Object.keys(old).forEach(function(k){if(typeof old[k]==='string')st.put(old[k],k)})});Object.assign(P,old);S.photos={};save()}
  }catch(e){db=null}
}
async function putPhoto(k,url){
  if(db)await tx('readwrite',function(st){if(url)st.put(url,k);else st.delete(k)});
  else{var had=S.photos[k];if(url)S.photos[k]=url;else delete S.photos[k];if(!save()){if(had)S.photos[k]=had;else delete S.photos[k];throw new Error('full')}}
  if(url)P[k]=url;else delete P[k];
}
function addPhoto(key,file){
  var img=new Image(),url=URL.createObjectURL(file);
  img.onload=function(){
    var s=Math.min(1,(db?1280:600)/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*s);c.height=Math.round(img.height*s);c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(url);
    putPhoto(key,c.toDataURL('image/jpeg',.82)).then(function(){keep();render();redrawDay();toast('Photo added to your film roll.')},function(){toast('No room left to keep that photo on this device.')})};
  img.onerror=function(){URL.revokeObjectURL(url);toast("That file didn't open as a photo. Try a JPG or PNG.")};img.src=url;
}
function keep(){if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(function(){})}

/* ---------- small things ---------- */
var undoFn=null,toastT;
function toast(msg,undo){$('toastText').textContent=msg;undoFn=undo||null;$('toastUndo').hidden=!undo;var t=$('toast'),open=document.querySelector('dialog[open]');(open||document.body).append(t);t.hidden=false;clearTimeout(toastT);toastT=setTimeout(function(){t.hidden=true},undo?8000:4500)}
$('toastUndo').onclick=function(){$('toast').hidden=true;if(undoFn)undoFn();undoFn=null};
function face(n){
  var o=[.12,.35,.6,.82,1][n-1],c=['#6F6A73','#8D5A6B','#B0563F','#C97A24','#B3063F'][n-1],s='<svg viewBox="-20 -20 40 40" aria-hidden="true"><path d="M0 4V19" stroke="#4C5A2E" stroke-width="2" fill="none" stroke-linecap="round"/>';
  for(var i=0;i<6;i++){var a=[-90,90,-54,54,-18,18][i]*o,w=3+2.5*o;s+='<path d="M0 0C-'+w+' -5 -'+w+' -12 0 -17C'+w+' -12 '+w+' -5 0 0Z" transform="translate(0 5) rotate('+a.toFixed(0)+')" fill="'+c+'" stroke="#F6EFE2" stroke-width=".8"/>'}
  return svg(s+'</svg>');
}
function bud(){return svg('<svg viewBox="0 0 40 60" aria-hidden="true"><path d="M20 58V30M20 30C11 26 12 12 20 3C28 12 29 26 20 30M20 30C18 22 18 12 20 3M20 46C13 45 9 41 7 35M20 50C27 49 31 45 33 39"/></svg>')}
function typeName(t){return{run:'Run',strength:'Gym',walk:'Walk',other:'Other'}[t]}
function entText(a){return typeName(a.type)+(a.km?' · '+K.round1(a.km)+' km':'')+(a.min?' · '+a.min+' min':'')}
function paceOf(a){return a.type==='run'&&a.km&&a.min?K.clock(a.min*60/a.km)+' /km':''}
function aim(el,k){var t=C.target(k);el.hidden=!t;el.replaceChildren();if(t)el.append(h('b',{},t.text),h('span',{class:'mute'},'per km · '+t.time))}
function title(p){return K.NAMES[p.t]+(p.km&&p.t!=='X'?' · '+p.km+' km':'')}
function download(name,blob){var a=h('a',{href:URL.createObjectURL(blob),download:name});document.body.append(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(a.href)},30000)}
function changed(pop){save();render(pop);redrawDay()}

/* feeling + note for a day, saved as you type */
function pageEditor(k){
  var box=h('div'),n=S.notes[k]||{text:'',feel:0},row=h('div',{class:'feels',role:'group','aria-label':'How did it feel?'});
  function put(){if(n.text.trim()||n.feel)S.notes[k]=n;else delete S.notes[k];save()}
  K.FEELS.forEach(function(f,i){row.append(h('button',{type:'button','aria-pressed':String(n.feel===i+1),onclick:function(){n.feel=n.feel===i+1?0:i+1;put();[].forEach.call(row.children,function(b,j){b.setAttribute('aria-pressed',String(n.feel===j+1))})}},face(i+1),f))});
  var ta=h('textarea',{rows:3,maxlength:4000,'aria-label':'Notes for '+fmt(k),placeholder:'How was it? What do you want to remember?'});ta.value=n.text;
  ta.oninput=function(){n.text=ta.value;put()};
  box.append(row,ta);return box;
}

/* ---------- the lily ---------- */
var B=null,peek=null,peekBloom=null;
function show3d(open,light,kind,label,butterfly){
  if(B===null){try{B=make3d($('view'))||false}catch(e){B=false}$('lilyHint').hidden=!B}
  if(B){var hr=new Date().getHours();B.set(open,light,kind,label,hr<9&&hr>=5?'dawn':hr>=19||hr<5?'night':'gold',butterfly)}
  else $('view').replaceChildren(svg(bloomArt(open,light,label,kind)));
}
function still(w,label){if(B){var i=h('img',{alt:label});B.picture(i,w.open,w.kind);return i}return svg(bloomArt(w.open,'gold',label,w.kind))}

/* ---------- today ---------- */
var pageDay=null;
function renderToday(pop){
  var today=now(),before=today<START,sim=C.simulate(today),e=peek===null?sim.e:peek,p=C.plan(today),want=K.need(p.t),done=C.done(today),any=C.entries(today).length;
  var light=e<=0?'dusk':e<40?'fade':e<65?'soft':'gold',w=C.weekOf(today);
  if(peekBloom!==null){w.hit=Math.min(peekBloom,w.planned);w.open=w.planned?w.hit/w.planned:0}
  if(pop){var sc=$('scene');sc.classList.remove('pop');void sc.offsetWidth;sc.classList.add('pop')}
  show3d(w.open,light,w.kind,w.name+' lily, '+w.hit+' of '+w.planned+' sessions done this week',sim.streak>=3);
  $('lilyName').textContent=w.name;
  $('say').textContent=before?'the first bud is waiting.':p.t==='X'&&!done?'today is the day it was growing for.':w.open>=1?'full bloom. you did the whole week.':light==='dusk'?'it misses the sun. one session brings it back.':done?'it opened a little more.':light==='fade'?'the light is slipping.':p.off?'it will wait for you.':!want&&p.t==='R'?'resting is part of growing.':w.hit?'keep going, it is opening.':'a new bud. a new week.';
  $('en').textContent=e+' / 100';$('enbar').style.width=e+'%';
  $('petals').textContent=w.hit+' of '+w.planned+' this week';
  $('streak').textContent=sim.streak?plural(sim.streak,'day')+' in a row':'one session starts a streak';
  $('todayLbl').textContent=fmt(today,{weekday:'long',day:'numeric',month:'long'});
  $('quest').textContent=title(p);
  $('qnote').textContent=p.off?'You turned this one into rest. Nothing is lost.':K.NOTES[p.t];
  aim($('aim'),today);
  var f=$('feed');f.hidden=before||!want;f.textContent=done?'Done ✓':p.t==='X'?'I ran it':'I did it';f.disabled=done;
  $('change').hidden=before||p.t==='X'||p.t==='F'||done;$('other').textContent=want?'Log something else':any?'Log something else':'Log a session';
  var tm=add(today,1),tp=C.plan(tm);$('tomorrow').textContent='Tomorrow: '+title(tp);
  /* a planned session that got away this week and still fits somewhere */
  var lost=null;for(var i=6;i>0&&!lost;i--){var d=add(today,-i);if(d>=w.from&&C.swaps(d,today).length)lost=d}
  $('nudge').hidden=!lost;if(lost){$('nudgeText').textContent=fmt(lost,{weekday:'long'})+"'s "+K.NAMES[C.plan(lost).t].toLowerCase()+' got away. There is still room for it this week.';$('nudgeGo').onclick=function(){openDay(lost)}}
  var row=$('week');row.textContent='';
  for(i=0;i<7;i++)(function(k){var q=C.plan(k),n=K.need(q.t),ok=C.done(k)||q.t==='F'&&C.entries(k).length>0,miss=k<today&&n&&!ok&&k>=START;
    var icon=ok?'✓':q.t==='R'?'☾':q.t==='F'?'·':q.t==='X'?'42':K.isRun(q.t)?String(Math.round(q.km)):'gym';
    row.append(h('button',{class:'d'+(ok?' done':'')+(k===today?' now':'')+(miss?' miss':''),'aria-label':fmt(k,{weekday:'long',day:'numeric',month:'long'})+', '+title(q)+(ok?', done':miss?', missed':''),onclick:function(){openDay(k)}},'MTWTFSS'[i],h('b',{},icon)))})(add(w.from,i));
  $('km').textContent=w.free?w.km+' km':w.km+' of '+w.kmPlanned+' km';
  if(pageDay!==today){pageDay=today;$('page').replaceChildren(pageEditor(today))}
  var all=C.sessions(today),film=$('film');film.textContent='';$('count').textContent=all.length+(all.length===1?' memory':' memories');
  if(!all.length)film.append(h('p',{class:'empty'},'your first session makes your first memory'));
  all.slice().reverse().forEach(function(x){
    var cap=(x.km?x.km+' km':typeName(x.type).toLowerCase())+' · '+fmt(x.date);
    film.append(h('button',{class:'fr',onclick:function(){openDay(x.date)}},P[x.k]?h('img',{src:P[x.k],alt:'Your photo'}):still(C.weekOf(x.date),'Your lilies that day'),h('span',{},cap)))});
}

/* ---------- garden ---------- */
function letter(w){
  if(w.state==='next')return'Opens '+fmt(w.from,{weekday:'long',day:'numeric',month:'long'})+'.';
  var fs=[];for(var i=0;i<7;i++){var n=S.notes[add(w.from,i)];if(n&&n.feel)fs.push(n.feel)}
  var s=w.hit+' of '+w.planned+' sessions';if(w.km)s+=', '+w.km+' km'+(w.longest?', the longest '+w.longest+' km':'');s+='.';
  if(fs.length)s+=' It mostly felt '+K.FEELS[Math.round(fs.reduce(function(a,b){return a+b},0)/fs.length)-1].toLowerCase()+'.';
  return s;
}
function pageItem(k){var n=S.notes[k];return h('button',{class:'pg',onclick:function(){closeAll();openDay(k)}},h('small',{},fmt(k,{weekday:'short',day:'numeric',month:'short'})+(n.feel?' · '+K.FEELS[n.feel-1]:'')),h('span',{},n.text))}
function pagesIn(a,b){return Object.keys(S.notes).filter(function(k){return k>=a&&k<=b&&(S.notes[k].text.trim()||S.notes[k].feel)}).sort().reverse()}
function renderGarden(){
  var today=now(),bed=$('bed');bed.textContent='';
  C.weeks(today).forEach(function(w){
    var next=w.state==='next',label=w.name+', '+w.hit+' of '+w.planned;
    bed.append(h('button',{class:'spec'+(w.state==='now'?' now':''),onclick:function(){if(next)go('plan');else openWeek(w)}},next?h('div',{class:'seed'},bud()):still(w,label),h('b',{},w.name),h('small',{},fmt(w.from)+' to '+fmt(w.to)),h('small',{},next?(w.kmPlanned?w.kmPlanned+' km to come':'still a bulb'):w.hit+' of '+w.planned+(w.km?' · '+w.km+' km':'')+(w.state==='now'?' so far':''))))});
  var ul=$('finds');ul.textContent='';
  C.finds(today).forEach(function(f){ul.append(h('li',{class:f.got?'':'no'},face(f.got?5:1),h('div',{},h('b',{},f.name),h('small',{},f.how)),h('small',{},f.got?'found ✓':K.round1(f.have)+' / '+f.goal)))});
  var pg=$('pages'),ks=pagesIn('0','9');pg.textContent='';
  if(!ks.length)pg.append(h('p',{class:'mute'},"Nothing written yet. Today's page is on the Today screen."));
  ks.forEach(function(k){pg.append(pageItem(k))});
}
var weekNow=null;
function openWeek(w){
  weekNow=w;var src=B?B.snap(w.open,w.kind,960,1200):'data:image/svg+xml,'+encodeURIComponent(bloomArt(w.open,'gold','',w.kind).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="720" height="900" '));
  $('wImg').src=src;$('wImg').alt=w.name+' lily, '+w.hit+' of '+w.planned+' sessions';
  $('wDate').textContent=fmt(w.from)+' to '+fmt(w.to);$('wTitle').textContent=w.name;$('wText').textContent=letter(w);
  $('wPages').replaceChildren.apply($('wPages'),pagesIn(w.from,w.to).map(pageItem));show($('weekBox'));
}
/* a postcard of the week: sessions and distance only, never your notes */
async function postcard(){
  var w=weekNow,img=$('wImg');if(document.fonts)await Promise.all(['500 80px "Cormorant Garamond"','500 50px Caveat'].map(function(f){return document.fonts.load(f)}));
  if(img.decode)await img.decode();
  var c=h('canvas',{width:1080,height:1500}),x=c.getContext('2d');
  x.fillStyle='#F6EFE2';x.fillRect(0,0,1080,1500);
  var iw=img.naturalWidth,ih=img.naturalHeight,s=Math.min(iw/980,ih/1160);x.drawImage(img,(iw-980*s)/2,(ih-1160*s)/2,980*s,1160*s,50,50,980,1160);
  x.fillStyle='#2A2118';x.textBaseline='alphabetic';x.font='500 84px "Cormorant Garamond",Georgia,serif';x.fillText(w.name,56,1312);
  x.font='500 50px Caveat,cursive';x.fillText(w.hit+' of '+w.planned+' sessions'+(w.km?', '+w.km+' km':''),58,1384);
  x.fillStyle='#685A4D';x.fillText(fmt(w.from)+' to '+fmt(w.to),58,1446);
  x.textAlign='right';var left=diff(now(),RACE);if(left>0&&w.state==='now')x.fillText(plural(left,'day')+' to Red Hill',1024,1446);
  var blob=await new Promise(function(ok){c.toBlob(ok,'image/jpeg',.92)}),name='bloom-'+w.from+'.jpg',file=new File([blob],name,{type:'image/jpeg'});
  if(navigator.canShare&&navigator.canShare({files:[file]})){try{await navigator.share({files:[file]});return}catch(e){if(e.name==='AbortError')return}}
  download(name,blob);toast('Postcard saved.');
}
$('wShare').onclick=function(){postcard().catch(function(){toast("The postcard didn't work this time.")})};

/* ---------- plan ---------- */
var PACE_ROWS=[['e','Easy run'],['q','Steady block'],['L','Long run']];
function fillPaces(){
  $('paceRows').replaceChildren.apply($('paceRows'),PACE_ROWS.map(function(x){var a=S.paces[x[0]];
    function box(i,w){return h('input',{id:'pc-'+x[0]+i,value:K.clock(a[i]),maxlength:5,autocomplete:'off','aria-label':x[1]+', '+w+' pace'})}
    return h('div',{class:'paceRow'},h('span',{},x[1]),box(0,'fastest'),h('span',{class:'mute'},'to'),box(1,'slowest'))}));
}
$('paceBox').ontoggle=function(){if(this.open){$('paceMsg').textContent='';fillPaces()}};
function setPaces(next,msg){var old=S.paces;S.paces=next;save();fillPaces();render();toast(msg,function(){S.paces=old;save();fillPaces();render()})}
$('paceForm').onsubmit=function(e){
  e.preventDefault();var next={},bad=null;
  PACE_ROWS.forEach(function(x){next[x[0]]=[0,1].map(function(i){var el=$('pc-'+x[0]+i),s=K.parsePace(el.value);if(!s&&!bad)bad=el;return s}).sort(function(a,b){return a-b})});
  if(bad){$('paceMsg').textContent='Write each pace like 7:30, between 3:00 and 15:00.';bad.focus();return}
  $('paceMsg').textContent='';setPaces(next,'Paces saved.');
};
$('paceReset').onclick=function(){$('paceMsg').textContent='';setPaces(JSON.parse(JSON.stringify(K.PACES)),'Back to the original paces.')};
function renderPlan(){
  var today=now(),ws=C.weeks(today),t=C.totals(today),tiles=$('tiles');tiles.textContent='';
  [[t.km,'km run'],[t.longest||'–','longest run, km'],[t.gym,'gym sessions'],[t.pace?K.clock(t.pace):'–','average pace, /km']].forEach(function(x){tiles.append(h('div',{},h('b',{},String(x[0])),h('span',{},x[1])))});
  var max=Math.max.apply(0,ws.map(function(w){return Math.max(w.kmPlanned,w.km)}).concat(10)),ch=$('chart');ch.textContent='';
  function read(w){$('readout').textContent='Week '+(w.w+1)+', from '+fmt(w.from)+': '+(w.kmPlanned?w.kmPlanned+' km planned'+(w.w===5?' with the race':''):'no plan')+(w.state==='next'?'':', '+w.km+' km run')}
  ws.forEach(function(w){var r=function(){read(w)};
    ch.append(h('button',{class:'bar'+(w.state==='now'?' now':''),'aria-label':'Week '+(w.w+1)+': '+w.kmPlanned+' km planned, '+w.km+' km run',onclick:r,onfocus:r,onpointerenter:r},h('i',{style:'height:'+(w.kmPlanned/max*100).toFixed(1)+'%'}),h('i',{style:'height:'+(w.km/max*100).toFixed(1)+'%'}),h('em',{},String(w.w+1))));if(w.state==='now')read(w)});
  if(today<START)read(ws[0]);
  var box=$('weeks');box.textContent='';
  ws.forEach(function(w){
    var s=h('section',{class:'paper wk'+(w.state==='now'?' now':'')},h('div',{class:'row between',style:'margin-bottom:8px'},h('h3',{},'Week '+(w.w+1)),h('span',{class:'mute'},w.free?w.km+' km':w.state==='next'?w.kmPlanned+' km':w.km+' of '+w.kmPlanned+' km')));
    for(var i=0;i<7;i++)(function(k){var p=C.plan(k),n=K.need(p.t),ok=C.done(k),es=C.entries(k),st=ok||es.length?'✓':p.off?'let go':p.moved?'moved':k<today&&n?'missed':'';
      if(es.length&&k<=today){var km=es.reduce(function(a,b){return a+(b.type==='run'?b.km:0)},0);if(km)st=K.round1(km)+' km ✓'}
      s.append(h('button',{class:'day'+(ok||es.length?' done':'')+(k===today?' now':''),onclick:function(){openDay(k)}},h('span',{},fmt(k,{weekday:'short',day:'numeric'})),h('span',{},title(p),C.target(k)?h('small',{},C.target(k).line):null),h('span',{class:'st'},st,k<=today&&C.ran(k)?h('small',{},K.clock(C.ran(k))+' /km'):null)))})(add(w.from,i));
    box.append(s)});
}
$('ics').onclick=function(){if(now()>RACE){toast('The plan is finished. Nothing left to add.');return}download('bloom-plan.ics',new Blob([C.ics(now())],{type:'text/calendar'}));toast('Open the file to add it. If you move a day later, export it again.')};

/* ---------- race ---------- */
function renderRace(){
  var r=S.race,today=now(),left=diff(today,RACE),sp=K.splits(r.pace,r.ease),st=r.start.split(':'),base=st[0]*3600+st[1]*60;
  function at(sec){var m=Math.round((base+sec)/60)%1440;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')}
  $('raceHead').textContent=left>0?plural(left,'day')+' to go':left===0?'today. you are ready.':C.done(RACE)?'you ran it.':'30 January 2027';
  $('pace').value=r.pace;$('paceOut').textContent=K.clock(r.pace);$('pace').setAttribute('aria-valuetext',K.clock(r.pace)+' per kilometre');
  $('finish').textContent=K.clock(sp.finish);$('finishAt').textContent=at(sp.finish);
  if(document.activeElement!==$('start'))$('start').value=r.start;if(document.activeElement!==$('fuel'))$('fuel').value=r.fuel;$('ease').checked=r.ease;
  var t=C.totals(today);
  $('paceNote').textContent=(r.ease?'First 10 km at '+K.clock(sp.first)+', then '+K.clock(sp.rest)+'. ':'')+(t.pace?'Your runs on this plan average '+K.clock(t.pace)+' /km. ':'')+(r.pace===S.paces.q[0]&&r.pace===S.paces.q[1]?K.clock(r.pace)+' is the pace in your steady runs. ':'')+'Check the start time in your race pack.';
  $('splits').replaceChildren.apply($('splits'),sp.rows.map(function(x){return h('tr',{class:x.km===K.RACE_KM?'end':''},h('td',{},x.km===21.1?'21.1 half':String(x.km)),h('td',{},K.clock(x.t)),h('td',{},at(x.t)))}));
  var f=[];for(var m=r.fuel;m*60<sp.finish-600;m+=r.fuel)f.push(Math.round(sp.kmAt(m*60)));
  $('fuelNote').textContent=f.length?'Fuel near km '+f.join(', ')+'.':'';
  if(document.activeElement!==$('letter'))$('letter').value=r.letter;
  $('kit').replaceChildren.apply($('kit'),r.kit.map(function(x,i){return h('label',{class:'check'+(x.d?' on':'')},h('input',{type:'checkbox',checked:x.d,onchange:function(){x.d=this.checked;this.parentNode.classList.toggle('on',x.d);save()}}),h('span',{},x.t),h('button',{type:'button',class:'link','aria-label':'Remove '+x.t,onclick:function(e){e.preventDefault();r.kit.splice(i,1);save();renderRace();toast('Removed.',function(){r.kit.splice(i,0,x);save();renderRace()})}},'Remove'))}));
}
$('pace').oninput=function(){S.race.pace=+this.value;save();renderRace()};
$('start').onchange=function(){if(this.value){S.race.start=this.value.slice(0,5);save();renderRace()}};
$('fuel').onchange=function(){var v=Math.max(15,Math.min(90,+this.value||40));this.value=S.race.fuel=v;save();renderRace()};
$('ease').onchange=function(){S.race.ease=this.checked;save();renderRace()};
$('letter').oninput=function(){S.race.letter=this.value;save()};
$('kitForm').onsubmit=function(e){e.preventDefault();var v=$('kitNew').value.trim();if(!v)return;S.race.kit.push({t:v,d:false});$('kitNew').value='';save();renderRace()};

/* ---------- one day ---------- */
var dayK=null;
function show(d){if(!d.open)d.showModal();d.scrollTop=0}
function closeAll(){document.querySelectorAll('dialog[open]').forEach(function(d){d.close()})}
document.querySelectorAll('dialog').forEach(function(d){d.addEventListener('click',function(e){if(e.target===d||e.target.closest('[data-close]'))d.close()});d.addEventListener('close',function(){document.body.append($('toast'))})});
function openDay(k){dayK=k;drawDay();show($('day'))}
function redrawDay(){if($('day').open)drawDay()}
$('day').addEventListener('close',function(){pageDay=null;render()});
$('dPrev').onclick=function(){openDay(add(dayK,-1))};$('dNext').onclick=function(){openDay(add(dayK,1))};
function log(type,km,min,k){
  var x={id:Date.now().toString(36)+Math.random().toString(36).slice(2,5),date:k,type:type,km:km||0,min:min||0};
  S.manual.push(x);peek=peekBloom=null;keep();changed(true);if(B)B.burst(14);if(navigator.vibrate)navigator.vibrate(20);
  toast(entText(x)+' logged.',function(){S.manual=S.manual.filter(function(a){return a.id!==x.id});changed()});
}
function drawDay(){
  var k=dayK,today=now(),p=C.plan(k),want=K.need(p.t),done=C.done(k),body=$('dBody'),open=k<=today;body.textContent='';
  $('dPrev').disabled=k<=START;$('dDate').textContent=(k===today?'Today · ':'')+fmt(k,{weekday:'long',day:'numeric',month:'long'});
  $('dTitle').textContent=title(p);$('dNote').textContent=p.off?'You turned this one into rest.':p.moved?'Moved here from another day. '+K.NOTES[p.t]:K.NOTES[p.t];
  aim($('dAim'),k);
  var es=C.entries(k),seen={};
  es.forEach(function(a){
    var key=k+a.type,first=!seen[key];seen[key]=1;
    var inp=h('input',{type:'file',accept:'image/*','aria-label':(P[key]?'Change':'Add')+' photo for '+entText(a),onchange:function(){if(inp.files[0])addPhoto(key,inp.files[0])}});
    body.append(h('div',{class:'ent'},first?h('label',{class:'photoBtn'},'add photo',P[key]?h('img',{src:P[key],alt:'Your photo'}):null,inp):h('span'),h('div',{},entText(a),h('br'),h('span',{class:'mute'},[paceOf(a),a.g?'from Garmin':''].filter(Boolean).join(' · '))),
      h('div',{},P[key]&&first?h('button',{class:'link',onclick:function(){var old=P[key];putPhoto(key,null).then(function(){changed();toast('Photo removed.',function(){putPhoto(key,old).then(function(){changed()})})})}},'Remove photo'):null,
      a.g?null:h('button',{class:'link',onclick:function(){S.manual=S.manual.filter(function(x){return x!==a});changed();toast('Session removed.',function(){S.manual.push(a);changed()})}},'Remove'))))});
  if(open&&k>=START){
    if(want&&!done)body.append(h('button',{class:'main',onclick:function(){log(want,K.isRun(p.t)?p.km:0,0,k)}},p.t==='X'?'I ran it':'I did it, as planned'));
    var km=h('input',{type:'number',min:0,max:200,step:'0.1',inputmode:'decimal',placeholder:'km','aria-label':'Distance in km'}),mn=h('input',{type:'number',min:0,max:1440,step:1,inputmode:'numeric',placeholder:'minutes','aria-label':'Minutes'});
    var row=h('div',{class:'row'});['run','strength','walk','other'].forEach(function(t){row.append(h('button',{onclick:function(){if(t==='run'&&!(+km.value>0)){km.focus();toast('How far did you run? Add the km first.');return}log(t,t==='run'||t==='walk'?Math.min(200,Math.max(0,+km.value)):0,Math.min(1440,Math.max(0,Math.round(+mn.value))),k)}},typeName(t)))});
    body.append(h('div',{class:'sub'},h('p',{class:'lbl'},'Log a session'),h('div',{class:'row nowrap'},km,mn),row));
    body.append(h('div',{class:'sub'},h('p',{class:'lbl'},'The page'),pageEditor(k)));
  }
  var sw=C.swaps(k,today),inWeek=C.weekOf(today).from<=k,can=want&&p.t!=='X'&&!done&&inWeek;
  if(p.off||sw.length||can){
    var ch=h('div',{class:'sub'},h('p',{class:'lbl'},'If life gets in the way'));
    if(sw.length){var r=h('div',{class:'row'});sw.forEach(function(d){r.append(h('button',{onclick:function(){var prev=Object.assign({},S.plan);C.swap(k,d,now());changed();toast('Swapped with '+fmt(d,{weekday:'long'})+'.',function(){S.plan=prev;changed()})}},fmt(d,{weekday:'short'})+' · '+title(C.plan(d))))});ch.append(h('p',{class:'mute'},'Trade places with:'),r)}
    if(p.off)ch.append(h('div',{class:'row'},h('button',{onclick:function(){delete S.off[k];changed()}},'Put the session back')));
    else if(can)ch.append(h('div',{class:'row'},h('button',{onclick:function(){S.off[k]=1;changed();toast('Turned into rest.',function(){delete S.off[k];changed()})}},'Let it go, make it rest')));
    body.append(ch);
  }
}

/* ---------- Garmin: same encrypted file and passphrase as Daybook ---------- */
function b64(s){return Uint8Array.from(atob(s),function(c){return c.charCodeAt(0)})}
function getPass(){try{return localStorage.getItem(PASS)||''}catch(e){return''}}
var GKEY='bloom-github-key',API='https://api.github.com/repos/angagogela12-sys/Daybook/',FLOW=API+'actions/workflows/garmin-sync.yml/',syncing=false,fetching=false;
function getKey(){try{return localStorage.getItem(GKEY)||''}catch(e){return''}}
function setItem(k,v){try{if(v)localStorage.setItem(k,v);else localStorage.removeItem(k);return true}catch(e){return false}}
function syncForms(change){var has=!!getPass(),key=!!getKey();$('gform').hidden=!LIVE||has&&!change;$('gready').hidden=!LIVE||!has;$('keySum').textContent=key?'Fetching from Garmin is on':'Let Sync now fetch from Garmin';$('keyForget').hidden=!key}
/* read the encrypted file (from the site, unless given) and add what is new; returns how many sessions that was */
async function sync(source){
  var pw=getPass(),g=$('gstat');
  if(!LIVE){g.textContent='Auto-sync works once this page lives in your Daybook site. This preview has your 21 Dec run typed in from your plan sheet.';return}
  if(!pw){g.textContent='Enter the passphrase you saved as SYNC_PASSPHRASE on GitHub. You only do this once.';syncForms();return}
  if(syncing)return;syncing=true;var fresh=0,ok=false;
  function say(t){if(!fetching||source)g.textContent=t}
  try{
    var doc=source;if(!doc){var res=await fetch('../garmin-activities.enc.json?t='+Date.now(),{cache:'no-store'});if(!res.ok)throw new Error('http');doc=await res.json()}
    var base=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveKey']);
    var key=await crypto.subtle.deriveKey({name:'PBKDF2',salt:b64(doc.salt),iterations:doc.iter,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['decrypt']);
    var data=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b64(doc.iv)},key,b64(doc.ct))));
    /* the site can lag behind a fetch by a minute; never step back to an older file */
    if(!S.updated||new Date(data.updated)>=new Date(S.updated)){
      data.activities.forEach(function(a){if(!S.garmin[a.id]&&a.id.slice(0,10)>=START)fresh++;var t=K.kindOf(a);S.garmin[a.id]={date:a.id.slice(0,10),type:t,km:a.km||(t==='run'?+(a.min/7).toFixed(1):0),min:a.min||0,g:1}});
      S.updated=data.updated;save();render(fresh>0);if(fresh){if(B)B.burst(14);toast(plural(fresh,'new session')+' from Garmin.')}
    }
    var old=(Date.now()-new Date(S.updated))/864e5;ok=true;
    say('Synced. Garmin data as of '+new Date(S.updated).toLocaleString('en-GB',{dateStyle:'medium',timeStyle:'short'})+'.'+(old>3?" That's a few days old. If you've trained since, tap Sync now.":''));
  }catch(err){
    if(err.name==='OperationError'){say('That passphrase did not work.');syncForms(true)}
    else say(navigator.onLine===false?"You're offline. Bloom will sync when you're back.":"Couldn't load the Garmin data. Try again.")}
  syncing=false;return ok?fresh:undefined;
}
function wait(ms){return new Promise(function(ok){setTimeout(ok,ms)})}
function gh(path,opt){return fetch(path,Object.assign({cache:'no-store',headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+getKey()}},opt))}
async function lastRun(){var r=await gh(FLOW+'runs?event=workflow_dispatch&per_page=1');if(!r.ok)throw r.status;return(await r.json()).workflow_runs[0]||{id:0}}
/* ask GitHub to run the Garmin workflow, wait for it, then read what it wrote */
async function fetchNow(){
  if(!getKey()){$('gstat').textContent='Syncing…';await sync();return}
  if(fetching)return;fetching=true;var g=$('gstat'),btn=$('syncNow');btn.disabled=true;btn.textContent='Fetching…';
  try{
    g.textContent='Asking GitHub to fetch from Garmin…';
    var before=(await lastRun()).id,r=await gh(FLOW+'dispatches',{method:'POST',body:JSON.stringify({ref:'main'})});if(!r.ok)throw r.status;
    var run=null,misses=0;g.textContent='Fetching from Garmin. This usually takes about a minute. You can keep using Bloom.';
    for(var i=0;i<60&&!(run&&run.status==='completed');i++){await wait(5000);try{var x=await lastRun();misses=0;if(x.id>before)run=x}catch(e){if(typeof e==='number'&&e!==429&&e<500||++misses>5)throw e}}
    if(!run||run.status!=='completed'){g.textContent='GitHub is taking longer than usual. Your workout will show up next time you open Bloom.'}
    else if(run.conclusion!=='success'){g.textContent="GitHub couldn't fetch from Garmin this time. Try again in a few minutes. If it keeps happening, look at the Garmin sync run on GitHub."}
    else{
      /* the public file straight from the repository, so there is no wait for the site to rebuild */
      var doc=null;try{var f=await fetch(API+'contents/daybook/garmin-activities.enc.json?ref=main&t='+Date.now(),{cache:'no-store',headers:{Accept:'application/vnd.github.raw+json'}});if(f.ok)doc=await f.json()}catch(e){}
      while(syncing)await wait(200);
      if(!doc)fetching=false;
      var n=await sync(doc);if(n===0)toast('Nothing new on Garmin yet. Has your watch synced to Garmin Connect?');
    }
  }catch(e){
    g.textContent=e===401?'That GitHub key has expired or is wrong. Make a new one and save it below.':e===403||e===404?"That GitHub key isn't allowed to run the Garmin sync. It needs the Daybook repository, with Actions set to Read and write.":navigator.onLine===false?"You're offline. Try again when you're back.":"Couldn't reach GitHub. Try again in a moment.";
    if(e===401||e===403||e===404)$('keyBox').open=true}
  fetching=false;btn.disabled=false;btn.textContent='Sync now';
}
$('gform').onsubmit=function(e){e.preventDefault();var v=$('pass').value.trim();if(!v)return;setItem(PASS,v);$('pass').value='';syncForms();$('gstat').textContent='Syncing…';sync()};
$('keyForm').onsubmit=function(e){e.preventDefault();var v=$('ghKey').value.trim();if(!v)return;if(!/^[A-Za-z0-9_]{20,}$/.test(v)){$('gstat').textContent="That doesn't look like a GitHub key. It should start with github_pat_.";return}
  if(!setItem(GKEY,v)){toast("That didn't save on this device.");return}$('ghKey').value='';$('keyBox').open=false;syncForms();fetchNow()};
$('keyForget').onclick=function(){setItem(GKEY,'');syncForms();toast('Key removed from this device. You can also delete it on GitHub.')};
$('passChange').onclick=function(){syncForms(true);$('pass').focus()};
$('syncNow').onclick=fetchNow;

/* ---------- copies ---------- */
$('backup').onclick=function(){
  var s=Object.assign({},S);delete s.photos;
  download('bloom-'+K.iso(new Date())+'.json',new Blob([JSON.stringify({app:'bloom',v:2,saved:new Date().toISOString(),state:s,photos:P})],{type:'application/json'}));
  $('bstat').textContent='Saved '+plural(C.sessions(now()).length,'session')+' and '+plural(Object.keys(P).length,'photo')+'.';
};
$('restore').onchange=async function(){
  var f=this.files[0];this.value='';if(!f)return;var d;
  try{d=JSON.parse(await f.text());if(d.app!=='bloom'||!d.state)throw 0}catch(e){$('bstat').textContent="That file isn't a Bloom copy.";return}
  var next=K.tidy(d.state),photos={};Object.keys(d.photos||{}).forEach(function(k){if(/^\d{4}-\d\d-\d\d[a-z]+$/.test(k)&&/^data:image\/(jpeg|png|webp);base64,/.test(d.photos[k]))photos[k]=d.photos[k]});
  if(!confirm('Replace everything in Bloom on this device with the copy from '+(d.saved?new Date(d.saved).toLocaleDateString('en-GB'):'that file')+'?'))return;
  try{
    if(!db)next.photos=photos;
    localStorage.setItem(KEY,JSON.stringify(next));
    if(db)await tx('readwrite',function(st){st.clear();Object.keys(photos).forEach(function(k){st.put(photos[k],k)})});
    location.reload();
  }catch(e){save();$('bstat').textContent="There wasn't room to bring that copy back. Nothing was changed."}
};

/* ---------- moving around ---------- */
var TABS=['today','garden','plan','race'],tab='today';
function go(t){if(location.hash.slice(1)!==t)history.replaceState(null,'','#'+t);tab=t;scrollTo(0,0);render()}
function render(pop){
  var left=diff(now(),RACE);
  $('sub').textContent='one lily a week';
  $('race').textContent=left>0?left:left===0?'Today':C.done(RACE)?'42.2':'✓';$('raceSub').textContent=left>0?(left===1?'day':'days')+' to Red Hill':left===0?'is Red Hill':C.done(RACE)?'km at Red Hill':'Red Hill has been';
  TABS.forEach(function(t){$('t-'+t).hidden=t!==tab;var b=$('n-'+t);b.setAttribute('aria-selected',String(t===tab));b.tabIndex=t===tab?0:-1});
  /* the lily is drawn on Today and the garden borrows its stills, so Today always renders first */
  if(tab==='today'||!B)renderToday(pop);
  if(tab==='garden')renderGarden();else if(tab==='plan')renderPlan();else if(tab==='race')renderRace();
}
document.querySelectorAll('[data-tab]').forEach(function(b){b.onclick=function(){go(b.dataset.tab)}});
document.querySelector('nav').onkeydown=function(e){var i=TABS.indexOf(e.target.dataset.tab),d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(i<0||!d)return;var t=TABS[(i+d+4)%4];go(t);$('n-'+t).focus()};
$('openSettings').onclick=function(){show($('settings'))};
$('feed').onclick=function(){var t=now(),p=C.plan(t);log(K.need(p.t),K.isRun(p.t)?p.km:0,0,t)};
$('other').onclick=$('change').onclick=function(){openDay(now()<START?START:now())};
document.querySelectorAll('[data-mood]').forEach(function(b){b.onclick=function(){peek=b.dataset.mood===''?null:+b.dataset.mood;if(peek===null)peekBloom=null;closeAll();go('today')}});
$('peekNext').onclick=function(){var w=C.weekOf(now());peekBloom=((peekBloom===null?w.hit:peekBloom)+1)%(w.planned+1);closeAll();go('today')};
if(!LIVE){$('demo').hidden=false;$('back').hidden=true}
syncForms();
window.addEventListener('hashchange',function(){var t=location.hash.slice(1);if(TABS.indexOf(t)>-1&&t!==tab)go(t)});
document.addEventListener('visibilitychange',function(){if(!document.hidden){if(!typing())render();sync()}});
window.addEventListener('online',function(){sync()});
/* another window changed something: take its copy rather than overwrite it */
window.addEventListener('storage',function(e){if(e.key!==KEY||!e.newValue)return;try{var n=K.tidy(JSON.parse(e.newValue));Object.keys(S).forEach(function(k){delete S[k]});Object.assign(S,n);if(!typing())pageDay=null;render()}catch(x){}});
function typing(){var a=document.activeElement;return!!a&&/TEXTAREA|INPUT/.test(a.tagName)}
var lastDay=now();setInterval(function(){var t=now();if(t!==lastDay&&!typing()){lastDay=t;render()}},30000);

if(TABS.indexOf(location.hash.slice(1))>-1)tab=location.hash.slice(1);
loadPhotos().then(function(){render();sync();if(broken)toast("Bloom couldn't read what was saved here. The old data was set aside, not deleted.")});
if('serviceWorker' in navigator&&location.protocol.indexOf('http')===0)window.addEventListener('load',function(){navigator.serviceWorker.register('sw.js').catch(function(){})});
})();
