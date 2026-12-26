/* FerentsOS 0.9 — single navigation with accessible nested modules */
(function(){
'use strict';
const sidebar=document.getElementById('fosSidebar');if(!sidebar)return;
const page=(location.pathname.split('/').pop()||'index.html').toLowerCase();
const activeSection=()=>page==='index.html'?(location.hash.slice(1)||'home'):'food';
const items=[
 {group:'ОСНОВНЕ',items:[['🏠','Головна','index.html#home'],['✅','Завдання','index.html#tasks'],['📝','Нотатки','index.html#notes'],['🎯','Цілі','index.html#goals']]},
 {group:'МОДУЛІ',items:[['🥗','Харчування',null],['🏋️','Тренування','index.html#fitness'],['💰','Фінанси','index.html#finance'],['💡','Ідеї','index.html#ideas']]},
 {group:'ПРОСТОРИ',items:[['🔒','Особистий','index.html#personal'],['🤝','Спільний','index.html#shared']]}
];
const children=[['📖','Книга рецептів','recipes.html'],['🛒','Список покупок','shopping.html'],['🥫','База продуктів','products.html'],['📅','Планування меню','meal-planner.html']];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\'':'&#39;'}[c]));
function isActive(url){if(!url)return false;const [path,hash]=url.split('#');return path===page && (page!=='index.html'||(hash||'home')===activeSection());}
let expanded=page!=='index.html';
try{const saved=localStorage.getItem('ferentsos_nav_food_expanded');if(saved!==null)expanded=saved==='true';}catch(_){}
if(page!=='index.html')expanded=true;
const renderLink=([emoji,label,url],child=false)=>`<a href="${esc(url)}" class="fos-nav-item${child?' fos-nav-child':''}${isActive(url)?' active':''}"${isActive(url)?' aria-current="page"':''}><span class="fos-nav-icon" aria-hidden="true">${emoji}</span><span>${esc(label)}</span></a>`;
const navHtml=items.map(g=>`<div class="fos-group-label">${g.group}</div>`+g.items.map(entry=>entry[2]===null?
 `<button type="button" class="fos-nav-item fos-nav-parent${page!=='index.html'?' active-parent':''}" id="fosFoodToggle" aria-controls="fosFoodSubnav" aria-expanded="${expanded}"><span class="fos-nav-icon" aria-hidden="true">🥗</span><span>Харчування</span><span class="fos-chevron" aria-hidden="true">›</span></button><div class="fos-subnav${expanded?' is-open':''}" id="fosFoodSubnav"><div class="fos-subnav-inner">${children.map(it=>renderLink(it,true)).join('')}</div></div>`
 :renderLink(entry)).join('')).join('');
sidebar.innerHTML=`<a class="fos-brand" href="index.html#home" aria-label="FerentsOS — головна"><img class="fos-brand-icon" src="ferentsos-brand-icon.png?v=093" alt="" width="38" height="38"><img class="fos-brand-wordmark" src="ferentsos-wordmark.png?v=093" alt="FerentsOS" width="145" height="23"></a><nav class="fos-nav" aria-label="Навігація FerentsOS">${navHtml}</nav><div class="fos-sidebar-footer"><button type="button" class="fos-nav-item fos-footer-button" id="themeSideRecipes"><span class="fos-nav-icon">🌗</span><span>Змінити тему</span></button><a class="fos-nav-item" href="index.html#settings"><span class="fos-nav-icon">⚙️</span><span>Налаштування</span></a></div>`;
const toggle=sidebar.querySelector('#fosFoodToggle'),sub=sidebar.querySelector('#fosFoodSubnav');
toggle.addEventListener('click',()=>{expanded=!expanded;toggle.setAttribute('aria-expanded',String(expanded));sub.classList.toggle('is-open',expanded);try{localStorage.setItem('ferentsos_nav_food_expanded',String(expanded));}catch(_){}});
function refreshActive(){sidebar.querySelectorAll('a.fos-nav-item').forEach(el=>{const url=el.getAttribute('href');const active=isActive(url);el.classList.toggle('active',active);if(active)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current');});}
window.addEventListener('hashchange',refreshActive);
const closeNav=()=>{document.body.classList.remove('fos-nav-open');document.getElementById('fosNavToggle')?.setAttribute('aria-expanded','false');};
document.addEventListener('click',e=>{const button=e.target.closest('#fosNavToggle');if(button){const open=!document.body.classList.contains('fos-nav-open');document.body.classList.toggle('fos-nav-open',open);button.setAttribute('aria-expanded',String(open));}else if(e.target.closest('#fosNavBackdrop'))closeNav();});
sidebar.querySelectorAll('a').forEach(a=>a.addEventListener('click',closeNav));
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeNav()});
const themeButton=sidebar.querySelector('#themeSideRecipes');
if(page!=='recipes.html'){
 themeButton.addEventListener('click',()=>{document.documentElement.classList.toggle('dark');const value=document.documentElement.classList.contains('dark')?'dark':'light';try{localStorage.setItem('ferentsos_theme',value)}catch(_){}});
 try{if(localStorage.getItem('ferentsos_theme')==='dark'||localStorage.getItem('ferentsos-theme')==='dark')document.documentElement.classList.add('dark')}catch(_){}
}
window.FerentsOSNav={refreshActive};
})();
