// ReValy — Figma design-file builder.
// Run it once inside an empty Figma design file: it creates the cover, the design system
// (colour + text styles, vector logo) and every page design of the ReValy website.
// Screens are downloaded from the project's GitHub repository (design/screens).

var RAW = 'https://raw.githubusercontent.com/norani34/revaly/main/design/screens/';
var LIVE = 'https://norani34.github.io/revaly/';
var REPO = 'https://github.com/norani34/revaly';

var C = {
  cream: '#F3EFE6', sand: '#E9E3D5', surface: '#FBF9F4', forest: '#1E261C', ink2: '#34402F', muted: '#5F6757', line: '#D5CDBA',
  accent: '#D7F25C', accentSoft: '#EEF6C9', sage: '#6E7D48', sageInk: '#4F5B33', sageSoft: '#DFE5CC', clay: '#B5603C', claySoft: '#F1DDD1',
  night: '#0F140D', night2: '#161D14', night3: '#1F281C', nightInk: '#ECEEE4', nightMuted: '#A3AD96', danger: '#B42318',
};
var PALETTE = [
  ['Light / Cream — page background', 'cream'], ['Light / Sand — alternate section', 'sand'], ['Light / Surface — cards', 'surface'],
  ['Light / Forest — text & borders', 'forest'], ['Light / Muted — secondary text', 'muted'], ['Light / Line — dividers', 'line'],
  ['Brand / Chartreuse — primary action', 'accent'], ['Brand / Chartreuse soft', 'accentSoft'], ['Brand / Sage', 'sage'],
  ['Brand / Sage ink — sage text', 'sageInk'], ['Brand / Sage soft', 'sageSoft'], ['Brand / Clay — lowers / remove', 'clay'],
  ['Night / Night — AI Lab & footer', 'night'], ['Night / Night 2', 'night2'], ['Night / Night 3', 'night3'], ['Night / Text', 'nightInk'],
  ['Night / Muted', 'nightMuted'], ['Status / Danger', 'danger'],
];
var MARK_SVG = function (tile, ink) {
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="18" fill="' + tile + '"/><g fill="none" stroke="' + ink +
    '" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"><path d="M18 50V14h16a9 9 0 0 1 0 18h-6"/><path d="M31.5 27.5 27 32l4.5 4.5"/><path d="M39.5 38 46.5 50"/></g></svg>';
};

function rgb(hex) {
  var n = parseInt(hex.slice(1), 16);
  return { r: ((n >> 16) & 255) / 255, g: ((n >> 8) & 255) / 255, b: (n & 255) / 255 };
}
function solid(hex) { return [{ type: 'SOLID', color: rgb(hex) }]; }

var FONT = { display: 'Inter', body: 'Inter' };
var STY = {};
function f(style) { return { family: FONT.display, style: STY[style] || style }; }

async function loadFonts() {
  // Use the exact style names Figma has for the font (they differ: "SemiBold" vs "Semi Bold").
  var all = await figma.listAvailableFontsAsync();
  var fam = null;
  ['Bricolage Grotesque', 'Inter', 'Roboto'].some(function (name) {
    var styles = all.filter(function (x) { return x.fontName.family === name; }).map(function (x) { return x.fontName.style; });
    if (styles.length) { fam = { name: name, styles: styles }; return true; }
    return false;
  });
  if (!fam) { var any = all[0].fontName; fam = { name: any.family, styles: [any.style] }; }
  FONT.display = fam.name;
  function pick(cands, fallback) {
    for (var i = 0; i < cands.length; i++) if (fam.styles.indexOf(cands[i]) >= 0) return cands[i];
    return fallback;
  }
  STY.Regular = pick(['Regular', 'Book', 'Normal'], fam.styles[0]);
  STY.Medium = pick(['Medium'], STY.Regular);
  STY.SemiBold = pick(['SemiBold', 'Semi Bold', 'Semibold', 'DemiBold'], STY.Medium);
  STY.Bold = pick(['Bold'], STY.SemiBold);
  STY.ExtraBold = pick(['ExtraBold', 'Extra Bold', 'Extrabold', 'Black', 'Heavy'], STY.Bold);
  var seen = {};
  for (var k in STY) {
    if (seen[STY[k]]) continue;
    seen[STY[k]] = true;
    await figma.loadFontAsync({ family: FONT.display, style: STY[k] });
  }
}

function text(parent, str, size, style, color, x, y, width) {
  var t = figma.createText();
  t.fontName = f(style);
  t.characters = str;
  t.fontSize = size;
  t.fills = solid(color);
  if (width) { t.textAutoResize = 'HEIGHT'; t.resize(width, t.height); }
  t.x = x; t.y = y;
  parent.appendChild(t);
  return t;
}

