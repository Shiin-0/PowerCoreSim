export class HUD {
  constructor(callbacks) {
    this.stateEl = document.getElementById('hud-state');
    this.themeEl = document.getElementById('hud-theme');
    this.chargeFillEl = document.getElementById('charge-fill');
    this.btnOverdrive = document.getElementById('btn-overdrive');
    this.btnExpand = document.getElementById('btn-expand');
    this.btnAudio = document.getElementById('btn-audio');
    this.btnMusic = document.getElementById('btn-music');
    this.btnShowcase = document.getElementById('btn-showcase');
    this.btnSnapshot = document.getElementById('btn-snapshot');
    this.btnGui = document.getElementById('btn-gui');
    this.btnReset = document.getElementById('btn-reset');

    this.musicPopover = document.getElementById('music-popover');
    this.musicStatusEl = document.getElementById('music-status');
    this.musicFileInput = document.getElementById('music-file-input');
    this.btnMusicDemo = document.getElementById('btn-music-demo');
    this.btnMusicFile = document.getElementById('btn-music-file');
    this.btnMusicMic = document.getElementById('btn-music-mic');
    this.btnMusicStop = document.getElementById('btn-music-stop');

    this.abortController = new AbortController();
    const { signal } = this.abortController;

    document.querySelectorAll('[data-cam]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.setActiveCam(btn.dataset.cam);
        callbacks.onCamPreset(btn.dataset.cam);
      }, { signal });
    });

    document.querySelectorAll('.theme-dot').forEach((dot) => {
      dot.addEventListener('click', () => callbacks.onTheme(dot.dataset.theme), { signal });
    });

    this.btnOverdrive.addEventListener('pointerdown', callbacks.onChargeStart, { signal });
    this.btnOverdrive.addEventListener('pointerup', callbacks.onChargeStop, { signal });
    this.btnOverdrive.addEventListener('pointerleave', callbacks.onChargeStop, { signal });
    this.btnOverdrive.addEventListener('pointercancel', callbacks.onChargeStop, { signal });
    this.btnExpand.addEventListener('click', callbacks.onToggleExpand, { signal });
    this.btnAudio.addEventListener('click', callbacks.onToggleAudio, { signal });
    this.btnMusic.addEventListener('click', () => this.toggleMusicPopover(), { signal });
    this.btnShowcase.addEventListener('click', callbacks.onToggleShowcase, { signal });
    this.btnSnapshot.addEventListener('click', callbacks.onSnapshot, { signal });
    this.btnGui.addEventListener('click', callbacks.onToggleGui, { signal });
    this.btnReset.addEventListener('click', callbacks.onReset, { signal });

    this.btnMusicDemo.addEventListener('click', callbacks.onMusicDemo, { signal });
    this.btnMusicFile.addEventListener('click', () => this.musicFileInput.click(), { signal });
    this.btnMusicMic.addEventListener('click', callbacks.onMusicMic, { signal });
    this.btnMusicStop.addEventListener('click', callbacks.onMusicStop, { signal });
    this.musicFileInput.addEventListener('change', (e) => {
      if (e.target.files?.[0]) callbacks.onMusicFile(e.target.files[0]);
      e.target.value = '';
    }, { signal });

    window.addEventListener('dragover', (e) => e.preventDefault(), { signal });
    window.addEventListener('drop', (e) => {
      e.preventDefault();
      const file = e.dataTransfer?.files?.[0];
      if (file && file.type.startsWith('audio/')) callbacks.onMusicFile(file);
    }, { signal });
  }

  setActiveCam(key) {
    document.querySelectorAll('[data-cam]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.cam === key);
    });
  }

  setTheme(name, hex) {
    document.documentElement.style.setProperty('--accent', hex);
    this.themeEl.textContent = name;
    document.querySelectorAll('.theme-dot').forEach((dot) => {
      dot.classList.toggle('active', dot.dataset.theme === name);
    });
  }

  setStatus({ overdriveTime, isCharging, isExpanded }) {
    if (overdriveTime > 0) this.stateEl.textContent = 'AŞIRI YÜKLENME';
    else if (isCharging) this.stateEl.textContent = 'ŞARJ EDİLİYOR...';
    else this.stateEl.textContent = isExpanded ? 'YÜKSEK ÇIKIŞ' : 'STABİL';

    this.btnOverdrive.classList.toggle('active', isCharging || overdriveTime > 0);
    this.btnExpand.classList.toggle('active', isExpanded || overdriveTime > 0);
  }

  setChargePercent(percent) {
    this.chargeFillEl.style.width = `${percent.toFixed(1)}%`;
  }

  setAudioActive(active) {
    this.btnAudio.innerHTML = `Ses: ${active ? 'Açık' : 'Kapalı'} <span class="kbd">M</span>`;
    this.btnAudio.classList.toggle('active', active);
  }

  setGuiActive(active) {
    this.btnGui.classList.toggle('active', active);
  }

  setShowcaseActive(active) {
    this.btnShowcase.classList.toggle('active', active);
  }

  toggleMusicPopover() {
    const isHidden = this.musicPopover.classList.toggle('hidden');
    this.btnMusic.classList.toggle('active', !isHidden);
  }

  setMusicState(label, active) {
    this.musicStatusEl.textContent = label;
    this.btnMusic.classList.toggle('active', active || !this.musicPopover.classList.contains('hidden'));
  }

  dispose() {
    this.abortController.abort();
  }
}