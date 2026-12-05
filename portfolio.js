'use strict';

const caseIndex = document.querySelector('.case-index');
const tabs = Array.from(caseIndex.querySelectorAll('a'));
const panels = tabs.map(tab => document.getElementById(tab.hash.slice(1)));
const shelfControls = document.querySelector('.shelf-controls');
const shelfStatus = shelfControls.querySelector('.shelf-status');
const browserPanel = caseIndex.closest('.case-browser');
const viewSwitch = document.querySelector('.layout-switch');
const viewer = document.querySelector('.photo-dialog');
const supportsViewer = typeof viewer.showModal === 'function';
const coverTab = tabs.findIndex(tab => tab.hash === '#case-sanchaarsetu');
let selectedCase = coverTab;
caseIndex.setAttribute('role', 'tablist');
caseIndex.setAttribute('aria-orientation', 'horizontal');
shelfControls.hidden = false;
tabs.forEach((tab, index) => {
  const shot = panels[index].querySelector('.software-shot img');
  if (shot) {
    const preview = document.createElement('img');
    preview.className = 'gallery-shot';
    preview.alt = '';
    preview.loading = 'lazy';
    preview.src = shot.getAttribute('src');
    tab.querySelector('.case-front').append(preview);
  }
  tab.setAttribute('role', 'tab');
  tab.setAttribute('aria-controls', panels[index].id);
  panels[index].setAttribute('role', 'tabpanel');
  panels[index].setAttribute('aria-labelledby', tab.id);
  panels[index].tabIndex = 0;
});

function centreCover() {
  if (browserPanel.dataset.view === 'index') return;
  const item = tabs[selectedCase];
  caseIndex.scrollLeft = item.offsetLeft + item.offsetWidth / 2 - caseIndex.clientWidth / 2;
}
function selectCase(index, recenter = true) {
  selectedCase = index;
  shelfStatus.textContent = tabs[index].querySelector('.case-front strong').textContent + ' · ' + (index + 1) + '/' + tabs.length;
  tabs.forEach((tab, position) => {
    const active = position === index;
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
    panels[position].hidden = !active;
    const distance = Math.max(-3, Math.min(3, position - index));
    const depth = Math.abs(distance);
    tab.style.setProperty('--ribbon-angle', (-distance * 10) + 'deg');
    tab.style.setProperty('--ribbon-offset', (depth * depth * 4) + 'px');
    tab.style.setProperty('--rise', depth * 3 + 'px');
    tab.style.setProperty('--recession', 1 - depth * .045);
  });
  if (recenter) centreCover();
}
caseIndex.addEventListener('transitionend', event => {
  if (event.target === tabs[selectedCase] && event.propertyName === 'flex-basis') centreCover();
});
shelfControls.querySelector('.previous-case').addEventListener('click', () => openCase((selectedCase + tabs.length - 1) % tabs.length));
shelfControls.querySelector('.next-case').addEventListener('click', () => openCase((selectedCase + 1) % tabs.length));
function selectedFromUrl() {
  return tabs.findIndex(tab => tab.hash === location.hash);
}
function openCase(index) {
  selectCase(index);
  history.replaceState(history.state, '', tabs[index].hash);
}
tabs.forEach((tab, index) => {
  tab.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    if (supportsViewer && index === selectedCase && browserPanel.dataset.view !== 'index') {
      openViewer('project', index, tab);
    } else {
      openCase(index);
    }
  });
  tab.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const destinations = {
      ArrowRight: (index + 1) % tabs.length, ArrowDown: (index + 1) % tabs.length,
      ArrowLeft: (index + tabs.length - 1) % tabs.length, ArrowUp: (index + tabs.length - 1) % tabs.length,
      Home: 0, End: tabs.length - 1
    };
    if (!(event.key in destinations)) return;
    event.preventDefault();
    const next = destinations[event.key];
    tabs[next].focus();
    openCase(next);
  });
});
function setArchiveView(view) {
  browserPanel.dataset.view = view;
  caseIndex.setAttribute('aria-orientation', view === 'index' ? 'vertical' : 'horizontal');
  viewSwitch.querySelectorAll('button').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.view === view));
  });
  centreCover();
}
viewSwitch.hidden = false;
viewSwitch.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (button) setArchiveView(button.dataset.view);
});
setArchiveView('gallery');
selectCase(selectedFromUrl() >= 0 ? selectedFromUrl() : coverTab);
// A swipe settles the same project as its tab or arrow button.
let gallerySettle;
caseIndex.addEventListener('scroll', () => {
  clearTimeout(gallerySettle);
  if (browserPanel.dataset.view !== 'gallery') return;
  gallerySettle = setTimeout(() => {
    if (browserPanel.dataset.view !== 'gallery') return;
    const center = caseIndex.scrollLeft + caseIndex.clientWidth / 2;
    const distance = tab => Math.abs(tab.offsetLeft + tab.offsetWidth / 2 - center);
    const nearest = tabs.reduce((best, tab) => distance(tab) < distance(best) ? tab : best);
    const index = tabs.indexOf(nearest);
    if (index !== selectedCase) {
      selectCase(index, false);
      history.replaceState(history.state, '', tabs[index].hash);
    }
  }, 150);
}, { passive: true });
window.addEventListener('resize', centreCover);
window.addEventListener('hashchange', () => {
  const index = selectedFromUrl();
  if (index >= 0) selectCase(index);
});

