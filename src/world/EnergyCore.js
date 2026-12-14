import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { CONFIG } from '../config.js';
import { SHADERS } from '../shaders/shaders.js';
import { createTechPanelTextures } from '../systems/Textures.js';

export class EnergyCore {
  constructor(scene, maxAnisotropy) {
    const initialTheme = CONFIG.themes[CONFIG.defaults.theme];

    this.pivot = new THREE.Group();
    this.pivot.position.y = CONFIG.baseCoreY;
    scene.add(this.pivot);

    this.assembly = new THREE.Group();
    this.pivot.add(this.assembly);

    // Plazma İç Çekirdek
    this.plasmaMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uExpand: { value: 0 },
        uColor: { value: new THREE.Color(initialTheme.primary) }
      },
      vertexShader: SHADERS.plasmaCore.vertex,
      fragmentShader: SHADERS.plasmaCore.fragment
    });
    this.innerCoreMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.35, 4), this.plasmaMat);
    this.assembly.add(this.innerCoreMesh);

    this.outerPlasmaMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uExpand: { value: 0 },
        uColor: { value: new THREE.Color(initialTheme.primary) }
      },
      vertexShader: SHADERS.plasmaOuter.vertex,
      fragmentShader: SHADERS.plasmaOuter.fragment,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    this.outerPlasmaMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.41, 3), this.outerPlasmaMat);
    this.assembly.add(this.outerPlasmaMesh);

    this.coreCageMat = new THREE.MeshBasicMaterial({
      color: initialTheme.primary,
      wireframe: true,
      transparent: true,
      opacity: 0.55
    });
    this.coreCageMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.43, 0), this.coreCageMat);
    this.assembly.add(this.coreCageMesh);

    // Metal Kabuk
    const { colorMap, bumpMap, roughnessMap, emissiveMap } = createTechPanelTextures(maxAnisotropy);
    this.shellMaterial = new THREE.MeshStandardMaterial({
      map: colorMap,
      bumpMap: bumpMap,
      bumpScale: CONFIG.defaults.bumpScale,
      roughnessMap: roughnessMap,
      roughness: CONFIG.defaults.roughness,
      metalness: CONFIG.defaults.metalness,
      envMapIntensity: CONFIG.defaults.envMapIntensity,
      emissiveMap: emissiveMap,
      emissive: new THREE.Color(initialTheme.primary),
      emissiveIntensity: 0.2
    });

    const subCubeGeo = new RoundedBoxGeometry(0.48, 0.48, 0.48, 3, 0.04);
    this.shellPieces = [];
    this.interactiveTargets = [this.innerCoreMesh];

    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const piece = new THREE.Mesh(subCubeGeo, this.shellMaterial);
          piece.castShadow = true;
          const dir = new THREE.Vector3(sx, sy, sz);
          piece.position.copy(dir).multiplyScalar(0.25);
          this.assembly.add(piece);
          this.shellPieces.push({
            mesh: piece,
            dir,
            openState: false,
            currentExpand: 0,
            hoverAmount: 0
          });
          this.interactiveTargets.push(piece);
        }
      }
    }

    // İç Mekanik Piston Kolları (InstancedMesh)
    const pistonGeo = new THREE.CylinderGeometry(0.022, 0.028, 1, 8);
    pistonGeo.rotateX(Math.PI / 2);
    this.pistonMat = new THREE.MeshStandardMaterial({
      color: 0x4b5563,
      metalness: 0.9,
      roughness: 0.25
    });
    this.pistonsMesh = new THREE.InstancedMesh(pistonGeo, this.pistonMat, 8);
    this.assembly.add(this.pistonsMesh);
    this.pistonDummy = new THREE.Object3D();

    // Hacimli Enerji Arkları
    const arcGeo = new THREE.PlaneGeometry(0.055, 1, 1, 12);
    arcGeo.translate(0, 0.5, 0);
    arcGeo.rotateX(Math.PI / 2);
    this.volumetricArcMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color(initialTheme.primary) },
        uPower: { value: 0.5 }
      },
      vertexShader: SHADERS.volumetricArc.vertex,
      fragmentShader: SHADERS.volumetricArc.fragment,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending
    });
    this.arcsMesh = new THREE.InstancedMesh(arcGeo, this.volumetricArcMat, 8);
    this.arcsMesh.visible = false;
    this.assembly.add(this.arcsMesh);
    this.arcDummy = new THREE.Object3D();
    this.enableVolumetricArcs = true;

    // Jiroskop Halkaları
    this.gyroRingMat = new THREE.MeshStandardMaterial({
      color: 0x353b48,
      emissive: initialTheme.emissive,
      emissiveIntensity: 0.35,
      roughness: 0.3,
      metalness: 0.85
    });

    this.gyro1 = new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.015, 16, 72), this.gyroRingMat);
    this.gyro2 = new THREE.Mesh(new THREE.TorusGeometry(1.44, 0.015, 16, 72), this.gyroRingMat);
    this.gyro3 = new THREE.Mesh(new THREE.TorusGeometry(1.56, 0.013, 16, 72), this.gyroRingMat);
    this.gyro1.rotation.x = Math.PI / 3;
    this.gyro2.rotation.y = Math.PI / 4;
    this.gyro3.rotation.set(Math.PI / 6, Math.PI / 5, 0);
    this.gyro1.castShadow = true;
    this.gyro2.castShadow = true;
    this.assembly.add(this.gyro1, this.gyro2, this.gyro3);

    this.expandFactor = 0;
    this.arcTimer = 0;
    this.whiteColor = new THREE.Color(0xffffff);

    // Kıvılcım Parçacıkları (InstancedMesh)
    this.sparkCount = 48;
    const sparkGeo = new THREE.BoxGeometry(0.015, 0.015, 0.09);
    this.sparkMat = new THREE.MeshBasicMaterial({
      color: initialTheme.primary,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    this.sparksMesh = new THREE.InstancedMesh(sparkGeo, this.sparkMat, this.sparkCount);
    this.sparksMesh.visible = false;
    this.assembly.add(this.sparksMesh);

    this.sparkData = Array.from({ length: this.sparkCount }, () => ({
      dir: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(),
      speed: 1.5 + Math.random() * 2.5,
      offset: Math.random()
    }));
    this.sparkDummy = new THREE.Object3D();
  }

  togglePiece(mesh) {
    const piece = this.shellPieces.find((p) => p.mesh === mesh);
    if (piece) piece.openState = !piece.openState;
  }

  resetPieces() {
    for (const p of this.shellPieces) p.openState = false;
  }

  update(delta, elapsed, state) {
    const {
      targetPrimary, targetEmissive, isExpanded, isRotating, rotationSpeed,
      isCharging, chargeLevel, overdriveTime, odRatio, targetTiltX, targetTiltY,
      hoveredMesh = null, audioBass = 0, audioMid = 0, audioTreble = 0
    } = state;

    const colorAlpha = 1 - Math.exp(-6 * delta);
    this.plasmaMat.uniforms.uColor.value.lerp(targetPrimary, colorAlpha);
    this.outerPlasmaMat.uniforms.uColor.value.lerp(targetPrimary, colorAlpha);
    this.coreCageMat.color.lerp(targetPrimary, colorAlpha);
    this.shellMaterial.emissive.lerp(targetPrimary, colorAlpha);
    this.gyroRingMat.emissive.lerp(targetEmissive, colorAlpha);
    this.volumetricArcMat.uniforms.uColor.value.copy(this.plasmaMat.uniforms.uColor.value).lerp(this.whiteColor, odRatio * 0.65);
    this.sparkMat.color.copy(this.volumetricArcMat.uniforms.uColor.value);

    const globalExpand = overdriveTime > 0 ? 1.15 : (isExpanded ? 1.0 : chargeLevel * 0.25 + audioBass * 0.35);
    this.expandFactor += (globalExpand - this.expandFactor) * (1 - Math.exp(-7 * delta));

    const shakeAmt = isCharging ? chargeLevel * 0.022 : (odRatio > 0 ? 0.012 : 0);
    const lerpRate = 1 - Math.exp(-8 * delta);

    let maxPieceExpand = this.expandFactor;
    for (let i = 0; i < this.shellPieces.length; i++) {
      const piece = this.shellPieces[i];
      const targetPieceExpand = Math.max(globalExpand, piece.openState ? 1.0 : 0);
      piece.currentExpand += (targetPieceExpand - piece.currentExpand) * lerpRate;
      if (piece.currentExpand > maxPieceExpand) maxPieceExpand = piece.currentExpand;

      const isHovered = piece.mesh === hoveredMesh ? 1 : 0;
      piece.hoverAmount += (isHovered - piece.hoverAmount) * lerpRate;

      const shellDist = 0.25 + piece.currentExpand * 0.23 + piece.hoverAmount * 0.07;
      piece.mesh.position.copy(piece.dir).multiplyScalar(shellDist);
      if (shakeAmt > 0) {
        piece.mesh.position.x += (Math.random() - 0.5) * shakeAmt;
        piece.mesh.position.y += (Math.random() - 0.5) * shakeAmt;
        piece.mesh.position.z += (Math.random() - 0.5) * shakeAmt;
      }

      // Swivel rotation on expand & magnetic hover
      const swivel = piece.currentExpand * 0.38 + piece.hoverAmount * 0.14;
      piece.mesh.rotation.set(piece.dir.y * swivel, piece.dir.x * swivel, piece.dir.z * swivel * 0.5);

      // Update inner piston
      const len = piece.mesh.position.length();
      this.pistonDummy.position.set(0, 0, 0);
      this.pistonDummy.lookAt(piece.mesh.position);
      this.pistonDummy.position.copy(piece.mesh.position).multiplyScalar(0.5);
      this.pistonDummy.scale.set(1, 1, Math.max(0.05, len));
      this.pistonDummy.updateMatrix();
      this.pistonsMesh.setMatrixAt(i, this.pistonDummy.matrix);
    }
    this.pistonsMesh.instanceMatrix.needsUpdate = true;

    const arcActive = this.enableVolumetricArcs && (maxPieceExpand > 0.12 || isCharging || overdriveTime > 0 || audioTreble > 0.35);
    this.arcsMesh.visible = arcActive;
    if (arcActive) {
      this.volumetricArcMat.uniforms.uTime.value = elapsed;
      this.volumetricArcMat.uniforms.uPower.value = Math.min(1.5, maxPieceExpand * 0.6 + odRatio + audioTreble * 0.8);
      for (let i = 0; i < this.shellPieces.length; i++) {
        const targetPos = this.shellPieces[i].mesh.position;
        this.arcDummy.position.set(0, 0, 0);
        this.arcDummy.lookAt(targetPos);
        this.arcDummy.scale.set(1, 1, targetPos.length());
        this.arcDummy.updateMatrix();
        this.arcsMesh.setMatrixAt(i, this.arcDummy.matrix);
      }
      this.arcsMesh.instanceMatrix.needsUpdate = true;
    }

    const energyLevel = Math.max(maxPieceExpand, chargeLevel, odRatio * 1.4, audioBass * 0.9 + audioMid * 0.5);
    this.plasmaMat.uniforms.uTime.value = elapsed * (1 + odRatio * 0.8 + audioMid * 0.6);
    this.plasmaMat.uniforms.uExpand.value = energyLevel;
    this.outerPlasmaMat.uniforms.uTime.value = elapsed * (1 + odRatio * 1.2 + audioTreble * 0.8);
    this.outerPlasmaMat.uniforms.uExpand.value = energyLevel;
    this.shellMaterial.emissiveIntensity = 0.15 + chargeLevel * 0.9 + odRatio * 1.6 + audioBass * 0.85;

    const sparksActive = isCharging || overdriveTime > 0;
    this.sparksMesh.visible = sparksActive;
    if (sparksActive) {
      for (let i = 0; i < this.sparkCount; i++) {
        const s = this.sparkData[i];
        const t = (elapsed * s.speed * (1 + odRatio * 1.5) + s.offset) % 1;
        const r = 0.4 + t * (0.9 + odRatio * 0.9);
        this.sparkDummy.position.copy(s.dir).multiplyScalar(r);
        this.sparkDummy.lookAt(s.dir.clone().multiplyScalar(r + 1));
        this.sparkDummy.scale.set(1, 1, 1 - t * 0.6);
        this.sparkDummy.updateMatrix();
        this.sparksMesh.setMatrixAt(i, this.sparkDummy.matrix);
      }
      this.sparksMesh.instanceMatrix.needsUpdate = true;
    }

    const pulseFreq = overdriveTime > 0 ? 12 : (isExpanded ? 6 : 3);
    const pulse = 1 + Math.sin(elapsed * pulseFreq) * (0.06 + odRatio * 0.05);
    this.innerCoreMesh.scale.setScalar(pulse);
    this.innerCoreMesh.rotation.y -= (1.0 + odRatio * 2.5) * delta;
    this.coreCageMesh.rotation.x += (0.8 + odRatio * 2.0) * delta;
    this.coreCageMesh.rotation.z -= (0.6 + odRatio * 1.8) * delta;

    const gyroScale = 1 + this.expandFactor * 0.08;
    this.gyro1.scale.setScalar(gyroScale);
    this.gyro2.scale.setScalar(gyroScale);
    this.gyro3.scale.setScalar(gyroScale);

    const gyroMul = 1 + this.expandFactor * 2.2 + chargeLevel * 2.5 + odRatio * 4.5;
    this.gyro1.rotation.x += 0.7 * gyroMul * delta;
    this.gyro1.rotation.y += 0.3 * gyroMul * delta;
    this.gyro2.rotation.y -= 0.9 * gyroMul * delta;
    this.gyro2.rotation.z += 0.4 * gyroMul * delta;
    this.gyro3.rotation.x -= 0.5 * gyroMul * delta;
    this.gyro3.rotation.z -= 0.8 * gyroMul * delta;

    if (isRotating) {
      const rotBoost = 1 + odRatio * 1.6;
      this.assembly.rotation.x += rotationSpeed * 0.6 * rotBoost * delta;
      this.assembly.rotation.y += rotationSpeed * rotBoost * delta;
    }

    const tiltAlpha = 1 - Math.exp(-4 * delta);
    this.pivot.rotation.x += (targetTiltX - this.pivot.rotation.x) * tiltAlpha;
    this.pivot.rotation.y += (targetTiltY - this.pivot.rotation.y) * tiltAlpha;

    const floatY = CONFIG.baseCoreY + Math.sin(elapsed * 2) * 0.06;
    this.pivot.position.y = floatY;

    return { energyLevel, floatY };
  }

  dispose() {
    this.innerCoreMesh.geometry.dispose();
    this.outerPlasmaMesh.geometry.dispose();
    this.coreCageMesh.geometry.dispose();
    this.shellPieces[0]?.mesh.geometry.dispose();
    this.arcsMesh.geometry.dispose();
    this.pistonsMesh.geometry.dispose();
    this.sparksMesh.geometry.dispose();
    this.gyro1.geometry.dispose();
    this.gyro2.geometry.dispose();
    this.gyro3.geometry.dispose();

    this.plasmaMat.dispose();
    this.outerPlasmaMat.dispose();
    this.coreCageMat.dispose();
    this.shellMaterial.map?.dispose();
    this.shellMaterial.bumpMap?.dispose();
    this.shellMaterial.roughnessMap?.dispose();
    this.shellMaterial.emissiveMap?.dispose();
    this.shellMaterial.dispose();
    this.pistonMat.dispose();
    this.volumetricArcMat.dispose();
    this.sparkMat.dispose();
    this.gyroRingMat.dispose();
  }
}