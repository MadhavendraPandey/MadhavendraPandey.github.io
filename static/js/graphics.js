function initSculptures() {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  document.querySelectorAll('[data-sculpture-stage]').forEach(stage => {
    let frame = 0;
    const reset = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      stage.classList.remove('is-pointing');
      stage.style.removeProperty('--sculpture-pointer-x');
      stage.style.removeProperty('--sculpture-pointer-y');
    };
    stage.addEventListener('pointermove', event => {
      if (motion.matches || event.pointerType === 'touch') return;
      const x = event.clientX, y = event.clientY;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        frame = 0;
        const box = stage.getBoundingClientRect();
        stage.classList.add('is-pointing');
        stage.style.setProperty('--sculpture-pointer-x', `${((x - box.left) / box.width - .5) * 8}deg`);
        stage.style.setProperty('--sculpture-pointer-y', `${((y - box.top) / box.height - .5) * -6}deg`);
      });
    }, {passive: true});
    stage.addEventListener('pointerleave', reset);
    stage.addEventListener('pointercancel', reset);
    window.addEventListener('blur', reset);
    motion.addEventListener('change', reset);
  });
}

function initTopology(root) {
  const canvas = root.querySelector('canvas');
  const context = canvas.getContext('2d');
  if (!context) return;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const vertices = [];
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) vertices.push([x, y, z]);
  const edges = [];
  vertices.forEach((a, i) => vertices.forEach((b, j) => {
    if (j > i && a.filter((v, axis) => v !== b[axis]).length === 1) edges.push([i, j]);
  }));
  let angle = -.6, pointer = 0, frame = 0, visible = false, previous = 0, lastDraw = 0;
  let theme, palette;
  function project([x, y, z], turn, scale = 1) {
    const cy = Math.cos(turn), sy = Math.sin(turn), cx = Math.cos(-.38), sx = Math.sin(-.38);
    const vx = x * scale, vy = y * scale, vz = z * scale;
    const rx = vx * cy + vz * sy;
    const rz = -vx * sy + vz * cy;
    const ry = vy * cx - rz * sx;
    const depth = vy * sx + rz * cx;
    const perspective = 3.9 / (3.9 + depth);
    return [140 + rx * 66 * perspective, 130 + ry * 66 * perspective, depth];
  }
  function render(now) {
    frame = 0;
    const currentTheme = document.documentElement.dataset.theme;
    if (theme !== currentTheme) {
      theme = currentTheme;
      const style = getComputedStyle(document.documentElement);
      palette = {ink: style.getPropertyValue('--text').trim(), copper: style.getPropertyValue('--accent-violet').trim(), mint: style.getPropertyValue('--accent-mint').trim()};
    }
    const bounds = canvas.getBoundingClientRect();
    const ratio = Math.min(devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round(bounds.width * ratio)), height = Math.max(1, Math.round(bounds.height * ratio));
    if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
    if (previous && visible && !motion.matches && !document.hidden) angle += Math.min(now - previous, 50) * .00012;
    previous = now;
    if (now - lastDraw >= 30 || motion.matches || !visible) {
      lastDraw = now;
      context.setTransform(width / 280, 0, 0, height / 260, 0, 0);
      context.clearRect(0, 0, 280, 260);
      const outer = vertices.map(v => project(v, angle + pointer));
      const inner = vertices.map(v => project(v, angle + pointer + .38, .48));
      const line = (a, b, color, opacity, weight = 1) => {
        context.strokeStyle = color; context.globalAlpha = opacity; context.lineWidth = weight;
        context.beginPath(); context.moveTo(a[0], a[1]); context.lineTo(b[0], b[1]); context.stroke();
      };
      for (const [a, b] of edges) line(outer[a], outer[b], palette.ink, .32 + (2 - (outer[a][2] + outer[b][2]) / 2) * .1);
      for (let i = 0; i < vertices.length; i++) line(outer[i], inner[i], palette.copper, .5, .8);
      for (const [a, b] of edges) line(inner[a], inner[b], palette.copper, .85, 1.2);
      [...outer, ...inner].sort((a, b) => b[2] - a[2]).forEach((p, i) => {
        context.globalAlpha = .55 + (2 - p[2]) * .1;
        context.fillStyle = i % 3 === 0 ? palette.mint : palette.copper;
        context.beginPath(); context.arc(p[0], p[1], 2.4 + (2 - p[2]) * .25, 0, Math.PI * 2); context.fill();
      });
      context.globalAlpha = 1;
    }
    if (visible && !document.hidden && !motion.matches) frame = requestAnimationFrame(render);
  }
  function requestRender() { if (!frame && !document.hidden) frame = requestAnimationFrame(render); }
  const refresh = () => { previous = 0; lastDraw = 0; requestRender(); };
  const observer = new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    cancelAnimationFrame(frame); frame = 0; refresh();
  });
  observer.observe(root);
  new ResizeObserver(refresh).observe(root);
  document.addEventListener('visibilitychange', () => {
    cancelAnimationFrame(frame); frame = 0;
    if (!document.hidden) refresh();
  });
  document.addEventListener('portfolio:theme-change', refresh);
  motion.addEventListener('change', () => { cancelAnimationFrame(frame); frame = 0; refresh(); });
  root.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch' || motion.matches) return;
    const box = root.getBoundingClientRect();
    pointer = ((event.clientX - box.left) / box.width - .5) * .3;
    requestRender();
  }, {passive: true});
  root.addEventListener('pointerleave', () => { pointer = 0; requestRender(); });
  const turn = root.querySelector('[data-topology-turn]');
  turn.hidden = false;
  turn.addEventListener('click', () => { angle += Math.PI / 4; refresh(); });
  root.classList.add('is-enhanced');
  refresh();
}

export function initGraphics() {
  initSculptures();
  document.querySelectorAll('[data-topology-art]').forEach(initTopology);
  document.querySelectorAll('[data-colored-diorama]').forEach(root => {
    const turn = root.querySelector('[data-diorama-turn]');
    turn.hidden = false;
    turn.addEventListener('click', () => {
      root.dataset.turn = String((Number(root.dataset.turn) + 1) % 3);
    });
    const action = root.querySelector('[data-model-action]');
    action.hidden = false;
    action.addEventListener('click', () => {
      const active = root.dataset.active !== 'true';
      root.dataset.active = String(active);
      action.setAttribute('aria-pressed', String(active));
      action.textContent = active ? action.dataset.openLabel : action.dataset.closedLabel;
    });
  });
}
