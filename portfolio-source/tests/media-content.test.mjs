import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {games,gameMedia,films,filmCards,demos} from '../src/portfolio.js';
import {CARD_SPECS} from '../src/space-path.js';
import catalog from '../src/stream-catalog.json' with {type:'json'};
import startup from '../src/stream-startup.json' with {type:'json'};

test('all portfolio entry points include six games and the replaced film collections',()=>{
 const html=fs.readFileSync(new URL('../exhibition.html',import.meta.url),'utf8');
 const home=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
 assert.equal(Object.keys(games).length,6);
 assert.equal(Object.values(films).filter(f=>f.group==='ae').length,6);
 assert.equal(Object.values(films).filter(f=>f.group==='aigc').length,4);
 assert.equal(films['red-bean'].group,'aigc');
 assert.equal(films['echo-factory'].group,'ae');
 for(const group of ['ae','aigc'])assert.ok(html.includes(filmCards(group)),group+' cards diverged');
 for(const id of ['red-bean','echo-factory'])assert.ok(home.includes('data-film="'+id+'"'));
 for(const [id,g] of Object.entries(games)){
  assert.ok(html.includes(`data-detail="${id}"`),id+' missing static entry');
  assert.ok(html.includes(g.title)&&html.includes(g.subtitle));
  assert.ok(home.includes(`data-play="${id}"`),id+' missing recruitment-page playback');
  assert.equal(CARD_SPECS.find(c=>c.id===id)?.titleZh,g.subtitle);
 }
 for(const id of Object.keys(films))assert.ok(html.includes(`data-film="${id}"`));
 assert.match(home,/\.\/exhibition\.html\?collection=films#works/);
 assert.match(home,/\.\/exhibition\.html\?collection=lab#works/);
 assert.doesNotMatch(html,/ARPG 处于计划阶段|尚未开始/);
});

test('the internship recording is available directly on both pages without autoplay',()=>{
 for(const name of ['index','exhibition']){
  const html=fs.readFileSync(new URL('../'+name+'.html',import.meta.url),'utf8');
  assert.equal(html.split('data-play="boe"').length,2);
  assert.ok(html.includes(demos.boe.imageBase+'-960.webp'));
  assert.doesNotMatch(html,/待确认公开范围|<video\b/);
 }
 assert.deepEqual(catalog.boe.levels.map(l=>[l.width,l.height]),[[426,240],[640,360],[1280,720]]);
 assert.equal(catalog.boe.path,'media/stream-v4-boe/boe/master.m3u8');
});

test('all films, demos and games have matching playable manifests, duration and init metadata',()=>{
 for(const id of [...Object.keys(films),...Object.keys(games),...Object.keys(demos)]){
  const item=catalog[id];assert.ok(item?.fallback,id+' missing compatibility video');
  assert.match(item.path,demos[id]?/stream-v4-boe/:films[id]?/stream-v4-films/:/stream-v3-20261106/);
  if(films[id]){
   assert.deepEqual(item.levels.map(l=>l.height),[240,360,720,1080]);
   assert.equal(item.levels.at(-1).fps,60);
   for(const l of item.levels)assert.ok(Math.abs(l.width/l.height-(id==='echo-factory'?4/3:16/9))<.005);
  }
  const master=startup[item.path]?.data;assert.ok(master?.includes('#EXTM3U'));
  const declared=(demos[id]||films[id]||gameMedia[id]).duration.split(':').map(Number);
  for(const level of item.levels){
   assert.ok(Math.abs(level.seconds-declared[0]*60-declared[1])<1,id+' wrong duration');
   assert.ok(master.includes(level.playlist||level.level+'/index.m3u8'));
   const prefix=new URL(level.playlist||level.level+'/index.m3u8',new URL(item.path,'https://media.test/')).pathname.slice(1).replace('index.m3u8','');
   const playlist=startup[prefix+'index.m3u8']?.data;
   assert.ok(playlist?.includes('#EXT-X-ENDLIST'),id+' incomplete playlist');
   assert.equal((playlist.match(/#EXTINF/g)||[]).length,level.parts);
   assert.ok(startup[prefix+'init.mp4']?.binary);
  }
  assert.ok(item.levels.some(l=>l.level==='saving'&&l.peak<260000),id+' missing weak-network rendition');
  assert.ok(item.levels.some(l=>l.level==='mobile'&&l.peak<520000),id+' mobile peak exceeds connection budget');
  assert.ok(item.levels.every((l,i)=>i===0||l.peak>=item.levels[i-1].peak),id+' UI indexes must match HLS bitrate order');
 }
});
