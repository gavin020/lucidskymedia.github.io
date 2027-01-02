'use strict';

const availableLanguages = new Set(['en', 'nl', 'es']);
const requestedLanguage = new URLSearchParams(location.search).get('lang');
const language = availableLanguages.has(requestedLanguage) ? requestedLanguage : 'en';
const locale = window.portfolioI18n?.[language] || {};
const interfaceText = { ...(locale.interface || {}), ...({ nl: { 'Selected Work': 'Uitgelicht werk', 'Independent campaign': 'Onafhankelijke campagne', 'Original animated IP': 'Eigen animatie-IP' }, es: { 'Selected Work': 'Trabajos destacados', 'Independent campaign': 'Campaña independiente', 'Original animated IP': 'IP original de animación' } }[language] || {}) };
const catalogText = { ...(locale.catalog || {}), ...({ nl: { 'I use AI-assisted animation to bring my original drawings, characters and fight choreography to life.': 'Ik gebruik AI-ondersteunde animatie om mijn oorspronkelijke tekeningen, personages en gevechtschoreografie tot leven te brengen.' }, es: { 'I use AI-assisted animation to bring my original drawings, characters and fight choreography to life.': 'Utilizo animación asistida por IA para dar vida a mis dibujos originales, personajes y coreografías de combate.' } }[language] || {}) };

function tr(value) {
  return interfaceText[value] ?? value;
}

function format(message, values) {
  return tr(message).replace(/\{(\w+)\}/g, (_, key) => values[key]);
}

function applyLanguage() {
  document.documentElement.lang = language;
  document.querySelectorAll('#project-settings, #local-playback-note').forEach(node => { node.lang = language; });
  document.title = tr(document.title);
  const description = document.querySelector('meta[name="description"]');
  description.content = tr(description.content);
  const canonical = document.querySelector('link[rel="canonical"]');
  if (language !== 'en') canonical.href += '?lang=' + language;
  document.querySelector('meta[property="og:url"]').content = canonical.href;
  document.querySelector('meta[property="og:title"]').content = document.title;
  document.querySelector('meta[property="og:description"]').content = description.content;
  const nodes = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = nodes.nextNode(); node; node = nodes.nextNode()) {
    const value = node.textContent.trim();
    if (Object.hasOwn(interfaceText, value)) {
      node.textContent = node.textContent.replace(value, () => tr(value));
    }
  }
  for (const target of document.querySelectorAll('[aria-label], [placeholder]')) {
    for (const attribute of ['aria-label', 'placeholder']) {
      if (target.hasAttribute(attribute)) target.setAttribute(attribute, tr(target.getAttribute(attribute)));
    }
  }
  for (const anchor of document.querySelectorAll('a[href^="?"]')) {
    const url = new URL(anchor.getAttribute('href'), location.href);
    if (language !== 'en') url.searchParams.set('lang', language);
    anchor.href = url.href;
  }
  for (const anchor of document.querySelectorAll('#cv a[download]')) {
    const url = new URL(anchor.getAttribute('href'), location.href);
    if (language !== 'en') {
      url.pathname = url.pathname.replace(/\.pdf$/, '-' + language.toUpperCase() + '.pdf');
    }
    const version = /(?:Film-Direction|Game-Design)/.test(url.pathname) ? 'cv-project-selection' : 'editorial-cv';
    if (!url.searchParams.has('v')) url.searchParams.set('v', version);
    anchor.href = url.href;
  }
  const selector = document.querySelector('#language-switch');
  selector.value = language;
  selector.addEventListener('change', () => {
    if (!availableLanguages.has(selector.value)) return;
    const url = new URL(location.href);
    if (selector.value === 'en') url.searchParams.delete('lang');
    else url.searchParams.set('lang', selector.value);
    location.assign(url.href);
  });
}

function localizedProject(value, key = '') {
  if (Array.isArray(value)) return value.map(item => localizedProject(item, key));
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([field, item]) =>
      [field, localizedProject(item, key === 'skills' ? 'skillText' : field === 'title' && value.sketchId ? 'sketchTitle' : field)]));
  }
  const translatable = ['label', 'summary', 'status', 'text', 'heading', 'note', 'videoNote', 'skillText', 'sketchTitle'];
  return translatable.includes(key) && typeof value === 'string' ? catalogText[value] ?? value : value;
}

applyLanguage();

const disciplines = {
  ED: ['editing', 'Editing'],
  FI: ['filming', 'Filming'],
  MG: ['motion-graphic-design', 'Motion Graphic Design'],
  AN: ['animation', 'Animation'],
  CC: ['content-creation', 'Content Creation'],
  CD: ['creative-direction', 'Creative Direction'],
  AD: ['art-direction', 'Art Direction'],
};

const projectSkills = {
  ai: 'AI',
  'game-design': 'Game Design',
  'interactive-design': 'Interactive Design',
  'virtual-reality': 'Virtual Reality',
  illustration: 'Illustration',
  storyboarding: 'Storyboarding',
  'sound-design': 'Sound Design',
  'level-design': 'Level Design',
  'hardware-prototyping': 'Treadmill & Arduino',
  scriptwriting: 'Scriptwriting',
  'visual-design': 'Visual Design',
  'logo-design': 'Logo Design',
  rebranding: 'Rebranding',
  sketching: 'Sketching',
  acting: 'Acting',
  'visual-effects': 'Visual Effects',
  'colour-grading': 'Colour Grading',
  'augmented-reality': 'Augmented Reality',
  '3d-modelling': '3D Modelling',
  'concept-art': 'Concept Art',
};

const roles = {
  '': ['All roles', []],
  'creative-director': ['Creative Director / Art Director', ['CD', 'AD']],
  'content-creator': ['Senior Creative / Content Creator', ['CC']],
  'film-motion': ['Videographer / Editor / Motion Designer', ['FI', 'ED', 'MG']],
  'design-animation': ['Designer / Illustrator / Animator', ['AD', 'AN']],
  'creative-tech': ['Creative Tech / Interactive', []],
  'experiments-ai': ['Experiments & AI', []],
};

const profiles = {
  'content-creator': {
    title: "Content Creator",
    intro: "Social-first campaigns, short-form video and content built to work across channels. A selection of my work in concept, filming, editing and motion.",
    projects: ["lor-doubleshot", "hyrox", "babies-club", "localwave", "marathon", "redbull-powerflakes", "albert-heijn", "amazon-kerstwrapper"],
    cv: 'cv-direction',
  },
  'creative-lead': {
    title: "Creative Lead",
    intro: "Work where I helped shape the creative direction, bring teams around an idea and carry it through to production.",
    projects: ["dela", "secret-beauty-case", "bravilor", "alpenliebe-minions", "lor-doubleshot", "dotcontrol", "hyrox-padel", "babies-club"],
    cv: 'cv-direction',
  },
  'senior-creative': {
    title: "Senior Creative",
    intro: "Brand ideas made tangible through scripts, storyboards, prototypes and finished work across campaigns, film and interactive experiences.",
    projects: ["smint-wordsmint", "alpenliebe", "dotcontrol", "goldmedia", "runlike", "rumor-has-it", "hyrox-padel", "amazon-kerstwrapper"],
    cv: 'cv-creative',
  },
  'creative-director': {
    title: "Creative Director",
    intro: "Concept-led work where I helped define the direction. From the first pitch and visual world to the decisions that shaped the final campaign or experience.",
    projects: ["secret-beauty-case", "dela", "porsche", "bravilor", "alpenliebe-minions", "runlike", "miele", "smint-wordsmint"],
    cv: 'cv-direction',
  },
  'art-director': {
    title: "Art Director",
    intro: "Visual direction for campaigns, brands and experiences, from early sketches and storyboards to a visual language that holds together in production.",
    projects: ["quickfilter", "porsche", "loud", "atelier-warisan", "levelv", "desperados", "kornuit", "bushido"],
    cv: 'cv-direction',
  },
};

const profileName = new URLSearchParams(location.search).get('profile');
const profile = Object.hasOwn(profiles, profileName) ? profiles[profileName] : null;

const creativeTech = new Set([
  'nevana', 'orvel',
  'smint-wordsmint', 'runlike', 'perihelion', 'porsche', 'sparta', 'kia', 'korra',
  'heineken-case', 'adidas-nitrocharge', 'moviematch', 'gk-motion-tool', 'hyrox-padel', 'ai-sketches', 'puma-footlocker', 'rumor-has-it',
]);

const localPortfolio = location.protocol === 'file:' || ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
const publishedCuration = window.portfolioCuration || {};
const localCuration = localPortfolio ? readPortfolioData('project-curation', {}) : {};
const curation = {
  featured: publishedCuration.featured || [],
  featuredRotation: publishedCuration.featuredRotation || [],
  projects: { ...publishedCuration.projects, ...localCuration.projects },
  sketches: localCuration.sketches || publishedCuration.sketches || [],
  created: [...new Map([...(publishedCuration.created || []), ...(localCuration.created || [])].map(item => [item.id, item])).values()],
};
function resolveFeaturedOrder(base, groups) {
  const order = [...base];
  if (!groups.length) return order;
  let cycle = Math.floor(Math.random() * 10000);
  try {
    const key = 'gk-featured-work-cycle-v1';
    const previous = sessionStorage.getItem(key);
    const parsed = Number(previous);
    if (previous !== null && Number.isSafeInteger(parsed) && parsed >= 0) cycle = (parsed + 1) % 120000;
    sessionStorage.setItem(key, String(cycle));
  } catch {
    // Random first visit remains available when session storage is disabled.
  }
  groups.forEach((group, offset) => {
    const pool = group.filter(id => order.includes(id));
    if (pool.length < 2) return;
    const anchor = order.indexOf(group[0]);
    if (anchor < 0) return;
    const chosen = order.indexOf(pool[(cycle + offset) % pool.length]);
    if (chosen < 0 || chosen === anchor) return;
    [order[anchor], order[chosen]] = [order[chosen], order[anchor]];
  });
  return order;
}
const featuredOrder = new Map(resolveFeaturedOrder(curation.featured, profile ? [] : curation.featuredRotation).map((id, index) => [id, index]));
const curatedOrder = new Map(Object.keys(curation.projects).map((id, index) => [id, index]));
const projectRows = window.portfolioProjects.concat(curation.created.filter(item => !window.portfolioProjects.some(project => project.id === item.id)));
const projects = [...new Map(projectRows.map(project => {
  const config = curation.projects[project.id];
  const source = { ...project };
  if (config?.featuredInWork === true) source.featuredInWork = true;
  if (config?.cardLabel) source.cardLabel = config.cardLabel;
  if (config?.skills) source.skills = { ...source.skills, ...config.skills };
  const localized = language === 'en' ? source : localizedProject(source);
  if (config?.disciplines) localized.disciplines = config.disciplines.filter(code => Object.hasOwn(disciplines, code));
  localized.rating = Number(config?.rating) || 0;
  return [localized.id, localized];
})).values()];
const byId = new Map(projects.map(project => [project.id, project]));
const workSelection = profile ? profile.projects.map(id => byId.get(id)).filter(Boolean) : projects;
const visibilityLabels = { visible: 'Zichtbaar', hidden: 'Verborgen', 'coming-soon': 'Coming Soon' };
const publishedVisibility = window.portfolioVisibility || {};
const visibilityKey = 'gk-portfolio-visibility:' + location.pathname.replace(/\/index\.html$/, '/');
const localVisibility = readLocalVisibility();

