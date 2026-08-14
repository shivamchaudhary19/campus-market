/* ---------- Nav: scroll shadow + active link + mobile toggle ---------- */
  const nav = document.getElementById('nav');
  const navToggle = document.getElementById('navToggle');
  const navLinks = document.getElementById('navLinks');

  window.addEventListener('scroll', () => {
    nav.classList.toggle('scrolled', window.scrollY > 10);
  }, { passive: true });

  navToggle.addEventListener('click', () => {
    const open = navLinks.classList.toggle('open');
    navToggle.classList.toggle('open', open);
    navToggle.setAttribute('aria-expanded', open);
  });
  navLinks.querySelectorAll('a').forEach(a => {
    a.addEventListener('click', () => {
      navLinks.classList.remove('open');
      navToggle.classList.remove('open');
      navToggle.setAttribute('aria-expanded', 'false');
    });
  });

  const navAnchors = document.querySelectorAll('[data-nav]');
  const navTargets = [...navAnchors].map(a => document.querySelector(a.getAttribute('href')));
  const navObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const id = '#' + entry.target.id;
      navAnchors.forEach(a => a.classList.toggle('active', a.getAttribute('href') === id));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  navTargets.forEach(t => t && navObserver.observe(t));

  /* ---------- Scroll reveal ---------- */
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry, i) => {
      if (entry.isIntersecting) {
        setTimeout(() => entry.target.classList.add('in-view'), i * 60);
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });
  document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

  /* ---------- Pin card tilt on mousemove (desktop only) ---------- */
  document.querySelectorAll('.pcard').forEach(card => {
    card.addEventListener('mousemove', (e) => {
      if (window.innerWidth < 820) return;
      const rect = card.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      card.style.transform = `rotate(${x * 4}deg) translateY(${y * -4}px) scale(1.03)`;
    });
    card.addEventListener('mouseleave', () => { card.style.transform = ''; });
  });

  /* ---------- Toast ---------- */
  let toastTimer;
  function showToast(msg) {
    const toast = document.getElementById('toast');
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2400);
  }

  /* ---------- Typing effect ---------- */
  function typeText(el, cursorEl, text, speed = 16) {
    return new Promise((resolve) => {
      el.textContent = '';
      cursorEl.style.display = 'inline-block';
      let i = 0;
      (function step() {
        if (i <= text.length) {
          el.textContent = text.slice(0, i);
          i++;
          setTimeout(step, speed);
        } else {
          cursorEl.style.display = 'none';
          resolve();
        }
      })();
    });
  }

  function setLoading(btn, isLoading) {
    btn.classList.toggle('loading', isLoading);
    btn.disabled = isLoading;
  }

  function clearFieldError(inputEl, errorEl) {
    inputEl.classList.remove('field-error');
    errorEl.classList.remove('show');
  }
  function setFieldError(inputEl, errorEl) {
    inputEl.classList.add('field-error');
    errorEl.classList.add('show');
  }
  document.getElementById('itemTitle').addEventListener('input', function () {
    if (this.value.trim()) clearFieldError(this, document.getElementById('itemTitleError'));
  });
  document.getElementById('wantTitle').addEventListener('input', function () {
    if (this.value.trim()) clearFieldError(this, document.getElementById('wantTitleError'));
  });

  /* ---------- Seller side ---------- */
  const conditionPhrases = {
    "Like new": "barely touched, no marks, looks straight off the shelf",
    "Good — light wear": "light highlighting and a soft crease on the cover, otherwise solid",
    "Worn but usable": "well-loved with visible wear on the spine, all pages intact",
    "Heavily marked": "heavy annotation throughout — great if you like a head start on the notes"
  };

  async function generateListing(){
    const titleInput = document.getElementById('itemTitle');
    const titleError = document.getElementById('itemTitleError');
    const title = titleInput.value.trim();

    if (!title) {
      setFieldError(titleInput, titleError);
      titleInput.focus();
      return;
    }
    clearFieldError(titleInput, titleError);

    const code = document.getElementById('courseCode').value.trim().toUpperCase();
    const condition = document.getElementById('condition').value;
    const phrase = conditionPhrases[condition];
    const codeBit = code ? ` Matches course ${code}.` : "";
    const text = `"${title}" — ${phrase}.${codeBit} Ready to hand off on campus.`;

    const btn = document.getElementById('genBtn');
    const output = document.getElementById('aiOutput');
    const aiText = document.getElementById('aiText');
    const cursor = document.getElementById('typeCursor');

    setLoading(btn, true);
    output.classList.remove('show');
    await new Promise(r => setTimeout(r, 550));
    setLoading(btn, false);
    output.classList.add('show');
    await typeText(aiText, cursor, text);

    window.__lastListing = { title, code, condition };
    showToast('Listing drafted — pinned to the sample board.');
  }

  /* ---------- Buyer side ---------- */
  const sampleBoard = [
    { title: "Intro to Algorithms", code: "CS201", condition: "Good — light wear" },
    { title: "Organic Chemistry Vol 1", code: "CHEM110", condition: "Worn but usable" },
    { title: "Principles of Economics", code: "ECO101", condition: "Like new" },
    { title: "Data Structures", code: "CS201", condition: "Heavily marked" }
  ];

  function scoreMatch(query, listing){
    const q = query.toLowerCase();
    let score = 0;
    if (listing.code && q.includes(listing.code.toLowerCase())) score += 60;
    const titleWords = listing.title.toLowerCase().split(" ");
    titleWords.forEach(w => { if (w.length > 3 && q.includes(w)) score += 15; });
    return Math.min(score, 98);
  }

  async function findMatch(){
    const wantInput = document.getElementById('wantTitle');
    const wantError = document.getElementById('wantTitleError');
    const query = wantInput.value.trim();
    const resultBox = document.getElementById('matchResult');
    const btn = document.getElementById('matchBtn');

    if (!query) {
      setFieldError(wantInput, wantError);
      wantInput.focus();
      return;
    }
    clearFieldError(wantInput, wantError);

    setLoading(btn, true);
    resultBox.classList.remove('show');
    resultBox.innerHTML = '';
    await new Promise(r => setTimeout(r, 500));
    setLoading(btn, false);
    resultBox.classList.add('show');

    let board = [...sampleBoard];
    if (window.__lastListing && window.__lastListing.title) board.push(window.__lastListing);

    const scored = board
      .map(l => ({...l, score: scoreMatch(query, l)}))
      .filter(l => l.score > 0)
      .sort((a,b) => b.score - a.score);

    if (scored.length === 0){
      resultBox.innerHTML = `<div class="no-match">📌 No pin on the board yet — we'll notify you the moment a matching item is listed.</div>`;
      return;
    }

    resultBox.innerHTML = scored.slice(0,3).map((m, i) => `
      <div class="match-item ${i === 0 ? 'best' : ''}" style="animation-delay:${i * 0.1}s">
        <span>📖 <strong>${m.title}</strong> · ${m.code || "no code"} · ${m.condition}</span>
        <span class="score">${m.score}% match</span>
      </div>
    `).join("");

    if (scored[0].score >= 80) showToast('Strong match found — both sides would be notified.');
  }