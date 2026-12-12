export {};

// Swup may revisit this page many times. Each form belongs to one instance.
class HomeNotebook extends HTMLElement {
 constructor() {
  super();
  // The entrance button can sit directly above the first diagram. Wait
  // for a deliberate movement on this page before opening it on hover.
  this.addEventListener('pointermove', () => this.classList.add('pointer-active'), {once:true});
  this.addEventListener('click', event => {
   if (!(event.target instanceof Element)) return;
   const btn = event.target.closest('.demo-play');
   const article = btn?.closest('.home-plate')?.querySelector('.home-article');
   if (!btn || !article) return;
   const open = article.classList.toggle('is-demonstrating');
   btn.setAttribute('aria-pressed', String(open));
  });
  this.addEventListener('keydown', event => {
   if (event.key !== 'Escape') return;
   for (const btn of this.querySelectorAll('.demo-play[aria-pressed="true"]')) {
    btn.setAttribute('aria-pressed', 'false');
    btn.closest('.home-plate')?.querySelector('.home-article')?.classList.remove('is-demonstrating');
   }
  });
  this.addEventListener('submit', (event) => {
   const form = event.target;
   if (!(form instanceof HTMLFormElement) || !form.matches('.index-search') || !window.swup) return;
   event.preventDefault();
   const url = new URL(form.action);
   const query = String(new FormData(form).get('q') || '').trim();
   if (query) url.searchParams.set('q', query);
   window.swup.navigate(url.pathname + url.search);
  });
 }
}
if (!customElements.get('home-notebook')) customElements.define('home-notebook',HomeNotebook);
