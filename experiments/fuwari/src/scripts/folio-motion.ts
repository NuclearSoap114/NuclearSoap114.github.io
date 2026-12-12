export {};

// Both covers share the same virtual camera. Only transform the scene in view.
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const fine = matchMedia('(hover: hover) and (pointer: fine)');
const sky = document.querySelector<HTMLElement>('#banner-wrapper .summit');
const poster = document.querySelector<HTMLElement>('#blog-welcome .summit');
const welcome = document.getElementById('blog-welcome');
let x = 0, y = 0, targetX = 0, targetY = 0, depth = 0, frame = 0;
let time = 0;
function render(now: number) {
  frame = 0;
  if (calm.matches || document.hidden) return;
  const sheet = welcome?.hidden ? sky : poster;
  if (!sheet || !sheet.offsetHeight) return;
  if (sheet === sky && window.scrollY > sheet.offsetHeight) return;
  const offset = sheet === sky ? Math.min(1, window.scrollY / sheet.offsetHeight) : 0;
  const ease = 1 - Math.exp(-Math.min(now - time, 45) / 110);
  time = now;
  x += (targetX - x) * ease;
  y += (targetY - y) * ease;
  depth += (offset - depth) * ease;
  const paint = (layer:string, dx:number, dy:number) => {
    sheet.style.setProperty('--' + layer + '-x', dx.toFixed(2) + 'px');
    sheet.style.setProperty('--' + layer + '-y', dy.toFixed(2) + 'px');
  };
  paint('sun', x * 7, y * 5 + depth * 76);
  paint('far', x * -3, y * -2 + depth * 46);
  paint('mid', x * -9, y * -5 + depth * 18);
  paint('near', x * -16, y * -8);
  if (Math.abs(targetX-x)+Math.abs(targetY-y)+Math.abs(offset-depth) > .002) schedule();
}
function schedule() {
  if (!frame && !calm.matches) frame = requestAnimationFrame(render);
}
window.addEventListener('pointermove', e => {
  if (!fine.matches || calm.matches || (welcome?.hidden && window.scrollY > innerHeight)) return;
  targetX = 2 * e.clientX / innerWidth - 1;
  targetY = 2 * e.clientY / innerHeight - 1;
  schedule();
}, {passive:true});
document.documentElement.addEventListener('pointerleave', () => {targetX=targetY=0; schedule();});
window.addEventListener('scroll', schedule, {passive:true});
document.addEventListener('visibilitychange',schedule);
calm.addEventListener('change',()=>{
  if (calm.matches) {
    for (const sheet of [sky,poster]) sheet?.removeAttribute('style');
    x=y=targetX=targetY=depth=0;
  } else schedule();
});
if (welcome) new MutationObserver(schedule).observe(welcome,{attributes:true,attributeFilter:['hidden']});

// A short page turn uses Swup's actual outgoing and incoming phases.
// It waits at the edge of the viewport while the next document loads.
function bind() {
  const swup=window.swup;
  if (!swup) return;
  const turn=document.querySelector<HTMLElement>('#page-turn');
  swup.hooks.on('animation:out:start', () => {
    if (!calm.matches && turn) turn.dataset.stage='out';
  });
  swup.hooks.on('content:replace', () => {
    if (turn?.dataset.stage==='out') turn.dataset.stage='in';
    x=y=targetX=targetY=depth=0;
    schedule();
  });
  const clear = () => { if (turn) delete turn.dataset.stage; };
  swup.hooks.on('visit:end', clear);
  swup.hooks.on('visit:abort', clear);
  swup.hooks.on('fetch:error', clear);
  window.addEventListener('pageshow', clear);
}
if (window.swup) bind();
else document.addEventListener('swup:enable', bind, {once:true});
