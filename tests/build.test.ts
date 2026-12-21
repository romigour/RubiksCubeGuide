import { existsSync, readFileSync, readdirSync } from 'node:fs';

const dist = new URL('../dist/', import.meta.url);
const read = (name: string) => readFileSync(new URL(name, dist), 'utf8');
const files = readdirSync(dist, { recursive: true }).map((f) => String(f).replaceAll('\\', '/'));
/** Largeur et hauteur d'un PNG, lues dans son en-tête. */
const size = (name: string) => {
  const png = readFileSync(new URL(name, dist));
  return `${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`;
};

test('le manifeste décrit l’application', () => {
  const manifest = JSON.parse(read('manifest.webmanifest'));
  expect(manifest).toMatchObject({
    name: 'Rubik’s Cube Guide',
    short_name: 'Cube Guide',
    lang: 'fr',
    display: 'standalone',
    orientation: 'portrait',
    start_url: '/RubiksCubeGuide/',
    scope: '/RubiksCubeGuide/',
    theme_color: '#ffcf0d',
    background_color: '#ffcf0d',
  });
  const icons: { src: string; sizes: string; purpose?: string }[] = manifest.icons;
  expect(icons.map((i) => `${i.sizes} ${i.purpose ?? 'any'}`)).toEqual(['192x192 any', '512x512 any', '512x512 maskable']);
  for (const icon of icons) expect(size(icon.src)).toBe(icon.sizes);
  expect(size('apple-touch-icon.png')).toBe('180x180');
});

test('tout ce qui sert à l’application est gardé pour le hors ligne', () => {
  const worker = read('sw.js');
  const needed = files.filter((f) => /\.(js|css|html|woff2)$/.test(f) && !/^(sw|workbox-.*|registerSW)\.js$/.test(f));
  expect(needed.some((f) => /scene-.*\.js$/.test(f))).toBe(true);
  expect(needed.filter((f) => f.endsWith('.woff2'))).toHaveLength(3);
  for (const file of needed) expect(worker, file).toContain(file);
});

test('une nouvelle version attend la fermeture, elle n’interrompt jamais une résolution', () => {
  // le seul skipWaiting permis est celui que la page demanderait, et elle ne le demande jamais
  expect(read('sw.js')).toMatch(/addEventListener\("message"/);
  expect(read('sw.js').replace(/addEventListener\("message".*?\}\)/s, '')).not.toContain('skipWaiting');
  for (const f of files.filter((f) => /^(assets\/.*|registerSW)\.js$/.test(f))) expect(read(f)).not.toContain('SKIP_WAITING');
});

test('la page ne charge rien d’un autre site', () => {
  for (const file of files.filter((f) => /\.(html|css|webmanifest)$/.test(f))) expect(read(file), file).not.toMatch(/(https?:)?\/\/[a-z]/i);
  for (const file of files.filter((f) => /^assets\/.*\.js$/.test(f)))
    expect(read(file), file).not.toMatch(/(fetch|import|importScripts)\(\s*["'`]https?:/);
  expect(existsSync(new URL('index.html', dist))).toBe(true);
  expect(read('index.html')).toContain('src="/RubiksCubeGuide/');
});
