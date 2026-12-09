import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import './styles.css';
import './opening.css';

gsap.registerPlugin(ScrollTrigger);

document.querySelector('#year').textContent = new Date().getFullYear();
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const replayRequested = new URLSearchParams(window.location.search).has('intro');
const opening = document.querySelector('#opening');
const app = document.querySelector('#app');
const gate = document.querySelector('#colour-gate');
const gateForm = document.querySelector('#gate-form');
const gateInput = document.querySelector('#gate-answer');
const gateError = document.querySelector('#gate-error');
const typedQuestion = document.querySelector('#typed-question');
const frame = document.querySelector('#frame');
const counter = document.querySelector('#counter');
const themeToggle = document.querySelector('#theme-toggle');

/* ── Theme: dark only darkens the other light screens; the hero stays cream ── */
const isDark = () => document.documentElement.classList.contains('theme-dark');
const applyTheme = (theme) => {
  const dark = theme === 'dark';
  document.documentElement.classList.toggle('theme-dark', dark);
  themeToggle.textContent = dark ? '☀ Light' : '☾ Dark';
  themeToggle.setAttribute('aria-pressed', String(dark));
  themeToggle.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
};
applyTheme(localStorage.getItem('aashna-theme') === 'dark' ? 'dark' : 'light');
themeToggle.addEventListener('click', () => {
  const next = isDark() ? 'light' : 'dark';
  localStorage.setItem('aashna-theme', next);
  applyTheme(next);
});

/* ── Opening: unlock question → "hi" → smiley wink → straight into the hero ── */
app.inert = true;
document.body.classList.add('opening-active');
const skipOpening = document.querySelector('#skip-opening');
let introTimeline;
let openingDone = false;

const finishOpening = () => {
  if (openingDone) return;
  openingDone = true;
  introTimeline?.kill();
  removeSkipListeners();
  app.inert = false;
  app.removeAttribute('inert');
  window.scrollTo(0, 0);
  initScroll();
  // Keep the page locked through the fade so a trackpad flick that skipped the intro doesn't also skip the hero.
  gsap.to(opening, { autoAlpha: 0, duration: reducedMotion ? 0 : .45, ease: 'power2.out', onComplete: () => {
    opening.hidden = true;
    document.body.classList.remove('opening-active');
  } });
};

// Scrolling, swiping, a scroll key or the skip button all end the smiley early.
const skipKeys = new Set([' ', 'ArrowDown', 'PageDown', 'End', 'Enter', 'Escape']);
const onSkipKey = (event) => { if (skipKeys.has(event.key)) { event.preventDefault(); finishOpening(); } };
const onSkipScroll = () => finishOpening();
const addSkipListeners = () => {
  window.addEventListener('wheel', onSkipScroll, { passive: true });
  window.addEventListener('touchmove', onSkipScroll, { passive: true });
  window.addEventListener('keydown', onSkipKey);
};
const removeSkipListeners = () => {
  window.removeEventListener('wheel', onSkipScroll);
  window.removeEventListener('touchmove', onSkipScroll);
  window.removeEventListener('keydown', onSkipKey);
};
skipOpening.addEventListener('click', finishOpening);

// About 3 seconds: hi → face → one wink → into the site.
introTimeline = gsap.timeline({ paused: true, onComplete: finishOpening });
introTimeline
  .set('.smile-mouth', { strokeDasharray: 65, strokeDashoffset: 65 })
  .fromTo('.opening-hi', { opacity: 0, scale: .7 }, { opacity: 1, scale: 1, duration: .4, ease: 'back.out(1.5)' })
  .to('.hi-h', { x: -5, y: -10, scale: .1, opacity: 0, duration: .5, ease: 'power2.inOut' }, '+=.25')
  .to('.hi-i', { x: 3, y: -10, scale: .1, opacity: 0, duration: .5, ease: 'power2.inOut' }, '<')
  .to('.smile-eye', { opacity: 1, duration: .3, stagger: .05, ease: 'power2.out' }, '<+.22')
  .to('.smile-mouth', { opacity: 1, strokeDashoffset: 0, duration: .45, ease: 'power2.out' }, '<+.06')
  .to('.smile-ring', { opacity: 1, duration: .3 }, '<+.08')
  .addLabel('faceReady')
  .to('.smile-ring', { rotation: 60, duration: 1.6, ease: 'none' }, 'faceReady')
  .to('.smile-eye-right', { opacity: 0, duration: .1 }, 'faceReady+=.45')
  .to('.smile-wink', { opacity: 1, duration: .1 }, '<')
  .to('.smile-wink', { opacity: 0, duration: .1 }, '+=.3')
  .to('.smile-eye-right', { opacity: 1, duration: .1 }, '<')
  .to('.opening-smile', { opacity: 0, scale: 1.25, duration: .3, ease: 'power2.in' }, 'faceReady+=1.3');

