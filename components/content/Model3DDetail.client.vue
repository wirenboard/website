<script setup lang="ts">
// The detailed view of a product's 3D model: the model with its case in a window over the whole page, where each
// board and the case are shown or hidden, the scale is shown against the screen and set to 1:1 once the screen is
// calibrated with a ruler, and the model is downloaded. Ported from Evgeny Boger's pcb-visualizer viewer.
type Board = { kind: 'board' | 'plate' };
// The main viewer's camera at the press of its button: orbit and target as model-viewer writes them, the field of
// view without the widening of the main box.
type Camera = { orbit: string; target: string; fov: string };

const props = defineProps<{ src: string; boards: Board[]; orientation: string; alt?: string; camera: Camera }>();
const emit = defineEmits<{ close: [] }>();
const { t, locale } = useI18n();

const viewer = ref<any>(null);
// model-viewer keeps its three.js scene behind a symbol: the loaded model, the camera and the render queue are there
const sceneOf = (mv: any) => mv[Object.getOwnPropertySymbols(mv).find((s) => s.description === 'scene')!];
const loaded = ref(false);

// The model has a node per boards entry, wbv-board-<index>, and wbv-case, the case with its stickers and labels.
// They are shown and hidden in place, the file is not loaded again, so the camera stays where it is.
const boardsOn = ref(props.boards.map(() => true));
const caseOn = ref(true);
const nodes = shallowRef<{ boards: any[]; case: any } | null>(null);
// the boards numbered in their order, a plate named as such
const boardLabels = computed(() => {
  let n = 0;
  return props.boards.map((board) => (board.kind === 'plate' ? t('plate') : t('board', { n: ++n })));
});
// a device without a case has no wbv-case, and a file out of step with its json may lack a board's node
watch([boardsOn, caseOn], () => {
  nodes.value!.boards.forEach((node, b) => {
    if (node) node.visible = boardsOn.value[b];
  });
  if (nodes.value!.case) nodes.value!.case.visible = caseOn.value;
  sceneOf(viewer.value).queueRender();
}, { deep: true });

// Scale: pixels per millimetre in the plane of the orbit target, against the screen's. The screen's pixels per inch
// are measured with a ruler once and kept, in device pixels; uncalibrated, it is the 96 per inch browsers assume.
const STORAGE_KEY = 'wb-display-calibration';
const readPpi = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    return Number.isFinite(saved?.ppi) && saved.ppi > 10 ? saved.ppi as number : null;
  } catch {
    return null;
  }
};
const ppi = ref<number | null>(readPpi());
const screenPpi = () => (ppi.value ? ppi.value / window.devicePixelRatio : 96);
const pixelsPerMm = () => {
  const mv = viewer.value;
  const { camera } = sceneOf(mv);
  return mv.getBoundingClientRect().height
    / ((2000 * mv.getCameraOrbit().radius * Math.tan((camera.fov * Math.PI) / 360)) / camera.zoom);
};
const percent = ref(0);
const updateScale = () => {
  percent.value = (pixelsPerMm() / (screenPpi() / 25.4)) * 100;
};
const percentText = computed(() => `${ppi.value ? '' : '≈'}${percent.value.toLocaleString(locale.value, { maximumFractionDigits: 1 })} %`);

// In perspective the scale holds in the target's plane only: at 1:1 the camera turns orthographic for the rest of the
// window's life, so the shown scale is exact all over. model-viewer has no orthographic option: its three.js camera
// keeps its controls and gets an orthographic matrix as high as the perspective view is at the target.
let orthographic = false;
const makeOrthographic = () => {
  const mv = viewer.value;
  const { camera } = sceneOf(mv);
  orthographic = true;
  camera.isPerspectiveCamera = false;
  camera.isOrthographicCamera = true;
  camera.updateProjectionMatrix = function () {
    const halfHeight = Math.max(1e-7, (mv.getCameraOrbit().radius * Math.tan((this.fov * Math.PI) / 360)) / this.zoom);
    const halfWidth = halfHeight * this.aspect;
    this.left = -halfWidth;
    this.right = halfWidth;
    this.top = halfHeight;
    this.bottom = -halfHeight;
    this.projectionMatrix.makeOrthographic(-halfWidth, halfWidth, halfHeight, -halfHeight, this.near, this.far, this.coordinateSystem);
    this.projectionMatrixInverse.copy(this.projectionMatrix).invert();
  };
};
// the orthographic height follows the distance, which model-viewer changes without updating the projection
const reproject = () => {
  const scene = sceneOf(viewer.value);
  scene.camera.updateProjectionMatrix();
  scene.queueRender();
};
// A pan ends with model-viewer moving the turning point onto the model's surface and shortening the distance by as
// much: a perspective view stays as it was, but the orthographic height, the distance's, shrinks. So in the
// orthographic view a gesture that left the field of view alone (a pan, not a zoom) gets its distance back: the
// picture is the same, the scale is kept.
let pressed: { radius: number; fov: number } | null = null;
const onPointerDown = () => {
  pressed = orthographic
    ? { radius: viewer.value.getCameraOrbit().radius, fov: sceneOf(viewer.value).camera.fov }
    : null;
};
const onPointerUp = () => {
  const from = pressed;
  pressed = null;
  if (!from) {
    return;
  }
  requestAnimationFrame(() => {
    const mv = viewer.value;
    const { theta, phi, radius } = mv.getCameraOrbit();
    if (sceneOf(mv).camera.fov === from.fov && radius !== from.radius) {
      mv.cameraOrbit = `${theta}rad ${phi}rad ${from.radius}m`;
      mv.jumpCameraToGoal();
    }
  });
};

