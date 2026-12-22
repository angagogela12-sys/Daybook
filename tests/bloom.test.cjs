// node --test tests/
const test=require('node:test'),eq=require('node:assert/strict'),K=require('../daybook/quest/core.js');
const make=(o={})=>{const S=K.tidy({manual:[],...o});return{S,C:K.Core(S)}};
const did=(date,type,km=0,min=0)=>({id:date+type,date,type,km,min});

test('plan runs from a Monday to race day',()=>{const{C}=make();eq.equal(K.date(K.START).getDay(),1);eq.equal(C.plan(K.RACE).t,'X');eq.equal(K.PLAN.length,42);eq.equal(C.plan('2027-02-01').t,'F')});
test('the lily opens with planned sessions only',()=>{const{C}=make({manual:[did('2026-12-21','run',5),did('2026-12-22','walk',3)]});const w=C.weekOf('2026-12-22');eq.equal(w.planned,6);eq.equal(w.hit,1);eq.equal(w.name,'Stargazer')});
test('Garmin replaces a manual entry of the same type',()=>{const{C}=make({manual:[did('2026-12-21','run',5)],garmin:{a:{date:'2026-12-21',type:'run',km:5.3,min:38,g:1}}});eq.deepEqual(C.entries('2026-12-21').map(a=>a.km),[5.3])});
test('streaks: rest carries, a miss breaks, today is not a miss yet',()=>{const m=[did('2026-12-21','run',5),did('2026-12-22','strength'),did('2026-12-23','run',6),did('2026-12-24','strength')];
  eq.equal(make({manual:m}).C.simulate('2026-12-26').streak,5);const s=make({manual:m}).C.simulate('2026-12-27');eq.equal(s.streak,0);eq.equal(s.best,5)});
test('letting a day go removes it from the week and the penalty',()=>{const a=make(),b=make({off:{'2026-12-21':1}});eq.equal(b.C.weekOf('2026-12-22').planned,5);eq.ok(b.C.simulate('2026-12-22').e>a.C.simulate('2026-12-22').e)});
test('swapping moves both sessions and swapping back leaves no trace',()=>{const{S,C}=make();eq.ok(C.swap('2026-12-22','2026-12-25','2026-12-22'));eq.equal(C.plan('2026-12-25').t,'U');eq.equal(C.plan('2026-12-22').t,'R');eq.ok(C.swap('2026-12-25','2026-12-22','2026-12-22'));eq.deepEqual(S.plan,{})});
test('a missed session can only move onto a rest day still to come',()=>{const{C}=make();eq.deepEqual(C.swaps('2026-12-21','2026-12-23'),['2026-12-25']);eq.deepEqual(C.swaps('2026-12-21','2026-12-26'),[])});
test('the race never moves',()=>{const{C}=make();eq.deepEqual(C.swaps(K.RACE,'2027-01-25'),[]);for(let i=25;i<30;i++)eq.ok(!C.swaps('2027-01-'+i,'2027-01-25').includes(K.RACE))});
test('after the race a week blooms on any three active days',()=>{const{C}=make({manual:[did('2027-02-01','walk'),did('2027-02-01','run',3),did('2027-02-03','other')]});const w=C.weekOf('2027-02-04');eq.equal(w.free,true);eq.equal(w.hit,2);eq.equal(w.planned,3);eq.equal(C.weeks('2027-02-04').length,7)});
test('two runs in a day become one memory',()=>{const{C}=make({garmin:{a:{date:'2026-12-21',type:'run',km:2,min:14},b:{date:'2026-12-21',type:'run',km:3,min:21}}});const s=C.sessions('2026-12-21');eq.equal(s.length,1);eq.equal(s[0].km,5);eq.equal(C.totals('2026-12-21').pace,420)});
test('splits: even and eased both finish together',()=>{eq.equal(K.clock(K.splits(420).finish),'4:55:24');eq.ok(Math.abs(K.splits(420,true).finish-K.splits(420).finish)<.01);const s=K.splits(400,true);eq.ok(Math.abs(s.at(s.kmAt(9000))-9000)<.01)});
test('tidy survives junk and keeps the old save format',()=>{for(const x of [null,[],5,{photos:3,manual:[null,{date:'x'}],notes:{'2026-12-21':null},plan:{'2026-12-21':'<b>'}}])eq.equal(K.Core(K.tidy(x)).weekOf('2026-12-21').hit,0);
  const o=K.tidy({photos:{a:'data:'},manual:[{id:'1',date:'2026-12-21',type:'run',km:5.1}],garmin:{},updated:''});eq.equal(o.manual[0].km,5.1);eq.equal(o.photos.a,'data:')});
test('calendar file has every session left and respects moves',()=>{const{C}=make({plan:{'2026-12-22':'R','2026-12-25':'U'}});const s=C.ics('2026-12-21');eq.equal(s.match(/BEGIN:VEVENT/g).length,K.PLAN.filter(c=>c!=='R').length);eq.ok(s.includes('DTSTART;VALUE=DATE:20261225'));eq.ok(!s.includes('DTSTART;VALUE=DATE:20261222'))});
