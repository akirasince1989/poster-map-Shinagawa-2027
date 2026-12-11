import { copyFile, cp, mkdir, rm } from 'node:fs/promises';

const output = new URL('./dist/', import.meta.url);
const library = new URL('./node_modules/leaflet/', import.meta.url);
const vendor = new URL('vendor/', output);

await rm(output, { recursive: true, force: true });
await cp(new URL('./site/', import.meta.url), output, { recursive: true });
await mkdir(vendor, { recursive: true });
for (const file of ['leaflet.css', 'leaflet.js', 'leaflet.js.map', 'images']) {
  await cp(new URL('dist/' + file, library), new URL(file, vendor), { recursive: true });
}
await copyFile(new URL('LICENSE', library), new URL('leaflet-LICENSE.txt', vendor));
