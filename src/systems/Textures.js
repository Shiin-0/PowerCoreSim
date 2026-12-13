import * as THREE from 'three';

export function createTechPanelTextures(maxAnisotropy) {
  const size = 512;
  const makeCanvas = () => {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    return { canvas: c, ctx: c.getContext('2d') };
  };

  const col = makeCanvas();
  const bmp = makeCanvas();
  const rgh = makeCanvas();
  const ems = makeCanvas();

  col.ctx.fillStyle = '#242933';
  col.ctx.fillRect(0, 0, size, size);
  bmp.ctx.fillStyle = '#909090';
  bmp.ctx.fillRect(0, 0, size, size);
  rgh.ctx.fillStyle = '#787878';
  rgh.ctx.fillRect(0, 0, size, size);
  ems.ctx.fillStyle = '#000000';
  ems.ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 900; i++) {
    const y = Math.random() * size;
    const x = Math.random() * size;
    const w = 40 + Math.random() * 140;
    const v = Math.random() > 0.5 ? 255 : 0;
    const a = 0.015 + Math.random() * 0.025;
    col.ctx.fillStyle = `rgba(${v},${v},${v},${a})`;
    col.ctx.fillRect(x, y, w, 1);
    rgh.ctx.fillStyle = `rgba(${v},${v},${v},${a * 1.4})`;
    rgh.ctx.fillRect(x, y, w, 1.5);
  }

  const drawPlate = (ctx, fill, stroke, lw) => {
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.fillRect(46, 46, size - 92, size - 92);
    ctx.strokeRect(46, 46, size - 92, size - 92);
  };

  drawPlate(col.ctx, '#2b313d', '#14171d', 8);
  drawPlate(bmp.ctx, '#b8b8b8', '#202020', 10);
  drawPlate(rgh.ctx, '#606060', '#d0d0d0', 10);

  const drawSeam = (ctx, stroke, width) => {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.strokeRect(16, 16, size - 32, size - 32);
    ctx.beginPath();
    ctx.moveTo(16, 16); ctx.lineTo(46, 46);
    ctx.moveTo(size - 16, 16); ctx.lineTo(size - 46, 46);
    ctx.moveTo(16, size - 16); ctx.lineTo(46, size - 46);
    ctx.moveTo(size - 16, size - 16); ctx.lineTo(size - 46, size - 46);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(46, size / 2); ctx.lineTo(132, size / 2);
    ctx.moveTo(size - 46, size / 2); ctx.lineTo(size - 132, size / 2);
    ctx.stroke();
  };

  drawSeam(col.ctx, '#12151b', 5);
  drawSeam(bmp.ctx, '#181818', 6);
  drawSeam(rgh.ctx, '#d8d8d8', 6);
  drawSeam(ems.ctx, '#ffffff', 3);

  for (let i = -2; i <= 2; i++) {
    const y = size / 2 + i * 26 - 6;
    col.ctx.fillStyle = '#151820';
    col.ctx.fillRect(size / 2 - 74, y, 148, 12);
    bmp.ctx.fillStyle = '#141414';
    bmp.ctx.fillRect(size / 2 - 74, y, 148, 12);
    rgh.ctx.fillStyle = '#e0e0e0';
    rgh.ctx.fillRect(size / 2 - 74, y, 148, 12);
  }

  const rivets = [[76, 76], [size - 76, 76], [76, size - 76], [size - 76, size - 76]];
  for (const [rx, ry] of rivets) {
    col.ctx.beginPath(); col.ctx.arc(rx, ry, 13, 0, Math.PI * 2); col.ctx.fillStyle = '#151820'; col.ctx.fill();
    col.ctx.beginPath(); col.ctx.arc(rx, ry, 8, 0, Math.PI * 2); col.ctx.fillStyle = '#3a4252'; col.ctx.fill();
    bmp.ctx.beginPath(); bmp.ctx.arc(rx, ry, 13, 0, Math.PI * 2); bmp.ctx.fillStyle = '#242424'; bmp.ctx.fill();
    bmp.ctx.beginPath(); bmp.ctx.arc(rx, ry, 8, 0, Math.PI * 2); bmp.ctx.fillStyle = '#dcdcdc'; bmp.ctx.fill();
    rgh.ctx.beginPath(); rgh.ctx.arc(rx, ry, 8, 0, Math.PI * 2); rgh.ctx.fillStyle = '#353535'; rgh.ctx.fill();
    ems.ctx.beginPath(); ems.ctx.arc(rx, ry, 10, 0, Math.PI * 2); ems.ctx.strokeStyle = '#999999'; ems.ctx.lineWidth = 2; ems.ctx.stroke();
  }

  const toTexture = (canvas, isSRGB) => {
    const tex = new THREE.CanvasTexture(canvas);
    if (isSRGB) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAnisotropy;
    tex.needsUpdate = true;
    return tex;
  };

  return {
    colorMap: toTexture(col.canvas, true),
    bumpMap: toTexture(bmp.canvas, false),
    roughnessMap: toTexture(rgh.canvas, false),
    emissiveMap: toTexture(ems.canvas, true)
  };
}