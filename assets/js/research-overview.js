// Curved links follow the actual HTML nodes as the tree reflows. All papers
// stay keyboard-accessible and navigable if JS or SVG is unavailable.
(() => {
  const map = document.querySelector('.research-map');
  const root = map.querySelector('.research-root');
  const svg = map.querySelector('svg.connections');
  const groups = [...map.querySelectorAll('.research-branch')];

  function connect(a, b, side, vertical = false) {
    const x = (a.left + a.right + side * a.width) / 2;
    const y = vertical ? a.bottom : a.top + a.height/2;
    const end = (b.left + b.right - side * b.width) / 2;
    const bottom = b.top + b.height/2;
    const mid = (x + end)/2;
    const d = vertical
      ? `M${a.left + 10},${y} V${bottom-12} Q${a.left + 10},${bottom} ${end},${bottom}`
      : `M${x},${y} C${mid},${y} ${mid},${bottom} ${end},${bottom}`;
    const group = document.createElementNS(svg.namespaceURI, 'g');
    group.innerHTML = `<path d="${d}"/><circle cx="${end}" cy="${bottom}" r="2.7"/>`;
    svg.appendChild(group);
    return group;
  }

  let bindings;
  function layout() {
    bindings?.abort();
    bindings = new AbortController();
    const options = {signal: bindings.signal};
    const rect = map.getBoundingClientRect();
    svg.setAttribute('viewBox', [rect.x, rect.y, rect.width, rect.height].join(' '));
    svg.replaceChildren();
    const start = root.getBoundingClientRect();
    const mobile = window.matchMedia('(max-width:760px)').matches;
    const compact = window.matchMedia('(max-width:980px)').matches;
    for (const group of groups) {
      const area = group.querySelector('h4').getBoundingClientRect();
      const direction = area.x < start.x ? -1 : 1;
      const branch = connect(start, area, direction, mobile);
      const leaves = new Map();
      if (!mobile) {
        const links = group.querySelectorAll('a');
        for (const link of links) {
          leaves.set(link, connect(area, link.getBoundingClientRect(), direction));
          if (compact) break;
        }
      }
      const highlight = target => {
        branch.classList.toggle('lit', Boolean(target));
        for (const [link, path] of leaves) {
          path.classList.toggle('lit', Boolean(target) && (compact || link.contains(target)));
        }
      };
      group.addEventListener('pointerover', e => highlight(e.target), options);
      group.addEventListener('focusin', e => highlight(e.target), options);
      group.addEventListener('pointerleave', () => highlight(null), options);
      group.addEventListener('focusout', () => highlight(null), options);
    }
  }

  new ResizeObserver(layout).observe(map);
  document.fonts.ready.then(layout);
})();
