import catalog from './stream-catalog.json' with {type:'json'};
import {createStreamPlayer,prepareVideoPlayer as loadVideoPlayer,prepareFirstSegment,clearFirstSegment} from './stream-player.js';
import {playbackPolicy,currentConnection,nativeHls} from './stream-policy.js';
export function prepareVideoPlayer(id){
 if(globalThis.document&&nativeHls(document.createElement('video')))return Promise.resolve();
 const stream=catalog[id];if(stream)prepareFirstSegment('./'+stream.path,stream.levels[playbackPolicy(stream.levels,currentConnection()).start].level);
 return loadVideoPlayer();
}
// Real project recordings and personal films; no game engine is shipped with this site.
export const games={
 tower:{title:'Tower Defense',subtitle:'烽誓 · 守望',genre:'策略塔防',imageNote:'原创概念封面',summary:'把战术，放进每一次选择。',description:'沿道路与地形部署防线，在敌人波次之间调整布局，让英雄与援军共同守住战线。',focus:'防御塔部署 · 敌人波次 · 英雄支援',demo:'建造防御塔、推进波次与战场支援。'},
 ash:{title:'Ash Exodus',subtitle:'清理者行动',genre:'第一人称射击',imageNote:'项目封面',summary:'从探索，到交火。',description:'第一人称射击方向的 Unity 项目，围绕场景探索、移动与射击反馈构建操作体验。',focus:'第一人称视角 · 场景探索 · 射击反馈',demo:'场景移动、视角控制与射击操作。'},
 csol:{title:'Wasteland: Lethal Remains',subtitle:'荒域：致命余骸',genre:'第一人称射击',imageNote:'原创概念封面',summary:'让每次瞄准，都有明确的回应。',description:'Unity 射击项目，围绕第一人称视角、武器操作和战斗交互构建游戏流程。',focus:'移动瞄准 · 武器射击 · 换弹反馈',demo:'移动、瞄准、射击与换弹。'},
 mines:{title:'Minesweeper',subtitle:'扫雷',genre:'经典益智',imageNote:'原创概念封面',summary:'在有限线索中，找到下一步。',description:'保留经典扫雷的推理规则，提供清晰的棋盘状态、翻格与标记反馈，以及适合触屏的操作方式。',focus:'邻格推理 · 翻格反馈 · 标记操作',demo:'翻开棋格、查看数字线索与标记。'},
 goose:{title:'Goose Game',subtitle:'抓大鹅',genre:'休闲三消',imageNote:'原创概念封面',summary:'从满盘物件里，找到同一组。',description:'在层叠的物品中寻找三个相同目标，利用有限的暂存格完成消除、收集大鹅。演示展示关卡挑战、道具使用与悠闲模式。',focus:'三消收集 · 暂存格管理 · 关卡与道具',demo:'点击收集、三件消除、关卡切换与道具操作。'},
 echo:{title:'Echo of Ruin',subtitle:'残响墟境',genre:'动作角色扮演',imageNote:'原创概念封面',summary:'让每一次出招，都衔接下一步。',description:'第三人称 ARPG 战斗原型，在竞技场中操控不同角色，衔接近战攻击与技能，观察敌人动作并应对多轮交战。',focus:'角色选择 · 近战交互 · 技能与波次',demo:'角色选择、移动攻击、技能释放与敌人交战。'}
};

// Keep delivery and the player on one explicit media manifest.
export const gameMedia={
 tower:{duration:'00:29'},ash:{duration:'03:03'},csol:{duration:'00:42'},
 mines:{duration:'00:22'},goose:{duration:'01:44'},echo:{duration:'01:40'}
};
const implementation={
 tower:['防线部署与波次推进','围绕道路布置防御塔，结合英雄移动与技能支援组织战斗。','建造 → 开波 → 支援战线'],
 ash:['第一人称探索与战斗交互','通过移动、视角控制、瞄准射击与武器切换，串联场景中的行动过程。','探索 → 武器操作 → 交火'],
 csol:['武器操作与反馈','将移动瞄准、连续射击和换弹串成完整的第一人称操作循环。','移动 → 瞄准射击 → 换弹'],
 mines:['棋盘规则与交互反馈','围绕数字线索、展开与标记组织经典扫雷流程，保留清晰的棋格状态。','翻格 → 读取线索 → 标记'],
 goose:['三消收集与关卡流程','连接物品选择、暂存格、三件消除和目标收集，提供关卡及辅助道具交互。','寻找同类 → 收入暂存格 → 消除与收集'],
 echo:['第三人称动作战斗','将角色选择、移动攻击、技能表现与敌人波次串联成可操作的战斗原型。','选择角色 → 近战与技能 → 应对敌人']
};

const film = (id,title,group,duration,description) =>
 [id,{title,group,duration,imageBase:'./art/films-v4/'+id,description}];

