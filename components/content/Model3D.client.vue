<script setup lang="ts">
import SelectButton from '~/components/SelectButton.vue';
import type { Vector3 } from 'three';
import type { Occluder } from '~/common/modelOcclusion';

// hotspots: points on the model with a description, each in metres from the middle of the model with its case (its
// bounding box), along the model file's axes (before the orientation turn); normal is the way the point faces, up by
// default; view is the one view the point belongs to — a part under the case is a point of the case-less view, a
// button or terminal on the case one of the view with it — both views when absent
type Kind = 'case' | 'nocase';
type Hotspot = { position: number[]; normal?: number[]; title: string; text?: string; view?: Kind };

const props = withDefaults(defineProps<{
  src: string; nocaseSrc?: string; alt?: string; orbit?: string; orientation?: string; hotspots?: Hotspot[];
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

// The viewer coming into sight takes over the camera of the other one as it is: angle, distance,
// target and field of view, so the device keeps its scale and the angle it was turned to.
const follow = (to: any, from: any) => {
  if (!to?.loaded || !from?.loaded) {
    return;
  }
  to.cameraOrbit = from.getCameraOrbit().toString();
  to.cameraTarget = from.getCameraTarget().toString();
  // getFieldOfView() is the angle already widened for a box narrower than the model's ideal
  // aspect, and the setter widens it again by the receiving model's own factor: that factor is
  // taken out first, or the device shrinks on every switch.
  const half = (from.getFieldOfView() * Math.PI) / 360;
  const widen = Math.max(1, to.getIdealAspect() / (to.clientWidth / to.clientHeight));
  to.fieldOfView = `${(Math.atan(Math.tan(half) / widen) * 360) / Math.PI}deg`;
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
const popupBox = ref<{ d: number; left: number; top: number; closeLeft: number; closeTop: number } | null>(null);
const current = computed(() => (openIndex.value === null ? null : props.hotspots[openIndex.value]));
const popupStyle = computed(() => ({
  '--d': `${popupBox.value!.d}px`,
  width: `${popupBox.value!.d}px`,
  height: `${popupBox.value!.d}px`,
  transform: `translate(${popupBox.value!.left}px, ${popupBox.value!.top}px)`,
}));
const closeStyle = computed(() => ({ left: `${popupBox.value!.closeLeft}px`, top: `${popupBox.value!.closeTop}px` }));

const layoutPopup = () => {
  const hotspot = openIndex.value === null ? null : viewerOf(view.value)?.queryHotspot(`hotspot-${openIndex.value}`);
  if (!hotspot || !root.value) {
    return;
  }
  const w = root.value.clientWidth;
  const h = root.value.clientHeight;
  // fits a phone's box too
  const d = Math.max(0, Math.min(340, w - 16, h - 16));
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
    d, left: Math.round(cx - d / 2), top: Math.round(cy - d / 2), closeLeft: Math.round(ex), closeTop: Math.round(ey),
  };
};
const closePopup = () => {
  openIndex.value = null;
};
const toggleHotspot = (index: number) => {
  // A click on a point is the model taken in hand, yet model-viewer counts only a drag as such: its interaction
  // prompt would keep swinging the model under the open description. Off for good, as a drag would turn it off.
  viewerOf(view.value).interactionPrompt = 'none';
  openIndex.value = openIndex.value === index ? null : index;
  layoutPopup();
};
const onKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Escape') {
    closePopup();
  }
};
// a click on the model closes the description, a drag to turn it does not
let pointerDown: [number, number] | null = null;
const onPointerDown = (e: PointerEvent) => {
  pointerDown = [e.clientX, e.clientY];
};
const onPointerUp = (e: PointerEvent) => {
  if (pointerDown && e.target === e.currentTarget && Math.hypot(e.clientX - pointerDown[0], e.clientY - pointerDown[1]) < 4) {
    closePopup();
  }
  pointerDown = null;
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
      @camera-change="scheduleUpdate('case')" @pointerdown="onPointerDown" @pointerup="onPointerUp"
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
      @camera-change="scheduleUpdate('nocase')" @pointerdown="onPointerDown" @pointerup="onPointerUp"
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
      <h3>{{ current.title }}</h3>
      <p v-if="current.text">{{ current.text }}</p>
    </div>
    <!-- allowEmpty off: a click on the active option must not reset the view, even for a moment. -->
    <div v-if="nocaseSrc" class="model3d-switch">
      <SelectButton v-model="view" :options="options as any" optionLabel="label" optionValue="value" :allowEmpty="false" />
    </div>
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

/* The description: a circle, its size --d set by the component; the text scales with it (22px and 15px at 340px). */
.model3d-popup {
  position: absolute;
  left: 0;
  top: 0;
  z-index: 1;
  box-sizing: border-box;
  border-radius: 50%;
  background: #8e24aa;
  color: #fff;
  padding: calc(var(--d) * 0.206) calc(var(--d) * 0.135) calc(var(--d) * 0.118) calc(var(--d) * 0.153);
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.25);
}

.model3d-popup h3 {
  margin: 0 0 calc(var(--d) * 0.035);
  font-size: calc(var(--d) * 0.065);
  line-height: 1.15;
  text-transform: uppercase;
  letter-spacing: 0.02em;
}

.model3d-popup p {
  margin: 0;
  font-size: calc(var(--d) * 0.044);
  line-height: 1.4;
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
    "close": "Закрыть"
  },
  "en": {
    "withCase": "With case",
    "withoutCase": "Without case",
    "close": "Close"
  }
}
</i18n>
