import * as THREE from './three.module.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z), cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)), sm=(a,b,t)=>{const u=cl((t-a)/(b-a));return u*u*(3-2*u)}, mix=(a,b,u)=>a+(b-a)*u;
const O='#1c0f2e', W=1080, H=1920;
const R=new THREE.WebGLRenderer({canvas:document.getElementById('gl'),antialias:true,preserveDrawingBuffer:true});R.setSize(W,H,false);R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene();scene.background=new THREE.Color('#1b1a33');
const cam=new THREE.PerspectiveCamera(36,W/H,.1,100);
const gd=new THREE.DataTexture(new Uint8Array([110,110,110,255,190,190,190,255,255,255,255,255]),3,1);gd.needsUpdate=true;gd.minFilter=gd.magFilter=THREE.NearestFilter;
const M=c=>new THREE.MeshToonMaterial({color:c,gradientMap:gd});
function add(g,m,x,y,z,ink=true){const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;scene.add(o);if(ink){const e=new THREE.LineSegments(new THREE.EdgesGeometry(g,30),new THREE.LineBasicMaterial({color:O}));o.add(e)}return o}
const B=(w,h,d,c,x,y,z,i)=>add(new THREE.BoxGeometry(w,h,d),M(c),x,y,z,i);
// phòng
for(let i=0;i<14;i++)B(.5,.1,7,i%2?'#e8953f':'#d67a2c',-3.25+i*.5,-.05,.5);
B(7,5,.2,'#19b5ad',0,2.5,-1.7);B(7,.22,.08,'#fff0c9',0,.11,-1.57);
for(let i=-12;i<=12;i++){B(.11,3.6,.012,'#139a95',i*.27,2.02,-1.592,false)}
B(7,.07,.05,'#fff0c9',0,.62,-1.57);for(let i=-9;i<=9;i++)B(.32,.36,.02,'#0f8480',i*.4,.4,-1.585,false);
// cửa sổ đêm
B(1.3,1.5,.06,'#fff0c9',-.75,2.15,-1.58);add(new THREE.PlaneGeometry(1.12,1.32),new THREE.MeshBasicMaterial({color:'#2b3fb8'}),-.75,2.15,-1.54,false);
add(new THREE.CircleGeometry(.14,32),new THREE.MeshBasicMaterial({color:'#fff3c4'}),-.5,2.55,-1.53,false);
for(const[x,y]of[[-1.1,2.6],[-.95,2.05],[-.45,1.85],[-1.2,1.7],[-.7,2.35]])add(new THREE.CircleGeometry(.012,8),new THREE.MeshBasicMaterial({color:'#fff'}),x,y,-1.53,false);
B(.05,1.32,.04,'#fff0c9',-.75,2.15,-1.52);B(1.12,.05,.04,'#fff0c9',-.75,2.15,-1.52);
// kệ sách
B(1,.06,.28,'#b4521f',.85,1.85,-1.46);B(1,.06,.28,'#b4521f',.85,2.35,-1.46);
['#ff3b3b','#ffb000','#2ecc40','#19c3ff','#a44bff','#fff0c9'].forEach((c,i)=>{B(.09,.3+(i%3)*.04,.2,c,.48+i*.12,2.04+(i%3)*.02,-1.46);B(.09,.28,.2,c,.6+i*.11,2.52,-1.46)});
// đèn, chậu cây, thảm
B(.05,1.5,.05,'#3a3346',1.35,.75,-1.1);add(new THREE.CylinderGeometry(.16,.27,.3,24,1,true),new THREE.MeshBasicMaterial({color:'#ffd58a',side:2}),1.35,1.6,-1.1);
add(new THREE.CylinderGeometry(.17,.12,.3,16),M('#c96f4a'),-1.4,.15,-1.2);for(let i=0;i<9;i++)add(new THREE.SphereGeometry(.13,8,6),M(i%2?'#4f9a5b':'#3f8250'),-1.4+Math.sin(i*2.4)*.16,.42+i*.055,-1.2+Math.cos(i*2.4)*.1,false);
add(new THREE.CylinderGeometry(1.15,1.15,.012,48),M('#d9365e'),.15,.006,.05,false);
// ghế (lưng ghế ở phía sau nhân vật) và bàn nhỏ có cốc
const YAW=1.05, FW=V(Math.sin(YAW),0,Math.cos(YAW)), SD=V(Math.cos(YAW),0,-Math.sin(YAW));
const chair=new THREE.Group();chair.position.set(-FW.x*.3,0,-FW.z*.3);chair.rotation.y=YAW;scene.add(chair);
const part=(p,w,h,d,c,x,y,z)=>{const m=B(w,h,d,c,x,y,z);p.add(m);return m};
part(chair,.42,.06,.36,'#ffb13d',0,.255,0);for(const x of[-.17,.17])for(const z of[-.14,.14])part(chair,.045,.23,.045,'#c05a1e',x,.115,z);
for(const x of[-.17,.17])part(chair,.045,.5,.045,'#c05a1e',x,.52,-.17);part(chair,.42,.16,.05,'#ffb13d',0,.7,-.17);part(chair,.36,.05,.04,'#ffb13d',0,.48,-.17);
B(.42,.04,.3,'#b4521f',.6,.44,-.55);B(.05,.44,.05,'#5a3826',.6,.22,-.55);
const mug=new THREE.Group();mug.position.set(.6,.46,-.55);scene.add(mug);part(mug,.09,.11,.09,'#e8e2d6',0,.055,0);
// đèn treo trong khung hình
const PX=.3,PY=1.78,PZ=-1.2;B(.012,1.2,.012,'#1c0f2e',PX,PY+.72,PZ,false);add(new THREE.CylinderGeometry(.07,.23,.19,28),M('#ff5a36'),PX,PY+.07,PZ,false);
add(new THREE.SphereGeometry(.07,16,12),new THREE.MeshBasicMaterial({color:'#fff6d0'}),PX,PY-.04,PZ,false);
// ánh sáng
scene.add(new THREE.HemisphereLight('#c9b0ff','#8a4a80',1.45));
const sun=new THREE.DirectionalLight('#ffd08a',2.3);sun.position.set(2.5,4,3);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-3,right:3,top:3,bottom:-3});scene.add(sun);
const lamp=new THREE.PointLight('#ff9a30',3.6,3.5);lamp.position.set(PX,PY-.08,PZ+.15);scene.add(lamp);
// vật đổ bóng vô hình bám theo khung xương
const hid=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false});
const casters=[...Array(8)].map((_,i)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(1,1,1,10),hid);m.castShadow=true;scene.add(m);return m});
const ball=new THREE.Mesh(new THREE.SphereGeometry(.27,20,14),hid);ball.castShadow=true;scene.add(ball);
function bone(m,a,b,r){const d=b.clone().sub(a);m.position.copy(a).addScaledVector(d,.5);m.scale.set(r,d.length(),r);m.quaternion.setFromUnitVectors(V(0,1,0),d.normalize())}

