// A grouped sculpture composition with independently moving parts. Geometry is
// generated locally, and rendering pauses when the composition is out of view.
const vertexSource = `
attribute vec3 aPosition;
attribute vec3 aNormal;
attribute vec3 aColor;
attribute vec2 aMaterial;
attribute float aPart;
uniform vec3 uRotation;
uniform float uAspect;
uniform float uPhase;
uniform vec2 uOffset;
varying vec3 vPosition;
varying vec3 vLocal;
varying vec3 vNormal;
varying vec3 vColor;
varying vec2 vMaterial;
vec3 rotate(vec3 p, vec3 angles) {
  vec3 c = cos(angles), s = sin(angles);
  p.yz = mat2(c.x, s.x, -s.x, c.x) * p.yz;
  p.xz = mat2(c.y, -s.y, s.y, c.y) * p.xz;
  p.xy = mat2(c.z, s.z, -s.z, c.z) * p.xy;
  return p;
}
void main() {
  vec3 part = vec3(0.);
  if (aPart > .5 && aPart < 1.5) part.y = uPhase * .35;
  if (aPart > 1.5 && aPart < 2.5) part = vec3(uPhase * -.55, 0., uPhase * .22);
  if (aPart > 2.5 && aPart < 3.5) part.x = uPhase * .8;
  if (aPart > 3.5) part.z = -uPhase * .45;
  vec3 p = rotate(rotate(aPosition, part), uRotation);
  p.xy += uOffset;
  vPosition = p; vLocal = aPosition; vNormal = rotate(rotate(aNormal, part), uRotation);
  vColor = aColor; vMaterial = aMaterial;
  float depth = 5.2 - p.z;
  gl_Position = vec4(p.x * 2.7 / uAspect, p.y * 2.7, depth * 1.002 - .2002, depth);
}`;

const fragmentSource = `
precision highp float;
varying vec3 vPosition;
varying vec3 vLocal;
varying vec3 vNormal;
varying vec3 vColor;
varying vec2 vMaterial;
uniform float uLightMode;
uniform float uPhase;
uniform float uHover;
uniform vec2 uPointer;
void main() {
  float grain = fract(sin(dot(floor(vLocal * 380.), vec3(12.9898, 78.233, 45.164))) * 43758.5453);
  vec3 n = normalize(vNormal), eye = normalize(vec3(0., 0., 5.2) - vPosition);
  vec3 key = normalize(vec3(-2. + uPointer.x * 2., 3. - uPointer.y, 4.)), fill = normalize(vec3(3., .5, -2.));
  vec3 reflection = reflect(-eye, n);
  float strip = pow(max(dot(reflection, normalize(vec3(-.8 + sin(uPhase*.5)*.35, 1., 1.2))), 0.), 22.);
  float edge = pow(max(dot(reflection, normalize(vec3(1., .2, -.6))), 0.), 35.);
  float metal = vMaterial.x, rough = vMaterial.y;
  vec3 color = pow(vColor, vec3(2.2));
  float diffuse = .27 + .70 * max(dot(n, key), 0.) + .22 * max(dot(n, fill), 0.);
  float fresnel = pow(1. - max(dot(n, eye), 0.), 5.);
  vec3 f0 = mix(vec3(.045), color, metal);
  vec3 lighting = color * diffuse * (1. - metal * .35);
  lighting += (f0 + (1. - f0) * fresnel) * (strip * (1.9 + uHover * .65) + edge * 1.25);
  lighting += pow(max(dot(n, normalize(key + eye)), 0.), rough) * f0 * .7;
  lighting *= mix(1.12, 1., uLightMode) * (.985 + grain * .03);
  lighting /= 1. + lighting * .22;
  gl_FragColor = vec4(pow(max(lighting, 0.), vec3(1. / 2.2)), 1.);
}`;

const silver = [.77, .82, .90], blue = [.357, .553, .937], crimson = [.85, .306, .31];
const normalize = p => { const length = Math.hypot(...p) || 1; return p.map(v => v / length); };
const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const subtract = (a, b) => a.map((v, i) => v - b[i]);

function rotate(point, angles) {
  let [x, y, z] = point;
  let c = Math.cos(angles[0]), s = Math.sin(angles[0]);
  [y, z] = [y*c-z*s, y*s+z*c];
  c = Math.cos(angles[1]); s = Math.sin(angles[1]);
  [x, z] = [x*c+z*s, -x*s+z*c];
  c = Math.cos(angles[2]); s = Math.sin(angles[2]);
  return [x*c-y*s, x*s+y*c, z];
}

