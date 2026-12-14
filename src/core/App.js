import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CONFIG } from '../config.js';
import { SoundEngine } from '../systems/SoundEngine.js';
import { AudioAnalyzer } from '../systems/AudioAnalyzer.js';
import { CameraRig } from './CameraRig.js';
import { PostProcessing } from './PostProcessing.js';
import { Environment } from '../world/Environment.js';
import { EnergyCore } from '../world/EnergyCore.js';
import { HUD } from '../ui/HUD.js';
import { DebugPanel } from '../ui/DebugPanel.js';

export class App {
  constructor() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(CONFIG.bgColor);
    this.scene.fog = new THREE.FogExp2(CONFIG.bgColor, 0.048);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.95;
    document.body.appendChild(this.renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.scene.environment = pmrem.fromScene(roomEnv, 0.04).texture;
    roomEnv.dispose();
    pmrem.dispose();

    this.cameraRig = new CameraRig(this.renderer.domElement);
    this.post = new PostProcessing(this.renderer, this.scene, this.cameraRig.camera);
    this.env = new Environment(this.scene);
    this.core = new EnergyCore(this.scene, this.renderer.capabilities.getMaxAnisotropy());
    this.sound = new SoundEngine();
    this.audioAnalyzer = new AudioAnalyzer();
    this.hoveredMesh = null;

    const initTheme = CONFIG.themes[CONFIG.defaults.theme];
    this.themeNames = Object.keys(CONFIG.themes);
    this.targetPrimary = new THREE.Color(initTheme.primary);
    this.targetEmissive = new THREE.Color(initTheme.emissive);
    this.targetParticle = new THREE.Color(initTheme.particle);
    this.targetHumFreq = initTheme.humFreq;

    this.isCharging = false;
    this.chargeLevel = 0;
    this.overdriveTime = 0;
    this.targetTiltX = 0;
    this.targetTiltY = 0;

    this.params = {
      ...CONFIG.defaults,
      pulseNow: () => this.triggerPulse(false),
      resetAll: () => this.resetAll()
    };

    this.hud = new HUD({
      onCamPreset: (k) => this.cameraRig.moveToPreset(k),
      onTheme: (t) => this.setTheme(t),
      onChargeStart: () => this.startCharging(),
      onChargeStop: () => this.stopCharging(),
      onToggleExpand: () => this.toggleExpand(),
      onToggleAudio: () => this.toggleAudio(),
      onToggleShowcase: () => this.toggleShowcase(),
      onSnapshot: () => this.takeSnapshot(),
      onMusicDemo: () => this.startMusicDemo(),
      onMusicFile: (file) => this.startMusicFile(file),
      onMusicMic: () => this.startMusicMic(),
      onMusicStop: () => this.stopMusic(),
      onToggleGui: () => this.hud.setGuiActive(this.debugPanel.toggle()),
      onReset: () => this.resetAll()
    });

    this.debugPanel = new DebugPanel(this);
    this.loadPreset();
    this.bindEvents();

    this.clock = new THREE.Clock();
    this.elapsedTime = 0;
    this.rafId = null;
    this.animate();
  }

  updateReflection() {
    this.env.setReflection(this.params.enableReflection, this.params.floorReflection);
  }

  triggerPulse(heavy = false) {
    this.env.triggerShockwave(heavy);
    this.sound.playShockwave(heavy);
    this.post.setImpulse(heavy ? 1.0 : 0.45);
    this.cameraRig.triggerShake(heavy ? 0.08 : 0.025);
  }

  setTheme(name, withPulse = true) {
    const t = CONFIG.themes[name];
    if (!t) return;
    this.params.theme = name;
    this.targetPrimary.setHex(t.primary);
    this.targetEmissive.setHex(t.emissive);
    this.targetParticle.setHex(t.particle);
    this.targetHumFreq = t.humFreq;

    this.hud.setTheme(name, t.hex);
    if (withPulse) this.triggerPulse(false);
    this.debugPanel.refresh();
  }

  setExpand(val) {
    this.params.isExpanded = val;
    this.sound.playServo(val);
    this.triggerPulse(false);
    this.hud.setStatus(this.getStatusState());
    this.debugPanel.refresh();
  }

  toggleExpand() {
    if (this.overdriveTime > 0) return;
    this.setExpand(!this.params.isExpanded);
  }

  startCharging() {
    if (this.overdriveTime > 0) return;
    this.isCharging = true;
    this.hud.setStatus(this.getStatusState());
  }

  stopCharging() {
    if (!this.isCharging) return;
    this.isCharging = false;
    this.sound.updateCharge(0, false);
    if (this.chargeLevel >= 0.55) this.activateOverdrive();
    else this.hud.setStatus(this.getStatusState());
  }

  activateOverdrive() {
    this.isCharging = false;
    this.chargeLevel = 0;
    this.overdriveTime = CONFIG.overdriveDuration;
    this.sound.updateCharge(0, false);
    this.sound.playServo(true);
    this.triggerPulse(true);
    this.hud.setStatus(this.getStatusState());
  }