// ---------- khung xương ----------
const L1=.29,L2=.29;
function ik(a,c,l1,l2,pole){const d=c.clone().sub(a);let n=d.length();const u=d.clone().normalize();n=Math.min(n,l1+l2-.001);const x=(l1*l1-l2*l2+n*n)/(2*n),h=Math.sqrt(Math.max(0,l1*l1-x*x));
 const p=pole.clone().addScaledVector(u,-pole.dot(u)).normalize();return[a.clone().addScaledVector(u,x).addScaledVector(p,h),a.clone().addScaledVector(u,n)]}
const FEET=[-1,1].map(k=>V(SD.x*k*.11+FW.x*.02,.045,SD.z*k*.11+FW.z*.02));
// 0 = đứng, 1 = ngồi
const up1=t=>sm(1.0,1.7,t), down1=t=>sm(3.15,3.95,t), sit=t=>1-up1(t)+down1(t);
function target(t){
 const q=sit(t), lean=sm(.7,1.05,t)*(1-sm(1.3,1.8,t))*.65 + sm(3.0,3.35,t)*(1-sm(3.75,4.15,t))*.6 - sm(1.9,2.2,t)*(1-sm(2.45,2.7,t))*.16 - sm(4.15,4.55,t)*.2 - (1-sm(.3,.8,t))*.1;
 const look=sm(2.72,2.95,t)*(1-sm(3.2,3.5,t)); const st=sm(1.75,2.15,t)*(1-sm(2.45,2.75,t)); const yaw=YAW-look*.25-st*.65;
 const fw=V(Math.sin(yaw),0,Math.cos(yaw)), sd=V(Math.cos(yaw),0,-Math.sin(yaw));
 // hông đi về trước trước khi nhấc lên; khi ngồi thì đẩy mông ra sau
 const back=(1-sm(.75,1.45,t))*.28+sm(3.15,3.8,t)*.28;
 const y=mix(.565,.345,q)-sm(.7,1.0,t)*(1-sm(1.0,1.2,t))*.025+Math.sin(t*2.2)*.003+st*.025;
 const hip=V(FW.x*-back,y,FW.z*-back);
 const up=V(0,1,0).multiplyScalar(Math.cos(lean)).addScaledVector(FW,Math.sin(lean));
 const chest=hip.clone().addScaledVector(up,.36), head=chest.clone().addScaledVector(up,.31).add(V(-.05,-.045,0).multiplyScalar(sm(2.65,2.85,t)*(1-sm(3.15,3.4,t))));
 const hands=[];
 for(const s of[0,1]){const k=s?1:-1;
  const sh=chest.clone().addScaledVector(sd,k*.17).add(V(0,-.03,0));
  const hang=sh.clone().addScaledVector(sd,k*.09).add(V(0,-.39,0)).addScaledVector(fw,.04);
  const lap=hip.clone().addScaledVector(FW,.2).addScaledVector(sd,k*.14).add(V(0,.06,0));
  let h=hang.lerp(lap,cl(q));
  h.lerp(sh.clone().addScaledVector(FW,.3).add(V(0,-.2,0)).addScaledVector(sd,k*.1), sm(.7,1.05,t)*(1-sm(1.3,1.65,t))*.85);   // vung tay lấy đà
  h.lerp(sh.clone().addScaledVector(sd,k*.37).add(V(0,.23+Math.sin(t*14)*.012,0)), st);   // vươn vai
  h.lerp(sh.clone().addScaledVector(FW,-.2).add(V(0,-.26,0)).addScaledVector(sd,k*.16), sm(3.05,3.4,t)*(1-sm(3.75,4.0,t))*.9);   // tay với ra sau tìm ghế
  hands.push(h.sub(sh));}
 return{hip,chest:chest.sub(hip),head:head.sub(chest.clone().add(hip)),yaw,feet:FEET,hands}}

