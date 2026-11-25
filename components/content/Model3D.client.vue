<script setup lang="ts">
import SelectButton from '~/components/SelectButton.vue';
import Model3DDetail from '~/components/content/Model3DDetail.client.vue';
import type { Vector3 } from 'three';
import type { Occluder } from '~/common/modelOcclusion';

// hotspots: points on the model with a description, each in metres from the middle of the model with its case (its
// bounding box), along the model file's axes (before the orientation turn); normal is the way the point faces, up by
// default; view is the one view the point belongs to — a part under the case is a point of the case-less view, a
// button or terminal on the case one of the view with it — both views when absent
type Kind = 'case' | 'nocase';
type Hotspot = { position: number[]; normal?: number[]; title: string; text?: string; view?: Kind };
// boards: the model's boards and heat-spreading plate, shown one by one in the detailed view, in the order of its
// wbv-board-<i> nodes; a page without them has no detailed view
type Board = { kind: 'board' | 'plate' };

const props = withDefaults(defineProps<{
  src: string; nocaseSrc?: string; alt?: string; orbit?: string; orientation?: string; hotspots?: Hotspot[];
  boards?: Board[];
}>(), {
  // From above the front, the label readable and the terminals towards the viewer: the default front view shows
  // DIN-rail devices end-on. A device the catalogue photo shows otherwise brings its own (the model's <slug>.json).
  orbit: '120deg 45deg auto',
  orientation: '0deg 0deg 0deg',
  hotspots: () => [],
});
// ready: the model with its case is loaded, the page may show it in place of its cover
const emit = defineEmits<{ ready: [] }>();
const { t } = useI18n();

const view = ref<Kind>('case');
const options = computed(() => [
  { label: t('withCase'), value: 'case' },
  { label: t('withoutCase'), value: 'nocase' },
]);
// A case-less model is a separate file: compression merges all parts into one mesh, so the case
// cannot be hidden inside the main one. Both files are loaded at once in two viewers stacked on
// each other, and the switch only shows one of them: a viewer given another src parses it again,
// with its progress bar, and frames its camera to the new model's size.
const caseViewer = ref<any>(null);
const nocaseViewer = ref<any>(null);

// getFieldOfView() is the angle already widened for a box narrower than the model's ideal aspect, and the setter
// widens it again by the receiving model's own factor: the factor of `by`, its model in its box, is taken out.
const unwidenedFov = (from: any, by: any) => {
  const half = (from.getFieldOfView() * Math.PI) / 360;
  const widen = Math.max(1, by.getIdealAspect() / (by.clientWidth / by.clientHeight));
  return `${(Math.atan(Math.tan(half) / widen) * 360) / Math.PI}deg`;
};

// The viewer coming into sight takes over the camera of the other one as it is: angle, distance,
// target and field of view, so the device keeps its scale and the angle it was turned to.
const follow = (to: any, from: any) => {
  if (!to?.loaded || !from?.loaded) {
    return;
  }
  to.cameraOrbit = from.getCameraOrbit().toString();
  to.cameraTarget = from.getCameraTarget().toString();
  // the receiver's factor, or the device shrinks on every switch
  to.fieldOfView = unwidenedFov(from, to);
  // its interaction prompt, swinging the hidden model all along, would carry on swinging it now
  to.interactionPrompt = 'none';
  to.jumpCameraToGoal();
};
watch(view, (now) => {
  if (now === 'nocase') {
    follow(nocaseViewer.value, caseViewer.value);
  } else {
    follow(caseViewer.value, nocaseViewer.value);
  }
  closePopup();
  scheduleUpdate(now);
});

// The detailed view opens with the camera of the viewer in sight: its angle, distance and target, and its field of
// view without this box's widening, which the window's viewer widens for its own box.
const detailCamera = ref<{ orbit: string; target: string; fov: string } | null>(null);
const openDetail = () => {
  const from = viewerOf(view.value);
  // its swinging prompt would keep redrawing this viewer under the window
  from.interactionPrompt = 'none';
  detailCamera.value = {
    orbit: from.getCameraOrbit().toString(), target: from.getCameraTarget().toString(), fov: unwidenedFov(from, from),
  };
};

