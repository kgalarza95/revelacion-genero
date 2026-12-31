/* UNA NUEVA HISTORIA COMIENZA EN 2027
   HTML + CSS + JavaScript puro. Configura el evento en EVENT_CONFIG. */
(() => {
  'use strict';

  const EVENT_CONFIG = {
    targetUtc: Date.UTC(2027, 0, 1, 5, 0, 0), // 00:00 Ecuador continental (UTC-5)
    timeZone: 'America/Guayaquil',
    gender: 'GIRL', // Cambiar por 'GIRL' cuando corresponda.
    revealDelayMs: 25000, // 25 segundos para preparar la torta y el humo.
    syncUrl: 'https://worldtimeapi.org/api/timezone/America/Guayaquil',
    phrases: [
      'Nuestro mundo está a punto de cambiar para siempre.',
      'Un pequeño milagro está por llegar.',
      'El secreto más bonito de nuestras vidas está a punto de revelarse.',
      '¿Niño o niña?'
    ],
    videoStartMs: 141000, // El video comienza cuando faltan 2:21 para medianoche.
    audio: {
      ambient: 'ambient-audio',
      heartbeat: 'heartbeat-audio',
      celebration: 'celebration-audio',
      fireworks: 'fireworks-audio',
      reveal: 'reveal-audio'
    }
  };

  const $ = (id) => document.getElementById(id);
  const sceneEls = {
    waiting: $('scene-waiting'), video: $('scene-video'), minute: $('scene-minute'),
    countdown: $('scene-countdown'), newyear: $('scene-newyear'), reveal: $('scene-reveal')
  };
  const names = { waiting: 'Nuestra historia', video: 'Video familiar', minute: 'Último minuto', countdown: 'Últimos 10 segundos', newyear: 'Feliz 2027', reveal: 'La revelación' };
  const familyVideo = $('family-video');
  const state = {
    mode: 'REAL', realOffset: null, synced: false, virtualNow: EVENT_CONFIG.targetUtc - 86400000,
    virtualBase: 0, wallBase: 0, speed: 1, scene: '', lastSecond: null,
    audioEnabled: false, started: false, phraseIndex: 0, lastPhraseAt: 0, revealed: false
  };

  const pad = n => String(n).padStart(2, '0');
  const realNow = () => Date.now() + (state.realOffset ?? 0);
  const currentNow = () => state.mode === 'TEST'
    ? state.virtualBase + (Date.now() - state.wallBase) * state.speed
    : realNow();
  const remaining = () => EVENT_CONFIG.targetUtc - currentNow();

  function formatEcuador(timestamp) {
    return new Intl.DateTimeFormat('es-EC', {
      timeZone: EVENT_CONFIG.timeZone, dateStyle: 'medium', timeStyle: 'medium', hour12: false
    }).format(new Date(timestamp));
  }
  function formatRemaining(ms) {
    const total = Math.max(0, Math.floor(ms / 1000));
    const days = Math.floor(total / 86400);
    const hours = Math.floor(total % 86400 / 3600);
    const minutes = Math.floor(total % 3600 / 60);
    const seconds = total % 60;
    return { days, hours, minutes, seconds };
  }
  function sceneFor(ms) {
    if (ms <= -EVENT_CONFIG.revealDelayMs) return 'reveal';
    if (ms <= 0) return 'newyear';
    if (ms <= 10000) return 'countdown';
    if (ms <= 60000) return 'minute';
    if (ms <= EVENT_CONFIG.videoStartMs) return 'video';
    return 'waiting';
  }
  function showScene(next) {
    if (state.scene === next) return;
    state.scene = next;
    Object.entries(sceneEls).forEach(([key, el]) => el.classList.toggle('active', key === next));
    document.body.classList.toggle('reveal-boy', next === 'reveal' && EVENT_CONFIG.gender === 'BOY');
    document.body.classList.toggle('reveal-girl', next === 'reveal' && EVENT_CONFIG.gender === 'GIRL');
    if (next === 'newyear') launchFireworks();
    if (next === 'reveal') revealGender();
    if (next === 'video') startFamilyVideo(remaining());
    else stopFamilyVideo();
    updateAudioForScene(next);
    if (location.search.includes('admin=1')) $('current-scene').textContent = names[next];
  }

  function updateCountdown(ms) {
    const t = formatRemaining(ms);
    $('days').textContent = pad(t.days);
    $('hours').textContent = pad(t.hours);
    $('minutes').textContent = pad(t.minutes);
    $('seconds').textContent = pad(t.seconds);
    const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
    $('minute-timer').textContent = `00:${pad(Math.floor(totalSeconds / 60))}:${pad(totalSeconds % 60)}`;
    if (totalSeconds <= 10 && totalSeconds > 0) {
      if (state.lastSecond !== totalSeconds) {
        state.lastSecond = totalSeconds;
        animateDigit(totalSeconds);
        //playTick();
      }
    }
  }
  function animateDigit(n) {
    const digit = $('hero-digit');
    digit.classList.remove('digit-enter');
    void digit.offsetWidth;
    digit.textContent = n;
    digit.classList.add('digit-enter');
  }
  function rotatePhrase(now) {
    if (state.scene !== 'minute' || now - state.lastPhraseAt < 8500) return;
    state.lastPhraseAt = now;
    state.phraseIndex = (state.phraseIndex + 1) % EVENT_CONFIG.phrases.length;
    const el = $('minute-phrase');
    el.classList.add('phrase-out');
    setTimeout(() => {
      el.textContent = EVENT_CONFIG.phrases[state.phraseIndex];
      el.classList.remove('phrase-out');
    }, 500);
  }
  function revealGender() {
    if (state.revealed) return;
    state.revealed = true;
    const girl = EVENT_CONFIG.gender === 'GIRL';
    $('scene-reveal').classList.toggle('girl', girl);
    $('reveal-title').textContent = girl ? '¡ES NIÑA!' : '¡ES NIÑO!';
    $('reveal-subtitle').textContent = girl ? '¡Bienvenida, pequeña princesa!' : '¡Bienvenido, pequeño príncipe!';
    createConfetti(girl ? ['#ffafd0', '#f7d8e6', '#d879a2', '#fff0f5'] : ['#8ed2ff', '#d1f0ff', '#398cc9', '#f2fbff']);
  }

  function tick() {
    const now = currentNow();
    const left = EVENT_CONFIG.targetUtc - now;
    updateCountdown(left);
    showScene(sceneFor(left));
    rotatePhrase(now);
    updateAdmin(now, left);
  }

  async function synchronizeClock() {
    try {
      const start = Date.now();
      const response = await fetch(EVENT_CONFIG.syncUrl, { cache: 'no-store' });
      if (!response.ok) throw new Error('No se pudo consultar la hora');
      const data = await response.json();
      const end = Date.now();
      if (typeof data.unixtime !== 'number') throw new Error('Respuesta inválida');
      const trusted = data.unixtime * 1000 + (data.milliseconds || 0);
      state.realOffset = trusted - (start + end) / 2;
      state.synced = true;
    } catch (error) {
      state.synced = false;
      console.warn('Sincronización horaria no disponible. Se usa el reloj del dispositivo como contingencia.', error);
    }
    updateAdmin(currentNow(), remaining());
  }

  function startFamilyVideo(ms) {
    if (!familyVideo) return;
    // Alinea el punto de reproducción con el reloj oficial/virtual.
    const expectedTime = Math.max(0, Math.min(81, (EVENT_CONFIG.videoStartMs - ms) / 1000));
    if (Number.isFinite(familyVideo.duration) && Math.abs(familyVideo.currentTime - expectedTime) > 1.5) {
      try { familyVideo.currentTime = expectedTime; } catch (_) {}
    }
    familyVideo.muted = !state.audioEnabled;
    familyVideo.volume = 1;
    const playAttempt = familyVideo.play();
    if (playAttempt && typeof playAttempt.catch === 'function') {
      playAttempt.catch(() => {
        // Si el navegador bloquea autoplay, el botón de sonido permitirá iniciar el video.
      });
    }
  }

  function stopFamilyVideo() {
    if (!familyVideo || familyVideo.paused) return;
    familyVideo.pause();
  }

  function updateAudioForScene(scene) {
    if (!state.audioEnabled) return;

    const ambient = $(EVENT_CONFIG.audio.ambient);
    const heartbeat = $(EVENT_CONFIG.audio.heartbeat);
    const celebration = $(EVENT_CONFIG.audio.celebration);
    const fireworks = $(EVENT_CONFIG.audio.fireworks);
    const reveal = $(EVENT_CONFIG.audio.reveal);

    const pause = (audio, reset = false) => {
      audio.pause();
      if (reset) {
        try { audio.currentTime = 0; } catch (_) {}
      }
    };

    if (scene === 'video') {
      pause(ambient);
      pause(heartbeat, true);
      pause(celebration);
      pause(fireworks, true);
      pause(reveal, true);
      familyVideo.muted = false;
      familyVideo.volume = 1;
      if (familyVideo.paused) startFamilyVideo(remaining());
      return;
    }

    // El video familiar no debe competir con la música ni con otros efectos.
    familyVideo.muted = true;

    if (scene === 'waiting') {
      pause(heartbeat, true);
      pause(celebration);
      pause(fireworks, true);
      pause(reveal, true);
      fadeAudio(ambient, .22, 1600);
      return;
    }

    if (scene === 'minute') {
      pause(heartbeat, true);
      pause(celebration);
      pause(fireworks, true);
      pause(reveal, true);
      fadeAudio(ambient, .34, 1200);
      return;
    }

    if (scene === 'countdown') {
      fadeAudio(ambient, .16, 700);
      heartbeat.volume = .72;
      safePlay(heartbeat);
      pause(celebration);
      pause(fireworks, true);
      pause(reveal, true);
      return;
    }

    if (scene === 'newyear') {
      pause(ambient);
      pause(heartbeat, true);
      pause(reveal, true);
      celebration.volume = .72;
      fireworks.volume = .78;
      safePlay(celebration);
      safePlay(fireworks);
      return;
    }

    if (scene === 'reveal') {
      pause(ambient);
      pause(heartbeat, true);
      pause(fireworks, true);
      // La música de celebración continúa suavemente detrás de la revelación.
      celebration.volume = .55;
      if (celebration.paused) safePlay(celebration);
      reveal.volume = .95;
      reveal.currentTime = 0;
      safePlay(reveal);
    }
  }
  function fadeAudio(audio, target, duration) {
    safePlay(audio);
    const start = audio.volume, startAt = performance.now();
    const step = (time) => {
      const p = Math.min(1, (time - startAt) / duration);
      audio.volume = Math.max(0, Math.min(1, start + (target - start) * p));
      if (p < 1 && !audio.paused) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  function safePlay(audio) { audio.play().catch(() => {}); }
  function playTick() {
    if (!state.audioEnabled) return;
    // Oscilador sintetizado: no requiere archivos de sonido adicionales.
    try {
      const ctx = playTick.context || (playTick.context = new AudioContext());
      const osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.frequency.value = 660; osc.type = 'sine'; gain.gain.setValueAtTime(.0001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(.11, ctx.currentTime + .025);
      gain.gain.exponentialRampToValueAtTime(.0001, ctx.currentTime + .22);
      osc.connect(gain); gain.connect(ctx.destination); osc.start(); osc.stop(ctx.currentTime + .23);
    } catch (_) {}
  }

  function launchFireworks() {
    const root = $('fireworks');
    if (root.dataset.created) return;
    root.dataset.created = '1';
    for (let i = 0; i < 13; i++) {
      const spark = document.createElement('i');
      spark.style.setProperty('--x', `${8 + Math.random() * 84}%`);
      spark.style.setProperty('--y', `${8 + Math.random() * 65}%`);
      spark.style.setProperty('--delay', `${Math.random() * 2.4}s`);
      root.appendChild(spark);
    }
  }
  function createConfetti(colors) {
    const root = $('reveal-confetti');
    if (root.dataset.created) return;
    root.dataset.created = '1';
    for (let i = 0; i < 100; i++) {
      const piece = document.createElement('i');
      piece.className = 'confetti-piece';
      piece.style.setProperty('--x', `${Math.random() * 100}%`);
      piece.style.setProperty('--w', `${3 + Math.random() * 6}px`);
      piece.style.setProperty('--h', `${7 + Math.random() * 11}px`);
      piece.style.setProperty('--c', colors[i % colors.length]);
      piece.style.setProperty('--r', `${Math.random() * 180}deg`);
      piece.style.setProperty('--d', `${5 + Math.random() * 7}s`);
      piece.style.setProperty('--delay', `${Math.random() * 5}s`);
      piece.style.setProperty('--drift', `${Math.random() * 180 - 90}px`);
      root.appendChild(piece);
    }
  }

  // Atmósfera: partículas canvas de bajo coste, redimensionable y con DPR limitado.
  function initParticles() {
    const canvas = $('particles'), ctx = canvas.getContext('2d');
    let w = 0, h = 0, raf = 0;
    const dots = Array.from({ length: 105 }, () => ({
      x: Math.random(), y: Math.random(), r: .4 + Math.random() * 1.5,
      v: .000025 + Math.random() * .00007, alpha: .18 + Math.random() * .45, phase: Math.random() * 7
    }));
    function resize() {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      w = innerWidth; h = innerHeight; canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function draw(time) {
      ctx.clearRect(0, 0, w, h);
      const intensity = state.scene === 'minute' ? 2.2 : state.scene === 'countdown' ? 3 : 1;
      dots.forEach(p => {
        p.y -= p.v * intensity;
        if (p.y < -.02) { p.y = 1.02; p.x = Math.random(); }
        const alpha = p.alpha * (.55 + .45 * Math.sin(time * .0008 + p.phase));
        ctx.beginPath(); ctx.arc(p.x * w, p.y * h, p.r * intensity * .6, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(239,215,180,${alpha})`; ctx.shadowBlur = 12; ctx.shadowColor = '#e8c995'; ctx.fill();
      });
      raf = requestAnimationFrame(draw);
    }
    resize(); addEventListener('resize', resize); raf = requestAnimationFrame(draw);
    addEventListener('pagehide', () => cancelAnimationFrame(raf), { once: true });
  }

  function enableSound() {
    state.audioEnabled = true;
    $('sound-button').innerHTML = '♫ <span>Sonido activado</span>';
    if (state.scene === 'video') {
      familyVideo.muted = false;
      familyVideo.volume = 1;
      if (familyVideo.paused) startFamilyVideo(remaining());
    }
    updateAudioForScene(state.scene || 'waiting');
  }
  $('sound-button').addEventListener('click', () => {
    if (!state.audioEnabled) enableSound();
    else {
      state.audioEnabled = false;
      Object.values(EVENT_CONFIG.audio).forEach(id => $(id).pause());
      familyVideo.muted = true;
      $('sound-button').innerHTML = '♫ <span>Activar sonido</span>';
      if (state.scene === 'video' && familyVideo.paused) startFamilyVideo(remaining());
    }
  });

  // Panel privado: solo habilitado mediante ?admin=1.
  const isAdmin = new URLSearchParams(location.search).get('admin') === '1';
  if (isAdmin) {
    $('admin-toggle').style.display = 'block';
    $('admin-toggle').addEventListener('click', () => $('admin-panel').classList.add('open'));
    $('close-admin').addEventListener('click', () => $('admin-panel').classList.remove('open'));
    $('admin-panel').classList.remove('open');
    $('datetime-input').value = toLocalInput(state.virtualNow);
  }
  function toLocalInput(timestamp) {
    // Mostrar el reloj virtual como hora de Ecuador, independiente de la zona local.
    const d = new Date(timestamp - 5 * 3600000);
    return `${d.getUTCFullYear()}-${pad(d.getUTCMonth()+1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
  }
  function fromEcuadorInput(value) {
    const [date, time] = value.split('T');
    const [y, m, d] = date.split('-').map(Number);
    const [hh, mm, ss = '0'] = time.split(':').map(Number);
    return Date.UTC(y, m - 1, d, hh + 5, mm, ss);
  }
  function setVirtual(timestamp) {
    state.mode = 'TEST'; state.virtualBase = timestamp; state.wallBase = Date.now(); state.virtualNow = timestamp;
    state.lastSecond = null; state.revealed = false; $('datetime-input').value = toLocalInput(timestamp); tick();
  }
  function updateAdmin(now, left) {
    if (!isAdmin) return;
    $('real-time').textContent = formatEcuador(realNow());
    $('test-time').textContent = formatEcuador(state.mode === 'TEST' ? now : state.virtualNow);
    $('current-mode').textContent = state.mode === 'TEST' ? `ENSAYO · x${state.speed}` : 'REAL';
    $('remaining-admin').textContent = left >= 0 ? `${Math.floor(left / 86400000)}d ${pad(Math.floor(left % 86400000 / 3600000))}:${pad(Math.floor(left % 3600000 / 60000))}:${pad(Math.floor(left % 60000 / 1000))}` : 'Evento iniciado';
    $('sync-status').textContent = state.synced ? 'Sincronizado' : 'Hora local (respaldo)';
    $('current-scene').textContent = names[state.scene] || 'Preparando';
    if (state.mode === 'TEST') $('datetime-input').value = toLocalInput(now);
  }
  if (isAdmin) {
    $('datetime-input').addEventListener('change', e => setVirtual(fromEcuadorInput(e.target.value)));
    document.querySelectorAll('[data-preset]').forEach(button => button.addEventListener('click', () => {
      const preset = button.dataset.preset;
      const map = { day: 86400000, hour: 3600000, video: EVENT_CONFIG.videoStartMs, minute: 60000, ten: 10000, midnight: 0, reveal: -EVENT_CONFIG.revealDelayMs - 1 };
      setVirtual(EVENT_CONFIG.targetUtc - map[preset]);
    }));
    document.querySelectorAll('[data-speed]').forEach(button => button.addEventListener('click', () => {
      const now = currentNow(); state.virtualBase = now; state.wallBase = Date.now(); state.virtualNow = now;
      state.mode = 'TEST'; state.speed = Number(button.dataset.speed);
      document.querySelectorAll('[data-speed]').forEach(b => b.classList.toggle('selected', b === button));
    }));
    $('plus-minute').addEventListener('click', () => setVirtual(currentNow() + 60000));
    $('minus-minute').addEventListener('click', () => setVirtual(currentNow() - 60000));
    $('plus-second').addEventListener('click', () => setVirtual(currentNow() + 1000));
    $('minus-second').addEventListener('click', () => setVirtual(currentNow() - 1000));
    $('reset-test').addEventListener('click', () => { state.speed = 1; setVirtual(EVENT_CONFIG.targetUtc - 86400000); });
    $('return-real').addEventListener('click', () => { state.mode = 'REAL'; state.speed = 1; tick(); });
  }

  // El reloj virtual se actualiza con un único controlador. Las animaciones visuales
  // siguen CSS/RAF, pero la selección de escena depende exclusivamente de este reloj.
  synchronizeClock();
  setInterval(tick, 50);
  setInterval(synchronizeClock, 5 * 60 * 1000);
  initParticles();
  tick();
})();