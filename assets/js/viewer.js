// Paths in the URL fragment identify both the project and the experiment.
// Video frame rates are those of the encoded clips, including sped-up demos.
const gallery = [
  {
    key: 'gaussiandit', area: '3D generation',
    description: 'GaussianDiT generates complete rooms from noise. It can also fill in missing geometry while preserving the parts of a room we already know.',
    clips: [
      ['generation', 'Scene generation', 'generation', 30, 'The camera orbits an indoor Gaussian scene generated from noise. No input photograph or floor plan is provided.'],
      ['denoising', 'Denoising', 'denoising', 30, 'Follow the scene through successive denoising steps as the model resolves the layout and furniture.'],
      ['completion', 'Scene completion', 'completion', 30, 'The left view contains the known half of an InteriorGS scene. The right view shows the completion from the same camera.']
    ],
    links: {
      'Project page': 'https://gaussiandit.github.io/', Paper: 'https://arxiv.org/abs/2612.02454',
      Code: 'https://github.com/GaussianDiT/GaussianDiT', Weights: 'https://huggingface.co/GaussianDiT'
    }
  },
  {
    key: 'scenesplat', area: 'Scene understanding',
    description: 'What does each part of a 3D scan represent? We train on language and images to make objects and regions searchable in a Gaussian scene.',
    clips: [
      ['segmentation', 'Zero-shot segmentation', 'segmentation', 24, 'The diagonal split pairs the rendered room with predicted object categories. Follow the table and chairs as the camera moves.'],
      ['features', 'Language features', '../assets/home/scenesplat', 24, 'The colors visualize the principal components of SceneSplat’s learned features. Similar colors indicate similar features.'],
      ['chorus', 'Chorus', 'chorus', 30, 'Chorus combines signals from multiple pretrained models. The overlay shows how features change across the scene.']
    ],
    links: {
      SceneSplat: 'https://unique1i.github.io/SceneSplat_webpage/',
      'SceneSplat++': 'https://scenesplatpp.gaussianworld.ai/',
      Chorus: 'https://gaussianworld.github.io/Chorus/'
    }
  },
  {
    key: 'dexninja', area: 'Dexterous manipulation',
    description: 'DexNinja combines a small set of real demonstrations with simulated variations. The robot learns to cut unfamiliar pieces of fruit using vision and touch.',
    clips: [
      ['lemon', 'Lemon', 'lemon', 24, 'The lemon trial uses a second robot setup. The original footage plays at 8× real time.'],
      ['strawberry', 'Strawberry', 'strawberry', 24, 'A real-world trial with a strawberry. The source footage runs at 4× real time.'],
      ['banana', 'Banana', 'banana', 24, 'A real-world trial with a banana. The source footage runs at 4× real time.']
    ],
    links: {
      'Project page': 'https://dex-ninja.github.io/', Paper: 'https://arxiv.org/abs/2610.17208',
      OpenReview: 'https://openreview.net/forum?id=s3KyZlGjAU'
    }
  },
  {
    key: 'phirie', area: 'Interactive simulation',
    description: 'PhiRIE turns room scans into interactive environments. Object geometry, appearance and contact surfaces stay together as a robot moves things.',
    clips: [
      ['grasp', 'Grasp and place', 'PhiRIE/media/demo-02', 24, 'The arm lifts a reconstructed spray bottle and places it on the sheet of paper.'],
      ['tabletop', 'LIBERO tabletop', 'PhiRIE/media/demo-03', 24, 'In the LIBERO workspace, a simulated arm picks up a bottle and moves it across the tabletop.'],
      ['office', 'Office scene', 'PhiRIE/media/demo-09', 24, 'The robot places a bottle on the mouse pad in a reconstructed office.']
    ],
    links: {
      'Project page': 'PhiRIE/', Paper: 'https://arxiv.org/abs/2609.26795',
      'PhiView code': 'https://github.com/RunyiYang/PhysicalView'
    }
  }
];