const homepage = document.querySelector('#homepage');
const casePage = document.querySelector('#case-page');
const filters = document.querySelector('#discipline-filters');
const search = document.querySelector('#project-search');
const role = document.querySelector('#role-filter');
const skill = document.querySelector('#skill-filter');
const sort = document.querySelector('#project-sort');
const ratingFilter = document.querySelector('#rating-filter');
const reset = document.querySelector('#filter-reset');
const count = document.querySelector('#project-count');
const empty = document.querySelector('#empty-results');
const pagination = document.querySelector('#project-pagination');
const seeMore = document.querySelector('#projects-more');
const seeLess = document.querySelector('#projects-less');
const card = document.querySelector('#project-card');
const siteTitle = document.title;
const supportsYouTubeEmbed = ['http:', 'https:'].includes(location.protocol);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

const cards = new Map();
const filterButtons = new Map();
const filterValues = new Set(Object.values(disciplines).map(([value]) => value));
const sortValues = new Set([...sort.options].map(option => option.value));
const collator = new Intl.Collator(language, { sensitivity: 'base' });
let selectedDiscipline = '';
const initialProjectLimit = 12;
let projectLimit = initialProjectLimit;
let projectAnimations = [];
let activeCase = '';
let activeCaseVisibility = '';
let returnFocus;
let homeScroll = 0;
let casePreview;
let youtubeApi;
let caseMediaCleanup = [];
const thumbnailCycle = (() => {
  const first = Math.floor(Math.random() * 10000);
  try {
    const key = 'gk-portfolio-thumbnail-cycle';
    const previous = sessionStorage.getItem(key);
    const cycle = previous === null ? first : Number(previous) + 1;
    sessionStorage.setItem(key, String(cycle));
    return cycle;
  } catch {
    return first;
  }
})();

function element(tag, className = '', content = '') {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = tr(content);
  return node;
}

const suspendedArtworkSources = new WeakMap();
const artworkSelector = 'img, video[poster], video[data-artwork-poster]';

function assetUrl(path) {
  const url = path.split('/').map(encodeURIComponent).join('/');
  return /(?:^|\/)(?:media-)?______SKETCHES\//.test(path) ? url + '?art=20261213e' : url;
}

function suspendArtwork(node) {
  if (suspendedArtworkSources.has(node)) return;
  const attributes = node.matches('video') ? ['poster'] : ['srcset', 'src'];
  const sources = attributes.filter(name => node.hasAttribute(name)).map(name => [name, node.getAttribute(name)]);
  if (!sources.length) return;
  suspendedArtworkSources.set(node, sources);
  sources.forEach(([name]) => node.removeAttribute(name));
}

function syncArtworkVisibility(hidden = document.hidden) {
  for (const node of document.querySelectorAll(artworkSelector)) {
    if (hidden) {
      suspendArtwork(node);
      continue;
    }
    const sources = suspendedArtworkSources.get(node);
    if (!sources) continue;
    sources.forEach(([name, value]) => node.setAttribute(name, value));
    suspendedArtworkSources.delete(node);
  }
  document.documentElement.classList.toggle('artwork-suspended', hidden);
}

function link(text, href, className = '') {
  const node = element('a', className, text);
  node.href = href;
  return node;
}

function image(asset, { alt = asset.label, eager = false } = {}) {
  if (reducedMotion.matches && asset.poster) asset = asset.poster;
  const node = element('img');
  node.alt = alt;
  node.draggable = false;
  node.loading = eager ? 'eager' : 'lazy';
  node.decoding = 'async';
  if (asset.width && asset.height) {
    node.width = asset.width;
    node.height = asset.height;
  }
  node.src = assetUrl(asset.path);
  if (document.hidden) suspendArtwork(node);
  return node;
}

function projectHash(project) {
  return '#project/' + project.id;
}

function readLocalVisibility() {
  if (!localPortfolio) return {};
  try {
    const saved = JSON.parse(localStorage.getItem(visibilityKey));
    return Object.fromEntries(Object.entries(saved || {}).filter(([id, value]) =>
      byId.has(id) && Object.hasOwn(visibilityLabels, value)));
  } catch {
    return {};
  }
}

function visibility(project) {
  const state = localVisibility[project.id] ?? publishedVisibility[project.id];
  return Object.hasOwn(visibilityLabels, state) ? state : 'visible';
}

function disciplineNames(project) {
  return project.disciplines.map(code => tr(disciplines[code][1]));
}

function createCard(project) {
  const node = card.content.firstElementChild.cloneNode(true);
  node.href = projectHash(project);
  node.dataset.project = project.id;
  const preview = node.querySelector('.card-media');
  const comingSoon = visibility(project) === 'coming-soon';
  const variants = project.thumbnails?.filter(item =>
    !reducedMotion.matches || !(item.animated || /\.gif$/i.test(item.path)));
  const offset = [...project.id].reduce((sum, character) => sum + character.charCodeAt(0), 0);
  const cover = variants?.length ? variants[(thumbnailCycle + offset) % variants.length] : project.cover;
  if (cover) {
    const thumbnail = image(cover, { alt: '' });
    if (cover.thumbnailPosition) thumbnail.style.objectPosition = cover.thumbnailPosition;
    preview.append(thumbnail);
  } else {
    const placeholder = element('span', 'card-placeholder');
    placeholder.setAttribute('aria-hidden', 'true');
    preview.append(placeholder);
  }
  if (comingSoon) {
    node.classList.add('is-coming-soon');
    preview.append(element('span', 'coming-soon-badge', 'Coming Soon'));
  }
  node.querySelector('h4').textContent = project.title;
  const caption = node.querySelector('.card-copy p');
  const labels = disciplineNames(project).slice(0, 3);
  if (project.featuredInWork && project.collection === 'personal') labels.unshift(tr(project.cardLabel || 'Independent campaign'));
  if (project.skills?.ai) labels.push(tr(projectSkills.ai));
  for (const key of project.cardSkills || []) labels.push(tr(projectSkills[key]));
  caption.textContent = labels.join(' · ');
  caption.hidden = comingSoon || !caption.textContent;
  return node;
}

function setupColorClock() {
  const root = document.documentElement;
  const button = document.querySelector('#theme-button');
  const palettes = [
    [267, 327], [219, 274], [245, 308], [289, 224], [310, 193], [330, 32],
    [20, 349], [34, 313], [51, 10], [126, 48], [160, 76], [179, 132],
    [196, 159], [212, 171], [234, 187], [260, 209], [278, 234], [298, 26],
    [355, 29], [18, 46], [326, 279], [300, 193], [212, 301], [183, 250],
  ];
  let offset = 0;
  let timer;
  const apply = () => {
    clearTimeout(timer);
    const now = new Date();
    const index = (now.getHours() + offset) % palettes.length;
    const [main, second] = palettes[index];
    root.dataset.palette = String(index);
    root.style.setProperty('--hour-base', `hsl(${main} 30% 11%)`);
    root.style.setProperty('--hour-tint', `hsl(${main} 39% 27%)`);
    root.style.setProperty('--hour-accent', `hsl(${main} 76% 79%)`);
    root.style.setProperty('--hour-contrast', `hsl(${second} 78% 79%)`);
    const next = new Date(now);
    next.setMinutes(60, 0, 0);
    timer = setTimeout(apply, Math.max(100, next - now + 30));
  };
  button.addEventListener('click', () => {
    offset = (offset + 1) % palettes.length;
    apply();
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) apply();
  });
  apply();
}

function setupSiteMenu() {
  const header = document.querySelector('.site-header');
  const button = header.querySelector('.menu-toggle');
  const menu = header.querySelector('#site-menu');
  const compact = matchMedia('(max-width: 1260px)');
  const secondary = menu.querySelector(".studio-secondary");
  function setOpen(open) {
    if (!open) secondary.open = false;
    header.toggleAttribute('data-menu-open', open);
    button.setAttribute('aria-expanded', String(open));
  }
  header.classList.add('site-menu-ready');
  button.addEventListener('click', () => setOpen(button.getAttribute('aria-expanded') === 'false'));
  menu.addEventListener('click', event => {
    if (event.target.closest('a')) setOpen(false);
  });
  document.addEventListener('pointerdown', event => {
    if (!header.contains(event.target)) setOpen(false);
  });
  document.addEventListener('keydown', event => {
    if (!compact.matches || event.key !== 'Escape' || event.defaultPrevented ||
        !header.hasAttribute('data-menu-open') || document.querySelector('dialog[open]')) return;
    event.preventDefault();
    setOpen(false);
    button.focus({ preventScroll: true });
  });
  compact.addEventListener('change', () => setOpen(false));
  const searchForm = document.querySelector('#menu-search');
  const input = document.querySelector('#menu-search-input');
  searchForm.addEventListener('submit', event => {
    event.preventDefault();
    const query = input.value.trim();
    if (!query) return;
    if (profile) {
      const url = new URL(location.pathname, location.href);
      if (language !== 'en') url.searchParams.set('lang', language);
      url.searchParams.set('q', query);
      url.hash = 'work';
      location.assign(url.href);
      return;
    }
    if (location.hash !== '#work') history.pushState(null, '', '#work');
    clearProjectFilters();
    search.value = query;
    updateProjects();
    setOpen(false);
    renderRoute({ keepFilters: true });
    document.querySelector('#work').scrollIntoView();
    search.focus({ preventScroll: true });
  });
}

function setupPageProgress() {
  const rail = document.querySelector('.page-progress');
  let pending = false;
  function draw() {
    pending = false;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const progress = max > 0 ? Math.max(0, Math.min(100, Math.round(window.scrollY / max * 100))) : 0;
    rail.style.setProperty('--page-progress', progress + '%');
    rail.setAttribute('aria-valuenow', progress);
  }
  function schedule() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(draw);
  }
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  new ResizeObserver(schedule).observe(document.body);
  draw();
}

