// Small things the page says while somebody plays: a ticket for the ride that starts now, how much was ridden, and the e-mail address a rider leaves for the owner. The rules are in server/fair.js and server/count.js.
import { readFile, writeFile } from '../server/blob.js'; import { makeFair } from '../server/fair.js'; import { makeCount } from '../server/count.js'; import { makePlay } from '../server/play.js';
const store = { read: readFile, write: writeFile }, play = makePlay(makeFair(store, null), makeCount(store));
export async function POST(req) { return play(req); }
