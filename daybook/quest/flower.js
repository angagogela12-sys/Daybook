/* The lily: a three.js scene, plus a flat drawing for when WebGL is missing. */
'use strict';
var GLOW={gold:1,soft:.75,fade:.4,dusk:.1};
var KINDS=Bloom.LILIES;
/* flat lily: film-roll pictures, and the fallback when 3D is not available */
function bloomArt(o,light,label,kind){
  var k=KINDS[kind||0],g=GLOW[light],out='<svg class="sc" viewBox="0 0 360 450" role="img" aria-label="'+label+'"><rect width="360" height="450" fill="'+(g>.5?'#6B4A22':g>.2?'#35302A':'#151820')+'"/><path d="M180 250Q170 350 182 450" stroke="#4C7038" stroke-width="12" fill="none"/>';
  for(var i=0;i<6;i++){var a=[-60,60,180,0,-120,120][i]*o+[-9,9,3,-3,-6,6][i]*(1-o),w=i<3?62:44,l=170;
    out+='<g transform="translate(180 260) rotate('+a.toFixed(1)+')" opacity="'+(.45+.55*g)+'"><path d="M0 0C-'+w*(.4+.6*o)+' -40 -'+w*(.4+.6*o)+' -120 0 -'+l+'C'+w*(.4+.6*o)+' -120 '+w*(.4+.6*o)+' -40 0 0Z" fill="'+k.body+'" stroke="'+k.edge+'" stroke-width="4"/><path d="M0 -8V-'+(l-30)+'" stroke="#F3D98A" stroke-width="2"/></g>'}
  if(o>.4)for(var j=0;j<6;j++){var b=(j*60+20)*Math.PI/180,x=180+Math.cos(b)*62*o,y=240+Math.sin(b)*52*o;out+='<path d="M180 260L'+x.toFixed(0)+' '+y.toFixed(0)+'" stroke="#E8E2A8" stroke-width="3"/><ellipse cx="'+x.toFixed(0)+'" cy="'+y.toFixed(0)+'" rx="9" ry="4" fill="#8A3A12"/>'}
  return out+'</svg>';
}
var V={curl:1.45,wave:2,size:1.02,zoom:7.2};
function make3d(host){
  if(!window.THREE)return null;
  var T=THREE,r;try{r=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'})}catch(e){return null}
  r.setPixelRatio(Math.min(2,window.devicePixelRatio||1));
  r.outputEncoding=T.sRGBEncoding;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.1;r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;
  var el=r.domElement;el.style.cssText='width:100%;height:100%;display:block;touch-action:pan-y;cursor:grab';el.setAttribute('role','img');
  var wrap=document.createElement('div');wrap.className='sc stage';wrap.appendChild(el);host.textContent='';host.appendChild(wrap);
  var scene=new T.Scene(),cam=new T.PerspectiveCamera(34,.8,.1,50);cam.position.set(0,.9,V.zoom);cam.lookAt(0,.05,0);
  var hemi=new T.HemisphereLight(0xffe2bd,0x141a0c,.6),sun=new T.DirectionalLight(0xffd39a,.8),back=new T.DirectionalLight(0xff9a50,.7);
  sun.position.set(5,3,2.6);back.position.set(-3,3,-4);scene.add(hemi,sun,back);
  var plant=new T.Group();scene.add(plant);
  sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.002;sun.shadow.radius=4;
  var sc_=sun.shadow.camera;sc_.left=sc_.bottom=-4;sc_.right=sc_.top=4;
  function canvas(w,h,draw){var c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);var t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=8;return t}
  function dot(a,b){return canvas(128,128,function(x){var g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,a);g.addColorStop(.6,a.replace(/[\d.]+\)$/,'.35)'));g.addColorStop(1,b);x.fillStyle=g;x.fillRect(0,0,128,128)})}
  /* petal paint: soft pale margin, uneven centre, midrib, veins, speckles and raised papillae */
  function rnd(n){var x=Math.sin(n*127.1)*43758.5453;return x-Math.floor(x)}
  function paint(k){return canvas(512,1024,function(x){
    x.fillStyle=k.edge;x.fillRect(0,0,512,1024);
    function lance(d){x.beginPath();x.moveTo(256,1060);x.bezierCurveTo(-20+d,840,40+d,340,256,40+d*2);x.bezierCurveTo(472-d,340,532-d,840,256,1060);x.fill()}
    x.filter='blur(16px)';x.fillStyle=k.body;x.globalAlpha=.85;lance(-22);x.globalAlpha=1;lance(16);
    x.fillStyle=k.deep;x.beginPath();x.ellipse(256,720,85,300,0,0,7);x.fill();x.filter='none';
    for(var i=0;i<900;i++){var u=rnd(i),px=256+(rnd(i+900)-.5)*420*Math.sin(Math.PI*(.15+u*.72)),py=990-u*900;
      x.strokeStyle=i%3?'rgba(255,200,205,.10)':'rgba(90,0,30,.14)';x.lineWidth=1+rnd(i+5)*2;x.beginPath();x.moveTo(px,py);x.quadraticCurveTo(px+(px-256)*.12,py-40,px+(px-256)*.22,py-60-rnd(i+7)*60);x.stroke()}
    var g=x.createLinearGradient(0,1024,0,80);g.addColorStop(0,'#B9CC55');g.addColorStop(.28,'#EFD27C');g.addColorStop(.7,'rgba(255,205,170,.25)');g.addColorStop(1,'rgba(255,220,160,0)');
    x.strokeStyle=g;x.lineCap='round';x.lineWidth=17;x.beginPath();x.moveTo(256,1024);x.lineTo(256,110);x.stroke();
    x.lineWidth=4;x.strokeStyle='rgba(80,0,30,.35)';[-11,11].forEach(function(d){x.beginPath();x.moveTo(256+d,1000);x.lineTo(256+d*.4,200);x.stroke()});
    x.fillStyle=k.dot;for(var n=0;n<330;n++){var u2=Math.pow(rnd(n+31),1.3),qx=256+(rnd(n+77)-.5)*300*Math.sin(Math.PI*(.2+u2*.6)),qy=940-u2*560;if(Math.abs(qx-256)<20)continue;
      x.globalAlpha=.45+rnd(n)*.5;x.beginPath();x.ellipse(qx,qy,1.5+rnd(n+1)*4,2+rnd(n+2)*7,(qx-256)*.002,0,7);x.fill()}
    x.globalAlpha=1;
  })}
  var made={},NU=44,NV=24;
  function tex(k){return made[k]||(made[k]=paint(KINDS[k]))}
  function v3(x,y,z){return new T.Vector3(x,y,z)}
  function shadowed(m){m.castShadow=m.receiveShadow=true;return m}
  function makeHead(seed){
    var head=new T.Group();
    var tepals=[0,1,2,3,4,5].map(function(i){
      var inner=i%2===0,m=new T.MeshStandardMaterial({map:tex(0),bumpMap:tex(0),bumpScale:.012,side:T.DoubleSide,roughness:.46,emissive:0xffffff,emissiveMap:tex(0),emissiveIntensity:.14});
      var mesh=shadowed(new T.Mesh(new T.PlaneGeometry(1,1,NV,NU),m));head.add(mesh);
      return{mesh:mesh,a:i*Math.PI/3+(rnd(seed+i)-.5)*.18,inner:inner,len:.93+rnd(seed+i+9)*.14,twist:(rnd(seed+i+17)-.5)*.5,curl:.8+rnd(seed+i+23)*.45}});
    var inside=new T.Group();head.add(inside);
    var fil=new T.MeshStandardMaterial({color:0xc9d46a,roughness:.45}),anther=new T.MeshStandardMaterial({color:0x8a2c08,roughness:1});
    for(var i=0;i<7;i++){var a=i*1.02+.5+seed,sp=i===6?.14:.5+rnd(seed+i)*.35,top=i===6?1.95:1.35+rnd(seed+i+4)*.35;
      var end=v3(Math.sin(a)*sp,top,Math.cos(a)*sp),cv=new T.CatmullRomCurve3([v3(0,0,0),v3(end.x*.15,top*.5,end.z*.15),v3(end.x*.55,top*.9,end.z*.55),end]);
      inside.add(shadowed(new T.Mesh(new T.TubeGeometry(cv,24,i===6?.026:.015,7),fil)));
      var tip=shadowed(new T.Mesh(new T.SphereGeometry(i===6?.07:.045,14,10),i===6?new T.MeshStandardMaterial({color:0x8d4a58,roughness:.3}):anther));
      tip.position.copy(end);if(i<6){tip.scale.set(2.8,.9,1);tip.rotation.set(0,a,(rnd(i+seed)-.5)*.7)}inside.add(tip)}
    fil.color.convertSRGBToLinear();anther.color.convertSRGBToLinear();
    return{group:head,tepals:tepals,inside:inside};
  }
  function shape(p,o){
    var pos=p.mesh.geometry.attributes.position,s=Math.sin(p.a),c=Math.cos(p.a),L=(p.inner?2.25:2.15)*p.len,W=p.inner?.6:.4;
    var rr=.08,yy=0,line=[];
    for(var n=0;n<=NU;n++){var u=n/NU,phiC=.42*Math.cos(Math.PI*u*.95),phiO=(p.inner?.72:.86)+1.9*V.curl*p.curl*u*u*u,phi=phiC+(phiO-phiC)*o;line.push([rr,yy,phi]);rr+=Math.sin(phi)*L/NU;yy+=Math.cos(phi)*L/NU}
    for(var iu=0;iu<=NU;iu++)for(var iv=0;iv<=NV;iv++){
      var q=NU-iu,t=q/NU,v=iv/NV*2-1,pt=line[q],phi_=pt[2];
      var wid=Math.pow(Math.max(0,Math.sin(Math.PI*Math.min(1,Math.pow(t,p.inner?.95:1.08)*.76+.05))),.75)*Math.sqrt(Math.max(0,1-Math.pow(t,7)));
      var closedW=Math.max(.04,pt[0])*.62,w=(closedW+(W-closedW)*o)*wid;
      var cup=(v*v*.34-.05)*w+o*Math.abs(v*v*v)*(Math.sin(t*19+p.a*5)*.055+Math.sin(t*37+v*3+p.a)*.022)*V.wave*wid-o*.04*Math.exp(-v*v*30)*wid;
      var rad=pt[0]-Math.cos(phi_)*cup+(p.inner?0:.025),y=pt[1]+Math.sin(phi_)*cup+o*p.twist*v*w*t*(p.inner?1:.5)-(p.inner?0:o*(.05+.09*t)),lat=v*w+o*p.twist*.3*t*t;
      pos.setXYZ(iu*(NV+1)+iv,s*rad+c*lat,y,c*rad-s*lat);
    }
    pos.needsUpdate=true;p.mesh.geometry.computeVertexNormals();
  }
  var green=new T.MeshStandardMaterial({color:0x4f7a2c,roughness:.42,side:T.DoubleSide}),deep=new T.MeshStandardMaterial({color:0x24451f,roughness:.6,side:T.DoubleSide});
  function tube(pts,rad){var m=shadowed(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),40,rad,10),green));plant.add(m);return m}
  /* [x, y, z, size, tilt, roll, turn, bloom starts at] */
  var heads=[[-.28,-.78,.85,.8,.3,.16,0,0],[-.82,.72,-.1,.66,.22,.42,.5,.22],[.98,.14,.05,.68,.18,-.55,-.4,.44]].map(function(q,i){
    var h=makeHead(i*11+2);h.group.position.set(q[0],q[1],q[2]);h.group.scale.setScalar(q[3]*V.size);h.tilt=q[4];h.group.rotation.set(q[4],q[6],q[5]);h.from=q[7];plant.add(h.group);
    tube([v3(q[0],q[1],q[2]),v3(q[0]*.5,q[1]-.8,q[2]-.6),v3(q[0]*.15,-3.2,-.3)],.075);return h});
  var budMat=new T.MeshStandardMaterial({map:tex(0),roughness:.5,color:0xc9a0a0});
  [[.5,1.45,.2,1,-.22],[1.35,1.2,-.7,.7,-.55]].forEach(function(b){var g=new T.SphereGeometry(.2,28,32),p=g.attributes.position;
    for(var i=0;i<p.count;i++){var y=p.getY(i)/.2,th=Math.atan2(p.getZ(i),p.getX(i)),f=1+.09*Math.cos(th*6)-.25*Math.max(0,y);p.setXYZ(i,p.getX(i)*f,p.getY(i)*3.1,p.getZ(i)*f)}g.computeVertexNormals();
    var m=shadowed(new T.Mesh(g,budMat));m.position.set(b[0],b[1],b[2]);m.scale.setScalar(b[3]);m.rotation.z=b[4];plant.add(m);tube([v3(b[0]-.13*b[3],b[1]-.55*b[3],b[2]),v3(b[0]*.5,b[1]-1.5,b[2]-.6),v3(0,-3,-.5)],.035)});
  var white=new T.MeshStandardMaterial({color:0xf6f0e0,roughness:.7,side:T.DoubleSide}),yellow=new T.MeshStandardMaterial({color:0xd8b62a,roughness:.9});
  [green,deep,white,yellow].forEach(function(m){m.color.convertSRGBToLinear()});
  function leaf(len,wid,mat){var g=new T.PlaneGeometry(1,1,8,24),p=g.attributes.position;
    for(var i=0;i<p.count;i++){var u=p.getY(i)+.5,v=p.getX(i)*2,w=wid*Math.pow(Math.sin(Math.PI*Math.min(.97,u*.9+.05)),.7);p.setXYZ(i,v*w,u*len,.55*v*v*w-.12*w*Math.exp(-v*v*40)+.5*u*u*u*len*.4)}
    g.computeVertexNormals();return shadowed(new T.Mesh(g,mat))}
  [[.35,1.35,-.7],[.82,1.62,-.9],[1.2,.95,-.6],[-1.45,-.35,-.6],[1.35,-1.15,-.3]].forEach(function(d,n){var f=new T.Group();f.position.set(d[0],d[1],d[2]);f.rotation.x=.25;
    for(var i=0;i<18;i++){var l=leaf(.27,.068,white);l.rotation.z=i*Math.PI/9+rnd(i+n)*.1;f.add(l)}
    var c=new T.Mesh(new T.SphereGeometry(.085,14,10),yellow);c.scale.z=.6;c.position.z=.04;f.add(c);plant.add(f)});
  for(var j=0;j<46;j++){var near=j<16,m=leaf(1.1+rnd(j)*1.3,.13+rnd(j+3)*.13,j%3?green:deep);
    m.position.set((rnd(j+50)-.5)*(near?3:5),near?-2.3+rnd(j+60)*1.3:-2.6+rnd(j+60)*2.6,near?-.7-rnd(j)*.5:-1.4-rnd(j+9));
    m.rotation.set((rnd(j+1)-.5)*.6,(rnd(j+2)-.5)*2,(rnd(j+70)-.5)*2.6);plant.add(m)}
  /* out-of-focus room in late sun */
  function room(warm){return canvas(480,600,function(x){
    var g=x.createLinearGradient(480,0,0,600);g.addColorStop(0,'#E9C48C');g.addColorStop(.35,'#8E6B46');g.addColorStop(.75,'#2C2A17');g.addColorStop(1,'#16190F');x.fillStyle=g;x.fillRect(0,0,480,600);
    x.filter='blur(14px)';
    x.fillStyle='#1F5B57';x.fillRect(-20,470,520,160);for(var p=0;p<6;p++){x.fillStyle=p%2?'#7A4A24':'#2E756C';x.fillRect(-20,478+p*24,520,9)}
    for(var i=0;i<80;i++){x.fillStyle=['#29421C','#3E5C22','#5F7A2C','#16250F'][i%4];x.beginPath();x.ellipse(rnd(i)*220-20+(i>55?300:0),150+rnd(i+1)*400,9+rnd(i+2)*9,40+rnd(i+3)*55,(rnd(i+4)-.5)*2,0,7);x.fill()}
    x.fillStyle='#A8502A';x.beginPath();x.ellipse(300,82,34,46,0,0,7);x.fill();
    ['#E69AA6','#F2E9D8','#B5224E','#C63A66'].forEach(function(c,n){for(var i=0;i<6;i++){x.fillStyle=c;x.globalAlpha=.8;x.beginPath();x.arc(60+rnd(n*9+i)*390,120+rnd(n*9+i+4)*260,8+rnd(i+n)*16,0,7);x.fill()}});x.globalAlpha=1;
    for(var b=0;b<22;b++){x.fillStyle='rgba(255,214,140,'+(.12+rnd(b)*.3)+')';x.beginPath();x.arc(200+rnd(b+2)*300,rnd(b+3)*260,7+rnd(b+4)*22,0,7);x.fill()}
    x.filter='none';if(warm){x.globalCompositeOperation=warm[0];x.fillStyle=warm[1];x.fillRect(0,0,480,600);x.globalCompositeOperation='source-over'}
  })}
  /* the room follows the clock on the wall; the stills are always golden hour */
  var SKY={gold:{sun:0xffd39a,back:0xff9a50,hemi:0xffe2bd,k:1},
    dawn:{wash:['soft-light','rgba(255,205,215,.75)'],sun:0xffd9c8,back:0xffa3a0,hemi:0xf3e2f2,k:.96},
    night:{wash:['multiply','#7688C4'],sun:0xffc88a,back:0x7f9cff,hemi:0x8ea2dc,k:.74}},skyNow='gold',skyK=1;
  function sky(n){var s=SKY[n];s.tex=s.tex||room(s.wash);scene.background=s.tex;sun.color.setHex(s.sun);back.color.setHex(s.back);hemi.color.setHex(s.hemi);skyK=s.k}
  sky('gold');
  /* things in the air: pollen by day, fireflies by night, petals when a session lands, a butterfly on a streak */
  var air=new T.Group();scene.add(air);
  var mote=canvas(64,64,function(x){var g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,240,190,.7)');g.addColorStop(1,'rgba(255,220,140,0)');x.fillStyle=g;x.fillRect(0,0,64,64)});
  function specks(n,size,color){var g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));var p=new T.Points(g,new T.PointsMaterial({map:mote,size:size,color:color,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));p.frustumCulled=false;air.add(p);return p}
  var pollen=specks(46,.05,0xffdf9a),flies=specks(18,.17,0xd9ff7a);
  function drift(p,t,sx,rise){var a=p.geometry.attributes.position;for(var i=0;i<a.count;i++){var y=((rnd(i+3)*5+t*rise*(.4+rnd(i+8)))%5)-2.5;a.setXYZ(i,(rnd(i+1)-.5)*4.4+Math.sin(t*.4*(1+rnd(i))+i)*sx,rise?y:(rnd(i+3)-.5)*4+Math.cos(t*.3+i*2)*sx,-.6+rnd(i+5)*2.6)}a.needsUpdate=true}
  var petals=[];
  function burst(n){if(still)return;for(var i=0;i<n;i++){var m=petals[i];
    if(!m){var g=new T.PlaneGeometry(.2,.34,4,6),q=g.attributes.position;for(var j=0;j<q.count;j++){var u=q.getY(j)/.34+.5,v=q.getX(j)*2/.2;q.setX(j,q.getX(j)*Math.pow(Math.sin(Math.PI*(.12+u*.8)),.8));q.setZ(j,.05*v*v+.09*u*u)}g.computeVertexNormals();
      m=new T.Mesh(g,new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.5}));m.visible=false;petals.push(m);air.add(m)}
    m.material.map=tex(kindNow);m.material.needsUpdate=true;m.visible=true;m.u={x:(Math.random()-.5)*3,z:.4+Math.random()*1.6,y:2.4+Math.random()*2.6,v:.55+Math.random()*.5,s:Math.random()*6}}}
  function fall(dt){petals.forEach(function(m){if(!m.visible)return;var u=m.u;u.y-=u.v*dt;u.s+=dt*2;m.position.set(u.x+Math.sin(u.s)*.28,u.y,u.z);m.rotation.set(u.s*.9,u.s*.6,Math.sin(u.s)*.9);if(u.y<-2.8)m.visible=false})}
  var fly=new T.Group(),wings=[];fly.visible=false;air.add(fly);
  (function(){var skin=canvas(128,128,function(x){x.fillStyle='#17100C';x.beginPath();x.moveTo(4,70);x.bezierCurveTo(30,-10,128,-8,122,40);x.bezierCurveTo(118,70,90,72,80,74);x.bezierCurveTo(120,86,96,130,66,122);x.bezierCurveTo(40,116,14,100,4,70);x.fill();x.fillStyle='#EE8A1D';x.beginPath();x.moveTo(16,66);x.bezierCurveTo(40,10,104,6,106,34);x.bezierCurveTo(100,60,60,62,16,66);x.fill();x.fillStyle='#F4B24A';x.beginPath();x.ellipse(62,96,24,16,.3,0,7);x.fill();x.fillStyle='#FFF4DC';[[112,30],[108,46],[84,112],[70,116]].forEach(function(q){x.beginPath();x.arc(q[0],q[1],3,0,7);x.fill()})});
    [1,-1].forEach(function(s){var g=new T.PlaneGeometry(.3,.34);g.translate(.15,0,0);var w=new T.Mesh(g,new T.MeshStandardMaterial({map:skin,alphaTest:.4,side:T.DoubleSide,roughness:.8,emissive:0xffffff,emissiveMap:skin,emissiveIntensity:.25})),h=new T.Group();h.scale.x=s;h.add(w);w.u=s;wings.push(w);fly.add(h)});
    var b=new T.Mesh(new T.SphereGeometry(.02,8,8),new T.MeshStandardMaterial({color:0x120c08}));b.scale.y=6;fly.add(b)})();
  function flutter(t){if(!fly.visible)return;var rest=Math.max(0,Math.sin(t*.22)),f=t*.5;fly.position.set(Math.sin(f)*1.15,1.15+Math.sin(f*1.7)*.42,1.35+Math.cos(f*.8)*.3);fly.rotation.set(-.5,Math.sin(f)*.4,-Math.cos(f)*.6);var a=.25+.95*Math.abs(Math.sin(t*(7-3*rest)));wings.forEach(function(w){w.rotation.y=-a})}
  var want={o:0,glow:1},o=0,drawn=-1,glow=1,spin=0,push=0,shiver=0,drag=null,moved=0,clock=0,last=0,seen=true,running=false,still=matchMedia('(prefers-reduced-motion: reduce)').matches;
  el.tabIndex=0;
  el.onpointerdown=function(e){drag=e.clientX;moved=0;push=0;el.setPointerCapture(e.pointerId)};
  el.onpointermove=function(e){if(drag!==null){push=(e.clientX-drag)*.01;moved+=Math.abs(push);spin+=push;drag=e.clientX}};
  el.onpointerup=function(){if(drag!==null&&moved<.03&&!still){shiver=1;burst(3)}drag=null};
  el.onpointercancel=function(){drag=null};
  el.onkeydown=function(e){var d=e.key==='ArrowLeft'?-.25:e.key==='ArrowRight'?.25:0;if(d){spin+=d;e.preventDefault()}};
  function pose(o){heads.forEach(function(h){var x=Math.max(0,Math.min(1,(o-h.from)/.56));x=x*x*(3-2*x);
      h.tepals.forEach(function(p){shape(p,x)});h.inside.scale.setScalar(.35+.65*x);h.inside.visible=x>.3;h.group.rotation.x=h.tilt+.82*x})}
  function lights(glow){hemi.intensity=(.1+.22*glow)*(skyK<.8?1.5:1);sun.intensity=(.12+1.45*glow)*skyK;back.intensity=.6*glow;r.toneMappingExposure=.5+.5*glow;
    heads.forEach(function(h){h.tepals.forEach(function(p){p.mesh.material.emissiveIntensity=.01+.05*glow})});}
  function paintKind(kind){heads.forEach(function(h){h.tepals.forEach(function(p){var m=p.mesh.material;m.map=m.emissiveMap=m.bumpMap=tex(kind)})});budMat.map=tex(kind)}
  var shots={},kindNow=0;
  /* a small still of the same 3D lilies, at a given stage of bloom */
  function snap(open,kind,W,H){
    W=W||320;H=H||400;var key=[open.toFixed(3),kind,W,H].join();if(shots[key])return shots[key];
    var ratio=r.getPixelRatio(),size=r.getSize(new T.Vector2()),aspect=cam.aspect,ry=plant.rotation.y,rz=plant.rotation.z;
    r.setPixelRatio(1);r.setSize(W,H,false);cam.aspect=W/H;cam.updateProjectionMatrix();
    air.visible=false;sky('gold');paintKind(kind);pose(open);lights(1);plant.rotation.set(0,0,0);r.render(scene,cam);
    var url=el.toDataURL('image/jpeg',.86);
    r.setPixelRatio(ratio);r.setSize(size.x,size.y,false);cam.aspect=aspect;cam.updateProjectionMatrix();
    air.visible=true;sky(skyNow);paintKind(kindNow);plant.rotation.set(0,ry,rz);drawn=-1;pose(o);lights(glow);r.render(scene,cam);
    return shots[key]=url;
  }
  function frame(now){
    if(!seen||document.hidden){running=false;return}
    var dt=Math.min(.05,(now-last)/1000||.016);last=now;if(!still)clock+=dt;
    var w=wrap.clientWidth,h=wrap.clientHeight;
    if(w&&(el.width!==Math.floor(w*r.getPixelRatio())||el.height!==Math.floor(h*r.getPixelRatio()))){r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
    var k=still?1:1-Math.pow(.08,dt);o+=(want.o-o)*k;glow+=(want.glow-glow)*k;
    if(Math.abs(o-drawn)>.002){drawn=o;pose(o)}
    lights(glow);
    if(drag===null){spin+=push;push*=still?0:Math.pow(.04,dt)}
    shiver*=Math.pow(.12,dt);
    plant.rotation.y=spin+(still?0:Math.sin(clock*.35)*.08);plant.rotation.z=still?0:Math.sin(clock*.8)*.006+Math.sin(clock*22)*.02*shiver;
    var night=skyNow==='night';pollen.visible=!night;flies.visible=night;
    if(night){drift(flies,clock,.35,0);flies.material.opacity=.55+.4*Math.sin(clock*1.7)}else{drift(pollen,clock,.12,.12);pollen.material.opacity=.25+.55*glow}
    fall(dt);flutter(clock);
    r.render(scene,cam);requestAnimationFrame(frame);
  }
  function wake(){if(!running&&seen&&!document.hidden){running=true;last=0;requestAnimationFrame(frame)}}
  if(window.IntersectionObserver)new IntersectionObserver(function(x){seen=x[x.length-1].isIntersecting;wake()}).observe(wrap);
  document.addEventListener('visibilitychange',wake);
  el.addEventListener('webglcontextlost',function(e){e.preventDefault()});
  wake();
  return{snap:snap,burst:burst,set:function(open,lit,kind,label,when,butterfly){
    if(kind!==kindNow){kindNow=kind;paintKind(kind)}
    if(when!==skyNow){skyNow=when;sky(when)}
    want.o=open;want.glow=GLOW[lit];fly.visible=!!butterfly;
    el.setAttribute('aria-label',label+'. Drag, or use the arrow keys, to turn it.')}};
}
