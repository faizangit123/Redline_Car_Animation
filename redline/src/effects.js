import * as T from 'three'
import {common,standard} from './surface'
export function effects({scene,shader,mesh,u,rand},car){
 // Depth-tested headlamp cores, anamorphic flares and brake lamp spill.
 for(const sign of [-1,1]){
  for(const rear of [0,1]){
   const lamp=mesh(new T.PlaneGeometry(1,1),shader(`
   varying float visibility;varying vec2 tex;uniform float rear;
   void main(){
   vec2 v=tex*2.-1.;float r=length(v);
   float glow=exp(-r*6.)*.43+exp(-r*19.)*.89+exp(-r*52.)*1.7;
   float streak=exp(-abs(v.y)*220.)*exp(-abs(v.x)*4.)*.65;
   vec3 c=mix(vec3(.58,.79,1.),vec3(1.,.045,.008),rear);
   gl_FragColor=vec4(c,(glow+streak)*visibility);
   }`,`varying float visibility;varying vec2 tex;uniform float rear;
   void main(){
   tex=uv;
   vec4 center=modelViewMatrix*vec4(0.,0.,0.,1.);
   vec3 aim=(modelViewMatrix*vec4(0.,0.,rear>.5?1.:-1.,0.)).xyz;
   visibility=smoothstep(.13,.82,dot(normalize(-center.xyz),normalize(aim)));
   center.xy+=position.xy*vec2(3.31,1.86);
   center.z+=.093;
   gl_Position=projectionMatrix*center;
   }`,{uniforms:{...u,rear:{value:rear}},transparent:true,depthWrite:false,blending:T.AdditiveBlending}),car)
   lamp.position.set(sign*(rear?.757:.677),rear?.87:.609,rear?2.075:-1.863)
   lamp.renderOrder=4
  }
 }
 // Driver. Local +Z is aft.
 const driver=new T.Group();driver.position.set(-.367,0,.114);car.add(driver)
 const finish=shader(common+`
 void main(){
 vec3 n=normalize(N),v=normalize(cameraPosition-W);
 float c=.5+.5*n.y;
 float rim=pow(1.-abs(dot(v,n)),2.);
 vec3 shell=vec3(.71,.74,.78)*(.18+.72*c);
 float stripe=band(abs(S.x)-.054,.013,.003);
 shell=mix(shell,vec3(.78,.045,.0),stripe);
 if(S.z<-.032&&S.y>-.056&&S.y<.037)shell=vec3(.008,.015,.023)+lamps*.18*pow(c,3.);
 gl_FragColor=vec4(shell+rim*.17,1.);}`)
 const suit=shader(common+`void main(){gl_FragColor=vec4(.058,.066,.083,1.);}`)
 const helmet=mesh(new T.SphereGeometry(.128,36,24),finish,driver)
 helmet.scale.set(1,1.13,1.14);helmet.position.set(0,1.067,.012)
 const torso=mesh(new T.CapsuleGeometry(.148,.24,6,16),suit,driver)
 torso.scale.x=1.47;torso.position.y=.743;torso.rotation.x=.17
 for(let s of [-1,1]){
   for(let [a,b] of [[[s*.175,.866,0],[s*.227,.675,-.14]],[[s*.227,.675,-.14],[s*.14,.842,-.444]]]){
     let start=new T.Vector3(...a),end=new T.Vector3(...b)
     let arm=mesh(new T.CapsuleGeometry(.056,start.distanceTo(end),6,12),suit,driver)
     arm.position.copy(start).lerp(end,.5)
     arm.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),end.sub(start).normalize())
   }
 }
 // Streaks and displaced road mist are drawn at physical distances from the camera.
 const rainGeo=new T.BufferGeometry(),seeds=[]
 for(let i=0;i<6600;i++){
 let x=rand()*22-11,y=rand()*9,z=rand()*44-22
 seeds.push(x,y,z,x+.001,y+.01,z)
 }
 rainGeo.setAttribute('position',new T.Float32BufferAttribute(seeds,3))
 const rain=new T.LineSegments(rainGeo,shader(`varying float opacity;void main(){gl_FragColor=vec4(.71,.82,1.,opacity);}`,`
 uniform float travel,pace,time;uniform vec4 zones;varying float opacity;
 void main(){vec3 v=position;
 float tip=mod(float(gl_VertexID),2.);
 v.y=mod(v.y-time*5.,9.)-tip*.146;
 v.z=mod(v.z+travel,44.)-22.+tip*pace*.86;
 v.x+=tip*.021;
 opacity=(.17*zones.y+.065*zones.z)*smoothstep(0.,2.,length(v-cameraPosition));
 gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);
 }`,{transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 rain.frustumCulled=false;scene.add(rain)
 const drops=new T.BufferGeometry(),seeds2=[]
 for(let i=0;i<3700;i++)seeds2.push(rand()-.5,rand(),rand())
 drops.setAttribute('position',new T.Float32BufferAttribute(seeds2,3))
 let spray=new T.Points(drops,shader(`varying float alpha;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(.66,.71,.81,(1.-smoothstep(.0,.5,r))*alpha);}`,`
 uniform float time,pace,travel;varying float alpha;
 void main(){
 float t=fract(position.z+travel*.127);
 vec3 v=vec3(sign(position.x)*(.827+t*.69)+position.x*t*1.24,.012+position.y*t*(1.8-t),1.65+t*7.);
 vec4 eye=modelViewMatrix*vec4(v,1.);
 alpha=.169*pace*(1.-t)*(1.-position.y*.61);
 gl_PointSize=clamp((13.+71.*t)/-eye.z,1.,69.);
 gl_Position=projectionMatrix*eye;
 }`,{transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 spray.frustumCulled=false;car.add(spray)
 return function(p,t,x){
 helmet.rotation.y=-x*.26+.037*Math.sin(t*1.4)
 helmet.rotation.z=x*.089
 rain.visible=p>.116&&p<.71
 }
}
