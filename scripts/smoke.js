'use strict';

/**
 * Test de bout en bout du nouveau modèle : un super animateur, trois tables
 * avec leur animateur, neuf joueurs répartis automatiquement, rôles tirés au
 * sort, votes individuels, arbitrage du DG en cas d'égalité, scores masqués
 * jusqu'au dévoilement final, puis archivage et export.
 *
 *   npm run smoke
 */

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

const PORT = 4137 + Math.floor(Math.random() * 200);
const DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'sg-smoke-'));

process.env.PORT = String(PORT);
process.env.DATA_DIR = DATA_DIR;
process.env.HOST = '127.0.0.1';

const { server } = require('../server/index.js');
const { io } = require('socket.io-client');

const BASE = `http://127.0.0.1:${PORT}`;
const steps = [];

function step(label) {
  steps.push(label);
  console.log(`  ✓ ${label}`);
}

async function rest(pathname, options) {
  const res = await fetch(`${BASE}${pathname}`, options);
  const text = await res.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch (err) {
    data = { raw: text };
  }
  if (!res.ok) throw new Error(`${pathname} → ${res.status} ${text}`);
  return data;
}

function post(pathname, body) {
  return rest(pathname, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body || {}),
  });
}

function connect() {
  return new Promise((resolve, reject) => {
    const socket = io(BASE, { transports: ['websocket'], reconnection: false });
    socket.on('connect', () => resolve(socket));
    socket.on('connect_error', reject);
  });
}

function call(socket, event, payload) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`timeout on ${event}`)), 8000);
    socket.emit(event, payload || {}, (res) => {
      clearTimeout(timer);
      if (res && res.ok) resolve(res);
      else reject(new Error(`${event} → ${JSON.stringify(res)}`));
    });
  });
}

function expectFail(socket, event, payload) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`timeout on ${event}`)), 8000);
    socket.emit(event, payload || {}, (res) => {
      clearTimeout(timer);
      if (res && res.ok) reject(new Error(`${event} aurait dû échouer`));
      else resolve(res);
    });
  });
}

/** Attend un état satisfaisant le prédicat (les états arrivent par socket). */
function waitForState(tracker, predicate, label, timeoutMs = 9000) {
  if (tracker.state && predicate(tracker.state)) return Promise.resolve(tracker.state);
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      tracker.waiters.delete(waiter);
      reject(new Error(`timeout waiting for ${label}`));
    }, timeoutMs);
    function waiter(state) {
      if (!predicate(state)) return;
      clearTimeout(timer);
      tracker.waiters.delete(waiter);
      resolve(state);
    }
    tracker.waiters.add(waiter);
  });
}

