import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

function tempColor(t01, isHot) {
  const c = new THREE.Color();
  if (isHot) {
    // Merah pekat (panas) -> Jingga hangat
    c.setRGB(0.88, 0.14 + t01 * 0.44, 0.12 + t01 * 0.08);
  } else {
    // Biru sejuk -> Kuning hangat
    c.setRGB(0.02 + t01 * 0.90, 0.50 + t01 * 0.25, 0.82 - t01 * 0.72);
  }
  return c;
}

export class Hex3DViewer {
  constructor(container, onSelectPart) {
    this.container = container;
    this.onSelectPart = onSelectPart;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#F8FAFC');

    const w = container.clientWidth || 640;
    const h = container.clientHeight || 480;
    this.camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 100);
    this.camera.position.set(5.4, 3.2, 6.2);

    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.minDistance = 2.5;
    this.controls.maxDistance = 16;

    // Pencahayaan Bright Studio
    const hemi = new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 1.25);
    this.scene.add(hemi);
    const dir1 = new THREE.DirectionalLight(0xffffff, 1.15);
    dir1.position.set(6, 10, 8);
    this.scene.add(dir1);
    const dir2 = new THREE.DirectionalLight(0xe0f2fe, 0.55);
    dir2.position.set(-7, -3, -6);
    this.scene.add(dir2);

    // Grid perspektif halus
    const grid = new THREE.GridHelper(16, 24, 0xcbd5e1, 0xe2e8f0);
    grid.position.y = -1.75;
    this.scene.add(grid);

    this.rootGroup = new THREE.Group();
    this.scene.add(this.rootGroup);

    this.particleGroup = new THREE.Group();
    this.scene.add(this.particleGroup);

    this.modelType = 'shell_tube';
    this.flowMode = 'counter';
    this.cutaway = 0.80;
    this.explode = 0.0;
    this.isPaused = false;
    this.showParticles = true;
    this.selectedPartId = null;

    this.cutawayMeshes = [];
    this.explodableGroups = [];
    this.partMeshes = new Map();
    this.hotParticles = [];
    this.coldParticles = [];
    this.time = 0;

    this.raycaster = new THREE.Raycaster();
    this.pointerDownPos = { x: 0, y: 0 };

    this.renderer.domElement.addEventListener('pointerdown', (e) => {
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
    });
    this.renderer.domElement.addEventListener('pointerup', (e) => {
      const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
      if (dist < 6) this.handlePick(e);
    });

    window.addEventListener('resize', () => this.resize());
    this.animate();
  }

  resize() {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (w > 0 && h > 0) {
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    }
  }

  setCameraPreset(view) {
    this.controls.target.set(0, 0, 0);
    if (view === 'iso')   this.camera.position.set(5.4, 3.2, 6.2);
    if (view === 'front') this.camera.position.set(0, 0.2, 7.6);
    if (view === 'top')   this.camera.position.set(0, 8.0, 0.01);
    if (view === 'side')  this.camera.position.set(7.8, 0.4, 0.01);
    this.controls.update();
  }

  clearSceneObjects() {
    const disposeGroup = (grp) => {
      grp.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose());
          else obj.material.dispose();
        }
      });
      while (grp.children.length > 0) grp.remove(grp.children[0]);
    };
    disposeGroup(this.rootGroup);
    disposeGroup(this.particleGroup);
    this.cutawayMeshes = [];
    this.explodableGroups = [];
    this.partMeshes.clear();
    this.hotParticles = [];
    this.coldParticles = [];
  }

  registerPartMesh(mesh, partId) {
    mesh.userData.partId = partId;
    if (!this.partMeshes.has(partId)) this.partMeshes.set(partId, []);
    this.partMeshes.get(partId).push(mesh);
  }

  registerExplodable(group, offsetVec) {
    group.userData.basePos = group.position.clone();
    group.userData.explodeOffset = offsetVec.clone();
    this.explodableGroups.push(group);
  }

  buildModel(type) {
    this.modelType = type;
    this.clearSceneObjects();

    if (type === 'shell_tube') this.buildShellAndTube();
    else if (type === 'double_pipe') this.buildDoublePipe();
    else this.buildCrossFlow();

    this.buildParticles(type);
    this.applyCutaway(this.cutaway);
    this.applyExplode(this.explode);
  }

  // =========================================================================
  // MODEL 1: 1-SHELL, 2-TUBE PASS HEAT EXCHANGER
  // =========================================================================
  buildShellAndTube() {
    const L = 4.6, R = 1.05;

    // 1. Kerang Luar (Belakang pepejal + Depan boleh keratan)
    const shellGrp = new THREE.Group();
    const shellMatBack = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.35, roughness: 0.45, side: THREE.DoubleSide });
    const shellBackGeo = new THREE.CylinderGeometry(R, R, L, 48, 1, true, Math.PI, Math.PI);
    shellBackGeo.rotateZ(Math.PI / 2);
    const shellBack = new THREE.Mesh(shellBackGeo, shellMatBack);
    this.registerPartMesh(shellBack, 'shell');
    shellGrp.add(shellBack);

    // Kubah hujung kanan (separuh belakang)
    const capBackGeo = new THREE.SphereGeometry(R, 32, 24, Math.PI, Math.PI, 0, Math.PI / 2);
    capBackGeo.rotateZ(-Math.PI / 2);
    const capBack = new THREE.Mesh(capBackGeo, shellMatBack);
    capBack.position.x = L / 2;
    this.registerPartMesh(capBack, 'shell');
    shellGrp.add(capBack);

    // Kulit depan (Cutaway)
    const shellMatFront = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.25, roughness: 0.35, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false });
    const shellFrontGeo = new THREE.CylinderGeometry(R, R, L, 48, 1, true, 0, Math.PI);
    shellFrontGeo.rotateZ(Math.PI / 2);
    const shellFront = new THREE.Mesh(shellFrontGeo, shellMatFront);
    this.registerPartMesh(shellFront, 'shell');
    this.cutawayMeshes.push(shellFront);
    shellGrp.add(shellFront);

    // Nozel Shell Masuk (Atas Kiri) & Keluar (Bawah Kanan)
    const nozMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 });
    const nozIn = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.55, 24), nozMat);
    nozIn.position.set(-L * 0.36, R + 0.18, 0);
    this.registerPartMesh(nozIn, 'shell');
    shellGrp.add(nozIn);

    const nozOut = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.55, 24), new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 }));
    nozOut.position.set(L * 0.36, -(R + 0.18), 0);
    this.registerPartMesh(nozOut, 'shell');
    shellGrp.add(nozOut);

    this.rootGroup.add(shellGrp);
    this.registerExplodable(shellGrp, new THREE.Vector3(0, 0, -1.6));

    // 2. Plat Pemegang Tiub (Tube Sheet)
    const tsGrp = new THREE.Group();
    const tsMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(R * 1.04, R * 1.04, 0.14, 40).rotateZ(Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.55, roughness: 0.35 })
    );
    tsMesh.position.x = -L / 2;
    this.registerPartMesh(tsMesh, 'tubesheet');
    tsGrp.add(tsMesh);
    this.rootGroup.add(tsGrp);
    this.registerExplodable(tsGrp, new THREE.Vector3(-0.7, 0, 0));

    // 3. Kepala Bonet Kiri + Pembahagi Laluan (Pass Divider)
    const bonGrp = new THREE.Group();
    const bonMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.2, roughness: 0.4, transparent: true, opacity: 0.32, side: THREE.DoubleSide });
    const bonCyl = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.96, R * 0.96, 0.65, 36).rotateZ(Math.PI / 2), bonMat);
    bonCyl.position.x = -L / 2 - 0.38;
    this.registerPartMesh(bonCyl, 'bonnet');
    bonGrp.add(bonCyl);

    // Pembahagi tengah bonet
    const divider = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.06, R * 1.85),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 })
    );
    divider.position.x = -L / 2 - 0.38;
    this.registerPartMesh(divider, 'bonnet');
    bonGrp.add(divider);

    // Nozel Tiub Masuk (Bawah-Kiri) & Keluar (Atas-Kiri)
    const tIn = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.45, 20), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4 }));
    tIn.position.set(-L / 2 - 0.38, -(R + 0.12), 0);
    this.registerPartMesh(tIn, 'bonnet');
    bonGrp.add(tIn);

    const tOut = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.45, 20), new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.4 }));
    tOut.position.set(-L / 2 - 0.38, R + 0.12, 0);
    this.registerPartMesh(tOut, 'bonnet');
    bonGrp.add(tOut);

    this.rootGroup.add(bonGrp);
    this.registerExplodable(bonGrp, new THREE.Vector3(-1.55, 0, 0));

    // 4. 4 Sesekat (Baffles) berselang-seli atas/bawah
    const bafGrp = new THREE.Group();
    const bafMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.45, roughness: 0.4, side: THREE.DoubleSide });
    const shapeBaf = new THREE.Shape();
    shapeBaf.absarc(0, 0, R * 0.96, -Math.PI * 0.22, Math.PI * 1.22, false);
    shapeBaf.closePath();
    const bafGeo = new THREE.ExtrudeGeometry(shapeBaf, { depth: 0.05, bevelEnabled: false });
    bafGeo.rotateY(Math.PI / 2);

    for (let i = 0; i < 4; i++) {
      const bx = -L * 0.32 + i * (L * 0.21);
      const baf = new THREE.Mesh(bafGeo, bafMat);
      baf.position.x = bx;
      if (i % 2 === 1) baf.rotation.x = Math.PI; // Selang-seli atas & bawah
      this.registerPartMesh(baf, 'baffles');
      bafGrp.add(baf);
    }
    this.rootGroup.add(bafGrp);
    this.registerExplodable(bafGrp, new THREE.Vector3(0, 1.35, 0));

    // 5. Berkas Tiub-U (6 tiub-U dalam 2 baris Z)
    const tubeGrp = new THREE.Group();
    const tubeMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.65, roughness: 0.28 });
    const zOffsets = [-0.42, 0.0, 0.42];
    const yHalfOffsets = [0.24, 0.56];

    zOffsets.forEach((zOff) => {
      yHalfOffsets.forEach((yOff) => {
        const pts = [];
        const xStart = -L / 2;
        const xBend = L / 2 - 0.18;
        pts.push(new THREE.Vector3(xStart, -yOff, zOff));
        pts.push(new THREE.Vector3(xBend, -yOff, zOff));
        for (let a = 1; a <= 12; a++) {
          const ang = -Math.PI / 2 + (a / 12) * Math.PI;
          pts.push(new THREE.Vector3(xBend + Math.cos(ang) * yOff, Math.sin(ang) * yOff, zOff));
        }
        pts.push(new THREE.Vector3(xStart, yOff, zOff));
        const curve = new THREE.CatmullRomCurve3(pts);
        const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 44, 0.055, 12, false), tubeMat);
        this.registerPartMesh(mesh, 'tubes');
        tubeGrp.add(mesh);
      });
    });
    this.rootGroup.add(tubeGrp);
    this.registerExplodable(tubeGrp, new THREE.Vector3(1.1, 0, 0.4));
  }

  // =========================================================================
  // MODEL 2: TIUB BERGANDA KONSENTRIK (DOUBLE-PIPE)
  // =========================================================================
  buildDoublePipe() {
    const L = 5.2, rIn = 0.36, rOut = 0.85;

    // 1. Paip Dalaman Panas
    const inGrp = new THREE.Group();
    const inMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.45, roughness: 0.35 });
    const inPipe = new THREE.Mesh(new THREE.CylinderGeometry(rIn, rIn, L + 1.0, 36).rotateZ(Math.PI / 2), inMat);
    this.registerPartMesh(inPipe, 'inner_pipe');
    inGrp.add(inPipe);
    this.rootGroup.add(inGrp);
    this.registerExplodable(inGrp, new THREE.Vector3(0, 0, 1.3));

    // 2. Jaket Luar (Anulus) — separuh belakang pepejal + separuh depan Cutaway
    const annGrp = new THREE.Group();
    const backMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.25, roughness: 0.4, side: THREE.DoubleSide });
    const backShell = new THREE.Mesh(new THREE.CylinderGeometry(rOut, rOut, L, 48, 1, true, Math.PI, Math.PI).rotateZ(Math.PI / 2), backMat);
    this.registerPartMesh(backShell, 'annulus');
    annGrp.add(backShell);

    const frontMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.2, roughness: 0.3, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false });
    const frontShell = new THREE.Mesh(new THREE.CylinderGeometry(rOut, rOut, L, 48, 1, true, 0, Math.PI).rotateZ(Math.PI / 2), frontMat);
    this.registerPartMesh(frontShell, 'annulus');
    this.cutawayMeshes.push(frontShell);
    annGrp.add(frontShell);

    // Bebibir Hujung (Flanges)
    const flMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.5, roughness: 0.35 });
    [-L / 2, L / 2].forEach((fx) => {
      const ring = new THREE.Mesh(new THREE.RingGeometry(rIn + 0.01, rOut + 0.08, 36).rotateY(Math.PI / 2), flMat);
      ring.material.side = THREE.DoubleSide;
      ring.position.x = fx;
      this.registerPartMesh(ring, 'annulus');
      annGrp.add(ring);
    });
    this.rootGroup.add(annGrp);
    this.registerExplodable(annGrp, new THREE.Vector3(0, 0, -1.2));

    // 3. Nozel Masuk & Keluar Anulus
    const nozGrp = new THREE.Group();
    const nozMat = new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.4 });
    [-L * 0.40, L * 0.40].forEach((nx) => {
      const noz = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.55, 24), nozMat);
      noz.position.set(nx, -(rOut + 0.18), 0);
      this.registerPartMesh(noz, 'nozzles');
      nozGrp.add(noz);
    });
    this.rootGroup.add(nozGrp);
    this.registerExplodable(nozGrp, new THREE.Vector3(0, -0.9, 0));
  }

  // =========================================================================
  // MODEL 3: ALIRAN SILANG BERSIRIP (CROSS-FLOW RADIATOR)
  // =========================================================================
  buildCrossFlow() {
    const W = 4.2, H = 2.1, D = 0.85;

    // 1. Tangki Pengumpul Kiri & Kanan (Headers)
    const headGrp = new THREE.Group();
    const headMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.4, roughness: 0.45 });
    [-W / 2 - 0.22, W / 2 + 0.22].forEach((hx) => {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.42, H + 0.25, D + 0.12), headMat);
      box.position.x = hx;
      this.registerPartMesh(box, 'headers');
      headGrp.add(box);
    });
    this.rootGroup.add(headGrp);
    this.registerExplodable(headGrp, new THREE.Vector3(0, 0, -1.1));

    // 2. Berkas Tiub Panas Mendatar (5 baris x 2 lajur)
    const tubeGrp = new THREE.Group();
    const tubeMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.55, roughness: 0.3 });
    for (let r = 0; r < 5; r++) {
      const ty = -H * 0.38 + (r / 4) * (H * 0.76);
      [-0.22, 0.22].forEach((tz) => {
        const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, W, 20).rotateZ(Math.PI / 2), tubeMat);
        tube.position.set(0, ty, tz);
        this.registerPartMesh(tube, 'tubes');
        tubeGrp.add(tube);
      });
    }
    this.rootGroup.add(tubeGrp);
    this.registerExplodable(tubeGrp, new THREE.Vector3(0, 0.9, 0));

    // 3. Sirip Penyejuk Menegak (Cooling Fins) — Cutaway pudarkan sirip bahagian depan/tengah
    const finGrp = new THREE.Group();
    const finMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.6, roughness: 0.35, transparent: true, opacity: 0.85, side: THREE.DoubleSide });
    const nFins = 18;
    for (let i = 0; i < nFins; i++) {
      const fx = -W * 0.46 + (i / (nFins - 1)) * (W * 0.92);
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.025, H, D), finMat.clone());
      fin.position.x = fx;
      this.registerPartMesh(fin, 'fins');
      if (i % 2 === 0) this.cutawayMeshes.push(fin);
      finGrp.add(fin);
    }
    this.rootGroup.add(finGrp);
    this.registerExplodable(finGrp, new THREE.Vector3(0, 0, 1.25));
  }

  // =========================================================================
  // ANIMASI ZARAH ALIRAN 3D BERWARNA TERMA
  // =========================================================================
  buildParticles(type) {
    const sphGeo = new THREE.SphereGeometry(0.055, 10, 10);
    const makePool = (count, isHot) => {
      const list = [];
      for (let i = 0; i < count; i++) {
        const mat = new THREE.MeshBasicMaterial({ color: isHot ? 0xdc2626 : 0x0284c7 });
        const mesh = new THREE.Mesh(sphGeo, mat);
        this.particleGroup.add(mesh);
        list.push({
          mesh,
          t: Math.random(),
          lane: Math.random(),
          row: i % 5,
          sub: i % 3,
          speed: 0.0045 + Math.random() * 0.0025
        });
      }
      return list;
    };

    this.hotParticles = makePool(55, true);
    this.coldParticles = makePool(65, false);
  }

  updateParticles() {
    this.particleGroup.visible = this.showParticles;
    if (!this.showParticles) return;

    const dt = this.isPaused ? 0 : 1;

    if (this.modelType === 'shell_tube') {
      const L = 4.6;
      // Panas: Zig-zag merentasi 4 baffles dalam shell
      for (const p of this.hotParticles) {
        p.t = (p.t + p.speed * dt) % 1;
        const x = -L * 0.44 + p.t * (L * 0.88);
        const y = Math.sin(p.t * Math.PI * 5) * 0.72 + (p.lane - 0.5) * 0.25;
        const z = (p.sub - 1) * 0.42 + Math.cos(p.t * 8) * 0.1;
        p.mesh.position.set(x, y, z);
        p.mesh.material.color.copy(tempColor(p.t, true));
      }
      // Sejuk: Pass 1 bawah (kiri -> kanan) -> pusingan U -> Pass 2 atas (kanan -> kiri)
      const zVals = [-0.42, 0.0, 0.42];
      for (const p of this.coldParticles) {
        p.t = (p.t + p.speed * 1.15 * dt) % 1;
        const z = zVals[p.sub];
        const yOff = p.row % 2 === 0 ? 0.24 : 0.56;
        let x, y;
        if (p.t < 0.45) {
          const f = p.t / 0.45;
          x = -L / 2 + f * (L - 0.18);
          y = -yOff;
        } else if (p.t < 0.55) {
          const ang = -Math.PI / 2 + ((p.t - 0.45) / 0.10) * Math.PI;
          x = (L / 2 - 0.18) + Math.cos(ang) * yOff;
          y = Math.sin(ang) * yOff;
        } else {
          const f = (p.t - 0.55) / 0.45;
          x = (L / 2 - 0.18) - f * (L - 0.18);
          y = yOff;
        }
        p.mesh.position.set(x, y, z);
        p.mesh.material.color.copy(tempColor(p.t, false));
      }
    } else if (this.modelType === 'double_pipe') {
      const L = 5.2;
      for (const p of this.hotParticles) {
        p.t = (p.t + p.speed * dt) % 1;
        const ang = p.lane * Math.PI * 2;
        const rad = 0.08 + (p.row / 5) * 0.18;
        p.mesh.position.set(-L * 0.52 + p.t * (L * 1.04), Math.sin(ang) * rad, Math.cos(ang) * rad);
        p.mesh.material.color.copy(tempColor(p.t, true));
      }
      const isPar = this.flowMode === 'parallel';
      for (const p of this.coldParticles) {
        p.t = (p.t + p.speed * dt) % 1;
        const prog = isPar ? p.t : (1 - p.t);
        const ang = p.lane * Math.PI * 2;
        const rad = 0.50 + (p.sub / 3) * 0.24;
        p.mesh.position.set(-L * 0.48 + prog * (L * 0.96), Math.sin(ang) * rad, Math.cos(ang) * rad);
        p.mesh.material.color.copy(tempColor(p.t, false));
      }
    } else {
      // Cross-Flow Radiator: Panas (+X dalam tiub), Sejuk (+Z melintang 90° merentasi sirip!)
      const W = 4.2, H = 2.1;
      for (const p of this.hotParticles) {
        p.t = (p.t + p.speed * dt) % 1;
        const ty = -H * 0.38 + (p.row / 4) * (H * 0.76);
        const tz = p.sub % 2 === 0 ? -0.22 : 0.22;
        p.mesh.position.set(-W / 2 + p.t * W, ty, tz);
        p.mesh.material.color.copy(tempColor(p.t, true));
      }
      for (const p of this.coldParticles) {
        p.t = (p.t + p.speed * 1.3 * dt) % 1;
        const x = -W * 0.44 + p.lane * (W * 0.88);
        const y = -H * 0.42 + (p.row / 4) * (H * 0.84);
        const z = -1.1 + p.t * 2.2; // Angin melintang menembusi radiator!
        p.mesh.position.set(x, y, z);
        p.mesh.material.color.copy(tempColor(p.t, false));
      }
    }
  }

  applyCutaway(val01) {
    this.cutaway = val01;
    const op = Math.max(0.04, 1.0 - val01 * 0.96);
    for (const m of this.cutawayMeshes) {
      m.material.opacity = op;
      m.visible = val01 < 0.96;
    }
  }

  applyExplode(val01) {
    this.explode = val01;
    for (const grp of this.explodableGroups) {
      grp.position.copy(grp.userData.basePos).addScaledVector(grp.userData.explodeOffset, val01);
    }
  }

  highlightPart(partId) {
    this.selectedPartId = partId;
    this.partMeshes.forEach((meshes, id) => {
      const isSel = id === partId;
      meshes.forEach((m) => {
        if (m.material && m.material.emissive) {
          m.material.emissive.setHex(isSel ? 0x1d4ed8 : 0x000000);
          m.material.emissiveIntensity = isSel ? 0.38 : 0;
        }
      });
    });
  }

  handlePick(e) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const mouse = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );
    this.raycaster.setFromCamera(mouse, this.camera);
    const hits = this.raycaster.intersectObjects(this.rootGroup.children, true);
    for (const hit of hits) {
      if (hit.object.visible && hit.object.userData.partId) {
        this.highlightPart(hit.object.userData.partId);
        if (this.onSelectPart) this.onSelectPart(hit.object.userData.partId);
        break;
      }
    }
  }

  animate() {
    requestAnimationFrame(() => this.animate());
    this.controls.update();
    this.updateParticles();
    this.renderer.render(this.scene, this.camera);
  }
}
