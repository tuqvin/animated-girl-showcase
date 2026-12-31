import type { FilmFrame } from "./filmTimeline";
import { birthOf } from "./filmTimeline";
import { ART_H, ART_W } from "./imageProcessing";
import type { Portrait } from "./portrait";
import { PAD_EM, ROW_EM, seededRandom } from "./typographyEngine";

const VERT = `#version 300 es
in vec2 corner;
in vec4 rect;
in vec4 uvs;
in vec4 traits; // birth, tone, row height, morph delay
uniform vec3 camera;
uniform float aspect, spread, morph, pxPerUnit;
out vec2 uv; out vec2 world; out float shown; out float tone; out float turned; out float px;
void main() {
  shown = smoothstep(traits.x, traits.x + 0.1, spread);
  turned = smoothstep(traits.w * 0.6, traits.w * 0.6 + 0.4, morph);
  tone = traits.y;
  px = traits.z * pxPerUnit;
  world = rect.xy + rect.zw * corner;
  uv = mix(uvs.xy, uvs.zw, corner);
  vec2 drift = vec2(tone - 0.5, traits.w - 0.5) * traits.z * 5.0 * (1.0 - shown);
  vec2 p = (world + drift - camera.xy) / camera.z * 2.0;
  gl_Position = vec4(p.x, -p.y * aspect, 0.0, 1.0);
  if (shown <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`;

const FRAG = `#version 300 es
precision highp float;
in vec2 uv; in vec2 world; in float shown; in float tone; in float turned; in float px;
uniform sampler2D atlas, mono, photo;
uniform vec2 size;
uniform vec3 touch; // x, y, strength
uniform float touchRadius, share, light, glowUp;
out vec4 color;
void main() {
  float letter = texture(atlas, uv).a;
  float halo = textureLod(atlas, uv, 4.6).a;
  // Letters a few pixels tall average into a grey; lift them so the tones survive.
  float lift = mix(2.1, 1.0, smoothstep(3.0, 18.0, px));
  vec2 at = world / size;
  vec4 ink = texture(mono, at);
  vec4 own = texture(photo, at);
  float d = distance(world, touch.xy) / touchRadius;
  float k = exp(-d * d) * touch.z;
  vec3 warm = mix(own.rgb * vec3(1.16, 0.98, 0.84), own.rgb, light);
  ink.rgb = mix(ink.rgb, warm, k);
  ink.a = mix(ink.a, own.a, k);
  vec3 gold = tone < 0.34 ? vec3(1.0, 0.74, 0.40) : tone < 0.6 ? vec3(0.93, 0.56, 0.42) : tone < 0.85 ? vec3(0.96, 0.84, 0.52) : vec3(1.0, 0.94, 0.84);
  float bright = 0.4 + 0.6 * fract(tone * 37.0);
  vec4 c = mix(vec4(gold, bright), ink, turned);
  float wash = mix(0.34, 0.2 + 0.3 * k, turned) + glowUp;
  float a = clamp(letter * lift * c.a + halo * wash * c.a * (1.0 - letter), 0.0, 1.0) * shown * share;
  vec3 rgb = mix(c.rgb, mix(c.rgb, vec3(1.0, 0.5, 0.2), 0.6), (1.0 - letter) * (1.0 - turned));
  color = vec4(rgb * a, a);
}`;

/** Draws the portrait's words with the GPU, so 15,000 of them can move at once. */
export class PortraitStage {
  readonly canvas: HTMLCanvasElement;
  private gl: WebGL2RenderingContext;
  private program: WebGLProgram;
  private uniforms = new Map<string, WebGLUniformLocation | null>();
  private buffer: WebGLBuffer;
  private textures: WebGLTexture[] = [];
  private portrait: Portrait | null = null;
  private births: number[] = [];
  private last: { x: number; y: number; w: number } | null = null;