function track(socket) {
  const tracker = { state: null, waiters: new Set() };
  socket.on('state', (state) => {
    tracker.state = state;
    for (const waiter of Array.from(tracker.waiters)) waiter(state);
  });
  return tracker;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function checkParisCentralControls() {
  const session = await post('/api/sessions', {
    name: 'Smoke Paris',
    edition: 'paris',
    teamCount: 3,
    teamSize: 3,
  });
  const host = await connect();
  const hostTracker = track(host);
  const joined = await call(host, 'super:join', {
    sessionId: session.sessionId,
    superKey: session.superKey,
  });
  hostTracker.state = joined.state;
  const [first, second] = joined.state.events;
  const [tableA, tableB, tableC] = session.teams;
  const players = [];

  async function addPlayer(name, teamId) {
    const creds = await post(`/api/sessions/${session.code}/players`, { name, teamId });
    const socket = await connect();
    const tracker = track(socket);
    players.push({ socket, tracker });
    tracker.state = (await call(socket, 'player:join', creds)).state;
    return { socket, tracker };
  }

  const a1 = await addPlayer('Ada', tableA.id);
  const a2 = await addPlayer('Ben', tableA.id);
  await addPlayer('Cam', tableA.id);
  const b1 = await addPlayer('Dee', tableB.id);
  const start = (eventId) => call(host, 'round:bulk', { action: 'start', eventId });
  assert.ok(players.every(({ tracker }) => !tracker.state.me.role));
  assert.strictEqual((await expectFail(a1.socket, 'super:assignRoles')).error, 'forbidden');
  assert.strictEqual(
    (await expectFail(host, 'round:bulk', { action: 'start', eventId: first.id })).error,
    'roles_pending'
  );
  assert.strictEqual((await call(host, 'super:assignRoles')).applied, 2);
  const assigned = await Promise.all(players.map(({ tracker }) =>
    waitForState(tracker, (s) => Boolean(s.me.role), 'rôle distribué depuis la direction')
  ));
  assert.strictEqual(assigned.filter((s) => s.team.id === tableA.id && s.isDg).length, 1);
  assert.strictEqual(assigned.find((s) => s.team.id === tableB.id).isDg, true);
  assert.strictEqual((await call(host, 'super:assignRoles')).applied, 0);

  assert.strictEqual((await start(first.id)).applied, 2);
  const firstRound = (await waitForState(a1.tracker, (s) => s.round?.eventId === first.id, 'première carte')).round;
  await call(a1.socket, 'player:vote', { choice: 'A' });
  await call(a2.socket, 'player:vote', { choice: 'B' });
  await call(host, 'round:pause', { teamId: tableB.id });
  assert.strictEqual((await call(host, 'round:bulk', { action: 'close' })).applied, 2);
  await Promise.all(players.map(({ tracker }) => waitForState(
    tracker,
    (s) => s.round?.status === (s.team.id === tableA.id ? 'arbitration' : 'closed'),
    'clôture centrale reçue sur le poste joueur'
  )));
  for (const { socket } of players) {
    assert.strictEqual((await expectFail(socket, 'player:vote', { choice: 'C' })).error, 'round_closed');
  }
  assert.strictEqual(
    (await expectFail(host, 'round:bulk', { action: 'start', eventId: second.id })).error,
    'central_round_pending'
  );
  const dg = players.find(({ tracker }) => tracker.state.team.id === tableA.id && tracker.state.isDg);
  await call(dg.socket, 'player:arbitrate', { choice: 'A' });
  await call(host, 'round:finish', { teamId: tableB.id });
  const late = await addPlayer('Eli', tableC.id);
  assert.strictEqual(late.tracker.state.isDg, true);
  assert.strictEqual(hostTracker.state.nextCentralEventId, second.id);
  assert.strictEqual(
    (await expectFail(host, 'round:bulk', { action: 'start', eventId: second.id })).error,
    'central_decisions_pending'
  );
  assert.strictEqual((await call(host, 'round:bulk', { action: 'finish' })).applied, 1);
  assert.strictEqual((await start(second.id)).applied, 3);
  await Promise.all(players.map(({ tracker }) => waitForState(
    tracker,
    (s) => s.round?.status === 'open' && s.round.eventId === second.id,
    'carte suivante lancée depuis la direction'
  )));
  assert.strictEqual((await expectFail(b1.socket, 'player:vote', {
    choice: 'A',
    eventId: firstRound.eventId,
    startedAt: firstRound.startedAt,
  })).error, 'round_closed');

  await call(host, 'round:bulk', { action: 'close' });
  assert.strictEqual((await call(host, 'round:bulk', { action: 'finish' })).applied, 3);
  host.close();
  players.forEach(({ socket }) => socket.close());
  step('Paris : rôles distribués par la direction, votes clos partout et carte suivante synchronisée');
}

async function main() {
  await checkParisCentralControls();
  /* --------------------------------------------------------------- session */
  const created = await post('/api/sessions', {
    name: 'Smoke test',
    facilitator: 'QA',
    lang: 'fr',
    teamCount: 3,
    teamSize: 3,
  });
  assert.ok(created.code && created.code.length === 6, 'code de session sur 6 caractères');
  assert.ok(created.superKey, 'clé super animateur générée');
  assert.strictEqual(created.teams.length, 3, '3 tables créées d’avance');
  assert.strictEqual(new Set(created.teams.map((t) => t.adminCode)).size, 3, 'codes de table distincts');
  step(`session créée (${created.code}) avec 3 tables et leurs codes animateur`);

  const recoveredDirection = await post('/api/super-admin', { code: created.code });
  assert.strictEqual(recoveredDirection.sessionId, created.sessionId, 'la reprise retrouve la même session');
  assert.strictEqual(recoveredDirection.superKey, created.superKey, 'la reprise restitue le même accès direction');
  const activeGames = await rest('/api/sessions');
  assert.ok(
    activeGames.sessions.some((session) => session.sessionId === created.sessionId),
    'la partie active est proposée à tous les appareils'
  );
  step('direction de jeu récupérable depuis la liste des parties actives');

  /* --------------------------------------------------------------- joueurs */
  const names = ['Ana', 'Bob', 'Cleo', 'Dan', 'Eve', 'Finn', 'Gaia', 'Hugo', 'Iris'];
  const players = [];
  for (const name of names) {
    players.push(await post(`/api/sessions/${created.code}/players`, { name }));
  }
  const perTeam = {};
  for (const p of players) perTeam[p.teamId] = (perTeam[p.teamId] || 0) + 1;
  assert.deepStrictEqual(Object.values(perTeam).sort(), [3, 3, 3], 'répartition équilibrée 3/3/3');
  step('9 joueurs répartis automatiquement, 3 par table');

  await assert.rejects(
    () => post(`/api/sessions/${created.code}/players`, { name: 'ana' }),
    /name_taken|400/,
    'nom en doublon refusé'
  );
  step('doublon de nom de joueur refusé');

  /* ------------------------------------------------------------- QR de table */
  const qrSession = await post('/api/sessions', {
    name: 'Smoke QR',
    facilitator: 'QA',
    lang: 'fr',
    teamCount: 3,
    teamSize: 2,
  });
  const wanted = qrSession.teams[2];
  const targetedLink = await fetch(
    `${BASE}/join/${qrSession.code}?t=${encodeURIComponent(wanted.id)}`,
    { redirect: 'manual' }
  );
  assert.strictEqual(targetedLink.status, 302, 'le lien joueur redirige vers le formulaire');
  assert.strictEqual(
    targetedLink.headers.get('location'),
    `/?code=${qrSession.code}&t=${encodeURIComponent(wanted.id)}`,
    'la redirection conserve la table ciblée'
  );
  const scanned = await post(`/api/sessions/${qrSession.code}/players`, {
    name: 'Zoe',
    teamId: wanted.id,
  });
  assert.strictEqual(scanned.teamId, wanted.id, 'le QR d’une table y assoit le joueur');
  await assert.rejects(
    () =>
      post(`/api/sessions/${qrSession.code}/players`, {
        name: 'Yann',
        teamId: 'tm_inconnue',
      }),
    /team_not_found|400/,
    'une table ciblée inconnue est refusée au lieu de répartir ailleurs'
  );
  const lookup = await rest(`/api/sessions/${qrSession.code}`);
  assert.ok(
    (lookup.tables || []).some((x) => x.id === wanted.id && x.name === wanted.name),
    'l’accueil peut nommer la table scannée'
  );
  assert.ok(
    lookup.tables.every((x) => !x.hosted),
    'aucune table n’est signalée animée avant qu’un animateur ne l’ouvre'
  );
  step('QR de table : le joueur est assis à la table scannée');

  /* ------------------------ arrivée tardive : rôle libre puis Participant */
  const lateSession = await post('/api/sessions', {
    name: 'Smoke late join',
    facilitator: 'QA',
    lang: 'fr',
    teamCount: 1,
    teamSize: 10,
  });
  const lateTeam = lateSession.teams[0];
  for (const name of ['Lou', 'Max']) {
    await post(`/api/sessions/${lateSession.code}/players`, { name, teamId: lateTeam.id });
  }
  const lateAdmin = await post('/api/team-admin', { code: lateTeam.adminCode });
  const lateSocket = await connect();
  const lateTracker = track(lateSocket);
  const lateJoined = await call(lateSocket, 'teamAdmin:join', {
    sessionId: lateAdmin.sessionId,
    teamId: lateAdmin.teamId,
    adminToken: lateAdmin.adminToken,
  });
  lateTracker.state = lateJoined.state;
  await call(lateSocket, 'team:assignRoles', {});
  for (const name of ['Noa', 'Oli', 'Paz', 'Rui']) {
    await post(`/api/sessions/${lateSession.code}/players`, { name, teamId: lateTeam.id });
  }
  await post(`/api/sessions/${lateSession.code}/players`, { name: 'Sam', teamId: lateTeam.id });
  const lateState = await waitForState(
    lateTracker,
    (s) => s.team.players.length === 7,
    'sept joueurs tardifs visibles'
  );
  const specialistRoles = lateState.team.players.slice(0, 6).map((player) => player.roleId);
  assert.strictEqual(new Set(specialistRoles).size, 6, 'chaque rôle spécialiste reste unique');
  assert.strictEqual(
    lateState.team.players[6].roleId,
    'role-participant',
    'Participant utilisé quand tous les rôles sont pris'
  );
  step('arrivée tardive : rôle libre aléatoire, puis rôle Participant en dernier recours');

  /* ------------------------------------ console de table par code de session */
  const claims = [];
  for (let i = 0; i < 3; i += 1) {
    claims.push(
      await post('/api/team-admin', {
        code: qrSession.code,
        facilitatorName: `Animateur ${i + 1}`,
      })
    );
  }
  assert.strictEqual(
    new Set(claims.map((c) => c.teamId)).size,
    3,
    'trois animateurs, les trois tables de la session'
  );
  assert.ok(claims[0].adminToken && claims[0].adminCode, 'jeton et code de table renvoyés');
  const again = await post('/api/team-admin', { code: claims[0].adminCode });
  assert.strictEqual(again.teamId, claims[0].teamId, 'un code de table mène toujours à sa table');
  step('code de session côté animateur : une table libre de la session');

  /* Le nombre de tables est arrêté à la création : le quatrième animateur ne
     doit pas en faire naître une quatrième. */
  await assert.rejects(
    () => post('/api/team-admin', { code: qrSession.code }),
    /tables_all_hosted|400/,
    'aucune table créée à la demande'
  );
  assert.strictEqual(
    (await rest(`/api/sessions/${qrSession.code}`)).teamCount,
    3,
    'la session garde ses trois tables'
  );
  step('toutes les tables animées : la porte refuse au lieu d’en créer une');

  /* Les tables vivent sur le serveur, pas dans un navigateur : la porte les
     liste toutes et rouvre celle qu'on désigne, même déjà animée. C'est le
     chemin d'un animateur passé du téléphone à l'ordinateur. */
  const sheet = await rest(`/api/sessions/${qrSession.code}`);
  assert.ok(
    sheet.tables.length === 3 && sheet.tables.every((x) => x.hosted),
    'les tables ouvertes sont signalées animées'
  );
  assert.deepStrictEqual(
    sheet.tables.map((x) => x.facilitatorName),
    ['Animateur 1', 'Animateur 2', 'Animateur 3'],
    'la liste publique affiche le nom de chaque animateur'
  );
  assert.deepStrictEqual(
    sheet.tables.map((x) => x.adminCode),
    claims.map((x) => x.adminCode),
    'la liste des tables affiche leur code de reprise'
  );
  const elsewhere = await post('/api/team-admin', {
    code: qrSession.code,
    teamId: claims[0].teamId,
  });
  assert.strictEqual(elsewhere.teamId, claims[0].teamId, 'la table désignée est bien celle ouverte');
  assert.strictEqual(
    elsewhere.adminToken,
    claims[0].adminToken,
    'les deux appareils tiennent la même console de table'
  );
  await assert.rejects(
    () => post('/api/team-admin', { code: qrSession.code, teamId: 'tm_inconnue' }),
    /team_not_found|400/,
    'table inconnue refusée'
  );
  step('une table se rouvre depuis un autre appareil, sans son code');

  /* Les places annoncées (tables × joueurs) sont une capacité réelle. */
  const full = await post('/api/sessions', {
    name: 'Smoke places',
    facilitator: 'QA',
    lang: 'fr',
    teamCount: 2,
    teamSize: 2,
  });
  for (const name of ['Alix', 'Bo', 'Cam', 'Dia']) {
    await post(`/api/sessions/${full.code}/players`, { name });
  }
  const seated = await rest(`/api/sessions/${full.code}`);
  assert.strictEqual(seated.playerCount, 4, '2 tables × 2 joueurs : quatre places');
  await assert.rejects(
    () => post(`/api/sessions/${full.code}/players`, { name: 'Eli' }),
    /session_full|400/,
    'cinquième joueur refusé'
  );
  await assert.rejects(
    () => post(`/api/sessions/${full.code}/players`, { name: 'Fay', teamId: full.teams[0].id }),
    /session_full|400/,
    'table pleine demandée par QR : refus aussi'
  );
  step('places par table respectées : session complète au-delà');

  /* Nom des tables : celui de la session, suivi du numéro. */
  assert.strictEqual(full.teams[0].name, 'Table 1', 'la table porte uniquement son numéro');
  assert.strictEqual(full.teams[1].name, 'Table 2', 'et son numéro d’ordre');
  step('tables nommées uniquement par leur numéro');

  /* Une table ouverte par son propre code compte comme animée : l'animateur
     suivant, arrivé avec le code de session, doit recevoir l'autre table. */
  const picked = await post('/api/sessions', {
    name: 'Smoke attribution',
    facilitator: 'QA',
    lang: 'fr',
    teamCount: 2,
    teamSize: 6,
  });
  const byCode = await post('/api/team-admin', { code: picked.teams[1].adminCode });
  assert.strictEqual(byCode.teamId, picked.teams[1].id, 'le code d’une table mène à cette table');
  const next = await post('/api/team-admin', { code: picked.code });
  assert.strictEqual(next.teamId, picked.teams[0].id, 'la table déjà animée n’est pas réattribuée');
  step('table ouverte par son code : elle n’est plus proposée à un autre animateur');

  /* ------------------------------------------------------- super animateur */
  const superSocket = await connect();
  const superTracker = track(superSocket);
  const superJoined = await call(superSocket, 'super:join', {
    sessionId: created.sessionId,
    superKey: created.superKey,
  });
  superTracker.state = superJoined.state;
  assert.strictEqual(superJoined.state.role, 'super');
  assert.strictEqual(superJoined.state.events.length, 8, '8 événements par défaut (4 + 4)');
  assert.strictEqual(superJoined.state.teams.length, 3);
  const act2Revelations = superJoined.state.events
    .filter((event) => event.act === 2)
    .map((event) => event.options.map((option) => option.reveal.fr));
  assert.deepStrictEqual(act2Revelations, [
    ['Rapide, mais dette cachée', 'Amélioration partielle', 'Effort élevé, base saine'],
    ['Effet pansement', 'Contrôle mais incomplet', 'Sécurisation durable'],
    ['Solution technique limitée', 'Compromis efficace', 'Transformation en profondeur'],
    ['Conformité fragile', 'Trajectoire solide', 'Avantage compétitif'],
  ]);
  step('super animateur connecté, deck par défaut chargé (8 événements)');

  await expectFail(superSocket, 'super:join', { sessionId: created.sessionId, superKey: 'nope' });
  step('clé super animateur invalide rejetée');

  const teamsById = {};
  for (const team of superJoined.state.teams) teamsById[team.id] = team;
  for (const team of superJoined.state.teams) {
    assert.ok(team.rolesAssigned, `rôles distribués pour ${team.name}`);
    const dgs = team.players.filter((p) => p.role && p.role.dg);
    assert.strictEqual(dgs.length, 1, `exactement un DG dans ${team.name}`);
    const distinct = new Set(team.players.map((p) => p.roleId));
    assert.strictEqual(distinct.size, team.players.length, `rôles distincts dans ${team.name}`);
  }
  step('rôles tirés au sort : un seul DG par table, aucun doublon');

  /* --------------------------------------------------- animateurs de table */
  const teamIds = superJoined.state.teams.map((t) => t.id);
  const admins = {};
  for (const entry of created.teams) {
    const resolved = await post('/api/team-admin', { code: entry.adminCode });
    assert.strictEqual(resolved.teamId, entry.id, 'le code de table pointe la bonne table');
    const socket = await connect();
    const tracker = track(socket);
    const joined = await call(socket, 'teamAdmin:join', {
      sessionId: resolved.sessionId,
      teamId: resolved.teamId,
      adminToken: resolved.adminToken,
    });
    tracker.state = joined.state;
    assert.strictEqual(joined.state.role, 'teamAdmin');
    admins[entry.id] = { socket, tracker };
  }
  step('3 animateurs de table connectés avec leur code');

  await assert.rejects(() => post('/api/team-admin', { code: 'ZZZZZZ' }), /team_not_found|400/);
  step('code de table inconnu rejeté');

  /* ------------------------------------------------------------- joueurs UI */
  const playerConns = {};
  for (const p of players) {
    const socket = await connect();
    const tracker = track(socket);
    const joined = await call(socket, 'player:join', {
      sessionId: p.sessionId,
      playerId: p.playerId,
      playerToken: p.playerToken,
    });
    tracker.state = joined.state;
    playerConns[p.playerId] = { socket, tracker, info: p };
  }
  step('9 joueurs connectés en temps réel');

  const firstPlayer = playerConns[players[0].playerId];
  assert.strictEqual(firstPlayer.tracker.state.scoresVisible, false, 'scores masqués côté joueur');
  assert.strictEqual(firstPlayer.tracker.state.team.total, undefined, 'aucun total exposé au joueur');
  assert.ok(firstPlayer.tracker.state.me.role, 'le joueur connaît son rôle');
  assert.ok(firstPlayer.tracker.state.narrative.punch.fr, 'récit d’ouverture transmis');
  step('côté joueur : rôle et récit reçus, scores masqués');

  const teamA = teamIds[0];
  const teamB = teamIds[1];
  const playersOf = (teamId) => players.filter((p) => p.teamId === teamId);

  /* ---------------------------------------- table A : majorité simple (B/B/A) */
  const evt1 = superJoined.state.events[0];
  await call(admins[teamA].socket, 'round:start', { eventId: evt1.id, durationSec: 120 });
  await waitForState(admins[teamA].tracker, (s) => s.round && s.round.status === 'open', 'A ouvert');
  step('table A : événement 1 lancé par son animateur');

  const stateB0 = admins[teamB].tracker.state;
  assert.strictEqual(stateB0.round, null, 'la table B n’est pas affectée');
  step('les autres tables avancent à leur rythme (aucune manche ouverte)');

  const aPlayers = playersOf(teamA);
  await call(playerConns[aPlayers[0].playerId].socket, 'player:vote', { choice: 'B' });
  const midVote = await waitForState(
    playerConns[aPlayers[1].playerId].tracker,
    (s) => s.round && s.round.votedCount === 1,
    'un vote enregistré'
  );
  assert.strictEqual(midVote.round.tally, null, 'le décompte reste caché pendant le vote');
  assert.strictEqual(midVote.round.myVote, null, 'le vote des autres reste privé');
  step('vote en cours : décompte et votes des coéquipiers invisibles');

  await call(playerConns[aPlayers[1].playerId].socket, 'player:vote', { choice: 'B' });
  await call(playerConns[aPlayers[2].playerId].socket, 'player:vote', { choice: 'A' });
  const closedA = await waitForState(
    admins[teamA].tracker,
    (s) => s.round && s.round.status === 'closed',
    'A clos'
  );
  assert.strictEqual(closedA.round.decision, 'B', 'majorité B/B/A → B');
  assert.strictEqual(closedA.round.decidedBy, 'majority');
  assert.deepStrictEqual(closedA.round.tally, { A: 1, B: 2, C: 0 });
  step('table A : clôture automatique au dernier vote, majorité B appliquée');

  const playerAfter = playerConns[aPlayers[0].playerId].tracker.state;
  assert.strictEqual(playerAfter.round.score, null, 'aucun point montré au joueur');
  step('décision annoncée aux joueurs, points toujours masqués');

  await call(admins[teamA].socket, 'round:finish', {});
  await waitForState(admins[teamA].tracker, (s) => !s.round, 'plateau A libéré');
  step('table A : carte rangée, plateau prêt');

  /* ------------------------------- table B : égalité 1/1/1 puis arbitrage DG */
  await call(admins[teamB].socket, 'round:start', { eventId: evt1.id, durationSec: 120 });
  const bPlayers = playersOf(teamB);
  await call(playerConns[bPlayers[0].playerId].socket, 'player:vote', { choice: 'A' });
  await call(playerConns[bPlayers[1].playerId].socket, 'player:vote', { choice: 'B' });
  await call(playerConns[bPlayers[2].playerId].socket, 'player:vote', { choice: 'C' });

  const tied = await waitForState(
    admins[teamB].tracker,
    (s) => s.round && s.round.status === 'arbitration',
    'B en arbitrage'
  );
  assert.deepStrictEqual(tied.round.tied, ['A', 'B', 'C'], 'trois options à égalité');
  assert.ok(tied.round.dgPlayerId, 'le DG est identifié');
  step('table B : égalité 1/1/1 → passage en arbitrage');

  const dgId = tied.round.dgPlayerId;
  const notDg = bPlayers.find((p) => p.playerId !== dgId);
  await expectFail(playerConns[notDg.playerId].socket, 'player:arbitrate', { choice: 'C' });
  step('un joueur non-DG ne peut pas trancher');

  await expectFail(playerConns[dgId].socket, 'player:arbitrate', { choice: 'Z' });
  step('arbitrage hors options à égalité refusé');

  await call(playerConns[dgId].socket, 'player:arbitrate', { choice: 'C' });
  const arbitrated = await waitForState(
    admins[teamB].tracker,
    (s) => s.round && s.round.status === 'closed',
    'B tranché'
  );
  assert.strictEqual(arbitrated.round.decision, 'C');
  assert.strictEqual(arbitrated.round.decidedBy, 'dg');
  step('le DG tranche : décision C au nom de l’équipe');

  await call(admins[teamB].socket, 'round:finish', {});

  /* ------------------------------------------- table C : chrono et prolongation */
  const teamC = teamIds[2];
  await call(admins[teamC].socket, 'round:start', { eventId: evt1.id, durationSec: 5 });
  const openC = await waitForState(
    admins[teamC].tracker,
    (s) => s.round && s.round.status === 'open',
    'C ouvert'
  );
  const firstDeadline = openC.round.endsAt;
  await call(admins[teamC].socket, 'round:addTime', { seconds: 60 });
  const extended = await waitForState(
    admins[teamC].tracker,
    (s) => s.round && s.round.endsAt > firstDeadline,
    'C prolongé'
  );
  assert.ok(extended.round.endsAt - firstDeadline >= 55000, 'une minute ajoutée');
  step('table C : animateur prolonge le vote de 60 s');

  await call(admins[teamC].socket, 'round:close', {});
  const emptyC = await waitForState(
    admins[teamC].tracker,
    (s) => s.round && s.round.status === 'closed',
    'C clos sans vote'
  );
  assert.strictEqual(emptyC.round.decision, null, 'aucun vote → aucune décision');
  assert.strictEqual(emptyC.round.decidedBy, 'none');
  step('table C : clôture sans vote, aucune décision et aucun point');

  await call(admins[teamC].socket, 'round:cancel', {});
  await waitForState(admins[teamC].tracker, (s) => !s.round && s.history.length === 0, 'C annulé');
  step('table C : événement annulé, hors historique');

  /* ------------------------------ chrono qui expire tout seul (table C, 5 s) */
  await call(admins[teamC].socket, 'round:start', { eventId: evt1.id, durationSec: 5 });
  const cPlayers = playersOf(teamC);
  await call(playerConns[cPlayers[0].playerId].socket, 'player:vote', { choice: 'C' });
  const timedOut = await waitForState(
    admins[teamC].tracker,
    (s) => s.round && s.round.status === 'closed',
    'C expiré',
    12000
  );
  assert.strictEqual(timedOut.round.closeReason, 'timeout');
  assert.strictEqual(timedOut.round.decision, 'C', 'le seul vote exprimé fait la décision');
  step('chrono écoulé → clôture automatique, vote unique retenu');
  await call(admins[teamC].socket, 'round:finish', {});

  /* ----------------------------------------- barèmes acte 1 et acte 2 (super) */
  const superState = superTracker.state;
  const byName = {};
  for (const t of superState.teams) byName[t.id] = t;
  assert.strictEqual(byName[teamA].act1, 2, 'acte 1, choix B = +2');
  assert.strictEqual(byName[teamB].act1, 4, 'acte 1, choix C = +4');
  assert.strictEqual(byName[teamC].act1, 4, 'acte 1, choix C = +4');
  step('barème unique appliqué à l’acte 1 (A 0 · B +2 · C +4)');

  const act2 = superState.events.find((e) => e.act === 2);
  await call(admins[teamA].socket, 'round:start', { eventId: act2.id, durationSec: 120 });
  for (const p of aPlayers) {
    await call(playerConns[p.playerId].socket, 'player:vote', { choice: 'C' });
  }
  await waitForState(admins[teamA].tracker, (s) => s.round && s.round.status === 'closed', 'A acte 2');
  await call(admins[teamA].socket, 'round:finish', {});
  await waitForState(superTracker, (s) => s.teams.find((t) => t.id === teamA).act2 === 4, 'A acte 2 à 4');
  assert.strictEqual(superTracker.state.teams.find((t) => t.id === teamA).total, 6, 'A total 2 + 4');
  step('barème acte 2 appliqué (C = +4, total 6)');

  /* ------------------------------------------------- classement par événement */
  const rankings = superTracker.state.rankings;
  const evt1Ranking = rankings.find((r) => r.eventId === evt1.id);
  assert.strictEqual(evt1Ranking.rows.length, 3, 'les trois tables ont joué l’événement 1');
  assert.strictEqual(evt1Ranking.rows[0].total, 4, 'l’événement 1 est gagné avec le choix C (+4)');
  assert.strictEqual(evt1Ranking.rows[0].rank, 1);
  assert.strictEqual(evt1Ranking.rows[2].teamId, teamA, 'table A dernière sur l’événement 1 (+2)');
  step('classement par événement calculé et conservé en interne');

  /* ------------------------------------- les scores restent invisibles aux tables */
  const playerMid = playerConns[aPlayers[0].playerId].tracker.state;
  assert.strictEqual(playerMid.scoresVisible, false);
  assert.deepStrictEqual(playerMid.leaderboard, [], 'aucun classement côté joueur');
  assert.deepStrictEqual(playerMid.rankings, [], 'aucun classement par événement côté joueur');
  assert.strictEqual(playerMid.history[0].total, undefined, 'aucun point dans l’historique du joueur');
  const adminMid = admins[teamA].tracker.state;
  assert.strictEqual(adminMid.scoresVisible, false, 'l’animateur de table ne voit pas les points');
  step('scores invisibles pour les joueurs et les animateurs de table');

  /* --------------------------- bilan automatique à la dernière carte d'un acte */
  const remainingAct1 = superTracker.state.events.filter(
    (event) => event.act === 1 && event.id !== evt1.id
  );
  for (const event of remainingAct1) {
    await call(admins[teamA].socket, 'round:start', { eventId: event.id, durationSec: 120 });
    await call(admins[teamA].socket, 'round:close', {});
    await call(admins[teamA].socket, 'round:finish', {});
  }
  const actRecap = await waitForState(
    playerConns[aPlayers[0].playerId].tracker,
    (s) => s.actResults && s.actResults.some((result) => result.act === 1),
    'bilan acte 1 visible'
  );
  const act1Recap = actRecap.actResults.find((result) => result.act === 1);
  assert.strictEqual(act1Recap.score, 2, 'le bilan expose le total de l’acte terminé');
  assert.strictEqual(act1Recap.rounds.length, 4, 'le bilan détaille chaque round de l’acte');
  assert.strictEqual(act1Recap.profile.id, 'firefighter', 'le bilan expose le profil final');
  assert.deepStrictEqual(
    act1Recap.levels.map((level) => level.range),
    ['0–4', '5–8', '9–12', '13+'],
    'le bilan expose toute l’échelle permettant de situer le profil'
  );
  assert.strictEqual(actRecap.scoresVisible, false, 'le classement global reste scellé');
  assert.strictEqual(actRecap.actResults.some((result) => result.act === 2), false);
  assert.strictEqual(
    admins[teamA].tracker.state.actResults[0].score,
    2,
    'le même bilan est visible par l’animateur de table'
  );
  step('dernière carte rangée : décisions, score et profil de l’acte dévoilés à la table');

  /* Le dernier bilan ajoute une synthèse des deux actes, sans ouvrir le classement. */
  const remainingAct2 = superTracker.state.events.filter(
    (event) => event.act === 2 && event.id !== act2.id
  );
  for (const event of remainingAct2) {
    await call(admins[teamA].socket, 'round:start', { eventId: event.id, durationSec: 120 });
    await call(admins[teamA].socket, 'round:close', {});
    await call(admins[teamA].socket, 'round:finish', {});
  }
  const completedRecap = await waitForState(
    playerConns[aPlayers[0].playerId].tracker,
    (s) => s.actResults && s.actResults.length === 2 && Number.isFinite(s.team.wins),
    'vue d’ensemble finale visible'
  );
  assert.strictEqual(completedRecap.actResults.length, 2, 'les deux actes alimentent la synthèse');
  assert.strictEqual(completedRecap.team.wins >= 0, true, 'les victoires sont disponibles sans rang');
  assert.deepStrictEqual(completedRecap.leaderboard, [], 'le classement reste scellé');
  assert.strictEqual(
    admins[teamA].tracker.state.actResults.length,
    2,
    'la même synthèse est disponible pour l’animateur de table'
  );
  step('fin de l’acte 2 : vue d’ensemble avant les bilans des deux actes, sans rang');

  /* --------------------------------------------------------- ajustement manuel */
  await call(superSocket, 'super:adjustScore', { teamId: teamB, delta: 5, reason: 'Fair play' });
  await waitForState(superTracker, (s) => s.teams.find((t) => t.id === teamB).adjust === 5, 'ajout +5');
  step('ajustement manuel +5 pris en compte');

  await call(superSocket, 'super:adjustScore', { teamId: teamB, delta: -2, reason: 'Hors délai' });
  await waitForState(superTracker, (s) => s.teams.find((t) => t.id === teamB).adjust === 3, 'retrait −2');
  step('retrait de points (−2) pris en compte');

  /* ------------------------------------------ correction d'une décision (super) */
  await call(superSocket, 'super:setDecision', { teamId: teamC, eventId: evt1.id, choice: 'B' });
  await waitForState(superTracker, (s) => s.teams.find((t) => t.id === teamC).total === 2, 'C corrigé');
  step('correction de décision par le super animateur, scores recalculés');

  /* ----------------------- scores permanents côté direction, jamais de classement côté joueur */
  const directionState = superTracker.state;
  assert.strictEqual(directionState.scoresVisible, true, 'la direction voit toujours les scores');
  assert.ok(directionState.leaderboard.length === 3, 'la direction voit le classement général');
  const finalByName = {};
  for (const row of directionState.leaderboard) finalByName[row.name] = row;
  assert.strictEqual(finalByName[byName[teamA].name].total, 6, 'table A : 2 (acte 1) + 4 (acte 2)');
  assert.strictEqual(finalByName[byName[teamB].name].total, 7, 'table B : 4 (acte 1) + 3 (ajustements)');
  assert.strictEqual(finalByName[byName[teamC].name].total, 2, 'table C : 2 après correction');
  assert.strictEqual(directionState.leaderboard[0].name, byName[teamB].name, 'table B première (7 pts)');
  const playerPrivate = playerConns[aPlayers[0].playerId].tracker.state;
  assert.strictEqual(playerPrivate.scoresVisible, false, 'le joueur ne reçoit aucun dévoilement global');
  assert.deepStrictEqual(playerPrivate.leaderboard, [], 'aucun classement général côté joueur');
  step('scores toujours visibles pour la direction, sans dévoilement global aux joueurs');

  /* --------------------------------------- aucune statistique individuelle nulle part */
  const playerFinal = playerConns[aPlayers[0].playerId].tracker.state;
  const serialized = JSON.stringify(playerFinal.team.players);
  assert.ok(!/"total"|"score"|"rank"|"points"/.test(serialized), 'aucun score individuel exposé');
  step('aucune statistique individuelle dans l’état des joueurs');

  /* ------------------------------------------------------------------ archive */
  const archivedPlayerRemoved = new Promise((resolve) =>
    playerConns[aPlayers[0].playerId].socket.once('session:deleted', resolve)
  );
  const archivedTableRemoved = new Promise((resolve) =>
    admins[teamA].socket.once('session:deleted', resolve)
  );
  const ended = await call(superSocket, 'super:endSession', {});
  assert.ok(ended.recordId, 'enregistrement créé');
  const playerAfterEnd = await waitForState(
    playerConns[aPlayers[0].playerId].tracker,
    (s) => s.session.status === 'finished',
    'session terminée côté joueur'
  );
  assert.strictEqual(playerAfterEnd.scoresVisible, false, 'archiver ne révèle pas de classement');
  await Promise.all([archivedPlayerRemoved, archivedTableRemoved]);
  const archivedSessionGone = await fetch(`${BASE}/api/sessions/${created.code}`);
  assert.strictEqual(archivedSessionGone.status, 404, 'la session live disparaît après archivage');
  const archivedTableGone = await fetch(`${BASE}/api/team-admin`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code: created.teams[0].adminCode }),
  });
  assert.strictEqual(archivedTableGone.status, 400, 'les codes de table archivés sont supprimés');
  step('session terminée et archivée');

  const list = await rest('/api/records');
  const entry = list.records.find((r) => r.id === ended.recordId);
  assert.ok(entry, 'archive listée');
  assert.strictEqual(entry.playerCount, 9, '9 joueurs archivés');
  assert.strictEqual(entry.winner.name, byName[teamB].name, 'vainqueur archivé');
  step(`historique : vainqueur ${entry.winner.name} (${entry.winner.total} pts)`);

  const detail = await rest(`/api/records/${ended.recordId}`);
  assert.strictEqual(detail.record.teams.length, 3, 'composition des trois tables archivée');
  assert.ok(detail.record.teams[0].roster[0].role, 'rôles archivés dans la composition');
  assert.ok(detail.record.events.length >= 1, 'classements par événement archivés');
  assert.ok(detail.record.events[0].results[0].tally, 'décompte des votes archivé');
  step('détail de l’archive complet (rosters, rôles, votes, classements)');

  const csv = await fetch(`${BASE}/api/records/${ended.recordId}/csv`);
  const csvText = await csv.text();
  assert.ok(csvText.includes('CLASSEMENT FINAL'), 'CSV : classement final');
  assert.ok(csvText.includes('COMPOSITION DES ÉQUIPES'), 'CSV : composition des équipes');
  assert.ok(csvText.includes('CLASSEMENT PAR ÉVÉNEMENT'), 'CSV : classement par événement');
  step('export CSV généré (classement, rosters, événements)');

  /* ------------------------------------------------- suppression d'une session */
  const doomed = await post('/api/sessions', {
    name: 'Smoke suppression',
    facilitator: 'QA',
    lang: 'fr',
    teamCount: 2,
    teamSize: 6,
  });
  const doomedTable = doomed.teams[0];
  const hostSocket = await connect();
  const hosted = await post('/api/team-admin', { code: doomedTable.adminCode });
  await call(hostSocket, 'teamAdmin:join', {
    sessionId: hosted.sessionId,
    teamId: hosted.teamId,
    adminToken: hosted.adminToken,
  });
  const kicked = new Promise((resolve) => hostSocket.once('session:deleted', resolve));

  const badKey = await fetch(`${BASE}/api/sessions/${doomed.sessionId}`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ superKey: 'pas-la-bonne' }),
  });
  assert.strictEqual(badKey.status, 400, 'suppression refusée sans la clé de direction');
  assert.ok((await rest(`/api/sessions/${doomed.code}`)).ok, 'la session a survécu à la tentative');
  step('suppression refusée sans la clé de direction');

  await rest(`/api/sessions/${doomed.sessionId}`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ superKey: doomed.superKey }),
  });
  await kicked;
  step('console de table prévenue de la suppression');

  const goneSession = await fetch(`${BASE}/api/sessions/${doomed.code}`);
  assert.strictEqual(goneSession.status, 404, 'la session supprimée est introuvable');
  const orphanCode = await fetch(`${BASE}/api/team-admin`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code: doomedTable.adminCode }),
  });
  assert.strictEqual(orphanCode.status, 400, 'le code de sa table n’ouvre plus rien');
  hostSocket.close();
  step('session supprimée : tables, codes et postes effacés');

  /* --------------------------------- archive supprimée = session terminée effacée */
  const archived = await post('/api/sessions', {
    name: 'Smoke archive',
    facilitator: 'QA',
    lang: 'fr',
    teamCount: 1,
    teamSize: 6,
  });
  const archiveSocket = await connect();
  await call(archiveSocket, 'super:join', {
    sessionId: archived.sessionId,
    superKey: archived.superKey,
  });
  const archivedLiveRemoved = new Promise((resolve) =>
    archiveSocket.once('session:deleted', resolve)
  );
  const archiveEnd = await call(archiveSocket, 'super:endSession', {});
  await archivedLiveRemoved;
  archiveSocket.close();
  await rest(`/api/records/${archiveEnd.recordId}`, { method: 'DELETE' });
  const afterPurge = await fetch(`${BASE}/api/sessions/${archived.code}`);
  assert.strictEqual(afterPurge.status, 404, 'la session terminée part avec son archive');
  step('archive supprimée après nettoyage de sa session live');

  /* ------------------------------------------------------------------- fin */
  superSocket.close();
  for (const key of Object.keys(admins)) admins[key].socket.close();
  for (const key of Object.keys(playerConns)) playerConns[key].socket.close();
  await sleep(100);
}

main()
  .then(() => {
    console.log(`\n${steps.length} vérifications passées.\n`);
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 500).unref();
  })
  .catch((err) => {
    console.error('\n✗ échec :', err.message);
    console.error(err.stack);
    server.close(() => process.exit(1));
    setTimeout(() => process.exit(1), 500).unref();
  });
