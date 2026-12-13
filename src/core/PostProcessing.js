import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { CONFIG } from '../config.js';
import { SHADERS } from '../shaders/shaders.js';

export class PostProcessing {
  constructor(renderer, scene, camera) {
    this.composer = new EffectComposer(renderer);
    this.composer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.composer.setSize(window.innerWidth, window.innerHeight);

    this.composer.addPass(new RenderPass(scene, camera));

    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      CONFIG.defaults.bloomStrength,
      0.6,
      0.86
    );
    this.composer.addPass(this.bloomPass);

    this.cinematicPass = new ShaderPass({
      uniforms: THREE.UniformsUtils.clone(SHADERS.cinematicPost.uniforms),
      vertexShader: SHADERS.cinematicPost.vertex,
      fragmentShader: SHADERS.cinematicPost.fragment
    });
    this.composer.addPass(this.cinematicPass);
    this.composer.addPass(new OutputPass());
    this.impulse = 0;
  }

  setImpulse(amount) {
    this.impulse = Math.max(this.impulse, amount);
  }

  update(delta) {
    if (this.impulse > 0) {
      this.impulse = Math.max(0, this.impulse - delta * 2.8);
      this.cinematicPass.uniforms.uImpulse.value = this.impulse;
    }
  }

  render() {
    this.composer.render();
  }

  resize(width, height) {
    this.composer.setSize(width, height);
    this.bloomPass.setSize(width, height);
  }

  dispose() {
    this.bloomPass.dispose();
    this.cinematicPass.dispose();
    this.composer.dispose();
  }
}