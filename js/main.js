/* ═══════════════════════════════════════════════════════════
   RG PERFORMANCE · main.js
   Preloader, nav, split de texto, reveal, Lenis, hero interativo,
   transições por scroll, cronograma, vitrine Tracking/Hub,
   busca digitando e formulário do Raio-X (abre o WhatsApp).
   ═══════════════════════════════════════════════════════════ */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const pad = (n) => String(n).padStart(2, '0');
  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const WA = '5551981611090';

  /* ── Nav ─────────────────────────────────────────────── */
  const nav = $('#nav');
  const onScroll = () => nav.classList.toggle('scrolled', scrollY > 40);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const burger = $('.nav-burger');
  const menu = $('#mobileMenu');
  const toggleMenu = (open) => {
    menu.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', open);
    menu.setAttribute('aria-hidden', !open);
    document.body.style.overflow = open ? 'hidden' : '';
  };
  if (burger && menu) {
    burger.addEventListener('click', () => toggleMenu(!menu.classList.contains('open')));
    $$('a', menu).forEach((a) => a.addEventListener('click', () => toggleMenu(false)));
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('open')) toggleMenu(false); });
  }

  // Seção ativa: cada seção acende a pílula do bloco a que pertence
  const NAV_OF = {
    inicio: 'inicio', porque: 'inicio',
    'como-funciona': 'como-funciona', cronograma: 'como-funciona',
    estrutura: 'estrutura', documentado: 'estrutura', diferencial: 'estrutura',
    'para-quem': 'para-quem',
    sobre: 'sobre', faq: 'sobre', 'raio-x': 'sobre',
  };
  const pills = $$('.nav-pill');
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      const id = NAV_OF[en.target.id];
      if (id) pills.forEach((p) => p.classList.toggle('is-active', p.dataset.nav === id));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  Object.keys(NAV_OF).forEach((id) => { const el = document.getElementById(id); if (el) spy.observe(el); });

  /* ── Split de texto ──────────────────────────────────── */
  // Quebra o texto em palavras (e letras, se pedido), mantendo <br>, <em>, <strong>, <span>
  const split = (el, mode) => {
    let i = 0;
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((w) => {
            if (!w) return;
            if (/^\s+$/.test(w)) { frag.append(' '); return; }
            const wd = document.createElement('span');
            if (mode === 'chars') {
              wd.className = 'wd';
              [...w].forEach((c) => {
                const ch = document.createElement('span');
                ch.className = 'ch'; ch.textContent = c; ch.style.setProperty('--i', i++);
                wd.append(ch);
              });
            } else if (mode === 'words') {
              wd.className = 'wd';
              const wi = document.createElement('span');
              wi.className = 'wi'; wi.textContent = w; wi.style.setProperty('--i', i++);
              wd.append(wi);
            } else {
              wd.className = 'sw'; wd.textContent = w;
            }
            frag.append(wd);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') {
          n.classList.add('is-split');
          walk(n);
        }
      });
    };
    walk(el);
    el.classList.add('is-split');
  };
  $$('[data-chars]').forEach((el) => {
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    split(el, 'chars');
    el.style.setProperty('--base', (el.dataset.chars || 0) + 's');
    // a palavra serifada entra depois do resto: guarda o índice da 1ª letra dela
    const first = $('em .ch', el);
    if (first) el.style.setProperty('--em-i', first.style.getPropertyValue('--i'));
  });
  $$('[data-words]').forEach((el) => split(el, 'words'));
  $$('[data-scrub]').forEach((el) => split(el, 'scrub'));

  /* ── Reveal ──────────────────────────────────────────── */
  // Cascata automática dentro das grades
  ['.why-cards > *', '.doc-grid > *', '.diff-list > *', '.seg-grid > *', '.service-list > *', '.about-meta > *', '.team-stats > *']
    .forEach((sel) => $$(sel).forEach((el) => {
      el.setAttribute('data-reveal', '');
      const i = [...el.parentNode.children].indexOf(el);
      el.style.transitionDelay = `${(i % 4) * 90}ms`;
    }));
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      const el = en.target;
      el.classList.add(el.hasAttribute('data-words') ? 'in' : 'revealed');
      // depois de entrar, o atraso da cascata não pode atrasar o hover
      if (el.hasAttribute('data-reveal')) setTimeout(() => { el.style.transitionDelay = ''; }, 1600);
      io.unobserve(el);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  $$('[data-reveal], [data-words], .showcase').forEach((el) => io.observe(el));

  /* ── Scroll suave ────────────────────────────────────── */
  const lenis = window.Lenis && !reduce ? new Lenis({ lerp: 0.085, wheelMultiplier: 0.95 }) : null;
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href').slice(1);
    const el = id && document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    const target = id === 'inicio' ? 0 : el;
    if (lenis) lenis.scrollTo(target, { duration: 1.8, easing: easeInOut });
    else if (target === 0) scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    else el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    if (id === 'raio-x') setTimeout(() => $('#rxForm input[name="nome"]')?.focus({ preventScroll: true }), lenis ? 1900 : 700);
  });

  /* ── Hero interativo + transições por scroll ─────────── */
  const hero = $('#inicio');
  const windows = $$('[data-window]');
  const cta = $('#raio-x');
  const spSections = $$('#como-funciona, #sobre');
  const scrubs = $$('[data-scrub]').map((el) => ({ el, words: $$('.sw', el) }));
  const timeline = $('#timeline');
  const tlSteps = timeline ? $$('.tl-step', timeline) : [];
  const glow = $('.cursor-glow');
  const fine = matchMedia('(pointer: fine)').matches;

  let mx = 0, my = 0, tmx = 0, tmy = 0;                                // cursor normalizado (-1..1)
  let lx = innerWidth / 2, ly = innerHeight * 0.4, tlx = lx, tly = ly; // cursor em px
  let gx = lx, gy = ly;
  let pmx = 0, pmy = 0, speed = 0;
  window.heroState = { mx: 0, my: 0, speed: 0, hp: 0 };

  if (fine && !reduce) {
    addEventListener('mousemove', (e) => {
      tmx = (e.clientX / innerWidth) * 2 - 1;
      tmy = (e.clientY / innerHeight) * 2 - 1;
      tlx = e.clientX; tly = e.clientY;
      document.body.classList.add('has-cursor');
    }, { passive: true });
  } else if (!reduce) {
    // Celular: a inclinação do aparelho mexe a cena
    addEventListener('deviceorientation', (e) => {
      if (e.gamma == null) return;
      tmx = Math.max(-1, Math.min(1, e.gamma / 25));
      tmy = Math.max(-1, Math.min(1, (e.beta - 45) / 25));
    }, { passive: true });
  }

  // 0 quando o topo da seção entra pela base da tela, 1 quando sobe até "stop" da altura
  const enter = (el, stop) => clamp01((innerHeight - el.getBoundingClientRect().top) / (innerHeight * (1 - stop)));
  const through = (el) => {
    const r = el.getBoundingClientRect();
    return clamp01((innerHeight - r.top) / (innerHeight + r.height));
  };

  // Cronograma: a linha enche conforme a seção passa pelo meio da tela
  const vertical = matchMedia('(max-width: 1020px)');
  const tickTimeline = () => {
    if (!timeline) return;
    const r = timeline.getBoundingClientRect();
    let tp;
    if (reduce) tp = 1;
    else if (vertical.matches) tp = clamp01((innerHeight * 0.6 - r.top) / r.height);
    else tp = clamp01((innerHeight * 0.78 - r.top) / (innerHeight * 0.42));
    timeline.style.setProperty('--tp', tp.toFixed(4));
    tlSteps.forEach((s) => {
      const sr = s.getBoundingClientRect();
      const at = vertical.matches ? (sr.top - r.top) / r.height : (sr.left - r.left) / r.width;
      s.classList.toggle('on', tp >= at - 0.001 && tp > 0);
    });
  };

  const loop = (t) => {
    if (lenis) lenis.raf(t);

    mx += (tmx - mx) * 0.06; my += (tmy - my) * 0.06;
    speed += (Math.hypot(tmx - pmx, tmy - pmy) - speed) * 0.2;     // alimenta o giro do fundo
    pmx = tmx; pmy = tmy;
    lx += (tlx - lx) * 0.1; ly += (tly - ly) * 0.1;

    const hp = clamp01(scrollY / innerHeight);
    if (hp < 1) {
      hero.style.setProperty('--mx', mx.toFixed(4));
      hero.style.setProperty('--my', my.toFixed(4));
      hero.style.setProperty('--lx', lx.toFixed(1) + 'px');
      hero.style.setProperty('--ly', ly.toFixed(1) + 'px');
    }
    hero.style.setProperty('--hp', hp.toFixed(4));
    // fora da tela, o início some de vez: nada dele aparece por trás das outras seções
    hero.style.visibility = hp >= 1 ? 'hidden' : '';
    // texto do início: só pixels inteiros, senão a fonte fica borrada
    hero.style.setProperty('--tx', Math.round(mx * 10) + 'px');
    hero.style.setProperty('--ty', Math.round(my * 7 - hp * innerHeight * 0.14) + 'px');
    Object.assign(window.heroState, { mx, my, speed, hp });

    if (!reduce) {
      windows.forEach((w) => w.style.setProperty('--ap', enter(w, 0.25).toFixed(4)));
      if (cta) {
        cta.style.setProperty('--cp', enter(cta, 0.3).toFixed(4));
        cta.style.setProperty('--cw', through(cta).toFixed(4));
      }
      spSections.forEach((s) => s.style.setProperty('--sp', through(s).toFixed(4)));
      scrubs.forEach(({ el, words }) => {
        const r = el.getBoundingClientRect();
        if (r.top > innerHeight || r.bottom < 0) return;
        const n = clamp01((innerHeight * 0.85 - r.top) / (innerHeight * 0.55)) * words.length;
        words.forEach((w, i) => w.style.setProperty('--o', (0.16 + 0.84 * clamp01(n - i)).toFixed(3)));
      });
    }
    tickTimeline();

    if (glow && fine) {
      gx += (tlx - gx) * 0.12; gy += (tly - gy) * 0.12;
      glow.style.transform = `translate3d(${gx}px, ${gy}px, 0)`;
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);

  /* ── Vitrine: Tracking RG / Hub RG ───────────────────── */
  const PRODUCTS = {
    tracking: {
      url: 'tracking.rgperformance.co',
      screens: [
        { k: 'visao-geral', t: 'Visão geral', c: 'Contatos, custo por contato e retorno do mês numa tela só. Você abre e entende em dez segundos.' },
        { k: 'ga4', t: 'Site e Google', c: 'Quem chegou pelo Google, por qual página e quantos viraram conversa no WhatsApp.' },
        { k: 'meta', t: 'Anúncios', c: 'Cada campanha com o que gastou e quantos contatos trouxe. O que não paga, a gente corta.' },
        { k: 'criativos', t: 'Criativos', c: 'Quais fotos e vídeos trazem cliente e quais só trazem curtida.' },
        { k: 'ia', t: 'Leitura com IA', c: 'Um resumo em português do que mudou na semana e do que fazer a seguir.' },
      ],
    },
    hub: {
      url: 'hub.rgperformance.co',
      screens: [
        { k: 'visao-geral', t: 'Visão geral', c: 'Em que etapa está o projeto, o que já foi entregue e o que vem agora.' },
        { k: 'roadmap', t: 'Roadmap', c: 'O plano dos próximos meses com data. Nada de “estamos vendo”.' },
        { k: 'demandas', t: 'Demandas', c: 'Pediu um ajuste? Fica registrado, com responsável e prazo.' },
        { k: 'cronograma', t: 'Cronograma', c: 'Os 14 dias da implantação, dia a dia, com o que já foi feito marcado.' },
        { k: 'reunioes', t: 'Reuniões', c: 'Pauta, decisões e próximos passos de cada conversa, por escrito.' },
      ],
    },
  };
  const showcase = $('.showcase');
  if (showcase) {
    const screen = $('.sc-screen', showcase);
    const url = $('.sc-url', showcase);
    const tabsEl = $('#scTabs');
    const caption = $('#scCaption');
    const products = $$('.sc-product', showcase);
    let product = 'tracking', idx = 0, timer = null, visible = false;
    const imgs = {};

    // Pré-cria as imagens dos dois produtos (lazy) para trocar sem piscar
    const existing = $('.sc-img', screen);
    Object.entries(PRODUCTS).forEach(([p, d]) => d.screens.forEach((s, i) => {
      let img;
      if (p === 'tracking' && i === 0 && existing) img = existing;
      else {
        img = new Image();
        img.className = 'sc-img'; img.loading = 'lazy'; img.decoding = 'async';
        img.width = 1600; img.height = 1000;
        img.alt = `${p === 'hub' ? 'Hub RG' : 'Tracking RG'}: ${s.t.toLowerCase()}`;
        img.dataset.src = `assets/produto/${p}-${s.k}.webp`;
        screen.append(img);
      }
      imgs[`${p}-${i}`] = img;
    }));
    const load = (img) => { if (img.dataset.src) { img.src = img.dataset.src; delete img.dataset.src; } };

    const renderTabs = () => {
      tabsEl.innerHTML = PRODUCTS[product].screens
        .map((s, i) => `<button class="sc-tab" type="button" data-i="${i}">${s.t} <small>${pad(i + 1)}</small></button>`).join('');
    };
    const show = (i) => {
      const d = PRODUCTS[product];
      idx = (i + d.screens.length) % d.screens.length;
      $$('.sc-img', screen).forEach((im) => im.classList.remove('is-on'));
      const img = imgs[`${product}-${idx}`];
      load(img);
      img.classList.add('is-on');
      load(imgs[`${product}-${(idx + 1) % d.screens.length}`]);
      $$('.sc-tab', tabsEl).forEach((t, j) => {
        t.classList.remove('is-active');
        if (j === idx) { void t.offsetWidth; t.classList.add('is-active'); }
      });
      caption.textContent = d.screens[idx].c;
      url.textContent = d.url;
      schedule();
    };
    const schedule = () => {
      clearTimeout(timer);
      if (visible && !reduce) timer = setTimeout(() => show(idx + 1), 5500);
    };
    const setProduct = (p) => {
      product = p;
      products.forEach((b) => {
        const on = b.dataset.product === p;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-selected', on);
      });
      renderTabs();
      show(0);
    };
    products.forEach((b) => b.addEventListener('click', () => setProduct(b.dataset.product)));
    tabsEl.addEventListener('click', (e) => { const t = e.target.closest('.sc-tab'); if (t) show(+t.dataset.i); });
    new IntersectionObserver(([en]) => {
      visible = en.isIntersecting;
      if (visible) { load(imgs['hub-0']); schedule(); } else clearTimeout(timer);
    }, { threshold: 0.3 }).observe(showcase);
    renderTabs();
    show(0);
  }

  /* ── Busca digitando (card "Google") ─────────────────── */
  $$('[data-type-text]').forEach((el) => {
    const QUERIES = [el.dataset.typeText, 'dentista aberto agora perto de mim', 'oficina de confiança zona sul'];
    const res = $('.mse-res--on b', el.closest('.mock-search'));
    const resText = res ? res.textContent : '';
    if (reduce) { el.textContent = QUERIES[0]; return; }
    let q = 0, c = 0, dir = 1, running = false;
    const step = () => {
      const s = QUERIES[q];
      c += dir;
      el.textContent = s.slice(0, c);
      if (res) res.textContent = c === s.length ? resText : '';
      let wait = dir > 0 ? 55 + Math.random() * 60 : 22;
      if (dir > 0 && c >= s.length) { dir = -1; wait = 2400; }
      else if (dir < 0 && c <= 0) { dir = 1; q = (q + 1) % QUERIES.length; wait = 500; }
      if (running) setTimeout(step, wait);
    };
    new IntersectionObserver(([en]) => {
      if (en.isIntersecting && !running) { running = true; step(); }
      else if (!en.isIntersecting) running = false;
    }).observe(el);
  });

  /* ── Formulário do Raio-X → WhatsApp ─────────────────── */
  const form = $('#rxForm');
  const msg = $('#rxMsg');
  if (form) {
    const tel = form.elements.whatsapp;
    tel.addEventListener('input', () => {
      const d = tel.value.replace(/\D/g, '').slice(0, 11);
      let v = d;
      if (d.length > 2) v = `(${d.slice(0, 2)}) ${d.slice(2)}`;
      if (d.length > 3) v = `(${d.slice(0, 2)}) ${d.slice(2, 3)} ${d.slice(3)}`;
      if (d.length > 7) v = `(${d.slice(0, 2)}) ${d.slice(2, 3)} ${d.slice(3, 7)}-${d.slice(7)}`;
      tel.value = v;
    });
    form.addEventListener('input', (e) => e.target.closest('.rx-f')?.classList.remove('err'));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const f = form.elements;
      if (f.site.value) return; // robô
      let bad = null;
      ['nome', 'whatsapp', 'negocio', 'segmento'].forEach((n) => {
        const el = f[n];
        const ok = n === 'whatsapp' ? el.value.replace(/\D/g, '').length >= 10 : el.value.trim().length > 1;
        el.closest('.rx-f').classList.toggle('err', !ok);
        if (!ok && !bad) bad = el;
      });
      if (bad) { msg.textContent = 'Preenche os campos marcados para a gente montar o seu Raio-X.'; bad.focus(); return; }
      const lines = [
        'Olá, RG! Quero o Raio-X grátis do meu Google.',
        '',
        `Nome: ${f.nome.value.trim()}`,
        `WhatsApp: ${f.whatsapp.value.trim()}`,
        `Negócio: ${f.negocio.value.trim()}`,
        f.bairro.value.trim() ? `Bairro/cidade: ${f.bairro.value.trim()}` : null,
        `Segmento: ${f.segmento.value}`,
      ].filter((l) => l !== null);
      const href = `https://wa.me/${WA}?text=${encodeURIComponent(lines.join('\n'))}`;
      msg.textContent = 'Abrindo o WhatsApp com seus dados. É só enviar a mensagem.';
      if (typeof window.gtag === 'function') window.gtag('event', 'generate_lead', { form: 'raio-x' });
      const w = window.open(href, '_blank', 'noopener');
      if (!w) location.href = href;
    });
  }

  /* ── Preloader ───────────────────────────────────────── */
  const loader = $('#loader');
  const count = $('#loaderCount');
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  if (!location.hash) scrollTo(0, 0);
  if (lenis) lenis.stop();

  const MIN = reduce ? 300 : 3800;
  const t0 = performance.now();
  let loaded = false, p = 0, finished = false;
  const img = $('#heroImg');
  const imgReady = !img || img.complete ? Promise.resolve() : new Promise((r) => { img.onload = img.onerror = r; });
  Promise.race([
    Promise.all([imgReady, document.fonts ? document.fonts.ready : null]),
    new Promise((r) => setTimeout(r, 6000)),
  ]).then(() => { loaded = true; });

  const open = () => {
    document.body.classList.remove('is-loading');
    document.body.classList.add('is-ready');
    if (lenis) lenis.start();
    if (location.hash) {
      const el = document.getElementById(location.hash.slice(1));
      if (el) setTimeout(() => (lenis ? lenis.scrollTo(el, { duration: 1.4, easing: easeInOut }) : el.scrollIntoView()), 300);
    }
  };
  // Abertura: o logo vira uma janela (multiply: branco = transparente)
  // e dá um zoom gigante para dentro da haste do "F", revelando o site.
  const finish = () => {
    if (finished) return;
    finished = true;
    loader.classList.add('done');
    if (reduce) { open(); loader.hidden = true; return; }
    setTimeout(() => {
      try {
        const logo = $('.loader-logo', loader);
        const lr = logo.getBoundingClientRect();
        const target = $('.loader-i', loader) || logo;
        const ir = target.getBoundingClientRect();
        const at = parseFloat(target.dataset.stem || '0.5');
        const ox = ir.left + ir.width * at - lr.left;
        const oy = ir.top + ir.height * 0.52 - lr.top;
        const stem = Math.max(ir.width * 0.22, 4);
        logo.style.transformOrigin = `${ox}px ${oy}px`;
        loader.style.setProperty('--zoom', Math.min(Math.ceil((Math.max(innerWidth, innerHeight) * 2.4) / stem), 400));
      } catch (err) { console.warn(err); }
      loader.classList.add('reveal');
      open();
      setTimeout(() => loader.classList.add('gone'), 1900);
      setTimeout(() => { loader.hidden = true; }, 2500);
    }, 650);
  };
  const tickLoader = (now) => {
    const time = clamp01((now - t0) / MIN);
    const target = loaded ? time : Math.min(time, 0.86);
    p += (target - p) * 0.08;
    if (target >= 1 && p > 0.995) p = 1;
    loader.style.setProperty('--p', p.toFixed(4));
    count.textContent = String(Math.round(p * 100)).padStart(3, '0');
    if (p >= 1) finish(); else requestAnimationFrame(tickLoader);
  };
  requestAnimationFrame(tickLoader);

  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();
})();