const calibration = ref<HTMLDialogElement | null>(null);
const bar = ref<HTMLElement | null>(null);
const mmInput = ref<HTMLInputElement | null>(null);
const actualSize = async () => {
  if (!ppi.value) {
    calibration.value!.showModal();
    return;
  }
  const mv = viewer.value;
  const { camera } = sceneOf(mv);
  const { theta, phi } = mv.getCameraOrbit();
  // the distance at which a millimetre at the target spans the screen's pixels per millimetre
  const radius = (mv.getBoundingClientRect().height * 25.4 * camera.zoom)
    / (screenPpi() * 2000 * Math.tan((camera.fov * Math.PI) / 360));
  if (!orthographic) {
    makeOrthographic();
  }
  mv.cameraOrbit = `${theta}rad ${phi}rad ${radius}m`;
  await mv.updateComplete;
  mv.jumpCameraToGoal();
  reproject();
  updateScale();
};
// called on the form's submit, which the browser sends only with a valid length
const saveCalibration = () => {
  ppi.value = (bar.value!.getBoundingClientRect().width * window.devicePixelRatio * 25.4) / Number(mmInput.value!.value);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ppi: ppi.value }));
  } catch {
    // no storage: the calibration lasts while the window is open
  }
  calibration.value!.close();
  actualSize();
};

const onLoad = () => {
  const { model } = sceneOf(viewer.value);
  nodes.value = {
    boards: props.boards.map((_, b) => model.getObjectByName(`wbv-board-${b}`)),
    case: model.getObjectByName('wbv-case'),
  };
  loaded.value = true;
  updateScale();
};
const onCameraChange = () => {
  if (orthographic) {
    reproject();
  }
  updateScale();
};

// Downloads: the model as <slug>.glb, fetched as a blob, since a browser ignores the download name of a file from
// another origin; its STEP, <slug>.step.zip beside it, when there is one.
const fileName = props.src.split('/').pop()!;
const stepUrl = props.src.replace(/\.glb$/, '.step.zip');
const stepShown = ref(false);
const downloadGlb = async () => {
  const blob = await (await fetch(props.src)).blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
};

// On a phone the panel lies under the model, folded
const panelOpen = ref(false);

const onKeydown = (e: KeyboardEvent) => {
  // Escape in the calibration dialog closes the dialog only
  if (e.key === 'Escape' && !calibration.value?.open) {
    emit('close');
  }
};
let resize: ResizeObserver | null = null;
onMounted(async () => {
  // the page under the window does not scroll away while it is open
  document.documentElement.style.overflow = 'hidden';
  document.addEventListener('keydown', onKeydown);
  resize = new ResizeObserver(() => loaded.value && updateScale());
  resize.observe(viewer.value);
  try {
    stepShown.value = (await fetch(stepUrl, { method: 'HEAD' })).status === 200;
  } catch {
    // not reachable: no link
  }
});
onBeforeUnmount(() => {
  document.documentElement.style.overflow = '';
  document.removeEventListener('keydown', onKeydown);
  resize?.disconnect();
});
</script>

