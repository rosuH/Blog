import * as THREE from 'three';

const rad = Math.PI / 180;
const duration = 9.05;
// Pitch, yaw and roll from feature matches in the recording, sampled every 0.4 s.
const poses = [
  [-37.26,-.03,1.05], [-33.14,.05,.72], [-24.58,-.08,.49], [-14.94,-.08,-.05],
  [-5.14,-.03,-.03], [5.41,.1,.22], [16.44,.62,.13], [26.66,1.28,-.23],
  [34.76,1.74,-.18], [41.51,2.52,-.66], [47.52,2.87,-.58], [53.58,3.38,-.52],
  [59.44,3.8,-.35], [64.83,4.75,-.2], [69.12,7.06,-.28], [71.99,11.4,-.54],
  [73.41,17.05,-.99], [74.21,22.52,-1.19], [75.27,27.85,-1.05], [76.99,31.38,-.16],
  [79.02,33.53,1.04], [80.57,34.57,2.1], [81.3,34.72,2.94]
].map(([x,y,z]) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x*rad,y*rad,z*rad,'ZYX')));

// Map image rays to a surface at measured angles and an estimated depth.
// Latitude runs along the camera sweep, so the mesh stays regular at the zenith.
function surface([left, right, bottom, top], cols, rows, depth) {
  const geometry = new THREE.PlaneGeometry(1, 1, cols, rows);
  const { position, uv } = geometry.attributes;
  const weights = [];
  for (let i = 0; i < position.count; i++) {
    const a = THREE.MathUtils.lerp(left, right, uv.getX(i));
    const t = THREE.MathUtils.lerp(bottom, top, uv.getY(i));
    const ray = new THREE.Vector3(Math.sin(a*rad), Math.cos(a*rad)*Math.sin(t*rad), -Math.cos(a*rad)*Math.cos(t*rad));
    const [range, bend = 0] = depth(a, t, ray);
    ray.multiplyScalar(range);
    position.setXYZ(i, ray.x, ray.y, ray.z);
    weights.push(bend);
  }
  geometry.setAttribute('bend', new THREE.Float32BufferAttribute(weights, 1));
  return geometry;
}

function palmDepth(cx, cy, height, west) {
  return (a, t, ray) => {
    const x = a-cx, y = t-cy;
    const r = Math.hypot(x,y);
    const azimuth = Math.atan2(y,x);
    // Arched fronds rise near the crown and droop towards their tips.
    const spread = Math.min(1, r/16);
    const frondHeight = height + .52*Math.sin(Math.PI*spread)
      - spread*spread*(1.2+.55*Math.cos(azimuth*7));
    const along = west ? -x : x;
    const trunkAxis = west ? cy+.30*along : cy-1.02*along+.016*along*along;
    const width = .52+Math.max(0,along)*.055;
    const across = (t-trunkAxis)/width;
    const trunk = along > 0 ? 1-THREE.MathUtils.smoothstep(Math.abs(across), .65, 1.2) : 0;
    const barkRange = height/Math.sin(cy*rad)/(1+.048*Math.max(along,0))
      - .11*Math.sqrt(Math.max(0,1-across*across));
    return [THREE.MathUtils.lerp(frondHeight/ray.y,barkRange,trunk), spread*(1-trunk)];
  };
}

