/* ═══════════════════════════════════════════════════════════
   FUNDO DO INÍCIO · shader WebGL
   Fumaça verde que gira devagar e acelera quando o cursor se mexe.
   Lê window.heroState { mx, my, speed, hp } atualizado pelo main.js.
   Sem WebGL, o degradê do CSS continua por baixo.
   ═══════════════════════════════════════════════════════════ */
(() => {
  const canvas = document.getElementById('heroCanvas');
  if (!canvas || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl) return;

  const VERT = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;
  const FRAG = `
    precision highp float;
    uniform vec2 uRes;
    uniform float uTime;
    uniform float uSpin;
    uniform vec2 uMouse;
    uniform float uEnergy;

    float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float noise(vec2 p){
      vec2 i = floor(p), f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1,0)), u.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), u.x), u.y);
    }
    float fbm(vec2 p){
      float v = 0.0, a = 0.5;
      mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
      for (int i = 0; i < 5; i++){ v += a * noise(p); p = m * p; a *= 0.5; }
      return v;
    }
    mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

    void main(){
      vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
      vec2 m = vec2(uMouse.x, -uMouse.y);

      // Centro do redemoinho segue o cursor (atrás da cabeça)
      vec2 c = vec2(0.02, 0.12) + m * vec2(0.32, 0.22);
      vec2 d = p - c;
      float r = length(d);

      // Giro: mais forte perto do centro, acelera com o movimento do cursor
      float swirl = uSpin + (1.4 + uEnergy * 2.5) * exp(-r * 1.8);
      vec2 q = rot(swirl) * d;

      // Textura bem leve (só modula o tom, não desenha fumaça)
      vec2 w = vec2(fbm(q * 1.4 + uTime * 0.03), fbm(q * 1.4 - uTime * 0.025 + 5.2));
      float n = fbm(q * 1.1 + 1.6 * w + m * 0.3) - 0.5;

      // Base sólida e saturada (cores tiradas do fundo original da foto):
      // verde profundo no geral, foco verde-performance atrás/à esquerda
      vec2 lp = vec2(-0.30, -0.14) + m * 0.10;
      vec2 dl = (p - lp) * vec2(0.85, 1.0);
      float hot = exp(-dot(dl, dl) * 3.4);
      vec3 red    = vec3(0.00, 0.30, 0.17);
      vec3 orange = vec3(0.00, 0.78, 0.40);
      vec3 core   = vec3(0.48, 1.00, 0.30);
      vec3 col = mix(red, orange, smoothstep(0.05, 0.9, hot));
      col = mix(col, core, pow(hot, 3.0) * 0.35);

      // Textura sutil girando (±7%)
      col *= 1.0 + n * (0.10 + uEnergy * 0.06);

      // Brilho que segue o cursor
      col += vec3(0.25, 1.0, 0.55) * exp(-length(p - m * vec2(0.9, 0.5)) * 3.0) * (0.06 + 0.16 * uEnergy);

      // Vinheta + grão
      col *= mix(0.42, 1.0, smoothstep(1.4, 0.45, length((p - vec2(0.05, -0.05)) * vec2(0.72, 1.0))));
      col += (hash(gl_FragCoord.xy + fract(uTime) * 91.7) - 0.5) * 0.06;

      gl_FragColor = vec4(max(col, 0.0), 1.0);
    }`;

  const sh = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; }
    return s;
  };
  const vs = sh(gl.VERTEX_SHADER, VERT), fs = sh(gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return;
  const prog = gl.createProgram();
  gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const u = (n) => gl.getUniformLocation(prog, n);
  const uRes = u('uRes'), uTime = u('uTime'), uSpin = u('uSpin'), uMouse = u('uMouse'), uEnergy = u('uEnergy');

  // Meia resolução: o efeito é suave, então fica leve sem perder qualidade
  const resize = () => {
    const scale = Math.min(devicePixelRatio || 1, 2) * 0.5;
    const w = Math.max(1, Math.round(canvas.clientWidth * scale));
    const h = Math.max(1, Math.round(canvas.clientHeight * scale));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
  };
  addEventListener('resize', resize);
  resize();

  let spin = 0, energy = 0, last = performance.now(), shown = false;
  const t0 = last;
  const draw = (now) => {
    requestAnimationFrame(draw);
    const s = window.heroState || { mx: 0, my: 0, speed: 0, hp: 0 };
    if (s.hp >= 1 || document.hidden) { last = now; return; }
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    energy += (Math.min(s.speed * 6, 1.4) - energy) * 0.05;
    spin += dt * (0.07 + energy * 0.9);

    resize();
    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform1f(uTime, (now - t0) / 1000);
    gl.uniform1f(uSpin, spin);
    gl.uniform2f(uMouse, s.mx, s.my);
    gl.uniform1f(uEnergy, energy);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!shown) { shown = true; canvas.classList.add('on'); }
  };
  requestAnimationFrame(draw);
})();
