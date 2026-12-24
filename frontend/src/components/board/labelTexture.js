import * as THREE from "three";

const PX = 128;

/** Draws a rounded label onto a canvas and returns { texture, aspect }.
 *  Labels are drawn here rather than with an HTML overlay or a downloaded font, because
 *  neither of those shows up inside a headset without extra work. */
export function makeLabelTexture(text, { background, color, border = null }) {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const font = `700 ${PX * 0.56}px Outfit, system-ui, sans-serif`;
  ctx.font = font;
  canvas.width = Math.ceil(ctx.measureText(text).width + PX * 0.6);
  canvas.height = PX;

  const inset = 4;
  const w = canvas.width - inset * 2;
  const h = canvas.height - inset * 2;
  const r = h * 0.32;
  ctx.beginPath();
  ctx.moveTo(inset + r, inset);
  ctx.arcTo(inset + w, inset, inset + w, inset + h, r);
  ctx.arcTo(inset + w, inset + h, inset, inset + h, r);
  ctx.arcTo(inset, inset + h, inset, inset, r);
  ctx.arcTo(inset, inset, inset + w, inset, r);
  ctx.closePath();
  ctx.fillStyle = background;
  ctx.fill();
  if (border) {
    ctx.lineWidth = 6;
    ctx.strokeStyle = border;
    ctx.stroke();
  }
  ctx.font = font; // resizing the canvas resets it
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + PX * 0.03);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return { texture, aspect: canvas.width / canvas.height };
}
