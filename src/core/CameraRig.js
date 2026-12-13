import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CONFIG } from '../config.js';

export class CameraRig {
  constructor(domElement) {
    this.camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
    this.camera.position.set(...CONFIG.cameraPresets.genel.pos);

    this.controls = new OrbitControls(this.camera, domElement);
    this.controls.enableDamping = true;
    this.controls.target.set(...CONFIG.cameraPresets.genel.target);
    this.controls.maxPolarAngle = Math.PI / 2 - 0.04;
    this.controls.minDistance = 2.1;
    this.controls.maxDistance = 13;

    this.isTransitioning = false;
    this.goalPos = new THREE.Vector3(...CONFIG.cameraPresets.genel.pos);
    this.goalTarget = new THREE.Vector3(...CONFIG.cameraPresets.genel.target);
    this.shakeIntensity = 0;
    this.showcase = false;

    this.controls.addEventListener('start', () => {
      this.isTransitioning = false;
    });
  }

  triggerShake(intensity) {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
  }

  setShowcase(enabled) {
    this.showcase = enabled;
    this.controls.autoRotate = enabled;
    this.controls.autoRotateSpeed = 1.4;
  }

  moveToPreset(presetKey) {
    const preset = CONFIG.cameraPresets[presetKey];
    if (!preset) return;
    this.goalPos.set(...preset.pos);
    this.goalTarget.set(...preset.target);
    this.isTransitioning = true;
  }

  update(delta) {
    if (this.isTransitioning) {
      const alpha = 1 - Math.exp(-5.5 * delta);
      this.camera.position.lerp(this.goalPos, alpha);
      this.controls.target.lerp(this.goalTarget, alpha);

      if (
        this.camera.position.distanceTo(this.goalPos) < 0.01 &&
        this.controls.target.distanceTo(this.goalTarget) < 0.01
      ) {
        this.camera.position.copy(this.goalPos);
        this.controls.target.copy(this.goalTarget);
        this.isTransitioning = false;
      }
    }
    this.controls.update();

    if (this.shakeIntensity > 0.001) {
      this.camera.position.x += (Math.random() - 0.5) * this.shakeIntensity;
      this.camera.position.y += (Math.random() - 0.5) * this.shakeIntensity;
      this.shakeIntensity *= Math.exp(-8 * delta);
    } else {
      this.shakeIntensity = 0;
    }
  }

  resize(width, height) {
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  dispose() {
    this.controls.dispose();
  }
}