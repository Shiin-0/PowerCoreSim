import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { CONFIG } from '../config.js';
import { SHADERS } from '../shaders/shaders.js';

export class Environment {
  constructor(scene) {
    const initialTheme = CONFIG.themes[CONFIG.defaults.theme];

    // Yansıtıcı Zemin
    const floorGeo = new THREE.CircleGeometry(30, 64);
    this.groundReflector = new Reflector(floorGeo, {
      clipBias: 0.003,
      textureWidth: Math.floor(window.innerWidth * 0.5),
      textureHeight: Math.floor(window.innerHeight * 0.5),
      color: 0x4a4e57
    });
    this.groundReflector.rotation.x = -Math.PI / 2;
    scene.add(this.groundReflector);

    this.glassFloorMat = new THREE.MeshStandardMaterial({
      color: 0x14171f,
      roughness: 0.45,
      metalness: 0.25,
      transparent: true,
      opacity: 1 - CONFIG.defaults.floorReflection
    });
    const glassFloor = new THREE.Mesh(floorGeo, this.glassFloorMat);
    glassFloor.rotation.x = -Math.PI / 2;
    glassFloor.position.y = 0.002;
    glassFloor.receiveShadow = true;
    glassFloor.updateMatrix();
    glassFloor.matrixAutoUpdate = false;
    scene.add(glassFloor);

    const grid = new THREE.GridHelper(30, 30, 0x2a303c, 0x1c2028);
    grid.position.y = 0.005;
    grid.updateMatrix();
    grid.matrixAutoUpdate = false;
    scene.add(grid);

    // Sergi Kaidesi
    const baseMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 1.4, 0.42, 48),
      new THREE.MeshStandardMaterial({ color: 0x20242d, roughness: 0.45, metalness: 0.45 })
    );
    baseMesh.position.y = 0.21;
    baseMesh.castShadow = true;
    baseMesh.receiveShadow = true;
    baseMesh.updateMatrix();
    baseMesh.matrixAutoUpdate = false;
    scene.add(baseMesh);

    this.ringMat = new THREE.MeshStandardMaterial({
      color: initialTheme.primary,
      emissive: initialTheme.primary,
      emissiveIntensity: 1.5,
      roughness: 0.25,
      metalness: 0.8
    });
    const ringMesh = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.024, 16, 64), this.ringMat);
    ringMesh.rotation.x = Math.PI / 2;
    ringMesh.position.y = 0.42;
    ringMesh.updateMatrix();
    ringMesh.matrixAutoUpdate = false;
    scene.add(ringMesh);

    // Şok Dalgası
    this.shockwaveMat = new THREE.ShaderMaterial({
      uniforms: {
        uProgress: { value: 1.0 },
        uPower: { value: 1.0 },
        uColor: { value: new THREE.Color(initialTheme.primary) }
      },
      vertexShader: SHADERS.shockwave.vertex,
      fragmentShader: SHADERS.shockwave.fragment,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    this.shockwaveMesh = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), this.shockwaveMat);
    this.shockwaveMesh.rotation.x = -Math.PI / 2;
    this.shockwaveMesh.position.y = 0.025;
    this.shockwaveMesh.visible = false;
    this.shockwaveMesh.updateMatrix();
    this.shockwaveMesh.matrixAutoUpdate = false;
    scene.add(this.shockwaveMesh);
    this.shockwaveProgress = -1;

    // Tepe Spot ve Işık Konisi
    this.spotLight = new THREE.SpotLight(0xeef6ff, CONFIG.defaults.spotIntensity, 16, Math.PI / 5.5, 0.7, 1.5);
    this.spotLight.position.set(0, 6.8, 0);
    this.spotLight.target.position.set(0, 0.4, 0);
    scene.add(this.spotLight, this.spotLight.target);

    this.coneMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color(initialTheme.primary) },
        uOpacity: { value: CONFIG.defaults.coneOpacity }
      },
      vertexShader: SHADERS.lightCone.vertex,
      fragmentShader: SHADERS.lightCone.fragment,
      transparent: true,
      depthWrite: false,
      side: THREE.FrontSide,
      blending: THREE.AdditiveBlending
    });
    const lightCone = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 2.7, 6.4, 48, 1, true), this.coneMat);
    lightCone.position.y = 3.2;
    lightCone.updateMatrix();
    lightCone.matrixAutoUpdate = false;
    scene.add(lightCone);

    // Işıklar
    this.mainLight = new THREE.DirectionalLight(0xfff5e6, CONFIG.defaults.lightIntensity);
    this.mainLight.position.set(4, 6, 4);
    this.mainLight.castShadow = true;
    this.mainLight.shadow.mapSize.set(1024, 1024);
    this.mainLight.shadow.bias = -0.0005;
    this.mainLight.shadow.camera.left = -2.8;
    this.mainLight.shadow.camera.right = 2.8;
    this.mainLight.shadow.camera.top = 2.8;
    this.mainLight.shadow.camera.bottom = -2.8;
    this.mainLight.shadow.camera.near = 1;
    this.mainLight.shadow.camera.far = 14;
    this.mainLight.shadow.camera.updateProjectionMatrix();
    scene.add(this.mainLight);

    this.rimLight = new THREE.PointLight(initialTheme.primary, 5.5, 14);
    this.rimLight.position.set(-3, 3.4, -3);
    scene.add(this.rimLight);

    this.corePointLight = new THREE.PointLight(initialTheme.primary, 0.8, 6);
    this.corePointLight.position.set(0, CONFIG.baseCoreY, 0);
    scene.add(this.corePointLight);

    // Holografik Zemin Halkaları + Ses Spektrumu
    this.holoRingMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uCharge: { value: 0 },
        uColor: { value: new THREE.Color(initialTheme.primary) },
        uSpectrum: { value: new Float32Array(32) }
      },
      vertexShader: SHADERS.holoRing.vertex,
      fragmentShader: SHADERS.holoRing.fragment,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    this.holoRingMesh = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.4), this.holoRingMat);
    this.holoRingMesh.rotation.x = -Math.PI / 2;
    this.holoRingMesh.position.y = 0.015;
    this.holoRingMesh.updateMatrix();
    this.holoRingMesh.matrixAutoUpdate = false;
    scene.add(this.holoRingMesh);

    // Reaktör Odası Arka Planı (Sütunlar + Dev Halkalar)
    this.chamberGroup = new THREE.Group();
    scene.add(this.chamberGroup);

    const pillarGeo = new THREE.BoxGeometry(0.45, 9.0, 0.45);
    this.pillarMat = new THREE.MeshStandardMaterial({
      color: 0x161922,
      roughness: 0.6,
      metalness: 0.7
    });
    this.pillarsMesh = new THREE.InstancedMesh(pillarGeo, this.pillarMat, 6);
    const pDummy = new THREE.Object3D();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      pDummy.position.set(Math.cos(a) * 11.5, 4.5, Math.sin(a) * 11.5);
      pDummy.rotation.y = -a;
      pDummy.updateMatrix();
      this.pillarsMesh.setMatrixAt(i, pDummy.matrix);
    }
    this.pillarsMesh.instanceMatrix.needsUpdate = true;
    this.chamberGroup.add(this.pillarsMesh);

    this.chamberRingMat = new THREE.MeshStandardMaterial({
      color: 0x222736,
      emissive: initialTheme.emissive,
      emissiveIntensity: 0.4,
      roughness: 0.4,
      metalness: 0.8
    });
    this.chamberRing1 = new THREE.Mesh(new THREE.TorusGeometry(9.5, 0.04, 12, 72), this.chamberRingMat);
    this.chamberRing1.rotation.x = Math.PI / 2;
    this.chamberRing1.position.y = 5.8;
    this.chamberRing2 = new THREE.Mesh(new THREE.TorusGeometry(11.0, 0.05, 12, 72), this.chamberRingMat);
    this.chamberRing2.rotation.x = Math.PI / 2;
    this.chamberRing2.position.y = 2.4;
    this.chamberGroup.add(this.chamberRing1, this.chamberRing2);

    // GPU Parçacık Alanı
    const particleCount = 1600;
    const dummyPos = new Float32Array(particleCount * 3);
    const aRadius = new Float32Array(particleCount);
    const aAngle = new Float32Array(particleCount);
    const aHeight = new Float32Array(particleCount);
    const aSpeed = new Float32Array(particleCount);
    const aSize = new Float32Array(particleCount);

    for (let i = 0; i < particleCount; i++) {
      aRadius[i] = 1.6 + Math.random() * 7.2;
      aAngle[i] = Math.random() * Math.PI * 2;
      aHeight[i] = 0.25 + Math.random() * 4.6;
      aSpeed[i] = (0.04 + Math.random() * 0.14) * (Math.random() > 0.5 ? 1 : -1);
      aSize[i] = 1.2 + Math.random() * 2.2;
    }

    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(dummyPos, 3));
    particleGeo.setAttribute('aRadius', new THREE.BufferAttribute(aRadius, 1));
    particleGeo.setAttribute('aAngle', new THREE.BufferAttribute(aAngle, 1));
    particleGeo.setAttribute('aHeight', new THREE.BufferAttribute(aHeight, 1));
    particleGeo.setAttribute('aSpeed', new THREE.BufferAttribute(aSpeed, 1));
    particleGeo.setAttribute('aSize', new THREE.BufferAttribute(aSize, 1));

    this.particleMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uCharge: { value: 0 },
        uOverdrive: { value: 0 },
        uAudioBass: { value: 0 },
        uCoreY: { value: CONFIG.baseCoreY },
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
        uColor: { value: new THREE.Color(initialTheme.particle) }
      },
      vertexShader: SHADERS.gpuParticles.vertex,
      fragmentShader: SHADERS.gpuParticles.fragment,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    this.particles = new THREE.Points(particleGeo, this.particleMat);
    this.particles.frustumCulled = false;
    scene.add(this.particles);
    this.particleBoost = 0;
  }

  setReflection(enabled, amount) {
    this.groundReflector.visible = enabled;
    this.glassFloorMat.opacity = enabled ? 1 - amount : 1.0;
  }

  triggerShockwave(heavy = false) {
    this.shockwaveProgress = 0;
    this.shockwaveMat.uniforms.uPower.value = heavy ? 1.85 : 1.0;
    this.shockwaveMesh.visible = true;
    this.particleBoost = heavy ? 2.2 : 1.0;
  }

  update(delta, elapsed, { targetPrimary, targetParticle, energyLevel, floatY, odRatio, chargeLevel = 0, audioBass = 0, spectrum = null }) {
    const colorAlpha = 1 - Math.exp(-6 * delta);
    this.ringMat.color.lerp(targetPrimary, colorAlpha);
    this.ringMat.emissive.lerp(targetPrimary, colorAlpha);
    this.shockwaveMat.uniforms.uColor.value.lerp(targetPrimary, colorAlpha);
    this.coneMat.uniforms.uColor.value.lerp(targetPrimary, colorAlpha);
    this.coneMat.uniforms.uTime.value = elapsed;
    this.holoRingMat.uniforms.uColor.value.lerp(targetPrimary, colorAlpha);
    this.holoRingMat.uniforms.uTime.value = elapsed;
    this.holoRingMat.uniforms.uCharge.value = odRatio > 0 ? odRatio : chargeLevel;
    if (spectrum) this.holoRingMat.uniforms.uSpectrum.value.set(spectrum);
    this.chamberRingMat.emissive.lerp(targetPrimary, colorAlpha);
    this.chamberRing1.rotation.z += delta * 0.08;
    this.chamberRing2.rotation.z -= delta * 0.05;
    this.particleMat.uniforms.uColor.value.lerp(targetParticle, colorAlpha);
    this.particleMat.uniforms.uTime.value = elapsed;
    this.particleMat.uniforms.uCharge.value = chargeLevel;
    this.particleMat.uniforms.uOverdrive.value = odRatio;
    this.particleMat.uniforms.uAudioBass.value = audioBass;
    this.particleMat.uniforms.uCoreY.value = floatY;
    this.rimLight.color.lerp(targetPrimary, colorAlpha);
    this.corePointLight.color.lerp(targetPrimary, colorAlpha);

    this.corePointLight.position.y = floatY;
    this.corePointLight.intensity = 0.8 + energyLevel * 2.5 + Math.sin(elapsed * 7) * 0.25;

    if (this.shockwaveProgress >= 0) {
      this.shockwaveProgress += delta * 1.05;
      if (this.shockwaveProgress >= 1) {
        this.shockwaveProgress = -1;
        this.shockwaveMesh.visible = false;
      } else {
        this.shockwaveMat.uniforms.uProgress.value = this.shockwaveProgress;
      }
    }

    this.particleBoost = Math.max(0, this.particleBoost - delta * 1.1);
  }

  resize(width, height) {
    this.groundReflector
      .getRenderTarget()
      .setSize(Math.floor(width * 0.5), Math.floor(height * 0.5));
  }

  dispose() {
    this.groundReflector.dispose();
    this.glassFloorMat.dispose();
    this.ringMat.dispose();
    this.shockwaveMesh.geometry.dispose();
    this.shockwaveMat.dispose();
    this.holoRingMesh.geometry.dispose();
    this.holoRingMat.dispose();
    this.pillarsMesh.geometry.dispose();
    this.pillarMat.dispose();
    this.chamberRing1.geometry.dispose();
    this.chamberRing2.geometry.dispose();
    this.chamberRingMat.dispose();
    this.coneMat.dispose();
    this.particles.geometry.dispose();
    this.particleMat.dispose();
  }
}