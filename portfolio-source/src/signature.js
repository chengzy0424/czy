import * as T from 'three';

const turn = Math.PI * 2;

// A polished loop with a gently twisted, rounded optical cross-section.
function lensGeometry(segments, sides) {
  const geometry = new T.TorusGeometry(1, .2, sides, segments);
  const positions = geometry.attributes.position;
  const rounded = x => Math.sign(x) * Math.pow(Math.abs(x), .72);
  for (let i = 0; i < positions.count; i++) {
    const angle = turn * (i % (segments + 1)) / segments;
    const section = turn * Math.floor(i / (segments + 1)) / sides;
    const twist = angle + .16 * Math.sin(3 * angle + .3) + .15;
    const width = .204 + .033 * Math.sin(3 * angle + 1.1);
    const x = width * rounded(Math.cos(section));
    const y = .121 * rounded(Math.sin(section));
    const radius = 1 + x * Math.cos(twist) - y * Math.sin(twist) + .009 * Math.cos(3 * angle);
    const depth = x * Math.sin(twist) + y * Math.cos(twist) - .031 * Math.sin(2 * angle - .3);
    positions.setXYZ(i, radius * Math.cos(angle), radius * Math.sin(angle), depth);
  }
  geometry.computeVertexNormals();
  // The torus UVs duplicate both seams. Share the lighting normal at each join.
  const normals = geometry.attributes.normal;
  const normal = new T.Vector3();
  const other = new T.Vector3();
  function join(a, b) {
    normal.fromBufferAttribute(normals, a).add(other.fromBufferAttribute(normals, b)).normalize();
    normals.setXYZ(a, normal.x, normal.y, normal.z);
    normals.setXYZ(b, normal.x, normal.y, normal.z);
  }
  for (let row = 0; row <= sides; row++) join(row * (segments + 1), row * (segments + 1) + segments);
  for (let col = 0; col <= segments; col++) join(col, sides * (segments + 1) + col);
  return geometry;
}

const glassVertex = `
  varying vec3 vNormal, vView, vLocal;
  varying vec2 vUv;
  void main() {
    vNormal = normalMatrix * normal;
    vLocal = position;
    vUv = uv;
    vec4 p = modelViewMatrix * vec4(position, 1.);
    vView = -p.xyz;
    gl_Position = projectionMatrix * p;
  }`;

// Broad softboxes and fine spectral lines give the moving bevels distinct
// highlights without a texture fetch, HDR pass or screen-space refraction.
const glassFragment = `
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
  }`;

function monogram(material) {
  const mark = new T.Group();
  // Extrude the same three strokes used by the site's ZY signature.
  function stroke(points) {
    const shape = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)));
    const geometry = new T.ExtrudeGeometry(shape, {
      depth: .065, bevelEnabled: true, bevelSegments: 5, steps: 1, bevelSize: .012, bevelThickness: .013
    });
    const part = new T.Mesh(geometry, material);
    part.position.z = -.035;
    mark.add(part);
  }
  stroke([[-.45,.42],[.47,.42],[.47,.374],[-.286,-.344],[.45,-.344],[.45,-.42],[-.47,-.42],[-.47,-.37],[.285,.344],[-.45,.344]]);
  stroke([[-.045,.31],[.052,.31],[.47,-.128],[.47,-.227]]);
  stroke([[.045,-.31],[-.052,-.31],[-.47,.128],[-.47,.227]]);
  return mark;
}

export function createSignature(segments, sides, time, hover) {
  const makeMaterial = metal => new T.ShaderMaterial({
    vertexShader: glassVertex,
    fragmentShader: glassFragment,
    uniforms: {uTime: time, uHover: hover, uMetal: {value: metal}}
  });
  const glass = new T.Mesh(lensGeometry(segments, sides), makeMaterial(0));
  const mark = monogram(makeMaterial(1));
  mark.scale.setScalar(.74);
  return {glass, mark};
}
