'use strict';

const inkMix = document.querySelector('#ink-mix');
const portrait = document.querySelector('.portrait');
inkMix.closest('label').hidden = false;
function mixPortrait() {
  const percent = Number(inkMix.value);
  portrait.style.setProperty('--ink-edge', percent + '%');
  inkMix.setAttribute('aria-valuetext', percent + '% ink');
}
inkMix.addEventListener('input', mixPortrait);
mixPortrait();

const caseIndex = document.querySelector('.case-index');
const tabs = Array.from(caseIndex.querySelectorAll('a'));
const panels = tabs.map(tab => document.getElementById(tab.hash.slice(1)));
const shelfControls = document.querySelector('.shelf-controls');
const shelfStatus = shelfControls.querySelector('.shelf-status');
const coverTab = tabs.findIndex(tab => tab.hash === '#case-sanchaarsetu');
let selectedCase = coverTab;
caseIndex.setAttribute('role', 'tablist');
caseIndex.setAttribute('aria-orientation', 'horizontal');
shelfControls.hidden = false;
tabs.forEach((tab, index) => {
  tab.setAttribute('role', 'tab');
  tab.setAttribute('aria-controls', panels[index].id);
  panels[index].setAttribute('role', 'tabpanel');
  panels[index].setAttribute('aria-labelledby', tab.id);
  panels[index].tabIndex = 0;
});

function centreCover() {
  const item = tabs[selectedCase];
  const offset = item.getBoundingClientRect().left - caseIndex.getBoundingClientRect().left;
  caseIndex.scrollLeft += offset - (caseIndex.clientWidth - item.offsetWidth) / 2;
}
function selectCase(index) {
  selectedCase = index;
  shelfStatus.textContent = tabs[index].querySelector('.case-front strong').textContent + ' · ' + (index + 1) + '/' + tabs.length;
  tabs.forEach((tab, position) => {
    const active = position === index;
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
    panels[position].hidden = !active;
    const depth = Math.min(Math.abs(index - position), 3);
    tab.style.setProperty('--rise', depth * 3 + 'px');
    tab.style.setProperty('--recession', 1 - depth * .045);
  });
  centreCover();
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
    openCase(index);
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
selectCase(selectedFromUrl() >= 0 ? selectedFromUrl() : coverTab);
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

// The wire drawing and the two print plates move on separate planes.
const board = document.querySelector('.art-board');
const canTilt = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
board.addEventListener('pointermove', event => {
  if (!canTilt.matches || event.pointerType === 'touch') return;
  const face = portrait.getBoundingClientRect();
  const lx = (event.clientX - face.left) / face.width;
  const ly = (event.clientY - face.top) / face.height;
  portrait.toggleAttribute('data-lens', lx >= 0 && lx <= 1 && ly >= 0 && ly <= 1);
  portrait.style.setProperty('--lens-x', (lx * 100).toFixed(1) + '%');
  portrait.style.setProperty('--lens-y', (ly * 100).toFixed(1) + '%');
  const rect = board.getBoundingClientRect();
  const x = (event.clientX - rect.left) / rect.width - 0.5;
  const y = (event.clientY - rect.top) / rect.height - 0.5;
  board.style.setProperty('--pan-x', (x * 13).toFixed(1) + 'px');
  board.style.setProperty('--pan-y', (y * 8).toFixed(1) + 'px');
});
function restPlate() {
  portrait.removeAttribute('data-lens');
  board.style.removeProperty('--pan-x');
  board.style.removeProperty('--pan-y');
}
board.addEventListener('pointerleave', restPlate);
canTilt.addEventListener('change', restPlate);


// A frame remains a direct link to the original photograph without dialog support.
const viewer = document.querySelector('.photo-dialog');
const frames = Array.from(document.querySelectorAll('.photo-frame'));
if (typeof viewer.showModal === 'function') {
  const viewerImage = viewer.querySelector('.viewer-image');
  const caption = viewer.querySelector('#lightbox-caption');
  const counter = viewer.querySelector('#lightbox-count');
  let frameIndex = 0;
  function showFrame(index) {
    frameIndex = (index + frames.length) % frames.length;
    const frame = frames[frameIndex];
    viewerImage.src = frame.href;
    viewerImage.alt = frame.querySelector('img').alt;
    caption.textContent = frame.querySelector('span').lastChild.textContent;
    counter.textContent = (frameIndex + 1) + ' / ' + frames.length;
  }
  frames.forEach((frame, index) => frame.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    showFrame(index);
    viewer.showModal();
  }));
  viewer.querySelector('.close-photo').addEventListener('click', () => viewer.close());
  viewer.querySelector('.previous-photo').addEventListener('click', () => showFrame(frameIndex - 1));
  viewer.querySelector('.next-photo').addEventListener('click', () => showFrame(frameIndex + 1));
  viewer.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    showFrame(frameIndex + (event.key === 'ArrowRight' ? 1 : -1));
  });
}
