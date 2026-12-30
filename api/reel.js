// The contest's rides, locked, for the day's highlights reel. Read only. See server/reel.js.
import { readFile } from '../server/blob.js'; import { makeReel } from '../server/reel.js';
export const GET = makeReel(readFile);
