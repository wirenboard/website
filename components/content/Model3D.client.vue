<script setup lang="ts">
import SelectButton from '~/components/SelectButton.vue';

withDefaults(defineProps<{ src: string; nocaseSrc?: string; alt?: string; orbit?: string; orientation?: string; }>(), {
  // From above the front, the label readable and the terminals towards the viewer: the default front view shows
  // DIN-rail devices end-on. A device the catalogue photo shows otherwise brings its own (the model's <slug>.json).
  orbit: '120deg 45deg auto',
  orientation: '0deg 0deg 0deg',
});
// ready: the model with its case is loaded, the page may show it in place of its cover
const emit = defineEmits<{ ready: [] }>();
const { t } = useI18n();

const view = ref('case');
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
watch(view, (now) => (now === 'nocase'
  ? follow(nocaseViewer.value, caseViewer.value)
  : follow(caseViewer.value, nocaseViewer.value)));

onMounted(async () => {
  // model-viewer reads this global in every element's constructor; it must be set before the
  // module defines <model-viewer> and upgrades the element below. The decoder is served by
  // nitro.publicAssets in nuxt.config.ts.
  (window as any).ModelViewerElement = { ...((window as any).ModelViewerElement || {}), dracoDecoderLocation: '/_nuxt/draco/' };
  await import('@google/model-viewer');
});
</script>

<template>
  <div class="model3d">
    <!-- Exposure 0.7 matches the catalogue photos: at 1 the white case burns out. Zoom is off so the mouse wheel
         over the header scrolls the page instead of zooming the model. -->
    <model-viewer
      ref="caseViewer" :src="src" :alt="alt" loading="eager" camera-controls disable-zoom
      :camera-orbit="orbit" :orientation="orientation"
      exposure="0.7" touch-action="pan-y" :class="['model3d-viewer', { 'model3d-viewer--hidden': view !== 'case' }]"
      @load="emit('ready'); follow(nocaseViewer, caseViewer)"
    >
      <!-- No progress bar: the model loads unseen under the cover, and the bar would flash on its own later on -->
      <div slot="progress-bar" />
    </model-viewer>
    <!-- The case-less model takes the camera of the larger one, so its limits of distance and field of view are
         raised: by default they follow its own size. Relative, since the camera's near plane is a thousandth of the
         farthest distance allowed. No interaction prompt: hidden, it would keep swinging the model and its angle. -->
    <model-viewer
      v-if="nocaseSrc" ref="nocaseViewer" :src="nocaseSrc" :alt="alt" loading="eager" camera-controls disable-zoom
      :camera-orbit="orbit" :orientation="orientation" max-camera-orbit="auto auto 1000%" max-field-of-view="90deg"
      interaction-prompt="none"
      exposure="0.7" touch-action="pan-y" :class="['model3d-viewer', { 'model3d-viewer--hidden': view !== 'nocase' }]"
      @load="follow(nocaseViewer, caseViewer)"
    >
      <div slot="progress-bar" />
    </model-viewer>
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
}
</style>

<i18n>
{
  "ru": {
    "withCase": "С корпусом",
    "withoutCase": "Без корпуса"
  },
  "en": {
    "withCase": "With case",
    "withoutCase": "Without case"
  }
}
</i18n>
