'use strict';

const services = [
  {
    id: 'creative-direction', title: 'Creative Direction & Campaigns',
    intro: 'From a rough brief to an idea the team can pitch, make and deliver. I shape the concept, visual direction and story, then lead or collaborate through production.',
    capabilities: ['Creative concept and strategy', 'Art direction and brand storytelling', 'Pitches, scripts and storyboards', 'Campaign development and team direction'],
    cases: ['dela', 'parkbee', 'secret-beauty-case', 'lucky-day', 'omron'],
  },
  {
    id: 'ai-production', title: 'AI Films & Creative Technology',
    intro: 'AI-assisted commercials and cinematic visual development, from research and prototyping to compositing, editing and campaign variants.',
    capabilities: ['Cinematic AI films and visuals', 'Hybrid live action and AI', 'Campaign variants and prototyping', 'Creative production workflows'],
    cases: ['hyrox-padel', 'porsche', 'bravilor', 'ai-sketches', 'gk-motion-tool'],
  },
  {
    id: 'motion-design', title: 'Motion & Visual Development',
    intro: 'Visual systems with a clear rhythm, from product and brand films to short-form social work and interactive worlds.',
    capabilities: ['2D and 3D animation', 'Brand motion, typography and social assets', 'Product visualisation and VFX', 'Illustration and visual development'],
    cases: ['marathon', 'mcdonalds', 'parkbee', 'bravilor', 'korra'],
  },
  {
    id: 'film-production', title: 'Film & Content Production',
    intro: 'Direction, camera and editing for brand films and campaigns. I can join at concept stage or carry a production through to channel-specific delivery.',
    capabilities: ['Film direction and cinematography', 'Editing and finishing', 'Brand films, YouTube and social', 'Cutdowns and multi-format campaigns'],
    cases: ['lor-doubleshot', 'hyrox', 'localwave', 'omron', 'dotcontrol'],
  },
  {
    id: 'game-interactive', title: 'Game Design & Interactive Experiences',
    intro: 'My Game Design & Development background at HKU shapes how I create memorable experiences. I use game mechanics, interactive storytelling and visual development to make ideas people can participate in, explore and return to.',
    capabilities: ['Game concepts, mechanics, engagement loops and progression', 'Gamification, branded entertainment and meaningful interaction', 'Creative direction, world building, character and environment development', 'Interactive storytelling, UX/UI design and animation', 'Real-time prototypes, Unity, WebGL and immersive VR/AR concepts', 'Collaborating with developers and multidisciplinary teams'],
    cases: ['runlike','puma-footlocker','korra','heineken-case','adidas-nitrocharge','perihelion','blood'],
  },
];
const audiences = [
  ['agencies', 'Creative agencies', 'Concepts, art direction and hands-on delivery for a pitch, campaign or production sprint.', [0,2,1], ['dela','secret-beauty-case','smint-wordsmint','alpenliebe-minions']],
  ['production', 'Production companies', 'Creative leadership, film direction, motion and finishing from pre-production through delivery.', [3,2,1], ['lor-doubleshot','omron','hyrox','dotcontrol']],
  ['brands', 'Brands & in-house teams', 'One creative partner for brand storytelling, campaign production and multi-format content.', [0,3,2], ['parkbee','miele','porsche','lucky-day']],
  ['recruiters', 'Recruiters & hiring teams', 'Selected work across creative direction, production, motion and interactive, with role-specific CVs.', [0,2,3,1,4], ['dela','lor-doubleshot','runlike','bravilor']],
  ['ai-production', 'AI production clients', 'Concept-led AI and hybrid production, with art direction, compositing, editing and sound carried through to the final work.', [1,2], ['hyrox-padel','porsche','bravilor','gk-motion-tool']],
  ['sports-lifestyle', 'Sports & lifestyle', 'Sports storytelling for brand campaigns, events and social, from cinematic films to graphic identities in motion.', [3,2,0,4], ['marathon','puma-footlocker','hyrox','hyrox-padel','adidas-nitrocharge']],
  ['entertainment', 'Entertainment & music', 'Visual storytelling for performance, characters, communities and entertainment brands.', [0,2,3,4], ['loud','superfunk','korra','localwave','redbull-powerflakes']],
  ['creative-technology', 'Interactive & creative technology', 'Story, interface and world-building for experiences shaped by what the audience can do.', [4,0,1,2], ['runlike','smint-wordsmint','kia','korra','gk-motion-tool']],
];
const brands = [
  ['Porsche','porsche'], ['McDonald’s','mcdonalds'], ['Heineken','heineken-case'], ['adidas','adidas-nitrocharge'],
  ['PUMA','puma-footlocker'], ['Foot Locker','puma-footlocker'], ['Red Bull','redbull-powerflakes'],
  ['L’OR','lor-doubleshot'], ['Miele','miele'], ['ICI PARIS XL','secret-beauty-case'], ['UNICEF','unicef'],
  ['DELA','dela'], ['ParkBee','parkbee'], ['PostNL','postnl'], ['Kia','kia'], ['Samsung','rumor-has-it'],
];
const workflow = [
  ['Client briefing','Define the audience, objective, constraints and delivery formats.'],
  ['Concept and visual research','Develop ideas and references around the brief.'],
  ['Storyboard and art direction','Set the story, shot logic and visual language.'],
  ['Visual development','Test characters, environments and consistency.'],
  ['Generation and production','Create AI material and combine it with traditional production where useful.'],
  ['Animation, compositing and VFX','Build continuity across shots and add motion or effects.'],
  ['Editing, colour and sound','Shape the pacing, grade the picture and finish the sound.'],
  ['Multi-format delivery','Prepare masters and versions for the intended channels.'],
];
module.exports = { services, audiences, brands, workflow };
