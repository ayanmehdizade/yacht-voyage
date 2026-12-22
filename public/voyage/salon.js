import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

// Local coordinates in metres, y = 0 is the finished floor of the main deck.
export function salon(T, boat) {
  const room = new T.Group();
  room.name = 'Panoramic saloon';
  room.position.y = 1.529;
  boat.add(room);
  let seed = 782;
  const rand = () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296);
  function texture(w,h,draw) {
    const canvas = document.createElement('canvas');
    canvas.width=w; canvas.height=h;
    draw(canvas.getContext('2d'),w,h);
    const map=new T.CanvasTexture(canvas);
    map.colorSpace=T.SRGBColorSpace;
    map.anisotropy=4;
    return map;
  }
  const grain=texture(512,256,(c,w,h)=>{
    c.fillStyle='#aa6c43'; c.fillRect(0,0,w,h);
    for(let i=0;i<1600;i++) {
      const y=rand()*h;
      c.beginPath(); c.moveTo(0,y);
      c.bezierCurveTo(175,y+Math.sin(y/20)*10,280,y-6,512,y+3);
      c.lineWidth=rand()*1.4;
      c.strokeStyle=rand()>.55?'rgba(64,23,6,.125)':'rgba(252,207,152,.09)';
      c.stroke();
    }
  });
  const mat = (color,roughness=.68,metalness=0,extra={}) =>
    new T.MeshStandardMaterial({color,roughness,metalness,...extra});
  const teak=mat(0xffe6ce,.4,0,{map:grain}), oak=mat(0x91684c,.48,0,{map:grain}),
    white=mat(0xfff5de), linen=mat(0xe5d4b6), leather=mat(0xbb7248,.46),
    navy=mat(0x142c40), black=mat(0x101e28,.27,.12), beige=mat(0xbfa584),
    bronze=mat(0xd5a261,.28,.48), chrome=mat(0xcbdae2,.22,.55),
    glass=new T.MeshBasicMaterial({color:0x58a6bb,transparent:true,opacity:.1,depthWrite:false}),
    led=new T.MeshBasicMaterial({color:0xffe1a5}),
    shade=mat(0xffedc6,.7,0,{emissive:0xffb964,emissiveIntensity:.5});
  const screenMap=texture(384,192,(c,w,h)=>{
    c.fillStyle='#0c2737'; c.fillRect(0,0,w,h);
    for(let i=0;i<10;i++){
      c.strokeStyle=i===9?'#f4c079':'#346277';
      c.beginPath(); c.arc(97,100,9*i,0,Math.PI*2); c.stroke();
    }
    c.fillStyle='#9bdad4'; c.font='13px monospace'; c.fillText('NAV   /   HEADING',201,40);
    c.font='bold 38px monospace';c.fillText('128°',200,95);
    c.fillStyle='#f2c891'; c.fillRect(206,119,145,2);
    c.fillStyle='#9bdad4';c.font='17px monospace'; c.fillText('0.0 KN',204,152);
    c.beginPath(); c.moveTo(97,100);c.lineTo(42,70);c.lineTo(92,24);c.fill();
  });
  const screen=new T.MeshBasicMaterial({map:screenMap});
  const occlusion=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:texture(128,128,(c)=>{
    const g=c.createRadialGradient(64,64,0,64,64,64);
    g.addColorStop(0,'rgba(34,12,0,.63)');g.addColorStop(.55,'rgba(34,12,0,.45)');
    g.addColorStop(1,'rgba(34,12,0,0)');c.fillStyle=g;c.fillRect(0,0,128,128);
  })});
  // Batch all static objects of the same finish together.
  const bins=new Map();
  function add(g,m,x,y,z,rx=0,ry=0,rz=0) {
    if(g.index) g=g.toNonIndexed();
    if(rx)g.rotateX(rx); if(ry)g.rotateY(ry); if(rz)g.rotateZ(rz);
    g.translate(x,y,z);
    if(!bins.has(m))bins.set(m,[]);
    bins.get(m).push(g);
  }
  const box=(m,x,y,z,w,h,d,r=0,...angles)=>add(r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),m,x,y,z,...angles);
  const cyl=(m,x,y,z,r,h,r2=r,rx=0,rz=0)=>add(new T.CylinderGeometry(r,r2,h,24),m,x,y,z,rx,0,rz);
  const shadow=(x,y,z,w,d)=>add(new T.PlaneGeometry(w,d),occlusion,x,y,z,-Math.PI/2);
  const ring=(m,x,y,z,r,t,rx=0)=>add(new T.TorusGeometry(r,t,6,32),m,x,y,z,rx);
  const halfPi=Math.PI/2;

  // Architectural shell. Recessed centre ceiling and continuous luminous coves.
  box(oak,0,-.054,-.5,6.72,.092,10.6);
  for(let i=-15;i<=15;i++)box(teak,i*.216,-.017,-.5,10.6,.034,.211,0,0,halfPi);
  box(white,0,2.623,-.5,6.72,.046,10.6);
  box(linen,0,2.546,-.5,3.6,.1,10.4,.04);
  for(const s of [-1,1]){
    box(white,s*2.72,2.51,-.5,1.28,.18,10.6,.05);
    box(teak,s*1.94,2.561,-.5,.28,.04,10.6);
    box(led,s*1.835,2.523,-.5,.022,.046,10.6);
    box(led,s*2.085,2.47,-.5,.025,.07,10.6);
    box(bronze,s*2.12,2.421,-.5,.022,.012,10.6);
    for(let i=0;i<7;i++){
      const z=3.85-i*1.45;
      cyl(bronze,s*2.5,2.418,z,.085,.017);
      cyl(led,s*2.5,2.406,z,.064,.012);
    }
    box(white,s*3.26,.38,-.5,.18,.76,10.6);
    box(glass,s*3.29,1.584,-.5,.014,1.64,10.55);
    for(const y of [.788,2.37])box(black,s*3.26,y,-.5,.135,.104,10.55);
    box(teak,s*3.16,.748,-.5,10.57,.053,.34,.018,0,halfPi);
    for(const z of [-5.65,-2.3,1.15,4.62]){
      box(black,s*3.25,1.58,z,.165,1.7,.21,.025);
      box(white,s*3.119,1.58,z,.13,1.69,.15,.025);
      box(bronze,s*3.049,1.58,z,.01,1.57,.016);
    }
    // Full-height fluted walnut panels just inside the aft entrance.
    box(oak,s*3.08,1.21,4.36,.32,2.42,.71);
    for(let i=0;i<10;i++)box(teak,s*2.91,1.21,4.04+i*.067,.047,2.37,.037,.009);
  }
  box(white,0,.39,-5.7,6.7,.78,.2);
  box(glass,0,1.585,-5.729,6.64,1.68,.018);
  for(const y of [.79,2.399])box(black,0,y,-5.695,6.63,.104,.11);
  for(const x of [-3.22,-1.86,1.86,3.22])box(black,x,1.59,-5.684,.113,1.69,.14,.022);

  // Bound wool carpet with a double border.
  box(beige,0,.011,1.35,4.66,.022,6.02);
  box(linen,0,.024,1.35,4.53,.009,5.9);
  for(const s of [-1,1]){
    for(const inset of [0,.056]){
      box(beige,s*(2.1-inset),.029,1.35,.012,.002,5.56-2*inset);
      box(beige,0,.029,1.35+s*(2.78-inset),4.2-2*inset,.002,.012);
    }
  }
  // Port and starboard seating, raised off the plinth on a bronze reveal.
  for(const s of [-1,1]){
    const x=2.61*s;
    shadow(x,.031,1.59,2.15,5.6);
    box(oak,x,.114,1.53,1.11,.19,4.67,.04);
    box(bronze,x,.214,1.53,1.117,.026,4.67);
    box(linen,x,.283,1.53,1.19,.13,4.74,.048);
    for(let i=0;i<4;i++){
      const z=-.095+i*1.085;
      box(white,x-s*.064,.425,z,1.01,.193,1.079,.082);
      box(white,x+s*.347,.663,z,.267,.665,1.075,.103,0,0,-s*.146);
      if(i===1)continue;
      const tone=i===3?leather:i===2?linen:navy;
      box(tone,x+s*.053,.747,z+.11,.237,.551,.542,.113,.24*s,.16,-s*.32);
    }
    for(const z of [-.749,3.817]){
      box(linen,x,.501,z,1.18,.465,.181,.072);
      box(teak,x,.741,z,1.14,.03,.162,.012);
    }
    // Ribbed storage credenza and softly glowing reading lamp.
    box(oak,s*2.78,.412,-1.63,.75,.824,1.48,.028);
    for(let i=0;i<22;i++)box(teak,s*2.39,.417,-2.3+i*.064,.043,.749,.033,.009);
    box(white,s*2.78,.834,-1.63,.827,.06,1.57,.029);
    shadow(s*2.76,.865,-1.78,.53,.56);
    cyl(bronze,s*2.76,.888,-1.78,.158,.044);
    cyl(bronze,s*2.76,1.095,-1.78,.02,.4);
    cyl(shade,s*2.76,1.339,-1.78,.16,.264,.234);
    ring(bronze,s*2.76,1.211,-1.78,.234,.006,halfPi);
    for(let i=0;i<3;i++)box([navy,beige,white][i],s*2.73,.888+i*.049,-1.186,.365,.047,.271,.008,0,i*.13);
  }

  // Travertine and turned teak tables, low enough to leave a clear sightline.
  for(const s of [-1,1]){
    const x=1.337*s, z=s<0?1.56:.68;
    shadow(x,.032,z,1.57,1.64);
    cyl(oak,x,.252,z,.202,.433,.323);
    cyl(bronze,x,.087,z,.313,.044);
    cyl(bronze,x,.46,z,.477,.031);
    cyl(white,x,.505,z,.491,.058);
    shadow(x,.535,z,.6,.62);
    if(s<0){
      cyl(bronze,x,.554,z,.251,.032,.23);
      for(let j=0;j<3;j++) {
        const angle=j*2.094;
        cyl(white,x+Math.cos(angle)*.134,.642,z+Math.sin(angle)*.134,.046,.151,.055);
        cyl(led,x+Math.cos(angle)*.134,.725,z+Math.sin(angle)*.134,.029,.017);
      }
    }else{
      cyl(navy,x,.655,z,.128,.23,.079);
      cyl(navy,x,.823,z,.043,.107,.128);
      ring(bronze,x,.876,z,.043,.008,halfPi);
      const leaves=mat(0x526643);
      for(let j=0;j<15;j++){
        const a=j*2.4, tilt=.24+rand()*.5;
        const p=new T.Vector3(Math.cos(a)*tilt,1,Math.sin(a)*tilt).normalize();
        const length=.255+rand()*.298;
        const v=new T.Vector3(x,.862,z).addScaledVector(p,length*.5);
        const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),p);
        add(new T.CylinderGeometry(.004,.005,length,6).applyQuaternion(q),leaves,v.x,v.y,v.z);
        v.addScaledVector(p,length*.45);
        add(new T.SphereGeometry(1,7,4).scale(.041,.137,.016).applyQuaternion(q),leaves,v.x,v.y,v.z);
      }
    }
  }

  // Forward helm. The captain's seat is to starboard, leaving the view ahead open.
  box(oak,0,.372,-5.21,6.315,.74,.76,.045);
  for(const s of [-1,1]){
    const x=s*1.318;
    box(teak,s*1.56,.395,-4.824,3.1,.632,.049,.02);
    box(bronze,s*1.56,.664,-4.778,1.45,.018,.057);
    box(navy,s*1.56,.874,-5.139,3.13,.247,.955,.087);
    box(bronze,s*1.56,.757,-4.69,3.037,.017,.046);
    box(black,x,1.113,-5.126,1.485,.406,.271,.045,-.413);
    for(let i=0;i<2;i++){
      const sx=x+(i-.5)*.684;
      box(chrome,sx,1.143,-4.986,.661,.334,.024,.01,-.413);
      add(new T.PlaneGeometry(.631,.311),screen,sx,1.149,-4.972,-.413);
      for(let j=0;j<6;j++)cyl(j===2?led:black,sx-.184+j*.07,1.001,-4.769,.021,.025);
    }
    shadow(x,.009,-3.701,1.84,1.57);
    cyl(chrome,x,.035,-3.701,.311,.064);
    cyl(black,x,.068,-3.701,.216,.036);
    cyl(chrome,x,.359,-3.701,.079,.579);
    ring(chrome,x,.236,-3.701,.25,.019,halfPi);
    box(chrome,x,.233,-3.701,.492,.03,.03);
    box(navy,x,.661,-3.701,.662,.119,.632,.049);
    box(white,x,.754,-3.734,.717,.167,.672,.078);
    box(leather,x,1.047,-3.404,.709,.746,.173,.081,.15);
    box(white,x,1.063,-3.439,.735,.736,.169,.083,.15);
    box(bronze,x,1.175,-3.285,.366,.023,.031,.01);
    for(const hand of [-1,1]){
      box(chrome,x+hand*.368,.825,-3.697,.036,.323,.074,.015);
      box(leather,x+hand*.368,.983,-3.638,.084,.092,.506,.036);
    }
  }

  ring(oak,1.318,1.006,-4.458,.211,.023,-.197);
  for(let j=0;j<3;j++){
    const a=j*2.094;
    box(chrome,1.318+Math.sin(a)*.103,1.006-Math.cos(a)*.103,-4.458+Math.cos(a)*.021,.033,.212,.016,0,-.197,0,a);
  }
  cyl(chrome,1.318,.996,-4.548,.057,.245,.067,halfPi-.197);

  // Downward panels get a gentle warm indirect bounce beneath the flybridge.
  for(const [m,parts] of bins) {
    if(m.isMeshStandardMaterial && m.emissiveIntensity===1){
      m.emissive.copy(m.color);
      m.emissiveIntensity=m.map?.isCanvasTexture ? .018 : .09;
    }
    const mesh=new T.Mesh(mergeGeometries(parts,false),m);
    room.add(mesh);
    for(const g of parts)g.dispose();
  }
  return room;
}
