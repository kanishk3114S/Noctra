import { AMBIENT, BLANK_SHADES, blankShade, dot, DUSK_LINE, FULL_LIGHT, LIGHT, type Vector, tileAxes, TILE_HALF, type View, viewFacing, VIEW_EXTENT } from "./night-spiral";

const TILE_THICKNESS = 0.03;
const CORNER_STEPS = 4;

const FOCUS_LIFT = 0.075;
const FOCUS_SPREAD = 0.03;
const WAVE_LIFT = 0.05;
const WAVE_SECONDS = 1.6;
const SPIN_SPEED = 0.05;
const MAX_PITCH = 1.2;
const MAX_PIXEL_RATIO = 2;

const VERTEX_SHADER = `#version 300 es
in vec3 position;
in vec3 normal;
in vec3 night;
in vec3 east;
in vec3 color;
in float lift;
uniform mat3 view;
out vec3 vNormal;
out vec3 vColor;
void main() {
  vec3 north = cross(night, east);
  mat3 tile = mat3(east, north, night);
  vec3 facing = view * night;
  vec3 point = view * (night * (1.0 + lift) + tile * position);
  // Tiles well past the edge would show through the gaps, so drop them.
  gl_Position = facing.z < -0.12 ? vec4(2.0, 2.0, 2.0, 1.0) : vec4(point.xy / ${VIEW_EXTENT.toFixed(2)}, -point.z * 0.5, 1.0);
  vNormal = view * (tile * normal);
  vColor = color;
}`;

const FRAGMENT_SHADER = `#version 300 es
precision mediump float;
in vec3 vNormal;
in vec3 vColor;
uniform vec3 light;
uniform vec3 shadow;
out vec4 pixel;
void main() {
  float lit = ${AMBIENT.toFixed(2)} + ${(1 - AMBIENT).toFixed(2)} * smoothstep(${DUSK_LINE.toFixed(2)}, ${FULL_LIGHT.toFixed(2)}, dot(normalize(vNormal), light));
  pixel = vec4(mix(shadow, vColor, lit), 1.0);
}`;

/** A square tile with rounded corners and a bevelled top, as position and normal triplets. */
function buildTile(): Float32Array {
  const radius = TILE_HALF * 0.3;
  const inner = TILE_HALF - radius;
  const outline: { x: number; y: number; nx: number; ny: number }[] = [];
  for (const [sx, sy, start] of [
    [1, 1, 0],
    [-1, 1, 1],
    [-1, -1, 2],
    [1, -1, 3],
  ]) {
    for (let step = 0; step <= CORNER_STEPS; step++) {
      const angle = ((start + step / CORNER_STEPS) * Math.PI) / 2;
      const [nx, ny] = [Math.cos(angle), Math.sin(angle)];
      outline.push({ x: sx * inner + nx * radius, y: sy * inner + ny * radius, nx, ny });
    }
  }

  const bevel = TILE_THICKNESS * 0.4;
  const data: number[] = [];
  const push = (x: number, y: number, z: number, nx: number, ny: number, nz: number) => data.push(x, y, z, nx, ny, nz);

  outline.forEach((a, index) => {
    const b = outline[(index + 1) % outline.length];
    const inset = 1 - bevel / TILE_HALF;
    const top = TILE_THICKNESS;
    const edge = TILE_THICKNESS - bevel;
    push(0, 0, top, 0, 0, 1);
    push(a.x * inset, a.y * inset, top, 0, 0, 1);
    push(b.x * inset, b.y * inset, top, 0, 0, 1);

    const quad = (z0: number, z1: number, scale: number, nz: number) => {
      push(a.x, a.y, z0, a.nx, a.ny, nz);
      push(b.x, b.y, z0, b.nx, b.ny, nz);
      push(b.x * scale, b.y * scale, z1, b.nx, b.ny, nz);
      push(a.x, a.y, z0, a.nx, a.ny, nz);
      push(b.x * scale, b.y * scale, z1, b.nx, b.ny, nz);
      push(a.x * scale, a.y * scale, z1, a.nx, a.ny, nz);
    };
    quad(edge, top, inset, 1);
    quad(0, edge, 1, 0);
  });
  return new Float32Array(data);
}

