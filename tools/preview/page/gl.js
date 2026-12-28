/** Small helpers over WebGL2 and matrices, which are column by column. */
export function program(gl, vertex, fragment) {
  const p = gl.createProgram();
  for (const [kind, text] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const s = gl.createShader(kind);
    gl.shaderSource(s, text);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const at = {};
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
    const name = gl.getActiveUniform(p, i).name.replace('[0]', '');
    at[name] = gl.getUniformLocation(p, name);
  }
  return { p, at };
}

export function times(a, b) {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++)
    o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  return o;
}

/** Nearest is 1 and endlessly far is 0 when `reversed`, which keeps far hills from flickering through each other. */
export function lens(fov, aspect, near, far, reversed) {
  const f = 1 / Math.tan(fov / 2);
  const a = reversed ? 0 : (far + near) / (near - far), b = reversed ? near : 2 * far * near / (near - far);
  return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, a, -1, 0, 0, b, 0]);
}

/** Turns the world so that `look` (0 north, 90 east) and `tilt` degrees up are straight ahead. */
export function turn(look, tilt) {
  const l = look * Math.PI / 180, t = tilt * Math.PI / 180;
  const ahead = [Math.sin(l) * Math.cos(t), Math.sin(t), -Math.cos(l) * Math.cos(t)];
  const right = [Math.cos(l), 0, Math.sin(l)];
  const up = [right[1] * ahead[2] - right[2] * ahead[1], right[2] * ahead[0] - right[0] * ahead[2], right[0] * ahead[1] - right[1] * ahead[0]];
  return {
    ahead, right, up,
    view: new Float32Array([right[0], up[0], -ahead[0], 0, right[1], up[1], -ahead[1], 0, right[2], up[2], -ahead[2], 0, 0, 0, 0, 1]),
    back: (fov, aspect) => {
      const y = Math.tan(fov / 2), x = y * aspect;
      return new Float32Array([...right.map(v => v * x), 0, ...up.map(v => v * y), 0, ...ahead, 0, 0, 0, 0, 1]);
    },
  };
}