  toggleAudio() {
    this.hud.setAudioActive(this.sound.toggle());
  }

  toggleShowcase() {
    const next = !this.cameraRig.showcase;
    this.cameraRig.setShowcase(next);
    this.hud.setShowcaseActive(next);
  }

  startMusicDemo() {
    if (this.sound.enabled) this.toggleAudio();
    const label = this.audioAnalyzer.startDemoBeat();
    this.hud.setMusicState(label, true);
  }

  startMusicFile(file) {
    if (this.sound.enabled) this.toggleAudio();
    const label = this.audioAnalyzer.loadFile(file);
    this.hud.setMusicState(label, true);
  }

  async startMusicMic() {
    try {
      if (this.sound.enabled) this.toggleAudio();
      const label = await this.audioAnalyzer.startMic();
      this.hud.setMusicState(label, true);
    } catch {
      this.hud.setMusicState('Mikrofon İzni Yok', false);
    }
  }

  stopMusic() {
    this.audioAnalyzer.stop();
    this.hud.setMusicState('Kapalı', false);
  }

  takeSnapshot() {
    this.post.render();
    const link = document.createElement('a');
    link.download = `enerji-cekirdegi-${Date.now()}.png`;
    link.href = this.renderer.domElement.toDataURL('image/png');
    link.click();
  }

  savePreset() {
    const data = {
      theme: this.params.theme,
      bumpScale: this.core.shellMaterial.bumpScale,
      roughness: this.core.shellMaterial.roughness,
      metalness: this.core.shellMaterial.metalness,
      envMapIntensity: this.core.shellMaterial.envMapIntensity,
      lightIntensity: this.env.mainLight.intensity,
      spotIntensity: this.env.spotLight.intensity,
      coneOpacity: this.params.coneOpacity,
      enableReflection: this.params.enableReflection,
      floorReflection: this.params.floorReflection,
      bloomStrength: this.params.bloomStrength,
      rotationSpeed: this.params.rotationSpeed,
      isRotating: this.params.isRotating
    };
    localStorage.setItem('enerji-cekirdegi-preset', JSON.stringify(data));
  }

  loadPreset() {
    const raw = localStorage.getItem('enerji-cekirdegi-preset');
    if (!raw) return;
    try {
      const data = JSON.parse(raw);
      if (data.theme) this.setTheme(data.theme, false);
      Object.assign(this.params, data);
      this.core.shellMaterial.bumpScale = this.params.bumpScale;
      this.core.shellMaterial.roughness = this.params.roughness;
      this.core.shellMaterial.metalness = this.params.metalness;
      this.core.shellMaterial.envMapIntensity = this.params.envMapIntensity;
      this.env.mainLight.intensity = this.params.lightIntensity;
      this.env.spotLight.intensity = this.params.spotIntensity;
      this.env.coneMat.uniforms.uOpacity.value = this.params.coneOpacity;
      this.updateReflection();
      this.post.bloomPass.strength = this.params.bloomStrength;
      this.debugPanel.refresh();
    } catch (_) {}
  }

  clearPreset() {
    localStorage.removeItem('enerji-cekirdegi-preset');
  }

  resetAll() {
    this.isCharging = false;
    this.chargeLevel = 0;
    this.overdriveTime = 0;
    this.sound.updateCharge(0, false);

    this.setTheme(CONFIG.defaults.theme, false);
    Object.assign(this.params, CONFIG.defaults);
    this.core.shellMaterial.bumpScale = CONFIG.defaults.bumpScale;
    this.core.shellMaterial.roughness = CONFIG.defaults.roughness;
    this.core.shellMaterial.metalness = CONFIG.defaults.metalness;
    this.core.shellMaterial.envMapIntensity = CONFIG.defaults.envMapIntensity;
    this.env.mainLight.intensity = CONFIG.defaults.lightIntensity;
    this.env.spotLight.intensity = CONFIG.defaults.spotIntensity;
    this.env.coneMat.uniforms.uOpacity.value = CONFIG.defaults.coneOpacity;
    this.updateReflection();
    this.post.bloomPass.strength = CONFIG.defaults.bloomStrength;

    this.core.resetPieces();
    this.core.assembly.rotation.set(0, 0, 0);
    this.cameraRig.moveToPreset('genel');
    this.hud.setActiveCam('genel');
    this.hud.setStatus(this.getStatusState());
    this.debugPanel.refresh();
  }

  getStatusState() {
    return {
      overdriveTime: this.overdriveTime,
      isCharging: this.isCharging,
      isExpanded: this.params.isExpanded
    };
  }

