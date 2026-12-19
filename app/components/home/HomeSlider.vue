<script setup lang="ts">
/**
 * The carousel of devices at the top of the home page, as on the current wirenboard.com: the kind
 * of device, its name and a few words on the left, the picture on the right, dots below.
 *
 * The slides are a row that scrolls sideways with snapping: every slide is in the HTML (search
 * engines and screen readers get them all). As on the old site the row is as wide as the window:
 * a slide is as wide as the content column, the next one waits behind the edge of the window and
 * crosses the margins while turning. A swipe (the browser's own scrolling on touch screens
 * and touchpads), dragging with the mouse or the dots turn them. Turns by itself every few seconds,
 * except under the mouse or the keyboard focus, for a while after the visitor turned it, and when
 * the system asks for less motion.
 */
const AUTOPLAY_MS = 6000;
/** A mouse drag longer than this turns the slide; a shorter one springs back. */
const DRAG_TURN_PX = 60;

const { t, locale } = useI18n();
const { resolve } = useSiteLink();

const slides = computed(() => homeSlides(locale.value));
const track = ref<HTMLElement>();
const current = ref(0);
const paused = ref(false);

// the scroll position of a slide: the slides are spaced by the margin of the window, not by its width
const slideLeft = (el: HTMLElement, index: number) => {
  const slide = el.children[index] as HTMLElement | undefined;
  const first = el.children[0] as HTMLElement | undefined;
  return slide && first ? slide.offsetLeft - first.offsetLeft : 0;
};

const goTo = (index: number) => {
  const el = track.value;
  if (!el) return;
  el.scrollTo({ left: slideLeft(el, index), behavior: 'smooth' });
};

// the dot of the slide in view follows a swipe as well
const onScroll = () => {
  const el = track.value;
  const step = el ? slideLeft(el, 1) : 0;
  if (el && step) current.value = Math.round(el.scrollLeft / step);
};

// When the visitor last turned the slides: autoplay waits a full interval after that.
let touchedAt = 0;
const touched = () => {
  touchedAt = Date.now();
};

// Dragging with the mouse; touch and touchpads scroll the row by themselves.
const drag = reactive({ active: false, moved: false, startX: 0, startLeft: 0, from: 0 });

const onPointerDown = (event: PointerEvent) => {
  touched();
  if (event.pointerType !== 'mouse' || event.button !== 0 || !track.value) return;
  Object.assign(drag, { active: true, moved: false, startX: event.clientX, startLeft: track.value.scrollLeft, from: current.value });
};

const onPointerMove = (event: PointerEvent) => {
  const el = track.value;
  if (!drag.active || !el) return;
  const dx = event.clientX - drag.startX;
  if (!drag.moved && Math.abs(dx) > 5) {
    drag.moved = true;
    // only now: a plain click must still reach the link under the mouse
    el.setPointerCapture(event.pointerId);
  }
  if (drag.moved) el.scrollLeft = drag.startLeft - dx;
};

const onPointerUp = (event: PointerEvent) => {
  if (!drag.active) return;
  drag.active = false;
  if (!drag.moved) return;
  touched();
  // a cancelled pointer has no position (clientX 0): back to where the drag started
  const dx = event.type === 'pointercancel' ? 0 : event.clientX - drag.startX;
  const step = Math.abs(dx) < DRAG_TURN_PX ? 0 : dx < 0 ? 1 : -1;
  goTo(Math.min(Math.max(drag.from + step, 0), slides.value.length - 1));
};

// a drag that ends over the link of the slide is not a click on it (and the link itself is not
// dragged: @dragstart.prevent, or the browser would take the pointer away with pointercancel)
const onClickCapture = (event: MouseEvent) => {
  if (drag.moved) {
    event.preventDefault();
    event.stopPropagation();
    drag.moved = false;
  }
};

let timer: ReturnType<typeof setInterval> | undefined;
onMounted(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  timer = setInterval(() => {
    if (!paused.value && !drag.active && document.visibilityState === 'visible' && Date.now() - touchedAt >= AUTOPLAY_MS) {
      goTo((current.value + 1) % slides.value.length);
    }
  }, AUTOPLAY_MS);
});
onBeforeUnmount(() => clearInterval(timer));
</script>

