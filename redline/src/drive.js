import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js'
import {standard,paint} from './surface'
import {road} from './road'
import {effects} from './effects'
import {title} from './title'
const smooth=(a,b,x)=>T.MathUtils.smoothstep(x,a,b)
const V=(...args)=>new T.Vector3(...args)
function aggregate(rand){
 const data=new Uint8Array(512*512*4)
 for(let i=0;i<data.length;i++)data[i]=rand()*256
 let field=new Float32Array(512*512)
 for(let n=8;n<=512;n*=2){
 let v=Float32Array.from({length:n*n},rand)
 for(let y=0;y<512;y++)for(let x=0;x<512;x++){
 let s=x*n/512,t=y*n/512,k=s|0,l=t|0,i=(k+1)%n,j=(l+1)%n,a=s-k,b=t-l
 field[x+y*512]+=((v[k+l*n]*(1-a)+v[i+l*n]*a)*(1-b)+(v[k+j*n]*(1-a)+v[i+j*n]*a)*b-.5)*.49*(8/n)**.43
 }}
 field.forEach((a,i)=>data[4*i]=Math.min(255,Math.max(0,128+318*a)))
 const tex=new T.DataTexture(data,512,512)
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true
 return tex
}
async function vehicle({scene,shader,u}){
 let decoder=new DRACOLoader().setDecoderPath('./draco/')
 let model=await new GLTFLoader().setDRACOLoader(decoder).loadAsync('./458.glb')
 decoder.dispose()
 const car=model.scene
 scene.add(car)
 const shaders={}
 car.traverse(o=>{
 if(!o.isMesh)return
 let n=o.name
 let kind=n==='body'?1:n==='glass'?2:n.startsWith('tire')?3:/rim|chrome|metal|nuts/.test(n)?4:/lights_red|brakes/.test(n)?5:/leds|^lights$/.test(n)?6:/yellow|centre/.test(n)?7:/brake/.test(n)?8:0
 o.material=shaders[kind]??=shader(paint,standard,{uniforms:{...u,kind:{value:kind}},transparent:kind===2,depthWrite:kind!==2,side:kind===2?T.DoubleSide:T.FrontSide})
 })
 let wheels=['fl','fr','rl','rr'].map(name=>car.getObjectByName('wheel_'+name))
 return {car,wheels}
}
const post=`
uniform sampler2D image;
uniform vec2 pixel;
uniform float pace,boost,time;
varying vec2 U;
void main(){
 vec2 q=U-.5;float r=dot(q,q);
 vec2 uv=U;
 vec3 color=texture2D(image,uv).rgb;
 vec2 fringe=q*r*(.002+pace*.004);
 color.r=texture2D(image,uv+fringe).r;color.b=texture2D(image,uv-fringe).b;
 vec3 glow=vec3(0.);
 vec3 motion=vec3(0.);
 for(int i=0;i<10;i++){
 float k=float(i)+1.;
 vec2 shift=vec2(sin(k*2.4),cos(k*2.4))*k*k*.32*pixel;
 vec3 b=texture2D(image,uv+shift).rgb;
 glow+=max(b-.67,vec3(0.));
 motion+=texture2D(image,uv-q*(pace+.42*boost)*k*.009).rgb;
 }
 color=mix(color,motion*.1,smoothstep(.076,.38,r)*pace*.86);
 color+=glow*.079;
 color=(color-.28)*1.09+.28;
 color*=1.-r*.86;
 color+=.028*(fract(52.982*fract(dot(gl_FragCoord.xy+time,vec2(.06711056,.00583715))))-.5);
 gl_FragColor=vec4(color,1.);
}`
export async function drive(canvas,state){
 const gl=new T.WebGLRenderer({canvas,powerPreference:'high-performance'})
 let seed=5432
 const rand=()=> (seed=seed*16807%2147483647)/2147483647
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.034,550),under=camera.clone()
 const wet=new T.WebGLRenderTarget(2,2),screen=new T.WebGLRenderTarget(2,2,{samples:2})
 const u={}
 for(let [key,value] of Object.entries({time:0,phase:0,travel:0,curve:0,turn:0,pace:0,boost:0,ambient:V(),skyColor:V(),lamps:V(),zones:new T.Vector4(),autoPos:V(),grain:aggregate(rand),wet:wet.texture,reflected:new T.Matrix4(),image:screen.texture,pixel:new T.Vector2()}))u[key]={value}
 const shader=(fragmentShader,vertexShader=standard,extra={})=>new T.ShaderMaterial({uniforms:u,vertexShader,fragmentShader,...extra})
 function mesh(g,m,parent=scene){let x=new T.Mesh(g,m);parent.add(x);return x}
 const kit={scene,shader,mesh,u,rand}
 const track=road(kit),logo=title(scene)
 const {car,wheels}=await vehicle(kit)
 const update=effects(kit,car)
 const pass=new T.Scene(),flat=new T.OrthographicCamera(-1,1,1,-1,0,1)
 mesh(new T.PlaneGeometry(2,2),shader(post,'varying vec2 U;void main(){U=uv;gl_Position=vec4(position.xy,0.,1.);}'),pass)
 let w,h,cap=1930000,slow=0
 function size(){
 w=innerWidth;h=innerHeight
 gl.setPixelRatio(Math.min(devicePixelRatio*1.12,1.85,Math.sqrt(cap/w/h)));gl.setSize(w,h,false)
 screen.setSize(canvas.width,canvas.height);wet.setSize(Math.ceil(canvas.width*.52),Math.ceil(canvas.height*.52))
 camera.aspect=w/h;u.pixel.value.set(1/canvas.width,1/canvas.height)
 }
 size();addEventListener('resize',size)
 let clock=performance.now(),p=state.progress,t=0,s=0,mx=0,my=0,boost=0,lastKey=''
 function animate(now){
 requestAnimationFrame(animate)
 if(document.hidden)return
 let frame=(now-clock)*.001,dt=Math.min(frame,.065)
 clock=now
 const still=state.reduce,key=[w,h,state.progress,state.held].join('/')
 if(still&&key===lastKey)return
 lastKey=still?key:''
 let ease=still?1:1-Math.exp(-dt*6.5)
 p+=(state.progress-p)*ease
 mx+=((still?0:state.x)-mx)*ease;my+=((still?0:state.y)-my)*ease
 boost+=(Number(state.held)-boost)*ease
 if(!still)t+=dt
 let speed=smooth(.002,.14,p)*(1-smooth(.883,.996,p))
 let pace=speed*(.62+.18*Math.sin(p*16))+boost*.64
 if(!still)s+=pace*dt*57
 else s=570*p
 u.time.value=t;u.travel.value=s;u.phase.value=p;u.boost.value=boost;u.pace.value=pace
 u.curve.value=.0017*Math.sin(p*18)*speed
 u.lamps.value.set(.83,.937,1)
 u.ambient.value.set(.14,.18,.226);u.skyColor.value.set(.24,.33,.45);u.zones.value.set(1,0,0,0)
 car.position.set(mx*speed*.95,.0016*Math.sin(t*7.)*speed,0)
 car.rotation.y=-mx*.074*speed
 u.autoPos.value.copy(car.position)
 wheels.forEach(w=>w.rotation.x=-s/.345)
 let theta=-.76+mx*.16-p*5.4
 let radius=6.25+Math.max(0,1.52-w/h)*4.24
 camera.position.set(Math.sin(theta)*radius,.935+my*.31+.045*Math.sin(t*.71),-Math.cos(theta)*radius)
 camera.fov=34+Math.max(0,1.36-w/h)*19-boost*3
 const look=V(0,.995,.12)
 camera.updateProjectionMatrix();camera.lookAt(look);camera.rotateZ(-.024+mx*.017);camera.updateMatrixWorld()
 update(p,t,mx);track.update(camera,p);logo(camera,p,w/h)
 under.copy(camera);under.position.y*=-1;under.up.set(0,-1,0);under.lookAt(look.x,-look.y,look.z);under.updateMatrixWorld()
 u.reflected.value.multiplyMatrices(under.projectionMatrix,under.matrixWorldInverse)
 track.ground.visible=false;gl.setRenderTarget(wet);gl.render(scene,under)
 track.ground.visible=true;gl.setRenderTarget(screen);gl.render(scene,camera)
 gl.setRenderTarget(null);gl.render(pass,flat)
 state.tick(p,pace,boost,t)
 if(!still){
 slow=frame>.036?slow+1:Math.max(0,slow-1)
 if(slow>22&&cap>635000){cap*=.74;slow=0;size()}
 }
 }
 requestAnimationFrame(animate)
}