const find = selector => document.querySelector(selector);
const tabs = [...document.querySelectorAll('nav a')];
const video = find('video');
const slider = find('.controls input');
const speed = find('select');
const player = find('#player');
const play = find('#toggle');
const compare = find('#comparison');
const layoutButton = find('#layout');
const reveal = find('#reveal');
const views = [...compare.querySelectorAll('canvas')].map(c => c.getContext('2d'));
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let fps, current, tick, lastFrame;

function loadSelection() {
  const [projectId, clipId] = location.hash.slice(1).split('/');
  const project = gallery.find(item => item.key === projectId) || gallery[0];
  const clip = project.clips.find(item => item[0] === clipId) || project.clips[0];
  if (clip === current) return;
  player.dataset.project = project.key;
  player.classList.remove('started');
  const index = gallery.indexOf(project);
  if (!current || !project.clips.includes(current)) {
    tabs.forEach((tab,i) => {
      if (i === index) tab.setAttribute('aria-current', 'page');
      else tab.removeAttribute('aria-current');
    });
    const name = tabs[index].textContent;
    document.title = name + ' · Runyi Yang';
    find('h1').textContent = name;
    find('.kicker').textContent = '0' + (index+1) + ' / ' + project.area;
    find('#description').textContent = project.description;
    find('#links').replaceChildren(...Object.entries(project.links).map(([text,url]) => {
      const a = document.createElement('a');
      a.textContent = text + ' ↗';
      a.href = url;
      return a;
    }));
    find('#clips').replaceChildren(...project.clips.map(([id,label],i) => {
      const a = document.createElement('a');
      a.href = '#' + project.key + '/' + id;
      const number = document.createElement('span');
      number.textContent = '0' + (i+1);
      a.append(number, label);
      return a;
    }));
  }
  [...find('#clips').children].forEach((a,i) => {
    if (clip === project.clips[i]) a.setAttribute('aria-current', 'true');
    else a.removeAttribute('aria-current');
  });
  const [,label,file,frames,caption] = clip;
  current = clip;
  fps = frames;
  lastFrame = -1;
  const path = file.includes('/') ? file : '../assets/home/demos/' + file;
  find('.caption').textContent = caption;
  layoutButton.hidden = clip[0] !== 'completion' || views.some(view => !view);
  video.setAttribute('aria-label', label);
  video.preload = layoutButton.hidden ? 'metadata' : 'auto';
  if (layoutButton.hidden) video.poster = path + '.webp';
  else video.removeAttribute('poster');
  video.src = path + '.mp4';
  setComparison(!layoutButton.hidden);
  find('#failed').hidden = true;
  find('#specs').textContent = '';
  slider.disabled = true;
  slider.value = 0;
  video.defaultPlaybackRate = Number(speed.value);
  video.playbackRate = video.defaultPlaybackRate;
  updatePlayback();
  if (!reducedMotion.matches) resume();
  if (player.getBoundingClientRect().top < find('header').offsetHeight && !document.fullscreenElement) {
    player.scrollIntoView({block: 'start', behavior: reducedMotion.matches ? 'instant' : 'smooth'});
  }
}

// The two viewpoints are encoded side by side in one file. Both crops
// always come from the same frame, including after a seek or a speed change.
function drawComparison() {
  if (compare.hidden || video.readyState < 2) return;
  const w = video.videoWidth / 2;
  for (const [i, ctx] of views.entries()) {
    ctx.drawImage(video, i*w, 0, w, video.videoHeight, 0, 0, ctx.canvas.width, ctx.canvas.height);
  }
}
function setComparison(active) {
  compare.hidden = !active;
  if (layoutButton.hidden) return;
  layoutButton.textContent = active ? 'Side by side' : 'Compare';
  find('.caption').textContent = active
    ? 'Drag the divider to compare the observed half of the room with the completed scene. Pause to inspect the details.'
    : current[4];
  drawComparison();
}
layoutButton.addEventListener('click', () => setComparison(compare.hidden));
reveal.addEventListener('input', () => {
  compare.style.setProperty('--split', reveal.value + '%');
  reveal.setAttribute('aria-valuetext', reveal.value + '% input, ' + (100 - reveal.value) + '% completed scene');
});
video.addEventListener('loadeddata', drawComparison);
video.addEventListener('seeked', drawComparison);

