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
    "path": "cases/samurai/enma.webp",
    "label": "Enma on the battlefield",
    "width": 1440,
    "height": 810
  },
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
  },
  {
    "path": "cases/samurai/sky.webp",
    "label": "The islands of Alem",
    "width": 1440,
    "height": 810
  }
];
  const copy = {
  "en": [
    "I’m Gavin Kempenaar. I wrote Samurai’s Oath and drew its characters long before I could see them move. The same man once saved Karah and Katsagura. Today they face each other in his dojo.",
    "From my sketchbooks to the screen",
    "I went back to my old pencil drawings to make this teaser. I use AI to explore how my characters fight and bring the islands I drew to life. My dream is to turn this story into an anime series. This teaser is my way of asking if you’d like to see more.",
    "Would you watch episode one?",
    "Which moment stayed with you? Your feedback will help me decide whether to make the pilot.",
    "Share teaser",
    "Leave feedback",
    "Open email draft",
    "Your message is private. Send it from your email app to Gavin.Kempenaar@gmail.com.",
    "Link copied",
    "Copy this link",
    "Original sketches",
    "Play teaser",
    "Created by"
  ],
  "nl": [
    "Ik ben Gavin Kempenaar. Ik schreef Samurai’s Oath en tekende de personages lang voordat ik ze kon laten bewegen. Ooit redde dezelfde man het leven van Karah en Katsagura. Vandaag staan ze tegenover elkaar in zijn dojo.",
    "Van mijn schetsboek naar het scherm",
    "Voor deze teaser ben ik teruggegaan naar mijn oude potloodtekeningen. Met AI onderzoek ik hoe mijn personages vechten en breng ik de eilanden die ik tekende tot leven. Mijn droom is om hier een animeserie van te maken. Met deze teaser wil ik ontdekken of jullie verder willen kijken.",
    "Zou jij de eerste aflevering kijken?",
    "Welk moment blijft je bij? Je reactie helpt me beslissen of ik de pilot ga maken.",
    "Deel de teaser",
    "Laat een reactie achter",
    "Open conceptmail",
    "Je reactie is privé. Verstuur hem vanuit je mailapp naar Gavin.Kempenaar@gmail.com.",
    "Link gekopieerd",
    "Kopieer deze link",
    "Originele schetsen",
    "Bekijk teaser",
    "Gemaakt door"
  ],
  "es": [
    "Soy Gavin Kempenaar. Escribí Samurai’s Oath y dibujé a sus personajes mucho antes de verlos en movimiento. Un mismo hombre salvó a Karah y a Katsagura. Hoy se enfrentan en su dojo.",
    "De mis bocetos a la pantalla",
    "Para este avance volví a mis antiguos dibujos a lápiz. Con ayuda de la IA exploro los movimientos de los personajes y doy vida a las islas que dibujé. Sueño con convertir esta historia en una serie de anime y quiero saber si te gustaría ver más.",
    "¿Verías el primer episodio?",
    "¿Qué momento recuerdas mejor? Tu opinión me ayudará a decidir si produzco el piloto.",
    "Compartir avance",
    "Deja tu opinión",
    "Abrir borrador",
    "Tu mensaje es privado. Envíalo desde tu correo a Gavin.Kempenaar@gmail.com.",
    "Enlace copiado",
    "Copia este enlace",
    "Bocetos originales",
    "Ver avance",
    "Creado por"
  ]
};
  const lang = new URLSearchParams(location.search).get('lang');
  const c = ['nl','es'].includes(lang) ? copy[lang] : copy.en;
  const project = window.portfolioProjects?.find(p => p.id === 'samurai');
  if (project) {
    project.summary = c[0];
    project.details = [{heading:c[1], text:c[2]}];
    project.cover = {...stills[1], thumbnailPosition:"50% 50%"};
    project.gallery.unshift(...stills);
    project.teaserElement = 'oath-teaser';
  }
  customElements.define('oath-sketches', class extends HTMLElement {
    connectedCallback() {
      if (this.shadowRoot) return;
      this.attachShadow({mode:'open'}).innerHTML = `<style>:host{display:block;width:100%;margin:24px auto}div{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;max-width:800px}img{width:100%;height:auto;border-radius:8px}a{color:inherit;text-decoration:none;font:14px/1.6 system-ui}</style>
      <h3>${c[11]}</h3><div>${['Karah','Hakara'].map(n=>{const src='/portfolio/cases/samurai/'+n.toLowerCase()+'-pencil.webp';return '<a href="'+src+'" target="_blank" rel="noopener"><img src="'+src+'" loading="lazy" alt="'+n+'"> '+n+'</a>'}).join('')}</div>`;
    }
  });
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
      </style><p style="font:500 clamp(17px,1.5vw,22px)/1.35 system-ui;margin:0 0 16px">${["Two rivals. One master. What would you swear to the man who saved your life?","Twee rivalen. Eén meester. Wat zou jij de man beloven die je leven heeft gered?","Dos rivales. Un maestro. ¿Qué le prometerías al hombre que te salvó la vida?"][lang==='nl'?1:lang==='es'?2:0]}</p><div class="stage"><button type="button" aria-label="${c[12]} · Samurai’s Oath"><img alt="" src="/portfolio/cases/samurai/duel.webp"><b>▶  ${c[12]}</b></button></div><footer><span>${c[13]} Gavin Kempenaar</span><a href="https://youtu.be/${id}" target="_blank" rel="noopener">YouTube ↗</a></footer>
      <style>
      .tools{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-bottom:12px}
      button.action{position:static;inset:auto;width:auto;height:auto;color:inherit;background:transparent;border:1px solid currentColor;border-radius:25px;padding:10px 16px;font:600 14px system-ui}
      button.action:hover{opacity:.75}button.action:focus-visible{outline:2px solid currentColor;outline-offset:3px}
      form{font:16px/1.45 system-ui;max-width:620px;padding:10px 0 24px}textarea{display:block;box-sizing:border-box;width:100%;border:1px solid currentColor;background:transparent;color:inherit;font:inherit;border-radius:8px;padding:12px;margin:12px 0}small{display:block;margin:10px 0;overflow-wrap:anywhere}
      </style><div class="tools"><button class="action share" type="button">${c[5]}</button><button type="button" class="action react" aria-expanded="false" aria-controls="reply">${c[6]}</button><span role="status"></span></div>
      <form hidden id="reply"><strong>${c[3]}</strong><label><small>${c[4]}</small><textarea name="message" rows="4" maxlength="850" required></textarea></label><small>${c[8]}</small><button class="action" type="submit">${c[7]}</button></form>`;
      const url = ['nl','es'].includes(lang) ? 'https://gavinkempenaar.com/portfolio/?lang='+lang+'#project/samurai' : 'https://gavinkempenaar.com/portfolio/cases/samurai/';
      root.querySelector('.share').onclick = async () => {
        if (navigator.share) try {await navigator.share({title:'Samurai’s Oath',url}); return} catch(e){if(e.name==='AbortError')return}
        try {await navigator.clipboard.writeText(url);root.querySelector('[role=status]').textContent=c[9]} catch {window.prompt(c[10],url)}
      };
      const form = root.querySelector('form');
      root.querySelector('.react').onclick = e => {
        form.hidden = !form.hidden;
        e.currentTarget.setAttribute('aria-expanded',String(!form.hidden));
        if(!form.hidden)form.elements.message.focus();
      };
      form.onsubmit = e => {
        e.preventDefault();
        const msg = form.elements.message.value.trim();
        if(msg)location.href = 'mailto:Gavin.Kempenaar@gmail.com?subject=Samurai%27s%20Oath%20%2F%20Teaser%20'+(versions.indexOf(id)+1)+'&body='+encodeURIComponent(msg);
      };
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