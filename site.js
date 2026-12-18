'use strict';

const $ = selector => document.querySelector(selector);
const all = selector => Array.from(document.querySelectorAll(selector));
const nav = $('nav');
const menu = $('.menu');
const links = all('nav a');
const lang = $('.lang');
const translated = lang.getAttribute('href');
const zh = document.documentElement.lang === 'zh-CN';
const tabs = all('.switcher a');
const expand = $('#expand');
const extra = all('#publications article').slice(5);
const sections = links.map(link => $(link.hash));

// Browsers can ignore download on file: links and replace the open homepage.
if (location.protocol === 'file:') {
  $('.cv').removeAttribute('download');
  $('.cv').target = '_blank';
  $('.cv').rel = 'noopener';
}

function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('open', open);
}
menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
document.addEventListener('click', e => {
  if (!menu.contains(e.target)) setMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});
nav.addEventListener('focusout', e => {
  if (e.relatedTarget && !nav.contains(e.relatedTarget)) setMenu(false);
});

function setExpanded(open) {
  for (const paper of extra) paper.hidden = !open;
  expand.hidden = extra.length === 0;
  expand.setAttribute('aria-expanded', String(open));
  expand.querySelector('span').textContent = open ? expand.dataset.less : expand.dataset.more;
}
expand.addEventListener('click', () => {
  const collapse = expand.getAttribute('aria-expanded') === 'true';
  setExpanded(!collapse);
  if (collapse) expand.scrollIntoView({block: 'nearest'});
});

let active = tabs[0];
function showTab(tab) {
  active = tab;
  for (const item of tabs) {
    const selected = item === tab;
    item.setAttribute('aria-selected', String(selected));
    item.tabIndex = selected ? 0 : -1;
    $(item.hash).hidden = !selected;
  }
  $('.feature').hidden = tab.hash === '#work-in-progress';
  updateNav();
}

let highlighted = -1;
function updateNav() {
  const atBottom = Math.ceil(window.scrollY + innerHeight) >= document.documentElement.scrollHeight - 2;
  // The last two anchors can share the same scroll position on a tall screen.
  const target = links.findIndex(link => link.hash === location.hash);
  const nearEnd = target >= 0 && sections[target].getBoundingClientRect().top >= 0;
  const index = atBottom ? (nearEnd ? target : sections.length - 1) :
    Math.max(0, sections.findLastIndex(section => section.getBoundingClientRect().top < 125));
  if (index !== highlighted) {
    if (highlighted >= 0) links[highlighted].removeAttribute('aria-current');
    links[index].setAttribute('aria-current', 'location');
    highlighted = index;
  }
  const hash = index === 1 || (index === 0 && location.hash === active.hash) ? active.hash : links[index].hash;
  if (lang.hash !== hash) lang.href = translated + hash;
}

function goTab(tab, scroll) {
  showTab(tab);
  if (location.hash !== tab.hash) history.pushState(null, '', tab.hash);
  if (scroll) $('#research').scrollIntoView();
  tab.focus({ preventScroll: true });
}
$('.switcher').setAttribute('role', 'tablist');
for (const [index, tab] of tabs.entries()) {
  const pane = $(tab.hash);
  tab.setAttribute('role', 'tab');
  tab.setAttribute('aria-controls', pane.id);
  pane.setAttribute('role', 'tabpanel');
  pane.setAttribute('aria-labelledby', tab.id);
  pane.tabIndex = 0;
  tab.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    goTab(tab, false);
  });
  tab.addEventListener('keydown', e => {
    const target = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: tabs.length - 1, ' ': index }[e.key];
    if (target === undefined) return;
    e.preventDefault();
    goTab(tabs[(target + tabs.length) % tabs.length], false);
  });
}
$('.feature').addEventListener('click', e => {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  goTab(tabs.at(-1), true);
});
function restoreSection() {
  const dest = document.getElementById(location.hash.slice(1));
  const panel = dest?.closest('.panel');
  const tab = tabs.find(t => t.hash === '#' + panel?.id);
  if (tab) {
    if (extra.includes(dest)) setExpanded(true);
    showTab(tab);
    (panel === dest ? $('#research') : dest).scrollIntoView({behavior:'instant'});
  } else if (active !== tabs[0] && location.hash === '#research') {
    showTab(tabs[0]);
  }
  updateNav();
}
setExpanded(false);
showTab(tabs[0]);
restoreSection();
window.addEventListener('hashchange', restoreSection);
window.addEventListener('scroll', updateNav, { passive: true });
window.addEventListener('resize', updateNav);

const dialog = $('dialog');
const statusText = $('dialog [role=status]');
const citation = $('dialog pre');
const formats = all('.formats button');
let paper;
function displayFormat(button) {
  const format = button.dataset.format;
  citation.textContent = paper.querySelector('template.' + format).content.textContent;
  for (const choice of formats) choice.setAttribute('aria-pressed', String(choice === button));
  statusText.textContent = '';
}
for (const button of all('.cite')) {
  button.addEventListener('click', () => {
    paper = button.closest('.paper');
    displayFormat(formats[0]);
    dialog.showModal();
  });
}
for (const choice of formats) choice.addEventListener('click', () => displayFormat(choice));
$('.copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(citation.textContent);
    statusText.textContent = zh ? '已复制' : 'Copied';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(citation);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    statusText.textContent = zh ? '已选中，请手动复制。' : 'Text selected. Use your copy shortcut.';
  }
});