const startOpening = () => {
  gateInput.disabled = true;
  gateForm.querySelector('button').disabled = true;
  opening.hidden = false;
  window.scrollTo(0, 0);
  requestAnimationFrame(() => gate.classList.add('is-leaving'));
  window.setTimeout(() => { gate.hidden = true; }, reducedMotion ? 0 : 650);
  window.setTimeout(() => {
    if (reducedMotion && !replayRequested) finishOpening();
    else { addSkipListeners(); introTimeline.play(0); }
  }, reducedMotion ? 0 : 260);
};

// Any answer unlocks the site. It isn't stored, sent anywhere, or used to style the page.
gateForm.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!gateInput.value.trim()) {
    gateError.textContent = 'TYPE AN ANSWER TO CONTINUE';
    gateInput.focus();
    return;
  }
  gateError.textContent = '';
  startOpening();
});

const question = 'What should technology never replace?';
if (reducedMotion) {
  typedQuestion.textContent = question;
  gateForm.hidden = false;
  gateInput.focus();
} else {
  let letter = 0;
  const typeQuestion = window.setInterval(() => {
    typedQuestion.textContent = question.slice(0, ++letter);
    if (letter === question.length) {
      window.clearInterval(typeQuestion);
      window.setTimeout(() => { gateForm.hidden = false; gateInput.focus(); }, 250);
    }
  }, 52);
}

/* ── Scroll story (set up once the opening has settled into the page) ───── */
const blurIn = { opacity: 0, filter: 'blur(14px)', y: 18 };
const blurOut = { opacity: 0, filter: 'blur(14px)', y: -24 };
const screens = [...document.querySelectorAll('main .screen')];
const total = String(screens.length - 1).padStart(2, '0');
const setCounter = (el) => { counter.textContent = `${String(screens.indexOf(el)).padStart(2, '0')} / ${total}`; };
const pinOf = (el) => ScrollTrigger.getAll().find((t) => t.trigger === el && t.pin);

const pin = (selector, length, build) => {
  const tl = gsap.timeline({ scrollTrigger: { trigger: selector, start: 'top top', end: `+=${length}`, pin: true, scrub: .6 } });
  build(tl);
  return tl;
};
const reveal = (targets, trigger) => gsap.from(targets, {
  ...blurIn, duration: .7, stagger: .12, ease: 'power2.out',
  scrollTrigger: { trigger, start: 'top 78%', toggleActions: 'play none none reverse' },
});

