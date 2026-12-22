const MAX_CLICKS = 10;
const CSS_PIXEL_SIZE = 4;
const TIME_SCALE = 0.5;

const VERTEX_SOURCE = `#version 300 es
void main() {
  // One oversized triangle covers the viewport without a vertex buffer.
  vec2 corner = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}
`;

const FRAGMENT_SOURCE = `#version 300 es
precision highp float;

uniform vec2  uResolution;
uniform float uTime;
uniform float uPixelSize;
uniform vec2  uClickPos[${MAX_CLICKS}];
uniform float uClickTimes[${MAX_CLICKS}];

const vec3  COLOR = vec3(102.0, 156.0, 53.0) / 255.0;
const float SCALE = 2.0;
const float EDGE_FADE = 0.25;
const float RIPPLE_INTENSITY = 1.5;
const float RIPPLE_SPEED = 0.4;
const float RIPPLE_THICKNESS = 0.12;
const float RIPPLE_DAMPING = 10.0;

out vec4 fragColor;

float Bayer2(vec2 a) {
  a = floor(a);
  return fract(a.x / 2. + a.y * a.y * .75);
}
#define Bayer4(a) (Bayer2(.5*(a))*0.25 + Bayer2(a))
#define Bayer8(a) (Bayer4(.5*(a))*0.25 + Bayer2(a))

#define FBM_OCTAVES     5
#define FBM_LACUNARITY  1.25
#define FBM_GAIN        1.0

float hash11(float n){ return fract(sin(n)*43758.5453); }

float vnoise(vec3 p){
  vec3 ip = floor(p);
  vec3 fp = fract(p);
  float n000 = hash11(dot(ip + vec3(0.0,0.0,0.0), vec3(1.0,57.0,113.0)));
  float n100 = hash11(dot(ip + vec3(1.0,0.0,0.0), vec3(1.0,57.0,113.0)));
  float n010 = hash11(dot(ip + vec3(0.0,1.0,0.0), vec3(1.0,57.0,113.0)));
  float n110 = hash11(dot(ip + vec3(1.0,1.0,0.0), vec3(1.0,57.0,113.0)));
  float n001 = hash11(dot(ip + vec3(0.0,0.0,1.0), vec3(1.0,57.0,113.0)));
  float n101 = hash11(dot(ip + vec3(1.0,0.0,1.0), vec3(1.0,57.0,113.0)));
  float n011 = hash11(dot(ip + vec3(0.0,1.0,1.0), vec3(1.0,57.0,113.0)));
  float n111 = hash11(dot(ip + vec3(1.0,1.0,1.0), vec3(1.0,57.0,113.0)));
  vec3 w = fp*fp*fp*(fp*(fp*6.0-15.0)+10.0);
  float x00 = mix(n000, n100, w.x);
  float x10 = mix(n010, n110, w.x);
  float x01 = mix(n001, n101, w.x);
  float x11 = mix(n011, n111, w.x);
  float y0  = mix(x00, x10, w.y);
  float y1  = mix(x01, x11, w.y);
  return mix(y0, y1, w.z) * 2.0 - 1.0;
}

float fbm2(vec2 uv, float t){
  vec3 p = vec3(uv * SCALE, t);
  float amp = 1.0;
  float freq = 1.0;
  float sum = 1.0;
  for (int i = 0; i < FBM_OCTAVES; i += 1){
    sum  += amp * vnoise(p * freq);
    freq *= FBM_LACUNARITY;
    amp  *= FBM_GAIN;
  }
  return sum * 0.5 + 0.5;
}

void main(){
  vec2 fragCoord = gl_FragCoord.xy - uResolution * .5;
  vec2 aspect = vec2(uResolution.x / uResolution.y, 1.0);
  float cellSize = 8.0 * uPixelSize;
  vec2 uv = floor(fragCoord / cellSize) * cellSize / uResolution * aspect;

  float feed = fbm2(uv, uTime * 0.05) * 0.5 - 0.5;

  for (int i = 0; i < ${MAX_CLICKS}; i += 1){
    vec2 pos = uClickPos[i];
    if (pos.x < 0.0) continue;
    vec2 center = (pos - uResolution * .5 - cellSize * .5) / uResolution * aspect;
    float t = max(uTime - uClickTimes[i], 0.0);
    float r = distance(uv, center);
    float ring = exp(-pow((r - RIPPLE_SPEED * t) / RIPPLE_THICKNESS, 2.0));
    feed = max(feed, ring * exp(-t - RIPPLE_DAMPING * r) * RIPPLE_INTENSITY);
  }

  float mask = step(0.5, feed + Bayer8(fragCoord / uPixelSize) - 0.5);
  vec2 norm = gl_FragCoord.xy / uResolution;
  float edge = min(min(norm.x, norm.y), min(1.0 - norm.x, 1.0 - norm.y));
  mask *= smoothstep(0.0, EDGE_FADE, edge);

  fragColor = vec4(COLOR * mask, mask);
}
`;

function createProgram(gl: WebGL2RenderingContext): WebGLProgram | null {
  const program = gl.createProgram();

  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX_SOURCE],
    [gl.FRAGMENT_SHADER, FRAGMENT_SOURCE],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) {
      return null;
    }
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }

  gl.linkProgram(program);
  return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null;
}

/** Draws the animated dithered background. Returns a cleanup function. */
export function startPixelBlast(
  canvas: HTMLCanvasElement
): (() => void) | undefined {
  const gl = canvas.getContext("webgl2");
  const program = gl && createProgram(gl);
  if (!gl || !program) {
    return undefined;
  }

  gl.useProgram(program);
  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const timeLocation = uniform("uTime");
  const clickPositionsLocation = uniform("uClickPos");
  const clickTimesLocation = uniform("uClickTimes");
  const clickPositions = new Float32Array(MAX_CLICKS * 2).fill(-1);
  const clickTimes = new Float32Array(MAX_CLICKS);
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  const timeOffset = Math.random() * 1000;
  const startedAt = performance.now();
  const getTime = () =>
    timeOffset + ((performance.now() - startedAt) / 1000) * TIME_SCALE;
  let nextClick = 0;
  let frame = 0;

  const resize = () => {
    canvas.width = Math.max(1, Math.floor(canvas.clientWidth * pixelRatio));
    canvas.height = Math.max(1, Math.floor(canvas.clientHeight * pixelRatio));
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(uniform("uResolution"), canvas.width, canvas.height);
    gl.uniform1f(uniform("uPixelSize"), CSS_PIXEL_SIZE * pixelRatio);
  };

  const handlePointerDown = (event: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    clickPositions.set(
      [
        ((event.clientX - rect.left) / rect.width) * canvas.width,
        ((rect.bottom - event.clientY) / rect.height) * canvas.height,
      ],
      nextClick * 2
    );
    clickTimes[nextClick] = getTime();
    nextClick = (nextClick + 1) % MAX_CLICKS;
  };

  const draw = () => {
    gl.uniform1f(timeLocation, getTime());
    gl.uniform2fv(clickPositionsLocation, clickPositions);
    gl.uniform1fv(clickTimesLocation, clickTimes);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    frame = requestAnimationFrame(draw);
  };

  resize();
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  canvas.addEventListener("pointerdown", handlePointerDown, { passive: true });
  draw();

  return () => {
    cancelAnimationFrame(frame);
    resizeObserver.disconnect();
    canvas.removeEventListener("pointerdown", handlePointerDown);
    gl.deleteProgram(program);
  };
}
