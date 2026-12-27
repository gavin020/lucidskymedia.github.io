'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { services, audiences, brands, workflow } = require('./commercial-content.cjs');

const repo = path.resolve(__dirname, '..');
const root = path.join(repo, 'portfolio');
const base = '/portfolio/';
const domain = 'https://gavinkempenaar.com';
const space = { window: {} };
for (const file of ['projects.js', 'project-visibility.js', 'project-curation.js']) {
  vm.runInNewContext(fs.readFileSync(path.join(root, file), 'utf8'), space);
}
const visibility = space.window.portfolioVisibility || {};
const featured = space.window.portfolioCuration.featured;
const records = space.window.portfolioProjects.filter(project => !visibility[project.id] || visibility[project.id] === 'visible');
const byId = new Map(records.map(project => [project.id, project]));
const select = ids => ids.map(id => {
  if (!byId.has(id)) throw Error('Missing or unpublished commercial project: ' + id);
  return byId.get(id);
});
const escape = text => String(text ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const safeUrl = url => /^https:\/\//.test(url) ? url : '';
const assetHref = asset => base + asset.path.split('/').map(encodeURIComponent).join('/');
const caseHref = project => base + 'cases/' + project.id + '/';
const email = 'Gavin.Kempenaar@gmail.com';
const enquiry = subject => 'mailto:' + email + '?subject=' + encodeURIComponent(subject);
const action = (label, href, style = 'outline') => '<a class="btn ' + style + '" href="' + escape(href) + '">' + escape(label) + '</a>';

function imageAsset(project) {
  const sources = [project.cover?.poster, project.cover, project.keyVisual, ...(project.thumbnails || []), ...(project.gallery || [])];
  return sources.find(asset => asset?.path && !/\.(gif|mp4)$/i.test(asset.path) && fs.existsSync(path.join(root, asset.path)));
}

function image(asset, { eager = false, decorative = false } = {}) {
  if (!asset) return '';
  const dimensions = asset.width && asset.height ? ' width="' + asset.width + '" height="' + asset.height + '"' : '';
  return '<img src="' + escape(assetHref(asset)) + '" alt="' + escape(decorative ? '' : asset.label) + '"' + dimensions +
    ' loading="' + (eager ? 'eager' : 'lazy') + '" decoding="async"' + (eager ? ' fetchpriority="high"' : '') + '>';
}

function workGrid(projects) {
  return '<div class="commercial-work-grid">' + projects.map(project => '<a class="commercial-work-card" href="' + caseHref(project) + '">' +
    image(imageAsset(project), { decorative: true }) + '<h3>' + escape(project.title) + '</h3></a>').join('\n') + '</div>';
}

function header() {
  return '<header class="site-header commercial-header"><div class="container topbar"><a class="mark" href="' + base +
    '">GAVIN<span>.</span>KEMPENAAR</a><nav class="commercial-links" aria-label="Main navigation"><a href="' + base +
    '#work">Work</a><a href="' + base + 'services/">Services</a><a href="' + base + 'studio/">Studio</a><a href="' + base +
    '#about">About</a><a href="#contact">Contact</a></nav></div></header>';
}

function contact(subject) {
  return '<section class="commercial-contact" id="contact"><h2>Have a project in mind?</h2>' +
    '<p>I’m open to freelance projects, creative partnerships and selected in-house roles. Share your brief, formats and timeline to start the conversation.</p>' +
    '<div class="actions">' + action('Email Gavin', enquiry(subject), 'primary') +
    action('LinkedIn', 'https://www.linkedin.com/in/gavin-kempenaar-1b9b1513/') + '</div></section>';
}

const urls = [domain + base + 'studio/', domain + base + 'studio/sranan-sweets/'];
function page(route, { title, description, art, content }) {
  const canonical = domain + base + route;
  const social = art ? domain + assetHref(art) : domain + base + 'ProjectsVisuals/media-____Showreel/Showreel_Thumbnail.jpg';
  const heading = title + ' | Gavin Kempenaar';
  const html = '<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
    '<title>' + escape(heading) + '</title><meta name="description" content="' + escape(description) + '">' +
    '<link rel="canonical" href="' + escape(canonical) + '"><link rel="icon" href="' + base + 'portfolio-media/gk-icon.png">' +
    '<meta property="og:type" content="website"><meta property="og:site_name" content="Gavin Kempenaar">' +
    '<meta property="og:title" content="' + escape(heading) + '"><meta property="og:description" content="' + escape(description) + '">' +
    '<meta property="og:url" content="' + escape(canonical) + '"><meta property="og:image" content="' + escape(social) + '">' +
    '<meta name="twitter:card" content="summary_large_image"><link rel="stylesheet" href="' + base + 'portfolio.css?v=commercial-v2">' +
    '<link rel="stylesheet" href="' + base + 'commercial.css?v=studio-v1"></head><body class="commercial-page"><a class="skip-link" href="#main-content">Skip to content</a>' +
    header() + '<main class="container commercial-main" id="main-content">' + content + contact(title) + '</main>' +
    '<footer class="commercial-footer container"><a href="' + base + '#work">Full portfolio</a><a href="' + base +
    '?lang=nl#work" lang="nl">Portfolio in het Nederlands</a><a href="' + base + '?lang=es#work" lang="es">Portfolio en español</a></footer></body></html>\n';
  const output = path.join(root, route);
  fs.mkdirSync(output, { recursive: true });
  fs.writeFileSync(path.join(output, 'index.html'), html);
  urls.push(canonical);
}

function intro(title, text, art, actions = '') {
  return '<div class="commercial-intro' + (art ? ' with-art' : '') + '"><div><h1>' + escape(title) + '</h1><p>' + escape(text) + '</p>' +
    (actions ? '<div class="actions">' + actions + '</div>' : '') + '</div>' + image(art, { eager: true }) + '</div>';
}

const list = (items, cls) => '<ul class="' + cls + '">' + items.map(item => '<li>' + item + '</li>').join('') + '</ul>';
const section = (heading, body) => '<section class="commercial-section"><h2>' + escape(heading) + '</h2>' + body + '</section>';
const serviceHref = s => base + 'services/' + s.id + '/';
const serviceName = s => '<a href="' + serviceHref(s) + '">' + escape(s.title) + '</a>';

const serviceCards = '<div class="commercial-services-grid">' + services.map(s => {
  const cover = imageAsset(select(s.cases)[0]);
  return '<article>' + image(cover, { decorative:true }) + '<div><h2>' + serviceName(s) + '</h2><p>' + escape(s.intro) + '</p>' +
    list(s.capabilities.map(escape), 'commercial-capabilities') + '<div class="actions">' +
    action('See selected work', serviceHref(s)) + action('Enquire', enquiry(s.title), 'primary') + '</div></div></article>';
}).join('\n') + '</div>';
page('services/', {title:'Creative services in Amsterdam',description:'Freelance creative direction, AI film production, motion design, film production, gaming and interactive experiences for agencies and brands.',content:intro('Creative services','I help agencies, brands and production teams shape a brief and carry it through to finished work.') + serviceCards});
for (const s of services) {
  const projects = select(s.cases);
  const title = s.title;
  const art = imageAsset(projects[0]);
  page('services/' + s.id + '/', {title,description:s.intro,art,content:intro(title,s.intro,art,action('Discuss a brief',enquiry(title),'primary') +
    (s.id === 'ai-production' ? action('See the AI workflow', base + 'ai/') : s.id === 'game-interactive' ? action('Explore original IP and research', base + 'studio/#games') : '')) +
    section('What I can help with',list(s.capabilities.map(escape),'commercial-capabilities')) + section('Selected projects',workGrid(projects))});
}

const aiProjects = select(services[1].cases);
const aiText = 'I combine creative direction, filmmaking and emerging AI tools to develop visual worlds, cinematic films and advertising. From the brief and storyboard to animation, compositing and delivery.';
const aiArt = imageAsset(aiProjects[0]);
page('ai/', {title:'Creative Intelligence. Human Direction.',description:aiText,art:aiArt,content:intro('Creative Intelligence. Human Direction.',aiText,aiArt,action('Discuss an AI production',enquiry('AI production'),'primary') + action('Explore the studio',base+'studio/#ai-workflows')) +
  section('Production work',workGrid(aiProjects.slice(0,3))) +
  section('From briefing to delivery','<ol class="commercial-workflow">' + workflow.map(([name,detail])=>'<li><h3>'+escape(name)+'</h3><p>'+escape(detail)+'</p></li>').join('') + '</ol>') +
  section('Tools and custom workflows','<p>My production work includes visual development, motion, editing and compositing with Adobe Creative Cloud. I explore ChatGPT, Claude and Claude Code, Kling, Higgsfield, Grok and Imagine, Ollama and local models, Hugging Face and GitHub as part of ongoing creative and technical research.</p>' + workGrid(aiProjects.slice(3))) + section('Workflow research & development','<p>I am researching ways to combine specialist models, control character consistency and motion, improve photorealistic renders, and explore local model adaptation. My research is distinct from proven production work.</p><div class="actions">' + action('Discover research in GK / LAB ↗',base+'studio/#ai-workflows','primary') + '</div>')});

const audienceLinks = audiences.map(([id,title,summary])=>'<a href="' + base + 'for/' + id + '/"><strong>' + escape(title) + '</strong><span>' + escape(summary) + '</span></a>');
page('for/', {title:'Selected work by audience',description:'Portfolio selections for agencies, production teams, brands, recruiters and creative partners.',content:intro('Selected work by audience','Start with projects relevant to your team, industry or brief.') + list(audienceLinks,'commercial-audience-grid')});
for (const [id,title,summary,serviceIds,ids] of audiences) {
  const projects = select(ids);
  const art = imageAsset(projects[0]);
  page('for/'+id+'/',{title,description:summary,art,content:intro(title,summary,art,action('Get in touch',enquiry(title),'primary') +
    (id==='recruiters'?action('Choose a CV',base+'#cv') : '')) + section('Relevant services',list(serviceIds.map(i=>serviceName(services[i])),'commercial-capabilities')) + section('Selected projects',workGrid(projects))});
}

const awards = {
  'adidas-nitrocharge': ['D&AD Wood Pencil · Digital Marketing · 2014', 'https://www.dandad.org/work/d-ad-awards-archive/nitrocharge-your-game'],
};
page('cases/', {title:'Project archive',description:'Explore creative direction, film, motion design, AI production, interactive experiences and personal work by Gavin Kempenaar.',
  content:intro('Project archive','Explore the full collection, or use the portfolio filters to narrow it by discipline, role or skill.',null,action('Filter and search',base+'#work','primary')) +
  section('Featured projects',workGrid(select(featured.slice(0, 12)))) + section('Complete archive',list(records.map(p=>'<a href="'+caseHref(p)+'">'+escape(p.title)+'</a>'),'commercial-archive'))});
for (const project of records) {
  const title = project.title;
  const art = imageAsset(project);
  const related = records.filter(p=>p.id!==project.id && p.collection===project.collection && p.disciplines.some(d=>project.disciplines.includes(d)));
  related.sort((a,b)=> Number(featured.includes(b.id))-Number(featured.includes(a.id)));
  const notes = (project.details || []).map(({heading,text})=>'<section><h3>'+escape(heading)+'</h3><p>'+escape(text)+'</p></section>').join('');
  const stills = assets => assets.filter(asset => asset.path !== art?.path &&
    !/\.(gif|mp4)$/i.test(asset.path) && fs.existsSync(path.join(root, asset.path)));
  const figures = assets => assets.map(asset => '<figure>' + image(asset) +
    '<figcaption>' + escape(asset.label) + '</figcaption></figure>').join('');
  const media = figures(stills(project.gallery || []).slice(0, 3));
  const videoLink = video => '<a href="' + escape(safeUrl(video.youtube)) + '">' + escape(video.label) + ' ↗</a>';
  const videoIds = new Map((project.videos || []).filter(video => safeUrl(video.youtube)).map(video => {
    const url = new URL(video.youtube);
    return [url.searchParams.get('v') || url.pathname.split('/').filter(Boolean).at(-1), video];
  }));
  const sectionVideoIds = new Set();
  const process = (project.visualSections || []).map(group => {
    const visuals = figures(stills(group.images || []));
    const films = (group.videoIds || []).flatMap(id => {
      const video = videoIds.get(id);
      if (!video) return [];
      sectionVideoIds.add(id);
      return [videoLink(video)];
    });
    return visuals || films.length ? section(group.heading, (group.text ? '<p>' + escape(group.text) + '</p>' : '') +
      (films.length ? list(films, 'commercial-capabilities') : '') +
      (visuals ? '<div class="commercial-work-grid">' + visuals + '</div>' : '')) : '';
  }).join('');
  const contributions = [...new Set(Object.values(project.skills || {}))]
    .filter(text => text && !project.details?.some(note => note.text === text))
    .map(text => escape(text));
  const groupedVideos = new Set([...sectionVideoIds].map(id => videoIds.get(id)));
  const videos = (project.videos || []).filter(video => safeUrl(video.youtube) && !groupedVideos.has(video)).map(videoLink);
  const recognition = awards[project.id];
  page('cases/'+project.id+'/',{title,description:project.summary,art,content:intro(title,project.summary,art,action('Open the full project',base+'#project/'+project.id,'primary')) +
    (notes?section('Project details','<div class="commercial-notes">'+notes+'</div>'):'') +
    (contributions.length ? section('Selected contributions', list(contributions, 'commercial-capabilities')) : '') +
    process +
    (media||videos.length?section('Selected visuals & motion',(media?'<div class="commercial-work-grid">'+media+'</div>':'')+(videos.length ? list(videos,'commercial-capabilities') : '')):'') +
    (recognition?section('Project recognition','<p><a href="'+recognition[1]+'">'+escape(recognition[0])+'</a></p>'):'') +
    (related.length?section('Related projects',workGrid(related.slice(0,3))):'')});
}
const sitemap = path.join(repo,'sitemap.xml');
const markers = /\n  <!-- commercial pages -->[\s\S]*?<!-- end commercial pages -->/;
const studioRoutes = new Set([domain + base + 'studio/', domain + base + 'studio/sranan-sweets/', domain + base + 'services/game-interactive/']);
const old = fs.readFileSync(sitemap,'utf8').replace(markers,'').replace(/\s*<url><loc>([^<]+)<\/loc><\/url>/g, (full, url) => studioRoutes.has(url) ? '' : full);
const map = '\n  <!-- commercial pages -->\n'+urls.map(url=>'  <url><loc>'+escape(url)+'</loc></url>').join('\n')+'\n  <!-- end commercial pages -->';
fs.writeFileSync(sitemap,old.replace(/\s*<\/urlset>/, map+'\n</urlset>'));

const brandLinks = list(brands.map(([label,id])=>'<a href="'+caseHref(select([id])[0])+'">'+escape(label)+'</a>'),'commercial-brand-list');
const homepage = path.join(root,'index.html');
const home = fs.readFileSync(homepage,'utf8');
if (!home.includes('<!-- commercial brands -->')) throw Error('Homepage needs the commercial brands marker');
fs.writeFileSync(homepage,home.replace(/<!-- commercial brands -->[\s\S]*?<!-- end commercial brands -->/, '<!-- commercial brands -->'+brandLinks+'<!-- end commercial brands -->'));
console.log('Generated '+ urls.length +' public-route pages in the local development tree.');
