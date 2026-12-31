import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { BeamCalculation } from '../types/beam';
import { STEP_THEMES } from '../data/is456Clauses';

interface BeamViewport3DProps {
  calc: BeamCalculation;
  activeStep: number;
  opacityPct: number;
  cutawayPct: number;
  showStress: boolean;
  showCracks: boolean;
  onOpacityChange: (v: number) => void;
  onCutawayChange: (v: number) => void;
  onToggleStress: () => void;
  onToggleCracks: () => void;
  resetSignal: number;
}

const _camTarget = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function disposeGroup(g: THREE.Group): void {
  while (g.children.length > 0) {
    const obj = g.children[0];
    if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
      obj.geometry?.dispose();
      const mat = obj.material;
      if (Array.isArray(mat)) {
        mat.forEach((m) => m.dispose());
      } else if (mat) {
        mat.dispose();
      }
    } else if (obj instanceof THREE.ArrowHelper) {
      obj.line?.geometry?.dispose();
      if (obj.line?.material instanceof THREE.Material) obj.line.material.dispose();
      obj.cone?.geometry?.dispose();
      if (obj.cone?.material instanceof THREE.Material) obj.cone.material.dispose();
    }
    g.remove(obj);
  }
}

function makeTube(
  pts: THREE.Vector3[],
  radius: number,
  material: THREE.Material,
  segs = 22
): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.08);
  const geo = new THREE.TubeGeometry(curve, segs, radius, 8, false);
  return new THREE.Mesh(geo, material);
}

function buildSectionShape(c: BeamCalculation): THREE.Shape {
  const shape = new THREE.Shape();
  const D = c.D / 1000;
  const bw = c.b / 1000;
  if (c.mode !== 'flanged') {
    shape.moveTo(-bw / 2, 0);
    shape.lineTo(bw / 2, 0);
    shape.lineTo(bw / 2, D);
    shape.lineTo(-bw / 2, D);
    shape.closePath();
  } else {
    const bf = c.bf / 1000;
    const Df = c.Df / 1000;
    if (c.flangeType === 'T') {
      shape.moveTo(-bw / 2, 0);
      shape.lineTo(bw / 2, 0);
      shape.lineTo(bw / 2, D - Df);
      shape.lineTo(bf / 2, D - Df);
      shape.lineTo(bf / 2, D);
      shape.lineTo(-bf / 2, D);
      shape.lineTo(-bf / 2, D - Df);
      shape.lineTo(-bw / 2, D - Df);
      shape.closePath();
    } else {
      shape.moveTo(-bw / 2, 0);
      shape.lineTo(bw / 2, 0);
      shape.lineTo(bw / 2, D - Df);
      shape.lineTo(-bw / 2 + bf, D - Df);
      shape.lineTo(-bw / 2 + bf, D);
      shape.lineTo(-bw / 2, D);
      shape.closePath();
    }
  }
  return shape;
}

function computeCameraForStep(step: number, c: BeamCalculation): { pos: THREE.Vector3; look: THREE.Vector3 } {
  const D = c.D / 1000;
  const L = Math.min(7.5, Math.max(3.2, c.Leff_m));
  const cy = D * 0.5;
  if (step === 1 || step === 7) {
    return { pos: new THREE.Vector3(L * 0.5 + 0.9, 0.34, 0.95), look: new THREE.Vector3(L * 0.45, 0.14, 0) };
  }
  if (step === 2 || step === 4) {
    return { pos: new THREE.Vector3(L * 0.65 + 1.4, cy + 0.15, 0.15), look: new THREE.Vector3(0, cy, 0) };
  }
  if (step === 3 || step === 6) {
    return { pos: new THREE.Vector3(0, cy + 0.25, L * 1.15), look: new THREE.Vector3(0, cy, 0) };
  }
  return { pos: new THREE.Vector3(L * 0.72, D + 1.35, L * 0.85), look: new THREE.Vector3(0, cy, 0) };
}