  bindEvents() {
    this.abortController = new AbortController();
    const { signal } = this.abortController;
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();
    let lastRaycast = 0;

    window.addEventListener('pointermove', (e) => {
      mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
      this.targetTiltY = mouse.x * 0.14;
      this.targetTiltX = -mouse.y * 0.12;

      const now = performance.now();
      if (now - lastRaycast >= 40) {
        lastRaycast = now;
        raycaster.setFromCamera(mouse, this.cameraRig.camera);
        const hits = raycaster.intersectObjects(this.core.interactiveTargets, false);
        this.hoveredMesh = hits.length > 0 ? hits[0].object : null;
        document.body.style.cursor = hits.length > 0 ? 'pointer' : 'default';
      }
    }, { signal });

    window.addEventListener('click', (e) => {
      if (e.target.closest('.hud') || e.target.closest('.lil-gui')) return;
      raycaster.setFromCamera(mouse, this.cameraRig.camera);
      const hits = raycaster.intersectObjects(this.core.interactiveTargets, false);
      if (hits.length > 0) {
        if (e.shiftKey) this.core.togglePiece(hits[0].object);
        else this.toggleExpand();
      }
    }, { signal });

    window.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT') return;
      if (e.code === 'Space' && !e.repeat) { e.preventDefault(); this.toggleExpand(); }
      else if ((e.key === 'e' || e.key === 'E') && !e.repeat) this.startCharging();
      else if (e.key === '1') this.setTheme(this.themeNames[0]);
      else if (e.key === '2') this.setTheme(this.themeNames[1]);
      else if (e.key === '3') this.setTheme(this.themeNames[2]);
      else if (e.key === '4') this.setTheme(this.themeNames[3]);
      else if (e.key === 'm' || e.key === 'M') this.toggleAudio();
      else if (e.key === 'a' || e.key === 'A') this.hud.toggleMusicPopover();
      else if (e.key === 'c' || e.key === 'C') this.toggleShowcase();
      else if (e.key === 'p' || e.key === 'P') this.takeSnapshot();
      else if (e.key === 'h' || e.key === 'H') this.hud.setGuiActive(this.debugPanel.toggle());
      else if (e.key === 'r' || e.key === 'R') this.resetAll();
    }, { signal });

    window.addEventListener('keyup', (e) => {
      if (e.key === 'e' || e.key === 'E') this.stopCharging();
    }, { signal });

    window.addEventListener('resize', () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      this.cameraRig.resize(w, h);
      this.renderer.setSize(w, h);
      this.post.resize(w, h);
      this.env.resize(w, h);
    }, { signal });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (this.rafId !== null) { cancelAnimationFrame(this.rafId); this.rafId = null; }
        this.sound.setVisibilityMuted(true);
      } else {
        this.clock.getDelta();
        this.sound.setVisibilityMuted(false);
        if (this.rafId === null) this.animate();
      }
    }, { signal });
  }

  animate = () => {
    this.rafId = requestAnimationFrame(this.animate);
    const delta = Math.min(this.clock.getDelta(), 0.1);
    this.elapsedTime += delta;

    if (this.isCharging) {
      this.chargeLevel = Math.min(1, this.chargeLevel + delta * 0.8);
      this.sound.updateCharge(this.chargeLevel, true);
      if (this.chargeLevel >= 1) this.activateOverdrive();
    } else if (this.chargeLevel > 0) {
      this.chargeLevel = Math.max(0, this.chargeLevel - delta * 2.2);
    }

    if (this.overdriveTime > 0) {
      this.overdriveTime = Math.max(0, this.overdriveTime - delta);
      if (this.overdriveTime === 0) this.hud.setStatus(this.getStatusState());
    }

    const odRatio = this.overdriveTime > 0 ? Math.min(1, this.overdriveTime / CONFIG.overdriveDuration) : 0;
    this.hud.setChargePercent(this.overdriveTime > 0 ? odRatio * 100 : this.chargeLevel * 100);

    this.audioAnalyzer.update();
    const { bass, mid, treble, spectrum } = this.audioAnalyzer;

    const { energyLevel, floatY } = this.core.update(delta, this.elapsedTime, {
      targetPrimary: this.targetPrimary,
      targetEmissive: this.targetEmissive,
      isExpanded: this.params.isExpanded,
      isRotating: this.params.isRotating,
      rotationSpeed: this.params.rotationSpeed,
      isCharging: this.isCharging,
      chargeLevel: this.chargeLevel,
      overdriveTime: this.overdriveTime,
      odRatio,
      targetTiltX: this.targetTiltX,
      targetTiltY: this.targetTiltY,
      hoveredMesh: this.hoveredMesh,
      audioBass: bass,
      audioMid: mid,
      audioTreble: treble
    });

    this.env.update(delta, this.elapsedTime, {
      targetPrimary: this.targetPrimary,
      targetParticle: this.targetParticle,
      energyLevel,
      floatY,
      odRatio,
      chargeLevel: this.chargeLevel,
      audioBass: bass,
      spectrum
    });

    this.post.bloomPass.strength = this.params.bloomStrength + this.chargeLevel * 0.2 + odRatio * 0.38 + bass * 0.28;
    this.post.update(delta);
    this.sound.updateHum(this.targetHumFreq, energyLevel);

    this.cameraRig.update(delta);
    this.post.render();
  };

  dispose() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.abortController?.abort();
    this.hud.dispose();
    this.debugPanel.dispose();
    this.sound.dispose();
    this.audioAnalyzer.dispose();
    this.core.dispose();
    this.env.dispose();
    this.post.dispose();
    this.cameraRig.dispose();
    this.scene.environment?.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}