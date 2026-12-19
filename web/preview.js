export function enableCursorTrail(canvas) {
  const ctx = canvas.getContext('2d');
  const enabled = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  const header = document.querySelector('.topbar');
  const title = document.querySelector('.page-title');
  const dialog = document.querySelector('#task-dialog');
  const titleContent = [...title.children];
  const marks = [];
  const lifetime = 1350;
  let bounds;
  let last;
  let frame;

  function getBounds() {
    if (bounds) return bounds;
    const { left, right, top, bottom } = title.getBoundingClientRect();
    const gutterTop = Math.max(0, header.getBoundingClientRect().bottom);
    bounds = {
      zones: [
        [0, gutterTop, left, innerHeight],
        [right, gutterTop, innerWidth, innerHeight],
        [left, top, right, bottom],
      ].filter(([x1, y1, x2, y2]) => x2 > x1 && y2 > y1),
      protectedText: titleContent.filter(element => element.getClientRects().length).map(element => {
        const rect = element.getBoundingClientRect();
        return [rect.left - 5, rect.top - 5, rect.right + 5, rect.bottom + 5];
      }),
    };
    return bounds;
  }

  function contains([left, top, right, bottom], x, y) {
    return x >= left && x < right && y >= top && y < bottom;
  }

  function canDrawAt(x, y) {
    const { zones, protectedText } = getBounds();
    return zones.some(rect => contains(rect, x, y)) && !protectedText.some(rect => contains(rect, x, y));
  }

  function invalidateBounds() {
    bounds = undefined;
    last = undefined;
  }

  function resize() {
    const scale = Math.min(devicePixelRatio, 2);
    canvas.width = innerWidth * scale;
    canvas.height = innerHeight * scale;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    invalidateBounds();
  }

  function paint(now) {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    if (dialog.open) marks.length = 0;
    while (marks.length && now - marks[0].time >= lifetime) marks.shift();
    if (!marks.length) {
      frame = undefined;
      return;
    }

    const { zones, protectedText } = getBounds();
    ctx.save();
    ctx.beginPath();
    for (const [left, top, right, bottom] of zones) ctx.rect(left, top, right - left, bottom - top);
    ctx.clip();
    ctx.beginPath();
    ctx.rect(0, 0, innerWidth, innerHeight);
    for (const [left, top, right, bottom] of protectedText) ctx.rect(left, top, right - left, bottom - top);
    ctx.clip('evenodd');
    ctx.font = '12px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#af99ff';
    for (const mark of marks) {
      const age = Math.max(0, now - mark.time) / lifetime;
      const drift = 1 - Math.exp(-3.2 * age);
      ctx.globalAlpha = mark.opacity * (1 - age) ** 1.45;
      ctx.fillText(mark.glyph, mark.x + mark.dx * drift, mark.y + mark.dy * drift);
    }
    ctx.restore();
    frame = requestAnimationFrame(paint);
  }

  const observer = new ResizeObserver(invalidateBounds);
  for (const element of [header, title, ...titleContent]) observer.observe(element);
  addEventListener('resize', resize);
  addEventListener('scroll', invalidateBounds, { passive: true });
  document.addEventListener('pointerleave', () => { last = undefined; });
  enabled.addEventListener('change', () => {
    marks.length = 0;
    last = undefined;
    if (frame) cancelAnimationFrame(frame);
    frame = undefined;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
  });
  addEventListener('pointermove', event => {
    const { clientX: x, clientY: y } = event;
    if (!enabled.matches || event.pointerType !== 'mouse' || dialog.open || !canDrawAt(x, y)) {
      last = undefined;
      return;
    }
    const time = performance.now();
    if (!last || time - last.time > 150) {
      last = { x, y, time };
      return;
    }
    const deltaX = x - last.x;
    const deltaY = y - last.y;
    const distance = Math.hypot(deltaX, deltaY);
    if (distance < 8) return;
    const unitX = deltaX / distance;
    const unitY = deltaY / distance;
    const travel = 19 + Math.min(26, 30 * distance / Math.max(12, time - last.time));
    const samples = Math.min(5, Math.ceil(distance / 12));
    for (let sample = 1; sample <= samples; sample += 1) {
      const sampleX = x - deltaX * (1 - sample / samples);
      const sampleY = y - deltaY * (1 - sample / samples);
      if (!canDrawAt(sampleX, sampleY)) continue;
      for (const side of [-1, 0, 1]) {
        marks.push({
          x: sampleX - side * unitY * 6,
          y: sampleY + side * unitX * 6,
          dx: unitX * travel - side * unitY * 15,
          dy: unitY * travel + side * unitX * 15,
          glyph: side === 0 ? '›' : '−',
          opacity: side === 0 ? .66 : .32,
          time,
        });
      }
    }
    last = { x, y, time };
    if (marks.length > 150) marks.splice(0, marks.length - 150);
    frame ??= requestAnimationFrame(paint);
  });
  resize();
}
