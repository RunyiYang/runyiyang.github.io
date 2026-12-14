// The studio is an illustrative scene. Each point stores 3 ten-bit coordinates,
// RGB, and an object class. Render on demand so the idle scene uses no frames.
(async () => {
  const studio = document.querySelector('.studio');
  const canvas = studio.querySelector('canvas');
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true });
  if (!gl) return;
  const response = await fetch('assets/home/studio.bin');
  if (!response.ok) return;
  const data = await response.arrayBuffer();
  const program = gl.createProgram();

  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }

  compile(gl.VERTEX_SHADER, `#version 300 es
    layout(location = 0) in uint packedPosition;
    layout(location = 1) in vec4 color;
    uniform vec2 angle;
    uniform vec2 scale;
    uniform float size;
    uniform int viewMode; // 0 appearance, 1 categories, 2 physical materials
    uniform bool drawBall;
    uniform vec4 contact; // world-space surface point and current clearance
    uniform float dropHeight;
    flat out int sphere;
    out vec4 paint;
    const vec3 classes[9] = vec3[](
      vec3(.56,.60,.82), vec3(.46,.79,.87), vec3(.97,.67,.26),
      vec3(.72,.19,.59), vec3(.22,.4,.92), vec3(.53,.28,.96),
      vec3(.15,.83,.62), vec3(.94,.28,.27), vec3(.99,.78,.23)
    );
    void main() {
      vec3 p = vec3(uvec3(packedPosition) >> uvec3(0,10,20) & 1023u) * (8./1023.) - 4.;
      sphere = 0;
      if (drawBall) {
        // Draw the ball and evenly spaced samples of its vertical path.
        sphere = gl_VertexID == 0 ? 1 : 0;
        float h = sphere == 1 ? contact.w : dropHeight * float(gl_VertexID) / 12.;
        p = contact.xyz + vec3(0., .14 + h, 0.);
        gl_PointSize = size * (sphere == 1 ? .28 : .037) / .029;
        paint = vec4(1.,.44,.08,1.);
        if (sphere == 0 && h < contact.w + .17) {
          gl_Position = vec4(2.,2.,2.,1.);
          return;
        }
      } else {
        int label = int(color.a * 255. + .5);
        int objectId = label & 127;
        bool loose = label >= 128;
        float jitter = fract(float(gl_VertexID)*.61803);
        gl_PointSize = size * (.74 + .51*jitter) * (loose ? .81 : 1.);
        float light = dot(color.rgb,vec3(.333));
        vec3 rgb = color.rgb;
        if (viewMode == 1) rgb = classes[objectId] * (.76 + light * .396);
        if (viewMode == 2) {
          // Keep the architecture subdued and distinguish the three test surfaces.
          rgb = vec3(.55,.64,.78) * (.59 + .82*light);
          if (objectId == 4) rgb = vec3(.13,.35,1.) * (.68 + light);
          if (objectId == 3) rgb = vec3(.03,.74,.62) * (.54 + 1.26*light);
          if (objectId == 2) rgb = vec3(.63,.43,1.) * (.43 + .82*light);
          if (abs(p.y - contact.y) < .024) {
            float d = distance(p.xz, contact.xz);
            float shadow = (1. - smoothstep(.02, .19 + .08 * contact.w, d)) / (1. + 2. * contact.w);
            rgb *= 1. - .82 * shadow;
            rgb = mix(rgb, vec3(1.,.61,.12), 1. - smoothstep(.012,.036,abs(d-.236)));
          }
        }
        paint = vec4(rgb, loose ? (viewMode == 2 ? .18 : .55) : 1.);
      }
      vec2 c = cos(angle), s = sin(angle);
      float z = dot(p.xz,vec2(s.x,c.x));
      vec2 xy = vec2(p.x*c.x-p.z*s.x, p.y*c.y-z*s.y);
      float depth = z*c.y+p.y*s.y;
      // Reserve space below the physical view for the surface controls.
      if (viewMode == 2) xy = xy * .91 + vec2(0.,.20);
      gl_Position = vec4(xy * scale, -depth * .16, 1.);
      if (viewMode == 2) gl_PointSize *= .91;
    }`);
  compile(gl.FRAGMENT_SHADER, `#version 300 es
    precision mediump float;
    in vec4 paint;
    flat in highp int sphere;
    out vec4 outputColor;
    void main() {
      vec2 uv = gl_PointCoord * 2. - 1.;
      if (dot(uv, uv) > 1.) discard;
      if (sphere == 1) {
        vec3 n = vec3(uv, sqrt(max(0., 1.-dot(uv,uv))));
        vec3 l = normalize(vec3(-.4,-.78,.53));
        float diffuse = max(dot(n,l),0.);
        float shine = pow(max(dot(n,normalize(l+vec3(0.,0.,1.))),0.),30.);
        vec3 orange = mix(vec3(.8,.13,.025),vec3(1.,.66,.08),sqrt(diffuse));
        outputColor = vec4(orange + .54*shine + .23*pow(1.-n.z,3.), 1.);
        return;
      }
      outputColor = vec4(paint.rgb*paint.a, paint.a);
    }`);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribIPointer(0, 1, gl.UNSIGNED_INT, 8, 0);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, true, 8, 4);
  gl.enable(gl.DEPTH_TEST);
  const uniform = key => gl.getUniformLocation(program, key);
  const angle = uniform('angle');
  const scale = uniform('scale');
  const size = uniform('size');
  const viewMode = uniform('viewMode');
  const contact = uniform('contact');
  const drawBall = uniform('drawBall');
  const controls = studio.querySelector('.drop-controls');
  const buttons = [...controls.querySelectorAll('button')];
  const modes = [...studio.querySelectorAll('[data-view]')];
  const points = studio.querySelector('.points');
  const count = (data.byteLength / 8).toLocaleString('en-US') + ' PTS';
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

  // Locations are in the studio's coordinate system (floor at y = -1.63).
  // Restitution values illustrate the same ball on different surfaces.
  const surfaces = {
    table: {position: [-.24, .5825 - 1.63, .37], restitution: .76},
    sofa:  {position: [-.36, .598 - 1.63, -1.25], restitution: .22},
    rug:   {position: [-1.04, .0365 - 1.63, 1.09], restitution: .44}
  };
  const height = 1.5, gravity = 9.81;
  gl.uniform1f(uniform('dropHeight'), height);
  let surface = 'table';
  let released = null;
  let view = 'rgb';

  // Solve the free fall and each rebound analytically, independent of frame rate.
  function clearance(now) {
    if (released === null) return 0;
    let t = Math.max(0, (now - released) / 1000);
    const fall = Math.sqrt(2 * height / gravity);
    if (t < fall) return height - .5 * gravity * t * t;
    t -= fall;
    const e = surfaces[surface].restitution;
    for (let rise = fall * e; rise > .03; rise *= e) {
      if (t < 2 * rise) return .5 * gravity * t * (2 * rise - t);
      t -= 2 * rise;
    }
    released = null;
    return 0;
  }
  function queueDraw() {
    if (!queued) requestAnimationFrame(draw);
    queued = true;
  }
  function drop(key, animate = true) {
    surface = key;
    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(button.dataset.surface === key));
    }
    points.textContent = '1.5 m drop  ·  e = ' + surfaces[key].restitution.toFixed(2);
    points.title = 'Illustrative coefficient of restitution. Higher values produce a higher bounce.';
    released = animate ? performance.now() : null;
    queueDraw();
  }
  function changeView(next) {
    view = next;
    for (const button of modes) {
      button.setAttribute('aria-pressed', String(button.dataset.view === next));
    }
    controls.hidden = next !== 'physical';
    gl.uniform1i(viewMode, next === 'physical' ? 2 : next === 'semantic' ? 1 : 0);
    if (next === 'physical') drop(surface, !reduceMotion.matches);
    else {
      released = null;
      points.textContent = count;
      points.removeAttribute('title');
      queueDraw();
    }
  }
  const home = [.601, .446];
  let [yaw, pitch] = home;
  let queued = false;
  const axes = [...studio.querySelectorAll('.axes g')];
  points.textContent = count;
  function orientAxes() {
    const x = Math.cos(yaw), z = Math.sin(yaw), y = Math.sin(pitch);
    const directions = [[x,z*y],[0,-Math.cos(pitch)],[-z,x*y]];
    axes.forEach((axis, i) => {
      const [u,v] = directions[i];
      axis.firstElementChild.setAttribute('d', `M0 0 L${u*21} ${v*21}`);
      axis.lastElementChild.setAttribute('transform', `translate(${u*30},${v*30})`);
    });
  }
  function draw() {
    queued = false;
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform2f(angle, yaw, pitch);
    orientAxes();
    if (view === 'physical') {
      gl.uniform4f(contact, ...surfaces[surface].position, clearance(performance.now()));
    }
    gl.uniform1i(drawBall, 0);
    gl.drawArrays(gl.POINTS, 0, data.byteLength / 8);
    if (view === 'physical') {
      gl.uniform1i(drawBall, 1);
      gl.drawArrays(gl.POINTS, 0, 13);
      if (released !== null) queueDraw();
    }
  }
  function resize() {
    const dpr = Math.min(2.5, Math.max(2, devicePixelRatio));
    canvas.width = canvas.clientWidth * dpr;
    canvas.height = canvas.clientHeight * dpr;
    gl.viewport(0, 0, canvas.width, canvas.height);
    const unit = Math.min(canvas.width / 8.72, canvas.height / 6.69);
    gl.uniform2f(scale, 2 * unit / canvas.width, 2 * unit / canvas.height);
    gl.uniform1f(size, unit * .029);
    queueDraw();
  }
  resize();
  new ResizeObserver(resize).observe(canvas);
  studio.classList.add('ready');
  canvas.tabIndex = 0;
  let pointer;
  function rotate(x,y) {
    yaw = x;
    pitch = Math.min(1.48, Math.max(-.1, y));
    queueDraw();
  }
  canvas.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    pointer = [e.clientX, e.clientY, yaw, pitch];
  });
  canvas.addEventListener('pointermove', e => {
    if (!pointer || !canvas.hasPointerCapture(e.pointerId)) return;
    const [x,y,a,b] = pointer;
    rotate(a - (e.clientX-x)*4/canvas.clientWidth, b+(e.clientY-y)*3/canvas.clientWidth);
  });
  canvas.addEventListener('lostpointercapture', () => { pointer = null; });
  canvas.addEventListener('keydown', e => {
    const motion = {ArrowLeft:[.1,0],ArrowRight:[-.1,0],ArrowUp:[0,.08],ArrowDown:[0,-.08]};
    if (e.key === 'Home') rotate(...home);
    else if (motion[e.key]) rotate(yaw + motion[e.key][0], pitch + motion[e.key][1]);
    else return;
    e.preventDefault();
  });
  for (const button of modes) {
    button.addEventListener('click', () => {
      changeView(view === button.dataset.view ? 'rgb' : button.dataset.view);
    });
  }
  for (const button of buttons) {
    const key = button.dataset.surface;
    button.title = 'Drop again on ' + button.textContent.toLowerCase() +
      ' (restitution ' + surfaces[key].restitution + ')';
    button.addEventListener('click', () => drop(key));
  }
  function openPhysicalView() {
    if (location.hash === '#physical') changeView('physical');
  }
  window.addEventListener('hashchange', openPhysicalView);
  openPhysicalView();
  studio.querySelector('.reset').addEventListener('click', () => rotate(...home));
  canvas.addEventListener('webglcontextlost', () => {
    studio.classList.remove('ready');
    canvas.tabIndex = -1;
  });
})().catch(error => console.warn('Using the still view of the studio.', error));
