import * as T from 'three';
import {cameraPose,passageStrength,galleryCardPose,galleryTurn,GALLERY_DESCENT,SCENE_Y} from './space-path.js';
import {buildWorld,particleField} from './space-objects.js';
import {createWater} from './space-water.js';
import {createPlumes} from './space-plumes.js';
import {scenePixelRatio} from './space-quality.js';
import {createDescent} from './space-descent.js';
import {createLabEnvironment,loadLabEnvironment} from './space-lab-surface.js';
import {damp,clamp,smooth,springStep} from './weave-math.js';

const vertex=`
 attribute vec3 aMeta; attribute vec3 aTint;
 uniform float uTime,uDpr,uForce,uChapter,uMobile,uPassage,uGalleryTurn,uAfterShift,uCoreTurn; uniform vec3 uPointer,uTrail,uGuideStart,uGuideEnd;
 varying vec3 vTint; varying float vAlpha,vStreak,vAngle,vBead;
 void main(){
  vec3 p=position;float seed=aMeta.x,region=aMeta.y;
  float phase=uTime*(.14+seed*.16)+seed*6.2831;
  // Advected strands, not an unstructured star field.
  if(region<.5){
   float travel=fract((-position.y-.75)/4.9+uTime*(.018+seed*.012));
   float spread=fract(sin(seed*127.1+position.z*311.7)*43758.5453);
   float radius=.45+spread*1.65;float branch=step(.5,seed)*2.-1.;
   p.x=mix(2.,.4,uMobile)+branch*sin(travel*5.7)*radius;
   p.y=-.75-travel*4.9;p.z=cos(travel*5.7)*radius+.25;p.x+=sin(phase*1.7+travel*17.)*.16;
   float flare=max(sin(clamp(uChapter,0.,1.)*3.14159),smoothstep(4.,5.,uChapter));p.x+=sin(travel*3.14159)*flare*1.7*branch;
  }
  else if(region<1.5){
   float a=uGalleryTurn+.052*sin(phase+p.y*.82)+.14*uPassage;
   float x=p.x;p.x=x*cos(a)+p.z*sin(a);p.z=-x*sin(a)+p.z*cos(a);
   p.x+=sin(p.y*3.+phase)*.13;p.y+=sin(phase+p.y*.7)*.12;
  }
  else if(region<2.5){float a=uCoreTurn+sin(p.y*2.+phase)*.035;float x=p.x;p.x=x*cos(a)+p.z*sin(a);p.z=-x*sin(a)+p.z*cos(a);p.y+=sin(phase)*.055;}
  else {float x=p.x-mix(2.,.4,uMobile);float a=uTime*.06;p.x=mix(2.,.4,uMobile)+x*cos(a)-p.y*sin(a);p.y=x*sin(a)+p.y*cos(a);p.z+=sin(phase+p.y)*.24;}
  if((region<.5||region>2.5)&&uChapter>4.){p.x-=mix(2.,.4,uMobile);p.x=p.x*1.3+(region<.5?1.3:2.2);p.y-=(region<.5?39.9:42.7)+uAfterShift;p.z-=.6;}
  // Reuse a small subset of existing particles as the chapter's directed current.
  float guide=step(.97,aMeta.z)*uPassage;
  float travel=fract(seed*7.13+uTime*.19);
  vec3 route=mix(uGuideStart,uGuideEnd,travel);
  route.x+=sin(travel*6.2831+seed*.9)*(.45+seed*.5);
  route.z+=sin(travel*3.14159)*1.5;
  p=mix(p,route,guide);
  vec3 d=p-uPointer;float weight=exp(-dot(d.xy,d.xy)*1.25)*uForce;
  vec2 tail=p.xy-uTrail.xy;float wake=exp(-dot(tail,tail)*.65)*uForce;
  p.xy+=normalize(d.xy+vec2(.001))*weight*.6+vec2(-tail.y,tail.x)*wake*.18;p.z+=weight*.4;
  vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
  vStreak=step(.997,aMeta.z);vAngle=sin(p.y*.6+phase*.3)*.7+.5;
  vBead=step(.5,region)*step(region,1.5);float bokeh=step(.985,aMeta.z);float size=mix(1.8+pow(aMeta.z,5.)*6.,2.5+pow(aMeta.z,2.)*10.,vBead)+bokeh*(3.+seed*4.)+vStreak*8.;
  if(region>1.5&&region<2.5)size*=1.05;
  gl_PointSize=clamp(size*uDpr*(8./max(4.,-mv.z)),.8,18.*uDpr);
  vTint=aTint;if(uChapter>4.&&(region<.5||region>2.5))vTint=mix(aTint,vec3(.7,.028,.08),.3+seed*.2);vAlpha=(.25+seed*.48)*(1.-smoothstep(13.,34.,-mv.z))*mix(1.,.7,bokeh);
  if(region>2.5)vAlpha*=uChapter>4.?1.0:(.08+smoothstep(.2,.85,uChapter)*.7)*(1.-smoothstep(1.1,1.55,uChapter));
  if(region>1.5&&region<2.5)vAlpha*=1.45;
  // Light runs down the existing helix and scatters at the cursor. Depth
  // testing keeps both the wave and the beads behind the project artwork.
  if(vBead>.5){
   float wave=pow(max(0.,cos(p.y*1.43+uTime*1.76+seed*.95)),10.);
   float spark=wave*(.25+.75*aMeta.z)+weight*.85+wake*.23;
   vTint=mix(aTint,vec3(.38,.96,1.),.2*wave)+vec3(.4,.62,.7)*spark;
   vAlpha=min(.98,vAlpha+spark*.42);
   gl_PointSize*=1.+.32*spark;
  }
 }`;