export const films=Object.fromEntries([
 film('echo-factory','回声工厂 · 把海寄给你','ae','00:42','沙漠里的小邮差收到一封特别的来信。它要把海浪的声音，装进一枚邮票。'),
 film('shift','SHIFT · Flow State','ae','00:30','按下一枚键帽。镜头穿过弹簧和电路，跟着击键声拼出一段动态排版。'),
 film('murphy','墨菲定律 · 给意外留一条退路','ae','02:33','一场机械马戏，演给你看小概率的意外怎样在一次次尝试中累积。'),
 film('hyrum','海勒姆定律 · 看不见的约定','ae','02:32','一张车票，一次发车时间的调整。跟着小狐狸，寻找时刻表里没写下的约定。'),
 film('familiar','熟悉的陷阱 · 记忆八音盒','ae','03:04','合上书，还能想起多少？转动八音盒，用一次记忆测试分清眼熟和记住。'),
 film('ai-history','AI 发展史 · 从规则到生成','ae','02:20','从一纸提案到生成式 AI，在一间复古实验室里重访神经网络、围棋与对话模型。'),
 film('red-bean','红豆 · 归舟','aigc','03:56','一颗红豆落入水中。归舟、游鱼与花枝循着旋律，把思念带回岸边。'),
 film('town','空格里的小镇 · 今晚有光','aigc','01:04','在键盘空格里，一群小机器人赶在夜幕降临前，为小镇点亮一场露天电影。'),
 film('arc','一弧之间','aigc','00:20','从星球的边缘到屋檐、竹编，用同一道弧线剪接截然不同的尺度。'),
 film('sword-dance','女侠剑舞','aigc','00:30','月下庭院，剑锋划过水面。镜头跟随衣袂旋转，收在一圈火光里。')
]);

