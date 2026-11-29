// A self-contained WebGL product study. No model downloads or rendering library.
// All parts share one vertex buffer and one draw call; frames run only on demand.
const vertexSource = `
attribute vec3 aPosition;
attribute vec3 aNormal;
attribute vec3 aColor;
attribute vec2 aMaterial;
attribute float aLayer;
uniform mat4 uView;
uniform mat4 uProjection;
uniform float uYaw;
uniform float uOpen;
varying vec3 vPosition;
varying vec3 vLocal;
varying vec3 vNormal;
varying vec3 vColor;
varying vec2 vMaterial;
mat3 turn(float a) {
  float c = cos(a), s = sin(a);
  return mat3(c, 0., -s, 0., 1., 0., s, 0., c);
}
void main() {
  mat3 rotation = turn(uYaw + aLayer * uOpen * .035);
  vec3 p = rotation * aPosition;
  if (aLayer >= 0.) p.y += (aLayer * .57 - .67) * uOpen;
  else p.y -= .67 * uOpen;
  vPosition = p;
  vLocal = aPosition;
  vNormal = rotation * aNormal;
  vColor = aColor;
  vMaterial = aMaterial;
  gl_Position = uProjection * uView * vec4(p, 1.);
}`;

const fragmentSource = `
precision highp float;
varying vec3 vPosition;
varying vec3 vLocal;
varying vec3 vNormal;
varying vec3 vColor;
varying vec2 vMaterial;
uniform vec3 uEye;
uniform vec3 uBackground;
uniform float uOpen;
uniform sampler2D uMark;
float noise(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
void main() {
  vec3 p = vPosition;
  float pattern = vMaterial.y;
  if (pattern < -.5) {
    // Contact and broad penumbra, composited into the actual page colour.
    vec2 q = p.xz / vec2(2.1, 1.7);
    float shadow = exp(-dot(q, q) * 1.5) * .30;
    shadow += exp(-dot(q, q) * 4.) * .16 * (1. - uOpen * .5);
    gl_FragColor = vec4(uBackground * (1. - shadow), 1.);
    return;
  }
  vec3 n = normalize(vNormal);
  float grain = noise(floor(vLocal * 1100.));
  n = normalize(n + (grain - .5) * .018);
  vec3 eye = normalize(uEye - p);
  vec3 key = normalize(vec3(-3., 6., 4.));
  vec3 fill = normalize(vec3(4., 1.5, -3.));
  vec3 color = pow(vColor, vec3(2.2));
  float metal = vMaterial.x;
  if (pattern > 1.5 && pattern < 2.5) {
    float film = pow(1. - max(dot(n, eye), 0.), 1.3);
    vec3 interference = .5 + .5 * cos(vec3(0., 2., 4.) + film * 7. + vLocal.x * 1.3);
    color = mix(color, interference * .45, .22 + film * .42);
    vec2 cells = abs(fract(vLocal.xz * 22.) - .5);
    color *= .88 + .12 * smoothstep(.02, .055, min(cells.x, cells.y));
    if (n.y > .8) {
      vec4 mark = texture2D(uMark, vec2(.5 + vLocal.x / 1.22, .5 + vLocal.z / 1.22));
      color = mix(color, vec3(.8, .88, .92), mark.a * .85);
    }
  }
  if (pattern > 2.5) color *= .97 + .03 * sin(vLocal.y * 1000.);
  float diffuse = .22 + .72 * max(dot(n, key), 0.) + .25 * max(dot(n, fill), 0.);
  vec3 reflection = reflect(-eye, n);
  float strip = pow(max(dot(reflection, normalize(vec3(-.7, 1., .4))), 0.), 22.);
  float rim = pow(max(dot(reflection, normalize(vec3(1., .4, -.8))), 0.), 30.);
  float fresnel = pow(1. - max(dot(n, eye), 0.), 5.);
  vec3 f0 = mix(vec3(.045), color, metal);
  vec3 specular = (f0 + (1. - f0) * fresnel) * (strip * 1.7 + rim * 1.1);
  float softbox = pow(max(dot(n, normalize(key + eye)), 0.), 70.);
  vec3 light = color * diffuse * (1. - metal * .38) + specular + softbox * f0 * .8;
  // Gentle local occlusion keeps small parts grounded without a shadow map.
  float occlusion = 1. - .18 * (1. - uOpen) * (1. - smoothstep(.8, 1.8, length(vLocal.xz))) * (1. - max(n.y, 0.));
  if (pattern > .5 && pattern < 1.5) {
    vec2 q = abs(vLocal.xz) - vec2(.97, .83);
    light *= 1. - .3 * exp(-length(max(q, 0.)) * 7.) * (1. - uOpen * .8);
  }
  light *= occlusion * (.985 + grain * .03);
  light = light / (vec3(1.) + light * .22);
  gl_FragColor = vec4(pow(max(light, 0.), vec3(1. / 2.2)), 1.);
}`;