<template>
  <section
    class="homeSlider"
    :aria-label="t('label')"
    aria-roledescription="carousel"
    @mouseenter="paused = true"
    @mouseleave="paused = false"
    @focusin="paused = true"
    @focusout="paused = false"
  >
    <div
      ref="track"
      class="homeSlider-track"
      :class="{ 'homeSlider-track--dragging': drag.moved }"
      @scroll.passive="onScroll"
      @touchstart.passive="touched"
      @wheel.passive="touched"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointercancel="onPointerUp"
      @click.capture="onClickCapture"
      @dragstart.prevent
    >
      <div
        v-for="(slide, index) in slides"
        :key="slide.name"
        class="homeSlider-slide"
        role="group"
        aria-roledescription="slide"
        :aria-label="t('position', { index: index + 1, count: slides.length })"
      >
        <div class="homeSlider-text">
          <p class="homeSlider-kind">{{ slide.kind }}</p>
          <p class="homeSlider-name">
            <NuxtLink :to="resolve(slide.to)" class="homeSlider-link" :tabindex="index === current ? undefined : -1">
              {{ slide.name }}
            </NuxtLink>
          </p>
          <p class="homeSlider-description">{{ slide.text }}</p>
        </div>
        <div class="homeSlider-image">
          <img
            :src="slide.image"
            :alt="slide.name"
            :loading="index ? 'lazy' : 'eager'"
            :fetchpriority="index ? undefined : 'high'"
            decoding="async"
            draggable="false"
          />
        </div>
      </div>
    </div>

    <div class="homeSlider-dots">
      <button
        v-for="(slide, index) in slides"
        :key="slide.name"
        type="button"
        class="homeSlider-dot"
        :class="{ 'homeSlider-dot--active': index === current }"
        :aria-label="t('goTo', { name: slide.name })"
        :aria-current="index === current ? 'true' : undefined"
        @click="touched(); goTo(index)"
      />
    </div>
  </section>
</template>

<style scoped>
.homeSlider {
  position: relative;
  margin-bottom: 72px;
}

/* As wide as the window (the layout clips what the scrollbar takes from 100vw); a slide as wide as the
   content column of <main> in its middle, the next one no closer than the edge of the window. */
.homeSlider-track {
  --slide-width: min(1168px, 100vw - 40px);
  --margin: calc((100vw - var(--slide-width)) / 2);
  display: flex;
  gap: max(200px, var(--margin));
  width: 100vw;
  margin-left: calc(50% - 50vw);
  padding-inline: var(--margin);
  scroll-padding-inline: var(--margin);
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  scrollbar-width: none;
}

.homeSlider-track::-webkit-scrollbar {
  display: none;
}

/* the row follows the mouse without snapping; goTo() lands it on a slide after */
.homeSlider-track--dragging {
  scroll-snap-type: none;
  cursor: grabbing;
  user-select: none;
}

.homeSlider-slide {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
  align-items: center;
  gap: 32px;
  flex: 0 0 var(--slide-width);
  min-height: 600px;
  scroll-snap-align: start;
}

.homeSlider-text p {
  margin: 0;
}

.homeSlider-kind,
.homeSlider-description {
  font-size: 22px;
  line-height: 30px;
  color: #7a7a7a;
}

.homeSlider-kind {
  font-weight: 700;
}

.homeSlider-name {
  margin: 8px 0 24px !important;
  font-size: 70px;
  font-weight: 800;
  line-height: 80px;
  color: #000;
}

/* the whole slide is the link of the name */
.homeSlider-link {
  color: inherit !important;
  text-decoration: none !important;
}

.homeSlider-link::after {
  content: '';
  position: absolute;
  inset: 0;
}

.homeSlider-slide:hover .homeSlider-name {
  color: var(--primary-color);
}

.homeSlider-link:focus-visible {
  outline: none;
}

.homeSlider-slide:has(.homeSlider-link:focus-visible) {
  outline: 2px solid var(--primary-color);
  outline-offset: -2px;
}

.homeSlider-image {
  text-align: center;
}

.homeSlider-image img {
  max-width: 100%;
  max-height: 600px;
  height: auto;
  vertical-align: top;
}

.homeSlider-dots {
  display: flex;
  justify-content: center;
  gap: 4px;
  margin-top: 16px;
}

/* a dot of 10px in a button of 24px, easier to hit */
.homeSlider-dot {
  width: 24px;
  height: 24px;
  padding: 0;
  border: 0;
  background: radial-gradient(circle, #d0d0d0 5px, transparent 5.5px);
  cursor: pointer;
}

.homeSlider-dot--active {
  background: radial-gradient(circle, var(--primary-color) 5px, transparent 5.5px);
}

.homeSlider-dot:focus-visible {
  outline: 2px solid var(--primary-color);
  border-radius: 50%;
}

@media (max-width: 1023px) {
  .homeSlider-slide {
    min-height: 440px;
  }

  .homeSlider-name {
    font-size: 48px;
    line-height: 56px;
  }

  .homeSlider-kind,
  .homeSlider-description {
    font-size: 18px;
    line-height: 26px;
  }
}

/* the picture above the text */
@media (max-width: 767px) {
  .homeSlider {
    margin-bottom: 48px;
  }

  .homeSlider-slide {
    grid-template-columns: minmax(0, 1fr);
    align-content: start;
    gap: 16px;
    min-height: 0;
  }

  .homeSlider-image {
    order: -1;
  }

  .homeSlider-image img {
    max-height: 320px;
  }

  .homeSlider-name {
    font-size: 36px;
    line-height: 44px;
    margin-bottom: 12px !important;
  }

  .homeSlider-kind,
  .homeSlider-description {
    font-size: 16px;
    line-height: 24px;
  }
}
</style>

<i18n>
{
  "ru": {
    "label": "Наши устройства",
    "position": "{index} из {count}",
    "goTo": "Показать {name}"
  },
  "en": {
    "label": "Our devices",
    "position": "{index} of {count}",
    "goTo": "Show {name}"
  }
}
</i18n>
