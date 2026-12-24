/**
 * The sky: one small WebGL canvas behind the whole page, drawn at one canvas
 * pixel per CELL css pixels and scaled up crisp. That makes the site's chunky
 * pixel dither and keeps it cheap (about 10,000 pixels on a phone). It
 * only redraws when something changed. No WebGL: a plain CSS gradient.
 */
export type RGB = [number, number, number];
export type SkyName = "night" | "first" | "sunrise" | "morning" | "late" | "bold";

const hex = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as RGB;

/** top, middle, bottom */
export const SKIES: Record<SkyName, [RGB, RGB, RGB]> = {
  night: [hex("#020d06"), hex("#0a1526"), hex("#2a2060")],
  first: [hex("#4a1c55"), hex("#c93a66"), hex("#ff6a4a")],
  sunrise: [hex("#ff7a62"), hex("#ffae78"), hex("#ffd98c")],
  morning: [hex("#a9d9ea"), hex("#e9ecdc"), hex("#fff1d8")],
  late: [hex("#ffb45e"), hex("#ff8054"), hex("#ff5f52")],
  bold: [hex("#ff6a45"), hex("#ff5148"), hex("#fb4456")],
};

export type SkyState = {
  a: SkyName;
  b: SkyName;
  /** 0 = all a, 1 = all b */
  t: number;
  /** b spreads out from (cx, cy) instead of rising from below */
  radial: boolean;
  /** 0 = canvas clear (the artwork shows), 1 = solid */
  cover: number;
  /** sun centre in 0..1 screen space, radius as a share of screen height */
  sun: [number, number, number];
  glow: number;
  /** shock ring radius; negative hides it */
  ring: number;
  flash: number;
  stars: number;
  time: number;
};

export type Sky = {
  resize(w: number, h: number): void;
  draw(s: SkyState): void;
  destroy(): void;
};

const VERT = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 r;
uniform vec3 a0,a1,a2,b0,b1,b2;
uniform float t,radial,cover,glow,ring,flash,stars,time;
uniform vec3 sun;
float b2f(vec2 p){p=mod(p,2.);return p.x*(3.-4.*p.y)+2.*p.y;}
float bayer(vec2 c){return (16.*b2f(c)+4.*b2f(floor(c/2.))+b2f(floor(c/4.))+.5)/64.;}
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 ramp(vec3 x,vec3 y,vec3 z,float v){return v<.5?mix(x,y,v*2.):mix(y,z,v*2.-1.);}
void main(){
  vec2 c=vec2(gl_FragCoord.x-.5,r.y-gl_FragCoord.y-.5);
  c=floor(c+.5);
  vec2 uv=(c+.5)/r;
  float by=fract(bayer(c));
  float n=hash(c);
  float th=mix(by,n,.55);
  float v=uv.y*13.;
  v=clamp((floor(v)+step(th,fract(v)))/13.,0.,1.);
  vec2 q=(uv-sun.xy)*vec2(r.x/r.y,1.);
  float d=length(q);
  float w=.42;
  float reach=radial>.5?d/1.25:1.-uv.y;
  float cov=clamp((t*(1.+w)-reach)/w,0.,1.);
  vec3 A=ramp(a0,a1,a2,v),B=ramp(b0,b1,b2,v);
  vec3 col=th<cov?B:A;
  if(stars>0.){
    float s=hash(c+71.);
    float tw=.55+.45*sin(time*1.7+s*900.);
    if(s>.9955&&uv.y<.8)col+=vec3(.9,.8,.75)*stars*tw*(1.-uv.y);
  }
  float g=glow*exp(-d*3.4);
  g=floor(g*9.+th)/9.;
  col=mix(col,vec3(1.,.46,.36),clamp(g,0.,.92));
  if(sun.z>0.&&d<sun.z+(n-.5)*.012)col=mix(vec3(1.,.93,.74),vec3(1.,.8,.52),clamp((q.y/sun.z+1.)*.5,0.,1.));
  if(ring>0.){
    float e=1.-abs(d-ring)/(.05+ring*.12);
    if(e>th)col=vec3(1.,.95,.82);
  }
  if(flash>th)col=vec3(1.,.96,.86);
  float k=clamp((cover*1.5-(1.-abs(uv.y-.6)))/.5+cover*.5,0.,1.);
  float al=cover>=1.||th<k?1.:0.;
  gl_FragColor=vec4(col*al,al);
}`;

const mix = (a: RGB, b: RGB, t: number) => a.map((v, i) => Math.round((v + (b[i] - v) * t) * 255));

function cssSky(canvas: HTMLCanvasElement): Sky {
  return {
    resize(w, h) {
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
    },
    draw(s) {
      const stops = [0, 1, 2].map((i) => `rgb(${mix(SKIES[s.a][i], SKIES[s.b][i], s.t).join(" ")})`);
      canvas.style.background = `linear-gradient(${stops.join(",")})`;
      canvas.style.opacity = String(s.cover);
    },
    destroy() {},
  };
}

export function createSky(canvas: HTMLCanvasElement): Sky {
  const gl = canvas.getContext("webgl", { alpha: true, antialias: false, depth: false, stencil: false, powerPreference: "low-power" });
  if (!gl) return cssSky(canvas);

  const names = ["r", "a0", "a1", "a2", "b0", "b1", "b2", "t", "radial", "cover", "glow", "ring", "flash", "stars", "time", "sun"] as const;
  const u = {} as Record<(typeof names)[number], WebGLUniformLocation | null>;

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
    for (const n of names) u[n] = gl.getUniformLocation(program, n);
    return true;
  };
  if (!setup()) return cssSky(canvas);

  let last = "";
  const onLost = (e: Event) => e.preventDefault();
  const onBack = () => { setup(); last = ""; };
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", onBack);

  return {
    resize(w, h) {
      const cell = w < 700 ? 4 : 6;
      canvas.width = Math.ceil(w / cell);
      canvas.height = Math.ceil(h / cell);
      canvas.style.width = `${canvas.width * cell}px`;
      canvas.style.height = `${canvas.height * cell}px`;
      gl.viewport(0, 0, canvas.width, canvas.height);
      last = "";
    },
    draw(s) {
      const key = JSON.stringify(s.stars > 0 ? s : { ...s, time: 0 });
      if (key === last) return;
      last = key;
      gl.uniform2f(u.r, canvas.width, canvas.height);
      gl.uniform3fv(u.a0, SKIES[s.a][0]);
      gl.uniform3fv(u.a1, SKIES[s.a][1]);
      gl.uniform3fv(u.a2, SKIES[s.a][2]);
      gl.uniform3fv(u.b0, SKIES[s.b][0]);
      gl.uniform3fv(u.b1, SKIES[s.b][1]);
      gl.uniform3fv(u.b2, SKIES[s.b][2]);
      gl.uniform1f(u.t, s.t);
      gl.uniform1f(u.radial, s.radial ? 1 : 0);
      gl.uniform1f(u.cover, s.cover);
      gl.uniform1f(u.glow, s.glow);
      gl.uniform1f(u.ring, s.ring);
      gl.uniform1f(u.flash, s.flash);
      gl.uniform1f(u.stars, s.stars);
      gl.uniform1f(u.time, s.time % 1000);
      gl.uniform3f(u.sun, s.sun[0], s.sun[1], s.sun[2]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    destroy() {
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onBack);
    },
  };
}