function shader(gl, type, source) {
  const object = gl.createShader(type);
  gl.shaderSource(object, source);
  gl.compileShader(object);
  if (!gl.getShaderParameter(object, gl.COMPILE_STATUS)) {
    const message = gl.getShaderInfoLog(object);
    gl.deleteShader(object);
    throw new Error(message);
  }
  return object;
}

function createGeometry() {
  const vertices = [];
  const materials = {
    graphite: [[.14, .17, .21], .65, 3], silver: [[.75, .79, .83], .86, 3],
    cobalt: [[.357, .553, .937], .25, 1], gold: [[.99, .73, .22], .78, 0],
    silicon: [[.106, .212, .365], .66, 2], ink: [[.045, .065, .085], .05, 0],
    mint: [[.851, .306, .31], .45, 0], ceramic: [[.86, .85, .79], .18, 0],
    floor: [[0, 0, 0], 0, -1]
  };
  function add(position, normal, material, layer) {
    vertices.push(...position, ...normal, ...material[0], material[1], material[2], layer);
  }
  function box(center, size, radius, materialName, layer, yaw = 0) {
    const half = size.map(v => v / 2), material = materials[materialName];
    const r = Math.min(radius, ...half);
    const values = h => [-h, -h + r * .293, -h + r, h - r, h - r * .293, h];
    const rotate = p => [p[0] * Math.cos(yaw) + p[2] * Math.sin(yaw), p[1], -p[0] * Math.sin(yaw) + p[2] * Math.cos(yaw)];
    for (let axis = 0; axis < 3; axis++) for (const sign of [-1, 1]) {
      const u = (axis + 1) % 3, v = (axis + 2) % 3;
      const us = values(half[u]), vs = values(half[v]);
      function point(i, j) {
        const p = [0, 0, 0]; p[axis] = half[axis] * sign; p[u] = us[i]; p[v] = vs[j];
        const q = p.map((value, k) => Math.max(-half[k] + r, Math.min(half[k] - r, value)));
        const delta = p.map((value, k) => value - q[k]);
        const length = Math.hypot(...delta) || 1;
        const normal = delta.map(value => value / length);
        const position = rotate(q.map((value, k) => value + normal[k] * r)).map((value, k) => value + center[k]);
        return [position, rotate(normal)];
      }
      for (let i = 0; i < us.length - 1; i++) for (let j = 0; j < vs.length - 1; j++) {
        const quad = [point(i, j), point(i + 1, j), point(i + 1, j + 1), point(i, j + 1)];
        for (const index of sign > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) add(...quad[index], material, layer);
      }
    }
  }
  // Precision-machined chassis and fine edge fins.
  box([0, -.72, 0], [3.45, .25, 2.86], .075, 'graphite', 0);
  box([0, -.86, 0], [3.12, .08, 2.55], .025, 'ink', 0);
  for (let i = 0; i < 25; i++) {
    const x = -1.48 + i * .123;
    for (const sign of [-1, 1]) box([x, -.695, sign * 1.435], [.055, .12, .035], .009, 'silver', 0);
  }
  // Cobalt circuit board, with real raised traces and surface-mounted components.
  box([0, -.46, 0], [3.16, .11, 2.56], .035, 'cobalt', 1);
  box([0, -.525, 0], [3.02, .02, 2.42], .008, 'gold', 1);
  for (const sign of [-1, 1]) for (let i = 0; i < 12; i++) {
    const t = -.99 + i * .18;
    box([sign * 1.47, -.397, t], [.13, .012, .075], .008, 'gold', 1);
    box([t * 1.2, -.397, sign * 1.17], [.075, .012, .13], .008, 'gold', 1);
    if (i % 2 === 0) {
      box([sign * 1.13, -.39, t * .9], [.42, .008, .013], .003, 'gold', 1);
      box([t, -.39, sign * .94], [.013, .008, .30], .003, 'gold', 1);
    }
  }
  for (const x of [-1.24, 1.24]) for (const z of [-.8, -.4, 0, .4, .8]) {
    box([x, -.355, z], [.14, .09, .19], .016, 'ink', 1);
    for (const sign of [-1, 1]) box([x, -.355, z + sign * .1], [.12, .065, .025], .004, 'silver', 1);
  }
  // Ceramic package, gold land grid, and interference-coated silicon.
  box([0, -.26, 0], [2.12, .15, 1.83], .055, 'ceramic', 2);
  box([0, -.17, 0], [1.53, .045, 1.45], .025, 'gold', 2);
  box([0, -.10, 0], [1.33, .12, 1.25], .025, 'ink', 2);
  box([0, -.027, 0], [1.20, .032, 1.12], .012, 'silicon', 2);
  for (let i = 0; i < 16; i++) for (const sign of [-1, 1]) {
    const t = -.85 + i * .113;
    box([t, -.32, sign * .94], [.05, .045, .13], .007, 'gold', 2);
    box([sign * 1.07, -.32, t * .88], [.12, .045, .05], .007, 'gold', 2);
  }
  // Open protective frame: the die remains visible when the assembly closes.
  for (const sign of [-1, 1]) {
    box([sign * 1.12, .05, 0], [.22, .16, 2.04], .04, 'silver', 3);
    box([0, .05, sign * .94], [2.06, .16, .16], .035, 'silver', 3);
    box([sign * 1.12, .137, 0], [.085, .015, .92], .006, 'mint', 3);
    for (const z of [-.79, .79]) {
      box([sign * 1.12, .15, z], [.14, .04, .14], .036, 'graphite', 3);
      box([sign * 1.12, .173, z], [.085, .008, .017], .003, 'silver', 3, .6);
    }
  }
  // A page-coloured ground plane with an analytic soft contact shadow.
  const floor = materials.floor;
  for (const p of [[-100,-.92,-100],[-100,-.92,100],[100,-.92,100],[-100,-.92,-100],[100,-.92,100],[100,-.92,-100]]) add(p,[0,1,0],floor,-1);
  return new Float32Array(vertices);
}

