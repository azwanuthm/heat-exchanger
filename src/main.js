import { Hex3DViewer } from './viewer3d.js';
import { MODEL_INFO } from './partsData.js';

const els = {
  btnRevealPenguin: document.getElementById('btnRevealPenguin'),
  penguinRevealBox: document.getElementById('penguinRevealBox'),
  penguinHint: document.getElementById('penguinHint'),
  flowDirControl: document.getElementById('flowDirControl'),
  sliderCutaway: document.getElementById('sliderCutaway'),
  sliderExplode: document.getElementById('sliderExplode'),
  valCutaway: document.getElementById('valCutaway'),
  valExplode: document.getElementById('valExplode'),
  btnPause3D: document.getElementById('btnPause3D'),
  toggleParticles: document.getElementById('toggleParticles'),
  viewportTitle: document.getElementById('viewportTitle'),
  partList: document.getElementById('partList'),
  partTitle: document.getElementById('partTitle'),
  partTag: document.getElementById('partTag'),
  partDesc: document.getElementById('partDesc'),
  partWhy: document.getElementById('partWhy')
};

let currentModel = 'shell_tube';
let currentFlow = 'counter';
let currentPart = null;

const viewer = new Hex3DViewer(document.getElementById('canvasHost'), (partId) => {
  selectPart(partId, false);
});

// 1. Interaksi Ice-Breaker Penguin
els.btnRevealPenguin.addEventListener('click', () => {
  const isHidden = els.penguinRevealBox.classList.toggle('hidden');
  els.btnRevealPenguin.textContent = isHidden ? '🔍 Dedahkan Rahsia Salur Darah Penguin' : '✓ Tutup Penjelasan Penguin';
  els.penguinHint.classList.toggle('hidden', !isHidden);
});

// 2. Pilih Model 3D
function loadModel(type) {
  currentModel = type;
  const info = MODEL_INFO[type];
  els.viewportTitle.textContent = info.title;
  els.flowDirControl.classList.toggle('hidden', type !== 'double_pipe');

  document.querySelectorAll('.model-btn').forEach(btn => {
    const active = btn.dataset.model === type;
    btn.className = active
      ? 'model-btn w-full text-left p-2.5 rounded-lg border border-blue-500 bg-blue-50 text-blue-900 shadow-xs transition'
      : 'model-btn w-full text-left p-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 transition';
  });

  viewer.buildModel(type);
  renderPartChips();
  selectPart(info.defaultPart, true);
  syncFlowButtons();
}

function renderPartChips() {
  const parts = MODEL_INFO[currentModel].parts;
  els.partList.innerHTML = Object.entries(parts).map(([id, p]) => `
    <button data-part="${id}" class="part-chip px-2.5 py-1.5 text-xs font-semibold rounded-lg border transition">
      ${p.name.split('(')[0].trim()}
    </button>
  `).join('');

  els.partList.querySelectorAll('.part-chip').forEach(btn => {
    btn.addEventListener('click', () => selectPart(btn.dataset.part, true));
  });
}

function selectPart(partId, highlightIn3D = true) {
  const parts = MODEL_INFO[currentModel].parts;
  if (!parts[partId]) return;
  currentPart = partId;
  const p = parts[partId];

  els.partTitle.textContent = p.name;
  els.partTag.textContent = p.tag;
  els.partDesc.textContent = p.desc;
  els.partWhy.textContent = p.why;

  els.partList.querySelectorAll('.part-chip').forEach(btn => {
    const active = btn.dataset.part === partId;
    btn.className = active
      ? 'part-chip px-2.5 py-1.5 text-xs font-bold rounded-lg border border-blue-600 bg-blue-600 text-white shadow-xs transition'
      : 'part-chip px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-slate-50 text-slate-700 hover:bg-blue-50 transition';
  });

  if (highlightIn3D) viewer.highlightPart(partId);
}

function syncFlowButtons() {
  document.querySelectorAll('.flow-btn').forEach(btn => {
    const active = btn.dataset.flow === currentFlow;
    btn.className = active
      ? 'flow-btn py-1.5 text-xs font-bold rounded-md border border-indigo-600 bg-indigo-600 text-white transition'
      : 'flow-btn py-1.5 text-xs font-semibold rounded-md border border-indigo-200 bg-white text-indigo-700 hover:bg-indigo-50 transition';
  });
}

// 3. Pendengar Acara
document.querySelectorAll('.model-btn').forEach(btn => {
  btn.addEventListener('click', () => loadModel(btn.dataset.model));
});

document.querySelectorAll('.jump-3d-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    loadModel(btn.dataset.jump);
    document.getElementById('explorer3d').scrollIntoView({ behavior: 'smooth' });
  });
});

document.querySelectorAll('.flow-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    currentFlow = btn.dataset.flow;
    viewer.flowMode = currentFlow;
    syncFlowButtons();
  });
});

els.sliderCutaway.addEventListener('input', () => {
  const v = Number(els.sliderCutaway.value);
  els.valCutaway.textContent = `${v}%`;
  viewer.applyCutaway(v / 100);
});

els.sliderExplode.addEventListener('input', () => {
  const v = Number(els.sliderExplode.value);
  els.valExplode.textContent = `${v}%`;
  viewer.applyExplode(v / 100);
});

els.btnPause3D.addEventListener('click', () => {
  viewer.isPaused = !viewer.isPaused;
  els.btnPause3D.textContent = viewer.isPaused ? '▶ Main Aliran' : '⏸ Jeda Aliran';
  els.btnPause3D.className = viewer.isPaused
    ? 'flex-1 text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-300 px-2.5 py-1.5 rounded-lg hover:bg-emerald-200 transition'
    : 'flex-1 text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-300 px-2.5 py-1.5 rounded-lg hover:bg-amber-200 transition';
});

els.toggleParticles.addEventListener('input', () => {
  viewer.showParticles = els.toggleParticles.checked;
});

document.querySelectorAll('.cam-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    viewer.setCameraPreset(btn.dataset.cam);
    document.querySelectorAll('.cam-btn').forEach(b => {
      b.className = b === btn
        ? 'cam-btn px-2 py-0.5 text-[11px] font-bold rounded bg-white text-blue-700 shadow-xs'
        : 'cam-btn px-2 py-0.5 text-[11px] font-semibold rounded text-slate-600 hover:bg-white';
    });
  });
});

document.getElementById('btnFullscreen').addEventListener('click', () => {
  window.open(window.location.href, '_blank');
});

// Mulakan dengan Shell-and-Tube
loadModel('shell_tube');
