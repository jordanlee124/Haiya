import { Battle } from './battle/Battle.js';
import { UPGRADES, REALMS, RESEARCH, SPIRIT_MAX } from './data.js';
import { SPIRITS } from './battle/Spirit.js';

// Turns a save into text that survives being pasted through chat or mail, and back.
// Looks like HAIYA1.<squeezed data>.<checksum>
const PREFIX = 'HAIYA1';
const SHAPE = /HAIYA1\.([A-Za-z0-9+/]+)\.([0-9a-f]{8})/;

export class BadCode extends Error {}

const pipe = async (bytes, through) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(through)).arrayBuffer());

function checksum(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(16).padStart(8, '0');
}

export async function encodeSave(data) {
  const bytes = await pipe(new TextEncoder().encode(JSON.stringify(data)), new CompressionStream('deflate-raw'));
  const body = btoa(Array.from(bytes, b => String.fromCharCode(b)).join('')).replace(/=+$/, '');
  return `${PREFIX}.${body}.${checksum(body)}`;
}

// Throws BadCode, with a message for the player, if the text is not a whole save.
export async function decodeSave(text) {
  const [, body, sum] = text.replace(/\s+/g, '').match(SHAPE) ?? [];
  if (!body) throw new BadCode(text.includes(PREFIX) ? 'Part of this code is missing. Copy all of it and paste again.' : 'This is not a Haiya save code.');
  if (checksum(body) !== sum) throw new BadCode('This code was changed or cut on the way. Copy it again.');
  let data;
  try {
    const bytes = Uint8Array.from(atob(body), c => c.charCodeAt(0));
    data = JSON.parse(new TextDecoder().decode(await pipe(bytes, new DecompressionStream('deflate-raw'))));
  } catch { throw new BadCode('This code could not be read.'); }
  return tidy(data);
}

const count = n => (Number.isFinite(n) && n > 0 ? n : 0);

// Whole levels of things that exist, each no higher than its limit.
const levels = (given, known, max) => Object.fromEntries(Object.keys(known)
  .map(id => [id, Math.min(Math.floor(count(given?.[id])), max ?? known[id].max ?? Infinity)]).filter(([, level]) => level));

function tidyResearch({ levels: given, studies, news, carryOn }) {
  const list = x => (Array.isArray(x) ? x : []);
  return {
    levels: levels(given, RESEARCH),
    studies: list(studies).filter(s => s && Object.hasOwn(RESEARCH, s.id) && (s.waiting === true || [s.paid, s.from, s.until].every(Number.isFinite))),
    news: list(news).filter(id => Object.hasOwn(RESEARCH, id)),
    carryOn: carryOn !== false,
  };
}

// A code can come from anyone, so check what the game relies on. Keys this file does not
// know are passed on untouched for the features that own them.
function tidy(data) {
  if (!data?.shrine || typeof data.shrine !== 'object') throw new BadCode('This code holds no progress.');
  const { shrine } = data;
  for (const key of ['jade', 'bestWave', 'bestRate', 'runs']) shrine[key] = count(shrine[key]);
  if (shrine.bests) shrine.bests = levels(shrine.bests, REALMS);
  if (!Object.hasOwn(REALMS, data.realm ?? '')) delete data.realm;
  shrine.levels = levels(shrine.levels, UPGRADES);
  if (data.spirits) data.spirits = { levels: levels(data.spirits.levels, SPIRITS, SPIRIT_MAX) };
  if (data.research) data.research = tidyResearch(data.research);
  if (data.guide && !Array.isArray(data.guide.open)) delete data.guide;
  if (!Number.isFinite(data.at)) delete data.at;
  if (data.battle && !playable(data.battle)) data.battle = null;
  return data;
}

function playable(battle) {
  try {
    if (!Object.hasOwn(REALMS, battle.realm ?? 'vale') || !Object.hasOwn(REALMS, battle.waves.realm ?? 'vale')) return false;
    const trial = Battle.fromJSON(structuredClone(battle));
    if (!trial.ring.isValid || (trial.draft && !trial.draft.isValid)) return false;
    trial.draft = null;
    trial.step();
    return Number.isFinite(trial.pagoda.hp) && Number.isFinite(trial.pagoda.ki);
  } catch { return false; }
}