function geometry(kind) {
  const data = [];
  function vertex(p, n, color, metal = .85, rough = 60, part = 0) { data.push(...p, ...n, ...color, metal, rough, part); }
  function triangle(a, b, c, color, metal = .6) {
    const normal = normalize(cross(subtract(b, a), subtract(c, a)));
    [a, b, c].forEach(p => vertex(p, normal, color, metal));
  }
  function torus(radius, thickness, angles, color, band = false, part = 0) {
    const steps = 96, sides = 12;
    function point(i, j) {
      const u = i / steps * Math.PI * 2, v = j / sides * Math.PI * 2;
      const normal = [Math.cos(v)*Math.cos(u), Math.cos(v)*Math.sin(u), Math.sin(v)];
      const p = [(radius+thickness*Math.cos(v))*Math.cos(u), (radius+thickness*Math.cos(v))*Math.sin(u), thickness*Math.sin(v)];
      return [rotate(p, angles), rotate(normal, angles)];
    }
    for (let i = 0; i < steps; i++) for (let j = 0; j < sides; j++) {
      const quad = [point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1)];
      const tint = band && i > 48 && i < 66 ? crimson : color;
      for (const index of [0,1,2,0,2,3]) vertex(...quad[index],tint,.85,60,part);
    }
  }
  if (kind === 'gyro') {
    torus(1.22,.065,[.4,.35,.15],silver,false,1);
    torus(.96,.068,[1.18,.35,-.25],silver,false,2);
    torus(.73,.095,[.15,1.15,.4],blue,true,3);
    const ring = [[.36,0,0],[0,0,.36],[-.36,0,0],[0,0,-.36]];
    for(let i=0;i<4;i++){
      triangle([0,.48,0],ring[i],ring[(i+1)%4],crimson);
      triangle([0,-.48,0],ring[(i+1)%4],ring[i],[.62,.17,.19]);
    }
  } else if (kind === 'prism') {
    const ring = (radius,y,offset) => Array.from({length:6},(_,i)=>[Math.cos(i*Math.PI/3+offset)*radius,y,Math.sin(i*Math.PI/3+offset)*radius]);
    const upper=ring(.66,.45,.2),lower=ring(.59,-.46,.65);
    for(let i=0;i<6;i++){
      const next=(i+1)%6, tint=i%2?blue:[.22,.40,.72];
      triangle([.08,1.31,0],upper[i],upper[next],[.57,.73,.98],.5);
      triangle(upper[i],lower[i],lower[next],tint,.6);
      triangle(upper[i],lower[next],upper[next],blue,.6);
      triangle([-.08,-1.27,.05],lower[next],lower[i],[.13,.25,.46],.65);
    }
    torus(1.03,.052,[1.12,.15,.35],silver,true,4);
  } else {
    const steps=160,sides=12;
    const curve=t=>[(2+.48*Math.cos(3*t))*Math.cos(2*t)*.48,.70*Math.sin(3*t)*.48,(2+.48*Math.cos(3*t))*Math.sin(2*t)*.48];
    function point(i,j){
      const t=i/steps*Math.PI*2,v=j/sides*Math.PI*2,p=curve(t);
      const tangent=normalize(subtract(curve(t+.001),curve(t-.001)));
      const right=normalize(cross(tangent,[0,1,0])),up=normalize(cross(right,tangent));
      const normal=normalize(right.map((x,k)=>x*Math.cos(v)/.145+up[k]*Math.sin(v)/.07));
      return [p.map((x,k)=>x+right[k]*Math.cos(v)*.145+up[k]*Math.sin(v)*.07),normal];
    }
    for(let i=0;i<steps;i++)for(let j=0;j<sides;j++){
      const quad=[point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1)];
      const tint=i>52&&i<80?blue:i>138&&i<148?crimson:silver;
      for(const index of [0,1,2,0,2,3])vertex(...quad[index],tint);
    }
  }
  return new Float32Array(data);
}

