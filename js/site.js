(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // Pedido: o recado se monta com o que a pessoa marca (não depende de animação)
  const recado = $('#recado'), enviar = $('#enviar');
  $('.ops').addEventListener('change', () => {
    const v = $$('.ops input:checked').map(i => i.value);
    const lista = v.length > 1 ? v.slice(0, -1).join(', ') + ' e ' + v[v.length - 1] : v[0];
    const t = v.length ? `Oi! Vim pelo site e queria pedir: ${lista}. O que tem hoje?` : 'Oi! Vim pelo site e queria fazer um pedido. O que tem hoje?';
    recado.textContent = t;
    enviar.href = 'https://wa.me/5519993692000?text=' + encodeURIComponent(t);
  });

  // Botão fixo: só aparece depois do hero e quando não há outro botão de pedido na tela nem o fim da página
  const pede = $('.pede'), vistos = new Set();
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => {
      es.forEach(e => vistos[e.isIntersecting ? 'add' : 'delete'](e.target));
      pede.classList.toggle('on', !vistos.size);
    });
    $$('[data-cta],.hero,.pedido,.pe').forEach(e => io.observe(e));
  }

  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);

  // Título em palavras: o texto inteiro fica para o leitor de tela, as palavras são só visuais
  const partir = h => {
    const t = h.textContent.trim();
    h.innerHTML = `<span class="sr">${t}</span><span aria-hidden="true">${t.split(/\s+/).map(p => `<span class="w"><span>${p}</span></span>`).join(' ')}</span>`;
    const html = t;
    return { p: $$('.w>span', h), volta: () => { h.textContent = html; } };
  };

  const mm = gsap.matchMedia();
  mm.add({ mov: '(prefers-reduced-motion: no-preference)', largo: '(min-width:800px)' }, ctx => {
    const { mov, largo } = ctx.conditions;
    if (!mov) return;
    const raiz = document.documentElement, desfaz = [];
    raiz.classList.add('mov');

    // Um motor só: Lenis. No toque ele deixa a rolagem nativa do aparelho.
    let lenis, tic;
    if (window.Lenis) {
      lenis = new Lenis({ autoRaf: false, lerp: .11, anchors: true });
      lenis.on('scroll', ScrollTrigger.update);
      tic = t => lenis.raf(t * 1000);
      gsap.ticker.add(tic); gsap.ticker.lagSmoothing(0);
    }

    // 1. Hero: a foto assenta, as palavras sobem. O botão fica visível desde o começo.
    const h1 = partir($('[data-hero]')); desfaz.push(h1.volta);
    gsap.timeline({ defaults: { ease: 'expo.out' } })
      .from('.hero-foto img', { scale: 1.16, transformOrigin: '80% 70%', duration: 1.7 }, 0)
      .from(h1.p, { yPercent: 115, rotate: 5, duration: 1, stagger: .075 }, .08)
      .from('.hero-txt>p', { y: 22, opacity: 0, duration: .8 }, .45)
      .from('.acoes', { y: 16, duration: .8 }, .5);
    gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } })
      .to('.hero-foto', { yPercent: largo ? 16 : 8, ease: 'none' }, 0)
      .to('.hero-txt', { yPercent: largo ? -14 : -6, ease: 'none' }, 0);
    if (matchMedia('(hover:hover) and (pointer:fine)').matches) {
      const x = gsap.quickTo('.hero-foto', 'x', { duration: .9, ease: 'power3' });
      gsap.set('.hero-foto', { scale: 1.03 });
      const mexe = e => x((e.clientX / innerWidth - .5) * -24), zera = () => x(0);
      const hero = $('.hero');
      hero.addEventListener('pointermove', mexe); hero.addEventListener('pointerleave', zera); addEventListener('blur', zera);
      desfaz.push(() => { hero.removeEventListener('pointermove', mexe); hero.removeEventListener('pointerleave', zera); removeEventListener('blur', zera); });
    }

    // 2. Lousa: começa colada na palavra "Bienvenue" e abre até mostrar o balcão inteiro
    const lh = partir($('.lousa h2')); desfaz.push(lh.volta);
    gsap.timeline({ scrollTrigger: { trigger: '.lousa', start: 'top bottom', end: 'bottom bottom', scrub: true } })
      .fromTo('.lousa-foto', { scale: largo ? 2.5 : 1.9 }, { scale: 1, transformOrigin: largo ? '29% 10%' : '50% 12%', ease: 'power1.inOut', duration: .8 }, .12)
      .to({}, { duration: .08 });
    gsap.from([...lh.p, '.lousa-txt p'], { yPercent: 115, opacity: 0, duration: .9, stagger: .08, ease: 'expo.out', scrollTrigger: { trigger: '.lousa', start: 'top 25%' } });

    // 3. Passeio: a rolagem vira um passo de lado ao longo do balcão
    const passeio = $('.passeio'), trilho = $('.trilho');
    const anda = () => Math.max(0, trilho.scrollWidth - innerWidth);
    const mede = () => passeio.style.setProperty('--anda', anda() + 'px');
    mede(); ScrollTrigger.addEventListener('refreshInit', mede);
    const pan = gsap.to(trilho, { x: () => -anda(), ease: 'none', scrollTrigger: { trigger: passeio, start: 'top top', end: 'bottom bottom', scrub: true, invalidateOnRefresh: true } });
    $$('.item').forEach((it, i) => {
      const st = { trigger: it, containerAnimation: pan, start: 'left right', end: 'right left', scrub: true };
      $$('.quadro img', it).forEach(im => gsap.fromTo(im, { xPercent: -8 }, { xPercent: 8, ease: 'none', scrollTrigger: { ...st } }));
      // a palavra anda mais rápido que a parede e passa por cima da foto
      gsap.fromTo($('h2', it), { x: () => innerWidth * (i ? .2 : .06) }, { x: () => innerWidth * -.05, ease: 'none', scrollTrigger: { ...st, invalidateOnRefresh: true } });
    });
    // teclado: link focado fora da tela traz o passeio até ele
    const foca = e => {
      const it = e.target.closest('.item'); if (!it || !e.target.matches(':focus-visible')) return;
      const y = passeio.getBoundingClientRect().top + scrollY + Math.min(it.offsetLeft - innerWidth * .05, anda());
      scrollTo({ top: y, behavior: 'instant' });
    };
    trilho.addEventListener('focusin', foca);

    // 4. Forno: a boca em arco abre até tomar a tela
    const corte = largo ? 'inset(44% 33% 0% 33% round 50vw 50vw 0 0)' : 'inset(38% 12% 0% 12% round 50vw 50vw 0 0)';
    const tf = gsap.timeline({ scrollTrigger: { trigger: '.forno', start: 'top 60%', end: 'bottom bottom', scrub: true } });
    tf.set({}, {}, 1)
      .fromTo('.forno-foto', { clipPath: corte }, { clipPath: 'inset(0% 0% 0% 0% round 0vw 0vw 0 0)', ease: 'power2.inOut', duration: .42 }, .24)
      .fromTo('.forno-foto img', { scale: 1.35 }, { scale: 1, ease: 'power1.out', duration: .62 }, .1)
      .to('.forno-antes', { y: -70, autoAlpha: 0, duration: .12 }, .34)
      .fromTo('.forno-txt', { y: 60, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .12 }, .6);

    // 5 e 6. Salão e pedido
    $$('.casa [data-split],.pedido [data-split]').forEach(h => {
      const s = partir(h); desfaz.push(s.volta);
      gsap.from(s.p, { yPercent: 115, rotate: 4, duration: 1, stagger: .08, ease: 'expo.out', scrollTrigger: { trigger: h, start: 'top 88%' } });
    });
    $$('[data-abre]').forEach((q, i) => {
      gsap.from(q, { clipPath: i ? 'inset(100% 0% 0% 0%)' : 'inset(0% 100% 0% 0%)', duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: q.parentNode, start: 'top 80%' } });
      gsap.fromTo($('img', q), { scale: 1.16, yPercent: -5 }, { yPercent: 5, ease: 'none', scrollTrigger: { trigger: q.parentNode, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
    gsap.from('.ops label', { y: 34, duration: .8, stagger: .05, ease: 'expo.out', scrollTrigger: { trigger: '.ops', start: 'top 92%' } });
    gsap.from('.pe .nome span', { yPercent: 60, stagger: .06, ease: 'none', scrollTrigger: { trigger: '.pe', start: 'top bottom', end: 'bottom bottom', scrub: true } });

    const refaz = () => ScrollTrigger.refresh();
    document.fonts && document.fonts.ready.then(refaz);
    return () => {
      raiz.classList.remove('mov'); passeio.style.removeProperty('--anda');
      ScrollTrigger.removeEventListener('refreshInit', mede); trilho.removeEventListener('focusin', foca);
      if (lenis) { gsap.ticker.remove(tic); lenis.destroy(); }
      desfaz.forEach(f => f());
    };
  });
})();
