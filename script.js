/* ==========================================================
   4 anos com a gatona ❤️ — script.js
   JavaScript puro, sem bibliotecas.
   Seções:
     1. Configurações (edite aqui!)
     2. Música com fade-in / fade-out
     3. Abertura do envelope e transição para o site
     4. Contador de tempo juntos
     5. Carrossel de fotos
     6. Cards de motivos
     7. Corações flutuantes
     8. Fallback para fotos que ainda não foram adicionadas
   ========================================================== */
(function () {
  "use strict";

  /* ---------- 1. CONFIGURAÇÕES ---------- */
  const CONFIG = {
    // Data de início do namoro (ano, mês-1, dia) — meses no JS começam em 0 (dezembro = 11)
    startDate: new Date(2022, 11, 3, 0, 0, 0),
    musicVolume: 0.3,        // volume máximo da música (0.0 a 1.0)
    fadeInMs: 3500,          // duração do fade-in ao abrir o cartão / dar play
    fadeOutMs: 1400,         // duração do fade-out ao pausar
    carouselIntervalMs: 5000 // tempo de cada foto no carrossel (5 segundos)
  };

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));


  /* ---------- 2. MÚSICA COM FADE ---------- */
  const audio = $("#bg-music");
  const musicBtn = $("#music-toggle");
  let fadeFrame = null;
  let wantsMusic = false; // estado desejado (tocando ou pausado)

  /** Anima o volume do <audio> até "target" em "duration" ms (curva suave). */
  function fadeVolume(target, duration, onDone) {
    cancelAnimationFrame(fadeFrame);
    const from = audio.volume;
    const start = performance.now();

    function step(now) {
      const p = Math.min(1, (now - start) / duration);
      const eased = p * p * (3 - 2 * p); // smoothstep
      audio.volume = Math.max(0, Math.min(1, from + (target - from) * eased));
      if (p < 1) {
        fadeFrame = requestAnimationFrame(step);
      } else if (onDone) {
        onDone();
      }
    }
    fadeFrame = requestAnimationFrame(step);
  }

  function playMusic() {
    wantsMusic = true;
    updateMusicButton();
    if (audio.paused) audio.volume = 0;
    const attempt = audio.play();
    if (attempt && attempt.then) {
      attempt
        .then(() => fadeVolume(CONFIG.musicVolume, CONFIG.fadeInMs))
        .catch((err) => {
          // Arquivo ausente ou navegador bloqueou o autoplay
          console.warn("Não foi possível tocar a música:", err);
          wantsMusic = false;
          updateMusicButton();
        });
    } else {
      fadeVolume(CONFIG.musicVolume, CONFIG.fadeInMs);
    }
  }

  function pauseMusic() {
    wantsMusic = false;
    updateMusicButton();
    fadeVolume(0, CONFIG.fadeOutMs, () => {
      if (!wantsMusic) audio.pause(); // só pausa se ninguém deu play no meio do fade
    });
  }

  function updateMusicButton() {
    musicBtn.classList.toggle("is-paused", !wantsMusic);
    musicBtn.setAttribute("aria-pressed", String(wantsMusic));
    musicBtn.setAttribute("aria-label", wantsMusic ? "Pausar música" : "Tocar música");
  }

  musicBtn.addEventListener("click", () => (wantsMusic ? pauseMusic() : playMusic()));
  audio.addEventListener("error", () => console.warn("Arquivo de música não encontrado em: " + audio.getAttribute("src")));


  /* ---------- 3. ENVELOPE E TRANSIÇÃO ---------- */
  const intro = $("#intro");
  const envelope = $("#envelope");
  const letter = $("#letter");
  const main = $("#main");
  const btnContinue = $("#btn-continue");
  let opened = false;

  envelope.addEventListener("click", () => {
    if (opened) return;
    opened = true;

    playMusic(); // o clique é o gesto do usuário que libera o áudio
    envelope.classList.add("is-open");
    intro.classList.add("is-opening");
    musicBtn.classList.add("is-visible");

    // depois que a aba abre e a cartinha sobe, revela a carta completa
    setTimeout(() => {
      intro.classList.add("show-letter");
      letter.setAttribute("aria-hidden", "false");
      envelope.setAttribute("aria-hidden", "true");
      envelope.tabIndex = -1;
    }, 1500);
  });

  btnContinue.addEventListener("click", () => {
    intro.classList.add("is-hidden");
    document.body.classList.remove("is-locked");
    main.classList.add("is-visible");
    main.setAttribute("aria-hidden", "false");
    window.scrollTo({ top: 0 });
    createFloatingHearts();
    carousel.start();
    setTimeout(() => { intro.style.display = "none"; }, 950);
  });


  /* ---------- 4. CONTADOR ---------- */
  const el = {
    years: $("#c-years"), months: $("#c-months"), days: $("#c-days"),
    hours: $("#c-hours"), minutes: $("#c-minutes"), seconds: $("#c-seconds"),
    badge: $("#anniversary-badge")
  };

  /** Soma meses respeitando o fim do mês (ex.: 31/01 + 1 mês = 28 ou 29/02). */
  function addMonths(date, n) {
    const d = new Date(date.getFullYear(), date.getMonth() + n, 1,
      date.getHours(), date.getMinutes(), date.getSeconds());
    const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    d.setDate(Math.min(date.getDate(), lastDay));
    return d;
  }

  /** Soma dias pelo calendário (seguro contra horário de verão). */
  function addDays(date, n) {
    const d = new Date(date);
    d.setDate(d.getDate() + n);
    return d;
  }

  /** Diferença exata em anos/meses/dias/horas/minutos/segundos. */
  function timeTogether(start, now) {
    if (now < start) return { years: 0, months: 0, days: 0, hours: 0, minutes: 0, seconds: 0 };

    let totalMonths = (now.getFullYear() - start.getFullYear()) * 12 + (now.getMonth() - start.getMonth());
    if (addMonths(start, totalMonths) > now) totalMonths--;

    const anchor = addMonths(start, totalMonths);
    let days = 0;
    while (addDays(anchor, days + 1) <= now) days++;

    let rest = Math.floor((now - addDays(anchor, days)) / 1000); // segundos restantes (< 1 dia)
    const hours = Math.floor(rest / 3600); rest %= 3600;
    const minutes = Math.floor(rest / 60);
    const seconds = rest % 60;

    return {
      years: Math.floor(totalMonths / 12),
      months: totalMonths % 12,
      days, hours, minutes, seconds
    };
  }

  const pad = (n) => String(n).padStart(2, "0");
  const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

  function updateCounter() {
    const now = new Date();
    const t = timeTogether(CONFIG.startDate, now);

    el.years.textContent = t.years;
    el.months.textContent = t.months;
    el.days.textContent = t.days;
    el.hours.textContent = pad(t.hours);
    el.minutes.textContent = pad(t.minutes);
    el.seconds.textContent = pad(t.seconds);

    // Selo do hero: "Hoje fazemos X anos!" ou "Faltam N dias para os nossos X anos"
    if (t.years > 0 && t.months === 0 && t.days === 0) {
      el.badge.textContent = `🎂 Hoje fazemos ${t.years} ${t.years === 1 ? "ano" : "anos"}! ❤️`;
    } else {
      const nextYears = t.years + 1;
      const next = addMonths(CONFIG.startDate, nextYears * 12);
      const daysLeft = Math.round((startOfDay(next) - startOfDay(now)) / 86400000);
      el.badge.textContent = daysLeft === 1
        ? `✨ Amanhã fazemos ${nextYears} anos!`
        : `✨ Faltam ${daysLeft} dias para os nossos ${nextYears} anos`;
    }
  }

  updateCounter();
  setInterval(updateCounter, 1000);


  /* ---------- 5. CARROSSEL ---------- */
  const carousel = (function () {
    const root = $("#carousel");
    const viewport = $(".carousel__viewport", root);
    const track = $("#carousel-track");
    const slides = $$(".slide", track);
    const dotsWrap = $("#carousel-dots");
    const prevBtn = $("#carousel-prev");
    const nextBtn = $("#carousel-next");

    let index = 0;
    let timer = null;
    let started = false;
    let hovering = false;
    let pressing = false;

    // cria as bolinhas automaticamente (uma por slide)
    const dots = slides.map((_, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "carousel__dot";
      b.setAttribute("role", "tab");
      b.setAttribute("aria-label", `Foto ${i + 1}`);
      b.addEventListener("click", () => { goTo(i); restart(); });
      dotsWrap.appendChild(b);
      return b;
    });

    if (slides.length <= 1) {
      prevBtn.hidden = true;
      nextBtn.hidden = true;
      dotsWrap.hidden = true;
    }

    function goTo(i) {
      if (!slides.length) return;
      index = (i + slides.length) % slides.length;
      track.style.transform = `translateX(${-index * 100}%)`;
      dots.forEach((d, n) => {
        d.classList.toggle("is-active", n === index);
        d.setAttribute("aria-selected", String(n === index));
      });
    }

    const next = () => goTo(index + 1);
    const prev = () => goTo(index - 1);

    function stop() { clearInterval(timer); timer = null; }
    function play() {
      stop();
      if (started && !hovering && !pressing && slides.length > 1 && !document.hidden) {
        timer = setInterval(next, CONFIG.carouselIntervalMs);
      }
    }
    const restart = play;

    prevBtn.addEventListener("click", () => { prev(); restart(); });
    nextBtn.addEventListener("click", () => { next(); restart(); });

    // pausa com o mouse em cima (desktop)
    // (só para mouse — no celular o toque não deve "prender" a pausa)
    root.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") { hovering = true; stop(); } });
    root.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") { hovering = false; play(); } });

    // swipe / arrastar (celular e mouse) + pausa enquanto segura
    let startX = 0, startY = 0, dx = 0, dragging = false;

    viewport.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      pressing = true; stop();
      dragging = true;
      startX = e.clientX; startY = e.clientY; dx = 0;
      track.classList.add("is-dragging");
    });

    viewport.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (Math.abs(dx) > Math.abs(dy)) {
        const pct = (dx / viewport.clientWidth) * 100;
        track.style.transform = `translateX(${-index * 100 + pct}%)`;
      }
    });

    function endDrag() {
      if (!dragging) return;
      dragging = false;
      pressing = false;
      track.classList.remove("is-dragging");
      const threshold = Math.min(60, viewport.clientWidth * 0.15);
      if (dx < -threshold) next();
      else if (dx > threshold) prev();
      else goTo(index); // volta para o lugar
      dx = 0;
      play();
    }
    viewport.addEventListener("pointerup", endDrag);
    viewport.addEventListener("pointercancel", endDrag);
    viewport.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") endDrag(); });

    // setas do teclado
    document.addEventListener("keydown", (e) => {
      if (!started) return;
      if (e.key === "ArrowRight") { next(); restart(); }
      if (e.key === "ArrowLeft") { prev(); restart(); }
    });

    // não fica passando foto com a aba escondida
    document.addEventListener("visibilitychange", () => (document.hidden ? stop() : play()));

    goTo(0);

    return {
      start() { started = true; play(); }
    };
  })();


  /* ---------- 6. CARDS DE MOTIVOS ---------- */
  $$(".reason").forEach((card) => {
    card.addEventListener("click", () => card.classList.toggle("is-flipped"));
  });


  /* ---------- 7. CORAÇÕES FLUTUANTES ---------- */
  let heartsCreated = false;
  function createFloatingHearts() {
    if (heartsCreated) return;
    heartsCreated = true;
    const wrap = $("#floating-hearts");
    const count = window.innerWidth < 640 ? 12 : 20;
    const colors = ["var(--pink-500)", "var(--pink-300)", "var(--lilac-400)", "var(--ink)"];

    for (let i = 0; i < count; i++) {
      const h = document.createElement("span");
      const size = 12 + Math.random() * 22;
      const duration = 9 + Math.random() * 9;
      h.className = "floating-heart";
      h.style.left = Math.random() * 100 + "%";
      h.style.width = h.style.height = size + "px";
      h.style.color = colors[i % colors.length];
      h.style.animationDuration = duration + "s";
      h.style.animationDelay = -Math.random() * duration + "s";
      h.innerHTML = '<svg><use href="#ico-heart"/></svg>';
      wrap.appendChild(h);
    }
  }


  /* ---------- 8. FALLBACK DE FOTOS ----------
     Se alguma foto ainda não estiver na pasta, mostra um aviso fofo
     no lugar (em vez de um ícone de imagem quebrada). */
  function placeholderFor(name) {
    const svg =
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500">` +
      `<rect width="400" height="500" fill="#ffe0ee"/>` +
      `<path d="M200 300s-60-37-80-75c-14-26 0-58 30-61 19-2 37 8 50 24 13-16 31-26 50-24 30 3 44 35 30 61-20 38-80 75-80 75z" fill="#ff9ec7"/>` +
      `<text x="200" y="370" text-anchor="middle" font-family="sans-serif" font-size="20" font-weight="700" fill="#d63384">adicione ${name}</text>` +
      `<text x="200" y="398" text-anchor="middle" font-family="sans-serif" font-size="16" fill="#8b6fd1">em assets/fotos/</text>` +
      `</svg>`;
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }

  $$("img[data-fallback]").forEach((img) => {
    const useFallback = () => {
      if (img.dataset.failed) return;
      img.dataset.failed = "1";
      img.src = placeholderFor(img.dataset.fallback);
    };
    img.addEventListener("error", useFallback);
    if (img.complete && img.naturalWidth === 0) useFallback(); // já falhou antes do script carregar
  });
})();
