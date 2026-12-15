// Floating origin. Values written to render targets are scene-graded RGB.
export const common=`
uniform float time,travel,pace,phase,curve,boost,turn;
uniform vec3 lamps,skyColor,ambient,autoPos;
uniform vec4 zones;
uniform sampler2D grain;
varying vec3 W,N,S;
varying vec2 U;
float sat(float x){return clamp(x,0.,1.);}
float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
float noise(vec2 u){return texture2D(grain,u).r;}
float band(float d,float w,float edge){return 1.-smoothstep(w,w+edge,abs(d));}
float bend(float z){return z*z*curve;}
vec3 fog(vec3 c,vec3 w){
 float d=length(cameraPosition-w);
 float f=1.-exp(-d*(.011+.017*zones.x+.011*zones.w));
 return mix(c,ambient*.79+skyColor*.38,f*f+.12*f*(1.-f));
}
`
export const standard=common+`
void main(){
 U=uv;
 vec4 pos=modelMatrix*vec4(position,1.);
 W=pos.xyz;N=mat3(modelMatrix)*normal;S=position;
 gl_Position=projectionMatrix*viewMatrix*pos;
}`
// Evaluate elongated luminaires against the reflected view ray.
// Coating and substrate have different lobe widths.
export const paint=common+`
uniform float kind;
vec3 room(vec3 dir,vec3 x,float blur){
 float top=sat(dir.y*3.5+.5);
 float rim=pow(1.-abs(dir.y),5.);
 vec3 c=mix(vec3(.046,.049,.057),mix(ambient*.66,skyColor,.54),top);
 float outside=1.-zones.x-zones.w;
 float h=(5.6-x.y)/max(.001,dir.y);
 vec2 hit=x.xz+dir.xz*h;
 float dist=abs(hit.x-bend(hit.y));
 float z=hit.y-travel;
 float box=band(dist-2.7,.24,.19+blur);
 float slot=band(dist-5.7,.19,.09+blur);
 float panel=band(dist,1.65,.38+blur);
 float pulse=smoothstep(.0,.4,abs(fract(z/8.)-.5)*8.);
 c+=lamps*(box*.93+slot*.52+panel*.26)*pulse*(1.-.77*outside)*smoothstep(.0,.21,dir.y);
 float side=(7.65-sign(dir.x)*x.x)/max(.01,abs(dir.x));
 vec2 wall=x.yz+dir.yz*side;
 float strip=band(wall.x-2.07,.16,.12+blur);
 float longLight=band(wall.x-3.8,.55,.14+blur);
 float frequency=fract((wall.y-travel)/8.);
 c+=(lamps*longLight*.71+vec3(1.,.135,.021)*strip)*(.32+.68*smoothstep(.12,.18,frequency));
 c+=rim*(mix(vec3(.16,.186,.22),skyColor,outside)+lamps*.31);
 float grid=band(fract(wall.x*1.7)-.5,.19,.08)*band(fract(wall.y*1.5)-.5,.28,.1);
 c+=grid*outside*vec3(.45,.43,.36)*rim;
 return c;
}
void main(){
 vec3 n=normalize(N);
 if(!gl_FrontFacing)n=-n;
 vec3 v=normalize(cameraPosition-W);
 float nv=abs(dot(n,v)),f=pow(1.-sat(nv),4.);
 vec3 r=reflect(-v,n);
 float up=.18+.82*sat(n.y*.78+.32);
 float ao=.34+.66*smoothstep(.06,.91,W.y);
 float fill=.14+.58*up+.15*dot(n,normalize(vec3(.5,1.,-.8)));
 float sun=max(0.,dot(r,normalize(vec3(.56,.31,-.78))));
 vec3 env=room(r,W,kind==1.?0.:.25);
 vec3 c;
 if(kind==1.){
   float sparkle=hash(gl_FragCoord.xy);
   vec3 coat=vec3(.96,.105,.019);
   float pearl=sat(n.x*.48+.5);
   coat.g+=.087*pearl+.025*sparkle;
   coat*=vec3(1.,.91,.82)+.17*lamps;
   float gloss=pow(max(max(env.r,env.b),env.g),2.);
   c=coat*(fill*.89+.16+.21*gloss+.11*sat(n.z));
   c=mix(c,env,clamp(.052+.79*f+.29*gloss,.0,.92));
   c+=vec3(.71,.56,.33)*pow(sun,130.)*zones.z;
   c*=ao;
 }else if(kind==2.){
   c=vec3(.015,.021,.029)+env*(.21+.65*f);
   gl_FragColor=vec4(c,W.y<.78?.15:.54+f*.31);return;
 }else if(kind==3.){
   float tread=sin(atan(S.y,S.z)*153.);
   c=(vec3(.085,.086,.091)*(fill+.51)+env*(.029+.096*f))*ao*(.965+.035*tread);
 }else if(kind==4.){
   c=(vec3(.135)+env*(.78+f*.31))*ao;
 }else if(kind==5.){
   c=vec3(1.4,.046,.002)+env*.08;
 }else if(kind==6.){
   c=vec3(.67,.83,.98)+env*.53;
 }else if(kind==7.){
   c=vec3(.98,.7,.02)*fill+env*.16;
 }else if(kind==8.){
   c=vec3(.37,.39,.41)*fill+env*.26;
 }else{
   c=vec3(.038,.041,.045)*(fill+.39)+env*(.036+.14*f);
 }
 gl_FragColor=vec4(c,1.);
}`
export const asphalt=common+`
uniform sampler2D wet;
uniform mat4 reflected;
void main(){
 vec2 point=vec2(W.x-bend(W.z),W.z-travel);
 vec2 st=point*vec2(.23,.094);
 float distanceToEye=length(W-cameraPosition);
 vec3 grit=texture2D(grain,st).rgb;
 float rough=noise(st*.26);
 vec3 micro=texture2D(grain,st*3.).rgb;
 float puddles=smoothstep(.31,.68,rough*.66+grit.r*.34);
 vec4 clip=reflected*vec4(W,1.);
 vec2 uv=clip.xy/clip.w*.5+.5;
 vec2 offset=(grit.gb-.5)+(micro.rg-.5)*.56;
 uv+=offset*vec2(.039,.139)*(.29+.81*puddles)/(1.+.066*distanceToEye);
 vec3 mirror=texture2D(wet,clamp(uv,.002,.998)).rgb;
 float fres=.24+.72*pow(1.-abs(normalize(W-cameraPosition).y),3.);
 float x=abs(point.x),z=point.y;
 float paint=band(x-5.44,.05,.022)+band(x-5.71,.044,.014)+band(x-2.05,.071,.022)*step(.61,fract(z/8.));
 float seam=band(fract(z/4.)-.5,.001,.001)+band(x-3.75,.007,.005);
 float scuff=band(abs(point.x)-.84,.106,.14);
 vec3 base=vec3(.114,.126,.147)*(.42+grit.r*.67+micro.b*.56)*(.82+.29*rough-.21*seam-.18*scuff);
 base+=paint*(.28+grit.r*.49)*mix(vec3(.77,.84,.87),vec3(1.,.54,.12),step(4.,x));
 vec3 c=mix(base,mirror,fres*(.82-.48*puddles));
 vec2 car=W.xz-autoPos.xz;
 float shadow=length(max(abs(car-vec2(0.,.17))-vec2(.73,1.93),0.));
 c*=.11+.89*smoothstep(.0,.48,shadow);
 float tire=length(vec2(abs(car.x)-.84,min(abs(car.y+1.16),abs(car.y-1.5))));
 c*=smoothstep(.11,.23,tire);
 float fall=max(0.,-car.y-1.75);
 float cone=1.-smoothstep(.2,.95+fall*.34,abs(abs(car.x)-.72));
 c+=vec3(.62,.75,.88)*cone*exp(-fall*.138)*smoothstep(0.,1.4,fall)*(.4+grit.r*.6);
 c+=vec3(.5,.014,.001)*smoothstep(1.96,2.7,car.y)*exp(-abs(car.y-2.)*.7)*band(abs(car.x)-.72,.1,.71);
 gl_FragColor=vec4(fog(c,W),1.);
}`