function resume() {
  video.play().catch(error => {
    if (error.name !== 'AbortError') updatePlayback();
  });
}

function updateFrame() {
  const frame = Math.min(Number(slider.max), Math.floor(video.currentTime * fps + .0001));
  if (frame !== lastFrame) {
    lastFrame = frame;
    slider.value = frame;
    find('#frame').textContent = slider.disabled ? '—' :
      String(frame + 1).padStart(3, '0') + ' / ' + (+slider.max + 1);
    slider.style.setProperty('--progress', 100 * frame / slider.max + '%');
    if (!compare.hidden) drawComparison();
  }
  if (!video.paused) tick = requestAnimationFrame(updateFrame);
}
function updatePlayback() {
  const paused = video.paused;
  if (!paused || video.currentTime > 0) player.classList.add('started');
  player.classList.toggle('running', !paused);
  find('#status').textContent = paused ? 'Paused' : 'Playing';
  play.setAttribute('aria-label', paused ? 'Play' : 'Pause');
  play.querySelector('use').setAttribute('href', '../assets/home/icons.svg#i-' + (paused ? 'play' : 'pause') + '-fill');
  cancelAnimationFrame(tick);
  updateFrame();
}
function toggle() {
  if (video.paused) resume();
  else video.pause();
}
function seek(frame) {
  if (slider.disabled) return;
  video.pause();
  frame = Math.max(0, Math.min(Number(slider.max), frame));
  video.currentTime = (frame + .25) / fps;
  updatePlayback();
}
video.addEventListener('loadedmetadata', () => {
  find('#specs').textContent = video.videoWidth + ' × ' + video.videoHeight + '  /  ' + fps + ' FPS';
  find('#specs').dataset.speed = fps + ' FPS';
  slider.max = Math.round(video.duration * fps)-1;
  slider.disabled = false;
  lastFrame = -1;
  updatePlayback();
});
video.addEventListener('error', () => {
  compare.hidden = layoutButton.hidden = true;
  find('#failed').href = video.src;
  find('#failed').hidden = false;
  find('#status').textContent = 'Clip unavailable';
});
video.addEventListener('play', updatePlayback);
video.addEventListener('pause', updatePlayback);
video.addEventListener('click', toggle);
play.addEventListener('click', toggle);
find('.overlay').addEventListener('click', toggle);
slider.addEventListener('input', () => seek(Number(slider.value)));
find('#prev').addEventListener('click', () => seek(+slider.value-1));
find('#next').addEventListener('click', () => seek(+slider.value+1));
speed.addEventListener('change', () => { video.playbackRate = Number(speed.value); });
find('#full').addEventListener('click', () => {
  if (document.fullscreenElement) document.exitFullscreen();
  else if (player.requestFullscreen) player.requestFullscreen();
  else video.webkitEnterFullscreen?.();
});
document.addEventListener('keydown', e => {
  if (e.target === reveal && e.key.startsWith('Arrow')) return;
  if (e.altKey || e.ctrlKey || e.metaKey || e.target.matches('select')) return;
  if (e.key === ' ' && !e.target.matches('button')) toggle();
  else if (e.key === 'ArrowLeft') seek(+slider.value - 1);
  else if (e.key === 'ArrowRight') seek(+slider.value + 1);
  else if (/^[1-4]$/.test(e.key)) location.hash = tabs[+e.key-1].hash;
  else return;
  e.preventDefault();
});
window.addEventListener('hashchange', loadSelection);
loadSelection();