// ---------- lò xo: mỗi bộ phận trễ và quá đà một mức ----------
const HZ=240;
function spring(vals,f,z){const w=2*Math.PI*f,dt=1/HZ;let x=vals[0],v=0;const out=[],vel=[];for(const q of vals){v+=(w*w*(q-x)-2*z*w*v)*dt;x+=v*dt;out.push(x);vel.push(v)}return{out,vel}}
const SIM=(()=>{const n=HZ*5+1,T=[...Array(n)].map((_,i)=>target(i/HZ));
 const vec=(get,f,z)=>{const c=['x','y','z'].map(a=>spring(T.map(q=>get(q)[a]),f,z));return i=>V(c[0].out[i],c[1].out[i],c[2].out[i])};
 const hipY=spring(T.map(q=>q.hip.y),4.6,.58), hipP=vec(q=>q.hip,6,.9), chest=vec(q=>q.chest,3.6,.6), head=vec(q=>q.head,3,.45);
 const hands=[0,1].map(s=>vec(q=>q.hands[s],2.7,.55)), yaw=spring(T.map(q=>q.yaw),1.9,.7);
 const lead=spring(T.map((q,i)=>{const t=i/HZ;return q.yaw-2.0*sm(2.62,2.82,t)*(1-sm(3.15,3.4,t))-.45*sm(4.25,4.5,t)}),2.6,.68);
 return{T,hipY,hipP,chest,head,hands,yaw,lead}})();
