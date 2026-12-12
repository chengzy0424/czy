import{$ as X,a1 as j,J,G as _,B as k,a as q,Z as U,d as Z,f as $,F as K,a4 as N,A as D,a5 as Q,Y,u as ee}from"./three-BRdamhNV.js";import{c as te}from"./signature-DrrjHp7l.js";import{a as ne,d as F}from"./weave-math-cj8uLGBi.js";const O=Math.PI*2;function ae(s){return new ee({uniforms:s,transparent:!0,depthWrite:!1,blending:D,vertexShader:`
      attribute vec3 aSeed;
      varying vec3 vTint;
      varying float vAlpha;
      uniform float uTime, uHover, uScale;
      void main() {
        float seed=aSeed.x;
        float speed=.045 + .065*aSeed.y;
        float angle=uTime*speed + 1.7*uHover*speed;
        vec3 p=position;
        p.xy=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*p.xy;
        p.z+=sin(uTime*.31 + seed*25.)*.056;
        vec4 mv=modelViewMatrix*vec4(p,1.);
        float size=.44+pow(aSeed.z,7.)*4.3;
        float glint=pow(max(0.,sin(uTime*.83+seed*300.)),12.);
        vTint=mix(vec3(.38,.75,.85),vec3(.84,.63,1.),smoothstep(-1.,.95,p.x));
        vTint=mix(vTint,vec3(1.,.56,.3),step(.89,seed));
        vAlpha=(.11+.67*aSeed.y+.6*glint)*(.81+.19*uHover);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp((size+glint)*uScale*6./-mv.z,1.,12.);
      }`,fragmentShader:`
      varying vec3 vTint;
      varying float vAlpha;
      void main() {
        float distance=length(gl_PointCoord-.5);
        float opacity=1.-smoothstep(.03,.5,distance);
        gl_FragColor=vec4(vTint, vAlpha*opacity);
      }`})}function ie(s,e){const n=ne(392),c=new Float32Array(e*3),l=new Float32Array(e*3),d=new k;for(let o=0;o<e;o++){const a=o%4===0?n()*O:n()*.84+(o%2?.05:3.17)+(n()-.5)*.96,u=o%3,t=(n()+n()+n()-1.5)*(.077+Math.pow(n(),2)*.92),r=1.14+.088*u+.12*Math.sin(a*3+u*1.2)+t,f=.37*Math.sin(a*2+u)+1.15*t;c.set([Math.cos(a)*r,Math.sin(a)*r,f],o*3),l.set([n(),n(),n()],o*3)}return d.setAttribute("position",new q(c,3)),d.setAttribute("aSeed",new q(l,3)),new U(d,ae(s))}function oe(){const s=new _;for(let e=0;e<4;e++){const n=[],c=[],l=new Z;for(let a=0;a<=360;a++){const u=a/360,t=u*O*.91+(e<2?-.61:2.54),r=1.2+.12*Math.cos(t*2+.47)+.027*e+.04*Math.sin(t*3+e);n.push(new $(r*Math.cos(t),r*Math.sin(t),.47*Math.sin(t*2.1+e*.7)));const f=Math.pow(Math.sin(u*Math.PI),1.2)*(.17+.59*Math.pow(Math.cos(t+e*.62),8));l.setRGB(e<2?.42:.91,e<2?.95:.34,.95).multiplyScalar(f),c.push(l.r,l.g,l.b)}const d=new k().setFromPoints(n);d.setAttribute("color",new K(c,3));const o=new N({vertexColors:!0,transparent:!0,opacity:.51,depthWrite:!1,blending:D});s.add(new Q(d,o))}return s}function de(s){const e=s.querySelector("canvas"),n=s.clientWidth<520,c=new X({canvas:e,alpha:!0,antialias:!0,powerPreference:"low-power"}),l=new j,d=new J(35,1,.1,16);d.position.z=6;const o=matchMedia("(prefers-reduced-motion: reduce)"),a=document.getElementById("portal-motion"),u=document.getElementById("video-dialog"),t={uTime:{value:0},uHover:{value:0},uScale:{value:1}},r=new _;l.add(r);const{glass:f,mark:x}=te(n?224:352,n?48:72,t.uTime,t.uHover),H=ie(t,n?3400:7200),C=oe();r.add(f,H,C),l.add(x);let v=0,R=!1,h=!1,S=!1,M=!1,A=!0,g=0,p=0,y=0,L=0,b=0,T=0,z=0,I=0;function E(){return R&&!document.hidden&&!u.open&&!S&&(A||!h&&!o.matches)}function P(i){if(v=0,!E())return;if(g&&i-g<(y?15:32)){v=requestAnimationFrame(P);return}const m=g?Math.min(.05,(i-g)/1e3):0;g=i,!h&&!o.matches&&(p+=m,L=F(L,T,m,5),b=F(b,z,m,5),t.uHover.value=F(t.uHover.value,y,m,4)),t.uTime.value=p;const W=I;r.rotation.set(.22+Math.sin(p*.37)*.096+b*.23+W*.42,-.56+Math.sin(p*.26)*.16+L*.27-W*.54,-.52+Math.sin(p*.31)*.13),r.position.y=Math.sin(p*.55)*.027,f.rotation.z=p*.074+t.uHover.value*.24,x.rotation.set(r.rotation.x*.55,r.rotation.y*.65,-.026+b*.07),x.position.y=r.position.y,H.rotation.z=.77,C.rotation.z=-.18+p*.09,c.render(l,d),A=!1,!M&&!c.getContext().isContextLost()&&(M=!0,s.classList.add("portal-ready"),a.hidden=o.matches),E()&&(v=requestAnimationFrame(P))}function w(){!v&&E()&&(g=0,v=requestAnimationFrame(P))}function B(){const i=Math.min(1260,Math.round(e.clientWidth*Math.min(2,devicePixelRatio)));!i||M&&e.width===i||(c.setSize(i,i,!1),t.uScale.value=i/740,A=!0,w())}function V(i){if(i.pointerType==="touch"||o.matches)return;const m=s.getBoundingClientRect();T=Y.clamp((i.clientX-m.left)/m.width*2-1,-1,1),z=Y.clamp((i.clientY-m.top)/m.height*2-1,-1,1)}function G(){I=Math.min(1,Math.max(0,scrollY/innerHeight))}new IntersectionObserver(([i])=>{R=i.isIntersecting,w()}).observe(e),new ResizeObserver(B).observe(e),s.addEventListener("pointerenter",i=>{i.pointerType!=="touch"&&(y=1)}),s.addEventListener("pointerleave",()=>{y=T=z=0}),s.addEventListener("pointermove",V),window.addEventListener("scroll",G,{passive:!0}),document.addEventListener("visibilitychange",w),o.addEventListener("change",()=>{a.hidden=!M||o.matches,w()}),a.addEventListener("click",()=>{h=!h,a.classList.toggle("is-paused",h),a.title=h?"继续圆环动效":"暂停圆环动效",a.setAttribute("aria-label",a.title),w()}),u.addEventListener("close",w),e.addEventListener("webglcontextlost",()=>{cancelAnimationFrame(v),v=0,S=!0,M=!1,a.hidden=!0,s.classList.remove("portal-ready")}),e.addEventListener("webglcontextrestored",()=>{S=!1,B()}),G(),B()}export{de as mountPortal};
