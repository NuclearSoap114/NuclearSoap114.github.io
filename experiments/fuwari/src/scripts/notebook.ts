import { rememberView } from './reading-history';
import { lessonSearch } from '../utils/lesson-terms';

function openNoteAnchor() {
 if(!location.hash)return;
 let id:string;
 try {id=decodeURIComponent(location.hash.slice(1));} catch {return;}
 const target=document.getElementById(id);
 if(id==='development' && target){
  // The atlas groups C++ / Qt and SQL together. Keep their separate
  // directory headings, and open both when entering via that shelf.
  for(const group of document.querySelectorAll<HTMLDetailsElement>('[data-topic-section="programming"] details, [data-topic-section="sql"] details'))group.open=true;
 }
 else if(target instanceof HTMLDetailsElement)target.open=true;
 else if(target)for(const group of target.closest('[data-topic-section]')?.querySelectorAll<HTMLDetailsElement>('details')||[])group.open=true;
}
class NoteDirectory extends HTMLElement {
 private initialized=false;
 connectedCallback(){
  if(this.initialized)return;
  const input=this.querySelector<HTMLInputElement>('#notes-query');if(!input)return;
  const rows=[...this.querySelectorAll<HTMLAnchorElement>('[data-note]')];
  const tagButtons=[...this.querySelectorAll<HTMLButtonElement>('[data-filter-tag]')];
  const categoryButtons=[...this.querySelectorAll<HTMLButtonElement>('[data-filter-category]')];
  const topicButtons=[...this.querySelectorAll<HTMLButtonElement>('[data-filter-topic]')];
  const params=new URLSearchParams(location.search);
  const groups=[...this.querySelectorAll<HTMLDetailsElement>('.notes-subject')];
  const urlKey=(url:URL)=>url.pathname+url.search+url.hash;
  const entry=history.state?.noteDirectory;
  const restore=entry?.where===urlKey(new URL(location.href))?entry:undefined;
  function remember(url:URL){
   const where=urlKey(url);
   const noteDirectory={where,open:groups.filter(g=>g.open).map(g=>g.id)};
   rememberView({...history.state,url:where,noteDirectory},where);
  }
  // Native controls can already have been used while this module was loading.
  const savedQuery=params.get('q')||'';
  const edited=!!input.value&&input.value!==savedQuery;
  if(!input.value)input.value=savedQuery;
  const tagSelection=this.querySelector('[data-tag-selection]');
  let activeCategory=params.get('category')||'',activeTag=params.get('tag')||'',activeTopic=params.get('topic')||'';
  if(!categoryButtons.some(b=>b.dataset.filterCategory===activeCategory))activeCategory='';
  if(!tagButtons.some(b=>b.dataset.filterTag===activeTag))activeTag='';
  if(!topicButtons.some(b=>b.dataset.filterTopic===activeTopic))activeTopic='';
  if(activeCategory)activeTopic='algorithms';
  const toggle=this.querySelector<HTMLButtonElement>('#notes-toggle');
  const setFiltersOpen=(open:boolean)=>{
   this.classList.toggle('filters-closed',!open);
   toggle?.setAttribute('aria-expanded',String(open));
  };
  if(toggle){
   setFiltersOpen(!input.value && !activeTag && !activeTopic && !matchMedia('(max-width: 700px)').matches);
   toggle.addEventListener('click',()=>setFiltersOpen(this.classList.contains('filters-closed')));
  }
  const apply=(updateUrl=false)=>{
   const search=lessonSearch(input.value);let count=0;
   for(const row of rows){
    const tags:string[]=JSON.parse(row.dataset.tags||'[]');
    row.hidden=!!(activeTopic&&row.dataset.topic!==activeTopic)||!!(activeCategory&&row.dataset.category!==activeCategory)||!!(activeTag&&!tags.includes(activeTag))||!search((row.dataset.search||'')+' '+(row.dataset.sections||''));
    if(!row.hidden)count++;
   }
   const filtered=!!input.value.trim()||!!activeTag||!!activeCategory||!!activeTopic;
   for(const group of this.querySelectorAll<HTMLElement>('.notes-subject, [data-topic-section]')){
    const matches=group.querySelectorAll('[data-note]:not([hidden])').length;
    const total=group.querySelector('summary span, h2 small');
    if(total)total.textContent=String(matches)+' 篇';
    group.hidden=filtered&&!matches;
    if(group instanceof HTMLDetailsElement){
     if(!updateUrl&&Array.isArray(restore?.open))group.open=!group.hidden&&(group.open||restore.open.includes(group.id));
     else if(filtered||updateUrl)group.open=filtered&&matches>0;
    }
   }
   for(const button of tagButtons)button.setAttribute('aria-pressed',String(button.dataset.filterTag===activeTag));
   for(const button of categoryButtons)button.setAttribute('aria-pressed',String(button.dataset.filterCategory===activeCategory));
   for(const button of topicButtons)button.setAttribute('aria-pressed',String(button.dataset.filterTopic===activeTopic));
   const algorithmFilters=this.querySelector<HTMLElement>('.notes-category-filter');if(algorithmFilters)algorithmFilters.hidden=!!activeTopic&&activeTopic!=='algorithms';
   const status=this.querySelector('#notes-count');
   const topicTitle=topicButtons.find(b=>b.dataset.filterTopic===activeTopic)?.dataset.topicTitle;
   const selection=[activeTopic?topicTitle:'',activeCategory,activeTag].filter(Boolean);
   if(status)status.textContent=filtered?`找到 ${count} 篇笔记${selection.length?' · '+selection.join(' / '):''}`:`共 ${rows.length} 篇笔记，点击分类展开目录。`;
   const clear=this.querySelector<HTMLButtonElement>('#notes-clear');if(clear)clear.hidden=!filtered;
   const empty=this.querySelector<HTMLElement>('#notes-empty');if(empty)empty.hidden=count>0;
   if(tagSelection)tagSelection.textContent=activeTag;
   if(updateUrl){
    const url=new URL(location.href);url.hash='';
    for(const [key,value] of [['topic',activeTopic],['category',activeCategory],['tag',activeTag],['q',input.value.trim()]])if(value)url.searchParams.set(key,value);else url.searchParams.delete(key);
    if(url.href!==location.href)remember(url);
   }
  };
  input.addEventListener('input',()=>{
   if(toggle && input.value.trim())setFiltersOpen(false);
   apply(true);
  });
  for(const button of tagButtons)button.addEventListener('click',()=>{activeTag=button.dataset.filterTag||'';apply(true);});
  for(const button of categoryButtons)button.addEventListener('click',()=>{activeCategory=button.dataset.filterCategory||'';if(activeCategory)activeTopic='algorithms';apply(true);});
  for(const button of topicButtons)button.addEventListener('click',()=>{activeTopic=button.dataset.filterTopic||'';activeCategory='';activeTag='';apply(true);});
  this.querySelector('#notes-clear')?.addEventListener('click',()=>{activeTag='';activeCategory='';activeTopic='';input.value='';apply(true);input.focus();});
  apply(edited);
  openNoteAnchor();
  this.addEventListener('click',event=>{
   if((event.target as HTMLElement).closest('[data-note]'))remember(new URL(location.href));
  },{capture:true});
  this.initialized=true;
  this.setAttribute('data-ready','');
 }
}
if(!customElements.get('note-directory'))customElements.define('note-directory',NoteDirectory);
window.addEventListener('hashchange',openNoteAnchor);
document.addEventListener('click',async event=>{
 const button=(event.target as Element)?.closest<HTMLButtonElement>('[data-copy-qq]');if(!button)return;
 const status=document.getElementById('profile-copy-status');
 try {await navigator.clipboard.writeText(button.dataset.copyQq||'');if(status)status.textContent='QQ 号已复制';}
 catch {if(status)status.textContent=`QQ：${button.dataset.copyQq}，可长按号码复制`;}
});
