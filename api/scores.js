// The shared leaderboard: GET ?m=seymour, or ?m=daily&day=2026-12-25, or ?c=WASHED-20261226 for everybody's week and ?c=SENDIT-20261226 for a private one, or ?who=1 for who rides in this browser, and POST a score. The rules are in server/table.js; this keeps the boards in one private Vercel Blob store.
import { get, put, BlobPreconditionFailedError } from '@vercel/blob';
import { makeTable, makeDoor, WAS } from '../server/table.js';

const path = (id) => (id.startsWith('week/') ? `${id}.json` : `boards/${id}.json`);
const store = {
  async read(id) { const r = await get(path(id), { access: 'private', useCache: false }); if (!r || r.statusCode !== 200) { const old = WAS[id] && await get(path(WAS[id]), { access: 'private', useCache: false }); return { file: old?.statusCode === 200 ? JSON.parse(await new Response(old.stream).text()) : null, tag: null }; } return { file: JSON.parse(await new Response(r.stream).text()), tag: r.blob.etag }; },
  async write(id, file, tag) {
    try { await put(path(id), JSON.stringify(file), { access: 'private', contentType: 'application/json', addRandomSuffix: false, cacheControlMaxAge: 60, ...(tag ? { ifMatch: tag, allowOverwrite: true } : { allowOverwrite: false }) }); return true; }
    catch (e) { if (e instanceof BlobPreconditionFailedError || (!tag && /already exists/i.test(e.message))) return false; throw e; }
  },
};
const door = makeDoor(makeTable(store));
export async function GET(req) { return door.GET(req); }
export async function POST(req) { return door.POST(req); }