/** Design tokens are OKLCH, which WebGL cannot read, so let a canvas convert them. */
function readColors(element: Element, tokens: string[]): number[][] {
  const style = getComputedStyle(element);
  const context = new OffscreenCanvas(1, 1).getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("No 2D canvas to read colours with");
  return tokens.map((token) => {
    context.fillStyle = style.getPropertyValue(token);
    context.fillRect(0, 0, 1, 1);
    return [...context.getImageData(0, 0, 1, 1).data.slice(0, 3)].map((channel) => channel / 255);
  });
}

function createProgram(gl: WebGL2RenderingContext) {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX_SHADER],
    [gl.FRAGMENT_SHADER, FRAGMENT_SHADER],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) throw new Error("WebGL could not create a shader");
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(`WebGL program failed: ${gl.getProgramInfoLog(program)}`);
  return program;
}

export type MoonScene = {
  /** Where the moon is turned right now, for finding the night under a pointer. */
  getView: () => View;
  /** Raises a night and its neighbours, or settles them all. */
  focus: (index: number | null) => void;
  /** Turns a night to the front. */
  turnTo: (index: number) => void;
  /** Turns by an angle. `release` keeps the last movement going as momentum. */
  drag: (yaw: number, pitch: number) => void;
  release: () => void;
  setSpinning: (spinning: boolean) => void;
  /** Reads the design tokens again, after the theme changed. */
  refreshColors: () => void;
  dispose: () => void;
};

type MoonSceneOptions = {
  nights: readonly Vector[];
  levels: readonly number[];
  /** Marked in the colour of waking, until it holds a recorded night. */
  todayIndex: number | undefined;
  view: View;
  spinning: boolean;
  reducedMotion: boolean;
  /** Called after the first frame is on screen. */
  onReady: () => void;
  /** Called when the browser takes the graphics context away. */
  onLost: () => void;
};

