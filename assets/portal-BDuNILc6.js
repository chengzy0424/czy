import{$ as Z,a1 as $,J as K,V as k,G as N,B as X,a as D,Z as Q,d as ee,f as te,F as ne,a4 as ae,A as j,a5 as ie,Y as O,u as oe}from"./three-BfMBvpJj.js";import{c as re}from"./signature-BPpkvlPk.js";import{a as se,d as I}from"./weave-math-cj8uLGBi.js";const J=Math.PI*2;function le(i){return new oe({uniforms:i,transparent:!0,depthWrite:!1,blending:j,vertexShader:`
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
      }`,fragmentShader:`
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
      }`})}function ce(i,r){const e=se(392),d=new Float32Array(r*3),p=new Float32Array(r*3),o=new X;for(let t=0;t<r;t++){const a=t%4===0?e()*J:e()*.84+(t%2?.05:3.17)+(e()-.5)*.96,m=t%3,n=(e()+e()+e()-1.5)*(.077+Math.pow(e(),2)*.92),c=1.14+.088*m+.12*Math.sin(a*3+m*1.2)+n,f=.37*Math.sin(a*2+m)+1.15*n;d.set([Math.cos(a)*c,Math.sin(a)*c,f],t*3),p.set([e(),e(),e()],t*3)}return o.setAttribute("position",new D(d,3)),o.setAttribute("aSeed",new D(p,3)),new Q(o,le(i))}function de(){const i=[],r=[],e=[];for(let o=0;o<4;o++){const t=new ee;for(let a=0;a<=360;a++){a&&e.push(i.length-1,i.length);const m=a/360,n=m*J*.91+(o<2?-.61:2.54),c=1.2+.12*Math.cos(n*2+.47)+.027*o+.04*Math.sin(n*3+o);i.push(new te(c*Math.cos(n),c*Math.sin(n),.47*Math.sin(n*2.1+o*.7)));const f=Math.pow(Math.sin(m*Math.PI),1.2)*(.17+.59*Math.pow(Math.cos(n+o*.62),8));t.setRGB(o<2?.42:.91,o<2?.95:.34,.95).multiplyScalar(f),r.push(t.r,t.g,t.b)}}const d=new X().setFromPoints(i);d.setIndex(e),d.setAttribute("color",new ne(r,3));const p=new ae({vertexColors:!0,transparent:!0,opacity:.63,depthWrite:!1,blending:j});return new ie(d,p)}function he(i){const r=i.querySelector("canvas"),e=i.clientWidth<520||navigator.hardwareConcurrency<=4||navigator.deviceMemory<=4,d=new Z({canvas:r,alpha:!0,antialias:!0,powerPreference:"low-power"}),p=new $,o=new K(35,1,.1,16);o.position.z=6;const t=matchMedia("(prefers-reduced-motion: reduce)"),a=document.getElementById("portal-motion"),m=document.getElementById("video-dialog"),n={uTime:{value:0},uHover:{value:0},uScale:{value:1},uPointer:{value:new k}},c=new N;p.add(c);const{glass:f,mark:z}=re(e?224:352,e?48:72,n.uTime,n.uHover),F=ce(n,e?3400:7200),q=de();c.add(f,F,q),p.add(z);let v=0,G=!1,g=!1,L=!1,M=!1,P=!0,y=0,h=0,b=0,C=0,S=0,E=0,B=0,W=0,A=0,x=!1;const Y=new k;function H(){return G&&!document.hidden&&!m.open&&!L&&(P||!g&&!t.matches)}function R(s){if(v=0,!H())return;if(y&&s-y<(b&&!x?15:32)){v=requestAnimationFrame(R);return}const l=y?s-y:0,u=Math.min(.05,l/1e3);!x&&l&&(A=l>49?A+1:Math.max(0,A-1),A>=12&&(x=!0,F.geometry.setDrawRange(0,e?2100:3900),T())),y=s,!g&&!t.matches&&(h+=u,C=I(C,E,u,5),S=I(S,B,u,5),n.uHover.value=I(n.uHover.value,b,u,4),n.uPointer.value.lerp(Y,1-Math.exp(-u*12))),n.uTime.value=h;const _=W;c.rotation.set(.22+Math.sin(h*.37)*.096+S*.23+_*.42,-.56+Math.sin(h*.26)*.16+C*.27-_*.54,-.52+Math.sin(h*.31)*.13),c.position.y=Math.sin(h*.55)*.027,f.rotation.z=h*.074+n.uHover.value*.24,z.rotation.set(c.rotation.x*.55,c.rotation.y*.65,-.026+S*.07),z.position.y=c.position.y,F.rotation.z=.77,q.rotation.z=-.18+h*.09,d.render(p,o),P=!1,!M&&!d.getContext().isContextLost()&&(M=!0,i.classList.add("portal-ready"),a.hidden=t.matches),!v&&H()&&(v=requestAnimationFrame(R))}function w(){!v&&H()&&(y=0,v=requestAnimationFrame(R))}function T(){const l=Math.min(x?650:e?900:1260,Math.round(r.clientWidth*Math.min(x?1:2,devicePixelRatio)));!l||M&&r.width===l||(d.setSize(l,l,!1),n.uScale.value=l/740,P=!0,w())}function U(s){if(s.pointerType==="touch"||t.matches)return;const l=i.getBoundingClientRect(),u=r.getBoundingClientRect();Y.set((s.clientX-u.left)*2/u.width-1,1-(s.clientY-u.top)*2/u.height),E=O.clamp((s.clientX-l.left)/l.width*2-1,-1,1),B=O.clamp((s.clientY-l.top)/l.height*2-1,-1,1)}function V(){W=Math.min(1,Math.max(0,scrollY/innerHeight))}new IntersectionObserver(([s])=>{G=s.isIntersecting,w()}).observe(r),new ResizeObserver(T).observe(r),i.addEventListener("pointerenter",s=>{s.pointerType!=="touch"&&(b=1)}),i.addEventListener("pointerleave",()=>{b=E=B=0}),i.addEventListener("pointermove",U),window.addEventListener("scroll",V,{passive:!0}),document.addEventListener("visibilitychange",w),t.addEventListener("change",()=>{a.hidden=!M||t.matches,w()}),a.addEventListener("click",()=>{g=!g,a.classList.toggle("is-paused",g),a.title=g?"继续圆环动效":"暂停圆环动效",a.setAttribute("aria-label",a.title),w()}),m.addEventListener("close",w),r.addEventListener("webglcontextlost",()=>{cancelAnimationFrame(v),v=0,L=!0,M=!1,a.hidden=!0,i.classList.remove("portal-ready")}),r.addEventListener("webglcontextrestored",()=>{L=!1,T()}),V(),T()}export{he as mountPortal};