function makeStyles() {
  var paint = {};
  PALETTE.forEach(function (p) {
    var s = figma.createPaintStyle();
    s.name = 'ReValy/' + p[0];
    s.paints = solid(C[p[1]]);
    paint[p[1]] = s;
  });
  var specs = [
    ['Hero headline', 70, 'Bold', 104, -2.8], ['Page title', 50, 'Bold', 108, -2.2], ['Section title', 38, 'Bold', 112, -1.8],
    ['Card title', 22, 'Bold', 125, -1], ['Body large', 19, 'Regular', 158, 0], ['Body', 16, 'Regular', 158, 0], ['Label', 12, 'SemiBold', 130, 6],
  ];
  var textStyles = [];
  specs.forEach(function (sp) {
    var ts = figma.createTextStyle();
    ts.name = 'ReValy/' + sp[0];
    ts.fontName = f(sp[2]);
    ts.fontSize = sp[1];
    ts.lineHeight = { value: sp[3], unit: 'PERCENT' };
    ts.letterSpacing = { value: sp[4], unit: 'PERCENT' };
    textStyles.push([ts, sp]);
  });
  return { paint: paint, text: textStyles };
}

function logo(parent, x, y, size, tile, ink) {
  var n = figma.createNodeFromSvg(MARK_SVG(tile, ink));
  n.name = 'ReValy mark';
  n.resize(size, size);
  n.x = x; n.y = y;
  parent.appendChild(n);
  return n;
}
function wordmark(parent, x, y, size, reColor, valyColor) {
  var t = text(parent, 'ReValy', size, 'ExtraBold', valyColor, x, y);
  t.letterSpacing = { value: -3.5, unit: 'PERCENT' };
  t.setRangeFills(0, 2, solid(reColor));
  t.name = 'ReValy wordmark';
  return t;
}

async function buildCover(page) {
  var fr = figma.createFrame();
  fr.name = 'Cover';
  fr.resize(1920, 1080);
  fr.fills = solid(C.forest);
  page.appendChild(fr);
  logo(fr, 140, 300, 180, C.accent, C.forest);
  wordmark(fr, 360, 290, 170, '#9DB06C', C.nightInk);
  text(fr, 'The student marketplace — buy, sell, swap and donate study gear, with an AI lab that shows its work.', 34, 'Medium', C.nightMuted, 140, 560, 1300);
  text(fr, 'Live site   ' + LIVE, 24, 'SemiBold', C.accent, 140, 760);
  text(fr, 'Code   ' + REPO, 24, 'SemiBold', C.accent, 140, 806);
  text(fr, 'Graduation project · Student Educational Marketplace · English + Arabic (RTL)', 22, 'Regular', C.nightMuted, 140, 940);
  return fr;
}

async function buildDesignSystem(page, styles) {
  var x0 = 0, y = 0;
  var title = text(page, 'Design system — “Soft campus”', 56, 'Bold', C.forest, x0, y);
  y += 110;
  text(page, 'Colour styles', 28, 'Bold', C.forest, x0, y); y += 60;
  for (var pi = 0; pi < PALETTE.length; pi++) {
    var p = PALETTE[pi], i = pi;
    var col = i % 6, row = Math.floor(i / 6);
    var gx = x0 + col * 260, gy = y + row * 230;
    var r = figma.createRectangle();
    r.resize(236, 140); r.cornerRadius = 22; r.x = gx; r.y = gy;
    page.appendChild(r);
    await r.setFillStyleIdAsync(styles.paint[p[1]].id);
    r.strokes = solid(C.line); r.strokeWeight = 1;
    text(page, p[0].split(' / ')[1], 16, 'SemiBold', C.forest, gx, gy + 152, 236);
    text(page, C[p[1]], 14, 'Regular', C.muted, gx, gy + 178);
  }
  y += 3 * 230 + 40;
  text(page, 'Text styles (Bricolage Grotesque — Arabic uses Alexandria + IBM Plex Sans Arabic on the site)', 28, 'Bold', C.forest, x0, y, 1500); y += 80;
  for (var si = 0; si < styles.text.length; si++) {
    var ts = styles.text[si][0], sp = styles.text[si][1];
    var t = figma.createText();
    page.appendChild(t);
    t.fontName = f(sp[2]);
    t.characters = sp[0] + ' — Your campus. Your marketplace.';
    await t.setTextStyleIdAsync(ts.id);
    t.fills = solid(C.forest);
    t.x = x0; t.y = y;
    text(page, sp[1] + 'px · ' + sp[2], 14, 'Regular', C.muted, x0 + 1580, y + 6);
    y += Math.max(sp[1] * 1.4, 40) + 24;
  }
  y += 40;
  text(page, 'Logo', 28, 'Bold', C.forest, x0, y); y += 70;
  var light = figma.createFrame(); light.name = 'Logo — light'; light.resize(720, 220); light.cornerRadius = 28; light.fills = solid(C.cream); light.x = x0; light.y = y; page.appendChild(light);
  logo(light, 48, 46, 128, C.forest, C.accent); wordmark(light, 205, 40, 110, C.sage, C.forest);
  var dark = figma.createFrame(); dark.name = 'Logo — dark'; dark.resize(720, 220); dark.cornerRadius = 28; dark.fills = solid(C.night); dark.x = x0 + 760; dark.y = y; page.appendChild(dark);
  logo(dark, 48, 46, 128, C.accent, C.forest); wordmark(dark, 205, 40, 110, '#9DB06C', C.nightInk);
  text(page, 'The R’s bowl is a return arrow — study gear comes back around and keeps its value (Re + Value).', 18, 'Regular', C.muted, x0, y + 250, 1480);
  return title;
}