/** Draws only while something moves and the moon is on screen. */
export function createMoonScene(canvas: HTMLCanvasElement, options: MoonSceneOptions): MoonScene {
  const { nights, levels, todayIndex, reducedMotion, onReady, onLost } = options;
  const gl = canvas.getContext("webgl2", { antialias: true, alpha: true, powerPreference: "low-power" });
  if (!gl) throw new Error("WebGL 2 is not available");

  const program = createProgram(gl);
  /** The colour of the unlit side, and of every night. */
  function currentColors() {
    const blanks = Array.from({ length: BLANK_SHADES }, (_, shade) => `--moon-blank-${shade}`);
    const [shadow, waking, ...rest] = readColors(canvas, ["--moon-shadow", "--waking", ...blanks, ...[1, 2, 3, 4, 5].map((level) => `--heat-${level}`)]);
    const colorOf = (level: number, index: number) => {
      if (level > 0) return rest[BLANK_SHADES + level - 1];
      return index === todayIndex ? waking : rest[blankShade(index)];
    };
    return { shadow, nightColors: new Float32Array(levels.flatMap(colorOf)) };
  }
  const { shadow, nightColors } = currentColors();

  const attribute = (name: string, data: Float32Array, size: number, stride: number, offset: number, perNight: boolean, usage: number = gl.STATIC_DRAW) => {
    const buffer = gl.createBuffer();
    const location = gl.getAttribLocation(program, name);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, usage);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, size, gl.FLOAT, false, stride, offset);
    gl.vertexAttribDivisor(location, perNight ? 1 : 0);
    return buffer;
  };

  const tile = buildTile();
  const vertexCount = tile.length / 6;
  attribute("position", tile, 3, 24, 0, false);
  attribute("normal", tile, 3, 24, 12, false);
  attribute("night", new Float32Array(nights.flat()), 3, 0, 0, true);
  attribute("east", new Float32Array(nights.flatMap((night) => tileAxes(night).east)), 3, 0, 0, true);
  const colorBuffer = attribute("color", nightColors, 3, 0, 0, true);
  const lifts = new Float32Array(nights.length);
  const liftBuffer = attribute("lift", lifts, 1, 0, 0, true, gl.DYNAMIC_DRAW);

  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  gl.uniform3fv(gl.getUniformLocation(program, "light"), LIGHT);
  const shadowUniform = gl.getUniformLocation(program, "shadow");
  gl.uniform3fv(shadowUniform, shadow);
  const viewUniform = gl.getUniformLocation(program, "view");

  let { yaw, pitch } = options.view;
  let destination: View | null = null;
  let momentum = 0;
  let dragging = false;
  let spinning = options.spinning;
  let focused: number | null = null;
  let onScreen = false;
  let frame = 0;
  let previous = 0;
  let wave = reducedMotion ? 1 : 0;
  let ready = false;

  function updateLifts(seconds: number) {
    let moving = false;
    const ease = reducedMotion ? 1 : 1 - Math.exp(-seconds * 12);
    nights.forEach((night, index) => {
      let target = 0;
      if (focused !== null) target = FOCUS_LIFT * Math.exp((dot(night, nights[focused]) - 1) / FOCUS_SPREAD);
      if (wave < 1) {
        const distance = index / nights.length - (wave * 1.3 - 0.15);
        target += WAVE_LIFT * Math.exp(-(distance * distance) / 0.004);
      }
      const next = lifts[index] + (target - lifts[index]) * ease;
      if (Math.abs(target - next) > 0.0005) moving = true;
      lifts[index] = next;
    });
    return moving;
  }

  function updateView(seconds: number) {
    if (destination) {
      const ease = reducedMotion ? 1 : 1 - Math.exp(-seconds * 8);
      // The short way round.
      const turn = Math.atan2(Math.sin(destination.yaw - yaw), Math.cos(destination.yaw - yaw));
      yaw += turn * ease;
      pitch += (destination.pitch - pitch) * ease;
      if (Math.abs(turn) + Math.abs(destination.pitch - pitch) < 0.002) destination = null;
      return true;
    }
    if (dragging) return false;
    if (Math.abs(momentum) > 0.02) {
      yaw += momentum * seconds;
      momentum *= Math.exp(-seconds * 3);
      return true;
    }
    if (spinning && focused === null) {
      yaw += SPIN_SPEED * seconds;
      return true;
    }
    return false;
  }

  function resize() {
    const ratio = Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO);
    const size = Math.round(canvas.clientWidth * ratio);
    if (canvas.width === size && canvas.height === size) return;
    canvas.width = size;
    canvas.height = size;
    gl?.viewport(0, 0, size, size);
  }

  function draw(time: number) {
    frame = 0;
    if (!gl || !onScreen) return;
    const seconds = previous ? Math.min((time - previous) / 1000, 0.05) : 0.016;
    previous = time;

    const waving = wave < 1;
    if (waving) wave = Math.min(1, wave + seconds / WAVE_SECONDS);
    const viewMoving = updateView(seconds);
    const liftsMoving = updateLifts(seconds);

    resize();
    const [cosYaw, sinYaw, cosPitch, sinPitch] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
    gl.uniformMatrix3fv(viewUniform, false, [cosYaw, sinYaw * sinPitch, -sinYaw * cosPitch, 0, cosPitch, sinPitch, sinYaw, -cosYaw * sinPitch, cosYaw * cosPitch]);
    gl.bindBuffer(gl.ARRAY_BUFFER, liftBuffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, lifts);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, vertexCount, nights.length);

    if (!ready) {
      ready = true;
      onReady();
    }
    if (viewMoving || liftsMoving || waving) wake();
    else previous = 0;
  }

  function wake() {
    if (!frame && onScreen) frame = requestAnimationFrame(draw);
  }

  const visibility = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    previous = 0;
    wake();
  });
  visibility.observe(canvas);
  const sizing = new ResizeObserver(wake);
  sizing.observe(canvas);
  canvas.addEventListener("webglcontextlost", onLost);

  return {
    getView: () => ({ yaw, pitch }),
    focus(index) {
      if (focused === index) return;
      focused = index;
      wake();
    },
    turnTo(index) {
      const facing = viewFacing(nights[index]);
      destination = { yaw: facing.yaw, pitch: Math.max(-MAX_PITCH, Math.min(MAX_PITCH, facing.pitch)) };
      momentum = 0;
      wake();
    },
    drag(yawChange, pitchChange) {
      dragging = true;
      destination = null;
      yaw += yawChange;
      pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, pitch + pitchChange));
      // Per second, assuming one pointer event a frame.
      momentum = reducedMotion ? 0 : yawChange * 60;
      wake();
    },
    release() {
      dragging = false;
      wake();
    },
    setSpinning(next) {
      spinning = next;
      wake();
    },
    refreshColors() {
      const next = currentColors();
      gl.uniform3fv(shadowUniform, next.shadow);
      gl.bindBuffer(gl.ARRAY_BUFFER, colorBuffer);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, next.nightColors);
      wake();
    },
    dispose() {
      cancelAnimationFrame(frame);
      onScreen = false;
      visibility.disconnect();
      sizing.disconnect();
      canvas.removeEventListener("webglcontextlost", onLost);
      gl.deleteProgram(program);
    },
  };
}
