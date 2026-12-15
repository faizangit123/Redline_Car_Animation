import * as T from 'three'
import {common,standard,asphalt} from './surface'
const built=common+`
uniform float loopSize;
attribute vec3 instanceColor;
varying vec3 tag;
void main(){
 tag=instanceColor;U=uv;
 mat4 m=instanceMatrix;
 float local=m[3].z;
 float shift=mod(local+travel+loopSize*.5,loopSize)-loopSize*.5;
 m[3].z=shift;
 vec3 v=(m*vec4(position,1.)).xyz;
 S=vec3(v.xy,v.z-shift+local);
 mat3 q=mat3(m);
 N=normalize(q*(normal/vec3(dot(q[0],q[0]),dot(q[1],q[1]),dot(q[2],q[2]))));
 if(tag.x<5.9)v.x+=bend(v.z);
 W=v;
 gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);
}`.replace('attribute vec3 instanceColor;','')
const shade=common+`
varying vec3 tag;
void main(){
 vec3 n=normalize(N),view=normalize(cameraPosition-W);
 vec3 a=abs(n);
 vec2 st=a.x>.6?S.zy:(a.y>.6?S.xz:S.xy);
 float k=tag.x;
 float light=tag.y;
 float x=abs(S.x),h=S.y;
 vec3 c;
 float d=length(cameraPosition-W);
 if(k>=6.){
   vec2 grid=st*vec2(.58,.32);
   vec2 id=floor(grid);
   vec2 f=fract(grid);
   float glow=hash(id+tag.z);
   float window=band(f.x-.5,.315,.044)*band(f.y-.48,.236,.03);
   float bar=step(.91,fract(f.y*7.));
   float row=step(.952,hash(vec2(id.y,tag.z)));
   c=vec3(.025,.044,.073)*(.48+.72*tag.y)+skyColor*(.12+.23*max(n.y,0.)+.09*n.x);
   c+=window*step(.63,glow)*mix(vec3(.44,.75,1.),vec3(1.,.69,.39),hash(id+17.))*(glow-.37)*(1.-bar*.31);
   c+=row*band(f.y-.09,.027,.022)*lamps;
   c+=skyColor*pow(max(dot(reflect(-view,n),vec3(.4,.23,-.8)),0.),6.);
   if(k>6.5)c+=vec3(1.,.026,.006)*band(f.x-.5,.394,.05)*.84;
   float haze=1.-exp(-.0033*d);
   gl_FragColor=vec4(mix(c,skyColor*.64+ambient*.26,haze*.89),1.);return;
 }
 vec3 grit=texture2D(grain,st*.19).rgb;
 float fine=texture2D(grain,st*2.64).b;
 vec2 tile=fract(st*vec2(.5,.8));
 float joint=1.-smoothstep(.001,.008,min(tile.x,tile.y));
 float stud=1.-smoothstep(.008,.015,length(min(tile,1.-tile)-.056));
 float leak=noise(st*vec2(.36,.017));
 float occlusion=.41+.59*smoothstep(.0,.63,h);
 float rim=pow(sat(1.-abs(dot(n,view))),4.);
 float lamp=exp(-abs(x-2.7)*.81-abs(h-5.6)*.48);
 float side=exp(-abs(h-2.25)*1.17-abs(x-7.4)*.58);
 float wash=.28+.65*pow(.5+.5*cos(S.z*.7854),3.);
 float reflection=sat(.52+dot(n,normalize(vec3(-sign(S.x),1.,-.47)))*.41);
 float mat=(.66+.42*grit.x+.31*leak+.19*fine-.35*joint-.39*stud);
 vec3 diffuse=(vec3(.078,.086,.097)+ambient*.33+lamps*(lamp*.68+side*.48+wash*.18))*reflection;
 c=diffuse*occlusion*mat;
 c+=vec3(1.,.09,.008)*exp(-abs(h-1.07)*2.1)*.46;
 if(k>.5)c=(c*.45+lamps*(.1*rim+.13*reflection*wash))*mat;
 if(k>1.5)c=lamps*(1.2+.34*light);
 if(k>2.5)c=vec3(1.,.099,.009)*(1.+light*.39);
 if(k>3.5)c=mix(vec3(.035),vec3(.89,.85,.71),step(.5,fract(S.z*.62+h*.81)))*mat*.77;
 if(k>4.5)c=mix(vec3(.058,.054,.054),lamps*.83,step(.42,fract((S.z-abs(h-2.8))*.91)))*mat;
 gl_FragColor=vec4(fog(c,W),1.);
}`
const sky=common+`
void main(){
 vec3 v=normalize(W-cameraPosition);
 float height=sat(v.y);
 vec2 p=v.xz/(.12+height)*.22;
 float cloud=noise(p+vec2(.002*time,0.))*.71+noise(p*2.9)*.29;
 vec3 c=mix(skyColor*1.42,ambient*.57,smoothstep(.0,.56,height));
 c*=.77+.38*cloud;
 float sun=length(v-normalize(vec3(.27,.115,-1.)));
 c+=zones.z*vec3(1.,.61,.27)*(.74*exp(-sun*5.)+band(sun, .054,.003));
 gl_FragColor=vec4(c,1.);
}`
export function road({u,shader,mesh,scene,rand}){
 const skyDome=mesh(new T.SphereGeometry(445,32,24),shader(sky,standard,{side:T.BackSide}))
 const ground=mesh(new T.PlaneGeometry(490,510),shader(asphalt));ground.rotation.x=-Math.PI/2
 let cube=new T.BoxGeometry(),cyl=new T.CylinderGeometry(.5,.5,1,10),temp=new T.Object3D()
 function batch(loop=192){
 const parent=new T.Group();scene.add(parent)
 const parts=[[],[]]
 function add(x,y,z,w,h,d,material=0,angle=0,pitch=0,type=0){
 temp.position.set(x,y,z);temp.rotation.set(pitch,0,angle);temp.scale.set(w,h,d);temp.updateMatrix()
 parts[type].push([temp.matrix.clone(),new T.Color(material,rand(),rand()*107.)])
 }
 function finish(){
 let material=shader(shade,built,{uniforms:{...u,loopSize:{value:loop}}})
 parts.forEach((list,i)=>{
 if(!list.length)return
 let m=new T.InstancedMesh(i?cyl:cube,material,list.length)
 list.forEach(([tr,tag],j)=>{m.setMatrixAt(j,tr);m.setColorAt(j,tag)})
 m.frustumCulled=false;parent.add(m)
 })
 return parent
 }
 return [add,finish]
 }
 const [rail,base]=batch(),[wall,tunnel]=batch(),[city,town]=batch(512),[wire,bridge]=batch(240),[light,lanterns]=batch()
 for(let j=-12;j<12;j++){
 let z=j*8
 wall(0,5.91,z,16,.42,8.02)
 for(let s of [-1,1]){
 rail(s*6.67,.26,z,.63,.52,8.02)
 rail(s*6.41,.51,z,.081,.072,7.99,1)
 rail(s*6.372,.32,z,.031,.043,1.02,3)
 rail(s*6.81,.96,z,.23,.134,8,1)
 for(let i=-3;i<=3;i+=2)rail(s*6.81,.68,z+i,.09,.62,.08,1)
 wall(s*7.77,2.85,z,.46,5.7,8.01)
 wall(s*6.95,5.17,z,.19,1.8,8.02,1,s*.79)
 wall(s*7.47,2.13,z,.076,1.73,7.98,1)
 wall(s*7.39,1.23,z,.094,.071,7.94,3)
 wall(s*7.402,3.08,z,.12,.098,6.74,2)
 wall(s*7.396,2.23,z-2.71,.16,1.21,1.74,5)
 for(let i=0;i<4;i++){
 wall(s*7.48,3.55+.153*i,z,.115,.106,8.,1,0,Math.PI/2,1)
 wall(s*(.53+i*.29),5.55,z,.162,.169,8,1)
 }
 for(let x of [2.8,5.74]){
 wall(s*x,5.49,z,.71,.31,8.,1)
 wall(s*x,5.32,z,x>4?.134:.36,.064,7.12,2)
 }
 wall(s*6.04,2.29,z+3.93,.53,4.62,.52,0)
 wall(s*6.04,2.29,z+3.93,.551,3.12,.31,1)
 wall(s*6.04,1.02,z+3.93,.584,.53,.55,4)
 wall(s*5.74,3.31,z+3.93,.051,1.56,.14,3)
 wall(s*5.34,4.82,z+3.93,.56,2.13,.47,0,s*.89)
 for(let i=0;i<4;i++)wall(s*(3.52+.31*i),5.63,z,.18,.19,8,1)
 // Gantry lighting above the open expressway
 if(j%2===0){
 light(s*6.88,3.35,z,.107,6.7,.107,1,0,0,1)
 light(s*5.62,6.73,z,2.65,.13,.16,1,s*-.14)
 light(s*4.69,6.8,z,1.03,.08,.31,2)
 }
 }
 wall(0,5.26,z+3.93,9.24,.19,.48,1)
 }
 const inner=tunnel(),rails=base(),outside=lanterns()
 for(let s of [-1,1]){
 for(let i=0;i<166;i++){
 let z=rand()*490-245,x=s*(15+Math.pow(rand(),1.5)*146)
 let w=6+rand()*12,h=4+rand()**1.52*(Math.abs(x)*1.25+24)
 city(x,h*.5-2,z,w,h,w*.78,6)
 city(x,h-2,z,w*.72,2.6,w*.57,6)
 if(i%3===0)city(x-w*s*.5,h*.69,z,.32,h*.47,w*.25,7)
 if(i%2===0){city(x,h+1,z,.11,6,.11,1);city(x,h+4,z,.29,.43,.29,3)}
 }
 for(let j=-2;j<=1;j++){
 const center=j*60
 wire(s*8.18,16,center,1.71,32,2.21,0,s*.068)
 wire(s*8.18-.11*s,16,center+1.14,.081,32,.091,2,s*.068)
 for(let k=-14;k<=14;k++){
 let z=center+k*2,h=29-.88*Math.abs(k)*2
 wire(s*6.96,h*.5,z,.062,h,.062,1)
 wire(s*6.96,h,z,.19,3.08,.19,0,0,-Math.sign(k)*.84)
 }
 wire(0,28,center,15.2,1.14,1.41)
 wire(0,12,center,15.7,.64,1.42)
 }
 }
 let skyline=town(),cables=bridge()
 return {ground,update(camera,p){
 skyDome.position.copy(camera.position)
 inner.visible=u.zones.value.x+u.zones.value.w>.001
 inner.position.y=0
 outside.visible=u.zones.value.x+u.zones.value.w<.999
 cables.visible=u.zones.value.z>.001
 skyline.visible=p>.085
 }}
}
