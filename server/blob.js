// One small JSON file in the private Blob store, read and changed safely by many at once.
// A file over about a kilobyte comes back squeezed, and a squeezed answer carries a weak version stamp (W/"...") that a conditional write never accepts: the week's board stopped taking scores at its seventh rider.
// So: ask for it unsqueezed, take the W/ off, and after a refused write take the stamp from the store itself.
import { get, put, head, BlobPreconditionFailedError } from '@vercel/blob';

export const strong = (tag) => String(tag || '').replace(/^W\//, '') || null;
const refused = new Set();
export async function readFile(path) {
  const sure = refused.has(path) ? strong((await head(path).catch(() => null))?.etag) : null; // before the reading: an older stamp only costs one more try, a newer one could lose somebody's score
  const r = await get(path, { access: 'private', useCache: false, headers: { 'accept-encoding': 'identity' } });
  return !r || r.statusCode !== 200 ? { file: null, tag: null } : { file: JSON.parse(await new Response(r.stream).text()), tag: sure || strong(r.blob.etag) };
}
export async function writeFile(path, file, tag) { // true, or false when someone else was first
  try { await put(path, JSON.stringify(file), { access: 'private', contentType: 'application/json', addRandomSuffix: false, cacheControlMaxAge: 60, ...(tag ? { ifMatch: tag, allowOverwrite: true } : { allowOverwrite: false }) }); refused.delete(path); return true; }
  catch (e) { if (e instanceof BlobPreconditionFailedError || (!tag && /already exists/i.test(e.message))) { console.warn('refused', path, tag); refused.add(path); return false; } throw e; }
}