// Points: a dot on each, shown while the camera sees it. What hides a point is the model itself, so each viewer
// gets an occluder (a BVH of its own file's triangles) once it has loaded; until then its dots stay hidden. The
// module with its libraries is loaded only for a page that has points.
const root = ref<HTMLElement | null>(null);
const occlusion = shallowRef<typeof import('~/common/modelOcclusion') | null>(null);
// the middle of the model with its case, which both viewers' points are given from
const centre = shallowRef<Vector3 | null>(null);
const points = computed(() => (occlusion.value && centre.value
  ? occlusion.value.placeHotspots(props.hotspots, props.orientation, centre.value)
  : []));
const shown = reactive<Record<Kind, boolean[]>>({ case: [], nocase: [] });
const occluders: Partial<Record<Kind, Occluder>> = {};
const pending: Partial<Record<Kind, boolean>> = {};
const viewerOf = (kind: Kind) => (kind === 'case' ? caseViewer.value : nocaseViewer.value);
const onView = (kind: Kind, i: number) => !props.hotspots[i].view || props.hotspots[i].view === kind;
// model-viewer wants a hotspot's position as plain "x y z" in metres
const at = (p: { x: number; y: number; z: number }) => `${p.x.toFixed(6)} ${p.y.toFixed(6)} ${p.z.toFixed(6)}`;

const update = (kind: Kind) => {
  const occluder = occluders[kind];
  const viewer = viewerOf(kind);
  if (!occlusion.value || !occluder || !viewer?.loaded) {
    return;
  }
  const camera = occlusion.value.cameraPosition(viewer);
  shown[kind] = points.value.map((p, i) => onView(kind, i) && occluder.visible(p.position, p.normal, camera));
  if (kind === view.value) {
    layoutPopup();
  }
};
// the camera moves several times between two frames: one pass per frame is enough
const scheduleUpdate = (kind: Kind) => {
  if (pending[kind]) {
    return;
  }
  pending[kind] = true;
  requestAnimationFrame(() => {
    pending[kind] = false;
    update(kind);
  });
};

const whenLoaded = (viewer: any) => new Promise<void>((resolve) => {
  if (viewer.loaded) {
    resolve();
  } else {
    viewer.addEventListener('load', () => resolve(), { once: true });
  }
});
// One after the other: two decodes at once would slow each other down.
const buildOccluders = async () => {
  occlusion.value = await import('~/common/modelOcclusion');
  const orders: [Kind, string][] = [['case', props.src], ['nocase', props.nocaseSrc || '']];
  for (const [kind, url] of orders) {
    const viewer = viewerOf(kind);
    if (!viewer || !url) {
      continue;
    }
    await whenLoaded(viewer);
    occluders[kind] = await occlusion.value.loadOccluder(url, props.orientation);
    if (kind === 'case') {
      centre.value = occluders.case!.centre;
    }
    update(kind);
  }
};

// The description: one circle for both viewers, showing the point of the one in sight. It opens from the dot
// towards the middle of the box, with its close button on the dot.
const openIndex = ref<number | null>(null);
const popupBox = ref<{
  d: number; k: number; width: number; left: number; top: number; closeLeft: number; closeTop: number;
} | null>(null);
const current = computed(() => (openIndex.value === null ? null : props.hotspots[openIndex.value]));
const popupStyle = computed(() => ({
  '--k': popupBox.value!.k,
  width: `${popupBox.value!.d}px`,
  height: `${popupBox.value!.d}px`,
  transform: `translate(${popupBox.value!.left}px, ${popupBox.value!.top}px)`,
}));
const closeStyle = computed(() => ({ left: `${popupBox.value!.closeLeft}px`, top: `${popupBox.value!.closeTop}px` }));