function animateSiteIcon() {
  const icon = document.querySelector('#site-icon');
  if (!icon || reducedMotion.matches || document.hidden || location.protocol === 'file:') return;
  const source = icon.getAttribute('href');
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const drawing = canvas.getContext('2d');
  if (!drawing) return;
  const artwork = new Image();
  artwork.addEventListener('load', () => {
    const start = performance.now();
    let last = -Infinity;
    function tick(now) {
      const progress = (now - start) / 850;
      if (progress >= 1 || document.hidden || reducedMotion.matches) {
        icon.href = source;
        return;
      }
      if (now - last >= 65) {
        last = now;
        const ease = progress * progress * (3 - 2 * progress);
        drawing.clearRect(0, 0, 64, 64);
        drawing.save();
        drawing.translate(32, 32);
        drawing.rotate(ease * Math.PI * 2);
        drawing.drawImage(artwork, -32, -32, 64, 64);
        drawing.restore();
        icon.href = canvas.toDataURL('image/png');
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }, { once: true });
  artwork.src = source;
}

function readFilters() {
  const params = new URLSearchParams(location.search);
  const discipline = params.get('discipline');
  const currentRole = params.get('role');
  const currentSkill = params.get('skill');
  const order = params.get('sort');
  selectedDiscipline = filterValues.has(discipline) ? discipline : '';
  search.value = params.get('q') || '';
  role.value = Object.hasOwn(roles, currentRole) ? currentRole : '';
  skill.value = Object.hasOwn(projectSkills, currentSkill) ? currentSkill : '';
  ratingFilter.value = ['3', '4', '5'].includes(params.get('rating')) ? params.get('rating') : '';
  sort.value = sortValues.has(order) ? order : 'featured';
}

function storeFilters() {
  const url = new URL(location.href);
  const state = {
    discipline: selectedDiscipline,
    q: search.value.trim(),
    role: role.value,
    skill: skill.value,
    rating: ratingFilter.value,
    sort: sort.value === 'featured' ? '' : sort.value,
  };
  Object.entries(state).forEach(([key, value]) => {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  });
  if (url.href === location.href) return;
  try {
    history.replaceState(history.state, '', url.href);
  } catch (error) {
    if (location.protocol !== 'file:' || error.name !== 'SecurityError') throw error;
  }
}

function searchText(text) {
  return text.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/[’']/g, '').replace(/[\W_]+/gu, ' ').trim();
}

function matches(project, query) {
  if (visibility(project) === 'hidden') return false;
  if (ratingFilter.value && project.rating < Number(ratingFilter.value)) return false;
  if (selectedDiscipline && !project.disciplines.some(code => disciplines[code][0] === selectedDiscipline)) return false;
  if (role.value === 'creative-tech' && !creativeTech.has(project.id)) return false;
  if (role.value === 'experiments-ai' && !creativeTech.has(project.id) && !project.skills?.ai) return false;
  if (skill.value && !Object.hasOwn(project.skills || {}, skill.value)) return false;
  const [, selectedRoles] = roles[role.value];
  if (selectedRoles.length && !project.disciplines.some(code => selectedRoles.includes(code))) return false;
  const skills = Object.keys(project.skills || {}).flatMap(key => [projectSkills[key], tr(projectSkills[key])]);
  const haystack = searchText([project.title, project.sourceFolder, project.summary, ...disciplineNames(project), ...skills].join(' '));
  return query.every(word => haystack.includes(word));
}

function showCollection(name, results) {
  const grid = document.querySelector('#' + name + '-projects');
  grid.replaceChildren(...results.map(project => {
    if (!cards.has(project.id)) cards.set(project.id, createCard(project));
    return cards.get(project.id);
  }));
  grid.parentElement.hidden = results.length === 0;
}

function matchingProjects(query = searchText(search.value).split(/\s+/).filter(Boolean)) {
  const visible = workSelection.filter(project => matches(project, query));
  if (sort.value === 'featured' && !profile) {
    visible.sort(compareFeatured);
  } else if (sort.value !== 'featured') {
    const direction = sort.value === 'title-desc' ? -1 : 1;
    visible.sort((a, b) => direction * collator.compare(a.title, b.title));
  }
  return visible;
}

function isSelectedWork(project) { return project.collection === 'commercial' || project.featuredInWork === true; }

function renderProjects() {
  cancelProjectAnimations();
  seeMore.disabled = seeLess.disabled = false;
  filterButtons.forEach((button, value) => button.setAttribute('aria-pressed', String(value === selectedDiscipline)));
  const query = searchText(search.value).split(/\s+/).filter(Boolean);
  const visible = matchingProjects(query);
  projectLimit = Math.min(projectLimit, Math.max(initialProjectLimit, visible.length));
  const shown = visible.slice(0, projectLimit);
  showCollection('commercial', shown.filter(isSelectedWork));
  showCollection('personal', shown.filter(project => project.collection === 'personal' && !isSelectedWork(project)));
  seeMore.hidden = shown.length >= visible.length;
  seeLess.hidden = shown.length <= initialProjectLimit;
  pagination.hidden = seeMore.hidden && seeLess.hidden;
  count.textContent = shown.length < visible.length
    ? format('{shown} of {total} projects', { shown: shown.length, total: visible.length })
    : format(visible.length === 1 ? '{count} project' : '{count} projects', { count: visible.length });
  empty.hidden = visible.length > 0;
  reset.hidden = !query.length && !selectedDiscipline && !role.value && !skill.value && !ratingFilter.value && sort.value === 'featured';
  const drawer = document.querySelector('#work-filter-drawer');
  if (drawer && !reset.hidden) drawer.open = true;
}

function cancelProjectAnimations() {
  projectAnimations.forEach(animation => animation.cancel());
  projectAnimations = [];
}

function visibleProjectCards() {
  return [...document.querySelectorAll('#commercial-projects .work-card, #personal-projects .work-card')];
}

function animateProjectCards(cards, entering, { duration = entering ? 275 : 205, stagger = entering ? 32 : 26 } = {}) {
  if (reducedMotion.matches || !cards[0]?.animate) return [];
  const keyframes = entering
    ? [{ opacity: 0, translate: '0 9px' }, { opacity: 1, translate: '0 0' }]
    : [{ opacity: 1, translate: '0 0' }, { opacity: 0, translate: '0 5px' }];
  projectAnimations = cards.map((card, index) => card.animate(keyframes, {
    duration,
    delay: index * stagger,
    easing: entering ? 'cubic-bezier(0.22, 1, 0.36, 1)' : 'cubic-bezier(0.4, 0, 0.75, 0.35)',
    fill: entering ? 'backwards' : 'both',
  }));
  return projectAnimations;
}

function showMoreProjects() {
  const previousLimit = projectLimit;
  projectLimit += 12;
  renderProjects();
  const added = new Set(matchingProjects().slice(previousLimit, projectLimit).map(project => project.id));
  const newCards = visibleProjectCards().filter(card => added.has(card.dataset.project));
  animateProjectCards(newCards, true);
  newCards[0]?.focus();
}

async function showFewerProjects() {
  const nextLimit = Math.max(initialProjectLimit, projectLimit - 6);
  const removed = new Set(matchingProjects().slice(nextLimit, projectLimit).map(project => project.id));
  const leaving = visibleProjectCards().filter(card => removed.has(card.dataset.project)).reverse();
  cancelProjectAnimations();
  const animations = animateProjectCards(leaving, false);
  if (animations.length) {
    seeMore.disabled = seeLess.disabled = true;
    await Promise.allSettled(animations.map(animation => animation.finished));
    if (animations !== projectAnimations) return;
  }
  projectLimit = nextLimit;
  renderProjects();
  (seeLess.hidden ? seeMore : seeLess).focus();
}

function revealPersonalProjects() {
  const first = matchingProjects().findIndex(project => project.collection === 'personal' && !isSelectedWork(project));
  if (first < 0 || first < projectLimit) return;
  projectLimit = first + 1;
  renderProjects();
}

function compareFeatured(a, b) {
  return (featuredOrder.get(a.id) ?? featuredOrder.size) - (featuredOrder.get(b.id) ?? featuredOrder.size) ||
    b.rating - a.rating ||
    (curatedOrder.get(a.id) ?? curatedOrder.size) - (curatedOrder.get(b.id) ?? curatedOrder.size);
}

function clearProjectFilters() {
  selectedDiscipline = '';
  search.value = role.value = skill.value = ratingFilter.value = '';
  sort.value = 'featured';
}

function updateProjects() {
  projectLimit = initialProjectLimit;
  storeFilters();
  renderProjects();
}

async function transitionProjectFilters() {
  cancelProjectAnimations();
  storeFilters();
  const currentCards = visibleProjectCards();
  const currentIds = new Set(currentCards.map(card => card.dataset.project));
  const nextIds = new Set(matchingProjects().slice(0, initialProjectLimit).map(project => project.id));
  const leaving = currentCards.filter(card => !nextIds.has(card.dataset.project)).reverse();
  const exit = animateProjectCards(leaving, false, {
    duration: 150,
    stagger: Math.min(20, 110 / Math.max(1, leaving.length - 1)),
  });
  if (exit.length) {
    seeMore.disabled = seeLess.disabled = true;
    await Promise.allSettled(exit.map(animation => animation.finished));
    if (exit !== projectAnimations) return;
  }
  projectLimit = initialProjectLimit;
  renderProjects();
  const entering = visibleProjectCards().filter(card => !currentIds.has(card.dataset.project));
  animateProjectCards(entering, true, {
    duration: 240,
    stagger: Math.min(24, 132 / Math.max(1, entering.length - 1)),
  });
}

function setupWork() {
  const focus = document.querySelector('#portfolio-focus');
  const views = [['', 'Creative Studio · All work'], ...Object.entries(profiles).map(([id, view]) => [id, view.title])];
  for (const [value, name] of views) {
    const option = element('option', '', name);
    option.value = value;
    focus.append(option);
  }
  focus.value = profile ? profileName : '';
  focus.addEventListener('change', () => {
    const url = new URL(location.pathname, location.href);
    if (language !== 'en') url.searchParams.set('lang', language);
    if (focus.value) url.searchParams.set('profile', focus.value);
    else url.hash = 'work';
    location.assign(url.href);
  });
  [['', 'All work'], ...Object.values(disciplines)].forEach(([value, name]) => {
    const button = element('button', 'discipline-chip', name);
    button.type = 'button';
    button.addEventListener('click', () => {
      selectedDiscipline = value === selectedDiscipline ? '' : value;
      transitionProjectFilters();
    });
    filterButtons.set(value, button);
    filters.append(button);
  });
  Object.entries(roles).forEach(([value, [name]]) => {
    const option = element('option', '', name);
    option.value = value;
    role.append(option);
  });
  Object.entries(projectSkills).forEach(([value, name]) => {
    const option = element('option', '', name);
    option.value = value;
    skill.append(option);
  });
  search.addEventListener('input', transitionProjectFilters);
  role.addEventListener('change', transitionProjectFilters);
  skill.addEventListener('change', transitionProjectFilters);
  sort.addEventListener('change', transitionProjectFilters);
  ratingFilter.addEventListener('change', transitionProjectFilters);
  seeMore.addEventListener('click', showMoreProjects);
  seeLess.addEventListener('click', showFewerProjects);
  reset.addEventListener('click', () => {
    clearProjectFilters();
    transitionProjectFilters();
    filterButtons.get('').focus();
  });
}

function setupProfile() {
  if (!profile) return;
  const hero = document.querySelector('.hero');
  hero.classList.add('profile-hero');
  hero.querySelector('.hero-byline').hidden = true;
  hero.querySelector('#headline').textContent = tr(profile.title);
  hero.querySelector('.hero-sub').textContent = tr(profile.intro);
  const cvLink = document.querySelector('#profile-cv-link');
  cvLink.href = '#' + profile.cv;
  cvLink.hidden = false;
  const url = new URL(location.pathname, location.href);
  if (language !== 'en') url.searchParams.set('lang', language);
  url.hash = 'personal-universe';
  document.querySelector('.nav a[href="#personal-universe"]').href = url.href;
}


function renderHero() {
  const art = document.querySelector('#hero-art');
  if (profile) {
    art.hidden = true;
    renderShowreel();
    return;
  }
  art.querySelectorAll('.photo').forEach(photo => photo.remove());
  renderShowreel();
  if (!document.querySelector('#home-showreel').hidden) return;
  const featured = projects
    .filter(project => project.cover && visibility(project) !== 'hidden')
    .sort(compareFeatured)
    .slice(0, 3);
  featured.forEach((project, index) => {
    const photo = link('', projectHash(project), 'photo photo-' + ['a', 'b', 'c'][index]);
    const comingSoon = visibility(project) === 'coming-soon';
    photo.setAttribute('aria-label', project.title + (comingSoon ? ' — ' + tr('Coming Soon') : ''));
    photo.append(image(comingSoon ? project.cover : project.keyVisual || project.cover, { alt: '', eager: true }));
    if (comingSoon) {
      photo.classList.add('is-coming-soon');
      photo.append(element('span', 'coming-soon-badge', 'Coming Soon'));
    }
    art.append(photo);
  });
  art.hidden = !featured.length;
  renderShowreel();
}

function renderShowreel() {
  const project = byId.get('showreel');
  const showreel = document.querySelector('#showreel-link');
  const mount = document.querySelector('#home-showreel');
  const state = visibility(project);
  const display = !profile && !activeCase && state === 'visible' && project.videos.length > 0;
  showreel.hidden = Boolean(profile) || state === 'hidden';
  showreel.textContent = tr(state === 'coming-soon' ? 'Showreel · Coming Soon' : 'Showreel');
  mount.hidden = !display;
  const fallback = document.querySelector('#hero-art');
  fallback.hidden = display || Boolean(profile) || !fallback.querySelector('.photo');
}

function setupVisibilitySettings() {
  if (!localPortfolio) return;
  const triggers = document.querySelectorAll('[data-project-settings]');
  const dialog = document.querySelector('#project-settings');
  const settingsSearch = document.querySelector('#project-settings-search');
  const list = document.querySelector('#project-settings-list');
  const noResults = document.querySelector('#project-settings-empty');
  const message = document.querySelector('#project-settings-message');
  const exportButton = document.querySelector('#project-settings-export');
  const create = document.querySelector('#curation-create');
  document.querySelector('#save-requests-export').addEventListener('click', exportSaveRequests);

  function saveCuration() {
    message.textContent = tr(writePortfolioData('project-curation', curation)
      ? 'Saved on this device.' : 'The browser could not save these changes. Export them to keep them.');
  }

  function editCuration(project, patch) {
    if (!curatedOrder.has(project.id)) curatedOrder.set(project.id, curatedOrder.size);
    curation.projects[project.id] = { ...curation.projects[project.id], ...patch };
    Object.assign(project, patch);
    cards.delete(project.id);
    saveCuration();
    renderProjects();
    renderHero();
  }

  function curationControls(project) {
    const controls = element('div', 'curation-controls');
    const ratingLabel = element('label', '', 'Project rating');
    const rating = element('select');
    for (let value = 0; value <= 5; value++) {
      const option = element('option', '', value ? format('{count} / 5 stars', { count: value }) : 'No rating');
      option.value = value;
      rating.append(option);
    }
    rating.value = project.rating;
    rating.addEventListener('change', () => editCuration(project, { rating: Number(rating.value) }));
    ratingLabel.append(rating);
    const categories = element('fieldset');
    categories.append(element('legend', '', 'Disciplines'));
    for (const [code, [, name]] of Object.entries(disciplines)) {
      const label = element('label', '', name);
      const choice = element('input');
      choice.type = 'checkbox';
      choice.checked = project.disciplines.includes(code);
      choice.addEventListener('change', () => {
        const values = new Set(project.disciplines);
        if (choice.checked) values.add(code);
        else values.delete(code);
        editCuration(project, { disciplines: [...values] });
      });
      label.prepend(choice);
      categories.append(label);
    }
    controls.append(ratingLabel, categories);
    return controls;
  }

  function setVisibility(project, state) {
    localVisibility[project.id] = state;
    try {
      localStorage.setItem(visibilityKey, JSON.stringify(localVisibility));
      message.textContent = format('{project} · {state}. Lokaal opgeslagen.', { project: project.title, state: tr(visibilityLabels[state]) });
    } catch {
      message.textContent = tr('De browser kan dit niet bewaren. Exporteer om je wijzigingen te behouden.');
    }
    cards.delete(project.id);
    renderProjects();
    renderHero();
    renderRoute();
  }

  function renderSettingsList() {
    const terms = searchText(settingsSearch.value).split(/\s+/).filter(Boolean);
    const matching = [...projects].sort((a, b) => collator.compare(a.title, b.title)).filter(project => {
      const name = searchText([project.title, project.sourceFolder].join(' '));
      return terms.every(term => name.includes(term));
    });
    noResults.hidden = matching.length > 0;
    list.replaceChildren(...matching.map(project => {
      const row = element('li', 'settings-row');
      const label = element('label', 'settings-name', project.title);
      const select = element('select', 'settings-status');
      select.id = 'visibility-' + project.id;
      label.htmlFor = select.id;
      if (project.sourceFolder) {
        const folder = element('span', 'settings-folder', project.sourceFolder);
        folder.id = select.id + '-folder';
        select.setAttribute('aria-describedby', folder.id);
        label.append(folder);
      }
      for (const [value, name] of Object.entries(visibilityLabels)) {
        const option = element('option', '', name);
        option.value = value;
        select.append(option);
      }
      select.value = visibility(project);
      select.addEventListener('change', () => setVisibility(project, select.value));
      row.append(label, select, curationControls(project));
      return row;
    }));
  }

  triggers.forEach(trigger => {
    trigger.hidden = false;
    trigger.addEventListener('click', () => {
      renderSettingsList();
      dialog.showModal();
    });
  });
  settingsSearch.addEventListener('input', renderSettingsList);
  create.addEventListener('submit', event => {
    event.preventDefault();
    const data = new FormData(create);
    const title = data.get('title').trim();
    const summary = data.get('summary').trim();
    const id = searchText(title).replaceAll(' ', '-');
    if (!id || !summary || byId.has(id)) {
      message.textContent = tr('Enter a unique project title and a description.');
      return;
    }
    const record = {
      id, title, summary, collection: data.get('collection') === 'personal' ? 'personal' : 'commercial',
      disciplines: [], gallery: [], videos: [],
    };
    const project = { ...record, rating: 0 };
    curation.created.push(record);
    projects.push(project);
    byId.set(id, project);
    saveCuration();
    create.reset();
    settingsSearch.value = title;
    renderSettingsList();
    renderProjects();
  });
  document.querySelector('#curation-export').addEventListener('click', () => {
    const payload = new Blob(['window.portfolioCuration = ', JSON.stringify(curation, null, 2), ';\n'],
      { type: 'text/javascript;charset=utf-8' });
    const url = URL.createObjectURL(payload);
    const download = link('', url);
    download.download = 'project-curation.js';
    dialog.append(download);
    download.click();
    download.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    message.textContent = tr('Replace project-curation.js with this export to publish your changes.');
  });
  exportButton.addEventListener('click', () => {
    const states = Object.fromEntries(projects
      .filter(project => visibility(project) !== 'visible')
      .map(project => [project.id, visibility(project)]));
    const file = new Blob(['window.portfolioVisibility = ', JSON.stringify(states, null, 2), ';\n'],
      { type: 'text/javascript;charset=utf-8' });
    const url = URL.createObjectURL(file);
    const download = link('', url);
    download.download = 'project-visibility.js';
    dialog.append(download);
    download.click();
    download.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    message.textContent = tr('Vervang project-visibility.js in de websitemap door het gedownloade bestand.');
  });
}

function mediaSection(title) {
  const section = element('section', 'case-section');
  const grid = element('div', 'case-media-grid');
  section.append(element('h2', '', title), grid);
  return [section, grid];
}

function youtubeId({ youtube }) {
  const url = new URL(youtube);
  return url.searchParams.get('v') || url.pathname.split('/').filter(Boolean).at(-1);
}

function youtubeFrame(item, { preview = false, opening = false, showreel = false } = {}) {
  const id = youtubeId(item);
  const url = new URL('https://www.youtube.com/embed/' + id);
  url.search = new URLSearchParams({ playsinline: '1', rel: '0' });
  if (preview) {
    Object.entries({ enablejsapi: '1', origin: location.origin,
      ...(item.endSeconds === undefined ? { loop: '1', playlist: id } : {}) })
      .forEach(([key, value]) => url.searchParams.set(key, value));
  }
  if (opening && preview) url.searchParams.set('controls', '0');
  if (showreel) {
    url.searchParams.set('controls', '0');
    url.searchParams.set('disablekb', '1');
    url.searchParams.set('fs', '0');
    url.searchParams.set('cc_load_policy', '0');
  }
  if (item.startSeconds !== undefined && (opening || item.endSeconds !== undefined)) url.searchParams.set('start', item.startSeconds);
  if (item.endSeconds !== undefined) url.searchParams.set('end', item.endSeconds);
  const frame = element('iframe', 'youtube-player');
  frame.title = item.label;
  frame.src = url.href;
  frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  frame.allowFullscreen = true;
  frame.referrerPolicy = 'strict-origin-when-cross-origin';
  if (showreel) {
    frame.tabIndex = -1;
    frame.setAttribute('aria-hidden', 'true');
    frame.allowFullscreen = false;
  }
  return frame;
}

function watchOnYouTube(item) {
  const url = new URL(item.youtube);
  if (item.endSeconds !== undefined) url.searchParams.set('t', item.startSeconds + 's');
  const watch = link('Watch on YouTube', url.href, 'video-file');
  watch.setAttribute('aria-label', format('Watch {video} on YouTube', { video: item.label }));
  watch.target = '_blank';
  watch.rel = 'noopener';
  return watch;
}

function loadYouTubeApi() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  youtubeApi ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    const timer = setTimeout(fail, 12000);
    function fail() {
      clearTimeout(timer);
      script.remove();
      reject(new Error('YouTube player unavailable'));
    }
    window.onYouTubeIframeAPIReady = () => {
      clearTimeout(timer);
      resolve(window.YT);
    };
    script.src = 'https://www.youtube.com/iframe_api';
    script.onerror = fail;
    document.head.append(script);
  }).catch(error => {
    youtubeApi = null;
    throw error;
  });
  return youtubeApi;
}

