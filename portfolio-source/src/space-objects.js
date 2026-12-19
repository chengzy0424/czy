import * as T from 'three';
import {createSignature} from './signature.js';
import {CARD_SPECS,SCENE_Y} from './space-path.js';
import {buildMachine,machineParticle} from './space-machine.js';
import {buildLab} from './space-lab.js';
import {seededRandom} from './weave-math.js';
import {vertebraeGeometry,GALLERY_SPINE_BOUNDS,flowingRibbonGeometry} from './space-forms.js';

function tube(points,radius,material,segments=96,closed=false){
 const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),closed);
 return new T.Mesh(new T.TubeGeometry(curve,segments,radius,6,closed),material);
}
function ringShape(radius,inner){
 const shape=new T.Shape();shape.absarc(0,0,radius,0,Math.PI*2,false);
 const hole=new T.Path();hole.absarc(0,0,inner,0,Math.PI*2,true);shape.holes.push(hole);return shape;
}
function extruded(shape,depth=.12,bevel=.025,curveSegments=48){return new T.ExtrudeGeometry(shape,{depth,steps:1,curveSegments,bevelEnabled:true,bevelSegments:3,bevelSize:bevel,bevelThickness:bevel});}
function mesh(geometry,material,parent,position=[0,0,0]){const m=new T.Mesh(geometry,material);m.position.fromArray(position);parent.add(m);return m;}
function torus(parent,r,t,mat,pos=[0,0,0],horizontal=false){const m=mesh(new T.TorusGeometry(r,t,6,64),mat,parent,pos);if(horizontal)m.rotation.x=Math.PI/2;return m;}
function roundedShape(w,h,r){const s=new T.Shape(),x=-w/2,y=-h/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return s;}
function setUV(geo,w,h){const p=geo.attributes.position,uv=new Float32Array(p.count*2);for(let i=0;i<p.count;i++){uv[i*2]=p.getX(i)/w+.5;uv[i*2+1]=p.getY(i)/h+.5;}geo.setAttribute('uv',new T.BufferAttribute(uv,2));return geo;}
// Abstract linework for the internship. No private product imagery or mock UI.
function drawSignal(ctx) {
  const spectrum = ctx.createLinearGradient(50, 0, 1250, 360);
  for (const [offset, tint] of [[0,'#193d51'],[.24,'#8be5e6'],[.43,'#4969a5'],
    [.57,'#f2b1d9'],[.76,'#a1fff6'],[.9,'#619bcf'],[1,'#4e6f90']]) {
    spectrum.addColorStop(offset, tint);
  }
  ctx.save();
  ctx.strokeStyle = spectrum;
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i <= 72; i++) {
    const t = i / 72;
    const phase = Math.sin(t * Math.PI);
    ctx.globalAlpha = .11 + .64 * Math.pow(1 - phase, 3);
    ctx.lineWidth = i % 12 ? 1.25 : 2;
    ctx.beginPath();
    ctx.moveTo(0, 137 + 345 * t);
    ctx.bezierCurveTo(227, 480 - 285*t, 431, 5 + t*558, 678, 252 + 134*phase);
    ctx.bezierCurveTo(872, 455 - 360*t, 1115 - 327*t, -372 + 1190*t, 1280, 290 + 197*phase);
    ctx.stroke();
  }
  ctx.restore();
}