// The circle fits its text: the text is laid out unseen at each width tried, and the block with the shortest
// diagonal wins, as that diagonal plus a margin on each side is the circle's diameter. Done once on opening.
const measure = ref<HTMLElement | null>(null);
const TEXT_MARGIN = 28;
let fitted = { d: 0, width: 0 };
const fitText = () => {
  const el = measure.value!;
  let best = { diagonal: Infinity, width: 0 };
  for (let width = 120; width <= 280; width += 10) {
    el.style.width = `${width}px`;
    // a word wider than the line sticks out sideways, past the block the diagonal is taken of; the widest is the
    // fallback
    if (el.scrollWidth > width && width < 280) {
      continue;
    }
    const diagonal = Math.hypot(width, el.offsetHeight);
    if (diagonal < best.diagonal) {
      best = { diagonal, width };
    }
  }
  fitted = { d: best.diagonal + 2 * TEXT_MARGIN, width: best.width };
};

const layoutPopup = () => {
  const hotspot = openIndex.value === null ? null : viewerOf(view.value)?.queryHotspot(`hotspot-${openIndex.value}`);
  if (!hotspot || !root.value || !fitted.d) {
    return;
  }
  const w = root.value.clientWidth;
  const h = root.value.clientHeight;
  // a box too small for the circle, a phone's, shrinks it with its text and margins
  const k = Math.min(1, Math.max(0, Math.min(340, w - 16, h - 16)) / fitted.d);
  const d = fitted.d * k;
  const ax = hotspot.canvasPosition.x;
  const ay = hotspot.canvasPosition.y;
  let dx = w / 2 - ax;
  let dy = h / 2 - ay;
  const toCentre = Math.hypot(dx, dy) || 1;
  dx /= toCentre;
  dy /= toCentre;
  const cx = Math.min(Math.max(ax + (dx * d) / 2, d / 2 + 8), w - d / 2 - 8);
  const cy = Math.min(Math.max(ay + (dy * d) / 2, d / 2 + 8), h - d / 2 - 8);
  // the close button where the circle's edge faces the dot
  let ex = ax - cx;
  let ey = ay - cy;
  const toDot = Math.hypot(ex, ey) || 1;
  ex = (ex / toDot) * (d / 2) + d / 2 - 22;
  ey = (ey / toDot) * (d / 2) + d / 2 - 22;
  popupBox.value = {
    d, k, width: fitted.width * k,
    left: Math.round(cx - d / 2), top: Math.round(cy - d / 2), closeLeft: Math.round(ex), closeTop: Math.round(ey),
  };
};
const closePopup = () => {
  openIndex.value = null;
};
const toggleHotspot = async (index: number) => {
  // A click on a point is the model taken in hand, yet model-viewer counts only a drag as such: its interaction
  // prompt would keep swinging the model under the open description. Off for good, as a drag would turn it off.
  viewerOf(view.value).interactionPrompt = 'none';
  openIndex.value = openIndex.value === index ? null : index;
  if (openIndex.value !== null) {
    // the unseen copy of the text shows the new point's once the DOM is updated
    await nextTick();
    fitText();
  }
  layoutPopup();
};
const onKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Escape') {
    closePopup();
  }
};
// A press on the model, to click it or to turn it, closes the description. A press on a point is the point's own:
// its button, not the viewer, is the event's target.
const onPointerDown = (e: PointerEvent) => {
  if (e.target === e.currentTarget) {
    closePopup();
  }
};

onMounted(async () => {
  // model-viewer reads this global in every element's constructor; it must be set before the
  // module defines <model-viewer> and upgrades the element below. The decoder is served by
  // nitro.publicAssets in nuxt.config.ts.
  (window as any).ModelViewerElement = { ...((window as any).ModelViewerElement || {}), dracoDecoderLocation: '/_nuxt/draco/' };
  await import('@google/model-viewer');
  if (props.hotspots.length) {
    await buildOccluders();
  }
});
onMounted(() => document.addEventListener('keydown', onKeydown));
onBeforeUnmount(() => document.removeEventListener('keydown', onKeydown));
</script>