<template>
  <Teleport to="body">
    <div class="mdetail" role="dialog" aria-modal="true" :aria-label="t('title')">
      <!-- Zoom on, unlike the page's viewer; tap off, as there: a click would move the turning point. No interaction
           prompt: it would swing the model away from the angle it opened at. Both distance limits widened for 1:1,
           which puts the camera farther than the default limit on a large screen and nearer on a phone. -->
      <model-viewer
        ref="viewer" class="mdetail-viewer" :src="src" :alt="alt" loading="eager" camera-controls disable-tap
        interaction-prompt="none" touch-action="none" exposure="0.7" :orientation="orientation"
        :camera-orbit="camera.orbit" :camera-target="camera.target" :field-of-view="camera.fov"
        min-camera-orbit="auto auto 5%" max-camera-orbit="auto auto 600%" @load="onLoad"
        @camera-change="onCameraChange" @pointerdown="onPointerDown" @pointerup="onPointerUp"
      />
      <button class="mdetail-close" type="button" :aria-label="t('close')" :title="t('close')" @click="emit('close')">
        ×
      </button>
      <aside class="mdetail-panel">
        <button class="mdetail-toggle" type="button" :aria-expanded="panelOpen" @click="panelOpen = !panelOpen">
          {{ t('settings') }}
          <span :class="['mdetail-arrow', { 'mdetail-arrow--open': panelOpen }]" aria-hidden="true" />
        </button>
        <div v-if="loaded" :class="['mdetail-body', { 'mdetail-body--open': panelOpen }]">
          <fieldset class="mdetail-group">
            <legend>{{ t('boards') }}</legend>
            <label v-for="(label, b) in boardLabels" :key="b" class="mdetail-check">
              <input v-model="boardsOn[b]" type="checkbox">
              <span>{{ label }}</span>
            </label>
          </fieldset>
          <label v-if="nodes!.case" class="mdetail-check">
            <input v-model="caseOn" type="checkbox">
            <span>{{ t('case') }}</span>
          </label>
          <div class="mdetail-group">
            <div class="mdetail-legend">{{ t('scale') }}</div>
            <div class="mdetail-row mdetail-row--stacked">
              <button
                class="mdetail-button mdetail-scale" type="button" :title="t(ppi ? 'actualSize' : 'actualSizeFirst')"
                @click="actualSize"
              >
                <span>1:1</span>
                <span class="mdetail-percent">{{ percentText }}</span>
              </button>
              <button class="mdetail-link" type="button" @click="calibration!.showModal()">
                {{ t('calibrate') }}
              </button>
            </div>
          </div>
          <div class="mdetail-row">
            <button class="mdetail-button" type="button" @click="downloadGlb">{{ t('downloadGlb') }}</button>
            <a v-if="stepShown" class="mdetail-button" :href="stepUrl" download>{{ t('downloadStep') }}</a>
          </div>
        </div>
      </aside>
      <dialog ref="calibration" class="mdetail-calibration">
        <form @submit.prevent="saveCalibration">
          <h3>{{ t('calibrationTitle') }}</h3>
          <p>{{ t('calibrationText') }}</p>
          <div ref="bar" class="mdetail-bar" />
          <label class="mdetail-mm">
            {{ t('length') }}
            <input ref="mmInput" type="number" min="10" max="1000" step="0.1" required>
          </label>
          <div class="mdetail-row">
            <button class="mdetail-button mdetail-button--primary" type="submit">{{ t('save') }}</button>
            <button class="mdetail-button" type="button" @click="calibration!.close()">{{ t('cancel') }}</button>
          </div>
        </form>
      </dialog>
    </div>
  </Teleport>
</template>

<style scoped>
/* Over the whole page and its header: the model on the left, the panel on the right; on a phone the panel under the
   model. */
.mdetail {
  position: fixed;
  inset: 0;
  z-index: 10000;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 300px;
  grid-template-rows: minmax(0, 1fr);
  background: #fff;
  color: var(--text-color);
}

.mdetail-viewer {
  display: block;
  width: 100%;
  height: 100%;
}

.mdetail-close {
  position: absolute;
  top: 12px;
  right: 12px;
  z-index: 1;
  width: 44px;
  height: 44px;
  border: 0;
  border-radius: 50%;
  background: #fff;
  color: #555;
  font-size: 26px;
  line-height: 44px;
  padding: 0;
  cursor: pointer;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.2);
}

.mdetail-panel {
  box-sizing: border-box;
  border-left: 1px solid var(--border-color);
  padding: 72px 24px 24px;
  overflow-y: auto;
}

.mdetail-toggle {
  display: none;
}

.mdetail-body {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.mdetail-group {
  margin: 0;
  padding: 0;
  border: 0;
  min-width: 0;
}

.mdetail-group legend,
.mdetail-legend {
  padding: 0;
  margin-bottom: 8px;
  font-size: 13px;
  font-weight: bold;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--text-secondary-color);
}

.mdetail-check {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 5px 0;
  font-size: 15px;
  line-height: 1.35;
  cursor: pointer;
  overflow-wrap: anywhere;
}

/* appearance back: the wirenboard.com stylesheet around the page takes it off every input */
.mdetail-check input {
  flex: none;
  width: 18px;
  height: 18px;
  margin: 0;
  appearance: auto;
  accent-color: var(--primary-color);
}

.mdetail-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 16px;
}

/* the scale's width changes with every zoom: the link under it stays in place */
.mdetail-row--stacked {
  flex-direction: column;
  align-items: flex-start;
}

