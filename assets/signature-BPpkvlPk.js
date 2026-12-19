import{h as x,T as M,f as d,u as y,G as b,x as z,V,y as L}from"./three-BfMBvpJj.js";const w=Math.PI*2;function S(t,r){const i=new M(1,.2,r,t),n=i.attributes.position,s=e=>Math.sign(e)*Math.pow(Math.abs(e),.72);for(let e=0;e<n.count;e++){const a=w*(e%(t+1))/t,p=w*Math.floor(e/(t+1))/r,h=a+.16*Math.sin(3*a+.3)+.15,f=(.204+.033*Math.sin(3*a+1.1))*s(Math.cos(p)),m=.121*s(Math.sin(p)),u=1+f*Math.cos(h)-m*Math.sin(h)+.009*Math.cos(3*a),g=f*Math.sin(h)+m*Math.cos(h)-.031*Math.sin(2*a-.3);n.setXYZ(e,u*Math.cos(a),u*Math.sin(a),g)}i.computeVertexNormals();const c=i.attributes.normal,o=new d,l=new d;function v(e,a){o.fromBufferAttribute(c,e).add(l.fromBufferAttribute(c,a)).normalize(),c.setXYZ(e,o.x,o.y,o.z),c.setXYZ(a,o.x,o.y,o.z)}for(let e=0;e<=r;e++)v(e*(t+1),e*(t+1)+t);for(let e=0;e<=t;e++)v(e,r*(t+1)+e);return i}const T=`
  varying vec3 vNormal, vView, vLocal;
  varying vec2 vUv;
  void main() {
    vNormal = normalMatrix * normal;
    vLocal = position;
    vUv = uv;
    vec4 p = modelViewMatrix * vec4(position, 1.);
    vView = -p.xyz;
    gl_Position = projectionMatrix * p;
  }`,k=`
  varying vec3 vNormal, vView, vLocal;
  varying vec2 vUv;
  uniform float uTime, uHover, uMetal;
  uniform mat3 normalMatrix;

  float strip(float x, float width, float softness) {
    return 1. - smoothstep(width, width + softness, abs(x));
  }
  vec3 spectrum(float t) {
    return mix(vec3(.27,.89,1.),vec3(1.,.28,.65),.5+.5*sin(t));
  }
  vec3 studio(vec3 d) {
    float a = d.y + .39*d.x - .14*d.z;
    float b = d.x - .29*d.y + .22*d.z;
    float c = d.z - .25*d.y + .17*d.x;
    vec3 light = vec3(.002, .004, .008);
    light += vec3(.42, .71, .89) * strip(a-.53, .035, .175) * (.16+.84*smoothstep(-.65,.65,d.z));
    light += vec3(2.36, 2.7, 2.8) * strip(a-.66, .008, .022);
    light += vec3(.14, .67, .66) * strip(b+.85, .01, .148);
    light += vec3(1.22, 2.1, 2.36) * strip(b+.76, .006, .013);
    light += vec3(.16, .15, .45) * strip(b-.67, .045, .19);
    light += vec3(1., .92, 1.2) * strip(b-.62, .007, .041);
    light += vec3(.74, .045, .31) * strip(a+.76, .018, .14) * (.55+.45*d.x);
    light += vec3(1.6, .58, .37) * strip(a+.74, .004, .02);
    light += vec3(.065, .10, .20) * strip(c-.55, .005, .10);
    light += vec3(.45, .62, .74) * strip(c+.06, .003, .02);
    return light;
  }
  void main() {
    vec3 n = normalize(vNormal);
    vec3 v = normalize(vView);
    float face = clamp(dot(n, v), 0., 1.);
    float rim = pow(1.-face, 3.);
    float phase = 6.2831853 * vUv.x;
    float section = 6.2831853 * vUv.y;
    vec3 r = reflect(-v, n);
    vec3 light = studio(r);
    vec3 refraction = refract(-v, n, .675);
    float path = section + .42*sin(phase*3.) + vLocal.z*1.8;
    vec3 inside = normalize(vec3(vLocal.xy, .001) * cos(path) + vec3(0., 0., sin(path)));
    inside = normalize(normalMatrix * inside);
    vec3 bounce = reflect(refraction, inside);
    vec3 caustic = studio(bounce);
    vec3 tint = spectrum(2.35 + 2.2*sin(phase*2.-.2) + 3.*pow(1.-face,2.) + .12*sin(uTime*.5));
    float fine = 1.-smoothstep(.0,.18,abs(sin(section * 13. + .14*sin(phase*8.))));
    float edge = strip(abs(cos(section*2.))-.89,.007,.03);
    vec3 color = light * (.22 + 1.25*rim + .27*face) * (.72 + .55*tint);
    color += caustic * (.06 + .16*face) * tint;
    color += (.012 + .09*rim + edge * .055 + fine * .017) * (.2+tint);
    color += rim * vec3(.25, .38, .45);
    color += pow(max(dot(r, normalize(vec3(-.48,.62,.6))),0.),82.) * vec3(2.,2.3,2.5);
    color += vec3(.06,.17,.18) * (uHover*rim);
    if (uMetal > .5) {
      float sheen = vLocal.y*.93 - vLocal.x*.46 + r.x*.34 + .06;
      vec3 silver = mix(vec3(.023,.042,.06),vec3(.59,.78,.88),smoothstep(.06,.49,abs(sheen)));
      silver += strip(sheen+.07,.006,.105)*vec3(.12,.32,.36);
      silver += strip(sheen-.26,.01,.045)*vec3(.34,.39,.42);
      silver += strip(sheen+.29,.0,.11)*vec3(.41,.11,.21);
      color = (.18+.74*face)*silver + (.45+rim)*light;
      color += vec3(.33,.56,.73)*pow(1.-face,2.);
      float sweep=vLocal.x+.46*vLocal.y-.93*sin(uTime*.57+uHover*.85);
      color += vec3(.63,.9,1.)*(.09+strip(sweep,.012,.16)*(.25+.25*uHover))*face;
    }
    gl_FragColor = vec4(pow(1.-exp(-color*1.34), vec3(.72)), 1.);
  }`;function G(t){const r=new b;function i(n){const s=new z(n.map(([l,v])=>new V(l,v))),c=new L(s,{depth:.065,bevelEnabled:!0,bevelSegments:5,steps:1,bevelSize:.012,bevelThickness:.013}),o=new x(c,t);o.position.z=-.035,r.add(o)}return i([[-.45,.42],[.47,.42],[.47,.374],[-.286,-.344],[.45,-.344],[.45,-.42],[-.47,-.42],[-.47,-.37],[.285,.344],[-.45,.344]]),i([[-.045,.31],[.052,.31],[.47,-.128],[.47,-.227]]),i([[.045,-.31],[-.052,-.31],[-.47,.128],[-.47,.227]]),r}function U(t,r,i,n){const s=l=>new y({vertexShader:T,fragmentShader:k,uniforms:{uTime:i,uHover:n,uMetal:{value:l}}}),c=new x(S(t,r),s(0)),o=G(s(1));return o.scale.setScalar(.74),{glass:c,mark:o}}export{U as c};
