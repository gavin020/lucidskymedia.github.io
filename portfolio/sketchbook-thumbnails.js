/* Curated Sketchbook thumbnails. The original artwork gallery is not modified. */
(() => {
  'use strict';
  const options = [
  {
    "path": "ProjectsVisuals/media-______SKETCHES/enhanced_images/Woman_illustration_Sketch_001.webp",
    "label": "Portrait with earrings",
    "width": 1244,
    "height": 1250,
    "thumbnailPosition": "50% 40%"
  },
  {
    "path": "ProjectsVisuals/media-______SKETCHES/enhanced_images/ConceptArt_Instagram_GK_artillect_coloured_sketches_001.webp",
    "label": "Artillect concept studies",
    "width": 1244,
    "height": 1250,
    "thumbnailPosition": "50% 50%"
  },
  {
    "path": "ProjectsVisuals/media-______SKETCHES/enhanced_images/A3_sketchbook_Offf_Festival_tribute_illustration_Sketch_001.webp",
    "label": "OFFF tribute",
    "width": 1250,
    "height": 1179,
    "thumbnailPosition": "50% 50%"
  },
  {
    "path": "ProjectsVisuals/media-______SKETCHES/enhanced_images/MuhammedAli_Colour_Illustration_Sketch_001.webp",
    "label": "Muhammad Ali",
    "width": 1248,
    "height": 1250,
    "thumbnailPosition": "50% 43%"
  },
  {
    "path": "ProjectsVisuals/media-______SKETCHES/enhanced_images/SamuraisOath_Karah_potrait_Sketch_001.webp",
    "label": "Samurai Oath · Karah portrait",
    "width": 1241,
    "height": 1250,
    "thumbnailPosition": "50% 38%"
  },
  {
    "path": "ProjectsVisuals/media-______SKETCHES/enhanced_images/Skeen's_Bokuto_Comic_Sketch_page_01B.webp",
    "label": "Skeen’s Bokuto · Comic page close-up",
    "width": 937,
    "height": 1250,
    "thumbnailPosition": "50% 48%"
  },
  {
    "path": "ProjectsVisuals/media-______SKETCHES/enhanced_images/Woman_Sketch_001.webp",
    "label": "Curl study in ink",
    "width": 1250,
    "height": 938,
    "thumbnailPosition": "50% 43%"
  },
  {
    "path": "ProjectsVisuals/media-______SKETCHES/enhanced_images/Woman_Sketch_003.webp",
    "label": "Seated figure in blue pencil",
    "width": 1000,
    "height": 1250,
    "thumbnailPosition": "50% 38%"
  },
  {
    "path": "ProjectsVisuals/media-______SKETCHES/enhanced_images/Woman_Sketch_011.webp",
    "label": "Bun and stars",
    "width": 937,
    "height": 1250,
    "thumbnailPosition": "50% 38%"
  }
];
  const key = 'gk-sketchbook-thumbnail-cycle-v1';
  let index = Math.floor(Math.random() * options.length);
  try {
    const previous = localStorage.getItem(key);
    const parsed = Number(previous);
    if (previous !== null && Number.isInteger(parsed) && parsed >= 0 && parsed < options.length) {
      index = (parsed + 1) % options.length;
    }
    localStorage.setItem(key, String(index));
  } catch {
    // When storage is unavailable, choose randomly without blocking the page.
  }
  const chosen = options[index];
  const project = window.portfolioProjects?.find(item => item.id === 'sketches');
  if (project) project.thumbnails = [chosen];
  const src = '/portfolio/' + chosen.path.split('/').map(segment => encodeURIComponent(segment).replace(/'/g, '%27')).join('/') + '?art=20261213e';
  for (const img of document.querySelectorAll('img[data-sketchbook-thumbnail]')) {
    img.width = chosen.width;
    img.height = chosen.height;
    img.style.objectPosition = chosen.thumbnailPosition;
    img.src = src;
  }
})();