const scrollPlayers = new Map();
let playingStage;
const playbackMinimum = 0.51;
const scrollVideoObserver = new IntersectionObserver(entries => {
  for (const entry of entries) {
    const stage = scrollPlayers.get(entry.target);
    if (!stage) continue;
    stage.ratio = entry.intersectionRatio;
    if (stage.ratio < playbackMinimum) stage.pausedByViewer = false;
  }
  updateScrollPlayback();
}, { threshold: [0, playbackMinimum, 0.75, 1] });

function selectScrollStage(stage, manual = false) {
  if (playingStage !== stage) {
    const previous = playingStage;
    playingStage = stage;
    previous?.pause();
    stage?.play(manual);
  } else if (manual) {
    stage?.play(true);
  }
}

function updateScrollPlayback() {
  if (document.hidden) {
    selectScrollStage(undefined);
    return;
  }
  if (playingStage?.ratio >= playbackMinimum) return;
  const next = reducedMotion.matches ? undefined : [...scrollPlayers.values()]
    .find(stage => stage.ratio >= playbackMinimum && !stage.pausedByViewer);
  selectScrollStage(next);
}

function observeScrollVideo(screen, handlers) {
  const stage = { ratio: 0, pausedByViewer: false, ...handlers };
  scrollPlayers.set(screen, stage);
  scrollVideoObserver.observe(screen);
  return {
    play() {
      stage.pausedByViewer = false;
      selectScrollStage(stage, true);
    },
    markPaused() {
      if (playingStage === stage && stage.ratio >= playbackMinimum) stage.pausedByViewer = true;
    },
    isSelected() { return playingStage === stage && !document.hidden; },
    destroy() {
      scrollVideoObserver.unobserve(screen);
      scrollPlayers.delete(screen);
      if (playingStage === stage) selectScrollStage(undefined);
    },
  };
}

