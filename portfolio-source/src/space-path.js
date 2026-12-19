import {clamp,smooth} from './weave-math.js';
// A single world: the camera travels down it. No section swaps or teleports.
export const CHAPTERS=[0,1,2,3,4,5,6];
// Hold each composition briefly at both ends; the middle carries the passage.
export function chapterBlend(t){return smooth(clamp((t-.09)/.82));}
export function passageStrength(p){return Math.sin(Math.PI*chapterBlend(p-Math.floor(p)))**2;}
// A board is 2.81 units high at desktop scale. Reserve a real gap at every
// level, including its tilt and hover travel, instead of stacking nine boards
// inside two board heights. Camera, particles and following scenes share this.
export const GALLERY_CARD_GAP=3.6;
export const GALLERY_RADIUS=Object.freeze({desktop:5.9,mobile:5.3});
export const GALLERY_DESCENT=GALLERY_CARD_GAP*8;
export const SCENE_Y={gallery:-13,machine:-24-GALLERY_DESCENT,lab:-34-GALLERY_DESCENT,confluence:-45.5-GALLERY_DESCENT};
const GALLERY_CARD_COUNT=9;
// Fixed-height boards on a long spine. One scroll phase drives the viewing
// height and the whole column's turn, including each short reading hold.
export function galleryAdvance(progress){
 const advance=clamp(progress-2)*(GALLERY_CARD_COUNT-1),step=Math.min(GALLERY_CARD_COUNT-2,Math.floor(advance));
 return step+chapterBlend(advance-step);
}
export function galleryDescent(progress){return galleryAdvance(progress)*GALLERY_DESCENT/(GALLERY_CARD_COUNT-1);}
export function galleryTurn(progress){return -galleryAdvance(progress)*Math.PI*2/GALLERY_CARD_COUNT;}
const KEYS=[
 {p:0, eye:[0,0,10.5], look:[0,0,0]},
 {p:1, eye:[2.1,.15,4.6], look:[1.65,-.1,0]},
 {p:2, eye:[0,SCENE_Y.gallery+.4,13.8], look:[0,SCENE_Y.gallery,0]},
 {p:3, eye:[0,SCENE_Y.gallery+.4-GALLERY_DESCENT,13.8], look:[0,SCENE_Y.gallery-GALLERY_DESCENT,0]},
 {p:4, eye:[.8,SCENE_Y.machine-.5,12], look:[0,SCENE_Y.machine-.6,0]},
 {p:5, eye:[-.4,SCENE_Y.lab,10.5], look:[0,SCENE_Y.lab,0]},
 {p:6, eye:[0,SCENE_Y.confluence,12], look:[0,SCENE_Y.confluence,0]}
];
export function cameraPose(progress,mobile=false,aspect=16/9){
 const p=clamp(progress,0,6),i=Math.min(5,Math.floor(p)),t=chapterBlend(p-i);
 const a=KEYS[i],b=KEYS[i+1];
 const eye=a.eye.map((v,k)=>v+(b.eye[k]-v)*t),look=a.look.map((v,k)=>v+(b.look[k]-v)*t);
 // Depth excursions begin and end at zero velocity. Scrolling back retraces the same path.
 const passage=Math.sin(Math.PI*t)**2;
 if(i===0){eye[2]-=passage*.7;look[0]+=passage*.22;}
 if(i===1){eye[0]+=passage*1.6;eye[2]-=passage*1.8;look[0]-=passage*1.6;look[1]-=passage*3.2;}
 if(i===2){eye[1]=KEYS[2].eye[1]-galleryDescent(p);look[1]=KEYS[2].look[1]-galleryDescent(p);}
 if(i===3){eye[0]-=passage*1.2;eye[2]+=passage*2;look[0]-=passage*.4;look[1]-=passage*1.2;}
 if(i===4){eye[0]+=passage*.8;eye[2]-=passage*1.8;look[0]+=passage*.3;look[1]-=passage*.55;}
 if(i===5){eye[0]-=passage*.8;eye[2]-=passage*2.8;look[1]-=passage*.5;}
 if(mobile){
  eye[0]*=.35;look[0]*=.35;
  const introLift=1-smooth(clamp(p));
  eye[2]+=7+introLift+7*smooth(clamp(p-4));
  eye[2]+=2*smooth(Math.max(0,1-Math.abs(p-5)));
  // Frame the focused board at 82% of the phone's width. A fixed extra
  // camera distance made text tiny on normal phones and clipped tall phones.
  const galleryWeight=smooth(clamp(p-1))*(1-smooth(clamp(p-3)));
  const readingDistance=Math.max(8.8,(3.5*1.05/2)/(Math.tan(43*Math.PI/360)*Math.max(aspect,.2)*.82));
  eye[2]+=(GALLERY_RADIUS.mobile+readingDistance-20.8)*galleryWeight;
  const readingInset=aspect<.45?1.1:0;
  eye[1]+=(2+readingInset)*introLift;look[1]+=(2+readingInset)*introLift;
 }else{
  eye[2]+=Math.max(0,1.24-aspect)*12;
  eye[2]+=Math.max(0,1.1-aspect)*6*smooth(Math.max(0,1-Math.abs(p-5)));
 }
 const roll=mobile?0:(i===3?.09:i===4?-.065:0)*passage;
 return {eye,look,roll};
}
export function scrollToChapter(y,anchors){
 if(y<=anchors[0])return 0;
 for(let i=0;i<anchors.length-1;i++)if(y<anchors[i+1])return i+clamp((y-anchors[i])/Math.max(1,anchors[i+1]-anchors[i]));
 return anchors.length-1;
}
// Every real project gets a short reading hold. The return scroll retraces the same helix.
export function galleryCardPose(index,progress,mobile=false){
 const relative=index-galleryAdvance(progress),phase=index*Math.PI*2/GALLERY_CARD_COUNT+galleryTurn(progress),radius=mobile?GALLERY_RADIUS.mobile:GALLERY_RADIUS.desktop;
 return {
  position:[(mobile?0:.65)+Math.sin(phase)*radius,-index*GALLERY_DESCENT/(GALLERY_CARD_COUNT-1),Math.cos(phase)*radius],
  rotation:[.035*Math.sin(phase),phase,.025*Math.sin(phase)],
  visible:true,
  focus:1-smooth(clamp(Math.abs(relative)/1.15))
 };
}
export const CARD_SPECS=[
 {id:'tower',title:'TOWER DEFENSE',lines:['TOWER','DEFENSE'],titleZh:'烽誓 · 守望',subtitle:'UNITY / C#',note:'策略塔防 · 防线部署',image:'./art/tower-960.webp'},
 {id:'ash',printedTitle:true,title:'ASH EXODUS',lines:['ASH','EXODUS'],titleZh:'清理者行动',subtitle:'UNITY / FPS',note:'第一人称射击 · 场景探索',image:'./art/ash-960.webp'},
 {id:'csol',title:'WASTELAND: LETHAL REMAINS',lines:['WASTELAND:','LETHAL REMAINS'],titleZh:'荒域：致命余骸',subtitle:'UNITY / FPS',note:'第一人称射击 · 武器操作',image:'./art/csol-960.webp'},
 {id:'mines',title:'MINESWEEPER',lines:['MINESWEEPER'],titleZh:'扫雷',subtitle:'UNITY / PUZZLE',note:'经典益智 · 推理与标记',image:'./art/mines-960.webp'},
 {id:'goose',printedTitle:true,title:'GOOSE GAME',lines:['GOOSE GAME'],titleZh:'抓大鹅',subtitle:'UNITY / MATCH 3',note:'三消收集 · 关卡与道具',image:'./art/goose-960.webp'},
 {id:'echo',printedTitle:true,title:'ECHO OF RUIN',lines:['ECHO OF','RUIN'],titleZh:'残响墟境',subtitle:'UNITY / ARPG',note:'动作角色扮演 · 近战与技能',image:'./art/echo-960.webp'},
 {id:'boe',titleZh:'设备界面设计',title:'DEVICE INTERFACES',lines:['DEVICE','INTERFACES'],subtitle:'ANDROID / KOTLIN',note:'京东方精电实习 · 四款设备实机演示',image:'./art/boe/demo-960.webp'},
 {id:'ae',titleZh:'动态影像',title:'MOTION FILM',lines:['MOTION','FILM'],subtitle:'AE / VIBE CODING',note:'回声工厂等六部个人影像',image:'./art/films-v4/echo-factory-960.webp'},
 {id:'lab',titleZh:'AI 视觉短片',title:'THE LAB',lines:['THE LAB'],subtitle:'AIGC / EXPLORATION',note:'红豆、空格里的小镇等四部作品',image:'./art/films-v4/red-bean-960.webp'}
].map((spec,index)=>{const pose=galleryCardPose(index,2);return {...spec,position:pose.position,rotation:pose.rotation[1]};});

