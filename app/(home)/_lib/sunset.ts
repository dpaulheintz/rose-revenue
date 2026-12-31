/**
 * The page's one canvas: a slow sunset, drawn small and scaled up so every
 * pixel is chunky. Glows are given in screen pixels and follow the sections
 * they belong to, so words always sit on the part of the sky meant for them.
 */
export type Glow = { x: number; y: number; rx: number; ry: number; heat: number };
export type Wave = { x: number; y: number; r: number; amp: number };
export const MAX_GLOWS = 5;

export type Sunset = {
  resize(w: number, h: number): void;
  draw(glows: Glow[], wave: Wave, time: number): void;
  destroy(): void;
};

const VERT = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
const FRAG = `precision mediump float;
uniform vec2 size;uniform float cell;uniform float time;
uniform vec4 g[${MAX_GLOWS}];uniform float heat[${MAX_GLOWS}];uniform vec4 wave;
float b2(vec2 a){a=floor(a);return fract(a.x*.5+a.y*a.y*.75);}
float b8(vec2 a){return b2(a*.25)*.0625+b2(a*.5)*.25+b2(a);}
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
vec3 sky(float v){
  vec3 c=mix(vec3(.030,.020,.060),vec3(.106,.071,.149),smoothstep(0.,.16,v));
  c=mix(c,vec3(.255,.110,.300),smoothstep(.14,.34,v));
  c=mix(c,vec3(.560,.190,.400),smoothstep(.32,.54,v));
  c=mix(c,vec3(.800,.290,.420),smoothstep(.52,.68,v));
  c=mix(c,vec3(.988,.373,.376),smoothstep(.66,.80,v));
  return mix(c,vec3(1.,.560,.400),smoothstep(.88,1.,v));}
void main(){
  vec2 c=gl_FragCoord.xy;vec2 p=vec2(c.x,size.y-c.y)*cell;
  float t=time*.055;
  vec2 q=p/330.;
  vec2 w=vec2(n(q+vec2(t,-t*.6)),n(q*1.1+vec2(7.3-t*.7,t)))-.5;
  vec2 pw=p+w*210.;
  float v=.07+.11*n(p/420.+vec2(-t*.5,t*.8));
  for(int i=0;i<${MAX_GLOWS};i++){
    vec2 d=(pw-g[i].xy)/g[i].zw;
    v+=heat[i]*exp(-dot(d,d)*1.55);
  }
  if(wave.w>0.){
    float d=distance(p,wave.xy)+(w.x*90.);
    float e=(d-wave.z)/170.;
    v+=wave.w*(exp(-e*e)*.9+(d<wave.z?.62*exp(-(wave.z-d)/1500.):0.));
  }
  float th=b8(c)-.5+(h(c)-.5)*.3;
  v=clamp(v,0.,.94);
  v=floor(v*15.+th+.5)/15.;
  gl_FragColor=vec4(sky(v),1.);
}`;

/** No WebGL: the page's CSS gradients show instead of the canvas. */
const none: Sunset = { resize() {}, draw() {}, destroy() {} };

export function createSunset(canvas: HTMLCanvasElement): Sunset {
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "low-power" });
  if (!gl) return none;
  const u: Record<string, WebGLUniformLocation | null> = {};
  let w = 1, h = 1, cell = 4;

  const setup = () => {
    const program = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
      const shader = gl.createShader(type);
      if (!shader || !program) return false;
      gl.shaderSource(shader, src);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(program, "p");
    gl.enableVertexAttribArray(p);
    gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    for (const name of ["size", "cell", "time", "g", "heat", "wave"]) u[name] = gl.getUniformLocation(program, name);
    return true;
  };
  if (!setup()) return none;
  canvas.dataset.on = "true";

  const lost = (e: Event) => {
    e.preventDefault();
    delete canvas.dataset.on;
  };
  const back = () => {
    if (setup()) canvas.dataset.on = "true";
  };
  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("webglcontextrestored", back);

  const pos = new Float32Array(MAX_GLOWS * 4), heat = new Float32Array(MAX_GLOWS);
  return {
    resize(cw, ch) {
      cell = cw < 900 ? 4 : 5;
      w = Math.ceil(cw / cell);
      h = Math.ceil(ch / cell);
      if (canvas.width === w && canvas.height === h) return;
      canvas.width = w;
      canvas.height = h;
      canvas.style.width = `${w * cell}px`;
      canvas.style.height = `${h * cell}px`;
    },
    draw(glows, wave, time) {
      if (gl.isContextLost()) return;
      heat.fill(0);
      pos.fill(1);
      glows.slice(0, MAX_GLOWS).forEach((k, i) => {
        pos.set([k.x, k.y, k.rx, k.ry], i * 4);
        heat[i] = k.heat;
      });
      gl.viewport(0, 0, w, h);
      gl.uniform2f(u.size, w, h);
      gl.uniform1f(u.cell, cell);
      gl.uniform1f(u.time, time);
      gl.uniform4fv(u.g, pos);
      gl.uniform1fv(u.heat, heat);
      gl.uniform4f(u.wave, wave.x, wave.y, wave.r, wave.amp);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    destroy() {
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", back);
    },
  };
}