function camera(eye, target) {
  const normalize = a => { const d = Math.hypot(...a); return a.map(v => v / d); };
  const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
  const z = normalize(eye.map((v,i) => v-target[i])), x = normalize(cross([0,1,0],z)), y = cross(z,x);
  const dot = a => -a.reduce((sum,v,i) => sum+v*eye[i],0);
  return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,dot(x),dot(y),dot(z),1]);
}

function createRenderer(canvas) {
  const gl = canvas.getContext('webgl', {alpha: false, antialias: true, powerPreference: 'low-power'});
  if (!gl) return null;
  const program = gl.createProgram();
  const shaders = [shader(gl, gl.VERTEX_SHADER, vertexSource), shader(gl, gl.FRAGMENT_SHADER, fragmentSource)];
  shaders.forEach(s => gl.attachShader(program,s)); gl.linkProgram(program);
  shaders.forEach(s => gl.deleteShader(s));
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const geometry = createGeometry(), buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, geometry, gl.STATIC_DRAW);
  let offset = 0;
  for (const [name, size] of [['aPosition',3],['aNormal',3],['aColor',3],['aMaterial',2],['aLayer',1]]) {
    const location = gl.getAttribLocation(program,name);
    gl.enableVertexAttribArray(location); gl.vertexAttribPointer(location,size,gl.FLOAT,false,48,offset*4); offset+=size;
  }
  const uniforms = Object.fromEntries(['uView','uProjection','uYaw','uOpen','uEye','uBackground','uMark'].map(name=>[name,gl.getUniformLocation(program,name)]));
  const mark = document.createElement('canvas'); mark.width=512; mark.height=512;
  const ctx = mark.getContext('2d');
  ctx.fillStyle='#fff';ctx.textAlign='center';ctx.font='bold 190px Arial';ctx.fillText('M',256,285);
  ctx.font='22px Arial';ctx.fillText('LOCAL / FIRST',256,365);
  const texture = gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,mark);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.generateMipmap(gl.TEXTURE_2D);
  gl.uniform1i(uniforms.uMark,0);gl.enable(gl.DEPTH_TEST);
  return {
    draw(open,yaw,progress) {
      const bounds=canvas.getBoundingClientRect();
      // Bounded resolution keeps the second 3D scene light on mobile GPUs.
      const ratio=Math.min(devicePixelRatio||1,1.6,Math.sqrt(950000/Math.max(1,bounds.width*bounds.height)));
      const width=Math.max(1,Math.round(bounds.width*ratio)),height=Math.max(1,Math.round(bounds.height*ratio));
      if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;gl.viewport(0,0,width,height);}
      const aspect=width/height, distance=(7.3+open*.65)*Math.max(1,.94/aspect);
      const eye=[0,distance*.69,distance*.76];
      const f=1/Math.tan(.61/2),near=.1,far=200;
      const projection=new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+near)/(near-far),-1,0,0,2*far*near/(near-far),0]);
      const bg=getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
      // Current themes use hex colours; parse both short and full notation.
      const hex=bg.slice(1);const full=hex.length===3?[...hex].map(c=>c+c).join(''):hex;
      const rgb=[0,2,4].map(i=>parseInt(full.slice(i,i+2),16)/255);
      gl.clearColor(...rgb,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix4fv(uniforms.uView,false,camera(eye,[0,-.65+open*.25,0]));gl.uniformMatrix4fv(uniforms.uProjection,false,projection);
      gl.uniform3fv(uniforms.uEye,eye);gl.uniform3fv(uniforms.uBackground,rgb);
      gl.uniform1f(uniforms.uOpen,open);gl.uniform1f(uniforms.uYaw,yaw+(progress-.5)*.65);
      gl.drawArrays(gl.TRIANGLES,0,geometry.length/12);
    },
    dispose(){gl.deleteBuffer(buffer);gl.deleteTexture(texture);gl.deleteProgram(program);}
  };
}

