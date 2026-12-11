'use strict';

const BUDGET = 10;
const positions = { CB: 'Centre-back', ST: 'Striker' };
const players = [
  { id: 'ward', name: 'Ellis Ward', club: 'Northbank FC', price: 6, advertised: 'CB', best: 'CB', report: 'A natural centre-back. Reliable, but he takes a big slice of your budget.' },
  { id: 'finch', name: 'Theo Finch', club: 'Meadow Rovers', price: 3, advertised: 'CM', best: 'CB', report: 'Listed as a midfielder, but his best position is centre-back. A £3m solution for your defence.' },
  { id: 'costa', name: 'Rafael Costa', club: 'Port Union', price: 7, advertised: 'ST', best: 'ST', report: 'A natural striker. His best position is exactly as advertised.' },
  { id: 'reed', name: 'Milo Reed', club: 'Eastfield United', price: 4, advertised: 'ST', best: 'ST', report: 'A specialist striker. An affordable way to fill the forward position.' },
];
const $ = selector => document.querySelector(selector);
let state;
const getPlayer = id => players.find(player => player.id === id);
const spent = () => Object.values(state.squad).reduce((sum, id) => sum + getPlayer(id).price, 0);
const role = player => state.scouted === player.id ? player.best : player.advertised;
const say = text => { $('#message').textContent = text; };

function render() {
  $('#budget').textContent = `£${BUDGET - spent()}m`;
  $('#reports').textContent = state.scouted ? '0 left' : '1 left';
  $('#signings').textContent = `${Object.keys(state.squad).length} / 2`;
  $('#players').innerHTML = players.map((player, index) => {
    const scouted = state.scouted === player.id;
    const signed = Object.values(state.squad).includes(player.id);
    const position = role(player);
    const fits = Object.hasOwn(positions, position);
    const canAfford = player.price <= BUDGET - spent();
    const occupied = Boolean(state.squad[position]);
    const canSign = state.scouted && fits && canAfford && !occupied && !signed && !state.finished;
    let label = `Sign for £${player.price}m`;
    if (signed) label = '✓ Signed';
    else if (state.finished) label = 'Window closed';
    else if (!state.scouted) label = 'Scout one player first';
    else if (!fits) label = 'No required position';
    else if (!canAfford) label = 'Over remaining budget';
    else if (occupied) label = 'Position already filled';
    return `<article class="player ${scouted ? 'scouted' : ''}"><div class="card-top"><span class="badge">${player.advertised}</span><span>DOSSIER 0${index + 1}</span></div><h3>${player.name}</h3><p class="club">${player.club}</p><div class="details"><span>Advertised: <strong>${{ ...positions, CM: 'Midfielder' }[player.advertised]}</strong></span><strong class="price">£${player.price}m</strong></div><div class="report"><span class="eyebrow">${scouted ? '✓ SCOUT’S REPORT' : 'BEST POSITION · UNKNOWN'}</span><p>${scouted ? `Best position: ${positions[player.best]}. ${player.report}` : 'A closer look could change your plans.'}</p></div><div class="actions"><button data-action="scout" data-id="${player.id}" ${state.scouted || state.finished ? 'disabled' : ''}>${scouted ? '✓ Scouted' : 'Scout player'}</button><button class="sign" data-action="sign" data-id="${player.id}" ${canSign ? '' : 'disabled'}>${label}</button></div></article>`;
  }).join('');
  $('#squad').innerHTML = Object.entries(positions).map(([position, label]) => {
    const player = getPlayer(state.squad[position]);
    $(`#pitch-${position.toLowerCase()}`).classList.toggle('filled', Boolean(player));
    return `<div class="slot"><span class="badge">${position}</span><div><strong>${player ? player.name : label}</strong><small>${player ? `£${player.price}m` : 'Position to fill'}</small></div>${player && !state.finished ? `<button class="remove" data-position="${position}" aria-label="Remove ${player.name}">×</button>` : ''}</div>`;
  }).join('');
  $('#submit').disabled = !state.scouted || state.finished;
}

$('#players').addEventListener('click', event => {
  const button = event.target.closest('button[data-action]');
  if (!button || state.finished) return;
  const player = getPlayer(button.dataset.id);
  if (button.dataset.action === 'scout') {
    if (state.scouted) return;
    state.scouted = player.id;
    render();
    say(`${player.name}: best position ${positions[player.best]}. ${player.report} Your report is used. Sign two players now.`);
    const report = $(`button[data-id="${player.id}"]`).closest('article').querySelector('.report');
    report.tabIndex = -1;
    report.focus({ preventScroll: true });
    return;
  }
  const position = role(player);
  if (!state.scouted || !Object.hasOwn(positions, position) || state.squad[position] || Object.values(state.squad).includes(player.id) || spent() + player.price > BUDGET) return;
  state.squad[position] = player.id;
  render();
  say(`${player.name} signed at ${position}. £${BUDGET - spent()}m remaining.`);
  $('#submit').focus({ preventScroll: true });
});

$('#squad').addEventListener('click', event => {
  const button = event.target.closest('button[data-position]');
  if (!button || state.finished) return;
  const player = getPlayer(state.squad[button.dataset.position]);
  delete state.squad[button.dataset.position];
  render();
  say(`${player.name} removed. £${player.price}m refunded.`);
  $('#submit').focus({ preventScroll: true });
});

$('#submit').addEventListener('click', () => {
  if (!state.scouted || state.finished) return;
  state.finished = true;
  const missing = Object.keys(positions).filter(position => !state.squad[position]);
  const won = missing.length === 0 && spent() <= BUDGET;
  render();
  const result = $('#result');
  result.hidden = false;
  result.className = `result ${won ? 'win' : 'loss'}`;
  result.innerHTML = `<p class="eyebrow">THE BOARD’S VERDICT</p><h2 id="result-heading">${won ? 'You won the window!' : 'Window lost.'}</h2><p>${won ? 'You filled centre-back and striker with two different players within budget.' : `You still need: ${missing.map(position => positions[position]).join(', ')}.`}</p><p><strong>£${spent()}m spent of £${BUDGET}m. £${BUDGET - spent()}m remaining.</strong></p><p>${won ? Object.entries(state.squad).map(([position, id]) => `${positions[position]}: ${getPlayer(id).name}`).join(' · ') : 'Restart and try a different pair. A cheap player may have a hidden best position.'}</p>`;
  say(won ? 'You won! Both required positions filled within budget.' : 'You lost. Both required positions must be filled.');
  result.focus();
});

function restart() {
  state = { scouted: null, squad: {}, finished: false };
  $('#result').hidden = true;
  $('#result').innerHTML = '';
  render();
  say('Start by choosing one player to scout.');
}
$('#restart').addEventListener('click', () => {
  restart();
  const title = $('h1');
  title.tabIndex = -1;
  title.focus();
});
restart();