function heroAndStory(pinContent) {
  gsap.set('.mono-A', { xPercent: -50, transformOrigin: '73.5% 68.6%' }); // zoom point sits inside the A's thick right stroke

  // Intro: the A swings in, then each headline line rises out of a mask. The photo stays still.
  const intro = gsap.timeline({ paused: true })
    .from('.mono-A', { rotationY: -38, transformPerspective: 1400, opacity: 0, duration: 1.1, ease: 'power3.out' })
    .from('.hero-copy .ln > span', { yPercent: 110, duration: .8, stagger: .16, ease: 'power4.out' }, '-=.45')
    .from('.hero-copy .label', { opacity: 0, y: 8, duration: .5 }, '-=.35');
  intro.delay(.15).play();

  // Exit: headline blurs out, the photo drifts up and blurs away, the A dives in until red fills the screen.
  pin('#top', '170%', (tl) => tl
    .to('.hero-copy', { ...blurOut, duration: .6 })
    .to('.portrait', { yPercent: -14, filter: 'blur(18px)', opacity: 0, duration: .9, ease: 'power2.in' }, '<.15')
    .to('.mono-A', { scale: 30, duration: 1.1, ease: 'power3.in' }, '<.1')
    .to({}, { duration: .2 })
    .call(() => frame.classList.toggle('on-light', tl.scrollTrigger.direction < 0), null, '-=.3'));

  // Triptych slides in, collapses into the wordmark in a selection box, then flips dark.
  pin('#tri', '260%', (tl) => tl
    .from('.p1', { xPercent: -100, duration: .6, ease: 'power3.out' })
    .from('.p2', { yPercent: 100, duration: .6, ease: 'power3.out' }, '<.1')
    .from('.p3', { xPercent: 100, duration: .6, ease: 'power3.out' }, '<.1')
    .from('.panel span', { ...blurIn, stagger: .08, duration: .5 }, '<.2')
    .to({}, { duration: .4 })
    .to('.panel span', { filter: 'blur(16px)', xPercent: 30, opacity: 0, stagger: .05, duration: .4 })
    .to('.light', { opacity: 1, clipPath: 'inset(0 0% 0 0%)', duration: .6, ease: 'power3.inOut' }, '<.1')
    .call(() => frame.classList.toggle('on-light', tl.scrollTrigger.direction > 0 && !isDark()))
    .to('.word', { opacity: 1, duration: .01 })
    .from('.word', { filter: 'blur(20px)', scale: 1.08, duration: .5 })
    .to('.sel', { opacity: 1, duration: .2 })
    .to({}, { duration: .4 })
    .to('.sel', { opacity: 0, duration: .15 })
    .call(() => frame.classList.toggle('on-light', tl.scrollTrigger.direction < 0 && !isDark()))
    .to('.dark', { scaleY: 1, duration: .6, ease: 'power3.inOut' }));

  if (pinContent) {
    pin('#about', '140%', (tl) => tl
      .from('#about h2', { ...blurIn, duration: .5 })
      .from('#about .line', { ...blurIn, stagger: .35, duration: .5 }));
    pin('#experience', '140%', (tl) => tl
      .from('.band', { xPercent: -104, filter: 'blur(24px)', stagger: .3, duration: .6, ease: 'power3.out' }));
  } else {
    reveal('#about h2, #about .line', '#about');
    reveal('.band', '#experience');
  }

  // Wall: rows drift in opposite directions.
  pin('#wall', '160%', (tl) => {
    document.querySelectorAll('.row').forEach((row, i) => tl.fromTo(row, { xPercent: i % 2 ? -30 : 0 }, { xPercent: i % 2 ? 0 : -30, duration: 1, ease: 'none' }, 0));
  });

  // Featured work: the card rises, captions build either side.
  ['#work', '#work2'].forEach((id) => {
    gsap.from(`${id} .card`, { yPercent: 40, opacity: 0, filter: 'blur(12px)', ease: 'none', scrollTrigger: { trigger: id, start: 'top 85%', end: 'top top', scrub: .6 } });
    pin(id, '120%', (tl) => tl
      .from(`${id} .cap.l`, { ...blurIn, duration: .4 })
      .from(`${id} .cap.r`, { ...blurIn, duration: .4 }, '+=.15')
      .from(`${id} .work-title`, { ...blurIn, duration: .4 }));
  });

  // Project index is taller than a screen on small displays, so it never pins.
  document.querySelectorAll('.proj').forEach((row) => gsap.from(row, {
    ...blurIn, duration: .6, ease: 'power2.out',
    scrollTrigger: { trigger: row, start: 'top 92%', toggleActions: 'play none none reverse' },
  }));

  if (pinContent) {
    pin('#beyond', '120%', (tl) => tl
      .from('.beyond-head', { ...blurIn, duration: .5 })
      .from('.b-col', { ...blurIn, stagger: .25, duration: .5 }));
  } else {
    reveal('.beyond-head, .b-col', '#beyond');
  }

  // Statement on red, then black with a red line wipe, then the name rises out of a mask.
  pin('#contact', '200%', (tl) => tl
    .from('.statement p', { ...blurIn, duration: .5 })
    .to({}, { duration: .4 })
    .to('.statement p', { filter: 'blur(16px)', y: 30, opacity: 0, duration: .4 })
    .to('.statement', { autoAlpha: 0, duration: .25 })
    .to('.redline', { scaleX: 1, duration: .5, ease: 'power3.inOut' })
    .from('.final .big', { yPercent: 105, duration: .7, ease: 'power3.out' }, '-=.15')
    .from('.final > :not(.mask)', { opacity: 0, duration: .3 }));
}

let scrollReady = false;
function initScroll() {
  if (scrollReady) return;
  scrollReady = true;

  frame.classList.add('on-light');

  const mm = gsap.matchMedia();
  // `any` always matches so the callback also runs on narrow screens (matchMedia only fires when a condition is true).
  mm.add({ any: 'all', wide: '(min-width: 761px)', reduce: '(prefers-reduced-motion: reduce)' }, (context) => {
    const { wide, reduce } = context.conditions;
    if (reduce) {
      // Everything sits in its final, readable state. The frame flips colour over the cream hero only.
      ScrollTrigger.create({ trigger: '#top', start: 'top 40px', end: 'bottom 40px', onToggle: (self) => frame.classList.toggle('on-light', self.isActive) });
    } else {
      heroAndStory(wide);
    }
    // Screen counter, measured on each pin's spacer so pinned screens count for their whole duration.
    screens.forEach((el) => {
      const zone = el.parentElement.classList.contains('pin-spacer') ? el.parentElement : el;
      ScrollTrigger.create({ trigger: zone, start: 'top center', end: 'bottom center', onToggle: (self) => self.isActive && setCounter(el) });
    });
  });

  document.fonts?.ready.then(() => ScrollTrigger.refresh());
}

/* ── In-page links land where each screen is fully revealed ──────────────── */
document.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener('click', (event) => {
    const target = document.querySelector(link.getAttribute('href'));
    if (!target) return;
    event.preventDefault();
    const st = pinOf(target);
    const y = st ? (target.id === 'top' ? st.start : st.end) : target.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: y, behavior: 'auto' });
    target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
    history.replaceState(null, '', link.getAttribute('href'));
  });
});