document.addEventListener('visibilitychange', updateScrollPlayback);

function motionStage(item, poster, { opening = true, showreel = false } = {}) {
  const kind = opening ? 'opening-media' : 'video-figure';
  const node = element('figure', 'motion-stage ' + kind + (item.portrait && !opening ? ' portrait-film' : ''));
  const screen = element('div', 'motion-screen');
  if (!opening && item.aspectRatio) screen.style.aspectRatio = item.aspectRatio;
  const button = element('button', 'motion-play', opening ? 'Play preview' : 'Play video');
  const caption = element('figcaption', 'motion-caption');
  const status = element('span', 'motion-status');
  const toggle = motionToggle();
  status.setAttribute('role', 'status');
  if (showreel) {
    node.classList.add('showreel-stage');
    node.setAttribute('aria-label', tr('Showreel preview'));
    caption.append(status);
  } else caption.append(element('span', '', item.label), watchOnYouTube(item), status);
  if (opening) caption.insertBefore(toggle, status);
  node.append(screen, caption);
  let frame;
  let player;
  let ready = false;
  let starting = false;
  let destroyed = false;
  let played = false;
  let blocked = false;
  let revealTimer;
  let clipTimer;
  const clip = item.endSeconds !== undefined ? {
    videoId: youtubeId(item),
    startSeconds: item.startSeconds,
    endSeconds: item.endSeconds,
  } : null;

  if (poster) screen.append(image(poster, { alt: '', eager: opening }));
  if (!supportsYouTubeEmbed) {
    if (!opening) screen.hidden = true;
    return { node, destroy() {} };
  }

  button.type = 'button';
  if (!showreel) screen.append(button);
  const visibility = observeScrollVideo(screen, {
    play: start,
    pause: () => player?.pauseVideo?.(),
  });
  button.addEventListener('click', visibility.play);
  toggle.addEventListener('click', () => {
    if (toggle.dataset.playing === 'true') player.pauseVideo();
    else visibility.play();
  });

  function fallback() {
    if (destroyed) return;
    clearInterval(clipTimer);
    clearTimeout(revealTimer);
    player?.destroy();
    frame?.remove();
    player = undefined;
    frame = undefined;
    ready = false;
    blocked = true;
    button.hidden = false;
    toggle.hidden = true;
    status.textContent = showreel ? '' : tr('Embed unavailable. You can try the link below.');
  }

  async function start(manual = false) {
    if (destroyed || starting || (blocked && !manual)) return;
    if (ready) {
      player.playVideo();
      return;
    }
    if (frame) return;
    starting = true;
    try {
      const api = await loadYouTubeApi();
      if (destroyed || !visibility.isSelected()) return;
      frame = youtubeFrame(item, { preview: true, opening, showreel });
      if (opening) frame.classList.add('youtube-priming');
      screen.append(frame);
      button.hidden = true;
      status.textContent = '';
      player = new api.Player(frame, {
        events: {
          onReady({ target }) {
            if (destroyed) return;
            ready = true;
            target.mute();
            if (opening && !showreel) {
              const slow = target.getAvailablePlaybackRates().filter(rate => rate < 1).at(-1);
              if (slow) target.setPlaybackRate(slow);
              toggle.hidden = false;
            }
            if (showreel) toggle.hidden = false;
            if (clip) {
              if (visibility.isSelected()) target.loadVideoById(clip);
              else target.cueVideoById(clip);
            } else if (visibility.isSelected()) target.playVideo();
          },
          onStateChange({ data, target }) {
            if (destroyed) return;
            clearInterval(clipTimer);
            clearTimeout(revealTimer);
            if (data === api.PlayerState.PLAYING) {
              played = true;
              button.hidden = true;
              if (opening) {
                revealTimer = setTimeout(() => frame?.classList.remove('youtube-priming'), 230);
                updateMotionToggle(toggle, true);
              }
              if (clip) {
                clipTimer = setInterval(() => {
                  const time = target.getCurrentTime();
                  if (visibility.isSelected() && time >= clip.endSeconds) {
                    clearInterval(clipTimer);
                    target.loadVideoById(clip);
                  }
                }, 180);
              }
            }
            if (clip && data === api.PlayerState.ENDED && visibility.isSelected()) {
              target.loadVideoById(clip);
              return;
            }
            if (data === api.PlayerState.PAUSED || data === api.PlayerState.ENDED) {
              if (opening) {
                frame?.classList.add('youtube-priming');
                updateMotionToggle(toggle, false);
              }
              if (played && data === api.PlayerState.PAUSED) visibility.markPaused();
            }
          },
          onAutoplayBlocked() {
            if (!showreel) button.hidden = false;
            if (opening) toggle.hidden = false;
          },
          onError: fallback,
        },
      });
    } catch {
      if (clip || opening) fallback();
      else if (!destroyed && visibility.isSelected()) {
        frame = youtubeFrame(item, { opening });
        screen.append(frame);
        button.hidden = true;
      }
    } finally {
      starting = false;
    }
  }

  return { node, destroy() {
    destroyed = true;
    clearInterval(clipTimer);
    clearTimeout(revealTimer);
    visibility.destroy();
    player?.destroy();
    frame?.remove();
  } };
}

function motionToggle() {
  const button = element('button', 'btn outline motion-toggle', 'Play preview');
  button.type = 'button';
  button.hidden = true;
  return button;
}

function updateMotionToggle(button, playing) {
  button.dataset.playing = String(playing);
  button.textContent = tr(playing ? 'Pause preview' : 'Play preview');
}

function localMotionStage(item, poster, { opening = true } = {}) {
  const node = element('figure', 'motion-stage ' + (opening ? 'opening-media' : 'video-figure'));
  const screen = element('div', 'motion-screen');
  const video = element('video', 'local-project-video');
  video.controls = !opening;
  video.playsInline = true;
  video.defaultMuted = true;
  video.muted = true;
  video.loop = true;
  video.preload = 'metadata';
  video.setAttribute('aria-label', item.label);
  if (poster) {
    video.poster = assetUrl(poster.path);
    video.dataset.artworkPoster = '';
    if (document.hidden) suspendArtwork(video);
  }
  video.src = assetUrl(item.path);
  screen.append(video);
  const caption = element('figcaption', 'motion-caption');
  caption.append(element('span', '', item.label));
  node.append(screen, caption);
  if (opening) video.addEventListener('loadedmetadata', () => { video.playbackRate = 0.75; });
  const visibility = observeScrollVideo(screen, {
    play: () => video.play().catch(() => {}),
    pause: () => video.pause(),
  });
  if (opening) {
    const toggle = motionToggle();
    toggle.hidden = false;
    caption.append(toggle);
    toggle.addEventListener('click', () => {
      if (video.paused) visibility.play();
      else video.pause();
    });
    video.addEventListener('play', () => updateMotionToggle(toggle, true));
    video.addEventListener('pause', () => updateMotionToggle(toggle, false));
  }
  video.addEventListener('pause', visibility.markPaused);
  video.addEventListener('error', () => {
    visibility.destroy();
    if (poster) screen.replaceChildren(image(poster, { eager: true }));
    else video.remove();
    caption.textContent = tr('Local video unavailable');
  });
  return { node, destroy() {
    visibility.destroy();
    video.pause();
    video.removeAttribute('src');
    video.load();
  } };
}

function videoFigure(item) {
  if (!item.externalOnly) {
    const stage = motionStage(item, item.poster, { opening: false });
    caseMediaCleanup.push(stage.destroy);
    return stage.node;
  }
  const figure = element('figure', 'video-figure');
  if (item.poster) figure.append(image(item.poster));
  figure.append(element('figcaption', '', item.label), watchOnYouTube(item));
  return figure;
}

function clearCaseMedia() {
  casePreview?.destroy();
  casePreview = null;
  caseMediaCleanup.forEach(cleanup => cleanup());
  caseMediaCleanup = [];
}

