import type { WaterWaveField } from './waveField';

const VERTEX_SHADER_SOURCE = `
  attribute vec2 a_position;
  varying vec2 v_uv;
  void main() {
    v_uv = a_position * 0.5 + 0.5;
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER_SOURCE = `
  precision highp float;

  varying vec2 v_uv;

  uniform vec2 u_resolution;
  uniform float u_time;
  uniform float u_night;
  uniform float u_backdropAspect;
  uniform float u_hasBackdrop;
  uniform sampler2D u_backdrop;
  uniform sampler2D u_koiTex;
  uniform sampler2D u_waveTex;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float causticLayer(vec2 uv, float time) {
    vec2 p = mod(uv * 6.2831853, 6.2831853) - 250.0;
    vec2 i = p;
    float c = 1.0;
    float inten = 0.005;

    for (int n = 0; n < 3; n++) {
      float t = time * (1.0 - (3.0 / float(n + 1)));
      i = p + vec2(
        cos(t - i.x) + sin(t + i.y),
        sin(t - i.y) + cos(t + i.x)
      );
      c += 1.0 / length(vec2(
        p.x / (sin(i.x + t) / inten),
        p.y / (cos(i.y + t) / inten)
      ));
    }
    c /= 3.0;
    c = 1.17 - pow(c, 1.4);
    return pow(abs(c), 8.0);
  }

  vec2 computeCoverUv(vec2 screenUv, float screenAspect, float imgAspect) {
    vec2 centered = screenUv - 0.5;
    if (screenAspect > imgAspect) {
      centered.y *= imgAspect / screenAspect;
    } else {
      centered.x *= screenAspect / imgAspect;
    }
    return centered + 0.5;
  }

  void main() {
    float screenAspect = u_resolution.x / max(u_resolution.y, 1.0);
    // screenUv: (0,0) top-left -> (1,1) bottom-right, matching Canvas2D
    vec2 screenUv = vec2(v_uv.x, 1.0 - v_uv.y);
    vec2 bgUv = computeCoverUv(screenUv, screenAspect, max(u_backdropAspect, 0.1));

    // Sample fluid heightfield & surface slopes
    vec4 waveSample = texture2D(u_waveTex, screenUv);
    float waveH = waveSample.r - 0.5;
    vec2 waveSlope = (waveSample.gb - 0.5) * 2.0;

    // Gentle ambient water micro-breeze
    vec2 aspectUv = vec2(screenUv.x * screenAspect, screenUv.y);
    vec2 breezeSlope = vec2(
      cos(aspectUv.x * 11.0 + u_time * 0.9) * 0.03 + sin(aspectUv.y * 8.0 - u_time * 0.7) * 0.025,
      sin(aspectUv.y * 10.5 - u_time * 0.85) * 0.03 + cos(aspectUv.x * 7.5 + u_time * 0.65) * 0.025
    );

    vec3 rawBg = u_hasBackdrop > 0.5
      ? texture2D(u_backdrop, clamp(bgUv, 0.001, 0.999)).rgb
      : vec3(0.32, 0.76, 0.86);

    // Detect open turquoise water vs dry flowers/mossy rock tops
    float cyanLead = min(rawBg.b - rawBg.r, rawBg.g - rawBg.r * 0.94);
    float colorWaterMask = smoothstep(0.015, 0.14, cyanLead);
    // Protect corners where framing flowers overlap
    float cornerDist = length((screenUv - vec2(0.5, 0.5)) * vec2(0.86, 0.96));
    float basinMask = smoothstep(0.62, 0.34, cornerDist);
    float waterMask = clamp(max(colorWaterMask, basinMask * 0.65) * smoothstep(0.68, 0.44, cornerDist * 0.92), 0.0, 1.0);

    vec2 totalSlope = (waveSlope * 1.55 + breezeSlope) * waterMask;
    // Stronger refraction makes active swipes read like curved glass laid over the pond.
    vec2 refractOffset = totalSlope * 0.036;

    // Broad, slow currents keep idle water alive without making the shoreline
    // or animals appear to slide. Two crossing waves avoid a mechanical loop.
    vec2 naturalFlow = vec2(
      sin(screenUv.y * 8.0 + u_time * 0.58) +
        sin(screenUv.x * 4.5 - u_time * 0.38) * 0.55 +
        sin((screenUv.x + screenUv.y) * 10.0 + u_time * 0.27) * 0.28,
      cos(screenUv.x * 7.0 - u_time * 0.52) +
        cos(screenUv.y * 5.2 + u_time * 0.34) * 0.52 +
        cos((screenUv.x - screenUv.y) * 9.0 - u_time * 0.24) * 0.26
    ) * 0.0052 * waterMask;

    // Refract both pond bed and submerged koi fish
    vec2 refractedBgUv = clamp(bgUv + refractOffset + naturalFlow, 0.001, 0.999);
    vec2 refractedKoiUv = clamp(screenUv + refractOffset * 1.2 + naturalFlow * 0.55, 0.001, 0.999);

    vec3 bgCol = u_hasBackdrop > 0.5
      ? texture2D(u_backdrop, refractedBgUv).rgb
      : rawBg;

    vec4 koiSample = texture2D(u_koiTex, refractedKoiUv);
    // Tuck koi cleanly underneath framing hydrangeas & dry rocks
    float koiVisibility = smoothstep(0.12, 0.52, waterMask);
    float koiAlpha = koiSample.a * koiVisibility;
    // Un-premultiply safely & subtly absorb into surrounding pond water color
    vec3 koiRgb = koiSample.a > 0.005 ? koiSample.rgb / koiSample.a : vec3(0.0);
    koiRgb = mix(koiRgb, bgCol * 1.05, 0.14);
    koiRgb *= mix(1.0, 0.66, u_night);
    vec3 sceneCol = mix(bgCol, koiRgb, koiAlpha);

    // Subtle live animated caustics passing OVER both pond floor and koi
    vec2 cUv = aspectUv * 0.58 + refractOffset * 2.2 + naturalFlow * 1.5 + vec2(u_time * 0.022, u_time * 0.013);
    float c1 = causticLayer(cUv, u_time * 0.58);
    float c2 = causticLayer(cUv * 0.72 - vec2(u_time * 0.018, 0.0), u_time * 0.4);
    float causticVal = (c1 * 0.65 + c2 * 0.35) * waterMask;
    // Wave convergence brightens caustics slightly
    causticVal *= (1.0 + clamp(-waveH * 2.2, -0.25, 0.65));

    vec3 dayCausticTint = vec3(1.0, 0.93, 0.72);
    vec3 nightCausticTint = vec3(0.45, 0.74, 0.98);
    sceneCol += mix(dayCausticTint, nightCausticTint, u_night) * causticVal * mix(0.22, 0.09, u_night);

    // Specular sun/moon reflections on active wave slopes
    vec3 N = normalize(vec3(-totalSlope.x * 2.8, -totalSlope.y * 2.8, 1.0));
    vec3 L = normalize(vec3(-0.48, -0.52, 0.70));
    vec3 V = vec3(0.0, 0.0, 1.0);
    vec3 H = normalize(L + V);
    float spec = pow(max(dot(N, H), 0.0), 30.0) * waterMask;
    // Broad glass-like reflection across moving wave slopes
    float slopeMagnitude = length(waveSlope);
    float rippleActivity = smoothstep(0.018, 0.28, slopeMagnitude) * waterMask;
    vec3 specCol = mix(vec3(1.0, 0.94, 0.76), vec3(0.68, 0.85, 1.0), u_night);
    sceneCol += specCol * spec * (0.32 + rippleActivity * 0.82);

    // Focused warm-white sparkles suggest direct sunlight catching the wave
    // crests. A soft diagonal band keeps the effect natural and directional.
    float sunBand = exp(-pow((screenUv.x + screenUv.y * 0.34 - 0.68) * 2.1, 2.0));
    float sunFacet = pow(max(dot(N, normalize(vec3(-0.34, -0.42, 0.84))), 0.0), 64.0);
    float sunTwinkle = 0.72 + sin(u_time * 1.8 + screenUv.x * 38.0 + screenUv.y * 27.0) * 0.28;
    float sunGlint = sunBand * sunFacet * sunTwinkle * waterMask * (1.0 - u_night);
    sceneCol += vec3(1.0, 0.88, 0.58) * sunGlint * 0.58;
    float glassSheen = pow(max(0.0, dot(normalize(totalSlope + vec2(0.0001)), normalize(vec2(-0.72, -0.34)))), 2.0);
    sceneCol += specCol * rippleActivity * glassSheen * 0.27;

    // Paired highlight/shadow edges give the moving distortion thickness and clarity.
    float glassEdge = smoothstep(0.025, 0.16, slopeMagnitude) * (1.0 - smoothstep(0.34, 0.72, slopeMagnitude));
    float litEdge = max(0.0, dot(normalize(waveSlope + vec2(0.0001)), normalize(vec2(-0.78, -0.42))));
    float shadowEdge = max(0.0, dot(normalize(waveSlope + vec2(0.0001)), normalize(vec2(0.78, 0.42))));
    sceneCol += specCol * glassEdge * litEdge * waterMask * 0.32;
    sceneCol *= 1.0 - glassEdge * shadowEdge * waterMask * 0.045;
    // A restrained blue-white tint suggests a polished translucent surface.
    sceneCol = mix(sceneCol, sceneCol * vec3(0.92, 1.025, 1.07), rippleActivity * 0.15);

    // Smooth Day -> Moonlit Night color grading
    if (u_night > 0.005) {
      float lum = dot(sceneCol, vec3(0.299, 0.587, 0.114));
      vec3 nightShadow = vec3(0.03, 0.08, 0.20);
      vec3 nightMid = vec3(0.14, 0.30, 0.52);
      vec3 nightBright = vec3(0.62, 0.78, 0.98);
      vec3 gradedNight = mix(nightShadow, nightMid, smoothstep(0.08, 0.62, lum));
      gradedNight = mix(gradedNight, nightBright, smoothstep(0.62, 1.0, lum));
      // Preserve hints of hydrangea/koi hue under moonlight
      gradedNight = mix(gradedNight, sceneCol * vec3(0.32, 0.44, 0.72), 0.45);
      // Dry shoreline flowers and leaves catch cool moonlight instead of
      // disappearing into the water's deeper blue grade.
      vec3 moonlitDry = sceneCol * vec3(0.48, 0.5, 0.68) + vec3(0.014, 0.02, 0.05);
      float dryMask = 1.0 - smoothstep(0.18, 0.58, waterMask);
      gradedNight = mix(gradedNight, moonlitDry, dryMask * 0.38);
      // The night backdrop already contains the main cinematic color grade.
      sceneCol = mix(sceneCol, gradedNight, u_night * 0.14);
    }

    gl_FragColor = vec4(clamp(sceneCol, 0.0, 1.0), 1.0);
  }
