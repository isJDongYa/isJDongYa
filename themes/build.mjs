// Run with node themes/build.mjs. Each city owns the artwork between its SVG scene markers.
// The first city supplies the shared layout and the starting view for older browsers.
import { readFileSync, writeFileSync } from 'node:fs';

const cities = [
  'guangzhou', 'tromso', 'xian', 'san-francisco', 'hangzhou', 'paris',
  'zermatt', 'tokyo', 'cape-town', 'beijing', 'new-york', 'suzhou',
  'rio', 'london', 'shanghai', 'queenstown', 'kyoto', 'cairo', 'chongqing', 'sydney'
];
const interval = 8;
const fade = 1.5;
const duration = cities.length * interval;
const percent = seconds => +(seconds * 100 / duration).toFixed(6) + '%';

function animation() {
  // Inherit one random multiple of the interval so every layer shares the same clock.
  const rules = [`#reel { animation-delay: 0s }
@supports (animation-delay: random(-8s, 0s, 8s)) {
  #reel { animation-delay: random(${interval - duration}s, 0s, ${interval}s) }
}
.slide {
  visibility: hidden;
  opacity: 0;
  animation-duration: ${duration}s;
  animation-timing-function: linear;
  animation-iteration-count: infinite;
  animation-delay: inherit;
}
@media (prefers-reduced-motion: reduce) {
  .slide { animation-play-state: paused }
}`];

  // Fade each opaque scene over the previous one. Only the last fades back to the base.
  for (let i = 1; i < cities.length; i++) {
    const start = i * interval;
    const end = start + interval;
    const last = i === cities.length - 1;
    rules.push(`#v${i} { animation-name: show${i} }
@keyframes show${i} {
  0%, ${percent(start - fade - 0.002)} { opacity: 0; visibility: hidden }
  ${percent(start - fade)} { opacity: 0; visibility: visible }
  ${percent(start)}, ${percent(last ? end - fade : end)} { opacity: 1; visibility: visible }
  ${last ? '100%' : percent(end + 0.002) + ', 100%'} { opacity: 0; visibility: hidden }
}`);
  }
  return rules.join('\n');
}

function assemble(name) {
  const marker = /<!-- scene -->\n([\s\S]+?)<!-- \/scene -->\n/;
  let template;
  const layers = cities.map((city, index) => {
    const file = new URL(`./${city}/assets/${name}.svg`, import.meta.url);
    const svg = readFileSync(file, 'utf8');
    if (index === 0) template = svg;
    const layer = svg.match(marker)?.[1];
    if (!layer?.startsWith(`<g id="v0" data-view="${city}">`)) throw Error(`Invalid scene in ${file}`);
    return index ? layer.replace('id="v0"', `id="v${index}" class="slide"`) : layer;
  });
  const result = template
    .replace(/<title>.*?<\/title>/, '<title>City windows · 渐冬橙 · isJDongYa</title>')
    .replace('</style>', () => animation() + '\n</style>')
    .replace(marker, () => layers.join(''));
  const ids = [...result.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
  if (new Set(ids).size !== ids.length) throw Error(`Duplicate SVG id in ${name}`);
  return result;
}

const covers = ['profile', 'compact'].map(name => [name, assemble(name)]);
for (const [name, svg] of covers) {
  writeFileSync(new URL(`../assets/${name}.svg`, import.meta.url), svg);
}
