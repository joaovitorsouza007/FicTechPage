/* ==========================================================================
   FicTech — interações da landing page
   - Navegação e animações de entrada
   - Painel de acessibilidade com preferências persistentes
   - Leitura em voz alta (Web Speech API)
   - Guia de leitura
   - Demonstração interativa
   - VLibras, formulário e cópia de contatos
   ========================================================================== */

(function () {
  'use strict';

  var root = document.documentElement;
  var $ = function (selector, context) { return (context || document).querySelector(selector); };
  var $$ = function (selector, context) {
    return Array.prototype.slice.call((context || document).querySelectorAll(selector));
  };

  var STORAGE_KEY = 'fictech:a11y';
  var DEFAULT_PREFS = {
    fontScale: 1,
    contrast: false,
    dyslexia: false,
    spacing: false,
    underline: false,
    motion: false,
    guide: false
  };

  var prefs = loadPrefs();

  function loadPrefs() {
    var loaded = {};
    try {
      loaded = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') || {};
    } catch (error) {
      loaded = {};
    }
    var merged = Object.assign({}, DEFAULT_PREFS, loaded);
    merged.fontScale = Math.min(1.25, Math.max(0.875, Number(merged.fontScale) || 1));
    return merged;
  }

  function savePrefs() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch (error) {
      /* armazenamento indisponível: as preferências valem só nesta sessão */
    }
  }

  function prefClass(key) {
    return key === 'motion' ? 'a11y-reduce-motion' : 'a11y-' + key;
  }

  function applyPrefs() {
    root.style.fontSize = (16 * prefs.fontScale) + 'px';
    ['contrast', 'dyslexia', 'spacing', 'underline', 'motion'].forEach(function (key) {
      root.classList.toggle(prefClass(key), Boolean(prefs[key]));
    });
    document.body.classList.toggle('guide-on', Boolean(prefs.guide));
    updatePreferenceUI();
  }

  function updatePreferenceUI() {
    $$('[data-toggle]').forEach(function (button) {
      var key = button.getAttribute('data-toggle');
      button.setAttribute('aria-checked', String(Boolean(prefs[key])));
    });

    var fontValue = $('#fontValue');
    if (fontValue) fontValue.textContent = Math.round(prefs.fontScale * 100) + '%';

    var decrease = $('#fontDecrease');
    var increase = $('#fontIncrease');
    if (decrease) decrease.disabled = prefs.fontScale <= 0.875;
    if (increase) increase.disabled = prefs.fontScale >= 1.25;
  }

  function setPref(key, value) {
    prefs[key] = Boolean(value);
    applyPrefs();
    savePrefs();
    if (key === 'guide' && prefs[key]) positionGuideAtCenter();
  }

  function setFontScale(scale) {
    prefs.fontScale = Math.min(1.25, Math.max(0.875, Math.round(scale * 1000) / 1000));
    applyPrefs();
    savePrefs();
  }

  /* ------------------------------------------------------------------ */
  /* Navegação, progresso e ano                                          */
  /* ------------------------------------------------------------------ */

  var header = $('.site-header');
  var nav = $('#siteNav');
  var navToggle = $('#navToggle');
  var progressBar = $('#scrollProgress');
  var ticking = false;

  function closeMenu() {
    if (!nav || !navToggle) return;
    nav.classList.remove('is-open');
    navToggle.setAttribute('aria-expanded', 'false');
    setMenuLabel(false);
  }

  function setMenuLabel(opened) {
    if (!navToggle) return;
    var label = navToggle.querySelector('span');
    var use = navToggle.querySelector('use');
    if (label) label.textContent = opened ? 'Fechar' : 'Menu';
    if (use) use.setAttribute('href', opened ? '#i-close' : '#i-menu');
  }

  if (navToggle && nav) {
    navToggle.addEventListener('click', function () {
      var opened = nav.classList.toggle('is-open');
      navToggle.setAttribute('aria-expanded', String(opened));
      setMenuLabel(opened);
    });

    $$('.nav-list a').forEach(function (link) {
      link.addEventListener('click', closeMenu);
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && nav.classList.contains('is-open')) {
        closeMenu();
        navToggle.focus();
      }
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 900) closeMenu();
    });
  }

  function onScroll() {
    var scrollY = window.scrollY || window.pageYOffset;
    var docHeight = document.documentElement.scrollHeight - window.innerHeight;
    if (header) header.classList.toggle('is-scrolled', scrollY > 8);
    if (progressBar) {
      var ratio = docHeight > 0 ? Math.min(1, Math.max(0, scrollY / docHeight)) : 0;
      progressBar.style.transform = 'scaleX(' + ratio + ')';
    }
    ticking = false;
  }

  window.addEventListener('scroll', function () {
    if (!ticking) {
      window.requestAnimationFrame(onScroll);
      ticking = true;
    }
  }, { passive: true });

  window.addEventListener('resize', function () {
    onScroll();
  });

  onScroll();

  var yearEl = $('#anoAtual');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* Destaque do item de navegação correspondente à seção visível */
  var navSections = ['empresa', 'plataforma', 'estrutura', 'acessibilidade', 'contato'];
  if ('IntersectionObserver' in window) {
    var navObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var id = entry.target.id;
        $$('.nav-list a').forEach(function (link) {
          var active = link.getAttribute('href') === '#' + id;
          if (active) {
            link.setAttribute('aria-current', 'true');
          } else {
            link.removeAttribute('aria-current');
          }
        });
      });
    }, { rootMargin: '-38% 0px -54% 0px', threshold: 0 });

    navSections.forEach(function (id) {
      var section = document.getElementById(id);
      if (section) navObserver.observe(section);
    });
  }

  /* ------------------------------------------------------------------ */
  /* Revelação suave                                                     */
  /* ------------------------------------------------------------------ */

  root.classList.add('js');
  var revealItems = $$('.reveal');
  if ('IntersectionObserver' in window && revealItems.length) {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

    revealItems.forEach(function (item) { revealObserver.observe(item); });
  } else {
    revealItems.forEach(function (item) { item.classList.add('is-visible'); });
  }

  /* ------------------------------------------------------------------ */
  /* Painel de acessibilidade                                            */
  /* ------------------------------------------------------------------ */

  var a11yDialog = $('#a11yDialog');
  var a11yClose = $('#a11yClose');
  var fontDecrease = $('#fontDecrease');
  var fontIncrease = $('#fontIncrease');
  var fontReset = $('#fontReset');
  var resetAll = $('#resetAll');

  function openA11y() {
    if (!a11yDialog) return;
    if (typeof a11yDialog.showModal === 'function') {
      if (!a11yDialog.open) a11yDialog.showModal();
    } else {
      a11yDialog.setAttribute('open', '');
    }
  }

  function closeA11y() {
    if (!a11yDialog) return;
    if (typeof a11yDialog.close === 'function' && a11yDialog.open) {
      a11yDialog.close();
    } else {
      a11yDialog.removeAttribute('open');
    }
  }

  $$('[data-open-a11y]').forEach(function (button) {
    button.addEventListener('click', openA11y);
  });

  if (a11yClose) a11yClose.addEventListener('click', closeA11y);

  if (a11yDialog) {
    a11yDialog.addEventListener('click', function (event) {
      if (event.target === a11yDialog) closeA11y();
    });
  }

  $$('[data-toggle]').forEach(function (button) {
    button.addEventListener('click', function () {
      var key = button.getAttribute('data-toggle');
      setPref(key, !prefs[key]);
    });
  });

  if (fontDecrease) {
    fontDecrease.addEventListener('click', function () {
      setFontScale(prefs.fontScale - 0.0625);
    });
  }

  if (fontIncrease) {
    fontIncrease.addEventListener('click', function () {
      setFontScale(prefs.fontScale + 0.0625);
    });
  }

  if (fontReset) {
    fontReset.addEventListener('click', function () {
      setFontScale(1);
    });
  }

  if (resetAll) {
    resetAll.addEventListener('click', function () {
      prefs = Object.assign({}, DEFAULT_PREFS);
      applyPrefs();
      savePrefs();
      stopReading(true);
      var status = $('#speechStatus');
      if (status) status.textContent = 'Preferências restauradas.';
    });
  }

  applyPrefs();

  /* ------------------------------------------------------------------ */
  /* Guia de leitura                                                     */
  /* ------------------------------------------------------------------ */

  var readingGuide = $('#readingGuide');

  function positionGuideAtCenter() {
    if (!readingGuide) return;
    var height = readingGuide.offsetHeight || 56;
    var y = Math.max(0, (window.innerHeight - height) / 2);
    readingGuide.style.transform = 'translate3d(0,' + y + 'px,0)';
  }

  if (readingGuide) {
    if (document.body.classList.contains('guide-on')) positionGuideAtCenter();

    document.addEventListener('pointermove', function (event) {
      if (!document.body.classList.contains('guide-on')) return;
      if (event.pointerType === 'touch') return;
      var height = readingGuide.offsetHeight || 56;
      var y = Math.max(0, Math.min(window.innerHeight - height, event.clientY - height / 2));
      readingGuide.style.transform = 'translate3d(0,' + y + 'px,0)';
    }, { passive: true });
  }

  /* ------------------------------------------------------------------ */
  /* Leitura em voz alta                                                 */
  /* ------------------------------------------------------------------ */

  var synth = 'speechSynthesis' in window ? window.speechSynthesis : null;
  var readingBar = $('#readingBar');
  var readingPause = $('#readingPause');
  var readingStop = $('#readingStop');
  var speechStatus = $('#speechStatus');
  var readingRate = $('#speechRate');
  var dialogReadBtn = $('#dialogReadBtn');

  var readingQueue = [];
  var readingIndex = 0;
  var readingSession = 0;
  var readingPaused = false;
  var currentEl = null;
  var currentUtterance = null;

  function setReadingStatus(message) {
    if (speechStatus) speechStatus.textContent = message;
  }

  function preferredVoice() {
    if (!synth) return null;
    var voices = synth.getVoices() || [];
    var ptVoices = voices.filter(function (voice) {
      return (voice.lang || '').toLowerCase().indexOf('pt') === 0;
    });
    var local = ptVoices.filter(function (voice) { return voice.localService; });
    return local[0] || ptVoices[0] || null;
  }

  function isReadable(el) {
    if (!el || !el.textContent || !el.textContent.trim()) return false;
    if (el.closest('[aria-hidden="true"], dialog, .hero-card, .demo-panel, .reading-bar, .sprite, .visually-hidden')) return false;
    if (el.matches('li') && el.querySelector('p, h2, h3, h4')) return false;
    if (el.matches('li') && el.classList.contains('stat')) return false;
    if (el.offsetWidth === 0 && el.offsetHeight === 0) return false;
    return true;
  }

  function splitText(text) {
    var clean = text.replace(/\s+/g, ' ').trim();
    if (clean.length <= 220) return [clean];
    var parts = clean.match(/[^.!?;:]+[.!?;:]+|[^.!?;:]+$/g) || [clean];
    var chunks = [];
    var buffer = '';
    parts.forEach(function (part) {
      var piece = part.trim();
      if (!piece) return;
      if ((buffer + ' ' + piece).trim().length > 220 && buffer) {
        chunks.push(buffer.trim());
        buffer = piece;
      } else {
        buffer = (buffer + ' ' + piece).trim();
      }
    });
    if (buffer) chunks.push(buffer.trim());
    return chunks;
  }

  function buildReadingQueue() {
    var main = $('#conteudo');
    if (!main) return [];
    var selectors = 'h1, h2, h3, h4, p, li';
    var elements = $$(selectors, main).filter(isReadable);
    var queue = [];

    elements.forEach(function (el) {
      splitText(el.textContent).forEach(function (text) {
        queue.push({ el: el, text: text });
      });
    });

    return queue;
  }

  function highlight(el) {
    if (currentEl && currentEl !== el) currentEl.classList.remove('reading-now');
    currentEl = el;
    if (el) {
      el.classList.add('reading-now');
      var reduce = root.classList.contains('a11y-reduce-motion') ||
        (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      try {
        el.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
      } catch (error) {
        el.scrollIntoView();
      }
    }
  }

  function clearHighlight() {
    if (currentEl) {
      currentEl.classList.remove('reading-now');
      currentEl = null;
    }
  }

  function showReadingBar(show) {
    if (!readingBar) return;
    readingBar.hidden = !show;
  }

  function setPauseButton(paused) {
    if (!readingPause) return;
    readingPause.setAttribute('aria-label', paused ? 'Retomar leitura' : 'Pausar leitura');
    var use = readingPause.querySelector('use');
    if (use) use.setAttribute('href', paused ? '#i-play' : '#i-pause');
  }

  function finishReading() {
    clearHighlight();
    showReadingBar(false);
    readingPaused = false;
    setPauseButton(false);
    readingQueue = [];
    readingIndex = 0;
    currentUtterance = null;
    setReadingStatus('Leitura concluída.');
  }

  function readNext() {
    if (readingIndex >= readingQueue.length) {
      finishReading();
      return;
    }

    var item = readingQueue[readingIndex];
    var session = readingSession;
    var utterance = new SpeechSynthesisUtterance(item.text);
    currentUtterance = utterance;
    utterance.lang = 'pt-BR';
    utterance.rate = Number(readingRate && readingRate.value) || 1;
    utterance.pitch = 1;
    var voice = preferredVoice();
    if (voice) utterance.voice = voice;

    utterance.onstart = function () {
      if (session !== readingSession) return;
      highlight(item.el);
    };

    utterance.onend = function () {
      if (session !== readingSession) return;
      readingIndex += 1;
      readNext();
    };

    utterance.onerror = function (event) {
      if (session !== readingSession) return;
      if (event.error === 'canceled' || event.error === 'interrupted') return;
      setReadingStatus('Não foi possível concluir a leitura neste navegador.');
      finishReading();
    };

    synth.speak(utterance);
  }

  function startReading() {
    if (!synth) {
      setReadingStatus('Seu navegador não oferece leitura em voz alta.');
      return;
    }

    stopReading(true);
    readingQueue = buildReadingQueue();
    if (!readingQueue.length) {
      setReadingStatus('Nenhum conteúdo disponível para leitura.');
      return;
    }

    readingSession += 1;
    readingIndex = 0;
    readingPaused = false;
    setPauseButton(false);
    showReadingBar(true);
    setReadingStatus('Leitura iniciada.');
    readNext();
  }

  function stopReading(silent) {
    readingSession += 1;
    if (synth) synth.cancel();
    clearHighlight();
    showReadingBar(false);
    readingPaused = false;
    readingQueue = [];
    readingIndex = 0;
    currentUtterance = null;
    setPauseButton(false);
    if (!silent) setReadingStatus('Leitura interrompida.');
  }

  function togglePause() {
    if (!synth) return;
    if (synth.paused) {
      synth.resume();
      readingPaused = false;
      setReadingStatus('Leitura retomada.');
    } else if (synth.speaking) {
      synth.pause();
      readingPaused = true;
      setReadingStatus('Leitura pausada.');
    }
    setPauseButton(readingPaused);
  }

  $$('[data-read-page]').forEach(function (button) {
    button.addEventListener('click', function () {
      startReading();
    });
  });

  if (readingPause) readingPause.addEventListener('click', togglePause);
  if (readingStop) readingStop.addEventListener('click', function () { stopReading(false); });

  if (readingRate) {
    readingRate.addEventListener('change', function () {
      if (synth && synth.speaking && !synth.paused) {
        var status = 'Velocidade alterada. A próxima frase usará a nova velocidade.';
        setReadingStatus(status);
      }
    });
  }

  if (dialogReadBtn) {
    dialogReadBtn.addEventListener('click', function () {
      closeA11y();
      startReading();
    });
  }

  window.addEventListener('pagehide', function () {
    if (synth) synth.cancel();
  });

  if ('speechSynthesis' in window) {
    window.speechSynthesis.onvoiceschanged = function () {
      /* força o carregamento da lista de vozes em alguns navegadores */
      window.speechSynthesis.getVoices();
    };
  } else {
    setReadingStatus('Seu navegador não oferece leitura em voz alta.');
  }

  /* ------------------------------------------------------------------ */
  /* VLibras                                                             */
  /* ------------------------------------------------------------------ */

  var librasDialog = $('#librasDialog');
  var vlibrasReady = false;

  function styleVLibrasButton() {
    var host = document.querySelector('#vlibras-access-wrapper');
    if (!host || !host.shadowRoot) return false;
    if (host.shadowRoot.querySelector('#fictech-vlibras-style')) return true;
    var style = document.createElement('style');
    style.id = 'fictech-vlibras-style';
    style.textContent =
      '#vlibras-access{top:auto!important;bottom:1rem!important;right:0.75rem!important;z-index:90!important;}' +
      '#vlibras-popup{display:none!important;}' +
      '#vlibras-access:hover,#vlibras-access:has(#vlibras-button:focus-visible){width:40px!important;}' +
      '@media(max-width:680px){#vlibras-access{bottom:1rem!important;right:0.75rem!important;}}';
    host.shadowRoot.appendChild(style);
    return true;
  }

  function waitForVLibrasStyle(attempts) {
    if (styleVLibrasButton()) return;
    if (attempts <= 0) return;
    window.setTimeout(function () { waitForVLibrasStyle(attempts - 1); }, 300);
  }

  function initVLibras() {
    if (!window.VLibras) return;
    if (!vlibrasReady) {
      try {
        new window.VLibras.Widget('https://vlibras.gov.br/app');
        vlibrasReady = true;
      } catch (error) {
        vlibrasReady = false;
      }
    }
    if (vlibrasReady) waitForVLibrasStyle(16);
  }

  function openLibrasHelp() {
    if (!librasDialog) return;
    if (typeof librasDialog.showModal === 'function') {
      if (!librasDialog.open) librasDialog.showModal();
    } else {
      librasDialog.setAttribute('open', '');
    }
  }

  function activateLibras() {
    initVLibras();
    var accessButton = document.querySelector('[vw-access-button]');
    if (vlibrasReady && accessButton) {
      accessButton.click();
    } else {
      openLibrasHelp();
    }
  }

  $$('[data-open-libras]').forEach(function (button) {
    button.addEventListener('click', function () {
      closeA11y();
      window.setTimeout(activateLibras, 120);
    });
  });

  $$('[data-close-libras]').forEach(function (button) {
    button.addEventListener('click', function () {
      if (librasDialog) {
        if (typeof librasDialog.close === 'function') librasDialog.close();
        else librasDialog.removeAttribute('open');
      }
    });
  });

  if (librasDialog) {
    librasDialog.addEventListener('click', function (event) {
      if (event.target === librasDialog) {
        if (typeof librasDialog.close === 'function') librasDialog.close();
        else librasDialog.removeAttribute('open');
      }
    });
  }

  if (document.readyState === 'complete') {
    initVLibras();
  } else {
    window.addEventListener('load', initVLibras);
  }

  /* ------------------------------------------------------------------ */
  /* Demonstração interativa                                             */
  /* ------------------------------------------------------------------ */

  var demoStart = $('#demoStart');
  var demoWave = $('#demoWave');
  var demoStatus = $('#demoStatus');
  var demoResult = $('#demoResult');
  var demoRunning = false;
  var demoFrame = null;

  var demoValues = {
    clareza: { valueEl: $('#demoClareza'), barEl: $('#barClareza'), target: 92 },
    ritmo: { valueEl: $('#demoRitmo'), barEl: $('#barRitmo'), target: 78 },
    confianca: { valueEl: $('#demoConfianca'), barEl: $('#barConfianca'), target: 88 }
  };

  function resetDemo() {
    Object.keys(demoValues).forEach(function (key) {
      var item = demoValues[key];
      if (item.valueEl) item.valueEl.textContent = '—';
      if (item.barEl) item.barEl.style.width = '0%';
    });
    var vices = $('#demoVicios');
    if (vices) vices.textContent = '—';
    if (demoResult) {
      demoResult.textContent = 'Aguardando o início da demonstração.';
      demoResult.classList.remove('is-done');
    }
  }

  function setDemoStatus(text) {
    if (!demoStatus) return;
    demoStatus.replaceChildren();
    var dot = document.createElement('span');
    dot.className = 'live-dot';
    dot.setAttribute('aria-hidden', 'true');
    demoStatus.appendChild(dot);
    demoStatus.appendChild(document.createTextNode(text));
  }

  function runDemo() {
    if (demoRunning || !demoStart) return;
    demoRunning = true;
    resetDemo();

    var reduce = root.classList.contains('a11y-reduce-motion') ||
      (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    var duration = reduce ? 240 : 2300;
    var startTime = null;

    demoStart.disabled = true;
    var label = demoStart.querySelector('span');
    if (label) label.textContent = 'Analisando…';
    if (demoWave) demoWave.classList.add('is-running');
    setDemoStatus('Analisando a demonstração');
    if (demoResult) demoResult.textContent = 'Simulando a análise da comunicação…';

    function frame(now) {
      if (startTime === null) startTime = now;
      var progress = Math.min(1, (now - startTime) / duration);
      var eased = 1 - Math.pow(1 - progress, 3);

      Object.keys(demoValues).forEach(function (key) {
        var item = demoValues[key];
        var current = Math.round(item.target * eased);
        if (item.valueEl) item.valueEl.textContent = String(current);
        if (item.barEl) item.barEl.style.width = (item.target * eased).toFixed(1) + '%';
      });

      var vices = $('#demoVicios');
      if (vices) vices.textContent = progress >= 1 ? '2' : String(Math.round(2 * eased));

      if (progress < 1) {
        demoFrame = window.requestAnimationFrame(frame);
      } else {
        finishDemo();
      }
    }

    demoFrame = window.requestAnimationFrame(frame);
  }

  function finishDemo() {
    demoRunning = false;
    demoFrame = null;
    if (demoWave) demoWave.classList.remove('is-running');
    if (demoStart) {
      demoStart.disabled = false;
      var label = demoStart.querySelector('span');
      if (label) label.textContent = 'Repetir demonstração';
    }
    setDemoStatus('Demonstração concluída');
    if (demoResult) {
      demoResult.textContent = 'Demonstração concluída. Em um uso real, a IA analisaria clareza, ritmo, confiança, vícios de linguagem e expressões faciais — e geraria um relatório de evolução.';
      demoResult.classList.add('is-done');
    }
  }

  if (demoStart) demoStart.addEventListener('click', runDemo);

  /* ------------------------------------------------------------------ */
  /* Formulário do site acadêmico e cópia de contato                     */
  /* ------------------------------------------------------------------ */

  var contactForm = $('#contactForm');
  var formStatus = $('#formStatus');

  if (contactForm) {
    contactForm.addEventListener('submit', function (event) {
      event.preventDefault();
      if (!contactForm.checkValidity()) {
        contactForm.reportValidity();
        return;
      }

      var nameField = $('#nome');
      var name = nameField && nameField.value.trim() ? nameField.value.trim().split(' ')[0] : '';
      if (formStatus) {
        formStatus.hidden = false;
        formStatus.textContent = (name ? 'Obrigado, ' + name + '. ' : 'Obrigado. ') +
          'Este é um site acadêmico: nenhuma mensagem foi enviada ou armazenada.';
        formStatus.focus();
      }

      contactForm.reset();
    });
  }

  var copyStatus = $('#copyStatus');
  var copyTimer = null;

  function copyFallback(text) {
    var field = document.createElement('textarea');
    field.value = text;
    field.setAttribute('readonly', '');
    field.style.position = 'fixed';
    field.style.opacity = '0';
    document.body.appendChild(field);
    field.select();
    var ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (error) {
      ok = false;
    }
    document.body.removeChild(field);
    return ok;
  }

  function copyText(text) {
    var done = function (ok) {
      if (!copyStatus) return;
      copyStatus.textContent = ok
        ? 'Copiado: ' + text
        : 'Não foi possível copiar automaticamente. Selecione o texto e copie manualmente.';
      window.clearTimeout(copyTimer);
      copyTimer = window.setTimeout(function () {
        copyStatus.textContent = '';
      }, 5000);
    };

    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () {
        done(true);
      }).catch(function () {
        done(copyFallback(text));
      });
    } else {
      done(copyFallback(text));
    }
  }

  $$('[data-copy]').forEach(function (button) {
    button.addEventListener('click', function () {
      copyText(button.getAttribute('data-copy') || '');
    });
  });

  /* ------------------------------------------------------------------ */
  /* Limpeza de estados ao ocultar a página                              */
  /* ------------------------------------------------------------------ */

  document.addEventListener('visibilitychange', function () {
    if (document.hidden && synth && synth.speaking) {
      /* mantém a leitura em segundo plano em navegadores que suportam,
         mas evita animações pesadas quando a aba não está visível */
      if (demoRunning && demoFrame) {
        window.cancelAnimationFrame(demoFrame);
        demoFrame = null;
      }
    }
  });
})();
