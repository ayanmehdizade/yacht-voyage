import * as T from 'three'
import {Reflector} from 'three/addons/objects/Reflector.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {yacht} from './yacht.js'
import {salon} from './salon.js'

export async function embark(canvas, url) {
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
 const scene=new T.Scene(), cam=new T.PerspectiveCamera(44,1,.045,850)
 const boat=new T.Group()
 scene.add(boat)
 const sun=new T.DirectionalLight(0xffdeb1,2.05)
 sun.position.set(14,18,12)
 sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-19,right:19,bottom:-18,top:18,near:.1,far:60})
 sun.shadow.mapSize.setScalar(innerWidth<700?1024:2048)
 sun.shadow.normalBias=.018
 sun.shadow.bias=-.00018
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFSoftShadowMap
 renderer.shadowMap.autoUpdate=false
 renderer.shadowMap.needsUpdate=true
 scene.add(sun,new T.HemisphereLight(0xfff6eb,0x9bc4d2,1.44))
 const sky=await new T.TextureLoader().loadAsync(url)
 sky.colorSpace=T.SRGBColorSpace
 sky.wrapS=T.MirroredRepeatWrapping
 const dome=new T.Mesh(new T.SphereGeometry(410,64,32),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:{photo:{value:sky},offset:{value:0}},
  vertexShader:`varying vec3 dir;
  void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform sampler2D photo; uniform float offset; varying vec3 dir;
  void main(){
    vec3 d=normalize(dir);
    vec2 uv=vec2(.50+(atan(d.x,-d.z)+1.12-offset)/1.85, .184+max(0.,asin(d.y))/.688);
    vec3 col=texture2D(photo,uv).rgb;
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
  }`
 }))
 dome.renderOrder=-10
 scene.add(dome)
 const water=new Reflector(new T.PlaneGeometry(1100,1100),{textureWidth:640,textureHeight:368,multisample:0,clipBias:.001})
 water.rotation.x=-Math.PI/2
 const mat=water.material
 mat.uniforms.t={value:0}
 mat.vertexShader='varying vec3 world;\n'+mat.vertexShader.replace('vUv =','world=(modelMatrix*vec4(position,1.)).xyz; vUv =')
 mat.fragmentShader=`uniform sampler2D tDiffuse;
 uniform float t;
 varying vec4 vUv; varying vec3 world;
 float hash(vec2 p){vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
 float noise(vec2 p){
   vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
   return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
 }
 void main(){
   vec3 v=cameraPosition-world;
   float l=length(v);v/=l;
   vec2 p=vec2(world.x*.72-world.z*.68,world.z*.72+world.x*.68);
   float a=noise(p*vec2(.64,2.2)+t*.22);
   float b=noise(p*vec2(2.,7.)+vec2(t*.16,-t*.55)+a*2.);
   float c=noise(p*vec2(4.,16.)+t*.8+b*.6);
   float n=.56*a+.31*b+.13*c-.5;
   float fade=1.-smoothstep(20.,180.,l);
   vec2 uv=vUv.xy/vUv.w+vec2(.035*(b-.5),.146*n+.025*(c-.5))*fade;
   vec3 refl=texture2D(tDiffuse,clamp(uv,.003,.997)).rgb;
   float f=pow(1.-clamp(v.y+.36*n,0.,1.),3.);
   vec3 sea=mix(vec3(.003,.052,.068),vec3(.012,.255,.248),clamp(.38+1.3*n,0.,1.));
   vec3 col=mix(sea,refl,.23+.68*f);
   float glint=fade*pow(max(0.,dot(normalize(v.xz),vec2(.825,.565))),160.);
   col+=glint*vec3(1.,.68,.28)*smoothstep(.20,.38,n+v.y*-.24+.06*c)*4.;
   col*=1.-.58*(1.-smoothstep(0.,2.,length(max(abs(world.xz)-vec2(3.5,13.),0.))));
   gl_FragColor=vec4(col,1.);
   #include <colorspace_fragment>
 }`
 scene.add(water)
 // Reuse the reflection while the observer is stationary.
 const reflect=water.onBeforeRender
 let previous=''
 water.onBeforeRender=function(...args){
   const key=cam.matrixWorld.elements.join(',')+cam.aspect
   if(key!==previous){previous=key;reflect.apply(this,args)}
 }
 yacht(T,boat)
 salon(T,boat)
 const fabric=new T.MeshStandardMaterial({color:0xf6e6cd,roughness:.87})
 const teak=new T.MeshStandardMaterial({color:0x8d5031})
 const blue=new T.MeshStandardMaterial({color:0x16374a})
 const brass=new T.MeshStandardMaterial({color:0xc69655,metalness:.38})
 const frame=new T.MeshStandardMaterial({color:0x18262a,metalness:.36})
 const glass=new T.MeshPhongMaterial({color:0x466775,transparent:true,opacity:.28,depthWrite:false})
 function box(obj,mat,x,y,z,w,h,d,r=0){
   const m=new T.Mesh(r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),mat)
   obj.add(m);m.position.set(x,y,z);return m
 }
 const doors=[]
 for(const s of [-1,1]){
   const panel=new T.Group();boat.add(panel);doors.push(panel)
   for(const [obj,x,w,z] of [[panel,s*.764,1.53,4.88],[boat,s*2.43,1.8,4.8]]){
    box(obj,glass,x,2.82,z,w,2.6,.018)
    for(const side of [-1,1])box(obj,frame,x+side*w/2,2.82,z,.046,2.6,.055)
   }
   box(panel,brass,s*.11,2.75,4.96,.033,.74,.055,.016)
   box(boat,teak,2.34*s,1.745,7.36,1.34,.45,3.88,.085)
   box(boat,fabric,2.89*s,2.19,7.36,.34,.96,3.95,.12)
   for(let i=0;i<4;i++){
     box(boat,fabric,2.24*s,1.99,5.9+i*.97,1.17,.24,.96,.09)
     box(boat,i%3?fabric:blue,2.63*s,2.37,5.9+i*.97,.29,.63,.82,.115).rotation.z=-s*.21
   }
   for(const z of [6,7.3,8.6])box(boat,brass,s*1.86,4.105,z,.15,.03,.15,.014)
 }
 boat.traverse(o=>{if(o.isMesh&&!o.material.transparent){o.castShadow=true;o.receiveShadow=true}})
 const V=(...a)=>new T.Vector3(...a)
 let path,goal,w,h,mobile
 function resize(){
    w=canvas.clientWidth;h=canvas.clientHeight;mobile=w/h<1.04
    cam.aspect=w/h
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.5,Math.sqrt(1580000/(w*h))))
    renderer.setSize(w,h,false)
    const distance=mobile?Math.max(1.12,.86/cam.aspect):Math.max(.86,1.62/cam.aspect)
    const curve=points=>new T.CatmullRomCurve3(points,false,'catmullrom',.38)
    path=curve([V(26*distance,5.45*distance,30*distance),V(15*distance,5.6,29*distance),V(4,3.75,22),V(0,2.6,15.3),V(0,3.05,10.6),V(0,3.08,6.55),V(0,3.05,3.65),V(.12,3.02,-.35)])
    goal=curve([V(0,2.5,0),V(0,2.7,1),V(0,2.65,4),V(0,2.53,7),V(0,2.68,3),V(0,2.67,1),V(.12,2.48,-1),V(-1.7,2.46,-4)])
 }
 resize()
 const smooth=T.MathUtils.smoothstep
 return (p,t)=>{
   if(canvas.clientWidth!==w||canvas.clientHeight!==h)resize()
   const intro=1-smooth(p,0,.34)
   cam.position.copy(path.getPoint(p))
   cam.lookAt(goal.getPoint(p))
   cam.fov=T.MathUtils.lerp(mobile?54:36, mobile?76:64,smooth(p,.01,.56))
   cam.setViewOffset(w,h,mobile?0:-w*.193*intro,-h*(mobile?.134:.059)*intro,w,h)
   dome.material.uniforms.offset.value=mobile?.175*intro:0
   dome.position.set(cam.position.x,0,cam.position.z)
   mat.uniforms.t.value=t
   for(let i=0;i<2;i++)doors[i].position.x=(i?1:-1)*smooth(p,.535,.751)*1.5
   water.visible=true
   renderer.render(scene,cam)
 }
}
