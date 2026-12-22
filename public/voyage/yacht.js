import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

// All dimensions are in metres. The swim platform faces positive Z.
export function yacht(T, boat) {
  const vec = (x,y,z)=>new T.Vector3(x,y,z)
  const piles = new Map()
  const material = (color,roughness=.45,metalness=.04,params={}) =>
    new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide,...params})
  const white = material(0xf5f3e9,.26), shadow = material(0xb8bcb9),
    black=material(0x0c1820,.25), glass=material(0x163444,.11,.42),
    chrome=material(0xe1e7e9,.21,.62), bronze=material(0xc79759,.25,.46),
    linen=material(0xeddec6,.8), blue=material(0x15334b,.85),
    stepLight=new T.MeshBasicMaterial({color:0xffda91,side:T.DoubleSide}),
    visor=material(0x346074,.13,.16,{transparent:true,opacity:.58,depthWrite:false})
  function put(mat,g,x=0,y=0,z=0,rx=0,ry=0,rz=0){
    if(!piles.has(mat))piles.set(mat,[])
    if(g.index) g=g.toNonIndexed()
    if(rx)g.rotateX(rx)
    if(ry)g.rotateY(ry)
    if(rz)g.rotateZ(rz)
    g.translate(x,y,z)
    piles.get(mat).push(g)
  }
  function box(m,x,y,z,w,h,d,r=0,rx=0,ry=0,rz=0){
    put(m,r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),x,y,z,rx,ry,rz)
  }
  const cyl=(m,x,y,z,a,b,h)=>put(m,new T.CylinderGeometry(a,b,h,24),x,y,z)
  function orb(m,x,y,z,a,b,c){
    put(m,new T.SphereGeometry(1,16,10).scale(a,b,c),x,y,z)
  }
  function bar(m,r,a,b){
    const p=vec(...a),q=vec(...b),mid=p.clone().lerp(q,.5)
    const rod=new T.CylinderGeometry(r,r,p.distanceTo(q),8)
    rod.applyQuaternion(new T.Quaternion().setFromUnitVectors(vec(0,1,0),q.sub(p).normalize()))
    put(m,rod,...mid.toArray())
  }
  function tube(m,r,points){
    const curve = new T.CatmullRomCurve3(points.map(p=>vec(...p)))
    put(m,new T.TubeGeometry(curve,Math.max(12,points.length*3),r,7,false))
  }
  function surface(m,uCount,vCount,point){
    const pos=[],uv=[],idx=[]
    for(let j=0;j<=vCount;j++)for(let i=0;i<=uCount;i++){
      let u=i/uCount,v=j/vCount,p=point(u,v)
      pos.push(...p);uv.push(u,v)
      const a=j*(uCount+1)+i,b=a+uCount+1
      if(i<uCount&&j<vCount)idx.push(a,a+1,b,b,a+1,b+1)
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setIndex(idx)
    g.computeVertexNormals()
    put(m,g)
  }
  // Procedural caulk and grain keep the planks continuous across the terrace.
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=1024
  const ctx=canvas.getContext('2d')
  let seed=57
  const rand=()=>((seed=(seed*16807)%2147483647)/2147483647)
  for(let i=0;i<16;i++){
    const x=i*64
    ctx.fillStyle='hsl('+(30+rand()*4)+',39%,'+(55+rand()*9)+'%)'
    ctx.fillRect(x,0,64,1024)
    for(let l=0;l<420;l++){
      ctx.fillStyle=rand()>.55?'#5b301512':'#fff4d715'
      ctx.fillRect(x+rand()*61,rand()*1300-280,rand()*3,rand()*280)
    }
    ctx.fillStyle='#5b4632';ctx.fillRect(x,0,2.5,1024)
    ctx.fillRect(x,Math.round(rand()*1024),64,1.8)
  }
  const tex=new T.CanvasTexture(canvas)
  tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4
  const teak=material(0xffffff,.64,0,{map:tex})
  // Hull cross sections and sweeping raised bow
  const rise=z=>.98*Math.pow(Math.max(0,(-z-6)/10),2)
  const beam=z=>Math.max(.035,3.74-3.70*Math.pow(Math.max(0,(1-z)/17),4.6)-.36*Math.pow(Math.max(0,z/12.5),3))
  const chine=y=>y<.15?.975+.21*(y-.15):.975+.025*(y-.15)/1.37
  const spans=(a,b,n,f)=>Array.from({length:n+1},(_,i)=>f(a+(b-a)*i/n))
  const both=[-1,1]
  function rail(s,a,b,n,path,rBase=.025){
    const run=h=>tube(chrome,h===1?rBase:.011,spans(a,b,n*2,z=>{
      const [x,y]=path(z);return [s*x,y+h*.91,z]
    }))
    run(.36);run(.67);run(1)
    spans(a,b,n,z=>{
      const [x,y]=path(z)
      cyl(chrome,s*x,y+.45,z,.018,.023,.9)
      cyl(chrome,s*x,y+.025,z,.052,.056,.05)
    })
  }
  for(const s of both){
    for(const [y0,y1,m] of [[-1,.09,black],[.09,.16,bronze],[.16,1.4,white],[1.4,1.45,chrome],[1.45,1.52,white]]){
      surface(m,76,1,(u,v)=>{
        const z=-16+28.38*u, y=y0+(y1-y0)*v
        return [s*beam(z)*chine(y),y+rise(z)*Math.max(0,y/1.52),z]
      })
    }
    // Long tapering, segmented lower-deck glazing with polished mullions.
    for(let i=0;i<9;i++){
      surface(glass,9,1,(u,v)=>{
        const q=(i+u*.966)/9,z=-11+q*20.8
        const h=.60*Math.pow(Math.sin(q*Math.PI),.29)
        const y=.81+(v-.5)*h+.18*(1-q)**3
        return [s*(beam(z)*chine(y)+.014), y+rise(z)*y/1.52,z]
      })
    }
    tube(chrome,.023,spans(-15.98,12.36,52,z=>[s*beam(z),1.515+rise(z),z]))
    rail(s,-15.85,10.24,15,z=>[Math.max(0,beam(z)-.10),1.52+rise(z)])
    // Side pillars pitched toward the flybridge
    box(white,s*3.26,2.81,8.51,.32,2.99,.69,.11,-.44,0,s*.038)
    box(glass,s*3.428,2.81,8.51,.024,2.5,.34,0,-.44,0,s*.038)
    box(white,s*3.28,2.81,4.68,.22,2.66,.34,.07)
    box(white,s*3.28,2.81,-5.62,.20,2.66,.34,.07)
    tube(chrome,.044,[[s*3.43,1.6,9.9],[s*3.45,1.8,10.64],[s*3.23,1.46,12.46],[s*3.17,.51,12.93]])
    // Forward sun pads
    box(white,s*1.21,1.77,-8.21,2.30,.50,3.90,.19)
    for(let j=0;j<3;j++)box(linen,s*(.45+.76*j),2.11,-8.15,.744,.26,3.58,.09)
    box(blue,s*1.21,2.33,-6.84,2.15,.22,.70,.1,.14)
  }
  surface(teak,78,1,(u,v)=>{
    const z=-16+26.65*u;return [(2*v-1)*beam(z),1.52+rise(z),z]
  })
  box(white,0,1.06,-15.98,.09,2.82,.13,.04)
  cyl(chrome,0,2.24,-12.74,.24,.32,.38)
  cyl(chrome,0,2.53,-12.74,.13,.13,.23)
  box(white,0,.06,12.36,6.65,.66,.18,.08)
  box(white,0,.25,13.01,6.84,.31,2.18,.14)
  box(teak,0,.408,13.02,6.70,.024,2.02,.012)
  box(black,0,.245,14.10,6.42,.067,.019)
  box(chrome,0,.295,14.11,6.43,.025,.028)
  for (const s of both){
    box(white,s*2.60,.926,11.43,1.91,1.19,2.04,.15)
    box(teak,s*2.60,1.52,11.46,1.75,.022,1.78,.011)
    box(glass,s*2.60,.95,12.451,1.55,.73,.035,.017)
    for(let j=0;j<4;j++)box(chrome,s*2.60,.79+j*.109,12.479,1.18,.027,.018)
    box(stepLight,s*2.6,.553,12.447,1.44,.023,.032)
    tube(chrome,.036,[[s*1.68,.42,13.06],[s*1.68,1.12,12.95],[s*1.68,1.31,12.55],[s*1.68,2.27,10.45],[s*1.68,2.32,10.12],[s*1.68,1.52,9.97]])
    for (const x of [1.68,3.17])cyl(chrome,x*s,.44,13.01,.087,.087,.04)
    for(const z of [9,-8]){
      box(chrome,s*(beam(z)-.28),1.61+rise(z),z,.095,.07,.41,.03)
      for(const d of [-1,1])cyl(chrome,s*(beam(z)-.28),1.56+rise(z),z+d*.102,.033,.034,.10)
    }
  }
  for(let i=0;i<7;i++){
    const h=(7-i)*1.10/7, z=10.66+i*.336
    box(white,0,.412+h/2,z,3.35,h-.024,.34)
    box(teak,0,.498+h-.094,z,3.36,.032,.362,.012)
    box(bronze,0,.378+h,z+.175,3.33,.021,.024)
    box(stepLight,0,.345+h,z+.172,3.12,.018,.012)
  }
  // Decks with radiused perimeter, subtle sheer and overhanging eaves.
  function canopy(y,a,b,width,depth,r,m){
    const curve=(z)=>{
      const d=Math.max(0,r-Math.min(z-a,b-z))
      return width-r+Math.sqrt(Math.max(0,r*r-d*d))-.24*((b-z)/(b-a))**4
    }
    const rim=(z,v)=>y+v*depth+.08*((z-a)/(b-a))**4
    for(const s of both){
      surface(m,80,1,(u,v)=>{const z=a+(b-a)*u;return [s*curve(z),rim(z,v),z]})
      tube(m,.04,spans(a,b,80,z=>[s*curve(z),rim(z,1),z]))
    }
    for(const f of [0,1])surface(m,80,1,(u,v)=>{const z=a+(b-a)*u;return [(2*v-1)*curve(z),rim(z,f),z]})
    for(const z of [a,b])box(m,0,rim(z,.5),z,curve(z)*2,depth,.045)
  }
  canopy(4.12,-6.36,9.60,3.59,.29,.87,white)
  canopy(4.425,-6.12,9.4,3.43,.04,.83,teak)
  box(white,0,4.12,7.03,6.1,.075,4.57,.03)
  for(const s of both){
    for(const z of [5.45,6.92,8.39]){
      cyl(bronze,s*2.2,4.076,z,.109,.109,.024)
      cyl(stepLight,s*2.2,4.06,z,.084,.084,.015)
    }
    box(stepLight,s*2.81,4.075,7.10,.028,.013,4.06)
    rail(s,-4.1,8.74,8,z=>[3.3,4.46+.08*((z+6.12)/15.52)**4])
    // Curved flybridge windscreen
    surface(visor,24,1,(u,v)=>{
      const t=u*Math.PI/2
      return [s*(3.22-.08*v)*Math.sin(t),4.49+.98*v,-2.42-(3.42-.8*v)*Math.cos(t)]
    })
    tube(chrome,.034,spans(0,Math.PI/2,19,t=>[s*3.14*Math.sin(t),5.47,-2.42-2.62*Math.cos(t)]))
    box(white,s*2.75,5.63,2.75,.29,2.83,.60,.1,-.54)
    box(black,s*2.52,5.64,-2.61,.145,2.95,.22,.07,.56)
    box(white,s*2.12,4.77,5.28,1.44,.56,4.6,.20)
    box(linen,s*2.12,5.13,5.28,1.39,.22,4.55,.09)
    box(linen,s*2.68,5.45,5.28,.28,.66,4.5,.11,0,0,-s*.12)
    for(const z of [4.1,6.38])box(blue,s*2.34,5.46,z,.26,.62,.66,.11,.14,0,-s*.27)
    box(white,s*.67,4.99,-3.3,1.22,1.03,.8,.15)
    box(black,s*.67,5.53,-3.17,.88,.11,.51,.04,.5)
    cyl(chrome,s*.67,4.86,-2,.094,.15,.75)
    box(linen,s*.67,5.23,-2,.81,.18,.75,.08)
    box(linen,s*.67,5.59,-1.66,.78,.81,.17,.08,.12)
    box(white,s*2.01,4.78,8.06,1.7,.55,.85,.15)
    box(linen,s*2.01,5.10,8.06,1.68,.20,.85,.09)
    box(linen,s*2.01,5.36,8.40,1.64,.54,.21,.09)
  }
  for(const h of [4.85,5.16,5.45]){
    tube(chrome,h===5.45?.03:.013,[[-3.3,h,8.74],[-2.85,h,9.22],[0,h,9.26],[2.85,h,9.22],[3.3,h,8.74]])
  }
  for(const x of [-2.75,-1.36,0,1.36,2.75])cyl(chrome,x,4.99,9.24,.019,.021,.936)
  cyl(chrome,0,4.95,4.98,.14,.23,.92)
  box(teak,0,5.4,4.98,1.94,.118,2.93,.058)
  canopy(6.71,-3.76,4.85,3.08,.12,.84,black)
  canopy(6.83,-3.84,4.96,3.17,.215,.89,white)
  // Swept arch, navigation hardware and radar domes.
  for(const s of both){
    box(white,s*.84,7.61,1.09,.24,1.63,.61,.09,-.59,0,s*.23)
    cyl(white,s*1.65,7.28,2.26,.29,.35,.37)
    orb(white,s*1.65,7.72,2.26,.51,.60,.51)
    cyl(shadow,s*1.65,7.59,2.26,.507,.497,.038)
    bar(chrome,.022,[s*2.14,7.06,1.15],[s*2.8,9.15,1.92])
    bar(chrome,.014,[s*.9,8.24,1.44],[s*1.22,9.61,1.77])
  }
  box(white,0,8.24,1.53,3.06,.19,.69,.087)
  cyl(white,0,8.48,1.52,.21,.35,.42)
  box(white,0,8.77,1.54,2.03,.164,.34,.066)
  cyl(chrome,0,8.73,2.18,.043,.088,2.92)
  orb(white,0,10.21,2.18,.093,.12,.093)
  bar(chrome,.033,[-.69,9.55,2.18],[.69,9.55,2.18])
  for(const [mat,parts] of piles){
    const geom=mergeGeometries(parts)
    if(mat===teak){
      const {position,uv}=geom.attributes
      for(let i=0;i<position.count;i++)uv.setXY(i,position.getX(i)/1.83,position.getZ(i)/3.38)
    }
    const batch=new T.Mesh(geom,mat)
    batch.castShadow=mat!==visor;batch.receiveShadow=true
    boat.add(batch)
    for(const p of parts)p.dispose()
  }
}