export function initCinematicCore() {
  const root=document.querySelector('[data-cinematic-core]');if(!root)return;
  const section=root.closest('[data-engineering-lens]'),canvas=root.querySelector('canvas');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let renderer=null,frame=0,visible=false,initialized=false,lost=false;
  let open=.18,targetOpen=.18,yaw=-.52,targetYaw=-.52,angle=0,last=0,drag=null,manual=false;
  const poses={build:[.18,-.52],break:[1,-.75],secure:[.025,.4]};
  function render(now){
    frame=0;if(!renderer||!visible||document.hidden||lost)return;
    const rect=root.getBoundingClientRect();
    const progress=motion.matches?.5:Math.max(0,Math.min(1,(innerHeight-rect.top)/(innerHeight+rect.height)));
    if(!manual&&!motion.matches){
      const t=Math.max(0,Math.min(1,(progress-.2)/.55));
      targetOpen=.18+t*t*(3-2*t)*.82;
    }
    const step=motion.matches?1:1-Math.exp(-Math.min(last?now-last:16,64)/170);last=now;
    open+=(targetOpen-open)*step;yaw+=(targetYaw-yaw)*step;
    if(Math.abs(open-targetOpen)<.0005)open=targetOpen;
    if(Math.abs(yaw-targetYaw)<.0005)yaw=targetYaw;
    renderer.draw(open,yaw,progress);
    if(open!==targetOpen||yaw!==targetYaw)requestRender();
  }
  function requestRender(){if(renderer&&visible&&!document.hidden&&!lost&&!frame)frame=requestAnimationFrame(render);}
  function reveal(){
    root.classList.add('is-rendered');root.querySelector('[data-cinema-angle]').hidden=false;root.querySelector('[data-cinema-hint]').hidden=false;
    root.querySelector('[data-cinema-hint]').textContent=motion.matches?'Drag sideways to inspect.':'Scroll to open. Drag to inspect.';
  }
  function initialize(){
    if(initialized)return;initialized=true;
    try{renderer=createRenderer(canvas);if(renderer){reveal();requestRender();}}
    catch{renderer?.dispose();renderer=null;}
  }
  const observer=new IntersectionObserver(entries=>{
    visible=entries[0].isIntersecting;last=0;
    if(visible){initialize();requestRender();}else{cancelAnimationFrame(frame);frame=0;}
  },{rootMargin:'150px'});observer.observe(root);
  new MutationObserver(()=>{
    const pose=poses[section.dataset.lensActive]||poses.build;
    manual=true;root.querySelector('[data-cinema-hint]').textContent='Drag sideways to inspect.';
    targetOpen=pose[0];targetYaw=pose[1]+angle;requestRender();
  }).observe(section,{attributes:true,attributeFilter:['data-lens-active']});
  new MutationObserver(requestRender).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  new ResizeObserver(requestRender).observe(root);
  addEventListener('scroll',()=>{if(!motion.matches)requestRender();},{passive:true});
  document.addEventListener('visibilitychange',()=>{cancelAnimationFrame(frame);frame=0;last=0;requestRender();});
  motion.addEventListener('change',()=>{last=0;requestRender();});
  root.querySelector('[data-cinema-angle]').addEventListener('click',()=>{angle+=Math.PI/4;targetYaw+=Math.PI/4;requestRender();});
  canvas.addEventListener('pointerdown',event=>{
    if(event.button!==0)return;drag={id:event.pointerId,x:event.clientX,y:event.clientY,yaw:targetYaw,active:false};
  });
  canvas.addEventListener('pointermove',event=>{
    if(!drag||drag.id!==event.pointerId)return;
    const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
    if(!drag.active){
      if(Math.abs(dy)>Math.abs(dx)+8){drag=null;return;}
      if(Math.abs(dx)<6)return;
      drag.active=true;canvas.setPointerCapture(event.pointerId);root.classList.add('is-dragging');
    }
    const next=drag.yaw+dx*.007;angle+=next-targetYaw;targetYaw=next;requestRender();
  });
  const end=()=>{if(drag&&canvas.hasPointerCapture(drag.id))canvas.releasePointerCapture(drag.id);drag=null;root.classList.remove('is-dragging');};
  canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);canvas.addEventListener('lostpointercapture',end);
  canvas.addEventListener('pointerleave',()=>{if(drag&&!drag.active)end();});addEventListener('blur',end);
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault();lost=true;cancelAnimationFrame(frame);frame=0;root.classList.remove('is-rendered');
    root.querySelector('[data-cinema-angle]').hidden=true;root.querySelector('[data-cinema-hint]').hidden=true;
  });
  canvas.addEventListener('webglcontextrestored',()=>{
    lost=false;initialized=false;renderer=null;initialize();
  });
}
