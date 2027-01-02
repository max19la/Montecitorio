// =========================================================================
// MONTECITORIO - js/ui.js
// Rendering Interfaccia, Gestione del DOM, Modali, Temi e Selettori Custom
// =========================================================================

import {
  DISTINCT_PALETTE,
  getPartySVG,
  PRESET_POLITICIANS,
  STANCE_LABELS,
  DOSSIERS,
  BLOCS,
  INITIAL_PARTIES,
  HOT_LAWS,
  FOREIGN_POWERS,
  STATE_FORMS,
  PRES_CANDIDATES,
  MINISTRIES,
  POLITICIANS,
  INITIAL_GOVERNORS,
  FALLBACK_REGIONS,
  BILLS,
  EXEC_DECREES,
  LOGO_COLORS,
  LOGO_RINGS,
  LOGO_BANNERS,
  LOGO_SYMBOLS,
  renderCustomPartyLogoSVG,
  readablePartyColor,
  getAlignmentMeta,
  REPUBLIC_HISTORICAL_GOVERNMENTS,
  REPUBLIC_HISTORICAL_PRESIDENTS
} from './data.js';

import {
  game,
  charMode, setCharModeState,
  selectedStartPartyId, setSelectedStartPartyIdState,
  draftCabinet,
  draftSenateId,
  draftChamberId,
  draftGovParties,
  draftPMName,
  draftCoalKey,
  fmtDate,
  getCoalName,
  hasUsedTurnAction,
  useTurnAction,
  adjAllySat,
  ensurePlayerInPoliticians,
  getPlayerMinistry,
  getPlayerGovernorship,
  getPersonCurrentOffice,
  enforceSingleOfficeRule,
  normalizeCareerTitle,
  getP,
  getPartyIdeoScore,
  getIdeoLabel,
  computePartyDrift,
  computeStructuralDeficit,
  getPairRel,
  adjPairRel,
  getBetrayal,
  recalcDynamicVetoes,
  getPoliticianById,
  getPlayerOfficesList,
  resignPlayerOffice,
  isVicePremier,
  buildOfficeLookupMap,
  cleanPolDisplayName,
  normPolName,
  getPoliticianAge,
  syncDerivedAgesInState,
  isPoliticianActive,
  isPlayerPolitician,
  getEffectivePoliticianPartyId,
  classifyInitialPoliticianSetupProfile,
  getPlayerPartyRoleLabel,
  getPartyCabinetMinisters,
  isPlayerCoalitionMajoritySecretary,
  getPoliticianCurrentCompass,
  getIndependentIdeologyMeta,
  getPresidentIdeologyMeta,
  isActingPresidentSupplente,
  isClosedRegionalParty,
  getGovernorVisualMeta,
  getCurrentGovernmentDisplayLabel,
  getCurrentGovernmentAlignment5,
  setDraftIsReshuffle,
  setPendingDecision,
  clearPendingDecision,
  markEventResolved,
  isEventResolved,
  hasPendingDecision,
  getPoliticianBiographyHistory,
  TIME_SPEED_INTERVALS_MS,
  buildReferendumShortMeta,
  formatReferendumRibbon,
  extractItalianSurname,
  toRomanNumeral,
  toRomanNumeralStrict,
  classifyGovernmentAlignment5,
  classifyPersonAlignment5,
  getPoliticianReputation,
  getReputationTier,
  getPoliticianPartyHistory
} from './state.js';

import {
  computeCompat,
  shiftBloc,
  recalcPolls,
  computeBlocMatch,
  getCoalLeaderParty,
  checkIdeologicalCoherenceAndConsequences,
  nextTurns,
  generateCencelliDraft,
  executeGovDecree,
  setDraftOfficeSlot,
  finalizeManualGovernment,
  openManualGovernmentFormationModal,
  renderManualGovModalContent,
  autoFormGovAI,
  changeForeignRel,
  openPersonalPartyFateModal,
  openSecretaryImpeachmentModal,
  openPartyCongressModal,
  openFailedCoupTrialModal,
  resolveActiveReferendumModal,
  openDirectPresidentialElectionModal,
  openQuirinaleBallotModal,
  openRegionalElectionModal,
  runRegionalElectionVote,
  regionalGovAction,
  proposeRegionalCandidateModal,
  openResignationModal,
  toggleVicePremierAction,
  triggerDramaticGovFallModal
} from './engine.js';

let activeSelectElement = null;
let activeOverlayTab = null;
let activeTimeStep = 1;
const ANSA_UI_STORAGE_KEY = 'montecitorio_ui_ansa_open';
const ALL_WINDOW_IDS = [
  'tPanoramica','tMin','tParl','tQuirinale','tMap','tLaws','tGov','tForeign','tStateForm','tCoup',
  'tPolls','tMyParty','tProg','tComm','tCongress','tTreasury','tCoal',
  'tFoundParty','tJoinParty',
  'tPersonalCard','tCareerHistory','tRelations','tActions'
];
const PARTY_ONLY_TABS = new Set(['tMyParty','tProg','tComm','tCongress']);
const IND_ONLY_TABS = new Set(['tFoundParty','tJoinParty']);
const GOV_ONLY_TABS = new Set(['tGov','tForeign','tStateForm']);

export function isPlayerInGovernmentScope(pObj = null, myMinObj = undefined) {
  if (game.isImprisoned || game.inExile || game.isRetired) return false;
  if (game.isDictatorship) return true;
  const isPresidential = (game.stateForm === 'presidenziale');
  if (game.president?.isPlayer) return isPresidential;
  const p = pObj || getP();
  const isInd = isPlayerIndLike(p);
  const myMin = myMinObj !== undefined ? myMinObj : getPlayerMinistry();
  const isPlayerPM = normPolName(game.currentPM) === normPolName(game.leader?.name) && Boolean((p && p.inGov) || game.isTechnicalGov);
  if (isPlayerPM) return true;
  if (myMin) return true;
  if (!isInd && p && p.inGov) return true;
  return false;
}
const _lastNumMap = new Map();
const _activeTweens = new Map();
let _rafId = 0;
let _kpiTracker = { turn: null, partyId: null, base: {}, delta: { poll: 0, prest: 0, funds: 0, ap: 0 } };
const MAP_CORNERS_STORAGE_KEY = 'montecitorio_ui_map_corners';
const CORNER_DOM_IDS = { tl: 'cornerPolls', bl: 'cornerCoals', tr: 'cornerIndicators', br: 'cornerInstitutions' };
const CORNER_BTN_IDS = { tl: 'btnToggleCornerTl', bl: 'btnToggleCornerBl', tr: 'btnToggleCornerTr', br: 'btnToggleCornerBr' };
let _mapCornersOpen = { tl: true, bl: true, tr: true, br: true };
let _pollHistoryRing = [];
let _countryIndPrev = { turn: null, base: {}, delta: {} };
let _lastMapCornersSig = '';
let _panoramicaChamber = 'camera';
let _lastPanoramicaSig = '';

export function resetKpiTracker() {
  _kpiTracker = { turn: null, partyId: null, base: {}, delta: { poll: 0, prest: 0, funds: 0, ap: 0 } };
  _pollHistoryRing = [];
  _countryIndPrev = { turn: null, base: {}, delta: {} };
  _lastMapCornersSig = '';
  _lastPanoramicaSig = '';
  _lastNumMap.clear();
}

export function setPanoramicaChamber(chamber) {
  // Il motore modella un'unica distribuzione parlamentare (Camera dei Deputati, 400 seggi).
  if (chamber !== 'camera') return;
  _panoramicaChamber = 'camera';
}

function syncPanoramicaPollsOverlay() {
  const scroller = document.getElementById('panPollsScroll');
  if (!scroller) return;
  const fadeEl = document.getElementById('panPollsFade');
  if (fadeEl) {
    const hasMoreBelow = (scroller.scrollHeight - scroller.clientHeight) > 4
      && (scroller.scrollTop + scroller.clientHeight) < (scroller.scrollHeight - 4);
    fadeEl.classList.toggle('is-visible', hasMoreBelow);
  }
  const pinnedEl = document.getElementById('panPollsPinned');
  if (!pinnedEl) return;
  const myRow = scroller.querySelector('[data-my-party="1"]');
  if (!myRow) {
    pinnedEl.style.display = 'none';
    return;
  }
  const sr = scroller.getBoundingClientRect();
  const rr = myRow.getBoundingClientRect();
  const isVisible = sr.height > 0 && rr.bottom > (sr.top + 4) && rr.top < (sr.bottom - 4);
  pinnedEl.style.display = isVisible ? 'none' : 'flex';
}

export function applyMapCornerOpenUI(key, isOpen) {
  if (!CORNER_DOM_IDS[key]) return;
  const open = Boolean(isOpen);
  _mapCornersOpen[key] = open;
  const box = document.getElementById(CORNER_DOM_IDS[key]);
  if (box) box.classList.toggle('minimized', !open);
  const btn = document.getElementById(CORNER_BTN_IDS[key]);
  if (btn) {
    btn.textContent = open ? '−' : '+';
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', open ? 'Minimizza riquadro' : 'Espandi riquadro');
  }
}

function ensureGameHoverTooltipBound() {
  if (typeof document === 'undefined' || document._gameHoverTipBound) return;
  document._gameHoverTipBound = true;
  const hideTip = () => {
    const tip = document.getElementById('gameHoverTooltip');
    if (tip) {
      tip.classList.remove('visible');
      tip.setAttribute('aria-hidden', 'true');
    }
  };
  const showTip = (ev) => {
    const tip = document.getElementById('gameHoverTooltip');
    if (!tip) return;
    const target = ev.target && ev.target.closest ? ev.target.closest('[data-gtip]') : null;
    if (!target) {
      hideTip();
      return;
    }
    const text = target.getAttribute('data-gtip');
    if (!text) {
      hideTip();
      return;
    }
    if (tip.textContent !== text) tip.textContent = text;
    tip.classList.add('visible');
    tip.setAttribute('aria-hidden', 'false');
    const vw = window.innerWidth || 1280;
    const vh = window.innerHeight || 720;
    const tw = Math.min(280, tip.offsetWidth || 220);
    const th = tip.offsetHeight || 34;
    let x = ev.clientX + 14;
    let y = ev.clientY - th - 10;
    if (x + tw > vw - 10) x = Math.max(10, ev.clientX - tw - 14);
    if (y < 10) y = Math.min(vh - th - 10, ev.clientY + 16);
    tip.style.left = `${Math.round(x)}px`;
    tip.style.top = `${Math.round(y)}px`;
  };
  document.addEventListener('mouseover', showTip);
  document.addEventListener('mousemove', showTip);
  document.addEventListener('mouseout', (ev) => {
    if (!ev.relatedTarget || !(ev.relatedTarget.closest && ev.relatedTarget.closest('[data-gtip]'))) {
      hideTip();
    }
  });
  document.addEventListener('click', hideTip, true);
  window.addEventListener('scroll', hideTip, true);
}

export function toggleMapCorner(key, forceState, persist = true) {
  if (!CORNER_DOM_IDS[key]) return;
  const nextOpen = typeof forceState === 'boolean' ? forceState : !_mapCornersOpen[key];
  applyMapCornerOpenUI(key, nextOpen);
  if (persist) {
    try {
      localStorage.setItem(MAP_CORNERS_STORAGE_KEY, JSON.stringify(_mapCornersOpen));
    } catch (_) {}
  }
  if (nextOpen) {
    _lastMapCornersSig = '';
    renderMapCorners();
  }
}

export function initMapCornersState() {
  let parsed = null;
  try {
    const raw = localStorage.getItem(MAP_CORNERS_STORAGE_KEY);
    if (raw) {
      const obj = JSON.parse(raw);
      if (obj && typeof obj === 'object') parsed = obj;
    }
  } catch (_) {}
  const defaultOpen = typeof window === 'undefined' ? true : window.innerWidth >= 1100;
  ['tl', 'bl', 'tr', 'br'].forEach(k => {
    applyMapCornerOpenUI(k, parsed ? parsed[k] !== false : defaultOpen);
  });
}

export function onCornerCoalitionsClick() {
  showTab(isPlayerIndLike() ? 'tJoinParty' : 'tCoal');
}

function fmtShortIt(d) {
  if (!d || !(d instanceof Date) || isNaN(d.getTime())) return '24 ott 2027';
  const months = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

function resolveHolderPartyMeta(holderName, explicitPartyId = null, forceSuperPartes = false) {
  if (forceSuperPartes) {
    const pm = getPresidentIdeologyMeta(holderName);
    return { short: pm.shortBadge, color: pm.solidColor, readable: pm.readableColor, fullLabel: pm.fullLabel };
  }
  const clean = cleanPolDisplayName(holderName);
  if (!clean || clean === 'Vacante' || clean === 'N/D') {
    return { short: 'VAC.', color: '#64748b', readable: '#94a3b8', fullLabel: 'Vacante' };
  }
  const normName = normPolName(clean);
  let pid = explicitPartyId || null;
  const pol = isPlayerPolitician(clean) ? ensurePlayerInPoliticians() : POLITICIANS.find(x => normPolName(x.name) === normName);
  if (!pid && pol) {
    pid = (game.politicianPartyMap && game.politicianPartyMap[pol.id]) ? game.politicianPartyMap[pol.id] : pol.partyId;
  }
  const pt = (pid && pid !== 'ind' && pid !== 'tech') ? (game.parties || []).find(x => x.id === pid) : null;
  if (pt) {
    return { short: pt.short, color: pt.color, readable: readablePartyColor(pt.color), fullLabel: `${pt.name} (${pt.short})` };
  }
  const indMeta = getIndependentIdeologyMeta(pol || clean);
  return { short: indMeta.shortBadge, color: indMeta.solidColor, readable: indMeta.readableColor, fullLabel: indMeta.fullLabel };
}

function getStateFormLabel() {
  if (game.isDictatorship) return game.dictatorshipName || 'Regime autoritario';
  const map = {
    parlamentare: 'Repubblica parlamentare',
    presidenziale: 'Repubblica presidenziale',
    premierato: 'Premierato elettivo',
    cancellierato: 'Cancellierato proporzionale',
    federale: 'Repubblica federale',
    assembleare: 'Repubblica assembleare'
  };
  return map[game.stateForm] || 'Repubblica parlamentare';
}

// Finestra temporale unificata per frecce sondaggi e indicatori Paese (1.12 Parte 2: 7 giorni)
const ARROW_WINDOW_DAYS = 7;
let _countryIndHistoryRing = [];

function updateCornerTrackers() {
  const parties = game.parties || [];
  const curTurn = game.turn || 1;
  const pollSnap = {};
  for (let i = 0; i < parties.length; i++) {
    pollSnap[parties[i].id] = Number(parties[i].poll || 0);
  }
  if (_pollHistoryRing.length === 0 || curTurn < _pollHistoryRing[_pollHistoryRing.length - 1].turn) {
    _pollHistoryRing = [{ turn: curTurn, polls: pollSnap }];
  } else if (curTurn > _pollHistoryRing[_pollHistoryRing.length - 1].turn) {
    _pollHistoryRing.push({ turn: curTurn, polls: pollSnap });
    if (_pollHistoryRing.length > 16) _pollHistoryRing = _pollHistoryRing.slice(-16);
  } else {
    _pollHistoryRing[_pollHistoryRing.length - 1].polls = pollSnap;
  }

  const curInd = {
    stab: game.isDictatorship ? Number(game.revoltRisk || 0) : Number(game.govStability || 0),
    spread: Number(game.spread || 0),
    gdp: Number(game.gdp || 0),
    deficit: Number(game.budget?.deficit || 0),
    debt: Number(game.budget?.debtToGDP || 0)
  };
  if (_countryIndHistoryRing.length === 0 || curTurn < _countryIndHistoryRing[_countryIndHistoryRing.length - 1].turn) {
    _countryIndHistoryRing = [{ turn: curTurn, ind: { ...curInd } }];
  } else if (curTurn > _countryIndHistoryRing[_countryIndHistoryRing.length - 1].turn) {
    _countryIndHistoryRing.push({ turn: curTurn, ind: { ...curInd } });
    if (_countryIndHistoryRing.length > 16) _countryIndHistoryRing = _countryIndHistoryRing.slice(-16);
  } else {
    _countryIndHistoryRing[_countryIndHistoryRing.length - 1].ind = { ...curInd };
  }

  let refInd = _countryIndHistoryRing[0].ind;
  if (_countryIndHistoryRing.length > 1) {
    const targetTurn = curTurn - ARROW_WINDOW_DAYS;
    refInd = _countryIndHistoryRing[0].ind;
    for (let i = _countryIndHistoryRing.length - 1; i >= 0; i--) {
      if (_countryIndHistoryRing[i].turn <= targetTurn) {
        refInd = _countryIndHistoryRing[i].ind;
        break;
      }
    }
  }
  _countryIndPrev = {
    turn: curTurn,
    base: { ...curInd },
    delta: {
      stab: curInd.stab - refInd.stab,
      spread: curInd.spread - refInd.spread,
      gdp: curInd.gdp - refInd.gdp,
      deficit: curInd.deficit - refInd.deficit,
      debt: curInd.debt - refInd.debt
    }
  };
}

function getSharedPollReference() {
  const curTurn = game.turn || 1;
  let refSnap = null;
  if (_pollHistoryRing.length > 1) {
    const targetTurn = curTurn - ARROW_WINDOW_DAYS;
    for (let i = _pollHistoryRing.length - 1; i >= 0; i--) {
      if (_pollHistoryRing[i].turn <= targetTurn) { refSnap = _pollHistoryRing[i]; break; }
    }
    if (!refSnap) refSnap = _pollHistoryRing[0];
  }
  const getPollDelta = (pt) => {
    if (!pt) return 0;
    const refVal = (refSnap && refSnap.polls[pt.id] !== undefined)
      ? refSnap.polls[pt.id]
      : (Number.isFinite(pt.initialPoll) ? pt.initialPoll : Number(pt.poll || 0));
    return Number(pt.poll || 0) - refVal;
  };
  return { curTurn, refSnap, getPollDelta };
}

function fmtIndDeltaHtml(val, decimals, suffix, invertColor) {
  if (!Number.isFinite(val) || Math.abs(val) < (decimals > 0 ? 0.05 : 1)) return '';
  const isGood = invertColor ? val < 0 : val > 0;
  const col = isGood ? '#34d399' : '#f87171';
  const sign = val > 0 ? '+' : '';
  const txt = decimals > 0 ? val.toFixed(decimals) : String(Math.round(val));
  return `<span class="mc-delta" style="color:${col};">${sign}${txt}${suffix}</span>`;
}

export function renderMapCorners() {
  const pollsEl = document.getElementById('mcBodyPolls');
  const coalsEl = document.getElementById('mcBodyCoals');
  const indEl = document.getElementById('mcBodyIndicators');
  const instEl = document.getElementById('mcBodyInstitutions');
  if (!pollsEl || !coalsEl || !indEl || !instEl) return;

  updateCornerTrackers();

  const p = getP();
  const isInd = isPlayerIndLike(p);
  const parties = [...(game.parties || [])].filter(pt => pt && !pt.isDissolved && Number(pt.poll || 0) >= 0.05).sort((a, b) => (b.poll || 0) - (a.poll || 0));
  const { curTurn, getPollDelta } = getSharedPollReference();

  const coalTotals = {};
  (game.parties || []).forEach(pt => {
    if (!pt.coalId || pt.coalId === 'none') return;
    if (!coalTotals[pt.coalId]) coalTotals[pt.coalId] = { poll: 0, parties: [] };
    coalTotals[pt.coalId].poll += Number(pt.poll || 0);
    coalTotals[pt.coalId].parties.push(pt);
  });
  const sortedCoals = Object.entries(coalTotals).sort((a, b) => b[1].poll - a[1].poll);
  sortedCoals.forEach(([, data]) => data.parties.sort((a, b) => (b.poll || 0) - (a.poll || 0)));

  const daysLeft = game.nextElectionDate instanceof Date && game.date instanceof Date
    ? Math.max(0, Math.ceil((game.nextElectionDate - game.date) / 86400000))
    : 0;
  const presTrustOrPrest = Math.round(game.president?.isPlayer ? (game.president.trust ?? 82) : getPoliticianReputation(game.leader));
  const stateLabel = getStateFormLabel();
  const isPresidential = game.stateForm === 'presidenziale';

  const sig = JSON.stringify({
    t: curTurn,
    pid: p?.id,
    ind: isInd,
    pcoal: p?.coalId,
    open: _mapCornersOpen,
    pp: parties.slice(0, 6).map(x => `${x.id}:${x.poll.toFixed(1)}:${getPollDelta(x).toFixed(1)}`),
    myp: !isInd ? `${p?.id}:${(p?.poll || 0).toFixed(1)}:${getPollDelta(p).toFixed(1)}` : presTrustOrPrest,
    cs: sortedCoals.map(([cid, d]) => `${cid}:${d.poll.toFixed(1)}:${d.parties.map(x => x.short).join(',')}`),
    mi: [
      game.isDictatorship ? 1 : 0, game.revoltRisk, game.govStability,
      Math.round(game.spread), Number(game.gdp).toFixed(1),
      Number(game.budget?.deficit || 0).toFixed(1), Number(game.budget?.debtToGDP || 0).toFixed(1),
      daysLeft, _countryIndPrev.delta
    ],
    inst: [
      game.president?.name, game.president?.indArea || '', game.president?.termsServed || 1, isActingPresidentSupplente(game.president) ? 1 : 0,
      game.currentPM, game.chamberSpeaker?.name, game.senateSpeaker?.name,
      game.leader?.name, stateLabel
    ]
  });
  if (sig === _lastMapCornersSig) return;
  _lastMapCornersSig = sig;

  const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const safeAttr = (s) => String(s ?? '').replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '&quot;');

  // 1. ANGOLO ALTO A SINISTRA — CLASSIFICA SONDAGGI
  const renderPollRow = (pt, rank) => {
    const diff = getPollDelta(pt);
    const arrow = diff >= 0.05 ? '▲' : (diff <= -0.05 ? '▼' : '→');
    const arrowCol = diff >= 0.05 ? '#34d399' : (diff <= -0.05 ? '#f87171' : '#94a3b8');
    const diffTitle = Math.abs(diff) < 0.05 ? 'Invariato' : `${diff > 0 ? '+' : ''}${diff.toFixed(1)}%`;
    const isMine = !isInd && pt.id === p?.id;
    return `
      <button type="button" class="mc-row ${isMine ? 'mc-row-highlight' : ''}" onclick="openPartyInspectorModal('${safeAttr(pt.id)}')">
        <span class="mc-row-left">
          <span class="mc-rank">${rank}.</span>
          <span class="mc-swatch" style="background:${pt.color};"></span>
          <strong style="color:${readablePartyColor(pt.color)}; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(pt.short)}</strong>
        </span>
        <span class="mc-row-right">
          <span>${Number(pt.poll || 0).toFixed(1)}%</span>
          <span class="mc-arrow" style="color:${arrowCol};" data-gtip="Variazione: ${esc(diffTitle)}">${arrow}</span>
        </span>
      </button>
    `;
  };

  const top6 = parties.slice(0, 6);
  const myIdx = !isInd ? parties.findIndex(x => x.id === p?.id) : -1;
  let pollsHtml = top6.map((pt, idx) => renderPollRow(pt, idx + 1)).join('');
  if (!isInd && myIdx >= 6) {
    pollsHtml += `<div class="mc-sep"></div>` + renderPollRow(parties[myIdx], myIdx + 1);
  } else if (isInd) {
    pollsHtml += `
      <div class="mc-sep"></div>
      <button type="button" class="mc-row" onclick="showTab('tPersonalCard')">
        <span class="mc-row-left"><span class="mc-label">Reputazione</span></span>
        <span class="mc-row-right" style="color:#d8b4fe;">${presTrustOrPrest}/100</span>
      </button>
    `;
  }
  pollsEl.innerHTML = pollsHtml;

  // 2. ANGOLO BASSO A SINISTRA — COALIZIONI
  if (sortedCoals.length === 0) {
    coalsEl.innerHTML = `<div class="mc-label" style="padding:3px 4px;">Nessuna coalizione attiva</div>`;
  } else {
    coalsEl.innerHTML = sortedCoals.map(([cid, data]) => {
      const isMyCoal = !isInd && p?.coalId && p.coalId !== 'none' && cid === p.coalId;
      const pills = data.parties.map(pt =>
        `<span class="mc-party-pill" style="color:${readablePartyColor(pt.color)}; border-color:${pt.color}66;">${esc(pt.short)}</span>`
      ).join('');
      return `
        <button type="button" class="mc-row mc-row-coal ${isMyCoal ? 'mc-row-highlight' : ''}" onclick="onCornerCoalitionsClick()">
          <span class="mc-coal-top">
            <span class="mc-coal-name">${esc(getCoalName(cid))}</span>
            <span class="mc-row-right">${data.poll.toFixed(1)}%</span>
          </span>
          <span class="mc-coal-pills">${pills}</span>
        </button>
      `;
    }).join('');
  }

  // 3. ANGOLO ALTO A DESTRA — INDICATORI DEL PAESE (MAX 6 RIGHE)
  const fmtIndDelta = fmtIndDeltaHtml;
  const d = _countryIndPrev.delta;
  const stabLabel = game.isDictatorship ? 'Rischio rivolta' : 'Stabilità gov.';
  const stabVal = game.isDictatorship ? `${Math.round(game.revoltRisk)}%` : `${Math.round(game.govStability)}%`;
  const stabDelta = fmtIndDelta(d.stab, 0, '%', Boolean(game.isDictatorship));
  const spreadDelta = fmtIndDelta(d.spread, 0, '', true);
  const gdpVal = `${Number(game.gdp) >= 0 ? '+' : ''}${Number(game.gdp).toFixed(1)}%`;
  const gdpDelta = fmtIndDelta(d.gdp, 1, '%', false);
  const defVal = `${Number(game.budget?.deficit || 0).toFixed(1)}%`;
  const defDelta = fmtIndDelta(d.deficit, 1, '%', true);
  const debtVal = `${Number(game.budget?.debtToGDP || 0).toFixed(1)}%`;
  const debtDelta = fmtIndDelta(d.debt, 1, '%', true);
  const legVal = game.isDictatorship ? 'Sospesa' : `${fmtShortIt(game.nextElectionDate)} (${daysLeft}g)`;

  indEl.innerHTML = `
    <button type="button" class="mc-row" onclick="showTab('tMin')">
      <span class="mc-label">${stabLabel}</span>
      <span class="mc-row-right"><span>${stabVal}</span>${stabDelta}</span>
    </button>
    <button type="button" class="mc-row" onclick="showTab('tGov')">
      <span class="mc-label">Spread</span>
      <span class="mc-row-right"><span>${Math.round(game.spread)} pt</span>${spreadDelta}</span>
    </button>
    <button type="button" class="mc-row" onclick="showTab('tGov')">
      <span class="mc-label">Crescita PIL</span>
      <span class="mc-row-right"><span>${gdpVal}</span>${gdpDelta}</span>
    </button>
    <button type="button" class="mc-row" onclick="showTab('tGov')">
      <span class="mc-label">Deficit / PIL</span>
      <span class="mc-row-right"><span>${defVal}</span>${defDelta}</span>
    </button>
    <button type="button" class="mc-row" onclick="showTab('tGov')">
      <span class="mc-label">Debito / PIL</span>
      <span class="mc-row-right"><span>${debtVal}</span>${debtDelta}</span>
    </button>
    <button type="button" class="mc-row" onclick="showTab('tMin')">
      <span class="mc-label">Fine legislatura</span>
      <span class="mc-row-right" style="font-size:9.8px;">${esc(legVal)}</span>
    </button>
  `;

  // 4. ANGOLO BASSO A DESTRA — GOVERNO E ISTITUZIONI
  const leaderNorm = normPolName(game.leader?.name);
  const presName = cleanPolDisplayName(game.president?.name || 'Sergio Mattarella');
  const pmName = cleanPolDisplayName(game.currentPM || 'Giorgia Meloni');
  const chamName = cleanPolDisplayName(game.chamberSpeaker?.name || 'Lorenzo Fontana');
  const senName = cleanPolDisplayName(game.senateSpeaker?.name || 'Ignazio La Russa');

  const holders = [
    {
      role: isActingPresidentSupplente(game.president)
        ? 'Supplente Pres. Rep.'
        : ((Number(game.president?.termsServed) || 1) >= 2 ? `Pres. Repubblica · ${game.president.termsServed}° mand.` : 'Pres. Repubblica'),
      name: presName,
      clickId: game.president?.isPlayer ? 'player_leader_pol' : presName,
      isMe: Boolean(game.president?.isPlayer || normPolName(presName) === leaderNorm),
      meta: resolveHolderPartyMeta(presName, isPresidential ? null : 'ind', false)
    },
    {
      role: game.currentGovCaretaker ? `Reggente · ${game.currentGovName || 'Governo'}` : `Pres. Consiglio · ${game.currentGovName || 'Governo'}`,
      name: pmName,
      clickId: normPolName(pmName) === leaderNorm ? 'player_leader_pol' : pmName,
      isMe: normPolName(pmName) === leaderNorm,
      meta: resolveHolderPartyMeta(pmName, game.isTechnicalGov && game.techGovMode === 'pure_tech' ? 'tech' : null, false)
    },
    {
      role: 'Pres. Camera',
      name: chamName,
      clickId: game.chamberSpeaker?.id || chamName,
      isMe: normPolName(chamName) === leaderNorm,
      meta: resolveHolderPartyMeta(chamName, game.chamberSpeaker?.partyId, false)
    },
    {
      role: 'Pres. Senato',
      name: senName,
      clickId: game.senateSpeaker?.id || senName,
      isMe: normPolName(senName) === leaderNorm,
      meta: resolveHolderPartyMeta(senName, game.senateSpeaker?.partyId, false)
    }
  ];

  instEl.innerHTML = holders.map(h => `
    <button type="button" class="mc-row mc-row-inst ${h.isMe ? 'mc-row-highlight' : ''}" onclick="openPoliticianCardModal('${safeAttr(h.clickId)}')">
      <span class="mc-inst-top">
        <span class="mc-inst-role">${esc(h.role)}</span>
        <span class="mc-party-pill" style="color:${h.meta.readable}; border-color:${h.meta.color}88;">${esc(h.meta.short)}</span>
      </span>
      <span class="mc-inst-name">${esc(h.name)}</span>
    </button>
  `).join('') + `
    <div class="mc-sep"></div>
    <button type="button" class="mc-row mc-row-inst" onclick="showTab('tGov')">
      <span class="mc-inst-role">Ordinamento</span>
      <span class="mc-inst-name" style="color:var(--party-readable);">${esc(stateLabel)}</span>
    </button>
  `;
}

function fmtDateLongIt(d) {
  if (!d || !(d instanceof Date) || isNaN(d.getTime())) {
    return { weekday: 'Martedì', fullDate: '3 novembre 2026' };
  }
  const weekdays = ['Domenica','Lunedì','Martedì','Mercoledì','Giovedì','Venerdì','Sabato'];
  const months = ['gennaio','febbraio','marzo','aprile','maggio','giugno','luglio','agosto','settembre','ottobre','novembre','dicembre'];
  return {
    weekday: weekdays[d.getDay()],
    fullDate: `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`
  };
}

function isPlayerIndLike(p = getP()) {
  const isSuperPartesPres = Boolean(game.president?.isPlayer && game.stateForm !== 'presidenziale');
  return Boolean(
    game.partyRole === 'independent' ||
    game.playerPartyId === 'ind' ||
    p?.id === 'ind' ||
    game.partyRole === 'president_rep' ||
    isSuperPartesPres
  );
}

export function setActiveTimeButtonUI(days = 1) {
  activeTimeStep = days;
  [1, 7, 30].forEach(step => {
    const btn = document.getElementById(`btnTime${step}`);
    if (btn) btn.classList.toggle('is-active', step === days);
  });
}

// =========================================================================
// SCHEDULER PSEUDO-LIVE UNICO CON GUARDIA ANTI-RIENTRO (1.10)
// =========================================================================
let _schedulerTimerId = null;
let _isSteppingDay = false;
let _lifecycleGeneration = 0;
let _tabHidden = false;
let _lastTickEndTime = 0;
let _visibilityListenerBound = false;
let _activeTimerCountDebug = 0;
let _themeSkipCountDebug = 0;
let _mapSkipCountDebug = 0;

export function getPseudoLivePerfStats() {
  return {
    activeTimers: _activeTimerCountDebug,
    themeSkips: _themeSkipCountDebug,
    mapSkips: _mapSkipCountDebug,
    effectiveState: getEffectiveSchedulerState()
  };
}

export function isAnyBlockingModalOpen() {
  if (typeof document === 'undefined') return false;
  return Boolean(
    document.getElementById('modalBg')?.classList.contains('open') ||
    document.getElementById('partyInspectorModalBg')?.classList.contains('open') ||
    document.getElementById('politicianModalBg')?.classList.contains('open') ||
    document.getElementById('gameSelectModalBg')?.classList.contains('open')
  );
}

export function getEffectiveSchedulerState() {
  const setupEl = typeof document !== 'undefined' ? document.getElementById('setupView') : null;
  const inSetup = Boolean(setupEl && setupEl.style && setupEl.style.display !== 'none' && setupEl.style.display !== '');
  if (game.isDead || inSetup) return 'GAME_OVER';
  if (hasPendingDecision()) return 'PAUSED_DECISION';
  if (!game.timeUserRunning) return 'PAUSED_MANUAL';
  if (isAnyBlockingModalOpen()) return 'PAUSED_MODAL';
  if (_tabHidden) return 'PAUSED_BACKGROUND';
  return 'RUNNING';
}

export function clearSchedulerTimer() {
  if (_schedulerTimerId !== null) {
    clearTimeout(_schedulerTimerId);
    _schedulerTimerId = null;
    _activeTimerCountDebug = 0;
  }
}

export function stopPseudoLiveSchedulerForLifecycle() {
  _lifecycleGeneration++;
  clearSchedulerTimer();
  _isSteppingDay = false;
  game.timeUserRunning = false;
  renderTimeDockState();
}
if (typeof globalThis !== 'undefined') {
  globalThis._stopPseudoLiveSchedulerForLifecycle = stopPseudoLiveSchedulerForLifecycle;
}

export function renderTimeDockState() {
  const state = getEffectiveSchedulerState();
  const speed = (game.timeSpeed === 1 || game.timeSpeed === 2 || game.timeSpeed === 3 || game.timeSpeed === 4) ? game.timeSpeed : 1;
  const speedLabels = { 1: '1× (3s/g)', 2: '2× (1,5s/g)', 3: '3× (0,75s/g)', 4: '4× (0,3s/g)' };

  const playBtn = document.getElementById('btnTimePlayPause');
  if (playBtn) {
    const isRunning = state === 'RUNNING';
    playBtn.textContent = isRunning ? '⏸ Pausa' : '▶ Riprendi';
    playBtn.classList.toggle('is-active', isRunning);
    playBtn.classList.toggle('is-blocked', state === 'PAUSED_DECISION' || state === 'GAME_OVER');
    playBtn.setAttribute('aria-pressed', isRunning ? 'true' : 'false');
  }

  [1, 2, 3, 4].forEach(sp => {
    const btn = document.getElementById(`btnSpeed${sp}`);
    if (btn) {
      btn.classList.toggle('is-speed-active', sp === speed);
      btn.setAttribute('aria-pressed', sp === speed ? 'true' : 'false');
    }
  });

  const statusEl = document.getElementById('timeStatusBadge');
  if (statusEl) {
    statusEl.className = `time-status-badge state-${state.toLowerCase()}`;
    if (state === 'RUNNING') {
      statusEl.textContent = `● In scorrimento · ${speedLabels[speed]}`;
    } else if (state === 'PAUSED_DECISION') {
      statusEl.textContent = '⏸ Fermo — Decisione richiesta';
    } else if (state === 'PAUSED_MODAL') {
      statusEl.textContent = '⏸ Sospeso — Finestra aperta';
    } else if (state === 'PAUSED_BACKGROUND') {
      statusEl.textContent = '⏸ Sospeso — Scheda in background';
    } else if (state === 'GAME_OVER') {
      statusEl.textContent = '⏹ Partita conclusa';
    } else {
      statusEl.textContent = `⏸ In pausa · ${speedLabels[speed]}`;
    }
  }

  if (typeof document !== 'undefined' && document.body && document.body.classList) {
    document.body.classList.toggle('time-running-fast', state === 'RUNNING' && speed >= 3);
  }
}

function scheduleNextPseudoLiveTick(overrideDelayMs = null) {
  clearSchedulerTimer();
  if (getEffectiveSchedulerState() !== 'RUNNING') {
    renderTimeDockState();
    return;
  }
  const speed = (game.timeSpeed === 1 || game.timeSpeed === 2 || game.timeSpeed === 3 || game.timeSpeed === 4) ? game.timeSpeed : 1;
  const intervalMs = TIME_SPEED_INTERVALS_MS[speed] || 3000;
  const delayMs = overrideDelayMs !== null ? Math.max(25, Math.round(overrideDelayMs)) : intervalMs;
  const gen = _lifecycleGeneration;
  _activeTimerCountDebug = 1;
  _schedulerTimerId = setTimeout(() => {
    _schedulerTimerId = null;
    _activeTimerCountDebug = 0;
    if (gen !== _lifecycleGeneration || _isSteppingDay) return;
    if (getEffectiveSchedulerState() !== 'RUNNING') {
      renderTimeDockState();
      return;
    }
    const t0 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    _isSteppingDay = true;
    try {
      nextTurns(1);
    } finally {
      _isSteppingDay = false;
      _lastTickEndTime = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    }
    const elapsed = Math.max(0, _lastTickEndTime - t0);
    if (getEffectiveSchedulerState() === 'RUNNING') {
      const nextInterval = TIME_SPEED_INTERVALS_MS[game.timeSpeed] || 3000;
      scheduleNextPseudoLiveTick(Math.max(45, nextInterval - elapsed));
    } else {
      renderTimeDockState();
    }
  }, delayMs);
  renderTimeDockState();
}

export function onBlockingModalOpened() {
  clearSchedulerTimer();
  renderTimeDockState();
}

export function syncSchedulerAfterModalChange() {
  // Se la cronaca delle consultazioni è stata chiusa con Escape/X e c'è un'offerta di Presidenza d'Aula in attesa, aprila prima di riprendere
  if (game._pendingPlayerSpeakerOffer && !isAnyBlockingModalOpen() && !hasPendingDecision()) {
    const off = game._pendingPlayerSpeakerOffer;
    game._pendingPlayerSpeakerOffer = null;
    if (typeof window !== 'undefined' && typeof window.openPlayerSpeakerOfferModal === 'function') {
      window.openPlayerSpeakerOfferModal(off);
      return;
    }
  }
  const state = getEffectiveSchedulerState();
  if (state === 'RUNNING') {
    if (_schedulerTimerId === null && !_isSteppingDay) {
      const intervalMs = TIME_SPEED_INTERVALS_MS[game.timeSpeed] || 3000;
      scheduleNextPseudoLiveTick(Math.min(400, intervalMs));
    }
  } else {
    clearSchedulerTimer();
  }
  renderTimeDockState();
}

export function pausePseudoLive() {
  game.timeUserRunning = false;
  clearSchedulerTimer();
  renderTimeDockState();
}

export function resumePseudoLive() {
  if (game.isDead) return false;
  if (hasPendingDecision()) {
    updatePendingDecisionUI();
    renderTimeDockState();
    if (!document.getElementById('modalBg')?.classList.contains('open')) {
      if (typeof window !== 'undefined' && typeof window.reopenPendingDecisionModal === 'function') {
        window.reopenPendingDecisionModal();
      }
    }
    return false;
  }
  game.timeUserRunning = true;
  if (getEffectiveSchedulerState() === 'RUNNING') {
    const intervalMs = TIME_SPEED_INTERVALS_MS[game.timeSpeed] || 3000;
    scheduleNextPseudoLiveTick(Math.min(350, intervalMs));
  } else {
    renderTimeDockState();
  }
  return true;
}

export function toggleTimePlayPause() {
  if (game.isDead) return false;
  if (hasPendingDecision()) {
    updatePendingDecisionUI();
    renderTimeDockState();
    if (!document.getElementById('modalBg')?.classList.contains('open')) {
      if (typeof window !== 'undefined' && typeof window.reopenPendingDecisionModal === 'function') {
        window.reopenPendingDecisionModal();
      }
    }
    return false;
  }
  if (game.timeUserRunning) {
    pausePseudoLive();
    return false;
  }
  return resumePseudoLive();
}

export function setPseudoLiveSpeed(speed) {
  const sp = Number(speed);
  if (sp !== 1 && sp !== 2 && sp !== 3 && sp !== 4) return;
  game.timeSpeed = sp;
  if (getEffectiveSchedulerState() === 'RUNNING' && !_isSteppingDay) {
    const newInterval = TIME_SPEED_INTERVALS_MS[sp] || 3000;
    const now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    const sinceLast = _lastTickEndTime > 0 ? Math.max(0, now - _lastTickEndTime) : 0;
    const remaining = Math.max(25, newInterval - sinceLast);
    scheduleNextPseudoLiveTick(remaining);
  } else {
    renderTimeDockState();
  }
}

export function initPseudoLiveScheduler() {
  if (typeof document === 'undefined' || _visibilityListenerBound) return;
  _visibilityListenerBound = true;
  document.addEventListener('visibilitychange', () => {
    _tabHidden = Boolean(document.hidden);
    if (_tabHidden) {
      clearSchedulerTimer();
      renderTimeDockState();
    } else if (getEffectiveSchedulerState() === 'RUNNING' && !_isSteppingDay) {
      const intervalMs = TIME_SPEED_INTERVALS_MS[game.timeSpeed] || 3000;
      scheduleNextPseudoLiveTick(intervalMs);
    } else {
      renderTimeDockState();
    }
  });
}

export function setTimeSpeedAndAdvance(days) {
  if (game.timeUserRunning) {
    pausePseudoLive();
  }
  if (hasPendingDecision()) {
    updatePendingDecisionUI();
    renderTimeDockState();
    const bg = document.getElementById('modalBg');
    if (!bg || !bg.classList.contains('open')) {
      if (typeof window !== 'undefined' && typeof window.reopenPendingDecisionModal === 'function') {
        window.reopenPendingDecisionModal();
      }
    }
    return;
  }
  if (isAnyBlockingModalOpen()) {
    return;
  }
  setActiveTimeButtonUI(days);
  nextTurns(days);
  renderTimeDockState();
}

export function onTopIdentityClick() {
  showTab('tPersonalCard');
}

export function onTopPartyClick() {
  const p = getP();
  const isSuperPartesPres = Boolean(game.president?.isPlayer && game.stateForm !== 'presidenziale');
  if (!isPlayerIndLike(p)) {
    showTab('tMyParty');
  } else if (isSuperPartesPres) {
    showTab('tPersonalCard');
  } else {
    showTab('tJoinParty');
  }
}

export function onTopRoleClick() {
  const p = getP();
  const isInd = isPlayerIndLike(p);
  const myMin = getPlayerMinistry();
  const myGov = getPlayerGovernorship();
  const isSenSpeaker = (!game.isDictatorship && game.senateSpeaker?.name === game.leader.name);
  const isChamSpeaker = (!game.isDictatorship && game.chamberSpeaker?.name === game.leader.name);

  if (game.isImprisoned || game.inExile || game.isRetired) {
    showTab('tPersonalCard');
    return;
  }
  if (game.isDictatorship) {
    showTab('tMin');
    return;
  }
  if (game.president?.isPlayer) {
    showTab('tParl');
    return;
  }
  if (normPolName(game.currentPM) === normPolName(game.leader.name) && (p.inGov || game.isTechnicalGov)) {
    showTab('tMin');
    return;
  }
  if (isSenSpeaker || isChamSpeaker) {
    showTab('tParl');
    return;
  }
  if (myMin) {
    showTab('tMin');
    return;
  }
  if (myGov) {
    game.selectedMapRegion = myGov.regId;
    showTab('tMap');
    return;
  }
  if (!isInd) {
    showTab('tMyParty');
    return;
  }
  showTab('tPersonalCard');
}

export function onTopDateClick() {
  showTab('tPanoramica');
}

function getRepublicSealSVG(color = '#785616', size = 38) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" fill="none" aria-hidden="true">
    <circle cx="32" cy="32" r="28" stroke="${color}" stroke-width="2" stroke-dasharray="3 2"/>
    <circle cx="32" cy="32" r="22" stroke="${color}" stroke-width="1.5"/>
    <circle cx="32" cy="32" r="10" stroke="${color}" stroke-width="1.5"/>
    <polygon points="32,12 36.2,24.8 49.6,24.8 38.7,32.7 42.9,45.6 32,37.7 21.1,45.6 25.3,32.7 14.4,24.8 27.8,24.8" fill="${color}" opacity="0.9"/>
  </svg>`;
}

function getOfficialStampSVG(topTxt = 'VISTO', centerTxt = 'GUARDASIGILLI', color = 'rgba(153,27,27,0.74)') {
  return `<svg class="gu-stamp" width="112" height="112" viewBox="0 0 112 112" aria-hidden="true">
    <circle cx="56" cy="56" r="50" fill="none" stroke="${color}" stroke-width="2.5"/>
    <circle cx="56" cy="56" r="43" fill="none" stroke="${color}" stroke-width="1" stroke-dasharray="3 2"/>
    <text x="56" y="42" text-anchor="middle" fill="${color}" font-family="Cinzel, Georgia, serif" font-size="11" font-weight="900" letter-spacing="1.4">${topTxt}</text>
    <line x1="20" y1="49" x2="92" y2="49" stroke="${color}" stroke-width="1.2"/>
    <text x="56" y="64" text-anchor="middle" fill="${color}" font-family="Cinzel, Georgia, serif" font-size="9.5" font-weight="800" letter-spacing="0.8">${centerTxt}</text>
    <line x1="20" y1="71" x2="92" y2="71" stroke="${color}" stroke-width="1.2"/>
    <text x="56" y="84" text-anchor="middle" fill="${color}" font-family="JetBrains Mono, monospace" font-size="8.5" font-weight="700">${(game?.date ? game.date.getFullYear() : 2026)}</text>
  </svg>`;
}

function _stepTweens(now) {
  let hasMore = false;
  for (const [key, tw] of _activeTweens.entries()) {
    const t = Math.min(1, (now - tw.start) / tw.dur);
    const eased = 1 - Math.pow(1 - t, 3);
    const val = tw.from + (tw.to - tw.from) * eased;
    if (tw.el && tw.el.isConnected !== false) {
      tw.el.innerHTML = tw.formatter(t >= 1 ? tw.to : val);
    }
    if (t >= 1) {
      _activeTweens.delete(key);
    } else {
      hasMore = true;
    }
  }
  _rafId = hasMore && typeof requestAnimationFrame === 'function' ? requestAnimationFrame(_stepTweens) : 0;
}

function setAnimatedMetric(el, key, targetNum, formatter, flashOnDelta = true) {
  if (!el || !Number.isFinite(targetNum)) return;
  const isFastLive = getEffectiveSchedulerState() === 'RUNNING' && (game.timeSpeed || 1) >= 3;
  if (isFastLive || !_lastNumMap.has(key) || Math.abs(_lastNumMap.get(key) - targetNum) < 0.001) {
    _lastNumMap.set(key, targetNum);
    el.innerHTML = formatter(targetNum);
    return;
  }
  const fromNum = _lastNumMap.get(key);
  _lastNumMap.set(key, targetNum);
  if (flashOnDelta && el.classList) {
    el.classList.remove('num-flash-up', 'num-flash-down');
    void el.offsetWidth;
    const cls = targetNum > fromNum ? 'num-flash-up' : 'num-flash-down';
    el.classList.add(cls);
    clearTimeout(el._flashTimer);
    el._flashTimer = setTimeout(() => { el.classList.remove('num-flash-up', 'num-flash-down'); }, 550);
  }
  if (typeof requestAnimationFrame !== 'function') {
    el.innerHTML = formatter(targetNum);
    return;
  }
  _activeTweens.set(key, {
    el,
    from: fromNum,
    to: targetNum,
    start: (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now(),
    dur: 340,
    formatter
  });
  if (!_rafId) {
    _rafId = requestAnimationFrame(_stepTweens);
  }
}

const NON_PERSON_PLACEHOLDERS = new Set([
  'Amministratori Locali', 'Base Militante', 'Assemblea Regionale', 'Coordinamento Civico',
  'Consiglio Direttivo', 'Militanti di Base', 'Rete Territoriale',
  'Sottosegretario Vicario', 'Coordinamento dei Garanti', 'Sfidante Riformista',
  'Presidente Regionale', 'Capocorrente', 'N/D'
]);

function isNonPersonLabel(raw) {
  if (!raw) return true;
  const s = String(raw).trim();
  if (!s || NON_PERSON_PLACEHOLDERS.has(s)) return true;
  return /In Consultazione|Vacante|Interim|Supplente\s*\(|Quirinale\)|Reggente/i.test(s);
}

// PUNTO 5 (1.7) & PUNTO 15 (1.9): Helper universale per rendere ogni nome di politico reale cliccabile (mai placeholder istituzionali)
export function polLink(nameOrId, customLabel = null, extraStyle = '') {
  if (!nameOrId) return customLabel || 'N/D';
  const raw = cleanPolDisplayName(nameOrId);
  if (isNonPersonLabel(raw)) {
    return customLabel || String(nameOrId);
  }
  const safeArg = raw.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  const lbl = customLabel !== null ? customLabel : String(nameOrId);
  return `<span class="pol-click-link" style="cursor:pointer; text-decoration:underline; text-decoration-color:rgba(253,224,71,0.45); text-underline-offset:2px; ${extraStyle}" onclick="event.stopPropagation();openPoliticianCardModal('${safeArg}')">${lbl}</span>`;
}

export function setCharMode(m) {
      setCharModeState(m);
      document.getElementById('charPresetBox').style.display = m==='preset'?'block':'none';
      document.getElementById('charCustomBox').style.display = m==='custom'?'block':'none';
      document.getElementById('btnCharReal').style.background = m==='preset'?'var(--acc)':'var(--bg-2)';
      document.getElementById('btnCharCust').style.background = m==='custom'?'var(--acc)':'var(--bg-2)';
      if (m === 'preset') applyPresetPreview();
      else syncCustomRoleUI();
      applyDynamicPartyTheme();
    }

function resolveSetupPoliticianById(rawId) {
  if (!rawId) return POLITICIANS.find(x => x.id === 'mattarella') || POLITICIANS[0] || null;
  let pol = POLITICIANS.find(x => x.id === rawId);
  if (pol) return pol;
  const legacyPreset = PRESET_POLITICIANS.find(x => x.id === rawId);
  if (legacyPreset) {
    pol = POLITICIANS.find(x => normPolName(x.name) === normPolName(legacyPreset.name));
    if (pol) return pol;
  }
  return POLITICIANS.find(x => x.id === 'mattarella') || POLITICIANS[0] || null;
}

export function getSortedInitialPoliticiansForSetup() {
  const partyPollMap = new Map(INITIAL_PARTIES.map(pt => [pt.id, Number(pt.poll) || 0]));
  return [...POLITICIANS].sort((a, b) => {
    const pa = classifyInitialPoliticianSetupProfile(a);
    const pb = classifyInitialPoliticianSetupProfile(b);
    if (pa.sortRank !== pb.sortRank) return pa.sortRank - pb.sortRank;
    if (pa.sortRank === 0) {
      if (pa.isPresidentRep !== pb.isPresidentRep) return pa.isPresidentRep ? -1 : 1;
      return (a.name || '').localeCompare(b.name || '', 'it');
    }
    if (pa.sortRank === 1) {
      const diffPoll = (partyPollMap.get(b.partyId) || 0) - (partyPollMap.get(a.partyId) || 0);
      if (Math.abs(diffPoll) > 0.01) return diffPoll;
    }
    const scoreDiff = (getPoliticianReputation(b) + (Number(b.comp) || 70)) - (getPoliticianReputation(a) + (Number(a.comp) || 70));
    if (scoreDiff !== 0) return scoreDiff;
    return (a.name || '').localeCompare(b.name || '', 'it');
  });
}

export function renderSetupPoliticiansList(showAll = false) {
  const listEl = document.getElementById('setupPolList');
  const countEl = document.getElementById('setupPolCount');
  const selEl = document.getElementById('selRealPolitician');
  if (!listEl) return;

  const q = (document.getElementById('setupPolSearch')?.value || '').trim().toLowerCase();
  const partyFilter = document.getElementById('setupPolPartyFilter')?.value || 'all';
  const roleFilter = document.getElementById('setupPolRoleFilter')?.value || 'all';
  const selectedId = selEl?.value || 'mattarella';

  const sortedAll = getSortedInitialPoliticiansForSetup();
  const filtered = [];
  for (let i = 0; i < sortedAll.length; i++) {
    const pol = sortedAll[i];
    const prof = classifyInitialPoliticianSetupProfile(pol);
    if (!prof) continue;
    if (partyFilter === 'ind_tech') {
      if (!prof.isTechOrInd && !prof.isPresidentRep) continue;
    } else if (partyFilter !== 'all') {
      if (pol.partyId !== partyFilter) continue;
    }
    if (roleFilter !== 'all' && !prof.categories.has(roleFilter)) continue;

    if (q) {
      const pName = prof.partyObj ? `${prof.partyObj.short} ${prof.partyObj.name}` : 'indipendente tecnico quirinale';
      const hay = `${pol.name} ${pol.region || ''} ${pol.role || ''} ${prof.displayRoleBadge} ${pName}`.toLowerCase();
      if (!hay.includes(q)) continue;
    }
    filtered.push({ pol, prof });
  }

  const totalCount = filtered.length;
  const isUnfiltered = (!q && partyFilter === 'all' && roleFilter === 'all');
  const limit = (showAll || !isUnfiltered) ? totalCount : Math.min(120, totalCount);

  if (countEl) {
    if (isUnfiltered) {
      countEl.textContent = `${POLITICIANS.length} politici reali disponibili — usa ricerca o filtri, oppure clicca un nome`;
    } else {
      countEl.textContent = `${totalCount} ${totalCount === 1 ? 'politico trovato' : 'politici trovati'} su ${POLITICIANS.length}`;
    }
  }

  if (totalCount === 0) {
    listEl.innerHTML = `<div style="padding:12px; text-align:center; color:var(--muted); font-size:12px; background:var(--bg-1); border-radius:8px; border:1px solid var(--bd);">Nessun politico trovato con i filtri attuali.</div>`;
    return;
  }

  const rowsHtml = filtered.slice(0, limit).map(({ pol, prof }) => {
    const isSel = pol.id === selectedId;
    const indM = !prof.partyObj ? (prof.indMeta || getIndependentIdeologyMeta(pol)) : null;
    const col = prof.partyObj ? prof.partyObj.color : indM.solidColor;
    const short = prof.partyObj ? prof.partyObj.short : indM.shortBadge;
    const safeId = String(pol.id).replace(/'/g, "\\'");
    return `
      <div class="p-card ${isSel ? 'sel' : ''}" data-pol-id="${pol.id}" style="padding:6px 8px; gap:8px; cursor:pointer; align-items:center;" onclick="selectSetupPoliticianById('${safeId}')">
        <span style="background:${col}26; color:${readablePartyColor(col)}; border:1px solid ${col}88; padding:2px 6px; border-radius:6px; font-size:10px; font-weight:900; min-width:44px; text-align:center; flex-shrink:0;">${short}</span>
        <div style="flex:1; min-width:0;">
          <div style="font-weight:800; font-size:12px; color:#fff; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${pol.name} <span style="font-weight:600; color:var(--muted); font-size:10.5px;">(${pol.age}a • ${pol.region || 'Italia'})</span></div>
          <div style="font-size:10.5px; color:var(--muted); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${prof.displayRoleBadge}</div>
        </div>
        <span style="font-size:10px; font-weight:800; color:${isSel ? 'var(--gold-lt)' : 'var(--muted)'}; flex-shrink:0;">${isSel ? '✓' : '→'}</span>
      </div>
    `;
  }).join('');

  const moreBtnHtml = (limit < totalCount)
    ? `<button type="button" class="btn" style="margin-top:4px; width:100%; font-size:11px; padding:6px;" onclick="renderSetupPoliticiansList(true)">Mostra tutti i ${totalCount} politici →</button>`
    : '';

  listEl.innerHTML = rowsHtml + moreBtnHtml;
}

export function filterSetupPoliticiansList() {
  renderSetupPoliticiansList(false);
}

export function onSetupPolFilterChange() {
  renderSetupPoliticiansList(false);
}

export function selectSetupPoliticianById(polId) {
  const selEl = document.getElementById('selRealPolitician');
  if (selEl) selEl.value = polId;
  applyPresetPreview();
  const listEl = document.getElementById('setupPolList');
  if (listEl) {
    listEl.querySelectorAll('[data-pol-id]').forEach(el => {
      const isMatch = el.getAttribute('data-pol-id') === polId;
      el.classList.toggle('sel', isMatch);
    });
  }
}

export function applyPresetPreview() {
      const selEl = document.getElementById('selRealPolitician');
      const pol = resolveSetupPoliticianById(selEl?.value);
      if (!pol) return;
      if (selEl && selEl.value !== pol.id) selEl.value = pol.id;
      const prof = classifyInitialPoliticianSetupProfile(pol);
      const legacyPreset = PRESET_POLITICIANS.find(x => normPolName(x.name) === normPolName(pol.name));

      if (!prof.isPresidentRep && !prof.isTechOrInd && prof.partyObj) {
        setSelectedStartPartyIdState(pol.partyId);
        document.body.classList.remove('theme-ind');
      } else {
        document.body.classList.add('theme-ind');
      }

      const ideoVal = pol.compass?.ideoScore ?? legacyPreset?.ideo ?? 2.0;
      const indMetaPrev = !prof.partyObj ? (prof.indMeta || getIndependentIdeologyMeta(pol)) : null;
      const partyBadgeTxt = prof.partyObj
        ? `<strong style="color:${readablePartyColor(prof.partyObj.color)};">${prof.partyObj.name} (${prof.partyObj.short})</strong>`
        : `<strong style="color:${indMetaPrev.readableColor};">${indMetaPrev.fullLabel} (${indMetaPrev.shortBadge})</strong>`;
      const descTxt = pol.bio || legacyPreset?.desc || (Array.isArray(pol.history) && pol.history.length ? pol.history.slice(0, 2).join(' • ') : `${pol.role || 'Esponente politico italiano'} (${pol.region || 'Italia'}).`);

      document.getElementById('presetInfoCard').innerHTML = `
        <h4 style="color:var(--party-readable); margin-bottom:3px;">${pol.name} (${pol.age} anni • ${pol.region || 'Italia'})</h4>
        <div style="font-size:11px; color:var(--muted); font-weight:700; margin-bottom:4px;">${prof.displayRoleBadge} • ${partyBadgeTxt}</div>
        <div style="font-size:11px; color:var(--muted); margin-bottom:5px;">
          Incarico attuale: <strong style="color:#fff;">${pol.role || prof.displayRoleBadge}</strong><br>
          Competenza: <strong style="color:#34d399;">${pol.comp || 75}/100</strong> • Reputazione: <strong style="color:var(--gold-lt);">${getPoliticianReputation(pol)}/100</strong> • Area: <strong>${getIdeoLabel(ideoVal)}</strong>
        </div>
        <p style="margin:0; font-size:11.5px; color:var(--text);">${descTxt}</p>
      `;
      document.getElementById('custBox').style.display = 'none';
      renderSetupParties();
      applyDynamicPartyTheme();
    }

export function syncCustomRoleUI() {
      const r = document.getElementById('inStartRole').value;
      document.getElementById('fldIndIdeo').style.display = (r === 'independent') ? 'block' : 'none';
      document.getElementById('custBox').style.display = (r === 'founder') ? 'block' : 'none';
      if (r === 'independent') {
        document.body.classList.add('theme-ind');
      } else {
        document.body.classList.remove('theme-ind');
      }
      applyDynamicPartyTheme();
    }

    export async function loadOfficialISTATGeoJSON() {
      // Usa sempre i confini ISTAT ad alta risoluzione incorporati offline (compatibilità 100% GitHub Pages)
      game.geoRegions = FALLBACK_REGIONS;
    }

export function selectSetupPartyCard(partyId) {
      setSelectedStartPartyIdState(partyId);
      document.body.classList.remove('theme-ind');
      if (charMode === 'preset') {
        const pfEl = document.getElementById('setupPolPartyFilter');
        if (pfEl) pfEl.value = partyId;
        const curSel = resolveSetupPoliticianById(document.getElementById('selRealPolitician')?.value);
        if (!curSel || curSel.partyId !== partyId) {
          const pInit = INITIAL_PARTIES.find(x => x.id === partyId);
          const matchPol = (pInit && POLITICIANS.find(x => x.partyId === partyId && normPolName(x.name) === normPolName(pInit.leader)))
            || POLITICIANS.find(x => x.partyId === partyId);
          if (matchPol) {
            const selEl = document.getElementById('selRealPolitician');
            if (selEl) selEl.value = matchPol.id;
          }
        }
        renderSetupPoliticiansList(false);
        applyPresetPreview();
        return;
      }
      renderSetupParties();
      applyDynamicPartyTheme();
    }


// PUNTO 14 & 27 (1.8): Filtro Categorie per la scheda Temi Caldi
export function setLawCategoryFilter(cat) {
  game.lawCategoryFilter = cat;
  renderLawsTab();
}

// PUNTO 4 & 17 (1.8.1): Anteprima Logo Builder con selezione colore sfondo e alias compatibili
export function updateSetupLogoPreview() {
  const pShort = (document.getElementById('cShort')?.value || 'ACR').toUpperCase().slice(0, 5);
  const bgColor = document.getElementById('cBgColor')?.value || '#1d4ed8';
  const ringStyle = document.getElementById('cRingStyle')?.value || 'tricolor_ring';
  const bannerStyle = document.getElementById('cBannerStyle')?.value || 'tricolor_wave';
  const symbolId = document.getElementById('cSymbol')?.value || 'flame';

  const ringAlias = { 'tricolore': 'tricolor_ring', 'alloro': 'gold_laurel', 'stelle_ue': 'eu_stars', 'ruota': 'gear_ring', 'doppio': 'double_white' };
  const bannerAlias = { 'onda_tricolore': 'tricolor_wave', 'fascia_tricolore': 'tricolor_diag', 'bicolore': 'bicolor_split', 'raggi': 'sunburst', 'pieno': 'none' };
  const symbolAlias = { 'fiamma': 'flame', 'ulivo': 'olive', 'cinquestelle': 'five_stars', 'bandiera': 'waving_flag', 'falce_martello': 'hammer_sickle', 'scudo': 'cross_shield', 'aquila': 'eagle' };

  const mappedRing = ringAlias[ringStyle] || ringStyle;
  const mappedBanner = bannerAlias[bannerStyle] || bannerStyle;
  const mappedSymbol = symbolAlias[symbolId] || symbolId;

  const cfg = { bgColor, ringStyle: mappedRing, bannerStyle: mappedBanner, symbolId: mappedSymbol };
  const prevEl = document.getElementById('cSetupLogoPreview');
  if (prevEl) {
    prevEl.innerHTML = renderCustomPartyLogoSVG(cfg, pShort, bgColor);
  }
  if (charMode === 'custom' && document.getElementById('inStartRole')?.value === 'founder') {
    applyDynamicPartyTheme(bgColor);
  }
}
if (typeof window !== 'undefined') {
  window.updateSetupLogoPreview = updateSetupLogoPreview;
}

export function renderSetupParties() {
      document.getElementById('setupParties').innerHTML = INITIAL_PARTIES.map(p => `
        <div class="p-card ${p.id===selectedStartPartyId?'sel':''}" onclick="selectSetupPartyCard('${p.id}')">
          <div style="width:36px; height:36px; flex-shrink:0;">${getPartySVG(p.id,p.short,p.color)}</div>
          <div>
            <div style="font-weight:800; font-size:12px;">${p.name}</div>
            <div style="font-size:10px; color:var(--muted);">${polLink(p.leader)} (${p.leaderAge}a) • ${p.area}</div>
            <div style="font-size:10.5px; font-weight:800; color:${readablePartyColor(p.color)};">${p.poll}% (${p.seats} seggi) ${p.inGov?'🟢':'🔴'}</div>
          </div>
        </div>
      `).join('');
      applyDynamicPartyTheme();
    }


export function openTutorialModal() {
      document.getElementById('mTag').textContent = "Guida a Montecitorio 1.13";
      document.getElementById('mTitle').textContent = "📖 Come Funziona la Simulazione Politica";
      document.getElementById('mBody').innerHTML = `
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-top:6px;">
          <div class="box">
            <h4>⏱️ 1. Tempo Giornaliero, Turni e Risorse</h4>
            <p>Usa la barra <strong>Cronometro della Repubblica</strong> ancorata in basso (<code>+1 Giorno</code>, <code>+7 Giorni</code>, <code>+30 Giorni</code>) per far scorrere il calendario. <strong>Ogni singolo giorno</strong> ricevi finanziamenti in <strong>Tesoreria (€)</strong>, rigeneri <strong>+3 ⚡ Capitale Politico al giorno</strong> e i sondaggi SWG nazionali e regionali si aggiornano quotidianamente.</p>
          </div>
          <div class="box">
            <h4>📜 2. Programma, Bandiere e Coerenza</h4>
            <p>Ogni partito parte con i propri <strong>3 Temi Bandiera identitari</strong> e 14 Dossier da <strong>🚩 Estrema Sinistra</strong> a <strong>🦅 Estrema Destra</strong>. Se sei Segretario e stravolgi la linea storica del tuo partito, la <strong>Fiducia della Base crolla</strong>, rischi la <strong>sfiducia al Congresso</strong> o scissioni!</p>
          </div>
          <div class="box">
            <h4>👤 3. Correnti, Scissioni e Politica Regionale</h4>
            <p>Ogni partito ha <strong>3 correnti interne</strong> e tutte le <strong>20 Regioni italiane</strong> eleggono il proprio <strong>Governatore</strong>. Da Segretario il gioco schiera già di default il candidato più <strong>radicato nella regione</strong>, sempre modificabile manualmente; nel tempo nascono nuovi movimenti e scissioni.</p>
          </div>
          <div class="box">
            <h4>🏛️ 4. Quirinale neutrale, Premier & Cencelli</h4>
            <p>Il <strong>Presidente della Repubblica</strong> è rigorosamente <strong>neutrale</strong> (puoi sceglierlo tra i protagonisti reali o farti eleggere al Colle da Indipendente &ge; 50 anni). Solo il <strong>Premier incaricato</strong> compone il Governo (15 Ministri bilanciati col Manuale Cencelli D'Hondt e Segretari alleati Vicepremier).</p>
          </div>
          <div class="box">
            <h4>⚖️ 5. Temi Caldi, Referendum e 6 Forme di Stato</h4>
            <p>Nella scheda <em>Temi Caldi</em> vedi lo stato legale attuale in Italia e puoi cambiarlo con un <strong>DDL in Aula</strong> o raccogliendo 500.000 firme per un <strong>Referendum Popolare</strong>! Tutti i <strong>6 Ordinamenti Costituzionali</strong> (Presidenzialismo con Coabitazione, Premierato, Cancellierato, Federalismo, Assemblearismo) trasformano davvero le regole del gioco.</p>
          </div>
          <div class="box">
            <h4>🌍 6. Decreti Salva-Conti, Esteri & Golpe</h4>
            <p>Usa la Legge di Bilancio e i <strong>Decreti Salva-Conti</strong> (Spending Review, Lotta all'Evasione, Valorizzazione Attivi) per abbattere Deficit, Debito e Spread. Gestisci rapporti con USA, UE, Ucraina, Russia e Cina, referendum su <strong>Italexit/NATO</strong> o tenta un <strong>Golpe</strong>.</p>
          </div>
        </div>
      `;
      const box = document.getElementById('mChoices');
      box.innerHTML = `<button class="m-btn" onclick="closeModal()"><strong>✅ Ho capito, torna a Montecitorio</strong></button>`;
      openModal();
    }

    /* PUNTO 18: SPIEGAZIONE INTERATTIVA DI TUTTI GLI INDICATORI KPI IN ALTO */
export function explainKPI(key) {
      const p = getP();
      const info = {
        poll: {
          title: "📊 Consenso Elettorale / Influenza Nazionale",
          val: `${p.poll.toFixed(1)}% (${p.seats} Deputati attuali)`,
          desc: "Indica la percentuale di italiani che voterebbero oggi per il tuo partito nei sondaggi SWG (o la tua influenza nazionale se sei Indipendente), ricalcolata quotidianamente.",
          how: "• <strong>Come sale:</strong> Allineando il Programma ai 12 Bacini Sociali, investendo budget giornaliero in Comunicazione, vincendo le Elezioni Regionali e approvando leggi popolari.<br>• <strong>Attenzione:</strong> Se un partito scende stabilmente sotto lo 0.35%, rischia il dissesto e lo scioglimento!"
        },
        internal: {
          title: "⚔️ Forza della Tua Corrente Interna",
          val: `${game.leader.internalSupport}% dei delegati del partito`,
          desc: "Misura la percentuale di delegati, parlamentari e circoli del tuo partito che rispondono direttamente a te.",
          how: "• <strong>A cosa serve:</strong> Determina i tuoi voti quando sfidi il Segretario al <strong>Congresso Nazionale</strong> (serve il 51% per vincere) o quando lanci una Costituente Ideologica.<br>• <strong>Come sale:</strong> Radunando i circoli della tua corrente nella scheda <em>Carriera</em> (20 ⚡ e € 25k)."
        },
        trust: {
          title: "🤝 Fiducia della Base e della Direzione nel Segretario",
          val: `${game.partyRole==='independent'?'100% (Autonomo)':(p.leaderTrust||78)+'%'} (Scostamento dallo Statuto: ${computePartyDrift(p)})`,
          desc: "Rappresenta quanto gli iscritti e la Direzione Nazionale si fidano della linea politica del Segretario in carica.",
          how: "• <strong>Pericolo Sfiducia (Punto 1):</strong> Se sposti il programma del partito su posizioni opposte alla sua identità storica (es. porti un partito di sinistra a destra), la Fiducia crolla! Sotto il <strong>35%</strong> la Direzione convoca un Congresso Straordinario per destituirti!"
        },
        prestige: {
          title: "👑 Reputazione (0–100)",
          val: `${getPoliticianReputation(game.leader)}/100 (${getReputationTier(getPoliticianReputation(game.leader)).label})`,
          desc: "Unico indicatore della tua credibilità politica e istituzionale presso partiti, coalizioni e Quirinale.",
          how: "• <strong>≥ 75:</strong> candidato credibile per Quirinale e Governo Tecnico; le coalizioni ti cercano.<br>• <strong>55–74:</strong> fascia normale.<br>• <strong>35–54:</strong> partiti diffidenti, trattative più dure.<br>• <strong>&lt; 35:</strong> alte cariche quasi impossibili, rischio isolamento.<br>• Inattivo: deriva lentamente verso 50."
        },
        funds: {
          title: "💶 Tesoreria di Partito (Flusso Giornaliero)",
          val: `€ ${game.funds}k`,
          desc: "Le risorse finanziarie disponibili nelle casse della tua struttura politica, aggiornate ogni giorno.",
          how: "• <strong>Entrate Giornaliere:</strong> Ogni giorno ricevi quote di tesseramento e contributi proporzionali al tuo consenso nei sondaggi (+€ 2k..8k/giorno), più il bottone <em>Tesseramento / Donazioni</em> (+€ 95k).<br>• <strong>Uscite:</strong> Investimento quotidiano Media TV/Social, apertura Circoli Regionali (€ 55k), raccolta firme Referendum (€ 45k)."
        },
        ap: {
          title: "⚡ Capitale Politico (Punti Azione — Ricarica Giornaliera)",
          val: `${game.ap} / 100 ⚡`,
          desc: "La tua energia politica e capacità di iniziativa parlamentare, regionale e mediatica.",
          how: "• <strong>Rigenerazione Giornaliera:</strong> Si ricarica automaticamente di <strong>+3 ⚡ ogni singolo giorno (+21 ⚡ a settimana)</strong> fino a un massimo di 100 ⚡.<br>• <strong>Utilizzo:</strong> Serve per cambiare i dossier del programma, depositare DDL, indire referendum, candidarsi alle Regionali e fare azioni di governo."
        },
        stability: {
          title: game.isDictatorship ? "🔥 Rischio Rivolta / Tenuta del Regime" : "🏛️ Stabilità del Governo in Carica",
          val: game.isDictatorship ? `Stabilità Regime: ${game.govStability}% • Rischio Rivolta: ${game.revoltRisk}%` : `${game.govStability}% (Premier: ${game.currentPM})`,
          desc: game.isDictatorship
            ? "In una Dittatura indica la tenuta del potere contro il rischio di un'insurrezione popolare o contro-golpe militare."
            : "Misura la solidità della maggioranza parlamentare che sostiene il Governo a Palazzo Chigi.",
          how: game.isDictatorship
            ? "• Se il consenso popolare del regime è basso e il <strong>Rischio Rivolta raggiunge il 100%</strong>, scoppia l'insurrezione nazionale e il dittatore viene rovesciato e arrestato!"
            : "• Se scende a <strong>0%</strong> (per crisi di coalizione, spread oltre 250 pt o bocciature in Aula), il Governo cade e il Presidente della Repubblica avvia le consultazioni al Quirinale!"
        },
        macro: {
          title: "📈 Spread BTP-Bund & Crescita del PIL",
          val: `Spread: ${game.spread} pt • Crescita PIL: ${game.gdp>=0?'+':''}${game.gdp}% • Deficit: ${game.budget.deficit}%`,
          desc: "Il termometro della salute economica e finanziaria dell'Italia sui mercati internazionali.",
          how: "• <strong>Spread sopra 250 pt:</strong> Scatta l'allarme mercati e i partiti al Governo perdono consenso e stabilità ogni settimana.<br>• <strong>Come migliorarlo:</strong> Contenendo il Deficit sotto il 3.0%, nominando un Ministro MEF competente, investendo in energia/infrastrutture e mantenendo buone relazioni internazionali."
        },
        legislature: {
          title: "🗳️ Calendario Elettorale & Ordinamento dello Stato",
          val: `Ordinamento: ${STATE_FORMS.find(s=>s.id===game.stateForm)?.name || game.stateForm}`,
          desc: "Indica la forma di governo vigente nella Repubblica e i giorni mancanti alle prossime Elezioni Politiche.",
          how: "• Puoi cambiare la forma di Stato (es. passare alla <strong>Repubblica Presidenziale con elezione diretta del Presidente della Repubblica</strong> o al <strong>Premierato</strong>) nella scheda <em>Governo, Stato & Golpe</em>!"
        }
      }[key];
      if (!info) return;
      document.getElementById('mTag').textContent = "GUIDA AGLI INDICATORI (PUNTO 18)";
      document.getElementById('mTitle').textContent = info.title;
      document.getElementById('mBody').innerHTML = `
        <div class="box" style="border-color:var(--gold-bd); margin-bottom:10px;">
          <div style="font-size:14px; font-weight:800; color:var(--gold-lt); margin-bottom:4px;">Valore Attuale: ${info.val}</div>
          <p style="font-size:13px; color:var(--txt);">${info.desc}</p>
        </div>
        <div class="box">
          <h4>💡 Come Funziona e Come Gestirlo</h4>
          <p style="font-size:12.5px;">${info.how}</p>
        </div>
      `;
      document.getElementById('mChoices').innerHTML = `<button class="m-btn" onclick="closeModal()"><strong>Chiudi Spiegazione</strong></button>`;
      openModal();
    }


export function closeOverlayWindow(refresh = true) {
      activeOverlayTab = null;
      const bd = document.getElementById('windowBackdrop');
      if (bd) bd.classList.remove('has-open-win');
      const sm = document.getElementById('stageMain');
      if (sm) sm.classList.remove('has-panel-open');
      ALL_WINDOW_IDS.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.classList.remove('win-open');
      });
      document.querySelectorAll('.inst-nav-btn').forEach(b => {
        b.classList.remove('is-active');
        b.removeAttribute('aria-current');
      });
      if (refresh) renderMapTab();
    }

export function showTab(rawTabId, btnEl) {
      let tabId = rawTabId;
      let targetMyPartySec = null;
      if (tabId === 'tDash') tabId = 'tPanoramica';
      else if (tabId === 'tCareer') tabId = (game.isImprisoned || game.inExile) ? 'tActions' : 'tPersonalCard';
      else if (tabId === 'tProg') { tabId = 'tMyParty'; targetMyPartySec = 'myPartySecProg'; }
      else if (tabId === 'tComm') { tabId = 'tMyParty'; targetMyPartySec = 'myPartySecComm'; }
      else if (tabId === 'tCongress') { tabId = 'tMyParty'; targetMyPartySec = 'myPartySecCongress'; }

      if (btnEl && btnEl.classList && btnEl.classList.contains('inst-nav-btn') && activeOverlayTab === tabId) {
        closeOverlayWindow();
        return;
      }
      if (!ALL_WINDOW_IDS.includes(tabId)) return;
      if (GOV_ONLY_TABS.has(tabId) && !isPlayerInGovernmentScope()) {
        return;
      }

      activeOverlayTab = tabId;
      if (tabId === 'tPanoramica') _lastPanoramicaSig = '';
      if (tabId === 'tMap' && btnEl && btnEl.classList && btnEl.classList.contains('inst-nav-btn')) {
        _regZoomSelected = null;
        renderRegionsZoomTab._lastSig = '';
      }
      if (tabId === 'tCoal' && btnEl && btnEl.classList && btnEl.classList.contains('inst-nav-btn')) {
        _selectedCoalitionId = null;
      }
      const bd = document.getElementById('windowBackdrop');
      if (bd) bd.classList.add('has-open-win');
      const sm = document.getElementById('stageMain');
      if (sm) sm.classList.add('has-panel-open');
      ALL_WINDOW_IDS.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.classList.toggle('win-open', id === tabId);
      });
      const navBtns = document.querySelectorAll('.inst-nav-btn');
      navBtns.forEach(b => {
        const match = b.getAttribute('data-tab') === tabId;
        b.classList.toggle('is-active', match);
        if (match) b.setAttribute('aria-current', 'page');
        else b.removeAttribute('aria-current');
      });
      updateAllUI();
      if (targetMyPartySec) {
        scrollMyPartySection(targetMyPartySec);
      }
    }

export function toggleAnsaDrawer(forceState, persist = true) {
      const dr = document.getElementById('ansaDrawer');
      const btn = document.getElementById('btnAnsaToggle');
      const stage = document.getElementById('centralStage');
      if (!dr) return;
      const shouldOpen = typeof forceState === 'boolean' ? forceState : dr.classList.contains('collapsed');
      dr.classList.toggle('collapsed', !shouldOpen);
      if (btn) btn.classList.toggle('active', shouldOpen);
      if (stage) stage.classList.toggle('ansa-is-collapsed', !shouldOpen);
      if (persist) {
        try {
          localStorage.setItem(ANSA_UI_STORAGE_KEY, shouldOpen ? '1' : '0');
        } catch (_) {}
      }
    }

export function initAnsaDrawerState() {
      let saved = null;
      try {
        saved = localStorage.getItem(ANSA_UI_STORAGE_KEY);
      } catch (_) {}
      if (saved === '1' || saved === '0') {
        toggleAnsaDrawer(saved === '1', false);
      } else {
        const defaultOpen = typeof window === 'undefined' ? true : window.innerWidth >= 1100;
        toggleAnsaDrawer(defaultOpen, false);
      }
    }

export function onMapRegionClick(regId) {
      game.selectedMapRegion = regId;
      _regZoomSelected = regId || null;
      renderRegionsZoomTab._lastSig = '';
      showTab('tMap');
    }

export function filterCareerPoliticiansDir(queryStr = '') {
      const listEl = document.getElementById('careerPolAlboList');
      if (!listEl) return;
      const q = String(queryStr || '').toLowerCase().trim();
      const partyById = new Map((game.parties || []).map(pt => [pt.id, pt]));
      const filtered = POLITICIANS.filter(pol => {
        if (!pol || !pol.name) return false;
        if (!q) return true;
        const curPid = (game.politicianPartyMap && game.politicianPartyMap[pol.id]) ? game.politicianPartyMap[pol.id] : pol.partyId;
        const pt = partyById.get(curPid);
        return pol.name.toLowerCase().includes(q)
          || (pol.region || '').toLowerCase().includes(q)
          || (pt && (pt.name.toLowerCase().includes(q) || pt.short.toLowerCase().includes(q)));
      }).sort((a, b) => (getPoliticianReputation(b) + (b.comp || 60)) - (getPoliticianReputation(a) + (a.comp || 60)));
      const shown = filtered.slice(0, 24);
      if (!shown.length) {
        listEl.innerHTML = `<div style="grid-column:1/-1; font-size:12px; color:var(--muted); padding:10px; text-align:center;">Nessun profilo trovato per "${String(queryStr).replace(/</g,'&lt;')}".</div>`;
        return;
      }
      listEl.innerHTML = shown.map(pol => {
        const curPid = (game.politicianPartyMap && game.politicianPartyMap[pol.id]) ? game.politicianPartyMap[pol.id] : pol.partyId;
        const pt = partyById.get(curPid);
        const indMeta = !pt ? getIndependentIdeologyMeta(pol) : null;
        const col = pt ? readablePartyColor(pt.color) : indMeta.readableColor;
        const short = pt ? pt.short : indMeta.shortBadge;
        const safeId = String(pol.id).replace(/'/g, "\\'");
        return `<button type="button" class="albo-pol-card" onclick="openPoliticianCardModal('${safeId}')">
          <span style="width:28px; height:28px; border-radius:50%; border:1.5px solid ${col}; display:inline-flex; align-items:center; justify-content:center; flex-shrink:0;">${pol.gender === 'F' ? '👩‍💼' : '👨‍💼'}</span>
          <span style="min-width:0; flex:1; display:flex; flex-direction:column;">
            <strong style="color:#fff; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${pol.name}</strong>
            <small style="color:var(--muted); font-size:10px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;"><span style="color:${col}; font-weight:800;">${short}</span> • ${pol.region || 'Nazionale'} • ${getPoliticianAge(pol)}a${pol.isDeceased ? ` • 🖤${pol.deceasedYear ? ` ${pol.deceasedYear}` : ''}` : ''}</small>
          </span>
        </button>`;
      }).join('');
    }

export function renderCareerTab() {
      renderPersonalCardTab();
    }

function renderPlayerCompassSVG(partyColor) {
      const pPol = ensurePlayerInPoliticians();
      const curC = getPoliticianCurrentCompass(pPol);
      const baseC = pPol?.baseCompass || game.leader?.baseCompass || curC;
      const econ = Math.max(-2.0, Math.min(2.0, curC.economic ?? 0.0));
      const soc = Math.max(-2.0, Math.min(2.0, curC.social ?? 0.0));
      const baseE = Math.max(-2.0, Math.min(2.0, baseC.economic ?? econ));
      const baseS = Math.max(-2.0, Math.min(2.0, baseC.social ?? soc));
      const svgX = 130 + (econ / 2.0) * 100;
      const svgY = 130 - (soc / 2.0) * 100;
      const bSvgX = 130 + (baseE / 2.0) * 100;
      const bSvgY = 130 - (baseS / 2.0) * 100;
      const moved = Math.hypot(econ - baseE, soc - baseS) >= 0.05;
      const col = readablePartyColor(partyColor || '#60a5fa');
      const gridLines = [30, 55, 80, 105, 130, 155, 180, 205, 230].map(pos =>
        `<line x1="${pos}" y1="30" x2="${pos}" y2="230" stroke="rgba(148,163,184,0.12)" stroke-width="0.6"/>` +
        `<line x1="30" y1="${pos}" x2="230" y2="${pos}" stroke="rgba(148,163,184,0.12)" stroke-width="0.6"/>`
      ).join('');
      const recentLog = (pPol?.compassLog || game.leader?.compassLog || []).slice(0, 3);
      return `
        <svg viewBox="0 0 260 260" style="width:210px; height:210px; background:#060b16; border-radius:8px; border:1px solid rgba(148,163,184,0.28);">
          <rect x="30" y="30" width="100" height="100" fill="rgba(239,68,68,0.06)" />
          <rect x="130" y="30" width="100" height="100" fill="rgba(59,130,246,0.06)" />
          <rect x="30" y="130" width="100" height="100" fill="rgba(16,185,129,0.06)" />
          <rect x="130" y="130" width="100" height="100" fill="rgba(245,158,11,0.06)" />
          ${gridLines}
          <line x1="30" y1="130" x2="230" y2="130" stroke="#64748b" stroke-width="1.2" />
          <line x1="130" y1="30" x2="130" y2="230" stroke="#64748b" stroke-width="1.2" />
          <text x="130" y="19" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="7.5" fill="#cbd5e1" font-weight="700">CONSERVATORE (+2)</text>
          <text x="130" y="248" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="7.5" fill="#cbd5e1" font-weight="700">PROGRESSISTA (-2)</text>
          <text x="30" y="122" text-anchor="start" font-family="JetBrains Mono, monospace" font-size="7" fill="#94a3b8" font-weight="700">STATO</text>
          <text x="230" y="122" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="7" fill="#94a3b8" font-weight="700">MERCATO</text>
          ${moved ? `<line x1="${bSvgX}" y1="${bSvgY}" x2="${svgX}" y2="${svgY}" stroke="rgba(253,224,71,0.5)" stroke-width="1.2" stroke-dasharray="2.5,2"/><circle cx="${bSvgX}" cy="${bSvgY}" r="3.2" fill="none" stroke="#94a3b8" stroke-width="1.2" stroke-dasharray="2,1.5"/>` : ''}
          <line x1="${svgX}" y1="${svgY}" x2="${svgX}" y2="130" stroke="${col}" stroke-width="1" stroke-dasharray="2,2" opacity="0.8"/>
          <line x1="${svgX}" y1="${svgY}" x2="130" y2="${svgY}" stroke="${col}" stroke-width="1" stroke-dasharray="2,2" opacity="0.8"/>
          <circle cx="${svgX}" cy="${svgY}" r="9" fill="none" stroke="${col}" stroke-width="1.6" />
          <circle cx="${svgX}" cy="${svgY}" r="3.8" fill="#fde047" stroke="#060b16" stroke-width="1.2" />
        </svg>
        <div style="font-family:'JetBrains Mono',monospace; font-size:10.5px; color:#cbd5e1; margin-top:6px;">
          X: <strong>${econ > 0 ? '+' : ''}${econ.toFixed(2)}</strong> &nbsp;|&nbsp; Y: <strong>${soc > 0 ? '+' : ''}${soc.toFixed(2)}</strong>
          ${moved ? `<div style="font-size:9.5px; color:#94a3b8;">Origine: X ${baseE > 0 ? '+' : ''}${baseE.toFixed(2)} | Y ${baseS > 0 ? '+' : ''}${baseS.toFixed(2)}</div>` : ''}
        </div>
        ${recentLog.length ? `<div style="margin-top:6px; text-align:left; font-size:10px; color:var(--muted); width:100%;">${recentLog.map(l => `<div>• ${l.label} (${l.dEcon >= 0 ? '+' : ''}${l.dEcon.toFixed(2)}X, ${l.dSoc >= 0 ? '+' : ''}${l.dSoc.toFixed(2)}Y)</div>`).join('')}</div>` : ''}
      `;
    }

export function renderPanoramicaTab() {
      const box = document.getElementById('cPanoramica');
      if (!box) return;

      updateCornerTrackers();

      const p = getP();
      const isInd = isPlayerIndLike(p);
      const { curTurn, getPollDelta } = getSharedPollReference();
      const partiesByPoll = [...(game.parties || [])].filter(pt => pt && !pt.isDissolved && Number(pt.poll || 0) >= 0.05).sort((a, b) => (b.poll || 0) - (a.poll || 0));

      const coalTotals = {};
      (game.parties || []).forEach(pt => {
        if (!pt.coalId || pt.coalId === 'none') return;
        if (!coalTotals[pt.coalId]) coalTotals[pt.coalId] = { poll: 0, parties: [] };
        coalTotals[pt.coalId].poll += Number(pt.poll || 0);
        coalTotals[pt.coalId].parties.push(pt);
      });
      const sortedCoals = Object.entries(coalTotals).sort((a, b) => b[1].poll - a[1].poll);
      sortedCoals.forEach(([, data]) => data.parties.sort((a, b) => (b.poll || 0) - (a.poll || 0)));

      const regions = (game.geoRegions && game.geoRegions.length === 20) ? game.geoRegions : FALLBACK_REGIONS;
      const curYear = game.date.getFullYear();
      const curMonth = game.date.getMonth() + 1;
      const myGov = getPlayerGovernorship();

      const stageMainEl = document.getElementById('stageMain');
      const winW = typeof window !== 'undefined' ? window.innerWidth : 1280;
      const stageH = (stageMainEl && stageMainEl.clientHeight > 200)
        ? stageMainEl.clientHeight
        : (typeof window !== 'undefined' ? Math.max(420, window.innerHeight - 108) : 640);
      const usableH = Math.max(260, stageH - 122);
      const bpKey = winW <= 960 ? 'sm' : (winW <= 1180 ? 'md' : 'lg');
      const minSpace = Math.max(70, (usableH - 10) * 0.50 - 124);
      const maxMinSlots = Math.max(3, Math.min(5, Math.floor(minSpace / (bpKey === 'sm' ? 22 : 25))));

      const govParties = (game.parties || []).filter(pt => pt.inGov && pt.seats > 0).sort((a, b) => (b.seats || 0) - (a.seats || 0));
      const govS = (game.parties || []).filter(pt => pt.inGov).reduce((s, pt) => s + (pt.seats || 0), 0);
      const oppS = Math.max(0, 400 - govS);
      const totalGovSeats = Math.max(1, govParties.reduce((s, pt) => s + (pt.seats || 0), 0));
      const isPresidential = game.stateForm === 'presidenziale';
      const ref = game.activeReferendum;

      const daysLeft = game.nextElectionDate instanceof Date && game.date instanceof Date
        ? Math.max(0, Math.ceil((game.nextElectionDate - game.date) / 86400000))
        : 0;

      const regSigArr = regions.map(r => {
        const g = game.governors?.[r.id] || INITIAL_GOVERNORS[r.id];
        const m = getGovernorVisualMeta(g, 'pan');
        const mLeft = ((g?.nextElectionYear || 2028) - curYear) * 12 + ((g?.nextElectionMonth || 10) - curMonth);
        return `${r.id}:${g?.partyId || ''}:${m.areaKey || ''}:${(!game.isDictatorship && mLeft <= 2) ? 'V' : ''}:${(!game.isDictatorship && (g?.approval ?? 55) <= 35) ? 'C' : ''}`;
      });

      const cabSigArr = ['interni', 'esteri', 'mef', 'difesa', 'giustizia'].map(id => {
        const c = game.cabinet?.[id];
        return `${id}:${c?.id || ''}:${c?.name || ''}:${c?.partyId || ''}`;
      });
      syncDerivedAgesInState();
      const myMin = getPlayerMinistry();

      const pollsSig = partiesByPoll.map(x => `${x.id}:${Number(x.poll || 0).toFixed(1)}:${getPollDelta(x).toFixed(1)}`).join('|');
      const restSig = JSON.stringify({
        bp: bpKey,
        mm: maxMinSlots,
        pid: p?.id,
        ind: isInd,
        pcoal: p?.coalId,
        seats: partiesByPoll.map(x => `${x.id}:${x.seats || 0}:${x.inGov ? 1 : 0}`).join('|'),
        coals: sortedCoals.map(([cid, d]) => `${cid}:${d.poll.toFixed(1)}:${d.parties.map(x => x.short).join(',')}`),
        gov: [
          game.currentPM, game.currentGovName, game.currentGovCaretaker?.regentName || '', game.currentGovCoalId, game.isTechnicalGov ? 1 : 0, game.techGovMode,
          game.isDictatorship ? 1 : 0, game.stateForm, game.chamberSpeaker?.name, game.senateSpeaker?.name,
          game.leader?.name, myMin?.ministry?.id || '', myGov?.regId || ''
        ],
        cab: cabSigArr,
        regs: regSigArr,
        indVals: [
          game.revoltRisk, game.govStability, Math.round(game.spread),
          Number(game.gdp).toFixed(1), Number(game.budget?.deficit || 0).toFixed(1),
          Number(game.budget?.debtToGDP || 0).toFixed(1), _countryIndPrev.delta
        ],
        intl: [
          game.inEU ? 1 : 0, game.inNATO ? 1 : 0, game.defenseSpendGDP,
          ref?.kind || '', ref?.treatyType || '', ref?.daysLeft || 0, ref?.yesPct ? ref.yesPct.toFixed(1) : ''
        ]
      });
      const sig = `${restSig}#${pollsSig}#${daysLeft}`;
      if (sig === _lastPanoramicaSig && box.childElementCount > 0) return;
      const canPatchInPlace = Boolean(
        box.childElementCount > 0 &&
        renderPanoramicaTab._lastRestSig === restSig &&
        document.getElementById('panPollsScroll')
      );
      _lastPanoramicaSig = sig;
      renderPanoramicaTab._lastRestSig = restSig;

      const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
      const safeAttr = (s) => String(s ?? '').replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '&quot;');

      // 1. BARRA INTERNA SINISTRA — SOPRA: CLASSIFICA PARTITI (COMPLETA E SCROLLABILE)
      const renderPanPollRow = (pt, rank, isPinned = false) => {
        const diff = getPollDelta(pt);
        const arrow = diff >= 0.05 ? '▲' : (diff <= -0.05 ? '▼' : '→');
        const arrowCol = diff >= 0.05 ? '#34d399' : (diff <= -0.05 ? '#f87171' : '#94a3b8');
        const diffTitle = Math.abs(diff) < 0.05 ? 'Invariato' : `${diff > 0 ? '+' : ''}${diff.toFixed(1)}%`;
        const isMine = !isInd && pt.id === p?.id;
        return `
          <button type="button" class="pan-row-btn ${isMine ? 'pan-row-me' : ''}" ${isMine && !isPinned ? 'data-my-party="1"' : ''} onclick="openPartyInspectorModal('${safeAttr(pt.id)}')">
            <span class="mc-row-left">
              <span class="mc-rank">${rank}.</span>
              <span class="mc-swatch" style="background:${pt.color};"></span>
              <strong style="color:${readablePartyColor(pt.color)}; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(pt.short)}</strong>
            </span>
            <span class="mc-row-right">
              <span>${Number(pt.poll || 0).toFixed(1)}%</span>
              <span class="mc-arrow" style="color:${arrowCol};" data-gtip="Variazione 7g: ${esc(diffTitle)}">${arrow}</span>
            </span>
          </button>
        `;
      };

      const myIdx = !isInd ? partiesByPoll.findIndex(x => x.id === p?.id) : -1;
      const partyRowsHtml = partiesByPoll.map((pt, idx) => renderPanPollRow(pt, idx + 1, false)).join('');
      const pinnedPartyHtml = (!isInd && myIdx >= 0)
        ? `<div id="panPollsPinned" class="pan-polls-pinned" style="display:none;"><div class="mc-sep"></div>${renderPanPollRow(partiesByPoll[myIdx], myIdx + 1, true)}</div>`
        : '';

      // Fast-path anti-sfarfallio (1.12 Parte 2): se cambia solo la lista sondaggi o i giorni a fine legislatura, aggiorna in-place senza ricostruire il DOM
      if (canPatchInPlace) {
        const legEl = document.getElementById('panLegVal');
        if (legEl) {
          const legDateStrFast = fmtShortIt(game.nextElectionDate);
          legEl.innerHTML = game.isDictatorship
            ? '<span style="color:#fca5a5;">Sospesa</span>'
            : (game.campaignActive
              ? `<span style="color:#fde047;">Urne ${game.campaignDaysRemaining || 0}g</span>`
              : `${esc(legDateStrFast)} <span class="mc-delta" style="color:var(--muted);">(${daysLeft}g)</span>`);
        }
        if (renderPanoramicaTab._lastPollsSig !== pollsSig) {
          renderPanoramicaTab._lastPollsSig = pollsSig;
          const scrollerFast = document.getElementById('panPollsScroll');
          if (scrollerFast) {
            const keepScroll = scrollerFast.scrollTop || 0;
            scrollerFast.innerHTML = partyRowsHtml;
            scrollerFast.scrollTop = keepScroll;
          }
          const pinnedEl = document.getElementById('panPollsPinned');
          if (pinnedEl && !isInd && myIdx >= 0) {
            pinnedEl.innerHTML = `<div class="mc-sep"></div>${renderPanPollRow(partiesByPoll[myIdx], myIdx + 1, true)}`;
          }
          syncPanoramicaPollsOverlay();
        }
        return;
      }
      renderPanoramicaTab._lastPollsSig = pollsSig;

      // 2. BARRA INTERNA SINISTRA — SOTTO: COALIZIONI
      const coalsTitle = isInd ? 'Apri Affiliati a un partito' : 'Apri Alleanze';
      const coalsHtml = sortedCoals.length === 0
        ? `<div class="pan-empty-note">Nessuna coalizione attiva</div>`
        : sortedCoals.map(([cid, data]) => {
            const isMyCoal = !isInd && p?.coalId && p.coalId !== 'none' && cid === p.coalId;
            const pills = data.parties.map(pt =>
              `<span class="mc-party-pill" style="color:${readablePartyColor(pt.color)}; border-color:${pt.color}66;">${esc(pt.short)}</span>`
            ).join('');
            return `
              <button type="button" class="pan-row-btn pan-row-coal ${isMyCoal ? 'pan-row-me' : ''}" onclick="onCornerCoalitionsClick()">
                <span class="pan-coal-top">
                  <span class="pan-coal-name">${esc(getCoalName(cid))}</span>
                  <span class="mc-row-right">${data.poll.toFixed(1)}%</span>
                </span>
                <span class="pan-coal-pills">${pills}</span>
              </button>
            `;
          }).join('');

      // 3. SETTORE ALTO A SINISTRA — PARLAMENTO (CAMERA DEI DEPUTATI)
      const ordSeats = [...(game.parties || [])].filter(pt => pt.seats > 0).sort((a, b) => getPartyIdeoScore(a) - getPartyIdeoScore(b));
      const seatAssign = [];
      ordSeats.forEach(pt => {
        for (let i = 0; i < pt.seats; i++) seatAssign.push(pt);
      });
      while (seatAssign.length < 400) seatAssign.push({ id: 'misto', short: 'Misto', color: '#64748b', name: 'Gruppo Misto', seats: 0 });

      const hemDots = _HEMICYCLE_COORDS.map((coord, i) => {
        const ptObj = seatAssign[i] || { id: 'misto', color: '#64748b', name: 'Gruppo Misto', seats: 0 };
        const isMineDot = !isInd && ptObj.id === p?.id;
        return `<circle cx="${coord.x}" cy="${coord.y}" r="${isMineDot ? '4.8' : '4.2'}" fill="${ptObj.color}" stroke="${isMineDot ? '#ffffff' : '#050811'}" stroke-width="${isMineDot ? '1.35' : '0.55'}" data-gtip="${esc(ptObj.name)} (${ptObj.seats || 0} seggi)"></circle>`;
      }).join('');

      const chamName = cleanPolDisplayName(game.chamberSpeaker?.name || 'Lorenzo Fontana');
      const chamMeta = resolveHolderPartyMeta(chamName, game.chamberSpeaker?.partyId, false);
      const parlMetaLine = `Camera dei Deputati · Pres. ${esc(chamName)} (${esc(chamMeta.short)})`;

      const legendItems = [...ordSeats].sort((a, b) => (b.seats || 0) - (a.seats || 0));
      if (!isInd && p && !legendItems.some(x => x.id === p.id)) {
        legendItems.push(p);
      }
      const parlLegendHtml = legendItems.map(pt => {
        const isMine = !isInd && pt.id === p?.id;
        return `<span class="pan-leg-pill ${isMine ? 'pan-pill-me' : ''}"><span style="width:6px; height:6px; border-radius:2px; background:${pt.color}; flex-shrink:0;"></span>${esc(pt.short)} ${pt.seats || 0}</span>`;
      }).join('');
      const majPct = Math.min(100, Math.max(0, (govS / 400) * 100)).toFixed(1);

      // 4. SETTORE ALTO A DESTRA — REGIONI (MINI-MAPPA 20 REGIONI — CONTEGGIO DINAMICO PER COALIZIONI ATTIVE 1.9.5)
      const regCoalCounts = new Map();
      let autRegs = 0;
      const microRegs = new Set(["Valle d'Aosta", "Molise", "Basilicata"]);
      const miniMapPaths = regions.map(r => {
        const gov = game.governors?.[r.id] || INITIAL_GOVERNORS[r.id];
        const rawCid = String(gov?.coalId || 'none').toLowerCase();
        if (rawCid && rawCid !== 'none' && game.coalitions?.[rawCid]) {
          regCoalCounts.set(rawCid, (regCoalCounts.get(rawCid) || 0) + 1);
        } else {
          autRegs++;
        }
        const mLeft = ((gov?.nextElectionYear || 2028) - curYear) * 12 + ((gov?.nextElectionMonth || 10) - curMonth);
        const isAtVote = !game.isDictatorship && mLeft <= 2;
        const isInCrisis = !game.isDictatorship && (gov?.approval ?? 55) <= 35;
        const isMyGovReg = Boolean(myGov && myGov.regId === r.id);
        const govMeta = getGovernorVisualMeta(gov, 'pan');
        const govColor = govMeta.fill;
        const govShort = govMeta.shortBadge;
        const showBadge = !microRegs.has(r.id) || isAtVote || isInCrisis || isMyGovReg;
        const badgeStroke = isAtVote ? '#fde047' : (isInCrisis ? '#ef4444' : (isMyGovReg ? '#fde047' : (govMeta.isIndependent ? govMeta.readableColor : 'rgba(255,255,255,0.45)')));
        const badgeTxt = `${r.id}: ${gov?.name || 'N/D'} (${govMeta.fullLabel})${isAtVote ? ' • AL VOTO' : (isInCrisis ? ' • IN CRISI' : '')}`;
        return `
          <g onclick="event.stopPropagation();onMapRegionClick('${safeAttr(r.id)}')">
            <path d="${r.path}" fill="${govColor}" class="reg-shape ${isAtVote ? 'reg-at-vote' : (isInCrisis ? 'reg-in-crisis' : '')}" data-gtip="${esc(badgeTxt)}"></path>
            ${showBadge ? `
              <circle cx="${r.cx}" cy="${r.cy - 3}" r="${isMyGovReg ? '11.5' : '9.8'}" fill="rgba(5,8,17,0.86)" stroke="${badgeStroke}" stroke-width="${isAtVote || isInCrisis || isMyGovReg ? '2.2' : '0.9'}" style="pointer-events:none;" />
              <text x="${r.cx}" y="${r.cy + 0.5}" text-anchor="middle" fill="${isAtVote || isMyGovReg ? '#fde047' : '#ffffff'}" font-size="8.2" font-weight="800" style="pointer-events:none;">${esc(govShort.slice(0, 4))}</text>
            ` : ''}
          </g>
        `;
      }).join('');

      // 5. SETTORE BASSO A SINISTRA — GOVERNO
      const curGovDisp = getCurrentGovernmentDisplayLabel({ withStatus: true });
      let govStatusText = `${curGovDisp} · ${govS}/400s`;
      let govStatusCls = '';
      if (game.isDictatorship) {
        govStatusText = game.dictatorshipName || 'Regime autoritario';
        govStatusCls = 'is-crisis';
      } else if (game.govStability <= 0 || game.currentGovCaretaker) {
        govStatusText = `${curGovDisp}`;
        govStatusCls = 'is-crisis';
      } else if (game.isTechnicalGov) {
        govStatusText = `${curGovDisp} · ${game.techGovMode === 'pure_tech' ? 'Tecnico' : 'Unità Naz.'}`;
        govStatusCls = 'is-tech';
      }

      const govPartiesHtml = govParties.length > 0
        ? govParties.map(pt => {
            const sharePct = Math.round(((pt.seats || 0) / totalGovSeats) * 100);
            const isMine = !isInd && pt.id === p?.id;
            return `<button type="button" class="pan-gov-pill ${isMine ? 'pan-pill-me' : ''}" style="border-color:${pt.color}99; color:${readablePartyColor(pt.color)};" onclick="event.stopPropagation();openPartyInspectorModal('${safeAttr(pt.id)}')">${esc(pt.short)} <span style="color:#ffffff;">${pt.seats}s · ${sharePct}%</span></button>`;
          }).join('')
        : `<span class="pan-empty-note" style="padding:1px 0;">Esecutivo Tecnico Indipendente (nessun gruppo di partito)</span>`;

      const leaderNorm = normPolName(game.leader?.name);
      const pmRoleLabel = game.isDictatorship ? 'Capo del Regime' : (isPresidential ? 'Presidente Esecutivo' : 'Presidente del Consiglio');
      const pmDisplayName = isPresidential ? cleanPolDisplayName(game.president?.name || 'N/D') : cleanPolDisplayName(game.currentPM || 'N/D');
      const isPlayerPM = normPolName(pmDisplayName) === leaderNorm;
      const pmClickId = isPlayerPM ? 'player_leader_pol' : pmDisplayName;
      const pmMeta = resolveHolderPartyMeta(pmDisplayName, game.isTechnicalGov && game.techGovMode === 'pure_tech' ? 'tech' : null, false);

      const minShortLabels = {
        interni: 'Interno', esteri: 'Esteri', mef: 'Economia', difesa: 'Difesa',
        giustizia: 'Giustizia', mit: 'Infrastr.', mimit: 'Imprese', lavoro: 'Lavoro',
        salute: 'Salute', cultura: 'Cultura', mase: 'Ambiente', mim: 'Istruzione',
        mur: 'Università', agricoltura: 'Agricolt.', turismo: 'Turismo'
      };
      const priorityMinIds = ['interni', 'esteri', 'mef', 'difesa', 'giustizia'];
      const chosenMinIds = priorityMinIds.slice(0, maxMinSlots);
      if (myMin?.ministry?.id && !chosenMinIds.includes(myMin.ministry.id)) {
        chosenMinIds[chosenMinIds.length - 1] = myMin.ministry.id;
      }

      const minRowsHtml = chosenMinIds.map(mId => {
        const cur = game.cabinet?.[mId] || { id: `vacant_${mId}`, name: 'Vacante', partyId: 'tech' };
        const curName = cleanPolDisplayName(cur.name || 'Vacante');
        const isMe = Boolean(cur.isPlayer || normPolName(curName) === leaderNorm);
        const clickId = isMe ? 'player_leader_pol' : (cur.id || curName);
        const isVacant = curName === 'Vacante' || String(cur.id || '').startsWith('vacant_');
        const meta = resolveHolderPartyMeta(curName, cur.partyId, false);
        return `
          <button type="button" class="pan-min-row ${isMe ? 'pan-row-me' : ''}" onclick="event.stopPropagation();${isVacant ? "showTab('tMin')" : `openPoliticianCardModal('${safeAttr(clickId)}')`}">
            <span class="pan-min-role">${esc(minShortLabels[mId] || mId)}</span>
            <span class="pan-min-name">${isMe ? 'TU · ' : ''}${esc(curName)}</span>
            <span class="mc-party-pill" style="color:${meta.readable}; border-color:${meta.color}88;">${esc(meta.short)}</span>
          </button>
        `;
      }).join('');

      // 6. SETTORE BASSO A DESTRA — INDICATORI & APPARTENENZE UE/NATO
      const d = _countryIndPrev.delta;
      const stabLabel = game.isDictatorship ? 'Rischio rivolta' : 'Stabilità gov.';
      const stabVal = game.isDictatorship ? `${Math.round(game.revoltRisk)}%` : `${Math.round(game.govStability)}%`;
      const stabDelta = fmtIndDeltaHtml(d.stab, 0, '%', Boolean(game.isDictatorship));
      const spreadDelta = fmtIndDeltaHtml(d.spread, 0, '', true);
      const gdpVal = `${Number(game.gdp) >= 0 ? '+' : ''}${Number(game.gdp).toFixed(1)}%`;
      const gdpDelta = fmtIndDeltaHtml(d.gdp, 1, '%', false);
      const defVal = `${Number(game.budget?.deficit || 0).toFixed(1)}%`;
      const defDelta = fmtIndDeltaHtml(d.deficit, 1, '%', true);
      const debtVal = `${Number(game.budget?.debtToGDP || 0).toFixed(1)}%`;
      const debtDelta = fmtIndDeltaHtml(d.debt, 1, '%', true);
      const legHtml = game.isDictatorship
        ? `Sospesa`
        : `${esc(fmtShortIt(game.nextElectionDate))} <span class="pan-ind-days">(${daysLeft}g)</span>`;

      const euProc = ref && ref.kind === 'treaty' && ref.treatyType === 'eu';
      const natoProc = ref && ref.kind === 'treaty' && ref.treatyType === 'nato';
      const euCls = euProc ? 'is-proc' : (game.inEU ? 'is-in' : 'is-out');
      const euTxt = euProc
        ? `Ref. Italexit (-${ref.daysLeft}g · SÌ ${Number(ref.yesPct || 0).toFixed(0)}%)`
        : (game.inEU ? 'Dentro (UE)' : 'Fuori (Italexit)');
      const natoCls = natoProc ? 'is-proc' : (game.inNATO ? 'is-in' : 'is-out');
      const natoTxt = natoProc
        ? `Ref. NATO (-${ref.daysLeft}g · SÌ ${Number(ref.yesPct || 0).toFixed(0)}%)`
        : (game.inNATO ? `Dentro (${game.defenseSpendGDP}% PIL)` : 'Fuori (Neutrale)');

      const prevScrollTop = document.getElementById('panPollsScroll')?.scrollTop || 0;

      box.innerHTML = `
        <div class="pan-left-col">
          <div class="pan-card" aria-label="Classifica partiti">
            <div class="pan-sec-hdr">
              <button type="button" class="pan-sec-hdr-btn" onclick="showTab('tParl')">Classifica partiti</button>
              <span class="pan-sec-sub">${game.parties.length} partiti</span>
            </div>
            <div class="pan-polls-wrap">
              <div id="panPollsScroll" class="pan-polls-scroll" tabindex="0" aria-label="Classifica completa dei partiti">${partyRowsHtml}</div>
              <div id="panPollsFade" class="pan-polls-fade" aria-hidden="true"></div>
            </div>
            ${pinnedPartyHtml}
          </div>

          <div class="pan-card" aria-label="Coalizioni">
            <div class="pan-sec-hdr">
              <button type="button" class="pan-sec-hdr-btn" onclick="onCornerCoalitionsClick()">Coalizioni</button>
              <span class="pan-sec-sub">${sortedCoals.length} attive</span>
            </div>
            <div class="pan-list">${coalsHtml}</div>
          </div>
        </div>

        <div class="pan-right-grid">
          <section class="pan-sector pan-clickable" onclick="showTab('tParl')" aria-label="Settore Parlamento">
            <div class="pan-sec-hdr">
              <button type="button" class="pan-sec-hdr-btn" onclick="event.stopPropagation();showTab('tParl')">Parlamento</button>
              <span class="pan-sec-sub">Camera dei Deputati · 400 seggi</span>
            </div>
            <div class="pan-sec-meta" id="panParlMeta">${parlMetaLine}</div>
            <div class="pan-maj-strip">
              <div class="pan-maj-labels">
                <span style="color:#6ee7b7;">Magg. ${govS}</span>
                <span style="color:#fde047;">Soglia 201</span>
                <span style="color:#fca5a5;">Opp. ${oppS}</span>
              </div>
              <div class="pan-maj-bar">
                <div class="pan-maj-fill" style="width:${majPct}%;"></div>
                <span class="pan-maj-tick"></span>
              </div>
            </div>
            <div class="pan-hemicycle-wrap">
              <svg id="panHemicycleSvg" class="pan-hemicycle-svg" viewBox="24 8 472 238" preserveAspectRatio="xMidYMid meet" aria-label="Emiciclo Camera dei Deputati">
                <line x1="260" y1="14" x2="260" y2="236" stroke="#fde047" stroke-width="1.3" stroke-dasharray="4 3" opacity="0.72" />
                ${hemDots}
                <rect x="200" y="206" width="120" height="24" rx="6" fill="rgba(7,12,24,0.92)" stroke="${govS >= 201 ? '#10b981' : '#f59e0b'}" stroke-width="1.2" />
                <text x="260" y="221" text-anchor="middle" fill="#f8fafc" font-size="9.5" font-weight="800" font-family="JetBrains Mono, monospace">CAMERA · ${govS}/400</text>
              </svg>
            </div>
            <div class="pan-parl-legend">${parlLegendHtml}</div>
          </section>

          <section class="pan-sector pan-clickable" onclick="showTab('tMap')" aria-label="Settore Regioni">
            <div class="pan-sec-hdr">
              <button type="button" class="pan-sec-hdr-btn" onclick="event.stopPropagation();showTab('tMap')">Regioni</button>
              <span class="pan-sec-sub">${(() => {
                const topCoals = [...regCoalCounts.entries()].sort((a, b) => b[1] - a[1]);
                const top2 = topCoals.slice(0, 2);
                const otherRegs = autRegs + topCoals.slice(2).reduce((s, [, cnt]) => s + cnt, 0);
                const shortLbl = (cid) => {
                  const nm = getCoalName(cid);
                  if (nm === 'Centrodestra') return 'CDX';
                  if (nm === 'Centrosinistra') return 'CSX';
                  return nm.length <= 14 ? nm : nm.split(/\s+/).slice(0, 2).join(' ');
                };
                const colFor = (cid) => {
                  const lead = getCoalLeaderParty(cid);
                  if (lead?.color) return readablePartyColor(lead.color);
                  return cid === 'cdx' ? '#60a5fa' : (cid === 'csx' ? '#f87171' : '#a78bfa');
                };
                const parts = top2.map(([cid, cnt]) => `<span style="color:${colFor(cid)};">${esc(shortLbl(cid))} ${cnt}</span>`);
                parts.push(`<span style="color:#fde047;">Aut ${otherRegs}</span>`);
                return parts.join(' · ');
              })()}</span>
            </div>
            <div class="pan-reg-map-wrap">
              <svg id="panMiniMapSvg" class="pan-mini-map-svg" viewBox="22 16 476 606" preserveAspectRatio="xMidYMid meet" aria-label="Mappa delle 20 regioni italiane">
                <defs>${buildIndGovernorSvgDefs('panIndHatch')}</defs>
                ${miniMapPaths}
              </svg>
              <div class="pan-reg-legend">
                <span><span style="color:#fde047;">●</span> Al voto</span>
                <span><span style="color:#ef4444;">●</span> Crisi</span>
                <span><span style="display:inline-block;width:9px;height:9px;border-radius:2px;vertical-align:-1px;background:repeating-linear-gradient(45deg,rgba(220,38,38,0.42) 0 2px,rgba(248,113,113,0.92) 2px 4px);border:1px solid #f87171;"></span> Ind. SX</span>
                <span><span style="display:inline-block;width:9px;height:9px;border-radius:2px;vertical-align:-1px;background:repeating-linear-gradient(45deg,rgba(100,116,139,0.45) 0 2px,rgba(203,213,225,0.92) 2px 4px);border:1px solid #cbd5e1;"></span> Ind. C</span>
                <span><span style="display:inline-block;width:9px;height:9px;border-radius:2px;vertical-align:-1px;background:repeating-linear-gradient(45deg,rgba(37,99,235,0.42) 0 2px,rgba(96,165,250,0.92) 2px 4px);border:1px solid #60a5fa;"></span> Ind. DX</span>
              </div>
            </div>
          </section>

          <section class="pan-sector pan-clickable" onclick="showTab('tMin')" aria-label="Settore Governo">
            <div class="pan-sec-hdr">
              <button type="button" class="pan-sec-hdr-btn" onclick="event.stopPropagation();showTab('tMin')">Governo</button>
              <span class="pan-status-badge ${govStatusCls}">${esc(govStatusText)}</span>
            </div>
            <div class="pan-gov-parties">${govPartiesHtml}</div>
            <button type="button" class="pan-pm-card ${isPlayerPM ? 'pan-row-me' : ''}" onclick="event.stopPropagation();openPoliticianCardModal('${safeAttr(pmClickId)}')">
              <span style="min-width:0; display:flex; flex-direction:column;">
                <span style="font-size:8.5px; font-weight:800; color:var(--party-readable); text-transform:uppercase; letter-spacing:0.05em;">${esc(pmRoleLabel)}</span>
                <strong style="font-size:12px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${isPlayerPM ? 'TU · ' : ''}${esc(pmDisplayName)}</strong>
              </span>
              <span class="mc-party-pill" style="color:${pmMeta.readable}; border-color:${pmMeta.color}88;">${esc(pmMeta.short)}</span>
            </button>
            <div class="pan-min-list">${minRowsHtml}</div>
          </section>

          <section class="pan-sector" aria-label="Settore Indicatori">
            <div class="pan-sec-hdr">
              <button type="button" class="pan-sec-hdr-btn" onclick="showTab('tGov')">Indicatori</button>
              <span class="pan-sec-sub">${esc(getStateFormLabel())}</span>
            </div>
            <div class="pan-ind-grid">
              <button type="button" class="pan-ind-cell" onclick="showTab('tMin')">
                <span class="pan-ind-lbl">${stabLabel}</span>
                <span class="pan-ind-val-row"><span class="pan-ind-val">${stabVal}</span>${stabDelta}</span>
              </button>
              <button type="button" class="pan-ind-cell" onclick="showTab('tMin')">
                <span class="pan-ind-lbl">Fine legislatura</span>
                <span class="pan-ind-val pan-ind-date" id="panLegVal">${legHtml}</span>
              </button>
              <button type="button" class="pan-ind-cell" onclick="showTab('tGov')">
                <span class="pan-ind-lbl">Spread</span>
                <span class="pan-ind-val-row"><span class="pan-ind-val">${Math.round(game.spread)} pt</span>${spreadDelta}</span>
              </button>
              <button type="button" class="pan-ind-cell" onclick="showTab('tGov')">
                <span class="pan-ind-lbl">Crescita PIL</span>
                <span class="pan-ind-val-row"><span class="pan-ind-val">${gdpVal}</span>${gdpDelta}</span>
              </button>
              <button type="button" class="pan-ind-cell" onclick="showTab('tGov')">
                <span class="pan-ind-lbl">Deficit / PIL</span>
                <span class="pan-ind-val-row"><span class="pan-ind-val">${defVal}</span>${defDelta}</span>
              </button>
              <button type="button" class="pan-ind-cell" onclick="showTab('tGov')">
                <span class="pan-ind-lbl">Debito / PIL</span>
                <span class="pan-ind-val-row"><span class="pan-ind-val">${debtVal}</span>${debtDelta}</span>
              </button>
            </div>
            <div class="pan-intl-row">
              <button type="button" class="pan-intl-btn ${euCls}" onclick="showTab('tForeign')">
                <span class="pan-intl-lbl">UE</span>
                <span class="pan-intl-val" style="color:${euProc ? '#fde68a' : (game.inEU ? '#6ee7b7' : '#fca5a5')};">${esc(euTxt)}</span>
              </button>
              <button type="button" class="pan-intl-btn ${natoCls}" onclick="showTab('tForeign')">
                <span class="pan-intl-lbl">NATO</span>
                <span class="pan-intl-val" style="color:${natoProc ? '#fde68a' : (game.inNATO ? '#7dd3fc' : '#fca5a5')};">${esc(natoTxt)}</span>
              </button>
            </div>
          </section>
        </div>
      `;

      const scroller = document.getElementById('panPollsScroll');
      if (scroller) {
        if (prevScrollTop > 0) scroller.scrollTop = prevScrollTop;
        scroller.addEventListener('scroll', syncPanoramicaPollsOverlay, { passive: true });
        syncPanoramicaPollsOverlay();
      }
    }

export function renderPollsTab() {
      const box = document.getElementById('cPolls');
      if (!box) return;
      updateCornerTrackers();
      const p = getP();
      const isInd = isPlayerIndLike(p);
      const { getPollDelta } = getSharedPollReference();

      // Filtra fuori partiti morti o a 0.0%
      const activeParties = (game.parties || []).filter(pt => pt && !pt.isDissolved && Number(pt.poll || 0) >= 0.05);

      // Isteresi anti-sfarfallio sui sorpassi a velocità alta: mantiene l'ordine precedente se il distacco è < 0.05%
      const prevOrder = renderPollsTab._lastOrderMap || new Map();
      const sorted = [...activeParties].sort((a, b) => {
        const diff = (Number(b.poll || 0) - Number(a.poll || 0));
        if (Math.abs(diff) >= 0.05) return diff;
        const ia = prevOrder.has(a.id) ? prevOrder.get(a.id) : 999;
        const ib = prevOrder.has(b.id) ? prevOrder.get(b.id) : 999;
        if (ia !== ib) return ia - ib;
        return diff || String(a.id).localeCompare(String(b.id));
      });
      const nextOrderMap = new Map();
      sorted.forEach((pt, idx) => nextOrderMap.set(pt.id, idx));
      renderPollsTab._lastOrderMap = nextOrderMap;

      const pollsSig = sorted.map(pt => {
        const d = getPollDelta(pt);
        const arrowKey = d >= 0.05 ? '+' : (d <= -0.05 ? '-' : '=');
        return `${pt.id}:${Number(pt.poll || 0).toFixed(1)}:${arrowKey}:${pt.leader || ''}:${pt.coalId || 'none'}`;
      }).join('|') + `#${p?.id || 'ind'}`;
      if (renderPollsTab._lastSig === pollsSig && box.childElementCount > 0) return;
      renderPollsTab._lastSig = pollsSig;

      const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
      const safeAttr = (s) => String(s ?? '').replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '&quot;');
      const maxPoll = Math.max(10, Number(sorted[0]?.poll || 30));

      const renderRow = (pt, rank) => {
        const diff = getPollDelta(pt);
        const arrow = diff >= 0.05 ? '▲' : (diff <= -0.05 ? '▼' : '→');
        const arrowCol = diff >= 0.05 ? '#34d399' : (diff <= -0.05 ? '#f87171' : '#94a3b8');
        const diffTxt = Math.abs(diff) < 0.05 ? '0.0%' : `${diff > 0 ? '+' : ''}${diff.toFixed(1)}%`;
        const isMine = !isInd && pt.id === p?.id;
        const barPct = Math.max(2, Math.min(100, (Number(pt.poll || 0) / maxPoll) * 100));
        const coalLabel = (pt.coalId && pt.coalId !== 'none') ? getCoalName(pt.coalId) : 'Autonomo';
        const leaderName = cleanPolDisplayName(pt.leader || 'N/D');
        const readableCol = readablePartyColor(pt.color);
        const logoHtml = pt.customLogoCfg
          ? renderCustomPartyLogoSVG(pt.customLogoCfg, pt.short, pt.color)
          : getPartySVG(pt.id, pt.short, pt.color);

        return `
          <button type="button" class="polls-v12-row is-major ${isMine ? 'is-mine' : ''}" onclick="openPartyInspectorModal('${safeAttr(pt.id)}')" data-gtip="Var. 7g: ${esc(diffTxt)} · Seggi: ${pt.seats || 0}">
            <span class="polls-v12-rank">${rank}.</span>
            <span class="polls-v12-logo">${logoHtml}</span>
            <span class="polls-v12-name-wrap">
              <span class="polls-v12-fullname" style="color:${readableCol};">${esc(pt.name)}</span>
              <span class="polls-v12-short" style="color:${readableCol};">${esc(pt.short)}</span>
            </span>
            <span class="polls-v12-leader">${esc(leaderName)}</span>
            <span class="polls-v12-coal">${esc(coalLabel)}</span>
            <span class="polls-v12-bar-wrap"><span class="polls-v12-bar-fill" style="width:${barPct.toFixed(1)}%; background:${pt.color};"></span></span>
            <span class="polls-v12-pct">${Number(pt.poll || 0).toFixed(1)}%</span>
            <span class="polls-v12-arrow" style="color:${arrowCol};">${arrow}</span>
          </button>
        `;
      };

      box.innerHTML = `
        <div class="polls-v12-hdr">
          <span>Classifica nazionale in tempo reale · <strong>${sorted.length} partiti</strong></span>
          <span>Tendenza frecce: ultimi <strong>${ARROW_WINDOW_DAYS} giorni</strong> · Clicca un partito per il dossier</span>
        </div>
        <div class="polls-v12-list">
          ${sorted.map((pt, i) => renderRow(pt, i + 1)).join('')}
        </div>
      `;
    }

export function scrollMyPartySection(sectionId) {
      const el = document.getElementById(sectionId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      document.querySelectorAll('.myparty-v12-tab').forEach(btn => {
        btn.classList.toggle('btn-gold', btn.getAttribute('data-sec') === sectionId);
      });
    }

export function renderMyPartyTab() {
      const box = document.getElementById('cMyParty');
      if (!box) return;
      const p = getP();
      const isInd = isPlayerIndLike(p);
      if (isInd) {
        box.innerHTML = `<div class="box"><p>Attualmente sei Indipendente. Usa <strong>Affiliati a un partito</strong> o <strong>Fonda un partito</strong> nella categoria Partiti.</p></div>`;
        return;
      }
      const coalName = getCoalName(p.coalId);
      const coalMembers = p.coalId && p.coalId !== 'none' ? game.parties.filter(x => x.coalId === p.coalId) : [p];
      const coalSeats = coalMembers.reduce((s, x) => s + (x.seats || 0), 0);
      const coalPoll = coalMembers.reduce((s, x) => s + (x.poll || 0), 0);
      const drift = computePartyDrift(p);
      const factions = p.factions || [
        { name:`Area Maggioritaria (${p.leader})`, leader:p.leader, share:58, desc:"Corrente guida della segreteria." },
        { name:p.wingName||"Area Riformista", leader:p.wingLeader||"Capocorrente", share:28, desc:"Principale corrente interna." },
        { name:"Circoli Territoriali", leader:"Amministratori Locali", share:14, desc:"Base militante regionale." }
      ];
      const partyPols = POLITICIANS.filter(x => {
        if (!x || x.isDeceased) return false;
        const curPid = (game.politicianPartyMap && game.politicianPartyMap[x.id]) ? game.politicianPartyMap[x.id] : x.partyId;
        return curPid === p.id;
      });
      const logoSvg = p.customLogoCfg ? renderCustomPartyLogoSVG(p.customLogoCfg, p.short, p.color) : getPartySVG(p.id, p.short, p.color);

      box.innerHTML = `
        <div id="myPartyNavBar" style="position:sticky; top:0; z-index:8; display:flex; gap:6px; flex-wrap:wrap; padding:8px 10px; margin-bottom:12px; background:rgba(9,14,26,0.94); border:1px solid var(--bd); border-radius:10px;">
          <button type="button" class="btn btn-gold myparty-v12-tab" data-sec="myPartySecHeader" style="font-size:11.5px; padding:5px 11px;" onclick="scrollMyPartySection('myPartySecHeader')">🏛️ Testata &amp; Struttura</button>
          <button type="button" class="btn myparty-v12-tab" data-sec="myPartySecProg" style="font-size:11.5px; padding:5px 11px;" onclick="scrollMyPartySection('myPartySecProg')">📜 Programma</button>
          <button type="button" class="btn myparty-v12-tab" data-sec="myPartySecComm" style="font-size:11.5px; padding:5px 11px;" onclick="scrollMyPartySection('myPartySecComm')">📣 Comunicazione</button>
          <button type="button" class="btn myparty-v12-tab" data-sec="myPartySecCongress" style="font-size:11.5px; padding:5px 11px;" onclick="scrollMyPartySection('myPartySecCongress')">🗳️ Congressi e primarie</button>
        </div>

        <section id="myPartySecHeader" style="scroll-margin-top:54px;">
          <div class="box" style="border-color:${p.color}; margin-bottom:12px;">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:12px; flex-wrap:wrap;">
              <div style="display:flex; align-items:center; gap:12px;">
                <div style="width:48px; height:48px; flex-shrink:0;">${logoSvg}</div>
                <div>
                  <div style="font-size:10px; font-weight:900; color:var(--gold-lt); letter-spacing:0.8px;">SCHEDA UFFICIALE DEL PARTITO • ${coalName.toUpperCase()}</div>
                  <h3 style="margin:2px 0; font-size:20px; color:${readablePartyColor(p.color)};">${p.name} (${p.short})</h3>
                  <div style="font-size:11.5px; color:var(--muted);">
                    Segretario: <strong style="color:#fff;">${polLink(p.leader, `${p.leader} (${p.leaderAge}a)`)}</strong> •
                    Ruolo tuo: <strong style="color:#fff;">${getPlayerPartyRoleLabel(p)}</strong> •
                    Collocazione: <strong>${getIdeoLabel(getPartyIdeoScore(p))}</strong>
                  </div>
                </div>
              </div>
              <div style="text-align:right; background:var(--bg-2); padding:8px 14px; border-radius:9px; border:1px solid ${p.color};">
                <div style="font-size:18px; font-weight:900; color:#fff; font-family:'JetBrains Mono',monospace;">${p.poll.toFixed(1)}%</div>
                <div style="font-size:11px; color:var(--muted);">${p.seats} Deputati su 400</div>
              </div>
            </div>
          </div>

          <table class="dossier-table" style="margin-bottom:12px;">
            <tr><th>Segretario Nazionale</th><td>${polLink(p.leader, `${p.leader} (${p.leaderAge}a)`)}</td></tr>
            <tr><th>Capocorrente / Ala</th><td>${p.wingLeader ? polLink(p.wingLeader, p.wingLeader) : 'N/D'}</td></tr>
            <tr><th>Area Ideologica</th><td>${getIdeoLabel(getPartyIdeoScore(p))} (${getPartyIdeoScore(p)})</td></tr>
            <tr><th>Coalizione</th><td>${coalName} (${coalPoll.toFixed(1)}% • ${coalSeats}/400 seggi)</td></tr>
            <tr><th>Collocazione Aula</th><td style="color:${p.inGov ? '#34d399' : '#f87171'};">${p.inGov ? 'Maggioranza di Governo' : 'Opposizione Parlamentare'}</td></tr>
            <tr><th>Sondaggio / Seggi</th><td style="font-family:'JetBrains Mono',monospace;">${p.poll.toFixed(1)}% • ${p.seats} / 400 Deputati</td></tr>
            <tr><th>Coesione / Fiducia</th><td style="font-family:'JetBrains Mono',monospace;">Coesione ${p.cohesion || 78}% • Fiducia Segr. ${p.leaderTrust || 78}% • Scostamento Statuto ${drift} <button type="button" class="btn" style="padding:1px 6px; font-size:10px; margin-left:6px;" onclick="explainKPI('trust')">ⓘ</button></td></tr>
            <tr><th>Radicamento / Corrente</th><td style="font-family:'JetBrains Mono',monospace;">Radicamento ${Math.round(p.orgStrength || 60)}/100 • Forza tua corrente ${game.leader.internalSupport}% <button type="button" class="btn" style="padding:1px 6px; font-size:10px; margin-left:6px;" onclick="explainKPI('internal')">ⓘ</button></td></tr>
          </table>

          <div class="box" style="background:rgba(15,23,42,0.75); border:1px solid ${p.inGov ? 'rgba(16,185,129,0.5)' : 'rgba(56,189,248,0.4)'}; margin-bottom:12px; padding:10px 12px;">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
              <div>
                <span style="font-size:10.5px; font-weight:900; color:var(--muted); text-transform:uppercase;">Coalizione Attuale:</span>
                <strong style="color:var(--gold-lt); font-size:13px; margin-left:6px;">${coalName}</strong>
                <span style="font-size:11px; color:var(--muted); margin-left:6px;">(${coalPoll.toFixed(1)}% • ${coalSeats}/400 seggi)</span>
              </div>
              <div style="display:flex; gap:6px; flex-wrap:wrap;">
                <button type="button" class="btn" style="font-size:11px;" onclick="showTab('tTreasury')">Tesoreria</button>
                <button type="button" class="btn" style="font-size:11px;" onclick="showTab('tCoal')">Alleanze</button>
                ${!game.isImprisoned && !game.isRetired ? `<button type="button" class="btn btn-r" style="font-size:11px;" onclick="internalPartyAction('go_ind')">Lascia ${p.short} e diventa Indipendente</button>` : ''}
              </div>
            </div>
            <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap; margin-top:8px; font-size:11px;">
              <span style="color:var(--muted);">Forze della Coalizione:</span>
              ${coalMembers.map(cm => `
                <span style="cursor:pointer; display:inline-flex; align-items:center; gap:4px; background:var(--bg-0); border:1px solid ${cm.color}88; padding:2px 7px; border-radius:5px; font-weight:800; color:${readablePartyColor(cm.color)};" onclick="openPartyInspectorModal('${cm.id}')">
                  ${cm.short} <span style="color:#fff; font-weight:600;">(${cm.poll.toFixed(1)}% • ${cm.seats}s)</span>
                </span>
              `).join('')}
            </div>
          </div>

          <div class="grid2" style="margin-bottom:16px;">
            <div class="box" style="margin-bottom:0;">
              <h4 style="color:var(--gold-lt); margin-bottom:8px;">Correnti Interne di ${p.short} (${factions.length})</h4>
              <div style="display:flex; flex-direction:column; gap:6px;">
                ${factions.map((f, idx) => `
                  <div style="background:var(--bg-1); padding:8px 10px; border-radius:7px; border-left:3px solid ${idx===0?p.color:(idx===1?'#fde047':'#38bdf8')}; font-size:11.5px;">
                    <div style="display:flex; justify-content:space-between;">
                      <strong>${f.name} — <em>${polLink(f.leader)}</em></strong>
                      <strong style="color:var(--gold-lt); font-family:'JetBrains Mono',monospace;">${f.share}%</strong>
                    </div>
                    <div style="font-size:10.5px; color:var(--muted); margin-top:2px;">${f.desc}</div>
                  </div>
                `).join('')}
              </div>
            </div>

            <div class="box" style="margin-bottom:0;">
              <h4 style="color:var(--gold-lt); margin-bottom:8px;">Esponenti, Ministri &amp; Dirigenti (${partyPols.length})</h4>
              <div style="display:flex; flex-wrap:wrap; gap:5px; max-height:240px; overflow-y:auto; padding-right:4px;">
                ${partyPols.map(pol => {
                  const off = getPersonCurrentOffice(pol, null, false);
                  return `<span style="background:var(--bg-1); border:1px solid var(--bd); padding:3px 7px; border-radius:6px; font-size:11px; color:#fff; cursor:pointer;" onclick="openPoliticianCardModal('${pol.id}')">${pol.name} (${pol.age}a)${off ? ` • <strong style="color:var(--gold-lt);">${off}</strong>` : ''}</span>`;
                }).join('')}
              </div>
            </div>
          </div>
        </section>

        <section id="myPartySecProg" style="scroll-margin-top:54px; margin-bottom:16px; padding-top:8px; border-top:1px solid var(--bd);">
          <h3 style="margin:0 0 10px 0; color:var(--gold-lt); font-size:16px;">📜 Programma del Partito</h3>
          <div id="myPartyProgSlot"></div>
        </section>

        <section id="myPartySecComm" style="scroll-margin-top:54px; margin-bottom:16px; padding-top:8px; border-top:1px solid var(--bd);">
          <h3 style="margin:0 0 10px 0; color:var(--gold-lt); font-size:16px;">📣 Comunicazione &amp; Campagna</h3>
          <div id="myPartyCommSlot"></div>
        </section>

        <section id="myPartySecCongress" style="scroll-margin-top:54px; padding-top:8px; border-top:1px solid var(--bd);">
          <h3 style="margin:0 0 10px 0; color:var(--gold-lt); font-size:16px;">🗳️ Congressi e Primarie</h3>
          <div id="myPartyCongressSlot"></div>
        </section>
      `;

      renderProgTab(document.getElementById('myPartyProgSlot'));
      renderCommTab(document.getElementById('myPartyCommSlot'));
      renderCongressTab(document.getElementById('myPartyCongressSlot'));
    }

export function renderCongressTab(targetEl = null) {
      const box = targetEl || document.getElementById('myPartyCongressSlot') || document.getElementById('cCongress');
      if (!box) return;
      const p = getP();
      const isInd = isPlayerIndLike(p);
      if (isInd) {
        box.innerHTML = `<div class="box"><p>I congressi di partito sono disponibili solo quando fai parte di un partito politico.</p></div>`;
        return;
      }
      const isSec = (game.partyRole === 'secretary');
      const drift = computePartyDrift(p);
      const turnsSinceLast = game.turn - (game.lastCongressTurn || -365);
      const congCdLeft = Math.max(0, 180 - turnsSinceLast);
      const factions = p.factions || [
        { name:`Area Maggioritaria (${p.leader})`, leader:p.leader, share:58, desc:"Corrente guida del partito." },
        { name:p.wingName||"Area Riformista", leader:p.wingLeader||"Capocorrente", share:28, desc:"Principale corrente interna." },
        { name:"Circoli Territoriali", leader:"Amministratori Locali", share:14, desc:"Base militante regionale." }
      ];
      const regCands = Object.entries(game.governors || {}).filter(([, g]) => g?.customCandidate && g.customCandidate.partyId === p.id);

      box.innerHTML = `
        <div class="grid2" style="margin-bottom:12px;">
          <div class="box" style="margin-bottom:0; border-color:var(--gold-bd);">
            <h4 style="color:var(--gold-lt);">Stato Congressuale di ${p.name}</h4>
            <table class="dossier-table" style="margin-bottom:10px;">
              <tr><th>Segretario in carica</th><td>${polLink(p.leader)} (${p.leaderAge}a)</td></tr>
              <tr><th>Tuo ruolo interno</th><td>${getPlayerPartyRoleLabel(p)}</td></tr>
              <tr><th>Prossimo Congresso Ord.</th><td>${p.nextCongYear || 2028} ${congCdLeft > 0 ? `(vincolo 180g: -${congCdLeft}g)` : '(convocabile)'}</td></tr>
              <tr><th>Forza tua Corrente</th><td><strong style="color:#34d399;">${game.leader.internalSupport}%</strong> (51% vince Congresso · 68% sblocca Straordinario)</td></tr>
              <tr><th>Fiducia Base nel Segr.</th><td><strong style="color:${(p.leaderTrust||78)<=42?'#f87171':'#fde047'};">${p.leaderTrust || 78}%</strong> (<= 42% sblocca Straordinario · <= 35% sfiducia)</td></tr>
              <tr><th>Coesione / Scostamento</th><td>Coesione ${p.cohesion || 78}% · Scostamento Statuto ${drift}</td></tr>
            </table>
            ${!game.isImprisoned && !game.isRetired ? `
              <div style="display:flex; gap:6px; flex-wrap:wrap;">
                <button type="button" class="btn btn-m" onclick="internalPartyAction('build_faction')">Raduna Circoli Corrente (€ 25k · 20 Cap. pol. → +8%)</button>
                ${!isSec ? `
                  <button type="button" class="btn btn-w" onclick="internalPartyAction('challenge_congress')">Convoca Congresso contro ${p.leader} (35 Cap. pol.)</button>
                ` : `
                  <button type="button" class="btn" onclick="internalPartyAction('pacify')">Patto coi Capicorrente (20 Cap. pol. → +10% Coes.)</button>
                  ${drift >= 0.45 ? `<button type="button" class="btn btn-w" onclick="launchIdeologicalConstituent()">Costituente Ideologica (45 Cap. pol. · 70% Corr.)</button>` : ''}
                `}
                <button type="button" class="btn btn-r" onclick="internalPartyAction('split')">Guida una Scissione (40 Cap. pol.)</button>
              </div>
            ` : `<div style="font-size:11.5px; color:var(--muted);">Azioni congressuali sospese nello stato attuale.</div>`}
          </div>

          <div class="box" style="margin-bottom:0;">
            <h4 style="color:var(--gold-lt);">Equilibrio delle ${factions.length} Correnti</h4>
            <div style="display:flex; flex-direction:column; gap:7px;">
              ${factions.map((f, idx) => `
                <div style="background:var(--bg-1); padding:8px 10px; border-radius:7px; border-left:3px solid ${idx===0?p.color:(idx===1?'#fde047':'#38bdf8')}; font-size:12px;">
                  <div style="display:flex; justify-content:space-between; margin-bottom:4px;">
                    <strong>${f.name} — ${polLink(f.leader)}</strong>
                    <strong style="color:var(--gold-lt);">${f.share}%</strong>
                  </div>
                  <div class="p-bar" style="height:6px; margin-bottom:4px;"><div class="p-fill" style="width:${f.share}%; background:${idx===0?p.color:(idx===1?'#fde047':'#38bdf8')};"></div></div>
                  <div style="font-size:10.5px; color:var(--muted);">${f.desc}</div>
                </div>
              `).join('')}
            </div>
          </div>
        </div>

        <div class="box" style="margin-bottom:0;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
            <h4 style="margin:0; color:var(--gold-lt);">Primarie &amp; Candidature Regionali Designate (${regCands.length})</h4>
            <button type="button" class="btn" style="font-size:11px;" onclick="showTab('tMap')">Gestisci nelle Regioni</button>
          </div>
          ${regCands.length > 0 ? `
            <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(210px, 1fr)); gap:7px;">
              ${regCands.map(([regId, g]) => {
                const safeReg = regId.replace(/'/g, "\\'");
                return `
                  <div style="background:var(--bg-1); border:1px solid var(--bd); border-radius:7px; padding:7px 9px; font-size:11.5px; cursor:pointer;" onclick="onMapRegionClick('${safeReg}')">
                    <div style="font-weight:800; color:var(--gold-lt);">${regId}</div>
                    <div style="color:#fff;">${g.customCandidate.name}</div>
                    <div style="font-size:10px; color:var(--muted);">Voto: ${g.nextElectionMonth}/${g.nextElectionYear}</div>
                  </div>
                `;
              }).join('')}
            </div>
          ` : `<p style="font-size:12px;">Nessun candidato governatore designato per ${p.short}. Apri <strong>Regioni</strong> per designare i candidati.</p>`}
        </div>
      `;
    }

export function renderTreasuryTab() {
      const box = document.getElementById('cTreasury');
      if (!box) return;
      const p = getP();
      const isSuperPartesPres = Boolean(game.president.isPlayer && game.stateForm !== 'presidenziale');
      const isInd = isPlayerIndLike(p);
      const s = game.commStrategy;
      const fedGovRegs = (game.stateForm === 'federale' && game.governors)
        ? Object.values(game.governors).filter(g => g && (g.isPlayer || (p.id !== 'ind' && g.partyId === p.id))).length
        : 0;
      const fedDailyBonus = Math.min(5, fedGovRegs);
      const dailyInc = ((game.partyRole === 'independent' || game.president.isPlayer) ? 2 : Math.max(2, Math.round((14 + p.poll * 1.4) / 7))) + fedDailyBonus;
      const dailySpend = (game.partyRole === 'independent' || game.president.isPlayer) ? 0 : Math.round((s.weeklyBudget || 0) / 7);
      const dailyNet = dailyInc - dailySpend;

      box.innerHTML = `
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(200px, 1fr)); gap:12px; margin-bottom:14px;">
          <div class="box" style="margin-bottom:0; border-color:#10b981;">
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <span style="font-size:10.5px; text-transform:uppercase; color:var(--muted); font-weight:800;">Disponibilità Attuale</span>
              <button type="button" class="btn" style="padding:1px 6px; font-size:10px;" onclick="explainKPI('funds')">ⓘ</button>
            </div>
            <div style="font-size:24px; font-weight:900; color:#34d399; font-family:'JetBrains Mono',monospace; margin-top:4px;">€ ${Math.round(game.funds)}k</div>
            <div style="font-size:11px; color:var(--muted);">${isInd ? 'Cassa personale disponibile' : `Cassa nazionale di ${p.name}`}</div>
          </div>

          <div class="box" style="margin-bottom:0;">
            <span style="font-size:10.5px; text-transform:uppercase; color:var(--muted); font-weight:800;">Entrate Stimate</span>
            <div style="font-size:22px; font-weight:900; color:#34d399; font-family:'JetBrains Mono',monospace; margin-top:4px;">+€ ${dailyInc}k / giorno</div>
            <div style="font-size:11px; color:var(--muted);">+€ ${dailyInc * 7}k / settimana${fedDailyBonus > 0 ? ` (incl. +€ ${fedDailyBonus}k federalismo)` : ''}</div>
          </div>

          <div class="box" style="margin-bottom:0;">
            <span style="font-size:10.5px; text-transform:uppercase; color:var(--muted); font-weight:800;">Spese Media Giornaliere</span>
            <div style="font-size:22px; font-weight:900; color:${dailySpend>0?'#f87171':'#cbd5e1'}; font-family:'JetBrains Mono',monospace; margin-top:4px;">-€ ${dailySpend}k / giorno</div>
            <div style="font-size:11px; color:var(--muted);">${isInd ? 'Nessuna spesa media ricorrente' : `Budget media: € ${s.weeklyBudget}k / settimana`}</div>
          </div>

          <div class="box" style="margin-bottom:0; border-color:${dailyNet>=0?'rgba(16,185,129,0.5)':'rgba(239,68,68,0.5)'};">
            <span style="font-size:10.5px; text-transform:uppercase; color:var(--muted); font-weight:800;">Saldo Netto Giornaliero</span>
            <div style="font-size:22px; font-weight:900; color:${dailyNet>=0?'#34d399':'#f87171'}; font-family:'JetBrains Mono',monospace; margin-top:4px;">${dailyNet>=0?'+':''}€ ${dailyNet}k / giorno</div>
            <div style="font-size:11px; color:var(--muted);">${dailyNet>=0?'Bilancio in attivo':'Attenzione: cassa in calo'}</div>
          </div>
        </div>

        <div class="grid2">
          <div class="box" style="margin-bottom:0;">
            <h4 style="color:var(--gold-lt);">Finanziamenti &amp; Controllo Spese</h4>
            ${!isInd ? `
              <div style="margin-bottom:12px;">
                <label style="font-size:11.5px; color:var(--gold-lt); font-weight:700; display:block; margin-bottom:4px;">
                  Investimento Media Settimanale: € <strong id="lblTreasBudW">${s.weeklyBudget}</strong>k (€ <span id="lblTreasBudD">${(s.weeklyBudget / 7).toFixed(1)}</span>k/giorno)
                </label>
                <input type="range" min="0" max="80" step="0.5" value="${s.weeklyBudget}" ${game.isImprisoned||game.isRetired?'disabled':''} oninput="game.commStrategy.weeklyBudget=parseFloat(this.value); document.getElementById('lblTreasBudW').innerText=this.value; document.getElementById('lblTreasBudD').innerText=(parseFloat(this.value)/7).toFixed(1);" onchange="renderTreasuryTab()" />
              </div>
            ` : ''}
            ${game.isImprisoned ? `<p style="color:#fca5a5;">Detenuto a Rebibbia: raccolta fondi ordinaria sospesa.</p>` : (game.isRetired ? `<p style="color:#fcd34d;">Modalità Spettatore attiva.</p>` : `
              <div style="display:flex; flex-direction:column; gap:7px;">
                ${!isSuperPartesPres ? `<button type="button" class="btn btn-m" onclick="orgAct('funds')">Campagna Tesseramento &amp; Donazioni (25 Cap. politico → +€ 95k)</button>` : ''}
                <button type="button" class="btn" onclick="indAction('cernobbio')">Intervento al Forum di Cernobbio (25 Cap. politico → +€ 40k · +2 Reputazione)</button>
                ${game.inExile ? `<button type="button" class="btn btn-w" onclick="exileAction('diaspora')">Sostegno Economico della Diaspora (18 Cap. politico → +€ 40k)</button>` : ''}
              </div>
            `)}
          </div>

          <div class="box" style="margin-bottom:0;">
            <h4 style="color:var(--gold-lt);">Tariffario Operazioni Politiche</h4>
            <table class="dossier-table">
              <tr><th>Comizio Regionale</th><td>€ 15k · 22 Cap. politico</td></tr>
              <tr><th>Raduno Circoli Corrente</th><td>€ 25k · 20 Cap. politico</td></tr>
              <tr><th>Confronto TV (Campagna)</th><td>€ 40k · 25 Cap. politico</td></tr>
              <tr><th>Raccolta Firme Referendum</th><td>${game.stateForm==='assembleare'?'€ 20k · 15 Cap. politico':'€ 45k · 30 Cap. politico'}</td></tr>
              <tr><th>Sedi Provinciali Regionali</th><td>€ 55k · 25 Cap. politico</td></tr>
              <tr><th>Chiusura Piazza San Giovanni</th><td>€ 65k · 30 Cap. politico</td></tr>
              <tr><th>Fondazione Nuovo Partito</th><td>€ 80k · 35 Cap. politico</td></tr>
            </table>
          </div>
        </div>
      `;
    }

export function renderFoundPartyTab() {
      const box = document.getElementById('cFoundParty');
      if (!box) return;
      const isSuperPartesPres = Boolean(game.president.isPlayer && game.stateForm !== 'presidenziale');
      const hasFunds = game.funds >= 80;
      const hasAp = game.ap >= 35;

      box.innerHTML = `
        <div class="box" style="border-color:var(--party-border); max-width:760px; margin:0 auto;">
          <h4 style="color:var(--gold-lt); margin-bottom:8px;">Costituente per la Fondazione di un Nuovo Partito Politico</h4>
          <p style="margin-bottom:12px;">
            Fonda una nuova forza politica nazionale con nome, sigla, collocazione ideologica e simbolo personalizzato tramite il <strong>Logo Builder</strong>.
            Il nuovo partito parte dallo <strong>0.4%</strong> nei sondaggi nazionali con <strong>18 dirigenti</strong>, <strong>3 correnti interne</strong> e <strong>52 settimane</strong> di tutela iniziale.
          </p>
          <table class="dossier-table" style="margin-bottom:14px;">
            <tr><th>Tesoreria richiesta</th><td>€ 80k — Disponibili: <strong style="color:${hasFunds?'#34d399':'#f87171'};">€ ${Math.round(game.funds)}k</strong></td></tr>
            <tr><th>Capitale Politico richiesto</th><td>35 — Disponibili: <strong style="color:${hasAp?'#34d399':'#f87171'};">${Math.round(game.ap)}</strong></td></tr>
            <tr><th>Orientamento di partenza</th><td>${getIdeoLabel(game.leader.personalIdeo)} (${game.leader.personalIdeo}/4.0)</td></tr>
          </table>
          ${isSuperPartesPres ? `
            <div class="box" style="border-color:var(--gold); background:rgba(212,175,55,0.12); margin-bottom:10px;">
              <p style="margin-bottom:8px;"><strong>Incompatibilità costituzionale:</strong> come Presidente della Repubblica neutrale non puoi fondare partiti politici durante il settennato al Quirinale.</p>
              <button type="button" class="btn btn-r" onclick="openResignationModal()">Rassegna Dimissioni dal Quirinale</button>
            </div>
          ` : (game.isImprisoned ? `
            <p style="color:#fca5a5;">Sei detenuto a Rebibbia: torna in libertà dalla schermata <strong>Azioni</strong> prima di fondare un partito.</p>
          ` : (game.isRetired ? `
            <p style="color:#fcd34d;">Sei in Modalità Spettatore: rientra in politica dalla <strong>Scheda personale</strong>.</p>
          ` : `
            <button type="button" class="btn-gold" onclick="indAction('found_party')">Avvia Costituente e Logo Builder (€ 80k · 35 Cap. politico)</button>
          `))}
        </div>
      `;
    }

let _joinPartyFilterQuery = '';
export function filterJoinPartyList(queryStr = '') {
      _joinPartyFilterQuery = String(queryStr || '');
      renderJoinPartyGridOnly();
    }

function renderJoinPartyGridOnly() {
      const gridEl = document.getElementById('joinPartyGrid');
      if (!gridEl) return;
      const q = _joinPartyFilterQuery.toLowerCase().trim();
      const myIdeo = game.leader.compass?.ideoScore ?? game.leader.personalIdeo ?? 2.0;
      const isSuperPartesPres = Boolean(game.president.isPlayer && game.stateForm !== 'presidenziale');
      const list = [...(game.parties || [])]
        .filter(pt => {
          if (!pt || pt.isDissolved) return false;
          // Parte 3 (1.12): mostra solo i partiti che al momento accetterebbero l'indipendente (distanza ideologica <= 1.85)
          const dist = Math.abs(myIdeo - getPartyIdeoScore(pt));
          if (dist > 1.85) return false;
          return !q || pt.name.toLowerCase().includes(q) || pt.short.toLowerCase().includes(q) || (pt.area || '').toLowerCase().includes(q);
        })
        .sort((a, b) => Math.abs(myIdeo - getPartyIdeoScore(a)) - Math.abs(myIdeo - getPartyIdeoScore(b)));

      if (!list.length) {
        gridEl.innerHTML = `<div style="grid-column:1/-1; color:var(--muted); text-align:center; padding:14px;">${q ? `Nessun partito compatibile trovato per "${_joinPartyFilterQuery.replace(/</g,'&lt;')}".` : 'Nessun partito attivo accetterebbe al momento la tua affiliazione per distanza ideologica.'}</div>`;
        return;
      }

      gridEl.innerHTML = list.map(target => {
        const tIdeo = getPartyIdeoScore(target);
        const dist = +(Math.abs(myIdeo - tIdeo)).toFixed(2);
        const isDistBlocked = dist > 1.85;
        const canJoin = !isSuperPartesPres && !game.isImprisoned && !game.inExile && !game.isRetired && !isDistBlocked;
        return `
          <div class="box" style="margin-bottom:0; border-color:${canJoin ? 'rgba(16,185,129,0.45)' : 'var(--bd)'};">
            <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:6px;">
              <div style="display:flex; align-items:center; gap:9px; min-width:0; cursor:pointer;" onclick="openPartyInspectorModal('${target.id}')">
                <div style="width:30px; height:30px; flex-shrink:0;">${getPartySVG(target.id, target.short, target.color)}</div>
                <div style="min-width:0;">
                  <strong style="color:${readablePartyColor(target.color)}; font-size:13px; display:block; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${target.name} (${target.short})</strong>
                  <div style="font-size:10.5px; color:var(--muted);">Segr. ${polLink(target.leader)} · ${target.poll.toFixed(1)}% (${target.seats}s)</div>
                </div>
              </div>
            </div>
            <div style="font-size:11px; color:var(--muted); margin-bottom:8px;">
              Area: <strong>${target.area}</strong> · Polo: <strong>${getCoalName(target.coalId)}</strong> · Distanza ideologica: <strong style="color:${isDistBlocked?'#f87171':'#34d399'};">${dist}</strong>
            </div>
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              <button type="button" class="btn" style="flex:1; font-size:11px;" onclick="openPartyInspectorModal('${target.id}')">Scheda partito</button>
              ${canJoin ? `
                <button type="button" class="btn btn-m" style="flex:1; font-size:11px;" onclick="joinPartyAsMember('${target.id}')">Affiliati (30 Cap. pol.)</button>
              ` : `
                <button type="button" class="btn" style="flex:1; font-size:10.5px;" disabled>${isSuperPartesPres ? 'Quirinale neutrale' : (game.isImprisoned ? 'Detenuto' : (game.inExile ? 'In esilio' : (game.isRetired ? 'Ritirato' : 'Incompatibile')))}</button>
              `}
            </div>
          </div>
        `;
      }).join('');
    }

export function renderJoinPartyTab() {
      const box = document.getElementById('cJoinParty');
      if (!box) return;
      const myIdeo = game.leader.compass?.ideoScore ?? game.leader.personalIdeo ?? 2.0;
      const isSuperPartesPres = Boolean(game.president.isPlayer && game.stateForm !== 'presidenziale');
      box.innerHTML = `
        <div class="box" style="margin-bottom:12px; border-color:var(--party-border);">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
            <div>
              <h4 style="color:var(--gold-lt); margin-bottom:3px;">Affiliazione a un Partito Politico</h4>
              <p style="margin:0;">
                Orientamento personale: <strong>${getIdeoLabel(myIdeo)} (${myIdeo.toFixed(2)}/4.0)</strong> ·
                Elenco filtrato ai soli partiti che al momento accetterebbero la tua adesione (distanza ideologica <strong>≤ 1.85</strong> · costo <strong>30 Cap. politico</strong>, ingresso come Capocorrente al 42%).
                ${isSuperPartesPres ? ' <strong style="color:var(--gold-lt);">Come Presidente della Repubblica neutrale non puoi tesserarti senza prima dimetterti.</strong>' : ''}
              </p>
            </div>
            <input type="search" value="${_joinPartyFilterQuery.replace(/"/g,'&quot;')}" placeholder="Filtra partiti per nome o area..." oninput="filterJoinPartyList(this.value)" style="max-width:260px; padding:6px 11px; font-size:12px;" />
          </div>
        </div>
        <div id="joinPartyGrid" class="grid3"></div>
      `;
      renderJoinPartyGridOnly();
    }

export function renderPersonalCardTab() {
      const box = document.getElementById('cPersonalCard');
      if (!box) return;
      const p = getP();
      const isSuperPartesPres = Boolean(game.president?.isPlayer && game.stateForm !== 'presidenziale');
      const isInd = isPlayerIndLike(p);
      const indMetaSelf = isInd ? getIndependentIdeologyMeta('player_leader_pol') : null;
      const curOffice = getPersonCurrentOffice(game.leader.name) || (isInd ? (isSuperPartesPres ? 'Presidente della Repubblica (neutrale)' : indMetaSelf.fullLabel) : `${getPlayerPartyRoleLabel(p)} (${p.short})`);
      const partyColor = isInd ? '#e2e8f0' : p.color;

      box.innerHTML = `
        ${game.isImprisoned ? `
          <div class="box" style="border:2px solid #ef4444; background:rgba(153,27,27,0.25); margin-bottom:12px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
            <div>
              <strong style="color:#fca5a5;">STATO DI DETENZIONE — CARCERE DI REBIBBIA</strong>
              <div style="font-size:12px; color:#e2e8f0;">Pena residua: <strong>${game.prisonDaysLeft} giorni</strong> (${game.prisonReason || 'Art. 283 c.p.'}).</div>
            </div>
            <button type="button" class="btn btn-w" onclick="showTab('tActions')">Apri Azioni da Rebibbia</button>
          </div>
        ` : ''}
        ${game.inExile ? `
          <div class="box" style="border:2px solid #38bdf8; background:rgba(14,116,144,0.25); margin-bottom:12px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
            <div>
              <strong style="color:#7dd3fc;">STATO DI ESILIO POLITICO — ${(game.exileHost || 'ESTERO').toUpperCase()}</strong>
              <div style="font-size:12px; color:#e2e8f0;">Mandato di arresto attivo in Italia.</div>
            </div>
            <button type="button" class="btn btn-w" onclick="showTab('tActions')">Apri Azioni da Esule</button>
          </div>
        ` : ''}
        ${game.isRetired ? `
          <div class="box" style="border:1.5px solid #f59e0b; background:rgba(245,158,11,0.14); margin-bottom:12px;">
            <strong style="color:#fcd34d;">MODALITÀ SPETTATORE ATTIVA:</strong> ti sei ritirato dalla vita politica attiva. Puoi rientrare in qualsiasi momento qui sotto.
          </div>
        ` : ''}

        <div class="grid2" style="margin-bottom:12px;">
          <div class="box" style="margin-bottom:0; border-color:var(--party-border);">
            <h4 style="color:var(--gold-lt); margin-bottom:8px;">Profilo Personale</h4>
            <table class="dossier-table" style="margin-bottom:12px;">
              <tr><th>Nome e Cognome</th><td><strong>${game.leader.name}</strong></td></tr>
              <tr><th>Età / Regione</th><td>${game.leader.age} anni · ${game.leader.region}</td></tr>
              <tr><th>Appartenenza</th><td>${isInd ? `<strong style="color:${indMetaSelf.readableColor};">${indMetaSelf.fullLabel} (${indMetaSelf.shortBadge})</strong>` : `${p.name} (${p.short})`}</td></tr>
              <tr><th>Ruolo / Carica</th><td style="color:var(--gold-lt);">${curOffice}</td></tr>
              <tr><th>Orientamento</th><td>${getIdeoLabel(game.leader.personalIdeo)} (${game.leader.personalIdeo}/4.0)</td></tr>
              <tr><th>Reputazione</th><td style="font-family:'JetBrains Mono',monospace;"><strong style="color:#d8b4fe;">${getPoliticianReputation(game.leader)}/100</strong> <span style="font-size:11px; color:${getReputationTier(getPoliticianReputation(game.leader)).color}; margin-left:4px;">${getReputationTier(getPoliticianReputation(game.leader)).label}</span> <button type="button" class="btn" style="padding:1px 6px; font-size:10px; margin-left:6px;" onclick="explainKPI('prestige')">ⓘ</button></td></tr>
              <tr><th>Capitale Politico</th><td style="font-family:'JetBrains Mono',monospace;"><strong style="color:#60a5fa;">${Math.round(game.ap)} / 100</strong> (+3/giorno)</td></tr>
              ${!isInd ? `<tr><th>Forza Corrente</th><td style="font-family:'JetBrains Mono',monospace;"><strong style="color:#34d399;">${game.leader.internalSupport}%</strong></td></tr>` : ''}
            </table>

            <div style="display:flex; gap:7px; flex-wrap:wrap;">
              <button type="button" class="btn btn-r" onclick="openResignationModal()">Rassegna Dimissioni</button>
              <button type="button" class="btn ${game.isRetired ? 'btn-m' : 'btn-w'}" onclick="togglePoliticalRetirement()">
                ${game.isRetired ? 'Rientra nella Vita Politica Attiva' : 'Ritirati dalla Politica (Spettatore)'}
              </button>
              <button type="button" class="btn" onclick="openPoliticianCardModal('player_leader_pol')">Dossier Tecnico Completo</button>
              <button type="button" class="btn" onclick="openTutorialModal()">Manuale di Gioco</button>
            </div>
          </div>

          <div class="box" style="margin-bottom:0; text-align:center; display:flex; flex-direction:column; align-items:center; justify-content:center;">
            <h4 style="color:var(--party-readable); margin-bottom:8px;">Bussola Politica Personale 2D</h4>
            ${renderPlayerCompassSVG(partyColor)}
          </div>
        </div>
      `;
    }

function renderCareerAndPartyHistoryBlocks(polOrIdOrName, isInactive = false) {
  const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const history = getPoliticianBiographyHistory(polOrIdOrName);
  const partyHist = getPoliticianPartyHistory(polOrIdOrName);
  const isOngoingRe = /(?:\(Dal\s+\d{4}\)|[–-]in carica\))$/i;

  const cvHtml = (history && history.length > 0)
    ? history.map(h => {
        const isCurrent = !isInactive && isOngoingRe.test(String(h));
        return `<li style="color:${isCurrent ? 'var(--gold-lt)' : '#e2e8f0'}; font-weight:${isCurrent ? '800' : '500'};">${esc(h)}</li>`;
      }).join('')
    : `<li style="color:var(--muted); font-style:italic;">Nessun incarico istituzionale registrato.</li>`;

  const partyHtml = (partyHist && partyHist.length > 0)
    ? partyHist.map(entry => {
        const period = entry.endDateStr
          ? `${entry.startDateStr} – ${entry.endDateStr}`
          : `${entry.startDateStr} – attuale`;
        const ptObj = (game.parties || []).find(pt => pt.id === entry.partyId);
        const col = ptObj ? readablePartyColor(ptObj.color) : '#cbd5e1';
        const isCur = !entry.endDateStr && !isInactive;
        return `<li style="color:${isCur ? '#f8fafc' : '#cbd5e1'};"><strong style="color:${col};">${esc(entry.partyName)} (${esc(entry.partyShort)})</strong> — <span style="font-size:11px; color:var(--muted);">${esc(period)}</span>${entry.reason ? `<span style="font-size:11px; color:var(--muted);"> · ${esc(entry.reason)}</span>` : ''}</li>`;
      }).join('')
    : `<li style="color:var(--muted); font-style:italic;">Nessuna appartenenza registrata.</li>`;

  return {
    cvHtml,
    partyHtml,
    combinedHtml: `
      <div class="box" style="margin-bottom:8px;">
        <h4 style="color:var(--gold-lt); margin-bottom:4px;">Curriculum istituzionale</h4>
        <ul style="margin:0; padding-left:18px; font-size:11.5px; line-height:1.6;">${cvHtml}</ul>
      </div>
      <div class="box" style="margin-bottom:8px;">
        <h4 style="color:var(--gold-lt); margin-bottom:4px;">Storia partitica</h4>
        <ul style="margin:0; padding-left:18px; font-size:11.5px; line-height:1.6;">${partyHtml}</ul>
      </div>
    `
  };
}

export function renderCareerHistoryTab() {
      const box = document.getElementById('cCareerHistory');
      if (!box) return;
      const offices = getPlayerOfficesList();
      const blocks = renderCareerAndPartyHistoryBlocks('player_leader_pol', Boolean(game.isDead || game.isRetired));

      const ambitions = [
        { title: 'Segretario Nazionale', req: 'Vincere Congresso (≥ 51% delegati)', ok: game.partyRole === 'secretary', detail: `Forza corrente: ${game.leader.internalSupport}%` },
        { title: 'Presidente di Regione', req: 'Candidatura e vittoria alle elezioni regionali', ok: Boolean(getPlayerGovernorship()), detail: getPlayerGovernorship() ? `In carica (${getPlayerGovernorship().regId})` : 'Designabile in Regioni' },
        { title: 'Presidente del Senato', req: 'Età ≥ 40 anni e maggioranza', ok: game.leader.age >= 40, detail: `Età attuale: ${game.leader.age} anni` },
        { title: 'Governo Tecnico (Indip.)', req: 'Reputazione ≥ 75', ok: getPoliticianReputation(game.leader) >= 75, detail: `Reputazione attuale: ${getPoliticianReputation(game.leader)}/100` },
        { title: 'Presidente della Repubblica', req: 'Età ≥ 50 anni', ok: game.leader.age >= 50, detail: `Età attuale: ${game.leader.age} anni` }
      ];

      box.innerHTML = `
        <div class="grid2" style="margin-bottom:12px;">
          <div class="box" style="margin-bottom:0;">
            <h4 style="color:var(--gold-lt);">Incarichi Attuali (${offices.length})</h4>
            ${offices.length > 0 ? `
              <div style="display:flex; flex-direction:column; gap:7px; margin-bottom:10px;">
                ${offices.map(off => `
                  <div style="background:var(--bg-1); border:1px solid var(--party-border); border-radius:8px; padding:8px 10px;">
                    <strong style="color:#fff; font-size:12.5px;">${off.label}</strong>
                    <div style="font-size:11px; color:var(--muted); margin-top:2px;">${off.desc}</div>
                  </div>
                `).join('')}
              </div>
              <button type="button" class="btn btn-r" style="font-size:11px;" onclick="openResignationModal()">Gestisci Dimissioni</button>
            ` : `<p>Nessuna carica istituzionale o di segreteria attiva in questo momento.</p>`}
            <div style="margin-top:10px; font-size:11.5px; color:var(--muted);">
              Mandati Premier registrati: <strong>${game.premierTermsServed || 0}</strong> · Mandati Quirinale registrati: <strong>${game.presTermsServed || 0}</strong>
            </div>
          </div>

          <div style="display:flex; flex-direction:column; gap:8px;">
            <div class="box" style="margin-bottom:0;">
              <h4 style="color:var(--gold-lt); margin-bottom:4px;">Curriculum istituzionale</h4>
              <ul style="margin:0; padding-left:18px; font-size:12px; line-height:1.65;">${blocks.cvHtml}</ul>
            </div>
            <div class="box" style="margin-bottom:0;">
              <h4 style="color:var(--gold-lt); margin-bottom:4px;">Storia partitica</h4>
              <ul style="margin:0; padding-left:18px; font-size:12px; line-height:1.65;">${blocks.partyHtml}</ul>
            </div>
          </div>
        </div>

        <div class="box" style="margin-bottom:0;">
          <h4 style="color:var(--gold-lt); margin-bottom:8px;">Ambizioni &amp; Requisiti Costituzionali</h4>
          <div class="grid3">
            ${ambitions.map(a => `
              <div style="background:var(--bg-1); border:1px solid ${a.ok ? 'rgba(16,185,129,0.45)' : 'var(--bd)'}; border-radius:8px; padding:9px 11px;">
                <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
                  <strong style="color:#fff; font-size:12.5px;">${a.title}</strong>
                  <span style="font-size:10px; font-weight:800; color:${a.ok ? '#34d399' : '#94a3b8'};">${a.ok ? 'IDONEO' : 'IN CORSO'}</span>
                </div>
                <div style="font-size:11px; color:var(--muted); margin-top:3px;">${a.req}</div>
                <div style="font-size:10.5px; color:var(--gold-lt); margin-top:4px;">${a.detail}</div>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }

export function renderRelationsTab() {
      const box = document.getElementById('cRelations');
      if (!box) return;
      const p = getP();
      const isInd = isPlayerIndLike(p);
      const myIdeo = game.leader.personalIdeo ?? 2.0;

      const allies = isInd
        ? [...game.parties].sort((a, b) => Math.abs(myIdeo - getPartyIdeoScore(a)) - Math.abs(myIdeo - getPartyIdeoScore(b))).slice(0, 5)
        : game.parties.filter(pt => pt.id !== p.id && ((p.coalId !== 'none' && pt.coalId === p.coalId) || getPairRel(p.id, pt.id) >= 65)).sort((a, b) => getPairRel(p.id, b.id) - getPairRel(p.id, a.id)).slice(0, 6);

      const rivals = isInd
        ? [...game.parties].sort((a, b) => Math.abs(myIdeo - getPartyIdeoScore(b)) - Math.abs(myIdeo - getPartyIdeoScore(a))).slice(0, 5)
        : game.parties.filter(pt => pt.id !== p.id && ((p.vetoes || []).includes(pt.id) || getBetrayal(p.id, pt.id) || getPairRel(p.id, pt.id) <= 40)).sort((a, b) => getPairRel(p.id, a.id) - getPairRel(p.id, b.id)).slice(0, 6);

      box.innerHTML = `
        <div class="box" style="margin-bottom:12px;">
          <h4 style="color:var(--gold-lt); margin-bottom:8px;">Vertici Istituzionali della Repubblica</h4>
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(210px, 1fr)); gap:8px;">
            <div style="background:var(--bg-1); border:1px solid rgba(212,175,55,0.35); border-radius:8px; padding:8px 10px;">
              <div style="font-size:10px; color:var(--gold-lt); font-weight:800; text-transform:uppercase;">Presidente della Repubblica</div>
              <div style="font-size:13px; font-weight:800; color:#fff; margin-top:2px;">${polLink(game.president.name)}</div>
              <div style="font-size:11px; color:var(--muted);">Fiducia Quirinale: ${game.president.trust}%</div>
            </div>
            <div style="background:var(--bg-1); border:1px solid var(--bd); border-radius:8px; padding:8px 10px;">
              <div style="font-size:10px; color:#7dd3fc; font-weight:800; text-transform:uppercase;">Presidente del Consiglio</div>
              <div style="font-size:13px; font-weight:800; color:#fff; margin-top:2px;">${polLink(game.currentPM)}</div>
              <div style="font-size:11px; color:var(--muted);">Stabilità Esecutivo: ${game.govStability}%</div>
            </div>
            <div style="background:var(--bg-1); border:1px solid var(--bd); border-radius:8px; padding:8px 10px;">
              <div style="font-size:10px; color:#94a3b8; font-weight:800; text-transform:uppercase;">Presidente del Senato</div>
              <div style="font-size:13px; font-weight:800; color:#fff; margin-top:2px;">${polLink(game.senateSpeaker?.id || 'larussa', game.senateSpeaker?.name || 'Ignazio La Russa')}</div>
              <div style="font-size:11px; color:var(--muted);">Palazzo Madama</div>
            </div>
            <div style="background:var(--bg-1); border:1px solid var(--bd); border-radius:8px; padding:8px 10px;">
              <div style="font-size:10px; color:#94a3b8; font-weight:800; text-transform:uppercase;">Presidente della Camera</div>
              <div style="font-size:13px; font-weight:800; color:#fff; margin-top:2px;">${polLink(game.chamberSpeaker?.id || 'fontana_l', game.chamberSpeaker?.name || 'Lorenzo Fontana')}</div>
              <div style="font-size:11px; color:var(--muted);">Montecitorio</div>
            </div>
          </div>
        </div>

        <div class="grid2" style="margin-bottom:12px;">
          <div class="box" style="margin-bottom:0; border-color:rgba(16,185,129,0.35);">
            <h4 style="color:#34d399; margin-bottom:8px;">${isInd ? 'Interlocutori Affini' : 'Alleati &amp; Rapporti Positivi'}</h4>
            <div style="display:flex; flex-direction:column; gap:6px;">
              ${allies.length > 0 ? allies.map(pt => {
                const rel = isInd ? Math.max(0, Math.round(100 - Math.abs(myIdeo - getPartyIdeoScore(pt)) * 25)) : getPairRel(p.id, pt.id);
                return `
                  <div style="display:flex; justify-content:space-between; align-items:center; background:var(--bg-1); padding:7px 9px; border-radius:7px; font-size:12px;">
                    <span>${polLink(pt.leader)} <span style="color:${readablePartyColor(pt.color)}; font-weight:800; cursor:pointer;" onclick="openPartyInspectorModal('${pt.id}')">(${pt.short})</span></span>
                    <strong style="color:#34d399; font-family:'JetBrains Mono',monospace;">${isInd ? 'Affinità ' : 'Rel. '}${rel}%</strong>
                  </div>
                `;
              }).join('') : `<p style="font-size:12px;">Nessun alleato diretto al momento.</p>`}
            </div>
          </div>

          <div class="box" style="margin-bottom:0; border-color:rgba(239,68,68,0.35);">
            <h4 style="color:#f87171; margin-bottom:8px;">Rivali, Veti &amp; Avversari</h4>
            <div style="display:flex; flex-direction:column; gap:6px;">
              ${!isInd && (game.partyRole === 'member' ? p.leader : p.wingLeader) ? `
                <div style="display:flex; justify-content:space-between; align-items:center; background:rgba(245,158,11,0.10); border:1px solid rgba(245,158,11,0.35); padding:7px 9px; border-radius:7px; font-size:12px;">
                  <span>Rivale interno: ${polLink(game.partyRole === 'member' ? p.leader : p.wingLeader)} (${p.short})</span>
                  <strong style="color:#fde047;">Congresso</strong>
                </div>
              ` : ''}
              ${rivals.length > 0 ? rivals.map(pt => {
                const bet = !isInd ? getBetrayal(p.id, pt.id) : null;
                const rel = isInd ? Math.max(0, Math.round(100 - Math.abs(myIdeo - getPartyIdeoScore(pt)) * 25)) : getPairRel(p.id, pt.id);
                return `
                  <div style="display:flex; justify-content:space-between; align-items:center; background:var(--bg-1); padding:7px 9px; border-radius:7px; font-size:12px;">
                    <span>${polLink(pt.leader)} <span style="color:${readablePartyColor(pt.color)}; font-weight:800; cursor:pointer;" onclick="openPartyInspectorModal('${pt.id}')">(${pt.short})</span></span>
                    <strong style="color:#f87171; font-family:'JetBrains Mono',monospace;">${bet ? 'Rancore' : `Rel. ${rel}%`}</strong>
                  </div>
                `;
              }).join('') : `<p style="font-size:12px;">Nessun veto o rivalità critica attiva.</p>`}
            </div>
          </div>
        </div>

        <div class="box dossier-albo-box" style="margin-top:0; margin-bottom:0;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
            <h4 style="margin:0; color:var(--party-readable);">Albo Anagrafico dei Politici della Repubblica (${POLITICIANS.length} Profili)</h4>
            <input type="search" placeholder="Filtra per nome, partito o regione..." oninput="filterCareerPoliticiansDir(this.value)" style="max-width:280px; padding:6px 11px; font-size:12px;" />
          </div>
          <div id="careerPolAlboList" class="albo-grid"></div>
        </div>
      `;
      filterCareerPoliticiansDir('');
    }

export function renderActionsTab() {
      const box = document.getElementById('cActions');
      if (!box) return;
      const p = getP();
      const isSuperPartesPres = Boolean(game.president.isPlayer && game.stateForm !== 'presidenziale');
      const isInd = isPlayerIndLike(p);
      const isSec = (game.partyRole === 'secretary' && !isSuperPartesPres);
      syncDerivedAgesInState();
      const myMin = getPlayerMinistry();
      const usedToday = Array.isArray(game.turnActionsUsed) ? game.turnActionsUsed.length : 0;

      if (game.isImprisoned) {
        box.innerHTML = `
          <div class="box" style="border:2px solid #ef4444; background:linear-gradient(135deg, rgba(153,27,27,0.30), rgba(15,18,30,0.95));">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
              <h4 style="color:#fca5a5; margin:0;">STATO DI DETENZIONE — CARCERE DI REBIBBIA (ROMA)</h4>
              <span style="background:#ef4444; color:#fff; font-weight:900; font-size:11px; padding:3px 10px; border-radius:99px;">
                Pena residua: ${game.prisonDaysLeft} giorni (~${(game.prisonDaysLeft/365).toFixed(1)} anni)
              </span>
            </div>
            <p style="margin-bottom:12px;">
              Detenuto per <strong>${game.prisonReason || 'Art. 283 c.p. — Tentato Colpo di Stato'}</strong>. Capitale politico disponibile: <strong>${Math.round(game.ap)} / 100</strong>.
            </p>
            <div class="grid2">
              <button type="button" class="btn btn-m" onclick="prisonAction('memoir')">Scrivi "Memoriale Politico da Rebibbia" (20 Cap. pol. → +2 Rep., -120g)</button>
              <button type="button" class="btn" onclick="prisonAction('appeal')">Ricorso in Cassazione / CEDU (€ 25k · 30 Cap. pol. → -365g)</button>
              <button type="button" class="btn btn-w" onclick="showTab('tQuirinale')">Vai al Quirinale per chiedere la Grazia →</button>
              <button type="button" class="btn btn-r" onclick="prisonAction('escape')">Piano di Evasione &amp; Fuga all'Estero (€ 45k · 45 Cap. pol.)</button>
            </div>
          </div>
        `;
        return;
      }

      if (game.inExile) {
        box.innerHTML = `
          <div class="box" style="border:2px solid #38bdf8; background:linear-gradient(135deg, rgba(14,116,144,0.35), rgba(15,23,42,0.95));">
            <h4 style="color:#7dd3fc; margin-bottom:8px;">ESILIO POLITICO — ${(game.exileHost || 'ESTERO').toUpperCase()}</h4>
            <p style="margin-bottom:12px;">Capitale politico disponibile: <strong>${Math.round(game.ap)} / 100</strong>. Azioni disponibili dall'esilio:</p>
            <div class="grid2">
              <button type="button" class="btn btn-m" onclick="exileAction('broadcast')">Comizio Clandestino &amp; Streaming Web (15 Cap. pol. → +1 Rep.)</button>
              <button type="button" class="btn" onclick="exileAction('diaspora')">Sostegno Economico della Diaspora (18 Cap. pol. → +€ 40k)</button>
              <button type="button" class="btn btn-w" onclick="exileAction('diplomacy')">Udienza Diplomatica Governo Ospitante (22 Cap. pol. → +12 Rel.)</button>
              <button type="button" class="btn" onclick="exileAction('amnesty')">Istanza di Riabilitazione &amp; Amnistia al Quirinale (35 Cap. pol.)</button>
            </div>
          </div>
        `;
        return;
      }

      if (game.isRetired) {
        box.innerHTML = `
          <div class="box" style="border-color:#f59e0b; max-width:640px; margin:0 auto; text-align:center;">
            <h4 style="color:#fcd34d;">Modalità Spettatore Attiva</h4>
            <p style="margin-bottom:12px;">Le azioni politiche personali sono sospese finché resti ritirato a vita privata.</p>
            <button type="button" class="btn btn-m" onclick="togglePoliticalRetirement()">Rientra nella Vita Politica Attiva</button>
          </div>
        `;
        return;
      }

      box.innerHTML = `
        <div class="box" style="margin-bottom:12px; border-color:var(--party-border); display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
          <div>
            <div style="font-size:10.5px; text-transform:uppercase; color:var(--muted); font-weight:800;">Capitale Politico Personale</div>
            <div style="font-size:20px; font-weight:900; color:#60a5fa; font-family:'JetBrains Mono',monospace;">${Math.round(game.ap)} / 100 <span style="font-size:11.5px; color:var(--muted); font-weight:600;">(+3 al giorno)</span></div>
          </div>
          <div style="display:flex; gap:8px; align-items:center;">
            <span style="font-size:11.5px; color:var(--muted);">Azioni svolte oggi: <strong style="color:#fff;">${usedToday}</strong></span>
            <button type="button" class="btn" style="padding:3px 9px; font-size:11px;" onclick="explainKPI('ap')">ⓘ Dettagli</button>
          </div>
        </div>

        <div class="grid2" style="margin-bottom:12px;">
          <div class="box" style="margin-bottom:0;">
            <h4 style="color:var(--gold-lt); margin-bottom:8px;">Dichiarazioni &amp; Iniziative</h4>
            <div style="display:flex; flex-direction:column; gap:7px;">
              <button type="button" class="btn btn-m" onclick="indAction('saggio')">Pubblica Saggio Programmatico (20 Cap. pol. → +1 Reputazione)</button>
              <button type="button" class="btn" onclick="indAction('cernobbio')">Intervento al Forum di Cernobbio (25 Cap. pol. → +2 Reputazione · +€ 40k)</button>
              ${!isSuperPartesPres ? `<button type="button" class="btn" onclick="orgAct('cred')">Conferenza Programmatica Nazionale (30 Cap. pol. → +1 Rep. e Cred.)</button>` : ''}
              ${game.campaignActive && !isSuperPartesPres ? `
                <button type="button" class="btn btn-w" onclick="campAct('duello')">Confronto Finale su Rai 1 (€ 40k · 25 Cap. pol.)</button>
                <button type="button" class="btn btn-m" onclick="campAct('piazza')">Chiusura a Piazza San Giovanni (€ 65k · 30 Cap. pol.)</button>
              ` : ''}
            </div>
          </div>

          <div class="box" style="margin-bottom:0;">
            <h4 style="color:var(--gold-lt); margin-bottom:8px;">Incontri &amp; Prerogative Istituzionali</h4>
            <div style="display:flex; flex-direction:column; gap:7px;">
              ${!game.isDictatorship ? `
                <button type="button" class="btn" onclick="showTab('tQuirinale')">Vai alla schermata Quirinale →</button>
              ` : ''}
              ${myMin ? `
                <button type="button" class="btn btn-m" onclick="playerMinistryAction('directive')">Direttiva Ministeriale (${myMin.ministry.name.split(' (')[0]} · 18 Cap. pol.)</button>
                <button type="button" class="btn btn-w" onclick="playerMinistryAction('funds')">Sblocca Fondi &amp; Cantieri (€ 25k · 20 Cap. pol.)</button>
                <button type="button" class="btn" onclick="playerMinistryAction('media')">Conferenza Stampa al Ministero (14 Cap. pol.)</button>
              ` : ''}
              ${!myMin && !game.president.isPlayer && game.isDictatorship ? `<p style="font-size:12px;">Le azioni esecutive del Regime sono disponibili in <strong>Economia</strong>.</p>` : ''}
            </div>
          </div>
        </div>

        <div class="box" style="margin-bottom:0;">
          <h4 style="color:var(--gold-lt); margin-bottom:8px;">Manovre Politiche Personali</h4>
          ${!isInd ? `
            <div style="display:flex; gap:7px; flex-wrap:wrap;">
              <button type="button" class="btn btn-m" onclick="internalPartyAction('build_faction')">Raduna i Circoli della Corrente (€ 25k · 20 Cap. pol. → +8%)</button>
              ${!isSec ? `<button type="button" class="btn btn-w" onclick="internalPartyAction('challenge_congress')">Sfida ${p.leader} al Congresso (35 Cap. pol.)</button>` : `<button type="button" class="btn" onclick="internalPartyAction('pacify')">Patto Interno coi Capicorrente (20 Cap. pol.)</button>`}
              <button type="button" class="btn btn-r" onclick="internalPartyAction('split')">Guida una Scissione da ${p.short} (40 Cap. pol.)</button>
              <button type="button" class="btn" onclick="internalPartyAction('go_ind')">Lascia ${p.short} e diventa Indipendente</button>
            </div>
          ` : `
            <div style="display:flex; gap:7px; flex-wrap:wrap;">
              <button type="button" class="btn btn-w" onclick="showTab('tFoundParty')">Fonda un partito</button>
              <button type="button" class="btn" onclick="showTab('tJoinParty')">Affiliati a un partito</button>
              <button type="button" class="btn btn-r" onclick="openResignationModal()">Rassegna Dimissioni</button>
            </div>
          `}
        </div>
      `;
    }

function _legacyRenderCareerTabUnused() {
      const p = getP();
      const myIdeo = game.leader.personalIdeo;
      const ideoLabel = getIdeoLabel(myIdeo);
      const isSuperPartesPres = Boolean(game.president.isPlayer && game.stateForm !== 'presidenziale');
      const isInd = (game.partyRole === 'independent' || game.playerPartyId === 'ind' || p?.id === 'ind' || game.partyRole === 'president_rep' || isSuperPartesPres);
      const isSec = (game.partyRole === 'secretary' && !isSuperPartesPres);
      const factions = p.factions || [
        { name:`Area Maggioritaria (${p.leader})`, leader:p.leader, share:58, desc:"Corrente guida del partito." },
        { name:p.wingName||"Area Riformista", leader:p.wingLeader||"Capocorrente", share:28, desc:"Principale corrente interna." },
        { name:"Circoli Territoriali", leader:"Amministratori Locali", share:14, desc:"Base militante regionale." }
      ];

      if (!document.getElementById('cCareer')) return;
      document.getElementById('cCareer').innerHTML = `
        ${game.isImprisoned ? `
          <div class="box" style="border:2px solid #ef4444; background:linear-gradient(135deg, rgba(153,27,27,0.30), rgba(15,18,30,0.95)); margin-bottom:12px;">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:6px;">
              <h4 style="color:#fca5a5; margin:0;">⛓️ STATO DI DETENZIONE — CARCERE DI REBIBBIA (ROMA)</h4>
              <span style="background:#ef4444; color:#fff; font-weight:900; font-size:11px; padding:3px 10px; border-radius:99px;">
                Pena residua: ${game.prisonDaysLeft} giorni (~${(game.prisonDaysLeft/365).toFixed(1)} anni)
              </span>
            </div>
            <p style="margin-bottom:10px;">
              Sei personalmente detenuto a Rebibbia per <strong>${game.prisonReason || 'Art. 283 c.p. — Tentato Colpo di Stato'}</strong>. Il tuo precedente partito è stato <strong>messo fuori legge e sciolto dalla Magistratura</strong>.<br>
              Non assumi il controllo di nessun altro personaggio: <strong>resti sempre tu (${game.leader.name})</strong>! Fai scorrere il tempo col Cronometro in alto per scontare la pena oppure usa le azioni qui sotto dalla tua cella:
            </p>
            <div class="grid2">
              <button class="btn btn-m" onclick="prisonAction('memoir')">📖 Scrivi "Memoriale Politico da Rebibbia" (20 ⚡ → +2 Reputazione, -120 giorni pena per buona condotta)</button>
              <button class="btn" onclick="prisonAction('appeal')">⚖️ Ricorso in Cassazione / CEDU (€ 25k • 30 ⚡ → Riduce la condanna di 365 giorni)</button>
              <button class="btn btn-w" onclick="showTab('tQuirinale')">🕊️ Vai al Quirinale per l’istanza di Grazia →</button>
              <button class="btn btn-r" onclick="prisonAction('escape')">🚁 Piano di Evasione & Fuga Clandestina all'Estero (€ 45k • 45 ⚡ → 45% Esilio, 55% +365g Carcere Duro)</button>
            </div>
          </div>
        ` : ''}

        ${game.inExile ? `
          <div class="box" style="border:2px solid #38bdf8; background:linear-gradient(135deg, rgba(14,116,144,0.35), rgba(15,23,42,0.95)); margin-bottom:12px;">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:6px;">
              <h4 style="color:#7dd3fc; margin:0;">✈️ STATO DI ESILIO POLITICO — RIFUGIATO A ${game.exileHost ? game.exileHost.toUpperCase() : 'ESTERO'}</h4>
              <span style="background:#0284c7; color:#fff; font-weight:900; font-size:11px; padding:3px 10px; border-radius:99px;">
                Status: Esule Politico • Mandato d'arresto attivo in Italia
              </span>
            </div>
            <p style="margin-bottom:10px; font-size:12px;">
              Ti trovi all'estero per sfuggire alla detenzione. La magistratura italiana ha spiccato un mandato di cattura, ma il Paese ospitante ti accorda asilo politico.<br>
              Non puoi tesserarti nei partiti italiani né assumere incarichi ministeriali finché non ottieni l'amnistia o la riabilitazione giuridica. Usa le azioni da esule:
            </p>
            <div class="grid2">
              <button class="btn btn-m" onclick="exileAction('broadcast')">📻 Comizio Clandestino & Streaming Web (15 ⚡ → +1 Reputazione${game.isDictatorship ? ', +8% Rivolta in Italia' : ''})</button>
              <button class="btn" onclick="exileAction('diaspora')">💰 Sostegno Economico della Diaspora (18 ⚡ → +€ 40k)</button>
              <button class="btn btn-w" onclick="exileAction('diplomacy')">🏛️ Udienza Diplomatica col Governo Ospitante (22 ⚡ → +12 Relazione & +2 Reputazione)</button>
              <button class="btn" style="border-color:#34d399; color:#34d399;" onclick="exileAction('amnesty')">🕊️ Istanza di Riabilitazione & Amnistia al Quirinale (35 ⚡)</button>
            </div>
          </div>
        ` : ''}
        <div class="grid2" style="margin-bottom:10px;">
          <div class="box" style="border-color:var(--gold-bd);">
            <div style="display:flex; justify-content:space-between; align-items:start;">
              <h4>👤 ${polLink('player_leader_pol', game.leader.name)} (${game.leader.age} anni • ${game.leader.region}) ${game.isImprisoned ? '<span style="color:#ef4444;">[⛓️ DETENUTO A REBIBBIA]</span>' : (game.inExile ? `<span style="color:#f87171;">[✈️ IN ESILIO A ${(game.exileHost || 'ESTERO').toUpperCase()}]</span>` : '')}</h4>
              <button class="btn btn-w" style="font-size:10px; padding:3px 7px;" onclick="openPoliticianCardModal('player_leader_pol')">🧭 Scheda & Bussola 2D</button>
            </div>
            ${game.isRetired ? `
              <div style="margin:8px 0; padding:10px; border-radius:8px; background:rgba(239,68,68,0.14); border:1px solid #ef4444; color:#fca5a5; font-size:12px;">
                🏖️ <strong>MODALITÀ SPETTATORE ATTIVA:</strong> Ti sei ritirato a vita privata. Tutte le cariche sono decadute e le azioni sono congelate.
              </div>
            ` : ''}
            <div style="margin:8px 0; padding:8px 10px; border-radius:8px; background:rgba(217,119,6,0.15); border:1px solid #f59e0b; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
              <div>
                <strong style="color:#fbbf24;">🌅 Ritiro dalla Vita Politica Attiva (Modalità Spettatore):</strong>
                <div style="font-size:11px; color:var(--muted);">Sospendi l'attività per osservare l'evoluzione della Repubblica o rassegna le dimissioni da singole cariche.</div>
              </div>
              <div style="display:flex; gap:6px; flex-wrap:wrap;">
                <button class="btn btn-r" onclick="openResignationModal()">📜 Rassegna Dimissioni</button>
                <button class="btn ${game.isRetired ? 'btn-m' : 'btn-w'}" onclick="togglePoliticalRetirement()">
                  ${game.isRetired ? '🔥 Rientra nella Vita Politica Attiva' : '🌅 Ritirati dalla Politica'}
                </button>
              </div>
            </div>
            <p style="margin-bottom:6px;">
              Orientamento Ideologico: <strong style="color:var(--gold-lt);">${ideoLabel} (${myIdeo}/4.0)</strong><br>
              Status Attuale: <strong style="color:#38bdf8;">${game.isImprisoned ? `⛓️ Ex-Leader Detenuto a Rebibbia (${game.prisonDaysLeft} giorni alla libertà)` : (game.inExile ? `✈️ Esule politico a ${game.exileHost}` : (isSuperPartesPres ? `👑 Presidente della Repubblica Italiana (${getIndependentIdeologyMeta('player_leader_pol').fullLabel} · ${getIndependentIdeologyMeta('player_leader_pol').shortBadge})` : (isInd ? `📄 ${getIndependentIdeologyMeta('player_leader_pol').fullLabel} (${getIndependentIdeologyMeta('player_leader_pol').shortBadge})` : (isSec ? `👑 Segretario Nazionale di ${p.name} (Congresso nel ${p.nextCongYear||2028})` : `⚔️ Capocorrente interno in ${p.name} (Segretario: ${polLink(p.leader)}, Congresso nel ${p.nextCongYear||2028})`))))}</strong>
            </p>
            <div style="display:grid; grid-template-columns:repeat(3,1fr); gap:6px; background:var(--bg-1); padding:7px; border-radius:6px; font-size:11px; text-align:center; margin-bottom:8px;">
              <div>Reputazione<br><strong style="color:#d8b4fe; font-size:13px;">${getPoliticianReputation(game.leader)}/100</strong></div>
              ${!isInd ? `<div>Forza Tua Corrente<br><strong style="color:#34d399; font-size:13px;">${game.leader.internalSupport}%</strong></div>` : ''}
              <div>${isSuperPartesPres ? 'Fiducia Quirinale' : (isInd ? 'Libertà d’Azione' : 'Fiducia della Base')}<br><strong style="color:${(p.leaderTrust||78)<45 && !isInd?'#ef4444':'#fde047'}; font-size:13px;">${game.isImprisoned ? '0% (Recluso)' : (isSuperPartesPres ? (game.president.trust ?? 82)+'%' : (isInd ? '100%' : (p.leaderTrust||78)+'%'))}</strong></div>
            </div>

            ${game.isImprisoned ? `
              <div style="font-size:11.5px; color:#fca5a5; background:rgba(239,68,68,0.12); padding:8px; border-radius:6px; border:1px solid rgba(239,68,68,0.3);">
                🔒 Le attività politiche ordinarie sono sospese fino alla tua scarcerazione o evasione da Rebibbia.
              </div>
            ` : (game.isRetired ? `
              <div style="font-size:11.5px; color:#fcd34d; background:rgba(245,158,11,0.12); padding:8px; border-radius:6px; border:1px solid rgba(245,158,11,0.35);">
                🏖️ Sei in <strong>Modalità Spettatore</strong>: clicca su <em>Rientra nella Vita Politica Attiva</em> qui sopra per tornare ad agire.
              </div>
            ` : (isSuperPartesPres ? `
              <div style="display:flex; gap:6px; flex-wrap:wrap;">
                <button class="btn btn-m" onclick="indAction('saggio')">📘 Pubblica Messaggio &amp; Saggio Costituzionale (20 ⚡ → +1 Reputazione)</button>
                <button class="btn" onclick="indAction('cernobbio')">🎙️ Lectio Magistralis Istituzionale (25 ⚡ → +2 Reputazione)</button>
                <div style="width:100%; font-size:11px; color:var(--gold-lt); background:rgba(212,175,55,0.10); border:1px solid var(--gold-bd); border-radius:6px; padding:6px 9px; margin-top:2px;">
                  ⚖️ <strong>Incompatibilità Assoluta:</strong> come Presidente della Repubblica neutrale non puoi fondare o dirigere partiti politici finché siedi al Quirinale.
                </div>
              </div>
            ` : (isInd ? `
              <div style="display:flex; gap:6px; flex-wrap:wrap;">
                <button class="btn btn-m" onclick="indAction('saggio')">📘 Pubblica Saggio Programmatico (20 ⚡ → +1 Reputazione)</button>
                <button class="btn" onclick="indAction('cernobbio')">🎙️ Relazione al Forum di Cernobbio (25 ⚡ → +2 Reputazione & +€ 40k)</button>
                <button class="btn btn-w" onclick="indAction('found_party')">🏛️ Fonda un Tuo Partito Politico (€ 80k • 35 ⚡ • Parte da 0.4%)</button>
              </div>
            ` : `
              <div style="display:flex; gap:6px; flex-wrap:wrap;">
                <button class="btn btn-m" onclick="internalPartyAction('build_faction')">🤝 Raduna i Circoli della Tua Corrente (€ 25k • 20 ⚡ → +8% Forza Corrente)</button>
                ${!isSec ? `
                  <button class="btn btn-w" onclick="internalPartyAction('challenge_congress')">🗳️ Chiedi Convocazione Congresso per Sfidare ${p.leader} (35 ⚡)</button>
                ` : `
                  <button class="btn" onclick="internalPartyAction('pacify')">🕊️ Patto Interno coi Capicorrente (20 ⚡ → +10% Coesione & +8% Fiducia)</button>
                `}
                <button class="btn btn-r" onclick="internalPartyAction('split')">⚡ Guida una Scissione da ${p.short} (40 ⚡)</button>
                <button class="btn" style="background:#f8fafc; color:#0f172a; font-weight:800;" onclick="internalPartyAction('go_ind')">📄 Lascia ${p.short} e diventa Indipendente</button>
              </div>
            `)))}
          </div>

          <!-- LE 3 CORRENTI INTERNE DEL PARTITO (PUNTO 3) -->
          <div class="box">
            <h4>🏛️ ${isSuperPartesPres ? 'Neutralità neutrale del Colle del Quirinale' : `Correnti Politiche Interne in ${isInd ? 'Montecitorio' : p.name}`}</h4>
            ${isSuperPartesPres ? `
              <p>In qualità di <strong>Presidente della Repubblica Italiana</strong> rappresenti l'unità nazionale al di sopra delle parti e degli schieramenti. Esercita le prerogative del Colle (Pressione istituzionale, Rinvio leggi, Verifica di fiducia in caso di crisi e Scioglimento delle Camere) nella scheda <em>🪑 Emiciclo &amp; Quirinale</em>.</p>
            ` : (isInd ? `
              <p>Come personalità <strong>Indipendente</strong> non sei vincolato alla disciplina di partito. Puoi essere chiamato al Quirinale per guidare un Governo Istituzionale, essere eletto Presidente della Repubblica (se hai almeno 50 anni), fondare un movimento o iscriverti a uno dei partiti qui sotto.</p>
            ` : `
              <p style="margin-bottom:6px;">Equilibrio attuale tra le <strong>${factions.length} correnti interne</strong> di ${p.short} (Coesione: <strong>${p.cohesion}%</strong> • Scostamento Statuto: <strong>${computePartyDrift(p)}</strong>):</p>
              <div style="display:flex; flex-direction:column; gap:5px;">
                ${factions.map((f, idx) => `
                  <div style="background:var(--bg-1); padding:6px 9px; border-radius:7px; border-left:3px solid ${idx===0?p.color:(idx===1?'#fde047':'#38bdf8')}; font-size:11.5px;">
                    <div style="display:flex; justify-content:space-between;">
                      <strong>${idx===0?'👑':'⚔️'} ${f.name} — Leader: <em>${polLink(f.leader)}</em></strong>
                      <strong style="color:var(--gold-lt);">${f.share}%</strong>
                    </div>
                    <div style="font-size:10.5px; color:var(--muted);">${f.desc}</div>
                  </div>
                `).join('')}
              </div>
            `)}
          </div>
        </div>

        <div class="box" style="margin-bottom:10px;">
          <h4>${isSuperPartesPres ? '⚖️ Incompatibilità Costituzionale con l’Iscrizione ai Partiti' : '🔄 Passaggio a un Altro Partito & Effetto sui Partiti Personali'}</h4>
          <p>${isSuperPartesPres
            ? 'Finché ricopri l’ufficio di <strong>Presidente della Repubblica neutrale</strong> non puoi tesserarti o assumere ruoli di corrente nei partiti politici. Puoi comunque cliccare su qualsiasi partito qui sotto per ispezionarne struttura, segreteria, correnti e programma.'
            : 'Quando entri in un altro partito, entri come <strong>Capocorrente interno</strong> e devi vincere il Congresso per diventarne Segretario. Se lasci un partito che dipendeva dalla tua leadership (es. <em>Renzi lascia Italia Viva per il PD</em>), potrai scegliere se <strong>sciogliere il tuo vecchio partito facendolo confluire</strong> nel nuovo (+seggi e +forza corrente) o lasciarlo trasformare/crollare! E se sei Presidente del Consiglio e cambi casacca, si aprirà immediatamente la <strong>Crisi di Governo al Quirinale</strong>!'}</p>
        </div>

        <div class="grid3">
          ${game.parties.filter(x => x.id !== game.playerPartyId).map(target => {
            const tIdeo = getPartyIdeoScore(target);
            const dist = +(Math.abs(myIdeo - tIdeo)).toFixed(2);
            const bet = getBetrayal(game.playerPartyId, target.id);
            const isBlocked = dist > 1.35 || bet;
            return `
              <div class="box" style="border-color:${isSuperPartesPres ? 'var(--bd)' : (isBlocked?'rgba(239,68,68,0.25)':'rgba(16,185,129,0.4)')};">
                <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:4px;">
                  <div style="display:flex; align-items:center; gap:8px; cursor:pointer;" onclick="openPartyInspectorModal('${target.id}')">
                    <div style="width:28px; height:28px; flex-shrink:0;">${getPartySVG(target.id,target.short,target.color)}</div>
                    <div>
                      <h4 style="text-decoration:underline; text-decoration-color:rgba(255,255,255,0.25);">${target.name} (${target.poll}%) 🔍</h4>
                      <div style="font-size:10px; color:var(--muted);">Segretario: <strong>${polLink(target.leader)}</strong> • ${target.area}</div>
                    </div>
                  </div>
                </div>
                ${game.isImprisoned ? `
                  <div style="font-size:10.5px; color:#f87171; margin-top:4px;">🔒 Non puoi iscriverti a partiti mentre sei detenuto a Rebibbia</div>
                ` : (game.inExile ? `
                  <div style="font-size:10.5px; color:#7dd3fc; margin-top:4px;">✈️ Non puoi tesserarti in Italia durante l'esilio politico</div>
                ` : (game.isRetired ? `
                  <div style="font-size:10.5px; color:#fcd34d; margin-top:4px;">🏖️ Modalità Spettatore attiva</div>
                ` : (isSuperPartesPres ? `
                  <div style="font-size:10.5px; color:var(--gold-lt); margin-top:4px;">⚖️ Carica neutrale (Quirinale)</div>
                ` : (isBlocked ? `
                  <div style="font-size:10.5px; color:#f87171; margin-top:4px;">⛔ ${bet ? `Rancore storico (${bet.reason})` : `Distanza ideologica eccessiva (${dist})`}</div>
                ` : `
                  <button class="btn" style="width:100%; margin-top:5px;" onclick="joinPartyAsMember('${target.id}')">
                    ➡️ Entra in ${target.short} come Capocorrente (30 ⚡)
                  </button>
                `))))}
              </div>
            `;
          }).join('')}
        </div>

        <div class="box dossier-albo-box">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
            <h4 style="margin:0; color:var(--party-readable);">🗂️ Albo Anagrafico dei Politici della Repubblica (${POLITICIANS.length} Profili — Clicca per Dossier)</h4>
            <input type="search" placeholder="🔍 Filtra per nome, partito o regione..." oninput="filterCareerPoliticiansDir(this.value)" style="max-width:280px; padding:6px 11px; font-size:12px;" />
          </div>
          <div id="careerPolAlboList" class="albo-grid"></div>
        </div>
      `;
      filterCareerPoliticiansDir('');
    }


export function renderCommTab(targetEl = null) {
      const box = targetEl || document.getElementById('myPartyCommSlot') || document.getElementById('cComm');
      if (!box) return;
      const p = getP(), s = game.commStrategy;
      const isSuperPartesPres = Boolean(game.president.isPlayer && game.stateForm !== 'presidenziale');
      const isInd = (game.partyRole === 'independent' || game.playerPartyId === 'ind' || p?.id === 'ind' || game.partyRole === 'president_rep' || isSuperPartesPres);
      box.innerHTML = `
        ${game.campaignActive && !isSuperPartesPres && !game.isRetired ? `
          <div class="box" style="margin-bottom:10px; border:2px solid var(--gold); background:rgba(239,68,68,0.14);">
            <h4 style="color:var(--gold-lt);">🔥 Mobilitazione Straordinaria di Campagna Elettorale (Urne tra ${game.campaignDaysRemaining} giorni)</h4>
            <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:6px;">
              <button class="btn btn-w" onclick="campAct('duello')">📺 Confronto Finale su Rai 1 (€ 40k • 25 ⚡)</button>
              <button class="btn btn-m" onclick="campAct('piazza')">🇮🇹 Chiusura a Piazza San Giovanni (€ 65k • 30 ⚡)</button>
            </div>
          </div>
        ` : ''}
        <div class="box" style="margin-bottom:10px; border-color:var(--gold-bd);">
          ${isSuperPartesPres ? `
            <div style="font-size:12px; color:var(--gold-lt); padding:4px 0;">
              👑 <strong>Neutralità Comunicativa del Quirinale:</strong> il Presidente della Repubblica non partecipa a campagne elettorali di partito né raccoglie tesseramenti. Usa <em>Monito del Colle &amp; Pressione istituzionale</em> nella scheda <em>🪑 Emiciclo &amp; Quirinale</em> per parlare alla Nazione.
            </div>
          ` : `
            <div class="grid3">
              <div class="fld"><label>1° Bacino Sociale Target</label><select onchange="game.commStrategy.targetBloc1=this.value;updateAllUI()">${BLOCS.map(b=>`<option value="${b.id}" ${s.targetBloc1===b.id?'selected':''}>${b.name} (${b.share}%)</option>`).join('')}</select></div>
              <div class="fld"><label>2° Bacino Sociale Target</label><select onchange="game.commStrategy.targetBloc2=this.value;updateAllUI()">${BLOCS.map(b=>`<option value="${b.id}" ${s.targetBloc2===b.id?'selected':''}>${b.name} (${b.share}%)</option>`).join('')}</select></div>
              <div class="fld"><label>Dossier Spinto sui Media</label><select onchange="game.commStrategy.focusIssue=this.value;updateAllUI()">${DOSSIERS.map(d=>`<option value="${d.key}" ${s.focusIssue===d.key?'selected':''}>${d.title}</option>`).join('')}</select></div>
            </div>
            <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap;">
              <div style="flex:1; min-width:200px;">
                <label style="font-size:11px; color:var(--gold-lt); font-weight:700;">Investimento Giornaliero Media: € <strong id="lblCommBud">${isInd ? '0.0' : (s.weeklyBudget / 7).toFixed(1)}</strong>k / giorno <span style="font-size:10px; color:var(--muted);">(&euro; <span id="lblCommBudW">${isInd ? 0 : s.weeklyBudget}</span>k/sett.)</span></label>
                <input type="range" min="0" max="80" step="0.5" value="${s.weeklyBudget}" ${isInd||game.isImprisoned||game.isRetired?'disabled':''} oninput="document.getElementById('lblCommBud').innerText=(parseFloat(this.value)/7).toFixed(1); document.getElementById('lblCommBudW').innerText=this.value; game.commStrategy.weeklyBudget=parseFloat(this.value);" />
              </div>
              <div style="display:flex; gap:6px;">
                <button class="btn" onclick="orgAct('funds')">💶 Tesseramento / Donazioni (25 ⚡ → +€ 95k)</button>
                <button class="btn btn-m" onclick="orgAct('cred')">🏛️ Conferenza Programmatica (30 ⚡ → +5% Cred. / +1 Rep.)</button>
              </div>
            </div>
          `}
        </div>
        <div class="grid2">
          ${BLOCS.map(b => {
            const m = Math.round(computeBlocMatch(p, b));
            let topP = game.parties[0];
            let bestScore = -1;
            for (let i = 0; i < game.parties.length; i++) {
              const candP = game.parties[i];
              const sc = computeBlocMatch(candP, b) * (game.blocSympathy[candP.id]?.[b.id] || 1);
              if (sc > bestScore) { bestScore = sc; topP = candP; }
            }
            return `<div class="box"><div style="display:flex; justify-content:space-between;"><h4>${b.name}</h4><strong style="font-size:12px; color:var(--gold-lt);">${b.share}%</strong></div><div style="display:flex; justify-content:space-between; font-size:11.5px; margin-top:5px;"><span>Affinità Programma: <strong style="color:${m>=60?'#34d399':(m>=40?'#fde047':'#f87171')};">${m}%</strong></span><span>1° Partito: <strong style="color:${topP?.color || '#fff'};">${topP?.short || 'N/D'}</strong></span></div></div>`;
          }).join('')}
        </div>

        <div class="box" style="margin-top:12px; margin-bottom:0; border-color:rgba(212,175,55,0.34);">
          <h4 style="color:#fde68a; margin:0 0 8px 0;">📜 Albo Storico dei Governi della Repubblica (in Partita)</h4>
          <div style="display:flex; flex-direction:column; gap:6px; max-height:220px; overflow-y:auto;">
            ${(Array.isArray(game.governmentHistory) ? [...game.governmentHistory].reverse() : []).map(gr => `
              <div style="background:var(--bg-0); border:1px solid ${gr.endTurn === null ? 'var(--gold)' : 'var(--bd)'}; border-radius:7px; padding:7px 10px; font-size:11.5px; display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
                <div>
                  <strong style="color:${gr.endTurn === null ? 'var(--gold-lt)' : '#fff'};">${gr.name}</strong>
                  <span style="color:var(--muted);"> · Premier: ${polLink(gr.pmName)} (${gr.coalName || (gr.partyShorts || []).join('-')})</span>
                </div>
                <div style="font-size:10.5px; color:${gr.endTurn === null ? '#34d399' : 'var(--muted)'};">
                  ${gr.startDateStr} — ${gr.endDateStr ? `${gr.endDateStr}${gr.endReason ? ` · ${gr.endReason}` : ''}` : 'In carica'}
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }


export function renderProgTab(targetEl = null) {
      const box = targetEl || document.getElementById('myPartyProgSlot') || document.getElementById('cProg');
      if (!box) return;
      const p = getP();
      const isSuperPartesPres = Boolean(game.president.isPlayer && game.stateForm !== 'presidenziale');
      const isInd = (game.partyRole === 'independent' || game.playerPartyId === 'ind' || p?.id === 'ind' || game.partyRole === 'president_rep' || isSuperPartesPres);
      const isMember = (game.partyRole === 'member' && !isSuperPartesPres);
      const drift = computePartyDrift(p);
      const curIdeo = getPartyIdeoScore(p);

      box.innerHTML = `
        ${isSuperPartesPres ? `
          <div class="box" style="border:1.5px solid var(--gold); background:rgba(212,175,55,0.12); margin-bottom:12px;">
            <strong style="color:var(--gold-lt); font-size:12.5px;">👑 Garante neutrale della Costituzione (Quirinale)</strong>
            <p style="font-size:11.5px; margin:2px 0 0 0;">Il Presidente della Repubblica non adotta programmi elettorali di parte né fissa temi bandiera di partito. I 14 Dossier qui sotto mostrano a titolo consultivo il tuo orientamento culturale originario.</p>
          </div>
        ` : ''}
        ${isMember ? `
          <div class="box" style="border:1.5px solid #f59e0b; background:rgba(245,158,11,0.12); margin-bottom:12px;">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
              <div>
                <strong style="color:#fde047; font-size:12.5px;">🔒 Programma Ufficiale di ${p.short} Riservato al Segretario (${polLink(p.leader)})</strong>
                <p style="font-size:11.5px; margin:2px 0 0 0;">Come <strong>Capocorrente</strong> (Forza Corrente: <strong>${game.leader.internalSupport}%</strong> • Linea Personale: <strong>${getIdeoLabel(game.leader.personalIdeo)}</strong>) non puoi modificare lo Statuto senza mandato congressuale. Rafforza la tua corrente nella scheda <em>Carriera & Correnti</em> e vinci il Congresso Nazionale per conquistare la Segreteria e sbloccare i 14 Dossier ufficiali (oppure guida una Scissione sulla tua piattaforma).</p>
              </div>
              <button class="btn btn-w" style="font-size:11px;" onclick="showTab('tCareer')">🗳️ Prepara Sfida Congressuale →</button>
            </div>
          </div>
        ` : ''}

        <div class="box" style="margin-bottom:12px; border-color:${drift>0.9?'#ef4444':'var(--gold-bd)'};">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
            <div>
              <h4 style="color:var(--gold-lt);">🧭 Bussola Ideologica del Programma: ${getIdeoLabel(curIdeo)} (Indice: ${curIdeo} / 4.0)</h4>
              <p>
                ${isInd ? 'Come Indipendente puoi definire liberamente il tuo manifesto personale.' : `
                  Identità Storica di <strong>${p.short}</strong>: <strong>${getIdeoLabel(p.baseIdeo ?? curIdeo)} (${p.baseIdeo ?? curIdeo})</strong> •
                  Scostamento dallo Statuto: <strong style="color:${drift>0.9?'#ef4444':(drift>0.45?'#fde047':'#34d399')};">${drift}</strong> (Oltre 1.35 o sotto 35% Fiducia scatta la <strong>Sfiducia al Segretario</strong> e l'espulsione dalla coalizione!)
                `}
              </p>
            </div>
            ${!isInd && drift >= 0.45 ? `
              <button class="btn btn-w" onclick="launchIdeologicalConstituent()">🔥 Costituente di Rifondazione Ideologica (45 ⚡ • Richiede 70% Corrente)</button>
            ` : ''}
          </div>
          <div class="st-spectrum-bar">
            <span style="color:#fca5a5;">🚩 [0] Estrema Sinistra</span>
            <span style="color:#6ee7b7;">🌹 [1] Progressista (Sinistra)</span>
            <span style="color:#67e8f9;">⚖️ [2] Riformista (Centro)</span>
            <span style="color:#93c5fd;">🔵 [3] Conservatrice (Destra)</span>
            <span style="color:#c7d2fe;">🦅 [4] Estrema Destra</span>
          </div>
        </div>

        ${DOSSIERS.map(d => {
          const cur = p.stances[d.key] ?? 2;
          const basePos = p.baseStances?.[d.key] ?? cur;
          const isF = game.flagshipIssues.has(d.key);
          return `
            <div class="manifesto-box">
              <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:4px;">
                <div>
                  <strong style="font-size:13.5px; color:var(--gold-lt);">${d.title}</strong>
                  <span style="font-size:11px; color:var(--muted); margin-left:8px;">Posizione attuale: <strong>${STANCE_LABELS[cur].tag}</strong></span>
                </div>
                ${isSuperPartesPres
                  ? `<span style="font-size:10.5px; color:var(--gold-lt);">⚖️ Quirinale neutrale</span>`
                  : (isMember
                    ? `<span style="font-size:10.5px; color:${isF ? 'var(--gold-lt)' : 'var(--muted)'}; font-weight:700;">${isF ? `⭐ Tema Bandiera di ${p.short}` : '🔒 Bandiere riservate al Segretario'}</span>`
                    : `<button class="btn" style="background:${isF?'var(--gold)':'var(--bg-1)'}; color:${isF?'#000':'var(--muted)'}; padding:3px 9px; font-size:11px;" onclick="toggleFlag('${d.key}')">${isF?'⭐ Tema Bandiera':'☆ Imposta Bandiera'}</button>`)}
              </div>
              <div class="st-grid">
                ${d.opts.map((l,i) => {
                  const lbl = STANCE_LABELS[i];
                  const isBase = (!isInd && basePos === i);
                  const lockedOpt = (isSuperPartesPres || isMember || game.isRetired);
                  return `
                    <div class="st-opt ${cur===i?'active':''}" style="${lockedOpt && cur!==i ? 'opacity:0.65; cursor:not-allowed;' : ''}" onclick="setStance('${d.key}',${i})">
                      <div class="st-badge ${lbl.cls}">
                        <span>${lbl.short}</span>
                        ${isBase ? '<span data-gtip="Linea storica del partito">🏛️ Statuto</span>' : ''}
                      </div>
                      <div style="margin-top:3px;">${l}</div>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          `;
        }).join('')}
      `;
    }


export function renderLawsTab() {
      const box = document.getElementById('cLaws');
      if (!box) return;
      const p = getP();

      const curFilter = game.lawCategoryFilter || 'all';
      const lawCategories = [
        { id: 'all', label: 'Tutti (22 Temi)' },
        { id: 'diritti', label: 'Diritti Civili (7)' },
        { id: 'economia', label: 'Economia & Welfare (4)' },
        { id: 'giustizia', label: 'Giustizia & Sicurezza (3)' },
        { id: 'ambiente', label: 'Ambiente & Energia (2)' }
      ];

      const filteredLaws = HOT_LAWS.filter(l => {
        if (curFilter === 'all') return true;
        if (curFilter === 'diritti') return ['law_cannabis', 'law_marriage', 'law_eutanasia', 'law_citizenship', 'law_gpa', 'law_prostitution', 'law_abortion'].includes(l.id);
        if (curFilter === 'economia') return ['law_minwage', 'law_rdc', 'law_wealth_tax', 'law_autonomy'].includes(l.id);
        if (curFilter === 'giustizia') return ['law_weapons', 'law_41bis', 'law_magistrates'].includes(l.id);
        if (curFilter === 'ambiente') return ['law_nuclear', 'law_greendeal'].includes(l.id);
        return true;
      });

      const changedCount = HOT_LAWS.filter(l => (game.lawStates[l.id] ?? l.currentIdx) !== l.currentIdx).length;
      const ref = game.activeReferendum;
      const isSuperPartesPres = Boolean(game.president.isPlayer && game.stateForm !== 'presidenziale');
      const isAssembleare = (game.stateForm === 'assembleare');
      const refBtnLabel = isAssembleare ? 'Referendum 15g (€ 20k • 15 ⚡)' : 'Referendum 30g (€ 45k • 30 ⚡)';
      const pollShareForRef = (p && p.id !== 'ind' && game.partyRole !== 'independent' && !isSuperPartesPres) ? (p.poll || 2.0) : Math.max(1.0, getPoliticianReputation(game.leader) * 0.08);
      const estRefShift = Math.max(0.4, Math.min(6.0, +(0.25 + (pollShareForRef * 0.15) + (getPoliticianReputation(game.leader) * 0.015)).toFixed(1)));

      box.innerHTML = `
        <!-- PUNTO 14 & 27 (1.8): BARRA FILTRI CATEGORIA TEMI CALDI -->
        <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:12px;">
          ${lawCategories.map(cat => `
            <button class="btn ${curFilter === cat.id ? 'btn-gold' : ''}" style="padding:5px 12px; font-size:11.5px; font-weight:800;" onclick="setLawCategoryFilter('${cat.id}')">
              ${cat.label}
            </button>
          `).join('')}
        </div>
        ${ref ? (() => {
          const refMeta = buildReferendumShortMeta(ref, game.lawStates);
          const yesRound = Math.round(ref.yesPct);
          const noRound = Math.max(0, 100 - yesRound);
          return `
          <div class="box ref-ballot-active" style="margin-bottom:12px;">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:6px;">
              <div>
                <div style="font-size:10.5px; font-weight:800; letter-spacing:0.6px; color:#38bdf8;">REFERENDUM ATTIVO</div>
                <h4 style="margin:2px 0 0 0; color:#f8fafc;">🗳️ ${refMeta.question}</h4>
              </div>
              <span style="background:rgba(15,23,42,0.9); border:1px solid rgba(148,163,184,0.35); color:#f8fafc; font-family:'JetBrains Mono',monospace; font-weight:800; font-size:11px; padding:4px 10px; border-radius:6px;">
                ⏳ Urne tra ${ref.daysLeft}g · <span style="color:#34d399;">SÌ ${yesRound}%</span> / <span style="color:#f87171;">NO ${noRound}%</span> · Comizi ${ref.ralliesUsed || 0}/${ref.maxRallies || 3}
              </span>
            </div>
            <div class="ref-yn-boxes">
              <div class="ref-ballot-box is-yes">
                <span class="ref-box-letter">SÌ</span>
                <div style="font-size:12px; font-weight:700; color:#6ee7b7;">${refMeta.yesOutcome}</div>
              </div>
              <div class="ref-ballot-box is-no">
                <span class="ref-box-letter">NO</span>
                <div style="font-size:12px; font-weight:700; color:#fca5a5;">${refMeta.noOutcome}</div>
              </div>
            </div>
            <div class="p-bar" style="margin:6px 0 9px 0; background:linear-gradient(90deg, #ef4444, #f87171);"><div class="p-fill" style="width:${ref.yesPct}%; background:linear-gradient(90deg, #10b981, #34d399);"></div></div>
            ${isSuperPartesPres ? `
              <div style="font-size:11px; color:#fde68a; font-weight:700;">Il Presidente della Repubblica resta neutrale durante la campagna referendaria.</div>
            ` : `
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                <button class="btn ref-yn-btn-yes" onclick="campaignReferendumAction('yes')">📣 Comizio per il SÌ (18 ⚡ → +${estRefShift.toFixed(1)}% SÌ)</button>
                <button class="btn ref-yn-btn-no" onclick="campaignReferendumAction('no')">🛑 Comizio per il NO (18 ⚡ → +${estRefShift.toFixed(1)}% NO)</button>
              </div>
            `}
          </div>`;
        })() : ''}
        <div class="box" style="border-color:${game.isDictatorship?'#ef4444':'var(--gold-bd)'}; margin-bottom:12px;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
            <div>
              <h4 style="color:${game.isDictatorship?'#fca5a5':'var(--gold-lt)'};">
                ${game.isDictatorship ? '🦅 Decreti di regime sui 22 temi civili' : '⚖️ I 22 temi civili ed economici'}
              </h4>
              <p>
                ${game.isDictatorship
                  ? 'Puoi imporre qualsiasi riforma per decreto immediato (15 ⚡). Le scelte impopolari aumentano il rischio rivolta.'
                  : 'Puoi cambiare ogni legge in Parlamento con un <strong>DDL (25 ⚡)</strong> oppure lanciare un <strong>referendum (€ 45k · 30 ⚡ · campagna di 30 giorni)</strong>.'}
              </p>
            </div>
            <div style="background:var(--bg-1); border:1px solid var(--bd); padding:6px 12px; border-radius:8px; font-size:11.5px;">
              Leggi modificate in partita: <strong style="color:#34d399;">${changedCount} / ${HOT_LAWS.length}</strong>
            </div>
          </div>
        </div>

        <div class="grid2">
          ${filteredLaws.map(law => {
            const curIdx = game.lawStates[law.id] ?? law.currentIdx;
            const curOpt = law.options.find(o => o.idx === curIdx) || law.options[0];
            const curAlignMeta = getAlignmentMeta(curOpt.alignment ?? curOpt.targetStance ?? 2);
            const isGreen = curOpt.status.includes('🟢');
            const isRed = curOpt.status.includes('🔴');
            const stColor = isGreen ? '#34d399' : (isRed ? '#f87171' : '#fde047');
            const refCdLeft = Math.max(0, (game.referendumCooldowns[law.id] || 0) - game.turn);
            const lawCdLeft = Math.max(0, (game.lawCooldowns[law.id] || 0) - game.turn);
            const dObj = DOSSIERS.find(d => d.key === law.dossier);
            const dTitle = dObj ? dObj.title : law.dossier.toUpperCase();
            const isInd = (game.partyRole === 'independent' || game.partyRole === 'president_rep' || isSuperPartesPres || p.id === 'ind');
            const myPartyStance = isInd ? (game.personalStances[law.dossier] ?? 2) : (p.stances[law.dossier] ?? Math.round(getPartyIdeoScore(p)));
            const orderedProposals = law.options
              .filter(o => o.idx !== curIdx)
              .sort((a, b) => getAlignmentMeta(a.alignment ?? a.targetStance ?? 2).order - getAlignmentMeta(b.alignment ?? b.targetStance ?? 2).order);

            return `
              <div class="law-card">
                <div class="law-card-head" style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px; margin-bottom:10px;">
                  <div>
                    <div style="font-size:15px; font-weight:800; color:#fff;">${law.title}</div>
                    <div style="font-size:12px; color:var(--muted); margin-top:2px;">
                      Dossier: <strong style="color:#38bdf8;">${dTitle}</strong> • Linea ${isInd ? 'Personale' : `Programma ${p.short}`}: <strong style="color:var(--gold-lt);">${STANCE_LABELS[myPartyStance].short}</strong>
                      ${lawCdLeft > 0 ? ` • <span style="color:#f59e0b; font-weight:800;">⏳ Moratoria Aula: ${lawCdLeft}g</span>` : ''}
                      ${refCdLeft > 0 ? ` • <span style="color:#f87171; font-weight:800;">🔒 Vincolo Ref.: ${refCdLeft}g</span>` : ''}
                    </div>
                  </div>
                  <div style="display:flex; flex-direction:column; align-items:flex-end; gap:4px; flex-shrink:0;">
                    <span class="law-status-pill" style="background:rgba(255,255,255,0.06); color:${stColor}; border:1px solid ${stColor}66; padding:3px 8px; border-radius:6px; font-size:10.5px; font-weight:800;">
                      VIGENTE
                    </span>
                    <span style="font-size:10px; font-weight:800; color:${curAlignMeta.color}; background:${curAlignMeta.bg}; border:1px solid ${curAlignMeta.border}; padding:2px 7px; border-radius:99px;">
                      ${curAlignMeta.icon} ${curAlignMeta.label}
                    </span>
                  </div>
                </div>
                <div class="gu-law-excerpt">
                  <div class="gu-excerpt-kicker">
                    <span>ESTRATTO GAZZETTA UFFICIALE • NORMA VIGENTE: ${curOpt.status.replace(/^(?:🟢|🟡|🔴)\s*/u, '')}</span>
                    <span style="color:#1e3a8a;">SCHIERAMENTO: ${curAlignMeta.label}</span>
                  </div>
                  <div>${curOpt.label.replace(/^Stato attuale:\s*/i, '').replace(/^Proibizionismo attuale:\s*/i, '')}</div>
                </div>
                <div style="font-size:11px; color:var(--gold-lt); font-weight:800; letter-spacing:0.5px; margin-bottom:8px;">
                  ${game.isDictatorship ? '⚡ IMPONI MODIFICA PER DECRETO DITTATORIALE:' : '🏛️ PROPOSTE DI RIFORMA PARLAMENTARE O REFERENDUM POPOLARE:'}
                </div>
                <div style="display:flex; flex-direction:column; gap:8px;">
                  ${orderedProposals.map(opt => {
                    const targetStance = opt.targetStance ?? 2;
                    const alignMeta = getAlignmentMeta(opt.alignment ?? targetStance);
                    const myDist = Math.abs(myPartyStance - targetStance);
                    const cleanOptStatus = opt.status.replace(/\s*\(Stato attuale\)|\s*\(Vigente\)/gi, '').replace(/^(?:🟢|🟡|🔴)\s*/u, '');
                    const cleanOptLabel = opt.label.replace(/^Stato attuale:\s*/i, '').replace(/^Proibizionismo attuale:\s*/i, '');
                    const alignBadge = myDist === 0
                      ? `<div style="font-size:11px; color:#34d399; font-weight:800; margin-top:4px;">✅ In Piena Linea col Programma ${isInd ? 'Personale' : `di ${p.short}`} (${STANCE_LABELS[targetStance].short})</div>`
                      : (myDist === 1
                        ? `<div style="font-size:11px; color:#fde047; font-weight:800; margin-top:4px;">⚖️ Compatibile col Programma ${isInd ? 'Personale' : `di ${p.short}`} (${STANCE_LABELS[targetStance].short})</div>`
                        : `<div style="font-size:11px; color:#f87171; font-weight:800; margin-top:4px;">⛔ Contrario al Programma vigente ${isInd ? 'Personale' : `di ${p.short}`} (Richiede ${STANCE_LABELS[targetStance].short})</div>`);
                    return `
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; background:rgba(255,255,255,0.035); border:1px solid ${myDist >= 2 && !isInd ? 'rgba(239,68,68,0.35)' : alignMeta.border}; border-left:3.5px solid ${alignMeta.color}; border-radius:9px; padding:10px 12px; flex-wrap:wrap;">
                      <div style="flex:1; min-width:190px;">
                        <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap; margin-bottom:4px;">
                          <span style="display:inline-flex; align-items:center; gap:4px; font-size:10.5px; font-weight:900; color:${alignMeta.color}; background:${alignMeta.bg}; border:1px solid ${alignMeta.border}; padding:2px 8px; border-radius:99px; letter-spacing:0.3px;">
                            ${alignMeta.proposalLabel}
                          </span>
                        </div>
                        <div style="font-size:12.5px; font-weight:800; color:#fff;">${cleanOptStatus}</div>
                        <div style="font-size:12px; color:var(--muted); margin-top:3px; line-height:1.45;">${cleanOptLabel}</div>
                        ${alignBadge}
                      </div>
                      <div style="display:flex; gap:5px; flex-wrap:wrap;">
                        ${game.isImprisoned ? `
                          <span style="font-size:10.5px; color:#f87171;">🔒 Detenuto a Rebibbia</span>
                        ` : (isSuperPartesPres ? `
                          <span style="font-size:10.5px; color:var(--gold-lt);">⚖️ Quirinale neutrale (puoi rinviare la legge dal Colle)</span>
                        ` : (game.isDictatorship ? `
                          <button class="btn btn-r" style="padding:5px 9px; font-size:10.5px;" onclick="imposeHotLawByDecree('${law.id}', ${opt.idx})">
                            🦅 Imponi per Decreto (15 ⚡)
                          </button>
                        ` : `
                          <button class="btn" style="padding:5px 8px; font-size:10.5px; ${lawCdLeft > 0 || isInd || p.seats === 0 ? 'opacity:0.5;' : (!isInd && myDist >= 2 ? 'border-color:#ef4444; color:#fca5a5;' : '')}" onclick="proposeHotLawParliament('${law.id}', ${opt.idx})">
                            🏛️ ${lawCdLeft > 0 ? `Moratoria (${lawCdLeft}g)` : (isInd || p.seats === 0 ? 'DDL (Richiede Seggi)' : (!isInd && myDist >= 2 ? `⛔ Contrario a ${p.short}` : 'DDL in Aula (25 ⚡)'))}
                          </button>
                          <button class="btn btn-w" style="padding:5px 8px; font-size:10.5px; ${refCdLeft > 0 || game.activeReferendum ? 'opacity:0.55;' : ''}" onclick="launchHotLawReferendum('${law.id}', ${opt.idx})">
                            🗳️ ${refCdLeft > 0 ? `Bloccato (${refCdLeft}g)` : (game.activeReferendum ? 'Ref. già in corso' : refBtnLabel)}
                          </button>
                        `))}
                      </div>
                    </div>
                  `;
                  }).join('')}
                </div>
              </div>
            `;
          }).join('')}
        </div>

        <div class="box" style="margin-top:12px; margin-bottom:0; border-color:rgba(212,175,55,0.34);">
          <h4 style="color:#fde68a; margin:0 0 8px 0;">📜 Albo Storico dei Governi della Repubblica (in Partita)</h4>
          <div style="display:flex; flex-direction:column; gap:6px; max-height:220px; overflow-y:auto;">
            ${(Array.isArray(game.governmentHistory) ? [...game.governmentHistory].reverse() : []).map(gr => `
              <div style="background:var(--bg-0); border:1px solid ${gr.endTurn === null ? 'var(--gold)' : 'var(--bd)'}; border-radius:7px; padding:7px 10px; font-size:11.5px; display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
                <div>
                  <strong style="color:${gr.endTurn === null ? 'var(--gold-lt)' : '#fff'};">${gr.name}</strong>
                  <span style="color:var(--muted);"> · Premier: ${polLink(gr.pmName)} (${gr.coalName || (gr.partyShorts || []).join('-')})</span>
                </div>
                <div style="font-size:10.5px; color:${gr.endTurn === null ? '#34d399' : 'var(--muted)'};">
                  ${gr.startDateStr} — ${gr.endDateStr ? `${gr.endDateStr}${gr.endReason ? ` · ${gr.endReason}` : ''}` : 'In carica'}
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }


let _selectedCoalitionId = null;

export function selectCoalitionView(coalId) {
      _selectedCoalitionId = coalId || null;
      renderCoalTab();
    }

export function renderCoalTab() {
      const box = document.getElementById('cCoal');
      if (!box) return;
      const p = getP();
      const isSuperPartesPres = Boolean(game.president.isPlayer && game.stateForm !== 'presidenziale');
      const isMember = (game.partyRole === 'member' && !isSuperPartesPres);
      const isInd = (game.partyRole === 'independent' || game.playerPartyId === 'ind' || p?.id === 'ind' || game.partyRole === 'president_rep' || isSuperPartesPres);
      const curCoalName = getCoalName(p.coalId);
      const otherParties = game.parties.filter(o => o.id !== game.playerPartyId).sort((a, b) => (b.poll || 0) - (a.poll || 0));

      const dissolvedHtml = (game.dissolvedParties && game.dissolvedParties.length > 0) ? `
        <div class="box" style="border-color:var(--err); background:rgba(239,68,68,0.08); margin-top:12px; margin-bottom:0;">
          <h4 style="color:#fca5a5;">${game.isDictatorship ? '⛓️ Partiti Messi Fuori Legge dal Regime o Disciolti' : '🪦 Partiti Disciolti, Assorbiti o Confluiti'} (${game.dissolvedParties.length})</h4>
          <div style="display:flex; flex-wrap:wrap; gap:6px; margin-top:6px;">
            ${game.dissolvedParties.map(dp => `<span style="font-size:11px; background:var(--bg-0); border:1px solid var(--bd); padding:3px 8px; border-radius:6px; color:var(--muted);"><strong style="color:${dp.color || '#f87171'};">${dp.short}</strong> (${dp.name}) — <em>${dp.reason} (${dp.date || 'Storico'})</em></span>`).join('')}
          </div>
        </div>
      ` : '';

      if (game.isDictatorship) {
        box.innerHTML = `
          <div class="box" style="border:2px solid #ef4444; background:linear-gradient(135deg, rgba(153,27,27,0.32), rgba(15,10,15,0.95)); margin-bottom:12px;">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
              <div>
                <h4 style="color:#fca5a5;">🦅 Tribunale Speciale del Regime — Messa Fuorilegge dei Partiti d'Opposizione</h4>
                <p>
                  In qualità di Capo del Regime (<strong>${game.dictatorshipName}</strong>) puoi <strong>mettere fuori legge e sciogliere gli altri partiti</strong>: confischerai la loro tesoreria (<strong>+€ 35k</strong> ciascuno) e <strong>tutti i loro seggi a Montecitorio passeranno al tuo Partito Unico (${p.short}: ${p.seats}/400 seggi)</strong>!
                </p>
              </div>
              ${otherParties.length > 0 ? `
                <button class="btn btn-r" style="font-weight:900; padding:8px 14px;" onclick="outlawAllOppositionParties()">
                  🚫 DECRETO PARTITO UNICO: Metti Fuori Legge TUTTI i Partiti (40 ⚡)
                </button>
              ` : `<span style="color:#34d399; font-weight:900; font-size:12px;">✅ PARTITO UNICO INSTAURATO (100% Seggi a ${p.short})</span>`}
            </div>
          </div>
          ${dissolvedHtml}
          ${otherParties.length === 0 ? `
            <div class="box" style="text-align:center; padding:24px; border-color:var(--gold); margin-top:12px;">
              <h4 style="color:var(--gold-lt); font-size:16px;">🦅 STATO A PARTITO UNICO (${p.name} — 400 Seggi su 400)</h4>
              <p>Tutte le opposizioni sono state messe fuori legge e sciolte dal Tribunale Speciale. Controlla il Rischio Rivolta (${game.revoltRisk}%) nella scheda Governo!</p>
            </div>
          ` : `
            <div class="grid2" style="margin-top:12px;">
              ${otherParties.map(o => {
                const revoltHit = Math.max(2, Math.round(o.poll * 0.8));
                return `
                  <div class="box" style="border-color:rgba(239,68,68,0.4); margin-bottom:0;">
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
                      <div style="display:flex; align-items:center; gap:8px;">
                        <div style="width:28px; height:28px;">${o.customLogoCfg ? renderCustomPartyLogoSVG(o.customLogoCfg, o.short, o.color) : getPartySVG(o.id, o.short, o.color)}</div>
                        <div>
                          <strong style="color:${o.color}; font-size:13.5px;">${o.name} (${o.short})</strong>
                          <div style="font-size:10.5px; color:var(--muted);">Leader: <strong>${o.leader}</strong> • ${getIdeoLabel(getPartyIdeoScore(o))}</div>
                        </div>
                      </div>
                      <span style="font-size:11px; padding:2px 8px; border-radius:99px; background:var(--bg-1); font-weight:800;">${o.poll.toFixed(1)}% (${o.seats} seggi)</span>
                    </div>
                    <p style="font-size:11px; margin-bottom:8px;">
                      Impatto messa fuori legge: <strong>+${o.seats} seggi a ${p.short}, +€ 35k confiscati, +${revoltHit}% Rischio Rivolta</strong>
                    </p>
                    <button class="btn btn-r" style="width:100%; font-weight:800;" onclick="outlawPartyByRegime('${o.id}')">
                      🚫 Metti Fuori Legge ${o.short}, Arresta i Vertici & Confisca Seggi (15 ⚡)
                    </button>
                  </div>
                `;
              }).join('')}
            </div>
          `}
        `;
        return;
      }

      // Costruisci le coalizioni attive
      const coalMap = new Map();
      (game.parties || []).forEach(pt => {
        if (!pt || pt.isDissolved) return;
        if (pt.coalId && pt.coalId !== 'none') {
          if (!coalMap.has(pt.coalId)) coalMap.set(pt.coalId, []);
          coalMap.get(pt.coalId).push(pt);
        }
      });
      const coalitions = [...coalMap.entries()].map(([cid, members]) => {
        const sortedMembers = [...members].sort((a, b) => (b.poll || 0) - (a.poll || 0));
        const totalPoll = sortedMembers.reduce((s, x) => s + (Number(x.poll) || 0), 0);
        const totalSeats = sortedMembers.reduce((s, x) => s + (Number(x.seats) || 0), 0);
        const lead = getCoalLeaderParty(cid) || sortedMembers[0];
        const isOwn = Boolean(!isInd && p.coalId && p.coalId !== 'none' && cid === p.coalId);
        return { cid, name: getCoalName(cid), members: sortedMembers, totalPoll, totalSeats, lead, isOwn };
      }).sort((a, b) => {
        if (a.isOwn !== b.isOwn) return a.isOwn ? -1 : 1;
        return b.totalPoll - a.totalPoll;
      });

      const autonomousParties = (game.parties || [])
        .filter(pt => pt && !pt.isDissolved && (!pt.coalId || pt.coalId === 'none') && Number(pt.poll || 0) >= 0.05)
        .sort((a, b) => (b.poll || 0) - (a.poll || 0));

      const canInviteIntoCoalition = (!isInd && !isMember && !game.isImprisoned && !game.isRetired && (p.coalId === 'none' || isPlayerCoalitionMajoritySecretary(p.coalId)));

      // Se la coalizione selezionata non esiste più, torna all'elenco
      if (_selectedCoalitionId && !coalMap.has(_selectedCoalitionId)) {
        _selectedCoalitionId = null;
      }

      // VISTA 2: DETTAGLIO COALIZIONE A TUTTO SCHERMO
      if (_selectedCoalitionId) {
        const coal = coalitions.find(c => c.cid === _selectedCoalitionId);
        if (coal) {
          const isMyCoal = coal.isOwn;
          const isCoalLeader = isMyCoal && isPlayerCoalitionMajoritySecretary(coal.cid);
          const leadColor = coal.lead ? readablePartyColor(coal.lead.color) : 'var(--gold-lt)';

          box.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:12px;">
              <button type="button" class="btn" onclick="selectCoalitionView(null)">← Tutte le coalizioni</button>
              <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
                ${isMyCoal ? `<span style="font-size:11px; font-weight:800; color:#fde68a; background:rgba(234,179,8,0.16); border:1px solid var(--gold); padding:3px 9px; border-radius:99px;">⭐ La tua coalizione</span>` : ''}
                <span style="font-size:12px; font-weight:800; color:#34d399; background:var(--bg-1); border:1px solid var(--bd); padding:4px 10px; border-radius:8px;">${coal.totalPoll.toFixed(1)}% · ${coal.totalSeats}/400 seggi</span>
              </div>
            </div>

            <div class="box" style="border-color:${isMyCoal ? 'var(--gold)' : 'var(--bd)'}; margin-bottom:12px;">
              <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:10px;">
                <div>
                  <h3 style="margin:0 0 4px 0; color:${isMyCoal ? 'var(--gold-lt)' : '#f8fafc'}; font-size:18px;">${coal.name}</h3>
                  <div style="font-size:12px; color:var(--muted);">
                    Partito capofila: <strong style="color:${leadColor};">${coal.lead ? `${coal.lead.name} (${coal.lead.short})` : 'N/D'}</strong>
                    ${coal.lead ? ` · Leader: ${polLink(coal.lead.leader)}` : ''}
                    · <strong>${coal.members.length} partiti membri</strong>
                  </div>
                </div>
                ${!isInd && !game.isImprisoned && !game.isRetired ? (() => {
                  if (isMember) {
                    return `<span style="font-size:11px; color:#fde047; background:rgba(245,158,11,0.12); border:1px solid rgba(245,158,11,0.35); padding:5px 10px; border-radius:6px;">🔒 Gestione alleanze riservata al Segretario di ${p.short} (${polLink(p.leader)})</span>`;
                  }
                  if (isMyCoal) {
                    return `
                      <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
                        ${isCoalLeader ? `
                          <input type="text" id="customCoalInput" value="${coal.name}" placeholder="Nome coalizione..." style="width:185px; padding:6px 10px; font-size:12px;" />
                          <button class="btn btn-w" onclick="renamePlayerCoalition()">✏️ Rinomina</button>
                        ` : `<span style="font-size:11px; color:var(--muted);">Capofila: <strong>${coal.lead?.short || 'Alleato'}</strong></span>`}
                        <button class="btn btn-r" onclick="leaveCurrentCoalition()">🚪 Esci dalla coalizione</button>
                      </div>
                    `;
                  }
                  return `
                    <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
                      <button class="btn btn-m" onclick="requestJoinExistingCoalition('${coal.cid}')">➡️ Chiedi adesione a ${coal.name} (20 ⚡)</button>
                    </div>
                  `;
                })() : ''}
              </div>
            </div>

            <div class="grid2">
              ${coal.members.map(m => {
                const isMine = !isInd && m.id === p.id;
                const isLeadMember = coal.lead && m.id === coal.lead.id;
                const cmp = !isMine ? computeCompat(p, m) : null;
                const betrayal = (!isInd && !isMine) ? getBetrayal(p.id, m.id) : null;
                const isFrozen = Boolean(betrayal && betrayal.days > 0);
                const hasVeto = Boolean(cmp && cmp.hasVeto);
                const canImproveRel = Boolean(!isInd && !isMine && !game.isImprisoned && !game.isRetired && !isFrozen && !hasVeto);
                let improveBlockReason = '';
                if (game.isImprisoned) improveBlockReason = 'Bloccato: detenuto';
                else if (game.isRetired) improveBlockReason = 'Bloccato: ritirato dalla politica';
                else if (isFrozen) improveBlockReason = `Relazioni congelate (${betrayal.days}g residui)`;
                else if (hasVeto) improveBlockReason = 'Bloccato da veto attivo';

                const relPct = cmp ? Math.max(0, Math.min(100, Math.round(cmp.rel))) : 100;
                const relCol = relPct >= 62 ? '#10b981' : (relPct >= 42 ? '#f59e0b' : '#ef4444');
                const mCol = readablePartyColor(m.color);

                return `
                  <div class="coal-v12-member-card ${isMine ? 'is-mine' : ''}">
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:8px;">
                      <div style="display:flex; align-items:center; gap:9px; min-width:0; cursor:pointer;" onclick="openPartyInspectorModal('${m.id}')">
                        <div style="width:32px; height:32px; flex-shrink:0;">${m.customLogoCfg ? renderCustomPartyLogoSVG(m.customLogoCfg, m.short, m.color) : getPartySVG(m.id, m.short, m.color)}</div>
                        <div style="min-width:0;">
                          <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                            <strong style="color:${mCol}; font-size:13.5px;">${m.name} (${m.short})</strong>
                            ${isLeadMember ? `<span style="font-size:10px; font-weight:800; color:#fde68a; background:rgba(234,179,8,0.16); border:1px solid rgba(234,179,8,0.5); padding:1px 6px; border-radius:99px;">👑 Capofila</span>` : ''}
                            ${isMine ? `<span style="font-size:10px; font-weight:800; color:#34d399;">[TU]</span>` : ''}
                          </div>
                          <div style="font-size:11px; color:var(--muted);">Leader: <strong>${polLink(m.leader)}</strong> · ${getIdeoLabel(getPartyIdeoScore(m))}</div>
                        </div>
                      </div>
                      <span style="font-size:12px; padding:3px 9px; border-radius:99px; background:var(--bg-1); font-weight:900; white-space:nowrap;">${Number(m.poll || 0).toFixed(1)}% · ${m.seats || 0}s</span>
                    </div>

                    ${!isMine && !isInd && cmp ? `
                      <div style="margin-bottom:8px;">
                        <div style="display:flex; justify-content:space-between; font-size:11px; color:var(--muted);">
                          <span>Rapporto con ${p.short}: <strong style="color:${relCol};">${relPct}%</strong> (Affinità: ${cmp.progScore}%)</span>
                          <span>${isFrozen ? '<strong style="color:#f87171;">❄️ Relazioni congelate</strong>' : (hasVeto ? '<strong style="color:#f87171;">⛔ Veto attivo</strong>' : '<span style="color:#34d399;">✅ Nessun veto</span>')}</span>
                        </div>
                        <div class="coal-v12-rel-bar"><div class="coal-v12-rel-fill" style="width:${relPct}%; background:${relCol};"></div></div>
                      </div>

                      <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
                        <button type="button" class="btn btn-m" style="padding:5px 9px; font-size:11px;" ${canImproveRel ? '' : 'disabled'} onclick="diploAct('${m.id}','summit')">
                          🤝 Migliora relazioni (12 ⚡)
                        </button>
                        ${!canImproveRel && improveBlockReason ? `<span style="font-size:10.5px; color:#fca5a5;">${improveBlockReason}</span>` : ''}
                        ${!isMember && hasVeto && cmp.progScore >= 48 && !game.isImprisoned ? `<button type="button" class="btn btn-w" style="padding:5px 9px; font-size:11px;" onclick="diploAct('${m.id}','liftVeto')">🕊️ Patto di disgelo (20 ⚡)</button>` : ''}
                        ${!game.isImprisoned ? `<button type="button" class="btn" style="padding:5px 9px; font-size:11px;" onclick="diploAct('${m.id}','attack')">⚔️ Attacca (10 ⚡)</button>` : ''}
                        <button type="button" class="btn" style="padding:5px 9px; font-size:11px;" onclick="openPartyInspectorModal('${m.id}')">🔍 Dossier</button>
                        ${!isMember && isMyCoal && isCoalLeader && !game.isImprisoned ? `<button type="button" class="btn btn-r" style="padding:5px 9px; font-size:11px;" onclick="expelCoalitionMember('${m.id}')">✖ Espelli</button>` : ''}
                      </div>
                    ` : `
                      <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
                        <button type="button" class="btn" style="padding:5px 9px; font-size:11px;" onclick="openPartyInspectorModal('${m.id}')">🔍 Dossier partito</button>
                        ${isSuperPartesPres ? `<button type="button" class="btn" style="padding:5px 9px; font-size:11px;" onclick="diploAct('${m.id}','summit')">🤝 Colloquio istituzionale (12 ⚡)</button>` : ''}
                      </div>
                    `}
                  </div>
                `;
              }).join('')}
            </div>
          `;
          return;
        }
      }

      // VISTA 1: ELENCO DELLE COALIZIONI (CENTRATO SULLE COALIZIONI)
      box.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
          <div style="font-size:12px; color:var(--muted);">
            Clicca su una coalizione per aprire la schermata completa con partiti membri, rapporti e azioni.
          </div>
          ${!isInd && !isMember && p.coalId === 'none' && !game.isImprisoned && !game.isRetired ? `
            <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
              <input type="text" id="customCoalInput" value="" placeholder="Nome nuova coalizione..." style="width:185px; padding:5px 9px; font-size:11.5px;" />
              <button class="btn btn-w" style="font-size:11.5px;" onclick="renamePlayerCoalition()">✨ Fonda nuova coalizione</button>
            </div>
          ` : ''}
        </div>

        ${coalitions.length === 0 ? `
          <div class="box" style="text-align:center; padding:20px;">
            <p style="margin:0; color:var(--muted);">Nessuna coalizione attiva in questo momento. I partiti corrono autonomamente.</p>
          </div>
        ` : `
          <div class="coal-v12-grid">
            ${coalitions.map(c => {
              const leadCol = c.lead ? readablePartyColor(c.lead.color) : 'var(--gold-lt)';
              return `
                <button type="button" class="coal-v12-card ${c.isOwn ? 'is-own' : ''}" onclick="selectCoalitionView('${c.cid}')">
                  <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px; margin-bottom:8px;">
                    <div>
                      <div style="display:flex; align-items:center; gap:7px; flex-wrap:wrap;">
                        <strong style="font-size:15.5px; color:${c.isOwn ? 'var(--gold-lt)' : '#f8fafc'};">${c.name}</strong>
                        ${c.isOwn ? `<span style="font-size:10px; font-weight:800; color:#fde68a; background:rgba(234,179,8,0.18); border:1px solid var(--gold); padding:1px 7px; border-radius:99px;">⭐ La tua coalizione</span>` : ''}
                      </div>
                      <div style="font-size:11px; color:var(--muted); margin-top:2px;">
                        Capofila: <strong style="color:${leadCol};">${c.lead ? c.lead.short : 'N/D'}</strong>${c.lead ? ` (${cleanPolDisplayName(c.lead.leader)})` : ''} · ${c.members.length} partiti
                      </div>
                    </div>
                    <div style="text-align:right; flex-shrink:0;">
                      <div style="font-family:'JetBrains Mono',monospace; font-size:16px; font-weight:900; color:#34d399;">${c.totalPoll.toFixed(1)}%</div>
                      <div style="font-size:10.5px; color:var(--muted);">${c.totalSeats} seggi</div>
                    </div>
                  </div>
                  <div style="display:flex; flex-wrap:wrap; gap:6px; align-items:center;">
                    ${c.members.map(m => `
                      <span style="display:inline-flex; align-items:center; gap:4px; background:rgba(2,6,23,0.65); border:1px solid ${m.color}88; padding:2px 7px; border-radius:99px; font-size:11px;">
                        <span style="width:14px; height:14px; display:inline-block;">${m.customLogoCfg ? renderCustomPartyLogoSVG(m.customLogoCfg, m.short, m.color) : getPartySVG(m.id, m.short, m.color)}</span>
                        <strong style="color:${readablePartyColor(m.color)};">${m.short}</strong>
                        <span style="color:var(--muted); font-size:10px;">${Number(m.poll || 0).toFixed(1)}%</span>
                      </span>
                    `).join('')}
                  </div>
                </button>
              `;
            }).join('')}
          </div>
        `}

        ${autonomousParties.length > 0 ? `
          <div class="box" style="margin-bottom:0;">
            <h4 style="color:var(--gold-lt); margin:0 0 8px 0; font-size:13px;">Partiti autonomi (fuori dalle coalizioni) · ${autonomousParties.length}</h4>
            <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(250px, 1fr)); gap:8px;">
              ${autonomousParties.map(o => {
                const isMine = !isInd && o.id === p.id;
                const cmp = !isMine && !isInd ? computeCompat(p, o) : null;
                const betrayal = (!isInd && !isMine) ? getBetrayal(p.id, o.id) : null;
                const isFrozen = Boolean(betrayal && betrayal.days > 0);
                const canInvite = Boolean(canInviteIntoCoalition && !isMine && cmp && !cmp.hasVeto && !isFrozen && cmp.total >= 52);
                const canImprove = Boolean(!isInd && !isMine && !game.isImprisoned && !game.isRetired && cmp && !cmp.hasVeto && !isFrozen);
                return `
                  <div style="background:var(--bg-1); border:1px solid ${isMine ? 'var(--gold)' : 'var(--bd)'}; border-radius:8px; padding:8px 10px;">
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:5px;">
                      <span style="display:flex; align-items:center; gap:6px; cursor:pointer; min-width:0;" onclick="openPartyInspectorModal('${o.id}')">
                        <span style="width:20px; height:20px; flex-shrink:0;">${o.customLogoCfg ? renderCustomPartyLogoSVG(o.customLogoCfg, o.short, o.color) : getPartySVG(o.id, o.short, o.color)}</span>
                        <strong style="color:${readablePartyColor(o.color)}; font-size:12px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${o.name} (${o.short})</strong>
                      </span>
                      <span style="font-size:11px; font-weight:800; white-space:nowrap;">${Number(o.poll || 0).toFixed(1)}%</span>
                    </div>
                    <div style="display:flex; gap:5px; flex-wrap:wrap; align-items:center;">
                      <button type="button" class="btn" style="padding:3px 7px; font-size:10.5px;" onclick="openPartyInspectorModal('${o.id}')">🔍 Dossier</button>
                      ${!isMine && !isInd ? `<button type="button" class="btn btn-m" style="padding:3px 7px; font-size:10.5px;" ${canImprove ? '' : 'disabled'} onclick="diploAct('${o.id}','summit')">🤝 Relazioni (12 ⚡)</button>` : ''}
                      ${canInvite ? `<button type="button" class="btn btn-w" style="padding:3px 7px; font-size:10.5px;" onclick="diploAct('${o.id}','invite')">➕ Invita nel Polo (22 ⚡)</button>` : ''}
                      ${!isMine && !isInd && !isMember && cmp?.hasVeto && cmp.progScore >= 48 && !game.isImprisoned ? `<button type="button" class="btn btn-w" style="padding:3px 7px; font-size:10.5px;" onclick="diploAct('${o.id}','liftVeto')">🕊️ Disgelo</button>` : ''}
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        ` : ''}

        ${dissolvedHtml}
      `;
    }


function resolvePersonVisualStyle(polOrIdOrName, partyById) {
      if (!polOrIdOrName) {
        return { polId: '', fullName: 'Vacante', surname: 'Vacante', color: '#94a3b8', affiliation: 'Vacante' };
      }
      let pol = null;
      let fallbackName = '';
      let fallbackPartyId = null;
      let fallbackIndArea = null;
      if (typeof polOrIdOrName === 'object') {
        pol = POLITICIANS.find(x => x.id === polOrIdOrName.id) || POLITICIANS.find(x => normPolName(x.name) === normPolName(polOrIdOrName.name)) || polOrIdOrName;
        fallbackName = polOrIdOrName.name || pol?.name || '';
        fallbackPartyId = polOrIdOrName.partyId || pol?.partyId || null;
        fallbackIndArea = polOrIdOrName.indArea || pol?.indArea || null;
      } else {
        const s = String(polOrIdOrName);
        pol = POLITICIANS.find(x => x.id === s) || POLITICIANS.find(x => normPolName(x.name) === normPolName(s)) || null;
        fallbackName = pol ? pol.name : s;
        fallbackPartyId = pol ? pol.partyId : null;
        fallbackIndArea = pol ? pol.indArea : null;
      }
      const isPlayerRef = Boolean(pol && (pol.isPlayer || isPlayerPolitician(pol)));
      const effPid = isPlayerRef
        ? ((game.partyRole === 'independent' || game.partyRole === 'president_rep' || game.playerPartyId === 'ind') ? 'ind' : game.playerPartyId)
        : (pol ? getEffectivePoliticianPartyId(pol) : fallbackPartyId);
      const pt = effPid ? (partyById ? partyById.get(effPid) : game.parties.find(x => x.id === effPid)) : null;
      const fullName = cleanPolDisplayName(pol?.name || fallbackName || 'N/D');
      const surname = extractItalianSurname(fullName);
      const polId = isPlayerRef ? 'player_leader_pol' : (pol?.id || fullName);
      if (pt && pt.id !== 'ind' && pt.id !== 'tech') {
        return { polId, fullName, surname, color: readablePartyColor(pt.color), affiliation: pt.name };
      }
      const indMeta = getIndependentIdeologyMeta(polId || fullName, { prevArea: fallbackIndArea });
      return {
        polId,
        fullName,
        surname,
        color: indMeta ? indMeta.readableColor : '#cbd5e1',
        affiliation: indMeta ? indMeta.fullLabel : 'Indipendente di centro'
      };
    }

function formatLongItalianDateStr(dateStr) {
      if (!dateStr) return '';
      const s = String(dateStr).trim();
      const map = {
        gen: 'gennaio', feb: 'febbraio', mar: 'marzo', apr: 'aprile',
        mag: 'maggio', giu: 'giugno', lug: 'luglio', ago: 'agosto',
        set: 'settembre', ott: 'ottobre', nov: 'novembre', dic: 'dicembre'
      };
      return s.replace(/\b(gen|feb|mar|apr|mag|giu|lug|ago|set|ott|nov|dic)\b\.?/i, (m, abbr) => map[abbr.toLowerCase()] || m);
    }

function inferHistoricalAlignment5(gr, fallbackAlign = 'Centro') {
      const allowed = new Set(['Sinistra', 'Centrosinistra', 'Centro', 'Centrodestra', 'Destra']);
      if (gr && allowed.has(gr.alignment5)) return gr.alignment5;
      const c = String(gr?.coalName || '').toLowerCase();
      if (c.includes('estrema sinistra') || c.includes('sinistra radicale')) return 'Sinistra';
      if (c.includes('centrosinistra') || c.includes('progressist')) return 'Centrosinistra';
      if (c.includes('centrodestra') || c.includes('conservator')) return 'Centrodestra';
      if (c.includes('destra')) return 'Destra';
      if (c.includes('sinistra')) return 'Sinistra';
      if (c.includes('tecnico') || c.includes('unità') || c.includes('larghe') || c.includes('centro')) return 'Centro';
      return allowed.has(fallbackAlign) ? fallbackAlign : 'Centro';
    }

export function buildRepublicGovernmentAlboEntries() {
      const curAlign5 = getCurrentGovernmentAlignment5();
      const inGameRaw = Array.isArray(game.governmentHistory) ? [...game.governmentHistory] : [];
      const entries = [];
      let hasInitialMeloniInGame = false;

      for (let i = inGameRaw.length - 1; i >= 0; i--) {
        const gr = inGameRaw[i];
        if (!gr) continue;
        const isCurrent = (gr.endTurn === null || gr.endTurn === undefined);
        const isInitialMeloni = (Number(gr.govIndex) === 1 && Number(gr.cabinetNumber || 1) === 1 && /meloni/i.test(String(gr.pmName || gr.name || '')));
        if (isInitialMeloni) hasInitialMeloniInGame = true;
        const displayName = gr.name || `Governo ${extractItalianSurname(gr.pmName || 'Meloni')}`;
        const alignment = isCurrent ? curAlign5 : inferHistoricalAlignment5(gr, curAlign5);
        const start = isInitialMeloni ? '22 ottobre 2022' : formatLongItalianDateStr(gr.startDateStr || '');
        const end = isCurrent ? null : formatLongItalianDateStr(gr.endDateStr || '');
        entries.push({ name: displayName, alignment, start, end, isCurrent });
      }

      // Aggiunge l'albo storico statico dal più recente (Meloni/Draghi) fino a De Gasperi II, evitando duplicazione di Meloni
      const histRev = [...REPUBLIC_HISTORICAL_GOVERNMENTS].reverse();
      for (const h of histRev) {
        const isHistMeloni = (h.surname === 'Meloni' && !h.roman && h.start === '22 ottobre 2022');
        if (isHistMeloni && hasInitialMeloniInGame) continue;
        const displayName = h.roman ? `Governo ${h.surname} ${h.roman}` : `Governo ${h.surname}`;
        entries.push({
          name: displayName,
          alignment: h.alignment,
          start: h.start,
          end: h.end,
          isCurrent: isHistMeloni && entries.length === 0
        });
      }
      return entries;
    }

export function buildRepublicGovernmentAlboHtml() {
      const entries = buildRepublicGovernmentAlboEntries();
      return entries.map(e => `
        <div class="gov-v11-albo-row ${e.isCurrent ? 'is-current' : ''}">
          <div>
            <strong style="color:${e.isCurrent ? 'var(--gold-lt)' : '#f8fafc'};">${e.name}</strong>
            <span style="color:var(--muted);"> (${e.alignment})</span>
          </div>
          <div style="font-size:11.5px; color:${e.isCurrent ? '#34d399' : 'var(--muted)'}; white-space:nowrap;">
            ${e.start} · ${e.isCurrent ? 'In carica' : (e.end || '—')}
          </div>
        </div>
      `).join('');
    }

export function openMinisterReplaceModal(minId) {
      const m = MINISTRIES.find(x => x.id === minId);
      if (!m) return;
      const p = getP();
      const isPlayerPM = (normPolName(game.currentPM) === normPolName(game.leader.name) && (p.inGov || game.isTechnicalGov)) || (game.stateForm === 'presidenziale' && game.president.isPlayer) || game.isDictatorship;
      if (!isPlayerPM || game.isImprisoned || game.isRetired) return;

      const govParties = game.parties.filter(pt => pt.inGov && pt.seats > 0 && !isClosedRegionalParty(pt));
      const govPartyIds = new Set(govParties.map(pt => pt.id));
      const partyById = new Map(game.parties.map(pt => [pt.id, pt]));
      const cur = game.cabinet[m.id] || { id: `vacant_${m.id}`, name: 'Vacante' };
      const lookupOffice = buildOfficeLookupMap(false);
      const candidates = POLITICIANS
        .filter(x => isPoliticianActive(x) && x.id !== cur.id && (govPartyIds.has(getEffectivePoliticianPartyId(x)) || getEffectivePoliticianPartyId(x) === 'tech'))
        .sort((a, b) => (b.comp || 70) - (a.comp || 70));

      const deptLabel = m.name.replace(/^[^\p{L}\p{N}]+/u, '').trim();
      const optionsHtml = candidates.map(pol => {
        const effPid = getEffectivePoliticianPartyId(pol);
        const pO = partyById.get(effPid);
        const aff = pO ? pO.name : getIndependentIdeologyMeta(pol).fullLabel;
        const busy = lookupOffice(pol, m.id);
        return `<option value="${pol.id}" ${busy ? 'disabled' : ''}>${pol.isPlayer ? '[TU] ' : ''}${pol.name} — ${aff} · Comp. ${pol.comp || 75}${busy ? ` [Già: ${busy}]` : ''}</option>`;
      }).join('');

      openModal(
        `Sostituisci ministro — ${deptLabel}`,
        `<div style="font-size:13px; color:var(--text); line-height:1.5;">
          Ministro attuale: <strong>${cur.name}</strong>.<br>
          Scegli il nuovo titolare tra i parlamentari di maggioranza e gli indipendenti disponibili (costo: <strong>12 ⚡</strong>):
          <select id="modalReplaceMinSelect" style="width:100%; margin-top:10px; padding:8px; font-size:12.5px;">
            <option value="">-- Seleziona nuovo ministro --</option>
            ${optionsHtml}
          </select>
        </div>`,
        [
          {
            label: 'Conferma sostituzione (12 ⚡)',
            fn: () => {
              const sel = document.getElementById('modalReplaceMinSelect');
              const polId = sel ? sel.value : '';
              if (!polId) { alert('Seleziona un candidato prima di confermare.'); return; }
              closeModal();
              renderMinTab._lastSig = '';
              if (typeof window.assignMin === 'function') window.assignMin(m.id, polId);
            }
          },
          { label: 'Annulla', fn: () => closeModal() }
        ]
      );
    }

export function renderMinTab() {
      const box = document.getElementById('cMin');
      if (!box) return;
      ensurePlayerInPoliticians();
      const p = getP();
      const govParties = game.parties.filter(pt => pt.inGov && pt.seats > 0).sort((a, b) => (b.seats || 0) - (a.seats || 0));
      const isSuperPartesPres = Boolean(game.president.isPlayer && game.stateForm !== 'presidenziale');
      const isPlayerPM = (normPolName(game.currentPM) === normPolName(game.leader.name) && (p.inGov || game.isTechnicalGov)) || (game.stateForm === 'presidenziale' && game.president.isPlayer) || game.isDictatorship;
      const isPresidential = (game.stateForm === 'presidenziale');
      const myMin = getPlayerMinistry();
      const hasPartyMinsInCab = Boolean(p && p.id !== 'ind' && getPartyCabinetMinisters(p.id).length > 0);
      const effectivePartyInGov = Boolean(p && (p.inGov || hasPartyMinsInCab));
      const canReplaceMinisters = (!game.isImprisoned && !game.isRetired && isPlayerPM);
      const canRequestDelegation = (!isPlayerPM && p.inGov && game.partyRole === 'secretary' && !game.isImprisoned && !game.isRetired && !isSuperPartesPres);
      const canOpenGovCrisis = (!isSuperPartesPres && !game.isRetired && !game.isImprisoned && !game.isDictatorship && (isPlayerPM || (effectivePartyInGov && game.partyRole === 'secretary')));

      // Memoizzazione leggera per evitare ridisegni inutili a ogni giorno pseudo-live (scroll/hover intatti)
      const cabSig = MINISTRIES.map(m => {
        const c = game.cabinet[m.id];
        return c ? `${c.id}:${getEffectivePoliticianPartyId(c)}:${c.comp}:${isVicePremier(c.id) ? 1 : 0}` : 'vac';
      }).join('|');
      const govAlign5 = getCurrentGovernmentAlignment5();
      const govSig = [
        game.currentPM,
        game.currentGovName,
        game.currentGovNumberForPM,
        govAlign5,
        game.currentGovCoalId,
        game.isTechnicalGov ? 1 : 0,
        game.isDictatorship ? 1 : 0,
        game.stateForm,
        game.currentGovCaretaker?.regentName || '',
        game.president?.name || '',
        game.senateSpeaker?.id || '',
        game.senateSpeaker?.partyId || '',
        game.chamberSpeaker?.id || '',
        game.chamberSpeaker?.partyId || '',
        govParties.map(x => `${x.id}:${x.seats}`).join(','),
        cabSig,
        canReplaceMinisters ? 1 : 0,
        canRequestDelegation ? 1 : 0,
        canOpenGovCrisis ? 1 : 0,
        myMin ? myMin.ministry.id : '',
        (game.governmentHistory || []).length,
        (game.governmentHistory || []).slice(-1)[0]?.endDateStr || ''
      ].join('#');
      if (renderMinTab._lastSig === govSig && box.childElementCount > 0) return;
      renderMinTab._lastSig = govSig;

      const partyById = new Map(game.parties.map(pt => [pt.id, pt]));
      const pmDisplayName = isPresidential ? game.president.name : game.currentPM;
      const pmStyle = resolvePersonVisualStyle(pmDisplayName, partyById);
      const govNum = Math.max(1, Number(game.currentGovNumberForPM) || 1);
      const govRoman = govNum >= 2 ? ` ${toRomanNumeral(govNum)}` : '';

      const senStyle = resolvePersonVisualStyle(game.senateSpeaker || { id: 'larussa', name: 'Ignazio La Russa', partyId: 'fdi' }, partyById);
      const chamStyle = resolvePersonVisualStyle(game.chamberSpeaker || { id: 'fontana_l', name: 'Lorenzo Fontana', partyId: 'lega' }, partyById);

      const supportHtml = govParties.length > 0
        ? govParties.map(pt => `<span class="gov-v11-party-link" style="color:${readablePartyColor(pt.color)};" onclick="openPartyInspectorModal('${pt.id}')"><span>${pt.name}</span> <span class="gov-v11-party-seats">${pt.seats}</span></span>`).join('<span style="color:var(--muted);">·</span>')
        : `<span style="color:var(--muted);">Nessun partito parlamentare in maggioranza</span>`;

      const statusNote = game.isDictatorship
        ? `Regime autoritario · ${game.dictatorshipName || 'Pieni poteri'}`
        : (game.currentGovCaretaker?.regentName
          ? `Affari correnti · Reggente ${game.currentGovCaretaker.regentName}`
          : (game.isTechnicalGov
            ? (game.techGovMode === 'pure_tech' ? 'Governo tecnico' : 'Governo di unità nazionale')
            : (isPresidential ? 'Esecutivo presidenziale' : '')));

      const alboRowsHtml = (typeof window.buildRepublicGovernmentAlboHtml === 'function')
        ? window.buildRepublicGovernmentAlboHtml()
        : (Array.isArray(game.governmentHistory) ? [...game.governmentHistory].reverse() : []).map(gr => `
            <div class="gov-v11-albo-row ${gr.endTurn === null ? 'is-current' : ''}">
              <div>
                <strong style="color:${gr.endTurn === null ? 'var(--gold-lt)' : '#f8fafc'};">${gr.name}</strong>
                <span style="color:var(--muted);"> (${gr.alignment5 || govAlign5})</span>
              </div>
              <div style="font-size:11px; color:${gr.endTurn === null ? '#34d399' : 'var(--muted)'}; white-space:nowrap;">
                ${gr.startDateStr} · ${gr.endDateStr ? gr.endDateStr : 'In carica'}
              </div>
            </div>
          `).join('');

      box.innerHTML = `
        <div class="gov-v11-hero">
          <h2 class="gov-v11-title">
            Governo <span class="gov-v11-surname" style="color:${pmStyle.color};" onclick="openPoliticianCardModal('${pmStyle.polId}')">${pmStyle.surname}</span>${govRoman}<span class="gov-v11-align">(${govAlign5})</span>
          </h2>
          ${statusNote ? `<div class="gov-v11-substatus">${statusNote}</div>` : ''}
          <div class="gov-v11-support">
            <span class="gov-v11-support-label">Sostenuto da:</span>
            ${supportHtml}
            ${canOpenGovCrisis ? `<button class="btn btn-r" style="margin-left:8px; padding:4px 10px; font-size:11px;" onclick="openCrisis()">${game.stateForm === 'presidenziale' ? '🦅 Rimpasto esecutivo' : (isPlayerPM ? '💣 Dimissioni / Apri crisi' : `💣 Ritira ${p.short} dal governo`)}</button>` : ''}
          </div>
          ${(canReplaceMinisters || canRequestDelegation) ? `
            <div class="gov-v11-support-actions">
              ${canReplaceMinisters ? `<button class="btn btn-w" onclick="openManualGovernmentFormationModal(game.parties.filter(x=>x.inGov && x.seats > 0), game.currentPM, game.currentGovCoalId, { isReshuffle: true })">Rimpasto</button>` : ''}
              ${canRequestDelegation ? `<button class="btn" style="font-size:11.5px;" onclick="requestAlliedDelegationAdjustment()">Verifica delegazione (20 ⚡)</button>` : ''}
            </div>
          ` : ''}
        </div>

        <div class="gov-v11-speakers">
          <div class="gov-v11-speaker-card">
            <div class="gov-v11-speaker-role">Presidente del Senato</div>
            <div class="gov-v11-speaker-surname" style="color:${senStyle.color};" onclick="openPoliticianCardModal('${senStyle.polId}')">${senStyle.surname}</div>
          </div>
          <div class="gov-v11-speaker-card">
            <div class="gov-v11-speaker-role">Presidente della Camera</div>
            <div class="gov-v11-speaker-surname" style="color:${chamStyle.color};" onclick="openPoliticianCardModal('${chamStyle.polId}')">${chamStyle.surname}</div>
          </div>
        </div>

        ${myMin ? `
          <div class="gov-v11-min-bar">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:7px;">
              <strong style="color:#fde68a; font-size:12.5px;">Il tuo dicastero: ${myMin.ministry.name.replace(/^[^\p{L}\p{N}]+/u, '').trim()}</strong>
              <span style="font-size:11px; color:var(--muted);">Azioni ministeriali</span>
            </div>
            <div class="grid3">
              <button class="btn btn-m" onclick="playerMinistryAction('directive')">Direttiva (18 ⚡ · +1 Reputazione)</button>
              <button class="btn btn-w" onclick="playerMinistryAction('funds')">Fondi e cantieri (€ 25k · 20 ⚡ · +0.08% PIL)</button>
              <button class="btn" onclick="playerMinistryAction('media')">Conferenza stampa (14 ⚡ · +4% Credibilità)</button>
            </div>
          </div>
        ` : ''}

        <div class="gov-v11-ministries">
          ${MINISTRIES.map(m => {
            const cur = game.cabinet[m.id] || { id: `vacant_${m.id}`, name: 'Vacante (Interim)', comp: 75, partyId: 'tech' };
            const isVacant = String(cur.id || '').startsWith('vacant_') || /^vacante/i.test(String(cur.name || ''));
            const isMe = !isVacant && (cur.isPlayer || normPolName(cur.name) === normPolName(game.leader.name));
            const isVP = !isVacant && isVicePremier(cur.id);
            const deptLabel = m.name.replace(/^[^\p{L}\p{N}]+/u, '').trim();
            const mStyle = isVacant
              ? { polId: '', fullName: 'Vacante (Interim)', color: '#fca5a5', affiliation: 'Interim' }
              : resolvePersonVisualStyle(cur, partyById);
            const compVal = Math.round(Number(cur.comp ?? cur.competence ?? 75));
            const starHtml = canReplaceMinisters && !isVacant
              ? `<button type="button" class="gov-v11-vp-star is-btn ${isVP ? 'is-active' : ''}" data-gtip="${isVP ? 'Revoca Vicepremier' : 'Nomina Vicepremier'}" onclick="renderMinTab._lastSig=''; toggleVicePremierAction('${cur.id}')">${isVP ? '★' : '☆'}</button>`
              : (isVP ? `<span class="gov-v11-vp-star is-active" data-gtip="Vicepremier">★</span>` : '');

            return `
              <div class="gov-v11-min-card ${isMe ? 'is-player' : ''} ${isVacant ? 'is-vacant' : ''}">
                ${starHtml}
                <div>
                  <div class="gov-v11-min-dept">${deptLabel}</div>
                  ${isVacant
                    ? `<div class="gov-v11-min-name" style="color:#fca5a5; cursor:default;">Vacante (Interim)</div>`
                    : `<div class="gov-v11-min-name" style="color:${mStyle.color};" onclick="openPoliticianCardModal('${mStyle.polId}')">${mStyle.fullName}${isMe ? ' <span style="font-size:10px; color:#fde68a;">[TU]</span>' : ''}</div>`
                  }
                  <div class="gov-v11-min-meta">${isVacant ? 'Incarico ad interim' : `${mStyle.affiliation} · Competenza ${compVal}`}</div>
                </div>
                ${canReplaceMinisters ? `
                  <div class="gov-v11-min-actions">
                    <button type="button" class="btn" style="width:100%; font-size:11px; padding:4px 8px;" onclick="openMinisterReplaceModal('${m.id}')">Sostituisci</button>
                  </div>
                ` : ''}
              </div>
            `;
          }).join('')}
        </div>

        <div class="gov-v11-albo-box">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
            <h4 style="color:#fde68a; margin:0; font-size:13px;">Albo storico dei governi della Repubblica</h4>
          </div>
          <div class="gov-v11-albo-list">${alboRowsHtml}</div>
        </div>
      `;
    }


export function renderGovTab() {
      const box = document.getElementById('cGov');
      if (!box) return;
      const p = getP();
      const isSuperPartesPres = Boolean(game.president.isPlayer && game.stateForm !== 'presidenziale');
      const isPlayerActualPM = (normPolName(game.currentPM) === normPolName(game.leader.name)) || (game.stateForm === 'presidenziale' && game.president.isPlayer) || game.isDictatorship;
      const hasPartyMinsInCab = Boolean(p && p.id !== 'ind' && getPartyCabinetMinisters(p.id).length > 0);
      const effectivePartyInGov = Boolean(p && (p.inGov || hasPartyMinsInCab));
      const canOpenGovCrisis = !isSuperPartesPres && !game.isRetired && (isPlayerActualPM || (effectivePartyInGov && game.partyRole === 'secretary'));
      const curStateForm = STATE_FORMS.find(s => s.id === game.stateForm) || STATE_FORMS[0];
      const pIdeo = getPartyIdeoScore(p);
      const isExtremist = (pIdeo <= 0.85 || pIdeo >= 3.15);
      const isModerate = (pIdeo > 1.25 && pIdeo < 2.75);

      let coupChance = 5 + (p.poll * 1.35);
      if (isExtremist) coupChance += 30;
      else if (isModerate) coupChance -= 38;
      else coupChance -= 10;

      if (game.cabinet['interni']?.partyId === game.playerPartyId) coupChance += 12;
      if (game.cabinet['difesa']?.partyId === game.playerPartyId) coupChance += 14;
      coupChance += (game.militaryLoyalty - 30) * 0.45;
      coupChance = Math.max(3, Math.min(92, Math.round(coupChance)));

      const estDef = computeStructuralDeficit(game.budget, game.defenseSpendGDP, game.fiscalAdjustment);
      const techMinCount = Object.values(game.cabinet || {}).filter(c => c?.partyId === 'tech').length;
      const polMinCount = Math.max(0, MINISTRIES.length - techMinCount);
      const oppSignatories = Math.max(
        p.seats || 0,
        game.parties.filter(x => !x.inGov && x.seats > 0 && (p.id === 'ind' || x.id === p.id || (p.coalId !== 'none' && x.coalId === p.coalId) || (!computeCompat(p, x).vetoed && computeCompat(p, x).score >= 58))).reduce((s, x) => s + x.seats, 0)
      );

      const dictatorshipPanel = game.isDictatorship ? `
        <div class="box" style="border:2px solid #ef4444; background:linear-gradient(135deg, rgba(153,27,27,0.35), rgba(15,10,15,0.95)); margin-bottom:14px;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
            <div>
              <h4 style="color:#fca5a5;">🦅 CONSIGLIO SUPREMO DEL REGIME — ${game.dictatorshipName || 'DITTATURA IN VIGORE'}</h4>
              <p>
                Stai governando con pieni poteri extra-costituzionali. Se il <strong>Consenso Popolare (${p.poll.toFixed(1)}%)</strong> è basso, il <strong>Rischio Rivolta (${game.revoltRisk}%)</strong> sale ogni settimana fino al rovesciamento del regime e al tuo arresto! Puoi mettere fuori legge i partiti nella scheda <em>Partiti & Coalizioni</em>.
              </p>
            </div>
            <span style="padding:5px 10px; border-radius:8px; font-size:12px; font-weight:800; background:rgba(0,0,0,0.5); color:#fde047; border:1px solid #ef4444;">
              🔥 Rischio Rivolta: ${game.revoltRisk}% • 🪖 Fedeltà Forze Armate: ${game.militaryLoyalty}%
            </span>
          </div>
          <div class="grid2" style="margin-top:8px;">
            <button class="btn btn-m" onclick="regimeAction('welfare')">🍞 Decreto Sociale & Calmiere Prezzi (€ 60k • 25 ⚡ → +2.2% Consenso, -14% Rivolta)</button>
            <button class="btn btn-w" onclick="regimeAction('propaganda')">📺 Propaganda a Reti Unificate & Adunate (20 ⚡ → +1.2% Consenso, -10% Rivolta)</button>
            <button class="btn btn-r" onclick="regimeAction('purge')">🕵️ Polizia Segreta & Coprifuoco (22 ⚡ → +12% Fedeltà Militare, -18% Rivolta, -1% Consenso)</button>
            <button class="btn" onclick="regimeAction('restoreDemo')">🕊️ Sciogli il Regime e Ripristina la Democrazia Costituzionale (30 ⚡)</button>
          </div>
        </div>
      ` : '';

      box.innerHTML = `
        ${dictatorshipPanel}

        <div style="margin-bottom:14px;">
          <!-- LEGGE DI BILANCIO CON SLIDER CONTINUI AD ALTA PRECISIONE (STEP 0.1) -->
          <div class="box" style="margin-bottom:0;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
              <h4 style="color:var(--gold-lt); margin:0;">📊 Legge di Bilancio & Manovra Finanziaria (Slider Continui)</h4>
              <span style="font-size:11px; background:var(--bg-1); padding:3px 8px; border-radius:6px; border:1px solid var(--bd);">
                Deficit Strutturale: <strong id="lblEstDeficit" style="color:${estDef>3.5?'#f87171':(estDef>3.0?'#fde047':'#34d399')};">${estDef}%</strong>
              </span>
            </div>
            ${isSuperPartesPres ? `
              <div style="font-size:12px; color:var(--txt); line-height:1.5; background:rgba(212,175,55,0.08); border:1px solid var(--gold-bd); padding:10px; border-radius:8px;">
                👑 <strong>Ruolo del Quirinale sul bilancio:</strong> autorizzi la manovra e ne verifichi le coperture, restando fuori dall’indirizzo politico.<br>
                Usa la scheda <em>🪑 Emiciclo &amp; Quirinale</em> per esercitare <strong>Pressione istituzionale</strong> (-6 pt Spread), <strong>Rinvio</strong> o <strong>Verifica di Fiducia</strong> se la stabilità scende in crisi (&le; 38%).
              </div>
            ` : ((effectivePartyInGov || isPlayerActualPM) && !game.isImprisoned ? `
              <div class="fld">
                <label style="display:flex; justify-content:space-between;"><span>Pressione Fiscale Complessiva:</span><strong id="lblTax" style="color:var(--gold-lt);">${game.budget.taxPressure.toFixed(1)}%</strong></label>
                <input type="range" min="35.0" max="50.0" step="0.1" value="${game.budget.taxPressure}" oninput="document.getElementById('lblTax').innerText=Number(this.value).toFixed(1)+'%'; game.budget.taxPressure=Number(this.value); updateBudgetPreview();" />
              </div>
              <div class="fld">
                <label style="display:flex; justify-content:space-between;"><span>Spesa Sanità & Welfare (% PIL):</span><strong id="lblWel" style="color:#34d399;">${game.budget.healthSpend.toFixed(1)}%</strong></label>
                <input type="range" min="5.0" max="10.0" step="0.1" value="${game.budget.healthSpend}" oninput="document.getElementById('lblWel').innerText=Number(this.value).toFixed(1)+'%'; game.budget.healthSpend=Number(this.value); updateBudgetPreview();" />
              </div>
              <div class="fld">
                <label style="display:flex; justify-content:space-between;"><span>Spesa Scuola, Università & Ricerca (% PIL):</span><strong id="lblEdu" style="color:#60a5fa;">${game.budget.eduSpend.toFixed(1)}%</strong></label>
                <input type="range" min="3.0" max="7.0" step="0.1" value="${game.budget.eduSpend}" oninput="document.getElementById('lblEdu').innerText=Number(this.value).toFixed(1)+'%'; game.budget.eduSpend=Number(this.value); updateBudgetPreview();" />
              </div>
              <div class="fld">
                <label style="display:flex; justify-content:space-between;"><span>Investimenti Industriali & Opere (% PIL):</span><strong id="lblInv" style="color:#d8b4fe;">${game.budget.investSpend.toFixed(1)}%</strong></label>
                <input type="range" min="2.0" max="7.5" step="0.1" value="${game.budget.investSpend}" oninput="document.getElementById('lblInv').innerText=Number(this.value).toFixed(1)+'%'; game.budget.investSpend=Number(this.value); updateBudgetPreview();" />
              </div>
              <div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:8px;">
                <button class="btn btn-m" onclick="passBudget()">📜 Approva Legge di Bilancio (30 ⚡)</button>
                ${!game.isDictatorship ? `
                  <button class="btn" onclick="govVerifica()">🤝 ${game.stateForm === 'presidenziale' ? 'Vertice del Gabinetto Presidenziale (20 ⚡)' : 'Verifica di Maggioranza (20 ⚡)'}</button>
                ` : ''}
              </div>
            ` : `
              <p style="margin-bottom:10px;">${game.isImprisoned ? '🔒 Sei detenuto a Rebibbia: non puoi partecipare alle sessioni di bilancio.' : `Sei all'Opposizione rispetto al Governo <strong>${polLink(game.currentPM)}</strong>. Usa gli strumenti parlamentari per incalzare l'Esecutivo:`}</p>
              ${!game.isImprisoned && !game.isRetired ? `
                <div style="display:flex; flex-direction:column; gap:7px;">
                  <button class="btn" onclick="oppHearing()">🔍 Question Time & Interrogazione a Montecitorio (15 ⚡)</button>
                  <button class="btn" onclick="oppFilibuster()">🧱 Ostruzionismo in Commissione Bilancio (20 ⚡)</button>
                  <div style="font-size:11px; color:var(--muted); padding:2px 2px 0;">
                    La mozione di sfiducia si deposita dalla schermata <strong style="color:#cbd5e1; cursor:pointer; text-decoration:underline;" onclick="showTab('tParl')">Parlamento → Attività parlamentare</strong>.
                  </div>
                </div>
              ` : ''}
            `)}
          </div>

        </div>

        <!-- HUB DINAMICO DEL CONSIGLIO DEI MINISTRI (PUNTO 21) -->
        <div class="box" style="border-color:var(--gold-bd); margin-bottom:14px; background:linear-gradient(135deg, rgba(212,175,55,0.06), rgba(15,23,42,0.95));">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
            <div>
              <div style="font-size:10.5px; font-weight:800; color:var(--gold-lt); letter-spacing:0.8px;">${game.stateForm === 'presidenziale' ? 'QUIRINALE & PALAZZO CHIGI • PRESIDENZA ESECUTIVA DELLA REPUBBLICA' : 'PALAZZO CHIGI • TAVOLO STRATEGICO DELL\'ESECUTIVO'}</div>
              <h4 style="margin:2px 0; color:#fff; font-size:16px;">
                ${game.isTechnicalGov
                  ? (game.techGovMode === 'pure_tech'
                    ? `🏛️ Governo Tecnico Puro del Presidente (${polLink(game.currentPM)})`
                    : `🏛️ Governo di Unità Nazionale a Guida Tecnica (${polLink(game.currentPM)})`)
                  : (game.stateForm === 'presidenziale' ? `🦅 Amministrazione Presidenziale ${polLink(game.president.name)}` : `🏛️ Governo ${polLink(game.currentPM)}`)}
              </h4>
              <div style="font-size:11.5px; color:var(--muted);">
                ${game.stateForm === 'presidenziale' ? `Presidente della Repubblica e Capo dell'Esecutivo: <strong style="color:var(--gold-lt);">${polLink(game.president.name)}</strong>` : `Presidente del Consiglio: <strong style="color:var(--gold-lt);">${polLink(game.currentPM)}</strong>`} •
                Formula: <strong>${game.isTechnicalGov ? (game.techGovMode === 'pure_tech' ? `Tecnico Puro (${techMinCount} Tecnici Indipendenti)` : `Unità Nazionale (${techMinCount} Tecnici di Garanzia + ${polMinCount} Ministri dei Partiti)`) : `Coalizione ${getCoalName(game.currentGovCoalId)}`}</strong>
              </div>
            </div>
            <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
              <span style="font-size:11px; padding:4px 9px; border-radius:6px; background:var(--bg-0); border:1px solid var(--bd);">
                Stabilità: <strong style="color:${game.govStability>60?'#34d399':(game.govStability>35?'#fde047':'#f87171')};">${game.govStability}%</strong>
              </span>
              <span style="font-size:11px; padding:4px 9px; border-radius:6px; background:var(--bg-0); border:1px solid var(--bd);">
                Spread BTP: <strong style="color:${game.spread<140?'#34d399':(game.spread<200?'#fde047':'#f87171')};">${game.spread} pt</strong>
              </span>
              <span style="font-size:11px; padding:4px 9px; border-radius:6px; background:var(--bg-0); border:1px solid var(--bd);">
                Patto Stabilità UE: <strong style="color:${game.budget.deficit<=3.0?'#34d399':'#f87171'};">Deficit ${game.budget.deficit}% / Debito ${game.budget.debtToGDP}%</strong>
              </span>
            </div>
          </div>
          ${p.inGov && !game.isImprisoned ? `
            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; font-size:11.5px; background:rgba(0,0,0,0.3); padding:8px; border-radius:6px;">
              <span>Priorità Programmatica del CdM:</span>
              <button class="btn ${game.govPriority==='stabilità'?'btn-m':''}" style="font-size:11px; padding:3px 8px;" onclick="game.govPriority='stabilità'; addFeed('🎯 Priorità CdM: Stabilità dei Conti e contenimento dello Spread.'); updateAllUI();">🛡️ Stabilità & Spread</button>
              <button class="btn ${game.govPriority==='crescita'?'btn-m':''}" style="font-size:11px; padding:3px 8px;" onclick="game.govPriority='crescita'; addFeed('🎯 Priorità CdM: Rilancio PIL e Investimenti produttivi.'); updateAllUI();">📈 Rilancio Crescita & PIL</button>
              <button class="btn ${game.govPriority==='welfare'?'btn-m':''}" style="font-size:11px; padding:3px 8px;" onclick="game.govPriority='welfare'; addFeed('🎯 Priorità CdM: Sanità, Scuola e Giustizia Sociale.'); updateAllUI();">🍞 Sanità & Welfare</button>
              <button class="btn ${game.govPriority==='riforme'?'btn-m':''}" style="font-size:11px; padding:3px 8px;" onclick="game.govPriority='riforme'; addFeed('🎯 Priorità CdM: Riforme Istituzionali e Giustizia.'); updateAllUI();">⚖️ Grandi Riforme</button>
            </div>
          ` : ''}
        </div>

        <!-- NUOVO TAVOLO CONTINUO DEI DECRETI-LEGGE E PIANI ESECUTIVI DI PALAZZO CHIGI (SOSTITUISCE I VECCHI DDL STATICI) -->
        <div class="box">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
            <div>
              <h4 style="color:var(--gold-lt); margin:0;">🏛️ Decreti-Legge d'Urgenza & Piani Strategici di Palazzo Chigi</h4>
              <p>Azioni esecutive ripetibili del Consiglio dei Ministri per intervenire su economia, salari, sanità, sicurezza e infrastrutture. Per riformare i diritti civili, penali e fiscali usa anche la scheda <strong>⚖️ Temi Caldi & Referendum</strong>.</p>
            </div>
            <button class="btn btn-w" style="font-size:11px;" onclick="showTab('tLaws')">⚖️ Vai ai 22 Temi Caldi & Referendum →</button>
          </div>
          <div class="grid3">
            ${EXEC_DECREES.map(dec => {
              const isFiscalRescue = (dec.deficitImpact < 0);
              const defTag = isFiscalRescue
                ? `${dec.deficitImpact}% Deficit • 🛡️ Salva-Conti`
                : (dec.deficitImpact > 0 ? `+${dec.deficitImpact}% Deficit Stato` : 'Saldo Invariato');
              return `
              <div class="box gu-decree-card" style="margin-bottom:0; display:flex; flex-direction:column; justify-content:space-between; gap:6px; ${isFiscalRescue ? 'border-color:#059669 !important; border-left-color:#059669 !important;' : ''}">
                <div>
                  <div class="gu-mini-kicker">${isFiscalRescue ? 'ATTO SALVA-CONTI • GAZZETTA UFFICIALE' : 'ATTO ESECUTIVO CDM • GAZZETTA UFFICIALE'}</div>
                  <strong style="font-size:12.5px;">${dec.icon} ${dec.title}</strong>
                  <p style="margin-top:3px;">${dec.desc}</p>
                </div>
                ${(p.inGov || isPlayerActualPM) && !isSuperPartesPres && !game.isImprisoned && !game.isRetired ? `
                  <button class="btn btn-m" style="width:100%; font-size:11px;" onclick="executeGovDecree('${dec.id}')">
                    ✍️ Emana Decreto (${dec.costAP} ⚡ • ${defTag})
                  </button>
                ` : `<div style="font-size:10.5px; color:#57534e; font-weight:700;">🔒 Riservato al Governo in carica</div>`}
              </div>
            `;
            }).join('')}
          </div>
        </div>
      `;
    }


export function renderStateFormTab() {
      const box = document.getElementById('cStateForm');
      if (!box) return;
      const p = getP();
      const curStateForm = STATE_FORMS.find(s => s.id === game.stateForm) || STATE_FORMS[0];
      const isSuperPartesPres = Boolean(game.president.isPlayer && game.stateForm !== 'presidenziale');

      box.innerHTML = `
        <div class="gov-v11-hero" style="margin-bottom:14px;">
          <h2 class="gov-v11-title">Ordinamento dello Stato</h2>
          <div style="margin-top:7px; font-size:13px; color:#cbd5e1;">
            Assetto attuale: <strong style="color:#fde68a;">${curStateForm.icon} ${curStateForm.name}</strong> — ${curStateForm.desc}
          </div>
          <div style="margin-top:6px; font-size:11.5px; color:var(--muted);">
            267 seggi (2/3) = via libera diretto · 201 seggi = referendum costituzionale
          </div>
        </div>

        <div class="grid3">
          ${STATE_FORMS.map(sf => {
            const isCur = sf.id === game.stateForm;
            return `
              <div class="box" style="border-color:${isCur ? 'var(--gold)' : 'var(--bd)'}; margin-bottom:0; display:flex; flex-direction:column; justify-content:space-between; gap:8px;">
                <div>
                  <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
                    <strong style="font-size:13px; color:${isCur ? 'var(--gold-lt)' : '#fff'};">${sf.icon} ${sf.name}</strong>
                    ${isCur ? '<span style="font-size:10px; background:var(--gold); color:#000; font-weight:800; padding:1px 6px; border-radius:4px;">VIGENTE</span>' : ''}
                  </div>
                  <p style="font-size:11.5px; margin-top:5px;">${sf.desc}</p>
                </div>
                ${!isCur && !game.isImprisoned && !game.isRetired ? (
                  isSuperPartesPres
                    ? `<div style="font-size:11px; color:var(--gold-lt);">Iniziativa riservata alle Camere e al Governo</div>`
                    : ((!game.isDictatorship && p.seats === 0 && !p.inGov)
                      ? `<div style="font-size:11px; color:var(--muted);">Richiede rappresentanza parlamentare</div>`
                      : `<button class="btn btn-w" style="width:100%; font-size:11.5px;" onclick="proposeConstitutionalReform('${sf.id}')">
                          🏛️ ${game.isDictatorship ? 'Imponi Nuovo Ordinamento (25 ⚡)' : 'Vota Riforma Costituzionale (35 ⚡)'}
                        </button>`)
                ) : ''}
              </div>
            `;
          }).join('')}
        </div>
      `;
    }

export function renderCoupTab() {
      const box = document.getElementById('cCoup');
      if (!box) return;
      const p = getP();
      const isSuperPartesPres = Boolean(game.president.isPlayer && game.stateForm !== 'presidenziale');
      const ideo = getPartyIdeoScore(p);
      const isExtremist = (ideo <= 0.7 || ideo >= 3.3);
      const isModerate = (ideo > 1.3 && ideo < 2.7);
      let coupChance = Math.round(
        (p.poll * 1.15) +
        (game.militaryLoyalty * 0.55) +
        (isExtremist ? 30 : (isModerate ? -38 : -10)) +
        (game.revoltRisk * 0.25) - 24
      );
      if (game.spread > 260) coupChance += 12;
      coupChance = Math.max(2, Math.min(92, coupChance));

      box.innerHTML = `
        <div class="gov-v11-hero" style="margin-bottom:14px;">
          <h2 class="gov-v11-title">Golpe</h2>
          <div style="margin-top:6px; font-size:12.5px; color:var(--muted);">
            ${isSuperPartesPres ? 'Comando delle Forze Armate e garanzia costituzionale' : `Operazione extra-costituzionale · Probabilità stimata: <strong style="color:#fca5a5;">${coupChance}%</strong>`}
          </div>
        </div>

        ${isSuperPartesPres ? `
          <div class="box" style="border-color:var(--gold); background:linear-gradient(145deg, rgba(212,175,55,0.14), rgba(8,13,24,0.94)); margin-bottom:0;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
              <h4 style="color:var(--gold-lt);">🛡️ Comando delle Forze Armate &amp; Consiglio Supremo di Difesa</h4>
              <span style="font-size:11px; font-weight:800; padding:2px 8px; border-radius:99px; background:rgba(16,185,129,0.2); color:#34d399; border:1px solid #10b981;">
                Lealtà Costituzionale FF.AA.: ${100 - Math.max(0, game.militaryLoyalty - 30)}%
              </span>
            </div>
            <p style="margin-bottom:0; line-height:1.5;">
              In qualità di <strong>Presidente della Repubblica</strong> hai il comando delle Forze Armate, presiedi il Consiglio Supremo di Difesa e sei il <strong>Garante Supremo dell'Ordine Costituzionale Repubblicano</strong> contro qualsiasi tentativo eversivo.
            </p>
          </div>
        ` : `
          <div class="box" style="border-color:#ef4444; background:linear-gradient(145deg, rgba(127,29,29,0.22), rgba(8,13,24,0.92)); margin-bottom:0;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
              <h4 style="color:#fca5a5;">⚔️ Operazione Extra-Costituzionale (Colpo di Stato / Golpe)</h4>
              <span style="font-size:11px; font-weight:800; padding:2px 8px; border-radius:99px; background:rgba(239,68,68,0.2); color:#fca5a5; border:1px solid #ef4444;">
                Probabilità Successo: ${coupChance}%
              </span>
            </div>
            <p style="margin-bottom:10px;">
              Tenta di prendere illegalmente il controllo dello Stato instaurando una Dittatura. Il successo dipende dal <strong>Consenso (${p.poll.toFixed(1)}%)</strong>, dall'<strong>Ideologia del Partito</strong> (${isExtremist ? '<strong style="color:#34d399;">Estremista: +30% appoggio radicale</strong>' : (isModerate ? '<strong style="color:#f87171;">Moderato/Centrista: -38% nessun seguito eversivo!</strong>' : 'Radicale moderato: -10%')}) e dalla <strong>Fedeltà Militare (${game.militaryLoyalty}%)</strong>.<br>
              <strong style="color:#fca5a5;">Conseguenze in caso di fallimento:</strong> il tuo partito verrà messo fuori legge e sciolto per eversione, e <strong>${game.leader.name}</strong> verrà arrestato e rinchiuso a Rebibbia.
            </p>
            ${game.isImprisoned ? `
              <div style="font-size:12px; color:#fca5a5; background:rgba(0,0,0,0.4); padding:9px; border-radius:7px; border:1px solid #ef4444;">
                ⛓️ Sei attualmente detenuto a Rebibbia (${game.prisonDaysLeft} giorni residui). Non puoi organizzare un golpe dalla cella.
              </div>
            ` : (game.inExile ? `
              <div style="font-size:12px; color:#fde68a; background:rgba(0,0,0,0.4); padding:9px; border-radius:7px; border:1px solid #f59e0b;">
                ✈️ Sei in esilio politico: non puoi guidare un colpo di Stato dall’estero.
              </div>
            ` : (game.isRetired ? `
              <div style="font-size:12px; color:var(--muted); background:rgba(0,0,0,0.3); padding:9px; border-radius:7px; border:1px solid var(--bd);">
                Modalità Spettatore attiva: rientra in politica per compiere azioni operative.
              </div>
            ` : (game.isDictatorship ? `
              <div style="font-size:12px; color:#34d399; background:rgba(16,185,129,0.12); padding:9px; border-radius:7px; border:1px solid #10b981;">
                🦅 Hai già preso il potere con successo e instaurato <strong>${game.dictatorshipName}</strong>! Usa il pannello del Regime in <em>Economia</em> o il Tribunale Speciale in <em>Alleanze</em>.
              </div>
            ` : `
              <div style="display:flex; flex-direction:column; gap:7px;">
                <div style="display:flex; gap:7px; flex-wrap:wrap;">
                  <button class="btn" style="flex:1; font-size:11.5px;" onclick="prepareCoupAction('security')">🪖 Infiltra Apparati Sicurezza (€ 45k • 22 ⚡)</button>
                  <button class="btn" style="flex:1; font-size:11.5px;" onclick="prepareCoupAction('militia')">🔥 Mobilitazione Piazze & Milizie (18 ⚡)</button>
                </div>
                <button class="btn btn-r" style="width:100%; font-weight:900; padding:9px;" onclick="attemptCoupDetat(${coupChance})">
                  ⚡ TENTA IL COLPO DI STATO (45 ⚡ — Successo stimato: ${coupChance}%)
                </button>
              </div>
            `)))}
          </div>
        `}
      `;
    }

export function renderForeignTab() {
      const box = document.getElementById('cForeign');
      if (!box) return;
      const p = getP();
      const isSuperPartesPres = Boolean(game.president.isPlayer && game.stateForm !== 'presidenziale');
      const isPlayerActualPM = (normPolName(game.currentPM) === normPolName(game.leader.name)) || (game.stateForm === 'presidenziale' && game.president.isPlayer);
      const canManageForeign = ((p.inGov || isPlayerActualPM || game.isDictatorship) && !isSuperPartesPres && !game.isImprisoned && !game.isRetired);
      const euRel = Math.round(game.foreignRels.eu_com ?? 72);

      const euBadge = game.inEU
        ? `<span style="background:rgba(59,130,246,0.2); color:#93c5fd; border:1px solid #3b82f6; padding:3px 9px; border-radius:99px; font-size:11px; font-weight:800;">🇪🇺 STATO MEMBRO UE & EUROZONA (Relazione: ${euRel}/100)</span>`
        : `<span style="background:rgba(239,68,68,0.2); color:#fca5a5; border:1px solid #ef4444; padding:3px 9px; border-radius:99px; font-size:11px; font-weight:800;">🇮🇹 FUORI DALL'UNIONE EUROPEA (ITALEXIT ATTUATA — Sovranità Monetaria)</span>`;

      const natoBadge = game.inNATO
        ? `<span style="background:rgba(56,189,248,0.2); color:#7dd3fc; border:1px solid #0284c7; padding:3px 9px; border-radius:99px; font-size:11px; font-weight:800;">🛡️ MEMBRO ALLEANZA ATLANTICA NATO (Spesa Difesa: ${game.defenseSpendGDP}% PIL)</span>`
        : `<span style="background:rgba(245,158,11,0.2); color:#fcd34d; border:1px solid #f59e0b; padding:3px 9px; border-radius:99px; font-size:11px; font-weight:800;">🕊️ NEUTRALITÀ STRATEGICA FUORI DALLA NATO</span>`;

      const oppWarningBanner = !canManageForeign ? `
        <div class="box" style="border:2px solid ${isSuperPartesPres ? 'var(--gold)' : '#f59e0b'}; background:${isSuperPartesPres ? 'rgba(212,175,55,0.12)' : 'rgba(245,158,11,0.12)'}; margin-bottom:14px;">
          <h4 style="color:${isSuperPartesPres ? 'var(--gold-lt)' : '#fde047'}; margin-bottom:4px;">${isSuperPartesPres ? '👑 Rappresentanza Internazionale del Capo dello Stato' : '🔒 Prerogativa Esclusiva del Governo in Carica (Palazzo Chigi & Farnesina)'}</h4>
          <p>
            ${game.isImprisoned
              ? 'Sei attualmente detenuto nel Carcere di Rebibbia: non hai alcun potere diplomatico.'
              : (isSuperPartesPres
                ? `In qualità di <strong>Presidente della Repubblica</strong> accrediti i rappresentanti diplomatici e ratifichi i trattati internazionali previa autorizzazione delle Camere, mentre la conduzione operativa della politica estera e dei vertici intergovernativi spetta al Governo <strong>${game.currentPM}</strong> e al Ministro degli Esteri.`
                : `Attualmente siedi all'<strong>Opposizione</strong> (il Governo è guidato da <strong>${game.currentPM}</strong>). Nella realtà istituzionale, <strong>solo chi è al Governo può gestire la Politica Estera dello Stato</strong>, firmare trattati internazionali, decidere il budget militare NATO o negoziare il PNRR con Bruxelles! Entra al Governo per sbloccare la diplomazia di Stato.`)}
          </p>
        </div>
      ` : '';

      box.innerHTML = `
        ${oppWarningBanner}

        <!-- PUNTO 6: UNIONE EUROPEA E NATO INTERAGIBILI -->
        <div class="grid2" style="margin-bottom:14px;">
          <div class="box" style="border-color:#3b82f6; margin-bottom:0;">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:6px;">
              <h4 style="color:#93c5fd;">🇪🇺 Commissione Europea & BCE (Bruxelles / Francoforte)</h4>
              ${euBadge}
            </div>
            <p style="margin-bottom:10px;">
              ${game.inEU
                ? 'L’appartenenza all’UE garantisce lo scudo anti-spread della BCE e le rate del PNRR, ma impone i vincoli del Patto di Stabilità. Il Governo può negoziare flessibilità, porre il veto o indire il Referendum per l’uscita dall’UE (Italexit).'
                : 'L’Italia è uscita dall’Unione Europea e ha ripristinato la Nuova Lira e la sovranità monetaria nazionale: piena libertà fiscale e doganale, ma fine dei fondi PNRR.'}
            </p>
            ${canManageForeign ? `
              <div style="display:flex; gap:6px; flex-wrap:wrap;">
                ${game.inEU ? `
                  <button class="btn btn-m" style="font-size:11px;" onclick="euAction('pnrr')">💶 Sblocca Rata PNRR & Patto BCE (20 ⚡)</button>
                  <button class="btn btn-w" style="font-size:11px;" onclick="euAction('veto')">✋ Poni Veto Italiano a Bruxelles (18 ⚡)</button>
                  <button class="btn btn-r" style="font-size:11px;" onclick="launchExitReferendum('eu')">🗳️ Indici Referendum ITALEXIT (Uscita da UE • 35 ⚡)</button>
                ` : `
                  <button class="btn" style="font-size:11px;" onclick="launchExitReferendum('rejoin_eu')">🇪🇺 Chiedi Rientro nell'Unione Europea (35 ⚡)</button>
                `}
              </div>
            ` : `<div style="font-size:11px; color:var(--muted);">🔒 Azioni UE riservate al Governo in carica (${game.currentPM})</div>`}
          </div>

          <div class="box" style="border-color:#0284c7; margin-bottom:0;">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:6px;">
              <h4 style="color:#7dd3fc;">🛡️ Alleanza Atlantica (NATO — Comando Alleato & Basi)</h4>
              ${natoBadge}
            </div>
            <p style="margin-bottom:10px;">
              ${game.inNATO
                ? 'L’Italia ospita basi strategiche (Sigonella, Aviano, Napoli). Aumentare le spese militari al 2% del PIL rafforza il legame con Washington e Kiev; ridurle o indire il Referendum per uscire dalla NATO sposta il Paese verso Russia e BRICS.'
                : 'L’Italia ha denunciato il Patto Atlantico assumendo uno status di neutralità non-allineata: rapporti privilegiati con Mosca e Pechino, ma gelo con Washington.'}
            </p>
            ${canManageForeign ? `
              <div style="display:flex; gap:6px; flex-wrap:wrap;">
                ${game.inNATO ? `
                  <button class="btn" style="font-size:11px;" onclick="natoAction('boost2pct')">🪖 Porta Spesa Difesa al 2% PIL (20 ⚡)</button>
                  <button class="btn btn-w" style="font-size:11px;" onclick="natoAction('cutSpend')">🕊️ Taglia Spese Militari & Stop Invio Armi (18 ⚡)</button>
                  <button class="btn btn-r" style="font-size:11px;" onclick="launchExitReferendum('nato')">🗳️ Referendum Uscita dal Patto Atlantico NATO (35 ⚡)</button>
                ` : `
                  <button class="btn" style="font-size:11px;" onclick="launchExitReferendum('rejoin_nato')">🛡️ Rientra nel Patto Atlantico NATO (35 ⚡)</button>
                `}
              </div>
            ` : `<div style="font-size:11px; color:var(--muted);">🔒 Decisioni NATO riservate al Governo in carica (${game.currentPM})</div>`}
          </div>
        </div>

        <!-- PUNTO 7: SISTEMA DI POLITICA ESTERA E RELAZIONI INTERDIPENDENTI COI LEADER MONDIALI -->
        <div class="box">
          <div style="margin-bottom:10px;">
            <h4 style="color:var(--gold-lt);">🌍 Scacchiere Geopolitico & Relazioni coi Leader delle Potenze Mondiali (Vasi Comunicanti)</h4>
            <p>
              Le relazioni diplomatiche sono <strong>interdipendenti</strong>: se il Governo aumenta la relazione con <strong>Vladimir Putin (Russia)</strong>, per forza di cose calerà quella con <strong>Volodymyr Zelensky (Ucraina)</strong>, con l'<strong>Unione Europea</strong> e con gli <strong>Stati Uniti</strong> (e viceversa).
            </p>
          </div>

          <div class="grid2">
            ${FOREIGN_POWERS.map(fp => {
              const rel = Math.round(game.foreignRels[fp.id] ?? 50);
              const barColor = rel >= 65 ? '#10b981' : (rel >= 40 ? '#f59e0b' : '#ef4444');
              const statusTxt = rel >= 75 ? 'Alleato Strategico' : (rel >= 55 ? 'Partner Cordiale' : (rel >= 35 ? 'Raffreddamento' : 'Crisi Diplomatica / Sanzioni'));
              const rivalKeys = Object.keys(fp.rivals || {});
              const rivalNames = rivalKeys.map(rId => FOREIGN_POWERS.find(x => x.id === rId)?.leader || rId.toUpperCase()).join(', ');
              return `
                <div class="foreign-card">
                  <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px;">
                    <div>
                      <div style="font-size:14px; font-weight:800; color:#fff;">${fp.flag} ${fp.country}</div>
                      <div style="font-size:11.5px; color:var(--gold-lt); font-weight:700;">Leader: ${fp.leader}</div>
                    </div>
                    <span style="font-size:11px; font-weight:800; padding:2px 8px; border-radius:99px; background:rgba(255,255,255,0.06); color:${barColor}; border:1px solid ${barColor};">
                      ${rel}/100 • ${statusTxt}
                    </span>
                  </div>
                  <div style="font-size:11px; color:var(--muted); line-height:1.35;">${fp.desc}</div>
                  <div>
                    <div class="p-bar"><div class="p-fill" style="width:${rel}%; background:${barColor};"></div></div>
                    ${rivalNames ? `<div style="font-size:10px; color:var(--muted); margin-top:3px;">⚠️ <em>Effetto geopolitico:</em> Avvicinarsi a ${fp.flag} riduce automaticamente i rapporti con: <strong style="color:#fca5a5;">${rivalNames}</strong></div>` : ''}
                  </div>
                  ${canManageForeign ? `
                    <div style="display:flex; gap:5px; flex-wrap:wrap; margin-top:4px;">
                      <button class="btn btn-m" style="flex:1; padding:5px 8px; font-size:10.5px;" onclick="foreignAction('${fp.id}', 'summit')">
                        ✈️ Vertice con ${fp.leader.split(' ')[0]} (+14 • 18 ⚡)
                      </button>
                      <button class="btn" style="flex:1; padding:5px 8px; font-size:10.5px;" onclick="foreignAction('${fp.id}', 'trade')">
                        🚢 Accordo Energetico/Comm. (+9 • 15 ⚡)
                      </button>
                      <button class="btn btn-r" style="padding:5px 8px; font-size:10.5px;" onclick="foreignAction('${fp.id}', 'sanction')">
                        ⚡ Sanzioni (-16 • 14 ⚡)
                      </button>
                    </div>
                  ` : `<div style="font-size:10.5px; color:var(--muted); margin-top:4px;">🔒 Diplomazia bilaterale riservata al Governo in carica</div>`}
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }


const NEIGHBOR_COUNTRIES_SVG = [
  { name: "Francia", lx: -41.3, ly: 96.3, d: "M142.4,242.1 L141.5,249.5 L144.2,254.8 L145.3,274.5 L145.1,276.1 L140.5,284.0 L139.4,286.3 L139.2,296.2 L138.4,298.8 L131.4,313.6 L117.1,303.4 L120.1,297.7 L115.7,295.9 L113.7,294.6 L114.6,286.4 L112.1,286.5 L110.1,286.1 L113.1,277.8 L110.9,276.7 L108.8,274.5 L108.0,271.6 L109.6,269.6 L112.1,268.3 L108.0,264.6 L113.5,254.9 L117.4,252.0 L124.2,250.1 L126.0,249.3 L127.7,247.1 L129.5,245.7 L136.1,246.7 L138.0,231.4 L140.0,231.2 L141.8,233.2 Z M72.2,1.0 L62.0,9.0 L59.0,9.4 L56.7,9.0 L54.2,6.2 L51.1,6.2 L47.9,8.0 L45.3,11.0 L49.1,14.6 L36.5,29.5 L34.9,30.6 L28.6,33.4 L26.8,43.1 L22.1,46.8 L17.4,50.4 L14.0,58.1 L13.7,59.6 L16.0,62.1 L15.8,64.2 L15.0,67.1 L12.8,69.2 L10.3,70.4 L10.3,73.6 L11.6,74.0 L14.7,73.8 L18.9,71.5 L21.7,68.5 L20.2,64.4 L23.5,61.4 L27.5,59.5 L40.6,60.7 L42.1,67.3 L40.5,72.9 L49.8,84.9 L46.8,87.8 L41.7,90.5 L41.1,92.3 L41.2,94.2 L54.8,111.4 L52.0,119.5 L43.1,124.7 L40.8,124.2 L37.5,124.3 L35.0,125.6 L35.3,128.1 L39.2,135.5 L48.8,140.2 L50.2,145.8 L43.1,156.2 L45.3,165.0 L61.0,175.0 L73.0,173.6 L74.1,176.1 L74.5,177.7 L67.2,188.7 L67.5,190.8 L67.6,193.6 L63.9,193.7 L55.9,199.1 L44.0,210.2 L38.4,213.5 L32.9,222.2 L15.8,228.6 L12.5,227.2 L4.2,227.3 L-1.0,223.3 L-11.0,220.8 L-14.2,214.9 L-23.5,213.8 L-24.0,211.8 L-24.0,209.9 L-37.1,213.5 L-55.5,208.1 L-61.9,202.4 L-67.3,203.9 L-91.8,222.5 L-95.4,228.2 L-99.6,236.5 L-99.9,240.4 L-98.1,252.9 L-94.1,259.4 L-93.6,260.9 L-105.7,259.7 L-112.8,262.1 L-114.7,265.5 L-131.7,261.4 L-135.5,263.2 L-138.0,264.8 L-150.3,257.3 L-150.1,252.2 L-155.5,250.6 L-158.0,250.3 L-159.6,251.3 L-160.7,252.6 L-163.7,247.8 L-185.7,240.4 L-188.3,240.1 L-189.3,240.5 L-190.7,247.9 L-206.9,246.4 L-216.1,247.9 L-225.8,241.1 L-236.6,242.4 L-242.4,236.8 L-243.2,235.3 L-258.8,231.2 L-263.5,227.2 L-266.1,230.4 L-269.5,229.7 L-267.6,220.2 L-279.0,216.8 L-282.1,211.8 L-276.0,210.2 L-270.4,203.9 L-265.2,180.9 L-261.4,153.7 L-258.6,148.6 L-255.1,147.2 L-257.9,143.4 L-261.4,148.3 L-259.3,123.4 L-257.8,114.3 L-255.2,104.7 L-250.0,108.5 L-245.6,112.4 L-243.4,115.7 L-240.5,126.8 L-238.4,129.2 L-235.2,131.5 L-236.4,129.0 L-238.7,127.0 L-242.1,112.2 L-244.3,108.0 L-259.6,95.6 L-260.1,92.7 L-256.5,92.8 L-253.4,94.2 L-256.1,85.0 L-257.7,65.5 L-267.0,63.6 L-281.8,55.3 L-286.9,46.7 L-292.1,40.4 L-293.3,37.6 L-293.2,34.8 L-290.5,28.9 L-297.2,22.6 L-295.4,19.6 L-293.9,17.6 L-290.9,17.1 L-280.1,20.0 L-288.9,15.2 L-303.1,16.8 L-306.2,16.2 L-308.8,15.1 L-309.8,11.6 L-307.8,10.0 L-305.9,7.1 L-308.0,5.1 L-310.7,4.3 L-314.9,4.3 L-318.8,5.0 L-319.8,3.8 L-317.4,0.5 L-319.5,-0.7 L-322.2,-0.1 L-326.1,0.6 L-329.9,-0.5 L-333.5,-4.1 L-344.2,-5.0 L-346.6,-7.1 L-361.4,-11.3 L-376.9,-10.6 L-379.3,-13.4 L-381.2,-18.0 L-390.7,-21.5 L-388.8,-23.8 L-384.4,-24.4 L-379.4,-26.0 L-377.5,-28.1 L-386.9,-34.1 L-374.2,-34.8 L-379.9,-38.0 L-392.2,-37.8 L-393.3,-40.2 L-393.8,-42.2 L-392.3,-46.7 L-385.1,-50.7 L-367.3,-55.2 L-359.7,-54.5 L-354.4,-55.3 L-348.0,-58.1 L-345.2,-60.5 L-336.2,-61.9 L-327.6,-59.3 L-319.7,-49.8 L-315.9,-46.6 L-306.6,-52.2 L-292.8,-52.0 L-290.0,-48.8 L-288.8,-51.5 L-286.3,-54.6 L-284.3,-53.2 L-283.2,-51.3 L-268.7,-51.8 L-266.3,-52.4 L-270.3,-54.7 L-273.5,-60.1 L-274.1,-80.1 L-278.2,-85.7 L-282.8,-94.6 L-284.4,-104.3 L-278.7,-104.2 L-274.3,-103.5 L-265.9,-105.5 L-261.9,-104.1 L-262.2,-100.0 L-260.9,-94.8 L-259.5,-92.3 L-257.4,-89.4 L-220.7,-84.8 L-214.9,-86.5 L-209.4,-90.1 L-198.8,-92.5 L-198.0,-93.7 L-204.1,-93.2 L-209.7,-95.5 L-210.4,-98.0 L-209.8,-100.2 L-207.5,-105.3 L-191.3,-113.3 L-179.7,-115.7 L-167.6,-120.2 L-154.6,-132.9 L-156.1,-135.0 L-155.1,-157.5 L-153.9,-161.5 L-151.6,-164.8 L-148.0,-167.4 L-142.5,-170.1 L-122.4,-173.9 L-119.5,-175.5 L-116.7,-164.4 L-114.0,-161.1 L-110.6,-158.0 L-107.6,-156.1 L-97.5,-159.5 L-92.7,-153.6 L-92.2,-150.0 L-91.3,-147.0 L-79.1,-144.3 L-75.6,-135.7 L-74.5,-136.4 L-73.4,-137.5 L-65.8,-137.2 L-62.3,-136.4 L-57.3,-132.7 L-58.8,-127.5 L-58.0,-126.8 L-56.7,-125.0 L-58.8,-120.2 L-57.3,-118.2 L-50.0,-117.5 L-43.4,-118.2 L-39.2,-120.4 L-38.5,-122.6 L-37.3,-125.1 L-34.8,-127.2 L-33.1,-128.0 L-31.5,-127.1 L-34.2,-118.2 L-31.2,-109.6 L-28.9,-109.6 L-26.0,-109.1 L-15.8,-104.0 L-7.2,-95.6 L3.5,-97.0 L11.8,-92.3 L20.5,-94.8 L31.5,-89.8 L39.1,-78.0 L44.9,-80.3 L47.5,-79.7 L49.1,-78.9 L49.9,-76.1 L50.4,-75.6 L66.0,-77.5 L68.8,-74.2 L72.0,-73.0 L91.8,-68.6 L92.0,-64.2 L80.6,-51.6 L72.3,-27.4 L69.0,-3.1 L70.3,0.3 Z M-258.9,86.0 L-260.2,90.4 L-262.7,86.4 L-266.1,82.8 L-266.8,79.5 L-266.8,78.7 L-262.9,81.1 Z" },
  { name: "Spagna", lx: -184.4, ly: 322.9, d: "M-154.5,450.2 L-161.6,450.3 L-160.4,445.4 Z M-96.1,393.9 L-92.5,395.6 L-88.7,394.1 L-86.7,394.6 L-84.7,395.4 L-84.2,398.6 L-92.4,414.2 L-95.7,416.9 L-98.8,418.5 L-105.3,415.1 L-109.1,414.3 L-112.8,406.4 L-115.3,405.7 L-117.5,407.0 L-120.4,409.6 L-125.3,404.9 L-125.2,402.8 L-109.7,390.6 L-105.2,388.0 L-95.6,384.8 L-94.1,388.9 Z M-52.9,391.3 L-68.9,385.4 L-69.4,380.2 L-61.7,379.6 L-55.4,381.7 L-52.0,387.5 L-51.8,388.5 Z M-160.1,437.8 L-161.5,440.9 L-167.2,439.8 L-168.5,438.5 L-163.7,429.6 L-155.6,427.6 L-153.8,429.3 L-153.4,431.7 L-158.2,437.1 Z M-282.1,211.8 L-279.0,216.8 L-267.6,220.2 L-270.3,228.7 L-269.5,229.7 L-268.3,230.4 L-263.5,227.2 L-258.8,231.2 L-243.2,235.3 L-242.4,236.8 L-236.6,242.4 L-225.8,241.1 L-216.1,247.9 L-206.9,246.4 L-190.7,247.9 L-188.3,240.1 L-163.7,247.8 L-160.7,252.6 L-160.0,260.6 L-150.3,257.3 L-144.5,259.6 L-141.9,261.2 L-141.0,262.8 L-139.7,264.6 L-131.7,261.4 L-114.7,265.5 L-112.8,262.1 L-105.7,259.7 L-93.6,260.9 L-90.0,268.1 L-93.3,269.5 L-95.3,269.7 L-95.9,274.4 L-92.6,278.5 L-92.2,285.4 L-96.0,289.6 L-101.4,294.3 L-127.5,309.5 L-133.7,316.8 L-136.1,318.5 L-175.6,329.9 L-183.8,338.4 L-187.6,341.9 L-184.5,342.9 L-181.0,347.0 L-182.2,348.8 L-187.4,351.6 L-192.1,352.4 L-217.4,389.6 L-226.8,407.5 L-226.9,412.7 L-222.2,430.5 L-219.6,435.2 L-215.8,439.2 L-208.7,442.5 L-206.9,445.8 L-209.4,449.0 L-216.5,454.6 L-228.9,462.1 L-234.1,468.1 L-235.3,473.8 L-238.9,476.4 L-245.2,495.6 L-245.5,498.6 L-241.7,502.6 L-243.6,504.4 L-264.5,506.2 L-276.3,514.9 L-282.2,522.7 L-287.5,537.1 L-294.0,545.7 L-296.9,547.2 L-301.3,543.5 L-306.9,542.9 L-319.5,548.8 L-323.8,547.3 L-333.1,546.6 L-337.2,546.7 L-343.7,549.1 L-349.3,547.5 L-358.6,546.7 L-378.9,548.6 L-390.5,559.3 L-400.3,559.5 L-409.2,563.4 L-416.4,578.0 L-419.5,577.2 L-420.2,581.1 L-423.5,582.8 L-426.3,583.5 L-442.0,575.3 L-446.9,568.0 L-449.0,563.3 L-450.6,554.7 L-454.9,552.7 L-456.0,548.1 L-448.6,538.8 L-452.5,539.0 L-455.4,542.9 L-459.0,536.7 L-473.7,524.6 L-472.8,521.9 L-473.0,520.4 L-475.4,523.6 L-477.1,524.4 L-484.7,523.9 L-493.4,525.4 L-497.0,504.9 L-489.1,488.8 L-485.1,483.7 L-480.8,482.5 L-478.9,481.8 L-477.4,477.9 L-476.5,474.6 L-477.1,474.3 L-482.1,474.9 L-491.0,461.0 L-488.7,448.1 L-479.8,438.4 L-478.3,434.4 L-478.0,430.9 L-479.7,428.3 L-484.6,426.9 L-489.6,416.7 L-490.7,410.3 L-498.3,400.4 L-495.2,399.4 L-482.5,399.4 L-477.2,393.5 L-474.7,386.5 L-474.2,382.2 L-479.3,374.9 L-470.9,366.1 L-472.5,361.0 L-471.9,344.2 L-472.7,339.1 L-475.4,332.5 L-461.7,317.7 L-455.6,314.1 L-451.3,310.1 L-448.8,304.8 L-449.6,302.7 L-452.0,300.6 L-460.9,299.1 L-461.4,289.0 L-462.1,287.0 L-463.7,285.5 L-483.6,283.6 L-486.0,287.9 L-488.2,289.5 L-493.3,291.0 L-504.2,288.2 L-511.8,289.1 L-512.8,288.5 L-521.5,292.1 L-524.2,287.9 L-523.8,286.3 L-520.6,281.7 L-523.8,275.9 L-525.8,275.7 L-537.9,280.0 L-547.8,286.3 L-548.8,285.3 L-549.1,277.3 L-544.8,272.0 L-541.8,268.8 L-543.2,268.2 L-546.5,268.3 L-543.2,261.9 L-545.0,260.7 L-546.3,259.0 L-546.3,250.4 L-552.9,253.1 L-554.6,252.7 L-554.7,249.3 L-551.0,244.0 L-550.7,242.4 L-555.0,241.6 L-562.3,233.4 L-562.3,230.5 L-560.1,223.5 L-548.6,215.4 L-540.8,216.3 L-529.1,212.3 L-525.1,210.1 L-525.2,207.2 L-526.6,205.1 L-525.4,203.1 L-520.9,200.6 L-515.9,197.3 L-510.2,196.7 L-504.4,193.8 L-500.5,195.6 L-497.1,195.0 L-493.1,197.2 L-488.0,202.3 L-480.4,204.4 L-474.3,202.8 L-443.5,202.3 L-434.7,199.8 L-427.9,202.9 L-384.8,211.3 L-350.2,206.1 L-329.2,213.6 L-325.5,210.1 L-322.8,209.4 L-312.7,211.5 L-302.5,215.7 L-297.2,216.1 L-289.5,214.9 L-283.4,212.1 Z" },
  { name: "Svizzera", lx: 94.2, ly: 40.9, d: "M144.1,4.4 L145.2,5.1 L147.9,7.3 L142.6,22.1 L142.4,25.9 L142.7,27.7 L156.2,30.5 L156.9,32.0 L157.4,34.0 L161.9,36.6 L167.0,38.3 L168.8,37.8 L175.2,31.6 L177.6,32.6 L179.1,35.9 L177.0,47.7 L178.2,53.5 L175.7,53.6 L172.3,52.7 L169.4,49.9 L167.2,50.3 L165.3,51.0 L164.3,53.7 L163.4,56.9 L166.8,69.2 L165.0,69.7 L163.5,69.2 L160.9,64.7 L159.7,63.0 L148.4,66.3 L146.2,66.3 L144.3,65.8 L140.5,56.9 L139.4,57.0 L135.8,56.2 L134.1,57.3 L134.1,61.5 L133.8,66.7 L124.5,80.4 L126.1,87.5 L125.2,89.0 L122.6,89.8 L116.0,81.4 L117.8,78.1 L117.5,77.3 L110.9,75.6 L108.0,73.1 L104.0,68.8 L102.6,58.7 L90.3,67.5 L91.4,73.1 L87.2,78.6 L86.4,80.4 L81.1,83.8 L78.7,85.1 L71.4,82.6 L69.3,82.3 L53.9,87.2 L51.1,86.0 L40.5,72.9 L42.1,67.3 L39.9,60.3 L33.2,59.2 L27.5,59.5 L23.5,61.4 L20.2,64.4 L21.7,68.5 L18.9,71.5 L10.3,73.6 L10.3,70.4 L12.8,69.2 L15.0,67.1 L15.8,64.2 L16.0,62.1 L13.7,59.6 L17.4,50.4 L22.1,46.8 L26.8,43.1 L28.6,33.4 L34.9,30.6 L36.5,29.5 L47.2,17.4 L49.1,13.7 L45.3,11.0 L47.9,8.0 L51.1,6.2 L59.0,9.4 L62.0,9.0 L64.9,7.9 L66.6,5.3 L67.7,3.3 L72.2,1.0 L75.3,2.1 L84.0,2.4 L90.2,1.8 L94.2,0.3 L103.8,0.8 L108.0,-2.0 L101.9,-3.8 L108.3,-8.2 L119.9,-2.2 L129.2,-2.9 L131.2,-2.9 L137.5,0.7 Z" },
  { name: "Germania", lx: 192.1, ly: -29.6, d: "M144.1,4.4 L137.5,0.7 L131.2,-2.9 L129.2,-2.9 L119.9,-2.2 L108.3,-8.2 L101.9,-3.8 L108.2,-1.3 L102.9,1.0 L94.2,0.3 L90.2,1.8 L84.0,2.4 L70.3,0.3 L69.0,-3.1 L69.3,-8.1 L72.3,-27.4 L80.6,-51.6 L92.0,-64.2 L91.8,-68.6 L72.0,-73.0 L68.8,-74.2 L66.0,-77.5 L50.4,-75.6 L49.9,-76.1 L49.1,-78.9 L47.5,-79.7 L44.9,-80.3 L39.1,-78.0 L31.5,-89.8 L24.4,-92.7 L24.5,-95.7 L25.6,-100.1 L29.6,-105.5 L30.0,-107.9 L29.7,-110.1 L21.0,-113.8 L19.1,-116.0 L16.6,-118.9 L15.5,-122.0 L15.5,-125.0 L18.0,-132.0 L25.1,-136.2 L24.3,-140.4 L24.2,-143.0 L18.1,-146.6 L17.7,-147.7 L20.3,-150.3 L11.2,-158.0 L13.2,-165.8 L6.0,-172.1 L16.3,-178.0 L14.2,-181.9 L18.9,-193.3 L9.5,-211.0 L17.7,-215.0 L22.6,-213.4 L24.8,-212.1 L39.3,-216.5 L41.6,-220.0 L38.3,-222.8 L38.2,-223.8 L38.7,-225.0 L48.2,-231.3 L49.8,-234.4 L49.1,-242.1 L39.6,-244.3 L37.9,-246.1 L37.4,-247.7 L39.6,-252.9 L49.5,-252.9 L55.8,-269.6 L56.5,-285.5 L54.8,-287.8 L51.1,-290.2 L51.8,-295.4 L53.1,-299.4 L56.8,-304.3 L87.0,-306.1 L93.0,-298.7 L90.8,-294.9 L94.3,-293.1 L95.9,-293.7 L99.3,-301.8 L103.7,-299.1 L105.2,-297.2 L105.3,-291.2 L106.6,-310.6 L108.4,-313.5 L110.0,-315.4 L120.5,-313.4 L132.1,-314.4 L136.5,-312.3 L146.4,-301.6 L149.7,-299.8 L153.9,-299.2 L148.1,-301.5 L136.1,-314.6 L123.5,-318.0 L121.4,-319.9 L120.7,-321.7 L120.8,-334.8 L118.8,-336.8 L116.1,-337.4 L114.4,-336.5 L111.0,-336.5 L110.3,-339.5 L111.1,-341.7 L118.0,-343.2 L122.5,-345.2 L122.7,-348.8 L112.4,-361.5 L111.9,-367.2 L120.7,-366.8 L131.3,-364.2 L133.9,-362.4 L147.5,-364.7 L157.9,-361.0 L160.3,-358.8 L162.8,-355.6 L163.1,-350.9 L159.8,-347.6 L157.1,-345.5 L167.4,-346.3 L168.4,-344.3 L170.0,-342.3 L175.6,-343.7 L189.5,-337.6 L198.0,-340.6 L200.2,-340.8 L202.1,-335.8 L200.0,-330.8 L192.5,-325.5 L194.2,-322.2 L196.6,-321.4 L203.6,-322.1 L214.7,-318.9 L229.6,-329.0 L241.5,-330.1 L259.0,-345.2 L276.0,-342.4 L280.5,-335.9 L291.8,-328.8 L302.2,-329.4 L305.9,-322.6 L307.5,-314.3 L310.7,-311.7 L313.6,-310.0 L322.0,-308.2 L322.4,-308.1 L328.1,-281.3 L326.5,-276.6 L317.8,-267.9 L317.5,-265.2 L322.2,-260.4 L332.0,-253.5 L335.9,-247.6 L334.1,-242.7 L333.5,-239.1 L338.2,-233.5 L339.1,-226.5 L340.9,-225.1 L335.3,-212.5 L339.9,-203.9 L339.9,-197.0 L346.7,-193.9 L350.9,-183.3 L348.9,-175.4 L347.2,-171.0 L341.5,-161.4 L335.7,-163.3 L336.1,-166.3 L333.2,-170.3 L324.6,-172.5 L323.3,-172.1 L322.2,-170.7 L326.5,-165.5 L295.9,-155.7 L291.4,-150.5 L290.1,-150.9 L289.1,-151.5 L283.9,-149.3 L281.8,-145.9 L275.6,-144.9 L272.8,-140.7 L270.0,-141.5 L266.1,-141.9 L258.0,-140.1 L247.7,-129.4 L246.0,-132.6 L243.9,-134.8 L240.7,-135.4 L245.1,-125.2 L256.6,-115.0 L252.0,-107.1 L263.0,-90.8 L265.5,-88.3 L267.9,-86.5 L271.8,-86.5 L285.8,-74.8 L290.1,-68.8 L291.6,-67.6 L295.6,-67.9 L305.6,-58.1 L304.5,-49.1 L302.2,-46.8 L301.0,-46.4 L300.4,-45.9 L293.3,-48.8 L289.1,-37.7 L271.1,-29.8 L268.0,-27.6 L265.9,-24.9 L273.2,-14.0 L271.1,-5.5 L276.2,-4.4 L277.0,-2.2 L275.5,6.8 L267.8,3.5 L266.4,-1.4 L263.1,-2.9 L255.5,-1.3 L245.2,-5.3 L244.3,-0.4 L226.6,1.4 L210.9,9.4 L201.2,11.0 L198.9,10.8 L194.9,4.6 L178.5,3.1 L175.9,12.4 L168.9,16.8 L169.0,14.9 L169.5,12.5 L164.5,11.0 L164.8,9.3 L164.3,8.2 L163.3,7.0 L160.9,5.4 L155.9,3.0 L152.5,1.9 L151.3,3.1 L148.8,4.4 L145.0,3.9 Z M320.6,-319.2 L320.1,-317.6 L320.7,-315.2 L309.8,-315.6 L308.9,-318.6 L309.7,-321.5 L307.8,-323.5 L306.1,-324.7 L305.8,-326.3 L306.1,-328.1 L314.1,-323.4 Z" },
  { name: "Austria", lx: 312.6, ly: 8.2, d: "M144.2,17.2 L147.3,11.1 L147.9,7.3 L145.2,5.1 L144.1,4.4 L145.0,3.9 L148.8,4.4 L151.3,3.1 L152.5,1.9 L155.9,3.0 L160.9,5.4 L163.3,7.0 L164.3,8.2 L164.8,9.3 L164.5,11.0 L169.5,12.5 L169.0,14.9 L168.9,16.8 L175.9,12.4 L178.5,3.1 L194.9,4.6 L198.9,10.8 L201.2,11.0 L210.9,9.4 L226.6,1.4 L244.3,-0.4 L245.2,-5.3 L255.5,-1.3 L263.1,-2.9 L266.4,-1.4 L267.8,3.5 L275.5,6.8 L277.0,-2.2 L276.2,-4.4 L271.1,-5.5 L273.2,-14.0 L269.3,-18.8 L265.9,-23.4 L265.9,-24.9 L268.0,-27.6 L289.1,-37.7 L293.3,-48.8 L300.4,-45.9 L301.0,-46.4 L302.2,-46.8 L304.5,-49.1 L305.6,-58.1 L312.2,-54.4 L314.5,-49.9 L319.8,-48.7 L326.5,-48.5 L328.8,-50.6 L331.0,-51.0 L333.5,-50.4 L338.6,-49.7 L339.2,-53.4 L342.2,-57.2 L343.6,-58.5 L347.3,-58.4 L350.0,-69.9 L356.4,-67.2 L362.0,-68.6 L376.6,-62.9 L379.1,-63.1 L381.3,-63.1 L390.1,-57.5 L396.2,-56.8 L401.7,-56.7 L408.4,-59.6 L421.2,-55.0 L422.9,-50.8 L423.8,-49.7 L420.5,-39.0 L431.1,-19.8 L426.7,-11.3 L428.1,-4.8 L417.5,-3.3 L410.2,-7.0 L403.8,-3.1 L404.2,-2.2 L412.0,0.2 L413.4,3.8 L411.9,6.8 L411.4,8.3 L404.6,10.7 L404.3,12.3 L405.3,17.1 L404.5,18.1 L403.6,19.6 L406.5,24.7 L405.3,29.7 L397.4,32.2 L391.4,37.7 L389.3,38.6 L387.0,40.8 L386.3,47.1 L379.1,45.4 L366.8,49.5 L346.2,50.7 L333.3,61.1 L255.3,47.3 L251.9,45.8 L243.1,34.1 L242.2,31.6 L243.5,29.4 L244.9,27.8 L244.7,27.1 L243.7,26.7 L236.2,28.8 L228.9,31.5 L208.9,32.1 L204.7,34.0 L202.0,37.9 L200.6,41.1 L199.4,42.1 L196.9,42.4 L193.2,42.2 L190.6,41.2 L188.0,38.6 L179.1,37.6 L179.1,35.9 L177.6,32.6 L175.2,31.6 L168.8,37.8 L167.0,38.3 L161.9,36.6 L157.4,34.0 L156.9,32.0 L156.2,30.5 L146.2,27.9 L146.8,27.0 L147.3,25.4 Z" },
  { name: "Slovenia", lx: 342.7, ly: 76.2, d: "M407.4,56.0 L404.0,54.8 L400.0,54.3 L396.8,56.8 L397.5,61.6 L396.5,62.4 L391.9,61.9 L390.4,62.5 L387.9,65.8 L385.4,67.2 L374.2,71.1 L373.2,72.5 L372.6,74.1 L372.7,75.7 L375.3,78.7 L374.8,88.1 L373.8,89.5 L367.4,91.4 L360.7,94.7 L360.5,95.4 L363.6,98.3 L363.7,99.0 L361.2,100.7 L360.9,102.4 L363.0,108.0 L359.4,109.3 L354.4,108.8 L348.6,106.4 L346.5,106.7 L344.5,108.0 L342.5,107.5 L340.2,105.9 L337.1,102.8 L334.0,98.5 L332.7,99.1 L331.6,101.6 L328.7,106.1 L326.5,107.3 L315.8,107.5 L312.3,105.9 L310.2,108.9 L308.0,110.0 L298.1,107.5 L296.7,105.5 L299.0,104.6 L302.1,102.0 L304.2,102.2 L306.8,101.7 L307.9,100.6 L306.3,97.3 L302.1,93.2 L299.9,91.7 L296.9,90.6 L297.6,82.2 L294.1,82.5 L293.3,81.8 L293.0,80.7 L293.3,79.2 L295.6,76.7 L298.2,74.5 L298.9,73.2 L298.8,72.3 L295.5,71.3 L293.5,70.3 L291.9,69.9 L290.8,70.5 L290.0,69.9 L289.2,68.0 L290.0,65.2 L300.6,57.9 L301.3,55.0 L333.3,61.1 L341.1,56.1 L346.2,50.7 L358.4,48.8 L366.8,49.5 L370.8,48.2 L374.1,46.0 L378.9,45.4 L379.1,45.4 L386.3,47.1 L386.9,46.1 L387.2,45.6 L387.0,40.8 L389.3,38.6 L391.4,37.7 L398.6,38.0 L400.5,44.9 L401.7,45.7 L402.4,46.9 L402.3,49.0 Z" },
  { name: "Ungheria", lx: 485.8, ly: 25.8, d: "M618.8,-39.9 L623.4,-40.0 L627.0,-32.4 L629.8,-31.8 L633.4,-29.9 L635.8,-26.3 L642.8,-25.0 L646.8,-16.9 L636.7,-7.8 L624.8,-5.8 L613.8,5.4 L613.7,10.9 L601.1,28.6 L600.7,30.5 L600.8,32.7 L598.2,37.0 L594.8,41.4 L594.1,43.3 L594.9,45.7 L588.2,50.6 L586.1,60.4 L577.7,69.0 L570.0,68.1 L561.6,74.5 L557.7,72.8 L549.1,74.5 L547.6,75.7 L546.4,74.8 L544.6,74.0 L524.0,72.7 L511.3,81.0 L508.7,82.0 L506.4,81.8 L504.2,80.4 L498.2,84.6 L488.3,85.9 L479.7,92.9 L461.9,92.8 L456.0,91.7 L448.4,85.5 L437.3,81.4 L420.7,64.1 L407.4,56.0 L402.3,49.0 L398.6,38.0 L391.4,37.7 L397.4,32.2 L405.0,30.5 L406.5,24.7 L403.6,19.6 L404.5,18.1 L405.3,17.1 L404.3,12.3 L404.6,10.7 L411.4,8.3 L411.9,6.8 L413.4,3.8 L412.0,0.2 L404.2,-2.2 L403.8,-3.1 L410.2,-7.0 L417.5,-3.3 L428.1,-4.8 L426.7,-11.3 L431.1,-19.8 L437.5,-19.1 L454.3,-8.0 L490.5,-8.8 L493.0,-19.5 L497.6,-22.1 L510.9,-23.2 L518.5,-25.1 L524.4,-30.8 L534.7,-26.1 L536.7,-26.9 L543.4,-30.7 L551.1,-34.4 L556.4,-44.5 L557.0,-46.1 L562.7,-47.2 L571.2,-47.0 L575.5,-45.7 L578.7,-45.0 L593.2,-47.3 L603.3,-37.0 Z" },
  { name: "Croazia", lx: 384.2, ly: 111.4, d: "M296.7,105.5 L298.1,107.5 L308.0,110.0 L312.3,105.9 L326.5,107.3 L334.0,98.5 L342.5,107.5 L348.6,106.4 L354.4,108.8 L359.4,109.3 L363.0,108.0 L360.9,102.4 L363.6,98.3 L360.5,95.4 L360.7,94.7 L374.8,88.1 L375.4,86.0 L375.7,82.0 L373.2,72.5 L387.9,65.8 L390.4,62.5 L391.9,61.9 L396.5,62.4 L397.5,61.6 L396.8,56.8 L400.0,54.3 L416.1,60.2 L437.3,81.4 L448.4,85.5 L456.0,91.7 L476.7,93.6 L479.7,92.9 L483.3,91.5 L484.5,90.6 L488.3,85.9 L497.3,84.6 L494.8,89.5 L496.9,92.9 L498.9,98.5 L497.8,101.3 L503.3,105.6 L501.0,111.4 L513.3,118.0 L516.0,122.0 L508.6,123.1 L506.0,121.7 L505.8,122.7 L505.8,123.9 L503.2,124.6 L504.6,132.9 L504.1,135.2 L498.7,138.3 L494.7,137.4 L492.9,135.8 L491.3,130.2 L488.2,127.6 L463.1,124.4 L456.2,127.6 L451.6,123.6 L450.2,123.3 L446.1,125.4 L444.5,125.5 L430.3,122.9 L422.5,117.6 L417.7,121.6 L407.9,120.6 L399.0,131.1 L389.0,122.0 L386.5,120.9 L383.7,120.7 L381.2,121.3 L379.9,122.5 L378.0,143.3 L391.8,155.7 L396.0,171.1 L399.2,175.6 L428.8,206.3 L434.9,208.6 L435.9,209.8 L435.9,214.9 L436.6,216.9 L450.1,231.9 L447.6,235.4 L421.9,212.5 L410.5,208.9 L402.7,204.9 L387.4,206.1 L385.7,199.2 L369.1,186.5 L357.3,173.2 L354.9,169.0 L361.0,167.4 L364.2,167.3 L368.0,168.2 L349.6,151.5 L346.3,146.3 L345.9,140.7 L346.7,133.0 L344.8,127.5 L336.4,120.3 L333.3,116.6 L327.1,114.3 L324.4,114.5 L322.7,117.3 L321.5,123.5 L311.3,139.8 L308.8,140.1 L307.4,139.7 L302.9,132.0 L298.7,126.1 L294.4,107.3 Z M412.4,232.4 L429.1,234.1 L432.0,235.7 L432.7,236.4 L419.9,237.5 L415.7,236.7 L414.1,235.6 L413.0,234.3 Z M432.9,225.9 L430.2,226.5 L413.5,226.1 L402.1,221.5 L407.5,220.7 L412.6,221.5 L414.2,223.5 L427.9,225.0 Z M417.5,218.6 L411.5,218.8 L406.4,217.9 L403.8,216.3 L404.0,215.0 L404.8,212.8 L410.6,213.0 L419.3,214.6 L421.5,216.4 L420.8,217.3 Z M343.1,132.7 L338.5,133.8 L336.3,131.9 L335.7,130.3 L331.9,129.8 L329.6,127.6 L334.1,120.2 Z M343.9,143.7 L344.9,145.9 L341.3,143.9 L338.1,143.1 L338.6,139.2 L341.0,139.4 L341.4,140.5 Z M357.4,165.0 L356.4,166.3 L347.0,157.4 L340.5,146.8 L359.3,164.3 L358.3,164.4 Z M357.4,185.8 L357.9,186.6 L357.9,187.1 L355.9,186.3 L355.4,186.6 L346.2,175.6 L345.2,173.4 L348.5,176.0 Z M331.0,148.7 L330.7,150.6 L328.4,148.2 L327.3,143.7 L324.4,136.6 L325.4,130.5 L323.4,124.3 L325.1,123.2 L330.2,133.0 Z M448.5,243.9 L453.6,247.4 L438.5,242.8 Z M479.6,254.4 L482.7,260.8 L456.6,242.5 L447.6,240.5 L435.3,233.9 L427.3,231.5 L430.3,231.0 L433.8,231.0 L452.8,239.8 L450.7,237.4 L453.4,236.5 L455.8,237.2 L467.9,247.8 Z" },
  { name: "Bosnia", lx: 451.9, ly: 174.4, d: "M514.0,137.5 L511.9,146.8 L509.3,151.2 L506.6,155.4 L505.3,163.8 L505.7,165.3 L506.6,166.7 L509.6,167.8 L513.6,170.5 L522.9,179.7 L522.9,181.3 L521.6,182.6 L510.1,183.7 L519.3,196.8 L519.5,199.9 L518.9,202.3 L517.9,204.0 L512.2,202.5 L510.5,202.8 L508.2,205.4 L499.0,205.7 L501.9,217.5 L495.3,214.8 L491.4,218.0 L488.6,220.6 L486.7,230.9 L481.6,231.7 L480.5,232.4 L479.9,233.9 L480.4,240.1 L480.8,243.5 L483.7,248.7 L483.8,250.3 L479.6,254.4 L467.9,247.8 L455.8,237.2 L453.4,236.5 L450.7,237.4 L447.6,235.4 L450.1,231.9 L436.6,216.9 L435.9,214.9 L435.9,209.8 L434.9,208.6 L428.8,206.3 L399.2,175.6 L396.0,171.1 L391.8,155.7 L378.0,143.3 L381.2,121.3 L389.0,122.0 L399.0,131.1 L407.9,120.6 L417.7,121.6 L422.5,117.6 L430.3,122.9 L444.5,125.5 L446.1,125.4 L450.2,123.3 L451.6,123.6 L456.2,127.6 L463.1,124.4 L488.2,127.6 L494.7,137.4 L502.5,138.0 L505.8,136.6 L509.8,135.9 L512.6,136.7 Z" },
  { name: "Montenegro", lx: 512.2, ly: 244.9, d: "M508.2,205.4 L509.1,209.6 L512.1,211.4 L516.5,215.0 L521.6,221.6 L524.0,223.5 L526.1,224.0 L530.3,226.7 L533.2,227.4 L536.4,228.2 L544.8,233.9 L548.6,235.5 L551.3,237.7 L551.6,239.7 L551.5,240.9 L546.6,242.4 L545.8,244.6 L543.4,244.4 L540.6,244.3 L539.6,245.8 L541.0,248.1 L541.9,250.8 L541.2,254.6 L536.2,257.1 L533.2,258.1 L530.6,258.6 L529.3,257.6 L528.7,256.2 L528.8,252.1 L528.3,250.7 L527.4,250.0 L525.5,251.0 L511.4,273.9 L513.3,276.1 L514.5,279.1 L513.8,289.2 L507.9,285.2 L505.5,279.6 L496.9,270.1 L487.1,263.6 L486.5,262.6 L487.1,261.3 L487.5,260.3 L482.7,260.8 L481.2,258.4 L479.7,256.3 L479.6,254.4 L483.8,250.3 L483.7,248.7 L480.8,243.5 L480.5,232.4 L481.6,231.7 L486.7,230.9 L486.6,226.0 L488.6,220.6 L491.4,218.0 L495.3,214.8 L496.9,214.7 L498.4,215.2 L500.1,217.9 L501.9,217.5 L502.3,214.3 L499.9,210.0 L498.6,207.2 L499.0,205.7 L499.9,205.0 L501.9,205.4 L503.9,206.2 Z" },
  { name: "Albania", lx: 540.4, ly: 327.9, d: "M513.8,289.2 L514.5,279.1 L513.3,276.1 L511.4,273.9 L527.4,250.0 L530.6,258.6 L540.9,255.1 L547.6,265.6 L551.6,267.1 L553.9,268.8 L556.8,271.4 L558.2,274.0 L560.2,282.0 L560.4,286.8 L557.5,297.4 L558.0,301.4 L558.0,304.0 L556.4,305.1 L555.4,306.7 L556.9,319.3 L565.2,336.6 L573.7,337.9 L577.3,352.0 L576.3,355.0 L574.3,358.4 L571.7,359.8 L568.9,360.9 L563.3,377.4 L553.9,380.8 L550.2,384.4 L552.9,393.3 L552.2,393.8 L550.1,393.6 L546.3,400.8 L538.6,398.0 L538.4,393.4 L537.2,389.8 L532.9,381.1 L519.1,372.8 L513.0,362.8 L517.5,364.4 L518.2,362.9 L513.6,349.9 L515.3,343.5 L518.2,336.3 L517.5,311.6 L522.5,300.7 L522.6,293.3 L518.5,289.9 Z" },
  { name: "Grecia", lx: 598.8, ly: 418.6, d: "M561.6,464.7 L562.0,470.6 L564.7,471.7 L568.2,476.9 L567.9,479.6 L567.2,480.5 L561.3,478.0 L559.9,479.1 L558.2,478.7 L555.6,472.3 L553.2,474.6 L551.8,475.0 L551.8,472.9 L553.9,467.1 L558.1,467.3 L559.7,460.1 Z M572.0,493.9 L575.9,498.8 L572.8,497.5 L569.3,500.9 L561.9,491.4 L564.6,487.6 L567.1,491.5 L570.1,492.1 Z M564.4,453.4 L559.4,454.7 L559.5,450.7 L560.8,445.8 L562.4,442.9 L564.7,441.5 Z M567.1,467.5 L565.2,468.0 L562.9,463.2 L562.0,459.9 L564.9,461.3 Z M541.5,411.9 L542.3,414.7 L537.6,413.0 L534.2,410.5 L525.2,395.1 L527.5,393.5 L532.4,392.4 L534.4,393.5 L535.7,394.7 L532.8,400.1 L536.8,410.0 L539.6,411.4 Z M667.1,435.8 L669.3,441.2 L671.3,443.1 L684.5,449.5 L692.9,450.3 L693.9,451.4 L695.0,454.4 L696.7,456.8 L699.5,473.0 L702.7,475.9 L711.3,477.8 L710.9,483.0 L709.3,485.1 L702.7,483.1 L701.1,481.0 L697.1,478.1 L690.6,464.4 L684.9,463.9 L680.1,463.8 L676.0,461.7 L674.7,456.2 L661.0,443.7 L656.9,441.5 L652.6,440.1 L649.1,441.8 L647.0,441.4 L646.6,440.2 L661.2,432.1 L663.3,431.9 Z M680.8,427.9 L679.2,429.6 L676.6,428.9 L673.8,423.2 Z M714.5,443.3 L710.6,444.5 L709.5,444.3 L710.4,442.8 L710.5,442.1 L706.5,439.3 L707.0,435.6 L707.4,434.7 Z M718.3,352.4 L713.5,354.2 L708.5,350.8 L712.6,343.4 L716.2,343.7 L718.3,346.6 Z M672.2,487.8 L670.7,489.0 L669.1,489.0 L667.9,488.5 L667.3,487.5 L669.7,484.5 Z M653.5,575.2 L653.1,577.4 L649.2,575.9 L648.1,573.6 L649.6,565.4 L651.4,568.2 L655.1,572.4 Z M808.7,611.7 L807.3,614.5 L804.8,605.0 L808.0,598.6 L808.0,595.4 L810.5,593.8 L809.9,599.1 L808.0,603.4 L810.0,607.0 L810.9,611.0 Z M802.8,536.5 L799.1,537.2 L799.7,533.2 L797.9,530.0 L803.6,534.3 L803.4,535.6 Z M800.2,548.2 L799.0,548.2 L800.4,545.8 L804.4,542.4 L810.2,539.5 L812.1,539.2 L815.4,541.0 Z M747.3,536.0 L744.0,538.0 L741.7,535.2 L740.4,530.9 L746.6,524.5 L748.0,525.1 L748.9,526.7 L748.8,532.4 Z M737.3,531.0 L734.3,534.8 L731.8,534.4 L730.8,532.7 L732.3,529.0 L735.6,526.9 Z M741.2,550.8 L736.6,546.6 L737.9,545.0 L742.1,548.6 Z M795.5,493.5 L803.6,495.6 L804.2,498.7 L801.3,499.1 L796.3,501.9 L786.3,498.0 L788.5,495.1 L792.4,493.6 Z M765.5,507.8 L763.8,507.9 L764.3,505.9 L767.7,502.4 L777.7,500.5 L775.6,503.2 L772.2,505.8 Z M759.1,545.0 L755.8,545.4 L754.8,545.0 L764.5,537.6 L766.9,539.3 L763.9,540.5 Z M781.8,555.3 L778.8,556.5 L776.9,559.0 L774.6,557.2 L774.6,554.8 L777.1,555.5 L778.9,554.2 L778.4,552.6 L780.3,553.3 Z M702.5,505.4 L700.0,507.8 L699.6,504.1 L701.2,500.3 L703.4,500.0 L704.2,501.7 Z M705.5,517.1 L703.4,518.6 L704.1,515.1 L703.1,513.3 L704.0,511.7 L705.4,510.5 L706.0,511.8 L707.3,513.9 Z M709.3,546.3 L709.4,549.3 L709.1,550.3 L701.4,551.8 L702.1,548.4 L702.6,547.3 L705.1,548.9 Z M726.5,496.2 L725.4,499.5 L716.0,489.1 L715.5,486.0 L717.9,484.7 L718.9,484.5 L721.3,488.4 L725.1,488.8 Z M736.4,504.2 L735.0,507.5 L732.7,507.0 L726.7,500.3 Z M768.0,473.1 L764.4,475.9 L760.4,471.8 L759.7,470.5 L762.7,468.8 L764.1,466.3 L762.9,463.1 L758.8,458.5 L758.6,455.1 L764.9,453.8 L768.6,456.6 L770.5,456.8 L770.4,468.8 Z M779.9,417.1 L779.2,420.1 L784.4,425.0 L786.2,428.2 L786.9,431.2 L782.8,429.9 L783.4,432.1 L785.0,434.0 L782.1,435.1 L779.1,435.0 L770.5,432.4 L768.5,429.6 L773.7,425.4 L774.7,423.7 L771.1,423.9 L767.2,428.9 L760.9,426.7 L759.0,424.7 L758.6,423.6 L761.0,419.2 L765.4,419.4 L767.8,418.4 L770.6,417.0 L770.7,414.9 L777.5,414.4 Z M752.6,361.9 L748.3,363.2 L743.7,359.0 L748.2,357.4 Z M743.3,384.2 L740.2,393.0 L738.0,393.1 L736.7,392.3 L736.3,390.7 L736.2,388.7 L733.8,391.9 L731.5,392.1 L729.1,390.8 L729.0,383.4 L735.6,383.1 L737.5,385.5 L743.7,381.6 Z M742.0,513.3 L738.4,513.6 L738.6,509.8 L739.9,508.8 L744.2,510.7 L744.0,511.9 Z M708.8,528.1 L707.5,528.9 L705.1,527.8 L705.7,525.0 L707.4,523.8 L709.1,524.7 L709.3,526.0 Z M833.8,588.3 L831.1,589.4 L830.2,589.2 L829.0,586.9 L830.6,581.3 L829.2,577.7 L829.1,576.1 L836.5,567.4 L846.2,563.3 L848.5,562.9 L842.3,578.2 L843.1,581.5 L838.4,582.4 Z M683.6,608.2 L686.1,608.5 L689.6,608.5 L690.4,608.2 L692.7,605.2 L695.4,605.2 L696.6,608.1 L693.8,609.4 L693.2,610.2 L698.8,611.5 L698.8,613.8 L699.5,615.7 L700.9,616.8 L702.5,617.0 L716.3,613.7 L726.9,614.5 L730.7,617.7 L738.0,618.0 L744.7,619.7 L748.2,618.6 L754.3,617.6 L754.8,627.9 L756.6,628.9 L765.5,624.3 L770.8,624.3 L775.2,619.5 L776.5,619.3 L773.6,632.9 L770.7,634.2 L766.2,634.4 L758.0,633.9 L719.2,638.4 L717.2,637.6 L715.8,630.6 L711.1,629.3 L706.6,627.1 L673.8,622.2 L672.9,608.2 L674.4,606.6 L675.1,608.4 L676.8,609.2 L679.2,602.1 Z M776.5,296.9 L786.3,302.7 L787.4,307.2 L788.0,312.7 L787.1,315.1 L784.6,315.7 L776.9,321.0 L777.8,333.1 L768.6,345.6 L767.1,346.1 L765.9,346.7 L764.8,344.6 L759.0,340.8 L736.2,336.4 L730.7,333.2 L727.0,334.6 L719.0,340.2 L707.1,335.6 L692.2,346.9 L687.1,345.7 L680.2,345.7 L679.5,349.2 L680.8,351.7 L684.6,355.9 L682.8,359.1 L684.1,362.3 L686.6,362.9 L690.3,362.7 L697.1,366.8 L700.1,371.2 L702.1,375.9 L697.9,372.5 L695.1,369.2 L691.2,368.1 L685.9,365.3 L682.5,364.8 L678.9,366.7 L678.6,368.9 L687.9,377.6 L689.2,382.1 L688.5,383.6 L687.1,385.1 L682.9,382.2 L676.5,372.1 L667.5,370.0 L666.0,372.2 L667.8,377.5 L669.1,379.6 L676.9,385.4 L676.2,386.6 L675.1,387.2 L666.4,383.8 L663.8,378.8 L663.2,372.4 L655.2,368.0 L647.6,363.2 L645.9,358.6 L647.4,356.9 L648.6,353.6 L637.5,358.4 L636.1,381.5 L645.3,393.4 L648.4,402.0 L650.7,405.3 L655.4,408.9 L660.3,415.6 L662.3,419.2 L663.8,424.9 L659.7,428.4 L657.3,428.6 L656.0,427.0 L657.8,423.1 L657.6,420.7 L651.2,417.0 L648.5,418.3 L645.4,420.7 L647.2,425.1 L649.2,428.1 L650.2,432.1 L654.0,431.8 L648.9,436.3 L644.1,438.6 L635.3,440.4 L652.2,446.7 L656.7,450.4 L661.0,450.8 L665.4,457.6 L672.9,459.4 L677.2,466.3 L683.0,467.7 L687.9,470.2 L691.5,495.4 L691.2,498.7 L689.9,500.3 L688.1,500.3 L671.7,482.4 L653.3,489.0 L657.0,494.4 L657.0,498.3 L658.9,503.2 L666.4,505.2 L670.0,511.1 L657.6,517.6 L652.1,510.1 L643.0,504.9 L641.1,507.1 L653.8,541.8 L654.3,545.7 L653.0,552.3 L655.7,557.2 L657.5,562.2 L650.8,558.2 L645.2,550.2 L643.2,545.2 L640.8,544.8 L636.7,545.5 L632.2,556.2 L632.3,562.3 L629.9,560.8 L627.9,558.9 L628.2,552.2 L628.0,549.4 L616.9,533.0 L614.3,533.6 L612.2,534.9 L609.8,547.6 L604.0,541.3 L598.1,530.3 L598.0,524.3 L602.3,518.8 L601.7,514.9 L597.7,507.2 L591.8,502.2 L588.6,500.7 L587.0,495.4 L580.9,489.5 L581.6,488.1 L587.8,482.7 L591.4,474.1 L601.0,475.2 L604.4,470.2 L607.2,467.5 L612.1,467.9 L623.0,474.5 L634.8,478.4 L645.7,485.7 L648.5,486.2 L648.4,483.7 L647.5,481.5 L649.8,480.3 L656.1,480.4 L657.2,479.2 L658.4,477.3 L657.1,475.2 L655.0,474.2 L645.2,472.2 L629.7,462.0 L628.3,464.6 L625.9,466.1 L622.4,466.3 L612.5,463.3 L594.0,467.9 L588.6,459.5 L588.6,462.7 L587.6,465.2 L583.1,466.7 L580.4,464.7 L578.4,458.7 L575.9,451.1 L571.4,445.0 L567.8,443.4 L567.5,440.0 L567.8,437.3 L572.2,436.7 L579.0,439.5 L580.4,438.9 L581.9,437.6 L581.6,434.7 L580.6,432.2 L567.9,433.3 L565.4,431.9 L556.2,420.8 L549.9,417.2 L545.7,406.2 L542.3,401.4 L538.6,398.0 L543.5,400.4 L546.3,400.8 L547.9,399.5 L550.1,393.6 L552.2,393.8 L552.9,393.3 L550.2,384.4 L553.9,380.8 L563.3,377.4 L568.9,360.9 L571.7,359.8 L574.3,358.4 L576.3,355.0 L577.3,352.0 L574.8,340.5 L588.4,339.7 L591.4,337.7 L593.5,337.8 L597.9,339.6 L599.8,338.2 L605.5,335.5 L611.2,327.6 L613.6,326.4 L619.1,325.9 L620.8,325.0 L632.4,327.0 L636.6,325.9 L641.1,324.0 L642.3,317.2 L643.3,316.3 L657.4,316.8 L660.5,313.6 L675.4,313.5 L689.6,309.8 L690.4,309.4 L691.2,306.4 L708.6,305.2 L710.6,309.4 L711.6,310.7 L713.6,311.8 L718.3,315.0 L719.1,314.2 L721.0,313.1 L726.5,314.6 L731.8,317.1 L736.2,320.7 L756.3,316.3 L761.6,317.3 L766.9,315.3 L769.5,313.6 L767.7,297.5 L768.5,296.4 L772.0,295.5 Z" },
  { name: "Tunisia", lx: 143.2, ly: 594.8, d: "M218.7,726.7 L216.7,753.8 L219.8,759.8 L219.8,762.4 L218.7,765.4 L193.1,782.1 L184.9,789.7 L179.9,799.5 L173.5,801.1 L172.3,802.1 L166.3,813.2 L171.7,839.5 L171.6,843.4 L170.1,847.5 L158.0,867.4 L143.9,875.4 L126.0,782.6 L99.2,758.8 L98.2,751.1 L94.6,739.5 L90.9,733.1 L76.6,722.3 L67.9,693.9 L67.7,686.7 L68.4,681.4 L69.9,679.2 L77.2,672.7 L80.6,664.8 L91.3,657.1 L94.0,652.9 L98.4,630.9 L101.5,624.9 L100.2,620.0 L98.6,614.8 L99.1,605.8 L98.7,602.1 L97.3,598.9 L96.0,594.7 L99.8,566.2 L94.5,558.6 L95.4,557.3 L100.6,552.9 L103.4,546.5 L105.8,545.1 L109.3,542.8 L109.2,540.3 L108.4,537.6 L117.7,534.5 L126.6,526.6 L129.7,524.6 L150.3,517.3 L152.9,517.8 L155.9,518.9 L155.1,521.6 L153.9,523.8 L155.6,527.6 L158.1,525.3 L157.5,523.7 L157.3,521.6 L161.6,521.4 L165.3,521.8 L169.4,524.0 L169.1,532.7 L174.6,541.2 L173.0,545.4 L177.5,547.9 L181.5,544.9 L183.5,540.5 L201.7,530.8 L202.6,536.1 L204.4,540.8 L201.8,542.4 L198.4,547.4 L192.1,559.9 L186.2,563.6 L181.8,568.5 L180.4,571.9 L179.9,575.9 L181.0,583.1 L184.2,590.4 L199.8,603.2 L201.3,618.3 L204.2,623.0 L188.0,651.3 L166.5,671.4 L164.4,674.8 L163.5,678.4 L163.8,682.6 L168.0,693.0 L173.5,699.2 L179.1,702.5 L188.9,701.1 L188.5,705.1 L189.2,709.9 L193.2,709.7 L195.8,709.0 L198.1,704.3 L202.8,707.5 L205.3,717.2 L209.3,720.3 L207.3,723.3 Z M210.1,647.5 L204.3,651.2 L205.4,648.0 L209.3,644.2 L210.2,645.1 Z M198.1,699.5 L194.3,701.2 L189.2,698.6 L189.6,692.8 L190.1,691.1 L196.7,690.9 L200.3,694.4 L200.9,695.3 L201.1,696.3 L199.4,698.3 Z" },
  { name: "Malta", lx: 327.7, ly: 611.0, d: "M333.9,592.2 L332.7,593.8 L329.0,593.7 L325.9,591.2 L325.8,585.9 L329.5,586.9 L332.8,590.5 Z M324.4,583.4 L322.2,584.2 L319.9,582.6 L319.4,581.7 L322.5,581.0 L324.0,581.6 L324.7,582.9 Z" },
  { name: "Algeria", lx: 47, ly: 558.8, d: "M108.4,537.6 L109.2,540.2 L109.4,542.8 L105.8,545.1 L103.4,546.5 L100.6,552.9 L95.4,557.3 L94.5,558.6 L98.1,561.8 L99.3,563.7 L99.8,566.2 L98.3,575.3 L97.3,582.2 L96.0,591.3 L96.0,594.7 L97.4,598.9 L98.7,602.1 L99.1,605.8 L98.6,614.8 L100.3,620.0 L101.6,624.9 L98.5,630.9 L97.1,636.2 L96.3,643.7 L96.0,648.5 L94.0,652.9 L91.4,657.1 L88.4,659.7 L84.8,661.9 L80.6,664.8 L77.2,672.7 L69.9,679.2 L68.4,681.4 L67.7,686.7 L67.9,693.9 L69.2,699.7 L72.7,708.2 L75.8,717.6 L76.6,722.3 L77.8,724.1 L82.1,727.2 L89.6,731.4 L91.0,733.1 L94.7,739.5 L98.2,751.1 L99.3,758.8 L106.1,764.9 L112.4,770.6 L118.5,775.5 L125.1,780.9 L126.0,782.6 L128.2,794.0 L130.4,805.3 L132.8,817.7 L135.2,830.3 L138.0,845.0 L139.7,853.3 L141.6,863.5 L143.9,875.4 L140.2,877.9 L136.0,881.1 L139.1,887.2 L144.9,897.2 L148.5,905.2 L149.7,908.7 L152.4,918.7 L154.7,928.4 L155.3,931.5 L156.1,938.9 L155.1,959.4 L156.7,985.5 L158.9,998.4 L155.4,1010.2 L152.5,1021.3 L152.7,1027.0 L154.3,1035.8 L155.9,1042.2 L158.0,1045.7 L157.6,1056.6 L156.7,1060.6 L150.2,1066.3 L142.9,1071.6 L140.9,1076.0 L140.3,1081.0 L141.2,1085.0 L146.2,1093.9 L153.8,1107.3 L162.0,1122.0 L162.7,1125.7 L163.1,1136.2 L166.5,1149.3 L170.2,1155.0 L171.6,1159.3 L174.3,1162.4 L176.9,1164.6 L178.5,1164.9 L187.8,1161.3 L203.7,1167.2 L218.8,1173.3 L219.9,1174.4 L223.2,1182.1 L228.5,1194.5 L232.5,1204.5 L236.1,1213.4 L216.6,1228.7 L197.1,1244.1 L177.6,1259.5 L158.1,1274.9 L138.6,1290.2 L119.1,1305.6 L99.6,1321.0 L80.1,1336.4 L67.2,1346.6 L59.0,1355.6 L48.7,1366.8 L38.9,1378.0 L31.3,1386.9 L21.3,1398.3 L16.3,1404.0 L5.3,1416.8 L1.9,1419.0 L-12.7,1422.8 L-26.2,1426.2 L-38.6,1429.4 L-47.1,1431.6 L-55.3,1433.7 L-67.3,1436.7 L-75.8,1438.8 L-85.0,1441.1 L-86.4,1441.5 L-88.1,1441.6 L-91.9,1440.2 L-95.0,1437.2 L-97.0,1435.7 L-97.5,1433.3 L-96.3,1430.2 L-94.9,1427.4 L-94.3,1425.2 L-93.3,1423.5 L-91.9,1422.1 L-91.9,1420.2 L-93.0,1417.0 L-93.9,1412.7 L-93.9,1404.7 L-93.9,1402.1 L-96.6,1398.1 L-101.8,1394.7 L-106.6,1392.7 L-108.8,1392.1 L-114.0,1390.9 L-121.3,1388.8 L-123.9,1387.3 L-128.6,1379.9 L-130.9,1378.1 L-141.9,1376.8 L-145.5,1375.6 L-148.5,1373.8 L-151.0,1371.5 L-152.4,1367.4 L-152.9,1364.1 L-153.8,1362.6 L-165.9,1354.6 L-169.0,1351.9 L-170.6,1349.4 L-170.6,1345.6 L-170.3,1341.1 L-170.8,1337.0 L-171.3,1335.0 L-176.8,1330.2 L-189.2,1319.4 L-201.5,1308.6 L-213.8,1297.9 L-226.2,1287.1 L-238.5,1276.3 L-250.8,1265.5 L-263.1,1254.7 L-275.5,1243.9 L-287.8,1233.2 L-300.1,1222.4 L-312.5,1211.6 L-324.8,1200.8 L-337.1,1190.0 L-349.5,1179.3 L-361.8,1168.5 L-374.1,1157.7 L-384.5,1148.6 L-396.0,1139.0 L-404.6,1131.9 L-413.1,1124.9 L-422.2,1117.4 L-428.1,1112.7 L-435.2,1107.2 L-442.3,1101.6 L-449.3,1096.0 L-456.4,1090.4 L-463.5,1084.9 L-470.6,1079.3 L-477.7,1073.7 L-484.7,1068.2 L-491.8,1062.6 L-498.9,1057.0 L-506.0,1051.5 L-513.1,1045.9 L-520.1,1040.3 L-527.2,1034.7 L-534.3,1029.2 L-541.4,1023.6 L-541.4,1013.3 L-541.4,1004.9 L-541.4,992.7 L-541.4,982.0 L-541.4,971.3 L-541.4,964.0 L-541.4,956.4 L-541.2,952.9 L-540.5,951.5 L-536.7,949.0 L-530.7,943.3 L-528.5,940.8 L-525.6,938.3 L-515.6,930.6 L-513.5,928.5 L-503.8,919.7 L-501.5,918.4 L-496.3,917.5 L-494.1,915.9 L-491.2,912.4 L-486.9,908.3 L-484.0,906.4 L-481.6,905.8 L-472.6,907.0 L-468.8,907.9 L-464.3,908.6 L-462.9,908.1 L-461.7,906.9 L-460.0,904.1 L-459.6,900.7 L-459.5,897.8 L-458.4,896.0 L-456.5,896.2 L-453.8,896.6 L-448.4,896.5 L-446.6,896.0 L-440.5,895.4 L-431.9,893.5 L-425.0,891.1 L-419.6,889.1 L-413.8,884.0 L-409.5,878.6 L-405.0,870.5 L-401.5,863.5 L-394.4,859.1 L-388.4,856.5 L-385.0,855.4 L-377.2,851.7 L-370.7,846.2 L-364.5,840.9 L-359.8,840.2 L-353.8,839.4 L-352.5,838.4 L-351.0,836.5 L-350.9,833.3 L-352.7,831.0 L-354.9,829.7 L-356.4,828.4 L-358.0,828.2 L-358.8,826.6 L-358.3,823.7 L-358.1,821.0 L-357.1,818.3 L-357.4,814.6 L-358.9,810.8 L-359.4,808.0 L-359.3,805.3 L-358.5,803.2 L-356.3,801.8 L-353.8,801.3 L-350.2,802.0 L-344.0,801.1 L-328.1,794.6 L-327.0,792.5 L-326.0,788.0 L-324.8,784.1 L-323.2,782.7 L-317.0,781.4 L-309.5,779.9 L-306.6,779.7 L-298.5,780.1 L-292.5,780.4 L-282.9,780.9 L-276.0,781.2 L-270.1,781.4 L-262.5,781.7 L-260.6,780.8 L-260.6,777.9 L-262.0,772.5 L-261.2,769.2 L-258.2,766.1 L-254.6,762.6 L-256.3,758.4 L-259.2,755.6 L-263.3,752.2 L-265.4,750.8 L-269.1,746.7 L-271.3,742.0 L-272.9,732.1 L-275.7,726.6 L-277.7,719.8 L-275.9,707.3 L-278.6,699.7 L-279.0,696.5 L-279.0,692.6 L-278.2,686.0 L-278.7,676.6 L-281.9,667.0 L-280.4,663.7 L-279.7,662.0 L-280.0,660.5 L-282.9,657.4 L-284.1,654.9 L-283.5,652.5 L-281.9,649.1 L-282.1,647.6 L-286.8,643.4 L-294.7,636.6 L-296.9,633.6 L-298.0,629.9 L-290.4,630.8 L-286.5,630.4 L-277.5,625.9 L-270.3,619.9 L-264.8,616.8 L-259.8,610.2 L-255.4,606.0 L-249.0,601.5 L-230.5,591.7 L-227.7,591.7 L-221.6,593.9 L-216.3,593.2 L-212.7,589.8 L-208.8,581.6 L-202.7,576.6 L-195.1,571.6 L-184.7,566.8 L-177.9,562.4 L-167.1,558.6 L-140.1,556.2 L-126.3,554.0 L-116.8,554.5 L-107.3,547.6 L-102.5,545.3 L-81.9,544.7 L-72.2,539.6 L-35.3,539.6 L-30.8,541.3 L-26.4,544.1 L-18.9,550.7 L-15.1,552.1 L-10.2,550.7 L1.1,544.5 L13.9,541.2 L20.8,537.5 L23.8,532.1 L29.7,530.1 L33.1,534.2 L46.3,538.5 L54.5,537.3 L58.0,536.0 L56.8,529.7 L65.3,531.4 L71.9,534.4 L78.9,540.4 L83.3,541.6 L91.5,538.9 L108.4,537.6 Z" },
  { name: "Andorra", lx: -9999, ly: -9999, d: "M-150.2,257.3 L-154.7,259.6 L-156.7,260.4 L-158.5,260.7 L-159.9,260.6 L-160.7,259.4 L-160.6,257.5 L-160.9,255.9 L-160.7,252.6 L-159.5,251.3 L-157.9,250.2 L-155.4,250.6 L-150.1,252.2 L-149.0,253.6 L-149.9,256.1 L-150.2,257.3 Z" },
  { name: "Belgio", lx: -9999, ly: -9999, d: "M-55.4,-190.1 L-52.4,-188.9 L-49.8,-188.6 L-49.4,-192.2 L-47.3,-193.8 L-44.9,-194.6 L-43.9,-193.2 L-41.7,-191.9 L-40.0,-191.9 L-35.4,-195.4 L-33.4,-193.4 L-33.0,-191.4 L-28.3,-191.2 L-26.5,-193.1 L-25.1,-194.3 L-23.5,-191.1 L-22.5,-188.1 L-18.2,-184.7 L-14.5,-183.7 L-10.0,-184.4 L-8.3,-185.0 L-5.9,-182.7 L-3.3,-180.6 L2.1,-179.2 L3.8,-178.4 L4.9,-177.0 L4.6,-175.0 L2.0,-170.1 L1.7,-168.6 L1.5,-167.2 L-1.8,-163.9 L-1.0,-160.9 L-0.1,-159.3 L1.9,-158.5 L3.8,-158.3 L7.4,-158.2 L11.2,-158.1 L15.9,-154.5 L17.2,-152.4 L20.3,-150.3 L17.8,-147.8 L19.1,-145.4 L22.5,-144.7 L24.3,-143.0 L24.4,-140.4 L25.1,-136.2 L18.0,-132.0 L16.0,-127.3 L14.8,-128.1 L10.5,-128.7 L6.4,-124.5 L4.5,-120.9 L3.4,-118.3 L1.8,-116.2 L1.5,-114.0 L1.1,-111.9 L3.4,-108.1 L4.0,-106.8 L6.9,-102.4 L6.0,-100.8 L5.3,-99.0 L4.5,-97.8 L0.5,-97.1 L-3.3,-96.5 L-5.8,-95.7 L-9.9,-97.8 L-12.9,-101.1 L-14.9,-102.7 L-15.7,-104.1 L-18.1,-104.6 L-21.6,-106.3 L-23.9,-108.0 L-26.0,-109.1 L-28.8,-109.7 L-31.2,-109.6 L-31.9,-112.6 L-32.2,-116.0 L-34.1,-118.2 L-31.5,-127.1 L-33.1,-128.0 L-34.8,-127.3 L-37.3,-125.2 L-38.5,-122.6 L-39.2,-120.4 L-43.4,-118.3 L-50.0,-117.5 L-57.2,-118.3 L-58.7,-119.5 L-58.2,-121.5 L-57.0,-122.9 L-56.6,-125.0 L-57.9,-126.8 L-58.4,-129.3 L-57.5,-131.5 L-62.2,-136.5 L-65.8,-137.2 L-69.2,-137.3 L-71.8,-137.8 L-73.4,-137.6 L-74.5,-136.5 L-76.4,-136.6 L-77.9,-143.3 L-79.1,-144.3 L-83.6,-145.4 L-89.6,-145.8 L-91.2,-147.1 L-92.1,-150.1 L-92.7,-153.7 L-94.7,-157.1 L-97.5,-159.5 L-100.7,-158.9 L-104.5,-156.9 L-106.7,-156.3 L-110.6,-158.1 L-114.0,-161.1 L-116.7,-164.4 L-117.4,-166.2 L-116.5,-168.4 L-117.5,-170.1 L-119.0,-173.1 L-119.4,-175.5 L-103.0,-184.0 L-93.0,-188.4 L-88.3,-189.7 L-87.2,-185.3 L-86.4,-183.9 L-85.2,-183.0 L-83.8,-182.8 L-82.1,-183.9 L-79.7,-185.1 L-75.9,-184.5 L-73.1,-183.5 L-72.1,-182.4 L-70.2,-181.4 L-67.6,-181.1 L-62.4,-183.1 L-57.4,-186.1 L-55.9,-188.2 L-55.4,-190.1 Z" },
  { name: "Bulgaria", lx: 639.8, ly: 226.7, d: "M840.2,284.2 L835.1,283.3 L833.4,283.5 L832.2,284.8 L829.8,284.5 L826.9,284.5 L823.9,286.0 L822.2,286.6 L819.9,285.3 L815.7,281.3 L813.1,278.6 L811.2,277.9 L809.3,278.7 L802.5,279.6 L800.9,281.2 L797.7,283.0 L794.5,283.9 L790.0,284.4 L787.6,284.4 L786.2,285.2 L785.1,287.8 L784.3,290.3 L778.0,292.6 L776.7,294.0 L776.4,295.5 L776.5,296.9 L771.9,295.5 L768.4,296.4 L766.9,299.1 L767.3,300.7 L768.6,302.3 L769.8,306.7 L770.2,311.1 L769.5,313.5 L766.9,315.3 L761.5,317.3 L756.3,316.3 L754.0,317.1 L750.1,317.3 L746.6,317.9 L741.1,319.6 L736.2,320.7 L731.8,317.1 L726.5,314.6 L721.0,313.1 L719.0,314.2 L713.6,311.8 L711.5,310.7 L710.5,309.4 L708.6,305.1 L703.6,306.6 L700.0,306.5 L697.8,306.2 L691.2,306.4 L690.3,309.3 L688.1,310.2 L684.6,310.0 L680.1,312.2 L675.4,313.5 L671.6,313.5 L667.8,312.9 L665.4,313.3 L660.5,313.6 L657.3,316.7 L652.4,316.6 L648.3,316.0 L649.6,302.5 L651.7,296.9 L651.1,294.8 L649.3,293.9 L648.0,290.9 L645.3,282.9 L643.8,281.3 L639.5,279.6 L635.7,277.3 L632.5,274.3 L626.7,266.8 L629.7,266.0 L630.6,264.5 L633.5,260.4 L633.8,258.4 L631.6,255.2 L630.2,250.9 L631.2,246.9 L631.3,244.8 L630.3,242.7 L631.4,240.2 L633.5,238.8 L640.4,238.1 L643.9,233.0 L646.0,231.3 L648.2,228.4 L649.3,227.4 L650.2,225.1 L650.6,222.8 L646.2,219.5 L644.7,217.1 L642.7,214.4 L640.0,212.5 L634.7,209.4 L632.6,206.1 L631.6,201.9 L630.2,198.7 L628.7,196.7 L628.4,195.0 L627.7,192.9 L627.5,188.8 L628.8,183.4 L629.6,181.5 L631.5,181.0 L636.3,178.1 L636.5,174.4 L637.4,172.1 L638.9,170.8 L640.3,169.9 L643.0,172.0 L649.4,175.5 L652.5,178.0 L652.4,179.5 L650.9,181.0 L648.1,182.5 L646.5,184.5 L646.0,187.0 L646.5,188.7 L648.4,190.2 L659.9,188.2 L671.6,189.3 L687.2,192.6 L697.6,193.8 L705.3,192.2 L719.5,195.1 L732.7,197.7 L745.4,198.5 L752.6,196.4 L757.6,193.6 L761.9,188.4 L772.5,181.5 L782.8,177.6 L796.3,174.5 L805.3,173.4 L806.6,174.5 L818.0,180.8 L823.2,180.9 L827.3,182.0 L828.8,183.7 L835.3,182.5 L837.8,186.0 L841.6,190.8 L848.0,193.3 L853.8,194.7 L855.6,194.9 L861.7,194.9 L860.8,207.0 L857.2,212.6 L851.7,210.7 L844.7,212.3 L841.0,218.7 L838.9,220.6 L837.0,222.9 L835.8,231.2 L835.5,244.8 L832.8,246.5 L830.4,247.0 L820.3,259.0 L826.1,262.4 L828.7,265.0 L833.0,272.1 L839.0,280.2 L840.2,284.2 Z" },
  { name: "Cechia", lx: -9999, ly: -9999, d: "M494.5,-95.6 L491.4,-94.8 L488.7,-94.5 L485.7,-94.7 L483.3,-93.3 L481.1,-91.1 L478.9,-89.6 L477.6,-88.3 L476.9,-86.9 L469.3,-82.9 L468.2,-81.2 L467.3,-79.0 L467.0,-75.9 L466.4,-73.2 L465.1,-71.8 L461.0,-70.5 L459.2,-68.5 L456.8,-66.3 L454.1,-64.3 L449.1,-62.0 L443.7,-61.3 L436.7,-62.0 L432.6,-62.9 L430.7,-61.9 L427.9,-58.9 L425.0,-53.7 L423.8,-49.7 L422.9,-50.8 L421.2,-55.0 L419.3,-55.5 L416.7,-55.9 L414.7,-56.5 L410.5,-58.9 L408.4,-59.7 L405.9,-59.9 L403.5,-58.4 L401.7,-56.8 L396.2,-56.8 L390.1,-57.6 L381.3,-63.1 L379.1,-63.1 L376.6,-62.9 L372.8,-64.2 L365.4,-67.8 L362.0,-68.6 L359.8,-68.1 L357.8,-67.3 L356.3,-67.2 L355.5,-68.4 L352.8,-69.8 L350.0,-70.0 L348.3,-61.2 L347.3,-58.4 L343.5,-58.5 L342.2,-57.2 L339.2,-53.4 L338.6,-49.7 L333.5,-50.5 L331.0,-51.1 L328.8,-50.6 L326.4,-48.6 L319.8,-48.7 L314.5,-49.9 L312.2,-54.4 L309.8,-56.2 L306.7,-57.8 L303.9,-60.7 L300.7,-63.7 L295.6,-67.9 L291.5,-67.7 L290.1,-68.8 L289.4,-70.3 L287.7,-73.0 L285.8,-74.8 L283.5,-75.5 L280.2,-77.9 L275.9,-83.0 L271.8,-86.6 L267.9,-86.5 L265.5,-88.4 L263.0,-90.8 L261.1,-93.2 L258.2,-98.9 L256.1,-102.1 L254.5,-104.2 L252.7,-105.8 L252.0,-107.2 L254.3,-110.2 L255.1,-111.7 L256.0,-112.9 L256.6,-115.0 L254.5,-118.0 L251.8,-120.2 L247.7,-122.4 L245.1,-125.2 L244.2,-127.7 L243.9,-129.1 L242.1,-131.0 L240.7,-133.8 L240.7,-135.5 L242.4,-135.9 L243.9,-134.8 L246.0,-132.6 L247.8,-129.4 L248.8,-130.6 L250.8,-134.0 L254.4,-137.9 L258.0,-140.1 L261.2,-140.3 L263.9,-140.9 L266.1,-142.0 L270.0,-141.5 L272.8,-140.8 L274.8,-143.3 L275.6,-145.0 L281.8,-146.0 L283.9,-149.3 L286.5,-149.8 L287.8,-151.1 L290.1,-151.0 L292.7,-151.4 L294.8,-155.2 L301.4,-156.4 L308.8,-158.6 L312.5,-160.6 L316.2,-161.7 L320.2,-163.7 L326.5,-165.5 L323.9,-168.3 L322.9,-169.5 L322.2,-170.7 L323.3,-172.1 L324.6,-172.5 L326.4,-172.0 L331.7,-171.1 L333.2,-170.3 L333.7,-168.4 L335.0,-166.5 L335.7,-163.4 L337.4,-162.2 L339.8,-161.3 L341.5,-161.5 L342.6,-162.7 L346.3,-163.7 L349.6,-164.9 L349.9,-167.0 L349.7,-170.8 L355.0,-170.3 L360.0,-168.6 L360.7,-164.8 L362.0,-162.9 L363.6,-161.2 L365.1,-160.4 L367.7,-160.3 L374.5,-158.0 L377.8,-157.5 L381.1,-156.0 L383.9,-154.4 L386.0,-154.0 L386.9,-152.3 L388.2,-151.1 L390.4,-152.0 L398.5,-153.3 L401.5,-151.6 L403.4,-149.8 L402.7,-147.6 L401.3,-145.5 L398.5,-144.6 L397.0,-143.2 L395.8,-141.6 L396.6,-140.1 L398.9,-139.0 L400.5,-138.8 L406.3,-132.8 L410.4,-126.4 L412.0,-125.4 L413.5,-125.2 L415.2,-126.1 L417.2,-128.2 L419.6,-129.7 L421.6,-130.5 L425.2,-132.2 L422.3,-137.7 L420.6,-141.2 L424.8,-141.2 L431.3,-139.3 L441.2,-133.1 L443.0,-133.1 L446.4,-133.6 L450.2,-134.6 L452.0,-135.8 L453.2,-131.9 L452.3,-130.0 L447.7,-128.2 L449.2,-126.1 L451.2,-125.4 L453.7,-123.1 L455.4,-120.6 L456.8,-119.4 L458.5,-118.9 L462.6,-120.2 L463.8,-121.3 L465.1,-121.9 L466.5,-120.7 L470.9,-118.5 L473.2,-116.8 L474.7,-116.0 L476.3,-116.8 L482.6,-115.4 L484.4,-114.2 L484.9,-112.3 L485.6,-108.1 L493.6,-100.8 L494.4,-97.1 L494.5,-95.6 Z" },
  { name: "Kosovo", lx: 569.5, ly: 252.5, d: "M551.5,240.9 L556.1,239.4 L555.8,236.0 L556.4,234.6 L562.0,230.5 L562.9,228.7 L563.3,227.2 L562.5,225.7 L561.4,223.3 L564.9,220.8 L567.2,219.2 L568.6,219.1 L569.5,220.3 L570.3,223.5 L572.0,224.6 L574.9,226.4 L578.3,227.6 L580.9,230.1 L584.5,234.4 L585.1,236.6 L588.3,238.5 L591.3,240.7 L590.8,244.8 L601.1,248.3 L603.4,248.3 L604.5,249.8 L603.7,252.6 L599.4,261.3 L599.1,263.1 L596.1,265.0 L596.5,268.5 L597.3,270.1 L590.8,271.5 L588.6,273.2 L587.3,276.0 L586.9,277.5 L583.9,276.1 L581.5,273.8 L578.4,274.0 L567.8,279.0 L566.7,281.7 L566.5,287.4 L565.8,289.0 L564.7,290.0 L560.3,289.3 L560.4,286.8 L560.2,281.9 L558.2,274.0 L556.8,271.3 L553.9,268.8 L551.6,267.0 L547.6,265.5 L545.5,261.2 L542.4,256.2 L540.9,255.0 L541.9,250.8 L541.0,248.1 L539.6,245.7 L540.5,244.3 L543.4,244.3 L545.7,244.6 L546.6,242.4 L551.5,240.9 Z" },
  { name: "Libia", lx: -9999, ly: -9999, d: "M143.9,875.4 L148.4,872.7 L154.8,869.7 L158.1,867.4 L159.5,865.5 L164.3,857.7 L166.8,853.4 L170.2,847.5 L171.7,843.4 L171.7,839.5 L171.2,834.9 L168.5,823.9 L166.3,813.2 L168.0,809.1 L169.4,807.1 L172.4,802.1 L173.5,801.1 L179.9,799.5 L182.5,796.1 L184.4,792.0 L184.9,789.8 L187.7,787.4 L191.1,785.1 L193.1,782.1 L199.9,777.5 L206.0,773.3 L213.1,768.8 L218.7,765.4 L219.8,762.4 L219.8,759.8 L216.7,753.8 L216.7,746.8 L216.9,741.0 L217.2,737.6 L218.6,728.0 L224.4,729.9 L230.3,731.1 L247.8,743.0 L253.4,744.5 L265.7,745.9 L280.2,741.0 L285.6,740.1 L295.1,744.7 L299.3,746.0 L306.4,746.3 L318.5,750.5 L321.5,751.9 L328.6,758.5 L331.9,760.5 L356.9,766.5 L360.3,770.5 L363.8,778.2 L363.9,787.7 L365.8,794.6 L368.9,803.5 L372.7,809.8 L376.8,815.1 L381.6,818.4 L392.5,823.2 L404.9,825.1 L417.3,825.8 L438.7,832.5 L456.8,840.2 L461.3,844.0 L470.4,847.8 L488.4,866.0 L498.5,872.3 L505.5,873.5 L511.8,872.4 L523.1,866.1 L527.7,862.3 L539.0,846.6 L542.7,838.4 L544.2,832.6 L543.8,826.7 L542.4,821.4 L539.2,815.9 L537.0,808.6 L535.7,795.4 L537.5,786.3 L539.7,780.8 L543.1,775.2 L552.4,764.5 L561.9,757.0 L578.5,747.1 L588.1,747.0 L592.1,746.0 L600.1,739.0 L603.3,738.7 L607.7,740.4 L620.8,740.0 L626.6,741.9 L633.5,746.2 L642.2,748.9 L648.3,751.6 L654.9,755.0 L656.3,763.6 L655.6,766.2 L655.4,769.5 L662.2,775.4 L681.5,778.2 L685.3,779.8 L690.6,784.3 L694.0,785.7 L707.2,786.4 L714.8,785.4 L722.2,787.0 L724.9,788.5 L727.7,792.1 L731.1,800.7 L732.4,803.6 L731.0,805.0 L728.9,808.0 L727.6,810.7 L724.1,815.0 L721.2,819.7 L721.5,826.5 L722.1,833.5 L724.1,840.3 L725.8,847.8 L725.3,852.8 L723.8,858.8 L722.1,863.9 L716.4,874.3 L715.6,876.8 L715.9,880.3 L719.3,892.7 L719.6,896.6 L721.7,908.6 L723.6,918.3 L725.7,926.0 L726.0,928.1 L726.0,939.4 L726.0,950.7 L726.0,962.1 L726.0,973.4 L726.0,984.7 L726.0,996.0 L726.0,1007.3 L726.0,1018.6 L726.0,1029.9 L726.0,1041.2 L726.0,1052.5 L726.0,1063.8 L726.0,1075.1 L726.0,1086.5 L726.0,1097.8 L726.0,1109.1 L726.0,1120.4 L726.0,1131.7 L726.0,1143.0 L726.0,1154.3 L726.0,1165.6 L726.0,1176.9 L726.0,1188.2 L726.0,1199.5 L726.0,1210.9 L726.0,1222.2 L726.0,1233.5 L726.0,1244.8 L726.0,1256.1 L726.0,1267.4 L726.0,1278.7 L726.0,1290.0 L726.0,1315.1 L726.0,1340.2 L726.0,1365.3 L726.0,1390.4 L716.2,1390.8 L706.9,1390.7 L697.6,1390.7 L688.3,1390.7 L688.3,1397.0 L688.3,1403.3 L688.3,1409.6 L688.3,1415.9 L670.3,1404.0 L652.3,1392.1 L634.2,1380.1 L616.2,1368.2 L598.2,1356.3 L580.1,1344.4 L562.1,1332.5 L544.1,1320.6 L526.0,1308.7 L508.0,1296.7 L489.9,1284.8 L471.9,1272.9 L453.9,1261.0 L435.8,1249.1 L417.8,1237.2 L399.8,1225.3 L387.3,1217.0 L373.9,1225.1 L363.3,1231.4 L349.5,1239.6 L333.5,1250.4 L321.3,1258.7 L307.4,1244.4 L297.5,1233.4 L293.1,1230.4 L274.3,1224.8 L255.7,1219.2 L236.1,1213.4 L232.5,1204.5 L228.5,1194.5 L223.2,1182.1 L219.9,1174.4 L218.8,1173.3 L203.7,1167.2 L187.8,1161.3 L178.5,1164.9 L176.9,1164.6 L174.3,1162.4 L171.6,1159.3 L170.2,1155.0 L166.5,1149.3 L163.1,1136.2 L162.7,1125.7 L162.0,1122.0 L153.8,1107.3 L146.2,1093.9 L141.2,1085.0 L140.3,1081.0 L140.9,1076.0 L142.9,1071.6 L150.2,1066.3 L156.7,1060.6 L157.6,1056.6 L158.0,1045.7 L155.9,1042.2 L154.3,1035.8 L152.7,1027.0 L152.5,1021.3 L155.4,1010.2 L158.9,998.4 L156.7,985.5 L155.1,959.4 L156.1,938.9 L155.3,931.5 L154.7,928.4 L152.4,918.7 L149.7,908.7 L148.5,905.2 L144.9,897.2 L139.1,887.2 L136.0,881.1 L140.2,877.9 L143.9,875.4 Z" },
  { name: "Liechtenstein", lx: -9999, ly: -9999, d: "M146.2,27.9 L143.3,27.6 L142.4,25.9 L142.6,22.1 L144.2,17.2 L144.8,19.0 L145.3,21.5 L145.9,22.8 L147.0,24.1 L146.8,27.0 L146.2,27.9 Z" },
  { name: "Lussemburgo", lx: -9999, ly: -9999, d: "M15.8,-126.4 L15.6,-122.0 L16.6,-119.0 L19.1,-116.0 L21.1,-113.8 L23.6,-112.1 L28.0,-110.5 L29.8,-110.1 L30.0,-107.9 L29.7,-105.6 L28.2,-104.3 L26.7,-102.4 L25.7,-100.1 L24.5,-95.7 L24.4,-92.7 L21.9,-94.0 L20.5,-94.8 L18.2,-95.1 L15.9,-94.4 L14.2,-92.8 L11.9,-92.4 L9.9,-92.8 L8.7,-94.0 L4.8,-95.4 L3.5,-97.0 L5.3,-99.0 L6.0,-100.8 L6.9,-102.4 L4.0,-106.8 L3.4,-108.1 L1.1,-110.6 L1.7,-113.1 L1.8,-116.2 L3.4,-118.3 L4.5,-120.9 L6.4,-124.5 L10.5,-128.7 L13.5,-128.1 L15.6,-126.5 L15.8,-126.4 Z" },
  { name: "Macedonia del Nord", lx: 600.2, ly: 301.4, d: "M597.3,270.1 L599.4,270.4 L604.0,269.1 L606.8,267.3 L608.3,267.1 L610.2,266.4 L612.9,266.5 L615.8,267.3 L619.3,266.2 L622.8,264.6 L624.2,265.0 L625.7,266.4 L632.5,274.3 L635.7,277.3 L639.5,279.6 L643.8,281.3 L645.3,282.9 L648.0,290.9 L649.3,293.9 L651.1,294.8 L651.7,296.9 L649.6,302.5 L648.8,315.0 L646.1,316.0 L643.3,316.2 L642.2,317.2 L641.1,324.0 L636.5,325.9 L632.4,327.0 L628.9,326.7 L622.7,325.1 L620.7,325.0 L619.0,325.9 L613.5,326.4 L611.1,327.5 L605.5,335.5 L599.8,338.2 L597.8,339.6 L593.4,337.8 L591.4,337.6 L588.3,339.7 L581.7,339.9 L579.9,340.2 L574.8,340.5 L573.6,337.8 L571.3,337.1 L566.4,337.7 L565.2,336.6 L563.2,329.9 L561.6,328.8 L559.9,326.5 L556.9,319.2 L556.8,316.0 L557.0,313.2 L555.4,306.7 L556.4,305.1 L557.9,304.0 L557.9,301.4 L557.5,297.4 L559.3,289.5 L564.7,290.0 L565.8,289.0 L566.5,287.4 L566.7,281.7 L567.8,279.0 L578.4,274.0 L581.5,273.8 L583.9,276.1 L585.8,277.6 L587.3,276.0 L588.6,273.2 L590.8,271.5 L597.3,270.1 L597.3,270.1 Z" },
  { name: "Polonia", lx: -9999, ly: -9999, d: "M674.2,-196.7 L676.2,-193.3 L677.0,-190.5 L676.2,-188.4 L676.5,-186.3 L678.3,-184.0 L683.9,-177.0 L686.8,-170.3 L688.6,-167.6 L692.7,-164.2 L693.1,-162.8 L691.4,-161.6 L689.0,-161.0 L689.4,-158.6 L690.8,-156.7 L692.7,-151.4 L692.5,-147.0 L691.1,-145.9 L689.3,-143.3 L688.1,-140.9 L678.2,-139.3 L675.9,-136.8 L670.5,-131.9 L666.8,-129.0 L661.4,-124.0 L652.8,-115.2 L649.6,-111.5 L647.3,-108.5 L640.4,-100.5 L638.2,-97.1 L638.7,-94.3 L640.9,-87.7 L641.4,-84.8 L641.0,-82.1 L640.2,-79.6 L642.4,-76.8 L645.7,-74.0 L645.4,-71.9 L644.3,-71.0 L640.2,-71.9 L635.6,-73.8 L634.1,-73.6 L631.6,-74.0 L621.4,-77.6 L614.5,-80.5 L613.9,-82.3 L612.6,-85.0 L609.7,-87.2 L603.0,-89.2 L600.2,-90.7 L589.3,-91.5 L584.6,-91.6 L581.3,-90.9 L579.1,-91.0 L576.2,-87.0 L574.2,-85.9 L571.2,-85.8 L568.6,-86.5 L565.9,-88.6 L561.7,-89.7 L558.6,-89.1 L556.4,-89.6 L554.4,-89.7 L552.2,-89.3 L549.9,-88.3 L547.4,-86.9 L544.7,-85.9 L542.5,-83.6 L540.7,-79.1 L535.3,-81.1 L533.6,-80.2 L531.0,-79.6 L529.3,-80.2 L529.7,-81.8 L530.5,-83.5 L530.5,-86.0 L530.0,-88.7 L528.3,-89.5 L525.9,-89.9 L524.4,-91.3 L523.2,-92.4 L521.0,-95.3 L518.9,-99.0 L517.5,-100.0 L515.4,-98.3 L512.2,-96.4 L510.3,-95.7 L506.5,-90.1 L499.7,-89.9 L499.2,-92.5 L498.5,-95.0 L494.5,-95.6 L494.4,-97.1 L493.6,-100.8 L485.6,-108.1 L484.6,-111.1 L484.4,-114.2 L482.6,-115.4 L476.3,-116.8 L474.7,-116.0 L473.2,-116.8 L470.9,-118.5 L466.9,-119.9 L465.1,-121.9 L463.8,-121.3 L462.6,-120.2 L458.5,-118.9 L456.8,-119.4 L455.4,-120.6 L453.7,-123.1 L451.2,-125.4 L449.2,-126.1 L448.0,-127.3 L452.3,-130.0 L453.2,-131.9 L452.7,-135.3 L450.2,-134.6 L446.4,-133.6 L443.0,-133.1 L441.2,-133.1 L431.3,-139.3 L424.8,-141.2 L421.0,-141.8 L422.3,-137.7 L425.3,-133.4 L421.6,-130.5 L419.6,-129.7 L417.2,-128.2 L415.2,-126.1 L413.5,-125.2 L412.0,-125.4 L410.4,-126.4 L406.3,-132.8 L401.1,-137.7 L398.9,-139.0 L396.6,-140.1 L395.8,-141.6 L397.0,-143.2 L398.5,-144.6 L401.3,-145.5 L402.7,-147.6 L403.7,-149.2 L401.5,-151.6 L398.5,-153.3 L390.4,-152.0 L388.2,-151.1 L386.9,-152.3 L386.0,-154.0 L383.9,-154.4 L381.1,-156.0 L377.8,-157.5 L374.5,-158.0 L367.7,-160.3 L365.1,-160.4 L363.6,-161.2 L362.0,-162.9 L360.7,-164.8 L360.0,-168.6 L355.0,-170.3 L350.0,-171.4 L349.9,-167.0 L349.6,-164.9 L346.3,-163.7 L343.1,-163.5 L347.1,-171.1 L348.9,-175.4 L350.9,-183.4 L348.5,-189.6 L347.8,-192.6 L346.7,-194.0 L339.9,-197.0 L340.4,-202.2 L339.9,-204.0 L338.3,-205.8 L336.1,-209.5 L335.3,-212.6 L338.0,-216.2 L338.7,-218.9 L339.9,-222.6 L340.8,-224.6 L339.1,-226.6 L338.7,-228.6 L339.2,-231.5 L338.2,-233.6 L335.8,-235.0 L334.2,-236.8 L333.5,-239.1 L334.1,-242.7 L335.9,-247.6 L332.0,-253.5 L322.2,-260.4 L317.4,-265.2 L317.8,-268.0 L319.9,-270.5 L323.6,-272.7 L326.5,-276.7 L328.1,-281.4 L328.2,-285.6 L323.9,-299.4 L323.1,-302.8 L322.6,-307.0 L331.0,-305.2 L334.6,-303.6 L334.1,-305.4 L333.4,-307.0 L333.9,-309.3 L333.6,-312.8 L325.8,-314.6 L320.7,-315.2 L320.1,-317.7 L320.6,-319.2 L322.0,-318.3 L327.1,-317.9 L339.6,-322.6 L361.1,-328.8 L384.1,-334.5 L389.5,-335.1 L394.9,-336.4 L396.9,-338.5 L398.9,-339.9 L402.0,-343.7 L409.0,-349.6 L421.2,-351.8 L425.8,-354.6 L435.4,-358.5 L457.3,-362.9 L466.4,-363.8 L475.4,-363.9 L483.3,-360.5 L491.8,-356.2 L493.3,-353.6 L488.7,-355.2 L482.1,-359.1 L479.6,-359.2 L485.3,-347.6 L488.4,-343.4 L494.7,-340.3 L500.0,-339.3 L516.2,-341.2 L521.9,-343.6 L523.6,-344.9 L525.1,-344.2 L535.6,-343.6 L546.3,-342.9 L563.5,-342.2 L581.4,-341.5 L600.0,-340.7 L620.1,-339.9 L641.3,-339.4 L644.8,-341.7 L647.4,-341.4 L650.6,-340.2 L652.0,-339.3 L653.0,-337.0 L654.7,-336.8 L657.9,-335.9 L662.1,-333.8 L665.4,-331.8 L668.5,-329.0 L669.6,-325.7 L669.6,-322.0 L669.4,-319.7 L674.0,-301.5 L681.2,-285.0 L683.8,-277.0 L684.8,-272.8 L685.7,-266.6 L685.9,-262.2 L685.9,-259.8 L685.4,-256.4 L683.2,-254.5 L669.5,-248.8 L666.9,-247.0 L662.9,-242.6 L659.1,-238.0 L658.3,-236.5 L658.9,-233.9 L663.8,-231.5 L668.7,-229.5 L670.3,-228.1 L674.0,-226.2 L675.3,-224.5 L676.0,-223.0 L676.0,-219.6 L674.3,-215.0 L675.0,-211.4 L673.3,-209.0 L672.0,-206.4 L671.8,-201.8 L674.2,-196.7 Z" },
  { name: "Romania", lx: 603.2, ly: 92, d: "M847.7,108.8 L851.6,114.0 L856.7,116.8 L868.3,119.7 L869.5,118.8 L868.5,117.1 L870.7,115.9 L873.4,116.9 L878.4,115.4 L885.7,111.2 L892.5,110.4 L898.7,112.8 L901.9,115.7 L903.9,118.4 L903.3,121.8 L902.9,123.9 L901.2,132.5 L900.1,135.8 L898.3,139.4 L879.1,143.7 L880.4,141.6 L879.9,138.0 L879.1,135.3 L880.9,132.8 L876.6,131.9 L874.7,133.2 L873.2,135.6 L874.5,141.1 L872.5,144.1 L871.6,145.8 L871.5,149.8 L870.3,151.5 L870.1,153.4 L873.1,152.9 L871.7,156.4 L866.0,163.0 L864.0,167.0 L864.5,182.7 L861.9,192.1 L861.7,194.9 L855.6,194.9 L853.8,194.7 L848.0,193.3 L841.6,190.8 L837.8,186.0 L835.3,182.5 L829.8,184.1 L827.3,182.0 L823.2,180.9 L818.0,180.8 L806.6,174.5 L805.3,173.4 L796.3,174.5 L782.8,177.6 L772.5,181.5 L761.9,188.4 L757.6,193.6 L752.6,196.4 L745.4,198.5 L732.7,197.7 L719.5,195.1 L705.3,192.2 L697.6,193.8 L687.2,192.6 L671.6,189.3 L659.9,188.2 L648.4,190.2 L646.5,188.7 L646.0,187.0 L646.5,184.5 L648.1,182.5 L650.9,181.0 L652.4,179.5 L652.5,178.0 L649.4,175.5 L643.0,172.0 L640.3,169.9 L639.5,167.5 L638.2,165.9 L635.7,164.8 L633.8,162.8 L632.4,159.9 L632.7,157.2 L634.6,154.7 L637.1,153.6 L640.2,153.9 L641.4,153.2 L640.9,151.4 L638.0,149.1 L632.5,146.3 L627.0,147.8 L621.4,153.6 L617.3,154.6 L614.8,150.7 L610.4,148.3 L604.0,147.6 L600.1,146.1 L598.6,143.8 L595.8,142.1 L589.7,140.2 L589.6,138.5 L592.8,137.9 L595.7,137.5 L596.2,135.6 L593.9,134.4 L591.6,133.6 L590.4,132.9 L589.4,131.1 L591.0,130.4 L592.5,127.7 L593.8,126.0 L594.6,124.1 L593.7,122.9 L592.4,121.8 L590.5,121.2 L584.7,119.4 L581.7,116.8 L579.9,116.7 L577.0,115.3 L574.0,113.1 L571.3,110.0 L568.4,108.0 L567.6,106.3 L568.1,104.5 L567.3,101.4 L567.8,98.2 L567.7,95.1 L567.1,93.3 L565.9,94.4 L563.1,92.3 L560.4,87.7 L558.5,86.2 L555.0,84.1 L552.0,82.4 L549.8,78.6 L547.6,75.7 L549.1,74.5 L557.6,72.7 L561.6,74.4 L563.4,73.8 L565.1,72.5 L566.1,71.4 L567.1,68.8 L570.0,68.1 L577.6,69.0 L580.7,66.9 L581.9,65.8 L582.6,63.4 L583.4,61.4 L586.1,60.4 L586.1,58.6 L585.6,56.7 L587.2,52.3 L588.2,50.5 L589.7,49.9 L591.6,48.5 L594.9,45.7 L594.1,43.2 L594.8,41.4 L598.1,36.9 L600.7,32.6 L600.7,30.5 L601.0,28.6 L603.3,26.5 L605.7,23.8 L608.9,15.5 L610.0,14.0 L612.1,12.5 L613.6,10.9 L613.8,5.4 L615.2,3.8 L618.0,2.0 L620.8,-0.9 L623.0,-4.3 L624.7,-5.9 L627.0,-6.3 L629.5,-7.6 L632.3,-8.1 L635.0,-7.5 L636.7,-7.8 L639.3,-9.4 L645.9,-15.7 L646.8,-16.9 L648.2,-17.8 L653.5,-19.9 L654.9,-22.0 L656.7,-24.0 L659.1,-23.8 L666.8,-19.1 L675.1,-19.4 L676.6,-19.2 L678.1,-18.7 L689.2,-16.3 L690.9,-16.6 L695.8,-14.8 L699.7,-15.1 L703.4,-16.4 L707.3,-16.9 L710.9,-16.1 L713.6,-13.3 L720.6,-7.5 L722.7,-5.4 L725.9,-5.7 L729.5,-6.8 L733.1,-10.7 L744.2,-15.1 L752.7,-16.2 L760.9,-17.9 L770.5,-19.2 L773.3,-22.8 L774.8,-25.3 L775.9,-29.8 L781.0,-31.1 L785.9,-32.1 L787.7,-32.7 L791.3,-32.8 L794.0,-32.4 L798.3,-30.2 L801.3,-27.4 L802.5,-25.1 L805.1,-22.0 L807.8,-17.5 L810.7,-11.6 L811.4,-8.6 L812.5,-5.4 L814.7,-1.4 L818.9,2.9 L821.5,6.8 L825.2,13.6 L828.2,16.4 L830.9,19.3 L832.2,22.3 L834.2,25.0 L838.7,28.6 L842.4,31.9 L845.3,41.3 L847.4,45.6 L848.7,48.9 L848.1,55.6 L848.9,58.4 L847.2,63.7 L844.2,74.2 L843.4,82.5 L844.0,87.0 L844.0,89.9 L844.8,91.8 L845.6,95.6 L845.7,98.9 L844.6,99.9 L843.1,100.7 L843.9,102.9 L845.8,105.6 L847.7,108.8 Z" },
  { name: "Serbia", lx: 568.3, ly: 171.3, d: "M589.7,140.2 L595.8,142.1 L598.6,143.8 L600.1,146.1 L604.0,147.6 L610.4,148.3 L614.8,150.7 L617.3,154.6 L621.4,153.6 L627.0,147.8 L632.5,146.3 L638.0,149.1 L640.9,151.4 L641.4,153.2 L640.2,153.9 L637.1,153.6 L634.6,154.7 L632.7,157.2 L632.4,159.9 L633.8,162.8 L635.7,164.8 L638.2,165.9 L639.5,167.5 L639.7,169.4 L638.9,170.8 L637.4,172.1 L636.5,174.4 L636.3,178.1 L631.5,181.0 L629.6,181.5 L628.8,183.4 L627.5,188.8 L627.7,192.9 L628.4,195.0 L628.7,196.7 L630.2,198.7 L631.6,201.9 L632.6,206.1 L634.7,209.4 L640.0,212.5 L642.7,214.4 L644.7,217.1 L646.2,219.5 L650.6,222.8 L650.2,225.1 L649.3,227.4 L648.2,228.4 L646.0,231.3 L643.9,233.0 L640.4,238.1 L634.8,238.4 L631.4,240.2 L630.3,242.7 L631.3,244.8 L631.2,246.9 L630.2,250.9 L631.6,255.2 L633.5,257.2 L633.5,260.4 L630.6,264.5 L629.7,266.0 L626.7,266.8 L624.2,265.0 L622.8,264.6 L619.3,266.2 L615.8,267.3 L612.9,266.5 L610.2,266.4 L608.3,267.1 L606.8,267.3 L604.0,269.1 L599.4,270.4 L597.3,270.1 L596.5,268.5 L595.7,266.1 L599.1,263.1 L599.4,261.3 L603.7,252.6 L604.5,249.8 L603.4,248.3 L601.1,248.3 L590.8,244.8 L591.3,240.7 L588.3,238.5 L585.1,236.6 L584.5,234.4 L580.9,230.1 L578.3,227.6 L574.9,226.4 L572.0,224.6 L570.3,223.5 L569.5,221.5 L568.6,219.1 L567.2,219.2 L564.9,220.8 L562.0,222.2 L562.5,225.7 L563.3,227.2 L562.9,228.7 L562.0,230.5 L556.4,234.6 L555.8,236.0 L556.8,238.3 L551.5,240.9 L551.3,237.6 L548.6,235.5 L544.8,233.8 L536.4,228.1 L533.1,227.4 L530.3,226.7 L526.1,224.0 L524.0,223.5 L521.6,221.5 L516.5,215.0 L512.1,211.4 L509.1,209.6 L508.2,207.8 L508.1,206.0 L510.4,202.8 L512.2,202.4 L514.4,202.4 L515.9,203.7 L517.8,203.9 L518.9,202.3 L519.5,199.9 L519.2,196.8 L514.6,189.7 L510.5,184.7 L510.9,182.7 L512.3,182.2 L513.8,182.6 L517.8,183.0 L521.5,182.5 L522.8,181.3 L522.8,179.7 L521.4,178.2 L517.0,174.1 L513.6,170.5 L509.6,167.7 L506.6,166.6 L505.7,165.2 L505.3,163.8 L505.6,161.0 L505.8,157.5 L506.5,155.3 L509.2,151.2 L511.8,146.8 L513.4,142.6 L514.3,138.6 L512.6,136.7 L509.8,135.8 L505.8,136.6 L502.4,138.0 L500.7,136.4 L502.3,135.7 L504.1,135.2 L504.6,132.8 L503.2,124.6 L505.7,123.9 L506.0,121.6 L508.6,123.1 L512.3,123.1 L515.5,122.8 L515.9,120.8 L514.1,119.2 L513.3,118.0 L511.1,117.5 L504.4,114.6 L501.0,111.4 L501.1,108.1 L502.1,106.2 L502.9,105.0 L499.1,103.4 L497.8,101.3 L498.9,98.5 L496.9,92.9 L494.8,89.4 L496.8,87.9 L497.1,85.8 L498.1,84.6 L501.4,83.2 L502.6,82.0 L503.3,80.7 L506.4,81.8 L508.7,81.9 L511.3,81.0 L513.3,79.7 L515.6,78.6 L518.1,76.8 L520.8,73.3 L523.9,72.6 L528.1,73.5 L532.6,73.8 L536.0,73.0 L544.6,74.0 L546.4,74.8 L547.6,75.7 L549.8,78.6 L552.0,82.4 L555.0,84.1 L558.5,86.2 L560.4,87.7 L563.1,92.3 L565.2,94.5 L566.6,93.8 L567.7,95.1 L567.8,98.2 L567.3,101.4 L568.1,104.5 L567.6,106.3 L568.4,108.0 L571.3,110.0 L574.0,113.1 L577.0,115.3 L579.9,116.7 L581.7,116.8 L584.7,119.4 L590.5,121.2 L592.4,121.8 L593.7,122.9 L594.6,124.1 L593.8,126.0 L592.5,127.7 L592.0,129.9 L590.1,130.4 L589.6,132.0 L591.6,133.6 L593.9,134.4 L596.2,135.6 L595.7,137.5 L592.8,137.9 L590.6,138.1 L589.7,140.2 Z" },
  { name: "Slovacchia", lx: 516, ly: -30.2, d: "M634.1,-73.6 L633.5,-71.5 L632.0,-69.1 L630.1,-66.6 L628.5,-63.6 L626.3,-57.1 L624.9,-54.1 L619.2,-48.2 L618.8,-40.0 L605.0,-36.6 L603.3,-37.0 L601.5,-38.6 L600.6,-39.8 L598.8,-42.9 L597.3,-44.5 L595.1,-45.8 L593.1,-47.4 L590.5,-47.4 L583.5,-45.3 L578.7,-45.0 L575.4,-45.7 L571.1,-47.0 L562.7,-47.2 L556.9,-46.1 L556.4,-44.5 L551.1,-34.4 L543.3,-30.7 L536.6,-26.9 L534.7,-26.2 L531.3,-27.4 L527.5,-29.6 L524.4,-30.8 L522.1,-30.3 L519.6,-27.7 L518.4,-25.1 L510.8,-23.2 L497.6,-22.1 L493.0,-19.6 L491.4,-16.5 L491.4,-14.2 L492.5,-12.2 L491.1,-9.8 L481.1,-8.3 L468.7,-7.7 L461.2,-7.8 L454.2,-8.0 L449.5,-10.0 L443.6,-13.9 L437.5,-19.1 L436.0,-19.8 L432.1,-20.2 L428.8,-21.6 L428.1,-23.8 L424.5,-29.5 L420.5,-39.0 L420.4,-41.8 L422.0,-44.9 L423.4,-47.3 L423.6,-49.2 L425.0,-53.7 L427.9,-58.9 L430.7,-61.9 L432.6,-62.9 L436.7,-62.0 L443.7,-61.3 L449.1,-62.0 L454.1,-64.3 L456.8,-66.3 L459.2,-68.5 L459.9,-69.9 L465.1,-71.8 L466.4,-73.2 L467.0,-75.9 L467.3,-79.0 L468.2,-81.2 L469.3,-82.9 L476.9,-86.9 L477.6,-88.3 L478.9,-89.6 L481.1,-91.1 L483.3,-93.3 L485.7,-94.7 L488.7,-94.5 L491.4,-94.8 L493.6,-95.6 L498.5,-95.0 L499.2,-92.5 L499.7,-89.9 L506.5,-90.1 L510.3,-95.7 L512.2,-96.4 L515.4,-98.3 L517.5,-100.0 L518.9,-99.0 L521.0,-95.3 L523.2,-92.4 L524.4,-91.3 L525.9,-89.9 L528.3,-89.5 L530.0,-88.7 L530.5,-86.0 L530.5,-83.5 L529.7,-81.8 L529.3,-80.2 L531.0,-79.6 L533.6,-80.2 L535.3,-81.1 L540.7,-79.1 L542.5,-83.6 L544.7,-85.9 L547.4,-86.9 L549.9,-88.3 L552.2,-89.3 L553.7,-89.3 L556.4,-89.6 L558.6,-89.1 L561.7,-89.7 L565.9,-88.6 L568.6,-86.5 L571.2,-85.8 L574.2,-85.9 L576.2,-87.0 L579.1,-91.0 L581.3,-90.9 L584.6,-91.6 L589.3,-91.5 L600.2,-90.7 L603.0,-89.2 L609.7,-87.2 L612.6,-85.0 L613.9,-82.3 L614.5,-80.5 L621.4,-77.6 L631.6,-74.0 L634.1,-73.6 Z" },
  { name: "Ucraina", lx: -9999, ly: -9999, d: "M1224.2,26.2 L1222.9,26.8 L1209.7,26.0 L1207.2,26.2 L1199.0,27.0 L1191.3,35.0 L1186.7,35.0 L1180.3,37.0 L1176.0,39.6 L1170.8,45.2 L1166.8,42.7 L1161.9,42.7 L1157.1,44.3 L1151.4,48.0 L1148.2,48.6 L1141.8,47.6 L1134.4,49.7 L1118.3,61.9 L1112.9,70.9 L1110.9,72.6 L1108.2,74.8 L1105.3,75.9 L1103.8,75.8 L1111.4,69.5 L1113.8,67.1 L1114.2,65.3 L1114.2,62.5 L1111.9,59.0 L1105.6,67.7 L1102.1,69.0 L1097.6,71.6 L1097.3,77.5 L1097.8,81.8 L1099.7,87.3 L1103.3,94.6 L1101.2,94.8 L1095.7,91.7 L1095.5,86.6 L1091.4,82.3 L1085.3,82.3 L1082.5,82.9 L1078.9,78.1 L1074.0,76.1 L1070.4,76.6 L1066.6,75.8 L1058.3,70.7 L1052.8,70.1 L1052.6,73.8 L1050.3,76.3 L1046.7,77.2 L1044.1,78.3 L1037.8,74.8 L1035.5,72.3 L1025.7,74.9 L1020.3,74.5 L1008.2,76.9 L1002.7,74.6 L991.6,68.0 L987.5,66.7 L983.9,67.0 L982.0,64.8 L984.4,63.7 L987.1,63.6 L990.0,62.8 L990.8,61.7 L990.6,59.5 L984.8,57.9 L979.5,57.4 L976.1,55.5 L973.5,53.2 L979.6,53.2 L985.7,54.9 L995.2,55.5 L1003.9,57.2 L1006.0,55.1 L1011.1,51.3 L1012.0,50.2 L1003.6,52.7 L995.1,51.1 L991.9,48.8 L989.3,45.5 L988.2,41.7 L988.9,38.1 L988.0,31.7 L985.2,26.0 L984.2,22.9 L981.2,20.1 L984.1,26.4 L985.2,30.6 L987.0,34.5 L986.6,44.8 L985.5,48.4 L982.0,49.3 L977.4,48.8 L972.7,47.7 L973.8,42.0 L971.3,44.0 L967.8,49.5 L964.7,50.3 L957.8,49.7 L945.0,53.4 L944.1,57.3 L942.1,62.7 L940.3,65.8 L939.7,67.7 L934.2,75.9 L923.2,87.9 L921.9,88.7 L915.2,91.3 L911.3,93.6 L908.2,94.6 L903.1,93.5 L901.0,95.1 L900.0,97.1 L900.0,101.3 L902.6,104.3 L904.7,114.2 L903.9,118.4 L901.9,115.7 L898.7,112.8 L892.5,110.4 L885.7,111.2 L878.4,115.4 L873.4,116.9 L870.7,115.9 L869.1,115.9 L868.7,118.1 L869.4,119.4 L856.7,116.8 L851.6,114.0 L847.7,108.8 L849.7,107.1 L851.4,106.4 L857.4,106.0 L858.6,104.2 L859.0,102.7 L858.9,100.4 L858.2,98.0 L860.9,94.5 L864.8,91.5 L867.1,88.6 L867.5,84.3 L871.7,82.2 L875.4,78.6 L876.3,74.7 L877.6,72.3 L875.2,66.6 L874.7,62.9 L874.6,59.8 L875.8,58.1 L879.2,56.1 L882.8,54.6 L884.3,54.8 L885.0,62.1 L886.9,61.4 L888.8,57.7 L890.1,58.7 L892.1,59.2 L893.6,58.2 L895.8,59.3 L898.2,60.6 L900.5,61.1 L902.3,60.2 L903.9,58.6 L905.6,59.1 L908.9,63.5 L910.4,63.0 L917.8,62.1 L919.0,60.9 L919.9,59.8 L912.1,54.0 L912.5,49.7 L912.8,44.7 L911.9,41.8 L910.4,39.4 L904.4,36.7 L899.8,33.9 L898.9,32.6 L898.7,31.0 L898.5,28.4 L896.7,26.2 L896.6,24.3 L897.7,21.5 L898.0,18.4 L896.6,16.2 L894.5,16.1 L891.8,14.3 L889.9,11.9 L884.9,8.4 L883.3,7.8 L882.4,6.1 L882.0,4.1 L883.0,1.5 L884.3,-2.4 L885.3,-6.0 L885.3,-8.2 L884.7,-13.6 L882.0,-17.8 L878.7,-17.2 L876.3,-16.2 L874.4,-17.1 L872.3,-19.3 L868.8,-25.6 L862.3,-26.8 L859.7,-27.1 L857.1,-24.1 L855.6,-27.0 L854.3,-27.7 L852.5,-26.8 L852.8,-30.3 L850.6,-31.6 L845.7,-31.5 L843.0,-32.5 L842.7,-34.5 L841.1,-35.7 L838.3,-36.4 L835.6,-38.0 L832.9,-40.5 L828.9,-42.2 L823.6,-43.0 L819.3,-41.9 L817.2,-40.5 L814.7,-41.4 L810.6,-38.3 L802.4,-38.1 L798.3,-38.3 L796.3,-39.1 L788.5,-34.4 L787.7,-32.7 L785.9,-32.1 L781.0,-31.1 L775.9,-29.8 L774.8,-25.3 L773.3,-22.8 L770.5,-19.2 L760.9,-17.9 L752.7,-16.2 L744.2,-15.1 L733.1,-10.7 L729.5,-6.8 L725.9,-5.7 L722.7,-5.4 L720.6,-7.5 L713.6,-13.3 L710.9,-16.1 L707.3,-16.9 L703.4,-16.4 L699.7,-15.1 L695.8,-14.8 L691.3,-16.8 L689.2,-16.3 L678.1,-18.7 L676.6,-19.2 L675.1,-19.4 L666.8,-19.1 L659.1,-23.8 L656.7,-24.0 L654.9,-22.0 L653.5,-19.9 L648.2,-17.8 L646.8,-16.9 L645.7,-19.4 L646.1,-21.1 L645.3,-22.6 L643.2,-24.4 L640.2,-25.0 L635.7,-26.3 L633.4,-29.9 L629.7,-31.8 L627.0,-32.5 L625.7,-34.0 L624.9,-36.0 L624.0,-37.6 L623.3,-40.1 L618.8,-40.0 L619.2,-48.2 L624.9,-54.1 L626.3,-57.1 L628.5,-63.6 L630.1,-66.6 L632.0,-69.1 L633.5,-71.5 L634.1,-73.6 L635.6,-73.8 L640.2,-71.9 L644.3,-71.0 L645.4,-71.9 L645.7,-74.0 L642.4,-76.8 L640.4,-78.5 L641.0,-82.1 L641.4,-84.8 L640.9,-87.7 L638.7,-94.3 L638.2,-97.1 L640.4,-100.5 L647.3,-108.5 L649.6,-111.5 L652.8,-115.2 L661.4,-124.0 L666.8,-129.0 L670.5,-131.9 L675.9,-136.8 L678.2,-139.3 L688.1,-140.9 L689.3,-143.3 L691.1,-145.9 L692.5,-147.0 L692.7,-151.4 L690.8,-156.7 L689.4,-158.6 L688.3,-159.8 L690.1,-161.4 L693.1,-162.8 L692.7,-164.2 L688.6,-167.6 L686.8,-170.3 L683.9,-177.0 L678.3,-184.0 L676.5,-186.3 L676.2,-188.4 L677.0,-190.5 L676.2,-193.3 L674.2,-196.7 L674.4,-201.4 L675.8,-202.3 L678.1,-202.9 L681.2,-202.7 L684.0,-202.1 L687.2,-200.1 L693.9,-204.1 L699.6,-209.7 L701.3,-212.9 L702.7,-214.3 L707.7,-215.1 L712.1,-215.4 L714.9,-215.4 L721.7,-215.9 L725.8,-216.5 L729.2,-217.5 L736.8,-217.9 L748.6,-217.2 L756.3,-217.2 L761.6,-216.7 L774.4,-213.7 L779.2,-213.2 L781.5,-211.6 L785.7,-211.0 L793.5,-209.5 L800.3,-208.6 L804.8,-209.0 L807.4,-208.5 L812.2,-201.5 L815.1,-200.6 L819.1,-201.2 L824.7,-200.9 L828.0,-199.5 L827.5,-195.3 L829.9,-194.9 L831.7,-197.3 L833.2,-199.7 L840.1,-198.8 L842.7,-199.1 L845.1,-200.9 L846.6,-201.3 L850.7,-199.9 L855.7,-199.0 L859.7,-199.0 L862.2,-198.0 L864.1,-193.6 L865.7,-192.7 L867.2,-192.5 L869.5,-196.3 L871.7,-197.8 L874.6,-199.0 L876.5,-199.4 L877.8,-200.8 L879.6,-202.1 L881.2,-202.2 L883.9,-199.9 L886.0,-195.7 L888.6,-191.4 L890.4,-189.9 L895.0,-191.2 L898.2,-192.5 L903.9,-192.8 L911.5,-193.7 L917.4,-194.9 L921.0,-194.7 L923.2,-193.4 L926.6,-190.8 L927.5,-187.0 L931.9,-184.5 L935.5,-184.0 L936.7,-186.7 L938.8,-188.5 L938.0,-191.1 L937.7,-194.4 L936.1,-197.4 L935.0,-200.7 L937.0,-205.3 L939.1,-209.4 L940.1,-211.6 L943.4,-215.7 L946.8,-218.6 L951.9,-223.3 L955.6,-224.9 L959.0,-224.2 L960.8,-223.5 L965.7,-226.3 L974.2,-226.5 L981.4,-226.1 L985.6,-224.6 L989.3,-223.4 L991.8,-223.3 L994.9,-223.6 L998.4,-225.2 L1000.9,-226.7 L1003.9,-234.7 L1005.0,-235.9 L1006.7,-236.5 L1009.4,-236.5 L1014.6,-235.1 L1020.6,-233.7 L1024.1,-233.9 L1033.5,-238.2 L1038.7,-238.8 L1044.9,-237.8 L1051.0,-237.8 L1055.6,-238.4 L1058.8,-236.9 L1062.6,-233.7 L1066.1,-228.9 L1069.8,-220.0 L1080.5,-209.9 L1080.7,-208.0 L1079.9,-206.7 L1074.6,-205.5 L1070.1,-204.8 L1069.9,-203.1 L1071.1,-201.3 L1073.1,-198.5 L1073.4,-195.0 L1073.3,-191.8 L1074.2,-188.9 L1075.9,-187.8 L1076.1,-186.3 L1074.2,-184.6 L1074.4,-182.9 L1084.1,-182.6 L1088.8,-180.9 L1092.4,-179.3 L1094.2,-179.2 L1098.3,-180.2 L1102.9,-180.8 L1105.6,-180.9 L1106.7,-179.7 L1107.6,-176.7 L1109.2,-173.7 L1110.7,-172.9 L1113.4,-173.0 L1115.0,-172.9 L1115.8,-171.7 L1114.9,-170.0 L1115.1,-168.1 L1116.2,-165.8 L1117.6,-160.5 L1118.9,-158.9 L1119.8,-156.9 L1119.8,-154.6 L1118.7,-152.6 L1118.0,-151.1 L1118.7,-147.5 L1121.6,-143.4 L1123.8,-142.4 L1125.5,-138.9 L1128.6,-137.7 L1133.2,-140.7 L1136.7,-142.3 L1141.2,-141.4 L1145.2,-140.9 L1148.0,-138.8 L1150.0,-136.0 L1152.4,-134.4 L1154.8,-135.2 L1159.7,-134.4 L1161.9,-132.1 L1164.2,-130.8 L1167.1,-132.7 L1169.4,-135.0 L1178.1,-137.4 L1183.5,-138.0 L1185.0,-138.5 L1188.1,-140.2 L1191.4,-141.3 L1194.4,-141.0 L1197.4,-137.4 L1200.4,-135.0 L1201.3,-131.1 L1205.0,-125.8 L1214.3,-118.5 L1217.9,-116.3 L1220.4,-116.7 L1221.7,-117.2 L1222.8,-121.6 L1224.0,-122.9 L1225.9,-122.9 L1233.1,-118.5 L1236.9,-118.0 L1240.5,-117.9 L1245.4,-114.5 L1250.7,-111.5 L1254.9,-111.1 L1258.1,-112.3 L1260.4,-113.0 L1261.8,-111.9 L1263.1,-109.3 L1265.2,-107.3 L1267.7,-106.7 L1271.2,-106.6 L1277.4,-102.7 L1283.2,-98.7 L1286.8,-98.5 L1289.9,-99.7 L1292.6,-100.0 L1294.5,-99.0 L1295.0,-97.3 L1293.6,-95.0 L1293.6,-91.7 L1296.2,-88.5 L1296.3,-85.4 L1295.6,-82.6 L1294.1,-80.0 L1290.6,-76.5 L1287.3,-73.2 L1282.4,-71.8 L1279.7,-70.3 L1280.4,-67.9 L1282.2,-65.6 L1286.3,-63.8 L1291.1,-62.4 L1291.6,-61.0 L1287.8,-59.5 L1283.7,-60.2 L1282.3,-59.0 L1280.3,-56.8 L1279.1,-52.9 L1278.1,-49.3 L1282.6,-48.4 L1285.3,-46.9 L1286.1,-44.0 L1287.0,-40.7 L1287.3,-37.7 L1285.8,-36.3 L1285.7,-34.8 L1288.4,-33.8 L1289.9,-33.1 L1290.0,-31.5 L1287.1,-28.0 L1284.5,-21.3 L1283.0,-17.8 L1283.1,-13.9 L1281.5,-11.7 L1278.6,-11.6 L1268.5,-11.2 L1259.8,-11.4 L1256.0,-11.9 L1250.1,-12.3 L1247.1,-11.4 L1243.2,-5.2 L1240.3,-2.7 L1235.4,-0.5 L1230.0,0.1 L1227.0,2.6 L1225.9,6.6 L1225.8,10.2 L1225.3,12.0 L1224.2,13.5 L1224.0,15.9 L1226.7,16.9 L1226.2,18.9 L1224.5,20.1 L1223.7,22.0 L1223.9,24.0 L1224.2,26.2 Z" },
];

const ITALY_MARITIME_BORDERS_SVG = [
  "M69.8,194.5 L81.0,214.6 L122.5,224.7 L154.5,237.3 L156.4,277.6 L148.8,315.4 L131.1,316.9 L103.6,315.4 L67.9,322.9",
  "M177.1,463.9 L205.3,501.7 L220.4,526.9 L227.9,562.1 L267.4,594.8 L320.1,568.7 L354.0,570.7 L391.7,579.7",
  "M295.7,101.3 L282.5,113.9 L288.1,149.2 L322.0,194.5 L374.7,239.8 L435.0,292.7 L487.7,335.5 L500.9,370.7 L502.8,411.0 L493.3,463.9"
];

function buildIndGovernorSvgDefs(prefix = 'indHatch') {
  return `
    <pattern id="${prefix}Left" patternUnits="userSpaceOnUse" width="8" height="8" patternTransform="rotate(45)">
      <rect width="8" height="8" fill="#dc2626" fill-opacity="0.34" />
      <line x1="0" y1="0" x2="0" y2="8" stroke="#f87171" stroke-width="3.0" stroke-opacity="0.82" />
    </pattern>
    <pattern id="${prefix}Center" patternUnits="userSpaceOnUse" width="8" height="8" patternTransform="rotate(45)">
      <rect width="8" height="8" fill="#d97706" fill-opacity="0.36" />
      <line x1="0" y1="0" x2="0" y2="8" stroke="#fbbf24" stroke-width="3.0" stroke-opacity="0.86" />
    </pattern>
    <pattern id="${prefix}Right" patternUnits="userSpaceOnUse" width="8" height="8" patternTransform="rotate(45)">
      <rect width="8" height="8" fill="#2563eb" fill-opacity="0.34" />
      <line x1="0" y1="0" x2="0" y2="8" stroke="#60a5fa" stroke-width="3.0" stroke-opacity="0.82" />
    </pattern>
  `;
}

export function renderMapTab() {
      const svg = document.getElementById('itMapSvg');
      if (!svg) return;

      if (!game.governors || Object.keys(game.governors).length === 0) {
        game.governors = JSON.parse(JSON.stringify(INITIAL_GOVERNORS));
      }

      const regions = (game.geoRegions && game.geoRegions.length === 20) ? game.geoRegions : FALLBACK_REGIONS;
      const p = getP();
      const isSuperPartesPres = Boolean(game.president.isPlayer && game.stateForm !== 'presidenziale');
      const isInd = (game.partyRole === 'independent' || game.playerPartyId === 'ind' || p?.id === 'ind' || game.partyRole === 'president_rep' || isSuperPartesPres);
      const myGov = getPlayerGovernorship();

      // Calcola gli equilibri nella Conferenza Stato-Regioni dinamicamente per coalizioni attive (1.9.5)
      const mapCoalCounts = new Map();
      let autRegs = 0;
      Object.values(game.governors).forEach(g => {
        const cid = String(g?.coalId || 'none').toLowerCase();
        if (cid && cid !== 'none' && game.coalitions?.[cid]) {
          mapCoalCounts.set(cid, (mapCoalCounts.get(cid) || 0) + 1);
        } else {
          autRegs++;
        }
      });

      const mapStatusEl = document.getElementById('mapStatus');
      if (mapStatusEl) {
        const sortedMapCoals = [...mapCoalCounts.entries()].sort((a, b) => b[1] - a[1]);
        const top2 = sortedMapCoals.slice(0, 2);
        const otherRegs = autRegs + sortedMapCoals.slice(2).reduce((s, [, cnt]) => s + cnt, 0);
        const parts = top2.map(([cid, cnt]) => {
          const lead = getCoalLeaderParty(cid);
          const col = lead?.color ? readablePartyColor(lead.color) : (cid === 'cdx' ? '#60a5fa' : '#f87171');
          const rawCoalName = getCoalName(cid);
          const lbl = rawCoalName === 'Centrodestra'
            ? 'CDX'
            : (rawCoalName === 'Centrosinistra' ? 'CSX' : rawCoalName);
          return `<strong style="color:${col};">${lbl} ${cnt}</strong>`;
        });
        parts.push(`<strong style="color:#fde047;">Aut./Altri ${otherRegs}</strong>`);
        mapStatusEl.innerHTML = `🏛️ Conferenza Stato-Regioni: ${parts.join(' • ')}`;
      }

      const curYear = game.date.getFullYear();
      const curMonth = game.date.getMonth() + 1;

      const buildRegFlags = (r) => {
        const gov = game.governors[r.id] || INITIAL_GOVERNORS[r.id];
        const monthsUntilVote = ((gov?.nextElectionYear || 2028) - curYear) * 12 + ((gov?.nextElectionMonth || 10) - curMonth);
        const isAtVote = !game.isDictatorship && monthsUntilVote <= 2;
        const isInCrisis = !game.isDictatorship && (gov?.approval ?? 55) <= 35;
        return { gov, isAtVote, isInCrisis, monthsUntilVote };
      };

      const existingGroups = typeof svg.querySelectorAll === 'function' ? svg.querySelectorAll('g[data-reg-id]') : [];
      if (existingGroups.length === regions.length && svg.querySelector?.('#italyNationalBorderLayer')) {
        const regVisualParts = [];
        const regComputed = regions.map(r => {
          const rp = game.regionPolls[r.id] || {};
          let topP = game.parties[0];
          let topVal = -1;
          for (let i = 0; i < game.parties.length; i++) {
            const v = rp[game.parties[i].id] || 0;
            if (v > topVal) { topVal = v; topP = game.parties[i]; }
          }
          const { gov, isAtVote, isInCrisis } = buildRegFlags(r);
          const govMeta = getGovernorVisualMeta(gov, 'main');
          const sel = game.selectedMapRegion === r.id && activeOverlayTab === 'tMap';
          const isMyGovReg = (myGov && myGov.regId === r.id);
          regVisualParts.push(`${r.id}:${govMeta.fill}:${govMeta.shortBadge}:${sel?1:0}:${isAtVote?1:0}:${isInCrisis?1:0}:${isMyGovReg?1:0}:${topP?.id||''}:${(topVal||0).toFixed(1)}`);
          return { r, rp, topP, gov, isAtVote, isInCrisis, govMeta, sel, isMyGovReg };
        });
        const mapSig = `${curYear}-${curMonth}|${regVisualParts.join('|')}`;
        if (mapSig === svg._lastMapVisualSig) {
          _mapSkipCountDebug++;
        } else {
          svg._lastMapVisualSig = mapSig;
          regComputed.forEach(({ r, rp, topP, gov, isAtVote, isInCrisis, govMeta, sel, isMyGovReg }, idx) => {
            const gEl = existingGroups[idx];
            const govColor = govMeta.fill;
            const govShort = govMeta.shortBadge;
            const pathEl = gEl.querySelector?.('path');
            if (pathEl) {
              pathEl.setAttribute('fill', govColor);
              pathEl.setAttribute('class', `reg-shape ${sel ? 'sel-reg' : ''} ${isAtVote ? 'reg-at-vote' : (isInCrisis ? 'reg-in-crisis' : '')}`);
              const titleEl = pathEl.querySelector?.('title');
              if (titleEl) titleEl.textContent = `${r.id}: Presidente ${gov?.name || 'N/D'} (${govMeta.fullLabel}) • 1° Sondaggi: ${topP.name} (${(rp[topP.id]||0).toFixed(1)}%)`;
            }
            const circEl = gEl.querySelector?.('circle');
            if (circEl) {
              circEl.setAttribute('r', isMyGovReg ? '10' : '8.5');
              circEl.setAttribute('stroke', isAtVote ? '#fde047' : (isInCrisis ? '#ef4444' : (isMyGovReg ? '#fde047' : (govMeta.isIndependent ? govMeta.readableColor : 'rgba(255,255,255,0.45)'))));
              circEl.setAttribute('stroke-width', isMyGovReg || isAtVote || isInCrisis || govMeta.isIndependent ? '1.8' : '0.7');
              circEl.setAttribute('class', isAtVote ? 'reg-vote-ring' : '');
            }
            const txtEl = gEl.querySelector?.('text');
            if (txtEl) {
              txtEl.setAttribute('fill', isMyGovReg || isAtVote ? '#fde047' : '#fff');
              txtEl.textContent = govShort;
            }
          });
        }
      } else {
        const neighborsHtml = NEIGHBOR_COUNTRIES_SVG.map(c => `
          <path d="${c.d}" class="neighbor-country" />
          ${(c.lx > -140 && c.lx < 660 && c.ly > -55 && c.ly < 645) ? `<text x="${c.lx}" y="${c.ly}" class="neighbor-label">${c.name}</text>` : ''}
        `).join('');
        const maritimeHtml = ITALY_MARITIME_BORDERS_SVG.map(d => `<path d="${d}" class="italy-maritime-border" />`).join('');
        const nationalOutlineHtml = regions.map(r => `<path d="${r.path}" class="italy-national-border" />`).join('');
        const italyHtml = regions.map(r => {
          const rp = game.regionPolls[r.id] || {};
          let topP = game.parties[0];
          let topVal = -1;
          for (let i = 0; i < game.parties.length; i++) {
            const v = rp[game.parties[i].id] || 0;
            if (v > topVal) { topVal = v; topP = game.parties[i]; }
          }
          const { gov, isAtVote, isInCrisis } = buildRegFlags(r);
          const govMeta = getGovernorVisualMeta(gov, 'main');
          const govColor = govMeta.fill;
          const govShort = govMeta.shortBadge;
          const sel = game.selectedMapRegion === r.id && activeOverlayTab === 'tMap';
          const isMyGovReg = (myGov && myGov.regId === r.id);
          const safeAttr = r.id.replace(/"/g, '&quot;');
          const safeArg = r.id.replace(/'/g, "\\'");
          const ringStroke = isAtVote ? '#fde047' : (isInCrisis ? '#ef4444' : (isMyGovReg ? '#fde047' : (govMeta.isIndependent ? govMeta.readableColor : 'rgba(255,255,255,0.45)')));
          const ringW = isMyGovReg || isAtVote || isInCrisis || govMeta.isIndependent ? '1.8' : '0.7';
          return `
            <g data-reg-id="${safeAttr}" onclick="onMapRegionClick('${safeArg}')">
              <path d="${r.path}" fill="${govColor}" class="reg-shape ${sel ? 'sel-reg' : ''} ${isAtVote ? 'reg-at-vote' : (isInCrisis ? 'reg-in-crisis' : '')}"></path>
              <circle cx="${r.cx}" cy="${r.cy-3}" r="${isMyGovReg ? '10' : '8.5'}" class="${isAtVote ? 'reg-vote-ring' : ''}" fill="rgba(5,8,17,0.88)" stroke="${ringStroke}" stroke-width="${ringW}" style="pointer-events:none;"/>
              <text x="${r.cx}" y="${r.cy}" text-anchor="middle" fill="${isMyGovReg || isAtVote ? '#fde047' : '#fff'}" font-size="7" font-weight="800" style="pointer-events:none;">${govShort}</text>
            </g>
          `;
        }).join('');
        svg.innerHTML = `
          <defs>
            <radialGradient id="medSeaGrad" cx="50%" cy="48%" r="65%">
              <stop offset="0%" stop-color="#0b1d38" />
              <stop offset="58%" stop-color="#061124" />
              <stop offset="100%" stop-color="#030812" />
            </radialGradient>
            ${buildIndGovernorSvgDefs('indHatch')}
          </defs>
          <rect x="-1200" y="-600" width="3000" height="2200" fill="url(#medSeaGrad)" style="pointer-events:none;" />
          <g id="neighborCountriesLayer">${neighborsHtml}</g>
          <g id="italyMaritimeBorderLayer">${maritimeHtml}</g>
          <g id="italyNationalBorderLayer">${nationalOutlineHtml}</g>
          <g id="italyRegionsLayer">${italyHtml}</g>
        `;
      }

      if (!svg._hoverBound && typeof svg.addEventListener === 'function') {
        svg._hoverBound = true;
        const showTooltip = (ev) => {
          const tip = document.getElementById('mapHoverTooltip');
          const stage = document.getElementById('mapStage');
          const g = ev.target && ev.target.closest ? ev.target.closest('g[data-reg-id]') : null;
          if (!tip || !stage || !g) {
            if (tip) tip.classList.remove('visible');
            return;
          }
          const regId = g.getAttribute('data-reg-id');
          const gov = game.governors?.[regId] || INITIAL_GOVERNORS[regId];
          const govMeta = getGovernorVisualMeta(gov, 'main');
          const govParty = govMeta.partyObj;
          const govColor = govMeta.solidColor;
          const govShort = govMeta.shortBadge;
          const rp = game.regionPolls?.[regId] || {};
          const top3 = [...game.parties].sort((a, b) => (rp[b.id] || 0) - (rp[a.id] || 0)).slice(0, 3);
          const cy = game.date.getFullYear(), cm = game.date.getMonth() + 1;
          const mLeft = ((gov?.nextElectionYear || 2028) - cy) * 12 + ((gov?.nextElectionMonth || 10) - cm);
          const atVote = !game.isDictatorship && mLeft <= 2;
          const inCrisis = !game.isDictatorship && (gov?.approval ?? 55) <= 35;
          const monthsShort = ['', 'Gen', 'Feb', 'Mar', 'Apr', 'Mag', 'Giu', 'Lug', 'Ago', 'Set', 'Ott', 'Nov', 'Dic'];
          const vStr = `${monthsShort[gov?.nextElectionMonth || 10] || 'Ott'} ${gov?.nextElectionYear || 2028}`;
          tip.style.borderTopColor = govMeta.isIndependent ? govMeta.readableColor : readablePartyColor(govColor);
          tip.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:5px;">
              <strong style="font-family:'Cinzel',serif; font-size:13px; color:#fff;">${regId}</strong>
              ${atVote ? `<span style="background:rgba(253,224,71,0.18); color:#fde047; border:1px solid #fde047; font-size:9px; font-weight:800; padding:1px 6px; border-radius:99px;">🗳️ ALLE URNE</span>` : (inCrisis ? `<span style="background:rgba(239,68,68,0.22); color:#fca5a5; border:1px solid #ef4444; font-size:9px; font-weight:800; padding:1px 6px; border-radius:99px;">⚠️ IN CRISI</span>` : `<span style="font-size:10px; color:var(--muted);">Voto: ${vStr}</span>`)}
            </div>
            <div style="display:flex; align-items:center; gap:8px; padding-bottom:6px; margin-bottom:6px; border-bottom:1px solid rgba(255,255,255,0.10);">
              <span class="mini-svg" style="width:22px; height:22px;">${govParty ? getPartySVG(govParty.id, govParty.short, govParty.color) : getRepublicSealSVG(govMeta.readableColor, 22)}</span>
              <div style="min-width:0; flex:1; font-size:11px; line-height:1.3;">
                <div style="color:#fff; font-weight:800; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${gov?.name || 'N/D'}</div>
                <div style="color:${govMeta.isIndependent ? govMeta.readableColor : readablePartyColor(govColor)}; font-weight:700;">${govMeta.fullLabel} • Grad. ${gov?.approval ?? 55}%</div>
              </div>
            </div>
            <div style="font-size:9.5px; text-transform:uppercase; color:#94a3b8; font-weight:800; letter-spacing:0.04em; margin-bottom:4px;">Sondaggi Regionali (Top 3)</div>
            ${top3.map(pt => {
              const pct = (rp[pt.id] || 0);
              return `<div style="margin-bottom:4px;">
                <div style="display:flex; justify-content:space-between; font-size:11px;">
                  <span style="color:${readablePartyColor(pt.color)}; font-weight:800;">${pt.short}</span>
                  <strong style="font-family:'JetBrains Mono',monospace; color:#f8fafc;">${pct.toFixed(1)}%</strong>
                </div>
                <div class="p-bar" style="height:4px;"><div class="p-fill" style="width:${Math.min(100, pct * 2.2).toFixed(1)}%; background:${pt.color};"></div></div>
              </div>`;
            }).join('')}
          `;
          const rect = stage.getBoundingClientRect();
          let x = ev.clientX - rect.left + 18;
          let y = ev.clientY - rect.top - 12;
          const tw = 276, th = 195;
          if (x + tw > stage.clientWidth - 8) x = Math.max(8, ev.clientX - rect.left - tw - 16);
          if (y + th > stage.clientHeight - 8) y = Math.max(8, stage.clientHeight - th - 10);
          if (y < 8) y = 8;
          tip.style.left = `${Math.round(x)}px`;
          tip.style.top = `${Math.round(y)}px`;
          tip.classList.add('visible');
        };
        svg.addEventListener('mouseover', showTooltip);
        svg.addEventListener('mousemove', showTooltip);
        svg.addEventListener('mouseleave', () => {
          const tip = document.getElementById('mapHoverTooltip');
          if (tip) tip.classList.remove('visible');
        });
      }

      if (activeOverlayTab === 'tMap') {
        renderRegionsZoomTab();
      }
    }

let _regZoomSelected = null;

function computeSvgPathBounds(d) {
      const nums = String(d || '').match(/-?\d+(?:\.\d+)?/g);
      if (!nums || nums.length < 2) return { minX: 40, minY: 10, maxX: 520, maxY: 600 };
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      for (let i = 0; i + 1 < nums.length; i += 2) {
        const x = Number(nums[i]);
        const y = Number(nums[i + 1]);
        if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
      if (!Number.isFinite(minX)) return { minX: 40, minY: 10, maxX: 520, maxY: 600 };
      return { minX, minY, maxX, maxY };
    }

function computeRegionZoomMetrics(reg) {
      const vbX = 35, vbY = 5, vbW = 495, vbH = 605;
      if (!reg) return { transform: 'translate(0px, 0px) scale(1)', scale: 1 };
      const b = computeSvgPathBounds(reg.path);
      const rw = Math.max(18, b.maxX - b.minX);
      const rh = Math.max(18, b.maxY - b.minY);
      const scale = Math.max(1.75, Math.min(4.2, Math.min((vbW * 0.72) / rw, (vbH * 0.72) / rh)));
      const rcx = (b.minX + b.maxX) / 2;
      const rcy = (b.minY + b.maxY) / 2;
      const targetCx = vbX + vbW / 2;
      const targetCy = vbY + vbH / 2;
      const tx = targetCx - rcx * scale;
      const ty = targetCy - rcy * scale;
      return {
        transform: `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) scale(${scale.toFixed(3)})`,
        scale
      };
    }

function getRegionZoomSigla(gm) {
      if (!gm) return 'N/D';
      if (gm.isIndependent) {
        if (gm.areaKey === 'left' || gm.areaKey === 'sinistra') return 'IND-SX';
        if (gm.areaKey === 'right' || gm.areaKey === 'destra') return 'IND-DX';
        if (gm.areaKey === 'center' || gm.areaKey === 'centro') return 'IND-C';
        return 'N/D';
      }
      return gm.partyObj?.short || gm.shortBadge || 'N/D';
    }

function getRegionZoomFill(gm) {
      if (!gm) return '#64748b';
      if (gm.isIndependent) {
        if (gm.areaKey === 'left' || gm.areaKey === 'sinistra') return 'url(#regZoomHatchLeft)';
        if (gm.areaKey === 'right' || gm.areaKey === 'destra') return 'url(#regZoomHatchRight)';
        if (gm.areaKey === 'center' || gm.areaKey === 'centro') return 'url(#regZoomHatchCenter)';
        return '#64748b';
      }
      // Garanzia contrasto: nessun colore troppo vicino allo sfondo scuro
      const c = String(gm.solidColor || gm.fill || '#64748b');
      if (/^#(0[0-9a-f]|1[0-9a-f]){3}$/i.test(c)) return '#475569';
      return c;
    }

function isRegionAtVoteNow(gov) {
      if (!gov || game.isDictatorship) return false;
      const curYear = game.date.getFullYear();
      const curMonth = game.date.getMonth() + 1;
      const nextY = gov.nextElectionYear || 2028;
      const nextM = gov.nextElectionMonth || 10;
      const monthsUntilVote = ((nextY - curYear) * 12) + (nextM - curMonth);
      return monthsUntilVote <= 2;
    }

function applyRegZoomVars(svgEl, scale) {
      if (!svgEl) return;
      const s = Math.max(1, Number(scale) || 1);
      svgEl.style.setProperty('--reg-stroke-w', `${(0.9 / s).toFixed(3)}px`);
      svgEl.style.setProperty('--reg-stroke-sel-w', `${(1.35 / s).toFixed(3)}px`);
      svgEl.style.setProperty('--reg-stroke-hover-w', `${(1.25 / s).toFixed(3)}px`);
      svgEl.style.setProperty('--reg-nat-w', `${(2.6 / s).toFixed(3)}px`);
      svgEl.style.setProperty('--reg-vote-w', `${(1.5 / s).toFixed(3)}px`);
      svgEl.style.setProperty('--reg-vote-dash', `${(5 / s).toFixed(2)} ${(3.2 / s).toFixed(2)}`);
      svgEl.style.setProperty('--reg-badge-scale', `${(1 / Math.pow(s, 0.80)).toFixed(4)}`);
    }

export function selectRegZoom(regId) {
      _regZoomSelected = regId || null;
      if (regId) game.selectedMapRegion = regId;
      const root = document.getElementById('regZoomRoot');
      if (!root) return;
      const stage = root.querySelector('.reg-v111-stage');
      const svgEl = document.getElementById('regOnlySvg');
      const vp = document.getElementById('regZoomViewport');
      const detail = document.getElementById('regDetailPane');
      if (!stage || !vp || !detail) {
        renderRegionsZoomTab._lastSig = '';
        renderRegionsZoomTab();
        return;
      }
      const regions = (game.geoRegions && game.geoRegions.length === 20) ? game.geoRegions : FALLBACK_REGIONS;
      const selReg = _regZoomSelected ? regions.find(r => r.id === _regZoomSelected) : null;
      const metrics = computeRegionZoomMetrics(selReg);
      stage.classList.toggle('is-zoomed', Boolean(selReg));
      vp.style.transform = metrics.transform;
      applyRegZoomVars(svgEl, metrics.scale);

      const dimGroup = document.getElementById('regZoomDimGroup');
      const selGroup = document.getElementById('regZoomSelGroup');
      if (dimGroup && selGroup) {
        root.querySelectorAll('.reg-v111-node').forEach(node => {
          const isMe = Boolean(selReg && node.dataset.reg === selReg.id);
          const shape = node.querySelector('.reg-v111-shape');
          const voteRing = node.querySelector('.reg-v111-vote-outline');
          const badge = node.querySelector('.reg-v111-badge');
          if (shape) {
            shape.classList.toggle('is-selected', isMe);
            shape.classList.toggle('is-dimmed', Boolean(selReg && !isMe));
          }
          if (voteRing) {
            voteRing.classList.toggle('is-selected', isMe);
          }
          if (badge) {
            badge.classList.toggle('is-dimmed', Boolean(selReg && !isMe));
          }
          if (isMe && node.parentNode !== selGroup) selGroup.appendChild(node);
          else if (!isMe && node.parentNode !== dimGroup) dimGroup.appendChild(node);
        });
      }
      if (selReg) {
        detail.innerHTML = buildRegionDetailPanelHtml(selReg);
      } else {
        detail.innerHTML = '';
      }
    }

function buildRegionDetailPanelHtml(reg) {
      const p = getP();
      const partyById = new Map((game.parties || []).map(pt => [pt.id, pt]));
      const isSuperPartesPres = Boolean(game.president.isPlayer && game.stateForm !== 'presidenziale');
      const isInd = (game.partyRole === 'independent' || game.playerPartyId === 'ind' || p?.id === 'ind' || game.partyRole === 'president_rep' || isSuperPartesPres);
      const safeReg = reg.id.replace(/'/g, "\\'");
      const rp = game.regionPolls[reg.id] || {};
      const myOrg = (typeof game.regOrg[reg.id] === 'object' ? game.regOrg[reg.id]?.[game.playerPartyId] : game.regOrg[reg.id]) || 50;
      const sorted = [...game.parties].filter(pt => (rp[pt.id] || 0) > 0.05).sort((a, b) => (rp[b.id] || 0) - (rp[a.id] || 0));
      const regCd = Math.max(0, (game.regCooldowns[reg.id] || 0) - game.turn);
      const gov = game.governors[reg.id] || INITIAL_GOVERNORS[reg.id] || { name: 'Presidente Regionale', partyId: 'fdi', coalId: 'cdx', approval: 55, sinceYear: 2023, nextElectionYear: 2028, nextElectionMonth: 10 };
      const govMeta = getGovernorVisualMeta(gov, 'main');
      const govParty = govMeta.partyObj;
      const isPlayerThisGov = (gov.isPlayer || normPolName(gov.name) === normPolName(game.leader.name));
      const govStyle = resolvePersonVisualStyle(gov.polId || gov.name, partyById);
      const monthNames = ['', 'gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
      const nextVoteStr = `${monthNames[gov.nextElectionMonth || 10] || 'ottobre'} ${gov.nextElectionYear || 2028}`;
      const candBtnLabel = isInd
        ? 'Autocandidati (15 ⚡)'
        : (game.partyRole === 'secretary' ? 'Designa candidato (15 ⚡)' : 'Proponi candidatura / primarie (15 ⚡)');

      return `
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:10px;">
          <button type="button" class="btn" style="font-size:11.5px; padding:5px 10px;" onclick="selectRegZoom(null)">← Italia intera</button>
          <span style="font-size:11px; color:var(--muted);">Prossimo voto: <strong style="color:var(--gold-lt);">${nextVoteStr}</strong></span>
        </div>

        <h3 style="margin:0 0 10px 0; font-size:22px; font-weight:900; color:#f8fafc;">${reg.id}</h3>

        <div style="background:var(--bg-0); border:1px solid ${isPlayerThisGov ? 'var(--gold)' : 'var(--bd)'}; border-radius:10px; padding:10px 12px; margin-bottom:10px;">
          <div style="font-size:10.5px; font-weight:800; text-transform:uppercase; letter-spacing:0.06em; color:var(--muted); margin-bottom:3px;">
            Presidente della Regione ${isPlayerThisGov ? '· <span style="color:#34d399;">TU</span>' : ''}
          </div>
          <div style="font-size:15px; font-weight:900; margin-bottom:3px;">
            <span style="color:${govStyle.color}; cursor:pointer;" onclick="openPoliticianCardModal('${govStyle.polId}')">${govStyle.fullName}</span>
          </div>
          <div style="font-size:12px; color:var(--muted); margin-bottom:8px;">
            ${govMeta.isIndependent
              ? `<strong style="color:${govMeta.readableColor};">${govMeta.fullLabel}</strong>`
              : `<strong style="color:${readablePartyColor(govParty.color)}; cursor:pointer;" onclick="openPartyInspectorModal('${govParty.id}')">${govParty.name}</strong> · ${getCoalName(gov.coalId)}`}
          </div>
          <div style="display:flex; justify-content:space-between; font-size:11.5px; margin-bottom:4px;">
            <span style="color:var(--muted);">Gradimento</span>
            <strong style="color:${(gov.approval || 55) >= 55 ? '#34d399' : ((gov.approval || 55) >= 42 ? '#fde047' : '#f87171')};">${Math.round(gov.approval || 55)}%</strong>
          </div>
          <div class="p-bar" style="height:5px;"><div class="p-fill" style="width:${gov.approval || 55}%; background:${govMeta.solidColor};"></div></div>
        </div>

        ${gov.customCandidate ? `
          <div style="background:rgba(217,119,6,0.12); border:1px solid #f59e0b; border-radius:9px; padding:8px 10px; margin-bottom:10px; font-size:12px;">
            <div style="font-size:10px; font-weight:800; text-transform:uppercase; color:#fbbf24;">Candidato designato (${nextVoteStr})</div>
            <div style="font-weight:900; color:#fff; margin-top:2px;">${polLink(gov.customCandidate.name)}</div>
          </div>
        ` : ''}

        ${!game.isImprisoned && !game.isRetired ? (
          isSuperPartesPres ? `
            <div style="font-size:11.5px; color:var(--muted); margin-bottom:10px;">Il Presidente della Repubblica resta neutrale nelle elezioni regionali.</div>
          ` : `
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px; margin-bottom:8px;">
              <button class="btn" style="font-size:11px; padding:6px 8px;" onclick="regionalGovAction('${safeReg}', 'pact')">${isPlayerThisGov ? 'Piano opere (16 ⚡)' : 'Vertice giunta (16 ⚡)'}</button>
              <button class="btn" style="font-size:11px; padding:6px 8px;" onclick="regionalGovAction('${safeReg}', 'challenge_gov')">${isPlayerThisGov ? 'Rimpasto giunta (18 ⚡)' : 'Attacca giunta (18 ⚡)'}</button>
            </div>
            <button class="btn btn-gold" style="width:100%; font-size:11.5px; padding:6px 10px; margin-bottom:8px;" onclick="regionalGovAction('${safeReg}', 'propose_cand')">${candBtnLabel}</button>
            ${!isInd ? `
              <div style="font-size:11px; color:var(--muted); margin-bottom:5px;">Radicamento ${p.short}: <strong style="color:#34d399;">${myOrg}/100</strong>${regCd > 0 ? ` · Cooldown ${regCd}g` : ''}</div>
              <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px; margin-bottom:10px;">
                <button class="btn btn-m" style="font-size:11px; padding:5px 7px; ${regCd > 0 ? 'opacity:0.55;' : ''}" onclick="investReg('${safeReg}', 'comizio')">Comizio (€ 15k · 22 ⚡)</button>
                <button class="btn btn-w" style="font-size:11px; padding:5px 7px; ${regCd > 0 ? 'opacity:0.55;' : ''}" onclick="investReg('${safeReg}', 'sede')">Sedi prov. (€ 55k · 25 ⚡)</button>
              </div>
            ` : ''}
          `
        ) : ''}

        <div style="font-size:11px; font-weight:800; text-transform:uppercase; letter-spacing:0.06em; color:var(--gold-lt); margin-bottom:6px;">Sondaggi nella regione</div>
        <div style="max-height:200px; overflow-y:auto; font-size:12px; padding-right:4px;">
          ${sorted.map((pt, i) => `
            <div style="display:flex; justify-content:space-between; align-items:center; padding:4px 2px; border-bottom:1px solid var(--bd); cursor:pointer;" onclick="openPartyInspectorModal('${pt.id}')">
              <span style="color:${readablePartyColor(pt.color)}; font-weight:800;">${i + 1}. ${pt.name}</span>
              <strong style="font-family:'JetBrains Mono',monospace;">${(rp[pt.id] || 0).toFixed(1)}%</strong>
            </div>
          `).join('')}
        </div>
      `;
    }

export function renderRegionsZoomTab() {
      const root = document.getElementById('regZoomRoot');
      if (!root) return;
      const regions = (game.geoRegions && game.geoRegions.length === 20) ? game.geoRegions : FALLBACK_REGIONS;
      const selReg = _regZoomSelected ? regions.find(r => r.id === _regZoomSelected) : null;

      // Memoizzazione leggera per evitare ridisegni giornalieri inutili in pseudo-live
      const regSig = [
        _regZoomSelected || '',
        game.playerPartyId,
        game.partyRole,
        game.president?.isPlayer ? 1 : 0,
        game.isImprisoned ? 1 : 0,
        game.isRetired ? 1 : 0,
        game.isDictatorship ? 1 : 0,
        game.date.getFullYear(),
        game.date.getMonth(),
        regions.map(r => {
          const g = game.governors[r.id] || INITIAL_GOVERNORS[r.id];
          return `${r.id}:${g?.partyId || ''}:${g?.indArea || ''}:${g?.name || ''}:${Math.round(g?.approval || 0)}:${g?.customCandidate?.name || ''}:${isRegionAtVoteNow(g) ? 1 : 0}`;
        }).join('|')
      ].join('#');
      if (renderRegionsZoomTab._lastSig === regSig && root.childElementCount > 0) return;
      renderRegionsZoomTab._lastSig = regSig;

      const buildRegNode = (r) => {
        const gov = game.governors[r.id] || INITIAL_GOVERNORS[r.id];
        const gm = getGovernorVisualMeta(gov, 'main');
        const atVote = isRegionAtVoteNow(gov);
        const safeId = r.id.replace(/'/g, "\\'");
        const sigla = getRegionZoomSigla(gm);
        const fillVal = getRegionZoomFill(gm);
        const tip = `${r.id} — ${gov?.name || 'Presidente'} (${sigla})${atVote ? ' · Elezioni imminenti' : ''}`.replace(/"/g, '&quot;');
        const isMe = Boolean(selReg && selReg.id === r.id);
        const isDim = Boolean(selReg && !isMe);
        const shapeCls = `reg-v111-shape${isMe ? ' is-selected' : (isDim ? ' is-dimmed' : '')}`;
        const badgeCls = `reg-v111-badge${isDim ? ' is-dimmed' : ''}${atVote ? ' is-at-vote' : ''}`;
        const b = (!Number.isFinite(r.cx) || !Number.isFinite(r.cy)) ? computeSvgPathBounds(r.path) : null;
        const lx = Number.isFinite(r.cx) ? r.cx : ((b.minX + b.maxX) / 2);
        const ly = Number.isFinite(r.cy) ? r.cy : ((b.minY + b.maxY) / 2);
        const pw = Math.max(20, sigla.length * 5.2 + 7);
        return `
          <g class="reg-v111-node" data-reg="${r.id}">
            <path d="${r.path}" fill="${fillVal}" class="${shapeCls}" data-reg="${r.id}" data-gtip="${tip}" onclick="selectRegZoom('${safeId}')"></path>
            ${atVote ? `<path d="${r.path}" class="reg-v111-vote-outline${isMe ? ' is-selected' : ''}" data-vote-reg="${r.id}"></path>` : ''}
            <g class="${badgeCls}" transform="translate(${lx.toFixed(1)},${ly.toFixed(1)})">
              <g class="reg-v111-badge-inner">
                <rect x="${(-pw / 2).toFixed(1)}" y="-6.2" width="${pw.toFixed(1)}" height="12.4" rx="3.4" class="reg-v111-pill${atVote ? ' is-at-vote' : ''}" />
                <text x="0" y="0" class="reg-v111-label${atVote ? ' is-at-vote' : ''}">${sigla}</text>
              </g>
            </g>
          </g>
        `;
      };

      const nationalOutlineHtml = regions.map(r => `<path d="${r.path}" class="reg-v111-nat-outline" />`).join('');
      const dimNodes = regions.filter(r => !selReg || r.id !== selReg.id).map(buildRegNode).join('');
      const selNode = selReg ? buildRegNode(selReg) : '';
      const metrics = computeRegionZoomMetrics(selReg);
      const s = Math.max(1, Number(metrics.scale) || 1);
      const zoomVarsStyle = `--reg-stroke-w:${(0.9 / s).toFixed(3)}px;--reg-stroke-sel-w:${(1.35 / s).toFixed(3)}px;--reg-stroke-hover-w:${(1.25 / s).toFixed(3)}px;--reg-nat-w:${(2.6 / s).toFixed(3)}px;--reg-vote-w:${(1.5 / s).toFixed(3)}px;--reg-vote-dash:${(5 / s).toFixed(2)} ${(3.2 / s).toFixed(2)};--reg-badge-scale:${(1 / Math.pow(s, 0.80)).toFixed(4)};`;

      root.innerHTML = `
        <div class="reg-v111-header">
          <h2 class="reg-v111-title">Regioni</h2>
        </div>
        <div class="reg-v111-stage ${selReg ? 'is-zoomed' : ''}">
          <div id="regDetailPane" class="reg-v111-detail">${selReg ? buildRegionDetailPanelHtml(selReg) : ''}</div>
          <div class="reg-v111-map-wrap">
            <svg id="regOnlySvg" class="reg-v111-svg" style="${zoomVarsStyle}" viewBox="35 5 495 605" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Mappa delle 20 regioni italiane">
              <defs>
                <radialGradient id="regSeaGrad" cx="50%" cy="48%" r="65%">
                  <stop offset="0%" stop-color="#0b1d38" />
                  <stop offset="58%" stop-color="#061124" />
                  <stop offset="100%" stop-color="#030812" />
                </radialGradient>
                <pattern id="regZoomHatchLeft" patternUnits="userSpaceOnUse" width="6" height="6" patternTransform="rotate(45)">
                  <rect width="6" height="6" fill="#dc2626" fill-opacity="0.72" />
                  <line x1="0" y1="0" x2="0" y2="6" stroke="#fca5a5" stroke-width="2.0" stroke-opacity="0.92" />
                </pattern>
                <pattern id="regZoomHatchCenter" patternUnits="userSpaceOnUse" width="6" height="6" patternTransform="rotate(45)">
                  <rect width="6" height="6" fill="#d97706" fill-opacity="0.78" />
                  <line x1="0" y1="0" x2="0" y2="6" stroke="#fde68a" stroke-width="2.0" stroke-opacity="0.92" />
                </pattern>
                <pattern id="regZoomHatchRight" patternUnits="userSpaceOnUse" width="6" height="6" patternTransform="rotate(45)">
                  <rect width="6" height="6" fill="#2563eb" fill-opacity="0.72" />
                  <line x1="0" y1="0" x2="0" y2="6" stroke="#93c5fd" stroke-width="2.0" stroke-opacity="0.92" />
                </pattern>
              </defs>
              <rect x="35" y="5" width="495" height="605" fill="url(#regSeaGrad)" style="pointer-events:none;" />
              <g id="regZoomViewport" class="reg-v111-viewport" style="transform:${metrics.transform};">
                <g id="regZoomNationalOutline">${nationalOutlineHtml}</g>
                <g id="regZoomDimGroup">${dimNodes}</g>
                <g id="regZoomSelGroup">${selNode}</g>
              </g>
            </svg>
          </div>
        </div>
      `;
    }

    /* PUNTO 10 & 11 (v6.2): RADICAMENTO TERRITORIALE BILANCIATO CON COOLDOWN REGIONALE DI 7 GIORNI E RENDIMENTI DECRESCENTI */

const _HEMICYCLE_COORDS = (() => {
  const coords = [];
  const cx = 260, cy = 235, rows = [30, 35, 40, 44, 48, 52, 50, 51, 50];
  rows.forEach((cnt, r) => {
    const rad = 80 + r * 16.5;
    for (let s = 0; s < cnt; s++) {
      const ang = Math.PI * (1 - s / (cnt - 1));
      coords.push({ x: (cx + rad * Math.cos(ang)).toFixed(1), y: (cy - rad * Math.sin(ang)).toFixed(1), ang });
    }
  });
  coords.sort((a, b) => b.ang - a.ang);
  return coords;
})();

let _cachedHemiSig = '';
let _cachedHemiSvg = '';

export function highlightParlParty(partyId) {
      const box = document.getElementById('cParl');
      if (!box) return;
      const hemiBox = box.querySelector('.parl-v11-hemi-box');
      if (!hemiBox) return;
      if (!partyId) {
        hemiBox.classList.remove('has-hl');
        box.querySelectorAll('.is-hl').forEach(el => el.classList.remove('is-hl'));
        return;
      }
      hemiBox.classList.add('has-hl');
      box.querySelectorAll('.parl-seat').forEach(el => {
        el.classList.toggle('is-hl', el.dataset.pid === partyId);
      });
      box.querySelectorAll('.parl-party-card').forEach(el => {
        el.classList.toggle('is-hl', el.dataset.pid === partyId);
      });
    }

export function buildRepublicPresidentAlboEntries() {
      const inGameRaw = (Array.isArray(game.presidentHistory) ? game.presidentHistory : [])
        .filter(pr => pr && !pr.isSupplente && !/supplen/i.test(String(pr.alignment || '')));
      const curName = cleanPolDisplayName(game.president?.name || 'Sergio Mattarella');
      const isSupplenteNow = isActingPresidentSupplente(game.president);
      const isInitialMattarella = !isSupplenteNow && /mattarella/i.test(curName) && inGameRaw.length === 0;
      const entries = [];

      for (let i = inGameRaw.length - 1; i >= 0; i--) {
        const pr = inGameRaw[i];
        if (!pr) continue;
        const isCurrent = !pr.endDateStr;
        const pMeta = getPresidentIdeologyMeta(pr.name || '');
        entries.push({
          surname: pr.surname || extractItalianSurname(pr.name || 'Presidente'),
          alignment: pMeta?.fullLabel || pr.alignment || 'Indipendente di Centro',
          term: Number(pr.term) || 1,
          start: formatLongItalianDateStr(pr.startDateStr || ''),
          end: isCurrent ? null : formatLongItalianDateStr(pr.endDateStr || ''),
          isCurrent
        });
      }

      if (!isInitialMattarella && !isSupplenteNow && inGameRaw.length === 0) {
        const curMeta = getPresidentIdeologyMeta(curName);
        entries.push({
          surname: extractItalianSurname(curName),
          alignment: curMeta?.fullLabel || 'Indipendente di Centro',
          term: Number(game.president?.termsServed) || 1,
          start: formatLongItalianDateStr(fmtDate(game.date)),
          end: null,
          isCurrent: true
        });
      }

      const histRev = [...REPUBLIC_HISTORICAL_PRESIDENTS].reverse();
      for (const h of histRev) {
        const isMattarella2 = (h.surname === 'Mattarella' && h.term === 2);
        if (isMattarella2) {
          if (isInitialMattarella) {
            entries.push({ ...h, end: null, isCurrent: true });
          } else {
            const firstInGameStart = inGameRaw[0]?.startDateStr
              ? formatLongItalianDateStr(inGameRaw[0].startDateStr)
              : formatLongItalianDateStr(game.mattarellaEndDateStr || game.president?.supplenzaStartDateStr || fmtDate(game.date));
            entries.push({ ...h, end: firstInGameStart, isCurrent: false });
          }
        } else {
          entries.push({ ...h, isCurrent: false });
        }
      }
      return entries;
    }

export function renderQuirinaleTab() {
      const box = document.getElementById('cQuirinale');
      if (!box) return;
      ensurePlayerInPoliticians();
      const partyById = new Map((game.parties || []).map(pt => [pt.id, pt]));
      const curName = cleanPolDisplayName(game.president?.name || 'Sergio Mattarella');
      const isSupplenteNow = isActingPresidentSupplente(game.president);
      const presStyle = resolvePersonVisualStyle(curName, partyById);
      const presMeta = isSupplenteNow ? null : getPresidentIdeologyMeta(curName);
      const curAlignLabel = isSupplenteNow ? 'Supplente ex Art. 86 Cost.' : classifyPersonAlignment5(curName, presMeta?.fullLabel || '');
      const presColor = presMeta?.readableColor || presStyle.color;
      const entries = buildRepublicPresidentAlboEntries();
      const curEntry = entries[0] || { term: /mattarella/i.test(curName) ? 2 : 1 };
      const curTerm = isSupplenteNow ? 0 : (Number(game.president?.termsServed) || Number(curEntry.term) || 1);
      const termSuffix = isSupplenteNow ? ' — Supplente' : (curTerm >= 2 ? ` — ${curTerm}° mandato` : '');
      const termPillHtml = (!isSupplenteNow && curTerm >= 3)
        ? ` <span style="display:inline-block; vertical-align:middle; margin-left:6px; padding:2px 8px; border-radius:999px; font-size:11px; font-weight:800; background:rgba(245,158,11,0.18); border:1px solid rgba(251,191,36,0.65); color:#fde68a;">${curTerm}° mandato</span>`
        : '';
      const isPresidential = (game.stateForm === 'presidenziale');
      const canAct = (!game.isImprisoned && !game.isRetired);
      const govS = (game.parties || []).filter(pt => pt.inGov).reduce((s, pt) => s + (pt.seats || 0), 0);
      const canQuirinaleCampaign = (canAct && !game.president.isPlayer && !game.isDictatorship && game.leader.age >= 50 && ((game.president.endDate - game.date) / 86400000) <= 120);

      const qSig = [
        curName, curAlignLabel, curTerm, isSupplenteNow ? 1 : 0,
        Math.round(game.president?.trust || 0),
        game.president?.endDate ? new Date(game.president.endDate).getTime() : 0,
        game.president?.isPlayer ? 1 : 0,
        game.stateForm, game.isDictatorship ? 1 : 0,
        game.isImprisoned ? 1 : 0, game.isRetired ? 1 : 0,
        canQuirinaleCampaign ? 1 : 0,
        game.govStability <= 38 ? 1 : 0,
        govS >= 201 ? 1 : 0,
        entries.length
      ].join('#');
      if (renderQuirinaleTab._lastSig === qSig && box.childElementCount > 0) return;
      renderQuirinaleTab._lastSig = qSig;

      let actionsHtml = '';
      if (game.isDictatorship) {
        actionsHtml = `
          <div class="box" style="border-color:rgba(239,68,68,0.45); margin-bottom:12px;">
            <p style="margin:0 0 8px 0; font-size:12.5px;">Le funzioni del Quirinale sono sospese dal regime (<strong>${game.dictatorshipName || 'Pieni poteri'}</strong>).</p>
            <button class="btn btn-r" onclick="showTab('tCoal')">Tribunale Speciale →</button>
          </div>
        `;
      } else if (game.isImprisoned) {
        actionsHtml = `
          <div class="box" style="margin-bottom:12px;">
            <button class="btn btn-w" style="width:100%;" onclick="prisonAction('pardon')">Chiedi Grazia Presidenziale a ${curName} (40 ⚡)</button>
          </div>
        `;
      } else if (canAct && game.president.isPlayer) {
        actionsHtml = `
          <div class="box" style="border-color:rgba(212,175,55,0.4); margin-bottom:12px;">
            <div style="display:grid; grid-template-columns:repeat(2, minmax(0, 1fr)); gap:8px;">
              <button class="btn btn-m" onclick="quirinalePlayerAction('moral_suasion')">${isPresidential ? 'Messaggio alla Nazione (15 ⚡)' : 'Monito del Colle (15 ⚡)'}</button>
              <button class="btn" onclick="quirinalePlayerAction('remand')">${isPresidential ? 'Veto sospensivo su legge (20 ⚡)' : 'Rinvia legge alle Camere (20 ⚡)'}</button>
              <button class="btn btn-w" style="${!isPresidential && game.govStability > 38 && govS >= 201 ? 'opacity:0.6;' : ''}" onclick="quirinalePlayerAction('consult')">${isPresidential ? 'Rimodula Gabinetto (25 ⚡)' : 'Verifica di fiducia (25 ⚡ · Stab. ≤ 38%)'}</button>
              ${!isPresidential ? `<button class="btn btn-r" onclick="quirinalePlayerAction('dissolve')">Sciogli le Camere (35 ⚡)</button>` : ''}
            </div>
          </div>
        `;
      } else if (canAct) {
        actionsHtml = `
          <div style="display:flex; justify-content:center; gap:8px; flex-wrap:wrap; margin-bottom:14px;">
            <button class="btn" onclick="quirinaleAudienceAction()">Udienza al Colle (15 ⚡ · +8% Fiducia)</button>
            ${canQuirinaleCampaign ? `<button class="btn btn-m" onclick="quirinaleCampaignAction()">Colloqui verso il Quirinale (18 ⚡)</button>` : ''}
          </div>
        `;
      }

      const alboHtml = entries.map(e => `
        <div class="gov-v11-albo-row ${e.isCurrent ? 'is-current' : ''}">
          <div>
            <strong style="color:${e.isCurrent ? 'var(--gold-lt)' : '#f8fafc'};">${e.surname}</strong>
            <span style="color:var(--muted);"> (${e.alignment})${e.term >= 2 ? ` — ${e.term}° mandato` : ''}</span>
          </div>
          <div style="font-size:11.5px; color:${e.isCurrent ? '#34d399' : 'var(--muted)'}; white-space:nowrap;">
            ${e.start} – ${e.isCurrent ? 'in carica' : (e.end || '—')}
          </div>
        </div>
      `).join('');

      box.innerHTML = `
        <div class="gov-v11-hero">
          <h2 class="gov-v11-title">
            Presidente della Repubblica: <span class="gov-v11-surname" style="color:${presColor};" onclick="openPoliticianCardModal('${presStyle.polId}')">${presStyle.surname}</span><span class="gov-v11-align">(${curAlignLabel})${termSuffix}</span>${termPillHtml}
          </h2>
          <div style="margin-top:8px; font-size:12.5px; color:var(--muted);">
            Scadenza mandato: <strong style="color:#f8fafc;">${fmtDate(game.president.endDate)}</strong> · Fiducia nel Presidente: <strong style="color:#fde68a;">${Math.round(game.president.trust || 0)}%</strong>
          </div>
        </div>

        ${actionsHtml}

        <div class="gov-v11-albo-box">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
            <h4 style="color:#fde68a; margin:0; font-size:13px;">Albo dei Presidenti della Repubblica Italiana</h4>
          </div>
          <div class="gov-v11-albo-list">${alboHtml}</div>
        </div>
      `;
    }

export function renderParlTab() {
      const box = document.getElementById('cParl');
      if (!box) return;
      ensurePlayerInPoliticians();
      const p = getP();
      const activeParties = game.parties.filter(pt => (pt.seats || 0) > 0);
      const ord = [...activeParties].sort((a, b) => getPartyIdeoScore(a) - getPartyIdeoScore(b));
      const bySeatsDesc = [...activeParties].sort((a, b) => (b.seats || 0) - (a.seats || 0));
      const govParties = activeParties.filter(pt => pt.inGov);
      const govPartyIds = new Set(govParties.map(pt => pt.id));
      const govS = govParties.reduce((s, pt) => s + (pt.seats || 0), 0);
      const curStateForm = STATE_FORMS.find(s => s.id === game.stateForm) || STATE_FORMS[0];
      const isPresidential = (game.stateForm === 'presidenziale');
      const isSuperPartesPres = Boolean(game.president.isPlayer && game.stateForm !== 'presidenziale');
      const isPlayerPM = (normPolName(game.currentPM) === normPolName(game.leader.name) && (p.inGov || game.isTechnicalGov)) || (isPresidential && game.president.isPlayer) || game.isDictatorship;
      const canAct = (!game.isImprisoned && !game.isRetired);
      const isOpposition = Boolean(!p.inGov && !isPlayerPM && !game.isDictatorship && !isSuperPartesPres);
      const oppPartiesAll = activeParties.filter(pt => !pt.inGov);
      const oppSignatories = oppPartiesAll.reduce((s, pt) => s + (pt.seats || 0), 0);
      const needSpeakerSelect = (p.inGov && canAct && !isSuperPartesPres && (game.partyRole === 'secretary' || isPlayerPM || game.senateSpeaker?.name === game.leader.name || game.chamberSpeaker?.name === game.leader.name));
      const canSelfProposeSpeaker = (!needSpeakerSelect && canAct && !isSuperPartesPres && p.id !== 'ind' && (p.seats || 0) > 0);
      const canQuirinaleCampaign = (canAct && !game.president.isPlayer && !game.isDictatorship && game.leader.age >= 50 && ((game.president.endDate - game.date) / 86400000) <= 120);

      // Memoizzazione leggera: evita ridisegni DOM a ogni giorno pseudo-live
      const hemiSig = `${game.isDictatorship ? 1 : 0}|${govS}|` + ord.map(pt => `${pt.id}:${pt.seats}:${pt.color}`).join(',');
      const parlSig = [
        hemiSig,
        game.legislature || 19,
        game.stateForm,
        game.playerPartyId,
        game.partyRole,
        game.currentPM,
        game.govStability <= 38 ? 1 : 0,
        game.president?.name || '',
        game.president?.isPlayer ? 1 : 0,
        Math.round(game.president?.trust || 0),
        game.president?.endDate ? new Date(game.president.endDate).getFullYear() : 0,
        game.senateSpeaker?.id || '',
        game.chamberSpeaker?.id || '',
        canAct ? 1 : 0,
        needSpeakerSelect ? 1 : 0,
        canSelfProposeSpeaker ? 1 : 0,
        canQuirinaleCampaign ? 1 : 0,
        game.outlawedParties?.length || 0,
        Math.round(game.revoltRisk || 0),
        bySeatsDesc.map(pt => `${pt.id}:${pt.inGov ? 1 : 0}:${pt.leader}:${pt.coalId || ''}`).join('|')
      ].join('#');
      if (renderParlTab._lastSig === parlSig && box.childElementCount > 0) return;
      renderParlTab._lastSig = parlSig;

      // Emiciclo 400 poltrone SVG con <symbol> riutilizzato 400 volte (memoizzato)
      if (_cachedHemiSig !== hemiSig || !_cachedHemiSvg) {
        const assign = [];
        ord.forEach(pt => {
          for (let i = 0; i < pt.seats; i++) assign.push(pt);
        });
        while (assign.length < 400) assign.push({ id: 'misto', short: 'Misto', color: '#64748b', name: 'Gruppo Misto', seats: 0 });

        const seatsMarkup = _HEMICYCLE_COORDS.map((pt, i) => {
          const partyObj = assign[i] || { id: 'misto', color: '#64748b', name: 'Gruppo Misto', seats: 0 };
          const deg = (90 - (pt.ang * 180 / Math.PI)).toFixed(1);
          const safeName = String(partyObj.name || '').replace(/"/g, '&quot;');
          const clickAttr = partyObj.id && partyObj.id !== 'misto' ? `onclick="openPartyInspectorModal('${partyObj.id}')"` : '';
          return `<use href="#parlChairSym" x="${pt.x}" y="${pt.y}" width="11.5" height="11.5" transform="translate(-5.75,-5.75) rotate(${deg} ${pt.x} ${pt.y})" class="parl-seat" data-pid="${partyObj.id || ''}" style="color:${partyObj.color};" data-gtip="${safeName} (${partyObj.seats || 0} seggi)" onmouseenter="highlightParlParty('${partyObj.id || ''}')" onmouseleave="highlightParlParty('')" ${clickAttr}></use>`;
        }).join('');

        _cachedHemiSvg = `
          <svg class="parl-v11-hemi-svg" viewBox="0 0 520 264" role="img" aria-label="Emiciclo da 400 poltrone">
            <defs>
              <symbol id="parlChairSym" viewBox="-7 -7 14 14">
                <ellipse cx="0" cy="4.3" rx="4.3" ry="1.3" fill="rgba(0,0,0,0.42)"/>
                <rect x="-4.4" y="-5.2" width="8.8" height="4.8" rx="2.0" fill="currentColor" stroke="#050811" stroke-width="0.65"/>
                <rect x="-3.7" y="-0.2" width="7.4" height="3.9" rx="1.3" fill="currentColor" fill-opacity="0.88" stroke="#050811" stroke-width="0.55"/>
                <rect x="-5.0" y="-1.3" width="1.2" height="4.2" rx="0.5" fill="currentColor" stroke="#050811" stroke-width="0.4"/>
                <rect x="3.8" y="-1.3" width="1.2" height="4.2" rx="0.5" fill="currentColor" stroke="#050811" stroke-width="0.4"/>
              </symbol>
            </defs>
            ${seatsMarkup}
            <text x="36" y="256" fill="#fca5a5" font-size="9.5" font-weight="800">SINISTRA</text>
            <text x="484" y="256" text-anchor="end" fill="#93c5fd" font-size="9.5" font-weight="800">DESTRA</text>
            <rect x="165" y="216" width="190" height="24" rx="6" fill="#0f172a" stroke="${game.isDictatorship ? '#ef4444' : '#d4af37'}" stroke-width="1.3"/>
            <text x="260" y="231.5" text-anchor="middle" fill="#fde68a" font-size="10" font-weight="800">${game.isDictatorship ? `REGIME ${govS} / 400` : `MAGGIORANZA ${govS} / 400 · SOGLIA 201`}</text>
          </svg>
        `;
        _cachedHemiSig = hemiSig;
      }

      const partyById = new Map(game.parties.map(pt => [pt.id, pt]));
      const legRoman = toRomanNumeralStrict(game.legislature || 19);
      const presStyle = resolvePersonVisualStyle(game.president?.name || 'Sergio Mattarella', partyById);

      // Pool candidati Presidenze d'aula (solo se needSpeakerSelect)
      let speakerSelectHtml = '';
      if (needSpeakerSelect) {
        const lookupOffice = buildOfficeLookupMap(false);
        const majorityPols = POLITICIANS.filter(x => isPoliticianActive(x) && govPartyIds.has(getEffectivePoliticianPartyId(x)));
        const senateMajorityPols = majorityPols.filter(x => getPoliticianAge(x) >= 40);
        speakerSelectHtml = `
          <div class="parl-act-card">
            <h4>Presidenze d’aula</h4>
            <div style="font-size:11.5px; color:var(--muted); margin-bottom:6px;">Senato: <strong style="color:#f8fafc;">${game.senateSpeaker?.name || 'Ignazio La Russa'}</strong></div>
            <div style="display:flex; gap:6px; margin-bottom:9px;">
              <select id="selCandSenate" style="font-size:11.5px; padding:5px; flex:1;">
                ${senateMajorityPols.map(pol => {
                  const busy = lookupOffice(pol, 'senate');
                  return `<option value="${pol.id}" ${game.senateSpeaker?.id === pol.id ? 'selected' : ''} ${busy ? 'disabled' : ''}>${pol.name} (${(partyById.get(getEffectivePoliticianPartyId(pol))?.short) || 'Magg.'})${busy ? ` [Già: ${busy}]` : ''}</option>`;
                }).join('')}
              </select>
              <button class="btn btn-w" style="font-size:11px; white-space:nowrap;" onclick="renderParlTab._lastSig=''; callSpeakerElectionVote('senate')">${game.isDictatorship ? 'Nomina (15 ⚡)' : 'Voto Aula (25 ⚡)'}</button>
            </div>
            <div style="font-size:11.5px; color:var(--muted); margin-bottom:6px;">Camera: <strong style="color:#f8fafc;">${game.chamberSpeaker?.name || 'Lorenzo Fontana'}</strong></div>
            <div style="display:flex; gap:6px;">
              <select id="selCandChamber" style="font-size:11.5px; padding:5px; flex:1;">
                ${majorityPols.map(pol => {
                  const busy = lookupOffice(pol, 'chamber');
                  return `<option value="${pol.id}" ${game.chamberSpeaker?.id === pol.id ? 'selected' : ''} ${busy ? 'disabled' : ''}>${pol.name} (${(partyById.get(getEffectivePoliticianPartyId(pol))?.short) || 'Magg.'})${busy ? ` [Già: ${busy}]` : ''}</option>`;
                }).join('')}
              </select>
              <button class="btn btn-w" style="font-size:11px; white-space:nowrap;" onclick="renderParlTab._lastSig=''; callSpeakerElectionVote('chamber')">${game.isDictatorship ? 'Nomina (15 ⚡)' : 'Voto Aula (25 ⚡)'}</button>
            </div>
          </div>
        `;
      } else if (canSelfProposeSpeaker) {
        speakerSelectHtml = `
          <div class="parl-act-card">
            <h4>Presidenze d’aula</h4>
            <div style="display:flex; flex-direction:column; gap:6px;">
              <button class="btn" style="font-size:11px;" onclick="proposeSelfForChamberSpeaker('senate','ambition')">Candidatura di garanzia al Senato (18 ⚡)</button>
              ${p.inGov ? `<button class="btn btn-w" style="font-size:11px;" onclick="proposeSelfForChamberSpeaker('senate','bid')">Chiedi voto Aula al Senato (25 ⚡)</button>` : ''}
              <button class="btn" style="font-size:11px;" onclick="proposeSelfForChamberSpeaker('chamber','ambition')">Candidatura di garanzia alla Camera (18 ⚡)</button>
              ${p.inGov ? `<button class="btn btn-w" style="font-size:11px;" onclick="proposeSelfForChamberSpeaker('chamber','bid')">Chiedi voto Aula alla Camera (25 ⚡)</button>` : ''}
            </div>
          </div>
        `;
      }

      // Mozione di sfiducia (SOLO qui, rimossa da Economia/renderGovTab)
      let sfiduciaHtml = '';
      if (isOpposition && canAct) {
        if (isPresidential) {
          sfiduciaHtml = `
            <div class="parl-act-card">
              <h4>Mozione di sfiducia</h4>
              <div style="font-size:11.5px; color:var(--muted);">Nel sistema presidenziale il governo non dipende dalla fiducia parlamentare.</div>
            </div>
          `;
        } else {
          const reqSigs = game.stateForm === 'cancellierato' ? 201 : (game.stateForm === 'assembleare' ? 25 : 40);
          const lbl = game.stateForm === 'cancellierato'
            ? `Sfiducia costruttiva (30 ⚡ · ${oppSignatories}/${reqSigs} seggi)`
            : `Deposita mozione di sfiducia (30 ⚡ · ${oppSignatories}/${reqSigs} firme)`;
          sfiduciaHtml = `
            <div class="parl-act-card" style="border-color:rgba(239,68,68,0.45);">
              <h4 style="color:#fca5a5;">Mozione di sfiducia</h4>
              <button class="btn btn-r" style="width:100%; font-size:11.5px;" onclick="tableSfiducia()">${lbl}</button>
            </div>
          `;
        }
      }

      // Quirinale spostato nella schermata dedicata (tQuirinale); qui solo rimando se non ci sono altre azioni
      const hasAnyParlAction = Boolean(sfiduciaHtml || speakerSelectHtml);
      const parlFallbackHtml = !hasAnyParlAction ? `
        <div class="parl-act-card">
          <h4>Attività parlamentare</h4>
          <div style="font-size:12px; color:var(--muted); margin-bottom:8px;">Nessuna azione parlamentare straordinaria disponibile per il tuo ruolo.</div>
          <button class="btn" style="width:100%; font-size:11.5px;" onclick="showTab('tQuirinale')">Vai al Quirinale →</button>
        </div>
      ` : '';

      const partyCardsHtml = bySeatsDesc.map(pt => {
        const secStyle = resolvePersonVisualStyle(pt.leader, partyById);
        const coalLabel = pt.coalId ? getCoalName(pt.coalId) : 'Nessuna coalizione';
        return `
          <div class="parl-party-card ${pt.inGov ? 'is-gov' : 'is-opp'}" data-pid="${pt.id}" onmouseenter="highlightParlParty('${pt.id}')" onmouseleave="highlightParlParty('')" onclick="openPartyInspectorModal('${pt.id}')">
            <div style="min-width:0;">
              <div class="parl-party-name" style="color:${readablePartyColor(pt.color)};">${pt.name}</div>
              <div class="parl-party-sub">
                Segretario: <strong style="color:${secStyle.color}; cursor:pointer;" onclick="event.stopPropagation(); openPoliticianCardModal('${secStyle.polId}')">${secStyle.surname}</strong> · ${coalLabel}
              </div>
            </div>
            <div class="parl-party-seats-badge">
              ${pt.seats}
              <span>seggi</span>
            </div>
          </div>
        `;
      }).join('');

      box.innerHTML = `
        <div class="parl-v11-header">
          <h2 class="parl-v11-title">${game.isDictatorship ? `Assemblea Nazionale del Regime (${legRoman} Legislatura)` : `${legRoman} Legislatura`}</h2>
        </div>

        <div class="parl-v11-hemi-box">
          ${_cachedHemiSvg}
        </div>

        <div class="parl-v11-split">
          <div class="parl-v11-parties">
            ${partyCardsHtml}
          </div>
          <aside class="parl-v11-activity" aria-label="Attività parlamentare">
            ${sfiduciaHtml}
            ${speakerSelectHtml}
            ${parlFallbackHtml}
          </aside>
        </div>
      `;
    }


export function hexToRgbTuple(hex) {
      let c = (hex || '#d4af37').replace('#', '').trim();
      if (c.length === 3) c = c.split('').map(x => x + x).join('');
      const num = parseInt(c, 16);
      if (isNaN(num)) return '212, 175, 55';
      return `${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}`;
    }

export function applyDynamicPartyTheme(customHex) {
      const setupView = document.getElementById('setupView');
      const isSetupVisible = Boolean(setupView && setupView.style.display !== 'none');
      const rootStyle = (document.documentElement && document.documentElement.style) ? document.documentElement.style : null;

      let col = '#2563eb';
      let isInd = false;
      let isRegime = false;

      if (isSetupVisible) {
        if (charMode === 'preset') {
          const selEl = document.getElementById('selRealPolitician');
          const pol = resolveSetupPoliticianById(selEl?.value);
          const prof = pol ? classifyInitialPoliticianSetupProfile(pol) : null;
          if (!prof || prof.isPresidentRep || prof.isTechOrInd) {
            isInd = true;
            col = '#e2e8f0';
          } else {
            const selP = INITIAL_PARTIES.find(x => x.id === (pol?.partyId || selectedStartPartyId)) || INITIAL_PARTIES[0];
            col = customHex || selP?.color || '#2563eb';
          }
        } else {
          const role = document.getElementById('inStartRole')?.value || 'member';
          if (role === 'independent') {
            isInd = true;
            col = '#e2e8f0';
          } else if (role === 'founder') {
            col = customHex || document.getElementById('cBgColor')?.value || '#2563eb';
          } else {
            const selP = INITIAL_PARTIES.find(x => x.id === selectedStartPartyId) || INITIAL_PARTIES[0];
            col = customHex || selP?.color || '#2563eb';
          }
        }
      } else {
        const p = getP();
        isInd = (game.partyRole === 'independent' || game.partyRole === 'president_rep' || (game.president?.isPlayer && game.stateForm !== 'presidenziale') || p?.id === 'ind');
        isRegime = !!game.isDictatorship;
        if (isRegime) col = '#dc2626';
        else if (game.isImprisoned) col = '#ef4444';
        else if (isInd) col = '#e2e8f0';
        else col = customHex || p?.color || '#2563eb';
      }

      const readable = (isInd && !isRegime && !game.isImprisoned) ? '#f8fafc' : readablePartyColor(col);
      const themeSig = `${col}|${readable}|${isInd ? 1 : 0}|${isRegime ? 1 : 0}|${game.isImprisoned ? 1 : 0}`;
      if (applyDynamicPartyTheme._lastThemeSig === themeSig) {
        _themeSkipCountDebug++;
        return;
      }
      applyDynamicPartyTheme._lastThemeSig = themeSig;

      document.body.classList.toggle('theme-ind', isInd && !isRegime && !game.isImprisoned);
      document.body.classList.toggle('theme-regime', isRegime);

      if (rootStyle) {
        rootStyle.setProperty('--party-color', col);
        rootStyle.setProperty('--party-readable', readable);
        rootStyle.setProperty('--party-rgb', hexToRgbTuple(readable));
        rootStyle.setProperty('--party-raw-rgb', hexToRgbTuple(col));
      }
    }

function renderKpiDeltaBadge(elId, delta, suffix = '', decimals = 0) {
      const el = document.getElementById(elId);
      if (!el) return;
      if (!Number.isFinite(delta) || Math.abs(delta) < 0.04) {
        el.textContent = '';
        el.className = 'kpi-delta';
        return;
      }
      const sign = delta > 0 ? '+' : '';
      const formatted = decimals > 0 ? delta.toFixed(decimals) : String(Math.round(delta));
      el.textContent = `${sign}${formatted}${suffix}`;
      el.className = `kpi-delta ${delta > 0 ? 'up' : 'down'}`;
    }

export function updateAllUI() {
      const p = getP();
      if (!p) return;
      applyDynamicPartyTheme();

      const isInd = isPlayerIndLike(p);
      const isSec = (game.partyRole === 'secretary' && !isInd);
      syncDerivedAgesInState();
      const myMin = getPlayerMinistry();
      const myGov = getPlayerGovernorship();
      const isSenSpeaker = (!game.isDictatorship && game.senateSpeaker?.name === game.leader.name);
      const isChamSpeaker = (!game.isDictatorship && game.chamberSpeaker?.name === game.leader.name);

      // Commuta voci di Azione di governo: Economia/Esteri/Ordinamento solo al governo; Golpe sempre visibile anche all'opposizione
      const hasGovScope = isPlayerInGovernmentScope(p, myMin);
      const blockGovAct = document.getElementById('navBlockGovAction');
      const divGovAct = document.getElementById('navDivGovAction');
      if (blockGovAct) blockGovAct.style.display = 'flex';
      if (divGovAct) divGovAct.style.display = 'block';
      ['btnNavGov', 'btnNavForeign', 'btnNavStateForm'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.display = hasGovScope ? 'flex' : 'none';
      });
      const btnCoup = document.getElementById('btnNavCoup');
      if (btnCoup) btnCoup.style.display = 'flex';

      // Commuta Blocco 2 della barra sinistra tra Partiti (affiliato) e Partiti (indipendente)
      const blockMember = document.getElementById('navBlockPartyMember');
      const blockInd = document.getElementById('navBlockPartyInd');
      const btnIndTreasPers = document.getElementById('navBtnIndTreasuryPersonal');
      if (blockMember) blockMember.style.display = isInd ? 'none' : 'flex';
      if (blockInd) blockInd.style.display = isInd ? 'flex' : 'none';
      if (btnIndTreasPers) btnIndTreasPers.style.display = isInd ? 'flex' : 'none';
      const treasTitleEl = document.getElementById('winTitleTreasury');
      if (treasTitleEl) treasTitleEl.textContent = isInd ? 'Tesoreria personale' : 'Tesoreria';

      // Chiudi o reindirizza in modo sicuro se il pannello aperto non è più accessibile
      if (activeOverlayTab) {
        if (!hasGovScope && GOV_ONLY_TABS.has(activeOverlayTab)) {
          closeOverlayWindow();
          return;
        }
        if (isInd && PARTY_ONLY_TABS.has(activeOverlayTab)) {
          showTab('tPersonalCard');
          return;
        }
        if (!isInd && IND_ONLY_TABS.has(activeOverlayTab)) {
          showTab('tMyParty');
          return;
        }
      }

      // 1. Identita personale (angolo in alto a sinistra)
      const leaderEl = document.getElementById('topLeader');
      if (leaderEl) leaderEl.textContent = game.leader.name;
      const ageEl = document.getElementById('topAge');
      if (ageEl) ageEl.textContent = `· ${game.leader.age} anni`;

      // 2. Partito (logo + nome se affiliato; scritta semplice "Indipendente" senza logo se indipendente)
      const logoEl = document.getElementById('topLogo');
      const partyBtn = document.getElementById('topPartyBtn');
      const partyNameEl = document.getElementById('topPartyName');
      const partyShortEl = document.getElementById('topPartyShort');
      if (isInd) {
        if (logoEl) {
          logoEl.style.display = 'none';
          logoEl.innerHTML = '';
          if (logoEl.dataset) logoEl.dataset.curParty = 'ind';
        }
        const topIndMeta = getIndependentIdeologyMeta('player_leader_pol');
        if (partyNameEl) partyNameEl.textContent = topIndMeta.fullLabel;
        if (partyShortEl) partyShortEl.textContent = topIndMeta.shortBadge;
      } else {
        if (logoEl) {
          logoEl.style.display = 'inline-flex';
          if (logoEl.dataset?.curParty !== p.id || !logoEl.innerHTML.trim()) {
            logoEl.innerHTML = (p.customLogoCfg)
              ? renderCustomPartyLogoSVG(p.customLogoCfg, p.short, p.color)
              : getPartySVG(p.id, p.short, p.color);
            if (logoEl.dataset) logoEl.dataset.curParty = p.id;
          }
        }
        if (partyNameEl) partyNameEl.textContent = p.name;
        if (partyShortEl) partyShortEl.textContent = p.short;
      }

      // 3. Ruolo attuale (sempre cliccabile verso la schermata corrispondente)
      const roleEl = document.getElementById('topRole');
      if (roleEl) {
        if (game.isImprisoned) {
          roleEl.className = 'top-role-btn pill-role r-opp';
          roleEl.textContent = `Detenuto (${game.prisonDaysLeft}g)`;
        } else if (game.inExile) {
          roleEl.className = 'top-role-btn pill-role r-opp';
          roleEl.textContent = 'Esule politico';
        } else if (game.isRetired) {
          roleEl.className = 'top-role-btn pill-role r-ind';
          roleEl.textContent = 'Ritirato';
        } else if (game.isDictatorship) {
          roleEl.className = 'top-role-btn pill-role r-dict';
          roleEl.textContent = 'Capo del Regime';
        } else if (game.president?.isPlayer) {
          const pTerms = Number(game.president.termsServed) || 1;
          roleEl.className = 'top-role-btn pill-role r-pm';
          roleEl.textContent = pTerms >= 2 ? `Presidente della Repubblica (${pTerms}° mand.)` : 'Presidente della Repubblica';
        } else if (normPolName(game.currentPM) === normPolName(game.leader.name) && (p.inGov || game.isTechnicalGov)) {
          roleEl.className = 'top-role-btn pill-role r-pm';
          roleEl.textContent = game.stateForm === 'cancellierato' ? 'Cancelliere Federale' : 'Presidente del Consiglio';
        } else if (isSenSpeaker) {
          roleEl.className = 'top-role-btn pill-role r-pm';
          roleEl.textContent = 'Presidente del Senato';
        } else if (isChamSpeaker) {
          roleEl.className = 'top-role-btn pill-role r-pm';
          roleEl.textContent = 'Presidente della Camera';
        } else if (myMin) {
          roleEl.className = 'top-role-btn pill-role r-gov';
          roleEl.textContent = `Ministro ${myMin.ministry.name.replace(/^[^\s]+\s/, '').split(' (')[0]}`;
        } else if (myGov) {
          roleEl.className = 'top-role-btn pill-role r-gov';
          roleEl.textContent = `Presidente ${myGov.regId}`;
        } else if (isInd) {
          roleEl.className = 'top-role-btn pill-role r-ind';
          roleEl.textContent = getIndependentIdeologyMeta('player_leader_pol').fullLabel;
        } else if (isSec) {
          roleEl.className = `top-role-btn pill-role ${p.inGov ? 'r-gov' : 'r-opp'}`;
          roleEl.textContent = `Segretario · ${p.short}`;
        } else {
          roleEl.className = `top-role-btn pill-role ${p.inGov ? 'r-gov' : 'r-opp'}`;
          roleEl.textContent = `${getPlayerPartyRoleLabel(p) === 'Capocorrente interno' ? 'Capocorrente' : 'Parlamentare'} · ${p.short}`;
        }
      }

      // 4. Data estesa al centro della barra
      const longDate = fmtDateLongIt(game.date);
      const wdEl = document.getElementById('topDateWeekday');
      if (wdEl) wdEl.textContent = longDate.weekday;
      const topDateEl = document.getElementById('topDate');
      if (topDateEl) topDateEl.textContent = longDate.fullDate;

      // 5. Quattro numeri a destra della data + variazioni verde/rosso
      const curPollVal = isInd
        ? (game.president?.isPlayer ? (game.president.trust ?? 82) : getPoliticianReputation(game.leader))
        : p.poll;
      const curPrestVal = getPoliticianReputation(game.leader);
      const curFundsVal = game.funds;
      const curApVal = game.ap;

      if (_kpiTracker.turn === null || game.turn === 1 || _kpiTracker.partyId !== game.playerPartyId) {
        _kpiTracker = {
          turn: game.turn,
          partyId: game.playerPartyId,
          base: { poll: curPollVal, prest: curPrestVal, funds: curFundsVal, ap: curApVal },
          delta: { poll: 0, prest: 0, funds: 0, ap: 0 }
        };
      } else if (game.turn > _kpiTracker.turn) {
        _kpiTracker.delta = {
          poll: curPollVal - _kpiTracker.base.poll,
          prest: curPrestVal - _kpiTracker.base.prest,
          funds: curFundsVal - _kpiTracker.base.funds,
          ap: curApVal - _kpiTracker.base.ap
        };
        _kpiTracker.base = { poll: curPollVal, prest: curPrestVal, funds: curFundsVal, ap: curApVal };
        _kpiTracker.turn = game.turn;
      } else {
        if (Math.abs(curPollVal - _kpiTracker.base.poll) >= 0.05) _kpiTracker.delta.poll = curPollVal - _kpiTracker.base.poll;
        if (Math.abs(curPrestVal - _kpiTracker.base.prest) >= 0.5) _kpiTracker.delta.prest = curPrestVal - _kpiTracker.base.prest;
        if (Math.abs(curFundsVal - _kpiTracker.base.funds) >= 1) _kpiTracker.delta.funds = curFundsVal - _kpiTracker.base.funds;
        if (Math.abs(curApVal - _kpiTracker.base.ap) >= 1) _kpiTracker.delta.ap = curApVal - _kpiTracker.base.ap;
      }

      const elPoll = document.getElementById('kPoll');
      if (elPoll) {
        if (isInd) setAnimatedMetric(elPoll, 'kpi_poll', curPollVal, v => `${Math.round(v)}%`);
        else setAnimatedMetric(elPoll, 'kpi_poll', curPollVal, v => `${v.toFixed(1)}%`);
      }
      ensureGameHoverTooltipBound();
      const elPrest = document.getElementById('kPrest');
      if (elPrest) setAnimatedMetric(elPrest, 'kpi_prest', curPrestVal, v => `${Math.round(v)}`);
      const elFunds = document.getElementById('kFunds');
      if (elFunds) setAnimatedMetric(elFunds, 'kpi_funds', curFundsVal, v => `€ ${Math.round(v)}k`);
      const elAP = document.getElementById('kAP');
      if (elAP) setAnimatedMetric(elAP, 'kpi_ap', curApVal, v => `${Math.round(v)}`);

      renderKpiDeltaBadge('kPollDelta', _kpiTracker.delta.poll, '%', isInd ? 0 : 1);
      renderKpiDeltaBadge('kPrestDelta', _kpiTracker.delta.prest, '', 0);
      renderKpiDeltaBadge('kFundsDelta', _kpiTracker.delta.funds, 'k', 0);
      renderKpiDeltaBadge('kApDelta', _kpiTracker.delta.ap, '', 0);

      // Ribbons condizionali (Campagna Elettorale, Campagna Referendaria 30g, Regime)
      const campRib = document.getElementById('campRibbon');
      if (campRib) {
        campRib.style.display = (game.campaignDaysRemaining > 0 && !game.isDictatorship) ? 'block' : 'none';
        const cd = document.getElementById('campDays');
        if (cd) cd.innerText = game.campaignDaysRemaining;
      }
      const refRib = document.getElementById('refRibbon');
      if (refRib) {
        if (game.activeReferendum && !game.isDictatorship) {
          refRib.style.display = 'block';
          const rt = document.getElementById('refRibbonText');
          if (rt) rt.innerText = formatReferendumRibbon(game.activeReferendum, game.lawStates);
        } else {
          refRib.style.display = 'none';
        }
      }
      const regRib = document.getElementById('regimeRibbon');
      if (regRib) {
        regRib.style.display = game.isDictatorship ? 'block' : 'none';
        const rt = document.getElementById('regRevoltTxt');
        if (rt) rt.innerText = `${game.revoltRisk}%`;
      }

      // Mappa dell'Italia sempre renderizzata (fissa al centro) + 4 angoli
      renderMapTab();
      renderMapCorners();

      // Render lazy del solo pannello sottomenu aperto
      const tabRenderers = {
        tPanoramica: renderPanoramicaTab,
        tMin: renderMinTab,
        tParl: renderParlTab,
        tQuirinale: renderQuirinaleTab,
        tLaws: renderLawsTab,
        tGov: renderGovTab,
        tForeign: renderForeignTab,
        tStateForm: renderStateFormTab,
        tCoup: renderCoupTab,
        tPolls: renderPollsTab,
        tMyParty: renderMyPartyTab,
        tProg: renderProgTab,
        tComm: renderCommTab,
        tCongress: renderCongressTab,
        tTreasury: renderTreasuryTab,
        tCoal: renderCoalTab,
        tFoundParty: renderFoundPartyTab,
        tJoinParty: renderJoinPartyTab,
        tPersonalCard: renderPersonalCardTab,
        tCareerHistory: renderCareerHistoryTab,
        tRelations: renderRelationsTab,
        tActions: renderActionsTab
      };
      if (activeOverlayTab && tabRenderers[activeOverlayTab]) {
        const ae = typeof document !== 'undefined' ? document.activeElement : null;
        const isTypingInOverlay = Boolean(
          ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA') &&
          ae.closest && ae.closest('#windowBackdrop')
        );
        if (!isTypingInOverlay) {
          tabRenderers[activeOverlayTab]();
        }
      }

      const badgeEl = document.getElementById('ansaCountBadge');
      const feedBoxEl = document.getElementById('feedBox');
      if (badgeEl && feedBoxEl && feedBoxEl.children) {
        badgeEl.textContent = String(feedBoxEl.children.length);
      }
      updatePendingDecisionUI();
      renderTimeDockState();
    }

    /* PUNTO 6 (v6.2): ISPETTORE GLOBALE DEL PARTITO CLICCABILE DA QUALSIASI MENU DEL GIOCO!
       Mostra struttura interna, 3 correnti, segretario, esponenti/ministri, programma sui 14 dossier, relazioni bilaterali e tutti i pulsanti di interazione! */
/* PUNTO 16 & 20: MODAL SCHEDA POLITICO & BUSSOLA POLITICA 2D */
export function closePoliticianModal() {
  const bg = document.getElementById('politicianModalBg');
  if (bg) bg.classList.remove('open');
  queueMicrotask(syncSchedulerAfterModalChange);
}

export function openPoliticianCardModal(polId) {
  let target = null;
  const isPlayer = (polId === 'player_leader_pol' || polId === 'player' || polId === game.leader.name);
  if (!isPlayer && isNonPersonLabel(cleanPolDisplayName(polId))) {
    return;
  }
  if (isPlayer) {
    const pPol = ensurePlayerInPoliticians();
    const mergedHistory = getPoliticianBiographyHistory('player_leader_pol');
    target = {
      id: pPol ? pPol.id : 'player_leader_pol',
      name: game.leader.name,
      age: getPoliticianAge(game.leader),
      gender: game.leader.gender || pPol?.gender || 'M',
      region: game.leader.region || pPol?.region || 'Lazio',
      partyId: (game.partyRole === 'independent' || game.partyRole === 'president_rep' ? 'ind' : game.playerPartyId),
      role: (game.president?.isPlayer ? 'Presidente della Repubblica' : (normPolName(game.currentPM) === normPolName(game.leader.name) ? 'Presidente del Consiglio' : getPlayerPartyRoleLabel(getP()))),
      pref: pPol?.pref || 'governo',
      comp: pPol?.comp || 88,
      reputation: getPoliticianReputation(game.leader),
      loyalty: pPol?.loyalty || 100,
      ideo: pPol?.ideo,
      compass: pPol?.compass || game.leader.compass || { economic: 0.0, social: 0.0, ideoScore: game.leader.personalIdeo || 2.0 },
      bio: pPol?.bio || `Leader politico protagonista della vita parlamentare italiana. Reputazione: ${getPoliticianReputation(game.leader)}/100.`,
      history: mergedHistory
    };
  } else {
    target = getPoliticianById(polId);
    if (!target) {
      const foundParty = game.parties.find(p => p.leader === polId || p.wingLeader === polId);
      const resolvedFallbackAge = getPoliticianAge(polId);
      if (foundParty) {
        target = {
          id: polId,
          name: polId,
          age: resolvedFallbackAge,
          gender: 'M',
          region: 'Italia',
          partyId: foundParty.id,
          role: foundParty.leader === polId ? 'Segretario Nazionale' : 'Capocorrente',
          pref: 'mef',
          comp: 80,
          reputation: 60,
          loyalty: 85,
          compass: { economic: 0.0, social: 0.0, ideoScore: foundParty.ideoScore || 2.0 },
          bio: `Figura di vertice di ${foundParty.name}.`,
          history: foundParty.leader === polId ? [`Segretario Nazionale ${foundParty.short} (Dal ${game.date?.getFullYear?.() || 2026})`] : []
        };
      } else {
        target = {
          id: polId,
          name: polId,
          age: resolvedFallbackAge,
          gender: 'M',
          region: 'Italia',
          partyId: 'ind',
          role: 'Personalità Istituzionale',
          pref: 'governo',
          comp: 75,
          reputation: 56,
          loyalty: 75,
          compass: { economic: 0.0, social: 0.0, ideoScore: 2.0 },
          bio: 'Personalità del panorama politico e istituzionale italiano.',
          history: []
        };
      }
    }
    // Punto 1 & Punto 4 (1.7.1) + 1.9.4: Fonte unica dell'età tramite getPoliticianAge
    if (target) {
      target.age = getPoliticianAge(target);
      if (game.politicianPartyMap && game.politicianPartyMap[target.id]) {
        target.partyId = game.politicianPartyMap[target.id];
      }
      if (game.politicianRoleMap && game.politicianRoleMap[target.id]) {
        target.role = game.politicianRoleMap[target.id];
      }
      if (game.politicianHistoryMap && Array.isArray(game.politicianHistoryMap[target.id]) && game.politicianHistoryMap[target.id].length > 0) {
        target.history = [...game.politicianHistoryMap[target.id]];
      }
    }
  }

  const pt = game.parties.find(x => x.id === target.partyId);
  const targetIndMeta = !pt ? getIndependentIdeologyMeta(target) : null;
  const partyColor = pt ? pt.color : targetIndMeta.solidColor;
  const partyName = pt ? `${pt.name} (${pt.short})` : `${targetIndMeta.fullLabel} (${targetIndMeta.shortBadge})`;
  const activeOffice = getPersonCurrentOffice(target.name);
  const curOffice = activeOffice || target.role || 'Membro dell\'Assemblea';

  // Direttiva C.3 (1.9.9) + 1.9.9.1: fonte unica sanitizzata e deduplicata senza mandati parlamentari inventati
  const displayHistory = isPlayer ? (Array.isArray(target.history) ? target.history : []) : getPoliticianBiographyHistory(target);
  const isInactiveForBadge = Boolean(target.isDeceased || target.isRetiredPol || (isPlayer && (game.isDead || game.isRetired)));

  const curC = getPoliticianCurrentCompass(target);
  const baseC = target.baseCompass || curC;
  const econ = Math.max(-2.0, Math.min(2.0, curC.economic ?? 0.0));
  const soc = Math.max(-2.0, Math.min(2.0, curC.social ?? 0.0));
  const baseE = Math.max(-2.0, Math.min(2.0, baseC.economic ?? econ));
  const baseS = Math.max(-2.0, Math.min(2.0, baseC.social ?? soc));
  const svgX = 130 + (econ / 2.0) * 100;
  const svgY = 130 - (soc / 2.0) * 100;
  const bSvgX = 130 + (baseE / 2.0) * 100;
  const bSvgY = 130 - (baseS / 2.0) * 100;
  const compassMoved = Math.hypot(econ - baseE, soc - baseS) >= 0.05;
  const compassLogItems = Array.isArray(target.compassLog) ? target.compassLog.slice(0, 5) : [];
  const gridLines = [30, 55, 80, 105, 130, 155, 180, 205, 230].map(pos =>
    `<line x1="${pos}" y1="30" x2="${pos}" y2="230" stroke="rgba(148,163,184,0.12)" stroke-width="0.6"/>` +
    `<line x1="30" y1="${pos}" x2="230" y2="${pos}" stroke="rgba(148,163,184,0.12)" stroke-width="0.6"/>`
  ).join('');
  const axisTicks = [-2, -1, 0, 1, 2].map(v => {
    const px = 130 + v * 50;
    const py = 130 - v * 50;
    const lbl = v > 0 ? `+${v}` : String(v);
    return `<line x1="${px}" y1="126" x2="${px}" y2="134" stroke="#64748b" stroke-width="1"/>` +
           `<text x="${px}" y="143" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="7" fill="#64748b">${lbl}</text>` +
           (v !== 0 ? `<line x1="126" y1="${py}" x2="134" y2="${py}" stroke="#64748b" stroke-width="1"/>` +
           `<text x="123" y="${py + 2.5}" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="7" fill="#64748b">${lbl}</text>` : '');
  }).join('');

  const econLabel = econ <= -0.5 ? 'Sinistra (Welfare, Spesa & Intervento Statale)' : (econ >= 0.5 ? 'Destra (Libero Mercato, Deregulation & Meno Tasse)' : 'Centro / Riformismo Pragmatico');
  const socLabel = soc <= -0.5 ? 'Progressista, Laico & Diritti Civili' : (soc >= 0.5 ? 'Conservatore, Tradizionalista & Sovranista' : 'Moderato / Difesa della Costituzione');

  const bodyEl = document.getElementById('polModalBody');
  if (!bodyEl) return;

  bodyEl.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:12px; flex-wrap:wrap; padding-bottom:12px; border-bottom:1px solid var(--border); margin-bottom:12px;">
      <div style="display:flex; align-items:center; gap:12px;">
        <div style="width:52px; height:52px; border-radius:50%; background:linear-gradient(135deg, ${partyColor}44, ${partyColor}aa); border:2px solid ${partyColor}; display:flex; align-items:center; justify-content:center; font-size:22px;">
          ${target.gender === 'F' ? '👩‍💼' : '👨‍💼'}
        </div>
        <div>
          <div style="font-size:10.5px; font-weight:800; color:var(--gold-lt); letter-spacing:0.8px;">SCHEDA POLITICA ISTITUZIONALE • ART. 51 COST.</div>
          <h3 style="margin:2px 0; font-size:20px; color:#fff;">${target.name}</h3>
          <div style="font-size:11.5px; color:var(--muted);">
            <strong style="color:${partyColor};">${partyName}</strong> •
            <span>${getPoliticianAge(target)} anni</span> •
            <span>Regione: <strong>${target.region || 'Nazionale'}</strong></span>
            ${target.isDeceased
              ? ` • <span style="color:#f87171; font-weight:800;">🖤 Scomparso${target.deceasedYear ? ` nel ${target.deceasedYear}` : ''}</span>`
              : (target.isRetiredPol ? ` • <span style="color:#94a3b8; font-weight:800;">🏛️ Ritirato dalla politica attiva${target.retiredYear ? ` (${target.retiredYear})` : ''}</span>` : '')}
          </div>
        </div>
      </div>
      <div style="text-align:right;">
        <div style="background:var(--bg-2); border:1px solid ${partyColor}; padding:5px 10px; border-radius:6px; font-size:11px;">
          <div style="color:var(--muted); font-size:9.5px;">INCARICO ISTITUZIONALE</div>
          <strong style="color:var(--gold-lt);">${curOffice}</strong>
        </div>
      </div>
    </div>

    <!-- GRIGLIA: BUSSOLA 2D A SINISTRA, STATISTICHE & COMPETENZE A DESTRA -->
    <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap:14px; margin-bottom:12px;">
      <!-- BUSSOLA POLITICA 2D SVG: GRAFICO CARTESIANO TECNICO -->
      <div class="box" style="margin-bottom:0; text-align:center; padding:12px;">
        <div style="font-family:'JetBrains Mono',monospace; font-size:10.5px; font-weight:800; color:var(--party-readable); letter-spacing:0.6px; margin-bottom:6px;">🧭 COORDINATE POLITICHE 2D</div>
        <svg viewBox="0 0 260 260" style="width:236px; height:236px; background:#060b16; border-radius:6px; border:1px solid rgba(148,163,184,0.28);">
          <rect x="30" y="30" width="100" height="100" fill="rgba(239,68,68,0.06)" />
          <rect x="130" y="30" width="100" height="100" fill="rgba(59,130,246,0.06)" />
          <rect x="30" y="130" width="100" height="100" fill="rgba(16,185,129,0.06)" />
          <rect x="130" y="130" width="100" height="100" fill="rgba(245,158,11,0.06)" />
          ${gridLines}
          <line x1="30" y1="130" x2="230" y2="130" stroke="#64748b" stroke-width="1.2" />
          <line x1="130" y1="30" x2="130" y2="230" stroke="#64748b" stroke-width="1.2" />
          ${axisTicks}
          <text x="130" y="19" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="7.5" fill="#cbd5e1" font-weight="700">CONSERVATORE (+2)</text>
          <text x="130" y="248" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="7.5" fill="#cbd5e1" font-weight="700">PROGRESSISTA (-2)</text>
          <text x="30" y="122" text-anchor="start" font-family="JetBrains Mono, monospace" font-size="7" fill="#94a3b8" font-weight="700">STATO</text>
          <text x="230" y="122" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="7" fill="#94a3b8" font-weight="700">MERCATO</text>

          ${compassMoved ? `<line x1="${bSvgX}" y1="${bSvgY}" x2="${svgX}" y2="${svgY}" stroke="rgba(253,224,71,0.5)" stroke-width="1.2" stroke-dasharray="2.5,2"/><circle cx="${bSvgX}" cy="${bSvgY}" r="3.2" fill="none" stroke="#94a3b8" stroke-width="1.2" stroke-dasharray="2,1.5"/>` : ''}
          <line x1="${svgX}" y1="${svgY}" x2="${svgX}" y2="130" stroke="${readablePartyColor(partyColor)}" stroke-width="1" stroke-dasharray="2,2" opacity="0.8"/>
          <line x1="${svgX}" y1="${svgY}" x2="130" y2="${svgY}" stroke="${readablePartyColor(partyColor)}" stroke-width="1" stroke-dasharray="2,2" opacity="0.8"/>
          <circle cx="${svgX}" cy="${svgY}" r="9" fill="none" stroke="${readablePartyColor(partyColor)}" stroke-width="1.6" />
          <line x1="${svgX - 13}" y1="${svgY}" x2="${svgX + 13}" y2="${svgY}" stroke="${readablePartyColor(partyColor)}" stroke-width="0.9" opacity="0.85"/>
          <line x1="${svgX}" y1="${svgY - 13}" x2="${svgX}" y2="${svgY + 13}" stroke="${readablePartyColor(partyColor)}" stroke-width="0.9" opacity="0.85"/>
          <circle cx="${svgX}" cy="${svgY}" r="3.8" fill="#fde047" stroke="#060b16" stroke-width="1.2" />
        </svg>

        <div style="font-family:'JetBrains Mono',monospace; font-size:10.5px; color:#cbd5e1; margin-top:7px;">
          X: <strong>${econ > 0 ? '+' : ''}${econ.toFixed(2)}</strong> &nbsp;|&nbsp; Y: <strong>${soc > 0 ? '+' : ''}${soc.toFixed(2)}</strong> (${(curC.ideoScore ?? 2.0).toFixed(2)}/4.0)
          ${compassMoved ? `<div style="font-size:9.5px; color:#94a3b8; margin-top:2px;">Origine: X ${baseE > 0 ? '+' : ''}${baseE.toFixed(2)} | Y ${baseS > 0 ? '+' : ''}${baseS.toFixed(2)} (ΔX ${(econ - baseE) >= 0 ? '+' : ''}${(econ - baseE).toFixed(2)}, ΔY ${(soc - baseS) >= 0 ? '+' : ''}${(soc - baseS).toFixed(2)})</div>` : ''}
        </div>
        <div style="margin-top:7px; text-align:left; font-size:10.5px; color:var(--muted); border-top:1px solid var(--bd); padding-top:6px;">
          <strong style="color:var(--gold-lt); font-size:10px;">Evoluzione Posizione Politica</strong>
          ${compassLogItems.length
            ? compassLogItems.map(l => `<div style="margin-top:2px;">• ${l.dateStr ? `${l.dateStr} — ` : ''}${l.label} <span style="font-family:'JetBrains Mono',monospace; color:#cbd5e1;">(${l.dEcon >= 0 ? '+' : ''}${Number(l.dEcon).toFixed(2)}X, ${l.dSoc >= 0 ? '+' : ''}${Number(l.dSoc).toFixed(2)}Y)</span></div>`).join('')
            : `<div style="margin-top:2px;">Nessuno spostamento significativo registrato rispetto alla posizione iniziale.</div>`}
        </div>
      </div>

      <!-- TABELLA DATI TECNICI DEL DOSSIER -->
      <div style="display:flex; flex-direction:column; gap:8px;">
        <table class="dossier-table">
          <tr><th>Soggetto</th><td>${target.name} (${getPoliticianAge(target)} anni)${target.isDeceased ? ' • Scomparso' : (target.isRetiredPol ? ' • Ritirato' : '')}</td></tr>
          <tr><th>Partito / Area</th><td style="color:${readablePartyColor(partyColor)};">${partyName}</td></tr>
          <tr><th>Regione</th><td>${target.region || 'Nazionale'}</td></tr>
          <tr><th>Incarico Attuale</th><td style="color:var(--gold-lt);">${curOffice}</td></tr>
          <tr><th>Asse Economico</th><td>${econLabel}</td></tr>
          <tr><th>Asse Valoriale</th><td>${socLabel}</td></tr>
          <tr><th>Dicastero Pref.</th><td style="text-transform:uppercase;">${(MINISTRIES.find(m => m.id === target.pref)?.name.split(' (')[0] || target.pref || 'Governo')}</td></tr>
          <tr><th>Competenza Gov.</th><td><span style="font-family:'JetBrains Mono',monospace;">${target.competence || target.comp || 75}/100</span><div class="p-bar" style="height:4px; margin-top:3px;"><div class="p-fill" style="width:${target.competence || target.comp || 75}%; background:#38bdf8;"></div></div></td></tr>
          <tr><th>Reputazione</th><td><span style="font-family:'JetBrains Mono',monospace;">${getPoliticianReputation(target)}/100</span> <span style="font-size:10.5px; color:${getReputationTier(getPoliticianReputation(target)).color};">${getReputationTier(getPoliticianReputation(target)).label}</span><div class="p-bar" style="height:4px; margin-top:3px;"><div class="p-fill" style="width:${getPoliticianReputation(target)}%; background:${getReputationTier(getPoliticianReputation(target)).color};"></div></div></td></tr>
          <tr><th>Lealtà Partito</th><td><span style="font-family:'JetBrains Mono',monospace;">${target.loyalty || 80}/100</span><div class="p-bar" style="height:4px; margin-top:3px;"><div class="p-fill" style="width:${target.loyalty || 80}%; background:#10b981;"></div></div></td></tr>
        </table>

        <div class="box" style="margin-bottom:0; flex:1;">
          <h4 style="color:var(--party-readable); margin-bottom:4px; font-size:12px;">📖 Profilo Biografico</h4>
          <p style="font-size:11.5px; line-height:1.48; margin-bottom:0;">
            ${target.bio || `${target.name} è una figura di spicco nel panorama politico nazionale, attivo nei dibattiti parlamentari e nelle scelte strategiche dell'area di riferimento.`}
          </p>
        </div>
      </div>
    </div>

    ${renderCareerAndPartyHistoryBlocks(isPlayer ? 'player_leader_pol' : target, isInactiveForBadge).combinedHtml}

    <div style="display:flex; justify-content:flex-end; gap:8px;">
      ${pt && !isPlayer ? `<button class="btn btn-w" onclick="closePoliticianModal();openPartyInspectorModal('${pt.id}')">🏛️ Apri Scheda Partito (${pt.short})</button>` : ''}
      <button class="btn" onclick="closePoliticianModal()">Chiudi Scheda</button>
    </div>
  `;

  const bg = document.getElementById('politicianModalBg');
  if (bg) bg.classList.add('open');
  onBlockingModalOpened();
}


export function openPartyInspectorModal(partyId) {
      const target = game.parties.find(x => x.id === partyId);
      if (!target) return;
      game.selectedDossierPartyId = target.id;
      const p = getP();
      const isSuperPartesPres = Boolean(game.president.isPlayer && game.stateForm !== 'presidenziale');
      const isMember = (game.partyRole === 'member' && !isSuperPartesPres);
      const isInd = (game.partyRole === 'independent' || game.playerPartyId === 'ind' || p?.id === 'ind' || game.partyRole === 'president_rep' || isSuperPartesPres);
      const isMyParty = (!isInd && target.id === p.id);
      const cmp = computeCompat(p, target);
      const coalName = getCoalName(target.coalId);
      const sameCoal = (!isInd && target.coalId !== 'none' && target.coalId === p.coalId);
      const coalLead = (!isInd && p.coalId !== 'none') ? getCoalLeaderParty(p.coalId) : null;
      const isCoalLeader = (!isInd && coalLead && coalLead.id === p.id);
      const coalMembers = target.coalId && target.coalId !== 'none'
        ? game.parties.filter(x => x.coalId === target.coalId)
        : [target];
      const coalSeats = coalMembers.reduce((s, x) => s + (x.seats || 0), 0);
      const coalPoll = coalMembers.reduce((s, x) => s + (x.poll || 0), 0);

      const factions = target.factions || [
        { name:`Area Maggioritaria (${target.leader})`, leader:target.leader, share:58, desc:"Corrente guida della segreteria." },
        { name:target.wingName||"Area Riformista", leader:target.wingLeader||"Capocorrente", share:28, desc:"Principale corrente interna." },
        { name:"Circoli Territoriali", leader:"Amministratori Locali", share:14, desc:"Base militante regionale." }
      ];

      // Punto 16a & 16c + 1.9.9.1: Considera trasferimenti in politicianPartyMap ed esclude sempre i politici deceduti
      const partyPols = POLITICIANS.filter(x => {
        if (!x || x.isDeceased) return false;
        const curPid = (game.politicianPartyMap && game.politicianPartyMap[x.id]) ? game.politicianPartyMap[x.id] : x.partyId;
        return curPid === target.id;
      });
      const otherMajor = game.parties.filter(x => x.id !== target.id).sort((a,b)=>b.poll-a.poll).slice(0, 8);

      const bodyEl = document.getElementById('piBody');
      if (!bodyEl) return;

      bodyEl.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; gap:12px; flex-wrap:wrap; padding-bottom:10px; border-bottom:1px solid var(--border); margin-bottom:10px;">
          <div style="display:flex; align-items:center; gap:12px;">
            <div style="width:48px; height:48px; flex-shrink:0;">${getPartySVG(target.id, target.short, target.color)}</div>
            <div>
              <div style="font-size:10px; font-weight:900; color:var(--gold-lt); letter-spacing:0.8px;">ISPETTORE STRUTTURA PARTITO • ${coalName.toUpperCase()}</div>
              <h3 style="margin:2px 0; font-size:19px; color:${target.color};">${target.name} (${target.short}) ${target.inGov ? '🟢 [Al Governo]' : '🔴 [All\'Opposizione]'}</h3>
              <div style="font-size:11.5px; color:var(--muted);">
                Segretario Nazionale: ${polLink(target.leader, `${target.leader} (${target.leaderAge}a) 🔍`)} •
                Capocorrente: ${target.wingLeader ? polLink(target.wingLeader, `${target.wingLeader} 🔍`, 'color:#fde047;') : '<strong>N/D</strong>'} •
                Collocazione: <strong>${getIdeoLabel(getPartyIdeoScore(target))}</strong>
              </div>
            </div>
          </div>
          <div style="display:flex; gap:8px; align-items:center;">
            <div style="text-align:right; background:var(--bg-2); padding:6px 12px; border-radius:8px; border:1px solid ${target.color};">
              <div style="font-size:16px; font-weight:900; color:#fff;">${target.poll.toFixed(1)}%</div>
              <div style="font-size:10.5px; color:var(--muted);">${target.seats} Deputati su 400</div>
            </div>
            <button class="btn" onclick="closePartyInspectorModal()">✖ Chiudi</button>
          </div>
        </div>

        <table class="dossier-table" style="margin-bottom:10px;">
          <tr><th>Segretario Nazionale</th><td>${polLink(target.leader, `${target.leader} (${target.leaderAge}a)`)}</td></tr>
          <tr><th>Capocorrente / Ala</th><td>${target.wingLeader ? polLink(target.wingLeader, target.wingLeader) : 'N/D'}</td></tr>
          <tr><th>Area Ideologica</th><td>${getIdeoLabel(getPartyIdeoScore(target))} (${getPartyIdeoScore(target)})</td></tr>
          <tr><th>Coalizione</th><td>${coalName} (${coalPoll.toFixed(1)}% • ${coalSeats}/400 seggi)</td></tr>
          <tr><th>Collocazione Aula</th><td style="color:${target.inGov ? '#34d399' : '#f87171'};">${target.inGov ? 'Maggioranza di Governo' : 'Opposizione Parlamentare'}</td></tr>
          <tr><th>Sondaggio / Seggi</th><td style="font-family:'JetBrains Mono',monospace;">${target.poll.toFixed(1)}% • ${target.seats} / 400 Deputati</td></tr>
          <tr><th>Coesione / Fiducia</th><td style="font-family:'JetBrains Mono',monospace;">Coesione ${target.cohesion || 78}% • Fiducia Segr. ${target.leaderTrust || 78}%</td></tr>
          <tr><th>Radicamento Terr.</th><td style="font-family:'JetBrains Mono',monospace;">${Math.round(target.orgStrength || 60)}/100</td></tr>
        </table>

        <!-- PUNTO 14: RIQUADRO ESPLICITO SULLA COALIZIONE ATTUALE E COLLOCAZIONE PARLAMENTARE DEL PARTITO -->
        <div class="box" style="background:rgba(15,23,42,0.75); border:1px solid ${target.inGov ? 'rgba(16,185,129,0.5)' : 'rgba(56,189,248,0.4)'}; margin-bottom:10px; padding:9px 12px;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
            <div>
              <span style="font-size:10.5px; font-weight:900; color:var(--muted); text-transform:uppercase; letter-spacing:0.6px;">🤝 Coalizione Attuale:</span>
              <strong style="color:var(--gold-lt); font-size:13px; margin-left:6px;">${coalName}</strong>
              <span style="font-size:11px; color:var(--muted); margin-left:6px;">(${coalPoll.toFixed(1)}% • ${coalSeats}/400 seggi)</span>
            </div>
            <span style="font-size:11px; font-weight:900; padding:3px 9px; border-radius:999px; background:${target.inGov ? 'rgba(16,185,129,0.18)' : 'rgba(239,68,68,0.18)'}; color:${target.inGov ? '#34d399' : '#f87171'}; border:1px solid ${target.inGov ? '#10b98166' : '#ef444466'};">
              ${target.inGov ? '🏛️ Partito di Maggioranza (Al Governo)' : '⚔️ Partito di Opposizione Parlamentare'}
            </span>
          </div>
          <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap; margin-top:6px; font-size:11px;">
            <span style="color:var(--muted);">Forze della Coalizione:</span>
            ${coalMembers.map(cm => `
              <span style="cursor:pointer; display:inline-flex; align-items:center; gap:4px; background:var(--bg-0); border:1px solid ${cm.color}88; padding:2px 7px; border-radius:5px; font-weight:800; color:${cm.color};" onclick="openPartyInspectorModal('${cm.id}')">
                ${cm.short} <span style="color:#fff; font-weight:600;">(${cm.poll.toFixed(1)}% • ${cm.seats}s)</span>
              </span>
            `).join('')}
          </div>
        </div>

        <!-- PULSANTIERA DI INTERAZIONE DIRETTA COL PARTITO -->
        <div class="box" style="border-color:var(--gold-bd); margin-bottom:12px;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
            <strong style="color:var(--gold-lt); font-size:12.5px;">
              ${isMyParty ? `👑 Questo è il tuo partito attuale (${target.name})` : `⚡ Azioni Politiche, Diplomatiche e di Coalizione verso ${target.short} (Compatibilità: ${cmp.total}%)`}
            </strong>
            ${!isMyParty ? `<span style="font-size:11px;">${cmp.hasVeto ? `<strong style="color:#f87171;">⛔ Veto Attivo (${cmp.reason || 'Ideologico'})</strong>` : '<strong style="color:#34d399;">✅ Nessun Veto Bilaterale</strong>'}</span>` : ''}
          </div>
          ${game.isImprisoned ? `<div style="font-size:11.5px; color:#f87171;">🔒 Sei detenuto a Rebibbia: interazioni sospese.</div>` : (isMyParty ? `
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              <button class="btn btn-m" onclick="closePartyInspectorModal();internalPartyAction('build_faction')">🤝 Raduna i Circoli della Tua Corrente (€ 25k • 20 ⚡)</button>
              ${game.partyRole !== 'secretary' ? `
                <button class="btn btn-w" onclick="closePartyInspectorModal();internalPartyAction('challenge_congress')">🗳️ Sfida ${target.leader} al Congresso Nazionale (35 ⚡)</button>
              ` : `
                <button class="btn" onclick="closePartyInspectorModal();internalPartyAction('pacify')">🕊️ Patto Interno coi Capicorrente (20 ⚡)</button>
              `}
              <button class="btn btn-r" onclick="closePartyInspectorModal();internalPartyAction('split')">⚡ Guida una Scissione da ${target.short} (40 ⚡)</button>
            </div>
          ` : (isSuperPartesPres ? `
            <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
              <button class="btn" onclick="diploAct('${target.id}','summit');openPartyInspectorModal('${target.id}')">🤝 Consultazione Istituzionale con ${target.leader} (12 ⚡ → +12 Rel.)</button>
              <span style="font-size:11px; color:var(--gold-lt);">⚖️ Quirinale neutrale: non puoi partecipare a scelte di parte</span>
            </div>
          ` : `
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              <button class="btn" onclick="diploAct('${target.id}','summit');openPartyInspectorModal('${target.id}')">🤝 Vertice Bilaterale con ${target.leader} (12 ⚡ → +12 Rel.)</button>
              <button class="btn" onclick="diploAct('${target.id}','attack');openPartyInspectorModal('${target.id}')">⚔️ Attacca ${target.short} sui Media (10 ⚡ → +1 Reputazione)</button>
              ${!isMember && cmp.hasVeto && cmp.progScore >= 48 ? `<button class="btn btn-m" onclick="diploAct('${target.id}','liftVeto');openPartyInspectorModal('${target.id}')">🕊️ Patto di Disgelo: Rimuovi Veto (20 ⚡)</button>` : ''}
              ${!isInd && !isMember && !sameCoal && !cmp.hasVeto && cmp.total >= 52 ? `<button class="btn btn-m" onclick="diploAct('${target.id}','invite');openPartyInspectorModal('${target.id}')">➕ Invita ${target.short} nella Tua Coalizione (22 ⚡)</button>` : ''}
              ${!isInd && !isMember && target.coalId !== 'none' && target.coalId !== p.coalId ? `<button class="btn btn-w" onclick="closePartyInspectorModal();requestJoinExistingCoalition('${target.coalId}')">➡️ Chiedi di Entrare in ${coalName} (20 ⚡)</button>` : ''}
              ${!isMember && sameCoal && isCoalLeader ? `<button class="btn btn-r" onclick="expelCoalitionMember('${target.id}');openPartyInspectorModal('${target.id}')">✖ Espelli ${target.short} dalla Coalizione</button>` : ''}
              <button class="btn btn-w" onclick="closePartyInspectorModal();joinPartyAsMember('${target.id}')">📥 Entra in ${target.short} come Capocorrente (30 ⚡)</button>
            </div>
          `))}
        </div>

        <div class="grid2" style="margin-bottom:12px;">
          <!-- STRUTTURA INTERNA, STATISTICHE E 3 CORRENTI -->
          <div class="box" style="margin-bottom:0;">
            <h4 style="color:var(--gold-lt); margin-bottom:6px;">🏛️ Struttura Interna & Correnti di ${target.short}</h4>
            <div style="display:grid; grid-template-columns:repeat(3,1fr); gap:6px; text-align:center; background:var(--bg-1); padding:6px; border-radius:6px; font-size:11px; margin-bottom:8px;">
              <div>Coesione<br><strong style="color:#34d399;">${target.cohesion || 78}%</strong></div>
              <div>Fiducia Segr.<br><strong style="color:#fde047;">${target.leaderTrust || 78}%</strong></div>
              <div>Radicamento<br><strong style="color:#38bdf8;">${Math.round(target.orgStrength || 60)}/100</strong></div>
            </div>
            <div style="display:flex; flex-direction:column; gap:5px; margin-bottom:8px;">
              ${factions.map((f, idx) => `
                <div style="background:var(--bg-1); padding:6px 8px; border-radius:6px; border-left:3px solid ${idx===0?target.color:(idx===1?'#fde047':'#38bdf8')}; font-size:11px;">
                  <div style="display:flex; justify-content:space-between;">
                    <strong>${idx===0?'👑':'⚔️'} ${f.name} (<em>${polLink(f.leader)}</em>)</strong>
                    <strong style="color:var(--gold-lt);">${f.share}%</strong>
                  </div>
                  <div style="font-size:10px; color:var(--muted);">${f.desc}</div>
                </div>
              `).join('')}
            </div>
            ${partyPols.length > 0 ? `
              <div style="font-size:11px; color:var(--muted);">
                <strong>Esponenti & Ministri di ${target.short} (${partyPols.length}):</strong>
                <div style="display:flex; flex-wrap:wrap; gap:4px; margin-top:4px;">
                  ${partyPols.map(pol => {
                    const off = getPersonCurrentOffice(pol, null, false);
                    return `<span style="background:var(--bg-1); border:1px solid var(--bd); padding:2px 6px; border-radius:5px; font-size:10px; color:#fff; cursor:pointer;" onclick="openPoliticianCardModal('${pol.id}')">${pol.name} (${pol.age}a)${off ? ` • <strong style="color:var(--gold-lt);">${off}</strong>` : ''} 🔍</span>`;
                  }).join('')}
                </div>
              </div>
            ` : ''}
          </div>

          <!-- RELAZIONI BILATERALI DI QUESTO PARTITO CON GLI ALTRI PARTITI -->
          <div class="box" style="margin-bottom:0;">
            <h4 style="color:var(--gold-lt); margin-bottom:6px;">🤝 Rapporti di ${target.short} con gli Altri Partiti</h4>
            <p style="font-size:11px; margin-bottom:8px;">${target.bio || `Forza politica dell'area ${target.area}.`}</p>
            <div style="display:flex; flex-direction:column; gap:5px;">
              ${otherMajor.map(o => {
                const c = computeCompat(target, o);
                const barC = c.total >= 62 ? '#10b981' : (c.total >= 45 ? '#f59e0b' : '#ef4444');
                return `
                  <div style="background:var(--bg-1); padding:5px 8px; border-radius:6px; font-size:11px; cursor:pointer;" onclick="openPartyInspectorModal('${o.id}')">
                    <div style="display:flex; justify-content:space-between; margin-bottom:2px;">
                      <span><strong style="color:${o.color};">${o.short}</strong> (${polLink(o.leader)}) ${o.coalId===target.coalId && target.coalId!=='none' ? '🤝 Alleato' : ''}</span>
                      <strong style="color:${barC};">Affinità ${c.total}% (Rel. ${c.rel}%) ${c.hasVeto?'⛔':''}</strong>
                    </div>
                    <div class="p-bar" style="height:5px;"><div class="p-fill" style="width:${c.total}%; background:${barC};"></div></div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        </div>

        <!-- LISTA DEI 14 DOSSIER DEL PROGRAMMA CON LE AFFINITÀ RISPETTO AL GIOCATORE -->
        <div class="box" style="margin-bottom:0;">
          <h4 style="color:var(--gold-lt); margin-bottom:6px;">📜 Programma Politico sui 14 Dossier & Confronto col Tuo Posizionamento (Affinità Programmatica: ${cmp.progScore}%)</h4>
          <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(215px, 1fr)); gap:6px; font-size:11px;">
            ${DOSSIERS.map(d => {
              const thVal = target.stances[d.key] ?? 2;
              const myVal = p.stances[d.key] ?? 2;
              const dist = Math.abs(thVal - myVal);
              const badgeCol = dist === 0 ? '#34d399' : (dist === 1 ? '#fde047' : '#f87171');
              return `
                <div style="background:var(--bg-1); border:1px solid var(--bd); border-left:3px solid ${badgeCol}; padding:6px 8px; border-radius:6px;">
                  <div style="display:flex; justify-content:space-between; font-weight:800; color:#fff; margin-bottom:2px;">
                    <span>${d.title}</span>
                    <span style="color:${badgeCol}; font-size:10px;">${dist===0?'✅ Identico':(dist===1?'⚖️ Vicino':'⚡ Divergente')}</span>
                  </div>
                  <div style="font-size:10.5px; color:var(--gold-lt);">${STANCE_LABELS[thVal].short}: <span style="color:var(--txt);">${d.opts[thVal]}</span></div>
                  ${!isMyParty ? `<div style="font-size:9.5px; color:var(--muted); margin-top:2px;">Tua posizione: ${STANCE_LABELS[myVal].short}</div>` : ''}
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;

      const bg = document.getElementById('partyInspectorModalBg');
      if (bg) bg.classList.add('open');
      onBlockingModalOpened();
    }

export function closePartyInspectorModal() {
      const bg = document.getElementById('partyInspectorModalBg');
      if (bg) bg.classList.remove('open');
      queueMicrotask(syncSchedulerAfterModalChange);
    }

    /* PUNTO 1 (v6.2.1): SELETTORE CUSTOM INTEGRATO NEL MOTORE DI GIOCO CORRETTO E POTENZIATO CON SCHEDE POLITICI E MINISTRI */

export function initCustomSelectEngine() {
      const handleSelectTrigger = (e) => {
        const sel = e.target && e.target.closest ? e.target.closest('select') : null;
        if (!sel || sel.disabled) return;
        e.preventDefault();
        e.stopPropagation();
        if (typeof sel.blur === 'function') sel.blur();
        openGameSelectForElement(sel);
      };

      document.addEventListener('mousedown', handleSelectTrigger, true);
      document.addEventListener('click', (e) => {
        const sel = e.target && e.target.closest ? e.target.closest('select') : null;
        if (!sel || sel.disabled) return;
        e.preventDefault();
        e.stopPropagation();
        if (!activeSelectElement) openGameSelectForElement(sel);
      }, true);

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && activeSelectElement) {
          closeGameSelectModal();
          return;
        }
        const sel = e.target && e.target.closest ? e.target.closest('select') : null;
        if (!sel || sel.disabled) return;
        if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowDown') {
          e.preventDefault();
          e.stopPropagation();
          openGameSelectForElement(sel);
        }
      }, true);
    }

export function openGameSelectForElement(selEl) {
      activeSelectElement = selEl;
      const modalBg = document.getElementById('gameSelectModalBg');
      const titleEl = document.getElementById('gsTitle');
      const searchWrap = document.getElementById('gsSearchWrap');
      const searchEl = document.getElementById('gsSearchInput');
      if (!modalBg || !titleEl) return;

      // Ricava un titolo contestuale dall'etichetta vicina
      let labelTxt = "Seleziona un'opzione";
      const fld = selEl.closest('.fld') || selEl.closest('.box');
      if (fld) {
        const lbl = fld.querySelector('label, h4, strong');
        if (lbl && lbl.innerText) labelTxt = lbl.innerText.trim().slice(0, 75);
      }
      titleEl.innerText = `🏛️ ${labelTxt}`;

      // PUNTO 11: Placeholder di ricerca contestuale in base al menu aperto (mai scrivere "cerca politico, partito o voce" ovunque!)
      if (searchEl) {
        const sid = (selEl.id || '').toLowerCase();
        const llow = labelTxt.toLowerCase();
        if (sid.includes('dossier') || llow.includes('dossier') || llow.includes('tema') || llow.includes('riforma')) {
          searchEl.placeholder = '🔍 Cerca dossier o tema programmatico...';
        } else if (sid.includes('bloc') || llow.includes('bacino') || llow.includes('categoria') || llow.includes('elettoral')) {
          searchEl.placeholder = '🔍 Cerca categoria o bacino sociale...';
        } else if (sid.includes('reg') || llow.includes('region')) {
          searchEl.placeholder = '🔍 Cerca regione italiana...';
        } else if (sid.includes('party') || sid.includes('partit') || llow.includes('partito')) {
          searchEl.placeholder = '🔍 Cerca partito politico...';
        } else if (sid.includes('pol') || sid.includes('min') || sid.includes('cand') || llow.includes('politico') || llow.includes('ministro') || llow.includes('candidato') || llow.includes('presidente')) {
          searchEl.placeholder = '🔍 Cerca politico, candidato o esponente...';
        } else {
          searchEl.placeholder = '🔍 Cerca opzione nell\'elenco...';
        }
        searchEl.value = '';
      }

      const hasMany = selEl.options.length > 5;
      if (searchWrap) searchWrap.style.display = hasMany ? 'block' : 'none';

      renderGameSelectOptions('');
      modalBg.classList.add('open');
      onBlockingModalOpened();
      if (searchEl && hasMany) {
        setTimeout(() => searchEl.focus(), 30);
      }
    }

export function renderGameSelectOptions(queryStr) {
      const listEl = document.getElementById('gsOptionsList');
      if (!listEl || !activeSelectElement) return;
      const q = (queryStr || '').toLowerCase().trim();
      const allOpts = Array.from(activeSelectElement.options).map((opt, idx) => ({ opt, idx }));

      // Filtra eventuali opzioni placeholder vuote (es. "-- Proponi Sostituto --") e applica la ricerca
      const validOpts = allOpts.filter(({ opt }) => opt.value !== '');
      const sourceOpts = validOpts.length > 0 ? validOpts : allOpts;
      const filtered = sourceOpts.filter(({ opt }) => {
        if (!q) return true;
        if (opt.text.toLowerCase().includes(q)) return true;
        const pr = PRESET_POLITICIANS.find(x => x.id === opt.value);
        if (pr && ((pr.desc || '').toLowerCase().includes(q) || (pr.region || '').toLowerCase().includes(q))) return true;
        return false;
      });

      if (filtered.length === 0) {
        listEl.innerHTML = `<div style="padding:14px; text-align:center; color:var(--muted); font-size:12.5px;">Nessuna voce trovata per "${queryStr}".</div>`;
        return;
      }

      const partyCatalog = (game.parties && game.parties.length > 0) ? game.parties : INITIAL_PARTIES;

      listEl.innerHTML = filtered.map(({ opt, idx }) => {
        const isSel = opt.value === activeSelectElement.value && opt.value !== '';
        const isDis = opt.disabled;

        // Arricchimento grafico per Politici Reali (Setup) e Politici/Ministri (In-Game)
        const presetPol = PRESET_POLITICIANS.find(x => x.id === opt.value);
        const gamePol = POLITICIANS.find(x => x.id === opt.value);
        let badgeHtml = '';
        let subHtml = '';

        if (presetPol) {
          const pObj = partyCatalog.find(p => p.id === presetPol.partyId);
          const indM = !pObj ? getIndependentIdeologyMeta(presetPol.ideo ?? 2.0) : null;
          const col = pObj ? pObj.color : indM.solidColor;
          const short = pObj ? pObj.short : indM.shortBadge;
          const roleLbl = presetPol.role === 'secretary' ? '👑 Segretario' : (presetPol.role === 'member' ? '⚔️ Capocorrente' : `📄 ${indM.fullLabel}`);
          badgeHtml = `<span style="background:${col}26; color:${col}; border:1px solid ${col}88; padding:2px 7px; border-radius:6px; font-size:10.5px; font-weight:900; flex-shrink:0;">${short}</span>`;
          subHtml = `<div style="font-size:11px; color:var(--muted); margin-top:2px;">${roleLbl} • ${presetPol.region} • ${presetPol.desc || ''}</div>`;
        } else if (gamePol) {
          const pObj = partyCatalog.find(p => p.id === gamePol.partyId);
          const indM = !pObj ? getIndependentIdeologyMeta(gamePol) : null;
          const col = pObj ? pObj.color : indM.solidColor;
          const short = pObj ? pObj.short : indM.shortBadge;
          badgeHtml = `<span style="background:${col}26; color:${col}; border:1px solid ${col}88; padding:2px 7px; border-radius:6px; font-size:10.5px; font-weight:900; flex-shrink:0;">${short}</span>`;
          subHtml = `<div style="font-size:11px; color:var(--muted); margin-top:2px;">Età: ${gamePol.age}a • Competenza: <strong style="color:#34d399;">${gamePol.comp}/100</strong> • Reputazione: ${getPoliticianReputation(gamePol)}/100</div>`;
        }

        return `
          <div class="gs-opt-card ${isSel ? 'selected' : ''} ${isDis ? 'disabled' : ''}" onclick="${isDis ? '' : `pickGameSelectOptionIndex(${idx})`}">
            <div style="display:flex; align-items:flex-start; gap:9px; flex:1; min-width:0;">
              ${badgeHtml}
              <div style="flex:1; min-width:0;">
                <div style="font-weight:800; color:#fff; font-size:13px; line-height:1.3;">${opt.text}</div>
                ${subHtml}
              </div>
            </div>
            <span style="font-size:11px; font-weight:900; white-space:nowrap; color:${isSel ? 'var(--gold-lt)' : (isDis ? '#f87171' : '#38bdf8')};">
              ${isSel ? '✓ Selezionato' : (isDis ? '⛔ Già in carica' : 'Scegli →')}
            </span>
          </div>
        `;
      }).join('');
    }

export function filterGameSelectOptions(val) {
      renderGameSelectOptions(val);
    }

export function pickGameSelectOptionIndex(optIdx) {
      if (!activeSelectElement) return;
      const targetEl = activeSelectElement;
      const opt = targetEl.options[optIdx];
      if (!opt || opt.disabled) return;
      closeGameSelectModal();
      targetEl.selectedIndex = optIdx;
      targetEl.value = opt.value;
      targetEl.dispatchEvent(new Event('change', { bubbles: true }));
    }

export function pickGameSelectValue(val) {
      if (!activeSelectElement) return;
      const idx = Array.from(activeSelectElement.options).findIndex(o => o.value === val);
      if (idx >= 0) pickGameSelectOptionIndex(idx);
    }

export function closeGameSelectModal() {
      const modalBg = document.getElementById('gameSelectModalBg');
      if (modalBg) modalBg.classList.remove('open');
      activeSelectElement = null;
      queueMicrotask(syncSchedulerAfterModalChange);
    }

let activeModalMeta = { kind: 'info', eventKey: null };

export function updatePendingDecisionUI() {
      const bar = document.getElementById('pendingDecisionBar');
      const btnReopen = document.getElementById('btnReopenPendingDecision');
      const pending = hasPendingDecision() ? game.pendingDecision : null;
      if (bar) {
        bar.style.display = pending ? 'flex' : 'none';
      }
      if (btnReopen && pending) {
        const shortTitle = String(pending.title || 'Decisione istituzionale').replace(/<[^>]+>/g, '').trim();
        btnReopen.textContent = `⚠️ Decisione pendente: ${shortTitle} — Riapri`;
        btnReopen.title = `Riapri la finestra per risolvere: ${shortTitle}`;
      }
      [1, 7, 30].forEach(step => {
        const b = document.getElementById(`btnTime${step}`);
        if (!b) return;
        b.classList.toggle('is-blocked', Boolean(pending));
        b.setAttribute('aria-disabled', pending ? 'true' : 'false');
        b.title = pending
          ? 'Risolvi prima la decisione pendente per avanzare di data'
          : `Avanza di ${step} ${step === 1 ? 'giorno' : 'giorni'}`;
      });
    }

/* SCHEDA REFERENDARIA FAC-SIMILE: solo presentazione della cabina di voto referendaria.
   Riusa le azioni SÌ/NO già create dal motore (stessi onclick), cambia solo testo e aspetto. */
function rfEscape(s) {
  return String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}
function rfStripDecor(s) {
  return String(s ?? '')
    .replace(/\s*\([^)]*\)/g, '')
    .replace(/^[^A-Za-z\u00c0-\u00ff0-9\u2019']+/, '')
    .trim();
}
function rfLowerFirst(s) {
  const t = String(s ?? '');
  if (t.length > 1 && t[1] === t[1].toUpperCase() && /[A-Z]/.test(t[1])) return t; // sigle (NATO, IRPEF)
  return t.charAt(0).toLowerCase() + t.slice(1);
}
function buildReferendumFacsimileText(ref) {
  const meta = buildReferendumShortMeta(ref, game.lawStates);
  let subject = 'Referendum popolare';
  let question = meta.question;
  if (ref?.kind === 'constitutional') {
    const name = rfStripDecor(String(ref.title || '').split(':').slice(1).join(':')) || 'nuova forma di Stato';
    subject = `Legge costituzionale \u2014 Forma di Stato: ${name}`;
    question = `Approvate il testo della legge costituzionale concernente il passaggio dell\u2019ordinamento della Repubblica a \u00ab${name}\u00bb?`;
  } else if (ref?.kind === 'treaty' && ref.treatyType === 'eu') {
    subject = 'Trattato sull\u2019Unione Europea \u2014 Partecipazione dell\u2019Italia all\u2019Unione e all\u2019euro: Recesso';
  } else if (ref?.kind === 'treaty' && ref.treatyType === 'nato') {
    subject = 'Trattato del Nord Atlantico \u2014 Partecipazione dell\u2019Italia alla NATO: Recesso';
  } else if (ref?.lawId) {
    const law = HOT_LAWS.find(l => l.id === ref.lawId);
    const lawTitle = law ? String(law.title).replace(/^\d+\.\s*/, '') : '';
    const target = rfStripDecor(ref.targetLabel);
    subject = lawTitle ? (target ? `${lawTitle}: ${target}` : lawTitle) : (target || subject);
  }
  if (ref?.kind !== 'constitutional' && /^[A-Za-z\u00c0-\u00ff]+(?:are|ere|ire)\s/i.test(question)) {
    question = `Volete voi ${rfLowerFirst(question)}`;
  }
  if (!/[?]$/.test(question)) question += '?';
  return { subject, question };
}
function rfMarkSVG(word) {
  return `<svg viewBox="0 0 100 112" aria-hidden="true" focusable="false">
    <text x="50" y="94" text-anchor="middle" textLength="${word.length > 1 ? 84 : 50}" lengthAdjust="spacingAndGlyphs"
      font-family="'Bodoni 72', 'Bodoni MT', Didot, 'Times New Roman', serif" font-size="104" font-weight="400"
      fill="#ffffff" stroke="#111111" stroke-width="2.4" stroke-linejoin="round" paint-order="stroke">${word}</text>
  </svg>`;
}
function renderReferendumFacsimile(ref, actBox) {
  const bEl = document.getElementById('mBody');
  const btns = Array.from(actBox.querySelectorAll('.m-btn'));
  if (!bEl || btns.length !== 2) return;
  const { subject, question } = buildReferendumFacsimileText(ref);
  bEl.innerHTML = `<div class="rf-sheet">
    <div class="rf-box rf-head">Referendum popolare</div>
    <div class="rf-box rf-subject">${rfEscape(subject)}</div>
    <div class="rf-box rf-question">${rfEscape(question)}</div>
  </div>`;
  actBox.classList.remove('rf-voted');
  [['SI', 'S\u00cc'], ['NO', 'NO']].forEach(([word, spoken], i) => {
    const b = btns[i];
    const origFn = b.onclick;
    b.classList.add('rf-mark');
    b.innerHTML = rfMarkSVG(word);
    b.setAttribute('aria-label', `Vota ${spoken}`);
    b.onclick = (ev) => {
      if (actBox.classList.contains('rf-voted')) return;
      actBox.classList.add('rf-voted');
      b.classList.add('is-marked');
      setTimeout(() => { if (typeof origFn === 'function') origFn.call(b, ev); }, 240);
    };
  });
}

export function openModal(title, bodyHtml, actions, opts = {}) {
      const kind = opts?.kind || (opts?.pendingDecision ? 'decision' : 'info');
      const eventKey = opts?.eventKey || opts?.pendingDecision?.key || null;

      // Guardia anti-duplicato per eventi informativi già visti/risolti
      if (kind === 'info' && eventKey && isEventResolved(eventKey)) {
        return false;
      }

      if (kind === 'decision' && opts?.pendingDecision) {
        setPendingDecision(opts.pendingDecision, opts.reopenHandler || null);
      }

      activeModalMeta = { kind, eventKey };

      if (title !== undefined) {
        const tEl = document.getElementById('mTitle');
        if (tEl) tEl.innerHTML = title;
      }
      if (bodyHtml !== undefined) {
        const bEl = document.getElementById('mBody');
        if (bEl) bEl.innerHTML = bodyHtml;
      }
      const actBox = document.getElementById('mChoices');
      // Direttiva B.2 (1.9.8): se chiamata a 2 argomenti (title, bodyHtml) senza actions, forza sempre un pulsante Chiudi
      const effectiveActions = (title !== undefined && actions === undefined)
        ? [{ label: 'Chiudi', fn: () => closeModal({ markInfoResolved: kind === 'info', eventKey }) }]
        : actions;
      if (effectiveActions !== undefined && actBox) {
        actBox.innerHTML = '';
        (effectiveActions || [{ label: 'Chiudi', fn: () => closeModal({ markInfoResolved: kind === 'info', eventKey }) }]).forEach(a => {
          const b = document.createElement('button');
          b.className = 'm-btn';
          b.innerHTML = `<strong>${a.label}</strong>`;
          b.onclick = a.fn;
          actBox.appendChild(b);
        });
      }
      // Guardia anti-soft-lock (1.9.8): nessuna finestra modale può aprirsi con 0 pulsanti cliccabili
      if (actBox && actBox.querySelectorAll('button').length === 0) {
        const fallbackBtn = document.createElement('button');
        fallbackBtn.className = 'm-btn';
        fallbackBtn.innerHTML = '<strong>Chiudi</strong>';
        fallbackBtn.onclick = () => closeModal({ markInfoResolved: kind === 'info', eventKey });
        actBox.appendChild(fallbackBtn);
      }

      const bg = document.getElementById('modalBg');
      const dismissible = opts?.dismissible !== false;
      if (bg) {
        bg.dataset.dismissible = dismissible ? 'true' : 'false';
        bg.dataset.modalKind = kind;
      }
      const closeBtn = document.getElementById('mCloseBtn');
      if (closeBtn) closeBtn.style.display = dismissible ? '' : 'none';
      const tagEl = document.getElementById('mTag');
      const titleEl = document.getElementById('mTitle');
      const bannerEl = document.getElementById('mSurfaceBanner');
      const footerEl = document.getElementById('mSurfaceFooter');
      const rawTag = (tagEl?.textContent || '').trim();
      const rawTitle = (titleEl?.textContent || '').trim();
      const isGenericTag = /^(?:NOTIFICA|DISPACCIO ISTITUZIONALE)$/i.test(rawTag);
      const isWorldEvent = Boolean(document.getElementById('mBody')?.querySelector('.ev-choices-label'));
      const combined = `${rawTag} ${rawTitle}`;

      let surface = 'dispatch';
      let urgency = 'standard';

      if (isWorldEvent) {
        surface = 'dispatch';
        if (/CRISI|CADE IL GOVERNO|CROLLO|SFIDUCIA|GOLPE|CORTE D'ASSISE|EMERGENZA|ALLARME|DESTINO DI|MORTE|LUTTO|ATTENTATO|EVASIONE|ROTTURA/i.test(combined)) {
          urgency = 'crisis';
        } else if (/SCANDALO|INCHIESTA|INDAGINE|TANGENT|RIBELLIONE|SCISSIONE|TRANSFUG|POLEMICA|CONGRESSO NAZIONALE/i.test(combined)) {
          urgency = 'scandal';
        } else if (/TRIONFO|ACCOLTA|VITTORIA|SCARCERAZIONE|SBLOCC|SUPERATA/i.test(combined)) {
          urgency = 'success';
        } else {
          urgency = 'standard';
        }
      } else if (/DECRETO-LEGGE|DECRETO VARATO|DECRETO DITTATORIALE|LEGGE APPROVATA|DDL RESPINTO|VETO DEI CAPIGRUPPO|LEGGE DI BILANCIO|DIMISSIONI DA INCARICHI|GAZZETTA UFFICIALE/i.test(combined)) {
        surface = 'paper';
        if (isGenericTag && tagEl) tagEl.textContent = 'GAZZETTA UFFICIALE • ATTO FORMALE';
      } else if (/REFERENDUM|SCHEDA REFERENDARIA/i.test(combined)) {
        surface = 'ballot';
        if (isGenericTag && tagEl) tagEl.textContent = 'SCHEDA PER IL REFERENDUM POPOLARE';
      } else if (/ELEZION|SCRUTINIO|VIMINALE|CABINA ELETTORALE|FUMATA BIANCA|FUMATA NERA|HABEMUS PRAESIDENTEM|COMMISSIONE CONGRESSUALE|400 DEPUTATI|NUOVO PARLAMENTO/i.test(combined)) {
        surface = 'scoreboard';
        if (isGenericTag && tagEl) {
          tagEl.textContent = /CONGRESSO|SEGRETARIO NAZIONALE/i.test(combined)
            ? 'COMMISSIONE CONGRESSUALE • SPOGLIO'
            : (/QUIRINALE|PRESIDENTE DELLA REPUBBLICA|HABEMUS|FUMATA/i.test(combined)
              ? 'PARLAMENTO IN SEDUTA COMUNE • SCRUTINIO'
              : 'DIRETTA VIMINALE • SCRUTINIO');
        }
      } else if (/FORMAZIONE DEL GOVERNO|GIURAMENTO DEL GOVERNO|SCIOGLIMENTO DELLA RISERVA|CONSIGLIO DEI \d+ MINISTRI|VERIFICA PARLAMENTARE SUPERATA/i.test(combined)) {
        surface = 'palace';
        if (isGenericTag && tagEl) tagEl.textContent = 'PALAZZO CHIGI & QUIRINALE';
      } else if (/GUIDA UFFICIALE|GUIDA AGLI INDICATORI/i.test(combined)) {
        surface = 'dossier';
      } else {
        surface = 'dispatch';
        if (/CRISI|CADE IL GOVERNO|CROLLO|SFIDUCIA|GOLPE|CORTE D'ASSISE|EMERGENZA|ALLARME|DESTINO DI|MORTE|LUTTO|ATTENTATO|EVASIONE|ROTTURA/i.test(combined)) {
          urgency = 'crisis';
        } else if (/SCANDALO|INCHIESTA|INDAGINE|TANGENT|RIBELLIONE|SCISSIONE|TRANSFUG|POLEMICA|CONGRESSO NAZIONALE/i.test(combined)) {
          urgency = 'scandal';
        } else if (/TRIONFO|ACCOLTA|VITTORIA|SCARCERAZIONE|SBLOCC|SUPERATA/i.test(combined)) {
          urgency = 'success';
        } else {
          urgency = 'standard';
        }
      }

      if (bg) {
        bg.dataset.surface = surface;
        bg.dataset.urgency = urgency;
      }

      // Configurazione riquadri fisici SÌ / NO sulla scheda elettorale referendaria
      if (actBox) {
        const btns = Array.from(actBox.querySelectorAll('.m-btn'));
        if (surface === 'ballot' && btns.length === 2) {
          const b0 = btns[0].textContent || '';
          const b1 = btns[1].textContent || '';
          if (/(?:^|[^A-Za-zà-ÿ])S[ÌI](?:$|[^A-Za-zà-ÿ])/i.test(b0) && /(?:^|[^A-Za-zà-ÿ])NO(?:$|[^A-Za-zà-ÿ])/i.test(b1)) {
            actBox.classList.add('ballot-yn-grid');
            btns[0].setAttribute('data-ballot-box', 'SÌ');
            btns[1].setAttribute('data-ballot-box', 'NO');
          } else {
            actBox.classList.remove('ballot-yn-grid');
            btns.forEach(btn => btn.removeAttribute('data-ballot-box'));
          }
        } else {
          actBox.classList.remove('ballot-yn-grid');
          btns.forEach(btn => btn.removeAttribute('data-ballot-box'));
        }
      }

      // Cabina di voto referendaria: scheda fac-simile
      const isRefFacsimile = Boolean(surface === 'ballot'
        && actBox && actBox.classList.contains('ballot-yn-grid')
        && opts?.pendingDecision?.reopenType === 'referendum_vote');
      if (bg) bg.dataset.facsimile = isRefFacsimile ? '1' : '';
      if (actBox && !isRefFacsimile) actBox.classList.remove('rf-voted');
      if (isRefFacsimile) renderReferendumFacsimile(opts.pendingDecision.payload?.ref, actBox);

      // Banner e Footer polimorfici
      if (bannerEl && isRefFacsimile) {
        bannerEl.innerHTML = '';
      } else if (bannerEl) {
        const dateStr = fmtDate(game.date);
        if (surface === 'paper') {
          bannerEl.innerHTML = `<div class="gu-banner">
            ${getRepublicSealSVG('#785616', 38)}
            <div class="gu-banner-txt">
              <div class="gu-banner-title">REPUBBLICA ITALIANA • GAZZETTA UFFICIALE</div>
              <div class="gu-banner-sub">Serie Generale — Atto n. ${game.turn}/${game.date.getFullYear()} • ${dateStr}</div>
            </div>
          </div>`;
        } else if (surface === 'ballot') {
          bannerEl.innerHTML = `<div class="ballot-banner">
            <div>
              <div class="ballot-banner-title">SCHEDA PER IL REFERENDUM POPOLARE</div>
              <div class="ballot-banner-sub">REPUBBLICA ITALIANA • MINISTERO DELL'INTERNO • ${dateStr.toUpperCase()}</div>
            </div>
            ${getOfficialStampSVG('SEZIONE', 'ELETTORALE', 'rgba(30,58,138,0.72)')}
          </div>`;
        } else if (surface === 'scoreboard') {
          const sbContext = /CONGRESSO|SEGRETARIO NAZIONALE/i.test(combined)
            ? 'COMMISSIONE CONGRESSUALE • SPOGLIO DELEGATI'
            : (/QUIRINALE|PRESIDENTE DELLA REPUBBLICA|HABEMUS|FUMATA/i.test(combined)
              ? 'PARLAMENTO IN SEDUTA COMUNE • SCRUTINIO QUIRINALE'
              : 'DIRETTA VIMINALE • MARATONA ELETTORALE');
          bannerEl.innerHTML = `<div class="scoreboard-banner">
            <div class="scoreboard-tricolor"></div>
            <div class="scoreboard-bar">
              <span class="live-pill"><span class="live-dot"></span>SPOGLIO LIVE</span>
              <span>${sbContext}</span>
              <span>${dateStr.toUpperCase()}</span>
            </div>
          </div>`;
        } else if (surface === 'palace') {
          bannerEl.innerHTML = `<div class="palace-banner">
            ${getRepublicSealSVG('#d4af37', 34)}
            <div style="text-align:center;">
              <div style="font-family:'Cinzel',serif; font-size:12.5px; font-weight:900; letter-spacing:1.2px;">PRESIDENZA DELLA REPUBBLICA &amp; PALAZZO CHIGI</div>
              <div style="font-size:10px; color:#cbd5e1; letter-spacing:0.6px;">ATTO ISTITUZIONALE SOLENNE • ${dateStr.toUpperCase()}</div>
            </div>
          </div>`;
        } else if (surface === 'dispatch') {
          const urgLabel = urgency === 'crisis' ? 'FLASH • ALLERTA CRISI' : (urgency === 'scandal' ? 'URGENTE • INCHIESTA & DOSSIER' : (urgency === 'success' ? 'DISPACCIO • ESITO FAVOREVOLE' : 'TELESCRIVENTE • DISPACCIO POLITICO'));
          bannerEl.innerHTML = `<div class="dispatch-banner urg-${urgency}">
            <span><span class="dispatch-dot"></span>${urgLabel}</span>
            <span>ROMA, ${dateStr.toUpperCase()} • GIORNO ${game.turn}</span>
          </div>`;
        } else {
          bannerEl.innerHTML = '';
        }
      }

      if (footerEl) {
        if (surface === 'paper') {
          footerEl.innerHTML = `<div class="gu-footer">
            ${getOfficialStampSVG('VISTO', 'GUARDASIGILLI', 'rgba(153,27,27,0.72)')}
            <div class="gu-signatures">
              <div><em>Dato a Roma, addì ${fmtDate(game.date)}</em></div>
              <div>Il Presidente della Repubblica: <strong>${game.president?.name || 'N/D'}</strong></div>
              <div>Il Presidente del Consiglio: <strong>${game.currentPM || 'N/D'}</strong></div>
            </div>
          </div>`;
        } else {
          footerEl.innerHTML = '';
        }
      }

      if (bg) bg.classList.add('open');
      onBlockingModalOpened();
      updatePendingDecisionUI();
      return true;
    }

export function closeModal(opts = {}) {
      const bg = document.getElementById('modalBg');
      if (bg) bg.classList.remove('open');
      setDraftIsReshuffle(false);
      const tagEl = document.getElementById('mTag');
      if (tagEl) tagEl.textContent = 'DISPACCIO ISTITUZIONALE';
      if (opts && opts.resolveDecision === true) {
        clearPendingDecision(opts.eventKey || activeModalMeta.eventKey);
      } else if (opts && opts.markInfoResolved === true && (opts.eventKey || activeModalMeta.eventKey)) {
        markEventResolved(opts.eventKey || activeModalMeta.eventKey);
      }
      activeModalMeta = { kind: 'info', eventKey: null };
      updatePendingDecisionUI();
      queueMicrotask(syncSchedulerAfterModalChange);
    }

export function dismissActiveModal() {
      const bg = document.getElementById('modalBg');
      if (!bg || !bg.classList.contains('open')) return false;
      if (bg.dataset.dismissible === 'false') return false;
      // Chiudere una finestra (X / click fuori / Escape) non avanza MAI la data e non risolve MAI una decisione pendente.
      if (activeModalMeta.kind === 'info' && activeModalMeta.eventKey) {
        markEventResolved(activeModalMeta.eventKey);
      }
      closeModal();
      return true;
    }

export function setTicker(txt) {
      const el = document.getElementById('tickerTxt');
      if (el) el.innerText = txt;
    }

function inferFeedTarget(rawHtml) {
      const plain = String(rawHtml || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      const low = plain.toLowerCase();
      if (!low) return null;

      if (/rebibbia|detenut|scarceraz|esilio|latitanza|amnistia|diaspora/.test(low)) {
        return { tab: 'tActions' };
      }
      if (/ritiro dalla vita politica|modalità spettatore|dimissioni irrevocabili/.test(low)) {
        return { tab: 'tPersonalCard' };
      }
      if (/referendum|scheda referendaria|quorum|\bddl\b|disegno di legge|legge approvata|moratoria/.test(low)) {
        return { tab: 'tLaws' };
      }
      const matchedReg = FALLBACK_REGIONS.find(r => low.includes(r.id.toLowerCase()));
      if (matchedReg || /regione |governatore|giunta regionale|conferenza stato-regioni|sedi provinciali|radicamento/.test(low)) {
        return { tab: 'tMap', regId: matchedReg ? matchedReg.id : null };
      }
      if (/bruxelles|\bbce\b|\bpnrr\b|italexit|\bnato\b|patto atlantico|sanzioni|diploma|vertice con /.test(low)) {
        return { tab: 'tForeign' };
      }
      if (/legge di bilancio|spread|deficit|debito|\bpil\b|decreto-legge|salva-conti|ordinamento costituzionale|golpe|colpo di stato|rischio rivolta/.test(low)) {
        return { tab: 'tGov' };
      }
      if (/governo |palazzo chigi|ministr|vicepremier|rimpasto|cencelli/.test(low)) {
        return { tab: 'tMin' };
      }
      if (/quirinale|presidente della repubblica|montecitorio|palazzo madama|senato|camera|scrutinio/.test(low)) {
        return { tab: 'tParl' };
      }
      if (/congresso|corrente|capicorrente|scissione|costituente/.test(low)) {
        return { tab: 'tCongress', indFallback: 'tPersonalCard' };
      }
      if (/coalizione|alleanz|veto|disgelo|transfughismo/.test(low)) {
        return { tab: 'tCoal', indFallback: 'tJoinParty' };
      }
      if (/tesoreria|raccolti \+€|donazioni|tesseramento/.test(low)) {
        return { tab: 'tTreasury' };
      }
      if (/duello tv|rai 1|piazza san giovanni|conferenza programmatica/.test(low)) {
        return { tab: 'tComm', indFallback: 'tActions' };
      }
      if (/sondaggi|elezioni politiche|urne/.test(low)) {
        return { tab: 'tPanoramica' };
      }
      if (/inizia la carriera politica/.test(low)) {
        return { tab: 'tPersonalCard' };
      }
      return null;
    }

export function addFeed(html, type = '') {
      const box = document.getElementById('feedBox');
      if (!box) return;
      const d = document.createElement('div');
      const allowed = type === 'ok' || type === 'cr' || type === 'ai' ? ` ${type}` : '';
      const target = inferFeedTarget(html);
      d.className = `f-item${allowed}${target ? ' f-item-clickable' : ''}`;
      d.innerHTML = `<div class="f-date">${fmtDate(game.date)}</div><div>${html}</div>`;
      if (target) {
        d.addEventListener('click', (ev) => {
          if (ev.target && ev.target.closest && ev.target.closest('.pol-click-link, button, a')) return;
          if (target.regId) game.selectedMapRegion = target.regId;
          const resolvedTab = (target.indFallback && isPlayerIndLike()) ? target.indFallback : target.tab;
          showTab(resolvedTab);
        });
      }
      box.prepend(d);
      while (box.children && box.children.length > 120 && typeof box.removeChild === 'function') {
        box.removeChild(box.lastElementChild || box.children[box.children.length - 1]);
      }
      const badgeEl = document.getElementById('ansaCountBadge');
      if (badgeEl && box.children) badgeEl.textContent = String(box.children.length);
    }

// PUNTO 10 (1.9.1): RICERCA GLOBALE LIVE DI POLITICI E PARTITI
function _normSearch(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

const GLOBAL_SEARCH_HISTORY_KEY = 'montecitorio_search_history_v1';

function _getGlobalSearchHistory() {
  try {
    const raw = localStorage.getItem(GLOBAL_SEARCH_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 3) : [];
  } catch (_) {
    return [];
  }
}

export function recordGlobalSearchHistory(kind, id, label) {
  if (!kind || !id) return;
  const cleanLabel = String(label || id).trim();
  const prev = _getGlobalSearchHistory().filter(item => !(item && item.kind === kind && item.id === id));
  const next = [{ kind, id, label: cleanLabel }, ...prev].slice(0, 3);
  try {
    localStorage.setItem(GLOBAL_SEARCH_HISTORY_KEY, JSON.stringify(next));
  } catch (_) {}
}

export function openGlobalSearchItem(kind, id, label) {
  recordGlobalSearchHistory(kind, id, label);
  clearGlobalSearch();
  if (kind === 'party') openPartyInspectorModal(id);
  else if (kind === 'pol') openPoliticianCardModal(id);
}

function renderGlobalSearchHistoryDropdown() {
  const drop = document.getElementById('globalSearchResults');
  if (!drop) return;
  const history = _getGlobalSearchHistory();
  if (!history.length) {
    drop.innerHTML = '';
    drop.style.display = 'none';
    return;
  }
  const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const safeAttr = (s) => String(s ?? '').replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '&quot;');
  let html = `<div class="gs-section-hdr">Cronologia recente</div>`;
  html += history.map(item => {
    const isParty = item.kind === 'party';
    const pt = isParty ? (game.parties || []).find(x => x.id === item.id) : null;
    const pol = !isParty ? POLITICIANS.find(x => x.id === item.id) : null;
    const logo = isParty
      ? `<span class="gs-res-logo">${pt ? (pt.customLogoCfg ? renderCustomPartyLogoSVG(pt.customLogoCfg, pt.short, pt.color) : getPartySVG(pt.id, pt.short, pt.color)) : '🏛️'}</span>`
      : `<span class="gs-res-avatar">${pol?.gender === 'F' ? '👩‍💼' : '👨‍💼'}</span>`;
    const sub = isParty
      ? (pt ? `${Number(pt.poll || 0).toFixed(1)}% • ${pt.seats || 0} seggi` : 'Partito')
      : (pol ? `${getPoliticianAge(pol)}a${pol.region ? ` • ${esc(pol.region)}` : ''}` : 'Politico');
    const colorStyle = isParty && pt ? ` style="color:${readablePartyColor(pt.color)};"` : '';
    const displayLabel = isParty && pt ? `${pt.name} (${pt.short})` : (pol ? pol.name : item.label);
    return `
      <button type="button" class="gs-res-item" onclick="openGlobalSearchItem('${safeAttr(item.kind)}','${safeAttr(item.id)}','${safeAttr(displayLabel)}')">
        ${logo}
        <span class="gs-res-main">
          <strong${colorStyle}>${esc(displayLabel)}</strong>
          <small>${sub}</small>
        </span>
        <span class="gs-res-kind${isParty ? '' : ' gs-res-pol'}">${isParty ? 'PARTITO' : 'POLITICO'}</span>
      </button>
    `;
  }).join('');
  drop.innerHTML = html;
  drop.style.display = 'block';
}

export function clearGlobalSearch() {
  const inp = document.getElementById('globalSearchInput');
  const clearBtn = document.getElementById('globalSearchClear');
  const drop = document.getElementById('globalSearchResults');
  if (inp) inp.value = '';
  if (clearBtn) clearBtn.style.display = 'none';
  if (drop) {
    drop.innerHTML = '';
    drop.style.display = 'none';
  }
}

export function onGlobalSearchInput(rawVal) {
  const drop = document.getElementById('globalSearchResults');
  const clearBtn = document.getElementById('globalSearchClear');
  const q = _normSearch(rawVal);
  if (clearBtn) clearBtn.style.display = q.length > 0 ? 'inline-flex' : 'none';
  if (!drop) return;
  if (!q) {
    renderGlobalSearchHistoryDropdown();
    return;
  }

  const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const safeAttr = (s) => String(s ?? '').replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '&quot;');
  const partyMatches = (game.parties || [])
    .filter(pt => pt && (_normSearch(pt.name).includes(q) || _normSearch(pt.short).includes(q)))
    .sort((a, b) => {
      const aStarts = _normSearch(a.name).startsWith(q) || _normSearch(a.short).startsWith(q) ? 1 : 0;
      const bStarts = _normSearch(b.name).startsWith(q) || _normSearch(b.short).startsWith(q) ? 1 : 0;
      if (bStarts !== aStarts) return bStarts - aStarts;
      return (b.poll || 0) - (a.poll || 0);
    });

  const polMatches = POLITICIANS
    .filter(pol => pol && pol.name && _normSearch(pol.name).includes(q))
    .sort((a, b) => {
      const na = _normSearch(a.name);
      const nb = _normSearch(b.name);
      const aStarts = na.startsWith(q) || na.split(/\s+/).some(w => w.startsWith(q)) ? 1 : 0;
      const bStarts = nb.startsWith(q) || nb.split(/\s+/).some(w => w.startsWith(q)) ? 1 : 0;
      if (bStarts !== aStarts) return bStarts - aStarts;
      return (getPoliticianReputation(b) + (b.comp || 70)) - (getPoliticianReputation(a) + (a.comp || 70));
    });

  const shownParties = partyMatches.slice(0, 8);
  const shownPols = polMatches.slice(0, 18);

  if (shownParties.length === 0 && shownPols.length === 0) {
    drop.innerHTML = `<div class="gs-empty">Nessun politico o partito trovato per "<strong>${esc(rawVal)}</strong>".</div>`;
    drop.style.display = 'block';
    return;
  }

  let html = '';
  if (shownParties.length > 0) {
    html += `<div class="gs-section-hdr">Partiti (${partyMatches.length})</div>`;
    html += shownParties.map(pt => `
      <button type="button" class="gs-res-item" onclick="openGlobalSearchItem('party','${safeAttr(pt.id)}','${safeAttr(pt.name + ' (' + pt.short + ')')}')">
        <span class="gs-res-logo">${pt.customLogoCfg ? renderCustomPartyLogoSVG(pt.customLogoCfg, pt.short, pt.color) : getPartySVG(pt.id, pt.short, pt.color)}</span>
        <span class="gs-res-main">
          <strong style="color:${pt.color};">${esc(pt.name)} <span class="gs-res-short">(${esc(pt.short)})</span></strong>
          <small>${esc(pt.area || '')} • ${Number(pt.poll || 0).toFixed(1)}% • ${pt.seats || 0} seggi</small>
        </span>
        <span class="gs-res-kind">PARTITO</span>
      </button>
    `).join('');
  }
  if (shownPols.length > 0) {
    html += `<div class="gs-section-hdr">Politici (${polMatches.length}${polMatches.length > shownPols.length ? ` — mostrati ${shownPols.length}` : ''})</div>`;
    html += shownPols.map(pol => {
      const curPid = (game.politicianPartyMap && game.politicianPartyMap[pol.id]) ? game.politicianPartyMap[pol.id] : pol.partyId;
      const pt = (game.parties || []).find(x => x.id === curPid);
      const isSittingPres = Boolean(game.stateForm !== 'presidenziale' && normPolName(pol.name) === normPolName(game.president?.name));
      const indMeta = !pt ? getIndependentIdeologyMeta(pol) : null;
      const pColor = pt?.color || indMeta.readableColor;
      const pLabel = pt ? pt.short : `${indMeta.fullLabel} (${indMeta.shortBadge})${isSittingPres ? ' · Pres. Repubblica' : ''}`;
      const ageTxt = getPoliticianAge(pol);
      const statusTag = pol.isDeceased ? ` • [Scomparso${pol.deceasedYear ? ` nel ${pol.deceasedYear}` : ''}]` : (pol.isRetiredPol ? ' • [Ritirato]' : '');
      return `
        <button type="button" class="gs-res-item" onclick="openGlobalSearchItem('pol','${safeAttr(pol.id)}','${safeAttr(pol.name)}')">
          <span class="gs-res-avatar" style="border-color:${pColor};">${pol.gender === 'F' ? '👩‍💼' : '👨‍💼'}</span>
          <span class="gs-res-main">
            <strong>${esc(pol.name)}</strong>
            <small><span style="color:${pColor}; font-weight:700;">${esc(pLabel)}</span> • ${pol.region ? esc(pol.region) : 'Nazionale'} • ${ageTxt}a${statusTag}</small>
          </span>
          <span class="gs-res-kind gs-res-pol">POLITICO</span>
        </button>
      `;
    }).join('');
  }
  drop.innerHTML = html;
  drop.style.display = 'block';
}

export function initGlobalSearchEngine() {
  if (typeof document === 'undefined' || document._montecitorioGlobalSearchBound) return;
  document._montecitorioGlobalSearchBound = true;
  const wrapEl = document.getElementById('globalSearchWrap');
  if (wrapEl) {
    wrapEl.addEventListener('mouseenter', () => {
      const inp = document.getElementById('globalSearchInput');
      if (!inp || !inp.value.trim()) {
        renderGlobalSearchHistoryDropdown();
      }
    });
    wrapEl.addEventListener('mouseleave', () => {
      const inp = document.getElementById('globalSearchInput');
      const drop = document.getElementById('globalSearchResults');
      if (drop && inp && !inp.value.trim() && document.activeElement !== inp) {
        drop.style.display = 'none';
      }
    });
  }
  document.addEventListener('click', (ev) => {
    const wrap = document.getElementById('globalSearchWrap');
    const drop = document.getElementById('globalSearchResults');
    if (wrap && drop && !wrap.contains(ev.target)) {
      drop.style.display = 'none';
    }
  });
  document.addEventListener('keydown', (ev) => {
    if (ev.code === 'Space' && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
      const t = ev.target;
      const tag = t && t.tagName ? t.tagName.toUpperCase() : '';
      const isEditable = Boolean(tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON' || t?.isContentEditable);
      const setupEl = document.getElementById('setupView');
      const inSetup = Boolean(setupEl && setupEl.style.display !== 'none' && setupEl.style.display !== '');
      if (!isEditable && !inSetup && !isAnyBlockingModalOpen() && !hasPendingDecision()) {
        ev.preventDefault();
        toggleTimePlayPause();
        return;
      }
    }
    if (ev.key !== 'Escape') return;
    if (document.getElementById('gameSelectModalBg')?.classList.contains('open')) {
      closeGameSelectModal();
      return;
    }
    const drop = document.getElementById('globalSearchResults');
    if (drop && drop.style.display === 'block') {
      clearGlobalSearch();
      return;
    }
    if (document.getElementById('politicianModalBg')?.classList.contains('open')) {
      closePoliticianModal();
      return;
    }
    if (document.getElementById('partyInspectorModalBg')?.classList.contains('open')) {
      closePartyInspectorModal();
      return;
    }
    if (document.getElementById('modalBg')?.classList.contains('open')) {
      dismissActiveModal();
      return;
    }
    if (activeOverlayTab !== null) {
      closeOverlayWindow();
    }
  });
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    let panResizeTimer = 0;
    window.addEventListener('resize', () => {
      if (activeOverlayTab !== 'tPanoramica') return;
      if (panResizeTimer) clearTimeout(panResizeTimer);
      panResizeTimer = setTimeout(() => {
        if (activeOverlayTab === 'tPanoramica') {
          _lastPanoramicaSig = '';
          renderPanoramicaTab();
        }
      }, 120);
    });
  }
}

export function setMobileZone(zone, btnEl) {
      document.body.classList.remove('mob-view-main', 'mob-view-polls', 'mob-view-news');
      document.body.classList.add('mob-view-' + zone);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }


