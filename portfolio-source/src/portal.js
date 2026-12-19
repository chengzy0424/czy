import * as T from 'three';
import {createSignature} from './signature.js';
import {damp, seededRandom} from './weave-math.js';

const turn = Math.PI * 2;

function orbitMaterial(uniforms) {
  return new T.ShaderMaterial({
    uniforms, transparent:true, depthWrite:false, blending:T.AdditiveBlending,
    vertexShader:`
      attribute vec3 aSeed;
      varying vec3 vTint;
      varying float vAlpha, vFlare;
      uniform float uTime, uHover, uScale;
      uniform vec2 uPointer;
      void main() {
        float seed=aSeed.x;
        float speed=.045 + .065*aSeed.y;
        float angle=uTime*speed + 1.7*uHover*speed;
        vec3 p=position;
        p.xy=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*p.xy;
        p.z+=sin(uTime*.31 + seed*25.)*.056;
        vec4 mv=modelViewMatrix*vec4(p,1.);
        // A wave travels through the two dense arcs. Only the nearby dust
        // responds to the pointer, leaving the centre of the signature clear.
        vec2 delta=mv.xy-uPointer*(-mv.z*.3153);
        float nearCursor=exp(-dot(delta,delta)*5.3)*uHover;
        mv.xy+=nearCursor*(delta*.7+vec2(-delta.y,delta.x)*.55);
        float phase=dot(normalize(p.xy),vec2(cos(uTime*.62),sin(uTime*.62)));
        float pulse=pow(abs(phase),22.);
        float energy=pulse+.88*nearCursor;
        float size=.62+pow(aSeed.z,7.)*4.8;
        float glint=pow(max(0.,sin(uTime*.83+seed*300.)),12.);
        vTint=mix(vec3(.25,.86,1.),vec3(1.,.51,.75),smoothstep(-1.,.95,p.x));
        vTint=mix(vTint,vec3(1.,.76,.5),step(.93,seed));
        vTint=mix(vTint,vec3(.93,1.,1.),min(.9,energy*.46));
        vFlare=smoothstep(.95,1.,aSeed.z)*min(1.,glint+energy);
        vAlpha=(.17+.64*aSeed.y+.5*glint+.37*energy)*(.84+.16*uHover);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp((size+glint+energy+vFlare*17.)*uScale*6./-mv.z,1.,35.);
      }`,
    fragmentShader:`
      varying vec3 vTint;
      varying float vAlpha, vFlare;
      void main() {
        vec2 p=abs(gl_PointCoord-.5);
        float r=length(p);
        float opacity=1.-smoothstep(.025,.5,r);
        if(vFlare>.01){
          float ray=1.-smoothstep(0.,.045,min(p.x,p.y));
          float light=(.25+ray)*opacity*opacity+1.-smoothstep(.02,.14,r);
          opacity=mix(opacity,light,sqrt(vFlare));
        }
        gl_FragColor=vec4(vTint, vAlpha*opacity);
      }`
  });
}

function orbitDust(uniforms, count) {
  const random = seededRandom(392);
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count * 3);
  const geometry = new T.BufferGeometry();
  for (let i = 0; i < count; i++) {
    const a = i % 4 === 0 ? random()*turn : random()*.84+(i%2 ? .05 : 3.17) + (random()-.5)*.96;
    const band = i % 3;
    const scatter = (random() + random() + random() - 1.5) * (.077 + Math.pow(random(), 2)*.92);
    const r = 1.14 + .088 * band + .12 * Math.sin(a*3 + band*1.2) + scatter;
    const depth = .37 * Math.sin(a*2+band) + 1.15 * scatter;
    positions.set([Math.cos(a)*r, Math.sin(a)*r, depth], i*3);
    seeds.set([random(),random(),random()], i*3);
  }
  geometry.setAttribute('position',new T.BufferAttribute(positions,3));
  geometry.setAttribute('aSeed',new T.BufferAttribute(seeds,3));
  return new T.Points(geometry, orbitMaterial(uniforms));
}

function filaments() {
  const points = [], colors = [], indices = [];
  for (let i = 0; i < 4; i++) {
    const tint = new T.Color();
    for (let step = 0; step <= 360; step++) {
      if(step)indices.push(points.length-1,points.length);
      const t = step / 360;
      const a = t * turn * .91 + (i < 2 ? -.61 : 2.54);
      const radius = 1.2 + .12 * Math.cos(a*2+.47) + .027*i + .04*Math.sin(a*3+i);
      points.push(new T.Vector3(radius*Math.cos(a), radius*Math.sin(a), .47*Math.sin(a*2.1+i*.7)));
      const brightness = Math.pow(Math.sin(t * Math.PI), 1.2) * (.17 + .59*Math.pow(Math.cos(a+i*.62), 8));
      tint.setRGB(i < 2 ? .42 : .91, i < 2 ? .95 : .34, .95).multiplyScalar(brightness);
      colors.push(tint.r, tint.g, tint.b);
    }
  }
  const geometry = new T.BufferGeometry().setFromPoints(points);
  geometry.setIndex(indices);
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  const material = new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.63,depthWrite:false,blending:T.AdditiveBlending});
  return new T.LineSegments(geometry, material);
}

export function mountPortal(host) {
  const canvas = host.querySelector('canvas');
  const compact = host.clientWidth < 520 || navigator.hardwareConcurrency <= 4 || navigator.deviceMemory <= 4;
  const renderer = new T.WebGLRenderer({canvas, alpha:true, antialias:true, powerPreference:'low-power'});
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(35, 1, .1, 16);
  camera.position.z = 6;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const toggle = document.getElementById('portal-motion');
  const dialog = document.getElementById('video-dialog');
  const uniforms = {uTime:{value:0},uHover:{value:0},uScale:{value:1},uPointer:{value:new T.Vector2()}};
  const ring = new T.Group();
  scene.add(ring);
  const {glass, mark} = createSignature(compact ? 224 : 352, compact ? 48 : 72, uniforms.uTime, uniforms.uHover);
  const dust = orbitDust(uniforms, compact ? 3400 : 7200);
  const strands = filaments();
  ring.add(glass, dust, strands);
  scene.add(mark);

  let raf = 0;
  let visible = false;
  let paused = false;
  let lost = false;
  let ready = false;
  let needsDraw = true;
  let last = 0;
  let time = 0;
  let hover = 0;
  let x = 0, y = 0;
  let targetX = 0, targetY = 0;
  let scroll = 0;
  let slowFrames = 0, economy = false;
  const pointer = new T.Vector2();

  function canRender() {
    return visible && !document.hidden && !dialog.open && !lost &&
      (needsDraw || (!paused && !motion.matches));
  }
  function render(now) {
    raf = 0;
    if (!canRender()) return;
    if (last && now-last < (hover && !economy ? 15 : 32)) {
      raf = requestAnimationFrame(render);
      return;
    }
    const elapsed = last ? now-last : 0;
    const dt = Math.min(.05, elapsed/1000);
    if (!economy && elapsed) {
      slowFrames = elapsed>49 ? slowFrames+1 : Math.max(0,slowFrames-1);
      if (slowFrames>=12) {
        economy = true;
        dust.geometry.setDrawRange(0, compact ? 2100 : 3900);
        resize();
      }
    }
    last = now;
    if (!paused && !motion.matches) {
      time += dt;
      x = damp(x, targetX, dt, 5);
      y = damp(y, targetY, dt, 5);
      uniforms.uHover.value = damp(uniforms.uHover.value, hover, dt, 4);
      uniforms.uPointer.value.lerp(pointer,1-Math.exp(-dt*12));
    }
    uniforms.uTime.value = time;
    const travel = scroll;
    ring.rotation.set(.22 + Math.sin(time*.37)*.096 + y*.23 + travel*.42,
      -.56 + Math.sin(time*.26)*.16 + x*.27 - travel*.54, -.52 + Math.sin(time*.31)*.13);
    ring.position.y = Math.sin(time*.55)*.027;
    glass.rotation.z = time*.074 + uniforms.uHover.value*.24;
    mark.rotation.set(ring.rotation.x*.55, ring.rotation.y*.65, -.026 + y*.07);
    mark.position.y = ring.position.y;
    dust.rotation.z = .77;
    strands.rotation.z = -.18 + time*.09;
    renderer.render(scene, camera);
    needsDraw = false;
    if (!ready && !renderer.getContext().isContextLost()) {
      ready = true;
      host.classList.add('portal-ready');
      toggle.hidden = motion.matches;
    }
    if (!raf && canRender()) raf = requestAnimationFrame(render);
  }
  function wake() {
    if (!raf && canRender()) {
      last = 0;
      raf = requestAnimationFrame(render);
    }
  }
  function resize() {
    const limit = economy ? 650 : compact ? 900 : 1260;
    const size = Math.min(limit, Math.round(canvas.clientWidth * Math.min(economy?1:2, devicePixelRatio)));
    if (!size || (ready && canvas.width === size)) return;
    renderer.setSize(size, size, false);
    uniforms.uScale.value = size/740;
    needsDraw = true;
    wake();
  }
  function move(event) {
    if (event.pointerType === 'touch' || motion.matches) return;
    const bounds = host.getBoundingClientRect();
    const art = canvas.getBoundingClientRect();
    pointer.set((event.clientX-art.left)*2/art.width-1,1-(event.clientY-art.top)*2/art.height);
    targetX = T.MathUtils.clamp((event.clientX-bounds.left)/bounds.width*2-1, -1, 1);
    targetY = T.MathUtils.clamp((event.clientY-bounds.top)/bounds.height*2-1, -1, 1);
  }
  function updateScroll() {
    scroll = Math.min(1, Math.max(0, scrollY/innerHeight));
  }
  const viewport = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    wake();
  });
  viewport.observe(canvas);
  new ResizeObserver(resize).observe(canvas);
  host.addEventListener('pointerenter', e => {if (e.pointerType !== 'touch') hover = 1;});
  host.addEventListener('pointerleave', () => {hover = targetX = targetY = 0;});
  host.addEventListener('pointermove', move);
  window.addEventListener('scroll', updateScroll, {passive:true});
  document.addEventListener('visibilitychange', wake);
  motion.addEventListener('change', () => {
    toggle.hidden = !ready || motion.matches;
    wake();
  });
  toggle.addEventListener('click', () => {
    paused = !paused;
    toggle.classList.toggle('is-paused', paused);
    toggle.title = paused ? '继续圆环动效' : '暂停圆环动效';
    toggle.setAttribute('aria-label', toggle.title);
    wake();
  });
  dialog.addEventListener('close', wake);
  canvas.addEventListener('webglcontextlost', () => {
    cancelAnimationFrame(raf);
    raf = 0;
    lost = true;
    ready = false;
    toggle.hidden = true;
    host.classList.remove('portal-ready');
  });
  canvas.addEventListener('webglcontextrestored', () => {
    lost = false;
    resize();
  });
  updateScroll();
  resize();
}