export function cover(id,alt,{lazy=true,sizes='(max-width:760px) 92vw, (max-width:1600px) 46vw, 720px'}={}){const base=films[id]?.imageBase||'./art/'+id;return `<img src="${base}-960.webp" srcset="${base}-480.webp 480w, ${base}-960.webp 960w, ${base}-1440.webp 1440w" sizes="${sizes}" alt="${alt}" width="1600" height="900" decoding="async"${lazy?' loading="lazy"':''}/>`;}
export function gameDetail(id){
 const g=games[id];if(!g)return '';const [practice,implementationText,watch]=implementation[id],m=gameMedia[id];
 return `<p class="project-type">UNITY / C# / ${g.genre}</p><h2 class="detail-heading" id="detail-title">${g.title}<small>${g.subtitle}</small></h2><div class="detail-layout"><figure class="detail-cover">${cover(id,g.subtitle+' · '+g.imageNote,{lazy:false})}<figcaption>${g.imageNote} <span>${m.duration} · 演示含游戏原声</span></figcaption><button class="primary-link play-button" data-play="${id}"><span>观看玩法演示 <small>${m.duration} · 游戏原声</small></span><span aria-hidden="true">▷</span></button></figure><div class="detail-copy"><h3>${g.summary}</h3><p>${g.description}</p><dl class="project-facts"><div><dt>开发实践</dt><dd>${practice}</dd></div><div><dt>核心实现</dt><dd>${implementationText}</dd></div><div><dt>演示看点</dt><dd>${watch}</dd></div></dl></div></div><div id="player-slot"></div>`;
}
export function filmCards(group='ae'){return Object.entries(films).filter(([,f])=>f.group===group).map(([id,f])=>`<article><button type="button" class="film-cover" data-film="${id}" aria-label="观看${f.title}">${cover(id,f.title+'的实际影片画面')}<span class="film-play"><span aria-hidden="true"></span>播放影片</span></button><p class="film-meta">${group==='ae'?'AE / VIBE CODING':'AIGC / 视觉创作'}<span>${f.duration}</span></p><h3>${f.title}</h3><p>${f.description}</p></article>`).join('');}
export function filmList(group='ae'){return `<p class="project-type">${group==='ae'?'AE / VIBE CODING':'AIGC / VISUAL EXPLORATIONS'}</p><h2 class="detail-heading" id="detail-title">${group==='ae'?'让想法，变成画面。':'想象，有了新的形状。'}</h2><div class="film-detail-grid">${filmCards(group)}</div><div id="player-slot"></div>`;}
export function gameList(){return `<p class="project-type">UNITY / SELECTED PROJECTS</p><h2 class="detail-heading" id="detail-title">六个世界，六种体验。</h2><div class="game-picker">${Object.entries(games).map(([id,g])=>`<button data-detail="${id}">${cover(id,g.subtitle+' · '+g.imageNote)}<span>${g.title}<small class="game-picker-subtitle">${g.subtitle}</small><small>${g.genre} / ${gameMedia[id].duration} · 原声演示</small></span><b aria-hidden="true">↗</b></button>`).join('')}</div>`;}
// Internship recordings share the player without appearing in film or game lists.
export const demos={
 boe:{title:'四款设备 HMI 操作演示',duration:'01:00',imageBase:'./art/boe/demo'}
};
// Attach sources only after a play action. Closing aborts all segment requests.
export function startMedia(kind,id,slot){
 const item=kind==='game'?games[id]:kind==='demo'?demos[id]:films[id],stream=catalog[id];if(!slot||!item||!stream)return;
 releaseMedia(slot,true);slot.replaceChildren();const content=slot.closest('#detail-content');content?.classList.add('is-playing');
 const back=document.createElement('button');back.className='playback-back';back.type='button';back.textContent=kind==='demo'?'← 返回实习经历':kind==='game'?'← 返回项目介绍':'← 返回影片列表';
 back.addEventListener('click',()=>{releaseMedia(slot);slot.replaceChildren();content?.classList.remove('is-playing');document.querySelector('dialog').scrollTop=0;content?.querySelector(kind==='film'?'[data-film="'+id+'"]':'[data-play]')?.focus({preventScroll:true});});slot.append(back);
 const heading=document.createElement('h3');heading.className='player-title';heading.textContent=item.title;
 if(kind==='game'){const subtitle=document.createElement('small');subtitle.textContent=item.subtitle+' · 玩法演示';heading.append(subtitle);}slot.append(heading);
 const bar=document.createElement('div');bar.className='player-toolbar';const status=document.createElement('p');status.className='player-status';status.setAttribute('role','status');status.textContent='正在准备影片…';bar.append(status);
 const video=document.createElement('video');video.controls=true;video.playsInline=true;video.preload='auto';video.muted=false;video.volume=.8;video.poster=(item.imageBase||'./art/'+id)+'-960.webp';video.className='film-player';
 const size=stream.levels.at(-1);video.width=size.width;video.height=size.height;
 video.style.aspectRatio=size.width+' / '+size.height;video.setAttribute('aria-label',heading.textContent);
 const levels=stream.levels.map(l=>({...l,key:l.level,label:({saving:'省流 · ',mobile:'流畅 · ',balanced:'清晰 · '}[l.level]||'')+(l.level==='hd'?'高清 · ':'')+l.height+'p'+(l.fps===60?' · 60帧':'')}));
 const select=document.createElement('select');select.setAttribute('aria-label','影片画质');
 const label=document.createElement('label');label.textContent='画质 ';
 for(const [value,text] of [['-1','自动 · 优先流畅'],...levels.map((l,i)=>[String(i),l.label])]){const option=document.createElement('option');option.value=value;option.textContent=text;select.append(option);}label.append(select);bar.append(label);
 const recovery=document.createElement('div');recovery.className='media-recovery';recovery.hidden=true;
 const retry=document.createElement('button');retry.type='button';retry.textContent='重新连接';retry.className='media-retry';
 const fallbackButton=document.createElement('button');fallbackButton.type='button';fallbackButton.textContent='切换兼容播放';fallbackButton.className='media-retry';recovery.append(retry,fallbackButton);slot.append(bar,recovery,video);
 let timer=0,disposed=false;
 const clearWait=()=>{clearTimeout(timer);timer=0;};
 const offerRecovery=()=>{if(!timer)timer=setTimeout(()=>{timer=0;if(!disposed&&video.readyState<3){recovery.hidden=false;status.textContent='当前连接较慢，可重新连接或切换兼容播放。';}},12000);};
 const controller=createStreamPlayer({video,path:'./'+stream.path,levels,
  fallback:'./'+stream.fallback,
  onStatus:text=>{status.textContent=text;},onQuality:index=>{video.dataset.quality=levels[index]?.key||'auto';},
  onFailure:text=>{clearWait();status.textContent=text;recovery.hidden=false;}
 });
 video.addEventListener('waiting',offerRecovery);
 video.addEventListener('playing',()=>{clearWait();recovery.hidden=true;});
 video.addEventListener('pause',clearWait);
 select.addEventListener('change',()=>controller.quality(Number(select.value)));
 retry.addEventListener('click',()=>{recovery.hidden=true;select.disabled=false;controller.retry();offerRecovery();});
 fallbackButton.addEventListener('click',()=>{recovery.hidden=true;select.disabled=true;controller.compatibility();offerRecovery();});
 video._release=()=>{disposed=true;clearWait();controller.destroy();};
 controller.start();offerRecovery();document.querySelector('dialog').scrollTop=0;
}
export function releaseMedia(root,preserveWarmup=false){if(!preserveWarmup)clearFirstSegment();root.querySelectorAll('video').forEach(v=>{v._release?.();v.pause();v.removeAttribute('src');v.load();});}

