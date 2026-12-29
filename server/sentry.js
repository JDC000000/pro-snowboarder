// What broke in somebody's game, passed on to Sentry from the server, so that the page itself loads nothing and talks to nobody else. What goes is the note as it is kept (server/notes.js): no name, no address, nothing about the person.
import { randomUUID } from 'node:crypto';
export const DSN = 'https://122f94a57db3a47afccbd5a3ba9eecb3@o4511723449483264.ingest.us.sentry.io/4512685904429056'; // the public address of the project: it can only be written to
export function parts(dsn) { const m = /^https:\/\/([0-9a-f]+)@([\w.-]+)\/(\d+)$/.exec(dsn || ''); return m && { key: m[1], url: `https://${m[2]}/api/${m[3]}/envelope/` }; }
export function eventOf(q, id = randomUUID().replace(/-/g, '')) { // the text of a crash is its first line and then its stack, in one line: "TypeError: x is null at f (file.js:1:2) at ..."
  const cut = q.text.search(/\s+at\s+(?:[^\s(]+\s+)*\(?[\w.-]+:\d+/), head = (cut > 0 ? q.text.slice(0, cut) : q.text).trim(), m = /^(?:Uncaught\s+)?([A-Z]\w*(?:Error|Exception)):\s*(.*)$/s.exec(head), frames = [...q.text.matchAll(/\bat\s+(?:(?:async\s+|new\s+)?([^\s(]+)\s+\()?([\w.-]+):(\d+):(\d+)\)?/g)].map(([, fn, file, line, col]) => ({ function: fn || '?', filename: file, lineno: +line, colno: +col, in_app: !/three/.test(file) })).reverse();
  return { event_id: id, timestamp: Date.parse(`${q.at}:00Z`) / 1000, platform: 'javascript', level: 'error', environment: 'production', ...(q.v && { release: `washed@${q.v.replace(/^Washed-/, '')}` }), exception: { values: [{ type: m?.[1] || 'Error', value: (m?.[2] || head).slice(0, 400), ...(frames.length && { stacktrace: { frames } }) }] }, tags: Object.fromEntries(['zone', 'doing', 'browser', 'screen', 'picture'].filter((k) => q[k]).map((k) => [k, q[k]])), extra: { fps: q.fps } };
}
// Never throws and never keeps a player waiting for long: when Sentry is away, the note is still in the log.
export async function tellSentry(q, { dsn = DSN, send = fetch, log = console.error } = {}) {
  const to = parts(dsn); if (!to || q.kind !== 'crash') return false;
  try { const e = eventOf(q), r = await send(to.url, { method: 'POST', headers: { 'content-type': 'application/x-sentry-envelope', 'x-sentry-auth': `Sentry sentry_version=7, sentry_client=washed/1.0, sentry_key=${to.key}` }, body: `${JSON.stringify({ event_id: e.event_id })}\n${JSON.stringify({ type: 'event' })}\n${JSON.stringify(e)}\n`, signal: AbortSignal.timeout(2500) }); if (!r.ok) log('sentry', r.status); return r.ok; } catch (e) { log('sentry', e?.name); return false; }
}
