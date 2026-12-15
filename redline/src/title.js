import * as T from 'three'

const glyphs={
 R:[[[0,0],[0,100],[49,100],[60,89],[60,54],[51,45],[61,0],[37,0],[29,39],[23,39],[23,0]],[[23,57],[37,57],[37,81],[23,81]]],
 E:[[[0,0],[0,100],[54,100],[54,81],[23,81],[23,61],[49,61],[49,42],[23,42],[23,20],[55,20],[55,0]]],
 D:[[[0,0],[0,100],[48,100],[60,88],[60,12],[48,0]],[[23,20],[36,20],[36,80],[23,80]]],
 L:[[[0,0],[0,100],[23,100],[23,20],[51,20],[51,0]]],
 I:[[[0,0],[0,100],[23,100],[23,0]]],
 N:[[[0,0],[0,100],[21,100],[41,52],[41,100],[62,100],[62,0],[41,0],[21,48],[21,0]]]
}
export function title(scene){
 const root=new T.Group();scene.add(root)
 let dx=0
 let letters=[...'REDLINE'].map((key,i)=>{
 const [outline,...holes]=glyphs[key]
 const pts=a=>a.map(([x,y])=>new T.Vector2(x+.17*y,y))
 const shape=new T.Shape(pts(outline))
 shape.holes=holes.map(h=>new T.Path(pts(h)))
 const g=new T.ExtrudeGeometry(shape,{depth:3.1,bevelEnabled:true,bevelThickness:.49,bevelSize:.36,bevelSegments:2})
 g.translate(dx,-50,0)
 dx+=Math.max(...outline.map(v=>v[0]))+5
 let m=new T.Mesh(g,new T.ShaderMaterial({vertexShader:`
 varying vec3 pos,axis;
 void main(){pos=position;axis=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`
 varying vec3 pos,axis;
 void main(){
 float v=pos.y*.01+.5;
 vec3 c=mix(vec3(.58,.63,.66),vec3(.985,.984,.95),smoothstep(.14,.72,v));
 c=mix(vec3(.27,.32,.39),c,max(axis.z,0.));
 gl_FragColor=vec4(c,1.);
 }`}))
 root.add(m);return m
 })
 letters.forEach(m=>m.geometry.translate(-dx*.5-5,0,0))
 const center=new T.Vector3()
 return function(cam,p,aspect){
 root.visible=p<.127
 if(!root.visible)return
 const dist=10.5
 let span=2*Math.tan(cam.fov*Math.PI/360)*dist
 let scale=Math.min(span*.333/100,span*aspect*.88/(dx+10))
 let q=T.MathUtils.smoothstep(p,.006,.123)
 center.set(0,span*(aspect<.86?.234:.15)+q*4.,-dist).applyMatrix4(cam.matrixWorld)
 root.position.copy(center);root.quaternion.copy(cam.quaternion)
 root.scale.setScalar(scale)
 letters.forEach((m,i)=>{
 const a=T.MathUtils.smoothstep(p,.002+.005*(6-i),.081+.005*(6-i))
 m.position.set((i-3)*a*32,a*a*495,a*61)
 m.rotation.set(a*.83,a*.16*(i-3),-.024*a*(i-3))
 })
 }
}
