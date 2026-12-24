/* Bloom's rules: the plan, what counts, and what the lily makes of it. No page access, so node can test it. */
(function(root){
'use strict';
var START='2026-12-21',RACE='2027-01-30',RACE_KM=42.2;
/* one code per day from START. e=easy/recovery run, q=steady, L=long, U=upper, W=lower, M=mobility, R=rest, X=race. F=open day, after the plan */
var PLAN=('e5 U q6 W R L15 e4 e6 U q8 W R L18 e5 e6 U q9 W R L21 e5 e6 U q10 M R L24 e5 '+
 'e5 U q7 M R L14 e4 e5 M q5 R e3 X42.2 R').split(' ');
var NAMES={e:'Easy run',q:'Steady run',L:'Long run',U:'Upper body + core',W:'Lower body',M:'Mobility',R:'Rest day',X:'Red Hill Marathon',F:'Open day'};
var NOTES={e:'Conversational pace.',q:'Includes a block at your steady pace.',L:'Easy pace. Carry water and fuel.',U:'Strength session.',W:'Keep it light.',M:'Gentle, no heavy lifting.',R:'Resting is part of the plan.',X:'Race day. Start slower than you want to.',F:'No plan today. Anything you do counts.'};
var LILIES=[
 {name:'Stargazer',edge:'#FBD3DE',body:'#BE0A4E',deep:'#64002A',dot:'#3A0016'},
 {name:'Fire King',edge:'#FFD77A',body:'#E06A06',deep:'#9C2E04',dot:'#541404'},
 {name:'Casa Blanca',edge:'#FFFFFF',body:'#FAF7F0',deep:'#E3E6BC',dot:'#B79A68'},
 {name:'Black Beauty',edge:'#CF7A9A',body:'#5C0426',deep:'#2C0012',dot:'#160008'},
 {name:'Citronella',edge:'#FFF1A6',body:'#EDB40A',deep:'#B06F04',dot:'#4A1E04'},
 {name:'Red Hill',edge:'#FFD9A6',body:'#CF1F0B',deep:'#740A04',dot:'#360402'}];
var FEELS=['Heavy','Tired','Okay','Good','Flying'];
var FREE_GOAL=3;
/* target pace in seconds a km, fastest first: easy, steady block, long. The race uses the pace on the Race screen */
var PACES={e:[465,495],q:[420,420],L:[450,480]};

function iso(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function date(k){var p=k.split('-');return new Date(+p[0],p[1]-1,+p[2],12)}
function add(k,n){var d=date(k);d.setDate(d.getDate()+n);return iso(d)}
function diff(a,b){return Math.round((date(b)-date(a))/864e5)}
function isRun(t){return 'eqLX'.indexOf(t)>-1}
function need(t){return isRun(t)?'run':t==='R'||t==='F'?null:'strength'}
function points(a){return a.type==='run'?Math.min(55,18+3*(a.km||0)):a.type==='strength'?30:a.type==='walk'?10:15}
function kindOf(a){var s=(a.type||'')+' '+(a.name||'');return /run|jog|marathon|parkrun/i.test(s)?'run':/strength|gym|weight|upper|lower|core|hiit|pilates|yoga|mobility/i.test(s)?'strength':/walk|hik/i.test(s)?'walk':'other'}
function round1(n){return +(+n).toFixed(1)}
function clock(sec){sec=Math.round(sec);var h=Math.floor(sec/3600),m=Math.floor(sec%3600/60),s=sec%60;return (h?h+':'+String(m).padStart(2,'0'):m)+':'+String(s).padStart(2,'0')}

function parsePace(t){var m=/^\s*(\d{1,2})[:.](\d\d)\s*$/.exec(t),s=m&&+m[2]<60?m[1]*60+ +m[2]:0;return s>=180&&s<=900?s:0}
function hours(sec){var m=Math.round(sec/60),h=Math.floor(m/60);m%=60;return h?h+' h'+(m?' '+m:''):m+' min'}
/* fill in whatever an older save, or a backup file, is missing or has wrong */
function tidy(raw){
  var S=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{};
  ['photos','garmin','plan','off','notes','race'].forEach(function(k){if(!S[k]||typeof S[k]!=='object'||Array.isArray(S[k]))S[k]={}});
  var day=/^\d{4}-\d\d-\d\d$/,types=['run','strength','walk','other'];
  function good(a){return a&&day.test(a.date)&&types.indexOf(a.type)>-1}
  function num(a){a.km=+a.km>0?+a.km:0;a.min=+a.min>0?+a.min:0;return a}
  S.manual=(Array.isArray(S.manual)?S.manual:[]).filter(good).map(num);
  Object.keys(S.garmin).forEach(function(k){if(good(S.garmin[k]))num(S.garmin[k]);else delete S.garmin[k]});
  Object.keys(S.plan).forEach(function(k){if(!/^[eqLUWMR][\d.]*$/.test(S.plan[k]))delete S.plan[k]});
  Object.keys(S.notes).forEach(function(k){var n=S.notes[k];if(!day.test(k)||!n||typeof n!=='object'){delete S.notes[k];return}n.text=typeof n.text==='string'?n.text:'';n.feel=n.feel>=1&&n.feel<=5?Math.round(n.feel):0});
  var r=S.race;r.pace=r.pace>=180&&r.pace<=900?+r.pace:420;r.start=/^\d\d:\d\d$/.test(r.start)?r.start:'06:00';r.fuel=r.fuel>=15&&r.fuel<=90?+r.fuel:40;r.ease=!!r.ease;r.letter=typeof r.letter==='string'?r.letter:'';
  if(!S.paces||typeof S.paces!=='object')S.paces={};
  ['e','q','L'].forEach(function(t){var p=S.paces[t];S.paces[t]=Array.isArray(p)&&p.length===2&&p.every(function(n){return typeof n==='number'&&n>=180&&n<=900})?p.slice().sort(function(a,b){return a-b}):PACES[t].slice()});
  if(!Array.isArray(r.kit))r.kit=['Race number and pins','Shoes you have already run long in','Fuel you have tested','Watch charged','Anti-chafe','Something warm for the start','Breakfast sorted'].map(function(t){return{t:t,d:false}});
  r.kit=r.kit.filter(function(x){return x&&typeof x.t==='string'}).map(function(x){return{t:x.t,d:!!x.d}});
  S.updated=typeof S.updated==='string'?S.updated:'';
  return S;
}

function Core(S){
  function inPlan(k){var i=diff(START,k);return i>=0&&i<PLAN.length}
  function code(k){if(k<START)return'R';if(!inPlan(k))return'F';return S.off[k]?'R':S.plan[k]||PLAN[diff(START,k)]}
  function plan(k){var c=code(k);return{t:c[0],km:+c.slice(1)||0,off:!!S.off[k]&&inPlan(k),moved:!!S.plan[k]&&S.plan[k]!==PLAN[diff(START,k)]}}
  function entries(k){
    var g=Object.keys(S.garmin).map(function(i){return S.garmin[i]}).filter(function(a){return a.date===k});
    return g.concat(S.manual.filter(function(a){return a.date===k&&!g.some(function(x){return x.type===a.type})}));
  }
  function done(k){var n=need(plan(k).t);return!!n&&entries(k).some(function(a){return a.type===n})}
  /* what to aim for on day k: null when it isn't a run */
  function target(k){
    var p=plan(k);if(!isRun(p.t))return null;var a=p.t==='X'?[S.race.pace,S.race.pace]:S.paces[p.t],same=a[0]===a[1],text=clock(a[0])+(same?'':'–'+clock(a[1])),lo=hours(a[0]*p.km),hi=hours(a[1]*p.km);
    return{text:text,line:(p.t==='q'?'block at ':'')+text+' /km',time:p.t==='q'?'for the block':'about '+(lo===hi?lo:lo+' to '+hi)};
  }
  /* the pace really run on day k, from runs that have both distance and time; 0 if unknown */
  function ran(k){var km=0,m=0;entries(k).forEach(function(a){if(a.type==='run'&&a.km&&a.min){km+=a.km;m+=a.min}});return km?m*60/km:0}
  function simulate(today){
    var e=60,streak=0,best=0,n=diff(START,today);
    for(var i=0;i<=n;i++){
      var k=add(START,i),p=plan(k),list=entries(k),want=need(p.t);
      e=Math.min(100,e+Math.min(60,list.reduce(function(s,a){return s+points(a)},0)));
      if(p.t==='F'){if(list.length)streak++;else if(k<today)e=Math.max(0,e-6)}
      else{
        var ok=want?done(k):true;
        if(ok&&(want||k<today))streak++;else if(k<today)streak=0;
        if(k<today&&want)e=Math.max(0,e-18);
      }
      best=Math.max(best,streak);
    }
    return{e:Math.round(e),streak:streak,best:best};
  }
  /* the week containing day k, counting only what was done by then */
  function weekOf(k){
    var w=Math.max(0,Math.floor(diff(START,k)/7)),from=add(START,w*7),planned=0,hit=0,free=!inPlan(from),kmP=0,kmA=0,mins=0,longest=0;
    for(var i=0;i<7;i++){var d=add(from,i),p=plan(d),n=need(p.t),es=d<=k?entries(d):[];
      if(isRun(p.t))kmP+=p.km;
      es.forEach(function(a){if(a.type==='run'){kmA+=a.km;longest=Math.max(longest,a.km)}mins+=a.min||0});
      if(free){if(es.length)hit++}else if(n){planned++;if(d<=k&&done(d))hit++}}
    if(free){planned=FREE_GOAL;hit=Math.min(hit,FREE_GOAL)}
    return{w:w,from:from,to:add(from,6),free:free,planned:planned,hit:hit,open:planned?hit/planned:0,kind:w%LILIES.length,name:LILIES[w%LILIES.length].name,kmPlanned:round1(kmP),km:round1(kmA),min:mins,longest:round1(longest)};
  }
  function weeks(today){var out=[],last=Math.max(Math.ceil(PLAN.length/7)-1,Math.floor(diff(START,today)/7));for(var i=0;i<=last;i++){var from=add(START,i*7),to=add(from,6),x=weekOf(to<today?to:from<=today?today:from);x.state=to<today?'past':from<=today?'now':'next';out.push(x)}return out}
  function sessions(today){var out=[];for(var d=START;d<=today;d=add(d,1))entries(d).forEach(function(a){var o=out.filter(function(x){return x.k===d+a.type})[0];if(o){o.km=round1(o.km+a.km);o.min+=a.min||0}else out.push({k:d+a.type,date:d,type:a.type,km:a.km,min:a.min||0})});return out}
  /* days the session on k may trade places with: same week, still to come, never the race */
  function swaps(k,today){
    var c=code(k);if(!inPlan(k)||c[0]==='X'||S.off[k]||done(k)||(k<today&&!need(c[0])))return[];
    var from=weekOf(k).from,out=[];
    for(var i=0;i<7;i++){var d=add(from,i),o=inPlan(d)?code(d):'X';
      if(d===k||d<today||o[0]==='X'||o===c||S.off[d]||done(d)||(k<today&&need(o[0])))continue;out.push(d)}
    return out;
  }
  function swap(a,b,today){if(swaps(a,today).indexOf(b)<0)return false;var x=code(a),y=code(b);S.plan[a]=y;S.plan[b]=x;[a,b].forEach(function(d){if(S.plan[d]===PLAN[diff(START,d)])delete S.plan[d]});return true}
  function totals(today){
    var t={km:0,runs:0,gym:0,min:0,longest:0,all:0},pk=0,pm=0;
    for(var d=START;d<=today;d=add(d,1))entries(d).forEach(function(a){t.all++;t.min+=a.min||0;if(a.type==='strength')t.gym++;if(a.type==='run'){t.runs++;t.km+=a.km;t.longest=Math.max(t.longest,a.km);if(a.km&&a.min){pk+=a.km;pm+=a.min}}});
    t.km=round1(t.km);t.longest=round1(t.longest);t.pace=pk?pm*60/pk:0;return t;
  }
  function finds(today){
    var t=totals(today),s=simulate(today),full=weeks(today).filter(function(w){return w.state!=='next'&&w.planned&&w.hit>=w.planned}).length;
    var pages=Object.keys(S.notes).filter(function(k){return S.notes[k].text.trim()}).length;
    var ran=entries(RACE).some(function(a){return a.type==='run'})&&today>=RACE;
    return[['First petal','your first session',t.all,1],['The butterfly','3 days in a row brings it to your lily',s.best,3],['Full bloom','every session in a week',full,1],['Fifty','50 km on the plan',t.km,50],['Half way there','a run of 21.1 km',t.longest,21.1],['Five pages','5 days written up',pages,5],['One hundred','100 km on the plan',t.km,100],['The long one','a run of 24 km',t.longest,24],['Red Hill','42.2 km, start to finish',ran?1:0,1]]
      .map(function(f){return{name:f[0],how:f[1],have:Math.min(f[2],f[3]),goal:f[3],got:f[2]>=f[3]}});
  }
  /* RFC 5545 calendar of what is left of the plan */
  function ics(today){
    function esc(s){return s.replace(/([\\;,])/g,'\\$1')}
    var stamp=new Date().toISOString().replace(/[-:]|\.\d+/g,''),o=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Bloom//Training journal//EN','CALSCALE:GREGORIAN','X-WR-CALNAME:Bloom'];
    for(var i=0;i<PLAN.length;i++){var k=add(START,i),p=plan(k);if(k<today||p.t==='R')continue;
      o.push('BEGIN:VEVENT','UID:bloom-'+k+'@daybook','DTSTAMP:'+stamp,'DTSTART;VALUE=DATE:'+k.replace(/-/g,''),'DTEND;VALUE=DATE:'+add(k,1).replace(/-/g,''),'SUMMARY:'+esc(NAMES[p.t]+(p.km?' '+p.km+' km':'')),'DESCRIPTION:'+esc(NOTES[p.t]+(target(k)?' Pace: '+target(k).line+'.':'')),'TRANSP:TRANSPARENT','END:VEVENT')}
    return o.concat('END:VCALENDAR','').join('\r\n');
  }
  return{target:target,ran:ran,inPlan:inPlan,code:code,plan:plan,entries:entries,done:done,simulate:simulate,weekOf:weekOf,weeks:weeks,sessions:sessions,swaps:swaps,swap:swap,totals:totals,finds:finds,ics:ics};
}
/* splits that all land on the same finish time. ease = first 10 km ten seconds a km slower, paid back over the rest */
function splits(pace,ease){
  var fast=ease?(pace*RACE_KM-(pace+10)*10)/(RACE_KM-10):pace,slow=ease?pace+10:pace;
  function at(km){return km<=10?km*slow:10*slow+(km-10)*fast}
  return{at:at,finish:at(RACE_KM),first:slow,rest:fast,rows:[5,10,15,20,21.1,25,30,35,40,RACE_KM].map(function(km){return{km:km,t:at(km)}}),kmAt:function(sec){return sec<=10*slow?sec/slow:10+(sec-10*slow)/fast}};
}
var api={parsePace:parsePace,PACES:PACES,Core:Core,tidy:tidy,splits:splits,START:START,RACE:RACE,RACE_KM:RACE_KM,PLAN:PLAN,NAMES:NAMES,NOTES:NOTES,LILIES:LILIES,FEELS:FEELS,iso:iso,date:date,add:add,diff:diff,isRun:isRun,need:need,kindOf:kindOf,round1:round1,clock:clock};
if(typeof module==='object'&&module.exports)module.exports=api;else root.Bloom=api;
})(this);
