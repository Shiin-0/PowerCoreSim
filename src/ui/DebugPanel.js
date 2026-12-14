import GUI from 'lil-gui';
import { CONFIG } from '../config.js';

export class DebugPanel {
  constructor(app) {
    this.gui = new GUI({ title: 'Gelişmiş Ayarlar' });
    this.gui.domElement.classList.add('hidden');

    const { params, core, env } = app;

    const coreFolder = this.gui.addFolder('Çekirdek & Tema');
    coreFolder.add(params, 'theme', Object.keys(CONFIG.themes)).name('Enerji Teması').onChange((v) => app.setTheme(v));
    coreFolder.add(params, 'isExpanded').name('Çekirdeği Aç').onChange((v) => app.setExpand(v));
    coreFolder.add(params, 'pulseNow').name('⚡ Şok Dalgası Yay');

    const matFolder = this.gui.addFolder('Metal Kabuk Materyali');
    matFolder.add(core.shellMaterial, 'bumpScale', 0, 0.15, 0.005).name('Kabartma (Bump)');
    matFolder.add(core.shellMaterial, 'roughness', 0, 1, 0.01).name('Pürüzlülük');
    matFolder.add(core.shellMaterial, 'metalness', 0, 1, 0.01).name('Metaliklik');
    matFolder.add(core.shellMaterial, 'envMapIntensity', 0, 1.5, 0.05).name('Çevre Yansıması');

    const perfFolder = this.gui.addFolder('Işık, Performans & Hareket');
    perfFolder.add(env.mainLight, 'intensity', 0, 4, 0.05).name('Ana Işık Şiddeti');
    perfFolder.add(env.spotLight, 'intensity', 0, 40, 1).name('Tepe Spot Işığı');
    perfFolder.add(params, 'coneOpacity', 0, 0.4, 0.01).name('Işık Konisi').onChange((v) => {
      env.coneMat.uniforms.uOpacity.value = v;
    });
    perfFolder.add(params, 'enableReflection').name('Zemin Aynası (GPU)').onChange(() => app.updateReflection());
    perfFolder.add(params, 'floorReflection', 0, 0.5, 0.02).name('Yansıma Oranı').onChange(() => app.updateReflection());
    perfFolder.add(params, 'bloomStrength', 0, 1.2, 0.02).name('Parlama (Bloom)');
    perfFolder.add(params, 'rotationSpeed', 0, 3, 0.05).name('Dönme Hızı');
    perfFolder.add(params, 'isRotating').name('Dönüşü Aç/Kapat');
    perfFolder.add(env.particles, 'visible').name('GPU Parçacıkları');
    perfFolder.add(env.holoRingMesh, 'visible').name('Hologram Halkalar');
    perfFolder.add(env.chamberGroup, 'visible').name('Reaktör Odası');
    perfFolder.add(core, 'enableVolumetricArcs').name('Hacimli Arklar');
    perfFolder.add(core.pistonsMesh, 'visible').name('Piston Kolları');

    const presetFolder = this.gui.addFolder('Preset Yönetimi');
    presetFolder.add({ save: () => app.savePreset() }, 'save').name('💾 Ayarları Kaydet');
    presetFolder.add({ load: () => app.loadPreset() }, 'load').name('📂 Kayıtlı Ayarı Yükle');
    presetFolder.add({ clear: () => app.clearPreset() }, 'clear').name('🗑️ Kaydı Temizle');

    this.gui.add(params, 'resetAll').name('↺ Ayarları Sıfırla');
  }

  toggle() {
    return !this.gui.domElement.classList.toggle('hidden');
  }

  refresh() {
    this.gui.controllersRecursive().forEach((c) => c.updateDisplay());
  }

  dispose() {
    this.gui.destroy();
  }
}