async function fetchImage(path) {
  var res = await fetch(RAW + path);
  if (!res.ok) throw new Error('Could not download ' + path + ' (' + res.status + ')');
  var buf = await res.arrayBuffer();
  return figma.createImage(new Uint8Array(buf));
}

async function buildGroup(page, g, done, total) {
  text(page, g.title, 56, 'Bold', C.forest, 0, -170);
  text(page, 'Full-length page designs exported from the live site (' + LIVE + ')', 20, 'Regular', C.muted, 0, -90);
  var x = 0, gap = g.width < 600 ? 90 : 160;
  for (var i = 0; i < g.frames.length; i++) {
    var fd = g.frames[i];
    var fr = figma.createFrame();
    fr.name = g.title + ' / ' + fd.name;
    fr.resize(g.width, fd.height);
    fr.x = x; fr.y = 0; fr.clipsContent = true;
    fr.fills = solid(C.cream);
    page.appendChild(fr);
    for (var k = 0; k < fd.chunks.length; k++) {
      var ch = fd.chunks[k];
      var img = await fetchImage(ch.file);
      var r = figma.createRectangle();
      r.name = fd.name + ' · part ' + (k + 1);
      r.resize(g.width, ch.height);
      r.x = 0; r.y = ch.y;
      r.fills = [{ type: 'IMAGE', imageHash: img.hash, scaleMode: 'FILL' }];
      fr.appendChild(r);
      done.n++;
      if (done.n % 4 === 0) figma.notify('ReValy: placing designs… ' + done.n + ' / ' + total, { timeout: 1200 });
    }
    x += g.width + gap;
  }
}

async function buildFeatures(page, list, done, total) {
  text(page, 'Features & states', 56, 'Bold', C.forest, 0, -170);
  var x = 0;
  for (var i = 0; i < list.length; i++) {
    var ft = list[i];
    var fr = figma.createFrame();
    fr.name = ft.name;
    fr.resize(ft.width, ft.height);
    fr.x = x; fr.y = 0;
    page.appendChild(fr);
    var img = await fetchImage(ft.file);
    fr.fills = [{ type: 'IMAGE', imageHash: img.hash, scaleMode: 'FILL' }];
    text(page, ft.name, 22, 'SemiBold', C.forest, x, -50, ft.width);
    done.n++;
    x += ft.width + 140;
  }
}

async function main() {
  figma.notify('ReValy: preparing fonts and styles…', { timeout: 2500 });
  await loadFonts();
  var res = await fetch(RAW + 'manifest.json');
  if (!res.ok) throw new Error('Could not reach GitHub (' + res.status + '). Check your internet connection and try again.');
  var manifest = await res.json();
  var total = manifest.features.length;
  manifest.groups.forEach(function (g) { g.frames.forEach(function (fd) { total += fd.chunks.length; }); });

  // Clean slate: remove anything a previous (or half-finished) run created.
  var pagesNow = figma.root.children.slice();
  for (var pr = 1; pr < pagesNow.length; pr++) pagesNow[pr].remove();
  await figma.setCurrentPageAsync(pagesNow[0]);
  pagesNow[0].children.slice().forEach(function (n) { n.remove(); });
  (await figma.getLocalPaintStylesAsync()).forEach(function (st) { if (st.name.indexOf('ReValy/') === 0) st.remove(); });
  (await figma.getLocalTextStylesAsync()).forEach(function (st) { if (st.name.indexOf('ReValy/') === 0) st.remove(); });

  var styles = makeStyles();
  var first = figma.root.children[0];
  first.name = 'Cover';
  await figma.setCurrentPageAsync(first);
  await buildCover(first);

  var ds = figma.createPage(); ds.name = 'Design system';
  await buildDesignSystem(ds, styles);

  var done = { n: 0 };
  for (var i = 0; i < manifest.groups.length; i++) {
    var g = manifest.groups[i];
    var pg = figma.createPage(); pg.name = g.title;
    await buildGroup(pg, g, done, total);
  }
  var fp = figma.createPage(); fp.name = 'Features & states';
  await buildFeatures(fp, manifest.features, done, total);

  await figma.setCurrentPageAsync(first);
  figma.viewport.scrollAndZoomIntoView(first.children);
  figma.closePlugin('ReValy design file is ready — ' + done.n + ' images placed. Share it: Share → Anyone with the link → can view.');
}

main().catch(function (e) {
  figma.closePlugin('ReValy plugin stopped: ' + (e && e.message ? e.message : e));
});