function pose(t){const i=Math.min(SIM.T.length-1,Math.round(t*HZ)),q=SIM.T[i];
 const yaw=SIM.yaw.out[i],hyaw=SIM.lead.out[i],fw=V(Math.sin(yaw),0,Math.cos(yaw)),sd=V(Math.cos(yaw),0,-Math.sin(yaw));
 const hp=SIM.hipP(i),hip=V(hp.x,SIM.hipY.out[i],hp.z),chest=hip.clone().add(SIM.chest(i)),head=chest.clone().add(SIM.head(i));
 const J={hip,chest,head,yaw,hyaw,fw,sd,legs:[],arms:[],stretch:cl(SIM.hipY.vel[i]*.11,-.09,.11)};
 for(const s of[0,1]){const k=s?1:-1;
  const h=hip.clone().addScaledVector(sd,k*.09);const[knee,end]=ik(h,q.feet[s],L1,L2,fw);J.legs.push([h,knee,end]);
  const sh=chest.clone().addScaledVector(sd,k*.17).add(V(0,-.03,0));
  const[el,hd]=ik(sh,sh.clone().add(SIM.hands[s](i)),.23,.22,sd.clone().multiplyScalar(k).add(V(0,-.3,0)).addScaledVector(fw,-.5));J.arms.push([sh,el,hd]);}
 return J}

// ---------- biểu cảm: mày đi trước, mắt theo, miệng sau ----------
//        t, mày cao, mày xếch, mắt mở, miệng mở, miệng cong
//          t, mày cao, mày xếch, mắt mở, miệng mở, miệng cong
const EX=[[0,-.2,0,.6,0,.2],[.72,.6,-.1,1,.15,.2],[1.85,0,0,.05,.7,.3],[2.68,.7,-.2,1.1,.1,0],[3.98,1,-.3,1.3,.6,-.2],[4.35,.2,.1,.8,.25,1.1]];
const face=t=>{let e=EX[0];for(const k of EX)if(t>=k[0])e=k;return{brow:e[1],ang:e[2],eye:e[3],open:e[4],curve:e[5],
 blink:Math.max(...[.35,.72,1.85,2.68,3.98,4.35].map(b=>cl(1.6-Math.abs(t-b)/.045)))}};