function addGallery(grid, assets) {
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-entering');
      reveal.unobserve(entry.target);
    }
  }, { threshold: 0.12 });
  caseMediaCleanup.push(() => reveal.disconnect());
  assets.forEach((item, index) => {
    const wide = item.wide ?? (item.width / item.height > 1.6 && index % 4 === 0);
    const figure = element('figure', wide ? 'wide-visual' : '');
    const visual = image(item);
    visual.classList.add('gallery-image');
    if (item.url) {
      const website = link('', item.url);
      website.target = '_blank';
      website.rel = 'noopener';
      website.append(visual);
      figure.append(website);
    } else {
      figure.append(visual);
    }
    figure.append(element('figcaption', '', item.label));
    grid.append(figure);
    reveal.observe(visual);
  });
}

function renderPitchRoute(route, index, videos) {
  const section = element('section', 'case-section pitch-route');
  if (route.note) section.classList.add('pitch-route-developed');
  const heading = element('div', 'pitch-route-heading');
  heading.append(element('p', 'pitch-route-number', format('Route {number}', { number: index + 1 })), element('h2', '', route.title));
  if (route.note) heading.append(element('p', 'pitch-route-note', route.note));
  section.append(heading, element('p', 'pitch-route-summary', route.summary));

  const [feature, ...studies] = route.gallery;
  if (feature) {
    const keyVisual = element('div', 'case-media-grid pitch-route-feature');
    addGallery(keyVisual, [feature]);
    section.append(keyVisual);
  }
  const films = route.videoIds.map(id => videos.get(id)).filter(Boolean);
  const localFilms = localPortfolio ? route.localVideos || [] : [];
  if (films.length || localFilms.length) {
    const players = element('div', 'case-media-grid pitch-route-films');
    films.forEach(item => players.append(videoFigure(item)));
    localFilms.forEach(item => {
      const stage = localMotionStage(item, feature, { opening: false });
      caseMediaCleanup.push(stage.destroy);
      players.append(stage.node);
    });
    section.append(players);
  }
  if (studies.length) {
    const grid = element('div', 'case-media-grid pitch-route-studies');
    addGallery(grid, studies);
    section.append(grid);
  }
  for (const group of route.galleryGroups || []) {
    const subgroup = element('section', 'pitch-route-group');
    const grid = element('div', 'case-media-grid pitch-route-studies');
    addGallery(grid, group.gallery);
    subgroup.append(element('h3', '', group.title), grid);
    section.append(subgroup);
  }
  return section;
}

const sketchGroups = [
  ['colour', 'Full colour'],
  ['partial', 'Touches of colour'],
  ['monochrome', 'Black & white'],
];