const fragment=`varying vec3 vTint;varying float vAlpha,vStreak,vAngle,vBead;void main(){vec2 uv=gl_PointCoord-.5;uv=mat2(cos(vAngle),-sin(vAngle),sin(vAngle),cos(vAngle))*uv;uv.x*=mix(1.,5.,vStreak);float r=length(uv);if(r>.5)discard;vec3 normal=vec3(uv*2.,sqrt(max(0.,1.-dot(uv*2.,uv*2.))));float light=.22+max(0.,dot(normal,normalize(vec3(-.6,.7,1.))))*.95;float spec=pow(max(0.,dot(normal,normalize(vec3(-.4,.45,1.)))),24.);float a=(1.-smoothstep(mix(.12,.36,vBead),.5,r))*vAlpha;gl_FragColor=vec4(vTint*mix(1.+(1.-smoothstep(0.,.17,r))*.65,light,vBead)+spec*.17*vBead,a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;

// Use the current transformed bounds: the long skeleton can remain visible
// well after its original group origin has left a narrow portrait viewport.
export function galleryIntersectsView(camera,meshes,frustum=new T.Frustum(),viewProjection=new T.Matrix4()){
 frustum.setFromProjectionMatrix(viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
 for(const mesh of meshes)if(frustum.intersectsObject(mesh))return true;
 return false;
}

export async function createSpace({container,state,onFailure=()=>{},onRestore=()=>{},onSelect=()=>{}}){
 const yieldControl=()=>globalThis.scheduler?.yield?globalThis.scheduler.yield():new Promise(resolve=>setTimeout(resolve,0));
 const coarse=matchMedia('(pointer:coarse)').matches;
 const smallScreen=matchMedia('(max-width:760px)');
 const landscape=matchMedia('(min-width:540px) and (max-height:585px) and (orientation:landscape)');
 const compact=coarse||smallScreen.matches||navigator.hardwareConcurrency<=4||navigator.deviceMemory<=4;
 let mobile=smallScreen.matches&&!landscape.matches;
 const renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
 renderer.info.autoReset=false;
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.86;
 renderer.setClearColor(0x04090c);container.append(renderer.domElement);
 const scene=new T.Scene();scene.fog=new T.FogExp2(0x04090c,.014);
 const camera=new T.PerspectiveCamera(mobile?43:40,1,.1,100);
 const environment=new T.Scene();environment.background=new T.Color(0x030609);
 for(const [color,x,y,z,w,h] of [[0x8ddcd3,-4,1,2,2.6,7],[0xa94e9c,4,0,-2,2.2,5],[0xe3eee6,0,5,1,5,1.7],[0xc4d5d4,2,1,5,2.2,5],[0x4a4990,-2,-3,-4,3,2],[0x52636a,-2,0,7,4,5]]){
  const panel=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color,side:T.DoubleSide}));panel.material.color.multiplyScalar(2.5);panel.position.set(x,y,z);panel.lookAt(0,0,0);environment.add(panel);
 }
 await yieldControl();
 const pmrem=new T.PMREMGenerator(renderer),env=pmrem.fromScene(environment,.03,.1,100,{size:compact?64:128});scene.environment=env.texture;scene.environmentIntensity=.8;environment.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});pmrem.dispose();
 await yieldControl();
 let raf=0,disposed=false,lost=false,time=0,last=0,nextFrameAt=0,progress=state.chapter||0,force=0,forceVelocity=0,desiredForce=0,quality=1,frames=0,drawMs=0,frameTimes=[],slowWindows=0;
 renderer.debug.onShaderError=(gl,program,vertexShader,fragmentShader)=>{
  console.error('Spatial scene shader compilation failed.',gl.getProgramInfoLog(program),gl.getShaderInfoLog(vertexShader),gl.getShaderInfoLog(fragmentShader));
  lost=true;pause();document.body.classList.remove('webgl-ready');onFailure();
 };
 const world=await buildWorld({mobile:compact,yieldControl,onTexture:wake,deferLaterChapters:true});scene.add(world.world);
 let labEnvironment,labEnvironmentLoading,sceneInitialized=false;
 const applyLabEnvironment=()=>world.lab.traverse(object=>{if(object.material&&object.material.metalness>.8){object.material.envMap=labEnvironment.texture;object.material.envMapRotation.y=.85;object.material.needsUpdate=true;}});
 function ensureLabEnvironment(){
  if(!labEnvironmentLoading)labEnvironmentLoading=loadLabEnvironment(renderer).then(target=>{
   if(disposed){target.dispose();return;}
   labEnvironment=target;
   applyLabEnvironment();
   container.dataset.labEnvironment='hdr';
   wake();
  }).catch(()=>{
   if(disposed)return;
   labEnvironment=createLabEnvironment(renderer);
   applyLabEnvironment();
   container.dataset.labEnvironment='fallback';
   wake();
  });
  return labEnvironmentLoading;
 }
 // Show the procedural material immediately; a slow HDR request must never
 // hold the first scene frame hostage on a deep link.
 const galleryMeshes=[],galleryFrustum=new T.Frustum(),galleryViewProjection=new T.Matrix4();
 world.gallery.traverse(object=>{if(object.geometry)galleryMeshes.push(object);});
 const water=createWater({mobile:compact});scene.add(water);
 let plumes,descent;
 // Opaque project covers need one depth-correct render. The old refraction
 // target redrew the whole scene behind surfaces that now hide it entirely.
 const key=new T.PointLight(0xb2ebf0,62,26,2),rim=new T.PointLight(0xde329a,55,22,2),fill=new T.PointLight(0x6db5b5,18,22,2);scene.add(key,rim,fill);
 const labAir=new T.Color(0x0c1718),baseAir=new T.Color(0x04090c),air=new T.Color();
 const lightColors={key:new T.Color(0xb2ebf0),rim:new T.Color(0xde329a),fill:new T.Color(0x6db5b5),machineKey:new T.Color(0xbdb9b7),machineRim:new T.Color(0xd8224a),labKey:new T.Color(0xd2caba),labRim:new T.Color(0x6b817d),labFill:new T.Color(0x88917e)};
 const redLight=new T.PointLight(0xe61458,29,7,2);redLight.position.set(.4,SCENE_Y.machine+1,1);scene.add(redLight);
 const count=compact?11000:44000,points=particleField(count,mobile),geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.BufferAttribute(points.position,3));geo.setAttribute('aTint',new T.BufferAttribute(points.color,3));geo.setAttribute('aMeta',new T.BufferAttribute(points.meta,3));
 const uniforms={uTime:{value:0},uDpr:{value:1},uForce:{value:0},uChapter:{value:0},uMobile:{value:mobile?1:0},uPassage:{value:0},uGalleryTurn:{value:0},uCoreTurn:{value:0},uAfterShift:{value:GALLERY_DESCENT},uGuideStart:{value:new T.Vector3()},uGuideEnd:{value:new T.Vector3()},uPointer:{value:new T.Vector3(100,100,0)},uTrail:{value:new T.Vector3(100,100,0)}};
 const guideAnchors=[[2,-.4,0],[1.6,-3.5,0],[-2,SCENE_Y.gallery+1.4,3],[2.7,SCENE_Y.gallery-GALLERY_DESCENT-.7,2],[.8,SCENE_Y.machine,1],[-.4,SCENE_Y.lab,1],[0,SCENE_Y.confluence,0]];
 let travelEnergy=0;
 const pointMaterial=new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,transparent:true,depthWrite:false,depthTest:true,blending:T.NormalBlending});
 const cloud=new T.Points(geo,pointMaterial);cloud.frustumCulled=false;scene.add(cloud);
 const pointer=new T.Vector2(),viewPointer=new T.Vector2(),ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,0,1),0),worldPointer=new T.Vector3();
 let pointerKnown=false,hovered=null,down=null,touchUntil=0;
 function interactive(target){return target?.closest?.('a,button,nav,dialog,.hero-copy,.work-panel,.category-tabs,.stage-copy');}
 function onMove(event){
  if(event.pointerType==='touch')return;
  pointer.set(event.clientX/innerWidth*2-1,1-event.clientY/innerHeight*2);pointerKnown=true;
  desiredForce=interactive(event.target)?0:1;wake();
 }
 function onLeave(){desiredForce=0;pointerKnown=false;pointer.set(0,0);hovered=null;document.body.classList.remove('over-spatial-card');wake();}
 function onDown(event){if(interactive(event.target))return;down={x:event.clientX,y:event.clientY};if(event.pointerType==='touch'){pointer.set(event.clientX/innerWidth*2-1,1-event.clientY/innerHeight*2);pointerKnown=true;desiredForce=1;touchUntil=performance.now()+450;wake();}}
 function onUp(event){if(!down||Math.hypot(down.x-event.clientX,down.y-event.clientY)>7){down=null;return;}down=null;if(interactive(event.target))return;pick();if(hovered)onSelect(hovered.spec.id);}
 function pick(){
  hovered=null;
  if(!pointerKnown||progress<1.55||progress>3.5||state.modal||state.offscreen)return;
  ray.setFromCamera(pointer,camera);const hit=ray.intersectObjects([...world.pickables,...world.opaque].filter(o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true;}),false)[0];
  if(hit?.object.userData.detail)hovered=world.cards.find(c=>c.spec.id===hit.object.userData.detail);
 }
 function resize(){
  // A phone can rotate while the gallery is open. Change the composition,
  // keeping the loaded meshes, textures and original device quality budget.
  const narrow=smallScreen.matches&&!landscape.matches;
  if(mobile!==narrow){
   mobile=narrow;
   uniforms.uMobile.value=mobile?1:0;
   for(let i=0;i<points.position.length;i+=3){
    const region=points.meta[i+1];
    if(region===0||region===3)points.position[i]+=mobile?-1.6:1.6;
   }
   geo.attributes.position.needsUpdate=true;
   geo.computeBoundingSphere();
  }
  for(const card of world.cards)card.group.scale.setScalar(mobile?1.05:1.22);
  const dpr=scenePixelRatio(innerWidth,innerHeight,devicePixelRatio||1,compact,quality);
  renderer.setPixelRatio(dpr);
  renderer.setSize(innerWidth,innerHeight);
  uniforms.uDpr.value=dpr;
  camera.fov=mobile?43:40;
  camera.aspect=innerWidth/innerHeight;
  camera.updateProjectionMatrix();
  wake();
 }
 function updateScene(dt){
  const reduced=state.reduced;
  const previous=progress;
  progress=reduced?state.chapter||0:damp(progress,state.chapter||0,dt,8);
  travelEnergy=reduced?0:damp(travelEnergy,Math.min(1,Math.abs(progress-previous)/Math.max(dt,.001)*2),dt,5);
  const passage=passageStrength(progress)*travelEnergy;
  const segment=Math.min(5,Math.floor(progress));
  uniforms.uPassage.value=passage*(mobile?.55:1);uniforms.uGuideStart.value.fromArray(guideAnchors[segment]);uniforms.uGuideEnd.value.fromArray(guideAnchors[segment+1]);
  const pose=cameraPose(progress,mobile,camera.aspect),offset=reduced?0:.22;
  viewPointer.lerp(reduced?new T.Vector2():pointer,1-Math.exp(-dt*3));
  camera.position.fromArray(pose.eye);camera.position.x+=viewPointer.x*offset;camera.position.y+=viewPointer.y*offset*.6;
  camera.lookAt(...pose.look);camera.rotateZ(reduced?0:pose.roll);camera.updateMatrixWorld();
  key.position.set(camera.position.x-3,pose.look[1]+4,6);rim.position.set(3,pose.look[1]+.7,-1);fill.position.set(-4,pose.look[1]-3,2);
  const labLight=smooth(clamp((progress-4.5)*2))*(1-smooth(clamp((progress-5.1)*2))),machineLight=smooth(clamp((progress-3.6)*2.5))*(1-smooth(clamp((progress-4.35)*3)));
  air.copy(baseAir).lerp(labAir,labLight);renderer.setClearColor(air);scene.fog.color.copy(air);
  key.intensity=62-labLight*48-machineLight*18;rim.intensity=55-labLight*49-machineLight*20;fill.intensity=18-labLight*14-machineLight*8;
  key.color.copy(lightColors.key).lerp(lightColors.machineKey,machineLight).lerp(lightColors.labKey,labLight);
  rim.color.copy(lightColors.rim).lerp(lightColors.machineRim,machineLight).lerp(lightColors.labRim,labLight);
  fill.color.copy(lightColors.fill).lerp(lightColors.labFill,labLight);
  world.emblem.position.set(progress>4?0:mobile?.4:2,progress>4?SCENE_Y.confluence:0,0);
  const introZoom=smooth(clamp(progress));
  const lensTime=reduced ? 0 : time;
  world.lensTime.value=lensTime;
  world.lens.rotation.set(.13+viewPointer.y*.13,-.47+introZoom*.35+Math.sin(lensTime*.21)*.1+viewPointer.x*.2,-.04);
  world.glass.rotation.z=-.39+lensTime*.07+introZoom*.56;
  world.mark.rotation.y=.22-introZoom*.14;
  world.lens.scale.setScalar(progress>4 ? .85 : 1.18-introZoom*.24);
  world.lens.position.y=progress>4 ? -1 : 0;
  world.arcs.rotation.y=reduced?0:Math.sin(time*.14)*.08;
  const unfold=smooth(clamp(progress))*Math.PI*.32;
  world.arcs.rotation.z=-unfold*.32;world.arcs.scale.x=1+smooth(clamp(progress))*.65;
  if(progress>4){world.arcs.rotation.z=Math.PI-.08;world.arcs.scale.x=1;world.arcs.position.y=-1.45;}else world.arcs.position.y=0;
  world.flowUniforms.uTime.value=reduced?0:time;world.flowUniforms.uEnergy.value=passage*2.2;
  world.ribbonUniforms.uTime.value=reduced?0:time;world.ribbonUniforms.uOpacity.value=progress>4?.8:smooth(clamp((progress-.2)*2))*.7;
  world.ribbons.rotation.z=reduced?0:Math.sin(time*.08)*.14;
  world.ribbons.position.y=progress>4?1.5:0;world.ribbons.scale.setScalar(progress>4?1.35:1);
  world.ribbons.visible=progress<4;
  world.prepareThrough(progress);
  if(progress>=4.7 && !plumes){
   plumes=createPlumes({mobile:compact});
   plumes.group.position.y=SCENE_Y.confluence;
   scene.add(plumes.group);
   descent=createDescent({mobile:compact});
   scene.add(descent.points);
  }
  plumes?.update(time,progress,reduced);
  for(const jelly of world.jellyfish){jelly.group.visible=progress<4;const pulse=reduced?0:Math.sin(time*1.25+jelly.phase);jelly.group.position.copy(jelly.base);jelly.group.position.y+=pulse*.07;jelly.group.rotation.y=reduced?0:Math.sin(time*.19+jelly.phase)*.2;jelly.bell.scale.set(1+pulse*.045,1-pulse*.035,1+pulse*.045);jelly.strands.rotation.z=reduced?0:Math.sin(time*.65+jelly.phase)*.065;}
  world.gallery.rotation.y=0;
  const turn=galleryTurn(progress);world.galleryStructure.rotation.y=turn;uniforms.uGalleryTurn.value=turn;
  if(progress>.75)world.loadCovers();
  if(world.machine){
   world.rotor.rotation.y=(reduced?0:time*.1)+smooth(clamp(progress-3))*2.1;
   world.machineCore.rotation.y=reduced?0:time*.16;
   world.machine.rotation.y=.08+Math.sin(reduced?0:time*.1)*.06;
   uniforms.uCoreTurn.value=world.machine.rotation.y+world.machineCore.rotation.y;
  }
  water.visible=progress>=3.5&&progress<4.85&&quality>.75;
  water.material.uniforms.uTime.value=reduced?0:time;
  water.material.uniforms.uOpacity.value=(1-smooth(clamp((progress-4.55)/.3)))*.92;
  if(world.lab){
   world.lab.rotation.y=-.04+(reduced?0:Math.sin(time*.13)*.035)+(1-smooth(clamp(progress-4)))*1.15;
   const labDive=smooth(clamp((progress-5.05)/.75));
   world.lab.rotation.x=labDive*.88;world.lab.rotation.z=.008-labDive*.08;
   if(progress>3.8&&progress<6.1)world.updateLab(time,reduced);
   ensureLabEnvironment();
  }
  // Far chapters remain in world coordinates; culling only removes unseen draw calls.
  for(const group of [world.emblem,world.machine,world.lab]){
   if(group)group.visible=Math.abs(group.position.y-pose.look[1])<14;
  }
  for(const [index,card] of world.cards.entries()){
   card.hover=reduced?(hovered===card?1:0):damp(card.hover,hovered===card?1:0,dt,10);
   const pose=galleryCardPose(index,progress,mobile);
   card.group.position.fromArray(pose.position);card.group.position.z+=card.hover*.17;
   card.group.visible=pose.visible;
   const exit=smooth(clamp((progress-3)/.75));
   card.group.position.y+=exit*(.5+index*.13);
   card.group.rotation.fromArray(pose.rotation);
   card.group.rotation.x-=exit*.75;card.group.rotation.y-=card.hover*.025;
   // De-emphasize distant work with brightness, never transparency: the face
   // must keep its depth coverage throughout forward and reverse scrolling.
   card.face.material.color.setScalar(.42+pose.focus*.58);
   card.edge.material.emissive.set(0xa6e4d4);card.edge.material.emissiveIntensity=card.hover*.35+passage*.13;
  }
  scene.updateMatrixWorld(true);
  world.gallery.visible=galleryIntersectsView(camera,galleryMeshes,galleryFrustum,galleryViewProjection);
  pick();
  document.body.classList.toggle('over-spatial-card',!!hovered&&!coarse);
  if(coarse&&performance.now()>touchUntil){desiredForce=0;pointerKnown=false;}
  if(reduced){force=0;forceVelocity=0;}else [force,forceVelocity]=springStep(force,forceVelocity,desiredForce,dt);
  ray.setFromCamera(pointer,camera);if(ray.ray.intersectPlane(plane,worldPointer))uniforms.uPointer.value.lerp(worldPointer,1-Math.exp(-dt*8));
  uniforms.uTrail.value.lerp(uniforms.uPointer.value,1-Math.exp(-dt*2.4));
  uniforms.uTime.value=reduced?0:time;uniforms.uForce.value=force;uniforms.uChapter.value=progress;
 }
 function draw(now){
  raf=0;if(disposed||lost||state.modal||state.offscreen||document.hidden)return;
  // Cap decorative rendering to 60 Hz even on high-refresh displays. Video
  // decoding has its own cadence and the background is fully paused in dialogs.
  if(!state.reduced&&nextFrameAt&&now<nextFrameAt-.5){raf=requestAnimationFrame(draw);return;}
  nextFrameAt=Math.max(nextFrameAt+1000/60,now);
  const dt=last?Math.min(.05,(now-last)/1000):1/60;if(last&&!state.reduced){frameTimes.push(now-last);if(frameTimes.length>180)frameTimes.shift();}last=now;
  if(!state.reduced)time+=dt;
  updateScene(dt);renderer.info.reset();const start=performance.now();
  const pixelRatio=renderer.getPixelRatio();
  uniforms.uDpr.value=pixelRatio;descent?.update(time,progress,state.reduced,travelEnergy,pixelRatio,quality);
  renderer.render(scene,camera);
  if(lost)return;drawMs=performance.now()-start;frames++;
  document.body.classList.add('webgl-ready');
  // React after two sustained slow windows. Ignore isolated first-frame
  // compilation and tab changes. Never resize while a video is foregrounded.
  if(frames%30===0&&frameTimes.length>=30&&!state.reduced&&quality>.5){
   const slow=frameTimes.slice(-30).filter(ms=>ms>(quality===1?29:43)).length;
   slowWindows=slow>=12?slowWindows+1:0;
   if(slowWindows>=2){
    quality-=.25;slowWindows=0;
    geo.setDrawRange(0,Math.floor(count*(quality===.75?.72:.48)));
    resize();
   }
  }
  if(!state.reduced&&!raf)raf=requestAnimationFrame(draw);
 }
 function wake(){if(sceneInitialized&&!raf&&!disposed&&!lost&&!state.modal&&!state.offscreen&&!document.hidden){last=0;nextFrameAt=0;raf=requestAnimationFrame(draw);}}
 function pause(){cancelAnimationFrame(raf);raf=0;last=0;}
 function visibility(){document.hidden?pause():wake();}
 function contextLost(e){e.preventDefault();lost=true;pause();document.body.classList.remove('webgl-ready');onFailure();}
 function contextRestored(){lost=false;onRestore();resize();}
 // Three's compileAsync traverses even invisible children. Warm only objects
 // in the entry camera, keeping the actual scene's lights and environment.
 resize();
 progress=state.chapter||0;
 updateScene(0);
 const entryView=new T.Frustum().setFromProjectionMatrix(
  new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
 );
 const compileList=new T.Group();
 scene.traverseVisible(object=>{
  if((object.isMesh||object.isPoints) && (!object.frustumCulled||entryView.intersectsObject(object))){
   // A temporary traversal list. The objects keep their real parent and transforms.
   compileList.children.push(object);
  }
 });
 await renderer.compileAsync(compileList,camera,scene);
 window.addEventListener('pointermove',onMove,{passive:true});window.addEventListener('pointerdown',onDown,{passive:true});window.addEventListener('pointerup',onUp,{passive:true});
 document.addEventListener('pointerleave',onLeave);document.addEventListener('visibilitychange',visibility);window.addEventListener('blur',onLeave);window.addEventListener('resize',resize);
 renderer.domElement.addEventListener('webglcontextlost',contextLost);renderer.domElement.addEventListener('webglcontextrestored',contextRestored);sceneInitialized=true;resize();
 return {wake,pause,metrics:()=>({frames,points:geo.drawRange.count===Infinity?count:geo.drawRange.count,dpr:renderer.getPixelRatio(),drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,lastDrawSubmissionMs:drawMs,frameTimesMs:[...frameTimes],quality,descentPoints:descent?.points.visible?descent.points.geometry.drawRange.count:0,reduced:state.reduced,chapter:progress}),dispose(){disposed=true;pause();window.removeEventListener('pointermove',onMove);window.removeEventListener('pointerdown',onDown);window.removeEventListener('pointerup',onUp);document.removeEventListener('pointerleave',onLeave);document.removeEventListener('visibilitychange',visibility);window.removeEventListener('blur',onLeave);window.removeEventListener('resize',resize);renderer.domElement.removeEventListener('webglcontextlost',contextLost);renderer.domElement.removeEventListener('webglcontextrestored',contextRestored);world.dispose();plumes?.dispose();descent?.dispose();water.geometry.dispose();water.dispose();geo.dispose();pointMaterial.dispose();env.dispose();labEnvironment?.dispose();renderer.dispose();renderer.domElement.remove();}};
}