// ---------- vẽ ----------
const out=document.getElementById('o'),g=out.getContext('2d');
const proj=p=>{const q=p.clone().project(cam);return{x:(q.x+1)*W/2,y:(1-q.y)*H/2,s:H/2/Math.tan(cam.fov*Math.PI/360)/p.distanceTo(cam.position),d:p.distanceTo(cam.position)}};
function tube(pts,w,col){g.lineCap=g.lineJoin='round';for(const[c,ww]of[[O,w+13],[col,w]]){g.strokeStyle=c;g.lineWidth=ww;const[a,m,b]=pts;g.beginPath();g.moveTo(a.x,a.y);g.quadraticCurveTo(m.x*1.8-(a.x+b.x)*.4,m.y*1.8-(a.y+b.y)*.4,b.x,b.y);g.stroke()}}
function el(x,y,rx,ry,f,w=7,r=0){g.beginPath();g.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),r,0,7);g.fillStyle=f;g.fill();if(w){g.lineWidth=w;g.strokeStyle=O;g.stroke()}}
function drawLeg(l,J){const p=l.map(proj),s=p[2].s;tube(p,.085*s,'#2347a8');const toe=proj(l[2].clone().addScaledVector(J.fw,.075));el((p[2].x+toe.x)/2,(p[2].y+toe.y)/2+.008*s,Math.hypot(toe.x-p[2].x,toe.y-p[2].y)/2+.065*s,.048*s,'#e9e4da',7,Math.atan2(toe.y-p[2].y,Math.abs(toe.x-p[2].x)+1)*.4)}
function drawArm(a){const p=a.map(proj),s=p[2].s;tube(p,.08*s,'#f2b705');el(p[2].x,p[2].y,.052*s,.052*s,'#fff',7)}
function torso(J){const c=proj(J.chest),h=proj(J.hip),s=c.s;el(h.x,h.y,.12*s,.085*s,'#2347a8');const dx=c.x-h.x,dy=c.y-h.y,n=Math.hypot(dx,dy);const ux=dx/n,uy=dy/n,px=-uy,py=ux;
 const P=(u,v)=>[h.x+ux*u*n+px*v*s,h.y+uy*u*n+py*v*s];
 const path=()=>{g.beginPath();g.moveTo(...P(.04,-.155));g.quadraticCurveTo(...P(.5,-.2),...P(.95,-.165));g.quadraticCurveTo(...P(1.2,0),...P(.95,.165));g.quadraticCurveTo(...P(.5,.2),...P(.04,.155));g.quadraticCurveTo(...P(-.04,0),...P(.04,-.155));g.closePath()};
 path();g.fillStyle='#ffcf1f';g.fill();g.save();path();g.clip();
 // chi tiết quấn quanh thân: vị trí theo góc trên hình trụ
 const wrap=(a,u0,u1,w,col)=>{const th=a+J.yaw,z=Math.cos(th);if(z<-.15)return;const v=Math.sin(th)*.165,ww=w*Math.max(.15,z);g.beginPath();g.moveTo(...P(u0,v-ww));g.lineTo(...P(u1,v-ww));g.lineTo(...P(u1,v+ww));g.lineTo(...P(u0,v+ww));g.closePath();g.fillStyle=col;g.fill()};
 wrap(0,-.1,1.2,.012,'#c98a00');wrap(.55,.55,.72,.05,'#e8263c');wrap(-.9,-.1,1.2,.025,'#f4f0e6');wrap(.9,-.1,1.2,.025,'#f4f0e6');
 g.fillStyle='#10203a3a';g.beginPath();g.moveTo(...P(-.3,-.05));g.lineTo(...P(1.3,-.08));g.lineTo(...P(1.3,-.3));g.lineTo(...P(-.3,-.3));g.fill();g.restore();
 g.lineCap='round';g.strokeStyle='rgba(255,255,255,.8)';g.lineWidth=.022*s;g.beginPath();g.moveTo(...P(.42,.135));g.quadraticCurveTo(...P(.7,.145),...P(.88,.115));g.stroke();path();g.lineWidth=8;g.strokeStyle=O;g.stroke()}
