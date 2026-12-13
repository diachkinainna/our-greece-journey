// Универсальные слайдеры: число и порядок слайдов берутся непосредственно из HTML.
document.querySelectorAll('[data-gallery]').forEach((gallery) => {
  const slides = Array.from(gallery.querySelectorAll('.slide'));
  const stage = gallery.querySelector('.gallery-stage');
  const previous = gallery.querySelector('.prev');
  const next = gallery.querySelector('.next');
  const counter = gallery.querySelector('.counter');
  const kindLabel = gallery.querySelector('.slide-kind');
  let activeIndex = Math.max(0, slides.findIndex((slide) => slide.classList.contains('is-active')));

  if (!slides.length) {
    if (counter) counter.textContent = '0 / 0';
    if (previous) previous.hidden = true;
    if (next) next.hidden = true;
    return;
  }

  function stopMedia(slide) {
    slide.querySelectorAll('video, audio').forEach((media) => media.pause());
    slide.querySelectorAll('iframe').forEach((frame) => frame.remove());
    const poster = slide.querySelector('.video-poster');
    if (poster) poster.hidden = false;
  }

  function showSlide(index) {
    const oldSlide = slides[activeIndex];
    if (oldSlide && oldSlide !== slides[(index + slides.length) % slides.length]) stopMedia(oldSlide);
    activeIndex = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => {
      const active = i === activeIndex;
      slide.classList.toggle('is-active', active);
      slide.setAttribute('aria-hidden', String(!active));
    });
    if (counter) counter.textContent = `${String(activeIndex + 1).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')}`;
    if (kindLabel) {
      const active = slides[activeIndex];
      kindLabel.textContent = active.classList.contains('video-slide') ? 'ВИДЕО' : active.querySelector('audio') ? 'АУДИО' : 'ФОТО';
    }
    if (previous) previous.disabled = slides.length < 2;
    if (next) next.disabled = slides.length < 2;
  }

  gallery.addEventListener('click', (event) => {
    const play = event.target.closest('.video-poster, .play-mark');
    if (!play) return;
    const slide = slides[activeIndex];
    const raw = slide?.dataset.youtube?.trim();
    if (!raw) return;
    const idMatch = raw.match(/(?:youtu\.be\/|[?&]v=|youtube(?:-nocookie)?\.com\/(?:embed\/|shorts\/|live\/))([A-Za-z0-9_-]{11})/);
    const videoId = idMatch ? idMatch[1] : (/^[A-Za-z0-9_-]{11}$/.test(raw) ? raw : '');
    if (!videoId) return;
    const poster = slide.querySelector('.video-poster');
    if (!poster || slide.querySelector('iframe')) return;
    const frame = document.createElement('iframe');
    frame.src = `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0`;
    frame.title = slide.dataset.title || 'Видео из путешествия';
    frame.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
    frame.allowFullscreen = true;
    frame.loading = 'lazy';
    poster.hidden = true;
    slide.appendChild(frame);
  });

  previous?.addEventListener('click', () => showSlide(activeIndex - 1));
  next?.addEventListener('click', () => showSlide(activeIndex + 1));
  let touchStartX = null;
  stage?.addEventListener('touchstart', (event) => { touchStartX = event.changedTouches[0].clientX; }, { passive: true });
  stage?.addEventListener('touchend', (event) => {
    if (touchStartX === null) return;
    const delta = event.changedTouches[0].clientX - touchStartX;
    if (Math.abs(delta) > 55) showSlide(activeIndex + (delta < 0 ? 1 : -1));
    touchStartX = null;
  }, { passive: true });
  showSlide(activeIndex);
});

// Audio-player

function initAudioPlayers() {
  const players = document.querySelectorAll('.audio-player');

  // Значок воспроизведения
  const playIcon = `
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M7 3 L22 12 L7 21 Z"/>
    </svg>
  `;

  // Значок паузы
  const pauseIcon = `
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="5" y="3" width="5" height="18" rx="1"/>
      <rect x="14" y="3" width="5" height="18" rx="1"/>
    </svg>
  `;

  // Форматирование времени
  function formatTime(seconds) {
    if (!Number.isFinite(seconds)) return '0:00';

    const minutes = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);

    return minutes + ':' + String(secs).padStart(2, '0');
  }

  // Настройка каждого проигрывателя
  players.forEach((player) => {
    const audio = player.querySelector('audio');
    const button = player.querySelector('.audio-play');
    const progress = player.querySelector('.audio-progress');
    const time = player.querySelector('.audio-time');

    if (!audio || !button || !progress || !time) return;

    // Кнопка воспроизведени
    function showPlayButton() {
      button.innerHTML = playIcon;

      button.setAttribute(
        'aria-label',
        'Воспроизвести аудиозапись'
      );
    }

    // Кнопка паузы
    function showPauseButton() {
      button.innerHTML = pauseIcon;

      button.setAttribute(
        'aria-label',
        'Приостановить аудиозапись'
      );
    }

    // Обновление времени и шкалы
    function updatePlayer() {
      const duration = audio.duration;

      const validDuration =
        Number.isFinite(duration) && duration > 0;

      progress.disabled = !validDuration;

      const percent = validDuration
        ? Math.min(100, (audio.currentTime / duration) * 100)
        : 0;

      progress.value = percent;

      progress.style.setProperty(
        '--progress',
        percent + '%'
      );

      time.textContent =
        formatTime(audio.currentTime) +
        ' / ' +
        formatTime(duration);

      progress.setAttribute(
        'aria-valuetext',
        formatTime(audio.currentTime) +
        ' из ' +
        formatTime(duration)
      );
    }

    // Запуск и пауза аудиозаписи
    button.addEventListener('click', async () => {
      if (audio.paused) {
        try {
          await audio.play();
        } catch (err) {
          if (audio.paused) showPlayButton();
        }

      } else {
        audio.pause();
      }
    });

    // При запуске останавливаем остальные записи
    audio.addEventListener('play', () => {
      players.forEach((other) => {

        const otherAudio = other.querySelector('audio');

        if (otherAudio && otherAudio !== audio) {
          otherAudio.pause();
        }
      });

      showPauseButton();
    });

    // Приостановка воспроизведения
    audio.addEventListener('pause', showPlayButton);

    // Завершение воспроизведения
    audio.addEventListener('ended', () => {

      audio.currentTime = 0;

      showPlayButton();
      updatePlayer();
    });

    // Обновление продолжительности и текущего времени
    audio.addEventListener('loadedmetadata', updatePlayer);
    audio.addEventListener('durationchange', updatePlayer);
    audio.addEventListener('timeupdate', updatePlayer);

    // Перемотка аудиозаписи
    progress.addEventListener('input', () => {
      if (Number.isFinite(audio.duration) &&
          audio.duration > 0) {

        audio.currentTime =
          (Number(progress.value) / 100) * audio.duration;

        updatePlayer();
      }
    });

    // Если аудиозапись отсутствует
    audio.addEventListener('error', () => {

      showPlayButton();
      updatePlayer();
    });

    // Начальное состояние проигрывателя
    showPlayButton();
    updatePlayer();
  });
}

// Запуск после загрузки страницы
if (document.readyState === 'loading') {

  document.addEventListener(
    'DOMContentLoaded',
    initAudioPlayers
  );
} else {
  initAudioPlayers();
}
