(function () {
  const data = window.CHAT_DATA;
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* 1. Sticky header surface transition + scroll-driven dreamcore parallax */
  const header = document.getElementById("siteHeader");
  const heroBg = document.getElementById("heroBg");
  const heroContent = document.getElementById("heroContent");
  const portal = document.getElementById("portal");
  const portalBg = document.getElementById("portalBg");
  let scrollTicking = false;

  function updateScrollEffects() {
    scrollTicking = false;
    const y = window.scrollY;
    header.classList.toggle("is-scrolled", y > Math.max(40, window.innerHeight * 0.55));

    if (prefersReducedMotion) return;

    const vh = window.innerHeight || 900;
    if (y < vh * 1.2 && heroBg && heroContent) {
      const p = Math.min(1, y / vh);
      heroBg.style.transform = `translate3d(0, ${p * 64}px, 0) scale(${1.04 + p * 0.08})`;
      heroContent.style.transform = `translate3d(0, ${p * -28}px, 0)`;
      heroContent.style.opacity = String(Math.max(0.15, 1 - p * 0.92));
    }

    if (portal && portalBg) {
      const rect = portal.getBoundingClientRect();
      if (rect.bottom > 0 && rect.top < vh) {
        const progress = (vh - rect.top) / (vh + rect.height);
        const shift = (progress - 0.5) * 48;
        portalBg.style.transform = `translate3d(0, ${shift}px, 0) scale(1.06)`;
      }
    }
  }

  window.addEventListener(
    "scroll",
    () => {
      if (!scrollTicking) {
        scrollTicking = true;
        requestAnimationFrame(updateScrollEffects);
      }
    },
    { passive: true }
  );
  updateScrollEffects();

  /* 1b. Optional Web Audio Backrooms / Dreamcore ambient synthesizer (off by default) */
  const ambientBtn = document.getElementById("ambientBtn");
  let audioCtx = null;
  let masterGain = null;
  let bellTimer = null;
  let ambientOn = false;

  function startAmbient() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!audioCtx) {
      audioCtx = new AC();
      masterGain = audioCtx.createGain();
      masterGain.gain.setValueAtTime(0.0001, audioCtx.currentTime);

      const filter = audioCtx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(520, audioCtx.currentTime);
      filter.Q.setValueAtTime(1.1, audioCtx.currentTime);

      // Soft nostalgic dreamcore chord (C4, E4, B4, D4, very quiet warm sine/triangle drift)
      const freqs = [130.81, 196.0, 246.94, 293.66];
      freqs.forEach((f, idx) => {
        const osc = audioCtx.createOscillator();
        osc.type = idx % 2 === 0 ? "sine" : "triangle";
        osc.frequency.setValueAtTime(f, audioCtx.currentTime);
        osc.detune.setValueAtTime((idx - 1.5) * 5, audioCtx.currentTime);

        const g = audioCtx.createGain();
        g.gain.setValueAtTime(idx === 0 ? 0.14 : 0.055, audioCtx.currentTime);
        osc.connect(g);
        g.connect(filter);
        osc.start();
      });

      // Gentle filtered hallway / VHS warmth hiss
      const bufSize = audioCtx.sampleRate * 2;
      const noiseBuf = audioCtx.createBuffer(1, bufSize, audioCtx.sampleRate);
      const dataArr = noiseBuf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) dataArr[i] = (Math.random() * 2 - 1) * 0.25;
      const noise = audioCtx.createBufferSource();
      noise.buffer = noiseBuf;
      noise.loop = true;
      const nFilter = audioCtx.createBiquadFilter();
      nFilter.type = "bandpass";
      nFilter.frequency.setValueAtTime(900, audioCtx.currentTime);
      nFilter.Q.setValueAtTime(0.6, audioCtx.currentTime);
      const nGain = audioCtx.createGain();
      nGain.gain.setValueAtTime(0.025, audioCtx.currentTime);
      noise.connect(nFilter);
      nFilter.connect(nGain);
      nGain.connect(masterGain);
      noise.start();

      filter.connect(masterGain);
      masterGain.connect(audioCtx.destination);
    }

    if (audioCtx.state === "suspended") audioCtx.resume();
    masterGain.gain.cancelScheduledValues(audioCtx.currentTime);
    masterGain.gain.linearRampToValueAtTime(0.22, audioCtx.currentTime + 1.2);

    // Subtle distant music-box sparkle chime every few seconds
    const bellNotes = [523.25, 659.25, 783.99, 987.77, 587.33];
    bellTimer = setInterval(() => {
      if (!ambientOn || !audioCtx) return;
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(bellNotes[Math.floor(Math.random() * bellNotes.length)], now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.032, now + 0.08);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 2.8);
      osc.connect(g);
      g.connect(masterGain);
      osc.start(now);
      osc.stop(now + 2.9);
    }, 3800);
  }

  function stopAmbient() {
    if (bellTimer) {
      clearInterval(bellTimer);
      bellTimer = null;
    }
    if (audioCtx && masterGain) {
      masterGain.gain.cancelScheduledValues(audioCtx.currentTime);
      masterGain.gain.linearRampToValueAtTime(0.0001, audioCtx.currentTime + 0.5);
    }
  }

  if (ambientBtn) {
    ambientBtn.addEventListener("click", () => {
      ambientOn = !ambientOn;
      ambientBtn.classList.toggle("is-on", ambientOn);
      ambientBtn.setAttribute("aria-pressed", String(ambientOn));
      ambientBtn.textContent = ambientOn ? "Звук: вкл" : "Звук: выкл";
      if (ambientOn) startAmbient();
      else stopAmbient();
    });
  }

  /* 2. Build timeline chapters */
  const timeline = document.getElementById("timeline");
  const lightbox = document.getElementById("lightbox");
  const lightboxImg = document.getElementById("lightboxImg");
  const lightboxCaption = document.getElementById("lightboxCaption");
  const lightboxClose = document.getElementById("lightboxClose");

  function openLightbox(src, alt, caption) {
    lightboxImg.src = src;
    lightboxImg.alt = alt;
    lightboxCaption.textContent = caption;
    lightbox.hidden = false;
    document.body.style.overflow = "hidden";
    lightboxClose.focus();
  }

  function closeLightbox() {
    lightbox.hidden = true;
    lightboxImg.src = "";
    document.body.style.overflow = "";
  }

  lightboxClose.addEventListener("click", closeLightbox);
  lightbox.addEventListener("click", (e) => {
    if (e.target === lightbox) closeLightbox();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !lightbox.hidden) closeLightbox();
  });

  data.chapters.forEach((ch) => {
    const article = document.createElement("article");
    article.className = "chapter";
    if (ch.media && ch.media.length) article.classList.add("has-media");
    if (ch.flipped) article.classList.add("is-flipped");

    const copyDiv = document.createElement("div");
    copyDiv.className = "chapter-copy";

    const dateP = document.createElement("p");
    dateP.className = "chapter-date";
    dateP.textContent = ch.date;

    const title = document.createElement("h3");
    title.className = "chapter-title";
    title.textContent = ch.title;

    copyDiv.append(dateP, title);
    ch.paragraphs.forEach((text) => {
      const p = document.createElement("p");
      p.textContent = text;
      copyDiv.appendChild(p);
    });
    article.appendChild(copyDiv);

    if (ch.media && ch.media.length) {
      const mediaDiv = document.createElement("div");
      mediaDiv.className = "chapter-media";
      if (ch.media.length > 1) mediaDiv.classList.add("is-pair");

      ch.media.forEach((m) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "photo-btn";
        if (m.kind === "portrait") btn.classList.add("is-portrait");
        if (m.kind === "wide") {
          btn.classList.add("is-wide");
          btn.style.gridColumn = "1 / -1";
        }
        const img = document.createElement("img");
        img.src = m.src;
        img.alt = m.alt;
        img.loading = "lazy";
        const cap = document.createElement("span");
        cap.className = "photo-caption";
        cap.textContent = m.caption;
        btn.append(img, cap);
        btn.addEventListener("click", () => openLightbox(m.src, m.alt, m.caption));
        mediaDiv.appendChild(btn);
      });
      article.appendChild(mediaDiv);
    }

    timeline.appendChild(article);
  });

  if (prefersReducedMotion || !("IntersectionObserver" in window)) {
    document.querySelectorAll(".chapter").forEach((el) => el.classList.add("is-visible"));
  } else {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    document.querySelectorAll(".chapter").forEach((el) => io.observe(el));
  }

  /* 3. Build Stats Ledger */
  const ledger = document.getElementById("statsLedger");
  data.ledger.forEach((item) => {
    const box = document.createElement("div");
    box.className = "ledger-item";
    const dt = document.createElement("dt");
    dt.textContent = item.value;
    const dd = document.createElement("dd");
    dd.textContent = item.label;
    box.append(dt, dd);
    ledger.appendChild(box);
  });

  /* 4. Interactive SVG Activity Chart */
  const svg = document.getElementById("activityChart");
  const tooltip = document.getElementById("chartTooltip");
  const chartCaption = document.getElementById("chartCaption");
  const splitToggle = document.getElementById("splitToggle");
  const splitToggleWrap = document.getElementById("splitToggleWrap");
  const chartLegend = document.getElementById("chartLegend");
  const modeButtons = document.querySelectorAll("[data-chart-mode]");
  let chartMode = "days";

  function makeSvgEl(tag, attrs = {}) {
    const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, String(v)));
    return el;
  }

  function formatNum(n) {
    return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  }

  function showTooltip(event, htmlText) {
    tooltip.innerHTML = htmlText;
    tooltip.hidden = false;
    const frame = svg.parentElement.getBoundingClientRect();
    const x = event.clientX - frame.left;
    const y = event.clientY - frame.top;
    const tipW = tooltip.offsetWidth || 180;
    const left = Math.min(Math.max(8, x - tipW / 2), frame.width - tipW - 8);
    const top = Math.max(4, y - tooltip.offsetHeight - 14);
    tooltip.style.left = `${left}px`;
    tooltip.style.top = `${top}px`;
  }

  function hideTooltip() {
    tooltip.hidden = true;
  }

  function renderChart() {
    svg.innerHTML = "";
    hideTooltip();

    const frameW = Math.max(320, Math.round(svg.parentElement.clientWidth || 960));
    const isNarrow = frameW < 560;
    const W = frameW;
    const H = isNarrow ? 250 : 300;
    const pad = { top: 20, right: isNarrow ? 8 : 16, bottom: 38, left: isNarrow ? 40 : 48 };
    const innerW = W - pad.left - pad.right;
    const innerH = H - pad.top - pad.bottom;
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.style.height = `${H}px`;

    const isDays = chartMode === "days";
    const split = isDays && splitToggle.checked;
    splitToggleWrap.classList.toggle("is-hidden", !isDays);
    chartLegend.style.visibility = split ? "visible" : "hidden";

    const values = isDays ? data.days.map((d) => d.t) : data.hours;
    const maxRaw = Math.max(...values);
    const maxVal = Math.ceil(maxRaw / 200) * 200;

    // Horizontal grid lines
    const steps = 4;
    for (let i = 0; i <= steps; i++) {
      const val = Math.round((maxVal / steps) * i);
      const y = pad.top + innerH - (val / maxVal) * innerH;
      svg.appendChild(
        makeSvgEl("line", {
          x1: pad.left,
          x2: W - pad.right,
          y1: y,
          y2: y,
          stroke: "rgba(246, 244, 239, 0.1)",
          "stroke-width": 1
        })
      );
      const label = makeSvgEl("text", {
        x: pad.left - 8,
        y: y + 4,
        "text-anchor": "end",
        fill: "#b3bed4",
        "font-size": isNarrow ? 11 : 12
      });
      label.textContent = formatNum(val);
      svg.appendChild(label);
    }

    const items = isDays ? data.days : data.hours.map((v, i) => ({ h: i, t: v }));
    const slotW = innerW / items.length;
    const barW = Math.max(6, slotW * (isDays ? 0.62 : 0.68));

    items.forEach((item, idx) => {
      const cx = pad.left + idx * slotW + slotW / 2;
      const x = cx - barW / 2;
      const group = makeSvgEl("g", { class: "chart-bar-group", tabindex: "0" });

      // Invisible hit target covering full column height
      group.appendChild(
        makeSvgEl("rect", {
          x: pad.left + idx * slotW,
          y: pad.top,
          width: slotW,
          height: innerH,
          fill: "transparent"
        })
      );

      if (split) {
        const sH = (item.s / maxVal) * innerH;
        const kH = (item.k / maxVal) * innerH;
        const sY = pad.top + innerH - sH;
        const kY = sY - kH;
        group.appendChild(
          makeSvgEl("rect", {
            class: "chart-bar-rect",
            x,
            y: sY,
            width: barW,
            height: Math.max(0, sH),
            rx: 2,
            fill: "#f39a3e"
          })
        );
        group.appendChild(
          makeSvgEl("rect", {
            class: "chart-bar-rect",
            x,
            y: kY,
            width: barW,
            height: Math.max(0, kH),
            rx: 4,
            fill: "#6fa8e8"
          })
        );
      } else {
        const totalH = (item.t / maxVal) * innerH;
        const y = pad.top + innerH - totalH;
        const isPeak = item.t === maxRaw;
        group.appendChild(
          makeSvgEl("rect", {
            class: "chart-bar-rect",
            x,
            y,
            width: barW,
            height: Math.max(2, totalH),
            rx: 4,
            fill: isPeak ? "#ffb35c" : isDays ? "#f39a3e" : "#6fa8e8"
          })
        );
      }

      const showTick = isNarrow
        ? (isDays ? idx === 0 || idx === 9 || idx === 18 || idx === 25 || idx === items.length - 1 : idx % 6 === 0 || idx === 23)
        : (isDays ? idx % 5 === 0 || idx === items.length - 1 : idx % 3 === 0 || idx === 23);
      if (showTick) {
        const tx = makeSvgEl("text", {
          x: cx,
          y: H - 12,
          "text-anchor": "middle",
          fill: "#b3bed4",
          "font-size": isNarrow ? 11 : 12
        });
        tx.textContent = isDays ? item.label : `${String(item.h).padStart(2, "0")}:00`;
        group.appendChild(tx);
      }

      const tipContent = isDays
        ? `<strong>${item.label}: ${formatNum(item.t)} сообщ.</strong><br>Саша: ${item.s}, Кирилл: ${item.k}<br>${item.note}`
        : `<strong>${String(item.h).padStart(2, "0")}:00: ${formatNum(item.t)} сообщ.</strong><br>${
            item.h >= 21 || item.h <= 2 ? "Ночной прайм нашей переписки" : item.h === 3 || item.h === 5 ? "Единственные тихие часы сна" : "Дневной эфир"
          }`;

      group.addEventListener("pointermove", (e) => showTooltip(e, tipContent));
      group.addEventListener("pointerleave", hideTooltip);
      group.addEventListener("focus", () => {
        const rect = group.getBoundingClientRect();
        showTooltip({ clientX: rect.left + rect.width / 2, clientY: rect.top + 36 }, tipContent);
      });
      group.addEventListener("blur", hideTooltip);

      svg.appendChild(group);
    });

    chartCaption.textContent = isDays
      ? "Рекорд переписки: 28 декабря, 1 337 сообщений за один день. Наведи на столбец, чтобы вспомнить событие дня."
      : "Самый шумный час: 23:00 (2 129 сообщений). Почти 40% разговоров (39,2%) пришлось на время с 21:00 до 03:00.";
  }

  modeButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      modeButtons.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-selected", String(active));
      });
      chartMode = btn.dataset.chartMode;
      renderChart();
    });
  });

  splitToggle.addEventListener("change", renderChart);
  let resizeTimer;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(renderChart, 120);
  }, { passive: true });
  renderChart();

  /* 5. Dictionary */
  const dictList = document.getElementById("dictList");
  const dictTerm = document.getElementById("dictTerm");
  const dictDesc = document.getElementById("dictDesc");
  const dictMeta = document.getElementById("dictMeta");

  function selectDict(index) {
    const entry = data.dictionary[index];
    dictTerm.textContent = entry.term;
    dictDesc.textContent = entry.desc;
    dictMeta.textContent = entry.meta;
    dictList.querySelectorAll(".dict-tab").forEach((b, i) => {
      const active = i === index;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-selected", String(active));
    });
  }

  data.dictionary.forEach((entry, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "dict-tab";
    btn.setAttribute("role", "tab");
    const nameSpan = document.createElement("span");
    nameSpan.textContent = entry.term;
    const dateSpan = document.createElement("span");
    dateSpan.className = "dict-tab-date";
    dateSpan.textContent = entry.date;
    btn.append(nameSpan, dateSpan);
    btn.addEventListener("click", () => selectDict(idx));
    dictList.appendChild(btn);
  });
  selectDict(0);

  /* 6. Quotes */
  const quotesGrid = document.getElementById("quotesGrid");
  const quoteTabs = document.querySelectorAll("[data-mood]");

  function renderQuotes(mood) {
    quotesGrid.innerHTML = "";
    data.quotes[mood].forEach((thread) => {
      const wrap = document.createElement("div");
      wrap.className = "thread";

      const dateP = document.createElement("p");
      dateP.className = "thread-date";
      dateP.textContent = thread.date;
      wrap.appendChild(dateP);

      thread.messages.forEach((m) => {
        const row = document.createElement("div");
        row.className = `bubble-row ${m.who === "s" ? "is-sasha" : "is-kirill"}`;
        const b = document.createElement("div");
        b.className = "bubble";
        b.textContent = m.text;
        const a = document.createElement("span");
        a.className = "bubble-author";
        a.textContent = m.author;
        row.append(b, a);
        wrap.appendChild(row);
      });

      quotesGrid.appendChild(wrap);
    });
  }

  quoteTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      quoteTabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle("is-active", active);
        t.setAttribute("aria-selected", String(active));
      });
      renderQuotes(tab.dataset.mood);
    });
  });
  renderQuotes("warm");

  /* 7. Interactive Mandarin Slices */
  const nameSlots = document.getElementById("nameSlots");
  const slicesGrid = document.getElementById("slicesGrid");
  const mandarinStatus = document.getElementById("mandarinStatus");
  const wishTitle = document.getElementById("wishTitle");
  const wishText = document.getElementById("wishText");
  const wishList = document.getElementById("wishList");
  const confettiCanvas = document.getElementById("confettiCanvas");

  const opened = new Set();

  data.mandarinWishes.forEach((w, idx) => {
    const slot = document.createElement("div");
    slot.className = "name-slot";
    slot.dataset.idx = String(idx);
    slot.textContent = w.letter;
    nameSlots.appendChild(slot);

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "slice-btn";
    btn.dataset.idx = String(idx);
    btn.innerHTML = `
      <svg class="slice-svg" viewBox="0 0 80 50" aria-hidden="true">
        <path d="M8,36 Q40,6 72,36 Q40,48 8,36 Z" fill="#f39a3e" stroke="#ffd296" stroke-width="2"></path>
        <path d="M16,33 Q40,14 64,33" fill="none" stroke="rgba(255,244,224,0.65)" stroke-width="1.5"></path>
        <path d="M28,26 L40,39 L52,26" fill="none" stroke="rgba(255,244,224,0.45)" stroke-width="1.2"></path>
      </svg>
      <span class="slice-btn-label">Долька ${idx + 1}</span>
    `;
    btn.addEventListener("click", () => pickSlice(idx, btn));
    slicesGrid.appendChild(btn);
  });

  function launchBurst(canvas, count, originX, originY, colors) {
    if (prefersReducedMotion) return;
    const ctx = canvas.getContext("2d");
    const rect = canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const parts = Array.from({ length: count }, () => {
      const angle = Math.random() * Math.PI * 2;
      const speed = 2.4 + Math.random() * 5.2;
      return {
        x: originX * rect.width,
        y: originY * rect.height,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2.6,
        size: 2.5 + Math.random() * 3.5,
        color: colors[Math.floor(Math.random() * colors.length)],
        alpha: 1,
        life: 0.75 + Math.random() * 0.55
      };
    });

    const start = performance.now();
    function tick(now) {
      const dt = (now - start) / 1000;
      ctx.clearRect(0, 0, rect.width, rect.height);
      let alive = false;
      for (const p of parts) {
        if (dt >= p.life) continue;
        alive = true;
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.14;
        p.alpha = 1 - dt / p.life;
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (alive) requestAnimationFrame(tick);
      else ctx.clearRect(0, 0, rect.width, rect.height);
    }
    requestAnimationFrame(tick);
  }

  function pickSlice(idx, btn) {
    const w = data.mandarinWishes[idx];
    wishTitle.textContent = `${w.letter}: ${w.title}`;
    wishText.textContent = w.text;

    if (!opened.has(idx)) {
      opened.add(idx);
      btn.classList.add("is-picked");
      btn.querySelector(".slice-btn-label").textContent = w.letter;
      const slot = nameSlots.querySelector(`[data-idx="${idx}"]`);
      if (slot) slot.classList.add("is-filled");

      const li = document.createElement("li");
      li.textContent = `${w.letter}: ${w.title}`;
      wishList.appendChild(li);

      mandarinStatus.textContent =
        opened.size === data.mandarinWishes.length
          ? "Готово: имя САШУЛЯ собрано полностью. С наступающим 2027 годом."
          : `Открыто ${opened.size} из ${data.mandarinWishes.length} долек`;

      if (opened.size === data.mandarinWishes.length) {
        launchBurst(confettiCanvas, 90, 0.35, 0.45, ["#f39a3e", "#ffd296", "#ffffff", "#6fa8e8"]);
      }
    }
  }

  /* 8. Gentle Hero Snow Canvas */
  const snowCanvas = document.getElementById("snowCanvas");
  if (!prefersReducedMotion && snowCanvas) {
    const sCtx = snowCanvas.getContext("2d");
    let flakes = [];
    function resizeSnow() {
      const rect = snowCanvas.parentElement.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      snowCanvas.width = rect.width * dpr;
      snowCanvas.height = rect.height * dpr;
      sCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(54, Math.max(24, Math.floor(rect.width / 26)));
      flakes = Array.from({ length: count }, () => ({
        x: Math.random() * rect.width,
        y: Math.random() * rect.height,
        r: 1 + Math.random() * 2.2,
        vy: 0.25 + Math.random() * 0.5,
        vx: -0.22 + Math.random() * 0.44,
        a: 0.24 + Math.random() * 0.52,
        warm: Math.random() < 0.32
      }));
    }
    resizeSnow();
    window.addEventListener("resize", resizeSnow, { passive: true });

    let snowVisible = true;
    if ("IntersectionObserver" in window) {
      const heroIo = new IntersectionObserver((entries) => {
        snowVisible = entries[0].isIntersecting;
      });
      heroIo.observe(snowCanvas.parentElement);
    }

    function drawSnow() {
      if (snowVisible) {
        const w = snowCanvas.parentElement.clientWidth;
        const h = snowCanvas.parentElement.clientHeight;
        sCtx.clearRect(0, 0, w, h);
        for (const f of flakes) {
          f.y += f.vy;
          f.x += f.vx;
          if (f.y > h + 4) {
            f.y = -4;
            f.x = Math.random() * w;
          }
          if (f.x < -4) f.x = w + 4;
          if (f.x > w + 4) f.x = -4;
          sCtx.fillStyle = f.warm ? `rgba(243, 198, 120, ${f.a})` : `rgba(245, 242, 236, ${f.a})`;
          sCtx.beginPath();
          sCtx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          sCtx.fill();
        }
      }
      requestAnimationFrame(drawSnow);
    }
    requestAnimationFrame(drawSnow);
  }

  /* 9. Sparkler Button in Letter Section */
  const sparkleBtn = document.getElementById("sparkleBtn");
  const sparkleNote = document.getElementById("sparkleNote");
  const sparkleCanvas = document.getElementById("sparkleCanvas");
  let sparkCount = 0;

  function pluralRaz(n) {
    const mod10 = n % 10;
    const mod100 = n % 100;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return "раза";
    return "раз";
  }

  sparkleBtn.addEventListener("click", () => {
    sparkCount += 1;
    sparkleNote.textContent =
      sparkCount === 1
        ? "Загадывай желание на 2027 год."
        : `Огонёк зажёгся уже ${sparkCount} ${pluralRaz(sparkCount)}. Пусть всё сбудется.`;
    launchBurst(sparkleCanvas, 78, 0.72, 0.62, ["#f39a3e", "#ffcf70", "#d46f18", "#1f2e4b"]);
  });

  /* 10. Confession & Proposal Buttons */
  const confessYes = document.getElementById("confessYes");
  const confessTalk = document.getElementById("confessTalk");
  const confessionReply = document.getElementById("confessionReply");
  const confessionReplyTitle = document.getElementById("confessionReplyTitle");
  const confessionReplyBody = document.getElementById("confessionReplyBody");
  const confessionCanvas = document.getElementById("confessionCanvas");

  function playWarmChord() {
    if (!ambientOn || !audioCtx || !masterGain) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    const now = audioCtx.currentTime;
    notes.forEach((freq, idx) => {
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + idx * 0.12);
      g.gain.setValueAtTime(0.0001, now + idx * 0.12);
      g.gain.linearRampToValueAtTime(0.055, now + idx * 0.12 + 0.06);
      g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.12 + 2.4);
      osc.connect(g);
      g.connect(masterGain);
      osc.start(now + idx * 0.12);
      osc.stop(now + idx * 0.12 + 2.5);
    });
  }

  if (confessYes && confessTalk) {
    confessYes.addEventListener("click", () => {
      confessYes.classList.add("is-chosen");
      confessTalk.classList.remove("is-chosen");
      confessionReplyTitle.textContent = "Тогда с первым днём нашего «мы», любимка";
      confessionReplyBody.textContent =
        "Напиши мне в телеграм одно слово «да» или просто отправь сердечко, я очень жду. Первая прогулка, горячий кофе и мандарины в 2027 году за мной.";
      confessionReply.hidden = false;
      launchBurst(confessionCanvas, 120, 0.5, 0.52, ["#f39a3e", "#ffcf70", "#f5f2ec", "#ebd399", "#8c9de6"]);
      playWarmChord();
    });

    confessTalk.addEventListener("click", () => {
      confessTalk.classList.add("is-chosen");
      confessYes.classList.remove("is-chosen");
      confessionReplyTitle.textContent = "Конечно, киса";
      confessionReplyBody.textContent =
        "Для меня важнее всего, чтобы тебе было спокойно и комфортно. Никуда не тороплюсь: напиши, когда захочешь, просто спокойно поговорим и погуляем.";
      confessionReply.hidden = false;
    });
  }
})();