function head(J0,t){const J={...J0,yaw:J0.hyaw};const c=proj(J.head),s=c.s,F=face(t),r=.27*s;
 const pop=1+[.72,2.68,3.98,4.35].reduce((a,k)=>a+(t>k?Math.sin((t-k)*22)*Math.exp(-(t-k)*9)*.07:0),0);
 const tilt=(proj(J.head).x-proj(J.chest).x)/r*.35;
 g.save();g.translate(c.x,c.y);g.rotate(tilt);g.scale((1-J.stretch*.7)/pop,(1+J.stretch)*pop);
 el(0,0,r,r*.96,'#fff',0);g.save();g.beginPath();g.ellipse(0,0,r,r*.96,0,0,7);g.clip();g.beginPath();g.rect(-2*r,-2*r,4*r,4*r);(()=>{const L=proj(lamp.position),dx=L.x-c.x,dy=L.y-c.y,n=Math.hypot(dx,dy)||1;g.ellipse(dx/n*r*.24,dy/n*r*.24,r*1.02,r*.99,0,0,7)})();g.fillStyle='#c3b2f5';g.fill('evenodd');g.restore();el(0,0,r,r*.96,'transparent',8);
 const fx=a=>{const th=a+J.yaw;return[Math.sin(th)*r*.9,Math.cos(th)]};
 for(const k of[-1,1]){const[x,z]=fx(k*.38);if(z<.12)continue;const sx=Math.max(.3,z),y=r*.04,ey=r*.14*F.eye*(1-F.blink);
  if(ey<r*.025){g.lineWidth=7;g.strokeStyle=O;g.beginPath();g.moveTo(x-r*.11*sx,y);g.quadraticCurveTo(x,y+r*.05,x+r*.11*sx,y);g.stroke()}else{el(x,y,r*.12*sx,ey,'#fff',6);el(x+Math.sin(J.yaw)*r*.03,y,r*.05*sx,Math.min(ey*.8,r*.065),O,0)}
  const by=y-r*.27-F.brow*r*.1;g.lineWidth=r*.065;g.lineCap='round';g.strokeStyle=O;g.beginPath();g.moveTo(x-r*.13*sx,by+k*F.ang*r*.07);g.quadraticCurveTo(x,by-r*.04,x+r*.13*sx,by-k*F.ang*r*.07);g.stroke()}
 const[mx,mz]=fx(0);if(mz>0){const w=r*.2*Math.max(.35,mz)*(1-F.open*.25),y=r*.42,cu=F.curve*r*.11,op=F.open*r*.24;g.beginPath();g.moveTo(mx-w,y-cu*.4);g.quadraticCurveTo(mx,y+cu-op*.5,mx+w,y-cu*.4);g.quadraticCurveTo(mx,y+cu+op*1.5,mx-w,y-cu*.4);g.fillStyle='#5a1f33';g.fill();g.lineWidth=7;g.strokeStyle=O;g.stroke()}
 // mũ len
 g.beginPath();g.moveTo(-r*1.03,-r*.3);g.bezierCurveTo(-r*1.1,-r*1.5,r*1.1,-r*1.5,r*1.03,-r*.3);g.quadraticCurveTo(0,-r*.72,-r*1.03,-r*.3);g.fillStyle='#ff3d2e';g.fill();g.lineWidth=8;g.strokeStyle=O;g.stroke();
 for(let i=0;i<9;i++){const th=i*.7+J.yaw;if(Math.cos(th)<0)continue;const x=Math.sin(th)*r*.98;g.lineWidth=5;g.strokeStyle='#a8120f';g.beginPath();g.moveTo(x,-r*.55-Math.cos(th)*r*.03);g.lineTo(x*.82,-r*.98);g.stroke()}
 el(-Math.sin(J.yaw)*r*.25,-r*1.2,r*.19,r*.19,'#fff0d6',7);
 el(r*.38,-r*.98,r*.26,r*.085,'rgba(255,255,255,.85)',0,.38);el(r*.68,-r*.78,r*.06,r*.05,'rgba(255,255,255,.85)',0);el(r*.62,-r*.14,r*.07,r*.14,'#ffffff',0,-.5);g.restore()}

function light(t){g.save();g.globalCompositeOperation='screen';
 const glowAt=(p,rx,ry,c)=>{g.save();g.translate(p.x,p.y);g.scale(rx,ry);const q=g.createRadialGradient(0,0,0,0,0,1);q.addColorStop(0,c);q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.beginPath();g.arc(0,0,1,0,7);g.fill();g.restore()};
 const L=proj(lamp.position);glowAt(L,L.s*.75,L.s*.75,'rgba(255,140,30,.42)');glowAt(L,L.s*.17,L.s*.17,'rgba(255,250,215,1)');
 const F=proj(V(.3,0,-1.1));glowAt(F,F.s*.95,F.s*.3,'rgba(255,150,30,.45)');
 const a=proj(V(-1.3,2.7,-1.5)),b=proj(V(-.2,2.7,-1.5)),c=proj(V(.55,0,.2)),d=proj(V(-.75,0,.2));const q=g.createLinearGradient(a.x,a.y,c.x,c.y);q.addColorStop(0,'rgba(150,190,255,.26)');q.addColorStop(1,'rgba(150,190,255,0)');g.fillStyle=q;g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.lineTo(c.x,c.y);g.lineTo(d.x,d.y);g.fill();
 for(let k=0;k<45;k++){const u=(k*.618+t*.025*(1+k%3))%1;g.fillStyle=`rgba(255,235,180,${.15+.45*Math.abs(Math.sin(k+t*1.3))})`;g.beginPath();g.arc(((k*389)%1080)+Math.sin(t+k)*9,(1-u)*1500+100,2+k%4,0,7);g.fill()}
 g.restore()}
