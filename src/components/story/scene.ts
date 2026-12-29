/**
 * One sheet of paper, driven only by the scroll: a crumpled ball opens, its
 * creases become the plan, it fills with the design, the bugs get fixed, it
 * folds into a laptop, and the laptop closes into the logo. Everything is a function of `s` (screens scrolled),
 * so scrolling back up reverses it. Loaded lazily by PaperStory.tsx.
 *
 * The page keeps its native scrolling; `follow` (from KERN's story.js) only
 * softens the drawing. Pictures live in /public/story.
 */
import * as T from "three";
import sheetData from "./sheet.json";

type Net = { p: number[][]; t: number[] };
const { planes, moves, nets } = sheetData as { planes: number[][]; moves: number[][]; nets: Net[] };

/** Where the story ends, in screens: its height in PaperStory.module.css (13.2) minus the pinned one. */
const LAST = 12.2;
const W = 3;
const H = 3.9;
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (v: number) => {
  const x = clamp(v);
  return x * x * x * (x * (6 * x - 15) + 10);
};
const span = (s: number, a: number, b: number) => ease((s - a) / (b - a));

/** A spring that never swings past its goal: soft start, soft stop. */
const follow = (o: { x: number; v: number }, goal: number, dt: number, time: number) => {
  const w = 2 / time;
  const d = o.x - goal;
  const k = Math.exp(-w * dt);
  const q = (o.v + w * d) * dt;
  o.x = goal + (d + q) * k;
  o.v = (o.v - w * q) * k;
  if (Math.abs(o.x - goal) < 0.3 && Math.abs(o.v) < 0.01) {
    o.x = goal;
    o.v = 0;
  }
  return o.x;
};

