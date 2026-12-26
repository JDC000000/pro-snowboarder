// The shared leaderboard: GET ?m=seymour, or ?m=daily&day=2026-12-25, or ?c=SENDIT-20261226 for a group's week, and POST a score. The rules are in server/table.js; this keeps the boards in one private Vercel Blob store.
import { get, put, BlobPreconditionFailedError } from '@vercel/blob';
import { makeTable, WAS } from '../server/table.js';

const path = (id) => (id.startsWith('week/') ? `${id}.json` : `boards/${id}.json`);
const store = {
  async read(id) { const r = await get(path(id), { access: 'private', useCache: false }); if (!r || r.statusCode !== 200) { const old = WAS[id] && await get(path(WAS[id]), { access: 'private', useCache: false }); return { file: old?.statusCode === 200 ? JSON.parse(await new Response(old.stream).text()) : null, tag: null }; } return { file: JSON.parse(await new Response(r.stream).text()), tag: r.blob.etag }; },
  async write(id, file, tag) {
    try { await put(path(id), JSON.stringify(file), { access: 'private', contentType: 'application/json', addRandomSuffix: false, cacheControlMaxAge: 60, ...(tag ? { ifMatch: tag, allowOverwrite: true } : { allowOverwrite: false }) }); return true; }
    catch (e) { if (e instanceof BlobPreconditionFailedError || (!tag && /already exists/i.test(e.message))) return false; throw e; }
  },
};
const table = makeTable(store), say = ([status, body, keep]) => Response.json(body, { status, headers: { 'cache-control': keep ? `public, max-age=0, s-maxage=${keep}, stale-while-revalidate=${keep < 10 ? 5 : 60}` : 'no-store' } });
const who = (req) => (req.headers.get('x-vercel-forwarded-for') || req.headers.get('x-real-ip') || req.headers.get('x-forwarded-for') || '').split(',')[0].trim(); // set by Vercel, not by the sender; used only to count, never kept
const down = (e) => { console.error('scores', e?.name, e?.message); return Response.json({ error: 'try later' }, { status: 503, headers: { 'cache-control': 'no-store' } }); };

export async function GET(req) { try { const q = new URL(req.url).searchParams; if ([...q.keys()].some((k, i, all) => (k !== 'm' && k !== 'day' && k !== 'c') || all.indexOf(k) !== i)) return say([400, { error: 'no such board' }, 3600]); if (q.has('c')) return say(q.size === 1 ? await table.week(q.get('c'), who(req)) : [400, { error: 'no such group' }, 3600]); return say(await table.get(q.get('m'), q.get('day') || '', who(req))); } catch (e) { return down(e); } }
export async function POST(req) {
  try {
    const from = req.headers.get('origin'), host = req.headers.get('host'); if (!from || new URL(from).host !== host) return say([400, { error: 'only from the game' }, 0]); // keeps other pages out; it does not stop someone determined
    const text = await req.text(); if (text.length > 600) return say([400, { error: 'too long' }, 0]); let b; try { b = JSON.parse(text); } catch { return say([400, { error: 'not a score' }, 0]); } return say(await table.post(b, who(req)));
  } catch (e) { return down(e); }
}