export function BeamViewport3D({
  calc,
  activeStep,
  opacityPct,
  cutawayPct,
  showStress,
  showCracks,
  onOpacityChange,
  onCutawayChange,
  onToggleStress,
  onToggleCracks,
  resetSignal,
}: BeamViewport3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const [controlsOpen, setControlsOpen] = useState(true);

  const threeRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    concreteGroup: THREE.Group;
    rebarGroup: THREE.Group;
    stirrupGroup: THREE.Group;
    naGroup: THREE.Group;
    udlGroup: THREE.Group;
    crackGroup: THREE.Group;
    supportGroup: THREE.Group;
    coverGroup: THREE.Group;
    isSoftwareGl: boolean;
    camActive: boolean;
    requestRender: () => void;
    lastTime: number;
  } | null>(null);

  const triggerCamTransition = (step: number, c: BeamCalculation) => {
    const ctx = threeRef.current;
    if (!ctx) return;
    const { pos, look } = computeCameraForStep(step, c);
    _camTarget.copy(pos);
    _lookTarget.copy(look);
    ctx.camActive = true;
    ctx.lastTime = performance.now();
    ctx.requestRender();
  };

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const isSoftwareGl = detectSoftwareGl();
    const scene = new THREE.Scene();

    const w = mount.clientWidth || 600;
    const h = mount.clientHeight || 340;
    const camera = new THREE.PerspectiveCamera(38, w / h, 0.05, 100);
    camera.position.set(4.5, 2.2, 4.8);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    renderer.domElement.className = 'absolute inset-0 w-full h-full block outline-none cursor-grab active:cursor-grabbing';
    mount.innerHTML = '';
    mount.appendChild(renderer.domElement);

    // Studio environment map for crisp metallic rebar reflections
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 0.7;
    controls.maxDistance = 24;
    controls.target.set(0, 0.28, 0);

    // Three-point studio rig
    scene.add(new THREE.HemisphereLight(0xe0f2fe, 0x0f172a, 0.95));
    const key = new THREE.DirectionalLight(0xfff7ed, 1.35);
    key.position.set(6, 10, 7);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0x93c5fd, 0.55);
    fill.position.set(-7, 5, 4);
    scene.add(fill);
    const rim = new THREE.DirectionalLight(0x38bdf8, 0.75);
    rim.position.set(-5, 4, -7);
    scene.add(rim);

    const grid = new THREE.GridHelper(24, 48, 0x334155, 0x1e293b);
    grid.position.y = -0.44;
    scene.add(grid);

    const concreteGroup = new THREE.Group();
    const rebarGroup = new THREE.Group();
    const stirrupGroup = new THREE.Group();
    const naGroup = new THREE.Group();
    const udlGroup = new THREE.Group();
    const crackGroup = new THREE.Group();
    const supportGroup = new THREE.Group();
    const coverGroup = new THREE.Group();
    scene.add(
      concreteGroup,
      rebarGroup,
      stirrupGroup,
      naGroup,
      udlGroup,
      crackGroup,
      supportGroup,
      coverGroup
    );

    let frameId = 0;
    let disposed = false;
    let renderBusy = false;
    let renderDirty = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const st = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
          if (st === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    };

    const ctx = {
      scene,
      camera,
      renderer,
      controls,
      concreteGroup,
      rebarGroup,
      stirrupGroup,
      naGroup,
      udlGroup,
      crackGroup,
      supportGroup,
      coverGroup,
      isSoftwareGl,
      camActive: false,
      lastTime: performance.now(),
      requestRender: () => {
        if (disposed) return;
        if (renderBusy) {
          renderDirty = true;
          return;
        }
        renderBusy = true;
        frameId = window.requestAnimationFrame(() => {
          if (disposed) return;
          renderDirty = false;
          const now = performance.now();
          const dt = Math.min(0.05, Math.max(0.001, (now - ctx.lastTime) / 1000));
          ctx.lastTime = now;

          let needsAnother = false;
          if (ctx.camActive) {
            if (isSoftwareGl) {
              camera.position.copy(_camTarget);
              controls.target.copy(_lookTarget);
              ctx.camActive = false;
            } else {
              const alpha = 1 - Math.exp(-8 * dt);
              camera.position.lerp(_camTarget, alpha);
              controls.target.lerp(_lookTarget, alpha);
              if (
                camera.position.distanceTo(_camTarget) < 0.025 &&
                controls.target.distanceTo(_lookTarget) < 0.025
              ) {
                camera.position.copy(_camTarget);
                controls.target.copy(_lookTarget);
                ctx.camActive = false;
              } else {
                needsAnother = true;
              }
            }
          }

          const dampingChanged = controls.update();
          if (dampingChanged && !isSoftwareGl) needsAnother = true;

          renderer.render(scene, camera);

          const done = () => {
            renderBusy = false;
            if (renderDirty || needsAnother) ctx.requestRender();
          };
          if (isSoftwareGl) afterDraw(done);
          else done();
        });
      },
    };

    threeRef.current = ctx;

    const onControlStart = () => {
      ctx.camActive = false;
    };
    const onControlChange = () => {
      ctx.requestRender();
    };
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('change', onControlChange);

    const onContextLost = (e: Event) => {
      e.preventDefault();
    };
    const onContextRestored = () => {
      ctx.requestRender();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    let resizeRaf = 0;
    let lastW = w;
    let lastH = h;
    const ro = new ResizeObserver(() => {
      if (disposed || !mount) return;
      if (resizeRaf) window.cancelAnimationFrame(resizeRaf);
      resizeRaf = window.requestAnimationFrame(() => {
        resizeRaf = 0;
        if (disposed || !mount) return;
        const nw = mount.clientWidth;
        const nh = mount.clientHeight;
        if (!nw || !nh || (nw === lastW && nh === lastH)) return;
        lastW = nw;
        lastH = nh;
        camera.aspect = nw / nh;
        camera.updateProjectionMatrix();
        renderer.setSize(nw, nh, false);
        ctx.requestRender();
      });
    });
    ro.observe(mount);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.cancelAnimationFrame(resizeRaf);
      window.clearTimeout(frameId);
      ro.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('change', onControlChange);
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      [
        concreteGroup,
        rebarGroup,
        stirrupGroup,
        naGroup,
        udlGroup,
        crackGroup,
        supportGroup,
        coverGroup,
      ].forEach(disposeGroup);
      envTarget.dispose();
      renderer.dispose();
      threeRef.current = null;
    };
  }, []);

  // Rebuild 3D geometry whenever beam parameters or toggles change
  useEffect(() => {
    const ctx = threeRef.current;
    if (!ctx) return;
    const {
      concreteGroup,
      rebarGroup,
      stirrupGroup,
      naGroup,
      udlGroup,
      crackGroup,
      supportGroup,
      coverGroup,
    } = ctx;

    [
      concreteGroup,
      rebarGroup,
      stirrupGroup,
      naGroup,
      udlGroup,
      crackGroup,
      supportGroup,
      coverGroup,
    ].forEach(disposeGroup);

    const c = calc;
    const L = Math.min(7.5, Math.max(3.2, c.Leff_m));
    const bs = 0.32;
    const D = c.D / 1000;
    const bw = c.b / 1000;
    const cov = c.c / 1000;
    const rV = Math.max(0.005, c.diaV / 2000);
    const rT = Math.max(0.008, c.diaT / 2000);
    const rC = Math.max(0.006, c.diaC / 2000);
    const naY = D - c.naDepth / 1000;
    const sagAmp = showCracks ? 0.11 : 0;

    // Support pedestals
    const pedMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.78, metalness: 0.12 });
    const pedGeo = new THREE.BoxGeometry(bs, 0.44, bw + 0.08);
    const pL = new THREE.Mesh(pedGeo, pedMat);
    pL.position.set(-L / 2, -0.22, 0);
    const pR = new THREE.Mesh(pedGeo, pedMat);
    pR.position.set(L / 2, -0.22, 0);
    supportGroup.add(pL, pR);

    // Concrete body (X-Ray & Cutaway)
    const cutFrac = cutawayPct / 100;
    const concLen = Math.max(0.15, (L + bs) * (1 - cutFrac));
    const concOp = opacityPct / 100;
    if (concOp > 0.02 && cutFrac < 0.98) {
      const geo = new THREE.ExtrudeGeometry(buildSectionShape(c), {
        depth: concLen,
        bevelEnabled: false,
        steps: sagAmp > 0 ? 18 : 1,
      });
      geo.translate(0, 0, -concLen / 2);
      geo.rotateY(Math.PI / 2);
      geo.translate(-(L + bs - concLen) / 2, 0, 0);
      if (sagAmp > 0) {
        const pos = geo.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          const n = Math.min(1, Math.abs(pos.getX(i)) / (L / 2));
          pos.setY(i, pos.getY(i) - sagAmp * (1 - n * n));
        }
        geo.computeVertexNormals();
      }
      concreteGroup.add(
        new THREE.Mesh(
          geo,
          new THREE.MeshPhysicalMaterial({
            color: 0x94a3b8,
            roughness: 0.55,
            metalness: 0.04,
            transparent: concOp < 0.98,
            opacity: concOp,
            depthWrite: concOp > 0.85,
            side: THREE.DoubleSide,
          })
        )
      );
      concreteGroup.add(
        new THREE.LineSegments(
          new THREE.EdgesGeometry(geo, 22),
          new THREE.LineBasicMaterial({
            color: 0x64748b,
            transparent: true,
            opacity: Math.min(0.85, concOp + 0.25),
          })
        )
      );
    }

    // Rebar cage
    const innerHalfW = Math.max(0.03, bw / 2 - cov - rV * 2 - rT);
    const yT1 = cov + rV * 2 + rT;
    const yT2 = yT1 + rT * 2 + Math.max(0.02, c.diaT / 1000);
    const yTop = D - cov - rV * 2 - rC;
    const endX = L / 2 + bs * 0.34;
    const hookH = Math.min(D * 0.44, 0.22);

    const matT1 = new THREE.MeshStandardMaterial({ color: 0xef4444, metalness: 0.78, roughness: 0.26 });
    for (let i = 0; i < c.barsT.layer1; i++) {
      const z =
        c.barsT.layer1 === 1
          ? 0
          : -innerHalfW + (i * 2 * innerHalfW) / (c.barsT.layer1 - 1);
      rebarGroup.add(
        makeTube(
          [
            new THREE.Vector3(-endX, yT1 + hookH, z),
            new THREE.Vector3(-endX, yT1, z),
            new THREE.Vector3(0, yT1 - sagAmp * 0.6, z),
            new THREE.Vector3(endX, yT1, z),
            new THREE.Vector3(endX, yT1 + hookH, z),
          ],
          rT,
          matT1
        )
      );
    }

    if (c.barsT.layer2 > 0) {
      const matT2 = new THREE.MeshStandardMaterial({ color: 0xf97316, metalness: 0.78, roughness: 0.26 });
      for (let i = 0; i < c.barsT.layer2; i++) {
        const z =
          c.barsT.layer2 === 1
            ? 0
            : -innerHalfW + (i * 2 * innerHalfW) / (c.barsT.layer2 - 1);
        rebarGroup.add(
          makeTube(
            [
              new THREE.Vector3(-L * 0.42, yT2, z),
              new THREE.Vector3(0, yT2 - sagAmp * 0.6, z),
              new THREE.Vector3(L * 0.42, yT2, z),
            ],
            rT,
            matT2,
            16
          )
        );
      }
      const spMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7, roughness: 0.32 });
      [-L * 0.3, 0, L * 0.3].forEach((px) => {
        const pin = new THREE.Mesh(
          new THREE.CylinderGeometry(0.008, 0.008, innerHalfW * 2.1, 8),
          spMat
        );
        pin.rotation.x = Math.PI / 2;
        pin.position.set(px, (yT1 + yT2) / 2 - sagAmp * 0.4, 0);
        rebarGroup.add(pin);
      });
    }

    const matC = new THREE.MeshStandardMaterial({
      color: c.AscReq > 0 ? 0x3b82f6 : 0x06b6d4,
      metalness: 0.78,
      roughness: 0.26,
    });
    for (let i = 0; i < c.barsC.layer1; i++) {
      const z =
        c.barsC.layer1 === 1
          ? 0
          : -innerHalfW + (i * 2 * innerHalfW) / (c.barsC.layer1 - 1);
      rebarGroup.add(
        makeTube(
          [
            new THREE.Vector3(-endX, yTop - hookH * 0.75, z),
            new THREE.Vector3(-endX, yTop, z),
            new THREE.Vector3(0, yTop - sagAmp * 0.6, z),
            new THREE.Vector3(endX, yTop, z),
            new THREE.Vector3(endX, yTop - hookH * 0.75, z),
          ],
          rC,
          matC
        )
      );
    }

    if (c.needsSideFace) {
      const matSF = new THREE.MeshStandardMaterial({ color: 0xa855f7, metalness: 0.75, roughness: 0.28 });
      [D * 0.42, D * 0.62].forEach((sy) =>
        [-innerHalfW, innerHalfW].forEach((sz) => {
          const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, L, 8), matSF);
          bar.rotation.z = Math.PI / 2;
          bar.position.set(0, sy - sagAmp * 0.3, sz);
          rebarGroup.add(bar);
        })
      );
    }

    if (c.mode === 'flanged') {
      const matFl = new THREE.MeshStandardMaterial({ color: 0x10b981, metalness: 0.75, roughness: 0.28 });
      const flY = D - c.Df / 2000;
      const bfM = c.bf / 1000;
      const zMin = c.flangeType === 'T' ? -bfM / 2 + 0.05 : -bw / 2 + 0.05;
      const zMax = c.flangeType === 'T' ? bfM / 2 - 0.05 : -bw / 2 + bfM - 0.05;
      for (let i = 0; i < 12; i++) {
        const x = -L / 2 + (i * L) / 11;
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, zMax - zMin, 6), matFl);
        bar.rotation.x = Math.PI / 2;
        bar.position.set(x, flY, (zMin + zMax) / 2);
        rebarGroup.add(bar);
      }
    }

    // Closed Stirrups with 135° Hooks
    const matSt = new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.78, roughness: 0.24 });
    const stZ = Math.max(0.035, bw / 2 - cov - rV);
    const stYBot = cov + rV;
    const stYTop = D - cov - rV;
    const hLen = 0.06;
    const sXs: number[] = [];
    const qL = L / 4;
    const stepSup = Math.max(0.14, Math.min(0.26, c.svSupport / 1000));
    const stepMid = Math.max(stepSup, Math.min(0.4, c.svMidspan / 1000));
    for (let x = -L / 2 + 0.08; x <= -qL; x += stepSup) sXs.push(x);
    for (let x = -qL + stepMid; x < qL; x += stepMid) sXs.push(x);
    for (let x = qL; x <= L / 2 - 0.08; x += stepSup) sXs.push(x);
    sXs.forEach((sx, idx) => {
      const dy = -sagAmp * (1 - Math.pow(Math.min(1, Math.abs(sx) / (L / 2)), 2)) * 0.6;
      const alt = idx % 2 === 0 ? 1 : -1;
      stirrupGroup.add(
        makeTube(
          [
            new THREE.Vector3(sx, stYTop - hLen + dy, alt * (stZ - hLen)),
            new THREE.Vector3(sx, stYTop + dy, alt * stZ),
            new THREE.Vector3(sx, stYBot + dy, alt * stZ),
            new THREE.Vector3(sx, stYBot + dy, -alt * stZ),
            new THREE.Vector3(sx, stYTop + dy, -alt * stZ),
            new THREE.Vector3(sx, stYTop + dy, alt * stZ),
            new THREE.Vector3(sx, stYTop - hLen * 0.8 + dy, alt * (stZ - hLen * 0.8)),
          ],
          rV,
          matSt,
          20
        )
      );
    });

    // Cover clearance frame & spacer blocks
    const cfX = L / 2 + bs * 0.505;
    const mOut = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(0.005, D, bw)),
      new THREE.LineBasicMaterial({ color: 0x38bdf8 })
    );
    const mIn = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(0.005, D - 2 * cov, bw - 2 * cov)),
      new THREE.LineBasicMaterial({ color: 0x10b981 })
    );
    mOut.position.set(cfX, D / 2, 0);
    mIn.position.set(cfX + 0.004, D / 2, 0);
    coverGroup.add(mOut, mIn);

    const blkMat = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.6, metalness: 0.05 });
    const blkGeo = new THREE.BoxGeometry(0.045, cov, 0.045);
    for (let bx = -L / 2 + 0.5; bx <= L / 2 - 0.4; bx += 1.0) {
      const b1 = new THREE.Mesh(blkGeo, blkMat);
      b1.position.set(bx, cov / 2, -stZ * 0.65);
      const b2 = new THREE.Mesh(blkGeo, blkMat);
      b2.position.set(bx, cov / 2, stZ * 0.65);
      coverGroup.add(b1, b2);
    }

    // Stress block prism & NA plane
    if (showStress) {
      const naW = (c.mode === 'flanged' ? c.bf : c.b) / 1000 + 0.08;
      const naPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(L + 0.06, naW),
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.28,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      naPlane.rotation.x = -Math.PI / 2;
      naPlane.position.set(0, naY - sagAmp * 0.4, 0);
      naGroup.add(naPlane);

      const sbShape = new THREE.Shape();
      const sbD = 0.36;
      if (c.mode === 'wsm') {
        sbShape.moveTo(0, naY);
        sbShape.lineTo(sbD, D);
        sbShape.lineTo(0, D);
        sbShape.closePath();
      } else {
        const rectY = D - (3 / 7) * (D - naY);
        sbShape.moveTo(0, naY);
        sbShape.quadraticCurveTo(sbD, (naY + rectY) * 0.55, sbD, rectY);
        sbShape.lineTo(sbD, D);
        sbShape.lineTo(0, D);
        sbShape.closePath();
      }
      const sbGeo = new THREE.ExtrudeGeometry(sbShape, { depth: bw, bevelEnabled: false });
      sbGeo.translate(L / 2 + bs * 0.54, 0, -bw / 2);
      naGroup.add(
        new THREE.Mesh(
          sbGeo,
          new THREE.MeshPhysicalMaterial({
            color: c.mode === 'wsm' ? 0x38bdf8 : 0x10b981,
            transparent: true,
            opacity: 0.58,
            roughness: 0.35,
          })
        )
      );
    }

    // UDL load arrows
    const aCount = Math.max(7, Math.round(L * 2));
    const aLen = 0.34;
    const uBar = new THREE.Mesh(
      new THREE.BoxGeometry(L - 0.16, 0.018, 0.018),
      new THREE.MeshBasicMaterial({ color: 0xf43f5e })
    );
    uBar.position.set(0, D + aLen + 0.08, 0);
    udlGroup.add(uBar);
    for (let i = 0; i < aCount; i++) {
      const x = -L / 2 + 0.08 + (i * (L - 0.16)) / (aCount - 1);
      udlGroup.add(
        new THREE.ArrowHelper(
          new THREE.Vector3(0, -1, 0),
          new THREE.Vector3(x, D + aLen + 0.08, 0),
          aLen,
          0xf43f5e,
          0.08,
          0.05
        )
      );
    }

    // Flexural cracks
    if (showCracks) {
      const cMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.9 });
      for (let i = -3; i <= 3; i++) {
        const x = i * (L * 0.085);
        const dy = -sagAmp * (1 - Math.pow(Math.min(1, Math.abs(x) / (L / 2)), 2));
        const h = Math.min(naY * 0.8, 0.16 * (1 - Math.abs(i) * 0.14));
        const m = new THREE.Mesh(new THREE.BoxGeometry(0.01, h, bw + 0.012), cMat);
        m.position.set(x, h / 2 + dy, 0);
        crackGroup.add(m);
      }
    }

    ctx.requestRender();
  }, [calc, opacityPct, cutawayPct, showStress, showCracks]);

  // Smooth camera transition when active step changes
  useEffect(() => {
    triggerCamTransition(activeStep, calc);
  }, [activeStep]);

  // Reset camera when user clicks Reset Cam
  useEffect(() => {
    if (resetSignal > 0) triggerCamTransition(5, calc);
  }, [resetSignal]);

  const theme = STEP_THEMES[activeStep - 1] || STEP_THEMES[0];

  return (
    <div
      id="threePanel"
      className="relative flex-[54] min-h-[340px] rounded-2xl overflow-hidden shadow-lg border border-slate-800 cad-viewport flex flex-col"
    >
      <div ref={mountRef} className="relative w-full h-full flex-1 min-h-0 overflow-hidden" />

      {webglFailed && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-950/90 text-slate-200 text-sm p-6 text-center z-30">
          WebGL is unavailable in this browser context. Use the 2D AutoCAD drawings panel below to inspect the cross-section, elevation, and stress block.
        </div>
      )}

      {/* Top-Left Step Label + Compact Rebar Color Legend */}
      <div className="absolute top-2.5 left-2.5 z-20 flex flex-col gap-1.5 max-w-[68%] pointer-events-none">
        <div className="inline-flex items-center gap-2 bg-slate-900/92 border border-slate-700 rounded-lg px-2.5 py-1 shadow w-fit">
          <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: theme.border }} />
          <span className="text-[11px] font-bold text-slate-100 truncate">
            Step {activeStep}: {theme.name}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 bg-slate-950/88 border border-slate-800 rounded-lg px-2.5 py-1 text-[9.5px] text-slate-200 font-medium shadow">
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-sm bg-red-500" />L1 Tens
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-sm bg-orange-500" />L2 Tens
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-sm bg-blue-500" />Comp/<span className="w-2 h-2 rounded-sm bg-cyan-400" />Hang
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-sm bg-yellow-400" />Stirrups
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-sm bg-purple-500" />Side
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-sm bg-emerald-400" />Cover/Flange
          </span>
        </div>
      </div>

      {/* Top-Right Status Indicator (static, text-first) */}
      <div
        className={`absolute top-2.5 right-2.5 z-20 flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-bold shadow pointer-events-none border ${
          calc.status === 'danger'
            ? 'bg-rose-950/92 border-rose-500/70 text-rose-200'
            : 'bg-emerald-950/92 border-emerald-500/60 text-emerald-200'
        }`}
      >
        <span>{calc.status === 'danger' ? '▲' : '✓'}</span>
        <span>{calc.statusLabel}</span>
      </div>

      {/* Collapsible Bottom 3D Control Dock */}
      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-20 w-[calc(100%-16px)] flex flex-col items-center">
        <button
          type="button"
          onClick={() => setControlsOpen((o) => !o)}
          className="px-2.5 py-0.5 rounded-t-md bg-slate-900/92 border border-b-0 border-slate-700 text-[10px] font-semibold text-slate-300 hover:text-white transition-colors"
        >
          {controlsOpen ? '▾ Hide Controls' : '▴ Show Controls'}
        </button>
        {controlsOpen && (
          <div className="w-full bg-slate-900/95 border border-slate-700 rounded-xl p-2 shadow-xl flex flex-wrap items-center justify-between gap-2 text-[10.5px]">
            <div className="flex flex-wrap items-center gap-3 font-mono-eng text-slate-200">
              <label className="flex items-center gap-1.5">
                <span>X-Ray</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={opacityPct}
                  onChange={(e) => onOpacityChange(Number(e.target.value))}
                  className="w-16 h-1.5 accent-sky-400 cursor-pointer"
                />
                <span className="w-7 text-right">{opacityPct}%</span>
              </label>
              <label className="flex items-center gap-1.5">
                <span>Cutaway</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={cutawayPct}
                  onChange={(e) => onCutawayChange(Number(e.target.value))}
                  className="w-16 h-1.5 accent-amber-400 cursor-pointer"
                />
                <span className="w-7 text-right">{cutawayPct}%</span>
              </label>
            </div>
            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={onToggleStress}
                className={`px-2 py-1 rounded-md font-bold border transition-colors whitespace-nowrap ${
                  showStress
                    ? 'bg-sky-500/20 text-sky-300 border-sky-500/50'
                    : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-slate-200'
                }`}
              >
                Stress Block
              </button>
              <button
                type="button"
                onClick={onToggleCracks}
                className={`px-2 py-1 rounded-md font-bold border transition-colors whitespace-nowrap ${
                  showCracks
                    ? 'bg-rose-500/25 text-rose-300 border-rose-500/50'
                    : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-slate-200'
                }`}
              >
                Deflect &amp; Cracks
              </button>
              <button
                type="button"
                onClick={() => triggerCamTransition(5, calc)}
                className="px-2 py-1 rounded-md font-bold bg-blue-600 hover:bg-blue-500 text-white transition-colors whitespace-nowrap"
              >
                Reset Cam
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
