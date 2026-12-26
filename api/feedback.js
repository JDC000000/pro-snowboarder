// "Tell us" and what broke: POST one note. The rules are in server/notes.js; each is a line in the log and an entry in feedback/notes.json, in the same private Vercel Blob store as the leaderboard.
import { get, put, BlobPreconditionFailedError } from '@vercel/blob';
import { makeNotes } from '../server/notes.js';

const FILE = 'feedback/notes.json', store = {
  async read() { const r = await get(FILE, { access: 'private', useCache: false }); return !r || r.statusCode !== 200 ? { file: null, tag: null } : { file: JSON.parse(await new Response(r.stream).text()), tag: r.blob.etag }; },
  async write(file, tag) {
    try { await put(FILE, JSON.stringify(file), { access: 'private', contentType: 'application/json', addRandomSuffix: false, cacheControlMaxAge: 60, ...(tag ? { ifMatch: tag, allowOverwrite: true } : { allowOverwrite: false }) }); return true; }
    catch (e) { if (e instanceof BlobPreconditionFailedError || (!tag && /already exists/i.test(e.message))) return false; throw e; }
  },
};
const notes = makeNotes(store), say = (status, body) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } });
const who = (req) => (req.headers.get('x-vercel-forwarded-for') || req.headers.get('x-real-ip') || req.headers.get('x-forwarded-for') || '').split(',')[0].trim(); // used only to count, never kept

export async function POST(req) {
  try {
    const from = req.headers.get('origin'), host = req.headers.get('host'); if (!from || new URL(from).host !== host) return say(400, { error: 'only from the game' });
    const text = await req.text(); if (text.length > 4000) return say(400, { error: 'too long' }); let b; try { b = JSON.parse(text); } catch { return say(400, { error: 'not a note' }); } return say(...await notes.post(b, who(req)));
  } catch (e) { console.error('feedback', e?.name, e?.message); return say(503, { error: 'try later' }); }
}
