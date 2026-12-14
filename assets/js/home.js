const nav = document.getElementById('navigation');
const menu = document.querySelector('.menu');
const theme = document.querySelector('.theme');

function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('open', open);
}
menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});

theme.setAttribute('aria-pressed', String(document.documentElement.dataset.theme === 'dark'));
theme.addEventListener('click', () => {
  const dark = document.documentElement.dataset.theme !== 'dark';
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  theme.setAttribute('aria-pressed', String(dark));
  try { localStorage.setItem('theme', document.documentElement.dataset.theme); } catch {}
});

const sections = [...nav.querySelectorAll('a[href^="#"]')];
function highlightSection() {
  const active = sections.filter(a => document.querySelector(a.hash).getBoundingClientRect().top <= 130).pop();
  for (const link of sections) {
    if (link === active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}
highlightSection();
window.addEventListener('scroll', highlightSection, {passive: true});

// Only stream a demo when requested. Pause clips scrolled out of view.
const videos = document.querySelectorAll('.feature video');
const observer = new IntersectionObserver(entries => {
  for (const entry of entries) if (!entry.isIntersecting) entry.target.pause();
});
for (const video of videos) {
  const button = video.parentElement.querySelector('button');
  observer.observe(video);
  function update() {
    button.classList.toggle('playing', !video.paused);
    button.setAttribute('aria-label', (video.paused ? 'Play ' : 'Pause ') + button.dataset.name + ' preview');
  }
  video.addEventListener('play', update);
  video.addEventListener('pause', update);
  button.addEventListener('click', async () => {
    if (!video.paused) return video.pause();
    for (const other of videos) if (other !== video) other.pause();
    try { await video.play(); }
    catch (error) {
      if (error.name !== 'AbortError') location.href = video.src;
    }
  });
}

const results = document.querySelector('#langstreet-results');
if (results?.showModal) {
  const selector = results.querySelector('select');
  const figure = results.querySelector('img');
  function showResult() {
    figure.alt = 'LangStreet results — ' + selector.selectedOptions[0].textContent;
    figure.src = 'assets/home/langstreet-' + selector.value + '.jpg';
    figure.parentElement.href = figure.src;
  }
  selector.addEventListener('change', showResult);
  document.querySelector('#langstreet-demo').addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    showResult();
    results.showModal();
  });
}
