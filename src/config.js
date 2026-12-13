export const CONFIG = {
  bgColor: 0x111318,
  baseCoreY: 1.85,
  overdriveDuration: 5.0,
  themes: {
    'Buz Mavisi':     { hex: '#4ea8de', primary: 0x4ea8de, emissive: 0x1d70a2, particle: 0x7fb3d5, humFreq: 55 },
    'Altın Kehribar': { hex: '#ffb703', primary: 0xffb703, emissive: 0xb86b00, particle: 0xffd166, humFreq: 62 },
    'Kızıl Alarm':    { hex: '#ef233c', primary: 0xef233c, emissive: 0x9e001c, particle: 0xff758f, humFreq: 48 },
    'Zümrüt Plazma':  { hex: '#06d6a0', primary: 0x06d6a0, emissive: 0x047a5b, particle: 0x64dfdf, humFreq: 68 }
  },
  cameraPresets: {
    genel: { pos: [0, 2.7, 5.0],     target: [0, 1.6, 0] },
    yakin: { pos: [1.55, 2.05, 2.3], target: [0, 1.85, 0] },
    tepe:  { pos: [0.01, 6.4, 1.4],  target: [0, 1.35, 0] },
    alt:   { pos: [2.7, 0.65, 3.3],  target: [0, 1.8, 0] }
  },
  defaults: {
    theme: 'Buz Mavisi',
    bumpScale: 0.035,
    roughness: 0.5,
    metalness: 0.72,
    envMapIntensity: 0.55,
    lightIntensity: 1.45,
    spotIntensity: 18,
    coneOpacity: 0.14,
    enableReflection: true,
    floorReflection: 0.12,
    bloomStrength: 0.38,
    rotationSpeed: 0.5,
    isRotating: true,
    isExpanded: false
  }
};