.mdetail-button {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  box-sizing: border-box;
  min-height: 40px;
  padding: 8px 14px;
  border: 1px solid var(--border-color);
  border-radius: 6px;
  background: #fff;
  color: var(--heading-color);
  font: inherit;
  font-size: 15px;
  text-decoration: none;
  cursor: pointer;
}

.mdetail-button:hover {
  border-color: var(--border-color-hover);
}

.mdetail-button--primary {
  border-color: var(--primary-color);
  background: var(--primary-color);
  color: #fff;
}

.mdetail-button--primary:hover {
  border-color: var(--primary-color-hover);
  background: var(--primary-color-hover);
}

.mdetail-scale {
  font-weight: bold;
}

.mdetail-percent {
  font-weight: normal;
  color: var(--text-secondary-color);
  font-variant-numeric: tabular-nums;
}

.mdetail-link {
  padding: 0;
  border: 0;
  background: none;
  color: var(--link-color);
  font: inherit;
  font-size: 15px;
  cursor: pointer;
}

/* Ported from the pcb-visualizer: the bar is measured with a ruler between its ends. */
.mdetail-calibration {
  box-sizing: border-box;
  width: 420px;
  max-width: calc(100vw - 32px);
  border: 1px solid var(--border-color);
  border-radius: 12px;
  padding: 24px;
  color: var(--text-color);
}

/* closed, hidden: the wirenboard.com stylesheet around the page shows every dialog as a block */
.mdetail-calibration:not([open]) {
  display: none;
}

.mdetail-calibration::backdrop {
  background: rgba(23, 39, 56, 0.38);
}

.mdetail-calibration h3 {
  margin: 0 0 8px;
  color: var(--heading-color);
}

.mdetail-calibration p {
  margin: 0;
  line-height: 1.5;
}

.mdetail-bar {
  box-sizing: border-box;
  width: 300px;
  height: 15px;
  margin: 24px 0;
  border: solid #213b52;
  border-width: 0 2px 2px;
}

.mdetail-mm {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 20px;
}

.mdetail-mm input {
  width: 105px;
  padding: 7px;
  border: 1px solid var(--border-color);
  border-radius: 5px;
  font: inherit;
}

@media (max-width: 768px) {
  .mdetail {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr) auto;
  }

  .mdetail-panel {
    max-height: 60vh;
    border-left: 0;
    border-top: 1px solid var(--border-color);
    padding: 0 16px;
  }

  .mdetail-toggle {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    min-height: 48px;
    padding: 0;
    border: 0;
    background: none;
    color: var(--heading-color);
    font: inherit;
    font-size: 16px;
    font-weight: bold;
    cursor: pointer;
  }

  .mdetail-arrow {
    width: 8px;
    height: 8px;
    border: solid currentColor;
    border-width: 0 2px 2px 0;
    transform: rotate(-135deg);
    transition: transform 0.2s;
  }

  .mdetail-arrow--open {
    transform: rotate(45deg);
  }

  .mdetail-body {
    display: none;
    gap: 16px;
    padding-bottom: 16px;
  }

  .mdetail-body--open {
    display: flex;
  }
}
</style>

<i18n>
{
  "ru": {
    "title": "Подробный вид",
    "close": "Закрыть",
    "settings": "Настройки",
    "boards": "Платы",
    "board": "Плата {n}",
    "plate": "Пластина",
    "case": "Корпус с наклейками",
    "scale": "Масштаб",
    "actualSize": "Показать в натуральную величину",
    "actualSizeFirst": "Откалибровать экран и показать в натуральную величину",
    "calibrate": "Калибровка экрана",
    "calibrationTitle": "Размер на экране",
    "calibrationText": "Приложите линейку к отрезку и введите его длину в миллиметрах.",
    "length": "Длина, мм",
    "save": "Сохранить и показать 1:1",
    "cancel": "Отмена",
    "downloadGlb": "Скачать GLB",
    "downloadStep": "Скачать STEP"
  },
  "en": {
    "title": "Detailed view",
    "close": "Close",
    "settings": "Settings",
    "boards": "Boards",
    "board": "Board {n}",
    "plate": "Plate",
    "case": "Case with labels",
    "scale": "Scale",
    "actualSize": "Show at actual size",
    "actualSizeFirst": "Calibrate the screen and show at actual size",
    "calibrate": "Calibrate screen",
    "calibrationTitle": "Size on screen",
    "calibrationText": "Hold a ruler to the bar and enter its length in millimetres.",
    "length": "Length, mm",
    "save": "Save and show 1:1",
    "cancel": "Cancel",
    "downloadGlb": "Download GLB",
    "downloadStep": "Download STEP"
  }
}
</i18n>
