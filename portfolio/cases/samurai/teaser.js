(() => {
  // Replace these together when the final teaser is available.
  const versions = ["N0KGKW05YyE","R92WUSxbPq4","dSPFnT34mHo","zdGUuZlGVpM","-3brFog0vDA"];
  let last;
  try { last = sessionStorage.getItem('oathLastMix'); } catch {}
  function chooseMix() {
    const pool = versions.filter(id => id !== last);
    last = pool[Math.floor(Math.random() * pool.length)] || versions[0];
    try { sessionStorage.setItem('oathLastMix', last); } catch {}
    return last;
  }
  const end = 61;
  const stills = [
  {
    "path": "cases/samurai/duel.webp",
    "label": "Karah and Katsagura in the qualification duel",
    "width": 1440,
    "height": 810
  },
  {
    "path": "cases/samurai/awakening.webp",
    "label": "Karah’s awakening",
    "width": 1440,
    "height": 810
  },
  {
    "path": "cases/samurai/titan.webp",
    "label": "The ambush in the mist",
    "width": 1440,
    "height": 810
  },
  {
    "path": "cases/samurai/hakara.webp",
    "label": "Master Hakara and young Katsagura above the clouds",
    "width": 1440,
    "height": 810
  }
];
  const project = window.portfolioProjects?.find(p => p.id === 'samurai');
  if (project) {
    project.cover = stills[0];
    project.gallery.unshift(...stills.slice(1));
    project.teaserElement = 'oath-teaser';
  }
  customElements.define('oath-teaser', class extends HTMLElement {
    connectedCallback() {
      if (this.shadowRoot) return;
      const id = chooseMix();
      const root = this.attachShadow({mode:'open'});
      root.innerHTML = `<style>
        :host{display:block;width:100%;min-width:0}
        .stage{aspect-ratio:16/9;position:relative;background:#090909;overflow:hidden;border-radius:10px}
        button,iframe,img{display:block;width:100%;height:100%;padding:0;border:0;position:absolute;inset:0}
        button{cursor:pointer;background:#111;color:white}
        button:focus-visible{outline:4px solid white;outline-offset:-5px;z-index:1}
        img{object-fit:cover}
        b{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);background:#101010cf;border:1px solid #fff9;border-radius:40px;padding:14px 22px;white-space:nowrap;font:600 16px system-ui}
        button:hover b{background:#000}
        footer{display:flex;flex-wrap:wrap;justify-content:space-between;margin:12px 0 20px;gap:8px;font:14px/1.5 system-ui}
        a{color:inherit;text-underline-offset:3px}
      </style><div class="stage"><button type="button" aria-label="Play Samurai’s Oath teaser"><img alt="" src="/portfolio/cases/samurai/duel.webp"><b>▶  Play teaser</b></button></div><footer><span>Created by Gavin Kempenaar</span><a href="https://youtu.be/${id}" target="_blank" rel="noopener">YouTube ↗</a></footer>`;
      root.querySelector('button').onclick = () => {
        const player = document.createElement('iframe');
        player.title = 'Samurai’s Oath — Teaser';
        player.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
        player.allowFullscreen = true;
        player.referrerPolicy = 'strict-origin-when-cross-origin';
        player.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&playsinline=1&rel=0' + (end ? '&end=' + end : '');
        root.querySelector('.stage').replaceChildren(player);
        player.focus();
      };
    }
  });
})();