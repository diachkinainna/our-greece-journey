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