/** Starts the story inside `root`. Calls `onFail` if this device can't draw it. Returns a clean-up. */
export function startStory(root: HTMLElement, onFail: () => void, noChip: RegExp): () => void {
  const $ = (q: string) => root.querySelector<HTMLElement>(q)!;
  const canvas = $("canvas") as HTMLCanvasElement,
    pin = $("[data-pin]"),
    warm = $("[data-warm]"),
    logo = $("[data-logo]"),
    cell = $("[data-cell]"),
    figs = [...root.querySelectorAll<HTMLElement>("figure")].map((n) => ({
      n,
      a: Number(n.dataset.in),
      b: Number(n.dataset.out),
      end: n.querySelector<HTMLElement>("button"),
    }));
  const gl = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, failIfMajorPerformanceCaveat: true });
  // Without a graphics chip the browser draws 3D on the processor, far too slowly: use the stills instead.
  const ctx = gl.getContext();
  const info = ctx.getExtension("WEBGL_debug_renderer_info");
  const chip = String(ctx.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : ctx.RENDERER));
  if (noChip.test(chip)) {
    gl.dispose();
    throw new Error("No graphics chip");
  }
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = T.PCFShadowMap;
  const phone = matchMedia("(pointer: coarse)").matches,
    scene = new T.Scene(),
    FOV = 24,
    D = 14,
    cam = new T.PerspectiveCamera(FOV, 1, 5, 30);
  cam.position.z = D;
  const VH = 2 * D * Math.tan((FOV * Math.PI) / 360);
  scene.add(new T.HemisphereLight(0xfbfcff, 0xf4e2d8, 2.2));
  const sun = new T.DirectionalLight(0xfffaf2, 1.8);
  sun.position.set(-3.5, 6, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(phone ? 1024 : 2048, phone ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 18 });
  sun.shadow.bias = -0.004;
  sun.shadow.normalBias = 0.035;
  sun.shadow.radius = phone ? 4 : 7;
  scene.add(sun, sun.target);

  let left = 8,
    ready = false;
  const loader = new T.TextureLoader(),
    aniso = Math.min(8, gl.capabilities.getMaxAnisotropy());
  const tex = (f: string, color = true) => {
    const t = loader.load(
      "/story/" + f,
      () => {
        gl.initTexture(t);
        if (!--left) {
          ready = true;
          wake();
        }
      },
      undefined,
      () => {
        stop();
        onFail();
      },
    );
    if (color) t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = aniso;
    return t;
  };
  const U = {
    tBrief: tex("brief.webp"),
    tPlan: tex("plan.webp"),
    tBug: tex("design.webp"),
    tLive: tex("live.webp"),
    tKeys: tex("keys.webp"),
    tOrder: tex("order.png", false),
    tInk: tex("ink.png", false),
    tCrease: tex("crease.png", false),
  };
  const u: Record<string, { value: number | T.Texture | T.Vector4[] }> = {
    uC: { value: 1 },
    uFold: { value: 0 },
    uPlan: { value: 0 },
    uDesign: { value: 0 },
    uInk: { value: 0 },
    uFix: { value: 0 },
    uInkOff: { value: 0 },
    uLap: { value: 0 },
    uGlow: { value: 0 },
    uOff: { value: 0 },
    uWrinkle: { value: 1 },
    uPlanes: { value: planes.map((p) => new T.Vector4(p[0], p[1], p[2], p[3])) },
  };
  for (const [k, t] of Object.entries(U)) u[k] = { value: t };
  // vertex: fold the sheet by planes closing in (a real crumple, nothing stretches), or fold it once at the middle
  const vHead = `uniform vec4 uPlanes[${planes.length}]; uniform float uC,uFold; varying vec2 vM;
  attribute float bump; varying float vAo;
  float h3(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)+.13); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
  float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
  // paper bends softly between sharp ridges
  float ridge(vec3 p){ return 1.-abs(n3(p)*2.-1.); }
  vec3 paper(vec3 q){ vec3 p=q;
    if(uC>0.001){ p.z+=smoothstep(0.,.6,uC)*bump; p+=vec3(.12,-.2,0.)*uC; for(int k=0;k<2;k++) for(int i=0;i<${planes.length};i++){ vec4 P=uPlanes[i]; float d=mix(2.75,P.w,clamp(uC*1.35-float(i)*.35/${planes.length}.,0.,1.)); float e=dot(p,P.xyz)-d; if(e>0.) p-=2.*e*P.xyz; } }
    if(uC>.35){ float k=smoothstep(.35,.95,uC); vec3 d=normalize(p+1e-4); vec3 w=p+.25*vec3(n3(p*1.7+4.),n3(p*1.7+9.),n3(p*1.7+15.)); float l=length(p);
      p=mix(p,d*mix(l,.8,.8),k*smoothstep(.3,.6,l)); p+=d*k*(.34*(ridge(w*2.1+3.)-.62)+.15*(ridge(w*4.6+7.)-.6)+.055*(ridge(w*10.+1.)-.6)); }
    if(uFold>0.&&p.y<0.){ float y=p.y; p.y=y*cos(uFold); p.z+=-y*sin(uFold); }
    return p; }\n`;
  const bend = (sh: T.WebGLProgramParametersWithUniforms) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader =
      vHead +
      sh.vertexShader.replace(
        "#include <begin_vertex>",
        `vM=position.xy/vec2(${W}.,${H})+.5; vec3 transformed=paper(position); vAo=mix(1.,smoothstep(.42,.86,length(transformed)),smoothstep(.35,.9,uC));`,
      );
  };
  // SHARPER: read the pictures from a finer copy than the graphics chip would pick, or small words turn soft
  const paper = new T.MeshLambertMaterial({ side: T.DoubleSide, flatShading: true });
  paper.onBeforeCompile = (sh) => {
    bend(sh);
    sh.fragmentShader =
      `#define SHARPER -.7\nvarying vec2 vM; varying float vAo; float rnd(vec2 q){ return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453); } float grain(vec2 q){ vec2 i=floor(q),f=fract(q); f=f*f*(3.-2.*f); return mix(mix(rnd(i),rnd(i+vec2(1,0)),f.x),mix(rnd(i+vec2(0,1)),rnd(i+vec2(1,1)),f.x),f.y); } uniform sampler2D tBrief,tPlan,tBug,tLive,tKeys,tOrder,tInk,tCrease; uniform float uC,uPlan,uDesign,uInk,uFix,uInkOff,uLap,uGlow,uWrinkle,uOff; vec3 flatC;\n` +
      sh.fragmentShader
        .replace(
          "#include <map_fragment>",
          `
      vec2 px=vM*vec2(1440.,1872.); vec2 q=abs(px-vec2(720.,936.))-vec2(720.,936.)+34.*uLap; if(uLap>0.&&length(max(q,0.))>34.*uLap) discard;
      vec3 order=texture2D(tOrder,vM).rgb, ink=texture2D(tInk,vM).rgb;
      vec3 c=mix(mix(texture2D(tBrief,vM,SHARPER).rgb,vec3(.98,.975,.96),smoothstep(.55,1.,uC)*.3),texture2D(tPlan,vM,SHARPER).rgb,uPlan);
      c=mix(c,texture2D(tBug,vM,SHARPER).rgb,smoothstep(order.r,order.r+.06,uDesign*1.07));
      c=mix(c,texture2D(tLive,vM.y>.5?mix(vM,vec2((px.x-24.)/1392.,.5+(px.y-960.)/1776.),uLap):vM,SHARPER).rgb,smoothstep(order.g-.02,order.g+.05,uFix*1.05)*step(.001,uFix));
      float third=vM.y>.7?.12:(vM.y>.5?.45:.78), good=smoothstep(third,third+.08,uFix);
      float mark=smoothstep(.25,.7,ink.r)*(1.-smoothstep(uInk*1.04-.02,uInk*1.04,ink.g+.001))*(1.-uInkOff);
      vec3 pen=mix(vec3(.72,.03,.015),vec3(.014,.2,.075),good); c=mix(c,pen,mark);
      c=mix(c,vec3(.014,.2,.075),smoothstep(.3,.7,ink.b)*smoothstep(third+.06,third+.12,uFix)*(1.-uInkOff));
      if(vM.y<.5) c=mix(c,texture2D(tKeys,vec2(vM.x,vM.y*2.)).rgb,uLap);
      if(!gl_FrontFacing) c=mix(vec3(.96,.95,.93),vec3(.8,.79,.76),uLap);
      float cr=texture2D(tCrease,vM).b*uWrinkle*(1.-uC); c*=1.-cr*.13; float g=grain(px*.45)*.6+grain(px*vec2(.09,.16))*.4; c*=1.-(1.-uLap)*(1.-uGlow)*.075*(g-.35); c*=mix(vec3(.76,.72,.69),vec3(1.),vAo); vec2 e=min(px,vec2(1440.,1872.)-px); if(uLap>0.&&vM.y>.5){ float b=min(min(e.x,e.y),px.y-936.); c=mix(c,vec3(.012),uLap*(1.-smoothstep(20.,22.,b))); }
      c=mix(c,vec3(.008,.008,.0103),uOff); flatC=c; diffuseColor.rgb*=c;`,
        )
        .replace(
          "#include <normal_fragment_maps>",
          `#include <normal_fragment_maps>
      vec2 tilt=(texture2D(tCrease,vM).rg-.5)*2.; normal=normalize(normal+vec3(tilt*.62*uWrinkle*(1.-uC),0.));`,
        )
        .replace(
          "#include <opaque_fragment>",
          `outgoingLight=mix(outgoingLight,flatC,uGlow*(vM.y>.5?.85:.25));\n#include <opaque_fragment>`,
        );
  };
  const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide });
  depth.onBeforeCompile = bend;
  const world = new T.Group(),
    sheet = new T.Group();
  scene.add(world);
  world.add(sheet);
  const geo = new T.PlaneGeometry(W, H, phone ? 190 : 260, phone ? 246 : 338),
    mesh = new T.Mesh(geo, paper);
  mesh.customDepthMaterial = depth;
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  sheet.add(mesh);

  // the sheet's small facets: height of two random triangle nets at every point of the grid
  {
    const P = geo.attributes.position,
      h = new Float32Array(P.count),
      nx = geo.parameters.widthSegments,
      ny = geo.parameters.heightSegments;
    for (const N of nets) {
      const fine = new Float32Array(P.count);
      for (let k = 0; k < N.t.length; k += 3) {
        const [a, b, c] = [0, 1, 2].map((q) => N.p[N.t[k + q]]),
          D = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
        if (Math.abs(D) < 1e-6) continue;
        const X = [a, b, c].map((q) => (q[0] / W + 0.5) * nx),
          Y = [a, b, c].map((q) => (0.5 - q[1] / H) * ny);
        for (let y = Math.max(0, Math.ceil(Math.min(...Y))); y <= Math.min(ny, Math.max(...Y)); y++)
          for (let x = Math.max(0, Math.ceil(Math.min(...X))); x <= Math.min(nx, Math.max(...X)); x++) {
            const w = (x / nx - 0.5) * W,
              z = (0.5 - y / ny) * H,
              u = ((w - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (z - a[1])) / D,
              v = ((b[0] - a[0]) * (z - a[1]) - (w - a[0]) * (b[1] - a[1])) / D;
            if (u > -1e-4 && v > -1e-4 && u + v < 1.0002)
              fine[y * (nx + 1) + x] = a[2] + u * (b[2] - a[2]) + v * (c[2] - a[2]);
          }
      }
      for (let i = 0; i < h.length; i++) h[i] += fine[i];
    }
    geo.setAttribute("bump", new T.BufferAttribute(h, 1));
  }

  // the laptop's body: a lid and a base that thicken behind the sheet, and keys that rise out of it
  const round = (w: number, h: number, r: number, d: number, bevel = 0.012) => {
    const s = new T.Shape(),
      a = w / 2,
      b = h / 2;
    s.moveTo(-a + r, -b);
    s.lineTo(a - r, -b);
    s.absarc(a - r, -b + r, r, -Math.PI / 2, 0);
    s.lineTo(a, b - r);
    s.absarc(a - r, b - r, r, 0, Math.PI / 2);
    s.lineTo(-a + r, b);
    s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI);
    s.lineTo(-a, -b + r);
    s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5);
    return new T.ExtrudeGeometry(s, {
      depth: d,
      bevelEnabled: bevel > 0,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 3,
      curveSegments: 8,
    });
  };
  const metal = new T.MeshStandardMaterial({ color: 0xe9e7e0, roughness: 0.55, metalness: 0.1 }),
    lid = new T.Mesh(round(W - 0.02, H / 2 - 0.02, 0.07, 0.03), metal),
    base = new T.Mesh(round(W - 0.02, H / 2 - 0.02, 0.07, 0.075), metal),
    hinge = new T.Group();
  lid.position.set(0, H / 4, -0.048);
  base.position.set(0, -H / 4, -0.093);
  lid.castShadow = base.castShadow = base.receiveShadow = true;
  hinge.add(base);
  sheet.add(lid, hinge);
  const spots: number[][] = [];
  [
    [13, 0],
    [13, 0.3],
    [12, 0.15],
    [11, 0.4],
  ].forEach(([n], r) => {
    const w = 1200 / n;
    for (let i = 0; i < n; i++) spots.push([120 + i * w + w / 2, 110 + r * 96, w - 12]);
  });
  [[110], [110], [110], [500], [110], [110], [130]].reduce((x, [w]) => {
    spots.push([x + w / 2, 494, w - 12]);
    return x + w + 3.4;
  }, 120);
  const kg = round(1, 1, 0.16, 1, 0),
    caps = new T.InstancedMesh(kg, new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }), spots.length);
  caps.castShadow = caps.receiveShadow = true;
  caps.frustumCulled = false;
  hinge.add(caps);
  {
    const m = new T.Matrix4();
    spots.forEach(([x, y, w], i) =>
      caps.setMatrixAt(
        i,
        m.makeScale((w / 1440) * W, (80 / 1440) * W, 0.035).setPosition((x / 1440 - 0.5) * W, (-y / 1440) * W, 0),
      ),
    );
  }

  // plan lines: each starts on a real crease and straightens into the drawing
  const n = moves.length,
    lp = new Float32Array(n * 12),
    lg = new T.BufferGeometry();
  lg.setAttribute("position", new T.BufferAttribute(lp, 3));
  lg.setIndex([...Array(n).keys()].flatMap((i) => [0, 1, 2, 2, 1, 3].map((k) => i * 4 + k)));
  const lm = new T.MeshBasicMaterial({
      color: 0xc93d1b,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    }),
    lines = new T.Mesh(lg, lm);
  lines.frustumCulled = false;
  lines.renderOrder = 2;
  sheet.add(lines);
  const wide = (t: number, thick: number) => {
    moves.forEach((m, i) => {
      const g = ease(t * 1.5 - (((i * 37) % n) / n) * 0.5),
        show = clamp(t * 7 - ((i * 37) % n) / n),
        v = [0, 1, 2, 3].map((k) => mix(m[k], m[k + 4], g));
      const cx = (v[0] + v[2]) / 2,
        cy = (v[1] + v[3]) / 2;
      for (const k of [0, 2]) {
        v[k] = mix(cx, v[k], show);
        v[k + 1] = mix(cy, v[k + 1], show);
      }
      const dx = v[2] - v[0],
        dy = v[3] - v[1],
        l = Math.hypot(dx, dy) || 1,
        a = (-dy / l) * thick,
        b = (dx / l) * thick;
      [
        [v[0] + a, v[1] + b],
        [v[0] - a, v[1] - b],
        [v[2] + a, v[3] + b],
        [v[2] - a, v[3] - b],
      ].forEach(([x, y], k) => {
        lp[i * 12 + k * 3] = (x / 1440 - 0.5) * W;
        lp[i * 12 + k * 3 + 1] = (0.5 - y / 1872) * H;
        lp[i * 12 + k * 3 + 2] = 0.004;
      });
    });
    lg.attributes.position.needsUpdate = true;
  };

  // the phone is cut from the sheet, then stands beside the laptop
  const PW = (370 / 1440) * W,
    PH = (801 / 1872) * H,
    px = ((980 + 185) / 1440 - 0.5) * W,
    py = (0.5 - (996 + 400.5) / 1872) * H;
  const shape = new T.Shape(),
    r = 0.1,
    a = PW / 2,
    b = PH / 2;
  shape.moveTo(-a + r, -b);
  shape.lineTo(a - r, -b);
  shape.quadraticCurveTo(a, -b, a, -b + r);
  shape.lineTo(a, b - r);
  shape.quadraticCurveTo(a, b, a - r, b);
  shape.lineTo(-a + r, b);
  shape.quadraticCurveTo(-a, b, -a, b - r);
  shape.lineTo(-a, -b + r);
  shape.quadraticCurveTo(-a, -b, -a + r, -b);
  const pg = new T.ExtrudeGeometry(shape, {
    depth: 0.045,
    bevelEnabled: true,
    bevelSize: 0.018,
    bevelThickness: 0.012,
    bevelSegments: 3,
    curveSegments: 10,
  });
  {
    const P = pg.attributes.position,
      uv = pg.attributes.uv;
    for (let i = 0; i < P.count; i++) uv.setXY(i, (P.getX(i) + px) / W + 0.5, (P.getY(i) + py) / H + 0.5);
  }
  const face = new T.MeshBasicMaterial({ map: U.tLive }),
    side = new T.MeshLambertMaterial({ color: 0x2a2a30 }),
    pm = new T.Mesh(pg, [face, side]);
  pm.castShadow = true;
  world.add(pm);

  // soft shadow behind the open sheet, and a floor for the ball and the laptop
  const blur = document.createElement("canvas");
  blur.width = blur.height = 128;
  {
    const x = blur.getContext("2d")!;
    // drawn point by point: Safari has no canvas blur filter
    const soft = x.createImageData(128, 128);
    const side = (v: number) => ease((v - 6) / 40) * ease((122 - v) / 40);
    for (let i = 0; i < 128 * 128; i++)
      soft.data.set([90, 42, 26, 255 * side(i % 128) * side(Math.floor(i / 128))], i * 4);
    x.putImageData(soft, 0, 0);
  }
  const bm = new T.MeshBasicMaterial({ map: new T.CanvasTexture(blur), transparent: true, depthWrite: false }),
    back = new T.Mesh(new T.PlaneGeometry((W * 128) / 76, (H * 128) / 76), bm);
  back.position.set(0.12, -0.2, -0.35);
  sheet.add(back);
  const fm = new T.ShadowMaterial({ color: 0x5a2c1c, opacity: 0.3, transparent: true }),
    floor = new T.Mesh(new T.PlaneGeometry(40, 40), fm);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  world.add(floor);

  // where the object sits: [screen, x, y, height as part of the view, tilt x, turn y, roll z]
  // sharpness while moving, per level of the lighter mode. At rest the picture is always redrawn sharp.
  // Ordinary screens (below 2x) get up to twice their own pixels, which the browser averages: small words stay clear.
  const SHARP = [phone ? 2.5 : 2, 1.75, 1.5];
  let ratio = 0,
    canvasH = 1,
    restTimer = 0;
  function sharpen(want: number) {
    const dpr = devicePixelRatio || 1,
      next = Math.min(dpr < 2 ? dpr * 2 : dpr, want);
    if (next === ratio) return false;
    ratio = next;
    gl.setPixelRatio(ratio);
    gl.setSize(vw, canvasH, false);
    return true;
  }
  let level = 0,
    slow = 16,
    seen = 0;
  /** The closed laptop on screen, in pixels, and the logo tile it turns into. */
  const slab = { w: 1, h: 1, tile: 1 };
  let keys: number[][] = [],
    vw = 1,
    vh = 1,
    tall = false,
    top = 0,
    goalMax = 1,
    first = 1;
  function measure() {
    vw = pin.offsetWidth;
    // Everything is placed inside the small screen height (browser bars showing), so nothing ends up under the words.
    // The canvas itself is taller, so the scene still fills the screen when the bars slide away.
    vh = $("[data-small-screen]").offsetHeight;
    canvasH = pin.offsetHeight;
    tall = vw < vh;
    top = root.getBoundingClientRect().top + scrollY;
    goalMax = root.offsetHeight - canvasH;
    // The first screen is taller than the display on short screens. The story waits until it has scrolled away.
    first = Math.max(vh, $("#top").offsetHeight);
    ratio = 0;
    sharpen(SHARP[level]);
    cam.aspect = vw / vh;
    cam.setViewOffset(vw, vh, 0, 0, vw, canvasH);
    const fit = (k: number, max: number) => Math.min(max, (((k * vw) / vh) * H) / W),
      h1 = $("h1").getBoundingClientRect(),
      hy = $("#top").getBoundingClientRect().top,
      fs = parseFloat(getComputedStyle($("h1")).fontSize);
    // on wide screens the ball sits on the page list. On phones it waits in the corner.
    const li = $("[data-contents]").getBoundingClientRect(),
      lineTwo = h1.bottom - fs * 0.92,
      room = li.top - lineTwo,
      dia = Math.min(room * 0.8, li.width * 0.8);
    const ball =
      tall || vw < 1024
        ? [0, 0.83, 0.97, fit(0.6, 0.5), 0.3, -0.4, 0]
        : [
            0,
            (li.left + li.width / 2) / vw,
            (li.top - hy - room * 0.1 - dia * 0.5) / vh,
            ((dia / vh) * H) / 2.05,
            0.3,
            -0.4,
            0,
          ];
    const S = tall ? fit(0.84, 0.6) : fit(0.44, 0.86),
      y = tall ? 0.385 : 0.53,
      R = tall ? 0.5 : 0.69,
      L = tall ? 0.5 : 0.31;
    keys = [
      ball,
      [1, tall ? 0.5 : 0.68, tall ? 0.43 : 0.52, tall ? fit(1.35, 0.95) : fit(0.8, 1.3), 0.3, -1.1, 0.5],
      [1.8, tall ? 0.5 : 0.68, tall ? 0.42 : 0.52, tall ? fit(1.35, 0.95) : fit(0.8, 1.3), 0.35, -0.8, 0.3],
      [2.75, R, y, S, -0.05, -0.24, 0.035],
      [3.35, R, y, S, -0.03, -0.16, 0.02],
      [4.1, R, y, S * 1.03, 0, -0.1, 0],
      [4.6, R, y, S * 1.03, 0, -0.06, 0],
      [5.15, L, y, S * 1.03, 0, 0.16, 0],
      [5.85, L, y, S * 1.03, 0, 0.1, 0],
      [6.4, R, y, S * 1.06, 0, -0.1, 0],
      [7.75, R, y, S * 1.08, 0, -0.04, 0],
      [8.75, tall ? 0.49 : 0.645, tall ? 0.47 : 0.6, tall ? fit(0.65, 0.66) : fit(0.41, 1.0), 0.3, -0.42, 0],
      [9.8, tall ? 0.49 : 0.645, tall ? 0.47 : 0.6, tall ? fit(0.67, 0.68) : fit(0.42, 1.03), 0.27, -0.3, 0],
      closed(),
    ];
  }
  // Closed and seen straight on, the laptop sits exactly where the logo tile takes over.
  function closed() {
    const c = cell.getBoundingClientRect(),
      f = logo.getBoundingClientRect();
    slab.tile = cell.offsetWidth;
    slab.w = tall ? 0.66 * vw : Math.min(0.32 * vw, 0.62 * vh);
    slab.h = (slab.w * (H / 2 + 0.004)) / (W + 0.004);
    // the closed back is a little nearer than the sheet, so perspective makes it `near` times bigger
    const q = (slab.w * VH) / vh / (W + 0.004),
      size = (q * D) / (D + 0.105 * q),
      near = D / (D - 0.105 * size),
      y = (0.5 - (c.top - f.top + c.height / 2) / vh) * VH;
    return [10.45, 0.5, 0.5 - (y / near - (H / 4 - 0.35) * size) / VH, (size * H) / VH, 0, 0, 0];
  }
  const pale = new T.Color(0xe9e7e0),
    ink = new T.Color(0x16161a);
  const v3 = new T.Vector3(),
    eX = new T.Vector3(1, 0, 0),
    qa = new T.Quaternion(),
    qb = new T.Quaternion();
  function draw(s: number) {
    let i = 0;
    while (i < keys.length - 2 && s > keys[i + 1][0]) i++;
    const A = keys[i],
      B = keys[i + 1],
      t = ease((s - A[0]) / (B[0] - A[0])),
      k = A.map((x, j) => mix(x, B[j], t)),
      open = s > 1.8 && s < 2.75 ? span(s, 1.85, 2.45) : t,
      scale = (mix(A[3], B[3], open) * VH) / H;
    // small screens: the ball follows the first screen's bottom edge, so it never sits behind the text
    if (s < 1 && (tall || vw < 1024)) k[2] = Math.max(k[2], (first * (1 - s)) / vh + 0.02);
    world.scale.setScalar(scale);
    world.position.set(((k[1] - 0.5) * VH * vw) / vh, (0.5 - k[2]) * VH, 0);
    world.rotation.set(k[4], k[5], k[6]);
    const c = 1 - span(s, 1.75, 2.85),
      lap = span(s, 7.95, 8.7),
      lift = span(s, 8.1, 8.9),
      shut = span(s, 9.85, 10.4),
      tilt = 0.24 * lap * (1 - shut);
    u.uC.value = c;
    u.uWrinkle.value = 1 - 0.62 * span(s, 3.4, 4.2) - 0.3 * span(s, 4.6, 5.3) - 0.08 * lap;
    u.uPlan.value = span(s, 3.55, 4.05);
    u.uDesign.value = span(s, 4.7, 5.6);
    u.uInk.value = clamp((s - 6.1) / 0.75);
    u.uFix.value = clamp((s - 6.95) / 0.5);
    u.uInkOff.value = span(s, 7.8, 8.02);
    u.uFold.value = (Math.PI / 2 - 0.24) * lap + (Math.PI / 2 + 0.24) * shut;
    u.uOff.value = span(s, 9.8, 10.15);
    metal.color.lerpColors(pale, ink, span(s, 9.95, 10.35));
    // from here on the logo is drawn by the page itself (see `sign`)
    world.visible = s < 10.6;
    u.uLap.value = span(s, 7.93, 8.2);
    u.uGlow.value = span(s, 4.7, 5.6) * 0.55 + lap * 0.45;
    const body = span(s, 8.17, 8.5);
    lid.visible = hinge.visible = body > 0.001;
    caps.visible = shut < 0.8;
    lid.scale.z = hinge.scale.z = Math.max(0.001, body);
    hinge.rotation.x = -u.uFold.value;
    lid.position.z = -0.048 * body;
    base.position.z = -0.093;
    sheet.rotation.x = -tilt;
    sheet.position.y = -0.35 * lap;
    const lt = clamp((s - 3.1) / 0.95);
    lines.visible = s > 3.1 && s < 5.6;
    if (lines.visible) {
      wide(lt, mix(3.4, 2.2, lt));
      lm.opacity = 1 - span(s, 5, 5.5);
    }
    // phone: from flat on the sheet to standing in front
    pm.visible = s > 7.97 && s < 10.24;
    if (pm.visible) {
      const f = u.uFold.value;
      v3.set(px, py * Math.cos(f), -py * Math.sin(f) + 0.006).applyAxisAngle(eX, -tilt);
      v3.y -= 0.35 * lap;
      const z = mix(1, 0.7, lift);
      pm.position.set(
        mix(v3.x, 1.92, lift),
        mix(v3.y, -0.45 + PH * 0.35, lift) + Math.sin(lift * Math.PI) * 0.35,
        mix(v3.z, 0.95, lift),
      );
      pm.scale.setScalar(z);
      qa.setFromAxisAngle(eX, -f - tilt);
      qb.setFromEuler(new T.Euler(-0.1, -0.06, 0));
      pm.quaternion.slerpQuaternions(qa, qb, lift);
      // and slips behind the laptop as it closes
      const hide = span(s, 9.8, 10.2);
      pm.position.lerp(v3.set(0.6, 0.55, -0.5), hide);
      pm.scale.multiplyScalar(1 - 0.35 * hide);
    }
    bm.opacity = 0.34 * span(s, 2.3, 2.9) * (1 - span(s, 7.9, 8.3));
    back.visible = bm.opacity > 0.001;
    const early = s < 5;
    floor.visible = s < 2.4 || (s > 8 && s < 10.4);
    floor.position.y = early ? -0.7 : -0.46;
    floor.rotation.set(-Math.PI / 2, 0, 0);
    fm.opacity = early ? 0.2 * (1 - span(s, 1.8, 2.3)) : 0.24 * span(s, 8.2, 8.8) * (1 - shut);
    if (early) {
      world.rotation.set(0, 0, 0);
      mesh.rotation.set(k[4] * c, k[5] * c, k[6] * c);
      world.rotation.set(mix(k[4], 0.3, c), k[5] * (1 - c), k[6] * (1 - c));
    } else mesh.rotation.set(0, 0, 0);
    warm.style.opacity = (span(s, 6, 8.8) * 0.9 + span(s, 1, 4) * 0.1).toFixed(3);
    gl.render(scene, cam);
  }
  /** The logo: the closed laptop's outline shrinks to the tile, the "&" is written, the words slide out from behind. */
  function sign(s: number) {
    const m = span(s, 10.6, 11.05),
      set = (k: string, v: string | number) => logo.style.setProperty("--" + k, String(v));
    set("tile-w", mix(slab.w, slab.tile, m) + "px");
    set("tile-h", mix(slab.h, slab.tile, m) + "px");
    set("tile-r", mix(slab.w * 0.027, slab.tile * 0.219, m) + "px");
    const pen = clamp((s - 10.95) / 0.5);
    set("pen", pen);
    set("whole", pen === 1 ? 1 : 0);
    set("word", span(s, 11.25, 11.65));
    set("say", span(s, 11.5, 11.8));
  }
  // Lighter mode: if frames keep coming slowly while the paper moves, draw fewer pixels, then drop the live shadows.
  // Well above 33 ms on purpose: phones saving power cap pages at 30 frames a second, and that isn't slow.
  function pace(ms: number) {
    if (ms > 1500 || level === SHARP.length - 1) return;
    slow = slow * 0.92 + ms * 0.08;
    if (++seen < 24 || slow < 42) return;
    level++;
    seen = 0;
    slow = 16;
    root.dataset.light = String(level);
    if (level === SHARP.length - 1) {
      sun.castShadow = false;
    }
    drawn = -1;
  }
  const eye = { x: 0, v: 0 },
    soft = phone ? 70 : 150;
  let raf = 0,
    last = 0,
    drawn = -1;
  function frame(now: number) {
    raf = 0;
    const dt = last ? clamp(now - last, 1, 250) : 16;
    if (last && ready) pace(now - last);
    last = now;
    const goal = clamp(scrollY - top, 0, goalMax),
      y = follow(eye, goal, dt, soft),
      s = y <= first ? y / first : 1 + ((y - first) / (goalMax - first)) * (LAST - 1);
    for (const f of figs) {
      const e = 0.16,
        v = ease((s - f.a) / e) * (1 - ease((s - f.b + e) / e)),
        out = scrollY - top - goalMax;
      f.n.style.opacity = String(out < canvasH ? v : 0);
      if (f.end) f.end.style.visibility = s > 11.55 && out < canvasH ? "visible" : "hidden";
      f.n.style.setProperty("--v", String(v));
      f.n.style.setProperty("--dir", s > (f.a + Math.min(f.b, 10)) / 2 ? "-1" : "1");
      f.n.style.marginTop = out > 0 ? -out + "px" : "";
      if (f.n === logo) sign(s);
      else if (tall) f.n.style.marginBottom = out > 0 ? out + "px" : "";
    }
    const resting = y === goal;
    if (!resting) {
      clearTimeout(restTimer);
      restTimer = 0;
      if (sharpen(SHARP[level])) drawn = -1;
    }
    if (ready && s !== drawn && scrollY - top < goalMax + canvasH) {
      draw(s);
      drawn = s;
      canvas.style.opacity = "1";
      root.dataset.ready = "1";
    }
    if (!resting) wake();
    else {
      last = 0;
      restTimer ||= window.setTimeout(() => {
        restTimer = 0;
        if (!sharpen(level === 0 ? 3 : 2)) return;
        drawn = -1;
        wake();
      }, 140);
    }
  }
  function wake() {
    raf ||= requestAnimationFrame(frame);
  }
  const layout = () => {
    measure();
    drawn = -1;
    wake();
  };
  const box = new AbortController(),
    on = { signal: box.signal, passive: true };
  eye.x = clamp(scrollY - (root.getBoundingClientRect().top + scrollY), 0, 1e9);
  layout();
  document.fonts.ready.then(() => !box.signal.aborted && layout());
  addEventListener("scroll", wake, on);
  // phone address bars change the height all the time, so small height changes are ignored
  let w0 = innerWidth,
    h0 = innerHeight;
  addEventListener(
    "resize",
    () => {
      if (innerWidth !== w0 || Math.abs(innerHeight - h0) > 160) {
        w0 = innerWidth;
        h0 = innerHeight;
        layout();
      }
    },
    on,
  );
  canvas.addEventListener(
    "webglcontextlost",
    (e) => {
      e.preventDefault();
      stop();
      onFail();
    },
    { signal: box.signal },
  );
  function stop() {
    box.abort();
    cancelAnimationFrame(raf);
    clearTimeout(restTimer);
    scene.traverse((o) => {
      if (o instanceof T.Mesh) {
        o.geometry.dispose();
        for (const m of [o.material].flat()) m.dispose();
      }
    });
    Object.values(U).forEach((t) => t.dispose());
    gl.dispose();
  }
  return stop;
}