const threshold = document.querySelector('#threshold');
const thresholdLine = document.querySelector('#threshold-line');
const peaks = Array.from(document.querySelectorAll('.peak'));
const peakReadout = document.querySelector('#peak-readout');
const thresholdValue = document.querySelector('#threshold-value');
threshold.closest('.scope-control').hidden = false;
function adjustThreshold() {
  const level = Number(threshold.value);
  thresholdLine.setAttribute('d', 'M7 ' + (119 - level) + 'H438');
  let count = 0;
  peaks.forEach(peak => {
    const detected = Number(peak.dataset.level) >= level;
    peak.setAttribute('fill', detected ? '#faca77' : '#63857b');
    peak.setAttribute('r', detected ? '3.8' : '2.3');
    if (detected) count++;
  });
  const message = count + ' of ' + peaks.length + ' peaks';
  peakReadout.textContent = message;
  thresholdValue.value = level + '%';
  threshold.setAttribute('aria-valuetext', level + '%, ' + message + ' detected');
}
threshold.addEventListener('input', adjustThreshold);
adjustThreshold();

document.querySelectorAll('.trace-controls').forEach(controls => {
  const panel = controls.closest('.case-panel');
  const points = Array.from(panel.querySelectorAll('.trace-point'));
  const status = panel.querySelector('.trace-status');
  controls.hidden = false;
  let step = 0;
  controls.querySelector('button').addEventListener('click', () => {
    points[step].removeAttribute('data-active');
    step = (step + 1) % points.length;
    points[step].setAttribute('data-active', '');
    status.querySelector('b').textContent = (step + 1) + ' / ' + points.length;
    status.querySelector('span').textContent = points[step].dataset.caption;
  });
});

// The reader uses the project text, screenshots and repository links already on the shelf.
const frames = Array.from(document.querySelectorAll('.photo-frame'));
const viewerMedia = viewer.querySelector('.viewer-media');
const viewerImage = viewer.querySelector('.viewer-image');
const viewerCaption = viewer.querySelector('#lightbox-caption');
const viewerZoom = viewer.querySelector('.zoom-image');
const viewerFacts = viewer.querySelector('.viewer-facts');
const viewerOriginal = viewer.querySelector('.original-image');
let viewerMode = 'photo';
let viewerIndex = 0;
let opener;

function setZoom(active) {
  viewerMedia.classList.toggle('is-zoomed', active);
  viewerMedia.tabIndex = active ? 0 : -1;
  viewerZoom.setAttribute('aria-pressed', String(active));
  viewerZoom.textContent = active ? 'Fit image' : 'Zoom 2×';
  viewerMedia.scrollTo(0, 0);
}

