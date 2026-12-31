import { isLanguage, preferredLanguage } from '../language';
import { updateSeo } from '../seo';
import W from './world';
import { homeImage } from './images';

function home() {
  const $ = <T extends Element = HTMLElement>(selector: string) =>
    document.querySelector<T>(selector)!;
  const all = <T extends Element = HTMLElement>(selector: string) => [
    ...document.querySelectorAll<T>(selector),
  ];
  const address = new URL(window.location.href);
  if (/^#v[12]=/.test(address.hash)) {
    window.location.replace('/plan' + address.search + address.hash);
    return;
  }
  const asked = address.searchParams.get('lang');
  const lang = isLanguage(asked) ? asked : preferredLanguage();
  updateSeo(lang, 'home');
  all<HTMLAnchorElement>('a[href^="/"]').forEach((link) => {
    const target = new URL(link.href);
    if (isLanguage(asked)) target.searchParams.set('lang', asked);
    link.href = target.href;
  });
  if (lang === 'pt') {
    document.documentElement.lang = 'pt-BR';
    all('[data-pt]').forEach((e) => (e.textContent = e.dataset.pt ?? ''));
    all<HTMLImageElement>('[data-alt-pt]:not(button)').forEach(
      (e) => (e.alt = e.dataset.altPt ?? ''),
    );
    all<HTMLImageElement>('[data-img]').forEach(
      (e) => (e.src = homeImage(`${e.dataset.img}-pt.webp`)),
    );
  }
  const names = {
    pt: ['Estação', 'Mirante', 'Lago', 'Farol'],
    en: ['Station', 'Viewpoint', 'Lake', 'Lighthouse'],
  }[lang];
  const world = $('#world'),
    hero = $('.hero'),
    line = 'M' + W.route.join('L');
  const draw = (l: string[][]) =>
    l.map(([c, d]) => `<path class="${c}" d="${d}"/>`).join('');
  $('#lines').innerHTML = draw([
    ['rail', W.rail],
    ['small-edge', W.small],
    ['main-edge', W.main],
    ['bridge', W.bridges + W.span],
    ['small', W.small],
    ['main', W.main],
    ['over', W.over],
    ['route-edge', line],
    ['route', line],
  ]);
  const towns = {
    pt: ['Porto', 'Vila do Vale', 'Praia'],
    en: ['Harbour', 'Valley', 'Beach'],
  }[lang];
  $('#towns').innerHTML = [
    [1590, 1100],
    [2960, 1900],
    [2150, 1650],
  ]
    .map(
      ([x, y], i) =>
        `<div class="town" data-x="${x}" data-y="${y}"><span>${towns[i]}</span></div>`,
    )
    .join('');
  $('#pins').innerHTML = W.pts
    .map(
      ([x, y], i) =>
        `<div class="pin ${['', 'left', '', 'below'][i]}" data-x="${x}" data-y="${y}"><span><b>${i + 1}</b></span><em>${names[i]}</em></div>`,
    )
    .join('');
  // Set here, not in the markup: the site's Content-Security-Policy refuses inline styles.
  all('.town, .pin').forEach((e) => {
    e.style.left = `${e.dataset.x}px`;
    e.style.top = `${e.dataset.y}px`;
  });
  const xs = W.route.map((p) => p[0]),
    ys = W.route.map((p) => p[1]),
    box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  /** Sets the map so the route fills the room the words leave. */
  function place() {
    const { width, height } = hero.getBoundingClientRect(),
      text = $('.hero-text'),
      beside = text.offsetWidth < hero.offsetWidth * 0.8,
      t = text.getBoundingClientRect(),
      h = hero.getBoundingClientRect(),
      side = width >= 600,
      r = (e: Element) => e.getBoundingClientRect(),
      over = (a: DOMRect, b: DOMRect) =>
        a.left < b.right + 6 &&
        b.left < a.right + 6 &&
        a.top < b.bottom + 6 &&
        b.top < a.bottom + 6;
    const room = beside
      ? [
          t.right - h.left + (height < 420 ? 30 : 34),
          height < 420 ? 48 : 84,
          width - (side ? 118 : 90),
          height - (height < 420 ? 40 : 96),
        ]
      : [
          side ? 110 : 34,
          side ? 84 : 62,
          width - (side ? 130 : 40),
          $('.hero h1').getBoundingClientRect().top - h.top - (side ? 104 : 62),
        ];
    const s = Math.min(
        (room[2] - room[0]) / (box[2] - box[0]),
        Math.max(60, room[3] - room[1]) / (box[3] - box[1]),
      ),
      cx = (room[0] + room[2]) / 2,
      cy = (room[1] + room[3]) / 2;
    let x = cx - ((box[0] + box[2]) / 2) * s,
      y = cy - ((box[1] + box[3]) / 2) * s;
    // The land's drawn edges, north and east, stay out of sight.
    const least = Math.max(s, (width - x) / 3600);
    if (y > 0) y = 0;
    if (x + 3600 * least < width) x = width - 3600 * least;
    world.style.transform = `translate(${x}px, ${y}px) scale(${least})`;
    world.style.setProperty('--back', String(1 / least));
    world.classList.add('placed');
    $('.pin').classList.toggle('left', !beside && !side);
    // A town's name gives way to the route's points and to the words.
    const kept = all(
      '.pin span, .pin em, .hero h1, .hero-text > p, .cta, .place',
    ).map(r);
    all('.town').forEach((e) => {
      const q = r(e.firstElementChild!);
      e.classList.toggle(
        'off',
        q.left < h.left + 4 ||
          q.right > h.right - 4 ||
          q.top < h.top ||
          kept.some((k) => over(q, k)),
      );
    });
  }
  place();
  window.addEventListener('resize', place);
  void document.fonts.ready.then(place);
  // The example's own profile, as the edge of the last part.
  const top = Math.max(...W.el);
  $('#ridge').innerHTML =
    `<path d="M0 100L${W.el.map((e, i) => `${((i / (W.el.length - 1)) * 1000).toFixed(1)} ${(97 - (e / top) * 88).toFixed(2)}`).join('L')}L1000 100Z"/>`;
  // The same map on the screen of a GPS device, close up and on the way.
  const at = W.route.reduce(
      (b, p, i) =>
        Math.hypot(p[0] - 2340, p[1] - 1250) <
        Math.hypot(W.route[b][0] - 2340, W.route[b][1] - 1250)
          ? i
          : b,
      0,
    ),
    [px, py] = W.route[at],
    [ax, ay] = W.route[at - 2],
    [bx, by] = W.route[at + 2],
    turn = (Math.atan2(by - ay, bx - ax) * 180) / Math.PI + 90;
  const stroke = (c: string, w: number) =>
    `<path d="${line}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
  // Keep more of the route ahead of the marker in view.
  $('#screen').setAttribute('viewBox', `${px - 260} ${py - 590} 520 860`);
  $('#screen').setAttribute('preserveAspectRatio', 'xMidYMid slice');
  $('#screen').innerHTML =
    `<g transform="rotate(${-turn} ${px} ${py})"><image href="${$<HTMLImageElement>('#terrain').currentSrc || homeImage('terrain-1800.webp')}" width="3600" height="2500"/>${stroke('#fff', 34)}${stroke('#12796e', 21)}</g><g transform="translate(${px} ${py})"><circle r="52" fill="#fff" stroke="#1b293433" stroke-width="4"/><path d="M0-32 24 26 0 13-24 26Z" fill="#164e8a"/></g>`;
  // Points, Weather, Elevation and Analyses, as tabs.
  const tabs = all<HTMLButtonElement>('.views [role=tab]'),
    view = $('#view');
  function choose(tab: HTMLButtonElement, focus = false) {
    tabs.forEach((t) => {
      t.setAttribute('aria-selected', String(t === tab));
      t.tabIndex = t === tab ? 0 : -1;
    });
    view.setAttribute('aria-labelledby', tab.id);
    if (focus) tab.focus();
    const v = tab.dataset.view;
    all<HTMLSourceElement>('source.shot').forEach(
      (e) =>
        (e.srcset = homeImage(
          `${e.dataset.as}-${v}-${lang}.${e.dataset.type}`,
        )),
    );
    $<HTMLImageElement>('#shot').src = homeImage(`desk-${v}-${lang}.webp`);
    $<HTMLImageElement>('#shot').alt =
      (lang === 'pt' ? tab.dataset.altPt : tab.dataset.alt) ?? '';
    $('.view-text').textContent = tab.querySelector('span')!.textContent;
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => choose(t));
    t.addEventListener('keydown', (e) => {
      const n = {
        ArrowRight: i + 1,
        ArrowDown: i + 1,
        ArrowLeft: i - 1,
        ArrowUp: i - 1,
        Home: 0,
        End: tabs.length - 1,
      }[e.key];
      if (n === undefined) return;
      e.preventDefault();
      choose(tabs[(n + tabs.length) % tabs.length], true);
    });
  });
  choose(tabs[0]);
}

home();