window.renderFrame=f=>{const t=f/60,J=pose(t);

 // ghế và cốc phản ứng khi ngồi phịch xuống; ghế nhích khi đứng lên
 const hit=t>3.93?Math.exp(-(t-3.93)*9)*Math.sin((t-3.93)*38):0, push=sm(1.15,1.35,t)*(1-sm(3.5,3.9,t));
 chair.position.set(-FW.x*(.3+push*.035),hit*.012,-FW.z*(.3+push*.035));
 mug.rotation.z=t>3.95?Math.exp(-(t-3.95)*4)*Math.sin((t-3.95)*24)*.2:0;
 const u=sm(0,5,t), tx=mix(.02,.07,u), ty=.68, dist=mix(4.25,3.95,u);
 const sh=t>3.93?Math.exp(-(t-3.93)*12)*.012:0;
 cam.position.set(tx+.25+Math.sin(t*90)*sh,ty+.45+Math.cos(t*77)*sh,dist);cam.lookAt(tx,ty,0);cam.updateMatrixWorld();
 let i=0;for(const l of J.legs){bone(casters[i++],l[0],l[1],.05);bone(casters[i++],l[1],l[2],.045)}for(const m of J.arms){bone(casters[i++],m[0],m[2],.04)}bone(casters[i++],J.hip,J.chest,.16);ball.position.copy(J.head);casters[7].visible=false;
 R.render(scene,cam);g.drawImage(R.domElement,0,0);
 // bụi bốc lên khi ngồi
 const du=(t-3.93)/.5;if(du>0&&du<1){for(let k=0;k<10;k++){const a=k/10*Math.PI*2,p=proj(V(-FW.x*.3+Math.cos(a)*(.24+du*.3),.05+Math.abs(Math.sin(a*2))*du*.08,-FW.z*.3+Math.sin(a)*.14));g.fillStyle=`rgba(240,225,200,${(1-du)*.55})`;g.beginPath();g.arc(p.x,p.y,p.s*(.015+du*.025),0,7);g.fill()}}
 // thứ tự vẽ theo độ sâu
 const items=[...J.legs.map(l=>({d:proj(l[1]).d+.3,f:()=>drawLeg(l,J)})),{d:proj(J.chest).d,f:()=>torso(J)},...J.arms.map(m=>{const d=proj(m[1]).d-proj(J.chest).d;return{d:proj(J.chest).d+(d>.04?.1:-.1),f:()=>drawArm(m)}})].sort((p,q)=>q.d-p.d);
 items.forEach(o=>o.f());{const a=proj(J.chest.clone().lerp(J.head,.2)),b=proj(J.chest.clone().lerp(J.head,.6));tube([a,{x:(a.x+b.x)/2,y:(a.y+b.y)/2},b],.085*a.s,'#e9e6f5')}head(J,t);
 // tay giơ trước mặt
 J.arms.forEach(m=>{if(m[2].y>J.chest.y&&proj(m[2]).d<proj(J.head).d)drawArm(m)});
 light(t);
 const v=g.createRadialGradient(W/2,H/2,560,W/2,H/2,1260);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(30,0,60,.55)');g.fillStyle=v;g.fillRect(0,0,W,H);
};
window.pose=pose;window.FEET=FEET;window.ready=true;