function readPortfolioData(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem('gk-' + key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function writePortfolioData(key, data) {
  try {
    localStorage.setItem('gk-' + key, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

function sketchFeedback(sketch) {
  const details = element('details', 'sketch-feedback');
  details.append(element('summary', '', 'Rating & comments'));
  details.addEventListener('toggle', () => {
    if (!details.open || details.children.length > 1) return;
    const key = 'feedback-' + sketch.sketchId;
    const feedback = readPortfolioData(key, { rating: '', comments: [] });
    const form = element('form');
    const rating = element('select');
    const ratingLabel = element('label', '', 'Your rating');
    for (let stars = 0; stars <= 5; stars++) {
      const option = element('option', '', stars ? format('{count} / 5 stars', { count: stars }) : 'Choose a rating');
      option.value = stars || '';
      rating.append(option);
    }
    rating.value = feedback.rating;
    ratingLabel.append(rating);
    const commentLabel = element('label', '', 'Your comment');
    const comment = element('textarea');
    comment.rows = 3;
    comment.maxLength = 500;
    commentLabel.append(comment);
    const submit = element('button', 'btn outline', 'Save feedback on this device');
    submit.type = 'submit';
    const status = element('p', 'sketch-feedback-status');
    status.setAttribute('role', 'status');
    const comments = element('ol', 'sketch-comments');
    const empty = element('p', '', 'No comments on this device yet.');
    const more = element('button', 'discipline-chip', 'Show more comments');
    more.type = 'button';
    let visibleComments = 4;
    function renderComments() {
      comments.replaceChildren(...feedback.comments.slice(0, visibleComments).map(text => {
        const row = element('li');
        row.textContent = text;
        return row;
      }));
      empty.hidden = feedback.comments.length > 0;
      more.hidden = feedback.comments.length <= visibleComments;
    }
    more.addEventListener('click', () => {
      const firstAdded = visibleComments;
      visibleComments += 4;
      renderComments();
      comments.children[firstAdded]?.setAttribute('tabindex', '-1');
      comments.children[firstAdded]?.focus();
    });
    form.append(ratingLabel, commentLabel, submit, status);
    form.addEventListener('submit', event => {
      event.preventDefault();
      const text = comment.value.trim();
      const next = { rating: rating.value, comments: text ? [text, ...feedback.comments] : feedback.comments };
      if (!writePortfolioData(key, next)) {
        status.textContent = tr('Your browser could not save this feedback.');
        return;
      }
      Object.assign(feedback, next);
      status.textContent = tr('Saved on this device.');
      comment.value = '';
      renderComments();
    });
    details.append(form, empty, comments, more);
    renderComments();
  });
  return details;
}

function sketchImage(item, eager = false) {
  const photo = image(item, { alt: item.text || item.title, eager });
  photo.draggable = false;
  photo.dataset.sketchTitle = item.title;
  photo.dataset.sketchId = item.sketchId;
  return photo;
}

function createSketchViewer() {
  const dialog = element('dialog', 'sketch-viewer');
  const header = element('header', 'sketch-viewer-header');
  const title = element('h2', 'sketch-viewer-title');
  title.id = 'sketch-viewer-title';
  title.setAttribute('aria-live', 'polite');
  dialog.setAttribute('aria-labelledby', title.id);
  const close = element('button', 'discipline-chip', 'Close');
  close.type = 'button';
  close.autofocus = true;
  close.addEventListener('click', () => dialog.close());
  header.append(title, close);
  const stage = element('div', 'sketch-viewer-stage');
  const footer = element('footer', 'sketch-viewer-footer');
  const description = element('p', 'sketch-viewer-description');
  const navigation = element('div', 'sketch-viewer-navigation');
  navigation.setAttribute('role', 'group');
  navigation.setAttribute('aria-label', tr('Browse sketches'));
  let items = [];
  let current = 0;
  let opener;
  let pointerStartedOutside = false;

  function show(index) {
    current = (index + items.length) % items.length;
    const item = items[current];
    title.textContent = item.title;
    description.textContent = item.text || '';
    description.hidden = !item.text;
    stage.replaceChildren(sketchImage(item, true));
    navigation.hidden = items.length < 2;
  }

  for (const [label, step] of [['Previous sketch', -1], ['Next sketch', 1]]) {
    const button = element('button', 'discipline-chip', label);
    button.type = 'button';
    button.addEventListener('click', () => show(current + step));
    navigation.append(button);
  }
  footer.append(description, navigation);
  dialog.append(header, stage, footer);
  dialog.addEventListener('keydown', event => {
    if (items.length < 2 || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    show(current + (event.key === 'ArrowLeft' ? -1 : 1));
  });
  dialog.addEventListener('pointerdown', event => {
    pointerStartedOutside = event.target === dialog;
  });
  dialog.addEventListener('click', event => {
    if (pointerStartedOutside && event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    opener?.focus({ preventScroll: true });
    stage.replaceChildren();
  });
  caseMediaCleanup.push(() => { if (dialog.open) dialog.close(); });
  return {
    dialog,
    open(sketches, item, trigger) {
      items = sketches;
      opener = trigger;
      show(items.indexOf(item));
      dialog.showModal();
    },
  };
}

function renderSketchbook(project) {
  const section = element('section', 'case-section sketchbook');
  section.append(element('h2', '', 'Sketches'));
  const sketches = project.gallery.filter(item => item.sketchId && item.title?.trim());
  const picks = new Map(curation.sketches.map((id, index) => [id, index]));
  sketches.sort((a, b) => (picks.get(a.sketchId) ?? Infinity) - (picks.get(b.sketchId) ?? Infinity));
  if (!sketches.length) {
    section.append(element('p', '', 'Sketches from my notebooks and digital pages will appear here over time.'));
    return section;
  }
  const filters = element('div', 'sketch-filters');
  filters.setAttribute('role', 'group');
  filters.setAttribute('aria-label', tr('Filter sketches by colour'));
  const groups = new Map();
  const displayOrder = sketchGroups.flatMap(([kind]) => sketches.filter(item => item.kind === kind));
  const viewer = createSketchViewer();
  let selectedKind = '';
  function addFilter(label, kind = '') {
    const filter = element('button', 'discipline-chip', label);
    filter.type = 'button';
    filter.setAttribute('aria-pressed', String(kind === ''));
    filter.addEventListener('click', () => {
      selectedKind = kind;
      for (const [name, group] of groups) group.hidden = Boolean(kind && name !== kind);
      for (const button of filters.children) button.setAttribute('aria-pressed', String(button === filter));
    });
    filters.append(filter);
  }
  addFilter('All sketches');
  section.append(filters, element('p', 'sketch-storage-note', 'Ratings and comments are saved in this browser.'), viewer.dialog);
  for (const [kind, label] of sketchGroups) {
    const items = sketches.filter(item => item.kind === kind);
    if (!items.length) continue;
    const group = element('section', 'sketch-group');
    const grid = element('div', 'sketch-grid');
    group.append(element('h3', '', label), grid);
    groups.set(kind, group);
    addFilter(label, kind);
    for (const item of items) {
      const figure = element('figure', 'sketch-card');
      const photo = sketchImage(item);
      const enlarge = element('button', 'sketch-enlarge');
      enlarge.type = 'button';
      enlarge.setAttribute('aria-label', format('View {title} larger', { title: item.title }));
      const icon = element('span', 'sketch-enlarge-icon', '⤢');
      icon.setAttribute('aria-hidden', 'true');
      enlarge.append(photo, icon);
      enlarge.addEventListener('click', () => {
        if (document.querySelector('dialog[open]')) return;
        viewer.open(selectedKind ? items : displayOrder, item, enlarge);
      });
      const caption = element('figcaption');
      caption.append(element('h4', '', item.title));
      if (item.date && /^\d{4}-\d{2}-\d{2}$/.test(item.date)) {
        const date = new Date(item.date + 'T12:00:00Z');
        if (!Number.isNaN(date.valueOf())) {
          const time = element('time', '', new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeZone: 'UTC' }).format(date));
          time.dateTime = item.date;
          caption.append(time);
        }
      }
      if (item.text) caption.append(element('p', 'sketch-description', item.text));
      const ask = element('button', 'discipline-chip', 'Ask about this sketch');
      ask.type = 'button';
      ask.addEventListener('click', () => showImagePermission(photo));
      caption.append(ask, sketchFeedback(item));
      figure.append(enlarge, caption);
      grid.append(figure);
    }
    section.append(group);
  }
  return section;
}

const worldChapters = [
  [0, 'High above the jungle lies Memeland, the world of the Babies. Follow the landscape down to see where their story begins.'],
  [50, 'Further down, the jungle takes over. The paths through the trees lead towards a quieter part of their world.'],
  [100, 'At the very bottom, the Babies are asleep. This is where they’ll wake up and where their adventures begin.'],
];

function renderBabiesWorld(art, tracks) {
  const section = element('section', 'case-section babies-world');
  const windowFrame = element('div', 'babies-world-window');
  const visual = image(art);
  windowFrame.append(visual);
  const controls = element('div', 'babies-world-controls');
  const positionLabel = element('label', '', 'Position in the illustration');
  const position = element('input');
  position.type = 'range';
  position.min = '0';
  position.max = '100';
  positionLabel.append(position);
  const play = element('button', 'btn outline', 'Play narration');
  play.type = 'button';
  const captions = element('p', 'babies-world-caption');
  const transcript = element('details', 'babies-world-transcript');
  const track = tracks[language] || tracks.en;
  const audio = new Audio(assetUrl(track.path));
  audio.preload = 'none';
  let running = false;
  let sequence = 0;
  let frame = 0;
  let visibleChapter = -1;
  function pan(value) {
    position.value = value;
    windowFrame.style.setProperty('--world-position', value + '%');
  }
  function stop() {
    sequence++;
    cancelAnimationFrame(frame);
    running = false;
    audio.pause();
    play.textContent = tr('Play narration');
  }
  function syncFrame() {
    if (!running) return;
    const time = audio.currentTime;
    let index = 0;
    while (index + 1 < track.starts.length && time >= track.starts[index + 1]) index++;
    const [target, text] = worldChapters[index];
    if (index !== visibleChapter) {
      visibleChapter = index;
      captions.textContent = tr(text);
    }
    const start = track.starts[index];
    const end = track.starts[index + 1] ?? audio.duration;
    const travelTime = Number.isFinite(end) ? Math.min(4.2, Math.max(.25, end - start)) : 4.2;
    const progress = reducedMotion.matches ? 1 : Math.min(1, (time - start) / travelTime);
    const ease = progress * progress * (3 - 2 * progress);
    const from = worldChapters[Math.max(0, index - 1)][0];
    pan(from + (target - from) * ease);
    frame = requestAnimationFrame(syncFrame);
  }
  function unavailable() {
    stop();
    captions.textContent = tr('Narration is unavailable. You can explore with the slider and read the story below.');
  }
  audio.addEventListener('ended', () => {
    stop();
    pan(100);
  });
  audio.addEventListener('error', () => { if (running) unavailable(); });
  play.addEventListener('click', () => {
    if (running) {
      stop();
      return;
    }
    audio.currentTime = 0;
    pan(0);
    visibleChapter = -1;
    running = true;
    play.textContent = tr('Stop narration');
    const run = ++sequence;
    audio.play().then(() => {
      if (sequence === run) syncFrame();
    }).catch(() => {
      if (sequence === run) unavailable();
    });
  });
  position.addEventListener('input', () => {
    stop();
    pan(Number(position.value));
    captions.textContent = '';
  });
  caseMediaCleanup.push(() => {
    stop();
    audio.removeAttribute('src');
    audio.load();
  });
  pan(0);
  controls.append(play, positionLabel);
  transcript.append(element('summary', '', 'Read the story'), ...worldChapters.map(([, text]) => element('p', '', text)));
  if (language === 'nl') {
    const credit = element('p', 'babies-world-credit', 'Synthetic narration made with Piper using speech data from');
    credit.append(' ', link('Multilingual LibriSpeech (CC BY 4.0)', 'https://www.openslr.org/94/'));
    transcript.append(credit);
  }
  section.append(element('h2', '', 'From Memeland to the jungle'), element('p', '', 'Follow the illustration from the world above to the nursery where the Babies’ adventures begin.'), windowFrame, controls, captions, transcript);
  return section;
}

function buildCase(project, state) {
  const comingSoon = state === 'coming-soon';
  const category = project.collection === 'personal' ? 'Personal Universe' : 'Commercial Work';
  const content = element('article', 'case-article');
  const hero = element('header', 'case-hero');
  const back = link('Back to work', '#work', 'case-back');
  back.dataset.caseBack = '';
  const categoryLine = element('div', 'case-category');
  categoryLine.append(element('p', '', category));
  if (comingSoon) categoryLine.append(element('p', 'coming-soon-label', 'Coming Soon'));
  else if (project.status) categoryLine.append(element('p', '', project.status));
  const heading = element('h1', 'case-title', project.title);
  heading.tabIndex = -1;
  hero.append(back, categoryLine, heading);
  const mainImage = comingSoon ? project.cover : project.keyVisual || project.cover;
  const sectionVideoIds = new Set((project.visualSections || []).flatMap(section => section.videoIds || []));
  const openingVideo = !comingSoon && project.videos.find(item =>
    !sectionVideoIds.has(youtubeId(item)) && !item.externalOnly && item.endSeconds === undefined);
  const hasLocalVideo = !comingSoon && localPortfolio && project.localOpeningVideo && !project.videos.some(item => item.endSeconds !== undefined);
  if (!comingSoon && project.teaserElement) {
    content.append(element(project.teaserElement, 'opening-media'));
  } else if (openingVideo && (supportsYouTubeEmbed || !hasLocalVideo)) {
    casePreview = motionStage(openingVideo, project.cover || mainImage, { showreel: project.id === 'showreel' });
    content.append(casePreview.node);
  } else if (hasLocalVideo) {
    casePreview = localMotionStage(project.localOpeningVideo, mainImage);
    content.append(casePreview.node);
  } else if (mainImage) {
    const visual = element('figure', 'case-keyvisual case-lead-image opening-media');
    if (comingSoon) visual.classList.add('is-coming-soon');
    if (mainImage.contain) visual.classList.add('contain-visual');
    const lead = image(mainImage, { alt: comingSoon ? '' : mainImage.label, eager: true });
    if (mainImage.thumbnailPosition) lead.style.objectPosition = mainImage.thumbnailPosition;
    visual.append(lead);
    content.append(visual);
  }
  content.append(hero);
  if (comingSoon) {
    content.classList.add('case-teaser');
    return content;
  }

  const overview = element('section', 'case-overview');
  const overviewHeading = element('h2', '', 'About the project');
  overview.append(overviewHeading, element('p', 'case-description', project.summary));
  const projectSections = [['About', overview]];
  if (project.disciplines.length) {
    const list = element('ul', 'case-roles');
    list.setAttribute('aria-label', tr('Disciplines'));
    disciplineNames(project).forEach(name => list.append(element('li', '', name)));
    overview.append(list);
  }
  if (project.skills) {
    const section = element('section', 'case-skill-section');
    const list = element('dl', 'case-skills');
    Object.entries(project.skills).forEach(([key, description]) => {
      list.append(element('dt', '', projectSkills[key]), element('dd', '', description));
    });
    section.append(element('h3', '', 'Skills used'), list);
    overview.append(section);
  }
  if (project.details?.length) {
    const notes = element('div', 'case-notes');
    project.details.forEach(detail => {
      const section = element('section');
      section.append(element('h3', '', detail.heading), element('p', '', detail.text));
      notes.append(section);
    });
    overview.append(notes);
    if (project.teaserElement === 'oath-teaser') overview.append(element('oath-sketches'));
  }
  if (project.projectLinks?.length) {
    const references = element('div', 'case-project-links');
    project.projectLinks.forEach(item => {
      const anchor = link(item.label, item.url);
      anchor.target = '_blank';
      anchor.rel = 'noopener';
      references.append(anchor);
    });
    overview.append(references);
  }
  content.append(overview);
  if (project.worldVisual && project.worldNarration) {
    const world = renderBabiesWorld(project.worldVisual, project.worldNarration);
    content.append(world);
    projectSections.push(['Explore the world', world]);
  }
  if (project.interactive) {
    const tool = element('section', 'case-section case-interactive');
    const toolHeading = element('h2', '', project.interactive.label);
    const frame = element('iframe', 'case-tool');
    frame.title = project.title;
    frame.src = project.interactive.path;
    frame.loading = 'lazy';
    const resize = event => {
      if (event.origin !== location.origin || event.source !== frame.contentWindow ||
          event.data?.type !== 'gk-motion-size' || !Number.isFinite(event.data.height)) return;
      frame.style.height = Math.min(3000, Math.max(450, event.data.height)) + 'px';
    };
    window.addEventListener('message', resize);
    caseMediaCleanup.push(() => window.removeEventListener('message', resize));
    tool.append(toolHeading, frame, link('Open in a separate tab ↗', project.interactive.path, 'case-tool-open'));
    tool.lastElementChild.target = '_blank';
    tool.lastElementChild.rel = 'noopener';
    overview.before(tool);
    projectSections[0][0] = 'About the project';
    projectSections.unshift(['Tool', tool]);
    if (project.id === 'gk-motion-tool' && window.mountGKDelivery) {
      const delivery = window.mountGKDelivery(tool, language);
      projectSections.unshift(['Download', delivery.section || delivery]);
      if (delivery.cleanup) caseMediaCleanup.push(delivery.cleanup);
    }
  }

  const videosById = new Map(project.videos.map(item => [youtubeId(item), item]));
  const routedVideoIds = new Set(sectionVideoIds);
  project.routes?.forEach((route, index) => {
    const section = renderPitchRoute(route, index, videosById);
    route.videoIds.forEach(id => routedVideoIds.add(id));
    content.append(section);
    projectSections.push([format('Route {number}', { number: index + 1 }), section]);
  });
  if (project.routeOutcome) {
    const outcome = element('section', 'case-section pitch-outcome');
    outcome.append(element('h2', '', project.routeOutcome.heading), element('p', '', project.routeOutcome.text));
    content.append(outcome);
    projectSections.push(['From pitch to motion', outcome]);
  }

  const gallery = project.gallery.filter(item => project.videos.length || mainImage?.thumbnailPosition || item.path !== mainImage?.path);
  const otherVideos = project.videos.filter(item => {
    const id = youtubeId(item);
    return !routedVideoIds.has(id) && !(project.id === 'showreel' && item === openingVideo);
  });
  const localVideos = localPortfolio ? project.localVideos || [] : [];
  if (otherVideos.length || localVideos.length) {
    const [section, grid] = mediaSection('Film & motion');
    if (project.videoNote) grid.before(element('p', 'visual-section-intro', project.videoNote));
    otherVideos.forEach(item => grid.append(videoFigure(item)));
    localVideos.forEach(item => {
      const stage = localMotionStage(item, null, { opening: false });
      caseMediaCleanup.push(stage.destroy);
      grid.append(stage.node);
    });
    content.append(section);
    projectSections.push(['Videos', section]);
  }

  if (project.id === 'sketches') {
    const section = renderSketchbook(project);
    content.append(section);
    projectSections.push(['Sketches', section]);
  }
  for (const { heading, text, images, videoIds = [], layout } of project.visualSections || []) {
    const [section, grid] = mediaSection(heading);
    if (layout === 'campaign') section.classList.add('campaign-phase');
    if (text) grid.before(element('p', 'visual-section-intro', text));
    const films = videoIds.map(id => videosById.get(id)).filter(Boolean);
    if (films.length) {
      const players = element('div', 'case-media-grid campaign-phase-films');
      for (const film of films) {
        const figure = videoFigure(film);
        if (film.wide) figure.classList.add('wide-visual');
        players.append(figure);
      }
      grid.before(players);
    }
    addGallery(grid, images);
    content.append(section);
    projectSections.push([heading, section]);
  }
  if (project.id !== 'sketches' && gallery.length) {
    const [section, grid] = mediaSection('Project gallery');
    addGallery(grid, gallery);
    content.append(section);
    projectSections.push(['Visuals', section]);
  }

  const sectionNav = element('nav', 'case-section-nav');
  sectionNav.setAttribute('aria-label', tr('On this project page'));
  for (const [label, section] of projectSections) {
    const jump = element('button', 'discipline-chip', label);
    jump.type = 'button';
    const sectionHeading = section.querySelector('h2');
    sectionHeading.tabIndex = -1;
    jump.addEventListener('click', () => {
      sectionHeading.focus({ preventScroll: true });
      sectionHeading.scrollIntoView({ block: 'start' });
    });
    sectionNav.append(jump);
  }
  heading.after(sectionNav);

  const caseSequence = workSelection.includes(project) ? workSelection : projects;
  const currentIndex = caseSequence.indexOf(project);
  const next = [...caseSequence.slice(currentIndex + 1), ...caseSequence.slice(0, currentIndex)]
    .find(item => item.collection === project.collection && visibility(item) !== 'hidden');
  const footer = element('nav', 'case-end');
  footer.setAttribute('aria-label', tr('Project navigation'));
  const backBottom = back.cloneNode(true);
  backBottom.className = '';
  footer.append(backBottom, link("Let’s work together", "#contact"));
  if ((!publishedVisibility[project.id] || publishedVisibility[project.id] === 'visible') && window.portfolioProjects.some(item => item.id === project.id)) {
    footer.append(link('Shareable case page', 'cases/' + project.id + '/'));
  }
  if (next) footer.append(link(format('Next project · {project}', { project: next.title }), projectHash(next)));
  content.append(footer);
  return content;
}

function renderRoute({ initial = false, keepFilters = false } = {}) {
  const fragment = location.hash;
  const id = fragment.startsWith('#project/') ? fragment.slice(9) : '';
  const project = byId.get(id);
  const state = project ? visibility(project) : 'hidden';
  if (project && state !== 'hidden') {
    if (activeCase === id && activeCaseVisibility === state) return;
    if (!activeCase) homeScroll = window.scrollY;
    activeCase = id;
    activeCaseVisibility = state;
    renderShowreel();
    homepage.hidden = true;
    clearCaseMedia();
    casePage.replaceChildren(buildCase(project, state));
    casePage.hidden = false;
    document.title = project.title + ' — Gavin Kempenaar';
    window.scrollTo({ top: 0, behavior: 'instant' });
    casePage.querySelector('h1').focus({ preventScroll: true });
    return;
  }

  if (activeCase) {
    const restoreScroll = !keepFilters && reset.hidden;
    activeCase = '';
    casePage.hidden = true;
    clearCaseMedia();
    casePage.replaceChildren();
    homepage.hidden = false;
    if (!keepFilters && !reset.hidden) {
      clearProjectFilters();
      updateProjects();
    }
    if (fragment === '#personal-universe') revealPersonalProjects();
    renderShowreel();
    document.title = profile ? tr(profile.title) + ' — Gavin Kempenaar' : siteTitle;
    const target = document.getElementById(id ? 'work' : fragment.slice(1) || 'top');
    if (restoreScroll && (!fragment || fragment === '#work') && returnFocus?.isConnected && returnFocus.closest('.collection')) {
      window.scrollTo({ top: homeScroll, behavior: 'instant' });
      returnFocus.focus({ preventScroll: true });
    } else {
      target?.scrollIntoView();
      if (fragment === '#work') target?.focus({ preventScroll: true });
    }
    returnFocus = null;
  } else if (id) {
    document.getElementById('work').scrollIntoView();
  } else if (initial && fragment) {
    if (fragment === '#personal-universe') revealPersonalProjects();
    document.getElementById(fragment.slice(1))?.scrollIntoView();
  }
}

setupSiteMenu();
setupPageProgress();
setupColorClock();
animateSiteIcon();
setupWork();
setupProfile();
document.querySelector('#local-playback-note').hidden = location.protocol !== 'file:';
setupVisibilitySettings();
renderHero();
readFilters();
renderProjects();
renderRoute({ initial: true });

document.addEventListener('click', event => {
  const anchor = event.target.closest('a');
  if (!anchor || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const href = anchor.getAttribute('href');
  if (!href?.startsWith('#')) return;
  const isProject = href.startsWith('#project/');
  if (profile && activeCase && (href === '#top' || href === '#work')) {
    event.preventDefault();
    const url = new URL(location.pathname, location.href);
    if (language !== 'en') url.searchParams.set('lang', language);
    url.hash = href;
    location.assign(url.href);
    return;
  }
  if (href === '#personal-universe' && document.querySelector('#personal-universe').hidden) {
    if (!matchingProjects().some(project => project.collection === 'personal' && !isSelectedWork(project))) {
      clearProjectFilters();
      updateProjects();
    }
    revealPersonalProjects();
  }
  if (!isProject && !activeCase) return;
  event.preventDefault();
  if (isProject && !activeCase) returnFocus = anchor;
  if (location.hash !== href) history.pushState(null, '', href);
  renderRoute();
});

window.addEventListener('popstate', () => {
  if (location.protocol !== 'file:') {
    readFilters();
    renderProjects();
  }
  renderRoute();
});
window.addEventListener('hashchange', () => renderRoute());
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !event.defaultPrevented && activeCase && !document.fullscreenElement && !document.querySelector('dialog[open]')) {
    casePage.querySelector('[data-case-back]').click();
  }
});

function showImagePermission(photo, track = false) {
  if (document.querySelector('dialog[open]:not(.sketch-viewer)')) return;
  const dialog = document.querySelector('#image-permission');
  const title = photo?.dataset.sketchTitle;
  if (track && photo) {
    const project = byId.get(activeCase)?.title || byId.get(photo.closest('[data-project]')?.dataset.project)?.title || 'Portfolio';
    const asset = title || photo.getAttribute('src')?.split('/').pop()?.split('?')[0] || photo.alt;
    const counts = readPortfolioData('save-requests', {});
    const key = JSON.stringify([project, photo.dataset.sketchId || asset]);
    counts[key] = { project, asset, count: (counts[key]?.count || 0) + 1 };
    writePortfolioData('save-requests', counts);
  }
  dialog.querySelector('#image-permission-message').textContent = tr(title
    ? 'If you’d like to save or reuse this sketch, please email me about it.'
    : 'Please email me to request an image or permission to reuse it.');
  dialog.querySelector('a').href = 'mailto:Gavin.kempenaar@gmail.com' + (title ? '?subject=' + encodeURIComponent(title) : '');
  dialog.showModal();
}

function exportSaveRequests() {
  const rows = Object.values(readPortfolioData('save-requests', {})).map(({ project, asset, count }) => {
    let filename = asset;
    try { filename = decodeURIComponent(asset); } catch { /* Keep filename as stored. */ }
    return [project, filename, count];
  });
  const csv = [['Project', 'Afbeelding', 'Aantal meldingen'], ...rows].map(row => row.map(value => {
    const field = String(value).replace(/^[\s]*[=+@-]/, match => "'" + match);
    return '"' + field.replaceAll('"', '""') + '"';
  }).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }));
  const download = link('', url);
  download.download = 'bewaarmeldingen.csv';
  download.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

document.addEventListener('contextmenu', event => {
  const photo = event.target.closest('img');
  if (!photo) return;
  event.preventDefault();
  showImagePermission(photo, true);
});

document.addEventListener('dragstart', event => {
  if (event.target.closest('img')) event.preventDefault();
});

document.addEventListener('keydown', event => {
  if (event.defaultPrevented || event.isComposing || event.altKey || event.shiftKey ||
      !(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 's' ||
      event.target.closest('input, textarea, select, [contenteditable]') || !document.querySelector('img[src]')) return;
  event.preventDefault();
  if (!event.repeat) showImagePermission(document.querySelector('.sketch-viewer[open] img'));
});

document.addEventListener('keyup', event => {
  if (event.key === 'PrintScreen' && !document.hidden && document.querySelector('img[src]')) {
    showImagePermission(document.querySelector('.sketch-viewer[open] img'));
  }
});

let artworkPress;
function clearArtworkPress(event) {
  if (!artworkPress || (event && artworkPress.id !== event.pointerId)) return;
  clearTimeout(artworkPress.timer);
  artworkPress = null;
}
document.addEventListener('pointerdown', event => {
  const photo = event.target.closest('img');
  if (!photo || event.pointerType !== 'touch' || !event.isPrimary) return;
  clearArtworkPress();
  artworkPress = {
    id: event.pointerId, x: event.clientX, y: event.clientY,
    timer: setTimeout(() => {
      artworkPress = null;
      if (photo.isConnected && !document.hidden) showImagePermission(photo, true);
    }, 600),
  };
});
document.addEventListener('pointermove', event => {
  if (artworkPress && Math.hypot(event.clientX - artworkPress.x, event.clientY - artworkPress.y) > 10) clearArtworkPress(event);
});
for (const type of ['pointerup', 'pointercancel', 'pointerout']) document.addEventListener(type, clearArtworkPress);
document.addEventListener('visibilitychange', () => {
  clearArtworkPress();
  syncArtworkVisibility();
});
window.addEventListener('pagehide', () => {
  clearArtworkPress();
  syncArtworkVisibility(true);
});
window.addEventListener('pageshow', () => syncArtworkVisibility());
syncArtworkVisibility();