function showProject(index) {
  const panel = panels[index];
  const shot = panel.querySelector('.software-shot');
  const illustration = panel.querySelector('.case-illustration img');
  const title = panel.querySelector('h3').textContent;
  viewerCaption.textContent = title;
  viewerImage.src = shot ? shot.href : illustration.src;
  viewerImage.alt = shot ? shot.querySelector('img').alt : title + ' process illustration';
  viewerMedia.style.setProperty('--backing', shot ? '#0b1411' : tabs[index].style.getPropertyValue('--box'));
  viewer.querySelector('.viewer-category').textContent = tabs[index].querySelector('small').textContent;
  viewer.querySelector('.viewer-description').textContent = panel.querySelector('.case-text p').textContent;
  viewer.querySelector('.viewer-stack').textContent = panel.querySelector('.tools-line').textContent;
  viewer.querySelector('.viewer-repo').href = panel.querySelector('.case-text a').href;

  const steps = panel.querySelectorAll('.trace-point,.process-steps li');
  viewerFacts.replaceChildren();
  viewerFacts.hidden = !steps.length;
  if (steps.length) {
    const term = document.createElement('dt');
    term.textContent = 'How it works';
    const definition = document.createElement('dd');
    definition.textContent = Array.from(steps, step => step.dataset.caption || step.textContent).join(steps[0].dataset.caption ? ' ' : ' → ');
    viewerFacts.append(term, definition);
  }
}
function showViewerItem(index) {
  const project = viewerMode === 'project';
  const length = project ? panels.length : frames.length;
  viewerIndex = (index + length) % length;
  setZoom(false);
  if (project) {
    showProject(viewerIndex);
  } else {
    const frame = frames[viewerIndex];
    viewerMedia.style.removeProperty('--backing');
    viewerImage.src = frame.href;
    viewerImage.alt = frame.querySelector('img').alt;
    viewerCaption.textContent = frame.querySelector('span').textContent;
  }
  viewerOriginal.href = viewerImage.src;
  viewer.querySelector('.viewer-position').textContent = viewerCaption.textContent + ' · ' + (viewerIndex + 1) + ' of ' + length;
  viewer.scrollTop = 0;
}
function openViewer(mode, index, trigger) {
  viewerMode = mode;
  opener = trigger;
  const project = mode === 'project';
  const item = project ? 'project' : 'photograph';
  const origin = trigger.getBoundingClientRect();
  viewer.dataset.mode = mode;
  viewer.querySelector('.viewer-context').textContent = project ? 'Project' : 'Photograph';
  viewer.querySelector('.viewer-project-info').hidden = !project;
  viewer.querySelector('.viewer-category').hidden = !project;
  viewer.querySelector('.previous-photo').setAttribute('aria-label', 'Previous ' + item);
  viewer.querySelector('.next-photo').setAttribute('aria-label', 'Next ' + item);
  viewerMedia.setAttribute('aria-label', project ? 'Project image' : 'Photograph');
  showViewerItem(index);
  viewer.showModal();
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches && typeof viewerMedia.animate === 'function') {
    const end = viewerMedia.getBoundingClientRect();
    const dx = origin.left + origin.width / 2 - end.left - end.width / 2;
    const dy = origin.top + origin.height / 2 - end.top - end.height / 2;
    const scale = Math.max(.22, Math.min(1, origin.width / end.width));
    viewerMedia.animate([
      { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + scale + ')', opacity: .4 },
      { transform: 'none', opacity: 1 }
    ], { duration: 340, easing: 'cubic-bezier(.17,.77,.22,1)' });
  }
}
function connectViewer(link, mode, index) {
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    openViewer(mode, index, link);
  });
}
if (supportsViewer) {
  const projectButton = shelfControls.querySelector('.open-project');
  projectButton.hidden = false;
  projectButton.addEventListener('click', () => openViewer('project', selectedCase, projectButton));
  frames.forEach((frame, index) => connectViewer(frame, 'photo', index));
  panels.forEach((panel, index) => {
    const shot = panel.querySelector('.software-shot');
    if (shot) connectViewer(shot, 'project', index);
  });
  viewerZoom.addEventListener('click', () => setZoom(!viewerMedia.classList.contains('is-zoomed')));
  viewer.querySelector('.close-photo').addEventListener('click', () => viewer.close());
  viewer.querySelector('.previous-photo').addEventListener('click', () => showViewerItem(viewerIndex - 1));
  viewer.querySelector('.next-photo').addEventListener('click', () => showViewerItem(viewerIndex + 1));
  viewer.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    if (event.target === viewerMedia && viewerMedia.classList.contains('is-zoomed')) return;
    event.preventDefault();
    showViewerItem(viewerIndex + (event.key === 'ArrowRight' ? 1 : -1));
  });
  viewer.addEventListener('close', () => {
    setZoom(false);
    opener?.focus({ preventScroll: true });
  });
}

// Keep the current section visible in the persistent navigation.
const navLinks = Array.from(document.querySelectorAll('.masthead a[href^="#"]:not(.identity)'));
const navSections = navLinks.map(link => document.querySelector(link.hash));
const masthead = document.querySelector('.masthead');
let navFrame = 0;
function updateNav() {
  navFrame = 0;
  const inset = masthead.offsetHeight + 30;
  const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
  navLinks.forEach((link, index) => {
    const bounds = navSections[index].getBoundingClientRect();
    const current = atBottom ? index === navLinks.length - 1 : bounds.top <= inset && bounds.bottom > inset;
    if (current) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
function scheduleNav() {
  if (!navFrame) navFrame = requestAnimationFrame(updateNav);
}
window.addEventListener('scroll', scheduleNav, { passive: true });
window.addEventListener('resize', scheduleNav);
updateNav();

const copyEmail = document.querySelector('.copy-email');
if (navigator.clipboard?.writeText) {
  const status = document.querySelector('.copy-status');
  let clearStatus;
  copyEmail.hidden = false;
  copyEmail.addEventListener('click', async () => {
    const address = document.querySelector('.contact-details .email').href.slice('mailto:'.length);
    try {
      await navigator.clipboard.writeText(address);
      status.textContent = 'Email copied.';
    } catch {
      status.textContent = 'Select the address to copy it.';
    }
    window.clearTimeout(clearStatus);
    clearStatus = window.setTimeout(() => { status.textContent = ''; }, 3000);
  });
}