`;

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function createLinearTexture(gl: WebGLRenderingContext): WebGLTexture | null {
  const tex = gl.createTexture();
  if (!tex) return null;
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  return tex;
}

export class WaterShaderRenderer {
  private gl: WebGLRenderingContext;
  private program: WebGLProgram;
  private uResolution: WebGLUniformLocation | null;
  private uTime: WebGLUniformLocation | null;
  private uNight: WebGLUniformLocation | null;
  private uBackdropAspect: WebGLUniformLocation | null;
  private uHasBackdrop: WebGLUniformLocation | null;
  private uBackdrop: WebGLUniformLocation | null;
  private uKoiTex: WebGLUniformLocation | null;
  private uWaveTex: WebGLUniformLocation | null;

  private backdropTex: WebGLTexture | null;
  private koiTex: WebGLTexture | null;
  private waveTex: WebGLTexture | null;

  private backdropAspect = 16 / 9;
  private hasBackdrop = false;

  private constructor(gl: WebGLRenderingContext, program: WebGLProgram) {
    this.gl = gl;
    this.program = program;
    this.uResolution = gl.getUniformLocation(program, 'u_resolution');
    this.uTime = gl.getUniformLocation(program, 'u_time');
    this.uNight = gl.getUniformLocation(program, 'u_night');
    this.uBackdropAspect = gl.getUniformLocation(program, 'u_backdropAspect');
    this.uHasBackdrop = gl.getUniformLocation(program, 'u_hasBackdrop');
    this.uBackdrop = gl.getUniformLocation(program, 'u_backdrop');
    this.uKoiTex = gl.getUniformLocation(program, 'u_koiTex');
    this.uWaveTex = gl.getUniformLocation(program, 'u_waveTex');

    this.backdropTex = createLinearTexture(gl);
    this.koiTex = createLinearTexture(gl);
    this.waveTex = createLinearTexture(gl);

    // Initialize 1x1 transparent koi texture & neutral backdrop placeholder
    if (this.backdropTex) {
      gl.bindTexture(gl.TEXTURE_2D, this.backdropTex);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        1,
        1,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        new Uint8Array([80, 195, 220, 255])
      );
    }
    if (this.koiTex) {
      gl.bindTexture(gl.TEXTURE_2D, this.koiTex);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        1,
        1,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        new Uint8Array([0, 0, 0, 0])
      );
    }
  }

  static create(canvas: HTMLCanvasElement): WaterShaderRenderer | null {
    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      powerPreference: 'high-performance',
    });
    if (!gl) return null;

    const vert = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_SOURCE);
    const frag = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SOURCE);
    if (!vert || !frag) return null;

    const program = gl.createProgram();
    if (!program) return null;
    gl.attachShader(program, vert);
    gl.attachShader(program, frag);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return null;
    }

    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const aPos = gl.getAttribLocation(program, 'a_position');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    return new WaterShaderRenderer(gl, program);
  }

  setBackdropImage(img: HTMLImageElement): void {
    if (!this.backdropTex) return;
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.backdropTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    this.backdropAspect = img.naturalWidth / Math.max(1, img.naturalHeight);
    this.hasBackdrop = true;
  }

  resize(width: number, height: number): void {
    this.gl.viewport(0, 0, width, height);
  }

  render(
    width: number,
    height: number,
    timeSec: number,
    nightAmount: number,
    koiCanvas: HTMLCanvasElement,
    waveField: WaterWaveField
  ): void {
    const gl = this.gl;
    gl.useProgram(this.program);

    if (this.uResolution) gl.uniform2f(this.uResolution, width, height);
    if (this.uTime) gl.uniform1f(this.uTime, timeSec);
    if (this.uNight) gl.uniform1f(this.uNight, nightAmount);
    if (this.uBackdropAspect) gl.uniform1f(this.uBackdropAspect, this.backdropAspect);
    if (this.uHasBackdrop) gl.uniform1f(this.uHasBackdrop, this.hasBackdrop ? 1 : 0);

    // Texture unit 0: pond backdrop
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.backdropTex);
    if (this.uBackdrop) gl.uniform1i(this.uBackdrop, 0);

    // Texture unit 1: live offscreen koi layer
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.koiTex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, koiCanvas);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 0);
    if (this.uKoiTex) gl.uniform1i(this.uKoiTex, 1);

    // Texture unit 2: live 2D fluid wave heightfield
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, this.waveTex);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      waveField.cols,
      waveField.rows,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      waveField.textureData
    );
    if (this.uWaveTex) gl.uniform1i(this.uWaveTex, 2);

    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }
}
