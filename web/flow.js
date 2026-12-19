// Layer particle bands between the glass faces so each plate refracts the stream.
const canvas = document.querySelector('#flow');
const ctx = canvas.getContext('2d');
ctx.scale(2, 2);
let seed = 7521;
function random() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}

function gradient(x, y, endX, endY, colors) {
  const fill = ctx.createLinearGradient(x, y, endX, endY);
  colors.forEach((color, i) => fill.addColorStop(i / (colors.length - 1), color));
  return fill;
}

function glow(x, y, width, height, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(width, height);
  const fill = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  fill.addColorStop(0, color);
  fill.addColorStop(1, '#412cff00');
  ctx.fillStyle = fill;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

function plate(x, y, tint) {
  ctx.save();
  ctx.translate(x, y);
  ctx.transform(1, 0.56, 0, 1, 0, 0);
  for (const offset of [-9, -6, -3, 0]) {
    ctx.beginPath();
    ctx.roundRect(-81 + offset, -117 - offset, 162, 234, 19);
    ctx.strokeStyle = gradient(-80, -120, 70, 115, ['#f4f3ff', '#9281ff99', tint, '#f3edff', '#7960ff']);
    ctx.lineWidth = offset === 0 ? 1.6 : 1;
    ctx.shadowColor = tint;
    ctx.shadowBlur = 14;
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle =
      offset === 0
        ? gradient(-76, -108, 70, 122, ['#bebfff75', '#40359166', '#130e4370', tint + '80', '#b0adff55'])
        : '#17134626';
    ctx.fill();
  }
  ctx.clip();
  glow(0, 0, 94, 105, tint);
  glow(0, 0, 44, 55, '#ffffff');
  glow(-78, -10, 13, 170, '#cec7ff99');
  glow(80, -10, 8, 190, '#b7b2ff99');
  ctx.restore();
}

function stream(from, to) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < (to - from) * 32; i++) {
    const x = from + random() * (to - from);
    const spread = 25 + Math.max(0, Math.abs(x) - 87) * 0.37;
    const deviation = (random() + random() + random() - 1.5) * spread;
    const y = deviation + Math.sin(x / 68 + deviation / 42) * spread * 0.32;
    const strength = random() ** 3;
    ctx.fillStyle = x < -90 ? '#7875ff' : x < 110 ? '#ac77ff' : '#688fff';
    ctx.globalAlpha = 0.09 + strength * 0.76;
    ctx.fillRect(x, y, random() > 0.955 ? 4 + random() * 22 : 1.2, 0.4 + strength);
  }
  ctx.restore();
}

ctx.translate(398, 275);
ctx.rotate(-0.27);
glow(0, 0, 368, 250, '#4527ff55');
glow(0, 0, 390, 68, '#664aff99');
for (let i = 0; i < 3300; i++) {
  ctx.fillStyle = random() > 0.9 ? '#a999ff99' : '#7b66ff55';
  ctx.fillRect(random() * 800 - 400, (random() + random() - 1) * 268, 1.2, 1.2);
}
ctx.rotate(0.27);
let previous = -430;
for (const [x, tint] of [
  [-126, '#564aff'],
  [0, '#994cff'],
  [126, '#526fff'],
]) {
  const y = -0.277 * x;
  plate(x, y, tint);
  ctx.save();
  ctx.rotate(-0.27);
  const center = x / Math.cos(0.27);
  stream(previous, center);
  glow(center, 0, 79, 22, '#bbadff');
  glow(center, 0, 39, 7, '#ffffff');
  previous = center;
  ctx.restore();
}
ctx.rotate(-0.27);
stream(previous, 430);