function renderer(canvas, kind) {
  const gl=canvas.getContext('webgl',{alpha:true,antialias:true,powerPreference:'low-power'});
  if(!gl)return null;
  const program=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,vertexSource],[gl.FRAGMENT_SHADER,fragmentSource]]){
    const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){gl.deleteShader(shader);gl.deleteProgram(program);return null;}
    gl.attachShader(program,shader);gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)){gl.deleteProgram(program);return null;}
  gl.useProgram(program);
  const points=geometry(kind),buffer=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,points,gl.STATIC_DRAW);
  let offset=0;
  for(const [name,size]of [['aPosition',3],['aNormal',3],['aColor',3],['aMaterial',2],['aPart',1]]){
    const location=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(location);gl.vertexAttribPointer(location,size,gl.FLOAT,false,48,offset*4);offset+=size;
  }
  const uniforms=Object.fromEntries(['uRotation','uAspect','uLightMode','uPhase','uOffset','uHover','uPointer'].map(name=>[name,gl.getUniformLocation(program,name)]));
  gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);
  const base={gyro:[.15,-.35,-.2],prism:[.15,-.35,.12],ribbon:[.9,.2,-.3]}[kind];
  return {
    draw(phase,pointer,scroll,spin,hover){
      const box=canvas.getBoundingClientRect(),ratio=Math.min(devicePixelRatio||1,1.7);
      const width=Math.max(1,Math.round(box.width*ratio)),height=Math.max(1,Math.round(box.height*ratio));
      if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;gl.viewport(0,0,width,height);}
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniform3fv(uniforms.uRotation,[base[0]+Math.sin(phase*.6)*.16+pointer[1]*.38,base[1]+phase*.55+pointer[0]*.55+scroll*.65+spin,base[2]+Math.sin(phase*.5)*.10]);
      gl.uniform1f(uniforms.uPhase,phase);gl.uniform1f(uniforms.uHover,hover);gl.uniform2fv(uniforms.uPointer,pointer);
      gl.uniform2fv(uniforms.uOffset,[pointer[0]*.055,Math.sin(phase*.7)*.07+scroll*.16]);
      gl.uniform1f(uniforms.uAspect,width/height);
      gl.uniform1f(uniforms.uLightMode,document.documentElement.dataset.theme==='light'?1:0);
      gl.drawArrays(gl.TRIANGLES,0,points.length/12);
    }
  };
}

export function initSideSculptures(){
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const arrangement=document.querySelector('[data-sculpture-arrangement]');if(!arrangement)return;
  document.querySelectorAll('[data-side-sculpture]').forEach(root=>{
    const canvas=root.querySelector('canvas');
    let scene=null,attempted=false,visible=false,lost=false,frame=0,previous=0,lastDraw=0,phase=0;
    let pointer=[0,0],targetPointer=[0,0],spin=0,targetSpin=0,hover=0,targetHover=0;
    function request(){if(!frame&&visible&&!document.hidden&&!lost)frame=requestAnimationFrame(draw);}
    function draw(now){
      frame=0;if(!visible||document.hidden||lost)return;
      if(!attempted){attempted=true;try{scene=renderer(canvas,root.dataset.sideSculpture);}catch{scene=null;}}
      if(!scene)return;
      if(previous&&!motion.matches)phase+=Math.min(now-previous,64)*.00045;
      previous=now;
      if(now-lastDraw>=32||motion.matches){
        pointer=pointer.map((v,i)=>v+(targetPointer[i]-v)*.13);spin+=(targetSpin-spin)*.11;hover+=(targetHover-hover)*.12;
        const box=arrangement.getBoundingClientRect();
        const scroll=Math.max(-1,Math.min(1,(innerHeight*.5-box.top-box.height*.5)/innerHeight));
        scene.draw(motion.matches?0:phase,motion.matches?[0,0]:pointer,motion.matches?0:scroll,motion.matches?0:spin,motion.matches?0:hover);
        root.style.setProperty('--shadow-spread',String(1+Math.sin(phase*.7)*.10));
        lastDraw=now;root.classList.add('is-rendered');
      }
      if(!motion.matches)request();
    }
    const refresh=()=>{cancelAnimationFrame(frame);frame=0;previous=0;lastDraw=0;request();};
    new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;refresh();},{rootMargin:'80px'}).observe(root);
    new ResizeObserver(refresh).observe(root);
    new MutationObserver(refresh).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
    motion.addEventListener('change',refresh);document.addEventListener('visibilitychange',refresh);
    arrangement.addEventListener('pointermove',event=>{
      if(!visible||motion.matches||event.pointerType==='touch')return;
      const box=arrangement.getBoundingClientRect();
      targetPointer=[(event.clientX-box.left)/box.width*2-1,(event.clientY-box.top)/box.height*2-1];
    },{passive:true});
    arrangement.addEventListener('pointerleave',()=>{targetPointer=[0,0];targetHover=0;});
    root.addEventListener('pointerenter',()=>{targetHover=1;});
    root.addEventListener('pointerleave',()=>{targetHover=0;});
    root.addEventListener('pointerdown',event=>{if(!motion.matches&&event.button===0)targetSpin+=Math.PI*1.3;});
    canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();lost=true;root.classList.remove('is-rendered');refresh();});
    canvas.addEventListener('webglcontextrestored',()=>{lost=false;attempted=false;scene=null;refresh();});
  });
}