// Keep the entire source frame, including 4:3 films. The lower strip is separate from
// the image so a painted title or film subtitle is never cropped away.
function paintBoard(ctx, spec, cover) {
  ctx.fillStyle = '#09121a';
  ctx.fillRect(0, 0, 1280, 840);
  if (cover) {
    const scale = Math.min(1280/cover.width,720/cover.height);
    const width = cover.width*scale, height = cover.height*scale;
    ctx.drawImage(cover, (1280-width)/2, (720-height)/2, width, height);
  } else {
    const field = ctx.createLinearGradient(0, 0, 1280, 720);
    field.addColorStop(0, '#193441');
    field.addColorStop(1, '#0e1825');
    ctx.fillStyle = field;
    ctx.fillRect(0, 0, 1280, 720);
    if (spec.id === 'boe') drawSignal(ctx);
  }
  const hasTitle = cover && spec.printedTitle;
  const shade = ctx.createLinearGradient(0, 0, 0, 720);
  shade.addColorStop(0, 'rgba(3,9,15,.04)');
  shade.addColorStop(.4, 'rgba(3,9,15,.03)');
  shade.addColorStop(1, hasTitle ? 'rgba(3,9,15,.35)' : 'rgba(3,9,15,.86)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, 1280, 720);
  if (!hasTitle) {
    const lines = spec.title.length > 20 ? spec.lines : [spec.title];
    ctx.font = '300 94px "Segoe UI Light", "Helvetica Neue", Arial, sans-serif';
    ctx.fillStyle = '#f4f8fa';
    for (const [i,line] of lines.entries()) {
      ctx.fillText(line, 60, 652 - (lines.length - 1 - i)*96, 1150);
    }
  }
  ctx.fillStyle = '#b7cdd5';
  ctx.font = '500 32px "Segoe UI", Arial, sans-serif';
  ctx.fillText(spec.subtitle, 63, 792, 700);
  ctx.fillStyle = '#e8eff1';
  ctx.textAlign = 'right';
  ctx.font = '400 34px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(spec.titleZh, 1150, 791, 550);
  ctx.textAlign = 'left';
  ctx.beginPath();
  ctx.moveTo(1182, 793);
  ctx.lineTo(1210, 765);
  ctx.moveTo(1184, 765);
  ctx.lineTo(1210, 765);
  ctx.lineTo(1210, 791);
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#a4e5ec';
  ctx.stroke();
}

export async function buildWorld({mobile=false,documentRef=document,onTexture=()=>{},yieldControl=()=>Promise.resolve(),deferLaterChapters=false}={}){
 const world=new T.Group(),pickables=[],opaque=[],textures=[],cards=[];
 const chrome=new T.MeshPhysicalMaterial({color:0xa7b8bd,metalness:.8,roughness:.27,clearcoat:1,clearcoatRoughness:.18,iridescence:.9,iridescenceIOR:1.4,iridescenceThicknessRange:[180,520],envMapIntensity:1.5});
 const dark=new T.MeshStandardMaterial({color:0x10191c,metalness:.92,roughness:.3,envMapIntensity:1.1});
 const rose=new T.MeshPhysicalMaterial({color:0x531227,metalness:.9,roughness:.24,clearcoat:1,envMapIntensity:1.6});
 const silver=new T.MeshStandardMaterial({color:0xb3c5c3,metalness:.96,roughness:.24});
 const glow=new T.MeshBasicMaterial({color:0x842447,toneMapped:true});
 const emblem=new T.Group();emblem.position.set(2,0,0);world.add(emblem);
 const lens=new T.Group();
 const lensTime={value:0};
 const {glass,mark}=createSignature(mobile?128:144, mobile?32:36, lensTime, {value:0});
 lens.add(glass,mark);
 emblem.add(lens);
 opaque.push(glass,...mark.children);
 const arcs=new T.Group();emblem.add(arcs);
 for(let k=0;k<2;k++){
  const pts=[];
  for(let i=0;i<=80;i++){
   const t=i/80;
   pts.push([(k?1:-1)*Math.sin(t*Math.PI*1.37)*1.13,-.97-t*4.1,Math.cos(t*Math.PI*2+k)*.37-.7*(1-t)**3]);
  }
  arcs.add(tube(pts,.011,k?rose:chrome,160));
 }
 const jellyfish=[];
 for(let j=0;j<2;j++){
  const jelly=new T.Group();jelly.position.set(j?3.05:-2.25,j?-1.45:mobile?-.7:2.2,j?-2.5:-1.9);jelly.scale.setScalar(mobile?.46:j?.55:.72);jelly.rotation.z=j?-.24:.14;emblem.add(jelly);
  const profile=[];for(let n=0;n<=24;n++){const a=n/24*Math.PI*.51;profile.push(new T.Vector2(.55*Math.sin(a)*(1+.025*Math.sin(a*8)),.72*Math.cos(a)));}
  const membrane=new T.MeshPhysicalMaterial({color:j?0x6dbbbf:0x8c254e,metalness:.5,roughness:.2,clearcoat:1,iridescence:1,iridescenceThicknessRange:[220,480],transparent:true,opacity:.36,depthWrite:false,side:T.DoubleSide,envMapIntensity:1.15});
  const bell=mesh(new T.LatheGeometry(profile,mobile?24:40),membrane,jelly);torus(jelly,.55,.014,j?chrome:rose,[0,0,0],true);
  const strands=new T.Group();jelly.add(strands);
  for(let k=0;k<(mobile?6:10);k++){const a=k/10*Math.PI*2,r=.2+(k%3)*.12,pts=[];for(let n=0;n<=20;n++){const t=n/20;pts.push([Math.cos(a)*r+Math.sin(t*6+k)*.07*t,-t*(1.5+(k%3)*.32),Math.sin(a)*r+Math.cos(t*5+k)*.07*t]);}strands.add(tube(pts,k%3===0?.009:.004,j?chrome:rose,40));}
  jellyfish.push({group:jelly,bell,strands,base:jelly.position.clone(),scale:jelly.scale.x,phase:j*2.4});
 }
 const flowUniforms={uTime:{value:0},uEnergy:{value:0},uColor:{value:new T.Color(0xb3d8d9)}};
 const flowMaterial=new T.ShaderMaterial({uniforms:flowUniforms,transparent:true,depthWrite:false,vertexShader:'varying float vAlong;void main(){vAlong=uv.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float uTime,uEnergy;uniform vec3 uColor;varying float vAlong;void main(){float p=fract(vAlong-uTime*.16);float a=pow(1.-p,16.);gl_FragColor=vec4(uColor*(.7+a*.7),(.08+a*.65)*(1.+uEnergy*.3));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
 const streamers=new T.Group();emblem.add(streamers);
 for(let k=0;k<(mobile?5:11);k++){const x=2.6+k*.22,y=1.4+k*.13,z=-1-k*.45;streamers.add(tube([[x+1.8,y+2,z-3],[x+.9,y+.7,z-1.5],[x,y,z],[x-.6,y-1.2,z+1]],k%3?.006:.013,flowMaterial,42));}
 await yieldControl();

 function canvasTexture(width,height,draw){
  const canvas=documentRef.createElement('canvas');canvas.width=width;canvas.height=height;const ctx=canvas.getContext('2d');draw(ctx,canvas);
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;textures.push(texture);return {canvas,ctx,texture};
 }
 const gallery=new T.Group();gallery.position.y=SCENE_Y.gallery;world.add(gallery);
 const galleryStructure=new T.Group();galleryStructure.name='fixed-long-gallery-structure';gallery.add(galleryStructure);
 const spineBottom=GALLERY_SPINE_BOUNDS.bottom,spineSpan=GALLERY_SPINE_BOUNDS.top-spineBottom;
 const coverLoaders=[];let coversLoaded=false;
 const coreMaterial=chrome.clone();coreMaterial.metalness=.87;coreMaterial.roughness=.23;coreMaterial.envMapIntensity=1.8;coreMaterial.color.set(0x829aa3);
 const spine=mesh(vertebraeGeometry(mobile),coreMaterial,galleryStructure);opaque.push(spine);
 // Irregular crystal fragments cling to the structure, rather than a uniform star background.
 const fragmentCount=mobile?340:1000,fragments=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),chrome,fragmentCount),fragmentDummy=new T.Object3D(),rand=seededRandom(9087),tint=new T.Color();
 for(let i=0;i<fragmentCount;i++){
  const y=spineBottom+rand()*spineSpan,a=y*1.7+rand()*.8+(i%3)*2.094,r=.8+rand()*.35;
  fragmentDummy.position.set(Math.cos(a)*r+.22*Math.sin(y),y,Math.sin(a)*r);
  fragmentDummy.rotation.set(rand()*3,rand()*3,rand()*3);const s=.013+Math.pow(rand(),3)*.085;fragmentDummy.scale.set(s,s*(1+rand()),s);fragmentDummy.updateMatrix();fragments.setMatrixAt(i,fragmentDummy.matrix);
  tint.setHSL(.49+rand()*.36,.45,.25+rand()*.2);fragments.setColorAt(i,tint);
 }galleryStructure.add(fragments);
 const chainCount=mobile?100:176,chain=new T.InstancedMesh(new T.TorusGeometry(.105,.022,4,10),chrome,chainCount);
 for(let i=0;i<chainCount;i++){
  const y=spineBottom+i/(chainCount-1)*spineSpan,a=y*.72;
  fragmentDummy.position.set(Math.cos(a)*1.05,y,Math.sin(a)*1.05);fragmentDummy.rotation.set(.2,a+(i%2)*Math.PI/2,.15);fragmentDummy.scale.set(1,1.5,1);fragmentDummy.updateMatrix();chain.setMatrixAt(i,fragmentDummy.matrix);
 }galleryStructure.add(chain);
 const tendrils=new T.Group();galleryStructure.add(tendrils);
 for(let k=0;k<3;k++){
  const pts=[];for(let j=0;j<=160;j++){const y=spineBottom+j/160*spineSpan,a=y*(.85+k*.07)+k*.9,r=.75+.22*Math.sin(y*2+k);pts.push([Math.cos(a)*r,y,Math.sin(a)*r]);}
  tendrils.add(tube(pts,k%2?.013:.028,k%3?dark:chrome,mobile?112:176));
 }
 for(let j=0;j<6;j++){
  const m=torus(galleryStructure,.65+.14*Math.sin(j*1.5),.018,chrome,[.12*Math.sin(j),spineBottom+1+j/5*(spineSpan-2),0],true);m.rotation.z=.4*Math.sin(j*2);
 }
 const cardDeck=new T.Group();gallery.add(cardDeck);
 const cardTints=[0x63536e,0x496767,0x6e5544,0x455665,0x586751,0x67546b,0x4b6265];
 for(const [cardIndex,spec] of CARD_SPECS.entries()){
  const group=new T.Group();group.position.fromArray(spec.position);group.rotation.y=spec.rotation;group.scale.setScalar(mobile?1.05:1.22);cardDeck.add(group);
  const shape=roundedShape(3.5,2.3,.115),backMaterial=new T.MeshPhysicalMaterial({color:cardTints[cardIndex%cardTints.length],metalness:.24,roughness:.36,clearcoat:.85,clearcoatRoughness:.22,iridescence:.18,transparent:true,opacity:.31,depthWrite:false,envMapIntensity:.7});
  const base=mesh(extruded(shape,.055,.012,8),backMaterial,group,[0,0,-.04]);
  const frameShape=roundedShape(3.526,2.326,.128);frameShape.holes.push(roundedShape(3.5,2.3,.115));
  const edgeMaterial=chrome.clone();edgeMaterial.roughness=.34;edgeMaterial.metalness=.68;edgeMaterial.envMapIntensity=.85;
  const edge=mesh(extruded(frameShape,.032,.005,8),edgeMaterial,group,[0,0,-.05]);
  let cover;
  const draw=ctx=>paintBoard(ctx,spec,cover);
  const surface=canvasTexture(1280,840,draw);
  const face=mesh(setUV(new T.ShapeGeometry(shape,8),3.5,2.3),new T.MeshBasicMaterial({map:surface.texture,side:T.FrontSide,depthWrite:true}),group,[0,0,.044]);
  face.userData.detail=spec.id;pickables.push(face);opaque.push(base,edge);
  cards.push({group,face,edge,base,spec,hover:0,home:group.position.clone()});
  if(spec.image)coverLoaders.push(()=>{const img=new Image();img.crossOrigin='anonymous';img.decoding='async';img.onload=()=>{cover=img;draw(surface.ctx);surface.texture.needsUpdate=true;onTexture();};img.onerror=()=>console.warn('Gallery cover unavailable:',spec.image);img.src=spec.image;});
  await yieldControl();
 }

 await yieldControl();
 const ribbonUniforms={uTime:{value:0},uOpacity:{value:0}};
 const ribbonMaterial=new T.ShaderMaterial({uniforms:ribbonUniforms,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,vertexShader:'uniform float uTime;varying vec2 vUv;void main(){vUv=uv;vec3 p=position;p.y+=sin(uv.x*18.-uTime*.7)*.12;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',fragmentShader:'uniform float uTime,uOpacity;varying vec2 vUv;void main(){float edge=pow(sin(vUv.y*3.14159),3.);float vein=pow(max(0.,1.-abs(vUv.y-.5-sin(vUv.x*25.-uTime*.4)*.15)*5.),5.);float fade=sin(vUv.x*3.14159);float fibers=pow(.5+.5*sin(vUv.y*6.2831+sin(vUv.x*6.)*.6),3.);vec3 col=mix(vec3(.32,.008,.055),vec3(.95,.68,.61),max(vein*.9,fibers*.78));gl_FragColor=vec4(col,edge*fade*uOpacity*(.4+vein*.5+fibers*.12));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
 const ribbons=new T.Group();emblem.add(ribbons);for(let k=0;k<2;k++)ribbons.add(new T.Mesh(flowingRibbonGeometry(k*.8),ribbonMaterial));
 const result = {
  world,emblem,lens,glass,mark,lensTime,arcs,jellyfish,streamers,flowUniforms,ribbons,ribbonUniforms,
  gallery,galleryStructure,spine,tendrils,cardDeck,cards,pickables,opaque,textures,
  materials:{chrome,dark,rose},
  prepareThrough(chapter){
   // Begin each build before its first possible appearance, including jumps past it.
   if(chapter>=2.5 && !result.machine){
    const {machine,rotor,core}=buildMachine({mobile,materials:{chrome,dark,rose,silver,glow},opaque});
    Object.assign(result,{machine,rotor,machineCore:core});
    world.add(machine);
   }
   if(chapter>=3.1 && !result.lab){
    Object.assign(result,buildLab({mobile,materials:{chrome,dark,rose,silver},opaque}));
    world.add(result.lab);
   }
  },
  loadCovers(){
   if(coversLoaded)return;
   coversLoaded=true;
   coverLoaders.forEach(load=>load());
  },
  dispose(){
   world.traverse(o=>{
    o.geometry?.dispose();
    if(o.material)for(const material of Array.isArray(o.material)?o.material:[o.material])material.dispose();
   });
   textures.forEach(t=>t.dispose());
  }
 };
 if(!deferLaterChapters)result.prepareThrough(6);
 return result;
}

export function particleField(count,mobile=false){
 const random=seededRandom(4202426),position=new Float32Array(count*3),color=new Float32Array(count*3),meta=new Float32Array(count*3);
 const c=new T.Color();
 for(let i=0;i<count;i++){
  const region=i%4,t=random(),a=random()*Math.PI*2,s=random(),j=i*3;
  let x,y,z;
  if(region===0){const radius=.8+Math.pow(s,2)*1.3,branch=i%2?1:-1;x=(mobile?.4:2)+branch*Math.sin(t*5.7)*radius;y=-.75-t*4.9;z=Math.cos(t*5.7)*radius+.25;c.setHSL(.015+random()*.085,.75,.3+random()*.38);}
  else if(region===1){const cluster=Math.floor(t*10),v=Math.max(0,Math.min(1,(cluster+.5)/10+(random()+random()+random()-1.5)*.08));const radius=2.25+Math.sin(v*21)*.6+(s-.5)*1.3,theta=v*19+(i%3)*2.094+(a-3.14)*.19;x=Math.cos(theta)*radius;y=SCENE_Y.gallery+GALLERY_SPINE_BOUNDS.bottom+v*(GALLERY_SPINE_BOUNDS.top-GALLERY_SPINE_BOUNDS.bottom);z=Math.sin(theta)*radius-1.15;c.setHSL(.47+random()*.42,.5,.25+random()*.4);}
  else if(region===2){const sample=machineParticle(t,a,s,random);x=sample.x;y=sample.y;z=sample.z;c.fromArray(sample.color);}
  else{const theta=t*Math.PI*2,radius=2.4+Math.sin(t*17)*.6+(s-.5)*1.1;x=(mobile?.4:2)+Math.cos(theta)*radius;y=-1+Math.sin(theta)*radius;z=-1+(random()-.5)*1.9;c.setHSL(.005+Math.pow(random(),2)*.09,.8,.24+random()*.32);}
  const scatter=region===1?.2:.09;x+=(random()-.5)*scatter;y+=(random()-.5)*scatter;z+=(random()-.5)*scatter;
  position.set([x,y,z],j);color.set([c.r,c.g,c.b],j);meta.set([random(),region,random()],j);
 }
 return {position,color,meta};
}

