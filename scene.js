const T=THREE,S=new T.Scene,C=new T.PerspectiveCamera(36,1,.025,200),R=new T.WebGLRenderer({antialias:true}),V=(...x)=>new T.Vector3(...x),{sin,cos,PI,sqrt}=Math,tau=PI*2
document.body.append(R.domElement)
let seed=471,rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),pick=a=>a[Math.floor(rand()*a.length)]
function put(p,o,x=0,y=0,z=0){p.add(o);o.position.set(x,y,z);return o}
function group(p,...v){return put(p,new T.Group,...v)}
const mats={}
function mat(c){if(typeof c!='string')return c
return mats[c]??=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{tint:{value:new T.Color(c).convertLinearToSRGB()}},vertexShader:`
#ifdef BATCH_TINT
attribute vec3 shade;
varying vec3 tint;
#endif
varying vec3 n,v;void main(){
#ifdef BATCH_TINT
 tint=shade;
#endif
n=normalize(vec3(vec4(normalMatrix*normal,0.)*viewMatrix));vec4 w=modelMatrix*vec4(position,1.);v=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:`
varying vec3 n,v;
#ifdef BATCH_TINT
varying vec3 tint;
#else
uniform vec3 tint;
#endif
void main(){
vec3 N=normalize(n),V=normalize(v);if(dot(N,V)<0.)N=-N;
float d=dot(N,normalize(vec3(-.72,.82,.33))),a=dot(N,normalize(vec3(-.7,.48,-.62)));
float rim=pow(1.-max(0.,dot(N,V)),3.);
vec3 col=tint*mix(vec3(.58,.55,.68),vec3(1.13,1.05,.96),.55+.28*d+.18*smoothstep(-.18,-.07,d))+vec3(.035,.025,.065);
col+=vec3(1.,.65,.32)*(.35*pow(max(a,0.),4.)+rim*(.09+.57*max(0.,a)))+vec3(.14,.14,.21)*rim;
gl_FragColor=vec4(col,1.);}`})}
function mesh(p,g,c,...v){return put(p,new T.Mesh(g,mat(c)),...v)}
const sphere=new T.SphereGeometry(1,28,18)
const smallSphere=new T.SphereGeometry(1,14,10),tinySphere=new T.SphereGeometry(1,8,6)
function ball(p,c,x,y,z,w,h=w,d=w,r=0){let m=mesh(p,w<.04?tinySphere:w<.15?smallSphere:sphere,c,x,y,z);m.scale.set(w,h,d);m.rotation.z=r;return m}
function line(p,c,pts,r){return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a=>V(...a))),Math.min(24,Math.max(8,pts.length)),r,6),c)}
function surface(p,c,fn,u=32,v=24){
let g=new T.PlaneGeometry(1,1,u,v),a=g.attributes.position
for(let i=0;i<a.count;i++)a.setXYZ(i,...fn(i%(u+1)/u,Math.floor(i/(u+1))/v))
g.computeVertexNormals()
let n=g.attributes.normal
for(let i=0;i<a.count;i+=u+1){let t=V().fromBufferAttribute(n,i).add(V().fromBufferAttribute(n,i+u)).normalize();n.setXYZ(i,t.x,t.y,t.z);n.setXYZ(i+u,t.x,t.y,t.z)}
return mesh(p,g,c)}
function loft(p,c,rows){return surface(p,c,(u,v)=>{let [y,w,d,z=0,x=0]=rows[Math.round(v*(rows.length-1))];return [x+w*sin(tau*u),y,z+d*cos(tau*u)]},48,rows.length-1)}
function sweep(p,c,pts,widths,depth=1,axis=[0,0,1]){
let curve=new T.CatmullRomCurve3(pts.map(a=>V(...a))),ax=V(...axis)
return surface(p,c,(u,t)=>{let l=t*(widths.length-1),i=Math.min(widths.length-2,Math.floor(l)),w=widths[i]+(widths[i+1]-widths[i])*(l-i),b=curve.getTangent(t),h=b.clone().cross(ax).normalize(),k=h.clone().cross(b)
return curve.getPoint(t).addScaledVector(h,w*cos(u*tau)).addScaledVector(k,w*depth*sin(u*tau)).toArray()},12,18)}
const skin='#ffcaab',ink='#291720',hair='#542e24',blue='#3260ae',navy='#214785',pants='#292636',white='#ffefde',boy=group(S),body=group(boy,0,.49,0),head=group(body,0,1.49,.045),locks=[]
const torso=loft(body,blue,[[0,.38,.28],[.06,.464,.32],[.14,.49,.35],[.19,.47,.334],[.24,.48,.34],[.49,.426,.297],[.84,.46,.3],[.97,.41,.26],[1.04,.23,.22],[1.05,0,0]])
let torsoPos=torso.geometry.attributes.position
for(let i=0;i<torsoPos.count;i++){
let x=torsoPos.getX(i),z=torsoPos.getZ(i),y=torsoPos.getY(i)
if(y>.9&&z>0)torsoPos.setY(i,y-.176*Math.exp(-x*x*10)*Math.min(z*9,1))}
torso.geometry.computeVertexNormals()
loft(body,navy,[[-.025,.42,.3],[.06,.455,.32],[.075,.444,.31]])
loft(body,skin,[[.911,.022,.023,.274],[.945,.106,.064,.216],[.987,.186,.121,.133],[1.035,.199,.157,.058],[1.085,.164,.153,.015],[1.154,.145,.145,.002],[1.27,.15,.154,0],[1.31,.155,.14,0]])
// Soft hanging hood with centre seam
const hoodRows=[[.555,.012,.008,-.301],[.575,.086,.038,-.32],[.644,.2,.08,-.347],[.79,.333,.122,-.348],[.92,.4,.15,-.332],[1.014,.436,.165,-.301],[1.098,.397,.138,-.264],[1.143,.314,.103,-.24],[1.161,.213,.056,-.21],[1.13,.01,.01,-.19]]
loft(body,blue,hoodRows)
line(body,'#254f95',hoodRows.slice(1,8).map(([y,w,d,z])=>[0,y,z-d]),.004)
const seam='#413c50',shadow='#1f1d2a'
const seat=[[.004,.34,.199,.017],[.038,.436,.267,.015],[.122,.497,.327,.005],[.241,.502,.338,0],[.337,.47,.33,0],[.408,.443,.308,0],[.467,.427,.30,0],[.502,.408,.288,0]]
const power=(a,e)=>Math.sign(a)*Math.pow(Math.abs(a),e)
function seatPoint(a,i){
let [y,w,d,z]=seat[i],x=w*power(sin(a),.78)
return [x,y,z+d*power(cos(a),.77)+.013*Math.exp(-x*x*170)*Math.max(0,-cos(a))]}
surface(boy,pants,(u,v)=>seatPoint(u*tau,Math.round(v*7)),96,7)
line(boy,shadow,seat.map((_,i)=>seatPoint(PI,i)),.005)
surface(boy,shadow,(u,v)=>{let a=u*tau;return [( .449-.021*v)*power(sin(a),.78),.418+.056*v,(.313-.009*v)*power(cos(a),.77)]},96,5)
let piping=mesh(boy,new T.TorusGeometry(.081,.009,10,48),seam,0,.331,-.324);piping.scale.y=.94
for(let s of [-1,1]){
let collar=new T.CatmullRomCurve3([V(-s*.055,.883,.302),V(s*.13,.955,.278),V(s*.321,1.052,.147),V(s*.398,1.092,-.069),V(s*.319,1.096,-.32),V(s*.106,1.049,-.416),V(0,1.046,-.42)])
function fold(t,k){
let pt=collar.getPoint(t),dir=collar.getTangent(t),out=dir.clone().cross(V(0,1,0)).normalize().multiplyScalar(s),up=out.clone().cross(dir).multiplyScalar(s)
let w=.46+.54*Math.min(1,t*3.4),h=.062+.064*sin(PI*t*.87)
return pt.addScaledVector(out,w*(.079*cos(k)+.012*sin(k*3+t*4))).addScaledVector(up,h*sin(k)).toArray()}
surface(body,blue,(u,v)=>fold(v,3.82+u*(tau-2.15)),32,56)
surface(body,'#1c4083',(u,v)=>fold(v,1.67+u*2.15),16,56)
line(body,'#4975be',Array.from({length:36},(_,j)=>fold(j/35,1.53)),.006)
line(body,navy,Array.from({length:36},(_,j)=>fold(j/35,-.65)),.004)
ball(body,'#b3a19b',s*.14,.96,.337,.026)
ball(body,navy,s*.14,.96,.35,.017)
line(body,white,[[s*.14,.96,.358],[s*.145,.81,.328],[s*.155,.56,.303],[s*.158,.435,.326]],.011)
ball(body,'#d7c6bb',s*.158,.427,.327,.016,.034,.016)
line(body,navy,[[0,.36,.32],[s*.232,.36,.273],[s*.366,.135,.232]],.006)
sweep(body,blue,[[s*.31,.869,0],[s*.46,.796,0],[s*.55,.56,.05],[s*.63,.301,.166],[s*.718,.234,.315],[s*.811,.237,.45]],[.145,.178,.166,.18,.194,.16,.17,.121])
sweep(body,navy,[[s*.775,.236,.396],[s*.83,.237,.477],[s*.86,.235,.523]],[.127,.116,.108])
// Palm sections from wrist to knuckles
ball(body,navy,s*.851,.235,.512,.11,.109,.045).rotation.y=s*.62
const hand=group(body,s*.844,.223,.504);hand.scale.set(s,1,-1);hand.rotation.y=-s*.69
const sections=[[-.03,.06,.048,.01],[.018,.06,.045,.006],[.065,.077,.041,.002],[.11,.082,.035,.005],[.15,.079,.03,.013],[.165,.071,.023,.019],[.176,.057,.011,.022],[.178,.002,.001,.022]]
surface(hand,skin,(u,v)=>{let [x,w,h,y]=sections[Math.round(v*7)],k=cos(tau*u)
return [x-.012*k*k,y+h*sin(tau*u)+.014*k*k*v,w*k]},40,7)
for(let j=0;j<4;j++){
let z=.057-j*.038,x=[.151,.158,.155,.143][j],a=[.105,.112,.102,.086][j],r=.0195-j*.001
let end=[x-.025,.02+a,z*.93]
sweep(hand,skin,[[x-.014,.019,z],[x+.019,.031,z*1.04],[x+.041,.02+a*.44,z*1.1],[x+.026,.02+a*.85,z],end],[r*1.15,r,r*.94,r*.88,r*.82],1)
ball(hand,skin,...end,r*.82)}
sweep(hand,skin,[[.036,.01,.034],[.057,.04,.062],[.063,.083,.073],[.091,.114,.065],[.118,.125,.055]],[.034,.031,.024,.021,.017])
ball(hand,skin,.118,.125,.055,.017)
// Trouser panels curve from hip to knee and across the opposite ankle.
let leg=new T.CatmullRomCurve3([[.22,.273,.022],[.47,.305,.073],[.69,.374,.207],[.874,.425,.383],[.862,.415,.526],[.675,.366,.67],[.416,.292,.769],[.148,.237+s*.04,.835+s*.084],[-.098,.205+s*.038,.87+s*.107],[-.284,.205+s*.016,.915+s*.106]].map(([x,y,z])=>V(x*s,y,z)))
let widths=[.25,.25,.222,.212,.21,.188,.169,.145,.135,.119],up=V(0,1,0)
function cloth(t,a,offset=0){
let h=leg.getTangent(t),side=h.clone().cross(up).normalize().multiplyScalar(s),top=side.clone().cross(h).multiplyScalar(s)
let k=t*9,i=Math.min(8,Math.floor(k)),w=widths[i]+(widths[i+1]-widths[i])*(k-i)
let fold=(at,slope,spread)=>Math.exp(-(((t-at+slope*cos(a))/spread)**2))
w+=.012*fold(.887,.024,.021)-.009*fold(.915,.021,.014)+.013*fold(.94,-.01,.018)+.008*fold(.53,-.043,.028)-.007*fold(.57,-.04,.018)+offset
return leg.getPoint(t).addScaledVector(side,w*power(cos(a),.93)).addScaledVector(top,w*power(sin(a),.94)).toArray()}
surface(boy,pants,(u,v)=>cloth(v,u*tau),30,80)
line(boy,seam,Array.from({length:58},(_,i)=>cloth(.09+i*.015,-.36,.002)),.0035)
surface(boy,shadow,(u,v)=>cloth(.955+.045*v,u*tau,.006),32,5)
line(boy,seam,Array.from({length:41},(_,i)=>cloth(.96,tau*i/40,.007)),.003)
line(boy,seam,[1,2,3,4,5].map(i=>seatPoint(PI+s*(.41+i*.067),i)),.003)
// Canvas sneakers, shaped instep and rubber foxing
let ankle=group(boy,-s*.231,.192+s*.016,.912+s*.106)
ankle.rotation.order='YZX';ankle.rotation.y=s*.15;ankle.rotation.z=-s*(.138+s*.025);ankle.rotation.x=1.02+s*.09
let shoe=group(ankle,s*.057,-.183,0);shoe.scale.x=-s
let profile=[[0,.08,.185],[.04,.114,.253],[.11,.132,.276],[.18,.136,.247],[.25,.139,.211],[.32,.142,.186],[.393,.145,.177],[.456,.134,.161],[.51,.107,.144],[.545,.073,.119],[.56,.006,.064]]
function upper(k,a,bump=0){
let i=Math.min(9,Math.floor(k)),[x,w,h]=profile[i].map((q,j)=>q+(k-i)*(profile[i+1][j]-q))
return [x,.051+(h+bump-.051)*power(sin(a),.82),(w+bump)*power(cos(a),.86)]}
surface(shoe,'#214982',(u,v)=>upper(v*10,u*PI),24,20)
surface(shoe,white,(u,v)=>upper(6.13+3.87*v,u*PI,.004),40,20)
for(let sign of [-1,1]){
line(shoe,'#b3c2db',Array.from({length:21},(_,j)=>upper(1+j*.254,sign===1?.76:PI-.76,.002)),.003)
for(let i=0;i<5;i++){
let k=1.38+i*.932,a=sign===1?.886:PI-.886
ball(shoe,'#e1dcd5',...upper(k,a,.006),.014)
line(shoe,white,Array.from({length:11},(_,j)=>upper(k+.75*j/10,a+sign*1.37*j/10,.012)),.007)
}}
for(let [low,high,c] of [[.001,.063,white],[.016,.025,'#43435a'],[.052,.066,'#e3ddd7']]){
surface(shoe,c,(u,v)=>{let a=u*tau;return [.276+.29*power(cos(a),.63),low+v*(high-low),(.152+(c===white?0:.002))*power(sin(a),.62)]},80,3)}
for(let y of [.002,.059])surface(shoe,white,(u,v)=>[.276+.29*v*power(cos(u*tau),.63),y,.152*v*power(sin(u*tau),.62)],80,2)
}
loft(head,skin,[[-.391,.02,.025,.146],[-.37,.095,.113,.139],[-.304,.219,.226,.083],[-.208,.319,.306,.046],[-.112,.359,.346,.023],[.02,.377,.365,.013],[.14,.381,.373],[.23,.363,.36],[.31,.326,.331],[.41,.2,.2],[.44,0,0]])
ball(head,hair,0,.103,-.092,.423,.448,.36)
const movingParts=new Set([body,head]);const eyes=[];let peekAt=-1e5,peekSide=1
ball(head,hair,0,.311,-.027,.387,.256,.362)
for(let s of [-1,1]){
ball(head,skin,.359*s,-.106,0,.071,.104,.062,-s*.35)
let path=(x,y,len,bend,z)=>Array.from({length:13},(_,i)=>{let t=i/12,k=x+len*t,h=y+bend*4*t*(1-t);return [s*k,h,sqrt(.377**2-k*k)+.013+h*.11+z]})
let lash=sweep(head,ink,path(.08,-.059,.166,-.026,.009),[.003,.009,.012,.011,.002])
let brow=sweep(head,hair,path(.073,.073,.194,.035,.008),[.004,.012,.009,.002])
const eyeMat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{lift:{value:0},side:{value:s},look:{value:0}},vertexShader:`
varying vec2 p;
void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
`,fragmentShader:`
varying vec2 p;uniform float lift,side,look;
void main(){
 float x=abs(p.x)-.163,y=p.y;
 float arch=max(0.,1.-pow(abs(x)/.083,2.));
 float bottom=-.059-.026*arch-.012*lift*arch;
 float top=-.059-.026*arch+.099*lift*arch;
 if(y<bottom||y>top||arch<=0.)discard;
 vec2 q=vec2((x+.005-side*look)/.046,(y+.038)/.058);
 float d=length(q);
 vec3 c=vec3(1.,.945,.862);
 vec3 amber=mix(vec3(.32,.107,.04),vec3(1.,.66,.19),smoothstep(-.4,.91,-q.y));
 amber+=.13*vec3(1.,.59,.18)*smoothstep(.42,.86,d)*pow(abs(sin(atan(q.y,q.x)*16.)),2.);
 amber=mix(amber,vec3(.17,.067,.08),smoothstep(.82,.98,d));
 amber=mix(vec3(.117,.051,.068),amber,smoothstep(.415,.49,length(q*vec2(1.47,.84))));
 c=mix(amber,c,smoothstep(.975,1.02,d));
 c*=.64+.36*smoothstep(.001,.036,top-y);
 c=mix(c,vec3(.39,.15,.12),1.-smoothstep(.0008,.0038,y-bottom));
 c=mix(c,vec3(1.,.99,.91),1.-smoothstep(.142,.18,length(q-vec2(-.34*side,.31))));
 c=mix(c,vec3(1.,.91,.73),1.-smoothstep(.06,.099,length(q-vec2(.43*side,-.43))));
 gl_FragColor=vec4(c,1.);
}`})
let eye=surface(head,eyeMat,(u,v)=>{let k=.079+u*.168,y=-.106+v*.132;return [s*k,y,sqrt(.377**2-k*k)+.02+y*.11]},40,8)
movingParts.add(lash);movingParts.add(brow);movingParts.add(eye)
eye.visible=false
let attr=lash.geometry.attributes.position,rest=attr.array.slice(),prev=0
eyes.push((amount,gaze)=>{
 let f=peekSide===s?amount:0
 if(!prev&&!f)return
 prev=f;eye.visible=f>.04;eyeMat.uniforms.lift.value=f;eyeMat.uniforms.look.value=gaze
 brow.position.y=.014*f;brow.position.z=.002*f
 for(let j=0;j<attr.count;j++){
 let a=Math.max(0,1-((Math.abs(rest[j*3])-.163)/.083)**2)*f
 attr.setY(j,rest[j*3+1]+.099*a);attr.setZ(j,rest[j*3+2]+.011*a)
 }
 attr.needsUpdate=true;lash.geometry.computeVertexNormals()
})
for(let i=0;i<3;i++)line(head,'#f29a85',path(.196+i*.022,-.145,.01,-.002,.004).map(([x,y,z],j)=>[x,y+j*.0015,z-.006]),.003)
mesh(head,new T.TorusGeometry(.137,.008,10,72),ink,s*.163,-.048,.362).rotation.y=s*.37
line(head,ink,[[s*.29,-.027,.314],[s*.35,-.001,.195],[s*.383,-.009,.013]],.009)
ball(head,'#d79854',s*.29,-.025,.319,.011)
loft(head,hair,[[.269,.144,.126,-.035,s*.303],[.412,.135,.108,-.032,s*.336],[.548,.082,.062,-.026,s*.385],[.698,.003,.003,-.018,s*.455]])
loft(head,'#f19480',[[.354,.09,.028,.056,s*.343],[.45,.086,.026,.057,s*.359],[.57,.042,.015,.022,s*.405],[.663,0,0,-.009,s*.448]])
for(let i=0;i<3;i++)sweep(head,'#ffc6a1',[[s*.33,.397,.088],[s*(.386+.022*i),.514-i*.036,.079]],[.034,0])
}
line(head,ink,[[-.036,-.039,.411],[0,-.015,.419],[.036,-.039,.411]],.008)
ball(head,skin,0,-.126,.367,.019,.019,.018)
sweep(head,'#8d4842',[[-.082,-.219,.344],[-.043,-.232,.346],[0,-.235,.346],[.043,-.232,.346],[.082,-.219,.344]],[.001,.004,.004,.004,.001])
function lock(p,pts,w,c,depth=.46){
let g=group(p,...pts[0]);locks.push(g);movingParts.add(g)
sweep(g,c,pts.map(a=>a.map((n,j)=>n-pts[0][j])),[.017,w*.79,w,w*.81,w*.4,0],depth)}
for(let m=0;m<17;m++){
let a=m*tau/17,g=group(head);g.rotation.y=a
let rear=Math.max(0,-cos(a)),lift=.008*sin(3*a)
lock(g,[[.016,.556,.012],[.042,.537+lift,.128+.05*rear],[.05,.487+lift,.239+.061*rear],[.042,.409+lift,.323+.101*rear],[.019,.326,.383+.082*rear],[-.045,.258-.111*rear,.41+.091*rear]],.082,pick([hair,'#613426','#592f26']),.47)}
for(let j=0;j<23;j++){
let g=group(head);g.rotation.y=.88+j*(tau-1.76)/22+(j===0?.285:j===1?.146:j===2?.055:0)
let k=(j%3)*.039,d=j%2?1:-1
lock(g,[[0,.478,.159],[.03*d,.284,.39],[0,.032,.448],[-.04*d,-.159,.402],[.04*d,-.321+k,.35]],.108,pick([hair,'#482521','#60362b']))
let f=Math.min(1,Math.max(0,(Math.abs(g.rotation.y-PI)*-1+2.01)*2.1))
lock(g,[[0,.54,.088],[.04,.475,.234+.056*f],[.024,.375,.362+.055*f],[-.029,.243,.448+.024*f],[j===0?.059:d*.039,j===0?.172:.098,j===0?.448:.479],[j===0?.077:d*.112,j===0?.115:.05+k,j===0?.457:.524]],.089,pick(['#623429','#542d25','#66392c']))
}
for(let s of [-1,1]){
if(s===1){
lock(head,[[.055,.524,.116],[.243,.364,.291],[.346,.174,.276],[.386,.025,.236],[.369,-.102,.226],[.302,-.194,.229]],.093,'#482521',.41)
lock(head,[[.066,.537,.14],[.217,.439,.305],[.337,.331,.337],[.425,.242,.303],[.49,.195,.242],[.552,.209,.191]],.081,'#693b2c',.41)
lock(head,[[.066,.531,.166],[.159,.427,.373],[.232,.284,.426],[.284,.152,.398],[.313,.035,.354],[.287,-.073,.337]],.077,'#603228',.44)
continue}
lock(head,[[.04,.544,.108],[s*.254,.353,.316],[s*.355,.128,.272],[s*.353,-.082,.226],[s*.298,-.193,.222]],.103,hair)
lock(head,[[.03,.537,.132],[s*.204,.4,.344],[s*.362,.25,.305],[s*.454,.166,.212],[s*.55,.18,.146]],.093,'#693b2c')
lock(head,[[.04,.54,.152],[s*.179,.369,.366],[s*.261,.209,.346],[s*.307,.038,.286],[s*.288,-.078,.291]],.078,'#5e3226')}
lock(head,[[.052,.512,.196],[-.112,.343,.412],[-.217,.187,.404],[-.263,.059,.342],[-.308,.004,.316]],.092,'#593026')
lock(head,[[.066,.539,.186],[.081,.373,.404],[.049,.229,.444],[-.018,.113,.443],[-.043,.005,.421]],.089,'#633529')
lock(head,[[.064,.538,.103],[-.003,.435,.372],[-.126,.316,.496],[-.278,.237,.46],[-.421,.268,.363]],.071,'#703e2d')
lock(head,[[.05,.517,.111],[.03,.629,.103],[-.048,.686,.093],[-.159,.692,.095],[-.249,.633,.118]],.022,hair,.8)
// Reuse the tube and its GPU buffers. Blend the bend up the free end
// while keeping the seated part fixed and the tip attached.
const tip=ball(S,hair,0,0,0,.069)
const tailPath=new T.CatmullRomCurve3([V(0,.331,-.284),V(-.002,.33,-.399),V(-.131,.29,-.512),V(-.53,.2,-.54),V(-.93,.19,-.41),V(-1.25,.44,-.35),V(-1.22,1.22,-.29),V(-1.23,1.49,-.26),V(-1.36,1.58,-.23)])
const tail=mesh(S,new T.TubeGeometry(tailPath,48,.068,12),hair)
const tailPos=tail.geometry.attributes.position.setUsage(T.DynamicDrawUsage)
const restTail=tailPos.array.slice()
tail.geometry.computeBoundingSphere()
tail.geometry.boundingSphere.radius+=.32
tail.geometry.attributes.normal.setUsage(T.DynamicDrawUsage)
let lastWag=-1
function wag(t){
if(t===lastWag)return
lastWag=t
let x=.14*sin(9*t),z=.23*sin(11*t),y=.08*sin(13*t)
tip.position.set(-1.36+x,1.58+y,-.23+z)
for(let ring=0;ring<=48;ring++){
 const bend=T.MathUtils.smoothstep(ring,24,47)
 const lift=T.MathUtils.smoothstep(ring,24,40)
 for(let i=ring*13;i<(ring+1)*13;i++){
  tailPos.setXYZ(i,restTail[3*i]+x*bend,restTail[3*i+1]+y*lift,restTail[3*i+2]+z*bend)
 }
}
tailPos.needsUpdate=true
tail.geometry.computeVertexNormals()
}
// Bake rigid pieces into one indexed mesh per moving parent. Positions
// and normals stay local so head turns, breathing and ray picking still work.
function batchRigid(root){
 const positions=[],normals=[],tints=[],indices=[]
 const point=V(),matrix=new T.Matrix4(),normalMatrix=new T.Matrix3()
 root.updateWorldMatrix(true,true)
 const inverse=root.matrixWorld.clone().invert()
 function add(part){
  if(movingParts.has(part))return
  if(!part.isMesh){
   for(const child of [...part.children])add(child)
   return
  }
  const tint=part.material.uniforms?.tint?.value
  if(!tint)return
  const geometry=part.geometry,{position,normal}=geometry.attributes
  const base=positions.length/3
  matrix.multiplyMatrices(inverse,part.matrixWorld)
  normalMatrix.getNormalMatrix(matrix)
  for(let i=0;i<position.count;i++){
   point.fromBufferAttribute(position,i).applyMatrix4(matrix).toArray(positions,positions.length)
   point.fromBufferAttribute(normal,i).applyNormalMatrix(normalMatrix).toArray(normals,normals.length)
   tint.toArray(tints,tints.length)
  }
  const index=geometry.index
  for(let i=0;i<(index?index.count:position.count);i++)indices.push(base+(index?index.getX(i):i))
  part.removeFromParent()
 }
 for(const child of [...root.children])add(child)
 const geo=new T.BufferGeometry()
 geo.setIndex(indices)
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
 geo.setAttribute('shade',new T.Float32BufferAttribute(tints,3))
 mesh(root,geo,batchedMaterial)
}
const baseMaterial=mat(hair)
const batchedMaterial=new T.ShaderMaterial({
 side:T.DoubleSide,
 defines:{BATCH_TINT:1},
 vertexShader:baseMaterial.vertexShader,
 fragmentShader:baseMaterial.fragmentShader
})
for(const root of [boy,body,head])batchRigid(root)
let skyFailed=false,shown=false;const tex=new T.TextureLoader().load('sky.png',undefined,undefined,()=>{skyFailed=true});tex.colorSpace=T.SRGBColorSpace;tex.wrapS=T.MirroredRepeatWrapping
const sky=mesh(S,new T.SphereGeometry(90,72,36),new T.MeshBasicMaterial({map:tex,side:T.BackSide}))
let uv=sky.geometry.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*2+.079,(uv.getY(i)-.5)*3+.50)
const ground=(x,z)=>{
 const r=Math.hypot(x,z),d=Math.max(0,r-1.12),k=Math.max(0,r-2.45),a=Math.atan2(z,x)
 let patch=T.MathUtils.smoothstep(Math.hypot((x-1.455)*1.58,(z-.78)*2.1),.82,1.31);return -.026+patch*(-d*d*.112+.042*sin(x*3+z)*sin(z*3)*Math.min(1,r*r*.47)+k*(.125*sin(5*a+.6)+.071*cos(9*a)+.035*sin(4*x-2*z)*cos(z*2.7))-.091*k*k)
}
const meadow=surface(S,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}),(u,v)=>{let x=sin(u*tau)*v*10,z=cos(u*tau)*v*10;return [x,ground(x,z),z]},160,60)
const turf=meadow.geometry.attributes.position,shades=new Float32Array(turf.count*3)
for(let i=0;i<turf.count;i++){
 let x=turf.getX(i),z=turf.getZ(i),r=Math.hypot(x,z)
 let f=.51+.19*sin(3*x+z)*cos(4*z-x)+.10*sin(7*x-2*z)+.10*cos(22*x+12*z)+.1*sin(31*z-7*x)
 let c=new T.Color('#536636').lerp(new T.Color('#afae58'),f).multiplyScalar(Math.min(1,.38+r*.45)*Math.max(.49,1-(r-2)*.084))
 c.toArray(shades,i*3)}
meadow.geometry.setAttribute('color',new T.BufferAttribute(shades,3))
let pos=[],cols=[]
function tri(a,b,c,h,j=h,k=h){pos.push(...a,...b,...c);cols.push(...h,...j,...k)}
function col(c,f=1){return new T.Color(c).multiplyScalar(f).toArray()}
for(let i=0;i<42000;i++){
let a=rand()*tau,d=sqrt(rand())*4.2,x=cos(a)*d,z=sin(a)*d,y=ground(x,z),m=Math.min(1,Math.max(0,(d-1.11)*2)),h=(.026+m*(.078+.048*sin(5*x+z*2)))*(.4+rand()),w=.007+rand()*.012,f=(.36+.7*m)*(.85+.26*sin(x*4)*cos(z*5)+rand()*.22)
let cropped=((x-1.455)/.352)**2+((z-.78)/.266)**2<1.13
if(cropped)h*=.055
tri([x-w,y,z-w],[x+w,y,z+w],[x+h*(rand()-.25),y+h,z+h*(rand()-.5)],col('#394832',f),col('#768647',f),col(pick(['#e3cf68','#b4c963','#ffe89c','#c3bd53']),f))
if(m>.42&&rand()<.027&&!cropped){
let b=y+h+.05+rand()*.115,r=.017+rand()*.031,cc=col(pick(['#fff9e2','#fffcee','#ffbe65','#f5a6bf','#bb9fea'])),o=[x,b,z]
tri([x-.005,y,z],[x+.005,y,z],o,col('#718337'))
for(let j=0;j<6;j++){let t=j*tau/6,p=k=>[x+cos(k)*r,b+r*(.29+sin(k)*.61),z+sin(k)*r]
tri(o,p(t-.49),p(t+.49),col('#ffab30'),cc,cc)}
}}
const meadowSeed=seed
const greens=['#b5cb60','#9fbd54','#d4ce64','#ffe899','#89b462'].map(c=>new T.Color(c))
const roots=new T.Color('#425a2e'),mid=new T.Color('#7f993c')
const blades=109000,grass=new T.BufferGeometry(),verts=new Float32Array(blades*9),colors=new Float32Array(blades*9)
for(let i=0;i<blades;i++){
 let a=rand()*tau,d=i<51000?sqrt(3.76**2+rand()*(6.55**2-3.76**2)):sqrt(6.42**2+rand()*(100-6.42**2))
 let x=cos(a)*d,z=sin(a)*d,y=ground(x,z),k=1+(d-4)*.095
 let patch=.55+.23*sin(3*x+z)*cos(4*z-x)+.135*sin(7*x-2*z)+.08*cos(22*x+12*z)
 let h=k*(.095+patch*.112)*(.62+rand()*.78),w=k*(.012+rand()*.016),angle=tau*rand(),dx=w*cos(angle),dz=w*sin(angle)
 let f=(.72+patch*.52+rand()*.24)*Math.max(.53,1-(d-4)*.078),tip=pick(greens)
 let off=i*9
 verts.set([x-dx,ground(x-dx,z-dz)-.01,z-dz,x+dx,ground(x+dx,z+dz)-.01,z+dz,x+h*(.22+rand()-.5+.13*sin(z*3)),y+h,z+h*(rand()-.5)],off)
 colors.set([roots.r*f,roots.g*f,roots.b*f,mid.r*f,mid.g*f,mid.b*f,tip.r*f,tip.g*f,tip.b*f],off)
 if(rand()<.013&&patch>.35){
 let b=y+h+.028+rand()*.117,r=(.018+rand()*.033)*k,o=[x,b,z],cc=col(pick(['#fff9e2','#fffcee','#ffbe65','#f5a6bf','#bb9fea']),f)
 tri([x-.006,y-.02,z],[x+.006,y-.02,z],o,col('#718337'))
 for(let j=0;j<6;j++){let t=j*tau/6,p=q=>[x+cos(q)*r,b+r*(.29+sin(q)*.61),z+sin(q)*r]
 tri(o,p(t-.49),p(t+.49),col('#ffab30'),cc,cc)}
 }}
grass.setAttribute('position',new T.BufferAttribute(verts,3));grass.setAttribute('color',new T.BufferAttribute(colors,3))
mesh(S,grass,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}))
seed=meadowSeed
let field=new T.BufferGeometry
field.setAttribute('position',new T.Float32BufferAttribute(pos,3));field.setAttribute('color',new T.Float32BufferAttribute(cols,3))
mesh(S,field,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}))
pos=cols=null
let c=document.createElement('canvas');c.width=c.height=128;let g=c.getContext('2d'),r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'white');r.addColorStop(.52,'#ffffffaa');r.addColorStop(1,'#ffffff00');g.fillStyle=r;g.fillRect(0,0,128,128);let glow=new T.CanvasTexture(c)
mesh(S,new T.PlaneGeometry(3.43,2.4),new T.MeshBasicMaterial({map:glow,color:0x231429,transparent:true,opacity:.85,depthWrite:false}),.08,.026,.356).rotation.x=-PI/2
for(let s of [-1,1])mesh(S,new T.PlaneGeometry(.96,.57),new T.MeshBasicMaterial({map:glow,color:0x191521,transparent:true,opacity:.8,depthWrite:false}),-s*.49,.032,.87+s*.107).rotation.x=-PI/2
// Device geometry is in the same world coordinates as Tanner.
const phoneScale=.58;const mobile=group(S,1.455,-.026+.167*phoneScale,.78),yaw=-.32,tilt=.72
mobile.scale.setScalar(phoneScale);mobile.rotation.order='YXZ';mobile.rotation.set(-tilt,yaw,0,'YXZ')
const W=.782,Hs=.391
function slab(parent,w,h,r,d,color,x,y,z){
 const outline=new T.Shape(),a=w/2,b=h/2
 outline.moveTo(-a+r,-b);outline.lineTo(a-r,-b);outline.quadraticCurveTo(a,-b,a,-b+r)
 outline.lineTo(a,b-r);outline.quadraticCurveTo(a,b,a-r,b);outline.lineTo(-a+r,b);outline.quadraticCurveTo(-a,b,-a,b-r)
 outline.lineTo(-a,-b+r);outline.quadraticCurveTo(-a,-b,-a+r,-b)
 const geom=new T.ExtrudeGeometry(outline,{depth:d,bevelThickness:.002,bevelSize:.002,bevelSegments:2,curveSegments:5})
 return mesh(parent,geom,color,x,y,z)
}
slab(mobile,.842,.444,.057,.036,'#bd9868',0,0,-.021)
slab(mobile,.835,.438,.055,.006,'#141422',0,0,.015)
slab(mobile,.828,.43,.052,.005,'#27324a',0,0,-.027)
slab(mobile,.79,.401,.037,.003,'#090916',0,0,.021)
slab(mobile,.111,.008,.003,.018,'#e3bd88',.151,.223,-.011)
for(let x of [-.176,-.081])slab(mobile,.08,.008,.003,.018,'#e3bd88',x,.223,-.011)
slab(mobile,.006,.078,.002,.003,'#04050b',-.405,0,.022)
ball(mobile,'#425277',-.404,.065,.022,.006,.006,.003)
for(let j=0;j<2;j++)for(let k=0;k<6;k++)ball(mobile,'#120e18',.421,(.058+k*.015)*(j?1:-1),-.004,.002,.004,.004)
slab(mobile,.005,.066,.002,.013,'#1c1521',.421,0,-.01)
slab(mobile,.178,.1,.025,.014,'#151826',.284,.138,-.042)
for(let x of [.249,.321]){
 ball(mobile,'#a49a87',x,.14,-.045,.036,.036,.009)
 ball(mobile,'#101524',x,.14,-.052,.031,.031,.008)
 ball(mobile,'#35486c',x,.14,-.058,.016,.016,.004)
 ball(mobile,'#b3c9df',x+.007,.15,-.062,.003)
}
const stand=group(S,1.455,-.026+.076*phoneScale,.78);stand.scale.setScalar(phoneScale);stand.rotation.y=yaw
slab(stand,.396,.242,.018,.013,'#433a49',0,.038,-.18).rotation.x=.64
slab(stand,.396,.362,.014,.012,'#393442',0,-.074,-.066).rotation.x=-PI/2
mesh(S,new T.PlaneGeometry(.73,.42),new T.MeshBasicMaterial({map:glow,color:0x160f22,transparent:true,opacity:.85,depthWrite:false}),1.46,-.011,.806).rotation.x=-PI/2
batchRigid(mobile)
const display=document.createElement('canvas');display.width=512;display.height=256
const pen=display.getContext('2d'),texture=new T.CanvasTexture(display)
pen.scale(512/1200,256/600);texture.generateMipmaps=true;texture.minFilter=T.LinearMipmapLinearFilter;texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy())
const glass=mesh(mobile,new T.PlaneGeometry(W,Hs),new T.MeshBasicMaterial({map:texture,alphaTest:.35,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-4}),0,0,.0285)
let painted="",frameInGlass=false
function drawDisplay(){
 const hash=[current,streaming,Math.floor(+seek.value),musicSlider.value,ready,blocked,msg.textContent,!!tex.image,frameInGlass].join('|')
 if(hash===painted)return
 dirty=true
 painted=hash
 const p=pen,cream='#ffedcd',pale='#f1c48f'
 function label(text,x,y,size,color=cream,weight=500,align='left',max=540){
 p.fillStyle=color;p.textAlign=align;p.font=weight+' '+size+'px system-ui';p.fillText(text,x,y,max)}
 function disk(x,y,r,c){p.fillStyle=c;p.beginPath();p.arc(x,y,r,0,tau);p.fill()}
 function rect(x,y,w,h,r,c){p.fillStyle=c;p.beginPath();p.roundRect(x,y,w,h,r);p.fill()}
 function range(y,v){rect(628,y-5,500,10,5,'#ffffff3a');rect(628,y-5,500*v,10,5,pale);disk(628+v*500,y,14,cream)}
 p.clearRect(0,0,1200,600);p.save();p.beginPath();p.roundRect(0,0,1200,600,48);p.clip()
 let bg=p.createLinearGradient(640,0,1180,600);bg.addColorStop(0,'#40334d');bg.addColorStop(1,'#141c33');p.fillStyle=bg;p.fillRect(0,0,1200,600)
 if(tex.image)p.drawImage(tex.image,tex.image.width*.19,0,tex.image.height,tex.image.height,0,0,575,600)
 let wash=p.createLinearGradient(0,0,0,600);wash.addColorStop(0,'#130f3100');wash.addColorStop(1,'#140c2cc9');p.fillStyle=wash;p.fillRect(0,0,575,600)
 label('Purrvana',36,531,48,'#fff6df',600)
 label('T A N N E R    /    M O U N T A I N   S E S S I O N S',38,568,17)
 label(current===0?'↻   LOCAL LOOP':'♫   '+current+'  /  '+(tracks.length-1),625,70,30,pale)
 label('TRACKS  ▾',1134,70,27,pale,600,'right')
 let title=tracks[current][1].split(' (')[0]
 label(title,625,149,43,'#fff7e9',650,'left',520)
 label(tracks[current][2],625,201,32,pale,500,'left',510)
 range(261,+seek.value/(+seek.max||1))
 label(timerLabel(+seek.value),626,310,25);label(timerLabel(+seek.max),1128,310,25,cream,500,'right')
 disk(878,399,67,cream)
 if(streaming){for(let x of [853,886])rect(x,372,16,54,4,'#35263b')}
 else{p.fillStyle='#35263b';p.beginPath();p.moveTo(863,367);p.lineTo(911,399);p.lineTo(863,431);p.fill()}
 for(let dir of [-1,1]){
 let x=878+dir*173;p.save();p.translate(x,399);p.scale(dir,1)
 p.fillStyle=cream;p.beginPath();p.moveTo(-21,-25);p.lineTo(16,0);p.lineTo(-21,25);p.fill();rect(15,-25,8,50,2,cream);p.restore()}
 range(514,+musicSlider.value/100)
 label(msg.textContent||'Volume   '+musicSlider.value+'%',625,572,26,cream,500,'left',510)
 p.restore();texture.needsUpdate=true
}
function moveCamera(d){
 C.position.set(sin(az)*cos(el)*d,Math.max(.26,sin(el)*d+target),cos(az)*cos(el)*d)
 C.lookAt(0,target,0)
}
let petals=[],dust=[]
for(let i=0;i<111;i++){
let p=ball(S,pick(['#ffb0ac','#ffe2d4','#ff97a8']),0,0,0,.017,.005,.033)
petals.push([p,rand(),rand()*7-4.3,rand()*tau])}
function updatePetals(seconds){
 // Bound flutter by the travel rate so neither drift nor descent stalls.
 for(let i=0;i<petals.length;i++){
  const [p,start,z,phase]=petals[i]
  const travel=seconds*(7+i%6)/180
  const u=(start+travel)%1
  const wind=travel*tau
  const x=-5+10*u+.22*sin(5*wind+phase)
  const y=4.6-5.7*u+.64*sin(phase)+.075*sin(7*wind+phase)
  const depth=z+.21*cos(4*wind+phase)
  p.position.set(x,y,depth)
  p.rotation.set(wind*7+phase,phase+wind*5,wind*6)
  const fade=clamp(Math.min(u,1-u)*12,0,1)
  const aboveGround=clamp((y-ground(x,depth))*4,0,1)
  const clearOfTanner=clamp((Math.hypot(x,depth)-.76)*3,0,1)
  p.scale.set(.017,.005,.033).multiplyScalar(fade*aboveGround*clearOfTanner)
 }
}
let lights=new T.SpriteMaterial({map:glow,color:0xffe6a2,transparent:true,blending:T.AdditiveBlending,depthWrite:false})
for(let i=0;i<91;i++){let p=put(S,new T.Sprite(lights),rand()*8-4,rand()*3,rand()*5-3);dust.push([p,p.position.clone()])}
let az=.08,el=.088,dist=5.88,target=1.39,A=az,E=el,D=dist,H=target,playing=true,time=0,last=performance.now(),nav=document.querySelector('nav'),timer

// Keep the canvas, camera and fixed controls inside the same visible rectangle.
const viewport = window.visualViewport
let viewWidth, viewHeight, renderScale, pixelLimit=1.4, dirty=true
function resize(){
 const w = Math.max(1, Math.floor(viewport?.width || document.documentElement.clientWidth))
 let h = Math.max(1, Math.floor(viewport?.height || document.documentElement.clientHeight))
 // Home Screen WebKit can subtract the status bar even with viewport-fit=cover.
 // Keep the visual viewport for keyboard resizing, panning and zoom.
 if(navigator.standalone && viewport?.scale===1 && viewport.offsetTop===0){
  const root=document.documentElement
  const fullHeight=Math.max(root.clientHeight,window.innerHeight)
  if(fullHeight>h){
   const inset=parseFloat(getComputedStyle(root).getPropertyValue('--safe-top'))
   if(fullHeight-h<=inset+1)h=fullHeight
  }
 }
 const scale = Math.min(pixelLimit, devicePixelRatio, Math.sqrt(800000/(w*h)))
 const style = document.body.style
 style.transform = 'translate('+(viewport?.offsetLeft || 0)+'px,'+(viewport?.offsetTop || 0)+'px)'
 if(w===viewWidth && h===viewHeight && scale===renderScale)return
 viewWidth=w
 viewHeight=h
 renderScale=scale
 style.width=w+'px'
 style.height=h+'px'
 style.setProperty('--vh',h/100+'px')
 style.setProperty('--vw',w/100+'px')
 document.body.classList.toggle('landscape',w>h && h<=540)
 document.body.classList.toggle("compactSheet",h<470 && w<540)
 C.aspect=w/h
 C.updateProjectionMatrix()
 dirty=true
 R.setDrawingBufferSize(w,h,scale)
 R.domElement.style.width=w+"px"
 R.domElement.style.height=h+"px"
}
resize()
window.addEventListener('resize',resize)
viewport?.addEventListener('resize',resize)
viewport?.addEventListener('scroll',resize)
window.addEventListener('pageshow',resize)
let fingers=new Map(),canvas=R.domElement,clamp=(n,a,b)=>Math.max(a,Math.min(n,b)),zoom=f=>{D=clamp(D*f,1.52,10);H=1.39+.62*clamp((5.88-D)/3.46,0,1)}
let tap=null
const ray=new T.Raycaster()
canvas.onpointerup=e=>{
 const hit=tap;tap=null
 if(!hit||hit.id!==e.pointerId||Math.hypot(e.clientX-hit.x,e.clientY-hit.y)>8)return
 let box=canvas.getBoundingClientRect()
 ray.setFromCamera(new T.Vector2((e.clientX-box.left)*2/box.width-1,1-(e.clientY-box.top)*2/box.height),C)
 const subject=avatars.root()||boy
 const phoneHit=ray.intersectObject(mobile,true)[0]
 if(phoneHit&&phoneHit.distance<(ray.intersectObject(subject,true)[0]?.distance??Infinity)){openMusic();return}
 if(subject!==boy||performance.now()-peekAt<2050)return
 if(ray.intersectObject(subject,true).length||ray.intersectObject(tail,true).length||ray.intersectObject(tip,true).length){
 peekSide=C.position.x>=0?1:-1;peekAt=performance.now()
 }
}
canvas.onpointercancel=()=>{tap=null;}
canvas.onpointerdown=e=>{
tap=!fingers.size&&e.button===0?{id:e.pointerId,x:e.clientX,y:e.clientY}:null;
canvas.setPointerCapture(e.pointerId);fingers.set(e.pointerId,e)}
canvas.onlostpointercapture=e=>fingers.delete(e.pointerId)
canvas.onpointermove=e=>{if(tap&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>8)tap=null
let b=fingers.get(e.pointerId);if(!b)return
if(fingers.size>1){let other=[...fingers.values()].find(x=>x!=b),gap=k=>Math.hypot(k.clientX-other.clientX,k.clientY-other.clientY);zoom((gap(b)+1)/(gap(e)+1))}
else{A-=(e.clientX-b.clientX)*.006;E=clamp(E+(e.clientY-b.clientY)*.005,-.1,1.24)}
fingers.set(e.pointerId,e)}
canvas.onwheel=e=>{zoom(Math.exp(e.deltaY*.001))}
home.onclick=()=>{setView(false);A=Math.round(A/tau)*tau+.08;E=.088;zoom(5.88/D)}
near.onclick=()=>{setView(true);E=.018;zoom(2.42/D)}
play.onclick=()=>{playing=!playing;last=performance.now();dirty=true;updatePause()}
canvas.addEventListener('webglcontextrestored',()=>{dirty=true})
document.addEventListener('visibilitychange',()=>{
 if(navigator.standalone&&!document.hidden)resize()
 last=performance.now();dirty=true
})

