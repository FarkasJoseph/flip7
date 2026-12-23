import { FLIP7, isFlip7, isOver, points, standings, total } from './score.js';

const KEY = 'flip7';
const MODS = [2, 4, 6, 8, 10, 'x2'];
const LANES = ['#c62430', '#2563b8', '#e08a00', '#7b3fa8', '#1f8a5b', '#c8366f', '#1c7ea6', '#6d7f12'];

const $ = (id) => document.getElementById(id);
const app = $('app');
const sheet = $('sheet');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt()};`);
const newId = () => Math.random().toString(36).slice(2, 9);

// ---------- State ----------

// rounds: finished rounds, each { playerId: entry }. now: entries for the round in play.
const blank = { players: [], target: 200, started: false, rounds: [], now: {}, dealer: null, continuedAt: null };

function load() {
  try {
    return { ...blank, ...JSON.parse(localStorage.getItem(KEY)) };
  } catch {
    return { ...blank };
  }
}

let game = load();
let editing = false; // the players screen is open over a game in progress
let open = null; // what the sheet shows: { kind: 'scores' } or { kind: 'entry', id, round, draft, typing }

const player = (id) => game.players.find((p) => p.id === id);
const nextUp = () => game.players.find((p) => !game.now[p.id]);
const after = (id) => game.players[(game.players.findIndex((p) => p.id === id) + 1) % game.players.length]?.id;
const roundOf = (i) => (i === game.rounds.length ? game.now : game.rounds[i]);

// ---------- Screens ----------

const card = (label, cls = '', attrs = '') => `<span class="card c${label} ${cls}" ${attrs}>${label}</span>`;

function playersScreen() {
  return `
    <section class="setup">
      ${editing ? '' : `<div class="fan" aria-hidden="true">${[3, 8, 5, 12, 10, 6, 11].map((n) => card(n)).join('')}</div>`}
      <h1>${editing ? 'Players' : 'Flip 7 scorekeeper'}</h1>
      <div class="panel">
        <p>${editing ? 'New players start on 0.' : 'Add everyone in seat order. The first player deals first.'}</p>
        <ul class="names">
          ${game.players.map((p, i) => `
            <li>
              <input id="name-${p.id}" data-name="${p.id}" value="${esc(p.name)}" maxlength="16" aria-label="Player ${i + 1} name" autocomplete="off">
              <button id="rm-${p.id}" class="quiet" data-act="remove" data-id="${p.id}" aria-label="Remove ${esc(p.name)}">Remove</button>
            </li>`).join('')}
        </ul>
        <form data-form="add" class="add">
          <input id="add-name" maxlength="16" placeholder="Player name" aria-label="New player name" autocomplete="off" autocapitalize="words" enterkeyhint="done">
          <button>Add</button>
        </form>
        <label class="target">Play to <input id="target" type="number" inputmode="numeric" min="1" max="9999" value="${game.target}"> points</label>
      </div>
      ${editing
        ? `<button id="back" class="main" data-act="back">Back to the game</button>
           <button id="new" class="plain" data-act="new">Start a new game</button>`
        : `<button id="start" class="main" data-act="start" ${game.players.length < 2 ? 'disabled' : ''}>
             ${game.players.length < 2 ? 'Add at least 2 players' : 'Start game'}
           </button>`}
    </section>`;
}

function roundNote(e) {
  if (!e) return '';
  if (e.bust) return '<b class="chip bust">Bust</b>';
  return `<b class="chip">${isFlip7(e) ? 'Flip 7! ' : ''}+${points(e)}</b>`;
}

function boardScreen() {
  const next = nextUp();
  const n = game.rounds.length + 1;
  const best = standings(game)[0].total;
  const scale = Math.max(game.target, ...game.players.map((p) => total(game, p.id) + points(game.now[p.id])));
  const pct = (x) => (100 * x) / scale;
  return `
    <section class="board">
      <header>
        <h1>Round ${n}</h1>
        <nav>
          <button id="open-scores" data-act="scores">Scores</button>
          <button id="open-players" data-act="players">Players</button>
        </nav>
      </header>
      <div class="panel lanes">
        ${game.players.map((p, i) => {
          const t = total(game, p.id);
          const e = game.now[p.id];
          return `
            <button id="lane-${p.id}" class="lane" data-act="entry" data-id="${p.id}" data-round="${game.rounds.length}" style="--c:${LANES[i % LANES.length]}">
              <span class="who">${esc(p.name)}</span>
              ${p.id === game.dealer ? '<span class="tag">Dealer</span>' : ''}
              ${t > 0 && t === best ? '<span class="tag lead">Leading</span>' : ''}
              <span class="end">${roundNote(e)}<span class="total">${t}</span></span>
              <span class="track">
                <i class="bar" data-bar="${p.id}" style="width:${pct(t)}%"></i><i class="bar soon" style="width:${pct(points(e))}%"></i>
                <i class="finish" style="left:${pct(game.target)}%"></i>
              </span>
            </button>`;
        }).join('')}
      </div>
      <footer>
        ${next
          ? `<button id="go" class="main" data-act="entry" data-id="${next.id}" data-round="${game.rounds.length}">Score ${esc(next.name)}</button>`
          : `<button id="go" class="main" data-act="finish">Finish round ${n}</button>`}
      </footer>
    </section>`;
}

function overScreen() {
  const rows = standings(game);
  const winners = rows.filter((r) => r.rank === 1);
  const tie = winners.length > 1;
  return `
    <section class="over">
      <div class="rays" aria-hidden="true"></div>
      <div class="trophy">
        <span>${tie ? 'It’s a tie' : 'Winner'}</span>
        <h1>${winners.map((w) => esc(w.name)).join(' & ')}</h1>
        <strong>${winners[0].total}</strong>
        <span>points in ${game.rounds.length} ${game.rounds.length === 1 ? 'round' : 'rounds'}</span>
      </div>
      <ol class="panel ranks">
        ${rows.map((r) => `<li><span>${r.rank}</span><span class="who">${esc(r.name)}</span><b>${r.total}</b></li>`).join('')}
      </ol>
      ${tie ? '<button id="tiebreak" class="main" data-act="continue">Play a tiebreaker round</button>' : ''}
      <button id="again" class="${tie ? 'plain' : 'main'}" data-act="again">New game, same players</button>
      <div class="pair">
        <button id="open-scores" class="plain" data-act="scores">Fix scores</button>
        <button id="open-players" class="plain" data-act="players">Players & target</button>
      </div>
    </section>`;
}

// ---------- Sheets ----------

function scoresSheet() {
  const cols = game.players;
  const label = (e) => (!e ? '–' : e.bust ? 'Bust' : points(e));
  return `
    <header><h2>Scores</h2><button id="close" class="quiet" data-act="close">Close</button></header>
    ${game.rounds.length ? `
      <p>Tap a score to fix it.</p>
      <div class="scroll"><table>
        <thead><tr><th>Round</th>${cols.map((p) => `<th>${esc(p.name)}</th>`).join('')}</tr></thead>
        <tbody>${game.rounds.map((round, i) => `
          <tr><th>${i + 1}</th>${cols.map((p) => `
            <td><button id="fix-${i}-${p.id}" class="${isFlip7(round[p.id]) ? 'f7' : ''}" data-act="entry" data-id="${p.id}" data-round="${i}"
              aria-label="${esc(p.name)}, round ${i + 1}: ${label(round[p.id])}">${label(round[p.id])}</button></td>`).join('')}
          </tr>`).join('')}</tbody>
        <tfoot><tr><th>Total</th>${cols.map((p) => `<td>${total(game, p.id)}</td>`).join('')}</tr></tfoot>
      </table></div>`
      : '<p>Finished rounds show up here, and you can fix any score in them.</p>'}`;
}

function sum(d) {
  const nums = d.nums.join(' + ') || '0';
  const x2 = d.mods.includes('x2');
  const plus = d.mods.filter((m) => m !== 'x2').map((m) => ` + ${m}`).join('');
  return `${x2 && d.nums.length > 1 ? `(${nums})` : nums}${x2 ? ' × 2' : ''}${plus}${isFlip7(d) ? ' + 15' : ''}`;
}

function entrySheet() {
  const { id, round, draft: d, typing } = open;
  const full = d.nums.length === FLIP7;
  const name = esc(player(id).name);
  const saved = roundOf(round)[id];
  const pick = (kind, v, on, off) =>
    `<button id="${kind}-${v}" class="card c${v} ${on ? 'on' : ''}" data-act="${kind}" data-v="${v}" aria-pressed="${on}" ${off ? 'disabled' : ''}>${kind === 'mod' && v !== 'x2' ? '+' : ''}${v}</button>`;
  return `
    <header>
      <div><h2>${name}</h2><span>Round ${round + 1}</span></div>
      <output>${points(d)}</output>
      <button id="close" class="quiet" data-act="close">Close</button>
    </header>
    ${typing ? `
      <label class="typed">Points this round
        <input id="typed" type="number" inputmode="numeric" min="0" max="999" enterkeyhint="done" value="${d.typed ?? ''}">
      </label>` : `
      <p class="sum">${d.nums.length || d.mods.length ? sum(d) : 'Tap the cards in front of them'}</p>
      <div class="grid">
        ${Array.from({ length: 13 }, (_, n) => pick('num', n, d.nums.includes(n), full && !d.nums.includes(n))).join('')}
        <div class="pips ${full ? 'won' : ''}">
          <b>${full ? 'Flip 7! +15' : `${d.nums.length} of 7`}</b>
          <span>${'<i class="full"></i>'.repeat(d.nums.length)}${'<i></i>'.repeat(FLIP7 - d.nums.length)}</span>
        </div>
      </div>
      <div class="grid mods">${MODS.map((m) => pick('mod', m, d.mods.includes(m))).join('')}</div>`}
    <div class="links">
      <button id="mode" class="quiet" data-act="mode">${typing ? 'Tap cards instead' : 'Type the score instead'}</button>
      ${saved && round === game.rounds.length ? '<button id="clear" class="quiet" data-act="clear">Clear score</button>' : ''}
    </div>
    <div class="pair">
      <button id="bust" class="danger" data-act="bust">Bust</button>
      <button id="save" class="main" data-act="save">Save ${points(d)}</button>
    </div>`;
}

// ---------- Rendering ----------

function render() {
  localStorage.setItem(KEY, JSON.stringify(game));
  const focus = document.activeElement?.id;
  const widths = Object.fromEntries([...document.querySelectorAll('[data-bar]')].map((b) => [b.dataset.bar, b.style.width]));

  app.innerHTML = !game.started || editing ? playersScreen() : isOver(game) ? overScreen() : boardScreen();
  sheet.innerHTML = !open ? '' : open.kind === 'scores' ? scoresSheet() : entrySheet();
  if (open && !sheet.open) sheet.showModal();
  if (!open && sheet.open) sheet.close();

  if (focus) $(focus)?.focus({ preventScroll: true });
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (const b of document.querySelectorAll('[data-bar]')) {
    const from = widths[b.dataset.bar];
    if (from && from !== b.style.width) b.animate([{ width: from }, { width: b.style.width }], { duration: 600, easing: 'ease-out' });
  }
}

// ---------- Actions ----------

function addPlayer() {
  const name = $('add-name').value.trim();
  if (name) game.players.push({ id: newId(), name });
  $('add-name').value = '';
}

function openEntry(id, round) {
  sheet.scrollTop = 0;
  const saved = roundOf(round)[id];
  open = {
    kind: 'entry', id, round,
    typing: saved?.typed != null,
    draft: saved ? { ...structuredClone(saved), bust: false } : { nums: [], mods: [], bust: false, typed: null },
  };
}

function saveEntry(entry) {
  const { id, round } = open;
  const isNew = !roundOf(round)[id];
  roundOf(round)[id] = entry;
  if (round < game.rounds.length) open = { kind: 'scores' };
  else if (isNew && nextUp()) openEntry(nextUp().id, round);
  else open = null;
}

function newGame(started) {
  game = { ...blank, players: game.players, target: game.target, started, rounds: [], now: {}, dealer: started ? game.dealer : null };
  editing = false;
}

const toggle = (list, v) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

const actions = {
  start() {
    addPlayer();
    game.started = true;
    game.dealer = game.players[0].id;
  },
  remove({ id }) {
    const p = player(id);
    if (game.started && !confirm(`Remove ${p.name} and their ${total(game, id)} points?`)) return;
    if (game.dealer === id) game.dealer = after(id);
    game.players = game.players.filter((x) => x.id !== id);
    if (!game.players.length) newGame(false);
  },
  players() { editing = true; },
  back() {
    addPlayer();
    editing = false;
  },
  new() {
    if (!isOver(game) && !confirm('End this game and clear its scores?')) return;
    newGame(false);
  },
  again() { newGame(true); },
  continue() { game.continuedAt = game.rounds.length; },
  finish() {
    game.rounds.push(game.now);
    game.now = {};
    game.dealer = after(game.dealer);
  },
  scores() { open = { kind: 'scores' }; },
  close() { open = open.kind === 'entry' && open.round < game.rounds.length ? { kind: 'scores' } : null; },
  entry({ id, round }) { openEntry(id, Number(round)); },
  num({ v }) { open.draft.nums = toggle(open.draft.nums, Number(v)); },
  mod({ v }) { open.draft.mods = toggle(open.draft.mods, v === 'x2' ? v : Number(v)); },
  mode() {
    open.typing = !open.typing;
    open.draft.typed = null;
  },
  clear() {
    delete game.now[open.id];
    open = null;
  },
  bust() { saveEntry({ nums: [], mods: [], bust: true, typed: null }); },
  save() {
    const { typed } = open.draft;
    saveEntry(typed == null ? open.draft : { nums: [], mods: [], bust: false, typed });
  },
};

// A double tap must not also press whatever button appears next in the same spot. Card taps are exempt.
let lastPress = -Infinity;
function isDoubleTap(act, time) {
  if (act === 'num' || act === 'mod') return false;
  const double = time - lastPress < 400;
  lastPress = time;
  return double;
}

document.addEventListener('click', (e) => {
  const fixed = open;
  if (e.target === sheet) {
    if (e.clientY >= sheet.getBoundingClientRect().top) return; // the sheet's own padding
    open = null;
  } else {
    const btn = e.target.closest('[data-act]');
    if (!btn || isDoubleTap(btn.dataset.act, e.timeStamp)) return;
    actions[btn.dataset.act](btn.dataset);
  }
  render();
  if (open?.typing) $('typed').focus();
  if (open?.kind === 'scores' && fixed?.kind === 'entry') {
    $(`fix-${fixed.round}-${fixed.id}`).scrollIntoView({ block: 'center', inline: 'center' });
  }
});

document.addEventListener('submit', (e) => {
  e.preventDefault();
  addPlayer();
  render();
  $('add-name').focus();
});

document.addEventListener('keydown', (e) => {
  if (e.target.id === 'typed' && e.key === 'Enter') $('save').click();
});

document.addEventListener('change', (e) => {
  if (e.target.id !== 'target') return;
  if (Number(e.target.value) > 0) game.target = Math.round(Number(e.target.value));
  e.target.value = game.target;
  localStorage.setItem(KEY, JSON.stringify(game));
});

document.addEventListener('input', (e) => {
  const { id, value, dataset } = e.target;
  if (dataset.name && value.trim()) player(dataset.name).name = value.trim();
  if (id === 'typed') {
    open.draft.typed = value === '' ? null : Math.min(999, Math.max(0, Math.round(Number(value))));
    sheet.querySelector('output').textContent = points(open.draft);
    $('save').textContent = `Save ${points(open.draft)}`;
  }
  localStorage.setItem(KEY, JSON.stringify(game));
});

// Android's back gesture closes the dialog itself, so catch up with it here.
sheet.addEventListener('close', () => {
  if (open) {
    open = null;
    render();
  }
});

// If the app is open twice (installed and in a tab), follow the copy that is being used.
addEventListener('storage', (e) => {
  if (e.key !== KEY) return;
  game = load();
  open = null;
  render();
});

// Keep the screen on while a game is showing.
const stayAwake = () => document.visibilityState === 'visible' && navigator.wakeLock?.request('screen').catch(() => {});
document.addEventListener('visibilitychange', stayAwake);
stayAwake();

navigator.serviceWorker?.register('sw.js');
navigator.storage?.persist?.();
render();
