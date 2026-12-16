/* FerentsOS 0.8 | Shared navigation and appearance */
(function () {
  'use strict';
  const page = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  const sidebar = document.getElementById('fosSidebar');
  if (!sidebar) return;
  const groups = [
    ['ОСНОВНЕ', [
      ['⌂', 'Головна', 'index.html#home'],
      ['☑', 'Завдання', 'index.html#tasks'],
      ['▤', 'Нотатки', 'index.html#notes'],
      ['◎', 'Цілі', 'index.html#goals'],
      ['◫', 'Проєкти', 'index.html#projects']
    ]],
    ['ХАРЧУВАННЯ', [
      ['♨', 'Книга рецептів', 'recipes.html'],
      ['🛒', 'Покупки й продукти', 'shopping.html'],
      ['▦', 'Планування меню', 'meal-planner.html']
    ]],
    ['ІНШІ МОДУЛІ', [
      ['◇', 'Тренування', 'index.html#fitness'],
      ['▥', 'Фінанси', 'index.html#finance'],
      ['✧', 'Ідеї', 'index.html#ideas']
    ]],
    ['ПРОСТОРИ', [
      ['♙', 'Особистий', 'index.html#personal'],
      ['♧', 'Спільний', 'index.html#shared']
    ]]
  ];
  const esc = (str) => String(str).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  sidebar.innerHTML = '<div class="fos-brand"><span class="fos-logo">F.</span><span>FerentsOS</span><span class="fos-version">0.8</span></div>' +
    '<nav class="fos-nav" aria-label="Навігація FerentsOS">' + groups.map(([title,items]) =>
      '<div class="fos-group-label">' + title + '</div>' + items.map(([icon,label,url]) => {
        const active = url.split('#')[0] === page;
        return '<a class="fos-nav-item' + (active ? ' active' : '') + '" href="' + esc(url) + '"' + (active ? ' aria-current="page"' : '') + '><span class="fos-nav-icon" aria-hidden="true">' + esc(icon) + '</span><span>' + esc(label) + '</span></a>';
      }).join('')
    ).join('') + '</nav><div class="fos-sidebar-footer"><button type="button" class="fos-nav-item fos-footer-button" id="themeSideRecipes"><span class="fos-nav-icon">◐</span><span>Змінити тему</span></button><a class="fos-nav-item" href="index.html#settings"><span class="fos-nav-icon">⚙</span><span>Налаштування</span></a></div>';

  // On recipe page, existing controller already handles this button.
  if (page !== 'recipes.html') {
    const toggle = () => {
      document.documentElement.classList.toggle('dark');
      try { localStorage.setItem('ferentsos_theme', document.documentElement.classList.contains('dark') ? 'dark' : 'light'); } catch (_) {}
    };
    sidebar.querySelector('#themeSideRecipes').addEventListener('click', toggle);
    try { if (localStorage.getItem('ferentsos_theme') === 'dark') document.documentElement.classList.add('dark'); } catch (_) {}
  }
  const closeNav = () => { document.body.classList.remove('fos-nav-open');document.getElementById('fosNavToggle')?.setAttribute('aria-expanded','false'); };
  // Event delegation: header buttons are parsed after this synchronous navigation script.
  document.addEventListener('click', (event) => {
    const navToggle = event.target.closest('#fosNavToggle');
    if (navToggle) {
      const open = !document.body.classList.contains('fos-nav-open');
      document.body.classList.toggle('fos-nav-open',open);
      navToggle.setAttribute('aria-expanded',String(open));
    } else if (event.target.closest('#fosNavBackdrop')) closeNav();
  });
  sidebar.querySelectorAll('a').forEach(a=>a.addEventListener('click',closeNav));
  document.addEventListener('keydown',e=>{if(e.key==='Escape')closeNav()});
})();
