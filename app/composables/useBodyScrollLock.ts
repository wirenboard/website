// One lock for every drawer: the basket and the calculator hand over to each other, and the
// one closing must not unlock the page under the one opening.
let locks = 0;
let savedPaddingRight = '';

const lock = () => {
  if (locks++) return;
  const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
  savedPaddingRight = document.body.style.paddingRight;
  // <html> needs overflow: hidden too, or the page still scrolls in some browsers
  document.documentElement.style.overflow = 'hidden';
  document.body.style.overflow = 'hidden';
  if (scrollbarWidth > 0) {
    document.body.style.paddingRight = `${scrollbarWidth}px`;
    // fixed elements (the header bar) are not moved by the padding of <body>: they use this
    document.documentElement.style.setProperty('--scroll-lock-gap', `${scrollbarWidth}px`);
  }
};

const unlock = () => {
  if (!locks || --locks) return;
  document.documentElement.style.overflow = '';
  document.body.style.overflow = '';
  document.body.style.paddingRight = savedPaddingRight;
  document.documentElement.style.removeProperty('--scroll-lock-gap');
};

// PrimeVue's own block-scroll waits for transitionend, which this build does not fire
export const useBodyScrollLock = (active: Ref<boolean>) => {
  if (import.meta.server) return;
  let held = false;
  const sync = (value: boolean) => {
    if (value === held) return;
    held = value;
    if (value) lock();
    else unlock();
  };
  watch(active, sync, { immediate: true });
  onScopeDispose(() => sync(false));
};
