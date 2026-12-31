const menuButton = document.getElementById('menuToggle');
const chapterMenu = document.getElementById('mobileNav');
const chapterRegion = document.getElementById('chapterRegion');
const chapterPanels = [...document.querySelectorAll('[data-chapter-panel]')];
const chapterLinks = [...document.querySelectorAll('[data-chapter-link]')];
const progressFill = document.getElementById('progressFill');
const lightbox = document.getElementById('lightbox');
const lightboxImage = lightbox.querySelector('img');
const lightboxCaption = lightbox.querySelector('p');
const letterInvite = document.getElementById('letterInvite');
const finalChapterTurn = document.querySelector('[data-chapter-panel="05"] .chapter-turn');
let letterInviteDismissed = false;

function closeMenu() {
  chapterMenu.hidden = true;
  menuButton.setAttribute('aria-expanded', 'false');
}

menuButton.addEventListener('click', () => {
  chapterMenu.hidden = !chapterMenu.hidden;
  menuButton.setAttribute('aria-expanded', String(!chapterMenu.hidden));
});

let scrollPending = false;
function updateProgress() {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  progressFill.style.width = `${max > 0 ? (window.scrollY / max) * 100 : 0}%`;
  scrollPending = false;
}
window.addEventListener('scroll', () => {
  if (!scrollPending) {
    requestAnimationFrame(updateProgress);
    scrollPending = true;
  }
}, { passive: true });
window.addEventListener('resize', updateProgress);

function chapterFromHash() {
  const match = location.hash.match(/^#chapter-0([1-5])$/);
  return match ? Number(match[1]) : null;
}

function showChapter(number, { updateUrl = false, scroll = false } = {}) {
  if (number < 1 || number > 5) return;
  if (number !== 5) letterInvite.hidden = true;
  chapterPanels.forEach(panel => {
    panel.hidden = Number(panel.dataset.chapterPanel) !== number;
  });
  chapterMenu.querySelectorAll('[data-chapter-link]').forEach(link => {
    if (Number(link.dataset.chapterLink) === number) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  if (lightbox.open) lightbox.close();
  closeMenu();
  if (updateUrl && location.hash !== `#chapter-${String(number).padStart(2, '0')}`) {
    history.pushState({ chapter: number }, '', `#chapter-${String(number).padStart(2, '0')}`);
  }
  requestAnimationFrame(() => {
    updateProgress();
    if (scroll) chapterRegion.scrollIntoView({ behavior: 'instant', block: 'start' });
  });
}

chapterLinks.forEach(link => link.addEventListener('click', event => {
  event.preventDefault();
  showChapter(Number(link.dataset.chapterLink), { updateUrl: true, scroll: true });
}));
chapterMenu.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
window.addEventListener('popstate', () => {
  showChapter(chapterFromHash() || 1, { scroll: true });
});
window.addEventListener('hashchange', () => {
  showChapter(chapterFromHash() || 1, { scroll: true });
});
showChapter(chapterFromHash() || 1, { scroll: Boolean(chapterFromHash()) });

letterInvite.querySelector('.invite-close').addEventListener('click', () => {
  letterInviteDismissed = true;
  letterInvite.hidden = true;
});
const inviteObserver = new IntersectionObserver(entries => {
  const atEnding = entries.some(entry => entry.isIntersecting);
  const fifthChapterVisible = !document.querySelector('[data-chapter-panel="05"]').hidden;
  letterInvite.hidden = !atEnding || !fifthChapterVisible || letterInviteDismissed;
}, { threshold: 0.2 });
inviteObserver.observe(finalChapterTurn);

const allPhotos = [...document.querySelectorAll('figure.photo img')];
let currentPhoto = 0;

function visiblePhotos() {
  return [...document.querySelectorAll('.chapter-panel:not([hidden]) figure.photo img')];
}

function showPhoto(index) {
  const photos = visiblePhotos();
  if (!photos.length) return;
  currentPhoto = (index + photos.length) % photos.length;
  const image = photos[currentPhoto];
  lightboxImage.src = image.currentSrc || image.src;
  lightboxImage.alt = image.alt;
  const caption = image.closest('figure')?.querySelector('figcaption')?.textContent?.trim();
  lightboxCaption.textContent = `${caption || image.alt}  ·  ${currentPhoto + 1} / ${photos.length}`;
  if (!lightbox.open) lightbox.showModal();
}

allPhotos.forEach(image => {
  image.tabIndex = 0;
  image.setAttribute('role', 'button');
  image.setAttribute('aria-label', `放大照片：${image.alt}`);
  image.addEventListener('click', () => showPhoto(visiblePhotos().indexOf(image)));
  image.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      showPhoto(visiblePhotos().indexOf(image));
    }
  });
});

lightbox.querySelector('.lightbox-close').addEventListener('click', () => lightbox.close());
lightbox.querySelector('.lightbox-prev').addEventListener('click', () => showPhoto(currentPhoto - 1));
lightbox.querySelector('.lightbox-next').addEventListener('click', () => showPhoto(currentPhoto + 1));
lightbox.addEventListener('click', event => { if (event.target === lightbox) lightbox.close(); });
document.addEventListener('keydown', event => {
  if (!lightbox.open) return;
  if (event.key === 'ArrowLeft') showPhoto(currentPhoto - 1);
  if (event.key === 'ArrowRight') showPhoto(currentPhoto + 1);
});
