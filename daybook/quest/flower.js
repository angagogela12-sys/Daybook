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
/* Everything below is built in code: no image files, so it stays small and works offline. */
function make3d(host){
  if(!window.THREE)return null;
  var T=THREE,r;
  /* a tone curve that keeps crimson crimson (Khronos PBR Neutral); the built-in ones drift red towards orange */
  T.ShaderChunk.tonemapping_pars_fragment=T.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }','vec3 CustomToneMapping(vec3 c){c*=toneMappingExposure;float x=min(c.r,min(c.g,c.b)),o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));if(p<.70)return c;float d=.30,n=1.-d*d/(p+d-.70);c*=n/p;float g=1.-1./(.13*(p-n)+1.);return mix(c,vec3(n),g);}');
  try{r=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'})}catch(e){return null}
  var ratio=Math.min(2,window.devicePixelRatio||1),GL2=r.capabilities.isWebGL2;
  r.setPixelRatio(ratio);r.outputEncoding=T.sRGBEncoding;r.toneMapping=T.CustomToneMapping;r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap;r.shadowMap.autoUpdate=false;
  var el=r.domElement;el.style.cssText='width:100%;height:100%;display:block;touch-action:pan-y;cursor:grab';el.setAttribute('role','img');
  var wrap=document.createElement('div');wrap.className='sc stage';wrap.appendChild(el);host.textContent='';host.appendChild(wrap);
  var scene=new T.Scene(),cam=new T.PerspectiveCamera(34,.8,.1,50);cam.position.set(.04,1.05,8.9);cam.lookAt(.04,.12,0);
  var sun=new T.DirectionalLight(0xffd39a,1),back=new T.DirectionalLight(0xff9a50,1);
  sun.position.set(4.2,4.4,3.4);back.position.set(-3,3.4,-4);scene.add(sun,back);
  sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.008;sun.shadow.normalBias=.03;sun.shadow.radius=3.2;
  var sc_=sun.shadow.camera;sc_.left=sc_.bottom=-3.1;sc_.right=sc_.top=3.1;sc_.near=1;sc_.far=13;
  var plant=new T.Group();scene.add(plant);

  /* ---- helpers ---- */
  function rnd(n){var x=Math.sin(n*127.1)*43758.5453;return x-Math.floor(x)}
  function mix(a,b,k){return a+(b-a)*k}
  function step(a,b,x){x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)}
  var DICE=new Float32Array(65536);for(var di=0,ds=7;di<65536;di++){ds=ds*16807%2147483647;DICE[di]=ds/2147483647}
  function hash(x,y){return DICE[(x&255)|(y&255)<<8]}
  function noise(x,y){var i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);return mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),v)}
  function v3(x,y,z){return new T.Vector3(x,y,z)}
  function lin(c){return new T.Color(c).convertSRGBToLinear()}
  function cv(w,h){var c=document.createElement('canvas');c.width=w;c.height=h;return c}
  function canvas(w,h,draw){var c=cv(w,h);draw(c.getContext('2d'),w,h);var t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=8;return t}
  function shadowed(m){m.castShadow=m.receiveShadow=true;return m}
  /* a height field, w by h, turned into a tangent-space normal map */
  function normals(H,w,h,k){var c=cv(w,h),x=c.getContext('2d'),im=x.createImageData(w,h),d=im.data;
    for(var j=0;j<h;j++)for(var i=0;i<w;i++){var a=H[j*w+Math.max(0,i-1)]-H[j*w+Math.min(w-1,i+1)],b=H[Math.min(h-1,j+1)*w+i]-H[Math.max(0,j-1)*w+i],nx=a*k,ny=b*k,l=1/Math.sqrt(nx*nx+ny*ny+1),q=(j*w+i)*4;d[q]=127.5+127.5*nx*l;d[q+1]=127.5+127.5*ny*l;d[q+2]=127.5+127.5*l;d[q+3]=255}
    x.putImageData(im,0,0);var t=new T.CanvasTexture(c);t.anisotropy=8;return t}
  /* canvas filters are missing in Safari, so blur by hand */
  function blur(c,rad){var w=c.width,h=c.height,x=c.getContext('2d'),im=x.getImageData(0,0,w,h),s=im.data,o=new Float32Array(s),t=new Float32Array(s.length);
    function pass(A,B,n,m,sn,sm){for(var j=0;j<m;j++)for(var q=0;q<4;q++){var sum=0,W=2*rad+1;for(var i=-rad;i<=rad;i++)sum+=A[j*sm+Math.max(0,Math.min(n-1,i))*sn+q];for(i=0;i<n;i++){B[j*sm+i*sn+q]=sum/W;sum+=A[j*sm+Math.min(n-1,i+rad+1)*sn+q]-A[j*sm+Math.max(0,i-rad)*sn+q]}}}
    for(var k=0;k<3;k++){pass(o,t,w,h,4,w*4);pass(t,o,h,w,w*4,4)}s.set(o);x.putImageData(im,0,0)}

  /* ---- light that comes from everywhere: a small room with a window, baked for reflections ---- */
  var SKY={
    gold:{sun:0xfff7ef,back:0xffd9b4,top:'#ECE6DE',mid:'#A09A90',low:'#343C2C',win:'#FFF8EE',k:1,wash:null},
    dawn:{sun:0xfff0ea,back:0xffcfc6,top:'#E9D3DC',mid:'#B58E90',low:'#2D3A28',win:'#FFEDE6',k:.97,wash:['soft-light','rgba(255,205,215,.75)']},
    night:{sun:0xffe2c2,back:0x9db4ff,top:'#36467A',mid:'#26305A',low:'#0E1620',win:'#FFC98C',k:.8,wash:['multiply','#6D80C6']}};
  function envOf(s){
    var w=new T.Scene(),g=new T.SphereGeometry(10,32,24),p=g.attributes.position,c=[],a=lin(s.top),m=lin(s.mid),b=lin(s.low);
    for(var i=0;i<p.count;i++){var y=p.getY(i)/10,q=y>0?m.clone().lerp(a,step(0,.8,y)):m.clone().lerp(b,step(0,.35,-y));c.push(q.r,q.g,q.b)}
    g.setAttribute('color',new T.Float32BufferAttribute(c,3));w.add(new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide,toneMapped:false})));
    [[5,5,4,3.4,4.6,5.5],[-6,4,-3,3,4,2.2],[-5,2,5,2,3,.9]].forEach(function(n){var q=new T.Mesh(new T.PlaneGeometry(n[3],n[4]),new T.MeshBasicMaterial({color:lin(s.win).multiplyScalar(n[5]),side:T.DoubleSide,toneMapped:false}));q.position.set(n[0],n[1],n[2]);q.lookAt(0,0,0);w.add(q)});
    var pm=new T.PMREMGenerator(r),tm=r.toneMapping;r.toneMapping=T.NoToneMapping;var t=pm.fromScene(w,.03).texture;r.toneMapping=tm;pm.dispose();return t;
  }

  /* ---- petal skin: one shared map of veins, speckles and cloudiness; the colours arrive as uniforms ---- */
  var TW=512,TH=1024,skin=(function(){
    var sp=cv(TW,TH),x=sp.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,TW,TH);
    for(var n=0;n<420;n++){var t=.1+Math.pow(rnd(n+31),1.25)*.62,side=(rnd(n+77)-.5)*2,v=side*(.16+.5*Math.sin(Math.PI*Math.min(1,t*1.25))),s=1-step(.35,.75,t)*.65;if(Math.abs(v)<.05)continue;
      x.save();x.translate((v*.5+.5)*TW,(1-t)*TH);x.rotate(v*.35);var R=(2+rnd(n+1)*4.6)*s,g=x.createRadialGradient(0,0,0,0,0,R);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.6,'rgba(255,255,255,.9)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.scale(.8,1.35+rnd(n+2)*.7);x.beginPath();x.arc(0,0,R,0,7);x.fill();x.restore()}
    var S=x.getImageData(0,0,TW,TH).data,H=new Float32Array(TW*TH),c=cv(TW,TH),y=c.getContext('2d'),im=y.createImageData(TW,TH),d=im.data;
    for(var j=0;j<TH;j++){var t2=1-j/TH;for(var i=0;i<TW;i++){var q=j*TW+i,v2=i/TW*2-1,av=Math.abs(v2),bend=v2+(noise(t2*5,av*3)-.5)*.05;
      var vein=noise(bend*24+40,t2*2.2)*.55+noise(bend*62+90,t2*5)*.3+noise(bend*130,t2*16)*.15,cell=noise(i*.33,j*.17),cloud=noise(v2*2.4+7,t2*4+3)*.6+noise(v2*6+2,t2*11)*.4,spk=S[q*4]/255;
      H[q]=vein*.95+cell*.16+spk*.75-1.5*Math.exp(-v2*v2*900)+.6*Math.exp(-Math.pow((av-.075)/.035,2))+.25*noise(v2*5,t2*14);
      d[q*4]=vein*255;d[q*4+1]=spk*255;d[q*4+2]=cloud*255;d[q*4+3]=255}}
    y.putImageData(im,0,0);var data=new T.CanvasTexture(c);data.anisotropy=8;return{data:data,normal:normals(H,TW,TH,1.5)}})();
  var tint={edge:{value:new T.Color},body:{value:new T.Color},deep:{value:new T.Color},dot:{value:new T.Color},pale:{value:0}},glowU={value:1};
  var mats=[];
  /* light through tissue: what a petal or leaf passes on from behind, for both lamps */
  var THROUGH='#if NUM_DIR_LIGHTS>1\nfor(int i=0;i<1;i++){vec3 V=geometry.viewDir,N=geometry.normal;vec3 L0=directionalLights[0].direction,L1=directionalLights[1].direction;'+
    'float a0=saturate(dot(-N,L0))*.42+pow(saturate(dot(V,-normalize(L0+N*.35))),5.)*.5,a1=saturate(dot(-N,L1))*.6+pow(saturate(dot(V,-normalize(L1+N*.3))),4.)*.9;'+
    'reflectedLight.directDiffuse+=(directionalLights[0].color*a0+directionalLights[1].color*a1)*thruColor*THIN;'+
    'float rim=pow(1.-saturate(dot(N,V)),3.);reflectedLight.indirectDiffuse+=thruColor*rim*RIM*uGlow;}\n#endif\n';
  function petalMat(bud){
    var m=new T.MeshStandardMaterial({normalMap:skin.normal,normalScale:new T.Vector2(.55,.55),roughness:.5,side:T.DoubleSide,envMapIntensity:.62});m.bud={value:bud?1:0};
    m.onBeforeCompile=function(s){
      s.uniforms.tSkin={value:skin.data};s.uniforms.cEdge=tint.edge;s.uniforms.cBody=tint.body;s.uniforms.cDeep=tint.deep;s.uniforms.cDot=tint.dot;s.uniforms.uPale=tint.pale;s.uniforms.uBud=m.bud;s.uniforms.uGlow=glowU;
      s.fragmentShader='uniform sampler2D tSkin;uniform vec3 cEdge,cBody,cDeep,cDot;uniform float uPale,uBud,uGlow;vec3 thruColor;float spk;\n'+s.fragmentShader
      .replace('#include <map_fragment>',
        'vec4 sk=texture2D(tSkin,vUv);float v=vUv.x*2.-1.,av=abs(v),t=vUv.y,cl=sk.b-.5,vn=(sk.r-.5)*.5;bool outside=gl_FrontFacing;spk=outside?sk.g*.12:sk.g;'+
        'float inner=1.-smoothstep(.5,1.,av+cl*.30+vn*.4+smoothstep(.78,1.08,t)*.6);'+
        'vec3 c=mix(cEdge,cBody,inner);'+
        'c=mix(c,cDeep,(1.-uPale*.55)*smoothstep(.55,0.,av+cl*.3+vn*.25)*smoothstep(1.,.25,t)*smoothstep(.0,.2,t)*.72);'+
        'c*=1.+vn*.34+cl*.16;c=mix(c,cBody*1.04,smoothstep(.55,.8,sk.r)*.06);'+
        'vec3 lime=vec3(.40,.50,.085),straw=vec3(.80,.62,.22);'+
        'c=mix(c,mix(lime,mix(straw,cEdge,.5),smoothstep(.1,.6,t)),smoothstep(.075,.012,av)*smoothstep(1.,.3,t)*.8);'+
        'c=mix(c,lime*1.1,smoothstep(.27,.05,t+av*.10+cl*.08)*.92);'+
        'if(outside){c=mix(c,cEdge*.94,.42);c=mix(c,vec3(.33,.43,.13),smoothstep(.2,.0,av+cl*.12)*smoothstep(1.05,.2,t)*.62);}'+
        'c=mix(c,vec3(.30,.40,.10)*(1.+vn*.5),uBud*(.24+.5*smoothstep(.45,.0,t)+.3*smoothstep(.22,.0,av)));'+
        'c=mix(c,cDot,smoothstep(.2,.6,spk)*.95*(1.-uPale*.72)*(1.-uBud*.7));'+
        'float ao=mix(.34,1.,smoothstep(.0,.42,t));if(outside)ao=1.;ao*=1.-uPale*.34;diffuseColor.rgb=clamp(c,0.,1.)*ao;'+
        'thruColor=pow(clamp(c,0.,1.),vec3(1.25))*ao*(1.-smoothstep(.2,.8,spk)*.6)*(1.-.25*smoothstep(.5,.75,sk.r));')
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=roughness+(.5-sk.b)*.18-spk*.12;')
      .replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n'+THROUGH.replace('THIN','.62').replace('RIM','.12'))};
    mats.push(m);return m}

  /* ---- petals ---- */
  var NU=56,NV=26;
  function grid(nu,nv){var g=new T.BufferGeometry(),uv=[],ix=[];for(var j=0;j<=nu;j++)for(var i=0;i<=nv;i++)uv.push(i/nv,j/nu);
    for(j=0;j<nu;j++)for(i=0;i<nv;i++){var a=j*(nv+1)+i,b=a+1,c=a+nv+1,d=c+1;ix.push(a,b,d,a,d,c)}
    g.setAttribute('position',new T.BufferAttribute(new Float32Array((nu+1)*(nv+1)*3),3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.nu=nu;g.nv=nv;return g}
  /* where the point (t along, v across) of petal p sits when the flower is open by o */
  function spine(p,o,n){
    var L=p.len,rr=.045,cr=.045,yy=0,line=[];
    for(var i=0;i<=n;i++){var u=i/n,shut=.36*Math.cos(Math.PI*Math.pow(u,.92)),wide=mix(.5,p.inner?1.02:1.12,step(0,.55,u))+p.curl*1.75*Math.pow(u,2.7),phi=mix(shut,wide,o);line.push([rr,yy,phi,cr]);cr=Math.max(.01,cr+Math.sin(shut)*L/n);rr=Math.max(.012,rr+Math.sin(phi)*L/n);yy+=Math.cos(phi)*L/n}
    return line}
  function place(p,o,line,t,v,out){
    var f=t*(line.length-1),i=Math.min(line.length-2,Math.floor(f)),k=f-i,a=line[i],b=line[i+1],R=mix(a[0],b[0],k),Y=mix(a[1],b[1],k),phi=mix(a[2],b[2],k),S=mix(a[3],b[3],k);
    var wid=Math.pow(Math.max(0,Math.sin(Math.PI*(Math.pow(t,p.inner?.82:.9)*.9+.075))),.86)*(1-Math.pow(t,14)),w=mix(S*(p.inner?1.02:1.2),p.wide*wid+.012*(1-t),o);
    var kap=mix(1/Math.max(.03,mix(S,R,o)),mix(1.9,-.8,step(0,.9,t)),Math.pow(o,.8)),th=v*w*kap,lat=Math.abs(kap)<.01?v*w:Math.sin(th)/kap,dep=Math.abs(kap)<.01?0:(1-Math.cos(th))/kap;
    var s=v<0?1:2.3,av=Math.abs(v),e=Math.pow(av,2.4)*Math.sin(Math.PI*Math.min(1,t*1.04))*o;
    dep+=e*p.wave*1.35*(Math.sin(t*15+p.seed*s*3)*.062+Math.sin(t*31+p.seed*5*s)*.026+Math.sin(t*7.3+p.seed*7*s)*.05);
    dep-=o*wid*(.045*Math.exp(-v*v*70)-.03*Math.exp(-Math.pow((av-.2)/.12,2)));
    dep+=o*(noise(t*3+p.seed*9,v*1.6+p.seed)-.5)*.1*wid*t;
    var tw=o*p.twist*t*t,cs=Math.cos(tw),sn=Math.sin(tw),l=lat*cs-dep*sn,q=lat*sn+dep*cs;q-=p.inner?0:mix(.05*Math.sin(Math.PI*Math.min(1,t*.96+.04)),.05+.07*t,o);l+=o*p.lean*t*t;
    var rad=R-Math.cos(phi)*q,sa=p.sa,ca=p.ca;out.set(sa*rad+ca*l,Y+Math.sin(phi)*q,ca*rad-sa*l);return out}
  var tmp=v3(0,0,0);
  function shape(p,o){
    var g=p.mesh.geometry,pos=g.attributes.position,line=p.line=spine(p,o,g.nu),n=0;
    for(var j=0;j<=g.nu;j++)for(var i=0;i<=g.nv;i++){place(p,o,line,j/g.nu,i/g.nv*2-1,tmp);pos.setXYZ(n++,tmp.x,tmp.y,tmp.z)}
    pos.needsUpdate=true;g.computeVertexNormals()}

  /* ---- the middle: filaments, swinging anthers dusted with pollen, a three-lobed stigma ---- */
  var fil=new T.MeshStandardMaterial({color:lin('#D3DE8C'),roughness:.42}),style=new T.MeshStandardMaterial({color:lin('#B9CB72'),roughness:.38}),stig=new T.MeshPhysicalMaterial({color:lin('#7C4A5C'),roughness:.32,clearcoat:.8,clearcoatRoughness:.2}),
    dust=(function(){var H=new Float32Array(128*128);for(var i=0;i<H.length;i++)H[i]=rnd(i)*.7+noise(i%128*.3,Math.floor(i/128)*.3);var t=normals(H,128,128,2.6);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(3,2);return t})(),
    anther=new T.MeshStandardMaterial({color:lin('#A2430F'),roughness:.98,normalMap:dust,envMapIntensity:.5});
  mats.push(fil,style,stig,anther);
  var antherG=(function(){var g=new T.SphereGeometry(1,28,18),p=g.attributes.position;for(var i=0;i<p.count;i++){var x=p.getX(i),y=p.getY(i),z=p.getZ(i),n=1+(rnd(i)-.5)*.1,groove=1-.38*Math.exp(-z*z*14)*(y>0?1:.4);p.setXYZ(i,x*.155,(y*.034*groove*n)-x*x*.045,z*.04*n)}g.computeVertexNormals();return g})();
  function taper(pts,r0,r1,m,seg){var c=new T.CatmullRomCurve3(pts),g=new T.TubeGeometry(c,seg||32,1,9),p=g.attributes.position,q=v3(0,0,0);for(var i=0;i<p.count;i++){var u=Math.floor(i/10)/(seg||32),k=mix(r0,r1,u);c.getPointAt(Math.min(1,u),q);p.setXYZ(i,q.x+(p.getX(i)-q.x)*k,q.y+(p.getY(i)-q.y)*k,q.z+(p.getZ(i)-q.z)*k)}return shadowed(new T.Mesh(g,m))}
  function makeHead(seed,small){
    var head=new T.Group(),m=petalMat(small),tepals=[0,1,2,3,4,5].map(function(i){
      var inner=i%2===0,a=i*Math.PI/3+(rnd(seed+i)-.5)*(small?.05:.2),mesh=shadowed(new T.Mesh(small?grid(24,10):grid(NU,NV),m));mesh.frustumCulled=false;head.add(mesh);
      return{mesh:mesh,sa:Math.sin(a),ca:Math.cos(a),inner:inner,seed:rnd(seed+i+40)*6+.5,len:(inner?2.32:2.26)*(.94+rnd(seed+i+9)*.12),wide:(inner?.62:.415)*(.95+rnd(seed+i+3)*.1),twist:(rnd(seed+i+17)-.5)*.6,lean:(rnd(seed+i+61)-.5)*.3,curl:.86+rnd(seed+i+23)*.36,wave:inner?1.05:.6}});
    var inside=new T.Group();head.add(inside);
    if(!small){for(var i=0;i<6;i++){var az=i*Math.PI/3+.52+(rnd(seed+i)-.5)*.3,sp=.5+rnd(seed+i+2)*.34,top=1.36+rnd(seed+i+4)*.32,end=v3(Math.sin(az)*sp,top,Math.cos(az)*sp);
        inside.add(taper([v3(Math.sin(az)*.03,.05,Math.cos(az)*.03),v3(end.x*.2,top*.42,end.z*.2),v3(end.x*.58,top*.82,end.z*.58),end],.021,.0085,fil));
        var an=shadowed(new T.Mesh(antherG,anther));an.position.copy(end);an.position.y+=.02;an.rotation.set((rnd(i+seed)-.5)*.9,az+1.57+(rnd(i+seed+8)-.5)*.9,(rnd(i+seed+5)-.5)*.8);inside.add(an)}
      var e=v3(.1,1.86,.13);inside.add(taper([v3(0,.05,0),v3(-.02,.7,0),v3(.03,1.4,.04),e],.034,.024,style));
      for(i=0;i<3;i++){var lobe=shadowed(new T.Mesh(new T.SphereGeometry(.043,18,14),stig));lobe.scale.set(1,.72,1.25);lobe.position.set(e.x+Math.sin(i*2.094)*.034,e.y+.012,e.z+Math.cos(i*2.094)*.034);lobe.rotation.y=i*2.094;inside.add(lobe)}}
    return{group:head,tepals:tepals,inside:inside,mat:m}}

  /* ---- everything green, and the daisies: grown piece by piece, then welded into a few meshes ---- */
  function Weld(){this.p=[];this.n=[];this.u=[];this.c=[];this.x=[]}
  Weld.prototype.add=function(g,m,col){var o=this.p.length/3,P=g.attributes.position,N=g.attributes.normal,U=g.attributes.uv,nm=new T.Matrix3().getNormalMatrix(m),a=v3(0,0,0);
    for(var i=0;i<P.count;i++){a.fromBufferAttribute(P,i).applyMatrix4(m);this.p.push(a.x,a.y,a.z);a.fromBufferAttribute(N,i).applyMatrix3(nm).normalize();this.n.push(a.x,a.y,a.z);this.u.push(U.getX(i),U.getY(i));var c=typeof col==='function'?col(U.getX(i),U.getY(i)):col;this.c.push(c.r,c.g,c.b)}
    for(i=0;i<g.index.count;i++)this.x.push(o+g.index.getX(i))};
  Weld.prototype.mesh=function(m){var g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));g.setAttribute('uv',new T.Float32BufferAttribute(this.u,2));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));g.setIndex(this.x);return shadowed(new T.Mesh(g,m))};
  function M(pos,rot,s){return new T.Matrix4().compose(pos,rot instanceof T.Quaternion?rot:new T.Quaternion().setFromEuler(new T.Euler(rot[0],rot[1],rot[2],'YXZ')),v3(s,s,s))}
  function thin(o,normal,k,thinness,rim,dapple){var m=new T.MeshStandardMaterial(Object.assign({vertexColors:true,side:T.DoubleSide,normalMap:normal,normalScale:new T.Vector2(k,k)},o));
    m.onBeforeCompile=function(s){s.uniforms.uGlow=glowU;s.uniforms.tSkin={value:skin.data};s.fragmentShader='uniform float uGlow;uniform sampler2D tSkin;vec3 thruColor;\n'+s.fragmentShader
      .replace('#include <color_fragment>','#include <color_fragment>\n'+(dapple?'vec4 sk=texture2D(tSkin,vUv);float rib=smoothstep(.05,.0,abs(vUv.x-.5));diffuseColor.rgb*=.78+sk.b*.44+(sk.r-.5)*.3;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.5+vec3(.02,.03,.0),rib*.55);if(!gl_FrontFacing)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.24,.10),.35);':'')+'thruColor='+(dapple?'diffuseColor.rgb*vec3(1.5,1.55,.5)':'diffuseColor.rgb')+';')
      .replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n'+THROUGH.replace('THIN',thinness).replace('RIM',rim))};
    m.customProgramCacheKey=function(){return 'thin'+thinness+rim+!!dapple};mats.push(m);return m}
  var ribs=(function(){var w=128,h=256,H=new Float32Array(w*h);for(var j=0;j<h;j++)for(var i=0;i<w;i++){var v=i/w*2-1;H[j*w+i]=.5*Math.sin(v*44+noise(j*.03,3)*.8)*(.5+noise(v*9,j*.02))+.7*noise(i*.3,j*.05)-2.2*Math.exp(-v*v*260)}return normals(H,w,h,.8)})();
  var leafM=thin({roughness:.4,envMapIntensity:.75},ribs,.28,'.75','.10',true),stemM=thin({roughness:.45,envMapIntensity:.7},ribs,.25,'.0','.16',true),rayM=thin({roughness:.62,envMapIntensity:.75},ribs,.4,'.6','.12',false),eyeM=thin({roughness:.9,envMapIntensity:.5},dust,.3,'.0','.05',false);
  var GREENS=['#3F6A24','#4E7C2B','#2F5522','#5C8431','#365F2C'].map(lin);
  function lance(len,wid,rise,arc,fold,twist,nu){
    var g=grid(nu||18,6),p=g.attributes.position,r0=0,y0=0,n=0;
    for(var j=0;j<=g.nu;j++){var u=j/g.nu,phi=rise+arc*Math.pow(u,1.35),w=wid*Math.pow(Math.sin(Math.PI*(Math.pow(u,.68)*.935+.05)),.92),tw=twist*u;
      for(var i=0;i<=6;i++){var v=i/3-1,x=v*w,d=fold*Math.abs(v)*w+.06*w*Math.sin(u*11+twist*9)*v*v,a=x*Math.cos(tw)-d*Math.sin(tw),b=x*Math.sin(tw)+d*Math.cos(tw);p.setXYZ(n++,a,y0+Math.sin(phi)*b,r0-Math.cos(phi)*b)}
      r0+=Math.sin(phi)*len/g.nu;y0+=Math.cos(phi)*len/g.nu}
    g.computeVertexNormals();return g}
  var leaves=new Weld,stems=new Weld,rays=new Weld,eyes=new Weld,I4=new T.Matrix4();
  function stem(pts,r0,r1,col){var m=taper(pts,r0,r1,stemM,36);m.geometry.computeVertexNormals();stems.add(m.geometry,I4,col||GREENS[1]);return new T.CatmullRomCurve3(pts)}
  function dress(curve,from,to,n,size,seed){for(var i=0;i<n;i++){var u=mix(from,to,(i+rnd(seed+i)*.5)/n),q=curve.getPointAt(u),k=.6+.55*Math.sin(Math.PI*Math.min(1,.18+(u-from)/(to-from)*.8));
    leaves.add(lance(size*k*(.85+rnd(seed+i+5)*.35),size*.105*(.85+rnd(seed+i+7)*.4),.45+rnd(seed+i+2)*.45,.7+rnd(seed+i+3)*1.1,.32,(rnd(seed+i+4)-.5)*1.1),M(q,[0,seed+i*2.4,0],1),GREENS[Math.floor(rnd(seed+i+6)*5)])}}
  /* [x, y, z, size, tilt, roll, turn, opens from] */
  var heads=[[-.28,-.78,.85,.82,.3,.16,0,0],[-.86,.7,-.1,.68,.22,.42,.5,.22],[1.0,.14,.05,.7,.18,-.55,-.4,.44]].map(function(q,i){
    var h=makeHead(i*11+2);h.group.position.set(q[0],q[1],q[2]);h.group.scale.setScalar(q[3]);h.tilt=q[4];h.turn=q[6];h.roll=q[5];h.group.rotation.set(q[4],q[6],q[5]);h.from=q[7];plant.add(h.group);
    var c=stem([v3(q[0],q[1]+.03,q[2]),v3(q[0]-(i?q[5]*-.1:0),q[1]-.28,q[2]-.12),v3(q[0]*.55,q[1]-1,q[2]-.55),v3(q[0]*.2,-3.3,-.35)],.05,.074);dress(c,.2,.98,i?11:7,i?.95:.8,i*20+5);return h});
  [[.42,1.02,.18,.46,.12,-.2,.3],[1.22,.98,-.6,.34,.1,-.5,1.1],[-.12,1.42,-.75,.3,.1,.16,2]].forEach(function(b,i){
    var h=makeHead(60+i*13,true);h.group.position.set(b[0],b[1],b[2]);h.group.scale.setScalar(b[3]);h.group.rotation.set(b[4],b[6],b[5]);h.tepals.forEach(function(p){p.curl=1;p.twist=0;shape(p,.0)});h.inside.visible=false;plant.add(h.group);
    var c=stem([v3(b[0],b[1]+.02,b[2]),v3(b[0]*.92,b[1]-.35,b[2]-.05),v3(b[0]*.5,b[1]-1.5,b[2]-.5),v3(0,-3.2,-.5)],.026,.05);dress(c,.1,.7,8,.6,i*17+90)});
  for(var j=0;j<9;j++){var sx=(j-4)*.52+(rnd(j)-.5)*.3,sz=-1.05-rnd(j+4)*.8,hy=.2+rnd(j+9)*1.1,cu=stem([v3(sx*1.15,hy,sz),v3(sx*1.05,hy-1,sz-.05),v3(sx*.8,-3.4,sz)],.02,.045,GREENS[2]);dress(cu,.0,.85,15,1.05,j*31+200)}
  for(j=0;j<16;j++){leaves.add(lance(1.3+rnd(j+3)*.8,.12+rnd(j+5)*.05,.15+rnd(j+6)*.4,.6+rnd(j+7)*.9,.3,(rnd(j+8)-.5)*1.4),M(v3((rnd(j+300)-.5)*3.4,-2.7+rnd(j+310)*.7,-.5+rnd(j+320)*.7),[0,rnd(j+330)*6.3,0],1),GREENS[j%5])}
  /* daisies */
  var cream=lin('#FFFDF8'),blush=lin('#EBD9C0');
  function daisy(x,y,z,s,rx,ry,seed){
    var face=M(v3(x,y,z),[rx,ry,seed],s),m=new T.Matrix4();
    for(var row=0;row<2;row++)for(var i=0,n=row?15:18;i<n;i++){var a=(i+row*.5)/n*Math.PI*2+(rnd(seed+i+row*30)-.5)*.13,L=(row?.98:1.08)*(.92+rnd(seed+i+3+row*9)*.14),g=grid(8,4),p=g.attributes.position,q=0,lift=row?.34:.14,fall=.5+rnd(seed*3+i+row)*.45;
      for(var u=0;u<=8;u++)for(var v=0;v<=4;v++){var t=u/8,k=v/2-1,w=.125*Math.pow(Math.sin(Math.PI*Math.min(.88,.12+t*.8)),.55)*(t===1?.5:1),d=.24+t*L*.78;p.setXYZ(q++,k*w,d,lift*t-fall*t*t*.42+(.035*k*k-.022*Math.cos(k*5))*Math.sin(Math.PI*Math.min(1,t+.1))-row*-.03)}
      g.computeVertexNormals();rays.add(g,m.copy(face).multiply(new T.Matrix4().makeRotationZ(a)),function(_,t){return t<.25?blush:cream})}
    var ball=new T.SphereGeometry(1,6,5),y1=lin('#F2C21C'),y2=lin('#B87706');
    for(i=0;i<120;i++){var f=Math.sqrt((i+.5)/120),b=i*2.39996,sc=.031+.012*f;eyes.add(ball,m.copy(face).multiply(M(v3(Math.cos(b)*f*.29,Math.sin(b)*f*.29,.15*(1-f*f)+.05),[0,0,0],sc)),f<.42?y2.clone().lerp(y1,f*1.4):y1)}
    var c=stem([v3(x,y,z-.01*s),v3(x-Math.sin(ry)*.12,y-.22*s-.08,z-.16),v3(x*.92,y-.9,z-.25),v3(x*.8,-3.3,z-.2)],.017,.026,GREENS[1])}
  daisy(.62,1.52,-.72,.27,-.35,.1,1);daisy(1.02,1.76,-.95,.21,-.2,-.35,2);daisy(-1.42,-.42,-.35,.27,-.3,.3,3);daisy(1.36,-1.16,-.05,.27,-.35,-.25,4);daisy(-1.2,-1.42,.1,.19,-.5,.4,5);
  plant.add(leaves.mesh(leafM),stems.mesh(stemM),rays.mesh(rayM),eyes.mesh(eyeM));

  /* ---- dew ---- */
  var dewM=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uGlow:glowU},vertexShader:'varying vec3 n,e;void main(){vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);n=normalize(normalMatrix*mat3(instanceMatrix)*normal);e=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
    fragmentShader:'varying vec3 n,e;uniform float uGlow;void main(){vec3 N=normalize(n);float f=1.-max(0.,dot(N,e));float hi=smoothstep(.965,.99,dot(N,normalize(vec3(.42,.62,.66))));float pool=smoothstep(.1,.95,dot(N,normalize(vec3(-.5,-.62,.45))));vec3 c=mix(vec3(.12,.05,.05),vec3(1.,.95,.86),clamp(pool*.75+hi+f*f*.5,0.,1.));gl_FragColor=vec4(c,clamp(hi+pool*.34+.10+pow(f,2.5)*.34,0.,1.)*(.35+.65*uGlow));}'});
  heads.forEach(function(h,i){var d=h.dew=new T.InstancedMesh(new T.SphereGeometry(1,16,12),dewM,i?14:30);d.frustumCulled=false;d.at=[];for(var k=0;k<d.count;k++)d.at.push({p:h.tepals[k%6],t:.36+rnd(k*3+i)*.5,v:(rnd(k*5+i+2)-.5)*1.25,s:.011+Math.pow(rnd(k+i+4),3)*.03});h.group.add(d)});
  var A=v3(0,0,0),Bv=v3(0,0,0),Cv=v3(0,0,0),Q=new T.Quaternion,UP=v3(0,0,1);
  function wet(h,o){var d=h.dew,m=new T.Matrix4();d.at.forEach(function(q,k){place(q.p,o,q.p.line,q.t,q.v,A);place(q.p,o,q.p.line,q.t+.012,q.v,Bv);place(q.p,o,q.p.line,q.t,q.v+.03,Cv);Bv.sub(A);Cv.sub(A);Cv.cross(Bv).normalize();Q.setFromUnitVectors(UP,Cv);A.addScaledVector(Cv,q.s*.28);m.compose(A,Q,Bv.set(q.s,q.s*1.12,q.s*.62));d.setMatrixAt(k,m)});d.instanceMatrix.needsUpdate=true;d.visible=o>.12}

  /* ---- the garden behind, out of focus ---- */
  function garden(s){
    var W=300,H=375,c=cv(W,H),x=c.getContext('2d'),g=x.createLinearGradient(W,0,W*.15,H);[[0,'#F4DDB4'],[.22,'#CBA878'],[.5,'#7D7348'],[.78,'#2F3D1E'],[1,'#141C10']].forEach(function(q){g.addColorStop(q[0],q[1])});x.fillStyle=g;x.fillRect(0,0,W,H);
    function blobs(n,seed,draw){for(var i=0;i<n;i++)draw(function(k){return rnd(seed+i*7.3+k)})}
    blobs(90,11,function(q){x.fillStyle=['#2C4A1D','#48692A','#6F8A38','#1B2D14','#8C9A48'][Math.floor(q(1)*5)];x.globalAlpha=.75;x.beginPath();x.ellipse(q(2)*W,H*(.28+q(3)*.8),4+q(4)*7,22+q(5)*36,(q(6)-.5)*1.9,0,7);x.fill()});
    blobs(34,400,function(q){x.fillStyle=['#E58FA2','#F6E6D2','#C22F5C','#F0A85A','#DE6C86'][Math.floor(q(1)*5)];x.globalAlpha=.85;var cx=q(2)*W,cy=H*(.2+q(3)*.55),R=5+q(4)*9;for(var k=0;k<5;k++){x.beginPath();x.ellipse(cx+Math.cos(k*1.26)*R*.7,cy+Math.sin(k*1.26)*R*.55,R*.62,R*.45,k*1.26,0,7);x.fill()}});
    x.globalAlpha=1;blur(c,6);
    /* sun through leaves: soft-edged discs with a brighter rim, like a real lens */
    x.globalCompositeOperation='lighter';blobs(46,900,function(q){var cx=W*(.12+.95*Math.pow(q(1),.7)),cy=H*Math.pow(q(2),1.5)*.78,R=4+q(3)*15,a=(.05+q(4)*.17)*(1-cy/H*.6),d=x.createRadialGradient(cx,cy,0,cx,cy,R),col=['255,214,140','255,190,120','255,236,190','220,226,130'][Math.floor(q(5)*4)];d.addColorStop(0,'rgba('+col+','+a*.7+')');d.addColorStop(.82,'rgba('+col+','+a+')');d.addColorStop(1,'rgba('+col+',0)');x.fillStyle=d;x.fillRect(cx-R,cy-R,2*R,2*R)});
    x.globalCompositeOperation='source-over';blur(c,1);
    if(s.wash){x.globalCompositeOperation=s.wash[0];x.fillStyle=s.wash[1];x.fillRect(0,0,W,H);x.globalCompositeOperation='source-over'}
    var t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.minFilter=T.LinearFilter;t.generateMipmaps=false;return t}
  var skyNow='gold',skyK=1;
  function sky(n){var s=SKY[n];if(!s.tex){s.tex=garden(s);s.env=envOf(s)}scene.background=s.tex;scene.environment=s.env;sun.color.setHex(s.sun).convertSRGBToLinear();back.color.setHex(s.back).convertSRGBToLinear();skyK=s.k}
  sky('gold');

  /* ---- the camera: soft highlights, a little falloff at the edges, a gentle grade ---- */
  var post=null;
  if(GL2)try{(function(){
    var o={minFilter:T.LinearFilter,magFilter:T.LinearFilter,format:T.RGBAFormat,stencilBuffer:false},main_=new T.WebGLMultisampleRenderTarget(4,4,o),p1=new T.WebGLRenderTarget(4,4,Object.assign({depthBuffer:false},o)),p2=p1.clone();main_.samples=4;main_.texture.encoding=T.sRGBEncoding;
    var vs='varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}',cam2=new T.OrthographicCamera(-1,1,1,-1,0,1),quad=new T.Mesh(new T.PlaneGeometry(2,2)),sc2=new T.Scene();quad.frustumCulled=false;sc2.add(quad);
    var soft=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{t:{value:null},d:{value:new T.Vector2}},vertexShader:vs,fragmentShader:'varying vec2 q;uniform sampler2D t;uniform vec2 d;void main(){vec4 c=texture2D(t,q)*.16;for(int i=1;i<6;i++){float f=float(i),w=.168*exp(-f*f/11.);c+=(texture2D(t,q+d*f*1.5)+texture2D(t,q-d*f*1.5))*w;}gl_FragColor=vec4(c.rgb/c.a,1.);}'});
    var fin=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{t:{value:main_.texture},b:{value:p1.texture},g:glowU},vertexShader:vs,fragmentShader:'varying vec2 q;uniform sampler2D t,b;uniform float g;void main(){vec3 c=texture2D(t,q).rgb,s=texture2D(b,q).rgb;vec2 e=(q-vec2(.5,.47))*vec2(1.,.92);float r=dot(e,e);c=mix(c,s,smoothstep(.17,.44,r)*.75);vec3 h=max(s-.5,0.)*.62;c=1.-(1.-c)*(1.-h);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.08);c=mix(c,c*c*(3.-2.*c),.26);c+=vec3(.012,.004,-.012)*(l-.4);c*=(1.-smoothstep(.14,.62,r)*.5)*mix(.78,1.,smoothstep(0.,.8,g));c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,mix(.72,1.,g));gl_FragColor=vec4(clamp(c,0.,1.),1.);}'});
    function pass(m,to){quad.material=m;r.setRenderTarget(to);r.render(sc2,cam2)}
    post=function(){var s=r.getDrawingBufferSize(new T.Vector2),w=s.x,h=s.y,k=Math.max(1,Math.round(h/260));if(main_.width!==w||main_.height!==h){main_.setSize(w,h);p1.setSize(Math.ceil(w/k),Math.ceil(h/k));p2.setSize(p1.width,p1.height)}
      r.setRenderTarget(main_);r.render(scene,cam);soft.uniforms.t.value=main_.texture;soft.uniforms.d.value.set(1/p1.width,0);pass(soft,p2);soft.uniforms.t.value=p2.texture;soft.uniforms.d.value.set(0,1/p1.height);pass(soft,p1);pass(fin,null)};
  })()}catch(e){post=null}
  function draw(){
    /* the garden slides a little slower than the flowers, and is cropped, never stretched */
    var b=scene.background,a=cam.aspect/.8,w=.86*Math.min(1,a),h=.86*Math.min(1,1/a);b.repeat.set(w,h);b.offset.set((1-w)/2+Math.sin(plant.rotation.y)*.065,(1-h)*.6);
    if(post)post();else r.render(scene,cam)}
  /* things in the air: pollen by day, fireflies by night, petals when a session lands, a butterfly on a streak */
  var air=new T.Group();scene.add(air);
  var mote=canvas(64,64,function(x){var g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,240,190,.7)');g.addColorStop(1,'rgba(255,220,140,0)');x.fillStyle=g;x.fillRect(0,0,64,64)});
  function specks(n,size,color){var g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));var p=new T.Points(g,new T.PointsMaterial({map:mote,size:size,color:color,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));p.frustumCulled=false;air.add(p);return p}
  var pollen=specks(46,.05,0xffdf9a),flies=specks(18,.17,0xd9ff7a);
  function drift(p,t,sx,rise){var a=p.geometry.attributes.position;for(var i=0;i<a.count;i++){var y=((rnd(i+3)*5+t*rise*(.4+rnd(i+8)))%5)-2.5;a.setXYZ(i,(rnd(i+1)-.5)*4.4+Math.sin(t*.4*(1+rnd(i))+i)*sx,rise?y:(rnd(i+3)-.5)*4+Math.cos(t*.3+i*2)*sx,-.6+rnd(i+5)*2.6)}a.needsUpdate=true}
  var petals=[],fallM=petalMat(false);
  function burst(n){if(still)return;for(var i=0;i<n;i++){var m=petals[i];
    if(!m){var g=new T.PlaneGeometry(.2,.34,4,6),q=g.attributes.position;for(var j=0;j<q.count;j++){var u=q.getY(j)/.34+.5,v=q.getX(j)*2/.2;q.setX(j,q.getX(j)*Math.pow(Math.sin(Math.PI*(.12+u*.8)),.8));q.setZ(j,.05*v*v+.09*u*u)}g.computeVertexNormals();
      m=new T.Mesh(g,fallM);m.visible=false;petals.push(m);air.add(m)}
    m.visible=true;m.u={x:(Math.random()-.5)*3,z:.4+Math.random()*1.6,y:2.4+Math.random()*2.6,v:.55+Math.random()*.5,s:Math.random()*6}}}
  function fall(dt){petals.forEach(function(m){if(!m.visible)return;var u=m.u;u.y-=u.v*dt;u.s+=dt*2;m.position.set(u.x+Math.sin(u.s)*.28,u.y,u.z);m.rotation.set(u.s*.9,u.s*.6,Math.sin(u.s)*.9);if(u.y<-2.8)m.visible=false})}
  var fly=new T.Group(),wings=[];fly.visible=false;air.add(fly);
  (function(){var skin=canvas(128,128,function(x){x.fillStyle='#17100C';x.beginPath();x.moveTo(4,70);x.bezierCurveTo(30,-10,128,-8,122,40);x.bezierCurveTo(118,70,90,72,80,74);x.bezierCurveTo(120,86,96,130,66,122);x.bezierCurveTo(40,116,14,100,4,70);x.fill();x.fillStyle='#EE8A1D';x.beginPath();x.moveTo(16,66);x.bezierCurveTo(40,10,104,6,106,34);x.bezierCurveTo(100,60,60,62,16,66);x.fill();x.fillStyle='#F4B24A';x.beginPath();x.ellipse(62,96,24,16,.3,0,7);x.fill();x.fillStyle='#FFF4DC';[[112,30],[108,46],[84,112],[70,116]].forEach(function(q){x.beginPath();x.arc(q[0],q[1],3,0,7);x.fill()})});
    [1,-1].forEach(function(s){var g=new T.PlaneGeometry(.3,.34);g.translate(.15,0,0);var w=new T.Mesh(g,new T.MeshStandardMaterial({map:skin,alphaTest:.4,side:T.DoubleSide,roughness:.8,emissive:0xffffff,emissiveMap:skin,emissiveIntensity:.12})),h=new T.Group();h.scale.x=s;h.add(w);w.u=s;wings.push(w);fly.add(h)});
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
      h.tepals.forEach(function(p){shape(p,x)});wet(h,x);h.inside.scale.setScalar(.35+.65*x);h.inside.visible=x>.3;h.mat.bud.value=Math.pow(1-x,2)*.85;h.lift=h.tilt+.82*x;h.group.rotation.x=h.lift})}
  function lights(glow){sun.intensity=(.1+1.5*glow)*skyK;back.intensity=(.08+.95*glow)*skyK;r.toneMappingExposure=.66+.34*glow;glowU.value=glow;
    mats.forEach(function(m){if(m.base===undefined)m.base=m.envMapIntensity;m.envMapIntensity=m.base*(.3+.6*glow)*(skyK<.9?1.25:1)})}
  function paintKind(kind){var k=KINDS[kind];['edge','body','deep','dot'].forEach(function(c){tint[c].value.set(k[c]).convertSRGBToLinear()});tint.pale.value=kind===2?1:0;anther.color.set(kind===2||kind===3?'#6E2408':'#8A3508').convertSRGBToLinear()}
  paintKind(0);
  var shots={},kindNow=0,slow=.016,count=0,away=false,odd=0,lazy=2,queue=[];
  /* a small still of the same 3D lilies, at a given stage of bloom */
  function snap(open,kind,W,H){
    W=W||320;H=H||400;var key=[open.toFixed(3),kind,W,H].join();if(shots[key])return shots[key];
    away=true;r.setPixelRatio(1);r.setSize(W,H,false);cam.aspect=W/H;cam.updateProjectionMatrix();
    air.visible=false;sky('gold');paintKind(kind);if(Math.abs(open-drawn)>.0005){drawn=open;pose(open)}lights(1);plant.rotation.set(0,0,0);
    heads.forEach(function(h){h.group.rotation.x=h.lift;h.group.rotation.z=h.roll});r.shadowMap.needsUpdate=true;draw();
    shots[key]=el.toDataURL('image/jpeg',.88);
    /* put the live flower back before anyone can see the still in its place */
    if(wrap.clientWidth){home();drawn=o;pose(o);lights(glow);plant.rotation.y=spin;r.shadowMap.needsUpdate=true;draw()}
    return shots[key];
  }
  /* stills for the film roll and garden, one at a time so the page never stalls */
  function picture(img,open,kind){var s=shots[[open.toFixed(3),kind,320,400].join()];if(s){img.src=s;return}img.src='data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';queue.push([img,open,kind]);if(queue.length===1)setTimeout(next,30)}
  function next(){
    queue=queue.filter(function(q){return q[0].isConnected});if(!queue.length)return;
    var i=Math.max(0,queue.findIndex(function(q){return q[0].offsetParent})),q=queue.splice(i,1)[0];/* what is on screen comes first */
    q[0].src=snap(q[1],q[2]);if(queue.length)setTimeout(next,45)}
  function home(){away=false;r.setPixelRatio(ratio);r.setSize(wrap.clientWidth||1,wrap.clientHeight||1,false);cam.aspect=(wrap.clientWidth||4)/(wrap.clientHeight||5);cam.updateProjectionMatrix();air.visible=true;sky(skyNow);paintKind(kindNow);drawn=-1}
  function frame(now){
    if(!seen||document.hidden){running=false;return}
    /* gentle swaying needs half the frames; turning, opening and falling petals get them all */
    var busy=drag!==null||Math.abs(push)>.001||shiver>.02||Math.abs(want.o-o)>.003||petals.some(function(m){return m.visible});
    if(!busy&&!away&&last&&now-last<26){requestAnimationFrame(frame);return}
    if(away)home();
    var gap=last&&now-last<400?(now-last)/1000:0,dt=Math.min(.05,(now-last)/1000||.016);last=now;if(!still)clock+=dt;
    var w=wrap.clientWidth,h=wrap.clientHeight;
    if(w&&(el.width!==Math.floor(w*r.getPixelRatio())||el.height!==Math.floor(h*r.getPixelRatio()))){r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
    var k=still?1:1-Math.pow(.08,dt);o+=(want.o-o)*k;glow+=(want.glow-glow)*k;
    if(Math.abs(o-drawn)>.002){drawn=o;pose(o)}
    lights(glow);if(!still)heads.forEach(function(h,i){h.group.rotation.x=h.lift+Math.sin(clock*.9+i*2)*.012;h.group.rotation.z=h.roll+Math.sin(clock*.7+i*1.7)*.014+Math.sin(clock*19+i)*.03*shiver});
    if(drag===null){spin+=push;push*=still?0:Math.pow(.04,dt)}
    shiver*=Math.pow(.12,dt);
    plant.rotation.y=spin+(still?0:Math.sin(clock*.35)*.08);plant.rotation.z=still?0:Math.sin(clock*.8)*.006+Math.sin(clock*22)*.02*shiver;
    var night=skyNow==='night';pollen.visible=!night;flies.visible=night;
    if(night){drift(flies,clock,.35,0);flies.material.opacity=.55+.4*Math.sin(clock*1.7)}else{drift(pollen,clock,.12,.12);pollen.material.opacity=.25+.55*glow}
    fall(dt);flutter(clock);
    if(odd++%lazy===0||odd<4)r.shadowMap.needsUpdate=true;draw();requestAnimationFrame(frame);
    /* if this phone is struggling, trade a little sharpness for smoothness */
    if(gap>0){slow=slow*.95+gap*.05;if(++count>90&&slow>.045&&ratio>1){ratio=Math.max(1,ratio-.5);r.setPixelRatio(ratio);count=0;slow=.016}else if(count>90&&slow>.045&&lazy<6){lazy=6;count=0}}
  }
  function wake(){if(!running&&seen&&!document.hidden){running=true;last=0;requestAnimationFrame(frame)}}
  if(window.IntersectionObserver)new IntersectionObserver(function(x){seen=x[x.length-1].isIntersecting;wake()}).observe(wrap);
  document.addEventListener('visibilitychange',wake);
  el.addEventListener('webglcontextlost',function(e){e.preventDefault()});
  el.addEventListener('webglcontextrestored',function(){Object.keys(SKY).forEach(function(n){SKY[n].tex=null});sky(skyNow);drawn=-1});
  wake();
  return{snap:snap,picture:picture,burst:burst,set:function(open,lit,kind,label,when,butterfly){
    if(kind!==kindNow){kindNow=kind;if(!away)paintKind(kind)}
    if(when!==skyNow){skyNow=when;if(!away)sky(when)}
    want.o=open;want.glow=GLOW[lit];fly.visible=!!butterfly;
    el.setAttribute('aria-label',label+'. Drag, or use the arrow keys, to turn it.')}};
}
