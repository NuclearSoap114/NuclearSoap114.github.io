/* Welcome screen, sound preference and replay lifecycle for the blog. */
(() => {
  if (window.blogEntrance) return;
  const base = new URL('.', document.currentScript.src);
  const mode = new URLSearchParams(location.search).get('swarm');
  const gate = document.getElementById('blog-welcome');
  const enter = document.getElementById('welcome-enter');
  const film = document.getElementById('welcome-film');
  const mute = document.getElementById('welcome-muted');
  const hint = document.getElementById('welcome-sound-hint');
  const replay = document.getElementById('blog-replay');
  const status = document.getElementById('welcome-status');
  let phase = 'welcome', entered = false, muted = false, navigating = false, serial = 0;
  let preparation, preparedAudio, activeApp, bound = false;
  const inertBefore = new Map();
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
  function load(path, signal) {
    return new Promise((resolve, reject) => {
      const tag = document.createElement('script');
      tag.src = new URL(path, base).href;
      const detach = () => signal?.removeEventListener('abort', cancel);
      const cancel = () => {
        tag.remove();
        reject(new DOMException('Animation skipped', 'AbortError'));
      };
      signal?.addEventListener('abort', cancel, {once:true});
      tag.onload = () => { detach(); resolve(); };
      tag.onerror = () => { detach(); tag.remove(); reject(new Error('Animation could not load')); };
      document.body.append(tag);
    });
  }
  function releasePage() {
    for (const [el, value] of inertBefore) el.inert = value;
    inertBefore.clear();
    document.documentElement.classList.remove('blog-welcome-open');
  }
  function hideGate() {
    gate.removeAttribute('aria-busy');
    gate.hidden = true;
    gate.setAttribute('aria-hidden', 'true');
    releasePage();
  }
  function closePreparedAudio() {
    if (window.__blogSwarmAudioContext === preparedAudio) {
      delete window.__blogSwarmAudioContext;
      if (preparedAudio?.state !== 'closed') preparedAudio?.close().catch(() => {});
    }
  }
  function prepareSound() {
    window.__blogSwarmMuted = muted;
    if (muted) return;
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      preparedAudio = new Audio({latencyHint:'interactive'});
      window.__blogSwarmAudioContext = preparedAudio;
      // Called synchronously from Enter/Replay, so the user's click unlocks audio.
      preparedAudio.resume().catch(() => {});
    } catch (_) {}
  }
  function showReplay(restoreFocus = false) {
    if (!entered || navigating || phase === 'loading' || phase === 'playing') return;
    replay.hidden = false;
    if (restoreFocus) replay.focus({preventScroll:true});
  }
  // Escape must work before the engine binds its own keyboard handler,
  // including the short interval in which the gate is fading out.
  function skipPreparation() {
    document.documentElement.classList.remove('folio-entering');
    if (phase !== 'loading') return;
    serial++;
    preparation?.abort();
    activeApp = null;
    window.__blogSwarmEntrance?.ready();
    window.__swarmRebuild?.stop(false);
    closePreparedAudio();
    gate.removeAttribute('aria-busy');
    hideGate();
    phase = 'reading';
    showReplay(true);
  }
  async function play(first = false) {
    if (phase === 'loading' || phase === 'playing') return;
    const id = ++serial;
    phase = 'loading';
    replay.classList.remove('after-tour');
    window.__blogSwarmTour = !!film && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    replay.hidden = true;
    prepareSound();
    // Include the download in the deadline. A blocked script must never
    // lock a phone user on the cover, even without an Escape key.
    const attempt = preparation = new AbortController();
    const deadline = setTimeout(() => {
      if (id === serial && phase === 'loading') skipPreparation();
    }, 15000);
    let releaseEntrance;
    let prepared, entrance;
    if (first) {
      entered = true;
      enter.disabled = false;
      if (film) {
        history.replaceState({...history.state, bookOpen:true}, '');
        film.disabled = true;
      }
      mute.disabled = true;
      enter.querySelector('span').textContent = '跳过动画';
      gate.setAttribute('aria-busy', 'true');
      status.textContent = '正在准备动画…';
      prepared = new Promise(resolve => {
        entrance = window.__blogSwarmEntrance = {
          ready: resolve,
          released: new Promise(done => { releaseEntrance = done; }),
        };
      });
      // Keep the opaque welcome above the preparing canvas; never flash the finished page.
      releasePage();
    }
    window.scrollTo({top:0, behavior:'instant'});
    try {
      await Promise.race([document.fonts.ready, wait(1200)]);
      await frame(); await frame();
      if (id !== serial) return;
      window.__blogSwarmManualStart = true;
      if (!window.__swarmRebuild) {
        await load('vendor/swarm-blog.js?v=9', attempt.signal);
      }
      if (id !== serial) return;
      window.__swarmRebuild.start();
      activeApp = window.__swarmRebuild.app;
      if (first) {
        await prepared;
        if (id !== serial) return;
        status.textContent = '';
        gate.classList.add('is-leaving');
        await wait(matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 660);
        if (id !== serial) return;
        hideGate();
        gate.removeAttribute('aria-busy');
      }
      phase = 'playing';
      releaseEntrance?.();
    } catch (error) {
      if (id !== serial) return;
      console.error('[blog-entrance]', error);
      activeApp = null;
      window.__swarmRebuild?.stop(false);
      closePreparedAudio();
      hideGate();
      phase = 'reading';
      showReplay();
    } finally {
      clearTimeout(deadline);
      releaseEntrance?.();
      if (preparation === attempt) preparation = undefined;
      if (window.__blogSwarmEntrance === entrance) delete window.__blogSwarmEntrance;
    }
  }

  window.blogEntrance = { get state() { return {phase, entered, muted}; } };

  // Keep the historical comparison modes directly accessible.
  if (mode === 'original' || mode === 'custom') {
    hideGate();phase = 'comparison';
    if (mode === 'custom') {
      const css = document.createElement('link');css.rel = 'stylesheet';css.href = new URL('swarm.css?v=3', base).href;
      css.onload = () => load('swarm.js?v=3').catch(console.error);document.head.append(css);
    } else {
      const boot = () => setTimeout(() => load('vendor/swarm-rebuild.js').catch(console.error), 1200);
      if (document.readyState === 'complete') boot();else window.addEventListener('load', boot, {once:true});
    }
  } else {
    // Keep the primary cover's keyboard order in step with its visual order.
    // The alternate edition has its own layout and no film button.
    if (film) {
      const contacts = gate.querySelector('.welcome-contacts');
      if (document.documentElement.classList.contains('skip-cover')) hideGate();
      contacts.before(gate.querySelector('.entry-actions'));
      status.before(contacts);
    }
    if (gate.hidden) {
      entered = true;
      phase = 'reading';
      showReplay();
    } else {
      for (const el of document.body.children) {
        if (el === gate || el === replay || ['SCRIPT','STYLE','NOSCRIPT'].includes(el.tagName)) continue;
        inertBefore.set(el, el.inert);el.inert = true;
      }
    }
    mute.checked = false;
    window.__blogSwarmMuted = false;
    mute.addEventListener('change', () => {
      muted = mute.checked;
      window.__blogSwarmMuted = muted;
      hint.textContent = muted ? '进入时保持安静' : '进入时播放音效';
    });
    // The quick cover turn and the opt-in full Swarm performance share sound settings.
    function chime() {
      if (muted) return;
      try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        ctx.resume().catch(() => {});
        for (const [delay, pitch] of [[0, 392], [.105, 587.33], [.34, 783.99]]) {
          const osc = ctx.createOscillator(), envelope = ctx.createGain();
          const at = ctx.currentTime + delay;
          osc.frequency.value = pitch;
          envelope.gain.setValueAtTime(.0001, at);
          envelope.gain.exponentialRampToValueAtTime(.05, at + .014);
          envelope.gain.exponentialRampToValueAtTime(.0001, at + .48);
          osc.connect(envelope).connect(ctx.destination);
          osc.start(at);
          osc.stop(at + .52);
        }
        setTimeout(() => ctx.close().catch(() => {}), 1100);
      } catch (_) {}
    }
    // Measure the two layouts once. Move each piece into the masthead
    // independently, keeping the sun round and only one copy of the type.
    async function foldCover(id) {
      const root = document.documentElement;
      const animations = [];
      const playPart = (node, keys, options) => {
        const a = node.animate(keys, options);
        animations.push(a);
        return a.finished.catch(() => {});
      };
      const move = {duration:670, easing:'cubic-bezier(.56,.025,.16,1)'};
      const pairs = [
        ['#welcome-title', '.home-title h1'],
        ['.welcome-avatar', '.byline img'],
        ['#welcome-description', '.home-title .signature'],
        ...['.helios','.summit-peak','.summit-base','.summit-haze','.sky-marks'].map(name =>
          ['.welcome-scene '+name, '#banner-wrapper '+name])
      ];
      try {
        const controls = gate.querySelectorAll('.welcome-eyebrow,.entry-actions,.welcome-brand-note,.welcome-contacts,.welcome-sound');
        await Promise.all(Array.from(controls, node => playPart(node, [{opacity:1},{opacity:0}], {duration:120,fill:'forwards'})));
        if (id !== serial) return;
        const bounds = pairs.map(([start,end]) => {
          const before = gate.querySelector(start);
          const after = document.querySelector(end);
          if (!before || !after) return null;
          const a = before.getBoundingClientRect(), b = after.getBoundingClientRect();
          if (!a.width || !b.width || !b.height) return null;
          const transform = getComputedStyle(after).transform;
          const sx = a.width/b.width, sy = start==='#welcome-description' ? sx : a.height/b.height;
          const offset = 'translate3d('+(a.left-b.left)+'px,'+(a.top-b.top)+'px,0) scale('+sx+','+sy+')';
          return {node:after, from:(transform==='none'?'':transform+' ')+offset, to:transform};
        }).filter(Boolean);
        const banner = document.getElementById('banner-wrapper');
        const rect = banner.getBoundingClientRect();
        const drop = Math.max(0,innerHeight-rect.bottom);
        root.classList.add('unfolding');
        hideGate();
        for (const {node,from,to} of bounds) {
          playPart(node,[{transform:from},{transform:to}],move);
        }
        const finishing = playPart(banner,[
          {clipPath:'inset(-'+rect.top+'px 0 -'+drop+'px)'},
          {clipPath:'inset(0px 0 0px)'}
        ],move);
        for (const row of document.querySelectorAll('.home-feed > :not(.home-intro),.footer')) {
          playPart(row,[{transform:'translateY('+drop+'px)'},{transform:'translateY(0px)'}],move);
        }
        for (const control of document.querySelectorAll('#navbar .site-links,#navbar .card-base > div.flex,.byline p,.cover-links')) {
          playPart(control,[{opacity:0},{opacity:1}],{duration:265,delay:288,fill:'backwards'});
        }
        await finishing;
      } finally {
        for (const a of animations) a.cancel();
        root.classList.remove('unfolding');
        if (id===serial) {
          hideGate();
          phase = 'reading';
          showReplay();
        }
      }
    }
    async function openBook() {
      if (phase === 'loading' && gate.hasAttribute('aria-busy')) return skipPreparation();
      if (phase !== 'welcome') return;
      const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!film && !reduced) return play(true);
      const id = ++serial;
      entered = true;
      phase = 'loading';
      if (film) {
        history.replaceState({...history.state, bookOpen:true}, '');
        chime();
      }
      if (film && !reduced && gate.animate && document.querySelector('.home-title') && document.getElementById('banner-wrapper')) {
        enter.disabled = mute.disabled = film.disabled = true;
        await foldCover(id);
        if (id !== serial) return;
        const main = document.querySelector('main');
        if (main) { main.tabIndex = -1; main.focus({preventScroll:true}); }
        return;
      }
      if (!reduced) {
        enter.disabled = mute.disabled = film.disabled = true;
        document.documentElement.classList.add('folio-entering');
        await wait(535);
        if (id !== serial) return;
      }
      hideGate();
      phase = 'reading';
      const main = document.querySelector('main');
      if (main) {
        main.tabIndex = -1;
        main.focus({preventScroll:true});
      }
      showReplay();
      if (!reduced) {
        await wait(1110);
        document.documentElement.classList.remove('folio-entering');
      }
    }
    // The primary cover submits to /?home=1 if this script cannot load.
    enter.addEventListener('click', event => {
      event.preventDefault();
      openBook();
    });
    film?.addEventListener('click', () => play(true));
    replay.addEventListener('click', () => play());
    const qq = document.getElementById('welcome-qq');
    let copyNotice;
    qq.addEventListener('click', async () => {
      clearTimeout(copyNotice);
      try {
        await navigator.clipboard.writeText(qq.dataset.qq);
      } catch (_) {
        if (phase === 'welcome') status.textContent = `QQ：${qq.dataset.qq}，可长按号码复制`;
        return;
      }
      if (phase !== 'welcome') return;
      status.textContent = 'QQ 号已复制';
      if (film) copyNotice = setTimeout(() => {
        if (phase === 'welcome') status.textContent = '';
      }, 2200);
    });
    window.addEventListener('keydown', event => {
      if (phase !== 'loading' || event.key !== 'Escape') return;
      event.preventDefault();
      event.stopImmediatePropagation();
      skipPreparation();
    }, true);
    gate.addEventListener('keydown', event => {
      if (phase === 'loading') event.stopPropagation();
      if (event.key !== 'Tab' || gate.hidden || event.ctrlKey || event.metaKey || event.altKey) return;
      // WebKit may skip every button when full keyboard access is off.
      // Keep the modal's visible controls in reading order in either direction.
      const controls = [...gate.querySelectorAll('a[href],button:enabled,input:enabled:not([type=hidden])')]
        .filter(control => control.getClientRects().length);
      if (!controls.length) return;
      const current = controls.indexOf(document.activeElement);
      const next = event.shiftKey ? (current <= 0 ? controls.length - 1 : current - 1)
                                  : (current + 1) % controls.length;
      event.preventDefault();
      controls[next].focus();
    });
    if (!gate.hidden) gate.focus({preventScroll:true});
    window.addEventListener('blog:swarm-sound', event => {
      muted = !!event.detail.muted;
      mute.checked = muted;
      hint.textContent = muted ? '进入时保持安静' : '进入时播放音效';
    });
    window.addEventListener('blog:swarm-ended', event => {
      if (event.detail?.instance !== activeApp) return;
      if (phase === 'loading') return skipPreparation();
      activeApp = null;
      if (phase === 'playing') phase = 'reading';
      if (film && event.detail?.completed && document.querySelector('.atlas-home .sky-book:not([data-focused])')) {
        // The short home page includes the footer in the final frame.
        // Settle back on the complete cover and the map, without cutting off the name.
        window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
      } else if (film && event.detail?.completed && window.scrollY > innerHeight / 2) {
        replay.classList.add('after-tour');
        const dock = () => {
          if (window.scrollY < innerHeight / 2 || !replay.classList.contains('after-tour')) {
            replay.classList.remove('after-tour');
            window.removeEventListener('scroll', dock);
          }
        };
        window.addEventListener('scroll', dock, {passive:true});
      }
      showReplay(!!event.detail?.restoreFocus);
    });
  }
  function bindNavigation() {
    if (bound || !window.swup?.hooks) return;
    bound = true;
    window.swup.hooks.on('visit:start', () => {
      document.documentElement.classList.remove('folio-entering');
      replay.classList.remove('after-tour');
      navigating = true;
      if (entered && phase === 'loading') skipPreparation();
      serial++;replay.hidden = true;activeApp = null;
      closePreparedAudio();
      window.__swarmRebuild?.stop(false);
      if (entered) phase = 'reading';
    });
    const restoreReplay = () => {
      navigating = false;
      if (entered && phase !== 'loading' && !window.__swarmRebuild?.app) { phase = 'reading';showReplay(); }
    };
    window.swup.hooks.on('page:view', restoreReplay);
    window.swup.hooks.on('visit:abort', restoreReplay);
  }
  document.addEventListener('swup:enable', bindNavigation);
  bindNavigation();
  window.addEventListener('pagehide', () => {
    if (phase === 'loading') skipPreparation();
    serial++;closePreparedAudio();
  });
  window.addEventListener('pageshow', event => {
    // A cached tab may have left midway through the wipe or audio preparation.
    if (film && event.persisted && phase === 'loading') skipPreparation();
  });
})();