<template>
  <div ref="root" class="model3d">
    <!-- Exposure 0.7 matches the catalogue photos: at 1 the white case burns out. Zoom is off so the mouse wheel
         over the header scrolls the page instead of zooming the model. Tap is off: model-viewer moves the turning
         point to a clicked part and zooms all the way out on a click beside the model, and a click is what closes a
         point's description; the case-less viewer, allowed ten times farther, shrank the device to a dot. -->
    <model-viewer
      ref="caseViewer" :src="src" :alt="alt" loading="eager" camera-controls disable-zoom disable-tap
      :camera-orbit="orbit" :orientation="orientation"
      exposure="0.7" touch-action="pan-y" :class="['model3d-viewer', { 'model3d-viewer--hidden': view !== 'case' }]"
      @load="emit('ready'); follow(nocaseViewer, caseViewer)"
      @camera-change="scheduleUpdate('case')" @pointerdown="onPointerDown"
    >
      <!-- No progress bar: the model loads unseen under the cover, and the bar would flash on its own later on -->
      <div slot="progress-bar" />
      <template v-for="(point, i) in points" :key="i">
        <button
          v-if="onView('case', i)" :slot="`hotspot-${i}`" type="button"
          :class="['model3d-dot', { 'model3d-dot--on': shown.case[i] }]" :data-position="at(point.position)"
          :title="hotspots[i].title" :aria-label="hotspots[i].title" @click.stop="toggleHotspot(i)"
        />
      </template>
    </model-viewer>
    <!-- The case-less model takes the camera of the larger one, so its limits of distance and field of view are
         raised: by default they follow its own size. Relative, since the camera's near plane is a thousandth of the
         farthest distance allowed. No interaction prompt: hidden, it would keep swinging the model and its angle. -->
    <model-viewer
      v-if="nocaseSrc" ref="nocaseViewer" :src="nocaseSrc" :alt="alt" loading="eager" camera-controls disable-zoom
      disable-tap :camera-orbit="orbit" :orientation="orientation" max-camera-orbit="auto auto 1000%" max-field-of-view="90deg"
      interaction-prompt="none"
      exposure="0.7" touch-action="pan-y" :class="['model3d-viewer', { 'model3d-viewer--hidden': view !== 'nocase' }]"
      @load="follow(nocaseViewer, caseViewer)"
      @camera-change="scheduleUpdate('nocase')" @pointerdown="onPointerDown"
    >
      <div slot="progress-bar" />
      <template v-for="(point, i) in points" :key="i">
        <button
          v-if="onView('nocase', i)" :slot="`hotspot-${i}`" type="button"
          :class="['model3d-dot', { 'model3d-dot--on': shown.nocase[i] }]" :data-position="at(point.position)"
          :title="hotspots[i].title" :aria-label="hotspots[i].title" @click.stop="toggleHotspot(i)"
        />
      </template>
    </model-viewer>
    <div v-if="current && popupBox" class="model3d-popup" :style="popupStyle">
      <button class="model3d-popup-close" type="button" :aria-label="t('close')" :style="closeStyle" @click.stop="closePopup">
        ×
      </button>
      <div class="model3d-popup-text" :style="{ width: `${popupBox.width}px` }">
        <h3>{{ current.title }}</h3>
        <p v-if="current.text">{{ current.text }}</p>
      </div>
    </div>
    <!-- The open point's text laid out unseen at full size, to fit the circle to it -->
    <div v-if="current" ref="measure" class="model3d-popup-text model3d-popup-measure" aria-hidden="true">
      <h3>{{ current.title }}</h3>
      <p v-if="current.text">{{ current.text }}</p>
    </div>
    <!-- allowEmpty off: a click on the active option must not reset the view, even for a moment. -->
    <div v-if="nocaseSrc" class="model3d-switch">
      <SelectButton v-model="view" :options="options as any" optionLabel="label" optionValue="value" :allowEmpty="false" />
    </div>
    <button v-if="boards?.length" class="model3d-detail" type="button" @click="openDetail">{{ t('detailed') }}</button>
    <Model3DDetail
      v-if="detailCamera" :src="src" :boards="boards!" :orientation="orientation" :alt="alt" :camera="detailCamera"
      @close="detailCamera = null"
    />
  </div>