  constructor(canvas: HTMLCanvasElement) {
    const gl = canvas.getContext("webgl2", { antialias: false, alpha: false });
    if (!gl) throw new Error("WebGL is unavailable");
    this.canvas = canvas;
    this.gl = gl;
    const program = gl.createProgram();
    for (const [type, src] of [
      [gl.VERTEX_SHADER, VERT],
      [gl.FRAGMENT_SHADER, FRAG],
    ] as const) {
      const shader = gl.createShader(type);
      if (!shader) throw new Error("WebGL is unavailable");
      gl.shaderSource(shader, src);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
        throw new Error(gl.getShaderInfoLog(shader) ?? "Shader error");
      gl.attachShader(program, shader);
    }
    ["corner", "rect", "uvs", "traits"].forEach((n, i) => gl.bindAttribLocation(program, i, n));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error("Shader link error");
    this.program = program;
    gl.useProgram(program);
    const quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    for (let i = 0; i < 3; i++) {
      gl.enableVertexAttribArray(i + 1);
      gl.vertexAttribPointer(i + 1, 4, gl.FLOAT, false, 48, i * 16);
      gl.vertexAttribDivisor(i + 1, 1);
    }
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  private u(name: string) {
    if (!this.uniforms.has(name)) this.uniforms.set(name, this.gl.getUniformLocation(this.program, name));
    return this.uniforms.get(name) ?? null;
  }

  setPortrait(p: Portrait) {
    const gl = this.gl;
    const newAtlas = this.portrait?.atlas !== p.atlas;
    this.portrait = p;
    this.last = null;
    const random = seededRandom(7);
    const cx = p.start.x + p.start.w / 2;
    const cy = p.start.y + p.start.h / 2;
    const data = new Float32Array(p.words.length * 12);
    this.births = [];
    p.words.forEach((w, i) => {
      const m = p.atlas.metrics[w.lang];
      const uv = p.atlas.uv[w.lang];
      if (!m || !uv) return;
      const em = w.h / ROW_EM;
      const padX = (PAD_EM * w.w) / m.width;
      const d = Math.hypot(w.x + w.w / 2 - cx, w.y + w.h / 2 - cy);
      const birth = w === p.start ? -1 : birthOf(d, random());
      this.births.push(birth);
      data.set(
        [
          w.x - padX, w.y - PAD_EM * em, w.w + 2 * padX, w.h + 2 * PAD_EM * em,
          ...uv,
          birth, w === p.start ? 0.99 : random(), w.h, Math.min(1, (d / 900) * 0.6 + random() * 0.4),
        ],
        i * 12,
      );
    });
    this.births.sort((a, b) => a - b);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);

    const texture = (unit: number, fill: () => void, mip: boolean) => {
      const old = this.textures[unit];
      if (old) gl.deleteTexture(old);
      const tex = gl.createTexture();
      this.textures[unit] = tex;
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      fill();
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
      if (mip) gl.generateMipmap(gl.TEXTURE_2D);
    };
    if (newAtlas)
      texture(0, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, p.atlas.canvas), true);
    const map = (px: Uint8ClampedArray<ArrayBuffer>) => () =>
      gl.texImage2D(
        gl.TEXTURE_2D, 0, gl.RGBA, p.ink.width, p.ink.height, 0, gl.RGBA, gl.UNSIGNED_BYTE,
        new Uint8Array(px.buffer),
      );
    texture(1, map(p.ink.mono), false);
    texture(2, map(p.ink.color), false);
  }

  /** How many words have appeared. */
  countAt(spread: number): number {
    let lo = 0;
    let hi = this.births.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if ((this.births[mid] ?? 1) < spread) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  }

  resize(cssW: number, cssH: number) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(cssW * dpr));
    const h = Math.max(1, Math.round(cssH * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
  }

  render(f: FilmFrame) {
    const { gl, portrait: p } = this;
    if (!p) return;
    const { width, height } = this.canvas;
    const cam = f.camera;
    gl.viewport(0, 0, width, height);
    const night = [18, 10, 7];
    const bg = p.background.map((c, i) => ((night[i] ?? 0) + (c - (night[i] ?? 0)) * f.morph) / 255);
    gl.clearColor(bg[0] ?? 0, bg[1] ?? 0, bg[2] ?? 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1i(this.u("atlas"), 0);
    gl.uniform1i(this.u("mono"), 1);
    gl.uniform1i(this.u("photo"), 2);
    gl.uniform2f(this.u("size"), ART_W, ART_H);
    gl.uniform1f(this.u("aspect"), width / height);
    gl.uniform1f(this.u("spread"), Math.max(0, f.spread) * 1.1);
    gl.uniform1f(this.u("morph"), f.morph);
    gl.uniform1f(this.u("light"), p.light ? 1 : 0);
    gl.uniform3f(this.u("touch"), f.touch.x, f.touch.y, f.touch.k);
    gl.uniform1f(this.u("touchRadius"), 90);
    gl.uniform1f(this.u("glowUp"), Math.max(0, 0.7 - f.spread * 1.6));

    // Fast camera moves are drawn a few times along their path: motion blur.
    const from = this.last ?? cam;
    const speed = Math.hypot(cam.x - from.x, cam.y - from.y) / cam.w + Math.abs(Math.log(cam.w / from.w));
    const steps = speed > 0.012 && speed < 0.6 ? 4 : 1;
    this.last = { ...cam };
    for (let i = 0; i < steps; i++) {
      const k = steps === 1 ? 1 : 0.25 + (0.75 * i) / (steps - 1);
      const w = from.w + (cam.w - from.w) * k;
      gl.uniform3f(this.u("camera"), from.x + (cam.x - from.x) * k, from.y + (cam.y - from.y) * k, w);
      gl.uniform1f(this.u("pxPerUnit"), width / w);
      gl.uniform1f(this.u("share"), steps === 1 ? 1 : 1.25 / steps);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, p.words.length);
    }
  }

  dispose() {
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