export async function startCoast(root) {
  const canvas = root.querySelector('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#bbcad9');
  const camera = new THREE.PerspectiveCamera(2*Math.atan(560/851.76)/rad, 9/16, .04, 750);
  const clock = { value: 0 };
  const loader = new THREE.TextureLoader();
  const names = ['sky','horizon','mangrove','water','bank','east-palm','west-palm'];
  const textures = await Promise.all(names.map(name => loader.loadAsync('/coast/'+name+'.webp')));
  const maps = Object.fromEntries(names.map((name,i) => [name,textures[i]]));
  function add(name, geometry, {vertex = '', fragment = '', translucent = false} = {}) {
    maps[name].colorSpace = THREE.SRGBColorSpace;
    const material = new THREE.ShaderMaterial({
      uniforms: { photo: {value: maps[name]}, time: clock },
      side: THREE.DoubleSide, transparent: translucent, depthWrite: !translucent,
      vertexShader: `
        uniform float time;
        attribute float bend;
        varying vec2 st;
        varying vec3 world;
        void main() {
          st = uv;
          vec3 p = position;
          ${vertex}
          world = p;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
        }`,
      fragmentShader: `
        uniform sampler2D photo;
        uniform float time;
        varying vec2 st;
        varying vec3 world;
        void main() {
          vec4 color = texture2D(photo, st);
          ${fragment}
          if (color.a < .015) discard;
          gl_FragColor = color;
          #include <colorspace_fragment>
        }`
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.renderOrder = scene.children.length;
    scene.add(mesh);
  }

  add('sky', surface([-46,42,-3,128], 44, 92, () => [550]), {
    fragment: 'color = texture2D(photo, vec2(clamp((st.x*88.-8.)/76.,0.,1.),st.y));'
  });
  add('water', surface([-32,32,-76,-.05], 112, 188, (a,t,ray) => [Math.min(470,-1.65/ray.y)]), {
    vertex: `
      float fade = 1.-smoothstep(12.,65.,-p.z);
      p.y += fade*(.009*sin(p.z*4.7-time*2.2+p.x*.55) + .004*sin(p.z*11.2-time*3.7+p.x*1.4));`,
    fragment: `
      vec3 ray = normalize(world);
      float a = degrees(asin(ray.x)), t = degrees(atan(ray.y,-ray.z));
      vec2 coords = vec2((a+24.)/48.,(t+28.)/29.);
      float dist = length(world.xz);
      float wave = sin(4.7*world.z+.55*world.x-time*2.2);
      float ripple = sin(10.3*world.z+1.3*world.x-time*3.4);
      float near = 1.-smoothstep(5.,19.,dist);
      coords.y += near*(.009*wave + .003*ripple);
      coords.x += .0025*near*sin(world.x*4.+world.z*2.-time);
      color = texture2D(photo,clamp(coords,.002,.998));
      color.rgb *= 1.+near*(.032*wave+.015*ripple);
      color.rgb += near*.023*pow(max(0.,ripple*.45+wave*.55),6.);`
  });
  add('horizon', surface([-24,24,-1,3], 50, 6, () => [280]), {
    translucent:true, fragment:'color.a *= smoothstep(.06,.22,st.y)*(1.-smoothstep(.60,.98,st.y));'
  });
  add('mangrove', surface([10,24,-3,18], 20, 32, (a,t) => [16 + .035*(a-16)**2 + .012*(t-6)**2]), {
    translucent:true, vertex:'p.x += .012*sin(time*1.2+p.y*2.)*st.y;'
  });
  add('bank', surface([-24,24,-74,-16], 100, 100, (a,t,ray) => {
    const inland = THREE.MathUtils.smoothstep(-t+.18*a,23,44);
    return [(-1.615+.38*inland)/ray.y];
  }), {
    translucent:true,
    fragment: `
      float a = mix(-24.,24.,st.x), t = mix(-74.,-16.,st.y);
      float edge = -22.8+.18*a+.21*sin(world.x*6.2)+.38*sin(time*1.55+world.x*2.1);
      float inland = edge-t;
      color.a *= smoothstep(-.5,.42,inland);
      float sand = 1.-smoothstep(.1,2.8,inland);
      float grain = fract(sin(dot(floor(world.xz*950.),vec2(34.71,17.15)))*4375.13);
      color.rgb = mix(color.rgb,vec3(.56,.51,.39)*(.92+.15*grain),sand*.48);
      color.rgb += .09*sand*(1.-smoothstep(.07,.35,abs(inland))); `
  });
  const breeze = `
    float gust = sin(time*1.43+p.z*.82) + .4*sin(time*2.57+p.y*.77);
    p.x += bend*(.082*gust+.018*sin(time*4.+p.z*4.));
    p.z += bend*.061*sin(time*1.77+p.x*.93);
    p.y += bend*.039*cos(time*1.59+p.z*1.8);`;
  add('east-palm', surface([-15,23,56,93], 140, 135, palmDepth(3.2,74.8,9.1,false)), {vertex:breeze,translucent:true});
  add('west-palm', surface([-35,-3,82,118], 124, 132, palmDepth(-17,100.6,10.7,true)), {vertex:breeze,translucent:true});

  const play = root.querySelector('[data-play]');
  const slider = root.querySelector('input');
  const stamp = root.querySelector('output');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let playing = !reduced.matches;
  let time = playing ? 0 : 1.6;
  let previous = null;
  let request = 0;
  const eye = new THREE.Vector2();
  function draw() {
    const pose = THREE.MathUtils.clamp((time-.09)/.4,0,poses.length-1);
    const index = Math.floor(pose);
    camera.quaternion.slerpQuaternions(poses[index],poses[Math.min(index+1,poses.length-1)],pose-index);
    camera.position.set(eye.x,eye.y,0);
    clock.value = time;
    renderer.render(scene,camera);
    slider.value = String(time);
    slider.setAttribute('aria-valuetext',time.toFixed(1)+' 秒');
    stamp.value = '0:'+String(Math.floor(time)).padStart(2,'0')+' / 0:09';
    play.dataset.playing = String(playing);
    play.setAttribute('aria-label',playing ? '暂停' : time >= duration ? '重播' : '播放');
  }
  function tick(now) {
    request = 0;
    if (previous !== null) time = Math.min(duration,time+(now-previous)/1000);
    previous = now;
    if (time >= duration) playing = false;
    draw();
    if (playing) request = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(request);
    previous = null;
    draw();
    if (playing && !document.hidden) request = requestAnimationFrame(tick);
  }
  play.onclick = () => {
    if (time >= duration) time = 0;
    playing = !playing;
    sync();
  };
  function seek(value) { playing = false; time = value; sync(); }
  slider.oninput = () => seek(Number(slider.value));
  for (const button of root.querySelectorAll('[data-seek]')) {
    button.onclick = () => seek(Number(button.dataset.seek));
  }
  let origin = null;
  canvas.onpointerdown = e => {
    canvas.setPointerCapture(e.pointerId);
    origin = [e.clientX,e.clientY,eye.x,eye.y];
  };
  canvas.onpointermove = e => {
    if (!origin) return;
    eye.set(THREE.MathUtils.clamp(origin[2]+(origin[0]-e.clientX)*.00035,-.048,.048),
      THREE.MathUtils.clamp(origin[3]+(e.clientY-origin[1])*.00025,-.035,.035));
    draw();
  };
  canvas.onlostpointercapture = () => { origin = null; };
  document.addEventListener('visibilitychange',sync);
  reduced.addEventListener('change', () => { if (reduced.matches) { playing = false; sync(); } });
  new ResizeObserver(() => {
    const {width,height} = canvas.getBoundingClientRect();
    renderer.setSize(width,height,false);
    camera.aspect = width/height;
    camera.updateProjectionMatrix();
    draw();
  }).observe(canvas);
  root.dataset.ready = 'true';
  root.querySelector('fieldset').disabled = false;
  sync();
}