</template>

<style scoped>
/* The box is the page's (the root is positioned and sized there): the viewers fill it, the switch lies over
   its bottom edge. */
.model3d-viewer {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
}

/* Hidden, not removed: it stays loaded and laid out, ready to be shown at once. */
.model3d-viewer--hidden {
  visibility: hidden;
}

.model3d-switch {
  position: absolute;
  bottom: 12px;
  left: 50%;
  transform: translateX(-50%);
  /* above the popup, which may reach the bottom edge */
  z-index: 2;
}

/* The detailed view's button, in the box's top right corner, above the popup like the switch */
.model3d-detail {
  position: absolute;
  top: 12px;
  right: 12px;
  z-index: 2;
  min-height: 33px;
  padding: 7px 14px;
  border: 0;
  border-radius: 6px;
  background: var(--gray-color);
  color: var(--text-color);
  font-family: 'Plumb', sans-serif;
  font-size: 16px;
  line-height: 1.2;
  cursor: pointer;
}

.model3d-detail:hover {
  color: #0f172a;
}

/* The dot on a point: purple, pulsing; out of sight it is invisible and lets the clicks through. */
.model3d-dot {
  width: 18px;
  height: 18px;
  padding: 0;
  border: 2px solid #fff;
  border-radius: 50%;
  background: #8e24aa;
  cursor: pointer;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.2s;
  box-shadow: 0 0 0 0 rgba(142, 36, 170, 0.5);
  animation: model3d-pulse 2s infinite;
}

.model3d-dot--on {
  opacity: 1;
  pointer-events: auto;
}

.model3d-dot--on:hover {
  transform: scale(1.2);
}

@keyframes model3d-pulse {
  0% { box-shadow: 0 0 0 0 rgba(142, 36, 170, 0.55); }
  70% { box-shadow: 0 0 0 12px rgba(142, 36, 170, 0); }
  100% { box-shadow: 0 0 0 0 rgba(142, 36, 170, 0); }
}

/* The description: a circle sized by the component to its text, which sits in the middle; --k shrinks the text with
   the circle in a box too small for it. */
.model3d-popup {
  position: absolute;
  left: 0;
  top: 0;
  z-index: 1;
  box-sizing: border-box;
  border-radius: 50%;
  background: #8e24aa;
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.25);
}

.model3d-popup-text {
  flex: none;
}

.model3d-popup-text h3 {
  margin: 0 0 calc(12px * var(--k, 1));
  font-size: calc(22px * var(--k, 1));
  line-height: 1.15;
  text-transform: uppercase;
  letter-spacing: 0.02em;
}

/* a point without text: the title alone, in the middle */
.model3d-popup-text h3:last-child {
  margin-bottom: 0;
}

.model3d-popup-text p {
  margin: 0;
  font-size: calc(15px * var(--k, 1));
  line-height: 1.4;
}

/* the open point's text at full size, unseen, measured to fit the circle */
.model3d-popup-measure {
  position: absolute;
  left: 0;
  top: 0;
  visibility: hidden;
  pointer-events: none;
}

.model3d-popup-close {
  position: absolute;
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
</style>

<i18n>
{
  "ru": {
    "withCase": "С корпусом",
    "withoutCase": "Без корпуса",
    "close": "Закрыть",
    "detailed": "Подробный вид"
  },
  "en": {
    "withCase": "With case",
    "withoutCase": "Without case",
    "close": "Close",
    "detailed": "Detailed view"
  }
}
</i18n>
