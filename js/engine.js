// =========================================================================
// MONTECITORIO - js/engine.js
// Motore di Simulazione, Turni, Economia, Politica, Elezioni ed Eventi
// =========================================================================

import {
  BLOCS,
  DOSSIERS,
  DOSSIER_COMPASS_WEIGHTS,
  HISTORICAL_PREMIER_PREGAME_COUNTS,
  FALLBACK_REGIONS,
  INITIAL_PARTIES,
  HOT_LAWS,
  FOREIGN_POWERS,
  STATE_FORMS,
  PRES_CANDIDATES,
  MINISTRIES,
  POLITICIANS,
  BILLS,
  WORLD_EVENTS,
  NEW_FIRST_NAMES,
  NEW_LAST_NAMES,
  EXEC_DECREES,
  DISTINCT_PALETTE,
  SPLIT_POOLS,
  REALISTIC_MOVEMENT_CATALOG,
  generateRealisticPartyIdentity,
  generateRealisticCoalitionName,
  generateSpecificCoalitionName,
  COALITION_NAME_POOLS,
  COALITION_BAND_ORDER,
  REGIONAL_SPLIT_NAMES,
  getCoalitionNameBand,
  validateCoalitionNameColors,
  getCoalitionIdeoBand,
  getPartyMaxNationalPoll,
  getAlignmentMeta,
  REGIONAL_PROFILES,
  INITIAL_GOVERNORS,
  getPartySVG,
  STANCE_LABELS,
  LOGO_COLORS,
  LOGO_RINGS,
  LOGO_BANNERS,
  LOGO_SYMBOLS,
  renderCustomPartyLogoSVG,
  readablePartyColor,
  POLL_SYMP_EXPONENT,
  applyPersistentPollDelta,
  getDefaultFlagshipIssuesForParty
} from './data.js';

import {
  game,
  charMode,
  selectedStartPartyId,
  draftCabinet, setDraftCabinet,
  draftSenateId, setDraftSenateId,
  draftChamberId, setDraftChamberId,
  draftGovParties, setDraftGovParties,
  draftPMName, setDraftPMName,
  draftCoalKey, setDraftCoalKey,
  draftIsReshuffle, setDraftIsReshuffle,
  registerNewSwornCabinet,
  registerNewPresidentTerm,
  isActingPresidentSupplente,
  getPersonPresidentialTermsServed,
  markCurrentCabinetCollapsed,
  getCurrentGovernmentDisplayLabel,
  getP,
  getCoalName,
  hasUsedTurnAction,
  useTurnAction,
  adjAllySat,
  ensurePlayerInPoliticians,
  getPlayerMinistry,
  getPlayerGovernorship,
  getPersonCurrentOffice,
  syncCabinetWithSupportingParties,
  enforceSingleOfficeRule,
  vacateOfficesForPresident,
  getQuirinaleCandidacyBlockingOffices,
  isSemestreBianco,
  getPoliticiansForParty,
  getPoliticianById,
  getPartyIdeoScore,
  getIdeoLabel,
  computePartyDrift,
  computeStructuralDeficit,
  getPairRel,
  adjPairRel,
  setBetrayal,
  getBetrayal,
  recalcDynamicVetoes,
  fmtDate,
  recordPoliticianHistory,
  syncPartyNameWithLeader,
  syncAllPoliticianCareersWithCurrentState,
  resignPlayerOffice,
  getPlayerOfficesList,
  buildOfficeLookupMap,
  invalidatePoliticianCache,
  normPolName,
  cleanPolDisplayName,
  syncPlayerFlagshipIssues,
  computeAgeAtDate,
  ensureBirthDateOnEntity,
  getPoliticianAge,
  isRegionalParty,
  isClosedRegionalParty,
  qualifiesByRegionalConcentration,
  classifyPartyMacroBloc,
  isRelevantBlocParty,
  getPartyBlocWeight,
  evaluateBroadBlocCoalitionName,
  cleanupOrphanPartyReferences,
  hasRealInstitutionalOrRegionalBase,
  syncDerivedAgesInState,
  reconcilePlayerPartyLeadership,
  getEffectivePoliticianPartyId,
  isPlayerPolitician,
  isPoliticianActive,
  detachPlayerFromParty,
  ensurePoliticianCompassState,
  getPoliticianCurrentCompass,
  computeStancesCompass2D,
  shiftPoliticianCompass,
  applyTargetVoteCompassShift,
  buildReferendumShortMeta,
  formatReferendumRibbon,
  classifyIndependentCompassArea,
  getIndependentIdeologyMeta,
  getPresidentIdeologyMeta,
  isIndependentGovernor,
  getGovernorVisualMeta,
  syncGovernorsPartyAffiliation,
  recordInstitutionalMemory,
  getActiveInstitutionalCooldownRecord,
  isBlockedByInstitutionalCooldown,
  clearPoliticalCooldownsAfterElectionWin,
  isExtremeParty,
  getPartyFamilyKey,
  computeLeadershipSuitabilityScore,
  selectBestPartyLeaderCandidate,
  recordOutgoingPremierForCabinetBan,
  advanceGovernmentIndexOnNewCabinet,
  isExcludedAsRecentExPremierFromCabinet,
  getRegionalCandidacyBlockReason,
  clearIncompatibleRegionalCustomCandidates,
  getPartyCabinetMinisters,
  isPlayerCoalitionMajoritySecretary,
  setPendingDecision,
  clearPendingDecision,
  markEventResolved,
  isEventResolved,
  hasPendingDecision,
  getPendingDecisionReopenHandler,
  getPoliticianBiographyHistory,
  isVicePremier,
  getPlayerPartyRoleLabel,
  recordRegionalTermForPerson,
  getRegionalTermsServedByPerson,
  syncRegionalTermsHistoryFromState,
  computeInitialReputation,
  getPoliticianReputation,
  getReputationTier,
  adjustPlayerReputation,
  markPlayerPoliticalActivity,
  recordPoliticianPartyChange,
  MAX_PERSONAL_FUNDS_K,
  applyFundsDelta,
  enforceFundsCap,
  notifyGame
} from './state.js';

// Safe UI bridge delegators
const addFeed = (msg, type) => (typeof window !== 'undefined' && window.addFeed ? window.addFeed(msg, type) : console.log(msg));
const setTicker = (msg) => (typeof window !== 'undefined' && window.setTicker ? window.setTicker(msg) : null);
const openModal = (...args) => (typeof window !== 'undefined' && window.openModal ? window.openModal(...args) : null);
const closeModal = (...args) => (typeof window !== 'undefined' && window.closeModal ? window.closeModal(...args) : null);
const updateAllUI = () => (typeof window !== 'undefined' && window.updateAllUI ? window.updateAllUI() : null);
const showTab = (...args) => (typeof window !== 'undefined' && window.showTab ? window.showTab(...args) : null);
const renderMinTab = () => (typeof window !== 'undefined' && window.renderMinTab ? window.renderMinTab() : null);

// DIMENSIONAMENTO DINAMICO ROSTER (Direttiva B.1 — 1.9.8): copre 20 regioni + governatori + ministri Cencelli + margine quadri liberi
export function computeRequiredPartyRosterSize(pt) {
  if (!pt || pt.id === 'ind' || pt.id === 'tech') return 20;
  const govHeld = Object.values(game.governors || {}).filter(g => g && g.partyId === pt.id).length;
  const natOfficesHeld =
    Object.values(game.cabinet || {}).filter(m => m && getEffectivePoliticianPartyId(m) === pt.id).length +
    (game.senatePres && getEffectivePoliticianPartyId(game.senatePres) === pt.id ? 1 : 0) +
    (game.chamberPres && getEffectivePoliticianPartyId(game.chamberPres) === pt.id ? 1 : 0);
  const weightPct = Math.max(Number(pt.poll) || 0, ((Number(pt.seats) || 0) / 400) * 100);
  const expectedCencelliSlots = Math.ceil((weightPct / 100) * 17) + (weightPct >= 18 ? 2 : 0);
  const baseRequired = Math.max(20, govHeld + Math.max(natOfficesHeld, expectedCencelliSlots) + 6);
  return Math.min(46, baseRequired);
}

function fnv1aHash(str) {
  let h = 2166136261;
  const s = String(str || '');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// GARANZIA STRUTTURALE 1.9.5 + 1.9.8 + 1.12 (Direttiva E.3): copertura regionale con tetto opzionale per distribuzione mensile
export function ensurePartyRegionalCoverage(partyId = null, opts = {}) {
  const maxPerParty = Number.isFinite(opts?.maxPerParty) ? Math.max(1, opts.maxPerParty) : Infinity;
  const targets = (partyId && partyId !== 'ind' && partyId !== 'tech')
    ? [(game.parties || []).find(p => p.id === partyId)].filter(Boolean)
    : (game.parties || []).filter(p => p && p.id !== 'ind');
  let added = 0;
  for (const pt of targets) {
    let partyAdded = 0;
    const activePols = POLITICIANS.filter(pol =>
      isPoliticianActive(pol) && getEffectivePoliticianPartyId(pol) === pt.id
    );
    const secNorm = normPolName(pt.leader);
    if (isRegionalParty(pt)) {
      const homeReg = pt.regionalBase.regId;
      let curActive = [...activePols];
      let freeCadres = curActive.filter(pol => !isPlayerPolitician(pol) && normPolName(pol.name) !== secNorm && !getPersonCurrentOffice(pol));
      while (curActive.length < 8 && (partyAdded < maxPerParty || freeCadres.length === 0)) {
        const np = generateNewPolitician(pt.id, { pushToRoster: true, region: homeReg, minAge: 34, maxAge: 58 });
        curActive.push(np);
        freeCadres.push(np);
        added++; partyAdded++;
      }
      while (freeCadres.length < 4 && curActive.length < 18 && (partyAdded < maxPerParty || freeCadres.length === 0)) {
        const np = generateNewPolitician(pt.id, { pushToRoster: true, region: homeReg, minAge: 34, maxAge: 58 });
        curActive.push(np);
        freeCadres.push(np);
        added++; partyAdded++;
      }
      continue;
    }
    const covered = new Set(activePols.map(pol => pol.region).filter(Boolean));
    for (const r of FALLBACK_REGIONS) {
      if (partyAdded >= maxPerParty && activePols.length >= 6) break;
      if (!covered.has(r.id)) {
        generateNewPolitician(pt.id, { pushToRoster: true, region: r.id });
        covered.add(r.id);
        added++; partyAdded++;
      }
    }
    // B1 (1.9.8): garantisce copertura proporzionata a peso/governatori/Cencelli e almeno 4 quadri liberi da cariche (cap 48)
    const reqSize = computeRequiredPartyRosterSize(pt);
    let curActive = POLITICIANS.filter(pol =>
      isPoliticianActive(pol) && getEffectivePoliticianPartyId(pol) === pt.id
    );
    let freeCadres = curActive.filter(pol => !isPlayerPolitician(pol) && normPolName(pol.name) !== secNorm && !getPersonCurrentOffice(pol));
    while (curActive.length < reqSize && (partyAdded < maxPerParty || freeCadres.length === 0)) {
      const regionPick = FALLBACK_REGIONS[curActive.length % FALLBACK_REGIONS.length].id;
      const np = generateNewPolitician(pt.id, { pushToRoster: true, region: regionPick, minAge: 34, maxAge: 58 });
      curActive.push(np);
      freeCadres.push(np);
      added++; partyAdded++;
    }
    while (freeCadres.length < 4 && curActive.length < 48 && (partyAdded < maxPerParty || freeCadres.length === 0)) {
      const regionPick = FALLBACK_REGIONS[(curActive.length + freeCadres.length) % FALLBACK_REGIONS.length].id;
      const np = generateNewPolitician(pt.id, { pushToRoster: true, region: regionPick, minAge: 34, maxAge: 58 });
      curActive.push(np);
      freeCadres.push(np);
      added++; partyAdded++;
    }
  }
  if (added > 0) invalidatePoliticianCache();
  return added;
}

export function ensureTechPoolMinimum(minCount = 18) {
  const aliveTech50 = POLITICIANS.filter(p =>
    getEffectivePoliticianPartyId(p) === 'tech' &&
    isPoliticianActive(p, { excludePlayer: true }) &&
    getPoliticianAge(p) >= 50
  );
  let needed = Math.max(0, minCount - aliveTech50.length);
  while (needed > 0) {
    const tPol = generateNewPolitician('tech', { pushToRoster: true, minAge: 52, maxAge: 68 });
    tPol.comp = 82 + Math.floor(Math.random() * 13);
    tPol.competence = tPol.comp;
    tPol.skill = tPol.comp;
    tPol.reputation = 58 + Math.floor(Math.random() * 10);
    tPol.role = 'Esperto Tecnico / Giurista';
    needed--;
  }
  if (aliveTech50.length < minCount) invalidatePoliticianCache();
}

// PUNTO 30 (1.8), PUNTO 9 (1.9.1) & GARANZIA 20 REGIONI (1.9.5): Almeno 1 politico attivo per ognuna delle 20 regioni + quadri nazionali (default 22)
export function populateNewPartyPoliticians(partyId, targetCount = 22) {
  ensurePartyRegionalCoverage(partyId);
  const ptObj = (game.parties || []).find(p => p.id === partyId);
  const existing = POLITICIANS.filter(p =>
    isPoliticianActive(p) && getEffectivePoliticianPartyId(p) === partyId
  );
  const minTarget = Math.max(20, Number(targetCount) || 22, ptObj ? computeRequiredPartyRosterSize(ptObj) : 20);
  const needed = Math.max(0, minTarget - existing.length);
  for (let k = 0; k < needed; k++) {
    generateNewPolitician(partyId);
  }
  invalidatePoliticianCache();
}

// PUNTI 3, 15, 16 (1.8.1) & Direttiva A.4 (1.9.8): Ritiro volontario completo con uscita dal partito, sgancio da capocorrente/correnti e pulizia cariche
export function togglePoliticalRetirement(retire = null) {
  const targetRetire = (retire === null) ? !game.isRetired : !!retire;
  if (targetRetire) {
    const wasPM = (normPolName(game.currentPM) === normPolName(game.leader?.name));
    const wasPres = Boolean(game.president?.isPlayer || normPolName(game.president?.name) === normPolName(game.leader?.name));
    const wasTech = Boolean(game.isTechnicalGov);
    const outgoingLeaderName = game.leader.name;
    const oldParty = (game.playerPartyId && game.playerPartyId !== 'ind')
      ? (game.parties || []).find(x => x.id === game.playerPartyId)
      : null;

    game.isRetired = true;
    resignPlayerOffice('all');

    if (oldParty) {
      detachPlayerFromParty(oldParty, (pid, o) => generateNewPolitician(pid, o));
      ensurePartyRegionalCoverage(oldParty.id);
    }
    game.playerPartyId = 'ind';
    game.partyRole = 'independent';

    if (game.governors) {
      Object.values(game.governors).forEach(gov => {
        if (gov?.customCandidate && isPlayerPolitician(gov.customCandidate)) {
          delete gov.customCandidate;
        }
      });
    }

    const plPol = ensurePlayerInPoliticians();
    if (plPol) {
      plPol.isRetiredPol = true;
      plPol.retiredYear = game.date.getFullYear();
      plPol.partyId = 'ind';
      if (!game.politicianPartyMap) game.politicianPartyMap = {};
      game.politicianPartyMap[plPol.id] = 'ind';
    }

    const partyExitTxt = oldParty ? `${oldParty.name} (${oldParty.short}), ogni ruolo di corrente e ` : '';
    addFeed(`🌅 <strong>Ritiro dalla politica:</strong> <strong>${outgoingLeaderName}</strong> lascia ${partyExitTxt}ogni incarico e si ritira (Modalità Spettatore).`, 'ok');
    setTicker(`Modalità spettatore: ${outgoingLeaderName} lascia la politica attiva.`);
    enforceSingleOfficeRule();
    updateAllUI();

    if (wasPres) {
      openQuirinaleSuccessionAnnouncementModal({
        kind: 'player_resignation',
        name: outgoingLeaderName,
        age: getPoliticianAge(outgoingLeaderName),
        date: new Date(game.date.getTime()),
        supplenteName: game.president?.name || game.senateSpeaker?.name || 'Il Presidente del Senato'
      });
    } else if (wasPM && game.stateForm !== 'presidenziale') {
      if (game.stateForm === 'premierato') {
        startElectoralCampaign(`Ritiro dalla politica del Premier eletto ${outgoingLeaderName} (Simul Stabunt, Simul Cadent)!`);
      } else {
        openQuirinaleCrisisConsultationsModal(outgoingLeaderName, wasTech, { pmResignedVoluntarily: true });
      }
    }
    return;
  }

  game.isRetired = false;
  game.playerPartyId = 'ind';
  game.partyRole = 'independent';
  const plPol = ensurePlayerInPoliticians();
  if (plPol) {
    plPol.isRetiredPol = false;
    plPol.retiredYear = null;
  }
  addFeed(`🔥 <strong>Rientro NELL'ARENA politica:</strong> <strong>${game.leader.name}</strong> torna in politica da indipendente.`, 'ok');
  setTicker(`Rientro in campo: ${game.leader.name} torna alla vita politica attiva!`);
  enforceSingleOfficeRule();
  updateAllUI();
}

// PUNTO 33 (1.8) + 1.9.9.1: Morte naturale a 80+ anni con resoconto storico coerente al 100% con il dossier
export function triggerPlayerNaturalDeathModal() {
  game.isDead = true;
  const deathYear = game.date.getFullYear();
  const ageAtDeath = getPoliticianAge(game.leader);
  game.leader.deceasedYear = deathYear;
  game.leader.deceasedMonth = game.date.getMonth() + 1;
  game.leader.deceasedDay = game.date.getDate();
  game.leader.ageAtDeath = ageAtDeath;
  game.leader.age = ageAtDeath;
  const leaderPol = POLITICIANS.find(x => x.isPlayer || normPolName(x.name) === normPolName(game.leader.name));
  if (leaderPol) {
    leaderPol.isDeceased = true;
    leaderPol.deceasedYear = deathYear;
    leaderPol.deceasedMonth = game.date.getMonth() + 1;
    leaderPol.deceasedDay = game.date.getDate();
    leaderPol.ageAtDeath = ageAtDeath;
    leaderPol.age = ageAtDeath;
  }
  syncAllPoliticianCareersWithCurrentState();

  // Fonte unica condivisa con dossier politico e scheda carriera: nessun mandato inventato
  const historyList = getPoliticianBiographyHistory('player_leader_pol');

  addFeed(`🖤 <strong>Esequie di stato per ${game.leader.name.toUpperCase()}:</strong> Lutto nazionale di 3 giorni e bandiere a mezz’asta.`, 'cr');
  setTicker(`Lutto nazionale: Scomparso all'età di ${ageAtDeath} anni ${game.leader.name}. Esequie di Stato solenni.`);

  const summaryHtml = `
    <div style="font-size:13px; line-height:1.6; color:var(--text);">
      <div style="background:rgba(226,185,59,0.12); border:1px solid var(--gold-bd); border-radius:10px; padding:14px; margin-bottom:14px; text-align:center;">
        <div style="font-size:22px; font-weight:900; color:var(--gold-lt); margin-bottom:4px;">🕊️ Esequie di Stato: ${game.leader.name}</div>
        <div style="font-size:12px; color:var(--muted);">${(game.leader.birthYear || (deathYear - ageAtDeath))} – ${deathYear} (Età alla scomparsa: ${ageAtDeath} anni) • Reputazione Finale: <strong style="color:var(--gold);">${getPoliticianReputation(game.leader)}/100</strong></div>
        <div style="margin-top:8px; font-size:12px; font-style:italic; color:var(--text-bright);">"Servitore rigoroso delle Istituzioni e testimone della Costituzione repubblicana."</div>
      </div>
      <div style="font-weight:800; color:var(--gold-lt); margin-bottom:8px;">📜 Resoconto Storico degli Incarichi Ricoperti nella Repubblica:</div>
      <div style="max-height:240px; overflow-y:auto; background:var(--bg-2); border:1px solid var(--border); border-radius:8px; padding:12px; margin-bottom:14px; display:flex; flex-direction:column; gap:8px;">
        ${historyList.length > 0 ? historyList.map(item => `
          <div style="display:flex; align-items:flex-start; gap:8px; border-bottom:1px solid rgba(255,255,255,0.06); padding-bottom:6px;">
            <span style="color:var(--gold);">🏛️</span>
            <div style="font-weight:700; color:var(--text);">${item}</div>
          </div>
        `).join('') : `<div style="color:var(--muted); font-style:italic;">Nessun incarico istituzionale registrato nella partita.</div>`}
      </div>
      <div style="background:rgba(255,255,255,0.03); border-radius:8px; padding:10px; font-size:12px; color:var(--muted); text-align:center;">
        Il feretro riceve gli onori dei Corazzieri e del Picchetto interforze. Si conclude qui la tua parabola politica.
      </div>
    </div>
  `;

  openModal(`🖤 Esequie di Stato di ${game.leader.name} — Conclusione della Partita`,
    summaryHtml,
    [
      {
        label: "🏛️ Torna al Menu Principale",
        fn: () => {
          if (typeof window !== 'undefined') window.location.reload();
        }
      }
    ],
    { kind: 'info', eventKey: `player_death:${deathYear}` }
  );
  updateAllUI();
}

// PUNTO 17 (1.8): Creatore Interattivo di Logo Partitico (Logo Builder)
export function updateCustomLogoPreview() {
  const pName = document.getElementById('custPartName')?.value || 'Nuovo Movimento';
  const pShort = (document.getElementById('custPartShort')?.value || 'NM').toUpperCase().slice(0, 5);
  const bgColor = document.getElementById('custPartBg')?.value || '#2563eb';
  const ringStyle = document.getElementById('custPartRing')?.value || 'tricolore';
  const bannerStyle = document.getElementById('custPartBanner')?.value || 'onda_tricolore';
  const symbolId = document.getElementById('custPartSymbol')?.value || 'fiamma';

  game.customLogoDraft = { bgColor, ringStyle, bannerStyle, symbolId };
  const prevBox = document.getElementById('custLogoPreviewBox');
  if (prevBox) {
    prevBox.innerHTML = renderCustomPartyLogoSVG(game.customLogoDraft, pShort, bgColor);
  }
}

export function openCustomPartyCreationModal(mode = 'found', parentParty = null, customStances = null) {
  const isSplit = (mode === 'split' && parentParty);
  const refIdeo = isSplit ? getPartyIdeoScore(parentParty) : (game.leader?.personalIdeo ?? 2.0);
  const suggested = generateRealisticPartyIdentity(isSplit ? getIdeoLabel(refIdeo) : getIdeoLabel(refIdeo), game.parties);
  const defaultName = suggested.name;
  const defaultShort = suggested.short;
  const defaultColor = isSplit ? (parentParty.color || suggested.color || '#2563eb') : (suggested.color || '#2563eb');

  game.customLogoDraft = {
    bgColor: defaultColor,
    ringStyle: 'tricolore',
    bannerStyle: 'onda_tricolore',
    symbolId: 'fiamma'
  };

  const modalTitle = isSplit ? `⚡ Guida una Scissione da ${parentParty.short} e Fonda un Nuovo Partito` : "🏛️ Fondazione Nuovo Partito Nazionale & Logo Builder";
  const bodyHtml = `
    <div style="font-size:13px; color:var(--text); line-height:1.5;">
      ${isSplit 
        ? `Definisci l'identità ufficiale, la sigla e il simbolo elettorale del tuo nuovo partito scissionista da <strong>${parentParty.name}</strong>:` 
        : `Investi <strong>€ 80k</strong> e <strong>35 ⚡</strong> per registrare il partito, depositare il contrassegno elettorale al Viminale e avviare il radicamento sul territorio:`}
      
      <div style="display:grid; grid-template-columns:1fr 140px; gap:16px; margin:14px 0; align-items:center; background:var(--bg-2); border:1px solid var(--border); border-radius:10px; padding:12px;">
        <div style="display:flex; flex-direction:column; gap:8px;">
          <div>
            <label style="font-size:11px; font-weight:800; color:var(--muted); text-transform:uppercase;">Nome Ufficiale del Partito:</label>
            <input type="text" id="custPartName" value="${defaultName}" style="width:100%; padding:6px 8px; font-size:13px; font-weight:700;" oninput="updateCustomLogoPreview()">
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
            <div>
              <label style="font-size:11px; font-weight:800; color:var(--muted); text-transform:uppercase;">Sigla (max 5 lett.):</label>
              <input type="text" id="custPartShort" value="${defaultShort}" maxlength="5" style="width:100%; padding:6px 8px; font-size:13px; font-weight:800; text-transform:uppercase;" oninput="updateCustomLogoPreview()">
            </div>
            <div>
              <label style="font-size:11px; font-weight:800; color:var(--muted); text-transform:uppercase;">Colore Sfondo:</label>
              <select id="custPartBg" style="width:100%; padding:6px 8px; font-size:12px;" onchange="updateCustomLogoPreview()">
                ${LOGO_COLORS.map(c => `<option value="${c.hex}" ${c.hex === defaultColor ? 'selected' : ''}>${c.name}</option>`).join('')}
              </select>
            </div>
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
            <div>
              <label style="font-size:11px; font-weight:800; color:var(--muted); text-transform:uppercase;">Bordo / Ghirlanda:</label>
              <select id="custPartRing" style="width:100%; padding:6px 8px; font-size:12px;" onchange="updateCustomLogoPreview()">
                ${LOGO_RINGS.map(r => `<option value="${r.id}">${r.name}</option>`).join('')}
              </select>
            </div>
            <div>
              <label style="font-size:11px; font-weight:800; color:var(--muted); text-transform:uppercase;">Fascia / Motivo:</label>
              <select id="custPartBanner" style="width:100%; padding:6px 8px; font-size:12px;" onchange="updateCustomLogoPreview()">
                ${LOGO_BANNERS.map(b => `<option value="${b.id}">${b.name}</option>`).join('')}
              </select>
            </div>
          </div>
          <div>
            <label style="font-size:11px; font-weight:800; color:var(--muted); text-transform:uppercase;">Simbolo Politico Centrale:</label>
            <select id="custPartSymbol" style="width:100%; padding:6px 8px; font-size:12px;" onchange="updateCustomLogoPreview()">
              ${LOGO_SYMBOLS.map(s => `<option value="${s.id}">${s.icon} ${s.name}</option>`).join('')}
            </select>
          </div>
        </div>
        <div style="text-align:center;">
          <div style="font-size:11px; font-weight:800; color:var(--gold-lt); margin-bottom:6px;">Anteprima Logo:</div>
          <div id="custLogoPreviewBox" style="display:inline-block; filter:drop-shadow(0 4px 10px rgba(0,0,0,0.5));">
            ${renderCustomPartyLogoSVG(game.customLogoDraft, defaultShort, defaultColor)}
          </div>
        </div>
      </div>
    </div>
  `;

  openModal(
    modalTitle,
    bodyHtml,
    [
      {
        label: isSplit ? "⚡ Conferma Scissione e Fonda il Partito" : "🏛️ Fonda Ufficialmente il Partito",
        fn: () => {
          const pName = document.getElementById('custPartName')?.value.trim() || defaultName;
          const pShort = (document.getElementById('custPartShort')?.value.trim() || defaultShort).toUpperCase().slice(0, 5);
          const bgColor = document.getElementById('custPartBg')?.value || defaultColor;
          const ringStyle = document.getElementById('custPartRing')?.value || 'tricolore';
          const bannerStyle = document.getElementById('custPartBanner')?.value || 'onda_tricolore';
          const symbolId = document.getElementById('custPartSymbol')?.value || 'fiamma';
          const finalLogoCfg = { bgColor, ringStyle, bannerStyle, symbolId };

          closeModal();
          if (isSplit) {
            finishPartySplitWithCustomLogo(parentParty, pName, pShort, finalLogoCfg, customStances);
          } else {
            finishFoundPartyWithCustomLogo(pName, pShort, finalLogoCfg);
          }
        }
      },
      {
        label: "Annulla",
        fn: () => { closeModal(); }
      }
    ]
  );
}

function finishFoundPartyWithCustomLogo(pName, pShort, logoCfg) {
  if (game.isRetired) {
    notifyGame("❌ ModalitÀ spettatore:\nSei ritirato dalla vita politica attiva e non puoi fondare nuovi partiti!");
    return;
  }
  if (game.president.isPlayer && game.stateForm !== 'presidenziale') {
    notifyGame("❌ IncompatibilitÀ costituzionale:\nIl Capo dello Stato è figura super partes e non può fondare o dirigere partiti politici durante il mandato al Quirinale!");
    return;
  }
  if (game.funds < 80 || game.ap < 35) {
    notifyGame("Servono € 80k e 35 ⚡ per fondare un nuovo partito nazionale!");
    return;
  }
  if (!useTurnAction('ind_found_party', 'Fondazione Partito')) return;
  applyFundsDelta(-80, { source: "Fondazione partito", feedFn: addFeed });
  game.ap -= 35;
  const newId = 'founded_' + game.turn;
  const areaStr = getIdeoLabel(game.leader.personalIdeo).replace(/^[^\s]+\s/, '');
  const splitTpl = generateRealisticPartyIdentity(areaStr, [...game.parties, { name: pName, short: pShort }]);
  const newP = {
    id: newId,
    name: pName,
    short: pShort,
    leader: game.leader.name,
    leaderAge: game.leader.age,
    leaderTrust: 90,
    nextCongYear: game.date.getFullYear() + 3,
    personalParty: true,
    founderLeader: game.leader.name,
    area: areaStr,
    coalId: 'none',
    color: logoCfg.bgColor || '#2563eb',
    customLogoCfg: logoCfg,
    emblemType: 1,
    poll: 0.4,
    initialPoll: 0.4,
    seats: 0,
    inGov: false,
    credibility: getPoliticianReputation(game.leader),
    cohesion: 92,
    orgStrength: 24,
    wingLeader: '',
    wingAge: 42,
    wingName: "Area Civica",
    wingArea: areaStr,
    factions: [
      { name: `Area Fondatrice (${game.leader.name})`, leader: game.leader.name, share: 70, desc: "Linea ufficiale del fondatore." }
    ],
    splitName: splitTpl.name,
    splitShort: splitTpl.short,
    bio: `Partito fondato da ${game.leader.name}.`,
    vetoes: [],
    stances: { ...game.personalStances },
    baseStances: { ...game.personalStances },
    baseIdeo: game.leader.personalIdeo,
    flagshipIssues: getDefaultFlagshipIssuesForParty(areaStr),
    lowPollWeeks: 0,
    newlyFoundedGraceWeeks: 52
  };
  game.parties.push(newP);
  game.blocSympathy[newId] = {};
  BLOCS.forEach(b => {
    let totalB = 0;
    game.parties.forEach(pt => { if (pt.id !== newId) totalB += (Number(game.blocSympathy[pt.id]?.[b.id]) || 20); });
    const matchFactor = Math.max(0.35, computeBlocMatch(newP, b) / 68);
    game.blocSympathy[newId][b.id] = Math.max(0.5, totalB * 0.0045 * matchFactor);
  });
  FALLBACK_REGIONS.forEach(r => { game.regOrg[r.id][newId] = 28; });
  game.parties.forEach(p => adjPairRel(newId, p.id, 55));
  game.playerPartyId = newId;
  game.partyRole = 'secretary';
  game.selectedDossierPartyId = newId;
  syncPlayerFlagshipIssues(newP);
  document.body.classList.remove('theme-ind');
  const pPol = ensurePlayerInPoliticians();
  if (pPol) {
    pPol.partyId = newId;
    if (!game.politicianPartyMap) game.politicianPartyMap = {};
    game.politicianPartyMap[pPol.id] = newId;
          recordPoliticianPartyChange(pPol, newId, mode === 'split' ? `Scissione e fondazione di ${pShort}` : `Fondazione di ${pShort}`);
  }
  syncGovernorsPartyAffiliation();
  const rising = generateNewPolitician(newId);
  newP.wingLeader = rising.name;
  newP.wingAge = rising.age;
  newP.factions.push({ name: "Area Civica", leader: rising.name, share: 30, desc: "Rete territoriale." });
  // GARANZIA 20 REGIONI (1.9.5): almeno 1 politico attivo per ciascuna delle 20 regioni (22 totali)
  populateNewPartyPoliticians(newId, 22);
  invalidatePoliticianCache();
  assignDefaultRegionalCandidatesForPlayer(true);
  recordPoliticianHistory(game.leader.name, `Fonda il nuovo partito politico ${pName} (${pShort})`, `Segretario Fondatore ${pShort}`);
  recalcPolls(true);
  addFeed(`🏛️ <strong>Nuova forza politica (0.4%):</strong> L'indipendente <strong>${game.leader.name}</strong> fonda <strong>${pName} (${pShort})</strong> con dirigenti attivi in tutte le 20 Regioni e logo ufficiale!`, 'ok');
  setTicker(`Nuovo partito: Registrato al Viminale "${pName}" (${pShort}) di ${game.leader.name}!`);
  updateAllUI();
}

function finishPartySplitWithCustomLogo(parentParty, pName, pShort, logoCfg, customStances) {
  if (game.ap < 40) {
    notifyGame("Servono 40 ⚡!");
    return;
  }
  if (!useTurnAction('party_split', 'Guida una Scissione')) return;
  game.ap -= 40;
  executePartySplit(parentParty, true, customStances, pName, pShort, logoCfg);
  updateAllUI();
}

// PUNTO 31 (1.8): Transfughismo parlamentare — richiesta di adesione al partito del giocatore
export function openDefectionOfferModal(pol, fromParty, toParty) {
  if (!pol || !fromParty || !toParty) return;
  const eventKey = `defection_offer:${pol.id}:${fromParty.id}:${toParty.id}:${game.turn}`;
  if (isEventResolved(eventKey)) return;
  const p = getP();
  const seatsNotice = pol.role?.includes('Parlamentare') || pol.role?.includes('Deputato') || pol.role?.includes('Senatore') || getPoliticianReputation(pol) >= 56;
  
  openModal(`🤝 Richiesta di Tesseramento: ${pol.name} (${fromParty.short} → ${toParty.short})`,
    `<div style="font-size:13px; color:var(--text); line-height:1.55;">
      Il dirigente politico <strong>${pol.name}</strong> (${pol.age} anni, Reputazione: ${getPoliticianReputation(pol)}/100, Comp.: ${pol.comp}%) è in aperto dissenso con la linea di <strong>${fromParty.name}</strong> e ha chiesto ufficialmente di aderire a <strong>${toParty.name}</strong>!<br><br>
      • <strong>Rango:</strong> ${pol.role || 'Dirigente Nazionale'}<br>
      • <strong>Impatto politico se accetti:</strong> ${seatsNotice ? '+1 Seggio a Montecitorio, ' : ''}+0.25% sondaggi per ${toParty.short}, ma -4% coesione interna per malumori delle correnti.<br>
      • <strong>Se rifiuti:</strong> I quadri storici di ${toParty.short} apprezzano la fermezza ideologica (+3% coesione interna).<br><br>
      Come Segretario Nazionale di ${toParty.short}, accogli la richiesta di passaggio?
    </div>`,
    [
      {
        label: `✅ Accetta ${pol.name} nel Partito (+Consenso${seatsNotice ? ', +1 Seggio' : ''})`,
        fn: () => {
          clearPendingDecision(eventKey);
          const matchPol = POLITICIANS.find(x => x.id === pol.id || x.name === pol.name) || pol;
          matchPol.partyId = toParty.id;
          pol.partyId = toParty.id;
          if (!game.politicianPartyMap) game.politicianPartyMap = {};
          game.politicianPartyMap[pol.id] = toParty.id;
          recordPoliticianPartyChange(pol, toParty.id, `Passaggio a ${toParty.short}`);
          const transfer = Math.min(0.20, Math.max(0.05, (fromParty.poll || 1) * 0.03));
          applyPersistentPollDelta(game, toParty.id, transfer);
          applyPersistentPollDelta(game, fromParty.id, -transfer);
          if (seatsNotice && fromParty.seats > 0) {
            fromParty.seats = Math.max(0, fromParty.seats - 1);
            toParty.seats += 1;
          }
          toParty.cohesion = Math.max(20, (toParty.cohesion || 80) - 4);
          {
            const t2dDef = computeStancesCompass2D(toParty.stances);
            const curDef = getPoliticianCurrentCompass(matchPol);
            shiftPoliticianCompass(matchPol, (t2dDef.economic - curDef.economic) * 0.20, (t2dDef.social - curDef.social) * 0.20, `Adesione a ${toParty.short}`, { maxStep: 0.22, anchorPlasticity: 0.35 });
          }
          recordPoliticianHistory(pol.name, `Lascia ${fromParty.short} e passa al gruppo parlamentare di ${toParty.short}`, `Dirigente ${toParty.short}`);
          setBetrayal(fromParty.id, toParty.id, 365, `Passaggio di ${pol.name} da ${fromParty.short} a ${toParty.short}`);

          // PUNTO 7 (1.8.1) & 1.9.7: Se chi lascia era Segretario, il vecchio partito elegge un nuovo Segretario maturo
          if (fromParty.leader === pol.name) {
            const newLead = selectBestPartyLeaderCandidate(fromParty.id, {
              excludeNames: [pol.name],
              role: 'secretary',
              fallbackGenerator: (pid, o) => generateNewPolitician(pid, o)
            }) || generateNewPolitician(fromParty.id, { pushToRoster: true, minAge: 42, maxAge: 58 });
            fromParty.leader = newLead.name;
            fromParty.leaderAge = getPoliticianAge(newLead);
            reconcilePlayerPartyLeadership(fromParty);
            syncPartyNameWithLeader(fromParty, newLead.name);
            recordPoliticianHistory(newLead.name, `Eletto nuovo Segretario Nazionale di ${fromParty.short} a seguito dell'addio di ${pol.name}`, `Segretario Nazionale ${fromParty.short}`);
          }

          // GARANZIA 20 REGIONI (1.9.5): copre immediatamente la regione scoperta nel vecchio partito
          ensurePartyRegionalCoverage(fromParty.id);

          addFeed(`🔄 <strong>Transfughismo a Montecitorio:</strong> <strong>${pol.name}</strong> lascia ${fromParty.short} ed entra in <strong>${toParty.name} (${toParty.short})</strong>!`, 'ok');
          setTicker(`TRANSFUGHI: ${pol.name} passa a ${toParty.short}!`);
          closeModal();
          recalcPolls(true);
          updateAllUI();
        }
      },
      {
        label: `❌ Respingi la Richiesta (Difendi la Coerenza Ideologica di ${toParty.short})`,
        fn: () => {
          clearPendingDecision(eventKey);
          toParty.cohesion = Math.min(100, (toParty.cohesion || 80) + 3);
          addFeed(`✋ <strong>Tesseramento respinto:</strong> Il Segretario ${game.leader.name} respinge l’ingresso di ${pol.name} (+3% Coesione interna di ${toParty.short}).`);
          closeModal();
          updateAllUI();
        }
      }
    ],
    {
      kind: 'decision',
      eventKey,
      pendingDecision: {
        key: eventKey,
        title: `Tesseramento ${pol.name}`,
        reopenType: 'defection_offer',
        payload: { polId: pol.id, fromPartyId: fromParty.id, toPartyId: toParty.id }
      }
    }
  );
}


export function initDemographicCalibrated() {
      const targetSum = game.parties.reduce((s,p) => s + p.poll, 0);
      const targets = {};
      game.parties.forEach(p => { targets[p.id] = (p.poll / targetSum) * 100; });
      game.parties.forEach(p => {
        game.blocSympathy[p.id] = {};
        BLOCS.forEach(b => { game.blocSympathy[p.id][b.id] = Math.max(2, computeBlocMatch(p, b) * targets[p.id]); });
      });
      for (let i = 0; i < 20; i++) {
        recalcPolls(false);
        game.parties.forEach(p => {
          const scale = Math.pow(targets[p.id] / (p.poll || 0.08), 1 / POLL_SYMP_EXPONENT);
          BLOCS.forEach(b => { game.blocSympathy[p.id][b.id] *= scale; });
        });
      }
      recalcPolls(true);
    }

const _BLOC_COMPILED = BLOCS.map(bloc => ({
  id: bloc.id,
  share: bloc.share,
  entries: Object.keys(bloc.ideal).map(k => ({
    key: k,
    ideal: bloc.ideal[k],
    prioMult: bloc.prio.includes(k) ? 2.2 : 1.0
  }))
}));
const _BLOC_ENTRY_BY_ID = new Map(_BLOC_COMPILED.map(b => [b.id, b.entries]));

const _TOTAL_POP_WEIGHT = FALLBACK_REGIONS.reduce((acc, r) => acc + (r.popWeight || REGIONAL_PROFILES[r.id]?.popWeight || 5.0), 0) || 100.0;
const _REG_COMPILED = FALLBACK_REGIONS.map(r => {
  const prof = (typeof REGIONAL_PROFILES !== 'undefined' && (REGIONAL_PROFILES[r.name] || REGIONAL_PROFILES[r.id]))
    || { lean: 'Centro', businessWeight: 1.0, welfareWeight: 1.0, autonomyWeight: 1.0, favIssues: [] };
  const leanStr = prof.lean || 'Centro';
  return {
    id: r.id,
    prof,
    pw: (r.popWeight || REGIONAL_PROFILES[r.id]?.popWeight || 5.0) / _TOTAL_POP_WEIGHT,
    isDestra: leanStr.includes('Destra'),
    isSinistra: leanStr.includes('Sinistra'),
    isCentro: leanStr.includes('Centro'),
    isTrentino: Boolean((r.name && r.name.includes('Trentino')) || (r.id && r.id.includes('Trentino')) || r.id === 'taa'),
    isSicilia: Boolean((r.name && r.name.includes('Sicilia')) || (r.id && r.id.includes('Sicilia')) || r.id === 'sic'),
    isLegaStrong: r.id === 'Veneto' || r.id === 'Lombardia',
    isPdStrong: r.id === 'Emilia-Romagna' || r.id === 'Toscana',
    isM5sStrong: r.id === 'Campania' || r.id === 'Sicilia' || r.id === 'Calabria'
  };
});

export function computeBlocMatch(party, bloc) {
      const entries = _BLOC_ENTRY_BY_ID.get(bloc.id);
      const isPlayerP = (party?.id === game.playerPartyId);
      const stances = party?.stances;
      const salMap = game.issueSalience;
      const flags = game.flagshipIssues;
      const partyFlags = Array.isArray(party?.flagshipIssues) ? party.flagshipIssues : null;
      let wSum = 0, mSum = 0;
      let baseMatch = 0;
      if (entries) {
        for (let i = 0; i < entries.length; i++) {
          const e = entries[i];
          const isFlagged = isPlayerP ? flags.has(e.key) : (partyFlags ? partyFlags.includes(e.key) : false);
          const flag = isFlagged ? 1.35 : 1.0;
          const sal = (salMap[e.key] || 15) * e.prioMult * flag;
          const dist = Math.abs((stances?.[e.key] ?? 2) - e.ideal);
          const m = 100 - dist * 24;
          mSum += (m > 4 ? m : 4) * sal;
          wSum += sal;
        }
        baseMatch = mSum / (wSum || 1);
      } else {
        Object.keys(bloc.ideal).forEach(k => {
          const isPrio = bloc.prio.includes(k);
          const isFlagged = isPlayerP ? flags.has(k) : (partyFlags ? partyFlags.includes(k) : false);
          const flag = isFlagged ? 1.35 : 1.0;
          const sal = (salMap[k] || 15) * (isPrio ? 2.2 : 1.0) * flag;
          const dist = Math.abs((stances?.[k] ?? 2) - bloc.ideal[k]);
          mSum += Math.max(4, 100 - dist * 24) * sal;
          wSum += sal;
        });
        baseMatch = mSum / (wSum || 1);
      }
      // Repulsione strutturale dell'elettorato moderato verso partiti estremi (1.9.7)
      const extremism = Math.max(0, Math.abs(getPartyIdeoScore(party) - 2.0) - 1.35);
      if (extremism > 0) {
        const isModerateBloc = (bloc.id === 'pensionati' || bloc.id === 'manager' || bloc.id === 'cattolici' || bloc.id === 'impiegati');
        const isMacroCrisis = (game.spread > 215 || game.gdp < -0.5);
        const repMult = isModerateBloc
          ? Math.max(0.25, 1 - extremism * 0.60)
          : Math.max(0.45, 1 - extremism * (isMacroCrisis ? 0.16 : 0.32));
        return Math.max(4, baseMatch * repMult);
      }
      return baseMatch;
    }

export function shiftBloc(partyId, blocId, deltaPct, skipRecalc = false) {
      if (partyId === 'ind') { adjustPlayerReputation(Math.max(-3, Math.min(3, Math.round(deltaPct * 0.4))), 'Impatto pubblico'); return; }
      if (!partyId || !Number.isFinite(deltaPct)) return;
      const partyObj = (game.parties || []).find(x => x.id === partyId);
      if (partyObj && isRegionalParty(partyObj) && deltaPct > 0) {
        const capNat = getPartyMaxNationalPoll(partyObj);
        if ((partyObj.poll || 0) >= capNat) return;
      }
      if (!game.blocSympathy[partyId]) return;
      const cur = Number(game.blocSympathy[partyId][blocId]);
      const safeCur = (Number.isFinite(cur) && cur > 0) ? cur : 15;
      const mult = Math.max(0.25, Math.min(2.5, 1 + deltaPct / 100));
      game.blocSympathy[partyId][blocId] = Math.max(0.05, Math.min(1e5, safeCur * mult));
      if (!skipRecalc) recalcPolls(true);
    }
if (typeof globalThis !== 'undefined') {
  globalThis.shiftBloc = shiftBloc;
}

export function recalcPolls(roundVals = true) {
      const parties = game.parties;
      const pLen = parties.length;
      if (pLen === 0) return;
      if (pLen === 1) {
        parties[0].poll = 100.0;
        if (roundVals) updateRegPolls();
        return;
      }
      if (!game.blocSympathy) game.blocSympathy = {};

      const totals = new Float64Array(pLen);
      const partyMult = new Float64Array(pLen);
      const scores = new Float64Array(pLen);

      for (let i = 0; i < pLen; i++) {
        const p = parties[i];
        const safeCred = Number.isFinite(p.credibility) ? Math.max(15, Math.min(100, p.credibility)) : 72;
        const safeOrg = Number.isFinite(p.orgStrength) ? Math.max(15, Math.min(100, p.orgStrength)) : 50;
        p.credibility = safeCred;
        p.orgStrength = safeOrg;
        const cred = 0.45 + (safeCred / 190);
        const org = 0.55 + (safeOrg / 240);
        const rawDrift = computePartyDrift(p);
        const drift = Number.isFinite(rawDrift) ? rawDrift : 0;
        const driftPen = drift > 0.8 ? Math.max(0.28, 1 - (drift - 0.5) * 0.35) : 1.0;
        partyMult[i] = Math.max(0.15, cred * org * driftPen);
        if (!game.blocSympathy[p.id]) game.blocSympathy[p.id] = {};
      }

      const blocShareSum = BLOCS.reduce((s, b) => s + (Number(b.share) || 0), 0) || 100;
      const shareNorm = 100 / blocShareSum;

      for (let bIdx = 0; bIdx < BLOCS.length; bIdx++) {
        const bloc = BLOCS[bIdx];
        const bid = bloc.id;

        // Re-center blocSympathy scale in [15..250] so values never saturate at floor/ceiling over multi-decade games
        let sympSum = 0;
        for (let i = 0; i < pLen; i++) {
          const pid = parties[i].id;
          let sv = Number(game.blocSympathy[pid][bid]);
          if (!Number.isFinite(sv) || sv <= 0) {
            sv = Math.max(2, (Number(parties[i].initialPoll) || Number(parties[i].poll) || 1.0) * 8);
            game.blocSympathy[pid][bid] = sv;
          }
          sympSum += sv;
        }
        const avgSymp = sympSum / pLen;
        if (avgSymp < 15 || avgSymp > 250) {
          const rescale = 80 / (avgSymp || 80);
          for (let i = 0; i < pLen; i++) {
            const pid = parties[i].id;
            game.blocSympathy[pid][bid] = Math.max(0.05, Math.min(1e5, game.blocSympathy[pid][bid] * rescale));
          }
        }

        let bSum = 0;
        for (let i = 0; i < pLen; i++) {
          const p = parties[i];
          const rawAff = computeBlocMatch(p, bloc);
          const aff = Number.isFinite(rawAff) ? Math.max(4, Math.min(100, rawAff)) : 50;
          const symp = Math.max(0.05, Number(game.blocSympathy[p.id][bid]) || 10);
          const val = Math.pow(aff, 1.35) * Math.pow(symp, POLL_SYMP_EXPONENT) * partyMult[i];
          const safeVal = (Number.isFinite(val) && val > 0) ? val : 0.01;
          scores[i] = safeVal;
          bSum += safeVal;
        }
        const effectiveBlocShare = (Number(bloc.share) || 0) * shareNorm;
        const invSum = bSum > 0 ? (effectiveBlocShare / bSum) : (effectiveBlocShare / pLen);
        for (let i = 0; i < pLen; i++) {
          totals[i] += bSum > 0 ? (scores[i] * invSum) : invSum;
        }
      }

      // Direttiva 3 (1.9.9.4): Nessun pavimento minimo e nessuna rigenerazione artificiale per SVP o altri partiti regionali.
      // Per qualunque partito con regionalBase vale SOLO il tetto demografico superiore legato alla popolazione ISTAT della sua regione.
      for (let i = 0; i < pLen; i++) {
        const p = parties[i];
        if (!isRegionalParty(p) || pLen <= 1) continue;
        const maxNat = getPartyMaxNationalPoll(p);
        if (totals[i] > maxNat) {
          const excess = totals[i] - maxNat;
          const capScale = Math.pow(maxNat / Math.max(0.02, totals[i]), 1 / POLL_SYMP_EXPONENT);
          if (Number.isFinite(capScale) && capScale > 0 && game.blocSympathy[p.id]) {
            for (let bIdx = 0; bIdx < BLOCS.length; bIdx++) {
              const bid = BLOCS[bIdx].id;
              game.blocSympathy[p.id][bid] = Math.max(0.05, (game.blocSympathy[p.id][bid] || 5) * capScale);
            }
          }
          totals[i] = maxNat;
          const otherSum = Math.max(0.0001, 100 - (maxNat + excess));
          const otherScale = (otherSum + excess) / otherSum;
          for (let j = 0; j < pLen; j++) {
            if (j !== i) totals[j] *= otherScale;
          }
        }
      }

      // Conservazione rigorosa del 100.0% dell'elettorato nazionale
      let rawTotalSum = 0;
      for (let i = 0; i < pLen; i++) rawTotalSum += (Number.isFinite(totals[i]) && totals[i] > 0) ? totals[i] : 0.04;
      if (rawTotalSum > 0 && Math.abs(rawTotalSum - 100) > 0.01) {
        const norm100 = 100 / rawTotalSum;
        for (let i = 0; i < pLen; i++) totals[i] *= norm100;
      }

      if (!roundVals) {
        for (let i = 0; i < pLen; i++) {
          parties[i].poll = Math.max(0.02, Number.isFinite(totals[i]) ? totals[i] : (100 / pLen));
        }
        return;
      }

      let roundedSum = 0;
      for (let i = 0; i < pLen; i++) {
        const p = parties[i];
        const rawV = Number.isFinite(totals[i]) ? totals[i] : 0.1;
        const v = rawV < 0.05 ? 0.0 : +(rawV.toFixed(1));
        p.poll = v;
        roundedSum += v;
      }

      // Riconciliazione finale dei decimi di arrotondamento per mantenere la somma esatta a 100.0%
      let tenthsDiff = Math.round((100.0 - roundedSum) * 10);
      if (tenthsDiff !== 0) {
        const adjustOrder = parties
          .map((p, idx) => ({ p, idx }))
          .filter(x => !isRegionalParty(x.p))
          .sort((a, b) => b.p.poll - a.p.poll);
        const fallbackOrder = adjustOrder.length > 0 ? adjustOrder : parties.map((p, idx) => ({ p, idx })).sort((a, b) => b.p.poll - a.p.poll);
        let guard = 0;
        while (tenthsDiff !== 0 && fallbackOrder.length > 0 && guard < 200) {
          const target = fallbackOrder[guard % fallbackOrder.length].p;
          if (tenthsDiff > 0) {
            target.poll = +(target.poll + 0.1).toFixed(1);
            tenthsDiff--;
          } else if (target.poll > 0.2) {
            target.poll = +(target.poll - 0.1).toFixed(1);
            tenthsDiff++;
          }
          guard++;
        }
      }

      updateRegPolls();
    }

export function initRegOrg() {
      FALLBACK_REGIONS.forEach(r => {
        game.regOrg[r.id] = {}; game.regionPolls[r.id] = {};
        game.parties.forEach(p => {
          if (isClosedRegionalParty(p) && r.id !== p.regionalBase?.regId) {
            game.regOrg[r.id][p.id] = 0;
            return;
          }
          let org = p.orgStrength * 0.6;
          if (r.lean === "Centro-Sinistra" && ['pd','avs','psi'].includes(p.id)) org += 22;
          if (r.lean === "Destra" && ['fdi','lega'].includes(p.id)) org += 20;
          if (['Veneto','Lombardia','Friuli-Venezia Giulia'].includes(r.id) && p.id === 'lega') org += 28;
          if (['Campania','Puglia','Sicilia','Calabria','Basilicata'].includes(r.id) && p.id === 'm5s') org += 25;
          if (r.id === 'Sicilia' && p.id === 'scn') org += 48;
          if (r.id === 'Trentino-Alto Adige' && p.id === 'svp') org += 78;
          if (r.id === game.leader.region && p.id === game.playerPartyId) org += 18;
          game.regOrg[r.id][p.id] = Math.min(100, Math.round(org));
        });
      });
    }

export function updateRegPolls() {
      const parties = game.parties;
      const pLen = parties.length;
      const rLen = _REG_COMPILED.length;
      if (pLen === 0) {
        for (let rIdx = 0; rIdx < rLen; rIdx++) {
          const rid = _REG_COMPILED[rIdx].id;
          if (!game.regionPolls[rid]) game.regionPolls[rid] = {};
        }
        return;
      }
      const ideoScores = new Float64Array(pLen);
      const isAutoParty = new Uint8Array(pLen);
      const isBizParty = new Uint8Array(pLen);
      const isWelParty = new Uint8Array(pLen);

      for (let i = 0; i < pLen; i++) {
        const p = parties[i];
        ideoScores[i] = getPartyIdeoScore(p);
        const pid = p.id;
        if (pid === 'lega' || pid === 'svp' || pid === 'fn' || pid === 'sc_nord') isAutoParty[i] = 1;
        if (pid === 'fdi' || pid === 'fi' || pid === 'azione' || pid === 'iv' || pid === 'lega') isBizParty[i] = 1;
        if (pid === 'm5s' || pid === 'pd' || pid === 'avs' || pid === 'prc') isWelParty[i] = 1;
      }

      const rawBuf = new Float64Array(pLen);
      for (let rIdx = 0; rIdx < rLen; rIdx++) {
        const rm = _REG_COMPILED[rIdx];
        const prof = rm.prof;
        const regOrgMap = game.regOrg[rm.id];
        let sum = 0;

        for (let i = 0; i < pLen; i++) {
          const p = parties[i];
          const pid = p.id;
          if (isRegionalParty(p)) {
            if (rm.id === p.regionalBase.regId) {
              const regStr = Math.max(0, Number(p.regionalStrength) || 0);
              const regOrgVal = Number(regOrgMap?.[pid]) || 50;
              const cohVal = Number(p.cohesion) || 70;
              const effRegional = regStr * (0.70 + 0.30 * (regOrgVal / 70)) * (0.80 + 0.20 * (cohVal / 75));
              rawBuf[i] = Math.max(0, effRegional);
              sum += rawBuf[i];
            } else {
              rawBuf[i] = 0;
            }
            continue;
          }
          const ideo = ideoScores[i];
          let weight = 1.0;

          if (rm.isDestra && ideo >= 2.5) {
            weight *= (1.20 + (ideo - 2.5) * 0.15);
          } else if (rm.isSinistra && ideo <= 1.8) {
            weight *= (1.24 + (1.8 - ideo) * 0.18);
          } else if (rm.isCentro && ideo >= 1.8 && ideo <= 2.8) {
            weight *= 1.15;
          }

          if (prof.autonomyWeight > 1.3) {
            const instStance = p.stances?.inst ?? 2;
            if (instStance >= 3 || isAutoParty[i]) weight *= (1.10 * prof.autonomyWeight);
            else if (instStance === 0) weight *= 0.85;
          }
          if (prof.businessWeight > 1.3) {
            const taxStance = p.stances?.tax ?? 2;
            if (taxStance >= 3 || isBizParty[i]) weight *= (1.08 * prof.businessWeight);
            else if (taxStance === 0) weight *= 0.88;
          }
          if (prof.welfareWeight > 1.4) {
            const welStance = p.stances?.welfare ?? 2;
            if (welStance <= 1 || isWelParty[i]) weight *= (1.12 * prof.welfareWeight);
            else if (welStance >= 3) weight *= 0.85;
          }

          if (pid === 'lega' && rm.isLegaStrong) weight *= 1.45;
          if (pid === 'pd' && rm.isPdStrong) weight *= 1.40;
          if (pid === 'm5s' && rm.isM5sStrong) weight *= 1.35;

          const orgBonus = (regOrgMap?.[pid] || 50) / 50;
          weight *= (orgBonus < 0.65 ? 0.65 : (orgBonus > 1.4 ? 1.4 : orgBonus));

          const val = Math.max(0.08, p.poll * weight);
          rawBuf[i] = val;
          sum += val;
        }

        let rPolls = game.regionPolls[rm.id];
        if (!rPolls) {
          rPolls = {};
          game.regionPolls[rm.id] = rPolls;
        }
        // Per i partiti regionali nella propria regione preserviamo la quota reale di regionalStrength (senza gonfiarla o schiacciarla), normalizzando i partiti nazionali sul resto della regione
        let regOnlySum = 0;
        let natOnlySum = 0;
        for (let i = 0; i < pLen; i++) {
          if (isRegionalParty(parties[i])) regOnlySum += rawBuf[i];
          else natOnlySum += rawBuf[i];
        }
        const cappedRegSum = Math.min(72, regOnlySum);
        const regScale = regOnlySum > 72 ? (72 / regOnlySum) : 1.0;
        const remForNat = Math.max(10, 100 - cappedRegSum);
        const natScale = natOnlySum > 0 ? (remForNat / natOnlySum) : 0;
        for (let i = 0; i < pLen; i++) {
          const pid = parties[i].id;
          rPolls[pid] = isRegionalParty(parties[i]) ? (rawBuf[i] * regScale) : (rawBuf[i] * natScale);
        }
      }

      // PUNTO 17 (1.7): Riconciliazione demografica ponderata per popolazione ISTAT (Sinkhorn-Knopp / IPF) solo per i partiti nazionali
      for (let iter = 0; iter < 3; iter++) {
        for (let i = 0; i < pLen; i++) {
          const p = parties[i];
          if (isRegionalParty(p)) continue;
          const pid = p.id;
          let weightedAvg = 0;
          for (let rIdx = 0; rIdx < rLen; rIdx++) {
            const rm = _REG_COMPILED[rIdx];
            weightedAvg += (game.regionPolls[rm.id][pid] || 0) * rm.pw;
          }
          const scale = weightedAvg > 0.005 ? (p.poll / weightedAvg) : 1.0;
          for (let rIdx = 0; rIdx < rLen; rIdx++) {
            const rPolls = game.regionPolls[_REG_COMPILED[rIdx].id];
            rPolls[pid] = Math.max(0.05, (rPolls[pid] || 0.05) * scale);
          }
        }
        for (let rIdx = 0; rIdx < rLen; rIdx++) {
          const rPolls = game.regionPolls[_REG_COMPILED[rIdx].id];
          let regSum = 0;
          let natSum = 0;
          for (let i = 0; i < pLen; i++) {
            const v = rPolls[parties[i].id] || 0;
            if (isRegionalParty(parties[i])) regSum += v;
            else natSum += v;
          }
          const remNat = Math.max(5, 100 - regSum);
          if (natSum > 0) {
            const inv = remNat / natSum;
            for (let i = 0; i < pLen; i++) {
              if (!isRegionalParty(parties[i])) rPolls[parties[i].id] *= inv;
            }
          }
        }
      }

      for (let rIdx = 0; rIdx < rLen; rIdx++) {
        const rmId = _REG_COMPILED[rIdx].id;
        const rPolls = game.regionPolls[rmId];
        for (let i = 0; i < pLen; i++) {
          const p = parties[i];
          const pid = p.id;
          rPolls[pid] = (isClosedRegionalParty(p) && rmId !== p.regionalBase?.regId)
            ? 0.0
            : +((rPolls[pid] || 0).toFixed(1));
        }
      }

      // Accoppiamento Regione -> Nazionale per partiti regionali: il sondaggio nazionale riflette il peso demografico ISTAT della loro quota regionale
      for (let i = 0; i < pLen; i++) {
        const p = parties[i];
        if (!isRegionalParty(p)) continue;
        const regId = p.regionalBase.regId;
        const popW = Number(REGIONAL_PROFILES[regId]?.popWeight) || 1.8;
        const regShare = Number(game.regionPolls?.[regId]?.[p.id]) || 0;
        const targetNat = +((regShare / 100) * popW).toFixed(1);
        p.poll = Math.min(getPartyMaxNationalPoll(p), Math.max(0.0, targetNat));
      }
    }

export function initAllPairRelationsAndCabinet() {
      game.parties.forEach(a => {
        game.pairRelations[a.id] = {};
        game.allySatisfaction[a.id] = 78;
        game.parties.forEach(b => {
          if (a.id === b.id) { game.pairRelations[a.id][b.id] = 100; return; }
          let diff = 0;
          DOSSIERS.forEach(d => diff += Math.abs((a.stances[d.key] ?? 2) - (b.stances[d.key] ?? 2)));
          let rel = Math.max(10, Math.min(92, 90 - diff * 1.6));
          if (a.coalId !== 'none' && a.coalId === b.coalId) rel = Math.max(75, rel);
          if (a.vetoes?.includes(b.id) || b.vetoes?.includes(a.id)) rel = Math.min(25, rel);
          game.pairRelations[a.id][b.id] = Math.round(rel);
        });
      });
      setBetrayal('lega', 'fn', 1460, "Scissione di Futuro Nazionale dalla Lega");
      const initM = {
        mef:'giorgetti_p', interni:'piantedosi', esteri:'tajani_p', difesa:'crosetto', giustizia:'nordio',
        mimit:'urso', lavoro:'calderone', salute:'schillaci', mit:'salvini_p', mase:'pichetto',
        mim:'valditara', cultura:'giuli_p', mur:'bernini', turismo:'santanche', agricoltura:'lollobrigida'
      };
      MINISTRIES.forEach(m => {
        const found = POLITICIANS.find(x => x.id === initM[m.id]);
        game.cabinet[m.id] = found || { id:`fallback_${m.id}`, name:`Ministro (${m.name})`, age:58, partyId:'tech', comp:80, competence:80 };
      });
      game.senateSpeaker = POLITICIANS.find(x => x.id === 'larussa') || { id:'larussa', name:'Ignazio La Russa', age:79, partyId:'fdi' };
      game.chamberSpeaker = POLITICIANS.find(x => x.id === 'fontana_l') || { id:'fontana_l', name:'Lorenzo Fontana', age:46, partyId:'lega' };
      game.vicePremiers = ['salvini_p', 'tajani_p'];
      game.governors = JSON.parse(JSON.stringify(INITIAL_GOVERNORS));
      Object.entries(game.governors).forEach(([regId, gov]) => {
        if (!gov) return;
        const isPlGov = Boolean(
          normPolName(gov.name) === normPolName(game.leader?.name)
          || (game.leader?.polId && gov.polId === game.leader.polId)
        );
        gov.isPlayer = isPlGov;
        if (isPlGov) gov.polId = game.leader?.polId || gov.polId || 'player_leader_pol';
      });
      game.regionalElectionCooldowns = {};

      // Collega il giocatore al politico reale corrispondente (es. Zaia = Governatore Veneto, La Russa = Pres. Senato, Meloni = Premier, Mattarella = Pres. Repubblica) senza assegnare ministeri fittizi!
      const plPol = ensurePlayerInPoliticians();
      // Solo se il giocatore ha creato un personaggio custom segretario nazionale di un partito minore di governo e non ha già alcuna carica, può assumere il dicastero del partito
      const pStart = getP();
      const isPremier = (game.currentPM === game.leader.name || game.currentPM === `${game.leader.name} (Tecnico)`);
      if (charMode === 'custom' && game.partyRole === 'secretary' && pStart && pStart.id !== 'ind' && pStart.inGov && !isPremier && !getPersonCurrentOffice(game.leader.name)) {
        const targetMinId = pStart.id === 'fi' ? 'esteri' : (pStart.id === 'lega' ? 'mit' : (pStart.id === 'nm' ? 'mur' : null));
        if (targetMinId && plPol) game.cabinet[targetMinId] = plPol;
      }
      enforceSingleOfficeRule();
    }

export function computeCompat(p1, p2) {
      if (!p1 || !p2 || p1.id === 'ind' || p2.id === 'ind') return { score:65, total:65, vetoed:false, hasVeto:false, progScore:65, rel:65 };
      const bet = getBetrayal(p1.id, p2.id);
      if (bet) {
        return { score:5, total:5, vetoed:true, hasVeto:true, progScore:10, rel:5, reason:`Rancore storico attivo (${bet.reason} — ancora ${Math.ceil(bet.days/365)} anni di gelo)` };
      }
      let diff = 0;
      DOSSIERS.forEach(d => diff += Math.abs((p1.stances[d.key] ?? 2) - (p2.stances[d.key] ?? 2)));
      const progScore = Math.max(0, Math.round(100 - (diff / 56) * 100));
      const ideoDist = Math.abs(getPartyIdeoScore(p1) - getPartyIdeoScore(p2));
      const rel = getPairRel(p1.id, p2.id);

      // Veto dinamico: se hanno lo stesso programma (progScore >= 70), il veto ideologico non blocca più!
      const hasStaticVeto = (p1.vetoes?.includes(p2.id) || p2.vetoes?.includes(p1.id)) && progScore < 68;
      if (hasStaticVeto || ideoDist > 1.85) {
        const sc = Math.min(35, Math.round(progScore * 0.5 + rel * 0.3));
        return { score:sc, total:sc, vetoed:true, hasVeto:true, progScore, rel, reason:`Incompatibilità ideologica e veto tra ${p1.short} e ${p2.short} (avvicina i programmi oltre il 68% per rimuovere il veto!)` };
      }
      const finalScore = Math.round(progScore * 0.65 + rel * 0.35);
      return { score:finalScore, total:finalScore, vetoed:false, hasVeto:false, progScore, rel };
    }

export function checkCoalitionAdmissionVote(coalId, applicantParty) {
      if (isClosedRegionalParty(applicantParty)) {
        return { approved: false, reason: `La ${applicantParty.short} è un partito regionale chiuso dell'Alto Adige e non entra in coalizioni nazionali.` };
      }
      const members = game.parties.filter(p => p.coalId === coalId);
      if (members.length === 0) return { approved:true, details:[] };
      let yesWeight = 0, totalWeight = 0;
      const details = [];
      for (const m of members) {
        const bet = getBetrayal(m.id, applicantParty.id);
        if (bet) {
          return { approved:false, vetoBy:m, reason:`VETO ASSOLUTO di ${m.name} (${m.leader}) per "${bet.reason}" (rancore ancora per ${Math.ceil(bet.days/365)} anni)!` };
        }
        const comp = computeCompat(m, applicantParty);
        if (comp.vetoed || comp.score < 50) {
          return { approved:false, vetoBy:m, reason:`VETO POLITICO posto da ${m.name} (${m.leader}): compatibilità insufficiente (${comp.score}%).` };
        }
        const w = Math.max(1, m.poll);
        totalWeight += w;
        if (comp.score >= 58) { yesWeight += w; details.push(`${m.short}: SÌ (${comp.score}%)`); }
        else details.push(`${m.short}: NO (${comp.score}%)`);
      }
      const pct = Math.round((yesWeight / (totalWeight || 1)) * 100);
      return { approved: pct >= 65, pct, details, reason: pct >= 65 ? `Approvato dal tavolo della coalizione (${pct}% favorevoli)` : `Bocciato dal voto della coalizione (solo ${pct}% favorevoli: ${details.join(', ')})` };
    }

export function getCoalLeaderParty(coalId) {
      if (!coalId || coalId === 'none') return null;
      const mems = game.parties.filter(p => p.coalId === coalId).sort((a,b) => b.poll - a.poll || b.seats - a.seats);
      return mems[0] || null;
    }

    /* PUNTO 1: CONTROLLO DI COERENZA IDEOLOGICA, ESPULSIONE DALLA COALIZIONE E SFIDUCIA AL SEGRETARIO */
export function checkIdeologicalCoherenceAndConsequences(p) {
      if (!p || p.id === 'ind') return;

      // 1. Aggiorna i veti dinamici (se hai spostato il programma a destra, cade il veto coi partiti di destra e nasce quello a sinistra!)
      recalcDynamicVetoes();

      // 2. Verifica compatibilità con la Coalizione attuale (es. M5S nel Centrosinistra che sposta il programma a destra!)
      if (p.coalId !== 'none') {
        const allies = game.parties.filter(x => x.coalId === p.coalId && x.id !== p.id);
        if (allies.length > 0) {
          const coalLead = getCoalLeaderParty(p.coalId);
          const refPartner = (coalLead && coalLead.id !== p.id) ? coalLead : allies[0];
          let diff = 0;
          DOSSIERS.forEach(d => diff += Math.abs((p.stances[d.key] ?? 2) - (refPartner.stances[d.key] ?? 2)));
          const progCompat = Math.max(0, Math.round(100 - (diff / 56) * 100));
          const ideoDist = Math.abs(getPartyIdeoScore(p) - getPartyIdeoScore(refPartner));

          if (progCompat < 44 || ideoDist > 1.35) {
            const oldCoalName = getCoalName(p.coalId);
            if (coalLead && coalLead.id !== p.id) {
              // Il leader della coalizione (es. Schlein) espelle il partito del giocatore per tradimento programmatico!
              p.coalId = 'none';
              setBetrayal(p.id, coalLead.id, 1095, `Svolta ideologica incompatibile di ${p.short} ed espulsione da ${oldCoalName}`);
              if (p.inGov) {
                handlePartyExitFromGovernment(p, {
                  reason: `Espulsione di ${p.short} da ${oldCoalName}`,
                  stabilityHit: 30
                });
              }
              addFeed(`🚨 <strong>Espulsione dalla coalizione (${oldCoalName.toUpperCase()}):</strong> <strong>${coalLead.leader} (${coalLead.short})</strong> espelle per rottura programmatica <strong>${p.name}</strong> (compatibilità scesa al ${progCompat}%) ed espelle ${p.short} dalla coalizione!`, 'cr');
              setTicker(`Rottura nel ${oldCoalName.toUpperCase()}: ${coalLead.leader} espelle ${p.short} per deriva ideologica!`);
            } else {
              // Il giocatore era il 1° partito della coalizione ma ha stravolto il programma: tutti gli alleati lasciano la coalizione!
              allies.forEach(al => {
                if (Math.abs(getPartyIdeoScore(p) - getPartyIdeoScore(al)) > 1.25) {
                  al.coalId = 'none';
                  if (al.inGov) {
                    handlePartyExitFromGovernment(al, {
                      reason: `Rottura programmatica di ${al.short} in ${oldCoalName}`,
                      stabilityHit: 20
                    });
                  }
                  setBetrayal(p.id, al.id, 1095, `Rottura programmatica in ${oldCoalName}`);
                }
              });
              addFeed(`💥 <strong>Ribellione degli alleati in ${oldCoalName.toUpperCase()}:</strong> Per la svolta programmatica di ${p.short}, gli alleati rompono la coalizione.`, 'cr');
            }
          }
        }
      }

      // 3. Se la fiducia nella segreteria (leaderTrust) è crollata per il tradimento dello Statuto, scatta la Mozione di Sfiducia Interna!
      const drift = computePartyDrift(p);
      if (game.partyRole === 'secretary' && (p.leaderTrust <= 36 || drift >= 1.35) && !document.getElementById('modalBg').classList.contains('open')) {
        openSecretaryImpeachmentModal(p, drift);
      }
    }

export function openSecretaryImpeachmentModal(p, drift) {
      reconcilePlayerPartyLeadership(p);
      const resolved = resolveValidCongressChallenger(p);
      const challenger = (resolved && resolved.role === 'incumbent_defends') ? resolved.opponentName : null;
      if (!challenger || normPolName(challenger) === normPolName(game.leader.name) || normPolName(challenger) === normPolName(p.leader)) {
        // Nessuno sfidante interno valido: penalità di coesione e fiducia senza auto-destituzione
        p.cohesion = Math.max(24, (p.cohesion || 75) - 10);
        p.leaderTrust = Math.max(30, (p.leaderTrust || 50) - 8);
        addFeed(`⚠️ <strong>Tensione nella direzione di ${p.short}:</strong> Tensioni interne per lo scostamento programmatico (drift ${drift}), ma nessuna sfiducia (-10% coesione, -8% fiducia).`, 'cr');
        updateAllUI();
        return;
      }
      document.getElementById('mTag').textContent = `RIVOLTA INTERNA E SFIDUCIA IN ${p.name.toUpperCase()}`;
      document.getElementById('mTitle').textContent = `⚠️ Mozione di Sfiducia contro il Segretario ${game.leader.name} per Tradimento del Manifesto!`;
      document.getElementById('mBody').innerHTML = `
        La Direzione Nazionale, i parlamentari e la base militante di <strong>${p.name}</strong> sono in rivolta aperta!<br><br>
        Hai spostato radicalmente il programma del partito lontano dai suoi valori fondativi (Scostamento dallo Statuto: <strong>${drift}</strong>, Fiducia interna crollata al <strong>${p.leaderTrust}%</strong>, Consenso attuale: <strong>${p.poll}%</strong>).<br>
        Il capocorrente <strong>${challenger}</strong> ha depositato una mozione di sfiducia immediata per destituirti da Segretario Nazionale.<br><br>
        Come rispondi all'ultimatum dell'Assemblea Nazionale?
      `;
      const box = document.getElementById('mChoices');
      box.innerHTML = '';

      // Opzione 1: Vai alla conta al Congresso Straordinario di Sfiducia
      const b1 = document.createElement('button');
      b1.className = 'm-btn';
      const winChance = Math.max(5, Math.min(85, Math.round(game.leader.internalSupport * 0.55 + p.leaderTrust * 0.45 - drift * 12)));
      b1.innerHTML = `<strong>⚔️ Affronta la Conta in Assemblea Nazionale (Chance di sopravvivenza: ~${winChance}%)</strong><span>Se perdi il voto, vieni destituito da Segretario e ${challenger} ripristina il programma originario di ${p.short}!</span>`;
      b1.onclick = () => {
        const roll = Math.random() * 100;
        if (roll <= winChance) {
          p.baseStances = { ...p.stances };
          p.baseIdeo = getPartyIdeoScore(p);
          p.leaderTrust = 62;
          // La minoranza scissionista abbandona il partito!
          closeModal({ resolveDecision: true });
          executePartySplit(p, false);
          addFeed(`👑 <strong>Sopravvissuto alla sfiducia in ${p.short}:</strong> ${game.leader.name} piega la fronda interna e impone la nuova linea ideologica, ma l'ala ortodossa di ${challenger} fa una scissione immediata!`, 'cr');
        } else {
          // SFIDUCIATO E DESTITUITO!
          const oldSec = game.leader.name;
          p.leader = challenger;
          p.leaderAge = p.wingAge || 48;
          p.wingLeader = oldSec;
          p.wingAge = game.leader.age;
          p.stances = { ...p.baseStances };
          p.leaderTrust = 82;
          p.cohesion = 78;
          game.partyRole = 'member';
          game.leader.internalSupport = 22;
          adjustPlayerReputation(-10, 'Sconfitta e destituzione per incoerenza programmatica');
          syncPartyNameWithLeader(p, challenger);
          recordPoliticianHistory(oldSec, `Sfiduciato da Segretario Nazionale di ${p.short} all'Assemblea Straordinaria`, `Capocorrente ${p.short}`);
          recordPoliticianHistory(challenger, `Eletto Segretario Nazionale di ${p.short} dopo sfiducia a ${oldSec}`, `Segretario Nazionale ${p.short}`);
          recalcDynamicVetoes();
          recalcPolls(true);
          addFeed(`🔨 <strong>Segretario sfiduciato e destituito!</strong> L'Assemblea di <strong>${p.name}</strong> sfiducia <strong>${oldSec}</strong>: nuovo segretario <strong>${challenger}</strong>, torna la linea storica.`, 'cr');
          setTicker(`RIBALTONE IN ${p.short}: ${oldSec} sfiduciato dalla base! ${challenger} nuovo Segretario.`);
          closeModal({ resolveDecision: true });
        }
        updateAllUI();
      };
      box.appendChild(b1);

      // Opzione 2: Ritira la svolta e ripristina lo Statuto originario
      const b2 = document.createElement('button');
      b2.className = 'm-btn';
      b2.innerHTML = `<strong>🏳️ Fai Marcia Indietro: Ritira le modifiche e ripristina il Programma Storico di ${p.short}</strong><span>Salvi la poltrona di Segretario (Fiducia torna al 65%), ma perdi -7 Reputazione e -12% Forza Corrente per l'umiliazione politica.</span>`;
      b2.onclick = () => {
        p.stances = { ...p.baseStances };
        p.leaderTrust = 65;
        p.cohesion = 75;
        adjustPlayerReputation(-7, 'Retromarcia sulla linea del partito');
        game.leader.internalSupport = Math.max(20, game.leader.internalSupport - 12);
        recalcDynamicVetoes();
        recalcPolls(true);
        addFeed(`🏳️ <strong>Retromarcia in direzione ${p.short}:</strong> ${game.leader.name} ritira la svolta programmatica per evitare la sfiducia.`, 'cr');
        closeModal({ resolveDecision: true }); updateAllUI();
      };
      box.appendChild(b2);

      // Opzione 3: Lascia il partito e fonda una scissione con le tue nuove idee
      const b3 = document.createElement('button');
      b3.className = 'm-btn';
      b3.innerHTML = `<strong>⚡ Strappa col Partito: Lascia ${p.short} al suo vecchio programma e guida una Scissione sulla tua nuova linea!</strong><span>${p.short} torna al suo programma originario con ${challenger}, mentre tu fondi un nuovo partito con i tuoi fedelissimi.</span>`;
      b3.onclick = () => {
        const myNewStances = { ...p.stances };
        p.stances = { ...p.baseStances };
        closeModal({ resolveDecision: true });
        executePartySplit(p, true, myNewStances);
        updateAllUI();
      };
      box.appendChild(b3);

      const impKey = `secretary_impeachment:${p.id}:${game.turn}`;
      openModal(undefined, undefined, undefined, {
        kind: 'decision',
        eventKey: impKey,
        pendingDecision: {
          key: impKey,
          title: `Assemblea Straordinaria ${p.short}`,
          reopenType: 'secretary_impeachment',
          payload: { partyId: p.id }
        }
      });
    }

    /* 1.9.9.4: Ecologia unificata (nessun partito immortale per costruzione: SVP, regionali e partito del giocatore inclusi).
       I partiti regionali seguono la loro soglia territoriale reale; il partito del giocatore apre una modale decisionale con scelte chiare. */
export function openPlayerPartyExtinctionModal(party, reason) {
      if (!party || party.id !== game.playerPartyId || game.isDictatorship) return false;
      const evKey = `player_party_extinction:${party.id}:${Math.floor((game.turn || 0) / 30)}`;
      if (isEventResolved(evKey)) return false;

      const others = (game.parties || []).filter(x => x && x.id !== party.id);
      if (others.length === 0) return false;
      const sameRegOthers = isRegionalParty(party)
        ? others.filter(x => isRegionalParty(x) && x.regionalBase.regId === party.regionalBase.regId)
        : [];
      const heirPool = sameRegOthers.length > 0 ? sameRegOthers : others;
      const heirParty = [...heirPool].sort((a, b) => Math.abs(getPartyIdeoScore(a) - getPartyIdeoScore(party)) - Math.abs(getPartyIdeoScore(b) - getPartyIdeoScore(party)))[0];

      const indMeta = getIndependentIdeologyMeta('player_leader_pol');
      const isSecretary = game.partyRole === 'secretary';
      const rescueUsedCount = Number(party.playerRescueUsedCount) || 0;
      const canUseRescue = Boolean(
        isSecretary &&
        rescueUsedCount < 1 &&
        ((game.funds || 0) >= 120 || (game.ap || 0) >= 45)
      );
      const regNote = isRegionalParty(party)
        ? `Consenso in ${party.regionalBase.regId}: <strong>${(game.regionPolls?.[party.regionalBase.regId]?.[party.id] || 0).toFixed(1)}%</strong> • `
        : '';

      const actions = [
        {
          label: `🤝 Confluisci con i quadri in ${heirParty.name} (${heirParty.short}) — 0 ⚡`,
          fn: () => resolvePlayerPartyExtinctionChoice(party.id, 'merge', heirParty.id, reason, evKey)
        },
        {
          label: `🧭 Sciogli la sigla e prosegui come ${indMeta.fullLabel} — 0 ⚡`,
          fn: () => resolvePlayerPartyExtinctionChoice(party.id, 'independent', heirParty.id, reason, evKey)
        }
      ];
      if (canUseRescue) {
        const payLabel = (game.funds || 0) >= 120 ? '€ 120k cassa' : '45 ⚡';
        actions.push({
          label: `💶 Rifondazione e salvataggio d'emergenza (${payLabel}, 1 volta) — 18 mesi`,
          fn: () => resolvePlayerPartyExtinctionChoice(party.id, 'rescue', heirParty.id, reason, evKey)
        });
      }

      openModal(`⚰️ Crisi Esistenziale di ${party.name} (${party.short})`,
        `<div style="font-size:13.5px; line-height:1.6; color:var(--text);">
          <strong>${party.name} (${party.short})</strong> ha raggiunto la soglia critica di scioglimento.<br><br>
          • <strong>Motivo:</strong> ${reason}<br>
          • <strong>Stato attuale:</strong> ${regNote}Sondaggio nazionale <strong>${Number(party.poll || 0).toFixed(1)}%</strong> • Seggi Camera: <strong>${party.seats || 0}</strong> • Coesione: <strong>${Math.round(party.cohesion || 0)}%</strong><br>
          • <strong>Erede politico più affine:</strong> <strong style="color:${heirParty.color};">${heirParty.name} (${heirParty.short})</strong><br><br>
          ${isSecretary
            ? (canUseRescue
                ? `Puoi guidare una confluenza ordinata in <strong>${heirParty.short}</strong>, sciogliere la sigla proseguendo come <strong>${indMeta.fullLabel}</strong>, oppure tentare un'ultima rifondazione d'emergenza (valida per 18 mesi).`
                : `Non disponi più di margini per un salvataggio d'emergenza (o è già stato utilizzato): decidi se confluire in <strong>${heirParty.short}</strong> o proseguire come <strong>${indMeta.fullLabel}</strong>.`)
            : `Da ${game.partyRole === 'member' ? 'Capocorrente' : 'dirigente'}, decidi se seguire i quadri nella confluenza in <strong>${heirParty.short}</strong> o proseguire il tuo percorso come <strong>${indMeta.fullLabel}</strong>.`}
        </div>`,
        actions,
        {
          kind: 'decision',
          eventKey: evKey,
          pendingDecision: {
            key: evKey,
            title: `Scioglimento di ${party.short}`,
            reopenType: 'player_party_extinction',
            payload: { partyId: party.id, reason }
          }
        }
      );
      return true;
    }

export function resolvePlayerPartyExtinctionChoice(partyId, choice, heirPartyId = null, reason = 'Esaurimento elettorale', evKey = null) {
      const party = (game.parties || []).find(x => x && x.id === partyId);
      if (evKey) clearPendingDecision(evKey);
      else if (game.pendingDecision?.reopenType === 'player_party_extinction') clearPendingDecision(game.pendingDecision.key);
      if (!party) {
        closeModal();
        updateAllUI();
        return false;
      }

      if (choice === 'rescue') {
        if ((game.funds || 0) >= 120) {
          applyFundsDelta(-120, { source: "Salvataggio emergenza", feedFn: addFeed });
        } else if ((game.ap || 0) >= 45) {
          game.ap = Math.max(0, game.ap - 45);
        } else {
          notifyGame('Risorse insufficienti per il salvataggio d\'emergenza!');
          return false;
        }
        party.playerRescueUsedCount = (Number(party.playerRescueUsedCount) || 0) + 1;
        party.playerRescueGraceUntilTurn = (game.turn || 0) + 540;
        party.subThresholdWeeks = 52;
        party.lowPollWeeks = 0;
        party.cohesion = Math.min(85, (party.cohesion || 42) + 12);
        if (isRegionalParty(party)) {
          party.regionalStrength = Math.min(party.regionalPeakCap || 40, (party.regionalStrength || 12) + 5.0);
        } else {
          applyPersistentPollDelta(game, party.id, 0.25);
        }
        recalcPolls(true);
        addFeed(`💶 <strong>Rifondazione D'EMERGENZA di ${party.short.toUpperCase()}:</strong> ${game.leader.name} avvia il piano di salvataggio (18 mesi per tornare sopra soglia).`, 'ok');
        closeModal();
        updateAllUI();
        return true;
      }

      const heirParty = (game.parties || []).find(x => x && x.id === heirPartyId && x.id !== party.id)
        || (game.parties || []).filter(x => x && x.id !== party.id).sort((a, b) => Math.abs(getPartyIdeoScore(a) - getPartyIdeoScore(party)) - Math.abs(getPartyIdeoScore(b) - getPartyIdeoScore(party)))[0];

      const wasPlayerPoliticalPM = Boolean(
        normPolName(game.currentPM) === normPolName(game.leader.name) &&
        !game.isTechnicalGov &&
        !game.isDictatorship
      );
      const heirInGov = Boolean(heirParty && heirParty.inGov);

      closeModal();
      dissolveParty(party, reason, heirParty, { playerChoice: choice === 'merge' ? 'merge' : 'independent' });

      if (wasPlayerPoliticalPM && (choice !== 'merge' || !heirInGov)) {
        checkAndTriggerPremierDefectionCrisis(party, `Scioglimento di ${party.short}`);
      }
      updateAllUI();
      return true;
    }

export function checkPartyExtinction() {
      const toDissolve = [];
      let extLeftCount = game.parties.filter(x => getPartyFamilyKey(x) === 'estrema_sinistra').length;
      let extRightCount = game.parties.filter(x => getPartyFamilyKey(x) === 'estrema_destra').length;

      game.parties.forEach(p => {
        if (!p) return;
        if (p.newlyFoundedGraceWeeks && p.newlyFoundedGraceWeeks > 0) {
          p.newlyFoundedGraceWeeks--;
          return;
        }
        const regional = isRegionalParty(p);
        const regShare = regional ? (Number(game.regionPolls?.[p.regionalBase.regId]?.[p.id]) || 0) : 0;
        const hasRealBase = hasRealInstitutionalOrRegionalBase(p);
        const pollVal = Number(p.poll) || 0;

        // Direttiva G.1 (1.12): contatori settimanali sotto soglia minima (<0.3% e <0.1%) con erosione organizzativa
        if (!hasRealBase && pollVal < 0.3) {
          p.belowMinPollWeeks = (p.belowMinPollWeeks || 0) + 1;
          p.cohesion = Math.max(22, (p.cohesion || 75) - 1.0);
          p.orgStrength = Math.max(15, (p.orgStrength || 40) - 0.5);
          if (pollVal < 0.1) {
            p.belowZeroOneWeeks = (p.belowZeroOneWeeks || 0) + 1;
          } else {
            p.belowZeroOneWeeks = 0;
          }
        } else {
          p.belowZeroOneWeeks = 0;
          p.belowMinPollWeeks = Math.max(0, (p.belowMinPollWeeks || 0) - 2);
        }

        if (regional) {
          if (((p.seats || 0) === 0 && regShare < 16.0) || regShare < 10.0) {
            p.subThresholdWeeks = (p.subThresholdWeeks || 0) + 1;
          } else {
            p.subThresholdWeeks = 0;
          }
          if (regShare < 7.5 && (p.cohesion || 70) < 40) {
            p.lowPollWeeks = (p.lowPollWeeks || 0) + 1;
          } else {
            p.lowPollWeeks = 0;
          }
        } else {
          if (pollVal < 1.5 && (p.seats || 0) === 0) {
            p.subThresholdWeeks = (p.subThresholdWeeks || 0) + 1;
          } else {
            p.subThresholdWeeks = 0;
          }
          if (pollVal <= 0.25 && (p.seats || 0) === 0 && (p.cohesion || 70) < 38) {
            p.lowPollWeeks = (p.lowPollWeeks || 0) + 1;
          } else {
            p.lowPollWeeks = 0;
          }
        }

        const fam = getPartyFamilyKey(p);
        const jitterWeeks = fnv1aHash(p.id) % 11; // 0..10 settimane per scaglionare le estinzioni
        const isSpawned = p.id.startsWith('mov_') || p.id.startsWith('split_') || p.id.startsWith('regsplit_');
        const zeroElec = p.consecutiveZeroSeatElections || 0;
        let reason = null;
        let isZombieExtinction = false;

        // Direttiva G.2 (1.12): canale prioritario anti-zombie (<0.1% per 26..36 sett. o <0.3% per 38..48 sett. senza base reale)
        if (!hasRealBase && (p.belowZeroOneWeeks || 0) >= (26 + jitterWeeks)) {
          reason = "Azzeramento elettorale prolungato (sotto lo 0,1% senza seggi né base territoriale)";
          isZombieExtinction = true;
        } else if (!hasRealBase && (p.belowMinPollWeeks || 0) >= (38 + jitterWeeks)) {
          reason = "Consenso stabilmente sotto soglia minima (< 0,3%) senza rappresentanza istituzionale";
          isZombieExtinction = true;
        }

        // Per i canali di lungo periodo (> 0.3%), preserva la tutela minima d'area; per i partiti zombie (< 0.3%) nessuna immunità eterna!
        if (!reason) {
          if (p.id !== game.playerPartyId) {
            if (fam === 'estrema_sinistra' && extLeftCount <= 1) return;
            if (fam === 'estrema_destra' && extRightCount <= 1) return;
          }
          if (regional) {
            if (!hasRealBase && (p.seats || 0) === 0 && regShare < 14.0 && (p.subThresholdWeeks || 0) >= 104) {
              reason = `Declino territoriale in ${p.regionalBase.regId} (sotto il 14% per oltre due anni fuori dal Parlamento)`;
            } else if (!hasRealBase && zeroElec >= 2 && regShare < 18.5) {
              reason = `Esaurimento politico dopo due legislature consecutive senza seggi (${regShare.toFixed(1)}% in ${p.regionalBase.regId})`;
            } else if (!hasRealBase && (p.lowPollWeeks || 0) >= 16) {
              reason = `Crollo del radicamento locale in ${p.regionalBase.regId} e crisi interna irreversibile`;
            }
          } else if (isSpawned) {
            if (!hasRealBase && pollVal < 1.15 && (p.subThresholdWeeks || 0) >= 78) {
              reason = "Confluenza nella propria area dopo oltre un anno e mezzo sotto soglia";
            } else if (!hasRealBase && zeroElec >= 2 && pollVal < 1.8) {
              reason = "Scioglimento dopo due elezioni consecutive senza rappresentanza parlamentare";
            }
          } else {
            if (!hasRealBase && pollVal < 1.15 && (p.subThresholdWeeks || 0) >= 104) {
              reason = "Esaurimento elettorale dopo oltre due anni sotto soglia fuori dal Parlamento";
            } else if (!hasRealBase && zeroElec >= 2 && pollVal < 1.85) {
              reason = "Confluenza dopo due legislature consecutive fuori dal Parlamento";
            } else if (!hasRealBase && (p.lowPollWeeks || 0) >= 12) {
              reason = "Crollo storico dei consensi dopo una lunga crisi interna";
            }
          }
        }

        if (reason) {
          if (p.id === game.playerPartyId) {
            if (!game.isDictatorship && (game.turn || 0) >= (p.playerRescueGraceUntilTurn || 0)) {
              if (!game.pendingDecision || game.pendingDecision.reopenType !== 'player_party_extinction') {
                openPlayerPartyExtinctionModal(p, reason);
              }
            }
            return;
          }
          toDissolve.push({ party: p, reason, isZombieExtinction });
          if (fam === 'estrema_sinistra') extLeftCount--;
          if (fam === 'estrema_destra') extRightCount--;
        }
      });

      toDissolve.forEach(({ party: p, reason }) => {
        if (game.parties.length <= 6) return;
        const others = game.parties.filter(x => x.id !== p.id);
        if (others.length === 0) return;
        const sameRegPool = isRegionalParty(p)
          ? others.filter(x => isRegionalParty(x) && x.regionalBase.regId === p.regionalBase.regId)
          : [];
        const heirPool = sameRegPool.length > 0 ? sameRegPool : others;
        const pScore = getPartyIdeoScore(p);
        const heir = [...heirPool].sort((a, b) => Math.abs(getPartyIdeoScore(a) - pScore) - Math.abs(getPartyIdeoScore(b) - pScore))[0];
        const dist = heir ? Math.abs(getPartyIdeoScore(heir) - pScore) : 99;

        if (heir && dist <= 0.45 && (Number(heir.poll) || 0) >= 1.5 && (p.orgStrength || 40) > 20) {
          dissolveParty(p, `Assorbimento politico e organizzativo in ${heir.name}`, heir, { mode: 'absorbed' });
        } else if (heir && dist <= 1.05 && (p.orgStrength || 40) > 20) {
          dissolveParty(p, `Scioglimento e confluenza dei quadri in ${heir.name}`, heir, { mode: 'merged' });
        } else {
          dissolveParty(p, reason || "Scioglimento definitivo per esaurimento elettorale", null, { mode: 'extinct' });
        }
      });
    }

export function dissolveParty(deadParty, reason, mergeIntoParty = null, opts = {}) {
      const others = game.parties.filter(x => x.id !== deadParty.id);
      if (others.length === 0) return;
      const mode = opts?.mode || 'merged';
      const isPureExtinct = (mode === 'extinct' && !mergeIntoParty);
      const sameRegPool = (!mergeIntoParty && isRegionalParty(deadParty))
        ? others.filter(x => isRegionalParty(x) && x.regionalBase.regId === deadParty.regionalBase.regId)
        : [];
      const heirPool = sameRegPool.length > 0 ? sameRegPool : others;
      const heirParty = isPureExtinct
        ? null
        : (mergeIntoParty || [...heirPool].sort((a, b) => Math.abs(getPartyIdeoScore(a) - getPartyIdeoScore(deadParty)) - Math.abs(getPartyIdeoScore(b) - getPartyIdeoScore(deadParty)))[0]);

      if (deadParty.seats > 0 && heirParty) {
        heirParty.seats += deadParty.seats;
      }
      if (isPureExtinct) {
        // Dispersione della simpatia residua tra tutti i partiti entro distanza <= 1.4
        const nearby = others.filter(x => !isRegionalParty(x) && Math.abs(getPartyIdeoScore(x) - getPartyIdeoScore(deadParty)) <= 1.4);
        const targets = nearby.length > 0 ? nearby : others;
        BLOCS.forEach(b => {
          const deadVal = game.blocSympathy[deadParty.id]?.[b.id] || 0;
          if (deadVal > 0 && targets.length > 0) {
            const shareEach = (deadVal * 0.65) / targets.length;
            targets.forEach(tp => {
              if (!game.blocSympathy[tp.id]) game.blocSympathy[tp.id] = {};
              game.blocSympathy[tp.id][b.id] = (game.blocSympathy[tp.id][b.id] || 10) + shareEach;
            });
          }
        });
      } else if (heirParty) {
        const affineOthers = others.filter(x => x.id !== heirParty.id && !isRegionalParty(x) && Math.abs(getPartyIdeoScore(x) - getPartyIdeoScore(deadParty)) <= 0.85);
        BLOCS.forEach(b => {
          const deadVal = game.blocSympathy[deadParty.id]?.[b.id] || 2;
          if (!game.blocSympathy[heirParty.id]) game.blocSympathy[heirParty.id] = {};
          game.blocSympathy[heirParty.id][b.id] = (game.blocSympathy[heirParty.id][b.id] || 10) + deadVal * 0.70;
          if (affineOthers.length > 0) {
            const shareEach = (deadVal * 0.30) / affineOthers.length;
            affineOthers.forEach(ao => {
              if (!game.blocSympathy[ao.id]) game.blocSympathy[ao.id] = {};
              game.blocSympathy[ao.id][b.id] = (game.blocSympathy[ao.id][b.id] || 10) + shareEach;
            });
          }
        });
        // Trasferimento parziale di regionalStrength se confluisce in un altro partito della stessa regione
        if (isRegionalParty(deadParty) && isRegionalParty(heirParty) && deadParty.regionalBase.regId === heirParty.regionalBase.regId) {
          heirParty.regionalStrength = Math.min(heirParty.regionalPeakCap || 44, (heirParty.regionalStrength || 15) + Math.max(0, (deadParty.regionalStrength || 0) * 0.45));
        }
        // Trasferimento del 50% dell'organizzazione territoriale residua all'erede
        FALLBACK_REGIONS.forEach(r => {
          const deadOrg = Number(game.regOrg?.[r.id]?.[deadParty.id]) || 0;
          if (deadOrg > 35 && game.regOrg?.[r.id]) {
            game.regOrg[r.id][heirParty.id] = Math.min(100, Math.round((game.regOrg[r.id][heirParty.id] || 40) + (deadOrg - 35) * 0.50));
          }
        });
      }

      const deadCoalId = deadParty.coalId;
      const deadId = deadParty.id;
      const deadShort = deadParty.short;
      game.dissolvedParties.push({ name: deadParty.name, short: deadParty.short, color: deadParty.color || '#94a3b8', date: fmtDate(game.date), turn: game.turn, reason });
      game.parties = game.parties.filter(x => x.id !== deadId);

      // Gestione ordinata dei politici del partito sciolto (1.9.5 / 1.9.9.4): evita roster orfani e riferimenti fantasma
      const deadPols = POLITICIANS.filter(pol =>
        isPoliticianActive(pol, { excludePlayer: true }) && getEffectivePoliticianPartyId(pol) === deadId
      ).sort((a, b) => (getPoliticianReputation(b) + (b.comp || 70)) - (getPoliticianReputation(a) + (a.comp || 70)));
      if (!game.politicianPartyMap) game.politicianPartyMap = {};
      const heirActiveCount = heirParty
        ? POLITICIANS.filter(pol => isPoliticianActive(pol) && getEffectivePoliticianPartyId(pol) === heirParty.id).length
        : 999;
      let movedToHeir = 0;
      deadPols.forEach(pol => {
        const curOff = getPersonCurrentOffice(pol);
        const isGov = Boolean(curOff && curOff.startsWith('Presidente della Regione'));
        const hasOffice = Boolean(curOff);
        if (isGov) {
          const affineHeir = heirParty && (mergeIntoParty || Math.abs(getPoliticianCurrentCompass(pol).ideoScore - getPartyIdeoScore(heirParty)) <= 0.50);
          const targetPid = affineHeir ? heirParty.id : 'ind';
          pol.partyId = targetPid;
          game.politicianPartyMap[pol.id] = targetPid;
        } else if (heirParty && (hasOffice || (heirActiveCount + movedToHeir < 32 && movedToHeir < 3))) {
          pol.partyId = heirParty.id;
          game.politicianPartyMap[pol.id] = heirParty.id;
          recordPoliticianPartyChange(pol, heirParty.id, `Confluenza dopo scioglimento di ${deadParty.short}`);
          movedToHeir++;
        } else if (!hasOffice) {
          pol.isRetiredPol = true;
          pol.retiredYear = game.date.getFullYear();
          pol.partyId = 'ind';
          game.politicianPartyMap[pol.id] = 'ind';
          recordPoliticianPartyChange(pol, 'ind', `Scioglimento di ${deadParty.short}`);
        }
      });

      // Aggiorna ministri, Presidenti d'aula e governatori collegati al partito sciolto
      const pmNorm = normPolName(game.currentPM);
      let aiPmNeedsCrisis = false;
      if (game.cabinet) {
        Object.values(game.cabinet).forEach(min => {
          if (!min) return;
          if (min.partyId === deadId || min.partyShort === deadShort) {
            const polRef = POLITICIANS.find(x => x.id === min.id || normPolName(x.name) === normPolName(min.name));
            const effPid = polRef ? getEffectivePoliticianPartyId(polRef) : 'ind';
            const useHeir = Boolean(heirParty && effPid === heirParty.id && (heirParty.inGov || game.isTechnicalGov));
            const nextPid = useHeir ? heirParty.id : 'ind';
            min.partyId = nextPid;
            if (polRef) {
              polRef.partyId = nextPid;
              game.politicianPartyMap[polRef.id] = nextPid;
            }
            if (nextPid === 'ind') {
              const im = getIndependentIdeologyMeta(min.id || min.name, { prevArea: min.indArea || null });
              min.partyShort = im.shortBadge;
              min.indArea = im.areaKey;
            } else {
              min.partyShort = heirParty.short;
            }
          }
        });
      }
      if (!game.isDictatorship && !game.isTechnicalGov && pmNorm && pmNorm !== normPolName(game.leader.name)) {
        const pmPol = POLITICIANS.find(x => normPolName(x.name) === pmNorm);
        if (pmPol && (pmPol.partyId === deadId || game.politicianPartyMap[pmPol.id] === deadId || (deadParty.inGov && normPolName(deadParty.leader) === pmNorm))) {
          const movedInGov = Boolean(heirParty && heirParty.inGov && getEffectivePoliticianPartyId(pmPol) === heirParty.id);
          if (!movedInGov) aiPmNeedsCrisis = true;
        }
      }

      syncGovernorsPartyAffiliation();

      if (game.playerPartyId === deadId) {
        if (opts.playerChoice === 'merge' && heirParty) {
          game.playerPartyId = heirParty.id;
          game.partyRole = (getPoliticianReputation(game.leader) >= 48 || game.partyRole === 'secretary' || game.partyRole === 'member') ? 'member' : 'simple_member';
          game.leader.internalSupport = Math.min(38, Math.max(14, Math.round(getPoliticianReputation(game.leader) * 0.45)));
          game.selectedDossierPartyId = heirParty.id;
          ensurePlayerInPoliticians();
          syncPlayerFlagshipIssues(heirParty);
          document.body.classList.remove('theme-ind');
          recordPoliticianHistory(game.leader.name, `Guida la confluenza di ${deadParty.short} in ${heirParty.name} (${heirParty.short})`, `${game.partyRole === 'member' ? 'Capocorrente' : 'Esponente'} ${heirParty.short}`);
          addFeed(`🤝 <strong>CONFLUENZA DI ${deadParty.name.toUpperCase()} IN ${heirParty.short.toUpperCase()}:</strong> ${reason}. Confluisci in <strong>${heirParty.name} (${heirParty.short})</strong>!`, 'ai');
        } else {
          game.playerPartyId = 'ind';
          game.partyRole = 'independent';
          ensurePlayerInPoliticians();
          document.body.classList.add('theme-ind');
          const indMeta = getIndependentIdeologyMeta('player_leader_pol');
          addFeed(`⚰️ <strong>Scioglimento del tuo partito (${deadParty.name}):</strong> ${reason}. Il partito chiude i battenti; prosegui la carriera politica come <strong>${indMeta.fullLabel}</strong>!`, 'cr');
        }
      } else {
        if (mode === 'absorbed' && heirParty) {
          addFeed(`🔗 <strong>Assorbimento politico:</strong> <strong>${deadParty.name} (${deadParty.short})</strong> viene assorbito in <strong>${heirParty.name} (${heirParty.short})</strong> (${reason}).`, 'ai');
          setTicker(`ASSORBIMENTO POLITICO: ${deadParty.name} (${deadParty.short}) entra in ${heirParty.name}!`);
        } else if (mode === 'extinct' || !heirParty) {
          addFeed(`⚰️ <strong>Scioglimento definitivo di ${deadParty.name} (${deadParty.short}):</strong> ${reason}. La sigla chiude i battenti e i suoi quadri senza incarichi lasciano la politica attiva.`, 'cr');
          setTicker(`ULTIM'ORA: ${deadParty.name} (${deadParty.short}) annuncia lo scioglimento definitivo!`);
        } else {
          addFeed(`🤝 <strong>Confluenza politica:</strong> <strong>${deadParty.name} (${deadParty.short})</strong> scioglie la struttura e confluisce in <strong>${heirParty.name} (${heirParty.short})</strong> (${reason}).`, 'ai');
          setTicker(`CONFLUENZA POLITICA: ${deadParty.name} (${deadParty.short}) confluisce in ${heirParty.name}!`);
        }
      }

      // Bonifica integrale anti-riferimenti fantasma (blocSympathy, regOrg, regionPolls, vetoes, pairRelations, speakers, governors, cabinet)
      cleanupOrphanPartyReferences();

      if (deadCoalId && deadCoalId !== 'none') {
        reconcileCoalitionsState();
      }
      refreshAllCoalitionNames({ structural: true, silent: false });
      if (heirParty) ensurePartyRegionalCoverage(heirParty.id);
      if (aiPmNeedsCrisis) {
        game.govStability = Math.min(game.govStability, 10);
      }
      syncCabinetWithSupportingParties({
        reason: `Scioglimento di ${deadParty.short}`,
        fallbackGenerator: () => generateNewPolitician('tech', { pushToRoster: true, minAge: 48, maxAge: 68 })
      });
      invalidatePoliticianCache();
      recalcPolls(true);
    }

    /* BUG FIX 2: SE IL PREMIER LASCIA IL PROPRIO PARTITO O PASSA A UN ALTRO PARTITO/COALIZIONE, IL GOVERNO CADE! */
export function checkAndTriggerPremierDefectionCrisis(oldParty, actionDesc) {
      if (typeof oldParty === 'string') { actionDesc = oldParty; oldParty = getP(); }
      if (game.currentPM !== game.leader.name || game.isDictatorship) return;
      // Registra nella memoria istituzionale la caduta per cambio di partito del Premier (cooldown 730 giorni) + blocco ministeri (1.9.7.1)
      recordOutgoingPremierForCabinetBan(game.leader.name, `Abbandono di ${oldParty?.short || 'partito'} da Premier (${actionDesc})`);
      recordInstitutionalMemory({
        polId: 'player_leader_pol',
        name: game.leader.name,
        partyId: oldParty?.id || game.playerPartyId,
        kind: 'pm_defection',
        cooldownDays: 730,
        reason: `Abbandono di ${oldParty?.short || 'partito'} da Premier (${actionDesc})`
      });
      // Il giocatore era Presidente del Consiglio e ha appena lasciato il partito che guidava il governo!
      addFeed(`🚨 <strong>Crisi di governo al Quirinale!</strong> Il Premier <strong>${game.leader.name}</strong> ha lasciato <strong>${oldParty.name}</strong> (${actionDesc}). La maggioranza parlamentare ritira la fiducia!`, 'cr');
      setTicker(`Crisi a Palazzo Chigi: ${game.leader.name} lascia ${oldParty.short}, cade il Governo!`);

      // Il vecchio partito esce dal sostegno a chi lo ha tradito e il giocatore decade subito da Premier
      const oldCoalParties = game.parties.filter(x => x.coalId === oldParty.coalId && x.seats > 0);
      const newLeadParty = [...oldCoalParties].sort((a,b)=>b.seats-a.seats)[0] || oldParty;
      const curP = getP();
      if (curP && curP.id !== 'ind' && curP.coalId !== oldParty.coalId) {
        handlePartyExitFromGovernment(curP, {
          reason: `Abbandono di ${oldParty?.short || 'partito'} da parte del Premier`,
          stabilityHit: 18,
          silentFeed: true
        });
      }
      game.govStability = 15;
      game.currentPM = newLeadParty.leader;
      game.isTechnicalGov = false;

      // Direttiva C.2 (1.9.6): il Premier sfiduciato NON decide le sorti del Paese; avvia le consultazioni del Quirinale!
      const brokenById = (curP && curP.id !== 'ind') ? curP.id : null;
      const defectedName = game.leader.name;
      const defCrisKey = `gov_fall:pm_defection:${game.turn}`;
      openModal(`💥 Cade il Governo ${defectedName} dopo l'addio a ${oldParty.name}!`,
        `<div style="font-size:13px; line-height:1.55; color:var(--text);">
          Avendo lasciato <strong>${oldParty.name}</strong> (${actionDesc}), i gruppi parlamentari di maggioranza ti hanno <strong>immediatamente sfiduciato</strong>.<br><br>
          Il Presidente della Repubblica <strong>${game.president.name}</strong> prende atto della tua decadenza da Presidente del Consiglio (blocco reincarico per <strong>2 anni</strong>) e convoca i capigruppo al Quirinale per decidere il futuro del Governo secondo la Costituzione.
        </div>`,
        [{
          label: `🏛️ Assisti alle Consultazioni al Quirinale →`,
          fn: () => {
            clearPendingDecision(defCrisKey);
            closeModal();
            runQuirinaleConsultationsFlow({
              origin: 'crisis',
              fallenPM: defectedName,
              wasTechnicalGov: false,
              pmDefected: true,
              coalitionBroken: true,
              brokenByPartyId: brokenById
            });
          }
        }],
        {
          kind: 'decision',
          eventKey: defCrisKey,
          dismissible: false,
          pendingDecision: {
            key: defCrisKey,
            title: `Crisi Governo ${defectedName}`,
            reopenType: 'gov_fall',
            payload: {
              mode: 'pm_defection',
              fallenPM: defectedName,
              brokenByPartyId: brokenById,
              reason: `Abbandono di ${oldParty.name} da parte del Premier ${defectedName}`
            }
          }
        }
      );
    }

    /* BUG FIX 1: AVANZAMENTO DEL TEMPO SEMPRE VERITIERO AL 100% (+1G, +7G, +30G) + CAMPAGNA REFERENDARIA 30G (PUNTO 4) + RESET AZIONI GIORNALIERE (PUNTO 10) */
export function reopenPendingDecisionModal() {
      const dec = game.pendingDecision;
      if (!dec || !dec.reopenType) return false;
      const payload = dec.payload || {};
      switch (dec.reopenType) {
        case 'regional_election': {
          const gov = game.governors?.[payload.regId];
          const curY = game.date.getFullYear();
          const curM = game.date.getMonth() + 1;
          const stillDue = gov && (
            payload.isEarly ||
            curY > (gov.nextElectionYear || 2028) ||
            (curY === (gov.nextElectionYear || 2028) && curM >= (gov.nextElectionMonth || 10)) ||
            (gov.approval !== undefined && gov.approval <= 18)
          );
          if (!stillDue) {
            clearPendingDecision(dec.key);
            updateAllUI();
            return false;
          }
          openRegionalElectionModal(payload.regId, Boolean(payload.isEarly));
          return true;
        }
        case 'world_event':
          triggerWorldEvent(payload.eventId || null);
          return true;
        case 'quirinale_ballot':
          openQuirinaleBallotModal(payload.ballotNum || 1);
          return true;
        case 'direct_presidential':
          openDirectPresidentialElectionModal();
          return true;
        case 'quirinale_succession':
          openQuirinaleSuccessionAnnouncementModal(payload.ev);
          return true;
        case 'premier_cessation':
          openPremierCessationAnnouncementModal(payload.ev);
          return true;
        case 'referendum_vote':
          if (payload.ref) {
            resolveActiveReferendumModal(payload.ref, false);
            return true;
          }
          break;
        case 'gov_fall':
          if (payload.mode === 'pm_defection') {
            const defKey = dec.key;
            openModal(`💥 Cade il Governo ${payload.fallenPM || 'uscente'}!`,
              `<div style="font-size:13px; line-height:1.55; color:var(--text);">
                ${payload.reason || 'Abbandono del partito di maggioranza da parte del Premier.'}<br><br>
                Il Presidente della Repubblica <strong>${game.president.name}</strong> prende atto della decadenza e convoca i capigruppo al Quirinale.
              </div>`,
              [{
                label: `🏛️ Assisti alle Consultazioni al Quirinale →`,
                fn: () => {
                  clearPendingDecision(defKey);
                  closeModal({ resolveDecision: true, eventKey: defKey });
                  runQuirinaleConsultationsFlow({
                    origin: 'crisis',
                    fallenPM: payload.fallenPM,
                    wasTechnicalGov: false,
                    pmDefected: true,
                    coalitionBroken: true,
                    brokenByPartyId: payload.brokenByPartyId || null
                  });
                }
              }],
              {
                kind: 'decision',
                eventKey: defKey,
                dismissible: false,
                pendingDecision: dec
              }
            );
            return true;
          }
          triggerDramaticGovFallModal(payload.reason || 'Crisi di governo.');
          return true;
        case 'party_congress': {
          const pt = game.parties.find(x => x.id === payload.partyId);
          if (pt) { openPartyCongressModal(pt); return true; }
          break;
        }
        case 'secretary_impeachment': {
          const pt = game.parties.find(x => x.id === payload.partyId) || getP();
          if (pt) { openSecretaryImpeachmentModal(pt); return true; }
          break;
        }
        case 'defection_offer': {
          const pol = getPoliticianById(payload.polId);
          const fromP = game.parties.find(x => x.id === payload.fromPartyId);
          const toP = game.parties.find(x => x.id === payload.toPartyId);
          if (pol && fromP && toP) { openDefectionOfferModal(pol, fromP, toP); return true; }
          break;
        }
        case 'coalition_admission': {
          const appP = game.parties.find(x => x.id === payload.applicantPartyId);
          if (appP && payload.coalId) { openCoalitionAdmissionRequestModal(appP, payload.coalId); return true; }
          break;
        }
        case 'consultations': {
          const handler = getPendingDecisionReopenHandler();
          if (typeof handler === 'function') { handler(); return true; }
          if (payload.subType === 'formateur_neg' && payload.ctx) {
            const forces = buildParliamentaryForcesRanking(payload.ctx);
            const matchForce = forces.find(f => f.key === payload.forceKey) || forces[0];
            if (matchForce) {
              openPlayerFormateurNegotiationModal(matchForce, payload.roundNum || 1, payload.ctx, payload);
              return true;
            }
          }
          if (payload.ctx) { runQuirinaleConsultationsFlow(payload.ctx); return true; }
          break;
        }
        case 'speaker_offer': {
          if (payload.offer) {
            openPlayerSpeakerOfferModal(payload.offer);
            return true;
          }
          break;
        }
        case 'ex_secretary_cabinet_pressure': {
          const rec = (game.pendingCabinetPressures || []).find(r => r && r.key === payload.key && r.status === 'pending');
          if (rec) {
            openExSecretaryCabinetPressureModal(rec);
            return true;
          }
          clearPendingDecision(dec.key);
          updateAllUI();
          return false;
        }
        case 'player_party_extinction': {
          const pt = (game.parties || []).find(x => x && x.id === payload.partyId);
          if (pt && pt.id === game.playerPartyId) {
            openPlayerPartyExtinctionModal(pt, payload.reason || 'Esaurimento elettorale');
            return true;
          }
          clearPendingDecision(dec.key);
          updateAllUI();
          return false;
        }
        case 'national_elections': {
          triggerElections(payload.reason || 'Urne chiuse dopo la campagna elettorale!');
          return true;
        }
        case 'manual_gov_formation': {
          if (Array.isArray(draftGovParties) && draftGovParties.length > 0) {
            openManualGovernmentFormationModal(draftGovParties, draftPMName, draftCoalKey, { isReshuffle: false });
            return true;
          }
          if (Array.isArray(payload.partyIds) && payload.partyIds.length > 0) {
            const rebuilt = payload.partyIds
              .map(pid => (game.parties || []).find(pt => pt && pt.id === pid))
              .filter(Boolean);
            if (rebuilt.length > 0) {
              openManualGovernmentFormationModal(rebuilt, payload.pmName || game.leader.name, payload.coalKey || 'none', {
                isReshuffle: false,
                restoredDraft: {
                  cabinet: payload.draftCabinet || null,
                  senateId: payload.draftSenateId || null,
                  chamberId: payload.draftChamberId || null
                }
              });
              return true;
            }
          }
          const handler = getPendingDecisionReopenHandler();
          if (typeof handler === 'function') { handler(); return true; }
          break;
        }
        case 'personal_party_fate':
        case 'coup_trial': {
          const handler = getPendingDecisionReopenHandler();
          if (typeof handler === 'function') { handler(); return true; }
          break;
        }
        default: {
          const handler = getPendingDecisionReopenHandler();
          if (typeof handler === 'function') { handler(); return true; }
          break;
        }
      }
      // Fallback anti-soft-lock: se la decisione pendente non è più ricostruibile, sblocca in sicurezza
      clearPendingDecision(dec.key);
      updateAllUI();
      return false;
    }

// Gruppo 2 (1.14): Evoluzione giornaliera della Reputazione (deriva lenta verso 50 se inattivo, governo stabile, coerenza annuale, settore ministeriale)
export function dailyReputationStep() {
  if (!game.leader || game.isDead) return;
  const curTurn = game.turn || 0;
  const curRep = Number.isFinite(Number(game.leader._reputationExact))
    ? Number(game.leader._reputationExact)
    : getPoliticianReputation(game.leader);
  game.leader._reputationExact = curRep;
  game.leader.reputation = Math.max(0, Math.min(100, Math.round(curRep)));

  const p = getP();
  const isPlayerPM = normPolName(game.currentPM) === normPolName(game.leader.name);
  const myMin = getPlayerMinistry();
  const isInActiveGov = Boolean(
    !game.isRetired && !game.isImprisoned && !game.isDictatorship &&
    (isPlayerPM || myMin || (game.partyRole === 'secretary' && p && p.id !== 'ind' && p.inGov))
  );

  const inactiveDays = curTurn - (Number(game.leader.lastPlayerActionTurn) || 0);
  if ((game.isRetired || (!isInActiveGov && inactiveDays >= 30)) && Math.abs(curRep - 50) > 0.2) {
    const stepMag = Math.min(Math.abs(curRep - 50), Math.max(0.015, Math.abs(curRep - 50) * 0.0010));
    const delta = Math.sign(50 - curRep) * stepMag;
    adjustPlayerReputation(delta, '', { isPassiveDecay: true, noActivityBump: true, raw: true });
  }

  if (isInActiveGov && (game.govStability || 0) >= 50) {
    game.leader._stableGovDays = (Number(game.leader._stableGovDays) || 0) + 1;
    if (game.leader._stableGovDays > 0 && game.leader._stableGovDays % 365 === 0) {
      adjustPlayerReputation(2.5, 'Un anno di governo stabile', { isPassiveDecay: true, noActivityBump: true });
    }
  } else if (isInActiveGov && (game.govStability || 0) < 30) {
    game.leader._stableGovDays = 0;
  }

  // Coerenza politica: anni senza cambi di partito
  if (!game.isRetired && !game.isImprisoned && !game.isDead && curTurn > 0) {
    const sinceSwitch = curTurn - (Number(game.leader.lastPartyChangeTurn) || 0);
    if (sinceSwitch > 0 && sinceSwitch % 365 === 0) {
      const hasP = Boolean(p && p.id !== 'ind' && game.partyRole !== 'independent');
      const bonus = (hasP && computePartyDrift(p) <= 0.45) ? 2 : 1;
      adjustPlayerReputation(bonus, 'Coerenza politica annuale', { isPassiveDecay: true, noActivityBump: true });
    }
  }

  // Monitoraggio semestrale settore da ministro (equivalente +2/+5 o -2/-6 l'anno)
  if (myMin && !game.isRetired && !game.isImprisoned) {
    const tr = game.leader._ministryTracker;
    if (!tr || tr.minId !== myMin.ministry.id) {
      game.leader._ministryTracker = {
        minId: myMin.ministry.id,
        startTurn: curTurn,
        startSpread: game.spread,
        startGdp: game.gdp,
        startStab: game.govStability,
        actionsCount: 0
      };
    } else if (curTurn - tr.startTurn >= 180) {
      const improved = (tr.actionsCount >= 2) && (game.spread <= tr.startSpread + 8) && (game.gdp >= tr.startGdp - 0.1);
      const collapsed = (game.spread >= 210 || game.gdp < 0 || game.govStability < 30) && tr.actionsCount === 0;
      if (improved) {
        const gain = Math.min(2.5, 1.5 + (tr.actionsCount >= 4 ? 1.0 : 0.5));
        adjustPlayerReputation(gain, `Risultati del dicastero (${myMin.ministry.name.split(' (')[0]})`, { isPassiveDecay: true, noActivityBump: true });
      } else if (collapsed) {
        const drop = (game.gdp < -0.5 || game.spread >= 250) ? -3.0 : -1.5;
        adjustPlayerReputation(drop, `Difficoltà nel settore (${myMin.ministry.name.split(' (')[0]})`, { isPassiveDecay: true, noActivityBump: true });
      }
      game.leader._ministryTracker = {
        minId: myMin.ministry.id,
        startTurn: curTurn,
        startSpread: game.spread,
        startGdp: game.gdp,
        startStab: game.govStability,
        actionsCount: 0
      };
    }
  } else if (game.leader._ministryTracker) {
    game.leader._ministryTracker = null;
  }

  // Deriva leggera mensile verso 50 anche per gli altri politici AI (mantiene distribuzione realistica nel lungo periodo)
  if (curTurn > 0 && curTurn % 30 === 0) {
    for (const pol of POLITICIANS) {
      if (!pol || isPlayerPolitician(pol) || pol.isDeceased || pol.isRetiredPol) continue;
      const r = getPoliticianReputation(pol);
      if (Math.abs(r - 50) > 1) {
        const drift = Math.sign(50 - r) * (Math.abs(r - 50) > 18 ? 1 : (Math.random() < 0.35 ? 1 : 0));
        pol.reputation = Math.max(0, Math.min(100, Math.round(r + drift)));
      }
    }
  }
}

export function nextTurns(days) {
      if (game.isDead) {
        notifyGame("La tua parabola politica e storica si è conclusa con la tua scomparsa terrena.");
        return;
      }
      // Invariante 1.9.9.1: non avanzare mai la data se esiste una decisione pendente o una finestra modale aperta
      if (hasPendingDecision()) {
        if (typeof document === 'undefined' || !document.getElementById('modalBg')?.classList.contains('open')) {
          reopenPendingDecisionModal();
        }
        updateAllUI();
        return;
      }
      if (typeof document !== 'undefined' && document.getElementById('modalBg')?.classList.contains('open')) {
        return;
      }
      let pendingWorldEvent = false;
      let justFreedFromPrison = false;
      let finishedRef = null;
      let govFallenReason = null;
      let pendingQuirinaleSuccession = null;
      let pendingPremierCessation = null;

      for (let i = 0; i < days; i++) {
        const modalOpenAtDayStart = Boolean(document.getElementById('modalBg')?.classList.contains('open'));
        game.turn++;
        game.turnActionsUsed = [];
        const prevYear = game.date.getFullYear();
        game.date = new Date(game.date.getFullYear(), game.date.getMonth(), game.date.getDate() + 1);

        // PUNTO 33 (1.8): Controllo mortalità naturale sopra gli 80 anni
        if (game.leader.age >= 80 && !game.isDead) {
          const dailyMortalityChance = (game.leader.age - 78) * 0.00015;
          if (Math.random() < dailyMortalityChance) {
            triggerPlayerNaturalDeathModal();
            return;
          }
        }

        // Sconto giornaliero della pena se il giocatore è personalmente detenuto a Rebibbia
        if (game.isImprisoned && game.prisonDaysLeft > 0) {
          game.prisonDaysLeft--;
          if (game.prisonDaysLeft <= 0) {
            game.isImprisoned = false;
            game.prisonDaysLeft = 0;
            game.prisonReason = null;
            justFreedFromPrison = true;
            game._queuedPrisonReleaseModal = true;
            addFeed(`🔓 <strong>Fine pena e scarcerazione da Rebibbia:</strong> <strong>${game.leader.name}</strong> ha scontato la condanna e torna un libero cittadino!`, 'ok');
            setTicker(`REBIBBIA: ${game.leader.name} scarcerato per fine pena. Torna nell'arena politica.`);
          }
        }

        // Punto 4 v6.2 & Punto 13 (1.9): Avanzamento giornaliero della Campagna Referendaria (30g, o 15g in Assemblearismo)
        if (game.activeReferendum && !game.isDictatorship) {
          game.activeReferendum.daysLeft--;
          const drift = (Math.random() - 0.49) * 0.6;
          game.activeReferendum.yesPct = Math.max(12, Math.min(88, +(game.activeReferendum.yesPct + drift).toFixed(1)));
          if (game.activeReferendum.daysLeft <= 0) {
            finishedRef = game.activeReferendum;
            game.activeReferendum = null;
            const rr = document.getElementById('refRibbon');
            if (rr) rr.style.display = 'none';
            break;
          }
        }

        // Decadimento lento dei rancori storici
        Object.keys(game.betrayalMemory).forEach(a => {
          Object.keys(game.betrayalMemory[a]).forEach(b => {
            if (game.betrayalMemory[a][b].days > 0) game.betrayalMemory[a][b].days--;
          });
        });

        if (game.date.getFullYear() > prevYear) {
          annualAgingAndSuccession();
        }

        // Direttiva E.2 (1.12): ricambi generazionali distribuiti durante tutto l'anno (slice O(N/28) giornaliero)
        const dailyTurnoverRes = processDailyGenerationalTurnoverSlice();
        if (dailyTurnoverRes) {
          const qEv = dailyTurnoverRes.quirinaleEvent || null;
          const pmEv = dailyTurnoverRes.premierCessationEvent || null;
          if (qEv) {
            pendingQuirinaleSuccession = qEv;
            if (pmEv) game._queuedPremierCessationEvent = pmEv;
            break;
          }
          if (pmEv) {
            pendingPremierCessation = pmEv;
            break;
          }
        }

        // PUNTO 9 (1.7.1): SIMULAZIONE GIORNALIERA COMPLETA (Fondi, Capitale Politico ⚡, Sondaggi Nazionali e Regionali, Macroeconomia e Dinamiche IA ogni giorno!)
        weeklyCommStep();
        if (!game.isDictatorship) {
          weeklyAIDynamicsAndCoalitionEvolution();
          // I Governi Tecnici / di Unità Nazionale governano attivamente i conti e il PNRR anche se il partito del giocatore è nella maggioranza
          if (game.isTechnicalGov && !game.campaignActive && Math.random() < 0.11) {
            weeklyTechnicalGovAction();
          } else if (!getP().inGov && Math.random() < 0.08) {
            weeklyAIGovernmentAction();
          }
          // Canale A (1.9.4): Referendum abrogativi/propositivi dell'opposizione e dei comitati civici, attivi anche quando il giocatore è al Governo
          if (!game.campaignActive && !game.activeReferendum && Math.random() < 0.055) {
            weeklyAIOppositionReferendumCheck();
          }
        } else {
          weeklyDictatorshipStep();
        }
        weeklyMacroStep();
        dailyReputationStep();
        if (game.turn % 7 === 0) {
          checkPartyExtinction();
          ensurePartyRegionalCoverage(null, { maxPerParty: 2 });
          reconcileCoalitionsState();
        }
        if (!game.isDictatorship && game.turn % 30 === 0) {
          applyBiweeklyBandwagonAndMomentum();
          monthlyRegionalPartyDynamics();
          refreshAllCoalitionNames({ structural: false, silent: false });
        }
        if (!game.isDictatorship && !game.campaignActive && game.turn % 21 === 0) {
          tryFormNewAiCoalition();
        }

        // Se durante la giornata si è aperto un nuovo modal urgente (es. richiesta ingresso coalizione o transfuga), interrompi il salto multi-giorno per non perdere referendum o scelte!
        if (!modalOpenAtDayStart && document.getElementById('modalBg')?.classList.contains('open')) {
          break;
        }

        // Gestione campagna elettorale (se non siamo in dittatura)
        if (!game.isDictatorship) {
          if (game.campaignActive) {
            game.campaignDaysRemaining--;
            if (game.campaignDaysRemaining <= 0) {
              game.campaignActive = false;
              const cr = document.getElementById('campRibbon');
              if (cr) cr.style.display = 'none';
              updateAllUI();
              triggerElections("Urne chiuse dopo i 45 giorni di campagna elettorale!");
              return;
            }
          } else {
            const daysLeft = Math.ceil((game.nextElectionDate - game.date) / (1000 * 3600 * 24));
            if (daysLeft <= 45) {
              startElectoralCampaign("Scadenza naturale della Legislatura a 45 giorni.");
            } else if (game.govStability <= 0) {
              // PUNTO 10 (1.8.2): Interrompi subito il salto multi-giorno e mostra il modal evidente per la caduta del governo!
              govFallenReason = "La stabilità della maggioranza parlamentare è crollata a zero (crisi politica irreversibile tra le forze di governo).";
              break;
            }
          }
        }

        // Segna se è maturato un evento casuale durante il salto temporale (solo se non sei in carcere)
        if (game.turn % 14 === 0 && !game.isImprisoned && !game.isRetired) {
          pendingWorldEvent = true;
        }
        // Direttiva B.3 (1.9.9): Trazione programmatica mensile sul Political Compass (ogni 30 turni)
        if (game.turn % 30 === 0) {
          monthlyCompassProgramTraction();
        }
      }

      enforceSingleOfficeRule();
      updateAllUI();

      if (pendingQuirinaleSuccession && !game.isDictatorship && !game.isImprisoned) {
        openQuirinaleSuccessionAnnouncementModal(pendingQuirinaleSuccession);
        return;
      }

      if (pendingPremierCessation && !game.isDictatorship && !game.isImprisoned) {
        openPremierCessationAnnouncementModal(pendingPremierCessation);
        return;
      }

      // Priorità assoluta allo scrutinio di un Referendum giunto al giorno del voto (non viene MAI perso!)
      if (finishedRef) {
        resolveActiveReferendumModal(finishedRef);
        return;
      }

      if (govFallenReason) {
        triggerDramaticGovFallModal(govFallenReason);
        return;
      }

      // A fine avanzamento (dopo aver completato tutti i giorni richiesti: +1, +7 o +30), verifica eventuali modal pendenti
      if (!document.getElementById('modalBg').classList.contains('open')) {
        const dueRegElection = !game.isDictatorship && !game.isImprisoned ? checkScheduledRegionalElections() : null;
        if (finishedRef) {
          resolveActiveReferendumModal(finishedRef);
        } else if (justFreedFromPrison || game._queuedPrisonReleaseModal) {
          game._queuedPrisonReleaseModal = false;
          const prisonEvKey = `prison_release:${game.turn}`;
          openModal("🔓 Scarcerazione da Rebibbia — Ritorno in Libertà",
            `<div style="font-size:13px; color:var(--text);">
              Hai terminato di scontare la tua condanna nel Carcere di Rebibbia.<br><br>
              I cancelli si aprono: torni alla vita pubblica come <strong>Libero Cittadino / Indipendente</strong> (poiché il tuo precedente partito eversivo era stato sciolto e messo fuori legge). Puoi ora ricostruire la tua Reputazione, iscriverti a un partito o fondare un nuovo movimento politico!
            </div>`,
            [{ label: "Torna nell'Arena Politica", fn: () => { closeModal({ markInfoResolved: true, eventKey: prisonEvKey }); updateAllUI(); } }],
            { kind: 'info', eventKey: prisonEvKey }
          );
        } else if (!game.isDictatorship && !game.isImprisoned && game.date >= game.president.endDate) {
          if (game.stateForm === 'presidenziale') openDirectPresidentialElectionModal();
          else openQuirinaleBallotModal(1);
        } else if (dueRegElection) {
          openRegionalElectionModal(dueRegElection, false);
        } else if (game._queuedPlayerCongressPartyId) {
          const congPid = game._queuedPlayerCongressPartyId;
          game._queuedPlayerCongressPartyId = null;
          const congParty = (game.parties || []).find(x => x && x.id === congPid);
          if (congParty && congParty.id === game.playerPartyId && game.partyRole !== 'independent') {
            openPartyCongressModal(congParty, "Scadenza naturale del mandato di Segreteria", { initiatedByPlayer: false });
          }
        } else if (processPendingCabinetPressures()) {
          return;
        } else if (pendingWorldEvent && !game.isImprisoned && !game.isRetired) {
          triggerWorldEvent();
        }
      }
    }

    /* PUNTO 4 (v6.2), PUNTO 13 (1.9) & PUNTI 5, 8 (1.9.1): SCRUTINIO FINALE DEL REFERENDUM CON VOTO DEL GIOCATORE E SCHIERAMENTI */
export function resolveActiveReferendumModal(ref, hasVotedCitizen = false) {
      if (!ref) return;
      if (!hasVotedCitizen && !game.isImprisoned && !game.inExile) {
        openReferendumCitizenVotingBoothModal(ref, (choice) => {
          ref.citizenVote = choice;
          if (!ref.playerSide) ref.playerSide = choice;
          resolveActiveReferendumModal(ref, true);
        });
        return;
      }
      const p = getP();
      const voteDelta = ref.citizenVote === 'yes' ? 0.3 : (ref.citizenVote === 'no' ? -0.3 : 0);
      const finalYes = +Math.max(8, Math.min(92, (ref.yesPct ?? 50) + (Math.random() * 7.6 - 3.8) + voteDelta)).toFixed(1);
      const finalNo = +(100 - finalYes).toFixed(1);
      const won = finalYes > 50.0 || (finalYes === 50.0 && ref.citizenVote === 'yes');
      const campDaysLabel = ref.totalDays || (game.stateForm === 'assembleare' ? 15 : 30);
      const playerSide = ref.playerSide || ref.citizenVote || (ref.launchedByPlayer ? 'yes' : null);
      const playerWonSide = (playerSide === 'yes' && won) || (playerSide === 'no' && !won);
      const playerLostSide = (playerSide === 'yes' && !won) || (playerSide === 'no' && won);

      // Registra il blocco di 1825 giorni (5 anni, una legislatura) sul tema referendario + memoria storica (1.9.4)
      if (ref.cooldownKey) {
        game.referendumCooldowns[ref.cooldownKey] = game.turn + 1825;
        if (!game.referendumHistory || typeof game.referendumHistory !== 'object') game.referendumHistory = {};
        const prevHist = game.referendumHistory[ref.cooldownKey] || { count: 0, lastTurn: -9999 };
        game.referendumHistory[ref.cooldownKey] = {
          count: (prevHist.count || 0) + 1,
          lastTurn: game.turn
        };
      }
      game.lastReferendumEndTurn = game.turn;

      if (ref.kind === 'law') {
        const law = HOT_LAWS.find(x => x.id === ref.lawId);
        if (law) {
          // 2 anni di rispetto del verdetto referendario in Parlamento (sia con SÌ sia con NO)
          game.lawCooldowns[law.id] = Math.max(game.lawCooldowns[law.id] || 0, game.turn + 730);
        }
        if (won && law) {
          game.lawStates[law.id] = ref.targetIdx;
          const opt = law.options.find(o => o.idx === ref.targetIdx) || law.options[0];
          const beneficiaryPid = ref.launchedByPlayer ? game.playerPartyId : (ref.sponsorPartyId || game.playerPartyId);
          if (opt && opt.eff) opt.eff(game, beneficiaryPid);
          if (ref.launchedByPlayer && opt && opt.targetStance !== undefined && p.id !== 'ind' && game.partyRole === 'secretary') {
            p.stances[law.dossier] = opt.targetStance;
          }
          if (playerWonSide) {
            adjustPlayerReputation(4, 'Vittoria nel referendum');
            if (p.id !== 'ind') {
              p.credibility = Math.min(100, p.credibility + 7);
              BLOCS.forEach(b => {
                const dist = Math.abs((opt?.targetStance ?? 2) - (b.ideal[law.dossier] ?? 2));
                if (dist <= 1) shiftBloc(p.id, b.id, 6, true);
                else if (dist >= 3) shiftBloc(p.id, b.id, -3, true);
              });
            }
          } else if (playerLostSide) {
            adjustPlayerReputation(-4, 'Sconfitta nel referendum');
          }
          recalcPolls(true);
          {
            const rm = buildReferendumShortMeta(ref, game.lawStates);
            addFeed(`🗳️ <strong>Referendum approvato (${finalYes}% SÌ):</strong> ${rm.question} Entra in vigore: ${rm.yesOutcome}.`, 'ok');
            setTicker(`Referendum: vince il SÌ (${finalYes}%) — ${rm.yesOutcome}.`);
          }
        } else if (law) {
          if (playerWonSide) {
            adjustPlayerReputation(3, 'Referendum favorevole');
            if (p.id !== 'ind') {
              p.credibility = Math.min(100, p.credibility + 5);
              applyPersistentPollDelta(game, p.id, 0.45);
            }
          } else if (playerLostSide) {
            adjustPlayerReputation(-4, 'Esito referendario contrario');
          }
          // PUNTO 20 (1.8): Se il quesito era sostenuto dal Governo in carica e perde, l'Esecutivo subisce un forte contraccolpo!
          if (ref.sponsoredByGov) {
            game.govStability = Math.max(0, game.govStability - 18);
            game.spread += 9;
            game.parties.filter(x => x.inGov).forEach(x => {
              x.credibility = Math.max(15, x.credibility - 6);
              applyPersistentPollDelta(game, x.id, -0.5);
            });
            recalcPolls(true);
            {
              const rm = buildReferendumShortMeta(ref, game.lawStates);
              addFeed(`💥 <strong>Sconfitta del governo al referendum (${finalNo}% NO):</strong> bocciato "${rm.question}". Stabilità -18%, spread +9.`, 'cr');
            }
          } else {
            recalcPolls(true);
            {
              const rm = buildReferendumShortMeta(ref, game.lawStates);
              addFeed(`❌ <strong>Referendum respinto (${finalNo}% NO):</strong> ${rm.question} Esito: ${rm.noOutcome}.`, 'cr');
            }
          }
        }
      } else if (ref.kind === 'treaty') {
        if (won) {
          if (ref.treatyType === 'eu') {
            game.inEU = false;
            game.spread = Math.min(520, game.spread + 65);
            game.foreignRels.eu_com = Math.max(5, game.foreignRels.eu_com - 45);
            if (p.id !== 'ind' && playerWonSide) shiftBloc(p.id, 'piva', 8);
            addFeed(`🚨 <strong>Vittoria storica al referendum ITALEXIT (SÌ ${finalYes}% - NO ${finalNo}%)!</strong> I cittadini italiani votano l'uscita dall'Unione Europea!`, 'cr');
            setTicker(`Shock in Europa: Vince il SÌ al Referendum Italexit (${finalYes}%)! L'Italia lascia l'UE.`);
          } else if (ref.treatyType === 'nato') {
            game.inNATO = false;
            game.foreignRels.usa = Math.max(5, game.foreignRels.usa - 45);
            game.foreignRels.russia = Math.min(100, game.foreignRels.russia + 20);
            addFeed(`🚨 <strong>Vittoria al referendum sulla neutralità (SÌ ${finalYes}% - NO ${finalNo}%)!</strong> L'Italia esce dalla NATO!`, 'cr');
            setTicker(`Svolta geopolitica: Vince il SÌ (${finalYes}%), l'Italia esce dalla NATO!`);
          }
          if (playerWonSide) adjustPlayerReputation(4, 'Promessa referendaria mantenuta');
        } else {
          if (playerLostSide) adjustPlayerReputation(-4, 'Esito referendario contrario');
          else if (playerWonSide) adjustPlayerReputation(3, 'Posizione referendaria premiata');
          addFeed(`❌ <strong>Bocciato il referendum ${String(ref.treatyType || '').toUpperCase()} (SÌ ${finalYes}% - NO ${finalNo}%):</strong> Gli italiani confermano la permanenza nei trattati internazionali.`, 'cr');
        }
      }

      document.getElementById('mTag').textContent = "RISULTATO UFFICIALE DEL REFERENDUM POPOLARE (CORTE DI CASSAZIONE)";
      const resBody = `
        Si sono chiuse le urne dopo i <strong>${campDaysLabel} giorni di Campagna Referendaria</strong> su: <strong>${ref.targetLabel}</strong>.<br><br>
        ${ref.yesExplanation ? `
        <div style="background:var(--bg-2); border:1px solid var(--border); border-radius:10px; padding:12px; margin:10px 0; font-size:12.5px; line-height:1.55;">
          <div><strong style="color:#34d399;">Votare SÌ comportava:</strong> ${ref.yesAlignmentLabel ? `<span style="font-size:10.5px; font-weight:800; padding:1px 6px; border-radius:5px; background:rgba(255,255,255,0.08); margin-right:4px;">${ref.yesAlignmentLabel}</span>` : ''}${ref.yesExplanation}</div>
          <div style="margin-top:6px;"><strong style="color:#f87171;">Votare NO comportava:</strong> ${ref.noAlignmentLabel ? `<span style="font-size:10.5px; font-weight:800; padding:1px 6px; border-radius:5px; background:rgba(255,255,255,0.08); margin-right:4px;">${ref.noAlignmentLabel}</span>` : ''}${ref.noExplanation}</div>
        </div>` : ''}
        ${ref.citizenVote ? `<div style="background:rgba(56,189,248,0.12); border:1px solid rgba(56,189,248,0.45); border-radius:8px; padding:8px 11px; margin:8px 0; font-size:12.5px;">🗳️ <strong>Il tuo voto registrato nell'urna:</strong> <strong style="color:${ref.citizenVote === 'yes' ? '#34d399' : '#f87171'};">${ref.citizenVote === 'yes' ? 'SÌ' : 'NO'}</strong> (incluso nello scrutinio finale).</div>` : ''}
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; text-align:center; margin:10px 0;">
          <div class="box" style="border-color:${won?'#10b981':'var(--border)'}; margin-bottom:0;">
            <div style="font-size:11px; color:var(--muted);">VOTI FAVOREVOLI (SÌ)</div>
            <div style="font-size:24px; font-weight:900; color:#34d399;">${finalYes}%</div>
          </div>
          <div class="box" style="border-color:${!won?'#ef4444':'var(--border)'}; margin-bottom:0;">
            <div style="font-size:11px; color:var(--muted);">VOTI CONTRARI (NO)</div>
            <div style="font-size:24px; font-weight:900; color:#f87171;">${finalNo}%</div>
          </div>
        </div>
        ${playerSide ? `<div style="font-size:12px; margin-bottom:8px; font-weight:700; color:${playerWonSide ? '#34d399' : '#f87171'};">${playerWonSide ? `🏆 Il fronte del ${playerSide === 'yes' ? 'SÌ' : 'NO'} da te sostenuto ha vinto nelle urne!` : `⚠️ Il fronte del ${playerSide === 'yes' ? 'SÌ' : 'NO'} da te sostenuto è uscito sconfitto.`}</div>` : ''}
        <p style="font-size:12px; color:var(--muted);">🔒 Per legge costituzionale, questo stesso tema non potrà essere oggetto di un nuovo referendum prima di <strong>365 giorni (1 anno)</strong>.</p>
      `;
      openModal(`${won? '✅ VITTORIA DEL SÌ': '❌ VITTORIA DEL NO'} — ${ref.title}`,
        resBody,
        [{ label: "🗳️ Prendi atto del verdetto delle urne", fn: () => { closeModal(); updateAllUI(); } }]
      );
      updateAllUI();
    }

export function generateNewPolitician(partyId, opts = {}) {
      const { pushToRoster = true, region = null, minAge = undefined, maxAge = undefined } = opts || {};
      const takenNames = new Set(POLITICIANS.map(x => normPolName(x.name)));
      if (game?.leader?.name) takenNames.add(normPolName(game.leader.name));
      (game?.parties || []).forEach(pt => { if (pt?.leader) takenNames.add(normPolName(pt.leader)); });
      let fullName = '';
      let attempts = 0;
      let fn = 'Marco', ln = 'Rossi';
      do {
        fn = NEW_FIRST_NAMES[Math.floor(Math.random() * NEW_FIRST_NAMES.length)];
        ln = NEW_LAST_NAMES[Math.floor(Math.random() * NEW_LAST_NAMES.length)];
        fullName = `${fn} ${ln}`;
        attempts++;
      } while (takenNames.has(normPolName(fullName)) && attempts < 250);
      if (takenNames.has(normPolName(fullName))) {
        const suffixes = ['Berti', 'Neri', 'Galli', 'Riva', 'Mori', 'Conti', 'Villa', 'Fanti'];
        let sIdx = 0;
        do {
          fullName = `${fn} ${ln}-${suffixes[sIdx % suffixes.length]}${sIdx >= suffixes.length ? sIdx : ''}`;
          sIdx++;
        } while (takenNames.has(normPolName(fullName)));
      }
      const minObj = MINISTRIES[Math.floor(Math.random() * MINISTRIES.length)];
      const pObj = game.parties.find(x => x.id === partyId);
      let pScore;
      if (Number.isFinite(Number(opts?.targetIdeo))) {
        pScore = Math.max(0.45, Math.min(3.55, Number(opts.targetIdeo)));
      } else if (pObj) {
        pScore = getPartyIdeoScore(pObj);
      } else {
        // Direttiva 5 (1.9.9.2): diversifica il pool non-partitico (35% Sinistra, 30% Centro, 35% Destra) invece di 100% Centro
        const rDraw = Math.random();
        if (rDraw < 0.35) pScore = 0.95 + Math.random() * 0.68;
        else if (rDraw < 0.65) pScore = 1.80 + Math.random() * 0.40;
        else pScore = 2.37 + Math.random() * 0.68;
      }

      // Direttiva 2.1 (1.9.7): elimina bug Number(null)===0; fasce anagrafiche reali (28..61 quadri, 48..67 tecnici, 1.5% prodigio)
      const hasExplicitAge = (
        minAge !== null && minAge !== undefined &&
        maxAge !== null && maxAge !== undefined &&
        Number.isFinite(Number(minAge)) && Number.isFinite(Number(maxAge)) &&
        Number(maxAge) >= Number(minAge) && Number(minAge) >= 25
      );
      let genAge;
      let compVal;
      let cloutVal;
      let isProdigy = false;
      if (hasExplicitAge) {
        const lo = Math.round(Number(minAge));
        const hi = Math.round(Number(maxAge));
        genAge = lo + Math.floor(Math.random() * (hi - lo + 1));
        compVal = 76 + Math.floor(Math.random() * 16);
        cloutVal = 72 + Math.floor(Math.random() * 16);
      } else if (!partyId || partyId === 'tech') {
        genAge = 48 + Math.floor(Math.random() * 20); // 48..67 anni per tecnici/giuristi
        compVal = 80 + Math.floor(Math.random() * 14);
        cloutVal = 74 + Math.floor(Math.random() * 16);
      } else if (Math.random() < 0.015) {
        // 1.5% raro giovane prodigio (28..33 anni, talento eccezionale)
        isProdigy = true;
        genAge = 28 + Math.floor(Math.random() * 6);
        compVal = 87 + Math.floor(Math.random() * 8);
        cloutVal = 85 + Math.floor(Math.random() * 8);
      } else {
        const rTier = Math.random();
        if (rTier < 0.20) {
          genAge = 30 + Math.floor(Math.random() * 8);  // 30..37 quadri giovani emergenti
          compVal = 72 + Math.floor(Math.random() * 12);
          cloutVal = 64 + Math.floor(Math.random() * 13);
        } else if (rTier < 0.75) {
          genAge = 38 + Math.floor(Math.random() * 13); // 38..50 dirigenti maturi
          compVal = 76 + Math.floor(Math.random() * 14);
          cloutVal = 72 + Math.floor(Math.random() * 14);
        } else {
          genAge = 51 + Math.floor(Math.random() * 11); // 51..61 amministratori senior
          compVal = 79 + Math.floor(Math.random() * 13);
          cloutVal = 75 + Math.floor(Math.random() * 14);
        }
      }
      const curYearNow = (game.date instanceof Date && !isNaN(game.date.getTime())) ? game.date.getFullYear() : 2026;
      const curMonthNow = (game.date instanceof Date && !isNaN(game.date.getTime())) ? (game.date.getMonth() + 1) : 11;
      const curDayNow = (game.date instanceof Date && !isNaN(game.date.getTime())) ? game.date.getDate() : 3;
      const genBirthMonth = Math.floor(Math.random() * 12) + 1;
      const genBirthDay = Math.floor(Math.random() * 28) + 1;
      const hadBirthdayYet = (genBirthMonth < curMonthNow) || (genBirthMonth === curMonthNow && genBirthDay <= curDayNow);
      const genBirthYear = hadBirthdayYet ? (curYearNow - genAge) : (curYearNow - genAge - 1);

      // Scelta regione: prioritaria esplicita, altrimenti la meno coperta dal partito tra le 20 regioni
      let chosenRegion = (region && FALLBACK_REGIONS.some(r => r.id === region)) ? region : null;
      if (!chosenRegion && pObj && isRegionalParty(pObj)) {
        chosenRegion = pObj.regionalBase.regId;
      }
      if (!chosenRegion) {
        if (partyId && partyId !== 'tech' && partyId !== 'ind') {
          const regCounts = new Map(FALLBACK_REGIONS.map(r => [r.id, 0]));
          POLITICIANS.forEach(pol => {
            if (isPoliticianActive(pol) && getEffectivePoliticianPartyId(pol) === partyId && regCounts.has(pol.region)) {
              regCounts.set(pol.region, regCounts.get(pol.region) + 1);
            }
          });
          let minC = Infinity;
          regCounts.forEach(v => { if (v < minC) minC = v; });
          const leastCovered = [...regCounts.entries()].filter(([, v]) => v === minC).map(([k]) => k);
          chosenRegion = leastCovered[Math.floor(Math.random() * leastCovered.length)] || 'Lazio';
        } else {
          chosenRegion = FALLBACK_REGIONS[Math.floor(Math.random() * FALLBACK_REGIONS.length)]?.id || 'Lazio';
        }
      }

      const genEcon = +((pScore - 2.0) * 0.85).toFixed(2);
      const genSoc = +((pScore - 2.0) * 0.80).toFixed(2);
      const genScore = +pScore.toFixed(2);
      const genIndArea = classifyIndependentCompassArea(genScore);
      const genIndLabel = genIndArea === 'left' ? 'Indipendente di Sinistra' : (genIndArea === 'right' ? 'Indipendente di Destra' : 'Indipendente di Centro');

      const newPol = {
        id:'gen_' + game.turn + '_' + Math.floor(Math.random()*999999),
        name:fullName,
        age:genAge,
        birthYear:genBirthYear,
        birthMonth:genBirthMonth,
        birthDay:genBirthDay,
        enteredPoliticsTurn:game.turn,
        enteredMonth:curMonthNow,
        isProdigy,
        gender:['Giulia','Chiara','Elena','Francesca','Sara','Martina','Valentina','Federica','Alessia','Beatrice','Silvia','Laura','Roberta','Anna','Claudia','Monica','Paola','Serena','Ilaria','Camilla','Veronica','Arianna','Irene','Marta','Elisa','Caterina','Lucia','Giorgia','Sofia','Alice'].includes(fn) ? 'F' : 'M',
        region:chosenRegion,
        partyId:partyId || 'tech',
        role:pObj ? `Parlamentare / Dirigente (${pObj.short})` : genIndLabel,
        pref:minObj.id,
        comp:compVal,
        competence:compVal,
        skill:compVal,
        reputation: Math.max(55, Math.min(68, Math.round(55 + (cloutVal - 68) * 0.45))),
        loyalty:82,
        ideo:[genEcon, genSoc, genScore],
        compass:{ economic:genEcon, social:genSoc, ideoScore:genScore },
        baseCompass:{ economic:genEcon, social:genSoc, ideoScore:genScore },
        anchorCompass:{ economic:genEcon, social:genSoc },
        indArea:genIndArea,
        compassLog:[],
        bio:`Dirigente politico emergente di ${pObj ? pObj.name : genIndLabel}.`,
        history:[`${fmtDate(game.date)}: Eletto nei quadri dirigenti di ${pObj ? pObj.name : genIndLabel}`]
      };
      if (pushToRoster) {
        POLITICIANS.push(newPol);
        if (!game.politicianPartyMap) game.politicianPartyMap = {};
        game.politicianPartyMap[newPol.id] = newPol.partyId;
        invalidatePoliticianCache();
      }
      return newPol;
    }

export function openQuirinaleSuccessionAnnouncementModal(ev) {
      if (!ev) return;
      const isDeath = ev.kind === 'death';
      const isPlayerResign = ev.kind === 'player_resignation';
      const dateStr = fmtDate(ev.date instanceof Date ? ev.date : game.date);
      const ageStr = `${ev.age} anni`;
      const supplenteName = ev.supplenteName || game.senateSpeaker?.name || 'Il Presidente del Senato';
      const isPresidential = game.stateForm === 'presidenziale';

      // Notizia ANSA coerente con la sequenza: annuncia l'evento senza spoilerare elezioni già aperte
      if (isDeath) {
        addFeed(`🖤 <strong>Lutto nazionale al Quirinale:</strong> Il ${dateStr} si è spento a ${ageStr} il Capo dello Stato <strong>${ev.name}</strong>. <strong>${supplenteName}</strong> assume la supplenza temporanea`, 'cr');
        setTicker(`Lutto nazionale: Scomparso il Presidente della Repubblica ${ev.name} (${ageStr}). Supplenza a ${supplenteName}.`);
      } else if (isPlayerResign) {
        addFeed(`📜 <strong>Dimissioni dal Quirinale:</strong> Il ${dateStr} il Capo dello Stato <strong>${ev.name}</strong> (${ageStr}) ha rassegnato le dimissioni anticipate. <strong>${supplenteName}</strong> assume la supplenza temporanea`, 'cr');
        setTicker(`Quirinale (art. 86 cost.): Dimissioni del Presidente della Repubblica ${ev.name}. Supplenza a ${supplenteName}.`);
      } else {
        addFeed(`🏛️ <strong>Dimissioni dal colle del Quirinale:</strong> Il ${dateStr} il Capo dello Stato <strong>${ev.name}</strong> (${ageStr}) rassegna le dimissioni anticipate per motivi d'età. <strong>${supplenteName}</strong> assume la supplenza temporanea`, 'cr');
        setTicker(`Quirinale (art. 86 cost.): Dimissioni anticipate del Presidente della Repubblica ${ev.name}. Supplenza a ${supplenteName}.`);
      }

      const tagEl = document.getElementById('mTag');
      if (tagEl) {
        tagEl.textContent = isDeath ? 'LUTTO NAZIONALE • PALAZZO DEL QUIRINALE' : 'PALAZZO DEL QUIRINALE • ART. 86 COST.';
      }

      const title = isDeath
        ? '🖤 Scomparsa del Presidente della Repubblica'
        : '🏛️ Dimissioni del Presidente della Repubblica';

      const bodyHtml = isDeath
        ? `<div style="font-size:13.5px; line-height:1.6; color:var(--text);">
            <div class="box" style="margin-bottom:12px; border-left:3px solid #ef4444; background:rgba(239,68,68,0.08);">
              <div style="font-size:11.5px; color:#fca5a5; font-weight:800; text-transform:uppercase; letter-spacing:0.05em; margin-bottom:4px;">Comunicato Ufficiale del Quirinale</div>
              <div style="font-size:15px; font-weight:900; color:#fff;">${ev.name}</div>
              <div style="font-size:12.5px; color:var(--muted); margin-top:4px;">
                • <strong>Data:</strong> ${dateStr}<br>
                • <strong>Età:</strong> ${ageStr}<br>
                • <strong>Supplenza:</strong> ${supplenteName}
              </div>
            </div>
            Il Paese osserva il lutto nazionale per la scomparsa del Capo dello Stato <strong>${ev.name}</strong>, spentosi il <strong>${dateStr}</strong> all'età di <strong>${ageStr}</strong>.<br><br>
            Come previsto dall'<strong>Art. 86 della Costituzione</strong>, le funzioni presidenziali sono temporaneamente assunte in supplenza da <strong>${supplenteName}</strong>. Alla chiusura di questo comunicato verrà aperta la votazione per il nuovo Capo dello Stato.
          </div>`
        : `<div style="font-size:13.5px; line-height:1.6; color:var(--text);">
            <div class="box" style="margin-bottom:12px; border-left:3px solid var(--gold); background:rgba(245,158,11,0.08);">
              <div style="font-size:11.5px; color:var(--gold-lt); font-weight:800; text-transform:uppercase; letter-spacing:0.05em; margin-bottom:4px;">Comunicato Ufficiale del Quirinale</div>
              <div style="font-size:15px; font-weight:900; color:#fff;">${ev.name}</div>
              <div style="font-size:12.5px; color:var(--muted); margin-top:4px;">
                • <strong>Data:</strong> ${dateStr}<br>
                • <strong>Età:</strong> ${ageStr}<br>
                • <strong>Supplenza:</strong> ${supplenteName}
              </div>
            </div>
            Il Presidente della Repubblica <strong>${ev.name}</strong> (${ageStr}) ha rassegnato le dimissioni anticipate in data <strong>${dateStr}</strong>.<br><br>
            Ai sensi dell'<strong>Art. 86 della Costituzione</strong>, <strong>${supplenteName}</strong> assume temporaneamente la supplenza. Alla chiusura di questo comunicato verrà aperta la votazione per il nuovo Capo dello Stato.
          </div>`;

      const btnLabel = isPresidential
        ? 'Chiudi e apri le Elezioni Presidenziali →'
        : 'Chiudi e convoca il Parlamento per il Quirinale →';

      const qSuccKey = `quirinale_succession:${ev.name || 'pres'}:${game.date.getFullYear()}`;
      openModal(title, bodyHtml, [
        {
          label: btnLabel,
          fn: () => {
            clearPendingDecision(qSuccKey);
            closeModal();
            addFeed(
              isPresidential
                ? `🗳️ <strong>ELEZIONI PRESIDENZIALI ANTICIPATE:</strong> Dopo la cessazione del mandato di <strong>${ev.name}</strong>, si aprono le urne per eleggere il nuovo Presidente della Repubblica.`
                : `🏛️ <strong>CONVOCATO IL PARLAMENTO IN SEDUTA COMUNE:</strong> Dopo la cessazione del mandato di <strong>${ev.name}</strong>, Montecitorio si riunisce per eleggere il nuovo Presidente della Repubblica.`,
              'cr'
            );
            setTicker(`QUIRINALE: Aperta la votazione per l'elezione del nuovo Presidente della Repubblica.`);
            updateAllUI();
            if (game.stateForm === 'presidenziale') openDirectPresidentialElectionModal();
            else openQuirinaleBallotModal(1);
          }
        }
      ], {
        kind: 'decision',
        eventKey: qSuccKey,
        pendingDecision: {
          key: qSuccKey,
          title: 'Successione al Quirinale',
          reopenType: 'quirinale_succession',
          payload: { ev }
        }
      });
    }

// Direttiva A.3 (1.9.8): Caduta del Governo per morte/cessazione del Premier con reggenza ad interim (VP o Ministro più anziano) e consultazioni al Quirinale
export function preparePremierCessationCrisis(ceasedPol, isDeath = true, partySuccessionNote = null) {
  const wasTech = Boolean(game.isTechnicalGov);
  const ceasedName = cleanPolDisplayName(ceasedPol?.name || game.currentPM);
  const ceasedAge = ceasedPol ? getPoliticianAge(ceasedPol) : getPoliticianAge(ceasedName);
  const ceasedId = ceasedPol?.id || null;

  recordOutgoingPremierForCabinetBan(ceasedName, isDeath ? 'Decesso del Presidente del Consiglio in carica' : 'Ritiro per limiti d\'età del Presidente del Consiglio');
  recordInstitutionalMemory({
    polId: ceasedId,
    name: ceasedName,
    partyId: wasTech ? 'tech' : (ceasedPol ? getEffectivePoliticianPartyId(ceasedPol) : null),
    kind: wasTech ? 'tech_pm_term_ended' : 'gov_collapse_pm',
    cooldownDays: 3650,
    reason: isDeath ? 'Decesso in carica a Palazzo Chigi' : 'Cessazione dall\'incarico per ritiro'
  });

  // 1. Reggente ad interim: Vicepresidente del Consiglio attivo in CdM, oppure Ministro attivo più anziano d'età
  const cabMinisters = Object.values(game.cabinet || {}).filter(m =>
    m && isPoliticianActive(m, { excludePlayer: false }) &&
    normPolName(m.name) !== normPolName(ceasedName) &&
    (!ceasedId || m.id !== ceasedId)
  );
  const activeVPs = (game.vicePremiers || [])
    .map(vid => cabMinisters.find(m => m.id === vid || normPolName(m.name) === normPolName(vid)))
    .filter(Boolean)
    .sort((a, b) => getPoliticianAge(b) - getPoliticianAge(a));

  let regent = null;
  let regentRole = '';
  if (activeVPs.length > 0) {
    regent = activeVPs[0];
    regentRole = 'Vicepresidente del Consiglio';
  } else if (cabMinisters.length > 0) {
    cabMinisters.sort((a, b) => getPoliticianAge(b) - getPoliticianAge(a));
    regent = cabMinisters[0];
    regentRole = `Ministro più anziano (${getPoliticianAge(regent)}a)`;
  } else {
    ensureTechPoolMinimum(18);
    regent = POLITICIANS.find(x => getEffectivePoliticianPartyId(x) === 'tech' && isPoliticianActive(x, { excludePlayer: true }) && getPoliticianAge(x) >= 50)
      || { id: 'cartabia_p', name: 'Marta Cartabia', age: 63 };
    regentRole = 'Sottosegretario alla Presidenza';
  }

  game.currentPM = regent.name;
  game.govStability = 0;
  markCurrentCabinetCollapsed(isDeath ? 'Scomparsa in carica del Presidente del Consiglio' : 'Ritiro del Presidente del Consiglio');
  game.currentGovCaretaker = { regentName: regent.name, regentRole, sinceDateStr: fmtDate(game.date) };

  return {
    kind: isDeath ? 'death' : 'retirement',
    ceasedName,
    age: ceasedAge,
    date: new Date(game.date.getTime()),
    wasTechnicalGov: wasTech,
    regentName: regent.name,
    regentRole,
    partySuccessionNote: partySuccessionNote || null
  };
}

export function openPremierCessationAnnouncementModal(ev) {
  if (!ev) return;
  const isDeath = ev.kind === 'death';
  const dateStr = fmtDate(ev.date || game.date);
  const headline = isDeath
    ? `🖤 LUTTO A PALAZZO CHIGI: È scomparso all'età di ${ev.age} anni il Presidente del Consiglio <strong>${ev.ceasedName}</strong>. Il Governo decade; assume la reggenza per gli affari correnti <strong>${ev.regentName}</strong> (${ev.regentRole}) mentre il Presidente ${game.president.name} convoca le Consultazioni al Quirinale.`
    : `📜 CESSAZIONE A PALAZZO CHIGI: Il Presidente del Consiglio <strong>${ev.ceasedName}</strong> (${ev.age} anni) lascia l'incarico per limiti d'età. Il Governo decade; assume la reggenza <strong>${ev.regentName}</strong> (${ev.regentRole}) in attesa delle Consultazioni al Quirinale.`;

  addFeed(headline, 'cr');
  setTicker(`${isDeath? 'LUTTO A Palazzo Chigi': 'CRISI A Palazzo Chigi'}: ${ev.ceasedName} lascia la guida del governo, reggenza a ${ev.regentName}.`);

  const mTag = document.getElementById('mTag');
  if (mTag) mTag.textContent = isDeath ? 'LUTTO ISTITUZIONALE • PALAZZO CHIGI' : 'CRISI DI GOVERNO • PALAZZO CHIGI';

  const pmCessKey = `premier_cessation:${ev.ceasedName || 'pm'}:${game.turn}`;
  openModal(
    isDeath
      ? `🖤 Scomparsa del Presidente del Consiglio ${ev.ceasedName}`
      : `📜 Cessazione del Presidente del Consiglio ${ev.ceasedName}`,
    `<div style="font-size:13.5px; line-height:1.6; color:var(--text);">
      <div style="background:rgba(239,68,68,0.14); border:1.5px solid #ef4444; border-radius:9px; padding:11px; margin-bottom:11px; text-align:center;">
        <div style="font-size:16px; font-weight:900; color:#fca5a5;">${isDeath ? 'CADUTA DEL GOVERNO PER DECESSO DEL PREMIER' : 'CADUTA DEL GOVERNO PER RITIRO DEL PREMIER'}</div>
        <div style="font-size:12px; color:var(--muted); margin-top:3px;">${dateStr} • ${ev.ceasedName} (${ev.age} anni)</div>
      </div>
      • <strong>Effetto Costituzionale (Artt. 92–95 Cost.):</strong> Con la cessazione del Presidente del Consiglio <strong>${ev.ceasedName}</strong> l'Esecutivo decade immediatamente.<br>
      • <strong>Reggenza per gli Affari Correnti:</strong> Assume la guida temporanea di Palazzo Chigi <strong>${ev.regentName}</strong> in qualità di <strong>${ev.regentRole}</strong> (incarico esclusivamente ad interim, distinto dalla segreteria di partito).<br>
      ${ev.partySuccessionNote ? `• <strong>Successione interna di partito (separata):</strong> ${ev.partySuccessionNote}<br>` : ''}
      <br>Il Presidente della Repubblica <strong>${game.president.name}</strong> apre ora le consultazioni al Quirinale per formare un nuovo Governo o sciogliere le Camere.
    </div>`,
    [{
      label: game.stateForm === 'premierato'
        ? '🗳️ Simul Stabunt, Simul Cadent: Scioglimento delle Camere (45g) →'
        : '🏛️ Avvia le Consultazioni al Quirinale →',
      fn: () => {
        clearPendingDecision(pmCessKey);
        closeModal();
        if (game.stateForm === 'premierato') {
          startElectoralCampaign(`Caduta del Governo ${ev.ceasedName} nel Premierato Elettivo!`);
        } else {
          runQuirinaleConsultationsFlow({
            origin: 'crisis',
            fallenPM: ev.ceasedName,
            wasTechnicalGov: ev.wasTechnicalGov,
            reasonText: `Caduta dell'Esecutivo per ${isDeath ? 'scomparsa' : 'ritiro'} del Presidente del Consiglio ${ev.ceasedName}.`
          });
        }
      }
    }],
    {
      kind: 'decision',
      eventKey: pmCessKey,
      pendingDecision: {
        key: pmCessKey,
        title: `Crisi a Palazzo Chigi (${ev.ceasedName})`,
        reopenType: 'premier_cessation',
        payload: { ev }
      }
    }
  );
}

export function annualAgingAndSuccession() {
      // Direttiva E.1 (1.12): al 1° gennaio solo invecchiamento anagrafico, maturazione silenziosa e scadenze congressuali;
      // pensionamenti, ritiri, decessi e nuovi ingressi sono distribuiti nei 12 mesi da processDailyGenerationalTurnoverSlice().
      const curYear = game.date.getFullYear();
      syncDerivedAgesInState();

      game.parties.forEach(p => {
        p.leaderAge = getPoliticianAge(p.leader);
        if (p.wingLeader) p.wingAge = getPoliticianAge(p.wingLeader);

        if (!game.isDictatorship && curYear >= (p.nextCongYear || 2028)) {
          p.nextCongYear = curYear + 3;
          reconcilePlayerPartyLeadership(p);
          if (p.id === game.playerPartyId && game.partyRole !== 'independent') {
            game._queuedPlayerCongressPartyId = p.id;
          } else if (p.id !== game.playerPartyId) {
            const strongIncumbent = ((p.leaderTrust || 75) >= 56 && (p.cohesion || 75) >= 56);
            const skipChallengeProb = strongIncumbent ? 0.75 : 0.20;
            if (Math.random() < skipChallengeProb) {
              p.leaderTrust = Math.min(92, (p.leaderTrust || 75) + 4);
              p.cohesion = Math.min(94, (p.cohesion || 75) + 4);
              if ((p.poll || 0) >= 8.0) {
                addFeed(`🏛️ <strong>Congresso unitario di ${p.short.toUpperCase()}:</strong> Nessuna sfida di corrente al vertice; l'Assemblea conferma <strong>${p.leader}</strong> alla Segreteria Nazionale (+4% fiducia, +4% coesione).`, 'ai');
              }
            } else {
              const validAiChallenger = selectBestPartyLeaderCandidate(p.id, {
                excludeNames: [p.leader],
                role: 'secretary',
                fallbackGenerator: (pid, o) => generateNewPolitician(pid, o)
              });
              if (validAiChallenger) {
                const incPol = POLITICIANS.find(x => normPolName(x.name) === normPolName(p.leader));
                const incScore = (incPol ? computeLeadershipSuitabilityScore(incPol, p, 'secretary') : 78) + (((p.leaderTrust || 70) - 55) * 0.45) + (Math.random() * 12 - 6);
                const chalScore = computeLeadershipSuitabilityScore(validAiChallenger, p, 'secretary') + (Math.random() * 12 - 6);
                if (chalScore > incScore) {
                  const oldL = p.leader;
                  p.leader = validAiChallenger.name;
                  p.wingLeader = oldL;
                  p.leaderTrust = 78;
                  p.leaderAge = getPoliticianAge(p.leader);
                  p.wingAge = getPoliticianAge(p.wingLeader);
                  syncPartyNameWithLeader(p, p.leader);
                  const prodTxt = getPoliticianAge(validAiChallenger) < 35 ? ' (giovane prodigio)' : '';
                  recordPoliticianHistory(p.leader, `Eletto Segretario Nazionale al Congresso di ${p.short} (battuto ${oldL})${prodTxt}`, `Segretario Nazionale ${p.short}`);
                  recordPoliticianHistory(oldL, `Sconfitto al Congresso di ${p.short}, guida la minoranza interna`, `Capocorrente ${p.short}`);
                  addFeed(`🏛️ <strong>Ribaltone al congresso di ${p.short}:</strong> I delegati eleggono nuovo Segretario <strong>${p.leader}</strong>, che batte l'uscente ${oldL}!`, 'ai');
                  registerExSecretaryCabinetPressure(p, oldL, p.leader, { winnerShare: 58, loserShare: 42, source: 'ai_congress' });
                  evaluateCongressCoalitionShift(p, validAiChallenger);
                } else {
                  p.leaderTrust = Math.min(92, (p.leaderTrust || 70) + 6);
                  p.cohesion = Math.max(45, (p.cohesion || 70) - 3);
                }
              }
            }
          }
        }
      });

      // Maturazione silenziosa annuale dell'esperienza dei quadri attivi <= 58 anni
      const initialLen = POLITICIANS.length;
      for (let i = 0; i < initialLen; i++) {
        const pol = POLITICIANS[i];
        if (!pol || pol.isRetiredPol || pol.isDeceased || isPlayerPolitician(pol)) continue;
        pol.age = getPoliticianAge(pol);
        if (pol.age <= 58) {
          const curOff = getPersonCurrentOffice(pol.name);
          const isPartyTop = (game.parties || []).some(pt => normPolName(pt.leader) === normPolName(pol.name) || normPolName(pt.wingLeader) === normPolName(pol.name));
          if (curOff || isPartyTop) {
            if (Math.random() < 0.35) { pol.reputation = Math.min(82, getPoliticianReputation(pol) + 1); }
            if (Math.random() < 0.40) { pol.comp = Math.min(94, (pol.comp || 74) + 1); pol.competence = pol.comp; pol.skill = pol.comp; }
          } else if (pol.age <= 54 && Math.random() < 0.28) {
            pol.reputation = Math.min(78, getPoliticianReputation(pol) + 1);
          }
        }
      }

      reconcilePlayerPartyLeadership();
      enforceSingleOfficeRule();
      syncDerivedAgesInState();
      return null;
    }

export function processDailyGenerationalTurnoverSlice() {
      if (!game.date || !(game.date instanceof Date)) return null;
      const dom = game.date.getDate();
      const curYear = game.date.getFullYear();
      const curMonth = game.date.getMonth() + 1;
      let quirinaleSuccessionEvent = null;
      let premierCessationEvent = null;

      // 1. Impedimento / decesso del Presidente della Repubblica IA in carica: valutato 1 volta al mese il giorno 15
      if (dom === 15 && !game.isDictatorship && game.president && !game.president.isPlayer && game.president.endDate && game.date < game.president.endDate) {
        const presAgeNow = getPoliticianAge(game.president.name) || game.president.age || 70;
        game.president.age = presAgeNow;
        if (presAgeNow >= 87) {
          const pAnnPres = Math.min(0.65, (presAgeNow - 85) * 0.045);
          const pMonthPres = 1 - Math.pow(1 - pAnnPres, 1 / 12);
          if (Math.random() < pMonthPres) {
            const outgoingPres = game.president.name;
            const isDeath = Math.random() < 0.35;
            if (!Array.isArray(game.pastPresidents)) game.pastPresidents = [];
            if (!game.pastPresidents.includes(outgoingPres)) game.pastPresidents.push(outgoingPres);
            const presPol = POLITICIANS.find(x => normPolName(x.name) === normPolName(outgoingPres) && !x.isPlayer);
            if (presPol) {
              presPol.isRetiredPol = true;
              presPol.retiredMonth = curMonth;
              if (isDeath) {
                presPol.isDeceased = true;
                presPol.deceasedYear = curYear;
                presPol.deceasedMonth = curMonth;
                presPol.deceasedDay = dom;
                presPol.ageAtDeath = presAgeNow;
                presPol.age = presAgeNow;
              } else {
                presPol.retiredYear = curYear;
              }
            }
            recordPoliticianHistory(outgoingPres, isDeath ? `Scomparso durante il mandato al Quirinale all'età di ${presAgeNow} anni` : `Rassegna le dimissioni dal Quirinale per motivi d'età (${presAgeNow} anni)`, 'Presidente Emerito della Repubblica');
            const endDateStr = fmtDate(game.date);
            if (Array.isArray(game.presidentHistory) && game.presidentHistory.length > 0) {
              const lastPresEntry = game.presidentHistory[game.presidentHistory.length - 1];
              if (lastPresEntry && !lastPresEntry.endDateStr) lastPresEntry.endDateStr = endDateStr;
            } else if (normPolName(outgoingPres) === 'sergio mattarella') {
              game.mattarellaEndDateStr = endDateStr;
            }
            const supplenteName = cleanPolDisplayName(game.senateSpeaker?.name || 'Il Presidente del Senato');
            game.president.name = supplenteName;
            game.president.age = getPoliticianAge(game.senateSpeaker?.id || supplenteName) || game.senateSpeaker?.age || 65;
            game.president.isPlayer = false;
            game.president.isSupplente = true;
            game.president.supplenteFor = outgoingPres;
            game.president.supplenzaStartDateStr = endDateStr;
            game.president.termsServed = 0;
            game.president.indArea = null;
            game.president.area = 'Supplente Presidente della Repubblica (Art. 86 Cost.)';
            game.president.endDate = new Date(curYear, curMonth - 1, dom);
            quirinaleSuccessionEvent = {
              kind: isDeath ? 'death' : 'resignation',
              name: outgoingPres,
              age: presAgeNow,
              date: new Date(game.date.getTime()),
              supplenteName
            };
          }
        }
      }

      // 2. Partizione mensile deterministica O(N/28): ogni politico viene valutato 1 volta al mese (giorni 1..28)
      if (dom > 28) {
        return quirinaleSuccessionEvent ? { quirinaleEvent: quirinaleSuccessionEvent, premierCessationEvent: null } : null;
      }

      const initialLen = POLITICIANS.length;
      let partyActiveCounts = null;
      const getPartyActiveCount = (pid) => {
        if (!partyActiveCounts) {
          partyActiveCounts = new Map();
          for (let j = 0; j < POLITICIANS.length; j++) {
            const pj = POLITICIANS[j];
            const ep = pj ? getEffectivePoliticianPartyId(pj) : null;
            if (pj && isPoliticianActive(pj) && ep) {
              partyActiveCounts.set(ep, (partyActiveCounts.get(ep) || 0) + 1);
            }
          }
        }
        return partyActiveCounts.get(pid) || 0;
      };

      const sittingPresNorm = normPolName(game.president?.name || '');
      let anyChanged = false;

      for (let i = 0; i < initialLen; i++) {
        const pol = POLITICIANS[i];
        if (!pol || pol.isDeceased || isPlayerPolitician(pol)) continue;
        if (((fnv1aHash(pol.id || pol.name) % 28) + 1) !== dom) continue;

        const polNorm = normPolName(pol.name);
        if (polNorm && polNorm === sittingPresNorm) continue;

        pol.age = getPoliticianAge(pol);

        // Decesso politici già ritirati
        if (pol.isRetiredPol) {
          if (pol.age >= 88) {
            const pAnnDeath = pol.age >= 96 ? 0.92 : Math.min(0.80, (pol.age - 86) * 0.08);
            const pMonthDeath = 1 - Math.pow(1 - pAnnDeath, 1 / 12);
            if (Math.random() < pMonthDeath) {
              pol.isDeceased = true;
              pol.deceasedYear = curYear;
              pol.deceasedMonth = curMonth;
              pol.deceasedDay = dom;
              pol.ageAtDeath = pol.age;
              recordPoliticianHistory(pol.name, `Scomparso all'età di ${pol.age} anni`, 'Deceduto');
              anyChanged = true;
            }
          }
          continue;
        }

        // Ritiro / decesso politici attivi (curva mensile equivalente esatta)
        let pMonth = 0;
        if (pol.age >= 92) {
          pMonth = 0.28;
        } else if (pol.age >= 78) {
          const pAnn = Math.min(0.85, (pol.age - 75) * 0.068);
          pMonth = 1 - Math.pow(1 - pAnn, 1 / 12);
        } else if (pol.age >= 75) {
          const pAnn = (pol.age - 74) * 0.015;
          pMonth = 1 - Math.pow(1 - pAnn, 1 / 12);
        }

        if (pMonth > 0 && Math.random() < pMonth) {
          anyChanged = true;
          const isDeath = pol.age >= 90 || Math.random() < 0.32;
          pol.isRetiredPol = true;
          pol.retiredMonth = curMonth;
          if (isDeath) {
            pol.isDeceased = true;
            pol.deceasedYear = curYear;
            pol.deceasedMonth = curMonth;
            pol.deceasedDay = dom;
            pol.ageAtDeath = pol.age;
          } else {
            pol.retiredYear = curYear;
          }

          const oldPartyId = getEffectivePoliticianPartyId(pol) || 'tech';
          const activeInParty = getPartyActiveCount(oldPartyId);
          const ptForReq = (game.parties || []).find(x => x.id === oldPartyId);
          const reqSize = ptForReq ? computeRequiredPartyRosterSize(ptForReq) : 24;
          let replacement = null;
          if (activeInParty < reqSize) {
            replacement = generateNewPolitician(oldPartyId, { pushToRoster: true, region: pol.region });
          } else {
            replacement = POLITICIANS.find(x => getEffectivePoliticianPartyId(x) === oldPartyId && isPoliticianActive(x, { excludePlayer: true }) && x.id !== pol.id && !getPersonCurrentOffice(x)) || null;
          }
          if (partyActiveCounts && activeInParty > 0) {
            partyActiveCounts.set(oldPartyId, activeInParty - (replacement && activeInParty >= reqSize ? 1 : 0));
          }

          recordPoliticianHistory(
            pol.name,
            isDeath ? `Scomparso all'età di ${pol.age} anni` : `Si ritira dalla politica attiva all'età di ${pol.age} anni`,
            isDeath ? 'Deceduto' : 'Ritirato'
          );

          let partySuccessionNote = null;
          game.parties.forEach(pt => {
            if (normPolName(pt.leader) === polNorm) {
              const playerCanTakeSec = Boolean(
                pt.id === game.playerPartyId &&
                game.partyRole === 'member' &&
                isPlayerPolitician(pt.wingLeader) &&
                !getPlayerGovernorship()
              );
              const succPol = playerCanTakeSec ? null : (selectBestPartyLeaderCandidate(pt.id, {
                excludeNames: [pol.name],
                role: 'secretary',
                fallbackGenerator: (pid, o) => generateNewPolitician(pid, o)
              }) || generateNewPolitician(pt.id, { pushToRoster: true, minAge: 42, maxAge: 58 }));
              pt.leader = playerCanTakeSec ? game.leader.name : succPol.name;
              pt.leaderAge = getPoliticianAge(pt.leader);
              if (playerCanTakeSec) {
                game.partyRole = 'secretary';
                pt.nextCongYear = Math.max(pt.nextCongYear || curYear + 1, curYear + 1);
                addFeed(`👑 <strong>Successione alla segreteria di ${pt.short}:</strong> Dopo ${isDeath? 'la scomparsa': 'il ritiro'} di <strong>${pol.name}</strong>, assumi la guida di <strong>${pt.name}</strong> come nuovo Segretario Nazionale!`, 'ok');
              }
              syncPartyNameWithLeader(pt, pt.leader);
              recordPoliticianHistory(pt.leader, `Succede a ${pol.name} come Segretario Nazionale di ${pt.short}`, `Segretario Nazionale ${pt.short}`);
              partySuccessionNote = `<strong>${pt.name} (${pt.short})</strong> elegge separatamente <strong>${pt.leader}</strong> nuovo Segretario Nazionale.`;
              if (isDeath && pt.personalParty && pt.poll < 3.5) {
                applyPersistentPollDelta(game, pt.id, -(pt.poll * 0.45));
                pt.cohesion = 40;
              }
              if (isRegionalParty(pt)) {
                const succScore = succPol ? ((Number(succPol.comp) || 70) + getPoliticianReputation(succPol)) : 145;
                const transHit = succScore >= 145 ? 1.5 : (2.5 + Math.random() * 1.5);
                pt.regionalStrength = Math.max(0, +((pt.regionalStrength || 20) - transHit).toFixed(2));
                pt.cohesion = Math.max(24, (pt.cohesion || 70) - 6);
              }
              if (normPolName(game.currentPM) !== polNorm) {
                addFeed(`${isDeath? '🖤 <strong>Lutto nella politica italiana:</strong> Si è spento': '📜 <strong>Ritiro di un leader:</strong> Si ritira'} a ${pol.age} anni <strong>${pol.name}</strong>, leader di ${pt.name}. La segreteria passa a <strong>${pt.leader}</strong>.`, isDeath ? 'cr' : 'ai');
              }
            }
            if (pt.wingLeader && normPolName(pt.wingLeader) === polNorm) {
              const altW = selectBestPartyLeaderCandidate(pt.id, {
                excludeNames: [pol.name, pt.leader],
                role: 'wing',
                fallbackGenerator: (pid, o) => generateNewPolitician(pid, o)
              });
              pt.wingLeader = altW ? altW.name : '';
              pt.wingAge = altW ? getPoliticianAge(altW) : null;
            }
          });

          if (normPolName(game.currentPM) === polNorm && game.stateForm !== 'presidenziale') {
            premierCessationEvent = preparePremierCessationCrisis(pol, isDeath, partySuccessionNote);
          }

          if (replacement) {
            MINISTRIES.forEach(m => {
              if (game.cabinet[m.id]?.id === pol.id || normPolName(game.cabinet[m.id]?.name) === polNorm) {
                const safeMinRep = !isExcludedAsRecentExPremierFromCabinet(replacement, replacement.name, null)
                  ? replacement
                  : (POLITICIANS.find(x => getEffectivePoliticianPartyId(x) === oldPartyId && isPoliticianActive(x, { excludePlayer: true }) && !getPersonCurrentOffice(x) && !isExcludedAsRecentExPremierFromCabinet(x, x.name, null)) || replacement);
                game.cabinet[m.id] = safeMinRep;
              }
            });
            if (game.senateSpeaker && normPolName(game.senateSpeaker.name) === polNorm) {
              const senRep = (getPoliticianAge(replacement) >= 40) ? replacement : (POLITICIANS.find(x => getEffectivePoliticianPartyId(x) === oldPartyId && isPoliticianActive(x, { excludePlayer: true }) && getPoliticianAge(x) >= 40 && !getPersonCurrentOffice(x)) || generateNewPolitician('tech', { pushToRoster: true, minAge: 50, maxAge: 65 }));
              game.senateSpeaker = { id: senRep.id, name: senRep.name, age: getPoliticianAge(senRep), partyId: getEffectivePoliticianPartyId(senRep) };
            }
            if (game.chamberSpeaker && normPolName(game.chamberSpeaker.name) === polNorm) {
              game.chamberSpeaker = { id: replacement.id, name: replacement.name, age: getPoliticianAge(replacement), partyId: getEffectivePoliticianPartyId(replacement) };
            }
            if (game.governors) {
              Object.entries(game.governors).forEach(([regId, gov]) => {
                if (gov && normPolName(gov.name) === polNorm) {
                  const regRep = (replacement.region === regId) ? replacement : (POLITICIANS.find(x => getEffectivePoliticianPartyId(x) === gov.partyId && x.region === regId && isPoliticianActive(x, { excludePlayer: true }) && !getPersonCurrentOffice(x)) || replacement);
                  gov.polId = regRep.id;
                  gov.name = regRep.name;
                  gov.age = getPoliticianAge(regRep);
                  gov.termsServed = 1;
                }
              });
            }
            addFeed(`🌱 <strong>Ricambio Generazionale:</strong> ${isDeath? 'Scompare': 'Si ritira per motivi d\'età'} <strong>${pol.name} (${pol.age}a)</strong>; emerge <strong>${replacement.name} (${getPoliticianAge(replacement)}a)</strong>.`);
          } else {
            addFeed(`🌱 <strong>Ricambio Generazionale:</strong> ${isDeath? 'Scompare': 'Si ritira per motivi d\'età'} <strong>${pol.name} (${pol.age}a)</strong>.`);
          }
          invalidatePoliticianCache();
        }
      }

      if (anyChanged) {
        reconcilePlayerPartyLeadership();
        enforceSingleOfficeRule();
      }
      if (quirinaleSuccessionEvent || premierCessationEvent) {
        return { quirinaleEvent: quirinaleSuccessionEvent, premierCessationEvent };
      }
      return null;
    }

export function resolveValidCongressChallenger(party) {
      party = (party && typeof party === 'object') ? party : getP();
      if (!party || party.id === 'ind') return null;
      reconcilePlayerPartyLeadership(party);

      const playerNorm = normPolName(game.leader?.name);
      const leaderNorm = normPolName(party.leader);
      const excludedNorms = new Set([
        leaderNorm,
        playerNorm,
        normPolName(game.president?.name),
        ...(game.pastPresidents || []).map(normPolName)
      ].filter(Boolean));

      const isValidCand = (pol) => Boolean(
        pol &&
        !pol.isPlayer &&
        !pol.isRetiredPol &&
        !pol.isDeceased &&
        pol.partyId === party.id &&
        !excludedNorms.has(normPolName(pol.name))
      );

      // Giocatore membro/capocorrente sfida il segretario uscente (che non può mai essere il giocatore!)
      if (party.id === game.playerPartyId && game.partyRole === 'member') {
        if (!leaderNorm || leaderNorm === playerNorm) {
          reconcilePlayerPartyLeadership(party);
        } else {
          return { role: 'player_challenges_incumbent', opponentName: party.leader, opponentPol: getPoliticianById(party.leader) };
        }
      }

      // Giocatore segretario uscente: serve uno sfidante reale e distinto del partito
      if (party.wingLeader) {
        const wingPol = POLITICIANS.find(pol => normPolName(pol.name) === normPolName(party.wingLeader) && isValidCand(pol));
        if (wingPol) {
          return { role: 'incumbent_defends', opponentName: wingPol.name, opponentPol: wingPol };
        }
      }

      const best = selectBestPartyLeaderCandidate(party.id, {
        excludeNames: [party.leader, game.leader?.name],
        role: 'secretary'
      });
      if (best) {
        party.wingLeader = best.name;
        party.wingAge = getPoliticianAge(best);
        return { role: 'incumbent_defends', opponentName: best.name, opponentPol: best };
      }

      return null;
    }

export function openPartyCongressModal(party, reason) {
      party = (party && typeof party === 'object') ? party : getP();
      if (!party || party.id === 'ind') return;
      reason = reason || 'Convocazione del Congresso Nazionale e delle Primarie degli Iscritti.';

      const resolved = resolveValidCongressChallenger(party);
      if (!resolved || !resolved.opponentName || normPolName(resolved.opponentName) === normPolName(game.leader.name)) {
        // Caso limite: 0 candidati validi nel partito -> Congresso Unitario per acclamazione (mai auto-sfida!)
        party.nextCongYear = game.date.getFullYear() + 3;
        game.lastCongressTurn = game.turn;
        party.leaderTrust = Math.min(95, (party.leaderTrust || 75) + 4);
        party.cohesion = Math.min(96, (party.cohesion || 78) + 4);
        addFeed(`🏛️ <strong>Congresso unitario di ${party.short.toUpperCase()}:</strong> Nessuna mozione alternativa depositata; l'Assemblea conferma per acclamazione <strong>${party.leader}</strong> alla Segreteria Nazionale (+4% fiducia, +4% coesione).`, 'ok');
        setTicker(`CONGRESSO ${party.short}: ${party.leader} confermato per acclamazione all'unanimità.`);
        updateAllUI();
        return;
      }

      const isSec = (resolved.role === 'incumbent_defends');
      const opponentName = resolved.opponentName;
      game.lastCongressTurn = game.turn;

      // PUNTI 2 & 15 (1.8): I leader storici e radicati godono del peso blindato dell'apparato di partito
      const isEntrenched = ['Matteo Salvini', 'Giorgia Meloni', 'Giuseppe Conte', 'Elly Schlein', 'Antonio Tajani', 'Carlo Calenda', 'Matteo Renzi'].includes(party.leader) || ((party.leaderTrust || 75) >= 70);
      const apparatusDefense = isEntrenched ? 32 : 16;

      document.getElementById('mTag').textContent = `CONGRESSO NAZIONALE DI ${party.name.toUpperCase()}`;
      document.getElementById('mTitle').textContent = `Elezione del Segretario Nazionale: ${game.leader.name} vs ${opponentName}`;
      document.getElementById('mBody').innerHTML = `
        <strong>${reason}</strong><br><br>
        I delegati regionali e gli iscritti di <strong>${party.name}</strong> sono riuniti al Congresso Nazionale per votare la mozione congressuale.<br>
        • <strong>Tuo Radicamento Interno (Forza Corrente):</strong> <span style="color:#34d399; font-weight:800;">${game.leader.internalSupport}%</span> (Reputazione: ${getPoliticianReputation(game.leader)}/100)<br>
        • <strong>Fiducia nella Segreteria (${party.leader}):</strong> <strong>${party.leaderTrust || 75}%</strong> ${isEntrenched ? '<span style="color:#f59e0b; font-size:11px;">[Leader Storico: apparato blindato]</span>' : ''}<br><br>
        Quale strategia congressuale adotti all'Assemblea dei Delegati?
      `;

      const box = document.getElementById('mChoices');
      box.innerHTML = '';

      const opts = [
        { l:`Mozione di Rilancio Identitario e Battaglia Politica (25 ⚡)`, d:`Mobilitazione dei circoli e dei militanti (+14% forza congressuale)`, bonus:14, costAP:25, costMoney:0 },
        { l:`Patto Federativo coi Grandi Elettori e Governatori (€ 50k)`, d:`Accordo tra correnti e cacicchi regionali (+18% voti delegati)`, bonus:18, costAP:0, costMoney:50 },
        { l:`Discorso di Unità del Partito (0 ⚡, € 0k)`, d:`Ti affidi al tuo attuale consenso interno (${game.leader.internalSupport}%)`, bonus:2, costAP:0, costMoney:0 }
      ];

      opts.forEach(o => {
        const btn = document.createElement('button');
        btn.className = 'm-btn';
        btn.innerHTML = `<strong>🗳️ ${o.l}</strong><span>${o.d}</span>`;
        btn.onclick = () => {
          if (game.ap < o.costAP || game.funds < o.costMoney) { notifyGame("Risorse insufficienti per questa mozione!"); return; }
          game.ap -= o.costAP; applyFundsDelta(-o.costMoney, { source: "Mozione congressuale", feedFn: addFeed });
          
          let myVoteShare;
          if (isSec) {
            const defensePower = (party.leaderTrust || 75) * 0.50 + game.leader.internalSupport * 0.40 + o.bonus;
            const challengerPower = (100 - (party.leaderTrust || 75)) * 0.50 + 20;
            myVoteShare = Math.min(95, Math.max(10, Math.round((defensePower / (defensePower + challengerPower)) * 100) + Math.floor(Math.random()*6 - 3)));
          } else {
            // Punti 2 & 15: Per spodestare leader radicati serve un'alta forza corrente e fiducia calata
            const incumbentPower = (party.leaderTrust || 75) * 0.60 + (party.factions?.[0]?.share || 60) * 0.35 + apparatusDefense;
            const challengerPower = game.leader.internalSupport * 0.65 + getPoliticianReputation(game.leader) * 0.25 + o.bonus;
            myVoteShare = Math.min(92, Math.max(8, Math.round((challengerPower / (incumbentPower + challengerPower)) * 100) + Math.floor(Math.random()*6 - 3)));
          }

          const oppShare = 100 - myVoteShare;
          const wonCongress = myVoteShare >= 51;
          if (wonCongress) {
            if (!isSec) {
              const prevSecName = party.leader;
              party.wingLeader = party.leader;
              party.wingAge = party.leaderAge;
              party.leader = game.leader.name;
              party.leaderAge = game.leader.age;
              game.partyRole = 'secretary';
              recordPoliticianHistory(party.wingLeader, `Sconfitto al Congresso Nazionale di ${party.short}, guida la minoranza interna`, `Capocorrente ${party.short}`);
              registerExSecretaryCabinetPressure(party, prevSecName, game.leader.name, { winnerShare: myVoteShare, loserShare: oppShare, source: 'player_congress_win' });
            }
            party.leaderTrust = 85;
            party.cohesion = Math.min(100, (party.cohesion || 75) + 10);
            game.leader.internalSupport = Math.min(95, myVoteShare);
            syncPartyNameWithLeader(party, game.leader.name);
            syncPlayerFlagshipIssues(party);
            assignDefaultRegionalCandidatesForPlayer();
            recordPoliticianHistory(game.leader.name, `Eletto Segretario Nazionale al Congresso di ${party.short} col ${myVoteShare}%`, `Segretario Nazionale ${party.short}`);
            addFeed(`👑 <strong>Trionfo al congresso di ${party.short}:</strong> <strong>${game.leader.name}</strong> vince con il <strong>${myVoteShare}%</strong> dei delegati contro ${opponentName} (${oppShare}%) ed è eletto <strong>Segretario Nazionale</strong>!`, 'ok');
            setTicker(`CONGRESSO ${party.short}: ${game.leader.name} eletto Segretario Nazionale col ${myVoteShare}%!`);
          } else {
            if (isSec) {
              party.leader = opponentName;
              party.wingLeader = game.leader.name;
              game.partyRole = 'member';
              syncPartyNameWithLeader(party, opponentName);
              recordPoliticianHistory(opponentName, `Eletto Segretario Nazionale al Congresso di ${party.short} col ${oppShare}%`, `Segretario Nazionale ${party.short}`);
              recordPoliticianHistory(game.leader.name, `Sconfitto al Congresso di ${party.short}, guida la minoranza interna`, `Capocorrente ${party.short}`);
              registerExSecretaryCabinetPressure(party, game.leader.name, opponentName, { winnerShare: oppShare, loserShare: myVoteShare, source: 'player_congress_loss' });
            }
            party.leaderTrust = Math.min(95, (party.leaderTrust || 75) + 5);
            game.leader.internalSupport = myVoteShare;
            addFeed(`⚠️ <strong>Esito congresso ${party.short}:</strong> La mozione di ${opponentName} prevale col ${oppShare}% (tu ottieni il ${myVoteShare}%). L'apparato del partito ha blindato la segreteria!`, 'cr');
          }
          // PUNTO 12 (1.9): Pop-up esplicito con l'esito ufficiale delle primarie / congresso interno
          document.getElementById('mTag').textContent = `VERDETTO UFFICIALE COMMISSIONE CONGRESSUALE • ${party.short.toUpperCase()}`;
          const congVerdictKey = `congress_verdict:${party.id}:${game.date.getFullYear()}`;
          clearPendingDecision(`party_congress:${party.id}:${game.date.getFullYear()}`);
          openModal(
            wonCongress
              ? `👑 Vittoria al Congresso di ${party.name} (${myVoteShare}% a ${oppShare}%)!`
              : `⚖️ Mozione Respinta al Congresso di ${party.name} (${myVoteShare}% a ${oppShare}%)`,
            `<div style="font-size:13px; line-height:1.55; color:var(--text);">
              Lo spoglio dei voti dei delegati e degli iscritti alle primarie congressuali di <strong>${party.name}</strong> si è concluso:<br><br>
              <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; text-align:center; margin-bottom:10px;">
                <div class="box" style="margin-bottom:0; border-color:${wonCongress ? '#10b981' : 'var(--bd)'};">
                  <div style="font-size:11px; color:var(--muted);">MOZIONE ${game.leader.name.toUpperCase()}</div>
                  <div style="font-size:24px; font-weight:900; color:${wonCongress ? '#34d399' : '#f87171'};">${myVoteShare}%</div>
                </div>
                <div class="box" style="margin-bottom:0; border-color:${!wonCongress ? '#f59e0b' : 'var(--bd)'};">
                  <div style="font-size:11px; color:var(--muted);">MOZIONE ${opponentName.toUpperCase()}</div>
                  <div style="font-size:24px; font-weight:900; color:${!wonCongress ? '#fde047' : 'var(--muted)'};">${oppShare}%</div>
                </div>
              </div>
              <div style="height:10px; background:#0f172a; border-radius:6px; overflow:hidden; display:flex; margin-bottom:10px;">
                <div style="width:${myVoteShare}%; background:${wonCongress ? '#10b981' : '#ef4444'};"></div>
                <div style="width:${oppShare}%; background:#f59e0b;"></div>
              </div>
              • <strong>Segretario Nazionale proclamato:</strong> <strong style="color:var(--gold-lt);">${party.leader}</strong><br>
              • <strong>Tuo Ruolo Attuale in ${party.short}:</strong> <strong>${game.partyRole === 'secretary' ? '👑 Segretario Nazionale (pieni poteri su Programma, Alleanze e Candidati Regionali)' : `⚔️ Capocorrente di Minoranza (${game.leader.internalSupport}% dei delegati)`}</strong><br>
              • <strong>Coesione del Partito:</strong> <strong>${party.cohesion}%</strong> • <strong>Fiducia nella Segreteria:</strong> <strong>${party.leaderTrust}%</strong>
            </div>`,
            [{ label: wonCongress ? `🏛️ Assumi la Guida di ${party.short} →` : `Prendi atto del voto dei delegati`, fn: () => { closeModal({ markInfoResolved: true, eventKey: congVerdictKey }); updateAllUI(); } }],
            { kind: 'info', eventKey: congVerdictKey }
          );
          updateAllUI();
        };
        box.appendChild(btn);
      });

      // Direttiva C.1 (1.9.8): Primarie OPZIONALI per il Capocorrente (non obbligato a sfidare il Segretario uscente)
      if (!isSec) {
        const declineBtn = document.createElement('button');
        declineBtn.className = 'm-btn';
        declineBtn.style.borderColor = '#10b981';
        declineBtn.innerHTML = `<strong>🤝 Non candidarti alle Primarie (Sostieni il Congresso Unitario)</strong><span>Confermi ${party.leader} senza sfidarlo: +4% Fiducia Segreteria, +5% Coesione ${party.short}, +1 Reputazione, -${game.leader.internalSupport >= 35 ? 4 : 2}% Forza Corrente</span>`;
        declineBtn.onclick = () => {
          clearPendingDecision(`party_congress:${party.id}:${game.date.getFullYear()}`);
          party.nextCongYear = game.date.getFullYear() + 3;
          game.lastCongressTurn = game.turn;
          party.leaderTrust = Math.min(95, (party.leaderTrust || 75) + 4);
          party.cohesion = Math.min(96, (party.cohesion || 75) + 5);
          const suppLoss = game.leader.internalSupport >= 35 ? 4 : 2;
          adjustPlayerReputation(1, 'Sostegno al congresso unitario');
          game.leader.internalSupport = Math.max(12, game.leader.internalSupport - suppLoss);
          recordPoliticianHistory(game.leader.name, `Rinuncia a candidarsi alle Primarie di ${party.short}, sostenendo l'unità del partito`, `Capocorrente ${party.short}`);
          addFeed(`🤝 <strong>Congresso unitario di ${party.short.toUpperCase()}:</strong> <strong>${game.leader.name}</strong> sceglie di non candidarsi alle primarie; l'Assemblea riconferma <strong>${party.leader}</strong> alla Segreteria Nazionale (+5% coesione, +4% fiducia).`, 'ok');
          setTicker(`CONGRESSO ${party.short}: ${game.leader.name} non si candida alle primarie, confermato ${party.leader}.`);
          closeModal();
          updateAllUI();
        };
        box.appendChild(declineBtn);
      }

      const congKey = `party_congress:${party.id}:${game.date.getFullYear()}`;
      openModal(undefined, undefined, undefined, {
        kind: 'decision',
        eventKey: congKey,
        pendingDecision: {
          key: congKey,
          title: `Congresso Nazionale ${party.short}`,
          reopenType: 'party_congress',
          payload: { partyId: party.id }
        }
      });
    }

export function startElectoralCampaign(reason) {
      if (game.campaignActive || game.isDictatorship) return;
      game.campaignActive = true;
      game.campaignDaysRemaining = 45;
      document.getElementById('campRibbon').style.display = 'block';
      addFeed(`🗳️ <strong>Camere sciolte!</strong> ${reason} Parte la <strong>Campagna Elettorale di 45 giorni</strong>!`, 'cr');
      setTicker(`QUIRINALE: ${game.president.name} scioglie le Camere. Urne aperte tra 45 giorni!`);
      updateAllUI();
    }

export function computeMediaScaleFactor(pt) {
      const poll = Number(pt?.poll) || 0;
      const seats = Number(pt?.seats) || 0;
      if (poll < 2.0 && seats === 0) return 0.55;
      if (poll < 8.0) return 0.85;
      if (poll <= 22.0) return 1.00;
      return Math.max(0.10, 1 - ((poll - 22.0) / 10.0));
    }

export function tryRegionalPartySplit(parentParty) {
      if (!parentParty || !isRegionalParty(parentParty) || game.isDictatorship || game.campaignActive) return null;
      const regId = parentParty.regionalBase.regId;
      const regShare = Number(game.regionPolls?.[regId]?.[parentParty.id]) || 0;
      if (regShare < 22.0 || (parentParty.cohesion || 75) > 45) return null;
      if ((game.turn - (parentParty.lastSplitTurn || -2000)) < 1825) return null;
      if (game.parties.length >= 22) return null;

      const splitShare = 0.32 + Math.random() * 0.13;
      const usedNames = new Set((game.parties || []).map(p => String(p.name || '').toLowerCase()));
      const usedShorts = new Set((game.parties || []).map(p => String(p.short || '').toLowerCase()));
      const pool = REGIONAL_SPLIT_NAMES[regId] || [
        { name: `Patto Autonomista per ${regId}`, short: `PA${regId.slice(0, 2).toUpperCase()}`, color: '#0ea5e9' },
        { name: `Lista Civica ${regId}`, short: `LC${regId.slice(0, 2).toUpperCase()}`, color: '#14b8a6' }
      ];
      let picked = pool.find(x => !usedNames.has(x.name.toLowerCase()) && !usedShorts.has(x.short.toLowerCase()));
      if (!picked) {
        const yr = game.date.getFullYear();
        picked = { name: `Autonomia Nuova ${regId} ${yr}`, short: `AN${String(yr).slice(-2)}`, color: DISTINCT_PALETTE[Math.floor(Math.random() * DISTINCT_PALETTE.length)] };
      }

      const splitId = `regsplit_${parentParty.id}_${game.turn}`;
      const newStances = { ...(parentParty.stances || {}) };
      const driftKeys = ['tax', 'welfare', 'rights', 'eu', 'inst'];
      driftKeys.forEach(k => {
        if (Math.random() < 0.45) {
          const cur = Number(newStances[k] ?? 2);
          newStances[k] = Math.max(0, Math.min(4, cur + (Math.random() < 0.5 ? -1 : 1)));
        }
      });

      const wingPol = POLITICIANS.find(x => normPolName(x.name) === normPolName(parentParty.wingLeader) && isPoliticianActive(x, { excludePlayer: true }))
        || generateNewPolitician(splitId, { pushToRoster: true, region: regId, minAge: 36, maxAge: 58 });
      const secondPol = generateNewPolitician(splitId, { pushToRoster: true, region: regId, minAge: 34, maxAge: 54 });

      const oldStrength = Math.max(12, Number(parentParty.regionalStrength) || regShare);
      const childStrength = +(oldStrength * splitShare).toFixed(2);
      parentParty.regionalStrength = Math.max(4, +(oldStrength * (1 - splitShare)).toFixed(2));
      parentParty.cohesion = Math.min(82, (parentParty.cohesion || 42) + 18);
      parentParty.orgStrength = Math.max(22, (parentParty.orgStrength || 60) - 8);
      parentParty.lastSplitTurn = game.turn;
      if (game.regOrg?.[regId]) {
        const pOrg = Number(game.regOrg[regId][parentParty.id]) || 70;
        game.regOrg[regId][splitId] = Math.max(40, Math.round(pOrg * (0.55 + splitShare * 0.45)));
        game.regOrg[regId][parentParty.id] = Math.max(30, Math.round(pOrg * (1 - splitShare * 0.55)));
      }

      const childSeats = parentParty.seats > 1 ? Math.max(1, Math.round(parentParty.seats * splitShare)) : 0;
      parentParty.seats = Math.max(0, (parentParty.seats || 0) - childSeats);

      const newParty = {
        id: splitId,
        name: picked.name,
        short: picked.short,
        leader: wingPol.name,
        leaderAge: getPoliticianAge(wingPol),
        founderLeader: wingPol.name,
        leaderTrust: 82,
        nextCongYear: game.date.getFullYear() + 3,
        area: getIdeoLabel(getPartyIdeoScore({ stances: newStances })).replace(/^[^\s]+\s/, ''),
        coalId: 'none',
        color: picked.color,
        poll: Math.max(0.1, +((childStrength / 100) * (Number(REGIONAL_PROFILES[regId]?.popWeight) || 1.8)).toFixed(1)),
        initialPoll: Math.max(0.1, +((childStrength / 100) * (Number(REGIONAL_PROFILES[regId]?.popWeight) || 1.8)).toFixed(1)),
        seats: childSeats,
        inGov: false,
        credibility: 74,
        cohesion: 82,
        orgStrength: Math.max(36, Math.round((parentParty.orgStrength || 55) * 0.80)),
        regionalBase: { regId, seatThresholdPct: Number(parentParty.regionalBase.seatThresholdPct) || 20.0, linguisticRoot: Boolean(parentParty.regionalBase.linguisticRoot) },
        regionalStrength: childStrength,
        regionalPeakCap: Math.max(34, (parentParty.regionalPeakCap || 40) - 4),
        newlyFoundedGraceWeeks: 52,
        wingLeader: secondPol.name,
        wingAge: getPoliticianAge(secondPol),
        wingName: `Ala Territoriale ${regId}`,
        wingArea: 'Centro',
        factions: [
          { name: `Nucleo Autonomista (${wingPol.name})`, leader: wingPol.name, share: 68, desc: `Scissione territoriale da ${parentParty.short} in ${regId}.` },
          { name: 'Circoli Locali', leader: secondPol.name, share: 32, desc: 'Rete amministrativa locale.' }
        ],
        bio: `Forza autonomista nata in ${regId} dalla scissione da ${parentParty.name} guidata da ${wingPol.name}.`,
        vetoes: [],
        stances: newStances,
        baseStances: { ...newStances }
      };

      game.parties.push(newParty);
      game.blocSympathy[splitId] = {};
      BLOCS.forEach(b => {
        const baseV = game.blocSympathy[parentParty.id]?.[b.id] || 6;
        game.blocSympathy[splitId][b.id] = Math.max(0.2, baseV * splitShare);
        if (game.blocSympathy[parentParty.id]) game.blocSympathy[parentParty.id][b.id] = Math.max(0.2, baseV * (1 - splitShare));
      });
      FALLBACK_REGIONS.forEach(r => {
        if (!game.regOrg[r.id]) game.regOrg[r.id] = {};
        if (r.id !== regId) game.regOrg[r.id][splitId] = 0;
      });
      initRealisticPairRelationsForNewParty(newParty);
      setBetrayal(parentParty.id, splitId, 1825, `Scissione territoriale in ${regId}`);

      if (!game.politicianPartyMap) game.politicianPartyMap = {};
      wingPol.partyId = splitId;
      game.politicianPartyMap[wingPol.id] = splitId;
      const defecting = POLITICIANS.filter(x =>
        getEffectivePoliticianPartyId(x) === parentParty.id &&
        isPoliticianActive(x, { excludePlayer: true }) &&
        normPolName(x.name) !== normPolName(parentParty.leader) &&
        normPolName(x.name) !== normPolName(wingPol.name)
      ).slice(0, 3);
      defecting.forEach(dp => {
        dp.partyId = splitId;
        game.politicianPartyMap[dp.id] = splitId;
            recordPoliticianPartyChange(dp, splitId, `Scissione in ${newParty.short}`);
      });

      const newParentWing = selectBestPartyLeaderCandidate(parentParty.id, {
        excludeNames: [parentParty.leader, wingPol.name],
        role: 'wing',
        fallbackGenerator: (pid, o) => generateNewPolitician(pid, { ...o, region: regId })
      }) || generateNewPolitician(parentParty.id, { pushToRoster: true, region: regId, minAge: 35, maxAge: 56 });
      parentParty.wingLeader = newParentWing.name;
      parentParty.wingAge = getPoliticianAge(newParentWing);

      recordPoliticianHistory(wingPol.name, `Guida la scissione autonomista da ${parentParty.short} in ${regId} e fonda ${newParty.name} (${newParty.short})`, `Segretario Fondatore ${newParty.short}`);
      addFeed(`⚡ <strong>Scissione territoriale in ${regId.toUpperCase()}:</strong> <strong>${wingPol.name}</strong> rompe con <strong>${parentParty.name} (${parentParty.short})</strong> e fonda <strong>${newParty.name} (${newParty.short})</strong>! Il voto autonomista si spacca.`, 'cr');
      setTicker(`SCISSIONE IN ${regId.toUpperCase()}: Nasce ${newParty.name} (${newParty.short}) da ${parentParty.short}!`);
      ensurePartyRegionalCoverage(splitId);
      ensurePartyRegionalCoverage(parentParty.id);
      invalidatePoliticianCache();
      recalcPolls(true);
      refreshAllCoalitionNames({ structural: true, silent: false });
      return newParty;
    }

export function monthlyRegionalPartyDynamics() {
      if (game.isDictatorship || !Array.isArray(game.parties)) return;
      const yearsElapsed = Math.max(0, (game.turn || 0) / 365);
      let anyChanged = false;
      for (const p of [...game.parties]) {
        if (!p || !isRegionalParty(p)) continue;
        const regId = p.regionalBase.regId;
        const gov = game.governors?.[regId];
        const holdsGov = Boolean(gov && gov.partyId === p.id);
        const govApproval = Number(gov?.approval ?? 52);
        const regOrgVal = Number(game.regOrg?.[regId]?.[p.id]) || 55;
        const coh = Number(p.cohesion) || 70;
        const peakCap = Number(p.regionalPeakCap) || 42.0;

        let deltaStr = 0;
        if ((holdsGov && govApproval >= 52) || (regOrgVal >= 72 && coh >= 68)) {
          deltaStr += 0.14;
        }
        if (!holdsGov && regOrgVal < 65) {
          deltaStr -= 0.35;
          if (game.regOrg?.[regId]) {
            game.regOrg[regId][p.id] = Math.max(20, regOrgVal - 0.5);
          }
        }
        const natGovUnpopular = p.inGov && !game.isTechnicalGov && (game.spread > 195 || game.govStability < 44);
        if ((holdsGov && govApproval < 45) || natGovUnpopular) {
          deltaStr -= 0.30;
          p.cohesion = Math.max(22, coh - 1.2);
        }
        if (p.coalId && p.coalId !== 'none') {
          const partners = game.parties.filter(x => x && x.coalId === p.coalId && x.id !== p.id);
          if (partners.length > 0) {
            const avgIdeo = partners.reduce((s, x) => s + getPartyIdeoScore(x), 0) / partners.length;
            if (Math.abs(getPartyIdeoScore(p) - avgIdeo) > 0.85) {
              deltaStr -= 0.25;
              p.cohesion = Math.max(22, (p.cohesion || coh) - 1.2);
            }
          }
        }
        if (yearsElapsed >= 15 && ((p.cohesion || coh) < 62 || regOrgVal < 68 || !holdsGov)) {
          deltaStr -= 0.08;
        }
        if (holdsGov && govApproval >= 52) {
          const rCoh = Math.random();
          if (rCoh < 0.28) p.cohesion = Math.min(90, (p.cohesion || 70) + 0.9);
          else if (rCoh < 0.48) p.cohesion = Math.max(24, (p.cohesion || 70) - 0.8);
        } else {
          if (Math.random() < 0.36) p.cohesion = Math.max(24, (p.cohesion || 70) - 1.4);
        }

        if (deltaStr !== 0) {
          const curStr = Number.isFinite(Number(p.regionalStrength)) ? Number(p.regionalStrength) : (Number(game.regionPolls?.[regId]?.[p.id]) || 20);
          p.regionalStrength = Math.max(0, Math.min(peakCap, +(curStr + deltaStr).toFixed(2)));
          anyChanged = true;
        }

        const regShare = Number(game.regionPolls?.[regId]?.[p.id]) || 0;
        if (regShare >= 22.0 && (p.cohesion || 75) <= 45 && Math.random() < 0.07) {
          tryRegionalPartySplit(p);
        }
      }
      if (anyChanged) recalcPolls(true);
    }

export function applyBiweeklyBandwagonAndMomentum() {
      if (game.isDictatorship || !Array.isArray(game.parties) || game.parties.length < 2) return;
      let changed = false;
      game.parties.forEach(p => {
        if (!p) return;
        const prev = Number.isFinite(p.prevMonthPoll) ? p.prevMonthPoll : p.poll;
        const delta30 = (Number(p.poll) || 0) - prev;
        if (isRegionalParty(p)) {
          if ((p.seats || 0) === 0 && (Number(game.regionPolls?.[p.regionalBase.regId]?.[p.id]) || 0) < 16.0 && !(p.newlyFoundedGraceWeeks > 0)) {
            p.regionalStrength = Math.max(0, +((p.regionalStrength || 12) - 0.35).toFixed(2));
            changed = true;
          }
          return;
        }
        if (delta30 >= 0.65 && p.poll >= 3.5 && p.poll < 25.0) {
          const extDamp = isExtremeParty(p) ? 0.55 : 1.0;
          const gain = Math.min(0.16, delta30 * 0.08) * extDamp;
          applyPersistentPollDelta(game, p.id, gain);
          changed = true;
        } else if (delta30 <= -0.40 && p.poll > 1.8) {
          const loss = -Math.min(0.18, Math.abs(delta30) * 0.10);
          applyPersistentPollDelta(game, p.id, loss);
          changed = true;
        }
        if (!p.inGov && (p.orgStrength || 50) >= 72 && (p.cohesion || 60) >= 60 && p.poll >= 2.0 && p.poll < 7.0) {
          applyPersistentPollDelta(game, p.id, 0.022);
          changed = true;
        }
        if (p.poll < 3.6 && ((p.cohesion || 60) < 52 || (p.orgStrength || 50) < 56) && !(p.newlyFoundedGraceWeeks > 0)) {
          p.orgStrength = Math.max(20, +((p.orgStrength || 50) - 0.45).toFixed(2));
          applyPersistentPollDelta(game, p.id, -0.038);
          changed = true;
        }
        if (p.poll >= 1.5 && p.poll < 2.8 && (p.seats || 0) === 0 && !(p.newlyFoundedGraceWeeks > 0)) {
          applyPersistentPollDelta(game, p.id, -0.032);
          changed = true;
        }
        if (p.poll < 2.0 && (p.seats || 0) === 0 && !(p.newlyFoundedGraceWeeks > 0)) {
          p.orgStrength = Math.max(20, +((p.orgStrength || 50) - 0.50).toFixed(2));
        }
        if (p.poll < 1.5 && (p.seats || 0) === 0 && !(p.newlyFoundedGraceWeeks > 0)) {
          applyPersistentPollDelta(game, p.id, -0.04);
          changed = true;
        }
      });
      // Usura generazionale secolare (oltre i 22 anni di gioco) su partiti nazionali longevi con coesione logorata o usura di ciclo
      if ((game.turn || 0) > 8030) {
        const wornCandidates = game.parties.filter(p =>
          p && !isRegionalParty(p) && p.id !== game.playerPartyId && !(p.newlyFoundedGraceWeeks > 0) &&
          ((p.cohesion || 70) < 66 || (p.orgStrength || 60) < 68 || p.inGov)
        );
        if (wornCandidates.length > 0) {
          const picked = wornCandidates[Math.floor(Math.random() * wornCandidates.length)];
          const fatigueHit = -(0.08 + Math.random() * 0.10);
          applyPersistentPollDelta(game, picked.id, fatigueHit);
          picked.orgStrength = Math.max(20, +((picked.orgStrength || 60) - 0.5).toFixed(2));
          picked.cohesion = Math.max(24, (picked.cohesion || 65) - 1.2);
          changed = true;
        }
      }
      if (changed) recalcPolls(true);
    }

export function weeklyCommStep() {
      const p = getP();
      const s = game.commStrategy;
      // PUNTO 9 (1.7.1) & PUNTO 18 (1.9): Aggiornamento GIORNALIERO calibrato + dividendo fiscale regionale nel Federalismo
      const fedGovRegs = (game.stateForm === 'federale' && game.governors)
        ? Object.values(game.governors).filter(g => g && (g.isPlayer || (p.id !== 'ind' && g.partyId === p.id))).length
        : 0;
      const fedDailyBonus = Math.min(5, fedGovRegs);
      const dailyInc = ((game.partyRole === 'independent' || game.president.isPlayer) ? 2 : Math.max(2, Math.round((14 + p.poll * 1.4) / 7))) + fedDailyBonus;
      const dailySpend = (game.partyRole === 'independent' || game.president.isPlayer) ? 0 : Math.round((s.weeklyBudget || 0) / 7);
      applyFundsDelta(dailyInc - dailySpend, { source: "Bilancio giornaliero", notifyOnCap: false, feedFn: addFeed });
      game.ap = Math.min(100, game.ap + 3); // +3 ⚡ al giorno (+21 ⚡ a settimana)
      if (game.partyRole !== 'independent' && !game.president.isPlayer && game.funds > 0 && s.weeklyBudget > 0 && p.id !== 'ind') {
        const satDamp = computeMediaScaleFactor(p);
        const pwr = (s.weeklyBudget / 35) * (p.credibility / 80) * satDamp;
        game.issueSalience[s.focusIssue] = Math.min(45, +((game.issueSalience[s.focusIssue] || 18) + (1.2 / 7)).toFixed(2));
        [s.targetBloc1, s.targetBloc2].forEach(bId => {
          const bloc = BLOCS.find(x => x.id === bId);
          if (bloc && computeBlocMatch(p, bloc) >= 48) shiftBloc(p.id, bId, (1.3 / 7) * pwr, true);
        });
      }
      // Campagna comunicativa settimanale simmetrica dei partiti IA (1.9.7: visibilità realistica per fascia + premi leadership/opposizione)
      if (!game.isDictatorship && game.turn % 7 === 0 && game.parties.length > 0) {
        const oppSorted = game.parties.filter(x => x && !x.inGov && !isRegionalParty(x)).sort((a, b) => (b.poll || 0) - (a.poll || 0));
        const opp1Id = oppSorted[0]?.id || null;
        const opp2Id = (oppSorted[1] && (oppSorted[1].poll || 0) >= 5.5) ? oppSorted[1].id : null;
        const govSorted = game.parties.filter(x => x && x.inGov && !isRegionalParty(x)).sort((a, b) => (b.seats || b.poll || 0) - (a.seats || a.poll || 0));
        const leadGovId = govSorted[0]?.id || null;
        const govDoingWell = !game.isTechnicalGov && game.govStability >= 58 && game.spread <= 160;

        game.parties.forEach(pt => {
          if (!pt || pt.id === game.playerPartyId) return;
          if ((pt.poll || 0) < 0.3 && (pt.seats || 0) === 0 && !isRegionalParty(pt)) return;
          const mediaScale = computeMediaScaleFactor(pt);
          let bestBloc = null;
          let bestMatch = -1;
          for (let bIdx = 0; bIdx < BLOCS.length; bIdx++) {
            const m = computeBlocMatch(pt, BLOCS[bIdx]);
            if (m > bestMatch) { bestMatch = m; bestBloc = BLOCS[bIdx]; }
          }
          if (bestBloc && bestMatch >= 45) {
            let roleMult = 0.92;
            if (pt.id === opp1Id) roleMult = 1.18;
            else if (pt.id === opp2Id) roleMult = 1.08;
            else if (pt.id === leadGovId && govDoingWell) roleMult = 1.05;
            shiftBloc(pt.id, bestBloc.id, 0.34 * ((pt.credibility || 72) / 80) * mediaScale * roleMult, true);
          }
        });
      }
      // Oscillazione fisiologica giornaliera a media zero (1.9.7: rimosso ancoraggio a initialPoll; smorzamento solo sopra 31%)
      if (!game.isDictatorship && game.parties.length > 0) {
        const randParty = game.parties[game.turn % game.parties.length];
        const randBloc = BLOCS[(game.turn * 3) % BLOCS.length];
        if (randParty && randBloc && game.blocSympathy[randParty.id]) {
          const topDamp = (randParty.poll || 0) > 31.0 ? -0.008 : 0;
          const microDelta = topDamp + ((Math.random() - 0.5) * 0.010);
          game.blocSympathy[randParty.id][randBloc.id] = Math.max(0.05, (game.blocSympathy[randParty.id][randBloc.id] || 15) * (1 + microDelta));
        }
      }
      recalcPolls(true);
    }

    /* PUNTO 17: DINAMICA GIORNALIERA DELLA DITTATURA (CONSENSO POPOLARE VS RISCHIO RIVOLTA) */
export function weeklyDictatorshipStep() {
      const p = getP();
      const popSupport = p.poll;
      let deltaRevolt = 0;

      // PUNTO 13 (1.8): Messa al bando dei partiti alimenta la resistenza clandestina e impedisce che il rischio rivolta resti bloccato al 2%!
      const outlawedCount = game.outlawedParties ? game.outlawedParties.length : 0;
      if (outlawedCount > 0) {
        deltaRevolt += (outlawedCount * 0.28) / 7;
        if (popSupport < 25) deltaRevolt += (3 / 7);
      } else {
        if (popSupport < 15) deltaRevolt += (6 / 7);
        else if (popSupport < 24) deltaRevolt += (3 / 7);
        else if (popSupport >= 34) deltaRevolt -= (2 / 7);
      }

      if (game.gdp < 0) deltaRevolt += (2 / 7);
      if (game.spread > 260) deltaRevolt += (2 / 7);
      if (game.militaryLoyalty >= 75) deltaRevolt -= (1 / 7);

      game.revoltRisk = Math.max(2, Math.min(100, +(game.revoltRisk + deltaRevolt).toFixed(1)));
      game.govStability = Math.max(5, 100 - Math.round(game.revoltRisk * 0.8));

      if (game.revoltRisk >= 75 && game.revoltRisk < 100 && game.turn % 7 === 0) {
        addFeed(`🔥 <strong>Allarme rivolta contro il regime (${Math.round(game.revoltRisk)}%):</strong> Scioperi generali clandestini e manifestazioni nelle piazze minacciano la tua Dittatura (Consenso popolare: ${popSupport.toFixed(1)}%)!`, 'cr');
      }
      if (game.revoltRisk >= 100) {
        triggerRegimeOverthrow();
      }
    }

export function triggerRegimeOverthrow() {
      game.isDictatorship = false;
      game.dictatorshipName = null;
      game.stateForm = 'parlamentare';
      game.outlawedParties = [];
      document.body.classList.remove('theme-regime');
      const regRibbon = document.getElementById('regimeRibbon');
      if (regRibbon) regRibbon.style.display = 'none';

      // Ripristina tutti i partiti democratici e costituzionali sciolti dalla dittatura mantenendo l'invariante esatto di 400 seggi
      const regimeParty = getP();
      let restoredSeatsTotal = 0;
      INITIAL_PARTIES.forEach(ip => {
        if (!game.parties.some(p => p.id === ip.id)) {
          const clone = JSON.parse(JSON.stringify(ip));
          clone.baseStances = { ...clone.stances };
          clone.baseIdeo = getPartyIdeoScore(clone);
          clone.initialPoll = clone.poll;
          clone.lowPollWeeks = 0;
          game.parties.push(clone);
          restoredSeatsTotal += (clone.seats || 0);
          if (!game.blocSympathy[clone.id]) {
            game.blocSympathy[clone.id] = {};
            BLOCS.forEach(b => { game.blocSympathy[clone.id][b.id] = Math.max(2, computeBlocMatch(clone, b) * clone.poll); });
          }
          FALLBACK_REGIONS.forEach(r => {
            if (!game.regOrg[r.id]) game.regOrg[r.id] = {};
            if (game.regOrg[r.id][clone.id] === undefined) game.regOrg[r.id][clone.id] = Math.min(100, Math.round((clone.orgStrength || 50) * 0.7));
          });
          game.parties.forEach(other => {
            if (other.id !== clone.id && getPairRel(clone.id, other.id) === 50) adjPairRel(clone.id, other.id, 0);
          });
        }
      });
      if (regimeParty && regimeParty.id !== 'ind' && restoredSeatsTotal > 0) {
        regimeParty.seats = Math.max(0, (regimeParty.seats || 0) - restoredSeatsTotal);
      }
      // Garantisci somma seggi esattamente pari a 400
      const curSeatSum = game.parties.reduce((s, pt) => s + (pt.seats || 0), 0);
      if (curSeatSum !== 400 && game.parties.length > 0) {
        allocateExactSeats(game.parties, 400, pt => Math.max(0, pt.seats || pt.poll || 0.1), true);
      }

      addFeed(`🗽 <strong>Insurrezione popolare e caduta della dittatura!</strong> Il popolo italiano e i reparti dell'Esercito rovesciano il regime di <strong>${game.leader.name}</strong> e restaurano la Repubblica Democratica Costituzionale! Tutti i partiti democratici tornano alla legalità.`, 'cr');
      setTicker(`Liberazione a Roma: Crolla la Dittatura! Restaurata la Costituzione.`);
      openFailedCoupTrialModal("Rovesciamento della Dittatura da parte dell'insurrezione popolare e delle Forze Armate");
    }

function buildStancesForTargetIdeo(targetIdeo, flagshipKeys = []) {
      const targetSum = Math.max(0, Math.min(56, Math.round((Number(targetIdeo) || 2.0) * DOSSIERS.length)));
      const baseVal = Math.floor(targetSum / DOSSIERS.length);
      let rem = targetSum - baseVal * DOSSIERS.length;
      const flagSet = new Set(Array.isArray(flagshipKeys) ? flagshipKeys : []);
      const stances = {};
      DOSSIERS.forEach(d => { stances[d.key] = baseVal; });
      // Se targetIdeo >= 2.0, assegna +1 prima ai flagship (più a destra); se < 2.0, assegna +1 prima ai non-flagship (così i flagship restano più a sinistra)
      const order = targetIdeo >= 2.0
        ? [...DOSSIERS.filter(d => flagSet.has(d.key)), ...DOSSIERS.filter(d => !flagSet.has(d.key))]
        : [...DOSSIERS.filter(d => !flagSet.has(d.key)), ...DOSSIERS.filter(d => flagSet.has(d.key))];
      for (let i = 0; i < order.length && rem > 0; i++) {
        const k = order[i].key;
        if (stances[k] < 4) {
          stances[k]++;
          rem--;
        }
      }
      return stances;
    }

function initRealisticPairRelationsForNewParty(newParty) {
      if (!newParty || !newParty.id) return;
      if (!game.pairRelations[newParty.id]) game.pairRelations[newParty.id] = {};
      game.pairRelations[newParty.id][newParty.id] = 100;
      (game.parties || []).forEach(pt => {
        if (!pt || pt.id === newParty.id) return;
        let diff = 0;
        DOSSIERS.forEach(d => { diff += Math.abs((newParty.stances[d.key] ?? 2) - (pt.stances[d.key] ?? 2)); });
        const rel = Math.max(10, Math.min(86, Math.round(88 - diff * 1.6)));
        if (!game.pairRelations[pt.id]) game.pairRelations[pt.id] = {};
        game.pairRelations[newParty.id][pt.id] = rel;
        game.pairRelations[pt.id][newParty.id] = rel;
      });
    }

export function spawnNewAiMovement() {
      if (game.isDictatorship || game.parties.length >= 22) return null;

      // Calcolo del vuoto elettorale per macro-area (1.9.4 + 1.9.7: 5 aree moderate + 2 aree estreme rare e simmetriche)
      let shareLeft = 0, shareCenter = 0, shareRight = 0;
      let govLeft = 0, govCenter = 0, govRight = 0;
      let extLeftShare = 0, extRightShare = 0;
      game.parties.forEach(pt => {
        const sc = getPartyIdeoScore(pt);
        const pv = Number(pt.poll) || 0;
        if (sc < 0.65) extLeftShare += pv;
        else if (sc >= 3.45) extRightShare += pv;
        if (sc < 1.75) { shareLeft += pv; if (pt.inGov) govLeft += pv; }
        else if (sc <= 2.25) { shareCenter += pv; if (pt.inGov) govCenter += pv; }
        else { shareRight += pv; if (pt.inGov) govRight += pv; }
      });
      const calcVacuumWeight = (ideoVal) => {
        let targetNatural = 16, curArea = shareCenter, isOpp = govCenter <= shareCenter * 0.45;
        if (ideoVal < 1.75) { targetNatural = 42; curArea = shareLeft; isOpp = govLeft <= shareLeft * 0.45; }
        else if (ideoVal > 2.25) { targetNatural = 42; curArea = shareRight; isOpp = govRight <= shareRight * 0.45; }
        return Math.pow(Math.max(4, targetNatural - curArea + 15), 2) * (isOpp ? 1.45 : 0.85);
      };

      // Probabilità esatte di spawn estremo vs moderato (Direttiva 1.2: ~1 nascita estrema ogni 5-7 moderate, simmetriche)
      const crisisBoost = (game.gdp < -0.3 ? 0.030 : 0) + (game.spread > 195 ? 0.030 : 0) + ((game.budget?.deficit || 2.9) > 3.8 ? 0.015 : 0);
      const leftContext = (extLeftShare < 2.2 ? 0.035 : 0) + ((govLeft > shareLeft * 0.5 || game.isTechnicalGov) ? 0.025 : 0);
      const rightContext = (extRightShare < 2.2 ? 0.035 : 0) + ((govRight > shareRight * 0.5 || game.isTechnicalGov) ? 0.025 : 0);
      const pExtLeft = Math.max(0.04, Math.min(0.14, (0.065 + crisisBoost * 0.6 + leftContext) * (extLeftShare >= 8.5 ? 0.45 : 1.0)));
      const pExtRight = Math.max(0.04, Math.min(0.14, (0.065 + crisisBoost * 0.6 + rightContext) * (extRightShare >= 8.5 ? 0.45 : 1.0)));

      const spawnRoll = Math.random();
      let isExtremeSpawn = false;
      let extremeSide = null;
      if (spawnRoll < pExtLeft) {
        isExtremeSpawn = true;
        extremeSide = 'left';
      } else if (spawnRoll < pExtLeft + pExtRight) {
        isExtremeSpawn = true;
        extremeSide = 'right';
      }

      let tpl;
      if (isExtremeSpawn) {
        const extCatalogAvail = REALISTIC_MOVEMENT_CATALOG.filter(m =>
          m.isExtreme && m.extremeSide === extremeSide && !game.parties.some(p => p.short === m.short || p.name === m.name)
        );
        if (extCatalogAvail.length > 0) {
          tpl = extCatalogAvail[Math.floor(Math.random() * extCatalogAvail.length)];
        } else if (extremeSide === 'left') {
          const genId = generateRealisticPartyIdentity('estrema_sinistra', game.parties);
          tpl = {
            name: genId.name, short: genId.short, area: 'Estrema Sinistra',
            ideo: +(0.28 + Math.random() * 0.22).toFixed(2),
            color: genId.color, sym: Math.random() < 0.5 ? 'hammer_sickle' : 'fist',
            flags: ['work', 'tax', 'foreign', 'industry'], isExtreme: true, extremeSide: 'left'
          };
        } else {
          const genId = generateRealisticPartyIdentity('estrema_destra', game.parties);
          tpl = {
            name: genId.name, short: genId.short, area: 'Estrema Destra',
            ideo: +(3.50 + Math.random() * 0.22).toFixed(2),
            color: genId.color, sym: Math.random() < 0.5 ? 'flame' : 'eagle',
            flags: ['imm', 'eu', 'inst', 'rights'], isExtreme: true, extremeSide: 'right'
          };
        }
      } else {
        const available = REALISTIC_MOVEMENT_CATALOG.filter(m => !m.isExtreme && !game.parties.some(p => p.short === m.short || p.name === m.name));
        if (available.length > 0) {
          const weights = available.map(m => calcVacuumWeight(m.ideo));
          const sumW = weights.reduce((s, w) => s + w, 0) || 1;
          let rPick = Math.random() * sumW;
          tpl = available[available.length - 1];
          for (let i = 0; i < available.length; i++) {
            rPick -= weights[i];
            if (rPick <= 0) { tpl = available[i]; break; }
          }
        } else {
          const areas = [
            { fam: 'sinistra', label: 'Sinistra', ideo: 0.95, flags: ['energy', 'rights', 'welfare'], sym: 'olive' },
            { fam: 'centrosinistra', label: 'Centro-Sinistra', ideo: 1.45, flags: ['work', 'welfare', 'energy'], sym: 'olive' },
            { fam: 'centro', label: 'Centro', ideo: 2.00, flags: ['industry', 'eu', 'edu'], sym: 'eu_stars' },
            { fam: 'centrodestra', label: 'Centro-Destra', ideo: 2.55, flags: ['tax', 'infra', 'industry'], sym: 'cross_shield' },
            { fam: 'destra', label: 'Destra', ideo: 3.05, flags: ['imm', 'tax', 'inst'], sym: 'waving_flag' }
          ];
          const weights = areas.map(a => calcVacuumWeight(a.ideo));
          const sumW = weights.reduce((s, w) => s + w, 0) || 1;
          let rPick = Math.random() * sumW;
          let pickArea = areas[2];
          for (let i = 0; i < areas.length; i++) {
            rPick -= weights[i];
            if (rPick <= 0) { pickArea = areas[i]; break; }
          }
          const genId = generateRealisticPartyIdentity(pickArea.fam, game.parties);
          tpl = { name: genId.name, short: genId.short, area: pickArea.label, ideo: pickArea.ideo, color: genId.color, sym: pickArea.sym, flags: pickArea.flags };
        }
      }

      const newId = `mov_${tpl.short.toLowerCase().replace(/[^a-z0-9]/g, '')}_${game.turn}`;
      const splitTpl = generateRealisticPartyIdentity(tpl.area, [...game.parties, { name: tpl.name, short: tpl.short }]);

      // Scegli un leader civico / personalità libera da cariche o genera un volto maturo (38..60 anni)
      const busyLeaderNames = new Set(game.parties.flatMap(pt => [normPolName(pt.leader), normPolName(pt.wingLeader)]).filter(Boolean));
      const freeCivicLeader = POLITICIANS.find(pol =>
        getEffectivePoliticianPartyId(pol) === 'tech' &&
        isPoliticianActive(pol, { excludePlayer: true }) &&
        getPoliticianAge(pol) >= 38 && getPoliticianAge(pol) <= 68 &&
        !busyLeaderNames.has(normPolName(pol.name)) &&
        !getPersonCurrentOffice(pol.name) &&
        isEligibleForPresident(pol.name) &&
        !(game.pastPresidents || []).some(pp => normPolName(pp) === normPolName(pol.name)) &&
        Math.abs((pol.compass?.ideoScore ?? 2.0) - tpl.ideo) <= 0.75
      );
      const stances = buildStancesForTargetIdeo(tpl.ideo, tpl.flags);
      const initPollVal = isExtremeSpawn ? 1.1 : 1.6;

      const newMov = {
        id: newId,
        name: tpl.name,
        short: tpl.short,
        leader: '',
        leaderAge: 48,
        leaderTrust: 86,
        personalParty: true,
        founderLeader: '',
        nextCongYear: game.date.getFullYear() + 3,
        area: tpl.area,
        coalId: 'none',
        color: tpl.color,
        customLogoCfg: { bgColor: tpl.color, ringStyle: 'tricolor_ring', bannerStyle: 'tricolor_wave', symbolId: tpl.sym === 'gear_ring' ? 'five_stars' : tpl.sym },
        emblemType: (game.parties.length % 6) + 1,
        poll: initPollVal,
        initialPoll: initPollVal,
        prevMonthPoll: initPollVal,
        subThresholdWeeks: 0,
        consecutiveZeroSeatElections: 0,
        seats: 0,
        inGov: false,
        credibility: isExtremeSpawn ? 68 : 76,
        cohesion: isExtremeSpawn ? 86 : 88,
        orgStrength: isExtremeSpawn ? 44 : 42,
        wingLeader: '',
        wingAge: 44,
        wingName: isExtremeSpawn ? (extremeSide === 'left' ? 'Collettivi di Base' : 'Nuclei Militanti') : 'Rete Civica Territoriale',
        wingArea: tpl.area,
        factions: [],
        splitName: splitTpl.name,
        splitShort: splitTpl.short,
        bio: `Nuovo movimento politico nell'area ${tpl.area}.`,
        vetoes: [],
        stances,
        baseStances: { ...stances },
        baseIdeo: getPartyIdeoScore({ stances }),
        flagshipIssues: [...tpl.flags],
        lowPollWeeks: 0,
        newlyFoundedGraceWeeks: isExtremeSpawn ? 52 : 65
      };

      game.parties.push(newMov);
      const founderPol = freeCivicLeader || generateNewPolitician(newId, { pushToRoster: true, minAge: 38, maxAge: 60 });
      founderPol.partyId = newId;
      if (!game.politicianPartyMap) game.politicianPartyMap = {};
      game.politicianPartyMap[founderPol.id] = newId;
      const wingPol = generateNewPolitician(newId, { pushToRoster: true, minAge: 35, maxAge: 56 });
      newMov.leader = founderPol.name;
      newMov.leaderAge = getPoliticianAge(founderPol);
      newMov.founderLeader = founderPol.name;
      newMov.wingLeader = wingPol.name;
      newMov.wingAge = getPoliticianAge(wingPol);
      newMov.bio = `Nuovo movimento politico fondato da ${founderPol.name} nell'area ${tpl.area}.`;
      newMov.factions = [
        { name: `Comitato Promotore (${founderPol.name})`, leader: founderPol.name, share: 68, desc: "Guida politica del nuovo movimento." },
        { name: newMov.wingName, leader: wingPol.name, share: 32, desc: "Amministratori e circoli locali." }
      ];

      game.blocSympathy[newId] = {};
      BLOCS.forEach(b => {
        let totalB = 0;
        game.parties.forEach(pt => { if (pt.id !== newId) totalB += (game.blocSympathy[pt.id]?.[b.id] || 10); });
        const matchFactor = computeBlocMatch(newMov, b) / 68;
        const shareFactor = isExtremeSpawn ? 0.012 : 0.017;
        game.blocSympathy[newId][b.id] = Math.max(1.2, totalB * shareFactor * matchFactor);
      });
      FALLBACK_REGIONS.forEach(r => {
        if (!game.regOrg[r.id]) game.regOrg[r.id] = {};
        game.regOrg[r.id][newId] = 38;
      });
      initRealisticPairRelationsForNewParty(newMov);
      populateNewPartyPoliticians(newId, 22);
      invalidatePoliticianCache();
      recordPoliticianHistory(founderPol.name, `Fonda il nuovo movimento nazionale ${newMov.name} (${newMov.short})`, `Segretario Fondatore ${newMov.short}`);
      recalcDynamicVetoes();
      recalcPolls(true);
      game.lastNewMovementTurn = game.turn;

      // Statistiche spawn per verifica (1.9.7)
      if (!game.spawnStats || typeof game.spawnStats !== 'object') {
        game.spawnStats = { total: 0, moderate: 0, extremeLeft: 0, extremeRight: 0, byFamily: {} };
      }
      if (!game.spawnStats.byFamily || typeof game.spawnStats.byFamily !== 'object') {
        game.spawnStats.byFamily = {};
      }
      const famKey = getPartyFamilyKey(newMov);
      game.spawnStats.total++;
      if (famKey === 'estrema_sinistra') game.spawnStats.extremeLeft++;
      else if (famKey === 'estrema_destra') game.spawnStats.extremeRight++;
      else game.spawnStats.moderate++;
      game.spawnStats.byFamily[famKey] = (game.spawnStats.byFamily[famKey] || 0) + 1;

      addFeed(`🌱 <strong>Nasce un nuovo movimento politico!</strong> <strong>${founderPol.name}</strong> presenta al Paese <strong>${newMov.name} (${newMov.short})</strong>, che esordisce nei sondaggi al <strong>${newMov.poll}%</strong> nell'area ${newMov.area}!`, 'ai');
      setTicker(`Nuovo partito in campo: ${founderPol.name} fonda "${newMov.name}" (${newMov.short}, ${newMov.poll}%)!`);
      return newMov;
    }

export function triggerBalancedAiResignation() {
      if (game.isDictatorship || game.campaignActive) return false;
      const roll = Math.random();

      // Caso 1 (45%): Un Segretario IA anziano (>= 68a) o logorato lascia la guida del partito e diventa Statista neutrale (eleggibile anche al Quirinale!)
      if (roll < 0.45) {
        const candParties = game.parties.filter(pt =>
          pt.id !== game.playerPartyId &&
          normPolName(pt.leader) !== normPolName(game.currentPM) &&
          normPolName(pt.leader) !== normPolName(game.leader.name) &&
          ((pt.leaderAge || 55) >= 68 || (pt.leaderTrust || 78) <= 54)
        );
        if (candParties.length > 0) {
          const pt = candParties[Math.floor(Math.random() * candParties.length)];
          const outgoingSec = pt.leader;
          const outgoingPol = POLITICIANS.find(x => normPolName(x.name) === normPolName(outgoingSec) && !x.isPlayer);
          const succ = selectBestPartyLeaderCandidate(pt.id, {
            excludeNames: [outgoingSec],
            role: 'secretary',
            fallbackGenerator: (pid, o) => generateNewPolitician(pid, o)
          }) || generateNewPolitician(pt.id, { pushToRoster: true, minAge: 42, maxAge: 58 });
          if (succ) {
            pt.leader = succ.name;
            pt.leaderAge = getPoliticianAge(succ);
            pt.leaderTrust = 80;
            pt.cohesion = Math.min(92, (pt.cohesion || 70) + 10);
            if (normPolName(pt.wingLeader) === normPolName(succ.name)) {
              const nw = selectBestPartyLeaderCandidate(pt.id, {
                excludeNames: [outgoingSec, succ.name],
                role: 'wing',
                fallbackGenerator: (pid, o) => generateNewPolitician(pid, o)
              }) || generateNewPolitician(pt.id, { pushToRoster: true, minAge: 35, maxAge: 56 });
              pt.wingLeader = nw.name;
              pt.wingAge = getPoliticianAge(nw);
            }
            syncPartyNameWithLeader(pt, succ.name);
            recordPoliticianHistory(outgoingSec, `Rassegna le dimissioni dalla Segreteria di ${pt.short} assumendo un profilo istituzionale super partes`, 'Statista neutrale');
            recordPoliticianHistory(succ.name, `Eletto Segretario Nazionale di ${pt.short} dopo il passo indietro di ${outgoingSec}`, `Segretario Nazionale ${pt.short}`);
            if (outgoingPol && !getPersonCurrentOffice(outgoingPol.name)) {
              outgoingPol.partyId = 'tech';
              outgoingPol.isStatesperson = true;
              outgoingPol.role = `Statista (Già Leader ${pt.short})`;
              if (!game.politicianPartyMap) game.politicianPartyMap = {};
              game.politicianPartyMap[outgoingPol.id] = 'tech';
            }
            addFeed(`📜 <strong>Passo indietro e cambio al vertice di ${pt.short.toUpperCase()}:</strong> <strong>${outgoingSec}</strong> si dimette dalla Segreteria di ${pt.name} per assumere un profilo istituzionale <em>super partes</em>; l'Assemblea elegge nuovo Segretario <strong>${succ.name}</strong>!`, 'ai');
            setTicker(`DIMISSIONI IN ${pt.short}: ${outgoingSec} lascia la segreteria, subentra ${succ.name}!`);
            return true;
          }
        }
      }

      // Caso 2 (55%): Un Ministro IA logorato si dimette dal Consiglio dei Ministri e viene sostituito
      const minEntries = Object.entries(game.cabinet || {}).filter(([mId, pol]) =>
        pol && !pol.isPlayer && normPolName(pol.name) !== normPolName(game.leader.name) &&
        !game.parties.some(pt => normPolName(pt.leader) === normPolName(pol.name))
      );
      if (minEntries.length > 0) {
        const [mId, oldMin] = minEntries[Math.floor(Math.random() * minEntries.length)];
        const mInfo = MINISTRIES.find(m => m.id === mId);
        const replacement = POLITICIANS.find(x =>
          x.partyId === oldMin.partyId &&
          x.id !== oldMin.id &&
          !x.isPlayer &&
          !x.isRetiredPol &&
          !x.isDeceased &&
          !getPersonCurrentOffice(x.name) &&
          normPolName(x.name) !== normPolName(game.currentPM) &&
          !isExcludedAsRecentExPremierFromCabinet(x, x.name, null)
        );
        if (replacement && mInfo) {
          const mClean = mInfo.name.split(' (')[0];
          game.cabinet[mId] = replacement;
          recordPoliticianHistory(oldMin.name, `Rassegna le dimissioni da Ministro (${mClean})`, 'Parlamentare / Ex Ministro');
          recordPoliticianHistory(replacement.name, `Giura al Quirinale come nuovo Ministro (${mClean}) in sostituzione del dimissionario ${oldMin.name}`, `Ministro ${mClean}`);
          addFeed(`🏛️ <strong>Dimissioni al consiglio dei ministri:</strong> <strong>${oldMin.name}</strong> rimette la delega da <strong>${mClean}</strong>; su proposta di ${cleanNameForTechMsg(game.currentPM)} giura al Quirinale <strong>${replacement.name}</strong>!`, 'ai');
          return true;
        }
      }
      return false;
    }

// =========================================================================
// MOTORE DINAMICO COALIZIONI (1.9.5): USCITE, NUOVI POLI, RINOMINE, SCIOGLIMENTI
// =========================================================================
export function reconcileCoalitionsState(silent = false) {
  if (!game.coalitions || typeof game.coalitions !== 'object') {
    game.coalitions = { none: { id: 'none', name: 'Non Coalizzati' } };
  }
  if (!game.coalitions.none) game.coalitions.none = { id: 'none', name: 'Non Coalizzati' };

  (game.parties || []).forEach(pt => {
    if (pt && isClosedRegionalParty(pt) && pt.coalId !== 'none') pt.coalId = 'none';
    if (pt && pt.coalId && pt.coalId !== 'none' && !game.coalitions[pt.coalId]) {
      const mems = (game.parties || []).filter(x => x.coalId === pt.coalId);
      const genName = generateRealisticCoalitionName(mems, Object.values(game.coalitions).map(c => c.name));
      game.coalitions[pt.coalId] = {
        id: pt.coalId,
        name: genName,
        leaderPartyId: getCoalLeaderParty(pt.coalId)?.id || pt.id,
        consecutiveDefeats: 0,
        formedTurn: game.turn,
        lastRenamedTurn: game.turn,
        isCustomNamed: false
      };
    }
  });

  Object.keys(game.coalitions).forEach(cid => {
    if (cid === 'none') return;
    const coal = game.coalitions[cid];
    const members = (game.parties || []).filter(p => p && p.coalId === cid);
    if (members.length <= 1) {
      const oldName = coal?.name || cid;
      if (members.length === 1) {
        const lastP = members[0];
        lastP.coalId = 'none';
        if (!silent) {
          addFeed(`📉 <strong>Scioglimento coalizione ${oldName.toUpperCase()}:</strong> Rimasta con il solo <strong>${lastP.name} (${lastP.short})</strong>, l'alleanza cessa di esistere; ${lastP.short} prosegue come forza autonoma.`, 'ai');
          setTicker(`Scioglimento polo: "${oldName}" si scioglie, ${lastP.short} corre in autonomia.`);
        }
      }
      if (game.currentGovCoalId === cid) game.currentGovCoalId = 'none';
      delete game.coalitions[cid];
      return;
    }

    const coalPollSum = members.reduce((s, m) => s + (Number(m.poll) || 0), 0);
    const coalSeatsSum = members.reduce((s, m) => s + (Number(m.seats) || 0), 0);
    if (coalPollSum < 1.8 && coalSeatsSum === 0 && (game.turn - (coal.formedTurn || 0)) >= 365) {
      const oldName = coal?.name || cid;
      members.forEach(m => { m.coalId = 'none'; });
      if (game.currentGovCoalId === cid) game.currentGovCoalId = 'none';
      delete game.coalitions[cid];
      if (!silent) {
        addFeed(`📉 <strong>Fine del polo ${oldName.toUpperCase()}:</strong> Scesa sotto l'1.8% senza rappresentanza parlamentare, la coalizione <strong>"${oldName}"</strong> si scioglie.`, 'ai');
      }
    }
  });
}

export function refreshAllCoalitionNames({ structural = false, silent = false } = {}) {
  if (!game.coalitions || typeof game.coalitions !== 'object') return false;
  reconcileCoalitionsState(true);

  const allParties = (game.parties || []).filter(Boolean);
  const totalSeats = allParties.reduce((s, p) => s + (Number(p.seats) || 0), 0);
  const activeCids = Object.keys(game.coalitions)
    .filter(cid => cid !== 'none' && allParties.filter(p => p.coalId === cid).length >= 2)
    .sort((a, b) => {
      const wA = allParties.filter(p => p.coalId === a).reduce((s, p) => s + getPartyBlocWeight(p, totalSeats), 0);
      const wB = allParties.filter(p => p.coalId === b).reduce((s, p) => s + getPartyBlocWeight(p, totalSeats), 0);
      return wB - wA;
    });

  let anyRenamed = false;
  const usedLower = new Set();

  for (const cid of activeCids) {
    const coal = game.coalitions[cid];
    const members = allParties.filter(p => p.coalId === cid);
    if (coal.isCustomNamed) {
      if (members.some(m => m.id === game.playerPartyId)) {
        usedLower.add(String(coal.name || '').trim().toLowerCase());
      } else {
        coal.isCustomNamed = false;
      }
    }
  }

  for (const cid of activeCids) {
    const coal = game.coalitions[cid];
    const members = allParties.filter(p => p.coalId === cid);
    if (!coal || members.length < 2) continue;
    const newLead = getCoalLeaderParty(cid);
    const prevLeadId = coal.leaderPartyId;
    if (newLead) coal.leaderPartyId = newLead.id;

    if (coal.isCustomNamed && members.some(m => m.id === game.playerPartyId)) {
      continue;
    }

    const oldName = String(coal.name || '').trim();
    const ev = evaluateBroadBlocCoalitionName(cid);
    const wantsBroad = ev.broadName && !usedLower.has(ev.broadName.toLowerCase());
    const currentlyBroad = oldName === 'Centrodestra' || oldName === 'Centrosinistra';

    let targetName = oldName;
    let changeReason = null;

    if (wantsBroad) {
      if (oldName !== ev.broadName) {
        if (structural) {
          targetName = ev.broadName;
          coal.pendingBroadRenameStreak = 0;
          changeReason = 'broad_unitary';
        } else {
          coal.pendingBroadRenameStreak = (coal.pendingBroadRenameStreak || 0) + 1;
          const coolOk = (game.turn - (coal.lastNonStructuralRenameTurn || -365)) >= 90;
          if (coal.pendingBroadRenameStreak >= 2 && coolOk) {
            targetName = ev.broadName;
            coal.pendingBroadRenameStreak = 0;
            coal.lastNonStructuralRenameTurn = game.turn;
            changeReason = 'broad_unitary';
          }
        }
      } else {
        coal.pendingBroadRenameStreak = 0;
      }
    } else if (currentlyBroad) {
      if (structural || ev.isTransversal) {
        targetName = generateSpecificCoalitionName(members, [...usedLower, oldName], ev.weightedIdeo, { isTransversal: ev.isTransversal });
        coal.pendingBroadRenameStreak = 0;
        changeReason = ev.isTransversal ? 'transversal' : 'split_area';
      } else {
        coal.pendingBroadRenameStreak = (coal.pendingBroadRenameStreak || 0) + 1;
        const coolOk = (game.turn - (coal.lastNonStructuralRenameTurn || -365)) >= 90;
        if (coal.pendingBroadRenameStreak >= 2 && coolOk) {
          targetName = generateSpecificCoalitionName(members, [...usedLower, oldName], ev.weightedIdeo, { isTransversal: ev.isTransversal });
          coal.pendingBroadRenameStreak = 0;
          coal.lastNonStructuralRenameTurn = game.turn;
          changeReason = 'split_area';
        }
      }
    } else {
      coal.pendingBroadRenameStreak = 0;
      const curBand = getCoalitionNameBand(oldName);
      const dupCollision = !oldName || usedLower.has(oldName.toLowerCase());
      const transversalMismatch = ev.isTransversal && curBand !== 'trasversale';
      const leftTransversal = !ev.isTransversal && curBand === 'trasversale';
      let bandTooFar = false;
      if (curBand && !ev.isTransversal && curBand !== 'trasversale') {
        const idxCur = COALITION_BAND_ORDER.indexOf(curBand);
        const idxTarget = COALITION_BAND_ORDER.indexOf(ev.band);
        if (idxCur !== -1 && idxTarget !== -1 && Math.abs(idxCur - idxTarget) > 1) {
          bandTooFar = true;
        }
      }
      const leadExited = Boolean(prevLeadId && !members.some(m => m.id === prevLeadId));
      const colorMismatch = !validateCoalitionNameColors(oldName, members);
      if (colorMismatch || dupCollision || transversalMismatch || leftTransversal || (structural && (bandTooFar || (leadExited && !curBand)))) {
        targetName = generateSpecificCoalitionName(members, [...usedLower, oldName], ev.weightedIdeo, { isTransversal: ev.isTransversal });
        changeReason = colorMismatch ? 'color_mismatch' : (ev.isTransversal ? 'transversal' : 'realignment');
      }
    }

    if (targetName !== oldName) {
      coal.name = targetName;
      coal.lastRenamedTurn = game.turn;
      coal.isCustomNamed = false;
      anyRenamed = true;
      if (!silent) {
        const leadShort = newLead ? newLead.short : members[0].short;
        if (changeReason === 'broad_unitary') {
          addFeed(`🏛️ <strong>Ricomposizione D'AREA:</strong> Riunendo gran parte del proprio schieramento (${members.map(m => m.short).join(', ')}), l'alleanza <em>"${oldName}"</em> assume il nome di <strong>${targetName}</strong>!`, 'ai');
          setTicker(`ALLEANZE: Ricomposizione unitaria, nasce il ${targetName}!`);
        } else if (changeReason === 'split_area') {
          addFeed(`🔄 <strong>Rottura DELL'UNITÀ D'AREA:</strong> Senza più la copertura unitaria dello schieramento, l'ex <em>"${oldName}"</em> (guidato da ${leadShort}) prosegue come <strong>"${targetName}"</strong>.`, 'ai');
          setTicker(`ALLEANZE: L'ex ${oldName} si ridefinisce in "${targetName}"!`);
        } else if (changeReason === 'transversal') {
          addFeed(`🤝 <strong>Intesa trasversale:</strong> Con l'ingresso di forze di campi diversi (${members.map(m => m.short).join(' + ')}), l'alleanza <em>"${oldName}"</em> diventa <strong>"${targetName}"</strong>.`, 'ai');
        } else {
          addFeed(`🔄 <strong>Nuovo nome di coalizione:</strong> Sotto la guida di <strong>${leadShort}</strong>, l'alleanza <em>"${oldName}"</em> si rinnova in <strong>"${targetName}"</strong>.`, 'ai');
        }
      }
    }
    usedLower.add(String(coal.name || '').trim().toLowerCase());
  }

  return anyRenamed;
}
if (typeof globalThis !== 'undefined') {
  globalThis.refreshAllCoalitionNames = refreshAllCoalitionNames;
}

export function checkCoalitionRenameOrLeadershipShift(coalId, prevLeadId = null) {
  if (coalId && coalId !== 'none' && game.coalitions?.[coalId] && prevLeadId) {
    game.coalitions[coalId].leaderPartyId = prevLeadId;
  }
  return refreshAllCoalitionNames({ structural: true, silent: false });
}

export function handlePartyExitFromGovernment(exitingParty, opts = {}) {
  if (!exitingParty) return { resignedMinisters: [], replacedCount: 0, remainingSeats: 0, crisisTriggered: false };
  exitingParty.inGov = false;
  const reason = opts.reason || `Uscita di ${exitingParty.short} dalla maggioranza di governo`;
  const syncRes = syncCabinetWithSupportingParties({
    reason: `Dimissioni da Ministro per uscita di ${exitingParty.short} dal governo`,
    fallbackGenerator: () => generateNewPolitician('tech', { pushToRoster: true, minAge: 48, maxAge: 68 })
  });
  const remGovParties = (game.parties || []).filter(pt => pt && pt.inGov && (pt.seats || 0) > 0);
  const remSeats = remGovParties.reduce((s, pt) => s + (pt.seats || 0), 0);
  const pmNorm = normPolName(game.currentPM);
  const pmPol = pmNorm ? POLITICIANS.find(x => normPolName(x.name) === pmNorm) : null;
  const pmFromExitingParty = Boolean(!game.isTechnicalGov && pmPol && getEffectivePoliticianPartyId(pmPol) === exitingParty.id);
  const isPresOrDict = game.stateForm === 'presidenziale' || game.isDictatorship;
  const crisisTriggered = !isPresOrDict && (remSeats < 201 || pmFromExitingParty);
  const resignedCount = syncRes.resignedMinisters.length;

  if (crisisTriggered) {
    game.govStability = 0;
    if (!opts.silentFeed && resignedCount > 0) {
      addFeed(`🚪 <strong>Dimissioni ministeriali (${exitingParty.short}):</strong> ${syncRes.resignedMinisters.map(r => r.name).join(', ')} lasciano il Governo (${remSeats}/400 seggi residui): si apre la crisi di governo.`, 'cr');
    }
  } else {
    const hit = Number.isFinite(Number(opts.stabilityHit)) ? Number(opts.stabilityHit) : 18;
    game.govStability = Math.max(15, (game.govStability || 50) - hit);
    if (!opts.silentFeed && resignedCount > 0) {
      addFeed(`🔄 <strong>Rimpasto dopo l'uscita di ${exitingParty.short}:</strong> Si dimettono ${resignedCount} ministr${resignedCount === 1 ? 'o' : 'i'} (${syncRes.resignedMinisters.map(r => r.name).join(', ')}); la maggioranza conserva ${remSeats}/400 seggi e li sostituisce.`, 'cr');
    }
  }
  return { ...syncRes, remainingSeats: remSeats, crisisTriggered, pmFromExitingParty };
}

export function executePartyCoalitionExit(party, reasonText = 'Divergenza politica', opts = {}) {
  if (!party || !party.coalId || party.coalId === 'none') return false;
  const oldCoalId = party.coalId;
  const oldCoalName = getCoalName(oldCoalId);
  const oldLead = getCoalLeaderParty(oldCoalId);
  const oldLeadId = oldLead?.id || null;

  party.coalId = 'none';
  if (!game.coalitionCooldowns) game.coalitionCooldowns = {};
  game.coalitionCooldowns[party.id] = game.turn + 180;
  game.lastCoalitionExitTurn = game.turn;

  if (party.inGov && !game.isTechnicalGov) {
    applyPersistentPollDelta(game, party.id, -0.35);
    handlePartyExitFromGovernment(party, {
      reason: `Uscita di ${party.short} da ${oldCoalName} (${reasonText})`,
      stabilityHit: 18
    });
  } else {
    applyPersistentPollDelta(game, party.id, 0.25);
    if (oldLead && oldLead.id !== party.id) {
      applyPersistentPollDelta(game, oldLead.id, -0.20);
    }
  }

  if (oldLead && oldLead.id !== party.id) {
    adjPairRel(party.id, oldLead.id, -14);
    setBetrayal(party.id, oldLead.id, 365, reasonText);
  }

  if (!opts.customFeed) {
    addFeed(`💥 <strong>Rottura nella coalizione ${oldCoalName.toUpperCase()}:</strong> <strong>${party.leader} (${party.short})</strong> rompe il patto (${reasonText}) ed esce da <strong>${oldCoalName}</strong> per correre in autonomia!`, 'cr');
    setTicker(`Strappo nelle alleanze: ${party.short} di ${party.leader} lascia ${oldCoalName}!`);
  }

  reconcileCoalitionsState();
  if (game.coalitions?.[oldCoalId]) {
    checkCoalitionRenameOrLeadershipShift(oldCoalId, oldLeadId);
  }
  return true;
}

export function evaluateCongressCoalitionShift(party, newSecPol) {
  if (!party || party.id === game.playerPartyId || !party.coalId || party.coalId === 'none' || game.campaignActive) return false;
  const allies = game.parties.filter(x => x.coalId === party.coalId && x.id !== party.id);
  if (allies.length === 0) return false;
  const allyAvgIdeo = allies.reduce((s, x) => s + getPartyIdeoScore(x), 0) / allies.length;
  const newIdeo = newSecPol?.compass?.ideoScore ?? getPartyIdeoScore(party);
  const dist = Math.abs(newIdeo - allyAvgIdeo);
  if (dist > 0.90 || (dist > 0.70 && Math.random() < 0.40)) {
    return executePartyCoalitionExit(party, `Svolta politica della nuova segreteria ${party.leader}`);
  }
  return false;
}

export function evaluatePostElectionCoalitionShocks(winCoalKey) {
  if (game.isDictatorship) return;
  const activeCids = Object.keys(game.coalitions || {}).filter(cid => cid !== 'none');
  for (const cid of activeCids) {
    const coal = game.coalitions[cid];
    if (!coal) continue;
    if (cid === winCoalKey) {
      coal.consecutiveDefeats = 0;
      checkCoalitionRenameOrLeadershipShift(cid);
      continue;
    }
    coal.consecutiveDefeats = (coal.consecutiveDefeats || 0) + 1;
    const members = game.parties.filter(m => m.coalId === cid);
    if (members.length < 2) continue;
    const cLead = getCoalLeaderParty(cid);
    let exitsThisCoal = 0;
    for (const m of [...members]) {
      if (exitsThisCoal >= 2) break;
      if (m.id === game.playerPartyId) continue;
      if (cLead && m.id === cLead.id && coal.consecutiveDefeats < 2) continue;
      const ideoDist = cLead ? Math.abs(getPartyIdeoScore(m) - getPartyIdeoScore(cLead)) : 0;
      const rel = cLead ? getPairRel(m.id, cLead.id) : 60;
      const pExit = Math.min(0.65, 0.18 * coal.consecutiveDefeats + (ideoDist > 0.75 ? 0.15 : 0) + (rel < 58 ? 0.15 : 0));
      if (Math.random() < pExit) {
        executePartyCoalitionExit(m, 'Resa dei conti dopo la sconfitta alle Elezioni Politiche');
        exitsThisCoal++;
        if (!game.coalitions[cid]) break;
      }
    }
  }
  reconcileCoalitionsState();
}

export function tryFormNewAiCoalition() {
  if (game.isDictatorship || game.campaignActive) return null;
  const activeCoalCount = Object.keys(game.coalitions || {}).filter(cid => cid !== 'none').length;
  if (activeCoalCount >= 5) return null;
  if ((game.turn - (game.lastAiCoalitionFoundTurn || -365)) < 180) return null;

  const freeParties = (game.parties || [])
    .filter(pt =>
      pt &&
      pt.coalId === 'none' &&
      !isRegionalParty(pt) &&
      pt.id !== game.playerPartyId &&
      (Number(pt.poll) || 0) >= 0.7 &&
      game.turn >= (game.coalitionCooldowns?.[pt.id] || 0)
    )
    .sort((a, b) => (Number(b.poll) || 0) - (Number(a.poll) || 0));

  if (freeParties.length < 2) return null;

  let bestPair = null;
  let bestSum = -1;
  let isRadicalCartel = false;
  for (let i = 0; i < freeParties.length; i++) {
    const pA = freeParties[i];
    const pAIdeo = getPartyIdeoScore(pA);
    const pAExt = isExtremeParty(pA);
    if (!pAExt && (Number(pA.poll) || 0) < 3.0) continue;
    if (pAExt && (Number(pA.poll) || 0) < 1.3) continue;
    for (let j = i + 1; j < freeParties.length; j++) {
      const pB = freeParties[j];
      const pBIdeo = getPartyIdeoScore(pB);
      const pBExt = isExtremeParty(pB);
      // Estremi fondano poli solo con estremi dello stesso lato; moderati solo con moderati
      if (pAExt !== pBExt) continue;
      if (pAExt) {
        const sameExtSide = (pAIdeo < 0.70 && pBIdeo < 0.70) || (pAIdeo >= 3.35 && pBIdeo >= 3.35);
        if (!sameExtSide || (Number(pB.poll) || 0) < 0.7) continue;
        const sum = (Number(pA.poll) || 0) + (Number(pB.poll) || 0);
        if (sum < 2.6 || sum <= bestSum) continue;
        if (Math.abs(pAIdeo - pBIdeo) > 0.55) continue;
        const comp = computeCompat(pA, pB);
        if (comp.vetoed || comp.score < 54) continue;
        bestPair = [pA, pB];
        bestSum = sum;
        isRadicalCartel = true;
      } else {
        if ((Number(pB.poll) || 0) < 2.2) continue;
        const sum = (Number(pA.poll) || 0) + (Number(pB.poll) || 0);
        if (sum < 5.5 || sum <= bestSum) continue;
        if (Math.abs(pAIdeo - pBIdeo) > 0.75) continue;
        const comp = computeCompat(pA, pB);
        if (comp.vetoed || comp.score < 60) continue;
        bestPair = [pA, pB];
        bestSum = sum;
        isRadicalCartel = false;
      }
    }
  }
  if (!bestPair || Math.random() >= (isRadicalCartel ? 0.35 : 0.50)) return null;

  const [pA, pB] = bestPair;
  const founders = [pA, pB];
  const third = freeParties.find(pC =>
    pC.id !== pA.id && pC.id !== pB.id &&
    (Number(pC.poll) || 0) >= 1.5 &&
    Math.abs(getPartyIdeoScore(pC) - getPartyIdeoScore(pA)) <= 0.65 &&
    Math.abs(getPartyIdeoScore(pC) - getPartyIdeoScore(pB)) <= 0.65 &&
    !computeCompat(pC, pA).vetoed && computeCompat(pC, pA).score >= 62 &&
    !computeCompat(pC, pB).vetoed && computeCompat(pC, pB).score >= 62
  );
  if (third) founders.push(third);

  const newCid = `coal_${pA.id}_${game.turn}`;
  const usedNames = Object.values(game.coalitions || {}).map(c => c?.name).filter(Boolean);
  const newName = generateRealisticCoalitionName(founders, usedNames);
  game.coalitions[newCid] = {
    id: newCid,
    name: newName,
    leaderPartyId: pA.id,
    consecutiveDefeats: 0,
    formedTurn: game.turn,
    lastRenamedTurn: game.turn,
    isCustomNamed: false
  };
  founders.forEach(f => {
    f.coalId = newCid;
    applyPersistentPollDelta(game, f.id, 0.15);
  });
  adjPairRel(pA.id, pB.id, 10);
  game.lastAiCoalitionFoundTurn = game.turn;
  refreshAllCoalitionNames({ structural: true, silent: true });
  const finalNewName = game.coalitions[newCid]?.name || newName;
  const totPoll = founders.reduce((s, f) => s + (Number(f.poll) || 0), 0);
  addFeed(`🤝 <strong>Nasce una nuova coalizione:</strong> <strong>${founders.map(f => `${f.name} (${f.short})`).join(', ')}</strong> siglano un patto federativo e fondano <strong>"${finalNewName}"</strong> (${totPoll.toFixed(1)}%)!`, 'ai');
  setTicker(`Nuova coalizione: Nasce "${finalNewName}" (${founders.map(f => f.short).join(' + ')}, ${totPoll.toFixed(1)}%)!`);
  return newCid;
}

export function weeklyAIDynamicsAndCoalitionEvolution() {
      // Dimissioni IA bilanciate e realistiche (~1-2 l'anno)
      if (game.turn > 60 && game.turn % 165 === 0 && Math.random() < 0.52 && !document.getElementById('modalBg')?.classList.contains('open')) {
        triggerBalancedAiResignation();
      }

      // Nascita fisiologica di nuovi movimenti politici / civici con cooldown adattivo (Direttiva G.3 — 1.12, fascia stabile 13..18 partiti)
      const pCountNow = game.parties.length;
      const spawnCooldownDays = pCountNow < 14 ? 320 : (pCountNow < 18 ? 520 : 720);
      const spawnDailyProb = pCountNow < 14 ? 0.065 : (pCountNow < 18 ? 0.045 : 0.030);
      if (game.turn >= 260 && (game.turn - (game.lastNewMovementTurn || 0)) >= spawnCooldownDays && Math.random() < spawnDailyProb) {
        if (game.parties.length >= 21) {
          const extLeftCnt = game.parties.filter(pt => getPartyIdeoScore(pt) < 0.65).length;
          const extRightCnt = game.parties.filter(pt => getPartyIdeoScore(pt) >= 3.45).length;
          const tinyPool = game.parties.filter(pt => {
            if (pt.id === game.playerPartyId || pt.seats > 0 || (pt.newlyFoundedGraceWeeks > 0)) return false;
            if (isRegionalParty(pt)) {
              const rShare = Number(game.regionPolls?.[pt.regionalBase.regId]?.[pt.id]) || 0;
              return rShare < 15.0;
            }
            if (pt.poll >= 1.35) return false;
            const sc = getPartyIdeoScore(pt);
            if (sc < 0.65 && extLeftCnt <= 1) return false;
            if (sc >= 3.45 && extRightCnt <= 1) return false;
            return true;
          });
          if (tinyPool.length >= 1) {
            const tiny = tinyPool.sort((a, b) => a.poll - b.poll)[0];
            const neighbor = game.parties
              .filter(pt => pt.id !== tiny.id)
              .sort((a, b) => Math.abs(getPartyIdeoScore(a) - getPartyIdeoScore(tiny)) - Math.abs(getPartyIdeoScore(b) - getPartyIdeoScore(tiny)))[0];
            if (neighbor && Math.abs(getPartyIdeoScore(neighbor) - getPartyIdeoScore(tiny)) <= 1.0) {
              dissolveParty(tiny, `Patto federativo e confluenza politica in ${neighbor.name}`, neighbor);
            }
          }
        }
        if (game.parties.length < 22) {
          spawnNewAiMovement();
        }
      }

      // PUNTO 9 (1.7.1) & PUNTO 19 (1.9): Eseguito giornalmente con probabilità calibrate
      if (Math.random() > 0.18) return;
      const aiList = game.parties.filter(p => p.id !== game.playerPartyId);
      const actor = aiList[Math.floor(Math.random() * aiList.length)];
      if (!actor) return;

      // 1. Evoluzione realistica delle coalizioni (1.9.5): uscite simmetriche per attrito, divergenza, cannibalizzazione e ambizione del leader
      if (actor.coalId !== 'none' && !game.campaignActive) {
        const cLead = getCoalLeaderParty(actor.coalId);
        const canBreakCoal = (!game.isTechnicalGov) && (game.turn - (game.lastCoalitionExitTurn || -180)) >= 120;
        if (cLead && cLead.id === actor.id && canBreakCoal && (Number(actor.poll) || 0) >= 11.0) {
          const partners = game.parties.filter(pt => pt.coalId === actor.coalId && pt.id !== actor.id);
          if (partners.length > 0) {
            const avgComp = partners.reduce((s, pt) => s + computeCompat(actor, pt).score, 0) / partners.length;
            if (avgComp < 50 && Math.random() < 0.25) {
              executePartyCoalitionExit(actor, `Rottura del tavolo di coalizione da parte del capofila ${actor.short}`);
              return;
            }
          }
        } else if (cLead && cLead.id !== actor.id) {
          const comp = computeCompat(actor, cLead);
          const curRel = getPairRel(actor.id, cLead.id);
          const ideoDist = Math.abs(getPartyIdeoScore(actor) - getPartyIdeoScore(cLead));
          const isCannibalized = actor.poll >= 1.0 && actor.poll < (actor.initialPoll || actor.poll) * 0.82 && cLead.poll > actor.poll * 1.6;
          const ambitionClash = actor.poll >= 6.0 && actor.poll >= cLead.poll * 0.72;
          const lowGovSat = actor.inGov && !game.isTechnicalGov && (game.allySatisfaction[actor.id] || 75) < 62;
          const defeats = game.coalitions?.[actor.coalId]?.consecutiveDefeats || 0;
          const eqRel = Math.max(24, Math.min(84, Math.round(22 + (comp.progScore || 60) * 0.58 - (isCannibalized ? 16 : 0) - (lowGovSat ? 14 : 0) - (ambitionClash ? 14 : 0) - (defeats * 7))));

          if (curRel > eqRel + 3 && Math.random() < 0.36) adjPairRel(actor.id, cLead.id, -2);
          else if (isCannibalized && Math.random() < 0.30) adjPairRel(actor.id, cLead.id, -2);
          else if (ambitionClash && Math.random() < 0.28) adjPairRel(actor.id, cLead.id, -2);
          else if (lowGovSat && Math.random() < 0.32) adjPairRel(actor.id, cLead.id, -2);
          else if (Math.random() < 0.14) adjPairRel(actor.id, cLead.id, -2);
          else if (curRel < eqRel - 5 && !comp.vetoed && Math.random() < 0.22) adjPairRel(actor.id, cLead.id, 1);

          const wantsAutonomousRun = (isCannibalized && getPairRel(actor.id, cLead.id) <= 58 && Math.random() < 0.20)
            || (ambitionClash && getPairRel(actor.id, cLead.id) <= 58 && Math.random() < 0.22);
          if (canBreakCoal && (ideoDist > 1.10 || comp.score < 54 || getPairRel(actor.id, cLead.id) < 48 || (actor.inGov && !game.isTechnicalGov && (game.allySatisfaction[actor.id] || 75) < 46) || wantsAutonomousRun)) {
            const reason = ideoDist > 1.10
              ? 'Divergenza ideologica insanabile'
              : (ambitionClash ? `Ambizione di leadership di ${actor.leader}` : 'Logoramento e strappo nell\'alleanza');
            executePartyCoalitionExit(actor, reason);
            return;
          }
        }
      } else if (!isClosedRegionalParty(actor) && !game.isTechnicalGov && !game.campaignActive && game.turn >= (game.coalitionCooldowns?.[actor.id] || 0)) {
        const targetCoalIds = Array.from(new Set(game.parties.map(p=>p.coalId))).filter(c => c !== 'none');
        for (const cid of targetCoalIds) {
          const cLead = getCoalLeaderParty(cid);
          const coalPollSum = game.parties.filter(pt => pt.coalId === cid).reduce((s, pt) => s + (Number(pt.poll) || 0), 0);
          if (coalPollSum >= 44.0) continue;
          if (cLead) {
            const actorIdeo = getPartyIdeoScore(actor);
            const leadIdeo = getPartyIdeoScore(cLead);
            const ideoDist = Math.abs(actorIdeo - leadIdeo);
            if (ideoDist > 0.85) continue;
            // Direttiva 1.3 (1.9.7): gli estremi non entrano in coalizioni moderate e viceversa
            if (isExtremeParty(actor) && ((leadIdeo > 0.95 && leadIdeo < 3.05) || ideoDist > 0.60)) continue;
            if (isExtremeParty(cLead) && actorIdeo > 0.95 && actorIdeo < 3.05) continue;
          }
          if (isPlayerCoalitionMajoritySecretary(cid)) {
            const vetoUntil = game.coalitionVetoCooldowns?.[actor.id] || 0;
            if (vetoUntil > game.turn) continue;
            if (document.getElementById('modalBg')?.classList.contains('open')) continue;
          }
          const vote = checkCoalitionAdmissionVote(cid, actor);
          if (vote.approved && Math.random() < 0.22) {
            if (isPlayerCoalitionMajoritySecretary(cid)) {
              openCoalitionAdmissionRequestModal(actor, cid);
              break;
            } else {
              actor.coalId = cid;
              addFeed(`🤝 <strong>Riconfigurazione alleanze:</strong> Con il voto favorevole dei membri (${vote.pct}%), <strong>${actor.name}</strong> entra in <strong>${getCoalName(cid)}</strong>!`, 'ai');
              checkCoalitionRenameOrLeadershipShift(cid);
              break;
            }
          }
        }
      }

      // 1b. Dinamica organica di Coesione Interna e Correnti nei partiti IA (1.9.7: basata su prevMonthPoll)
      if (actor.poll >= 2.8) {
        const losingPolls = actor.poll < ((actor.prevMonthPoll ?? actor.poll) - 0.5);
        const govStrain = actor.inGov && (game.spread > 165 || game.budget.deficit > 3.3 || (game.allySatisfaction[actor.id] || 75) < 60);
        if ((losingPolls || govStrain) && Math.random() < 0.42) {
          actor.cohesion = Math.max(24, (actor.cohesion || 78) - 4);
          actor.leaderTrust = Math.max(30, (actor.leaderTrust || 78) - 3);
        } else if (!actor.personalParty && Math.random() < 0.30) {
          actor.cohesion = Math.max(26, (actor.cohesion || 78) - 3);
        } else if (actor.personalParty && actor.poll >= 4.0 && Math.random() < 0.16) {
          actor.cohesion = Math.max(28, (actor.cohesion || 80) - 2);
        } else if ((actor.cohesion || 78) < 68 && Math.random() < 0.14) {
          actor.cohesion = Math.min(88, (actor.cohesion || 65) + 2);
        }
      }

      // 2. Congressi Straordinari dei partiti IA in crisi di leadership e coesione (1.9.7: età minima + esperienza)
      const isFounderProtected = Boolean(actor.personalParty && actor.founderLeader && normPolName(actor.leader) === normPolName(actor.founderLeader));
      const inLeadershipCrisis = isFounderProtected
        ? ((actor.leaderTrust || 78) < 38 && (actor.cohesion || 75) < 42)
        : ((actor.leaderTrust || 75) < 52 && (actor.cohesion || 75) < 50);
      if (inLeadershipCrisis && Math.random() < 0.14) {
        const challenger = selectBestPartyLeaderCandidate(actor.id, {
          excludeNames: [actor.leader],
          role: 'secretary'
        });
        if (challenger && getPoliticianReputation(challenger) >= Math.max(52, (actor.leaderTrust || 60) - 10)) {
          const oldSec = actor.leader;
          actor.leader = challenger.name;
          actor.leaderAge = getPoliticianAge(challenger);
          actor.wingLeader = oldSec;
          actor.wingAge = getPoliticianAge(oldSec);
          actor.leaderTrust = Math.min(92, Math.max(72, getPoliticianReputation(challenger) + 12));
          actor.cohesion = Math.min(90, (actor.cohesion || 50) + 22);
          actor.nextCongYear = game.date.getFullYear() + 3;
          syncPartyNameWithLeader(actor, challenger.name);
          const prodTag = getPoliticianAge(challenger) < 35 ? ' (giovane prodigio)' : '';
          recordPoliticianHistory(challenger.name, `Eletto Segretario Nazionale al Congresso Straordinario di ${actor.short} (succede a ${oldSec})${prodTag}`, `Segretario Nazionale ${actor.short}`);
          recordPoliticianHistory(oldSec, `Lascia la Segreteria Nazionale di ${actor.short} al Congresso`, `Ex Segretario / Capocorrente ${actor.short}`);

          if (challenger.compass) {
            const targetScore = challenger.compass.ideoScore ?? getPartyIdeoScore(actor);
            DOSSIERS.forEach(d => {
              if (Math.random() < 0.25) {
                const cur = actor.stances[d.key] ?? 2;
                actor.stances[d.key] = targetScore > 2.2 ? Math.min(4, cur + 1) : (targetScore < 1.8 ? Math.max(0, cur - 1) : cur);
              }
            });
            actor.area = getIdeoLabel(getPartyIdeoScore(actor)).replace(/^[^\s]+\s/, '');
          }

          addFeed(`🏛️ <strong>Congresso ${actor.short.toUpperCase()}:</strong> Cambio alla segreteria! <strong>${challenger.name}</strong> (${actor.leaderAge}a) vince la mozione congressuale contro ${oldSec} e diventa Segretario Nazionale di <strong>${actor.name}</strong>!`, 'ai');
          setTicker(`CONGRESSO ${actor.short}: ${challenger.name} eletto nuovo Segretario!`);
          registerExSecretaryCabinetPressure(actor, oldSec, challenger.name, { winnerShare: 62, loserShare: 38, source: 'ai_extraordinary_congress' });
          evaluateCongressCoalitionShift(actor, challenger);
          return;
        }
      }

      const r = Math.random();
      const canSplitNow = actor.poll >= 6.0
        && !isRegionalParty(actor)
        && actor.wingLeader
        && (actor.cohesion || 75) <= 46
        && (game.turn - (actor.lastSplitTurn || -1200)) >= 840
        && (game.turn - (game.lastGlobalSplitTurn || -500)) >= 360
        && game.parties.length < 23;

      if (canSplitNow && r < 0.35) {
        // PUNTO 19 (1.9): Scissioni realistiche delle correnti minoritarie quando la coesione interna si deteriora
        executePartySplit(actor, false);
      } else if (r < 0.42) {
        const hotKey = Object.keys(game.issueSalience).sort((a,b) => game.issueSalience[b] - game.issueSalience[a])[0];
        const baseVal = actor.baseStances?.[hotKey] ?? 2;
        const cur = actor.stances[hotKey] ?? 2;
        const nextVal = cur === baseVal ? (Math.random() > 0.5 ? Math.min(4, cur+1) : Math.max(0, cur-1)) : baseVal;
        actor.stances[hotKey] = nextVal;
      }

      // PUNTI 5, 7, 8, 9, 10 (1.8.1): Transfughismo universale e realistico
      if (game.turn % 35 === 0 && Math.random() < 0.45 && !document.getElementById('modalBg')?.classList.contains('open') && !game.isRetired) {
        triggerAiPoliticianDefection();
      }

      recalcDynamicVetoes();
      recalcPolls(true);
    }

export function executePartySplit(parentParty, isPlayerSplitting, customStances = null, customName = null, customShort = null, customLogoCfg = null) {
      const wasPM = (isPlayerSplitting && game.currentPM === game.leader.name);
      const splitId = 'split_' + parentParty.id + '_' + game.turn;
      const splitShare = 0.24;
      const movedSeats = parentParty.seats > 0
        ? Math.min(parentParty.seats, Math.max(1, Math.round(parentParty.seats * splitShare)))
        : 0;
      parentParty.seats = Math.max(0, parentParty.seats - movedSeats);
      parentParty.cohesion = 82;
      parentParty.lastSplitTurn = game.turn;
      game.lastGlobalSplitTurn = game.turn;

      const usedColors = new Set(game.parties.map(p => p.color));
      const uniqueColor = DISTINCT_PALETTE.find(c => !usedColors.has(c)) || DISTINCT_PALETTE[game.paletteIdx++ % DISTINCT_PALETTE.length];
      const uniqueEmblem = (game.parties.length % 6) + 1;

      const newStances = customStances ? { ...customStances } : { ...parentParty.stances };
      if (!customStances) {
        const parentIdeo = getPartyIdeoScore(parentParty);
        const wingPol = parentParty.wingLeader
          ? POLITICIANS.find(x => normPolName(x.name) === normPolName(parentParty.wingLeader) && isPoliticianActive(x, { excludePlayer: true }) && getEffectivePoliticianPartyId(x) === parentParty.id)
          : null;
        let shiftDir = 0;
        if (wingPol?.compass?.ideoScore !== undefined && Math.abs(wingPol.compass.ideoScore - parentIdeo) >= 0.22) {
          shiftDir = wingPol.compass.ideoScore < parentIdeo ? -1 : 1;
        } else {
          const wa = String(parentParty.wingArea || '');
          if (/(?:Sinistra|Progress)/i.test(wa) && parentIdeo >= 1.2) shiftDir = -1;
          else if (/(?:Destra|Conserv)/i.test(wa) && parentIdeo <= 2.8) shiftDir = 1;
          else if (/(?:Centro|Riform|Moderat)/i.test(wa)) {
            shiftDir = parentIdeo > 2.05 ? -1 : (parentIdeo < 1.95 ? 1 : (Math.random() < 0.5 ? -1 : 1));
          } else if (parentIdeo >= 2.7) {
            shiftDir = Math.random() < 0.65 ? -1 : 1;
          } else if (parentIdeo <= 1.3) {
            shiftDir = Math.random() < 0.65 ? 1 : -1;
          } else {
            shiftDir = Math.random() < 0.5 ? -1 : 1;
          }
        }
        // Spostamento mirato: 4 dossier se la scissione va verso gli estremi (Direttiva 1.2), 2 dossier altrimenti
        const hotKey = Object.keys(game.issueSalience || {}).sort((a, b) => (game.issueSalience[b] || 0) - (game.issueSalience[a] || 0))[0] || 'tax';
        const secondKey = (hotKey === 'rights') ? 'eu' : 'rights';
        const isExtremeWingSplit = (parentIdeo <= 1.15 && shiftDir === -1) || (parentIdeo >= 2.85 && shiftDir === 1);
        const shiftKeys = isExtremeWingSplit
          ? (shiftDir === -1 ? [hotKey, 'work', 'tax', 'foreign'] : [hotKey, 'imm', 'eu', 'inst'])
          : [hotKey, secondKey];
        [...new Set(shiftKeys)].forEach(k => {
          newStances[k] = Math.max(0, Math.min(4, (newStances[k] ?? 2) + shiftDir));
        });
      }

      // Selezione procedurale autentica basata sullo score del NUOVO partito scisso (1.9.4 + 1.9.7: 7 fasce)
      let fam = 'centro';
      if (parentParty.id === 'm5s') fam = 'm5s';
      else if (['svp','scn','liga'].includes(parentParty.id)) fam = 'autonomisti';
      else {
        const newScore = getPartyIdeoScore({ stances: newStances });
        if (newScore < 0.65) fam = 'estrema_sinistra';
        else if (newScore < 1.25) fam = 'sinistra';
        else if (newScore < 1.75) fam = 'centrosinistra';
        else if (newScore <= 2.35) fam = 'centro';
        else if (newScore <= 2.85) fam = 'centrodestra';
        else if (newScore < 3.45) fam = 'destra';
        else fam = 'estrema_destra';
      }
      const generatedSplit = generateRealisticPartyIdentity(fam, game.parties);
      const splitChosenName = customName || generatedSplit.name;
      const splitChosenShort = customShort || generatedSplit.short;
      const splitChosenColor = (customLogoCfg && customLogoCfg.bgColor) || generatedSplit.color || uniqueColor;
      const splitWingName = generatedSplit.wing || "Area Riformista";

      const newParty = {
        id:splitId,
        name:splitChosenName,
        short:splitChosenShort,
        leader:'',
        leaderAge:46,
        leaderTrust:88,
        personalParty:true,
        founderLeader:'',
        nextCongYear:game.date.getFullYear() + 3,
        area:getIdeoLabel(getPartyIdeoScore({stances:newStances})).replace(/^[^\s]+\s/, ''),
        coalId:'none',
        color:splitChosenColor,
        customLogoCfg: customLogoCfg || null,
        emblemType:uniqueEmblem,
        poll:+(parentParty.poll * splitShare).toFixed(1),
        seats:movedSeats,
        inGov:false,
        credibility:76,
        cohesion:90,
        orgStrength:56,
        wingLeader:'',
        wingAge:42,
        wingName:splitWingName,
        wingArea:parentParty.area,
        factions:[],
        splitName:splitChosenName,
        splitShort:splitChosenShort,
        bio:`Partito nato dalla scissione da ${parentParty.name}.`,
        vetoes:[parentParty.id],
        stances:newStances,
        baseStances:{ ...newStances },
        baseIdeo:getPartyIdeoScore({stances:newStances}),
        flagshipIssues: getDefaultFlagshipIssuesForParty(getIdeoLabel(getPartyIdeoScore({stances:newStances})).replace(/^[^\s]+\s/, '')),
        initialPoll: +(parentParty.poll * splitShare).toFixed(1),
        prevMonthPoll: +(parentParty.poll * splitShare).toFixed(1),
        subThresholdWeeks: 0,
        consecutiveZeroSeatElections: 0,
        newlyFoundedGraceWeeks: 52,
        lowPollWeeks:0
      };

      if (!parentParty.vetoes) parentParty.vetoes = [];
      parentParty.vetoes.push(newParty.id);

      game.parties.push(newParty);

      let leaderPolObj = null;
      if (isPlayerSplitting) {
        leaderPolObj = ensurePlayerInPoliticians();
      } else if (parentParty.wingLeader) {
        leaderPolObj = POLITICIANS.find(x =>
          normPolName(x.name) === normPolName(parentParty.wingLeader) &&
          isPoliticianActive(x, { excludePlayer: true }) &&
          getEffectivePoliticianPartyId(x) === parentParty.id &&
          getPoliticianAge(x) >= 35
        );
      }
      if (!leaderPolObj) {
        leaderPolObj = selectBestPartyLeaderCandidate(parentParty.id, { excludeNames: [parentParty.leader], role: 'secretary' })
          || generateNewPolitician(splitId, { pushToRoster: true, minAge: 38, maxAge: 58 });
      }
      const newLeaderName = isPlayerSplitting ? game.leader.name : leaderPolObj.name;
      const newLeaderAge = isPlayerSplitting ? game.leader.age : getPoliticianAge(leaderPolObj);
      if (!game.politicianPartyMap) game.politicianPartyMap = {};
      leaderPolObj.partyId = splitId;
      game.politicianPartyMap[leaderPolObj.id] = splitId;

      const risingWing = generateNewPolitician(splitId, { pushToRoster: true, minAge: 35, maxAge: 56 });
      newParty.leader = newLeaderName;
      newParty.leaderAge = newLeaderAge;
      newParty.founderLeader = newLeaderName;
      newParty.wingLeader = risingWing.name;
      newParty.wingAge = getPoliticianAge(risingWing);
      newParty.bio = `Partito nato dalla scissione da ${parentParty.name} guidata da ${newLeaderName}.`;
      newParty.factions = [
        { name:`Area Fondatrice (${newLeaderName})`, leader:newLeaderName, share:70, desc:"Nucleo guida della scissione." },
        { name:"Circoli Territoriali", leader:risingWing.name, share:30, desc:"Rete locale del nuovo partito." }
      ];
      game.blocSympathy[newParty.id] = {};
      BLOCS.forEach(b => {
        game.blocSympathy[newParty.id][b.id] = (game.blocSympathy[parentParty.id][b.id] || 15) * splitShare;
        game.blocSympathy[parentParty.id][b.id] *= (1 - splitShare);
      });
      FALLBACK_REGIONS.forEach(r => { game.regOrg[r.id][newParty.id] = Math.round((game.regOrg[r.id][parentParty.id] || 50) * 0.75); });
      initRealisticPairRelationsForNewParty(newParty);

      setBetrayal(parentParty.id, newParty.id, 1825, `Scissione traumatica di ${newParty.short} da ${parentParty.short}`);

      const newWingForParent = selectBestPartyLeaderCandidate(parentParty.id, {
        excludeNames: [parentParty.leader, newLeaderName],
        role: 'wing',
        fallbackGenerator: (pid, o) => generateNewPolitician(pid, o)
      }) || generateNewPolitician(parentParty.id, { pushToRoster: true, minAge: 35, maxAge: 56 });
      if (isPlayerSplitting) {
        detachPlayerFromParty(parentParty, (pid, o) => generateNewPolitician(pid, o));
        game.playerPartyId = newParty.id;
        game.partyRole = 'secretary';
        game.selectedDossierPartyId = newParty.id;
        ensurePlayerInPoliticians();
        syncPlayerFlagshipIssues(newParty);
      } else {
        parentParty.wingLeader = newWingForParent.name;
        parentParty.wingAge = getPoliticianAge(newWingForParent);
      }

      // PUNTO 16 (1.7) & PUNTO 9 (1.9.1): Trasferimento effettivo dei politici senza duplicare il segretario
      if (!game.politicianPartyMap) game.politicianPartyMap = {};
      if (leaderPolObj) {
        leaderPolObj.partyId = newParty.id;
        game.politicianPartyMap[leaderPolObj.id] = newParty.id;
        recordPoliticianPartyChange(leaderPolObj, newParty.id, `Fondazione ${newParty.short}`);
      }
      recordPoliticianHistory(newLeaderName, `Guida la scissione da ${parentParty.short} e fonda ${newParty.name} (${newParty.short})`, `Segretario Fondatore ${newParty.short}`);
      recordPoliticianHistory(risingWing.name, `Cofondatore e Capocorrente di ${newParty.name} (${newParty.short})`, `Capocorrente ${newParty.short}`);

      // Trasferisce esponenti vivi e attivi dal partito madre al nuovo partito scissionista (escludendo segretario madre, nuovo segretario e giocatore)
      const defectingPols = POLITICIANS.filter(x => {
        const curPid = getEffectivePoliticianPartyId(x);
        return curPid === parentParty.id && isPoliticianActive(x, { excludePlayer: true }) && normPolName(x.name) !== normPolName(parentParty.leader) && normPolName(x.name) !== normPolName(newLeaderName);
      }).slice(0, 4);
      defectingPols.forEach(dp => {
        dp.partyId = newParty.id;
        game.politicianPartyMap[dp.id] = newParty.id;
          recordPoliticianPartyChange(dp, newParty.id, `Scissione da ${parentParty.short} in ${newParty.short}`);
        recordPoliticianHistory(dp.name, `Lascia ${parentParty.short} e aderisce alla scissione di ${newParty.name} (${newParty.short})`, `Dirigente Nazionale ${newParty.short}`);
      });

      // GARANZIA 20 REGIONI (1.9.5): copre tutte le 20 regioni sia sul partito madre sia sul nuovo partito scissionista (22 totali)
      parentParty.orgStrength = Math.max(22, (parentParty.orgStrength || 60) - 7);
      ensurePartyRegionalCoverage(parentParty.id);
      refreshAllCoalitionNames({ structural: true, silent: false });
      populateNewPartyPoliticians(newParty.id, 22);
      invalidatePoliticianCache();
      if (isPlayerSplitting) {
        assignDefaultRegionalCandidatesForPlayer(true);
      }

      // PUNTO 28 (1.8): Sincronizza i governatori se il leader scissionista era un governatore
      if (game.governors) {
        for (const [rId, gObj] of Object.entries(game.governors)) {
          if (gObj && (gObj.name === newLeaderName || gObj.polId === leaderPolObj?.id)) {
            gObj.partyId = newParty.id;
            gObj.coalId = 'none';
          }
        }
      }
      enforceSingleOfficeRule();

      // Direttiva C.2 (1.9.8): Lo stato istituzionale post-scissione segue i fatti (ministri al seguito e quorum)
      let splitCrisisTriggered = false;
      if (parentParty.inGov && !game.isDictatorship) {
        const carriedMins = getPartyCabinetMinisters(newParty.id);
        if (isPlayerSplitting) {
          if (carriedMins.length > 0) {
            newParty.inGov = true;
            if (!game.allySatisfaction) game.allySatisfaction = {};
            game.allySatisfaction[newParty.id] = 55;
            game.govStability = Math.max(18, game.govStability - 12);
            const minNames = carriedMins.map(x => `${x.ministerPol.name} (${x.ministryId.toUpperCase()})`).join(', ');
            addFeed(`⚖️ <strong>Delegazione al governo post-scissione:</strong> <strong>${newParty.short}</strong> eredita ${carriedMins.length} ministr${carriedMins.length === 1? 'o': 'i'} in carica (${minNames}) e può decidere se restare nella maggioranza o ritirare la delegazione aprendo la crisi!`, 'ai');
          } else {
            newParty.inGov = false;
            const remSeatsNow = game.parties.filter(pt => pt.inGov && pt.seats > 0).reduce((s, pt) => s + pt.seats, 0);
            if (!wasPM && remSeatsNow < 201) {
              splitCrisisTriggered = true;
              const outPM = game.currentPM;
              const wasTechSplit = !!game.isTechnicalGov;
              game.govStability = 0;
              recordOutgoingPremierForCabinetBan(outPM, `Perdita della maggioranza dopo la scissione di ${newParty.short} da ${parentParty.short}`);
              addFeed(`💥 <strong>Scissione decisiva alle Camere:</strong> Con l'uscita di <strong>${newParty.short}</strong> (${movedSeats} seggi) la maggioranza scende a ${remSeatsNow}/400 seggi: cade il Governo <strong>${outPM}</strong>!`, 'cr');
              openQuirinaleCrisisConsultationsModal(outPM, wasTechSplit, { coalitionBroken: true, brokenByPartyId: newParty.id });
            }
          }
        } else {
          // Scissione IA da partito di governo: eventuali ministri defezionati lasciano il dicastero e vengono rimpiazzati dal partito madre o dalla maggioranza
          carriedMins.forEach(({ ministryId }) => {
            const sub = POLITICIANS.find(x =>
              isPoliticianActive(x, { excludePlayer: true }) &&
              getEffectivePoliticianPartyId(x) === parentParty.id &&
              !getPersonCurrentOffice(x) &&
              !isExcludedAsRecentExPremierFromCabinet(x, x.name, null)
            );
            if (sub) game.cabinet[ministryId] = sub;
          });
          newParty.inGov = false;
          syncCabinetWithSupportingParties({
            reason: `Scissione di ${newParty.short} da ${parentParty.short}`,
            fallbackGenerator: () => generateNewPolitician('tech', { pushToRoster: true, minAge: 48, maxAge: 68 })
          });
        }
      }

      recalcPolls(true);
      {
        const s2d = computeStancesCompass2D(newParty.stances);
        [leaderPolObj, ...defectingPols].filter(Boolean).forEach(sp => {
          const c = getPoliticianCurrentCompass(sp);
          shiftPoliticianCompass(sp, (s2d.economic - c.economic) * 0.24, (s2d.social - c.social) * 0.24, `Scissione e fondazione ${newParty.short}`, { maxStep: 0.22, anchorPlasticity: 0.40 });
        });
      }
      addFeed(`🚨 <strong>Scissione traumatica alle Camere!</strong> <strong>${newParty.leader}</strong> rompe con ${parentParty.name} e fonda <strong>${newParty.name} (${newParty.short})</strong> portando via ${movedSeats} deputati!`, 'cr');
      setTicker(`SCISSIONE: Nasce "${newParty.name}" (${newParty.short}) di ${newParty.leader} con ${movedSeats} deputati!`);

      if (wasPM && !splitCrisisTriggered) {
        checkAndTriggerPremierDefectionCrisis(parentParty, `scissione e fondazione di ${newParty.name}`);
      }
      return newParty;
    }

export function weeklyMacroStep() {
      const mins = Object.values(game.cabinet);
      const avgComp = mins.reduce((s,m)=>s+(m?.comp||78),0) / (mins.length||1);
      const b = game.budget;

      // Rientro fisiologico graduale degli scostamenti una-tantum (decreti d'urgenza / eventi) nell'arco dell'anno finanziario
      if (game.fiscalAdjustment && Math.abs(game.fiscalAdjustment) > 0.01) {
        game.fiscalAdjustment = +(game.fiscalAdjustment * 0.992).toFixed(3);
      } else {
        game.fiscalAdjustment = 0;
      }

      // 1. Formula strutturale unificata del Deficit Pubblico (identica tra UI, Legge di Bilancio e Simulazione)
      b.deficit = computeStructuralDeficit(b, game.defenseSpendGDP, game.fiscalAdjustment);

      // 2. Evoluzione realistica mean-reverting del PIL italiano (equilibrio strutturale intorno a +0.7%/+1.1%, elastico a investimenti, tasse, istruzione, spread e UE)
      const fedBonus = game.stateForm === 'federale' ? 0.20 : 0;
      const russiaGasBonus = game.foreignRels.russia >= 60 ? 0.08 : 0;
      const euGrowthPen = !game.inEU ? -0.55 : 0;
      const prioGdpBonus = game.govPriority === 'crescita' ? 0.12 : 0;
      const rawTargetGdp = 0.72
        + (b.investSpend - 3.4) * 0.32
        + (b.eduSpend - 4.1) * 0.14
        - (b.taxPressure - 42.2) * 0.15
        + (avgComp - 79) * 0.025
        - Math.max(0, game.spread - 155) * 0.0045
        + fedBonus + russiaGasBonus + euGrowthPen + prioGdpBonus;
      const targetGdp = Math.max(-2.5, Math.min(2.8, rawTargetGdp));
      const gdpStep = (targetGdp - game.gdp) * 0.028 + (Math.random() - 0.5) * 0.018;
      game.gdp = Math.max(-2.8, Math.min(3.2, +(game.gdp + gdpStep).toFixed(2)));

      // 3. Dinamica Debito/PIL coerente con l'identità macroeconomica Eurostat/Bankitalia: Δ(D/Y) annuo = Deficit - (g_nom / (1 + g_nom)) * (D/Y) con inflazione BCE ~2.0%
      if (game.turn % 7 === 0) {
        const nomGrowth = (game.gdp + 2.0) / 100;
        const annualDebtDelta = b.deficit - (nomGrowth / Math.max(0.5, 1 + nomGrowth)) * b.debtToGDP;
        b.debtToGDP = Math.max(55, Math.min(240, +(b.debtToGDP + annualDebtDelta * (7 / 365)).toFixed(2)));
      }

      // 4. Evoluzione realistica mean-reverting dello Spread BTP-Bund (equilibrio ~115-135 pt con conti in ordine; sale oltre 200 pt con deficit alto o crisi)
      const techShield = game.isTechnicalGov ? -22 : 0;
      const prioSpreadBonus = game.govPriority === 'stabilità' ? -8 : 0;
      const euPenalty = !game.inEU ? 140 : (game.foreignRels.eu_com < 40 ? 36 : Math.max(-8, (72 - (game.foreignRels.eu_com || 72)) * 0.35));
      const debtPrem = Math.max(-15, (b.debtToGDP - 136) * 1.25);
      const defPrem = (b.deficit - 2.9) * 24;
      const stabPrem = Math.max(-8, (72 - game.govStability) * 0.80);
      const compDisc = (avgComp - 80) * 1.25;
      const targetSpread = Math.max(68, Math.min(490, 124 + defPrem + debtPrem + stabPrem - compDisc + euPenalty + techShield + prioSpreadBonus));
      const spreadStep = (targetSpread - game.spread) * 0.065 + (Math.random() - 0.5) * 1.6;
      game.spread = Math.max(65, Math.min(520, Math.round(game.spread + spreadStep)));

      // Aggiornamento giornaliero dinamico del gradimento dei Governatori Regionali (Gruppo 7 — 1.13)
      if (game.governors) {
        const curYearGov = game.date.getFullYear();
        const refreshMonthlyTrend = (game.turn % 30 === 0);
        for (const [regId, gov] of Object.entries(game.governors)) {
          if (!gov) continue;
          const baseApp = Number.isFinite(Number(gov.approval)) ? Number(gov.approval) : 55;
          if (!Number.isFinite(Number(gov.initialApproval))) gov.initialApproval = Math.round(baseApp);
          if (!Number.isFinite(Number(gov._approvalExact))) gov._approvalExact = baseApp;
          if (!Number.isFinite(Number(gov._approvalTrend))) gov._approvalTrend = +((Math.random() - 0.5) * 4.0).toFixed(2);
          if (refreshMonthlyTrend) {
            gov._approvalTrend = Math.max(-11, Math.min(11, gov._approvalTrend * 0.65 + (Math.random() - 0.5) * 11));
          }
          const rPolls = game.regionPolls?.[regId] || {};
          let campPoll = 22;
          let alignedWithNatGov = false;
          if (isIndependentGovernor(gov)) {
            const areaKey = gov.indArea || classifyIndependentCompassArea(getPoliticianById(gov.polId) || gov.name, null);
            let areaSum = 0;
            for (const pt of (game.parties || [])) {
              if (!pt || pt.id === 'ind') continue;
              const sc = getPartyIdeoScore(pt);
              if (areaKey === 'left' && sc < 1.75) areaSum += Number(rPolls[pt.id] || 0);
              else if (areaKey === 'right' && sc > 2.25) areaSum += Number(rPolls[pt.id] || 0);
              else if (areaKey === 'center' && sc >= 1.65 && sc <= 2.35) areaSum += Number(rPolls[pt.id] || 0);
            }
            const supSum = Array.isArray(gov.supportedByShorts)
              ? gov.supportedByShorts.reduce((s, sh) => {
                  const sp = (game.parties || []).find(pt => pt && pt.short === sh);
                  return s + (sp ? Number(rPolls[sp.id] || 0) : 0);
                }, 0)
              : 0;
            campPoll = Math.min(62, areaSum * 0.45 + supSum * 0.35);
          } else {
            const gParty = (game.parties || []).find(pt => pt && pt.id === gov.partyId);
            if (gParty) {
              alignedWithNatGov = Boolean(gParty.inGov && !game.isTechnicalGov);
              const ownPoll = Number(rPolls[gParty.id] || gParty.poll || 15);
              if (gParty.coalId && gParty.coalId !== 'none') {
                const coalSum = (game.parties || [])
                  .filter(pt => pt && pt.coalId === gParty.coalId)
                  .reduce((s, pt) => s + Number(rPolls[pt.id] || 0), 0);
                campPoll = Math.max(ownPoll, coalSum * 0.55);
              } else {
                campPoll = ownPoll;
              }
            }
          }
          const govPol = getPoliticianById(gov.polId) || getPoliticianById(gov.name);
          const govComp = Number(govPol?.comp ?? govPol?.competence ?? 78);
          const termWear = Math.min(7.5, Math.max(0, (curYearGov - (gov.termStartYear || 2024)) * 1.1 + ((gov.termsServed || 1) >= 2 ? 2.2 : 0)));
          const natDrag = alignedWithNatGov ? Math.max(0, 62 - (game.govStability || 60)) * 0.14 : -1.5;
          const rawTarget = 52
            + (campPoll - 22) * 0.36
            + (govComp - 78) * 0.28
            + ((b.healthSpend ?? 6.5) - 6.5) * 3.8
            + ((game.gdp ?? 0.9) - 0.9) * 3.0
            - Math.max(0, (game.spread ?? 120) - 150) * 0.045
            - natDrag
            - termWear
            + (gov._approvalTrend || 0);
          const targetApproval = Math.max(26, Math.min(80, rawTarget));
          const dailyStep = Math.max(-0.22, Math.min(0.22, (targetApproval - gov._approvalExact) * 0.014 + (Math.random() - 0.5) * 0.18));
          gov._approvalExact = Math.max(20, Math.min(88, gov._approvalExact + dailyStep));
          gov.approval = Math.round(gov._approvalExact);
        }
      }

      // Feedback macroeconomico realistico e usura simmetrica del governo (passo settimanale, 1.9.4)
      if (game.turn % 7 === 0) {
        const techDays = game.isTechnicalGov ? (game.turn - (game.techGovStartTurn || 0)) : 0;
        const inTechHoneymoon = game.isTechnicalGov && techDays < 240;

        // 1. Aggiorna contatore giorni consecutivi al governo, premio buon governo e usura asimmetrica (1.9.7 / 1.9.9.4)
        let maxGovYears = 0;
        const goodGovernance = (game.spread <= 132 && game.gdp >= 0.82 && b.deficit <= 3.3);
        if (!game.isDictatorship && !game.isTechnicalGov) {
          const govPartiesNow = game.parties.filter(p => p.inGov);
          const govPollSum = govPartiesNow.reduce((s, p) => s + (Number(p.poll) || 0), 0);
          const leadGovNow = [...govPartiesNow].sort((a, b) => (b.seats || b.poll || 0) - (a.seats || a.poll || 0))[0];
          let totalWearLost = 0;

          game.parties.forEach(p => {
            if (!p) return;
            if (p.inGov) {
              p.consecutiveGovDays = (p.consecutiveGovDays || 0) + 7;
              const yearsInGov = p.consecutiveGovDays / 365;
              if (yearsInGov > maxGovYears) maxGovYears = yearsInGov;
              if (goodGovernance) {
                if (leadGovNow && p.id === leadGovNow.id && p.poll < 29.0) {
                  applyPersistentPollDelta(game, p.id, 0.022);
                } else if (p.poll < 24.0) {
                  applyPersistentPollDelta(game, p.id, isRegionalParty(p) ? 0.004 : 0.010);
                }
              } else if (p.consecutiveGovDays > 420) {
                let wearDelta = -Math.min(0.10, (0.009 + 0.012 * Math.max(0, yearsInGov - 1.15)) * ((p.poll || 1) / (isRegionalParty(p) ? 10 : 20)));
                if (govPollSum > 56) {
                  wearDelta *= (1 + (govPollSum - 56) * 0.04);
                }
                applyPersistentPollDelta(game, p.id, wearDelta);
                if (isRegionalParty(p)) {
                  p.regionalStrength = Math.max(0, +((p.regionalStrength || 20) - 0.12).toFixed(2));
                }
                totalWearLost += Math.abs(wearDelta);
              }
              if (p.consecutiveGovDays > 730 && game.turn % 28 === 0 && leadGovNow && p.id !== leadGovNow.id) {
                game.allySatisfaction[p.id] = Math.max(22, (game.allySatisfaction[p.id] || 75) - 1);
              }
            } else {
              p.consecutiveGovDays = Math.max(0, (p.consecutiveGovDays || 0) - 14);
            }
          });

          if (totalWearLost > 0.005) {
            const oppContenders = game.parties.filter(p => p && !p.inGov && !isRegionalParty(p) && p.poll < 29.5).sort((a, b) => (b.poll || 0) - (a.poll || 0));
            const transfer = totalWearLost * 0.62;
            if (oppContenders[0]) applyPersistentPollDelta(game, oppContenders[0].id, transfer * (oppContenders[1] ? 0.65 : 1.0));
            if (oppContenders[1]) applyPersistentPollDelta(game, oppContenders[1].id, transfer * 0.35);
          }
        }

        if (game.spread > 215 || game.gdp < -0.6) {
          const severity = (game.spread > 275 || game.gdp < -1.3) ? 2 : 1;
          if (!game.isDictatorship) {
            const stabHit = inTechHoneymoon ? Math.max(1, severity) : (2 * severity + 1);
            game.govStability = Math.max(0, game.govStability - stabHit);
          }
          const govP = game.parties.filter(p => p.inGov);
          let totalCrisisLoss = 0;
          govP.forEach(p => {
            p.credibility = Math.max(35, p.credibility - severity);
            if (!game.isTechnicalGov || game.techGovMode === 'unity') {
              if (isRegionalParty(p)) {
                p.regionalStrength = Math.max(0, +((p.regionalStrength || 18) - 0.25 * severity).toFixed(2));
              } else if (p.poll > 1.0) {
                const propLoss = -Math.max(0.015, Math.min(0.11, p.poll * 0.0045)) * severity;
                applyPersistentPollDelta(game, p.id, propLoss);
                totalCrisisLoss += Math.abs(propLoss);
              }
            }
            if (!inTechHoneymoon) {
              game.allySatisfaction[p.id] = Math.max(18, (game.allySatisfaction[p.id] || 75) - 2 * severity);
            }
          });
          if (totalCrisisLoss > 0.005 && !game.isDictatorship) {
            const crisisTransfer = totalCrisisLoss * 0.70;
            const mainOpp = game.parties.filter(p => p && !p.inGov && !isRegionalParty(p) && !isExtremeParty(p) && p.poll < 29.5).sort((a, b) => (b.poll || 0) - (a.poll || 0))[0];
            const radOpp = game.parties.filter(p => p && !p.inGov && !isRegionalParty(p) && isExtremeParty(p) && p.poll < 14.0).sort((a, b) => (b.poll || 0) - (a.poll || 0))[0]
              || game.parties.filter(p => p && !p.inGov && !isRegionalParty(p) && p.id !== mainOpp?.id && p.poll < 29.5).sort((a, b) => (b.poll || 0) - (a.poll || 0))[0];
            if (mainOpp) applyPersistentPollDelta(game, mainOpp.id, crisisTransfer * (radOpp ? 0.55 : 1.0));
            if (radOpp) applyPersistentPollDelta(game, radOpp.id, crisisTransfer * 0.45);
          }
          recalcPolls(true);
          if (game.spread > 240 && game.turn % 14 === 0) {
            addFeed(`🚨 <strong>Fibrillazione economica:</strong> Spread a <strong>${game.spread} pt</strong>, Deficit al <strong>${b.deficit}%</strong> e PIL a <strong>${game.gdp}%</strong>: tensione sui BTP e attriti nella maggioranza!`, 'cr');
          }
        } else if (game.spread <= 105 && game.gdp >= 1.35) {
          if (game.govStability < 84) {
            game.govStability = Math.min(86, game.govStability + 1);
          }
          game.parties.filter(p => p.inGov).forEach(p => {
            p.credibility = Math.min(95, p.credibility + 1);
            const capPoll = Math.min(36, Math.max(14, (Number(p.initialPoll) || p.poll) * 1.35));
            if (!game.isTechnicalGov && !isRegionalParty(p) && p.poll < capPoll) {
              const propGain = Math.max(0.01, Math.min(0.05, p.poll * 0.0022));
              applyPersistentPollDelta(game, p.id, propGain);
            }
            game.allySatisfaction[p.id] = Math.min(96, (game.allySatisfaction[p.id] || 75) + 1);
          });
          recalcPolls(true);
        } else if (!game.isDictatorship && !game.isTechnicalGov && game.stateForm === 'cancellierato' && game.turn % 14 === 0 && game.govStability < 84) {
          // PUNTO 18 (1.9): Nel Cancellierato la Sfiducia Costruttiva consolida la stabilità esecutiva della coalizione
          game.govStability = Math.min(85, game.govStability + 1);
        } else if (!game.isDictatorship && !game.isTechnicalGov && game.turn % 21 === 0) {
          // Fisiologico logoramento del potere esecutivo: scende fino a 34 dopo 3+ anni di governo (consente vere crisi e alternanza)
          const stabFloor = maxGovYears >= 3 ? 34 : 52;
          if (game.govStability > stabFloor) {
            game.govStability = Math.max(stabFloor, game.govStability - (maxGovYears >= 4 ? 2 : 1));
          }
        }
        if (!game.isDictatorship && !game.isTechnicalGov) recalcPolls(true);

        // Ciclo vitale realistico dei Governi Tecnici / Unità Nazionale: dopo ~11-14 mesi i partiti iniziano a sfilarsi in vista delle urne
        if (game.isTechnicalGov && !game.isDictatorship && techDays > 330 && game.turn % 14 === 0) {
          const wear = techDays > 480 ? 3 : 2;
          game.govStability = Math.max(0, game.govStability - wear);
          if (techDays === 336 || techDays === 350) {
            addFeed(`⚖️ <strong>Fine della tregua dei partiti sul governo ${game.currentPM.toUpperCase()}:</strong> A quasi un anno dal giuramento al Quirinale, i leader parlamentari tornano a marcare le distanze identitarie in vista del voto.`, 'ai');
          }
        }
      }
    }

    /* GOVERNANCE ATTIVA DEI GOVERNI TECNICI E DI UNITÀ NAZIONALE (RISANAMENTO CONTI, PNRR E CREDIBILITÀ UE) */
export function weeklyTechnicalGovAction() {
      if (!game.isTechnicalGov || game.isDictatorship || game.campaignActive) return;
      const b = game.budget;
      const pmClean = cleanNameForTechMsg(game.currentPM);

      // 1. Priorità assoluta di un Esecutivo Tecnico / Unità Nazionale: rientro dal deficit eccessivo e raffreddamento dello Spread
      if (b.deficit > 3.0 || game.spread > 165) {
        if (game.fiscalAdjustment > 0.05) {
          game.fiscalAdjustment = +(Math.max(0, game.fiscalAdjustment - 0.15)).toFixed(2);
        }
        if (b.taxPressure < 43.2) {
          b.taxPressure = +(Math.min(44.2, b.taxPressure + 0.2)).toFixed(1);
        } else if (b.healthSpend > 6.8) {
          b.healthSpend = +(Math.max(6.6, b.healthSpend - 0.1)).toFixed(1);
        } else if (b.investSpend > 3.6) {
          b.investSpend = +(Math.max(3.4, b.investSpend - 0.1)).toFixed(1);
        } else {
          b.taxPressure = +(Math.min(44.8, b.taxPressure + 0.15)).toFixed(1);
        }
        b.deficit = computeStructuralDeficit(b, game.defenseSpendGDP, game.fiscalAdjustment);
        game.spread = Math.max(72, game.spread - 7);
        game.foreignRels.eu_com = Math.min(98, (game.foreignRels.eu_com || 72) + 2);
        if (game.govStability < 82 && (game.turn - (game.techGovStartTurn || 0)) < 270) {
          game.govStability = Math.min(84, game.govStability + 2);
        }
        addFeed(`🏛️ <strong>Manovra di salvaguardia del governo ${pmClean.toUpperCase()}:</strong> Il MEF tecnico riduce il Deficit strutturale al <strong>${b.deficit}%</strong>; cala lo Spread BTP (-7 pt, ora ${game.spread} pt) col plauso della BCE.`, 'ok');
        setTicker(`Palazzo Chigi: ${pmClean} blinda i conti pubblici (Deficit al ${b.deficit}%, Spread a ${game.spread} pt).`);
        return;
      }

      // 2. Attuazione cronoprogramma PNRR e riforme di sistema
      const roll = Math.random();
      if (roll < 0.60) {
        game.gdp = Math.min(2.9, +(game.gdp + 0.06).toFixed(2));
        game.spread = Math.max(70, game.spread - 4);
        game.foreignRels.eu_com = Math.min(98, (game.foreignRels.eu_com || 72) + 2);
        addFeed(`🇪🇺 <strong>CRONOPROGRAMMA PNRR (Governo ${pmClean}):</strong> Raggiunti i target europei su concorrenza, giustizia civile e infrastrutture; Bruxelles sblocca la rata dei fondi (+0.06% PIL, -4 pt Spread).`, 'ai');
      } else {
        // Piccola frizione politica tra i partiti della larga intesa, compensata dalla mediazione del Colle
        const oppositionParties = game.parties.filter(pt => !pt.inGov && pt.seats > 0 && pt.id !== 'svp');
        oppositionParties.forEach(op => {
          const capOpp = Math.max(18, (Number(op.initialPoll) || op.poll) * 1.85);
          if (op.id === game.playerPartyId || op.poll < capOpp) {
            const propGain = Math.max(0.01, Math.min(0.08, op.poll * 0.0055));
            applyPersistentPollDelta(game, op.id, propGain);
          }
        });
        recalcPolls(true);
        addFeed(`⚖️ <strong>Cabina di regia a Palazzo Chigi:</strong> ${pmClean} media tra i partiti della maggioranza sulle riforme economiche, mentre l'opposizione guadagna visibilità nei sondaggi.`, 'ai');
      }
    }

function cleanNameForTechMsg(s) {
      return String(s || '').replace(/\s*\((?:Tecnico|Unità Naz\.|Garanzia)\)/gi, '').trim();
    }

/* HELPER ROTAZIONE PESATA REFERENDUM & INIZIATIVA D'OPPOSIZIONE (1.9.4) */
export function pickWeightedReferendumLaw(eligibleItems) {
      if (!Array.isArray(eligibleItems) || eligibleItems.length === 0) return null;
      const histMap = (game.referendumHistory && typeof game.referendumHistory === 'object') ? game.referendumHistory : {};
      const valid = eligibleItems.filter(item => item && item.key && (game.referendumCooldowns[item.key] || 0) <= game.turn);
      if (valid.length === 0) return null;

      const weights = valid.map(item => {
        const h = histMap[item.key];
        const histCount = h ? (Number(h.count) || 0) : 0;
        const daysSinceLast = h && Number.isFinite(Number(h.lastTurn)) ? Math.max(0, game.turn - Number(h.lastTurn)) : 5000;
        return (1 / Math.pow(1 + histCount, 2.2)) * (1 + Math.min(2.5, daysSinceLast / 1825));
      });
      const sumW = weights.reduce((s, w) => s + w, 0) || 1;
      let r = Math.random() * sumW;
      for (let i = 0; i < valid.length; i++) {
        r -= weights[i];
        if (r <= 0) return valid[i];
      }
      return valid[valid.length - 1];
    }

export function weeklyAIOppositionReferendumCheck() {
      if (game.isDictatorship || game.campaignActive || game.activeReferendum) return false;
      if ((game.turn - (game.lastReferendumEndTurn ?? -365)) < 300) return false;

      const oppParties = game.parties.filter(pt => !pt.inGov && pt.id !== 'svp' && (pt.seats > 0 || (pt.poll || 0) >= 3.0));
      if (oppParties.length === 0) return false;
      const oppWeightSum = oppParties.reduce((s, x) => s + Math.max(0.5, x.poll || 0.5), 0) || 1;
      const oppIdeo = oppParties.reduce((s, x) => s + getPartyIdeoScore(x) * Math.max(0.5, x.poll || 0.5), 0) / oppWeightSum;

      const eligible = [];
      for (let i = 0; i < HOT_LAWS.length; i++) {
        const law = HOT_LAWS[i];
        if ((game.referendumCooldowns[law.id] || 0) > game.turn) continue;
        const curIdx = game.lawStates[law.id] ?? law.currentIdx;
        const curOpt = law.options.find(o => o.idx === curIdx) || law.options[0];
        const curDist = Math.abs((curOpt?.targetStance ?? 2) - oppIdeo);
        if (curDist < 0.85) continue;
        const bestTarget = [...law.options]
          .filter(o => o.idx !== curIdx)
          .sort((a, b) => Math.abs((a.targetStance ?? 2) - oppIdeo) - Math.abs((b.targetStance ?? 2) - oppIdeo))[0];
        if (!bestTarget) continue;
        const targetDist = Math.abs((bestTarget.targetStance ?? 2) - oppIdeo);
        if (targetDist + 0.35 < curDist) {
          eligible.push({ key: law.id, law, curOpt, targetOpt: bestTarget });
        }
      }

      const picked = pickWeightedReferendumLaw(eligible);
      if (!picked) return false;

      const { law, curOpt, targetOpt } = picked;
      const targetSt = targetOpt.targetStance ?? 2;
      const leadOppParty = [...oppParties]
        .sort((a, b) => {
          const da = Math.abs(getPartyIdeoScore(a) - targetSt);
          const db = Math.abs(getPartyIdeoScore(b) - targetSt);
          return (da - db) || ((b.poll || 0) - (a.poll || 0));
        })[0] || oppParties[0];

      const cleanLbl = targetOpt.status.replace(/^(?:🟢|🟡|🔴)\s*/u, '');
      const cleanCur = curOpt.status.replace(/^(?:🟢|🟡|🔴)\s*/u, '');
      const refDays = game.stateForm === 'assembleare' ? 15 : 30;
      const shortMeta = buildReferendumShortMeta({ kind: 'law', lawId: law.id, targetIdx: targetOpt.idx, currentIdx: curOpt.idx, title: law.title, targetLabel: cleanLbl }, game.lawStates);
      game.activeReferendum = {
        kind: 'law',
        lawId: law.id,
        title: `Referendum: ${shortMeta.question}`,
        shortQuestion: shortMeta.question,
        yesOutcome: shortMeta.yesOutcome,
        noOutcome: shortMeta.noOutcome,
        currentIdx: curOpt.idx,
        targetIdx: targetOpt.idx,
        targetLabel: cleanLbl,
        currentLabel: cleanCur,
        yesExplanation: `SÌ = ${shortMeta.yesOutcome}`,
        noExplanation: `NO = ${shortMeta.noOutcome}`,
        sponsoredByGov: false,
        sponsorPartyId: leadOppParty.id,
        launchedByPlayer: false,
        playerSide: null,
        totalDays: refDays,
        daysLeft: refDays,
        yesPct: 49.0,
        ralliesUsed: 0,
        maxRallies: game.stateForm === 'assembleare' ? 4 : 3,
        cooldownKey: law.id
      };
      const rr = document.getElementById('refRibbon');
      if (rr) rr.style.display = 'block';
      addFeed(`🗳️ <strong>Referendum dell’opposizione (${leadOppParty.short}):</strong> ${shortMeta.question} SÌ = ${shortMeta.yesOutcome}; NO = ${shortMeta.noOutcome}. Urne tra ${refDays} giorni.`, 'cr');
      setTicker(`Referendum: ${shortMeta.question} Urne tra ${refDays} giorni.`);
      return true;
    }

    /* PUNTO 8 & 12 (1.7): GOVERNO IA DINAMICO E ATTIVO QUANDO IL GIOCATORE NON È AL GOVERNO */
export function weeklyAIGovernmentAction() {
      const p = getP();
      if (p.inGov || game.isDictatorship || game.campaignActive) return;
      const govParties = game.parties.filter(pt => pt.inGov && pt.seats > 0);
      if (govParties.length === 0) return;
      const govSeats = govParties.reduce((s, x) => s + x.seats, 0);
      const govIdeo = govParties.reduce((s, x) => s + getPartyIdeoScore(x) * x.seats, 0) / Math.max(1, govSeats);
      const leadGovParty = [...govParties].sort((a,b) => b.seats - a.seats)[0] || govParties[0];

      const actionRoll = Math.random();
      // 1. Il Governo IA propone un DDL di Riforma solo se migliora strettamente l'allineamento con govIdeo di almeno 0.45 pt (1.9.4: stop ping-pong)
      const ddlCandidates = [];
      for (let i = 0; i < HOT_LAWS.length; i++) {
        const law = HOT_LAWS[i];
        if ((game.lawCooldowns[law.id] || 0) > game.turn) continue;
        const curIdx = game.lawStates[law.id] ?? law.currentIdx;
        const curOpt = law.options.find(o => o.idx === curIdx) || law.options[0];
        const curDist = Math.abs((curOpt?.targetStance ?? 2) - govIdeo);
        const bestTarget = [...law.options]
          .filter(o => o.idx !== curIdx)
          .sort((a, b) => Math.abs((a.targetStance ?? 2) - govIdeo) - Math.abs((b.targetStance ?? 2) - govIdeo))[0];
        if (!bestTarget) continue;
        const targetDist = Math.abs((bestTarget.targetStance ?? 2) - govIdeo);
        if (targetDist <= 1.15 && (curDist - targetDist) >= 0.45) {
          ddlCandidates.push({ law, targetOpt: bestTarget });
        }
      }

      if (actionRoll < 0.45 && ddlCandidates.length > 0) {
        const pickedDdl = ddlCandidates[Math.floor(Math.random() * ddlCandidates.length)];
        const { law, targetOpt } = pickedDdl;
        if (targetOpt) {
          const passed = govSeats >= 201 && Math.random() < 0.78;
          game.lawCooldowns[law.id] = game.turn + 540;
          if (passed) {
            game.lawStates[law.id] = targetOpt.idx;
            // Rendimenti decrescenti della propaganda legislativa oltre il 30% di sondaggi
            if (targetOpt.eff && ((leadGovParty.poll || 0) < 30 || Math.random() < 0.40)) {
              targetOpt.eff(game, leadGovParty.id);
            }
            const cleanSt = targetOpt.status.replace(/^(?:🟢|🟡|🔴)\s*/u, '');
            addFeed(`🏛️ <strong>Riforma del governo ${game.currentPM.toUpperCase()} approvata in aula:</strong> La maggioranza (${govSeats} seggi, guida ${leadGovParty.short}) approva il DDL su <strong>${law.title}</strong> → entra in vigore: <em>${cleanSt}</em>! Puoi raccogliere le firme per un Referendum Abrogativo in Referendum.`, 'ai');
            setTicker(`MONTECITORIO: Il Governo ${game.currentPM} approva la riforma su "${law.title}" (${cleanSt})!`);
          } else {
            game.govStability = Math.max(10, game.govStability - 6);
            addFeed(`⚡ <strong>Franchi tiratori contro il governo ${game.currentPM.toUpperCase()}:</strong> La maggioranza va sotto in Commissione sul DDL <strong>${law.title}</strong> (-6% Stabilità Governo)!`, 'cr');
            setTicker(`Caos in aula: Il Governo ${game.currentPM} frena sul DDL ${law.title} per divisioni interne.`);
          }
          recalcPolls(true);
          return;
        }
      }

      // 2. Il Governo IA emana un Decreto-Legge economico/sociale o Salva-Conti da Palazzo Chigi (35% prob)
      if (actionRoll < 0.80 && EXEC_DECREES.length > 0) {
        const rescuePool = EXEC_DECREES.filter(d => d.deficitImpact < 0);
        const dec = ((game.budget.deficit > 3.2 || game.spread > 175) && rescuePool.length > 0)
          ? rescuePool[Math.floor(Math.random() * rescuePool.length)]
          : EXEC_DECREES[Math.floor(Math.random() * EXEC_DECREES.length)];
        if (dec.deficitImpact < 0) {
          dec.run(game, leadGovParty.id);
          game.budget.deficit = computeStructuralDeficit(game.budget, game.defenseSpendGDP, game.fiscalAdjustment);
        } else if (dec.id === 'dec_cuneo' || dec.id === 'dec_energia' || dec.id === 'dec_cantieri') {
          // Costo fiscale reale dei decreti espansivi IA (1.9.4: niente PIL gratis infinito)
          game.fiscalAdjustment = +(Math.min(3.5, (game.fiscalAdjustment || 0) + 0.08)).toFixed(2);
          game.budget.deficit = computeStructuralDeficit(game.budget, game.defenseSpendGDP, game.fiscalAdjustment);
          game.gdp = Math.min(3.5, +(game.gdp + 0.04).toFixed(2));
          game.spread = Math.max(65, game.spread - 2);
          game.govStability = Math.min(98, game.govStability + 2);
        } else if (dec.id === 'dec_sanita') {
          game.budget.healthSpend = +(Math.min(10.0, game.budget.healthSpend + 0.1)).toFixed(1);
          game.budget.deficit = computeStructuralDeficit(game.budget, game.defenseSpendGDP, game.fiscalAdjustment);
          game.govStability = Math.min(98, game.govStability + 2);
        } else if (dec.id === 'dec_sicurezza' || dec.id === 'dec_fiducia') {
          game.govStability = Math.min(98, game.govStability + 2);
        }
        addFeed(`🏛️ <strong>Cdm a Palazzo Chigi (Governo ${game.currentPM}):</strong> Il governo vara <strong>${dec.icon} ${dec.title}</strong>. Le opposizioni chiedono un'informativa urgente in Aula.`, 'ai');
        setTicker(`Palazzo Chigi: Il Governo ${game.currentPM} vara il decreto "${dec.title}".`);
        return;
      }

      // 3. Canale B (30% dei referendum IA): Referendum confermativo/popolare della maggioranza con scelta coerente e rotazione pesata (1.9.4)
      if (!game.activeReferendum && (game.turn - (game.lastReferendumEndTurn ?? -365)) >= 300 && Math.random() < 0.30) {
        const govRefEligible = [];
        for (let i = 0; i < HOT_LAWS.length; i++) {
          const law = HOT_LAWS[i];
          if ((game.referendumCooldowns[law.id] || 0) > game.turn) continue;
          const curIdx = game.lawStates[law.id] ?? law.currentIdx;
          const curOpt = law.options.find(o => o.idx === curIdx) || law.options[0];
          const curDist = Math.abs((curOpt?.targetStance ?? 2) - govIdeo);
          if (curDist < 0.85) continue;
          const bestTarget = [...law.options]
            .filter(o => o.idx !== curIdx)
            .sort((a, b) => Math.abs((a.targetStance ?? 2) - govIdeo) - Math.abs((b.targetStance ?? 2) - govIdeo))[0];
          if (!bestTarget) continue;
          const targetDist = Math.abs((bestTarget.targetStance ?? 2) - govIdeo);
          if (targetDist + 0.35 < curDist) {
            govRefEligible.push({ key: law.id, law, curOpt, targetOpt: bestTarget });
          }
        }
        const pickedGovRef = pickWeightedReferendumLaw(govRefEligible);
        if (pickedGovRef) {
          const { law, curOpt, targetOpt } = pickedGovRef;
          const cleanLbl = targetOpt.status.replace(/^(?:🟢|🟡|🔴)\s*/u, '');
          const cleanCur = curOpt.status.replace(/^(?:🟢|🟡|🔴)\s*/u, '');
          const refDays = game.stateForm === 'assembleare' ? 15 : 30;
          const shortMeta = buildReferendumShortMeta({ kind: 'law', lawId: law.id, targetIdx: targetOpt.idx, currentIdx: curOpt.idx, title: law.title, targetLabel: cleanLbl }, game.lawStates);
          game.activeReferendum = {
            kind: 'law',
            lawId: law.id,
            title: `Referendum: ${shortMeta.question}`,
            shortQuestion: shortMeta.question,
            yesOutcome: shortMeta.yesOutcome,
            noOutcome: shortMeta.noOutcome,
            currentIdx: curOpt.idx,
            targetIdx: targetOpt.idx,
            targetLabel: cleanLbl,
            currentLabel: cleanCur,
            yesExplanation: `SÌ = ${shortMeta.yesOutcome}`,
            noExplanation: `NO = ${shortMeta.noOutcome}`,
            sponsoredByGov: true,
            sponsorPartyId: leadGovParty.id,
            launchedByPlayer: false,
            playerSide: null,
            totalDays: refDays,
            daysLeft: refDays,
            yesPct: 49.0,
            ralliesUsed: 0,
            maxRallies: game.stateForm === 'assembleare' ? 4 : 3,
            cooldownKey: law.id
          };
          const rr = document.getElementById('refRibbon');
          if (rr) rr.style.display = 'block';
          addFeed(`🗳️ <strong>Referendum della maggioranza:</strong> ${shortMeta.question} SÌ = ${shortMeta.yesOutcome}; NO = ${shortMeta.noOutcome}. Urne tra ${refDays} giorni.`, 'cr');
          setTicker(`Referendum: ${shortMeta.question} Urne tra ${refDays} giorni.`);
          return;
        }
      }

      // Manovra di bilancio IA responsabile (rispetta i vincoli europei ed evita suicidi fiscali unidirezionali)
      const curDef = computeStructuralDeficit(game.budget, game.defenseSpendGDP, game.fiscalAdjustment);
      if (curDef > 3.5 || game.spread > 185) {
        if (govIdeo >= 2.3 && game.budget.healthSpend > 6.4) {
          game.budget.healthSpend = +(Math.max(6.2, game.budget.healthSpend - 0.1)).toFixed(1);
        } else {
          game.budget.taxPressure = +(Math.min(44.2, game.budget.taxPressure + 0.15)).toFixed(2);
        }
        game.budget.deficit = computeStructuralDeficit(game.budget, game.defenseSpendGDP, game.fiscalAdjustment);
        game.spread = Math.max(72, game.spread - 5);
        addFeed(`📊 <strong>Correzione dei conti MEF (Governo ${game.currentPM}):</strong> Per contenere lo Spread e rientrare nei parametri UE, il Governo riporta il Deficit al <strong>${game.budget.deficit}%</strong>.`, 'ai');
      } else if (govIdeo >= 2.6 && game.budget.taxPressure > 40.4) {
        game.budget.taxPressure = +(Math.max(40.2, game.budget.taxPressure - 0.15)).toFixed(2);
        game.budget.deficit = computeStructuralDeficit(game.budget, game.defenseSpendGDP, game.fiscalAdjustment);
        addFeed(`📊 <strong>Nota di aggiornamento def (Governo ${game.currentPM}):</strong> Il MEF riduce la pressione fiscale al <strong>${game.budget.taxPressure.toFixed(1)}%</strong> (Deficit al ${game.budget.deficit}%).`, 'ai');
      } else if (govIdeo < 2.6 && game.budget.healthSpend < 7.5) {
        game.budget.healthSpend = +(Math.min(7.6, game.budget.healthSpend + 0.1)).toFixed(1);
        game.budget.deficit = computeStructuralDeficit(game.budget, game.defenseSpendGDP, game.fiscalAdjustment);
        addFeed(`📊 <strong>Nota di aggiornamento def (Governo ${game.currentPM}):</strong> Il MEF incrementa la spesa sanitaria e sociale al <strong>${game.budget.healthSpend}% del PIL</strong> (Deficit al ${game.budget.deficit}%).`, 'ai');
      }
    }

    /* PUNTI 3, 10, 12 & 13: EVENTI SETTIMANALI PROFONDAMENTE CONTESTUALI AL RUOLO E ALLE SCADENZE CHIAVE (MILESTONES) */
export function getPlayerEventContext(g = game) {
  const p = getP();
  const myMin = getPlayerMinistry();
  const myGov = getPlayerGovernorship();
  const isExile = Boolean(g.inExile);
  const isPresident = Boolean(g.president?.isPlayer);
  const isPM = normPolName(g.currentPM) === normPolName(g.leader?.name);
  const isMinister = Boolean(myMin) && !isPM && !isPresident;
  const isGovernor = Boolean(myGov) && !isPM && !isPresident && !isMinister;
  const isIndependent = Boolean(g.partyRole === 'independent' || g.playerPartyId === 'ind' || !p || p.id === 'ind');
  const hasParty = Boolean(!isIndependent && !isPresident && p && p.id !== 'ind');
  const isSecretary = Boolean(hasParty && g.partyRole === 'secretary');
  const isMember = Boolean(hasParty && g.partyRole === 'member');
  const inParliament = Boolean(hasParty && (p.seats || 0) > 0);
  const inGov = Boolean(isPM || isMinister || (hasParty && p.inGov));
  const inOpposition = Boolean(hasParty && !p.inGov && !isPresident);
  return {
    p, myMin, myGov, isExile, isPresident, isPM, isMinister, isGovernor,
    isIndependent, hasParty, isSecretary, isMember, inParliament, inGov, inOpposition,
    reputation: getPoliticianReputation(g.leader),
    age: getPoliticianAge(g.leader),
    campaignActive: Boolean(g.campaignActive),
    activeReferendum: g.activeReferendum || null,
    govStability: g.govStability ?? 70
  };
}

export function isWorldEventEligible(ev, ctx, g = game) {
  if (!ev || !ctx) return false;
  const roles = Array.isArray(ev.roles) ? ev.roles : (ev.role ? [ev.role] : []);
  if (roles.length === 0) return false;
  let roleOk = false;
  if (ctx.isExile) {
    roleOk = roles.includes('exile');
  } else {
    for (const r of roles) {
      if (r === 'president_rep' && ctx.isPresident) roleOk = true;
      else if (r === 'pm' && ctx.isPM && !ctx.isPresident) roleOk = true;
      else if (r === 'minister' && ctx.isMinister) roleOk = true;
      else if (r === 'governor' && ctx.isGovernor) roleOk = true;
      else if (r === 'ind' && ctx.isIndependent && !ctx.isPM && !ctx.isMinister && !ctx.isPresident) roleOk = true;
      else if (r === 'secretary' && ctx.isSecretary) roleOk = true;
      else if (r === 'party_member' && ctx.hasParty) roleOk = true;
      else if (r === 'opp' && ctx.inOpposition) roleOk = true;
      else if (r === 'gov_party' && ctx.hasParty && ctx.inGov) roleOk = true;
      else if (r === 'milestone_election' && ctx.campaignActive) roleOk = true;
      else if (r === 'milestone_referendum' && Boolean(ctx.activeReferendum)) roleOk = true;
      else if (r === 'milestone_quirinale') roleOk = true;
      else if (r === 'milestone_crisis' && !g.isDictatorship && (g.govStability ?? 100) <= 42) roleOk = true;
    }
  }
  if (!roleOk) return false;
  if (typeof ev.req === 'function') {
    try { return Boolean(ev.req(ctx, g)); } catch { return false; }
  }
  return true;
}

export function triggerWorldEvent(forcedEventId = null) {
      const ctx = getPlayerEventContext(game);
      const daysToQuirinale = Math.ceil((game.president.endDate - game.date) / (1000 * 3600 * 24));
      let milestoneRole = null;
      if (ctx.campaignActive) milestoneRole = 'milestone_election';
      else if (ctx.activeReferendum) milestoneRole = 'milestone_referendum';
      else if (daysToQuirinale <= 60 && daysToQuirinale >= 0) milestoneRole = 'milestone_quirinale';
      else if ((game.govStability ?? 100) <= 42 && !game.isDictatorship) milestoneRole = 'milestone_crisis';

      const escapeEvHtml = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const renderEventNarrative = (bodyText, kicker) => `
        <div class="ev-meta-line">📅 ${fmtDate(game.date)} • ${escapeEvHtml(kicker || 'Dispaccio da Palazzo')}</div>
        <p class="ev-narrative">${escapeEvHtml(bodyText)}</p>
        <div class="ev-choices-label">Scegli la tua linea d'azione:</div>
      `;

      const makeEventHelpers = (ev) => ({
        ctx,
        rep: (d, label) => adjustPlayerReputation(d, label || ev.title),
        funds: (d, label) => applyFundsDelta(d, { source: label || ev.title, notifyOnCap: d > 0, feedFn: addFeed }),
        poll: (d) => { if (ctx.hasParty && game.playerPartyId !== 'ind') applyPersistentPollDelta(game, game.playerPartyId, d); },
        bloc: (blocId, d) => { if (ctx.hasParty && game.playerPartyId !== 'ind') shiftBloc(game.playerPartyId, blocId, d, true); },
        ally: (d) => { if (ctx.inGov) adjAllySat(d); },
        compass: (dE, dS, label) => shiftPoliticianCompass('player_leader_pol', dE, dS, label || ev.title, { maxStep: 0.10 }),
        cred: (d) => { if (ctx.hasParty && ctx.p) ctx.p.credibility = Math.max(10, Math.min(99, (ctx.p.credibility || 70) + d)); },
        org: (d) => { if (ctx.hasParty && ctx.p) ctx.p.orgStrength = Math.max(5, Math.min(99, (ctx.p.orgStrength || 50) + d)); },
        support: (d) => { if (ctx.hasParty) game.leader.internalSupport = Math.max(5, Math.min(98, (game.leader.internalSupport || 50) + d)); }
      });

      const openWorldEventDecision = (ev, kicker, isMilestone) => {
        if (!ev) return;
        const evKey = (game.pendingDecision?.reopenType === 'world_event' && game.pendingDecision?.payload?.eventId === ev.id)
          ? game.pendingDecision.key
          : `world_event:${ev.id}:${game.turn}`;
        if (isEventResolved(evKey)) return;
        game.seenEvents.add(ev.id);
        const bodyTxt = typeof ev.body === 'function' ? ev.body(ctx, game) : ev.body;
        document.getElementById('mTag').textContent = ev.tag;
        document.getElementById('mTitle').textContent = ev.title;
        document.getElementById('mBody').innerHTML = renderEventNarrative(bodyTxt, kicker);
        const box = document.getElementById('mChoices');
        box.innerHTML = '';
        const helpers = makeEventHelpers(ev);
        ev.c.forEach(ch => {
          const btn = document.createElement('button');
          btn.className = 'm-btn';
          const lbl = typeof ch.l === 'function' ? ch.l(ctx, game) : ch.l;
          const dsc = typeof ch.d === 'function' ? ch.d(ctx, game) : ch.d;
          btn.innerHTML = `<strong>${escapeEvHtml(lbl)}</strong><span>${escapeEvHtml(dsc)}</span>`;
          btn.onclick = () => {
            clearPendingDecision(evKey);
            markPlayerPoliticalActivity();
            ch.f(game, helpers);
            if (isMilestone || ctx.hasParty) recalcPolls(true);
            if (!isMilestone) addFeed(`Evento "${ev.title}": hai scelto <em>${lbl}</em>.`);
            closeModal();
            updateAllUI();
          };
          box.appendChild(btn);
        });
        openModal(undefined, undefined, undefined, {
          kind: 'decision',
          eventKey: evKey,
          pendingDecision: {
            key: evKey,
            title: ev.title,
            reopenType: 'world_event',
            payload: { eventId: ev.id, eventKey: evKey }
          }
        });
      };

      if (forcedEventId) {
        const forcedEv = WORLD_EVENTS.find(e => e.id === forcedEventId);
        if (forcedEv && isWorldEventEligible(forcedEv, ctx, game)) {
          const isMs = String(forcedEv.role || '').startsWith('milestone_');
          openWorldEventDecision(forcedEv, isMs ? 'Snodo Istituzionale' : 'Cronaca & Scelte di Governo', isMs);
          return;
        }
        return;
      }

      if (milestoneRole && !ctx.isExile) {
        const msPool = WORLD_EVENTS.filter(e => e.role === milestoneRole && !game.seenEvents.has(e.id) && isWorldEventEligible(e, ctx, game));
        if (msPool.length > 0) {
          const msEv = msPool[Math.floor(Math.random() * msPool.length)];
          openWorldEventDecision(msEv, 'Snodo Istituzionale', true);
          return;
        }
      }

      // Filtra rigorosamente solo gli eventi coerenti col ruolo reale del giocatore
      const eligibleAll = WORLD_EVENTS.filter(e => !String(e.role || '').startsWith('milestone_') && isWorldEventEligible(e, ctx, game));
      let pool = eligibleAll.filter(e => !game.seenEvents.has(e.id));
      if (pool.length === 0) {
        eligibleAll.forEach(e => game.seenEvents.delete(e.id));
        pool = eligibleAll;
      }
      if (pool.length === 0) return;
      const ev = pool[Math.floor(Math.random() * pool.length)];
      if (!ev) return;
      openWorldEventDecision(ev, 'Cronaca & Scelte di Governo', false);
    }

    /* PUNTO 5 & PUNTO 9 (v6.2): ELEZIONE DIRETTA DEL PRESIDENTE DELLA REPUBBLICA SE L'ITALIA È REPUBBLICA PRESIDENZIALE */
export function openDirectPresidentialElectionModal() {
      const player = getP();
      const sortedP = [...game.parties].sort((a,b) => b.poll - a.poll);
      const canPlayerRunDirect = isEligibleForPresident('player_leader_pol');
      const presIsSupplente = isActingPresidentSupplente(game.president);
      const outPresNorm = presIsSupplente ? '' : normPolName(game.president?.name || '');
      const outPresTrust = Number(game.president?.trust) || 80;
      const applyIncDirectWear = (cand) => {
        const priorTerms = getPersonPresidentialTermsServed(cand.name);
        const isOut = Boolean(!presIsSupplente && outPresNorm && normPolName(cand.name) === outPresNorm);
        const wear = (isOut && priorTerms >= 2) ? (outPresTrust >= 90 ? -6 : -14) : 0;
        return { ...cand, isOutgoing: isOut, termsAlreadyServed: priorTerms, pollBase: Math.max(4, cand.pollBase + wear) };
      };
      const topCandidates = [
        ...(canPlayerRunDirect ? [applyIncDirectWear({ name:game.leader.name, age:getPoliticianAge(game.leader), area:player.area, partyName:player.name, pollBase:Math.max(22, player.poll + getPoliticianReputation(game.leader) * 0.22), isPlayer:true })] : []),
        ...sortedP.filter(x => x.id !== player.id).slice(0, 3).map(x => applyIncDirectWear({
          name:x.leader, age:getPoliticianAge(x.leader), area:x.area, partyName:x.name, pollBase:x.poll + 8, isPlayer:false
        }))
      ];

      document.getElementById('mTag').textContent = "REPUBBLICA PRESIDENZIALE • ELEZIONE DIRETTA DEL PRESIDENTE DELLA REPUBBLICA";
      document.getElementById('mTitle').textContent = "🗳️ I Cittadini Italiani Votano Direttamente il Presidente della Repubblica!";
      document.getElementById('mBody').innerHTML = `
        Grazie alla riforma costituzionale del <strong>Presidenzialismo</strong>, non è più il Parlamento ad eleggere il Presidente della Repubblica, ma direttamente il popolo italiano a suffragio universale!<br><br>
        Il Presidente eletto guiderà anche l'Esecutivo per i prossimi 5 anni. Chi sostieni alle urne presidenziali?
      `;
      const box = document.getElementById('mChoices');
      box.innerHTML = '';

      topCandidates.forEach(c => {
        const btn = document.createElement('button');
        btn.className = 'm-btn';
        const incTag = c.isOutgoing
          ? (c.termsAlreadyServed >= 2
            ? ` · ⚠️ Uscente (${c.termsAlreadyServed}° mand. · candidatura al ${c.termsAlreadyServed + 1}° mandato eccezionale)`
            : ` · Uscente (${c.termsAlreadyServed}° mand. · candidato al 2° mandato)`)
          : '';
        btn.innerHTML = `<strong>🗳️ ${c.isPlayer ? `👑 Candidati in prima persona: ${c.name}` : `Sostieni ${c.name}`} (${c.partyName})${incTag}</strong><span>Consenso stimato al ballottaggio: ~${Math.min(64, Math.round(c.pollBase + 14))}%</span>`;
        btn.onclick = () => {
          // Direttiva C.3 (1.9.6): ballottaggio presidenziale diretto reale basato sui consensi (non vittoria automatica del candidato cliccato!)
          const playerRoleNow = game.partyRole;
          const transferBonus = c.isPlayer
            ? 0
            : (playerRoleNow === 'secretary' && player.id !== 'ind'
              ? (player.poll * 0.65)
              : (playerRoleNow === 'member' && player.id !== 'ind'
                ? (player.poll * 0.15)
                : Math.min(2.0, getPoliticianReputation(game.leader) * 0.02)));
          const scoredCands = topCandidates.map(cand => {
            const raw = cand.pollBase + (Math.random() * 10 - 5) + (cand.name === c.name && !cand.isPlayer ? transferBonus : 0);
            return { cand, score: raw };
          }).sort((a, b) => b.score - a.score);
          const winner = scoredCands[0].cand;
          const runnerUp = scoredCands[1]?.cand || winner;
          const prevPresName = game.president?.name;
          const prevWasSupplente = isActingPresidentSupplente(game.president);
          const priorTerms = getPersonPresidentialTermsServed(winner.name);
          const isReelected = priorTerms > 0;
          if (prevPresName && !prevWasSupplente && !isReelected) {
            if (!Array.isArray(game.pastPresidents)) game.pastPresidents = [];
            if (!game.pastPresidents.includes(prevPresName)) game.pastPresidents.push(prevPresName);
          }
          const newTermsServed = priorTerms + 1;
          vacateOfficesForPresident(winner.name);
          game.president.name = winner.name;
          game.president.age = winner.age;
          game.president.area = `Presidente della Repubblica e Capo dell'Esecutivo (${winner.partyName})`;
          game.president.endDate = new Date(game.date.getFullYear() + 5, game.date.getMonth(), game.date.getDate());
          game.president.trust = 86;
          game.president.isPlayer = !!winner.isPlayer;
          game.president.isSupplente = false;
          delete game.president.supplenteFor;
          delete game.president.supplenzaStartDateStr;
          game.president.termsServed = newTermsServed;
          game.currentPM = winner.name;
          game.isTechnicalGov = false;
          game.govStability = 88;
          registerNewPresidentTerm({ name: winner.name, area: game.president.area, termNumber: newTermsServed });
          if (winner.isPlayer) game.presTermsServed = (game.presTermsServed || 0) + 1;
          recordPoliticianHistory(winner.name, `Eletto direttamente dai cittadini Presidente della Repubblica e Capo dell'Esecutivo (${newTermsServed}° Mandato)`, `Presidente della Repubblica`);
          const supportNote = (!c.isPlayer && winner.name !== c.name) ? ` (nonostante il tuo endorsement per ${c.name})` : '';
          addFeed(`🦅 <strong>Elezioni presidenziali dirette:</strong> Il popolo italiano elegge <strong>${winner.name}</strong> Capo dello Stato davanti a ${runnerUp.name}${supportNote}${winner.isPlayer? ' (SEI SALITO AL QUIRINALE E GUIDI L\'ESECUTIVO!)': ''}!`);
          setTicker(`Quirinale presidenziale: ${winner.name} eletto direttamente dai cittadini italiani!`);
          clearPendingDecision(`direct_presidential:${game.date.getFullYear()}`);
          closeModal(); updateAllUI();
        };
        box.appendChild(btn);
      });

      const dpKey = `direct_presidential:${game.date.getFullYear()}`;
      openModal(undefined, undefined, undefined, {
        kind: 'decision',
        eventKey: dpKey,
        pendingDecision: {
          key: dpKey,
          title: 'Elezioni Presidenziali Dirette',
          reopenType: 'direct_presidential',
          payload: {}
        }
      });
    }

/* DIRETTIVE 2 & 3 (1.9.9.3): CORPO ELETTORALE QUIRINALE (400 PARL. + 58 DELEGATI REGIONALI = 458), REPUTAZIONE ISTITUZIONALE E RIELEGGIBILITÀ */
export function buildQuirinaleElectoralCollege() {
      const player = getP();
      const parliamentBlocs = (game.parties || []).filter(p => (p.seats || 0) > 0);
      const parlSeatsTotal = parliamentBlocs.reduce((s, p) => s + (p.seats || 0), 0);
      const regionalDelegations = [];

      const activeParlSorted = [...parliamentBlocs].sort((a, b) => (b.seats || 0) - (a.seats || 0));
      (FALLBACK_REGIONS || []).forEach(r => {
        const gov = game.governors?.[r.id];
        const isVda = r.id === "Valle d'Aosta";
        const majVotes = isVda ? 1 : 2;
        const minVotes = isVda ? 0 : 1;

        const isGovInd = Boolean(!gov || gov.isIndependent || gov.partyId === 'ind' || gov.partyId === 'tech');
        const govParty = !isGovInd ? (game.parties || []).find(pt => pt.id === gov.partyId) : null;
        let majIdeo = 2.0;
        if (govParty) {
          majIdeo = getPartyIdeoScore(govParty);
        } else if (gov) {
          const gc = getPoliticianCurrentCompass(gov.polId || gov.name);
          if (gc && Number.isFinite(gc.ideoScore)) majIdeo = gc.ideoScore;
          else majIdeo = gov.indArea === 'left' ? 1.15 : (gov.indArea === 'right' ? 2.85 : 2.0);
        }

        const isPlayerGovHere = Boolean(
          gov && (gov.isPlayer || gov.polId === 'player_leader_pol' || normPolName(gov.name) === normPolName(game.leader?.name))
        );

        regionalDelegations.push({
          id: `reg_maj_${r.id}`,
          regId: r.id,
          kind: 'majority',
          votes: majVotes,
          partyId: govParty ? govParty.id : 'ind',
          partyShort: govParty ? govParty.short : (gov?.indArea === 'left' ? 'IND-SX' : (gov?.indArea === 'right' ? 'IND-DX' : 'IND-C')),
          coalId: govParty ? (govParty.coalId || 'none') : 'none',
          isIndependentBloc: !govParty,
          ideo: majIdeo,
          isPlayerControlled: isPlayerGovHere
        });

        if (minVotes > 0) {
          const oppParty = activeParlSorted.find(pt => {
            if (govParty && pt.id === govParty.id) return false;
            if (govParty && govParty.coalId && govParty.coalId !== 'none' && pt.coalId === govParty.coalId) return false;
            return Math.abs(getPartyIdeoScore(pt) - majIdeo) >= 0.65;
          }) || activeParlSorted.find(pt => !govParty || pt.id !== govParty.id) || null;
          const minIdeo = oppParty ? getPartyIdeoScore(oppParty) : +(Math.max(0.4, Math.min(3.6, 4.0 - majIdeo))).toFixed(2);
          regionalDelegations.push({
            id: `reg_min_${r.id}`,
            regId: r.id,
            kind: 'minority',
            votes: minVotes,
            partyId: oppParty ? oppParty.id : 'ind',
            partyShort: oppParty ? oppParty.short : 'MIN-REG',
            coalId: oppParty ? (oppParty.coalId || 'none') : 'none',
            isIndependentBloc: !oppParty,
            ideo: minIdeo,
            isPlayerControlled: false
          });
        }
      });

      const regionalVotesTotal = regionalDelegations.reduce((s, d) => s + d.votes, 0);
      const totalElectors = parlSeatsTotal + regionalVotesTotal;

      const isPlayerOutgoingPres = Boolean(!isActingPresidentSupplente(game.president) && (game.president?.isPlayer || game.partyRole === 'president_rep'));
      const playerGovDel = regionalDelegations.find(d => d.isPlayerControlled) || null;
      let playerControlledElectors = 0;
      let playerElectorRole = 'citizen';
      if (isPlayerOutgoingPres) {
        playerControlledElectors = 0;
        playerElectorRole = 'outgoing_president';
      } else if (game.playerPartyId && game.playerPartyId !== 'ind' && (player?.seats || 0) > 0) {
        playerControlledElectors = player.seats;
        playerElectorRole = 'parliament';
      } else if (playerGovDel) {
        playerControlledElectors = playerGovDel.votes;
        playerElectorRole = 'regional_delegate';
      }

      return {
        parliamentBlocs,
        regionalDelegations,
        parlSeatsTotal,
        regionalVotesTotal,
        totalElectors,
        playerControlledElectors,
        playerElectorRole,
        playerGovRegId: playerGovDel?.regId || null
      };
    }

export function computeInstitutionalStatesmanship(candOrPol) {
      if (!candOrPol) {
        return { statesmanship: 42, pmCount: 0, highOfficePts: 0, qualityPts: 0, ageMod: 0, partisanshipLoad: 0, sharedGovPartyShorts: new Set(), governedRegions: new Set() };
      }
      const isPlayer = Boolean(candOrPol.isPlayer || isPlayerPolitician(candOrPol));
      const polObj = isPlayer
        ? ensurePlayerInPoliticians()
        : (POLITICIANS.find(x => (candOrPol.id && x.id === candOrPol.id) || (candOrPol.name && normPolName(x.name) === normPolName(candOrPol.name))) || null);
      const cName = isPlayer ? game.leader.name : (candOrPol.name || polObj?.name || '');
      const cNorm = normPolName(cName);
      const age = isPlayer ? getPoliticianAge(game.leader) : getPoliticianAge(polObj || candOrPol);

      // 1. Governi guidati come Premier (game.governmentHistory + biografia + pre-partita)
      const sharedGovPartyShorts = new Set();
      let histGovCount = 0;
      (game.governmentHistory || []).forEach(gh => {
        if (gh && normPolName(gh.pmName) === cNorm) {
          histGovCount++;
          (gh.partyShorts || []).forEach(sh => { if (sh) sharedGovPartyShorts.add(String(sh)); });
        }
      });
      const bioEntries = getPoliticianBiographyHistory(isPlayer ? 'player_leader_pol' : (polObj?.id || cName)) || [];
      const rawExtraHist = isPlayer
        ? (Array.isArray(game.leader?.history) ? game.leader.history : [])
        : (Array.isArray(polObj?.history) ? polObj.history : []);
      const allHistLines = Array.from(new Set([...bioEntries, ...rawExtraHist].map(x => String(x || '').trim()).filter(Boolean)));

      const bioPmCount = allHistLines.filter(h => /Presidente del Consiglio|Premier/i.test(h)).length;
      const preGamePmCount = (polObj?.id && HISTORICAL_PREMIER_PREGAME_COUNTS[polObj.id]) ? Number(HISTORICAL_PREMIER_PREGAME_COUNTS[polObj.id]) : 0;
      const playerTermsHint = isPlayer ? Math.max(0, Number(game.premierTermsServed) || 0) : 0;
      const pmCount = Math.max(histGovCount, bioPmCount, preGamePmCount, playerTermsHint);
      const pmPts = pmCount === 0 ? 0 : Math.min(24.0, 7.2 * Math.log2(1 + pmCount));

      // 2. Altre Alte Cariche ricoperte (cap 16.0)
      let highOfficePts = 0;
      const speakerLines = allHistLines.filter(h => /Presidente del Senato|Presidente della Camera/i.test(h));
      const isCurSen = normPolName(game.senateSpeaker?.name) === cNorm;
      const isCurCham = normPolName(game.chamberSpeaker?.name) === cNorm;
      const speakerCount = Math.max(speakerLines.length, (isCurSen ? 1 : 0) + (isCurCham ? 1 : 0));
      if (speakerCount >= 1) highOfficePts += Math.min(14.0, 9.5 + (speakerCount - 1) * 4.5);

      const isStatesInst = Boolean(
        candOrPol.isOutgoingPresident ||
        normPolName(game.president?.name) === cNorm ||
        allHistLines.some(h => /Presidente della Repubblica|Corte Costituzionale|Banca d'Italia|BCE|Commissario Europeo|Commissione Europea|Segretario Generale della Farnesina/i.test(h)) ||
        /Consulta|Costituzional|BCE|Banca d'Italia|Diplomazia|Commissario/i.test(`${candOrPol.desc || ''} ${candOrPol.area || ''} ${polObj?.bio || ''}`)
      );
      if (isStatesInst) highOfficePts += 12.5;

      let minPts = 0;
      allHistLines.forEach(h => {
        if (/\bMinistro\b|\bVicepremier\b/i.test(h) && !/Sottosegretar|Viceministr/i.test(h)) {
          const isHeavy = /Economia|MEF|Interno|Viminale|Esteri|Farnesina|Giustizia|Guardasigilli|Difesa/i.test(h);
          minPts += isHeavy ? 4.0 : 2.8;
        }
      });
      highOfficePts += Math.min(10.0, minPts);

      const governedRegions = new Set();
      let govCount = 0;
      allHistLines.forEach(h => {
        const m = h.match(/(?:Presidente della Regione|Governatore(?:\s+della\s+Regione)?)\s+([A-Za-zÀ-ÿ'\s-]+?)(?:\s*\(|$)/i);
        if (m) {
          govCount++;
          governedRegions.add(m[1].trim());
        }
      });
      Object.entries(game.governors || {}).forEach(([regId, g]) => {
        if (g && normPolName(g.name) === cNorm) governedRegions.add(regId);
      });
      highOfficePts += Math.min(6.4, Math.max(govCount, governedRegions.size) * 3.2);
      highOfficePts = Math.min(11.0, highOfficePts);

      // 3. Qualità, Reputazione, competenza e durata carriera (cap 18.5)
      const prest = isPlayer
        ? getPoliticianReputation(game.leader)
        : (candOrPol.isOutgoingPresident ? Math.max(getPoliticianReputation(polObj || candOrPol), Math.round((game.president?.trust || 75) * 0.9)) : getPoliticianReputation(polObj || candOrPol));
      const comp = isPlayer
        ? Math.min(98, 62 + Math.round(prest * 0.32) + Math.min(8, pmCount * 2))
        : (polObj?.comp ?? candOrPol.trust ?? 80);
      const spanPts = Math.min(6.0, allHistLines.length * 1.2);
      const repTierMod = getReputationTier(prest).quirinaleMod;
      const qualityPts = Math.min(18.5, Math.max(0, (prest - 48) * 0.28) + Math.max(0, (comp - 65) * 0.16) + spanPts);

      // 4. Fattore anagrafico quirinalizio
      let ageMod = 0;
      if (age < 58) ageMod = -5.5 + Math.max(0, age - 50) * 0.65;
      else if (age < 65) ageMod = 0.5 + (age - 58) * 0.75;
      else if (age <= 80) ageMod = 6.0;
      else if (age <= 86) ageMod = 6.0 - (age - 80) * 1.0;
      else ageMod = -(age - 86) * 2.2;

      // 5. Carico di partigianeria attiva (0 = super partes, 30 = segretario/premier politico in carica)
      const effPid = isPlayer ? (game.playerPartyId || 'ind') : (polObj ? getEffectivePoliticianPartyId(polObj) : (candOrPol.partyId || 'tech'));
      const isCurPres = normPolName(game.president?.name) === cNorm;
      const isCurPM = normPolName(game.currentPM) === cNorm && !game.isTechnicalGov;
      const isActiveSec = (game.parties || []).some(pt => normPolName(pt.leader) === cNorm) || (isPlayer && game.partyRole === 'secretary');
      const isActiveWing = (game.parties || []).some(pt => pt.wingLeader && normPolName(pt.wingLeader) === cNorm) || (isPlayer && game.partyRole === 'member' && (game.leader?.internalSupport || 0) >= 30);
      const isActiveMin = Object.values(game.cabinet || {}).some(m => m && normPolName(m.name) === cNorm);
      const isActiveGov = Object.values(game.governors || {}).some(g => g && normPolName(g.name) === cNorm);

      let partisanshipLoad = 0;
      if (isCurPres || effPid === 'tech' || (effPid === 'ind' && !isActiveMin && !isActiveGov && !isCurPM)) {
        partisanshipLoad = 0;
      } else if (isCurSen || isCurCham) {
        partisanshipLoad = 4;
      } else if (isActiveSec || isCurPM) {
        partisanshipLoad = 30;
      } else if (isActiveMin || isActiveGov || isActiveWing) {
        partisanshipLoad = 15;
      } else if (effPid !== 'ind' && effPid !== 'tech') {
        partisanshipLoad = 8;
      }

      const rawStatesmanship = Math.max(25, Math.min(99, +(36 + pmPts + highOfficePts + qualityPts + ageMod + repTierMod).toFixed(1)));
      const presetFloor = (!isPlayer && candOrPol.isPresetStatesperson && age <= 85)
        ? Math.min(89, Math.round((candOrPol.trust || 82) + 2))
        : 0;
      const statesmanship = Math.max(rawStatesmanship, presetFloor);
      return {
        statesmanship,
        pmCount,
        highOfficePts: +highOfficePts.toFixed(1),
        qualityPts: +qualityPts.toFixed(1),
        ageMod: +ageMod.toFixed(1),
        partisanshipLoad,
        sharedGovPartyShorts,
        governedRegions
      };
    }

export function resignBlockingOfficesForQuirinaleRun(polOrIdOrName, opts = {}) {
      const duringActiveBallot = Boolean(opts.duringActiveBallot);
      const deferConsultations = Boolean(opts.deferConsultations);
      const blocking = getQuirinaleCandidacyBlockingOffices(polOrIdOrName);
      if (!blocking || blocking.length === 0) return { resigned: false, pmResigned: false, wasTechnicalGov: false, notes: [] };

      const isPlayerTarget = (
        polOrIdOrName === 'player_leader_pol' ||
        (typeof polOrIdOrName === 'object' && polOrIdOrName.isPlayer) ||
        isPlayerPolitician(typeof polOrIdOrName === 'object' ? polOrIdOrName.name : polOrIdOrName)
      );
      const rawName = isPlayerTarget
        ? (game.leader?.name || '')
        : (typeof polOrIdOrName === 'object' ? polOrIdOrName.name : (getPoliticianById(polOrIdOrName)?.name || polOrIdOrName));
      const clean = cleanPolDisplayName(rawName);
      const cNorm = normPolName(clean);
      const notes = [];
      let pmResigned = false;
      const wasTechnicalGov = Boolean(game.isTechnicalGov);

      // 1. Dimissioni da Segretario Nazionale di partito
      const secEntry = blocking.find(b => b.type === 'secretary');
      if (secEntry) {
        const pt = (game.parties || []).find(x => x.id === secEntry.partyId);
        if (pt) {
          let newSec = selectBestPartyLeaderCandidate(pt.id, {
            excludeNames: [clean],
            role: 'secretary',
            fallbackGenerator: (pid, o) => generateNewPolitician(pid, o)
          });
          if (!newSec && pt.wingLeader && normPolName(pt.wingLeader) !== cNorm) {
            newSec = POLITICIANS.find(p => normPolName(p.name) === normPolName(pt.wingLeader) && isPoliticianActive(p, { excludePlayer: true })) || null;
          }
          if (!newSec) {
            newSec = generateNewPolitician(pt.id, { pushToRoster: true, minAge: 42, maxAge: 58 });
          }
          if (newSec) {
            const newSecName = newSec.name;
            pt.leader = newSecName;
            pt.leaderAge = getPoliticianAge(newSec);
            pt.leaderTrust = 78;
            syncPartyNameWithLeader(pt, pt.leader);
            if (pt.wingLeader && normPolName(pt.wingLeader) === normPolName(newSecName)) {
              const altWing = selectBestPartyLeaderCandidate(pt.id, { excludeNames: [clean, newSecName], role: 'wing' });
              pt.wingLeader = altWing ? altWing.name : '';
              pt.wingAge = altWing ? getPoliticianAge(altWing) : null;
            }
            if (isPlayerTarget) {
              game.partyRole = 'member';
              if (pt.wingLeader && normPolName(pt.wingLeader) === cNorm) {
                const altWing = selectBestPartyLeaderCandidate(pt.id, { excludeNames: [clean, newSecName], role: 'wing' });
                pt.wingLeader = altWing ? altWing.name : '';
                pt.wingAge = altWing ? getPoliticianAge(altWing) : null;
              }
            }
            recordPoliticianHistory(clean, `Rassegna le dimissioni da Segretario Nazionale di ${pt.short} per candidarsi al Quirinale`, `Segretario Nazionale ${pt.short}`);
            recordPoliticianHistory(newSecName, `Subentra come Segretario Nazionale di ${pt.short} dopo le dimissioni di ${clean} per la corsa al Colle`, `Segretario Nazionale ${pt.short}`);
            const msg = `🏛️ <strong>Corsa al Quirinale — Dimissioni di partito:</strong> <strong>${clean}</strong> lascia la Segreteria Nazionale di <strong>${pt.name} (${pt.short})</strong> per correre al Colle. <strong>${newSecName}</strong> assume la guida del partito.`;
            notes.push(msg);
            addFeed(msg, 'info');
          }
        }
      }

      // 2. Dimissioni da Vicepresidente del Consiglio e da eventuali Ministeri (senza aprire crisi di governo)
      if (Array.isArray(game.vicePremiers)) {
        game.vicePremiers = game.vicePremiers.filter(vid => {
          if (isPlayerTarget && vid === 'player_leader_pol') return false;
          const vp = getPoliticianById(vid);
          return vp ? normPolName(vp.name) !== cNorm : true;
        });
      }
      const minEntries = blocking.filter(b => b.type === 'minister');
      if (minEntries.length > 0 && game.cabinet) {
        const govIds = (game.parties || []).filter(pt => pt.inGov).map(pt => pt.id);
        for (const me of minEntries) {
          const mId = me.ministryId;
          const holder = game.cabinet[mId];
          if (!holder || normPolName(holder.name) !== cNorm) continue;
          const mObj = MINISTRIES.find(x => x.id === mId);
          const mLabel = mObj ? mObj.name.split(' (')[0] : mId;
          const prevPid = holder.partyId || (isPlayerTarget ? game.playerPartyId : null);
          let subMin = POLITICIANS.find(p => prevPid && prevPid !== 'ind' && getEffectivePoliticianPartyId(p) === prevPid && isPoliticianActive(p, { excludePlayer: true }) && normPolName(p.name) !== cNorm && !getPersonCurrentOffice(p.name))
            || POLITICIANS.find(p => govIds.includes(getEffectivePoliticianPartyId(p)) && isPoliticianActive(p, { excludePlayer: true }) && normPolName(p.name) !== cNorm && !getPersonCurrentOffice(p.name))
            || POLITICIANS.find(p => getEffectivePoliticianPartyId(p) === 'tech' && isPoliticianActive(p, { excludePlayer: true }) && normPolName(p.name) !== cNorm && !getPersonCurrentOffice(p.name));
          if (!subMin) {
            subMin = generateNewPolitician(prevPid && prevPid !== 'ind' ? prevPid : 'tech', { pushToRoster: true, minAge: 42, maxAge: 62 });
          }
          game.cabinet[mId] = subMin;
          recordPoliticianHistory(clean, `Rassegna le dimissioni da Ministro (${mLabel}) per candidarsi al Quirinale`, `Ministro ${mLabel}`);
          recordPoliticianHistory(subMin.name, `Subentra come Ministro (${mLabel}) dopo le dimissioni di ${clean} per la corsa al Colle`, `Ministro ${mLabel}`);
          const msg = `📜 <strong>Rimpasto tecnico per il Quirinale:</strong> <strong>${clean}</strong> lascia il dicastero <strong>${mLabel}</strong> per candidarsi al Colle; subentra <strong>${subMin.name}</strong>.`;
          notes.push(msg);
          addFeed(msg, 'info');
        }
      }

      // 3. Dimissioni da Presidente del Consiglio (solo Giocatore; i Premier IA in carica non si dimettono al buio)
      if (blocking.some(b => b.type === 'pm') && isPlayerTarget) {
        resignPlayerOffice('pm');
        pmResigned = true;
        const msg = `🏛️ <strong>Dimissioni a Palazzo Chigi per il Colle:</strong> <strong>${clean}</strong> rimette il mandato di Presidente del Consiglio per candidarsi alla Presidenza della Repubblica. Il governo resta in carica per gli affari correnti.`;
        notes.push(msg);
        addFeed(msg, 'warn');
        if (duringActiveBallot) {
          game._queuedPostQuirinaleConsultations = {
            origin: 'crisis',
            fallenPM: clean,
            wasTechnicalGov,
            pmResignedVoluntarily: true
          };
        } else if (!deferConsultations) {
          runQuirinaleConsultationsFlow({
            origin: 'crisis',
            fallenPM: clean,
            wasTechnicalGov,
            pmResignedVoluntarily: true
          });
        }
      }

      enforceSingleOfficeRule();
      syncAllPoliticianCareersWithCurrentState();
      return { resigned: true, pmResigned, wasTechnicalGov, notes };
    }

function evaluateRareAiStepDownForQuirinale(candidatePool, college, enrichCandidate, seenNorms) {
      if (game.stateForm === 'presidenziale') return null;
      const top2Ids = new Set([...(game.parties || [])].sort((a, b) => (b.poll || 0) - (a.poll || 0)).slice(0, 2).map(p => p.id));
      const totalElectors = Math.max(1, college?.totalElectors || 458);
      const pmNorm = normPolName(game.currentPM || '');

      const eligible = [];
      for (const pol of POLITICIANS) {
        if (!pol || pol.isPlayer) continue;
        if (!isEligibleForPresident(pol)) continue;
        const n = normPolName(pol.name);
        if (!n || seenNorms.has(n) || n === pmNorm) continue;
        const blocking = getQuirinaleCandidacyBlockingOffices(pol);
        if (blocking.length === 0 || blocking.some(b => b.type === 'pm')) continue;

        const age = getPoliticianAge(pol);
        const clout = getPoliticianReputation(pol);
        const comp = pol.comp || 70;
        if (age < 66 || clout < 64 || comp < 84) continue;

        const secEntry = blocking.find(b => b.type === 'secretary');
        if (secEntry) {
          const pt = (game.parties || []).find(p => p.id === secEntry.partyId);
          if (!pt) continue;
          const isTop2 = top2Ids.has(pt.id) || (pt.poll || 0) >= 16.0;
          if (isTop2 && (pt.leaderTrust ?? 75) > 58 && age < 72) continue;
          const otherActiveCadres = POLITICIANS.filter(x =>
            !x.isPlayer && normPolName(x.name) !== n &&
            getEffectivePoliticianPartyId(x) === pt.id &&
            isPoliticianActive(x, { excludePlayer: true })
          ).length;
          if (otherActiveCadres < 2) continue;
        }

        const polIdeo = pol.compass?.ideoScore ?? getPartyIdeoScore((game.parties || []).find(p => p.id === getEffectivePoliticianPartyId(pol))) ?? 2.0;
        // Verifica se l'area politica del candidato + centro copre >= 42% dei Grandi Elettori
        let areaElectors = 0;
        const isLeft = polIdeo < 1.75;
        const isRight = polIdeo > 2.25;
        (college?.parliamentBlocs || []).forEach(p => {
          const pIdeo = getPartyIdeoScore(p);
          if ((isLeft && pIdeo <= 2.25) || (isRight && pIdeo >= 1.75) || (!isLeft && !isRight && pIdeo >= 1.4 && pIdeo <= 2.6)) {
            areaElectors += (p.seats || 0);
          }
        });
        (college?.regionalDelegations || []).forEach(del => {
          const dIdeo = del.ideo ?? 2.0;
          if ((isLeft && dIdeo <= 2.25) || (isRight && dIdeo >= 1.75) || (!isLeft && !isRight && dIdeo >= 1.4 && dIdeo <= 2.6)) {
            areaElectors += (del.votes || 0);
          }
        });
        if ((areaElectors / totalElectors) < 0.42) continue;

        // Non serve dimettersi se esiste già uno statista super partes >= 90 nella stessa fascia ideologica
        const hasStrongSuperPartes = candidatePool.some(c =>
          !c.isOutgoingPresident && (c.partisanshipLoad || 0) === 0 &&
          (c.statesmanship || 0) >= 90 && Math.abs((c.idealIdeo ?? 2.0) - polIdeo) <= 0.45
        );
        if (hasStrongSuperPartes) continue;

        eligible.push({ pol, polIdeo, score: clout + comp + age * 0.3 });
      }

      if (eligible.length === 0) return null;
      // Tetto assoluto: max 1 dimissione IA per elezione presidenziale con probabilità 0.25
      if (Math.random() >= 0.25) return null;

      eligible.sort((a, b) => b.score - a.score);
      const chosen = eligible[0].pol;
      const res = resignBlockingOfficesForQuirinaleRun(chosen, { duringActiveBallot: true });
      if (!res.resigned) return null;
      chosen.isStatesperson = true;
      seenNorms.add(normPolName(chosen.name));
      const effPid = getEffectivePoliticianPartyId(chosen);
      const ptObj = (game.parties || []).find(pt => pt.id === effPid);
      const indMeta = !ptObj ? getIndependentIdeologyMeta(chosen) : null;
      const cand = enrichCandidate({
        id: chosen.id,
        name: chosen.name,
        partyId: effPid,
        region: chosen.region || null,
        partyBadge: ptObj ? `Esponente (${ptObj.short})` : `${indMeta.fullLabel} (${indMeta.shortBadge})`,
        area: ptObj ? `${ptObj.name} (${ptObj.short})` : indMeta.fullLabel,
        idealIdeo: chosen.compass?.ideoScore ?? eligible[0].polIdeo,
        trust: Math.max(76, Math.min(92, Math.round(getPoliticianReputation(chosen) * 0.45 + (chosen.comp || 85) * 0.45 + 12))),
        isOutgoingPresident: false,
        termsAlreadyServed: 0,
        desc: chosen.bio || `${chosen.name}, figura di spicco dimessasi dalle cariche esecutive/di partito per correre al Quirinale.`
      });
      candidatePool.push(cand);
      return cand;
    }

export function quirinaleCampaignAction() {
      if (game.isImprisoned || game.isRetired || game.inExile) return;
      if (!isEligibleForPresident('player_leader_pol')) {
        notifyGame('❌ Art. 84 Cost.: per promuovere colloqui verso il Quirinale occorre avere almeno 50 anni e godere dei diritti civili e politici.');
        return;
      }
      if (game.ap < 18) { notifyGame('Servono 18 ⚡ per svolgere i colloqui istituzionali coi capigruppo e i delegati regionali!'); return; }
      if ((game.quirinalePlayerCampaignBoost || 0) >= 9.0) {
        notifyGame('ℹ️ Hai già completato il giro massimo di colloqui istituzionali per questa elezione del Quirinale.');
        return;
      }
      const executeCampaign = () => {
        if (!useTurnAction('quirinale_campaign', 'Colloqui istituzionali Quirinale')) return false;
        game.ap -= 18;
        const gain = getPoliticianReputation(game.leader) >= 75 ? 4.5 : (getPoliticianReputation(game.leader) >= 55 ? 2.8 : 1.4);
        game.quirinalePlayerCampaignBoost = +(Math.min(10, (game.quirinalePlayerCampaignBoost || 0) + gain)).toFixed(1);
        if (game.activeQuirinaleElection?.momentumMap) {
          game.activeQuirinaleElection.momentumMap['player_cand'] = (game.activeQuirinaleElection.momentumMap['player_cand'] || 0) + gain;
        }
        addFeed(`🏛️ <strong>Colloqui di garanzia verso il Quirinale:</strong> <strong>${game.leader.name}</strong> incontra i capigruppo parlamentari e i delegati regionali per illustrare il proprio profilo istituzionale (+${gain} peso negoziale nei prossimi scrutini).`, 'ok');
        updateAllUI();
        return true;
      };

      const blocking = getQuirinaleCandidacyBlockingOffices('player_leader_pol');
      if (blocking.length > 0) {
        const labels = blocking.map(b => b.label).join(' e ');
        const hasPm = blocking.some(b => b.type === 'pm');
        openModal(
          '🏛️ Incompatibilità per la corsa al Quirinale',
          `<div style="font-size:13px; line-height:1.6; color:var(--text);">
            Per avviare i colloqui e proporti come candidato alla <strong>Presidenza della Repubblica</strong> devi prima lasciare gli incarichi di parte e di governo attualmente ricoperti:<br><br>
            ${blocking.map(b => `• <strong>${b.label}</strong>`).join('<br>')}<br><br>
            ${hasPm ? '<span style="color:var(--warn);">⚠️ Dimettendoti da Presidente del Consiglio si aprirà una crisi di governo con consultazioni immediate.</span><br>' : 'La segreteria del partito e gli eventuali dicasteri saranno riassegnati immediatamente senza crisi di governo.'}
          </div>`,
          [
            {
              label: `📜 Rassegna le dimissioni da ${labels} e avvia i Colloqui (18 ⚡)`,
              fn: () => {
                closeModal();
                const res = resignBlockingOfficesForQuirinaleRun('player_leader_pol', { duringActiveBallot: false, deferConsultations: true });
                executeCampaign();
                if (res.pmResigned) {
                  runQuirinaleConsultationsFlow({
                    origin: 'crisis',
                    fallenPM: game.leader.name,
                    wasTechnicalGov: res.wasTechnicalGov,
                    pmResignedVoluntarily: true
                  });
                }
              }
            },
            {
              label: 'Annulla (resta nelle cariche attuali)',
              fn: () => closeModal()
            }
          ]
        );
        return;
      }
      executeCampaign();
    }

    /* DIRETTIVE 2 & 3 (1.9.9.3): ELEZIONE DEL PRESIDENTE DELLA REPUBBLICA (ARTT. 83–85 COST.) — 458 GRANDI ELETTORI, REPUTAZIONE ISTITUZIONALE E RIELEGGIBILITÀ */
export function openQuirinaleBallotModal(ballotNum = 1) {
      if (game.inExile) {
        notifyGame("❌ Sei in esilio ALL'ESTERO:\nUn latitante in esilio non può candidarsi al Quirinale né partecipare al voto dei Grandi Elettori!");
        return;
      }
      const player = getP();
      const college = buildQuirinaleElectoralCollege();
      const totalElectors = college.totalElectors;
      const quorum = getQuirinaleQuorum(ballotNum, totalElectors);
      const myIdeo = game.leader?.compass?.ideoScore ?? game.leader?.personalIdeo ?? getPartyIdeoScore(player);
      const isPlayerOutgoingPres = college.playerElectorRole === 'outgoing_president';
      const isExtraParliamentary = college.playerControlledElectors === 0 && !isPlayerOutgoingPres;

      // Verifica se il Presidente uscente è vivo e in carica a scadenza naturale (non morto/dimesso né supplente temporaneo)
      const presIsSupplente = isActingPresidentSupplente(game.president);
      const outgoingPresName = presIsSupplente ? null : (game.president?.name || null);
      const outgoingPresPol = outgoingPresName ? POLITICIANS.find(x => normPolName(x.name) === normPolName(outgoingPresName)) : null;
      const outgoingIsAliveAndNatural = Boolean(
        outgoingPresName &&
        !presIsSupplente &&
        isEligibleForPresident(outgoingPresPol || outgoingPresName)
      );

      const enrichCandidate = (raw) => {
        const st = computeInstitutionalStatesmanship(raw);
        return {
          ...raw,
          age: raw.isPlayer ? getPoliticianAge(game.leader) : getPoliticianAge(raw.id || raw.name),
          statesmanship: st.statesmanship,
          pmCount: st.pmCount,
          partisanshipLoad: st.partisanshipLoad,
          sharedGovPartyShorts: Array.from(st.sharedGovPartyShorts),
          governedRegions: Array.from(st.governedRegions)
        };
      };

      const seenNorms = new Set();
      const candidatePool = [];

      // 1. Figure super partes da PRES_CANDIDATES (eleggibili ex Art. 84: vivi, >= 50 anni, nessuna carica ostativa attiva)
      PRES_CANDIDATES.forEach(pc => {
        const linkedPol = POLITICIANS.find(x => normPolName(x.name) === normPolName(pc.name));
        if (!isEligibleForPresident(linkedPol || pc)) return;
        if (linkedPol && getQuirinaleCandidacyBlockingOffices(linkedPol).length > 0) return;
        const n = normPolName(pc.name);
        if (!n || seenNorms.has(n)) return;
        seenNorms.add(n);
        const isOut = Boolean(outgoingIsAliveAndNatural && normPolName(outgoingPresName) === n);
        candidatePool.push(enrichCandidate({
          id: linkedPol?.id || pc.id,
          name: pc.name,
          partyId: linkedPol ? getEffectivePoliticianPartyId(linkedPol) : 'tech',
          region: linkedPol?.region || null,
          partyBadge: pc.area || 'Personalità neutrale',
          area: pc.area || 'Personalità neutrale',
          idealIdeo: pc.idealIdeo ?? linkedPol?.compass?.ideoScore ?? 2.0,
          trust: Math.max(78, Math.min(92, Math.round(pc.trust || 84))),
          isPresetStatesperson: true,
          isOutgoingPresident: isOut,
          termsAlreadyServed: getPersonPresidentialTermsServed(pc.name),
          desc: pc.desc || linkedPol?.bio || `${pc.name}, personalità di garanzia della Repubblica.`
        }));
      });

      // 2. Statisti, giuristi, Presidenti d'Aula e senior dal roster POLITICIANS (escluso chi ricopre cariche ostative)
      POLITICIANS.forEach(pol => {
        if (pol.isPlayer) return;
        if (!isEligibleForPresident(pol)) return;
        if (getQuirinaleCandidacyBlockingOffices(pol).length > 0) return;
        const n = normPolName(pol.name);
        if (!n || seenNorms.has(n)) return;
        const effPid = getEffectivePoliticianPartyId(pol);
        const isTopInst = (effPid === 'tech' || effPid === 'ind' || pol.isStatesperson || normPolName(game.senateSpeaker?.name) === n || normPolName(game.chamberSpeaker?.name) === n);
        const isSeniorParty = !isTopInst && getPoliticianReputation(pol) >= 63 && getPoliticianAge(pol) >= 56;
        if (!isTopInst && !isSeniorParty) return;
        if (isTopInst && getPoliticianReputation(pol) < 58 && (pol.comp || 75) < 82 && !pol.isStatesperson && (!outgoingPresName || normPolName(outgoingPresName) !== n)) return;
        seenNorms.add(n);
        const ptObj = (game.parties || []).find(pt => pt.id === effPid);
        const indMeta = !ptObj ? getIndependentIdeologyMeta(pol) : null;
        const isOut = Boolean(outgoingIsAliveAndNatural && normPolName(outgoingPresName) === n);
        candidatePool.push(enrichCandidate({
          id: pol.id,
          name: pol.name,
          partyId: effPid,
          region: pol.region || null,
          partyBadge: ptObj ? `${pol.role || 'Esponente'} (${ptObj.short})` : `${indMeta.fullLabel} (${indMeta.shortBadge})`,
          area: ptObj ? `${ptObj.name} (${ptObj.short})` : indMeta.fullLabel,
          idealIdeo: pol.compass?.ideoScore ?? 2.0,
          trust: Math.max(75, Math.min(92, Math.round(getPoliticianReputation(pol) * 0.45 + (pol.comp || 82) * 0.45 + 12))),
          isOutgoingPresident: isOut,
          termsAlreadyServed: getPersonPresidentialTermsServed(pol.name),
          desc: pol.bio || `${pol.name}, personalità istituzionale della Repubblica.`
        }));
      });

      // 2b. Se dopo molti decenni il pool super partes in età attiva (<= 84a) è ridotto, genera giuristi/economisti emeriti competitivi
      const activeAgeSuperPartes = candidatePool.filter(c => c.partisanshipLoad === 0 && (c.age || 70) <= 84);
      if (activeAgeSuperPartes.length < 6) {
        const needed = 6 - activeAgeSuperPartes.length;
        const curY = game.date.getFullYear();
        const emRoles = [
          { role: 'Presidente Emerito della Corte Costituzionale', hist: [`Presidente della Corte Costituzionale (${curY - 5}–${curY - 1})`, `Ministro della Giustizia (${curY - 12}–${curY - 9})`] },
          { role: 'Ex Governatore della Banca d\'Italia', hist: [`Governatore della Banca d'Italia (${curY - 6}–${curY - 1})`, `Ministro dell'Economia e delle Finanze (${curY - 13}–${curY - 10})`] },
          { role: 'Ex Presidente del Senato e Costituzionalista', hist: [`Presidente del Senato della Repubblica (${curY - 8}–${curY - 3})`] }
        ];
        for (let k = 0; k < needed; k++) {
          const tpl = emRoles[k % emRoles.length];
          const emerito = generateNewPolitician('tech', { pushToRoster: true, minAge: 63, maxAge: 77 });
          emerito.partyId = 'tech';
          emerito.isStatesperson = true;
          emerito.role = tpl.role;
          emerito.reputation = 64 + Math.floor(Math.random() * 7);
          emerito.comp = 88 + Math.floor(Math.random() * 7);
          emerito.history = [...tpl.hist];
          const indM = getIndependentIdeologyMeta(emerito);
          candidatePool.push(enrichCandidate({
            id: emerito.id,
            name: emerito.name,
            partyId: 'tech',
            region: emerito.region || null,
            partyBadge: `${emerito.role} — ${indM.fullLabel}`,
            area: indM.fullLabel,
            idealIdeo: emerito.compass?.ideoScore ?? (k % 3 === 0 ? 1.55 : (k % 3 === 1 ? 2.0 : 2.45)),
            trust: 84 + (k % 5),
            isOutgoingPresident: false,
            termsAlreadyServed: 0,
            desc: `${emerito.name}, ${emerito.role.toLowerCase()} di profilo istituzionale.`
          }));
        }
      }

      // 3. Garantisci presenza esplicita del Presidente IA uscente nel pool (Direttiva 3: rieleggibilità costituzionale)
      let outgoingAICand = null;
      if (outgoingIsAliveAndNatural && !game.president.isPlayer) {
        const outNorm = normPolName(outgoingPresName);
        const outTerms = Number(game.president.termsServed) || 1;
        const outTermBadge = outTerms >= 2
          ? `Presidente uscente (già ${outTerms}° mandato · ⚠️ CANDIDATURA AL ${outTerms + 1}° MANDATO ECCEZIONALE)`
          : `Presidente uscente (1° mandato · candidato al 2° mandato)`;
        const outExtraNote = outTerms >= 2
          ? ` Nessun limite legale in Costituzione, ma un ${outTerms + 1}° settennato è un evento storico straordinario possibile solo con fiducia altissima (≥ 88%) e stallo prolungato dell'Aula.`
          : '';
        outgoingAICand = candidatePool.find(c => normPolName(c.name) === outNorm) || null;
        if (!outgoingAICand) {
          const outIndMeta = getPresidentIdeologyMeta(outgoingPresPol || outgoingPresName);
          outgoingAICand = enrichCandidate({
            id: outgoingPresPol?.id || 'outgoing_pres_cand',
            name: outgoingPresName,
            partyId: 'ind',
            region: outgoingPresPol?.region || null,
            partyBadge: `${outTermBadge} · ${outIndMeta.shortBadge}`,
            area: outIndMeta.fullLabel,
            idealIdeo: outgoingPresPol?.compass?.ideoScore ?? 2.0,
            trust: Math.max(50, Math.min(98, Math.round(game.president.trust || 82))),
            isOutgoingPresident: true,
            termsAlreadyServed: outTerms,
            desc: `Capo dello Stato uscente (${outIndMeta.fullLabel}) al termine del ${outTerms}° settennato (Fiducia: ${game.president.trust || 80}%).${outExtraNote}`
          });
        } else {
          const outIndMeta = getPresidentIdeologyMeta(outgoingPresPol || outgoingPresName);
          outgoingAICand.isOutgoingPresident = true;
          outgoingAICand.termsAlreadyServed = outTerms;
          outgoingAICand.trust = Math.max(50, Math.min(98, Math.round(game.president.trust || outgoingAICand.trust || 82)));
          outgoingAICand.area = outIndMeta.fullLabel;
          outgoingAICand.partyBadge = `${outTermBadge} · ${outIndMeta.shortBadge}`;
          outgoingAICand.desc = `Capo dello Stato uscente (${outIndMeta.fullLabel}) al termine del ${outTerms}° settennato (Fiducia: ${game.president.trust || 80}%).${outExtraNote}`;
        }
      }

      const weightedPick = (arr, k) => {
        const pool = [...arr];
        const out = [];
        while (pool.length > 0 && out.length < k) {
          const weights = pool.map(c => Math.max(1, (c.statesmanship || 70) - 52 + Math.random() * 14));
          const sumW = weights.reduce((s, w) => s + w, 0);
          let r = Math.random() * sumW;
          let pickIdx = 0;
          for (let i = 0; i < pool.length; i++) {
            r -= weights[i];
            if (r <= 0) { pickIdx = i; break; }
          }
          out.push(pool.splice(pickIdx, 1)[0]);
        }
        return out;
      };

      if (ballotNum === 1 || !game.activeQuirinaleElection || !Array.isArray(game.activeQuirinaleElection.candidates) || game.activeQuirinaleElection.candidates.length === 0) {
        // Direttiva B.4 (1.12): al 1° scrutinio valuta al massimo 1 rara dimissione preventiva di un veterano IA (prob. 25%)
        const steppedDownAiCand = (ballotNum === 1 && !game.activeQuirinaleElection)
          ? evaluateRareAiStepDownForQuirinale(candidatePool, college, enrichCandidate, seenNorms)
          : null;
        const nonOutPool = candidatePool.filter(c => !c.isOutgoingPresident);
        const leftBand = nonOutPool.filter(c => c.idealIdeo <= 1.75);
        const centerBand = nonOutPool.filter(c => c.idealIdeo > 1.75 && c.idealIdeo < 2.25);
        const rightBand = nonOutPool.filter(c => c.idealIdeo >= 2.25);
        const chosen = [
          ...weightedPick(leftBand, 3),
          ...weightedPick(centerBand, 3),
          ...weightedPick(rightBand, 2)
        ];
        if (steppedDownAiCand && !chosen.some(c => c.id === steppedDownAiCand.id)) {
          chosen.push(steppedDownAiCand);
        }
        const chosenIds = new Set(chosen.map(c => c.id));
        const rest = nonOutPool.filter(c => !chosenIds.has(c.id));
        if (chosen.length < 8) chosen.push(...weightedPick(rest, 8 - chosen.length));
        if (outgoingAICand && !chosen.some(c => normPolName(c.name) === normPolName(outgoingAICand.name))) {
          chosen.push(outgoingAICand);
        }
        for (let i = chosen.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [chosen[i], chosen[j]] = [chosen[j], chosen[i]];
        }
        const momentumMap = {};
        chosen.forEach(c => {
          momentumMap[c.id] = +(Math.random() * 13 - 6.5).toFixed(2);
        });
        const plStPreview = computeInstitutionalStatesmanship({ isPlayer: true, name: game.leader.name });
        const plClimateMin = plStPreview.statesmanship >= 89 ? -3.0 : -7.5;
        const plClimateSpan = plStPreview.statesmanship >= 89 ? 8.0 : 13.0;
        momentumMap['player_cand'] = +((Math.random() * plClimateSpan + plClimateMin) + (Number(game.quirinalePlayerCampaignBoost) || 0)).toFixed(2);
        game.activeQuirinaleElection = {
          candidates: chosen,
          momentumMap,
          prevVotes: {},
          coalTargets: {},
          playerDeclinedIncumbent: false
        };
      }

      const qState = game.activeQuirinaleElection;
      // Arricchisci sempre (compatibilità salvataggi 1.9.9.2 caricati a metà scrutinio)
      const baseCandidates = qState.candidates
        .filter(c => isEligibleForPresident(POLITICIANS.find(x => x.id === c.id) || c))
        .map(c => enrichCandidate(c));
      if (outgoingAICand && !baseCandidates.some(c => normPolName(c.name) === normPolName(outgoingAICand.name))) {
        baseCandidates.push(outgoingAICand);
      }
      qState.candidates = baseCandidates;

      // Candidatura del giocatore (Art. 84 Cost. + Direttiva B.3: nessuna carica ostativa Segretario/Premier/Vicepremier/Ministro)
      const playerBlockingOffices = getQuirinaleCandidacyBlockingOffices('player_leader_pol');
      const canPlayerCandidate = isEligibleForPresident('player_leader_pol') && playerBlockingOffices.length === 0 && !(isPlayerOutgoingPres && qState.playerDeclinedIncumbent);
      const plPartyObj = (game.playerPartyId && game.playerPartyId !== 'ind') ? game.parties.find(x => x.id === game.playerPartyId) : null;
      const plIndMeta = !plPartyObj ? getIndependentIdeologyMeta('player_leader_pol') : null;
      const plOutTerms = getPersonPresidentialTermsServed(game.leader?.name);
      const plOutBadge = plOutTerms >= 2
        ? `Presidente uscente (già ${plOutTerms}° mandato · ⚠️ CANDIDATURA AL ${plOutTerms + 1}° MANDATO ECCEZIONALE)`
        : `Presidente uscente (1° mandato · candidato al 2° mandato)`;
      const playerCand = canPlayerCandidate ? enrichCandidate({
        id: 'player_cand',
        name: game.leader.name,
        partyId: plPartyObj ? plPartyObj.id : 'ind',
        region: game.leader.region || null,
        partyBadge: isPlayerOutgoingPres
          ? `${plOutBadge}${plIndMeta ? ` · ${plIndMeta.shortBadge}` : ''}`
          : (plPartyObj ? `${getPlayerPartyRoleLabel(plPartyObj)} (${plPartyObj.short})` : `${plIndMeta.fullLabel} (${plIndMeta.shortBadge})`),
        area: isPlayerOutgoingPres ? (plIndMeta ? plIndMeta.fullLabel : 'Presidente della Repubblica uscente') : (plPartyObj ? plPartyObj.name : plIndMeta.fullLabel),
        idealIdeo: myIdeo,
        trust: isPlayerOutgoingPres ? Math.max(50, game.president.trust || 82) : Math.max(45, getPoliticianReputation(game.leader)),
        isPlayer: true,
        isOutgoingPresident: isPlayerOutgoingPres,
        termsAlreadyServed: isPlayerOutgoingPres ? plOutTerms : 0,
        desc: isPlayerOutgoingPres
          ? (plOutTerms >= 2
            ? `Tua ricandidatura eccezionale al ${plOutTerms + 1}° mandato (Fiducia Colle: ${game.president.trust || 80}%). Possibile solo con fiducia altissima (≥ 88%) e stallo prolungato dell'Aula.`
            : `Tua ricandidatura da Presidente della Repubblica uscente al 2° mandato (Fiducia Colle: ${game.president.trust || 80}%).`)
          : `La tua candidatura al Quirinale (Reputazione: ${getPoliticianReputation(game.leader)}/100).`
      }) : null;

      // POOL UNICO (allCandidates): tutti i blocchi parlamentari e i 58 delegati regionali vedono anche playerCand e outgoingAICand!
      const allCandidates = playerCand
        ? [playerCand, ...baseCandidates.filter(c => normPolName(c.name) !== normPolName(game.leader.name))]
        : baseCandidates;

      // Funzione di utilità U(bloc, cand, t) per blocco parlamentare o delegazione regionale
      const scoreCandForBloc = (bloc, cand, t, coalIdeoOverride = null) => {
        const bIdeo = coalIdeoOverride !== null ? coalIdeoOverride : bloc.ideo;
        const wIdeo = t <= 2 ? 1.45 : (t === 3 ? 1.20 : (t <= 5 ? 0.95 : 0.72));
        const wStat = t <= 2 ? 0.42 : (t === 3 ? 0.62 : (t <= 5 ? 0.85 : 1.05));

        const statTerm = wStat * ((cand.statesmanship - 72) / 14) + ((cand.statesmanship >= 89 && (cand.partisanshipLoad || 0) <= 4 && t <= 2) ? 0.55 : 0);
        const ideoTerm = -wIdeo * Math.abs((cand.idealIdeo ?? 2.0) - bIdeo);

        let relBonus = 0;
        const sameParty = Boolean(bloc.partyId && bloc.partyId !== 'ind' && cand.partyId === bloc.partyId);
        const candPartyObj = cand.partyId && cand.partyId !== 'ind' && cand.partyId !== 'tech' ? game.parties.find(x => x.id === cand.partyId) : null;
        const sameCoal = Boolean(bloc.coalId && bloc.coalId !== 'none' && candPartyObj && candPartyObj.coalId === bloc.coalId);
        if (sameParty) relBonus += 0.95;
        else if (sameCoal) relBonus += 0.70;

        const hasSharedGov = Boolean(bloc.partyShort && Array.isArray(cand.sharedGovPartyShorts) && cand.sharedGovPartyShorts.includes(bloc.partyShort));
        if (hasSharedGov) {
          relBonus += 0.06 + Math.min(0.24, (cand.pmCount || 1) * 0.02);
        } else if ((cand.pmCount || 0) >= 4 && Math.abs((cand.idealIdeo ?? 2.0) - bIdeo) >= 0.55) {
          // Logoramento storico verso blocchi che hanno fatto a lungo opposizione all'ex Premier
          relBonus -= 0.45;
        }
        if (bloc.regId) {
          if (cand.region === bloc.regId || (Array.isArray(cand.governedRegions) && cand.governedRegions.includes(bloc.regId))) {
            relBonus += 0.35;
          }
          if (bloc.isIndependentBloc && (cand.partisanshipLoad || 0) <= 4) {
            relBonus += 0.45;
          }
        }
        if (bloc.partyId && cand.partyId && bloc.partyId !== 'ind' && cand.partyId !== 'ind' && cand.partyId !== 'tech' && getBetrayal(bloc.partyId, cand.partyId)) {
          relBonus -= 1.65;
        }

        let partisanVeto = 0;
        if (!sameParty && !sameCoal && (cand.partisanshipLoad || 0) > 0) {
          partisanVeto = (cand.partisanshipLoad / 10) * (t <= 3 ? 0.95 : 1.25);
        }

        let incumbentMod = 0;
        let suspendPlayerMom = false;
        if (cand.isOutgoingPresident) {
          const termsDone = cand.termsAlreadyServed || 1;
          const pTrust = cand.trust || game.president?.trust || 80;
          if (termsDone >= 2) {
            // Direttiva C.3 (1.12): regola simmetrica IA e Giocatore per il 3°+ mandato eccezionale (< 2% elezioni)
            if (t <= 7) {
              incumbentMod = -6.0;
              if (cand.isPlayer) suspendPlayerMom = true;
            } else if (pTrust < 88) {
              incumbentMod = -4.50;
            } else {
              incumbentMod = -2.45 + 0.42 * Math.min(3, t - 8) + ((pTrust - 88) / 16)
                - Math.max(0, (cand.age || 75) - 85) * 0.12
                - (termsDone > 2 ? (termsDone - 2) * 1.5 : 0);
            }
          } else if (cand.isPlayer) {
            // 2° mandato Giocatore: plausibile come prima
            incumbentMod = -0.75 + ((pTrust - 78) / 28) + (t >= 4 ? Math.min(0.8, (t - 3) * 0.25) : 0);
          } else {
            // 2° mandato IA: plausibile come prima
            if (t <= 3) {
              incumbentMod = -3.20;
            } else if (pTrust < 68) {
              incumbentMod = -2.60;
            } else {
              incumbentMod = -1.35 + 0.45 * Math.min(4, t - 4) + ((pTrust - 80) / 25) - Math.max(0, (cand.age || 75) - 83) * 0.14;
            }
          }
        }

        const prevV = qState.prevVotes?.[cand.id] || 0;
        const prevConv = t === 1 ? 0 : Math.min(1.15, (prevV / totalElectors) * (t >= 4 ? 2.2 : 1.3));
        const mom = suspendPlayerMom ? 0 : Math.max(-1.15, Math.min(1.15, (qState.momentumMap?.[cand.id] || 0) * 0.14));
        const coalTargetBoost = (bloc.coalId && bloc.coalId !== 'none' && qState.coalTargets?.[bloc.coalId] === cand.id && t <= 5) ? 0.55 : 0;
        const lowProfilePenalty = (cand.statesmanship || 60) < 58 ? -((58 - (cand.statesmanship || 60)) * 0.09) : 0;

        return statTerm + ideoTerm + relBonus - partisanVeto + incumbentMod + prevConv + mom + coalTargetBoost + lowProfilePenalty;
      };

      // Stima iniziale per la UI (tutti i blocchi valutano allCandidates)
      const estVotesMap = {};
      const estSupMap = {};
      allCandidates.forEach(c => { estVotesMap[c.id] = 0; estSupMap[c.id] = []; });

      college.parliamentBlocs.forEach(p => {
        if (college.playerElectorRole === 'parliament' && p.id === player.id) return;
        const blocObj = { partyId: p.id, partyShort: p.short, coalId: p.coalId || 'none', ideo: getPartyIdeoScore(p) };
        const best = [...allCandidates].sort((a, b) => scoreCandForBloc(blocObj, b, ballotNum) - scoreCandForBloc(blocObj, a, ballotNum))[0];
        if (best) {
          estVotesMap[best.id] = (estVotesMap[best.id] || 0) + p.seats;
          estSupMap[best.id].push(p.short);
        }
      });
      college.regionalDelegations.forEach(del => {
        if (del.isPlayerControlled) return;
        const best = [...allCandidates].sort((a, b) => scoreCandForBloc(del, b, ballotNum) - scoreCandForBloc(del, a, ballotNum))[0];
        if (best) estVotesMap[best.id] = (estVotesMap[best.id] || 0) + del.votes;
      });

      const electWinner = (winnerCand, votes, noteTxt = '') => {
        game.activeQuirinaleElection = null;
        game.quirinalePlayerCampaignBoost = 0;
        const prevPresName = game.president?.name;
        const prevWasSupplente = isActingPresidentSupplente(game.president);
        const priorTerms = getPersonPresidentialTermsServed(winnerCand.name);
        const isReelected = priorTerms > 0;
        if (prevPresName && !prevWasSupplente && !isReelected) {
          if (!Array.isArray(game.pastPresidents)) game.pastPresidents = [];
          if (!game.pastPresidents.includes(prevPresName)) game.pastPresidents.push(prevPresName);
        }
        const newTermsServed = priorTerms + 1;
        game.president.name = winnerCand.name;
        game.president.age = winnerCand.age;
        game.president.endDate = new Date(game.date.getFullYear() + 7, game.date.getMonth(), game.date.getDate());
        game.president.trust = winnerCand.trust || 85;
        game.president.isPlayer = !!winnerCand.isPlayer;
        game.president.isSupplente = false;
        delete game.president.supplenteFor;
        delete game.president.supplenzaStartDateStr;
        game.president.termsServed = newTermsServed;
        const vacNotes = vacateOfficesForPresident(winnerCand.name) || [];
        vacNotes.forEach(note => addFeed(note, 'info'));
        const electedPresMeta = getPresidentIdeologyMeta(winnerCand.isPlayer ? 'player_leader_pol' : winnerCand.name);
        game.president.indArea = electedPresMeta.areaKey || null;
        game.president.area = electedPresMeta.fullLabel;
        registerNewPresidentTerm({ name: winnerCand.name, area: electedPresMeta.fullLabel, termNumber: newTermsServed });
        if (winnerCand.isPlayer) {
          game.presTermsServed = (game.presTermsServed || 0) + 1;
        }
        if (winnerCand.id === 'draghi' || winnerCand.id === 'draghi_p') game.spread = Math.max(65, game.spread - 22);

        const mandateTag = isReelected ? `Rieletto Presidente della Repubblica Italiana (${newTermsServed}° mandato, ${ballotNum}° scrutinio, ${votes} voti)` : `Eletto Presidente della Repubblica Italiana (${ballotNum}° scrutinio, ${votes} voti)`;
        recordPoliticianHistory(winnerCand.name, mandateTag, 'Presidente della Repubblica');

        if (winnerCand.isPlayer) {
          game.president.isPlayer = true;
          game.partyRole = 'president_rep';
          game.playerPartyId = 'ind';
          adjustPlayerReputation(isReelected ? 5 : 5, isReelected ? 'Rielezione al Quirinale' : 'Elezione al Quirinale');
          addFeed(`👑 <strong>${isReelected? `STORICA RIELEZIONE (${newTermsServed}° MANDATO)` : 'STORICA FUMATA BIANCA'} AL ${ballotNum}° SCRUTINIO (${votes}/${totalElectors} voti)!</strong> <strong>${game.leader.name}</strong> (${electedPresMeta.fullLabel}) è ${isReelected ? 'rieletto' : 'eletto'} <strong>Presidente della Repubblica Italiana</strong>!`, 'ok');
          setTicker(`HABEMUS PRAESIDENTEM: ${game.leader.name} (${electedPresMeta.fullLabel}) ${isReelected ? `rieletto (${newTermsServed}° mandato)` : 'eletto'} Presidente della Repubblica con ${votes} voti!`);
        } else {
          addFeed(`🔔 <strong>${isReelected? `RIELEZIONE AL QUIRINALE (${newTermsServed}° MANDATO)` : 'FUMATA BIANCA'} AL ${ballotNum}° SCRUTINIO (${votes}/${totalElectors} voti)!</strong> <strong>${winnerCand.name} (${winnerCand.age}a, ${electedPresMeta.fullLabel})</strong> è ${isReelected ? 'rieletto' : 'eletto'} Presidente della Repubblica! ${noteTxt}`, 'ok');
          setTicker(`QUIRINALE: ${winnerCand.name} (${electedPresMeta.fullLabel}) ${isReelected ? `rieletto (${newTermsServed}° mandato)` : 'eletto'} al ${ballotNum}° scrutinio (${votes} voti)!`);
        }
        syncAllPoliticianCareersWithCurrentState();
        document.getElementById('mTag').textContent = `HABEMUS PRAESIDENTEM • ${ballotNum}° SCRUTINIO (${votes} VOTI SU ${totalElectors})`;
        openModal(`👑 ${isReelected? `Rielezione al Quirinale (${newTermsServed}° Mandato)` : 'Fumata Bianca a Montecitorio'}: ${winnerCand.name}!`,
          `<div style="font-size:13px; line-height:1.6; color:var(--text);">
            La campana di Montecitorio suona a distesa: al <strong>${ballotNum}° scrutinio</strong> il Parlamento in seduta comune e i delegati regionali hanno ${isReelected ? `<strong>rieletto per un ${newTermsServed}° mandato settennale</strong>` : 'eletto'} <strong>${winnerCand.name} (${winnerCand.age} anni)</strong> <strong>Presidente della Repubblica Italiana</strong> con <strong>${votes} voti</strong> su ${totalElectors} Grandi Elettori (quorum richiesto: ${quorum}).<br><br>
            • <strong>Collocazione Ideologica:</strong> <strong style="color:${electedPresMeta.readableColor};">${electedPresMeta.fullLabel} (${electedPresMeta.shortBadge})</strong> · Indice Statista: <strong>${winnerCand.statesmanship}/99</strong><br>
            • <strong>Mandato Settennale:</strong> fino al <strong>${fmtDate(game.president.endDate)}</strong><br>
            ${winnerCand.isPlayer ? `<div style="margin-top:8px; padding:8px 10px; background:rgba(234,179,8,0.14); border:1px solid var(--gold); border-radius:8px; color:var(--gold-lt); font-weight:700;">👑 Hai giurato fedeltà alla Costituzione davanti alle Camere riunite: esercita le prerogative super partes del Colle nella scheda <em>Emiciclo & Quirinale</em>!</div>` : ''}
          </div>`,
          [{ label: "🇮🇹 Assisti al Giuramento e al Saluto dei Corazzieri", fn: () => {
            closeModal();
            updateAllUI();
            if (game._queuedPremierCessationEvent) {
              const qPm = game._queuedPremierCessationEvent;
              game._queuedPremierCessationEvent = null;
              openPremierCessationAnnouncementModal(qPm);
            } else if (game._queuedPostQuirinaleConsultations) {
              const qCons = game._queuedPostQuirinaleConsultations;
              game._queuedPostQuirinaleConsultations = null;
              runQuirinaleConsultationsFlow(qCons);
            }
          } }]
        );
        updateAllUI();
      };

      const executeQuirinaleSecretScrutiny = (playerVotedCandOrNull, declineIncumbentFlag = false) => {
        if (declineIncumbentFlag && isPlayerOutgoingPres) {
          qState.playerDeclinedIncumbent = true;
        }
        const activeCands = (isPlayerOutgoingPres && qState.playerDeclinedIncumbent)
          ? allCandidates.filter(c => !c.isPlayer)
          : allCandidates;

        const cand = playerVotedCandOrNull;
        if (isExtraParliamentary && cand && !cand.isPlayer && ballotNum === 1) {
          const momBoost = (getPoliticianReputation(game.leader) >= 75 ? 1.2 : 0.5);
          if (!qState.momentumMap) qState.momentumMap = {};
          qState.momentumMap[cand.id] = Math.min(12, (qState.momentumMap[cand.id] || 0) + momBoost);
        }

        const candidateVotes = {};
        activeCands.forEach(c => { candidateVotes[c.id] = 0; });
        let blankVotes = 0;

        // 1. Voti direttamente controllati dal giocatore (parlamento o delegati regionali del Governatore)
        if (college.playerControlledElectors > 0) {
          if (cand && candidateVotes[cand.id] !== undefined) {
            candidateVotes[cand.id] += college.playerControlledElectors;
          } else {
            blankVotes += college.playerControlledElectors;
          }
        }

        // 2. Pool convergente dal 4° scrutinio: top-3 per voti precedenti + statisti >= 86 super partes + Presidente uscente (se 1° mandato, oppure dall'8° scrutinio per appello d'emergenza al 3° mandato)
        let ballotPool = activeCands;
        if (ballotNum >= 4) {
          const byPrev = [...activeCands].sort((a, b) => ((qState.prevVotes?.[b.id] || 0) + (estVotesMap[b.id] || 0) * 0.15) - ((qState.prevVotes?.[a.id] || 0) + (estVotesMap[a.id] || 0) * 0.15));
          const keepIds = new Set(byPrev.slice(0, 3).map(c => c.id));
          activeCands.forEach(c => {
            const allowIncAuto = c.isOutgoingPresident && ((c.termsAlreadyServed || 1) < 2 || ballotNum >= 8);
            if ((c.statesmanship >= 86 && (c.partisanshipLoad || 0) <= 8) || allowIncAuto) {
              keepIds.add(c.id);
            }
          });
          if (cand && keepIds.size < 6) keepIds.add(cand.id);
          ballotPool = activeCands.filter(c => keepIds.has(c.id));
        }

        // Calcolo baricentro di coalizione e candidato d'area per coerenza nei primi scrutini
        const coalIdeoMap = {};
        const coalSeatsMap = {};
        college.parliamentBlocs.forEach(p => {
          const cid = (p.coalId && p.coalId !== 'none') ? p.coalId : `solo_${p.id}`;
          coalIdeoMap[cid] = (coalIdeoMap[cid] || 0) + getPartyIdeoScore(p) * p.seats;
          coalSeatsMap[cid] = (coalSeatsMap[cid] || 0) + p.seats;
        });
        Object.keys(coalIdeoMap).forEach(cid => { coalIdeoMap[cid] /= (coalSeatsMap[cid] || 1); });
        if (ballotNum === 1 && qState.coalTargets) {
          Object.keys(coalIdeoMap).forEach(cid => {
            if (cid.startsWith('solo_') || qState.coalTargets[cid]) return;
            const cBloc = { partyId: null, coalId: cid, ideo: coalIdeoMap[cid] };
            const topArea = [...activeCands]
              .filter(c => !c.isOutgoingPresident && (c.statesmanship || 60) >= 65)
              .sort((a, b) => (scoreCandForBloc(cBloc, b, 1) + (Math.random() * 0.9 - 0.45)) - (scoreCandForBloc(cBloc, a, 1) + (Math.random() * 0.9 - 0.45)));
            if (topArea[0]) qState.coalTargets[cid] = topArea[0].id;
          });
        }

        const distributeBlocVotes = (bloc, votes, allowCoalAlign = true) => {
          if (votes <= 0) return;
          const cid = (bloc.coalId && bloc.coalId !== 'none') ? bloc.coalId : `solo_${bloc.partyId || bloc.id}`;
          const refIdeo = (allowCoalAlign && ballotNum <= 3 && coalIdeoMap[cid] !== undefined)
            ? (bloc.ideo * 0.40 + coalIdeoMap[cid] * 0.60)
            : bloc.ideo;

          const scored = ballotPool.map(c => ({
            cand: c,
            u: scoreCandForBloc(bloc, c, ballotNum, refIdeo) + (Math.random() * 0.72 - 0.36)
          })).sort((a, b) => b.u - a.u);

          const best = scored[0];
          if (!best) { blankVotes += votes; return; }

          // Schede bianche tattiche solo nei primi 2 scrutini se manca una candidatura forte di blocco
          // (se è in lizza uno statista di altissimo profilo super partes >= 90 affine al blocco, una quota di stima vota comunque il suo nome)
          if (ballotNum <= 2 && best.u < 0.85 && Math.random() < 0.16) {
            const legendCand = scored.find(s => (s.cand.statesmanship || 0) >= 90 && (s.cand.partisanshipLoad || 0) === 0 && Math.abs((s.cand.idealIdeo ?? 2.0) - bloc.ideo) <= 0.85)?.cand;
            if (legendCand && votes >= 8) {
              const tribute = Math.max(1, Math.round(votes * 0.16));
              candidateVotes[legendCand.id] = (candidateVotes[legendCand.id] || 0) + tribute;
              blankVotes += (votes - tribute);
            } else {
              blankVotes += votes;
            }
            return;
          }

          let primaryCand = best.cand;
          const samePlayerCoal = Boolean(
            college.playerElectorRole === 'parliament' && cand && candidateVotes[cand.id] !== undefined &&
            player.coalId && player.coalId !== 'none' && bloc.coalId === player.coalId &&
            !getBetrayal(player.id, bloc.partyId)
          );
          if (samePlayerCoal && scoreCandForBloc(bloc, cand, ballotNum) >= best.u - 0.65 && Math.random() < 0.72) {
            primaryCand = cand;
          }

          if (votes <= 2) {
            candidateVotes[primaryCand.id] = (candidateVotes[primaryCand.id] || 0) + votes;
            return;
          }

          const sniperRate = ballotNum <= 3 ? (0.12 + Math.random() * 0.08) : (0.08 + Math.random() * 0.07);
          const snipers = Math.round(votes * sniperRate);
          const loyal = Math.max(0, votes - snipers);
          candidateVotes[primaryCand.id] = (candidateVotes[primaryCand.id] || 0) + loyal;

          // Distribuzione softmax dei franchi tiratori / sensibilità di corrente tra i candidati credibili (U > -1.6)
          const altScored = scored.filter(s => s.cand.id !== primaryCand.id && s.u > -1.6).slice(0, 5);
          if (snipers > 0 && altScored.length > 0) {
            const maxU = altScored[0].u;
            const exps = altScored.map(s => Math.exp((s.u - maxU) * 1.5));
            const sumExp = exps.reduce((a, b) => a + b, 0) + 0.45; // quota residuale schede bianche
            let assignedSnipers = 0;
            altScored.forEach((s, idx) => {
              const rawShare = (exps[idx] / sumExp) * snipers;
              const shareV = Math.min(snipers - assignedSnipers, (s.cand.statesmanship >= 80 && rawShare >= 0.45) ? Math.ceil(rawShare) : Math.floor(rawShare));
              if (shareV > 0) {
                candidateVotes[s.cand.id] = (candidateVotes[s.cand.id] || 0) + shareV;
                assignedSnipers += shareV;
              }
            });
            blankVotes += Math.max(0, snipers - assignedSnipers);
          } else {
            blankVotes += snipers;
          }
        };

        // 3. Voto dei 400 Parlamentari
        college.parliamentBlocs.forEach(p => {
          if (college.playerElectorRole === 'parliament' && p.id === player.id) return;
          distributeBlocVotes({ partyId: p.id, partyShort: p.short, coalId: p.coalId || 'none', ideo: getPartyIdeoScore(p) }, p.seats, true);
        });

        // 4. Voto dei 58 Delegati Regionali
        college.regionalDelegations.forEach(del => {
          if (del.isPlayerControlled) return;
          distributeBlocVotes(del, del.votes, false);
        });

        // 5. Dal 7° al 10° scrutinio (Direttiva C.2): sblocco graduale dello stallo con soglia progressiva di intesa trasversale
        if (ballotNum >= 7) {
          const maxVotesNow = Math.max(0, ...Object.values(candidateVotes));
          if (maxVotesNow < quorum) {
            const coalList = Object.entries(coalSeatsMap).sort((a, b) => b[1] - a[1]);
            const b1Ideo = coalList[0] ? coalIdeoMap[coalList[0][0]] : 1.5;
            const b2Ideo = coalList[1] ? coalIdeoMap[coalList[1][0]] : 2.5;
            const b1 = { partyId: null, coalId: coalList[0]?.[0] || 'none', ideo: b1Ideo };
            const b2 = { partyId: null, coalId: coalList[1]?.[0] || 'none', ideo: b2Ideo };
            const bridgeRanked = [...ballotPool].map(c => {
              const u1 = scoreCandForBloc(b1, c, ballotNum);
              const u2 = scoreCandForBloc(b2, c, ballotNum);
              return { cand: c, bridgeScore: Math.min(u1, u2) + 0.35 * (u1 + u2) + (Math.random() * 0.25) };
            }).sort((a, b) => b.bridgeScore - a.bridgeScore);
            const bestBridge = bridgeRanked[0];
            const requiredBridgeScore = ballotNum === 7 ? 0.55 : (ballotNum === 8 ? 0.20 : (ballotNum === 9 ? -0.15 : -Infinity));
            if (bestBridge && (ballotNum >= 10 || bestBridge.bridgeScore >= requiredBridgeScore)) {
              const bridgePick = bestBridge.cand || activeCands[0];
              if (bridgePick) {
                const need = (quorum - (candidateVotes[bridgePick.id] || 0)) + Math.floor(Math.random() * 18) + 4;
                // Sposta i voti da bianche e dagli altri candidati in modo che la somma resti ESATTAMENTE totalElectors!
                let pulled = Math.min(blankVotes, need);
                blankVotes -= pulled;
                if (pulled < need) {
                  const donors = activeCands.filter(c => c.id !== bridgePick.id && (candidateVotes[c.id] || 0) > 0)
                    .sort((a, b) => (candidateVotes[b.id] || 0) - (candidateVotes[a.id] || 0));
                  for (const d of donors) {
                    if (pulled >= need) break;
                    const take = Math.min(candidateVotes[d.id], need - pulled);
                    candidateVotes[d.id] -= take;
                    pulled += take;
                  }
                }
                candidateVotes[bridgePick.id] = (candidateVotes[bridgePick.id] || 0) + pulled;
              }
            }
          }
        }

        qState.prevVotes = { ...candidateVotes };
        game.lastQuirinaleBallotVotes = { ...candidateVotes };

        let topCandObj = null, topVotes = -1;
        activeCands.forEach(c => {
          const v = candidateVotes[c.id] || 0;
          if (v > topVotes) { topVotes = v; topCandObj = c; }
        });

        if (topVotes >= quorum && topCandObj) {
          clearPendingDecision(`quirinale_ballot:${ballotNum}:${game.date.getFullYear()}`);
          electWinner(topCandObj, topVotes, `(Quorum ${quorum} su ${totalElectors} Grandi Elettori superato con ${topVotes} voti!)`);
        } else {
          clearPendingDecision(`quirinale_ballot:${ballotNum}:${game.date.getFullYear()}`);
          const chosenVotes = cand ? (candidateVotes[cand.id] || 0) : (playerCand ? (candidateVotes[playerCand.id] || 0) : 0);
          const sortedResults = activeCands
            .map(c => ({ name: c.name, votes: candidateVotes[c.id] || 0, isPlayer: !!c.isPlayer, isOut: !!c.isOutgoingPresident }))
            .filter(r => r.votes > 0)
            .sort((a, b) => b.votes - a.votes);

          const resultsSummary = sortedResults.slice(0, 5)
            .map(r => `• <strong>${r.name}${r.isPlayer ? ' [TU]' : ''}${r.isOut ? ' [Uscente]' : ''}:</strong> ${r.votes} voti`).join('<br>');

          const nextBallotKey = `quirinale_ballot:${ballotNum + 1}:${game.date.getFullYear()}`;
          openModal(`💨 Fumata Nera al ${ballotNum}° Scrutinio (Quorum: ${quorum} su ${totalElectors})`,
            `<div style="font-size:13px; line-height:1.55; color:var(--text);">
              Nessun candidato ha raggiunto il quorum di <strong>${quorum} voti</strong> su <strong>${totalElectors} Grandi Elettori</strong> (${college.parlSeatsTotal} Parlamentari + ${college.regionalVotesTotal} Delegati Regionali).<br><br>
              <strong>Esito dello spoglio a Montecitorio:</strong><br>
              ${resultsSummary || '• Voti dispersi'}<br>
              • <strong>Schede Bianche / Nulle:</strong> ${blankVotes} schede<br><br>
              ${playerCand ? `Il tuo nome ha raccolto <strong>${candidateVotes['player_cand'] || 0} voti</strong> in questo scrutinio.<br>` : ''}
              ${ballotNum === 3 ? `<span style="color:var(--gold-lt); font-weight:800;">🔔 Dal 4° scrutinio il quorum scende alla maggioranza assoluta (${getQuirinaleQuorum(4, totalElectors)} voti)!</span><br>` : ''}
              I Grandi Elettori sono riconvocati in Aula per il ${ballotNum + 1}° scrutinio.
            </div>`,
            [
              {
                label: `🗳️ Procedi al ${ballotNum + 1}° Scrutinio`,
                fn: () => {
                  closeModal();
                  openQuirinaleBallotModal(ballotNum + 1);
                }
              }
            ],
            {
              kind: 'decision',
              eventKey: nextBallotKey,
              pendingDecision: {
                key: nextBallotKey,
                title: `Quirinale — ${ballotNum + 1}° Scrutinio`,
                reopenType: 'quirinale_ballot',
                payload: { ballotNum: ballotNum + 1 }
              }
            }
          );
          addFeed(`💨 <strong>Fumata nera al ${ballotNum}° scrutinio:</strong> Nessun candidato raggiunge il quorum di ${quorum}/${totalElectors} (in testa ${topCandObj?.name || 'dispersi'} con ${topVotes} voti).`);
        }
      };

      const mTagEl = document.getElementById('mTag');
      if (mTagEl) mTagEl.textContent = `🗳️ ELEZIONE DEL PRESIDENTE DELLA REPUBBLICA • ${ballotNum}° SCRUTINIO (QUORUM: ${quorum} SU ${totalElectors})`;
      const mTitleEl = document.getElementById('mTitle');
      if (mTitleEl) mTitleEl.textContent = `👑 Elezione del Presidente della Repubblica — ${ballotNum}° Scrutinio`;
      const mBodyEl = document.getElementById('mBody');
      if (mBodyEl) {
        mBodyEl.innerHTML = `
          <div style="background:rgba(226,185,59,0.12); border:1px solid var(--gold-bd); border-radius:8px; padding:9px 12px; margin-bottom:8px;">
            <strong style="color:var(--gold-lt);">🏛️ PARLAMENTO IN SEDUTA COMUNE &amp; DELEGATI REGIONALI (ART. 83 COST.)</strong><br>
            Presieduto da <strong>${game.chamberSpeaker?.name || 'il Presidente della Camera'}</strong> · Collegio: <strong>${totalElectors} Grandi Elettori</strong> (${college.parlSeatsTotal} Parlamentari + ${college.regionalVotesTotal} Delegati Regionali).<br>
            • <strong>1°–3° Scrutinio:</strong> maggioranza dei <strong>2/3 (${getQuirinaleQuorum(1, totalElectors)} voti)</strong> · <strong>Dal 4° Scrutinio:</strong> maggioranza assoluta (<strong>${getQuirinaleQuorum(4, totalElectors)} voti</strong>).
          </div>
          ${isPlayerOutgoingPres
            ? `<div style="background:rgba(234,179,8,0.12); border:1px solid var(--gold); border-radius:8px; padding:8px 11px; margin-bottom:8px; font-size:12px; color:var(--text);">
                👑 <strong>PRESIDENTE DELLA REPUBBLICA USCENTE (${game.president.termsServed || 1}° mandato · Fiducia Colle: ${game.president.trust || 80}%):</strong><br>
                ${(game.president.termsServed || 1) >= 2
                  ? `Nessun limite legale in Costituzione, ma un <strong>${(game.president.termsServed || 1) + 1}° settennato</strong> è un evento storico straordinario possibile solo con fiducia altissima (≥ 88%) e stallo prolungato dell'Aula.`
                  : `La Costituzione non prevede limiti di mandato: puoi renderti disponibile per una rielezione al 2° mandato oppure confermare la tua indisponibilità.`}
              </div>`
            : (college.playerControlledElectors > 0
              ? `Controlli direttamente <strong>${college.playerControlledElectors} Grandi Elettori</strong> (${college.playerElectorRole === 'regional_delegate' ? `Delegazione Regione ${college.playerGovRegId}` : player.name}). Scegli chi votare nell'urna di Montecitorio:`
              : `<div style="background:rgba(56,189,248,0.10); border:1px solid rgba(56,189,248,0.40); border-radius:8px; padding:8px 11px; margin-bottom:8px; font-size:12px; color:var(--text);">
                  🏛️ <strong>POSIZIONE ISTITUZIONALE:</strong> Non controlli seggi diretti in Aula (0 Grandi Elettori), ma ${canPlayerCandidate ? '<strong>sei pienamente eleggibile</strong> e i gruppi parlamentari e i delegati regionali voteranno liberamente anche sul tuo profilo!' : 'puoi seguire lo spoglio o rilasciare un endorsement pubblico.'}
                </div>`)}
        `;
      }

      const box = document.getElementById('mChoices');
      box.innerHTML = '';
      const qBallotKey = `quirinale_ballot:${ballotNum}:${game.date.getFullYear()}`;

      if (ballotNum === 1 && isEligibleForPresident('player_leader_pol') && playerBlockingOffices.length > 0 && !(isPlayerOutgoingPres && qState.playerDeclinedIncumbent)) {
        const blockingLabels = playerBlockingOffices.map(b => b.label).join(' e ');
        const btnStepDown = document.createElement('button');
        btnStepDown.className = 'm-btn';
        btnStepDown.style.borderColor = 'var(--gold)';
        btnStepDown.style.background = 'rgba(234,179,8,0.10)';
        btnStepDown.innerHTML = `
          <strong>👑 Dimettiti da ${blockingLabels} e Accetta la Candidatura al Quirinale</strong>
          <span>Lascia subito le cariche incompatibili per entrare tra i candidati votabili del 1° scrutinio (se sei Premier, le consultazioni per il nuovo Governo si apriranno subito dopo il giuramento del Presidente)</span>
        `;
        btnStepDown.onclick = () => {
          clearPendingDecision(qBallotKey);
          resignBlockingOfficesForQuirinaleRun('player_leader_pol', { duringActiveBallot: true });
          if (game.activeQuirinaleElection?.momentumMap) {
            const plStNew = computeInstitutionalStatesmanship({ isPlayer: true, name: game.leader.name });
            const plClimateMin = plStNew.statesmanship >= 89 ? -3.0 : -7.5;
            const plClimateSpan = plStNew.statesmanship >= 89 ? 8.0 : 13.0;
            game.activeQuirinaleElection.momentumMap['player_cand'] = +((Math.random() * plClimateSpan + plClimateMin) + (Number(game.quirinalePlayerCampaignBoost) || 0)).toFixed(2);
          }
          closeModal({ resolveDecision: true, eventKey: qBallotKey });
          openQuirinaleBallotModal(1);
        };
        box.appendChild(btnStepDown);
      }

      allCandidates.forEach(cand => {
        const btn = document.createElement('button');
        btn.className = 'm-btn';
        btn.style.borderColor = cand.isPlayer ? 'var(--gold)' : (cand.isOutgoingPresident ? '#38bdf8' : '');
        const estV = qState.prevVotes?.[cand.id] ?? estVotesMap[cand.id] ?? 0;
        const supList = (estSupMap[cand.id] || []).slice(0, 4).join(', ');
        const actionLabel = cand.isPlayer
          ? (isPlayerOutgoingPres ? `👑 DISPONIBILITÀ A UN NUOVO MANDATO: ${cand.name}` : `👑 CANDIDATI AL QUIRINALE: ${cand.name}`)
          : (college.playerControlledElectors > 0 ? `🗳️ Vota ${cand.name}` : `📣 Sostieni / Osserva ${cand.name}`);
        const partisanNote = cand.partisanshipLoad >= 20 ? ' · ⚠️ Ruolo partitico attivo (forte veto avversario)' : (cand.partisanshipLoad === 0 ? ' · ✅ Garanzia neutrale' : '');

        btn.innerHTML = `
          <strong>${actionLabel} (${cand.age}a) — [${cand.partyBadge}] — Statista ${cand.statesmanship}/99 · Stima ~${estV} voti</strong>
          <span>${cand.pmCount > 0 ? `Ex Premier (${cand.pmCount} gov.) · ` : ''}${supList ? `Area: ${supList} · ` : ''}${cand.desc}${partisanNote}</span>
        `;
        btn.onclick = () => executeQuirinaleSecretScrutiny(cand, false);
        box.appendChild(btn);
      });

      if (isPlayerOutgoingPres && !qState.playerDeclinedIncumbent) {
        const btnDecline = document.createElement('button');
        btnDecline.className = 'm-btn';
        btnDecline.style.borderColor = '#94a3b8';
        btnDecline.innerHTML = `<strong>🏛️ Conferma indisponibilità a un nuovo mandato (Presiedi neutrale alla transizione)</strong><span>Ritira la tua disponibilità alla rielezione e lascia che i Grandi Elettori eleggano il tuo successore</span>`;
        btnDecline.onclick = () => executeQuirinaleSecretScrutiny(null, true);
        box.appendChild(btnDecline);
      } else {
        const btnBlank = document.createElement('button');
        btnBlank.className = 'm-btn';
        btnBlank.innerHTML = `<strong>🏳️ ${college.playerControlledElectors > 0 ? 'Scheda Bianca Tattica' : 'Assisti Neutrale allo Scrutinio'} (Esegui il ${ballotNum}° Scrutinio segreto dei ${totalElectors} Grandi Elettori)</strong>`;
        btnBlank.onclick = () => executeQuirinaleSecretScrutiny(null, false);
        box.appendChild(btnBlank);
      }

      openModal(undefined, undefined, undefined, {
        kind: 'decision',
        eventKey: qBallotKey,
        pendingDecision: {
          key: qBallotKey,
          title: `Quirinale — ${ballotNum}° Scrutinio`,
          reopenType: 'quirinale_ballot',
          payload: { ballotNum }
        }
      });
    }

function allocateExactSeats(items, totalSeats, weightFn, overwrite = false) {
      if (!items || items.length === 0 || totalSeats <= 0) return;
      const weights = items.map(it => Math.max(0, Number(weightFn(it)) || 0));
      let wSum = weights.reduce((a, b) => a + b, 0);
      if (wSum <= 0) {
        for (let i = 0; i < weights.length; i++) weights[i] = 1;
        wSum = weights.length;
      }
      let assigned = 0;
      const remainders = items.map((it, i) => {
        const exact = (weights[i] / wSum) * totalSeats;
        const fl = Math.floor(exact);
        assigned += fl;
        return { it, fl, rem: exact - fl, w: weights[i] };
      });
      remainders.sort((a, b) => b.rem - a.rem || b.w - a.w);
      const leftover = totalSeats - assigned;
      for (let i = 0; i < leftover; i++) {
        remainders[i % remainders.length].fl += 1;
      }
      for (const r of remainders) {
        r.it.seats = overwrite ? r.fl : (r.it.seats || 0) + r.fl;
      }
    }

export function triggerElections(reason, hasVotedCitizen = false) {
      // PUNTO 11 (1.8.1): Cabina elettorale del cittadino per le Elezioni Politiche della Repubblica
      if (!hasVotedCitizen && !game.isImprisoned && !game.inExile) {
        openNationalCitizenVotingBoothModal(reason, (votedParty) => {
          triggerElections(reason, true);
        });
        return;
      }
      const wasNaturalEnd = /Scadenza naturale/i.test(String(reason || ''));
      const plPartyPre = getP();
      if (wasNaturalEnd && !game.leader._govHadCrisisInLeg && plPartyPre && plPartyPre.id !== 'ind' && plPartyPre.inGov) {
        adjustPlayerReputation(4, 'Legislatura conclusa senza crisi di governo');
      }
      game.leader._govHadCrisisInLeg = false;
      game.leader._stableGovDays = 0;
      game.lastElectionTurn = game.turn;
      game.legislature = (game.legislature || 19) + 1;
      // Art. 60 Costituzione: la Camera dei Deputati e il Senato della Repubblica sono eletti per 5 anni a decorrere dalle elezioni (i rimpasti non prorogano la legislatura!)
      game.nextElectionDate = new Date(game.date.getFullYear() + 5, game.date.getMonth(), game.date.getDate());
      const prevSeatsByParty = new Map((game.parties || []).map(p => [p.id, Number(p.seats) || 0]));
      game.parties.forEach(p => p.seats = 0);
      const coalMap = {};
      game.parties.forEach(p => {
        const key = p.coalId === 'none' ? `SOLO_${p.id}` : p.coalId;
        if (!coalMap[key]) coalMap[key] = { key, label: p.coalId === 'none' ? p.name : getCoalName(p.coalId), members: [], pollSum: 0, seats: 0 };
        coalMap[key].members.push(p);
        coalMap[key].pollSum += p.poll;
      });

      const allCoals = Object.values(coalMap).sort((a,b) => b.pollSum - a.pollSum);
      const topCoal = allCoals[0], secondCoal = allCoals[1] || topCoal;

      // Rispetta l'ordinamento dello Stato vigente (Premierato premio 55% = 220 seggi, Cancellierato proporzionale puro al 4%, Assembleare proporzionale puro all'1.5%, Rosatellum misto)
      if (game.stateForm === 'premierato') {
        let others = game.parties.filter(p => !topCoal.members.includes(p) && p.poll >= 2.5);
        if (others.length === 0) others = game.parties.filter(p => !topCoal.members.includes(p));
        if (others.length === 0) {
          allocateExactSeats(topCoal.members, 400, m => m.poll);
        } else {
          const winSeats = 220; // Premio di governabilità del 55% (220 deputati su 400) come da Costituzione riformata
          const remSeats = 400 - winSeats;
          allocateExactSeats(topCoal.members, winSeats, m => m.poll);
          allocateExactSeats(others, remSeats, p => p.poll);
        }
      } else {
        const isPureProp = (game.stateForm === 'cancellierato' || game.stateForm === 'assembleare');
        const uniTot = isPureProp ? 0 : 148;
        if (uniTot > 0) {
          if (allCoals.length === 1) {
            allocateExactSeats(topCoal.members, uniTot, m => m.poll);
          } else {
            const topUni = Math.round(uniTot * Math.min(0.76, Math.max(0.45, 0.52 + (topCoal.pollSum - secondCoal.pollSum) * 0.022)));
            const secUni = allCoals[2] ? Math.round((uniTot - topUni) * 0.82) : (uniTot - topUni);
            const remUni = Math.max(0, uniTot - topUni - secUni);
            allocateExactSeats(topCoal.members, topUni, m => m.poll);
            allocateExactSeats(secondCoal.members, secUni, m => m.poll);
            if (allCoals[2] && remUni > 0) allocateExactSeats(allCoals[2].members, remUni, m => m.poll);
          }
        }

        const propTot = 400 - uniTot;
        const thresh = game.stateForm === 'cancellierato' ? 4.0 : (game.stateForm === 'assembleare' ? 1.5 : 3.0);
        // L. 165/2017 (Rosatellum — 1.9.9.4): accesso territoriale solo se >= 20% nella propria regione (nessuna esenzione hardcoded per SVP)
        const regionalOnlyQualifiers = game.parties.filter(p =>
          p.poll < thresh &&
          !(!isPureProp && p.coalId !== 'none' && p.poll >= 1.0 && coalMap[p.coalId]?.pollSum >= 10.0) &&
          qualifiesByRegionalConcentration(p)
        );
        let reservedRegionalSeats = 0;
        regionalOnlyQualifiers.forEach(rp => {
          const regId = rp.regionalBase.regId;
          const popW = Number(REGIONAL_PROFILES[regId]?.popWeight) || 1.8;
          const regShare = Number(game.regionPolls?.[regId]?.[rp.id]) || 20.0;
          const rSeats = Math.max(1, Math.min(18, Math.round((popW / 100) * 400 * (regShare / 100) * 1.15)));
          rp.seats += rSeats;
          reservedRegionalSeats += rSeats;
        });
        let elig = game.parties.filter(p => p.poll >= thresh || (!isPureProp && p.coalId !== 'none' && p.poll >= 1.0 && coalMap[p.coalId]?.pollSum >= 10.0));
        if (elig.length === 0) elig = [...game.parties];
        allocateExactSeats(elig, Math.max(0, propTot - reservedRegionalSeats), p => p.poll);
      }

      allCoals.forEach(c => {
        c.members.sort((a,b) => b.seats - a.seats || b.poll - a.poll);
        c.seats = c.members.reduce((s,m)=>s+m.seats,0);
        c.leadParty = c.members[0];
      });
      allCoals.sort((a,b) => b.seats - a.seats);

      const winC = allCoals[0];
      const winLead = winC.leadParty;
      const player = getP();
      const sortedP = [...game.parties].sort((a,b)=>b.seats-a.seats);
      const isPlayerInWin = winC.members.some(m => m.id === player.id);

      // 1.9.7 / 1.9.9.4: Effetto "voto utile" post-elettorale su TUTTE le liste rimaste a 0 seggi (inclusi partiti regionali sotto il 20% regionale)
      game.parties.forEach(pt => {
        if (!pt) return;
        const prevS = prevSeatsByParty.get(pt.id) || 0;
        if (prevS >= 10 && (pt.seats || 0) < prevS * 0.65) {
          pt.orgStrength = Math.max(22, (pt.orgStrength || 60) - 5);
        }
        if ((pt.seats || 0) > 0) {
          pt.consecutiveZeroSeatElections = 0;
        } else {
          pt.consecutiveZeroSeatElections = (pt.consecutiveZeroSeatElections || 0) + 1;
          if (isRegionalParty(pt)) {
            pt.regionalStrength = Math.max(0, +((pt.regionalStrength || 12) - 2.2).toFixed(2));
          } else if ((pt.poll || 0) > 0.3) {
            applyPersistentPollDelta(game, pt.id, -Math.min(0.35, pt.poll * 0.18));
          }
        }
      });
      if (winLead && !isRegionalParty(winLead) && (winLead.poll || 0) < 28.0) {
        applyPersistentPollDelta(game, winLead.id, 0.40);
      }
      const topOppElec = sortedP.find(pt => pt && !isRegionalParty(pt) && !winC.members.some(m => m.id === pt.id) && (pt.seats || 0) > 0);
      if (topOppElec && (topOppElec.poll || 0) < 28.0) {
        applyPersistentPollDelta(game, topOppElec.id, 0.40);
      }
      recalcPolls(true);

      // 1.9.5 / 1.9.9.4: Shock post-elettorale sulle coalizioni sconfitte e aggiornamento nomi coalizione sui nuovi seggi
      evaluatePostElectionCoalitionShocks(winC.key);
      refreshAllCoalitionNames({ structural: true, silent: false });

      // PUNTO 18 (1.9): NELLA REPUBBLICA PRESIDENZIALE LE ELEZIONI LEGISLATIVE ELEGGONO SOLO IL PARLAMENTO (SEPARAZIONE DEI POTERI & COABITAZIONE)!
      if (game.stateForm === 'presidenziale') {
        const presPol = POLITICIANS.find(x => normPolName(x.name) === normPolName(game.president.name));
        const presPartyId = game.president.isPlayer
          ? (game.playerPartyId !== 'ind' ? game.playerPartyId : presPol?.partyId)
          : (presPol?.partyId || winLead.id);
        const presParty = game.parties.find(pt => pt.id === presPartyId);
        const presCoalId = presParty?.coalId && presParty.coalId !== 'none' ? presParty.coalId : null;
        game.parties.forEach(pt => {
          pt.inGov = presCoalId ? (pt.coalId === presCoalId) : (pt.id === presPartyId);
        });
        if (!game.parties.some(pt => pt.inGov) && winLead) {
          winLead.inGov = true;
        }
        game.currentPM = game.president.name;
        game.isTechnicalGov = false;
        const presCongressSeats = game.parties.filter(pt => pt.inGov).reduce((s, pt) => s + pt.seats, 0);
        const isCoabitazione = presCongressSeats < 201;
        game.govStability = isCoabitazione ? 62 : 88;

        // I Presidenti di Senato e Camera sono eletti dalla nuova maggioranza parlamentare di Montecitorio (1.9.9.3: pool unificato con punteggio reale, inclusi capicorrente e giocatore)
        const parlMajParties = winC.members.filter(m => m.seats > 0);
        const presSpSel = selectChamberSpeakersForLegislature(parlMajParties, {
          isNewLegislature: true,
          isReshuffleOnly: false,
          pmNorm: normPolName(game.president.name),
          allowTech: false,
          isPlayerFormateur: Boolean(game.president?.isPlayer)
        });
        if (presSpSel.senateCand) {
          game.senateSpeaker = { id: presSpSel.senateCand.id, name: presSpSel.senateCand.name, age: getPoliticianAge(presSpSel.senateCand), partyId: getEffectivePoliticianPartyId(presSpSel.senateCand) };
          recordPoliticianHistory(presSpSel.senateCand.name, 'Presidente del Senato della Repubblica', 'Presidente del Senato');
        }
        if (presSpSel.chamberCand) {
          game.chamberSpeaker = { id: presSpSel.chamberCand.id, name: presSpSel.chamberCand.name, age: getPoliticianAge(presSpSel.chamberCand), partyId: getEffectivePoliticianPartyId(presSpSel.chamberCand) };
          recordPoliticianHistory(presSpSel.chamberCand.name, 'Presidente della Camera dei Deputati', 'Presidente della Camera');
        }
        if (presSpSel.playerOffer) game._pendingPlayerSpeakerOffer = presSpSel.playerOffer;
        enforceSingleOfficeRule();

        document.getElementById('mTag').textContent = `REPUBBLICA PRESIDENZIALE • ELEZIONI LEGISLATIVE DEL PARLAMENTO (400 DEPUTATI)`;
        openModal(`🦅 Nuovo Parlamento Eletto — ${isCoabitazione? 'coabitazione istituzionale!': `Maggioranza Congressuale per ${game.president.name}`}`,
          `<div style="font-size:13px; line-height:1.55; color:var(--text);">
            <strong>${reason}</strong><br><br>
            Nella <strong>Repubblica Presidenziale</strong> vige la separazione dei poteri: il Presidente della Repubblica e Capo dell'Esecutivo <strong>${game.president.name}</strong> resta in carica fino alla scadenza del mandato popolare (${fmtDate(game.president.endDate)}), mentre i cittadini hanno rinnovato i <strong>400 Deputati</strong>:<br><br>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:5px; background:var(--bg-2); padding:9px; border-radius:8px; margin-bottom:10px;">
              ${sortedP.filter(p=>p.seats>0).map(p => `<div><span style="color:${p.color};">●</span> <strong>${p.short}:</strong> ${p.poll}% (<strong>${p.seats}</strong> seggi) — <em>${getCoalName(p.coalId)}</em></div>`).join('')}
            </div>
            • <strong>1ª Coalizione in Aula:</strong> <strong>${winC.label} (${winC.seats} seggi)</strong><br>
            • <strong>Seggi dell'Area Presidenziale (${game.president.name}):</strong> <strong style="color:${isCoabitazione ? '#f87171' : '#34d399'};">${presCongressSeats} / 400 seggi</strong><br>
            • <strong>Esito Costituzionale:</strong> ${isCoabitazione
              ? `<span style="color:#fbbf24; font-weight:800;">⚠️ COABITAZIONE! L'opposizione controlla l'Aula: il Presidente ${game.president.name} conserva il pieno potere esecutivo e di decreto, ma dovrà negoziare ogni DDL ordinario col Parlamento!</span>`
              : `<span style="color:#34d399; font-weight:800;">✅ MAGGIORANZA PRESIDENZIALE PIENA: il Presidente ${game.president.name} governa con il sostegno della Camera!</span>`}
          </div>`,
          [{ label: "🏛️ Insedia la Nuova Legislatura Congressuale", fn: () => { closeModal(); updateAllUI(); } }]
        );
        addFeed(`🦅 <strong>Elezioni legislative presidenziali:</strong> Vince in Aula ${winC.label} (${winC.seats} seggi). ${isCoabitazione? `Scatta la COABITAZIONE col Presidente ${game.president.name} (${presCongressSeats} seggi)!` : `Maggioranza congressuale confermata per il Presidente ${game.president.name}!`}`, isCoabitazione ? 'cr' : 'ok');
        updateAllUI();
        return;
      }

      // 1.9.6: Azzera flag mandato Bis per la nuova legislatura e registra fine mandato se il governo uscente era tecnico
      game.bisMandateUsedInLegislature = false;
      if (game.isTechnicalGov && game.currentPM) {
        recordInstitutionalMemory({
          polId: game.technocratPM || null,
          name: cleanPolDisplayName(game.currentPM),
          partyId: 'tech',
          kind: 'tech_pm_term_ended',
          cooldownDays: 1460,
          reason: 'Fine mandato del Governo tecnico per nuove elezioni politiche'
        });
      }
      // Sblocca eventuale cooldown politico solo per il leader del partito vincitore legittimato dal voto popolare
      clearPoliticalCooldownsAfterElectionWin(winLead);

      // 1.9.6: Consultazioni reali al Quirinale e trattative post-elettorali (Directives B.3 & C.1)
      runQuirinaleConsultationsFlow({
        origin: 'elections',
        reasonText: reason,
        electionSortedParties: sortedP,
        wasTechnicalGov: false
      });
    }

    /* GOVERNI DI UNITÀ NAZIONALE A GUIDA TECNICA (MODELLO DRAGHI/CIAMPI) E GOVERNI TECNICI PURI DEL PRESIDENTE (MODELLO MONTI/DINI) */
export function formTechnicalGovernment(techId = null, priority = 'stabilità', options = {}) {
      if (game.stateForm === 'premierato') {
        startElectoralCampaign("Divieto costituzionale di Governi Tecnici nel Premierato Elettivo (Simul Stabunt, Simul Cadent)!");
        return;
      }
      // All'insediamento di un Esecutivo Tecnico / Unità Nazionale la Ragioneria Generale corregge eventuali extra-deficit emergenziali
      if (game.fiscalAdjustment > 0) {
        game.fiscalAdjustment = +(game.fiscalAdjustment * 0.35).toFixed(2);
      }
      if (game.budget && computeStructuralDeficit(game.budget, game.defenseSpendGDP, game.fiscalAdjustment) > 3.5) {
        game.budget.taxPressure = +(Math.min(44.0, game.budget.taxPressure + 0.3)).toFixed(1);
        game.budget.deficit = computeStructuralDeficit(game.budget, game.defenseSpendGDP, game.fiscalAdjustment);
      }
      const mode = options?.mode === 'pure_tech' ? 'pure_tech' : 'unity'; // Default realistico: Unità Nazionale (Premier + Ministeri Chiave Tecnici + Ministri Politici dei Partiti)
      const normName = (s) => String(s || '').replace(/\s*\(Tecnico\)|\s*\(Indip\.\)|\s*\(Bis\)/gi, '').trim().toLowerCase();
      const presName = normName(game.president?.name);
      const prevSenId = game.senateSpeaker?.id;
      const prevChamId = game.chamberSpeaker?.id;
      const prevSenName = normName(game.senateSpeaker?.name);
      const prevChamName = normName(game.chamberSpeaker?.name);
      const govNames = new Set(Object.values(game.governors || {}).map(g => normName(g?.name)).filter(Boolean));

      ensureTechPoolMinimum(18);
      const isUnavailable = (p, allowSpeakerCheck = false) => {
        if (!p || !isPoliticianActive(p)) return true;
        const n = normName(p.name);
        // Ex-Presidenti (come Mattarella), Presidenti in carica, Governatori, deceduti e ritirati esclusi tassativamente
        if (game.isRetired && isPlayerPolitician(p)) return true;
        if (p.id === 'p_mattarella' || p.id === 'mattarella' || n.includes('mattarella') || p.role === 'president' || p.role === 'senatore_a_vita') return true;
        if (game.pastPresidents && game.pastPresidents.some(past => normName(past) === n)) return true;
        if (n === presName || govNames.has(n)) return true;
        if (!allowSpeakerCheck && (n === prevSenName || n === prevChamName)) return true;
        return false;
      };

      const outgoingPMNorm = normName(game.currentPM);
      const getEligibleTechnocrats = () => POLITICIANS.filter(p =>
        getEffectivePoliticianPartyId(p) === 'tech' &&
        getPoliticianAge(p) >= 50 &&
        !isUnavailable(p) &&
        !isBlockedByInstitutionalCooldown(p, p.name, 'pm') &&
        normName(p.name) !== outgoingPMNorm
      );

      if (!game.pastTechPremiers) game.pastTechPremiers = [];
      let technocrats = getEligibleTechnocrats();

      // Varietà nei Premier Tecnici (1.9.6): se tutti i tecnici eleggibili sono già stati usati o in cooldown, genera 2 nuovi statisti senior!
      const unusedEligible = technocrats.filter(p => !game.pastTechPremiers.includes(p.id));
      if (unusedEligible.length === 0) {
        for (let k = 0; k < 2; k++) {
          const newTech = generateNewPolitician('tech', { pushToRoster: true, minAge: 56, maxAge: 74 });
          if (newTech) {
            newTech.partyId = 'tech';
            newTech.comp = 84 + Math.floor(Math.random() * 11);
            newTech.reputation = 60 + Math.floor(Math.random() * 8);
            newTech.isStatesperson = true;
            newTech.role = k === 0 ? 'Giurista ed Ex Presidente Consulta' : 'Economista ed Ex Governatore Centrale';
          }
        }
        invalidatePoliticianCache();
        technocrats = getEligibleTechnocrats();
      }

      let pmCandidate = (techId && technocrats.find(p => p.id === techId));
      if (!pmCandidate) {
        const freshPool = technocrats.filter(p => !game.pastTechPremiers.includes(p.id));
        const rankPool = freshPool.length > 0 ? freshPool : technocrats;
        rankPool.sort((a, b) => {
          const sa = (a.comp || 80) * 0.55 + getPoliticianReputation(a) * 0.45 + Math.random() * 6;
          const sb = (b.comp || 80) * 0.55 + getPoliticianReputation(b) * 0.45 + Math.random() * 6;
          return sb - sa;
        });
        pmCandidate = rankPool[0] || null;
      }
      // Estremo paracadute solo se persino dopo la generazione non esiste alcun tecnico fuori cooldown
      if (!pmCandidate) {
        const fallbackAll = POLITICIANS.filter(p => getEffectivePoliticianPartyId(p) === 'tech' && isPoliticianActive(p, { excludePlayer: true }) && getPoliticianAge(p) >= 50 && !isUnavailable(p));
        fallbackAll.sort((a, b) => {
          const ra = getActiveInstitutionalCooldownRecord(a, a.name, 'pm')?.cooldownUntilTurn || 0;
          const rb = getActiveInstitutionalCooldownRecord(b, b.name, 'pm')?.cooldownUntilTurn || 0;
          return ra - rb;
        });
        pmCandidate = fallbackAll[0] || POLITICIANS.find(p => getEffectivePoliticianPartyId(p) === 'tech' && isPoliticianActive(p, { excludePlayer: true }) && getPoliticianAge(p) >= 50);
      }

      if (pmCandidate) {
        game.pastTechPremiers.push(pmCandidate.id);
        if (game.pastTechPremiers.length > 10) game.pastTechPremiers.shift();
      }

      game.isTechnicalGov = true;
      game.techGovMode = mode;
      game.techGovStartTurn = game.turn;
      game.vicePremiers = [];
      game.technocratPM = pmCandidate ? pmCandidate.id : 'cartabia_p';
      const cleanPmName = pmCandidate ? pmCandidate.name : 'Marta Cartabia';
      registerNewSwornCabinet({
        pmName: cleanPmName,
        pmPolId: null,
        kind: mode === 'unity' ? 'technical_unity' : 'technical_pure',
        coalName: mode === 'unity' ? 'Unità Nazionale' : 'Tecnico del Presidente',
        partyShorts: mode === 'unity' ? (game.parties || []).filter(p => p.inGov).map(p => p.short) : ['TECN.']
      });
      game.currentPM = `${cleanPmName} (Tecnico)`;
      game.currentGovCoalId = 'none';
      game.govPriority = priority;
      game.govStability = 84;
      const spreadDrop = Math.max(20, Math.round((game.spread - 115) * 0.32));
      game.spread = Math.max(72, game.spread - spreadDrop);
      game.gdp = Math.min(2.9, +(game.gdp + 0.18).toFixed(2));

      // Maggioranza di Larga Intesa / Arco Costituzionale (esclude ali antisistema ed estremi 1.9.7)
      const antiSystemIds = new Set(['cpi', 'fnv', 'itx', 'dsp', 'prc', 'pap']);
      const baseBroad = game.parties.filter(p => {
        if (antiSystemIds.has(p.id) || isExtremeParty(p) || isClosedRegionalParty(p) || p.seats <= 0) return false;
        const ideo = getPartyIdeoScore(p);
        return ['fi','pd','azione','iv','piueu','nm','pld'].includes(p.id) || (p.seats >= 25 && ideo >= 0.9 && ideo <= 3.45);
      });

      let broadIds = new Set(baseBroad.map(p => p.id));
      if (options?.playerInGov === false && game.playerPartyId !== 'ind') {
        // Verifica se il Parlamento ha comunque i numeri senza il partito del giocatore
        const seatsWithoutPlayer = game.parties.filter(p => broadIds.has(p.id) && p.id !== game.playerPartyId).reduce((s, p) => s + p.seats, 0);
        if (seatsWithoutPlayer >= 201) {
          broadIds.delete(game.playerPartyId);
        } else {
          // Aggiungi altri gruppi parlamentari moderati per garantire la fiducia senza il giocatore
          const extras = game.parties.filter(p => p.id !== game.playerPartyId && !broadIds.has(p.id) && p.seats > 0 && !antiSystemIds.has(p.id) && !isExtremeParty(p) && !isClosedRegionalParty(p)).sort((a,b) => b.seats - a.seats);
          let sumS = seatsWithoutPlayer;
          broadIds.delete(game.playerPartyId);
          for (const ex of extras) {
            broadIds.add(ex.id);
            sumS += ex.seats;
            if (sumS >= 201) break;
          }
        }
      } else if (options?.playerInGov === true && game.playerPartyId !== 'ind') {
        const plParty = game.parties.find(p => p.id === game.playerPartyId);
        if (plParty && plParty.seats > 0 && !isClosedRegionalParty(plParty)) broadIds.add(plParty.id);
      }

      // Garantisci almeno 201 seggi di fiducia parlamentare
      let curBroadSeats = game.parties.filter(p => broadIds.has(p.id)).reduce((s, p) => s + p.seats, 0);
      if (curBroadSeats < 201) {
        const sortedBySeats = [...game.parties].filter(p => !broadIds.has(p.id) && !isClosedRegionalParty(p) && p.seats > 0 && !(options?.playerInGov === false && p.id === game.playerPartyId)).sort((a,b) => b.seats - a.seats);
        for (const sp of sortedBySeats) {
          broadIds.add(sp.id);
          curBroadSeats += sp.seats;
          if (curBroadSeats >= 201) break;
        }
      }

      game.parties.forEach(p => {
        p.inGov = broadIds.has(p.id);
        if (p.inGov) {
          game.allySatisfaction[p.id] = Math.max(76, game.allySatisfaction[p.id] || 78);
        }
      });

      const used = new Set([pmCandidate ? pmCandidate.id : 'cartabia_p']);
      const techExperts = POLITICIANS.filter(p => p.partyId === 'tech' && isPoliticianActive(p) && (!pmCandidate || p.id !== pmCandidate.id) && !isUnavailable(p) && !isExcludedAsRecentExPremierFromCabinet(p, p.name, null));
      const govParties = game.parties.filter(p => p.inGov && p.seats > 0).sort((a, b) => b.seats - a.seats);
      setDraftCabinet({});
      game.cabinet = {};
      recordPoliticianHistory(cleanPmName, `Presidente del Consiglio dei Ministri — ${game.currentGovName}`, `Presidente del Consiglio (Tecnico)`);

      // 1. Elezione dei Presidenti di Senato (Art. 58 Cost.: età >= 40) e Camera (1.9.9.3: pool unificato con stabilità di legislatura Art. 63 e inclusione capicorrente/giocatore)
      const partyLeadersSet = new Set(game.parties.map(pt => normName(pt.leader)));
      const techSpSel = selectChamberSpeakersForLegislature(govParties, {
        isNewLegislature: Boolean(options?.isNewLegislature),
        isReshuffleOnly: false,
        pmNorm: normName(cleanPmName),
        allowTech: true,
        isTechnicalGov: true,
        techGovMode: mode,
        excludedIds: used,
        isPlayerFormateur: false
      });
      if (techSpSel.senateCand) {
        game.senateSpeaker = { id: techSpSel.senateCand.id, name: techSpSel.senateCand.name, age: getPoliticianAge(techSpSel.senateCand), partyId: getEffectivePoliticianPartyId(techSpSel.senateCand) };
        used.add(techSpSel.senateCand.id);
        if (!techSpSel.keptSenate) recordPoliticianHistory(techSpSel.senateCand.name, `Presidente del Senato della Repubblica`, `Presidente del Senato`);
      }
      if (techSpSel.chamberCand) {
        game.chamberSpeaker = { id: techSpSel.chamberCand.id, name: techSpSel.chamberCand.name, age: getPoliticianAge(techSpSel.chamberCand), partyId: getEffectivePoliticianPartyId(techSpSel.chamberCand) };
        used.add(techSpSel.chamberCand.id);
        if (!techSpSel.keptChamber) recordPoliticianHistory(techSpSel.chamberCand.name, `Presidente della Camera dei Deputati`, `Presidente della Camera`);
      }
      if (techSpSel.playerOffer) game._pendingPlayerSpeakerOffer = techSpSel.playerOffer;

      // 2. Composizione realistica dei 15 Dicasteri:
      // - In 'unity' (Modello Draghi / Ciampi): 5 dicasteri chiave di garanzia (MEF, Interno, Giustizia, Transizione Ecologica/MASE, Università/MUR) a Tecnici indipendenti + 10 dicasteri politici ripartiti col Manuale Cencelli tra i partiti della maggioranza!
      // - In 'pure_tech' (Modello Monti / Dini): tutti i 15 dicasteri affidati a Tecnici indipendenti con fiducia esterna dei partiti.
      const techReservedMinistries = mode === 'unity'
        ? new Set(['mef', 'interni', 'giustizia', 'mase', 'mur'])
        : new Set(MINISTRIES.map(m => m.id));

      // Assegna prima i ministeri tecnici di garanzia
      MINISTRIES.filter(m => techReservedMinistries.has(m.id)).forEach(m => {
        const mClean = m.name.split(' (')[0];
        const expert = techExperts.find(x => !used.has(x.id) && x.pref === m.id)
          || techExperts.find(x => !used.has(x.id))
          || POLITICIANS.find(x => !used.has(x.id) && !isUnavailable(x) && !isExcludedAsRecentExPremierFromCabinet(x, x.name, null));
        if (expert) {
          game.cabinet[m.id] = expert;
          used.add(expert.id);
          recordPoliticianHistory(expert.name, `Ministro ${mClean} (${mode === 'unity' ? 'Unità Nazionale' : 'Governo Tecnico'})`, `Ministro ${mClean}`);
        }
      });

      // Se Unità Nazionale, assegna i restanti 10 dicasteri politici col Manuale Cencelli ai partiti che votano la fiducia
      if (mode === 'unity') {
        const polMinistries = MINISTRIES.filter(m => !techReservedMinistries.has(m.id));
        if (govParties.length > 0) {
          const totGovSeats = govParties.reduce((s, pt) => s + pt.seats, 0) || 1;
          const partyBag = [];
          govParties.forEach(pt => {
            const quota = Math.max(1, Math.round((pt.seats / totGovSeats) * polMinistries.length));
            for (let q = 0; q < quota; q++) partyBag.push(pt);
          });
          while (partyBag.length < polMinistries.length) partyBag.push(govParties[0]);

          // Se il partito del giocatore partecipa all'Unità Nazionale e il giocatore non ha cariche incompatibili, entra nella squadra di governo
          const playerPol = ensurePlayerInPoliticians();
          let playerMinAssigned = null;
          const playerHasOtherOffice = game.president.isPlayer
            || game.isRetired
            || game.isImprisoned
            || normName(game.senateSpeaker?.name) === normName(game.leader.name)
            || normName(game.chamberSpeaker?.name) === normName(game.leader.name)
            || govNames.has(normName(game.leader.name));

          if (playerPol && broadIds.has(game.playerPartyId) && !playerHasOtherOffice && !used.has(playerPol.id) && !isExcludedAsRecentExPremierFromCabinet(playerPol, playerPol.name, null)) {
            const prefM = [playerPol.pref, 'esteri', 'mimit', 'difesa', 'mit', 'lavoro', 'cultura', 'salute', 'turismo']
              .find(mid => mid && polMinistries.some(pm => pm.id === mid));
            if (prefM) {
              const mObj = MINISTRIES.find(x => x.id === prefM);
              const mClean = mObj.name.split(' (')[0];
              game.cabinet[prefM] = playerPol;
              used.add(playerPol.id);
              playerMinAssigned = prefM;
              recordPoliticianHistory(playerPol.name, `Ministro ${mClean} (Governo di Unità Nazionale ${cleanPmName})`, `Ministro ${mClean}`);
            }
          }

          polMinistries.forEach((m, idx) => {
            if (m.id === playerMinAssigned) return;
            const mClean = m.name.split(' (')[0];
            const targetParty = partyBag[idx % partyBag.length] || govParties[0];
            const okUnityMin = (x) => !used.has(x.id) && !isUnavailable(x) && !isExcludedAsRecentExPremierFromCabinet(x, x.name, null);
            const polCand = POLITICIANS.find(x => okUnityMin(x) && x.partyId === targetParty.id && x.pref === m.id && !partyLeadersSet.has(normName(x.name)))
              || POLITICIANS.find(x => okUnityMin(x) && x.partyId === targetParty.id && x.pref === m.id)
              || POLITICIANS.find(x => okUnityMin(x) && x.partyId === targetParty.id)
              || POLITICIANS.find(x => okUnityMin(x) && broadIds.has(x.partyId))
              || techExperts.find(x => !used.has(x.id));
            if (polCand) {
              game.cabinet[m.id] = polCand;
              used.add(polCand.id);
              recordPoliticianHistory(polCand.name, `Ministro ${mClean} (Governo ${cleanPmName})`, `Ministro ${mClean}`);
            }
          });

          // Nomina fino a 2 Vicepremier politici espressione dei due maggiori partiti della coalizione di Unità Nazionale
          const vpList = [];
          for (const gp of govParties) {
            if (vpList.length >= 2) break;
            const gpMin = Object.values(game.cabinet).filter(cm => cm && cm.partyId === gp.id).sort((a,b) => getPoliticianReputation(b) - getPoliticianReputation(a))[0];
            if (gpMin) vpList.push(gpMin.id);
          }
          game.vicePremiers = vpList;
        } else {
          polMinistries.forEach(m => {
            const expert = techExperts.find(x => !used.has(x.id)) || POLITICIANS.find(x => !used.has(x.id) && !isUnavailable(x));
            if (expert) { game.cabinet[m.id] = expert; used.add(expert.id); }
          });
        }
      }

      enforceSingleOfficeRule();
      syncAllPoliticianCareersWithCurrentState();
      const techCount = Object.values(game.cabinet).filter(c => c?.partyId === 'tech').length;
      const polCount = MINISTRIES.length - techCount;
      const formulaLabel = mode === 'unity'
        ? `GOVERNO DI UNITÀ NAZIONALE (${techCount} Tecnici + ${polCount} Ministri dei Partiti: ${govParties.slice(0, 6).map(x => x.short).join('-')})`
        : `GOVERNO TECNICO PURO DEL PRESIDENTE (15 Ministri Tecnici con fiducia esterna)`;
      addFeed(`🏛️ <strong>${game.currentGovName.toUpperCase()} — ${formulaLabel}:</strong> Il Quirinale conferisce l'incarico a <strong>${cleanPmName}</strong>! Lo Spread scende a ${game.spread} pt e la stabilità risale all'84%.`, 'ok');
      setTicker(`${game.currentGovName.toUpperCase()}: Giuramento al Quirinale del governo ${cleanPmName}!`);
      closeModal();
      updateAllUI();
      if (game._pendingPlayerSpeakerOffer) {
        const off = game._pendingPlayerSpeakerOffer;
        game._pendingPlayerSpeakerOffer = null;
        openPlayerSpeakerOfferModal(off);
      }
    }

/* DIRETTIVA 1 (1.9.9.3): ELEGGIBILITÀ, PUNTEGGIO E SELEZIONE UNIFICATA PRESIDENTI DI SENATO E CAMERA (ARTT. 56, 58, 63 COST.) */
export function isEligibleForChamberSpeaker(pol, chamberType = 'chamber', opts = {}) {
      if (!pol) return false;
      const isPl = isPlayerPolitician(pol);
      if (isPl) {
        if (game.isDead || game.isRetired || game.isImprisoned || game.inExile) return false;
      } else if (!isPoliticianActive(pol)) {
        return false;
      }
      if (opts.excludedIds && opts.excludedIds.has(pol.id)) return false;
      const minAge = chamberType === 'senate' ? 40 : 25;
      if (getPoliticianAge(pol) < minAge) return false;

      const pNorm = normPolName(pol.name);
      if (!pNorm) return false;
      if (normPolName(game.president?.name) === pNorm) return false;
      if (opts.pmNorm && normPolName(opts.pmNorm) === pNorm) return false;
      if ((game.pastPresidents || []).some(pp => normPolName(pp) === pNorm)) return false;
      if (pol.role === 'president' || pol.role === 'senatore_a_vita') return false;
      if (Object.values(game.governors || {}).some(g => g && normPolName(g.name) === pNorm)) return false;

      const effPid = isPl ? (game.playerPartyId || 'ind') : getEffectivePoliticianPartyId(pol);
      if (effPid === 'tech') {
        return Boolean(opts.allowTech);
      }
      if (effPid === 'ind') return false;
      const pt = (game.parties || []).find(x => x.id === effPid);
      if (!pt || (pt.seats || 0) <= 0) return false;
      return true;
    }

export function computeSpeakerCandidateScore(pol, chamberType = 'chamber', ctx = {}) {
      if (!pol) return -999;
      const isPl = isPlayerPolitician(pol);
      const effPid = isPl ? (game.playerPartyId || 'ind') : getEffectivePoliticianPartyId(pol);
      const pt = (game.parties || []).find(x => x.id === effPid);
      const age = getPoliticianAge(pol);
      const comp = isPl ? Math.min(96, Math.round(48 + getPoliticianReputation(game.leader) * 0.50)) : (pol.comp || 75);
      const clout = isPl ? getPoliticianReputation(game.leader) : getPoliticianReputation(pol);
      const pNorm = normPolName(pol.name);

      const targetIds = Array.isArray(ctx.targetPartyIds) ? ctx.targetPartyIds : [];
      const govIdSet = ctx.govPartyIds instanceof Set ? ctx.govPartyIds : new Set((game.parties || []).filter(x => x.inGov).map(x => x.id));

      let partyFit = -35;
      if (targetIds[0] && effPid === targetIds[0]) partyFit = 26;
      else if (targetIds.includes(effPid)) partyFit = 22;
      else if (effPid === 'tech' && ctx.allowTech) partyFit = (ctx.techGovMode === 'pure_tech' ? 32 : 14);
      else if (ctx.isGuaranteeSlot && pt && !pt.inGov && !isExtremeParty(pt)) partyFit = 16;
      else if (govIdSet.has(effPid)) partyFit = 10;

      const isPartySec = Boolean((pt && normPolName(pt.leader) === pNorm) || (isPl && game.partyRole === 'secretary'));
      const isWingLeader = Boolean(
        (pt && pt.wingLeader && normPolName(pt.wingLeader) === pNorm) ||
        (isPl && game.partyRole === 'member' && (game.leader?.internalSupport || 0) >= 25)
      );
      let roleFit = 9.5;
      if (isPartySec) {
        roleFit = -28;
      } else if (isWingLeader) {
        const wingStr = isPl ? (game.leader?.internalSupport || 40) : 42;
        roleFit = 16 + Math.min(6.5, Math.max(0, (wingStr - 25) * 0.24));
      }

      const seniorityFit = chamberType === 'senate'
        ? (Math.min(16, Math.max(0, (age - 42) * 0.55)) - (age > 84 ? 6 : 0))
        : ((age >= 36 && age <= 72) ? 10 : 4);

      const competenceAndPrestige = (comp - 70) * 0.55 + (clout - 55) * 0.55;

      const bioText = `${pol.role || ''} ${(Array.isArray(pol.history) ? pol.history.join(' ') : '')} ${isPl && Array.isArray(game.leader?.history) ? game.leader.history.join(' ') : ''}`;
      const hasInstitutionalProfile = /\b(?:Presidente della Camera|Presidente del Senato|Ministro della Giustizia|Giudice|Costituzional|Commissione Affari Costituzionali|Giurista)\b/i.test(bioText);
      const ideoVal = isPl ? (game.leader?.compass?.ideoScore ?? game.leader?.personalIdeo ?? 2.0) : (pol.compass?.ideoScore ?? 2.0);
      const moderateBonus = Math.max(0, 6 - Math.abs(ideoVal - 2.0) * 3.5) * (ctx.isGuaranteeSlot ? 1.5 : 1.0);
      const guaranteeProfile = (hasInstitutionalProfile ? 9 : 0) + moderateBonus;

      const playerAmbitionBonus = (isPl && game.speakerAmbition?.chamber === chamberType && (game.turn - (game.speakerAmbition.turn || -999)) <= 180)
        ? 14
        : 0;

      const noise = ctx.deterministic ? 0 : (Math.random() * 16 - 8);
      return +(partyFit + roleFit + seniorityFit + competenceAndPrestige + guaranteeProfile + playerAmbitionBonus + noise).toFixed(2);
    }

export function selectChamberSpeakersForLegislature(govParties = [], opts = {}) {
      const sortedGov = [...(govParties || [])].filter(Boolean).sort((a, b) => (b.seats - a.seats) || (b.poll - a.poll));
      const govPartyIds = new Set(sortedGov.map(p => p.id));
      const used = new Set(opts.excludedIds || []);
      const pmNorm = normPolName(opts.pmNorm || draftPMName || game.currentPM || '');
      const allowTech = Boolean(opts.allowTech || opts.isTechnicalGov);
      const isNewLeg = opts.isNewLegislature !== false;
      const isReshuffle = Boolean(opts.isReshuffleOnly);

      const resolveActiveIncumbent = (curSpeaker, chamberType) => {
        if (!curSpeaker) return null;
        const pol = POLITICIANS.find(x => x.id === curSpeaker.id || normPolName(x.name) === normPolName(curSpeaker.name));
        if (!pol) return null;
        if (!isEligibleForChamberSpeaker(pol, chamberType, { excludedIds: used, pmNorm, allowTech: true })) return null;
        return pol;
      };

      let senateCand = null;
      let chamberCand = null;
      let keptSenate = false;
      let keptChamber = false;
      let senateRunnerUp = null;
      let chamberRunnerUp = null;
      let playerOffer = null;

      // Rimpasto puro: i Presidenti di Camera e Senato restano sempre in carica
      if (isReshuffle) {
        senateCand = resolveActiveIncumbent(game.senateSpeaker, 'senate');
        if (senateCand) { used.add(senateCand.id); keptSenate = true; }
        chamberCand = resolveActiveIncumbent(game.chamberSpeaker, 'chamber');
        if (chamberCand) { used.add(chamberCand.id); keptChamber = true; }
      } else if (!isNewLeg && !opts.forceNewSpeakers) {
        // Cambio di governo a legislatura in corso: continuità istituzionale
        const incSen = resolveActiveIncumbent(game.senateSpeaker, 'senate');
        if (incSen) {
          const inNewGov = govPartyIds.has(getEffectivePoliticianPartyId(incSen));
          if (Math.random() < (inNewGov ? 0.80 : 0.60)) {
            senateCand = incSen;
            used.add(incSen.id);
            keptSenate = true;
          }
        }
        const incCham = resolveActiveIncumbent(game.chamberSpeaker, 'chamber');
        if (incCham) {
          const inNewGov = govPartyIds.has(getEffectivePoliticianPartyId(incCham));
          if (Math.random() < (inNewGov ? 0.80 : 0.60)) {
            chamberCand = incCham;
            used.add(incCham.id);
            keptChamber = true;
          }
        }
      }

      const pickForChamber = (chamberType, targetPartyIds, isGuaranteeSlot) => {
        ensurePlayerInPoliticians();
        const eligible = POLITICIANS.filter(x => isEligibleForChamberSpeaker(x, chamberType, { excludedIds: used, pmNorm, allowTech }));
        if (eligible.length === 0) return { winner: null, runnerUp: null, topScore: 0 };
        const scored = eligible.map(pol => ({
          pol,
          score: computeSpeakerCandidateScore(pol, chamberType, {
            targetPartyIds,
            govPartyIds,
            allowTech,
            techGovMode: opts.techGovMode,
            isGuaranteeSlot
          })
        })).sort((a, b) => b.score - a.score);
        // Selezione softmax sui primi 5 profili autorevoli per preservare il merito evitando monopolio di 1–2 nomi
        const shortlist = scored.slice(0, Math.min(5, scored.length));
        const maxSc = shortlist[0].score;
        const weights = shortlist.map(item => Math.exp((item.score - maxSc) / 5.5));
        const wSum = weights.reduce((a, b) => a + b, 0);
        let r = Math.random() * wSum;
        let pickIdx = 0;
        for (let i = 0; i < shortlist.length; i++) {
          r -= weights[i];
          if (r <= 0) { pickIdx = i; break; }
        }
        const top = shortlist[pickIdx];
        const second = scored.find(s => !isPlayerPolitician(s.pol) && s.pol.id !== top.pol.id) || scored[1] || null;
        return { winner: top.pol, runnerUp: second?.pol || null, topScore: top.score };
      };

      // 1. Senato (1° o 2° partito della maggioranza)
      if (!senateCand) {
        const senTargets = [sortedGov[0]?.id, sortedGov[1]?.id].filter(Boolean);
        const resSen = pickForChamber('senate', senTargets, false);
        if (resSen.winner && isPlayerPolitician(resSen.winner) && !opts.isPlayerFormateur && !opts.skipPlayerOffer) {
          const fallbackSen = resSen.runnerUp || resSen.winner;
          senateCand = fallbackSen;
          senateRunnerUp = fallbackSen;
          used.add(fallbackSen.id);
          playerOffer = {
            chamber: 'senate',
            playerPolId: resSen.winner.id,
            runnerUpId: fallbackSen.id,
            score: resSen.topScore,
            isGuaranteeSlot: false,
            partyShort: (game.parties.find(x => x.id === game.playerPartyId)?.short) || 'Magg.'
          };
        } else if (resSen.winner) {
          senateCand = resSen.winner;
          senateRunnerUp = resSen.runnerUp;
          used.add(senateCand.id);
        }
      }

      // 2. Camera (2°/3° partito maggioranza oppure prassi di garanzia all'opposizione)
      if (!chamberCand) {
        const senPid = senateCand ? getEffectivePoliticianPartyId(senateCand) : null;
        const oppParties = (game.parties || [])
          .filter(pt => !govPartyIds.has(pt.id) && (pt.seats || 0) > 0 && !isExtremeParty(pt))
          .sort((a, b) => b.seats - a.seats);
        const leadGovId = sortedGov[0]?.id;
        const oppLead = oppParties[0] || null;
        const canGuaranteeOpp = Boolean(
          !game.isDictatorship &&
          oppLead &&
          leadGovId &&
          getPairRel(leadGovId, oppLead.id) >= 48
        );
        const oppProb = (opts.isTechnicalGov || sortedGov.length >= 4) ? 0.45 : 0.18;
        const useOppGuarantee = canGuaranteeOpp && (Math.random() < oppProb);

        const chamMajOrder = sortedGov.filter(pt => pt.id !== senPid).concat(sortedGov.filter(pt => pt.id === senPid));
        const chamTargets = useOppGuarantee
          ? [oppLead.id, chamMajOrder[0]?.id].filter(Boolean)
          : [chamMajOrder[0]?.id, chamMajOrder[1]?.id, sortedGov[0]?.id].filter(Boolean);

        const resCham = pickForChamber('chamber', chamTargets, useOppGuarantee);
        if (resCham.winner && isPlayerPolitician(resCham.winner) && !opts.isPlayerFormateur && !opts.skipPlayerOffer && !playerOffer) {
          const fallbackCham = resCham.runnerUp || resCham.winner;
          chamberCand = fallbackCham;
          chamberRunnerUp = fallbackCham;
          used.add(fallbackCham.id);
          playerOffer = {
            chamber: 'chamber',
            playerPolId: resCham.winner.id,
            runnerUpId: fallbackCham.id,
            score: resCham.topScore,
            isGuaranteeSlot: useOppGuarantee,
            partyShort: (game.parties.find(x => x.id === game.playerPartyId)?.short) || 'Magg.'
          };
        } else if (resCham.winner) {
          chamberCand = resCham.winner;
          chamberRunnerUp = resCham.runnerUp;
          used.add(chamberCand.id);
        }
      }

      return { senateCand, chamberCand, keptSenate, keptChamber, senateRunnerUp, chamberRunnerUp, playerOffer };
    }

export function openPlayerSpeakerOfferModal(offer) {
      if (!offer || !offer.chamber) return;
      const isSen = offer.chamber === 'senate';
      const chamberTitle = isSen ? 'Presidente del Senato della Repubblica (2ª Carica dello Stato)' : 'Presidente della Camera dei Deputati (3ª Carica dello Stato)';
      const shortRole = isSen ? 'Presidente del Senato' : 'Presidente della Camera';
      const runnerUp = POLITICIANS.find(x => x.id === offer.runnerUpId) || null;
      const plPol = ensurePlayerInPoliticians();
      const myParty = game.parties.find(x => x.id === game.playerPartyId);
      const myMinNow = getPlayerMinistry();
      const offerKey = `speaker_offer:${offer.chamber}:${game.turn}`;

      const tagEl = document.getElementById('mTag');
      if (tagEl) tagEl.textContent = isSen ? 'PALAZZO MADAMA • DESIGNAZIONE PRESIDENZA DEL SENATO' : 'MONTECITORIO • DESIGNAZIONE PRESIDENZA DELLA CAMERA';

      openModal(`🏛️ Designazione a ${shortRole}`,
        `<div style="font-size:13px; line-height:1.58; color:var(--text);">
          I gruppi parlamentari${offer.isGuaranteeSlot ? ' — nell’ambito di un accordo istituzionale di garanzia d’Aula —' : ' della maggioranza'} hanno indicato il tuo nome (<strong>${game.leader.name}</strong>, ${myParty?.short || 'Parlamento'}) per l'elezione a <strong>${chamberTitle}</strong>.<br><br>
          <div class="box" style="margin-bottom:10px; border-color:var(--gold-bd);">
            • <strong>Profilo valutato dall'Aula:</strong> Forza corrente <strong>${game.leader.internalSupport}%</strong> · Reputazione <strong>${getPoliticianReputation(game.leader)}/100</strong> · Età <strong>${game.leader.age} anni</strong><br>
            • <strong>Prerogative:</strong> ${isSen ? 'Supplenza del Capo dello Stato, guida di Palazzo Madama, +3 peso Cencelli al partito.' : 'Presidenza del Parlamento in seduta comune (Quirinale), calendario DDL di Montecitorio, +3 peso Cencelli al partito.'}<br>
            • <strong>Incompatibilità:</strong> La carica è incompatibile con un Ministero${myMinNow ? ` (accettando lascerai il dicastero <strong>${myMinNow.ministry.name.split(' (')[0]}</strong> a un collega di ${myParty?.short || 'partito'})` : ''}.
          </div>
          Accetti la designazione e lo scrutinio d'Aula?
        </div>`,
        [
          {
            label: `✅ Accetta l'elezione a ${shortRole}`,
            fn: () => {
              clearPendingDecision(offerKey);
              // Se il giocatore era appena stato inserito in un Ministero, libera quel dicastero riassegnandolo a un collega attivo
              if (myMinNow && game.cabinet[myMinNow.ministryId]) {
                const usedIds = new Set(Object.values(game.cabinet).filter(Boolean).map(x => x.id));
                usedIds.add(plPol.id);
                const subMin = POLITICIANS.find(x => isPoliticianActive(x, { excludePlayer: true }) && getEffectivePoliticianPartyId(x) === game.playerPartyId && !usedIds.has(x.id) && !getPersonCurrentOffice(x.name))
                  || POLITICIANS.find(x => isPoliticianActive(x, { excludePlayer: true }) && getEffectivePoliticianPartyId(x) === 'tech' && !usedIds.has(x.id) && !getPersonCurrentOffice(x.name));
                if (subMin) {
                  game.cabinet[myMinNow.ministryId] = subMin;
                  recordPoliticianHistory(subMin.name, `Ministro ${myMinNow.ministry.name.split(' (')[0]}`, `Ministro ${myMinNow.ministry.name.split(' (')[0]}`);
                } else {
                  delete game.cabinet[myMinNow.ministryId];
                }
              }
              const spObj = { id: plPol.id, name: game.leader.name, age: game.leader.age, partyId: game.playerPartyId || 'ind' };
              if (isSen) game.senateSpeaker = spObj;
              else game.chamberSpeaker = spObj;
              adjustPlayerReputation(3, 'Elezione alla Presidenza d'Aula');
              game.speakerAmbition = null;
              recordPoliticianHistory(game.leader.name, `Eletto ${chamberTitle}`, shortRole);
              enforceSingleOfficeRule();
              addFeed(`🏛️ <strong>Fumata bianca in aula:</strong> <strong>${game.leader.name} (${myParty?.short || 'Parl.'})</strong> accetta la designazione ed è eletto <strong>${chamberTitle}</strong> (+3 Reputazione)!`, 'ok');
              setTicker(`PARLAMENTO: ${game.leader.name} eletto ${shortRole}!`);
              closeModal();
              updateAllUI();
            }
          },
          {
            label: `💼 Declina lo scranno d'Aula (subentra ${runnerUp ? runnerUp.name : 'il candidato alternativo'})`,
            fn: () => {
              clearPendingDecision(offerKey);
              game.speakerAmbition = null;
              addFeed(`📜 <strong>Rinuncia alla designazione D'AULA:</strong> <strong>${game.leader.name}</strong> declina la proposta per la carica di ${shortRole}; l'Aula elegge <strong>${runnerUp? runnerUp.name: (isSen? game.senateSpeaker?.name: game.chamberSpeaker?.name)}</strong>.`, 'ok');
              closeModal();
              updateAllUI();
            }
          }
        ],
        {
          kind: 'decision',
          eventKey: offerKey,
          pendingDecision: {
            key: offerKey,
            title: `Designazione ${shortRole}`,
            reopenType: 'speaker_offer',
            payload: { offer }
          }
        }
      );
    }

export function proposeSelfForChamberSpeaker(chamberType = 'chamber', mode = 'ambition') {
      if (game.isImprisoned || game.isRetired || game.inExile) return;
      const p = getP();
      if (!p || p.id === 'ind' || (p.seats || 0) <= 0) {
        notifyGame('❌ Art. 63 Cost.: per presiedere Camera o Senato occorre far parte di un gruppo parlamentare con seggi.');
        return;
      }
      const isSen = chamberType === 'senate';
      if (isSen && game.leader.age < 40) {
        notifyGame('❌ Art. 58 Cost.: per la Presidenza del Senato occorrono almeno 40 anni di età.');
        return;
      }
      if (mode === 'ambition') {
        if (game.ap < 18) { notifyGame('Servono 18 ⚡ per promuovere la tua candidatura di garanzia tra i gruppi!'); return; }
        if (!useTurnAction(`speaker_ambition_${chamberType}`, `Candidatura Presidenza ${isSen ? 'Senato' : 'Camera'}`)) return;
        game.ap -= 18;
        game.speakerAmbition = { chamber: chamberType, turn: game.turn };
        addFeed(`🏛️ <strong>Candidatura istituzionale D'AULA:</strong> <strong>${game.leader.name} (${p.short})</strong> si propone come figura di garanzia per la <strong>Presidenza ${isSen? 'del Senato': 'della Camera'}</strong> (+14 peso nei negoziati di legislatura per 180 giorni).`, 'ok');
        updateAllUI();
        return;
      }
      // Richiesta attiva a legislatura in corso da parte di un Capocorrente di maggioranza
      if (!p.inGov) {
        notifyGame('❌ Il tuo partito è all’Opposizione: puoi registrare la tua candidatura di garanzia per la prossima legislatura, non convocare un voto di maggioranza oggi.');
        return;
      }
      if (getPoliticianReputation(game.leader) < 35) {
        notifyGame('❌ Reputazione insufficiente: sotto 35/100 le alte cariche istituzionali sono precluse (attuale: ' + getPoliticianReputation(game.leader) + '/100).');
        return;
      }
      if ((game.leader.internalSupport || 0) < 38 || getPoliticianReputation(game.leader) < 55) {
        notifyGame('❌ Per chiedere ai capigruppo un voto d’Aula sulla tua Presidenza servono Forza Corrente ≥ 38% e Reputazione ≥ 55/100.');
        return;
      }
      const plPol = ensurePlayerInPoliticians();
      const conflict = getPersonCurrentOffice(plPol, chamberType, false);
      if (conflict) {
        notifyGame(`⛔ Cumulo delle cariche vietato: ricopri già "${conflict}". Dimettiti prima da quell'incarico se vuoi correre per la Presidenza d'Aula.`);
        return;
      }
      if (game.ap < 25) { notifyGame('Servono 25 ⚡ per chiedere il voto dei gruppi di maggioranza!'); return; }
      if (!useTurnAction(`speaker_bid_now_${chamberType}`, `Proposta Presidenza ${isSen ? 'Senato' : 'Camera'}`)) return;
      game.ap -= 25;

      const curSpeaker = isSen ? game.senateSpeaker : game.chamberSpeaker;
      const sat = game.allySatisfaction[p.id] ?? 75;
      const acceptProb = Math.max(0.15, Math.min(0.85,
        (game.leader.internalSupport - 30) * 0.008 +
        (getPoliticianReputation(game.leader) - 55) * 0.012 +
        (sat - 70) * 0.008 -
        (curSpeaker?.partyId && curSpeaker.partyId !== p.id ? 0.18 : 0)
      ));
      if (Math.random() < acceptProb) {
        const selEl = document.getElementById(isSen ? 'selCandSenate' : 'selCandChamber');
        if (selEl) selEl.value = plPol.id;
        // Esegue direttamente lo scrutinio d'Aula con il giocatore candidato
        let yesVotes = 0;
        game.parties.forEach(pt => {
          if (!pt.seats) return;
          if (pt.inGov) {
            const ptSat = game.allySatisfaction[pt.id] ?? 78;
            const loyalty = pt.id === p.id ? 0.95 : Math.max(0.48, Math.min(0.93, ptSat / 100));
            yesVotes += Math.round(pt.seats * loyalty);
          }
        });
        if (yesVotes >= 201) {
          const spObj = { id: plPol.id, name: game.leader.name, age: game.leader.age, partyId: p.id };
          if (isSen) game.senateSpeaker = spObj;
          else game.chamberSpeaker = spObj;
          adjustPlayerReputation(3, 'Elezione alla Presidenza d'Aula');
          recordPoliticianHistory(game.leader.name, `Eletto ${isSen ? 'Presidente del Senato' : 'Presidente della Camera'} con ${yesVotes} voti`, isSen ? 'Presidente del Senato' : 'Presidente della Camera');
          enforceSingleOfficeRule();
          addFeed(`🏛️ <strong>Fumata bianca in aula (${yesVotes} voti):</strong> La maggioranza accoglie la tua candidatura di corrente ed elegge <strong>${game.leader.name} (${p.short})</strong> nuovo <strong>${isSen? 'Presidente del Senato': 'Presidente della Camera'}</strong>!`, 'ok');
        } else {
          game.govStability = Math.max(15, game.govStability - 10);
          addFeed(`❌ <strong>Fumata nera (${yesVotes}/201 voti):</strong> I gruppi di maggioranza hanno accolto la candidatura di ${game.leader.name}, ma i franchi tiratori hanno bloccato l'elezione in Aula.`, 'cr');
        }
      } else {
        addFeed(`⚖️ <strong>Proposta respinta dai capigruppo:</strong> La segreteria di <strong>${p.short}</strong> e gli alleati di maggioranza ritengono prematuro riaprire la casella della <strong>Presidenza ${isSen? 'del Senato': 'della Camera'}</strong> (resta ${curSpeaker?.name || 'l\'attuale titolare'}).`, 'cr');
      }
      updateAllUI();
    }

    /* PUNTI 2, 12, 16, 17 (v6.2) & PUNTO 1, 3, 7 (1.7.1): FORMAZIONE DEL GOVERNO A 15 MINISTERI CON UNICITÀ RIGOROSA DELLE CARICHE */
export function setDraftOfficeSlot(slotKey, polId) {
      const pol = POLITICIANS.find(x => x.id === polId);
      if (!pol) return;
      if (slotKey !== 'senate' && slotKey !== 'chamber' && isExcludedAsRecentExPremierFromCabinet(pol, pol.name, draftPMName)) {
        notifyGame(`⛔ Incompatibilità politica (1.9.7.1): ${pol.name} è il Premier uscente e non può assumere un Ministero nel governo immediatamente successivo.`);
        renderManualGovModalContent();
        return;
      }
      const conflict = getPersonCurrentOffice(pol, slotKey, true);
      if (conflict) {
        notifyGame(`⛔ Cumulo delle cariche vietato! ${pol.name} ricopre già l'incarico di "${conflict}". Ogni personalità può avere una sola carica istituzionale!`);
        renderManualGovModalContent();
        return;
      }
      if (slotKey === 'senate') setDraftSenateId(polId);
      else if (slotKey === 'chamber') setDraftChamberId(polId);
      else draftCabinet[slotKey] = polId;
      if (game.pendingDecision?.reopenType === 'manual_gov_formation' && game.pendingDecision.payload) {
        game.pendingDecision.payload.draftCabinet = { ...draftCabinet };
        game.pendingDecision.payload.draftSenateId = draftSenateId;
        game.pendingDecision.payload.draftChamberId = draftChamberId;
      }
      renderManualGovModalContent();
    }

export function generateCencelliDraft(govParties = draftGovParties, opts = {}) {
      if (!Array.isArray(govParties) || govParties.length === 0) {
        govParties = (Array.isArray(draftGovParties) && draftGovParties.length > 0)
          ? draftGovParties
          : game.parties.filter(p => p.inGov && p.seats > 0 && !isClosedRegionalParty(p));
      }
      govParties = (govParties || []).filter(p => p && !isClosedRegionalParty(p));
      if (!govParties || govParties.length === 0) govParties = [game.parties.find(p => !isClosedRegionalParty(p)) || game.parties[0]].filter(Boolean);
      const playerPol = ensurePlayerInPoliticians();
      const ids = new Set(govParties.map(p => p.id));
      const sortedG = [...govParties].sort((a, b) => (b.seats - a.seats) || (b.poll - a.poll));

      const used = new Set();
      const normName = (s) => String(s || '').replace(/\s*\((?:Tecnico|Indip\.|Bis|Unità Naz\.|Garanzia)\)/gi, '').trim().toLowerCase();
      const activeGovNames = new Set(Object.values(game.governors || {}).map(g => normName(g?.name)).filter(Boolean));
      const pmNorm = normName(draftPMName);
      const pmPartyObj = sortedG.find(pt => normName(pt.leader) === pmNorm)
        || sortedG.find(pt => pt.id === POLITICIANS.find(x => normName(x.name) === pmNorm)?.partyId)
        || sortedG[0];
      const pmPartyId = pmPartyObj?.id;

      const closedPartyIds = new Set((game.parties || []).filter(pt => isClosedRegionalParty(pt)).map(pt => pt.id));
      const isForbidden = (x) => !x
        || !isPoliticianActive(x)
        || used.has(x.id)
        || (game.isRetired && isPlayerPolitician(x))
        || (game.isImprisoned && isPlayerPolitician(x))
        || normName(x.name) === normName(game.president?.name)
        || (pmNorm && normName(x.name) === pmNorm)
        || activeGovNames.has(normName(x.name))
        || x.role === 'president'
        || x.role === 'senatore_a_vita';
      const isForbiddenForMinistry = (x) => isForbidden(x)
        || closedPartyIds.has(getEffectivePoliticianPartyId(x))
        || isExcludedAsRecentExPremierFromCabinet(x, x.name, draftPMName);

      // PUNTI 3 & 4 (1.9): BILANCIAMENTO D'HONDT DEL MANUALE CENCELLI
      const partyWeight = {};
      sortedG.forEach(pt => { partyWeight[pt.id] = 0; });
      if (pmPartyId && partyWeight[pmPartyId] !== undefined) {
        partyWeight[pmPartyId] += 4.5; // Peso di Palazzo Chigi (Presidenza del Consiglio)
      }

      // 1. Presidenti di Senato (Art. 58 Cost.: age >= 40) e Camera (1.9.9.3: pool unificato con punteggio reale, inclusi capicorrente e giocatore; rimpasto non li tocca)
      const isPlayerFormateur = normName(draftPMName) === normName(game.leader?.name);
      const spSel = selectChamberSpeakersForLegislature(sortedG, {
        isNewLegislature: opts.isNewLegislature !== undefined ? Boolean(opts.isNewLegislature) : !draftIsReshuffle,
        isReshuffleOnly: Boolean(draftIsReshuffle),
        pmNorm,
        allowTech: false,
        excludedIds: used,
        isPlayerFormateur,
        skipPlayerOffer: Boolean(opts.skipPlayerOffer)
      });

      if (spSel.senateCand) {
        setDraftSenateId(spSel.senateCand.id);
        used.add(spSel.senateCand.id);
        const sPid = getEffectivePoliticianPartyId(spSel.senateCand);
        if (partyWeight[sPid] !== undefined) partyWeight[sPid] += 3.0;
      }

      if (spSel.chamberCand) {
        setDraftChamberId(spSel.chamberCand.id);
        used.add(spSel.chamberCand.id);
        const cPid = getEffectivePoliticianPartyId(spSel.chamberCand);
        if (partyWeight[cPid] !== undefined) partyWeight[cPid] += 3.0;
      }

      if (spSel.playerOffer && !isPlayerFormateur && !draftIsReshuffle) {
        game._pendingPlayerSpeakerOffer = spSel.playerOffer;
      }

      setDraftCabinet({});

      // 2. Priorità Costituzionale ai Segretari Nazionali dei primi 2 partiti alleati (futuri Vicepremier, es. Tajani per FI agli Esteri, Salvini per Lega al MIT/Interni)!
      const alliedParties = sortedG.filter(pt => pt.id !== pmPartyId);
      for (const ap of alliedParties.slice(0, 2)) {
        const secNorm = normName(ap.leader);
        const secPol = (playerPol && game.playerPartyId === ap.id && normName(playerPol.name) === secNorm)
          ? playerPol
          : POLITICIANS.find(x => getEffectivePoliticianPartyId(x) === ap.id && normName(x.name) === secNorm);
        if (secPol && !isForbiddenForMinistry(secPol)) {
          const topPrefs = [secPol.pref, 'esteri', 'mit', 'interni', 'mef', 'mimit', 'difesa', 'lavoro', 'giustizia'];
          const chosenMinId = topPrefs.find(mId => mId && !draftCabinet[mId] && MINISTRIES.some(m => m.id === mId));
          if (chosenMinId) {
            const mObj = MINISTRIES.find(m => m.id === chosenMinId);
            draftCabinet[chosenMinId] = secPol.id;
            used.add(secPol.id);
            partyWeight[ap.id] = (partyWeight[ap.id] || 0) + (mObj?.weight || 2);
          }
        }
      }

      // 3. Se il giocatore fa parte della maggioranza (es. Capocorrente o Segretario di 3°/4° alleato) e non ha ancora un incarico né cariche incompatibili, entra in CdM
      const playerBusyOffice = getPersonCurrentOffice(playerPol, null, true);
      if (playerPol && ids.has(game.playerPartyId) && !used.has(playerPol.id) && !isForbiddenForMinistry(playerPol) && !playerBusyOffice && !game.president.isPlayer) {
        const preferredOrder = [playerPol.pref, 'mimit', 'difesa', 'esteri', 'interni', 'mef', 'giustizia', 'cultura', 'mit', 'lavoro', 'mase', 'mur', 'turismo'];
        const targetM = preferredOrder.find(mId => mId && !draftCabinet[mId] && MINISTRIES.some(m => m.id === mId));
        if (targetM) {
          const mObj = MINISTRIES.find(m => m.id === targetM);
          draftCabinet[targetM] = playerPol.id;
          used.add(playerPol.id);
          partyWeight[game.playerPartyId] = (partyWeight[game.playerPartyId] || 0) + (mObj?.weight || 2);
        }
      }

      // 4. Ripartizione proporzionale D'Hondt per peso di tutti i restanti dicasteri (dal peso 3 al peso 1)
      const remainingMins = MINISTRIES.filter(m => !draftCabinet[m.id]).sort((a, b) => b.weight - a.weight);
      remainingMins.forEach(m => {
        // Scegli il partito della coalizione con il quoziente D'Hondt più alto: Seggi / (PesoAttuale + 1)
        let bestParty = sortedG[0];
        let bestQuotient = -1;
        for (const pt of sortedG) {
          const effectiveSeats = Math.max(1, pt.seats || Math.round(pt.poll * 4));
          const q = effectiveSeats / ((partyWeight[pt.id] || 0) + 1.0);
          if (q > bestQuotient) {
            bestQuotient = q;
            bestParty = pt;
          }
        }
        const tp = bestParty;
        const partyCandidates = POLITICIANS.filter(x => !isForbiddenForMinistry(x) && getEffectivePoliticianPartyId(x) === tp.id)
          .sort((a, b) => ((b.pref === m.id ? 25 : 0) + (b.comp || 75) + getPoliticianReputation(b) * 0.5) - ((a.pref === m.id ? 25 : 0) + (a.comp || 75) + getPoliticianReputation(a) * 0.5));
        let cand = partyCandidates[0];
        // Direttiva B.1 (1.9.8): se il partito avente diritto secondo Cencelli ha esaurito i quadri liberi (es. molti governatori), genera 1 quadro del partito
        if (!cand && tp && tp.id !== 'ind' && tp.id !== 'tech') {
          const genMin = generateNewPolitician(tp.id, { pushToRoster: true, minAge: 36, maxAge: 62 });
          genMin.pref = m.id;
          genMin.role = `Deputato / Esperto ${tp.short}`;
          invalidatePoliticianCache();
          cand = genMin;
        }
        cand = cand
          || POLITICIANS.find(x => !isForbiddenForMinistry(x) && ids.has(getEffectivePoliticianPartyId(x)) && x.pref === m.id)
          || POLITICIANS.find(x => !isForbiddenForMinistry(x) && ids.has(getEffectivePoliticianPartyId(x)))
          || POLITICIANS.find(x => !isForbiddenForMinistry(x) && getEffectivePoliticianPartyId(x) === 'tech')
          || POLITICIANS.find(x => !isForbiddenForMinistry(x));
        if (cand) {
          draftCabinet[m.id] = cand.id;
          used.add(cand.id);
          const candPid = getEffectivePoliticianPartyId(cand);
          const assignedPid = ids.has(candPid) ? candPid : tp.id;
          partyWeight[assignedPid] = (partyWeight[assignedPid] || 0) + m.weight;
        }
      });
    }

export function openManualGovernmentFormationModal(govParties, pmName, coalKey, opts = {}) {
      // PUNTO 2 (1.9): Barriera costituzionale assoluta — solo il Presidente del Consiglio incaricato (o il Presidente Esecutivo nel Presidenzialismo) compone il Governo!
      const isDesignatedPM = normPolName(pmName) === normPolName(game.leader?.name)
        || (game.stateForm === 'presidenziale' && game.president?.isPlayer)
        || game.isDictatorship;
      setDraftIsReshuffle(Boolean(opts?.isReshuffle));
      if (!isDesignatedPM) {
        autoFormGovAI(govParties, pmName, coalKey);
        return;
      }
      setDraftGovParties(govParties);
      setDraftPMName(pmName);
      setDraftCoalKey(coalKey);
      generateCencelliDraft(govParties);
      if (opts?.restoredDraft) {
        if (opts.restoredDraft.cabinet && typeof opts.restoredDraft.cabinet === 'object') {
          setDraftCabinet({ ...opts.restoredDraft.cabinet });
        }
        if (opts.restoredDraft.senateId) setDraftSenateId(opts.restoredDraft.senateId);
        if (opts.restoredDraft.chamberId) setDraftChamberId(opts.restoredDraft.chamberId);
      }
      renderManualGovModalContent();
      if (!opts?.isReshuffle) {
        const govFormKey = `manual_gov_formation:${game.turn}`;
        openModal(undefined, undefined, undefined, {
          kind: 'decision',
          eventKey: govFormKey,
          pendingDecision: {
            key: govFormKey,
            title: `Formazione Governo ${pmName}`,
            reopenType: 'manual_gov_formation',
            payload: {
              pmName,
              coalKey,
              partyIds: govParties.map(p => p.id),
              draftCabinet: { ...draftCabinet },
              draftSenateId,
              draftChamberId
            }
          },
          reopenHandler: () => openManualGovernmentFormationModal(govParties, pmName, coalKey, opts)
        });
      } else {
        openModal();
      }
    }

export function renderManualGovModalContent() {
      ensurePlayerInPoliticians();
      const govParties = draftGovParties;
      const ids = new Set(govParties.map(p => p.id));
      const totS = govParties.reduce((s,p)=>s+p.seats,0) || 1;
      const pool = POLITICIANS.filter(pol => isPoliticianActive(pol) && (getEffectivePoliticianPartyId(pol) === 'tech' || ids.has(getEffectivePoliticianPartyId(pol)) || (pol.isPlayer && !game.isRetired && !game.isDead)));
      const pmPartyForDraft = govParties.find(pt => normPolName(pt.leader) === normPolName(draftPMName))
        || govParties.find(pt => pt.id === POLITICIANS.find(x => normPolName(x.name) === normPolName(draftPMName))?.partyId);
      const totalCencelliWeight = MINISTRIES.reduce((s,m)=>s+m.weight, 0) + 6 + (pmPartyForDraft ? 4 : 0);

      const senPol = POLITICIANS.find(x => x.id === draftSenateId && isPoliticianActive(x)) || pool.find(x => getPoliticianAge(x) >= 40) || pool[0];
      const chPol = POLITICIANS.find(x => x.id === draftChamberId && isPoliticianActive(x)) || pool.find(x => x.id !== senPol?.id) || pool[0];
      const lookupDraftOffice = buildOfficeLookupMap(true);
      const partyById = new Map(game.parties.map(pt => [pt.id, pt]));

      const cencelliRows = govParties.map(p => {
        const expW = Math.round((p.seats / totS) * totalCencelliWeight);
        let actW = MINISTRIES.filter(m => {
          const pol = POLITICIANS.find(x => x.id === draftCabinet[m.id]);
          return pol && pol.partyId === p.id;
        }).reduce((s,m)=>s+m.weight, 0);
        if (senPol && senPol.partyId === p.id) actW += 3;
        if (chPol && chPol.partyId === p.id) actW += 3;
        if (pmPartyForDraft && pmPartyForDraft.id === p.id) actW += 4;
        const estSat = Math.max(20, Math.min(100, Math.round(78 + (actW - expW) * 5)));
        return { p, expW, actW, estSat };
      });

      const mefPol = POLITICIANS.find(x => x.id === draftCabinet['mef']);
      const estPol = POLITICIANS.find(x => x.id === draftCabinet['esteri']);
      const mefParty = game.parties.find(x => x.id === mefPol?.partyId);
      const estParty = game.parties.find(x => x.id === estPol?.partyId);
      const quirinaleWarning = ((mefParty && mefParty.stances.eu === 4) || (estParty && estParty.stances.foreign === 0 && game.inNATO))
        ? `⚠️ <strong>RILIEVO DEL QUIRINALE:</strong> Il Presidente ${game.president.name} esprime preoccupazione per un profilo anti-trattati al MEF o alla Farnesina (-10% Fiducia Colle se confermato).`
        : `✅ <strong>GRADIMENTO DEL QUIRINALE:</strong> Il Presidente della Repubblica ${game.president.name} è pronto a firmare i decreti di nomina dei ${MINISTRIES.length} Ministri.`;

      document.getElementById('mTag').textContent = `FORMAZIONE DEL GOVERNO ${draftPMName.toUpperCase()} • SCIOGLIMENTO DELLA RISERVA`;
      document.getElementById('mTitle').textContent = `🏛️ Componi il Consiglio dei ${MINISTRIES.length} Ministri ed Eleggi i Presidenti delle Camere`;
      document.getElementById('mBody').innerHTML = `
        Nella realtà costituzionale italiana, il Presidente del Consiglio incaricato (<strong>${draftPMName}</strong>) propone al Presidente della Repubblica la <strong>lista dei ${MINISTRIES.length} Ministri</strong>, mentre la maggioranza elegge i <strong>Presidenti di Senato e Camera</strong>. <em>Ogni personalità può ricoprire una sola carica istituzionale!</em><br>
        <div style="margin:8px 0; padding:8px; border-radius:8px; background:var(--bg-2); border:1px solid var(--gold-bd);">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:5px; flex-wrap:wrap; gap:6px;">
            <strong style="color:var(--gold-lt);">⚖️ Equilibrio Manuale Cencelli (${MINISTRIES.length} Ministeri + Presidenze Camere):</strong>
            <button class="btn" style="padding:3px 9px; font-size:11px;" onclick="generateCencelliDraft(draftGovParties);renderManualGovModalContent()">✨ Ribilancia Automaticamente</button>
          </div>
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            ${cencelliRows.map(r => `<span style="background:var(--bg-1); padding:3px 8px; border-radius:6px; border:1px solid ${r.actW>=r.expW-2?'#10b981':'#ef4444'};"><strong style="color:${r.p.color};">${r.p.short}</strong> (${r.p.seats} seggi): Peso <strong>${r.actW}/${r.expW}</strong> • Soddisf.: <strong>${r.estSat}%</strong></span>`).join('')}
          </div>
          <div style="margin-top:6px; font-size:11.5px;">${quirinaleWarning}</div>
        </div>

        <!-- SEZIONE PRESIDENTI DI SENATO E CAMERA (UNICITÀ CARICHE PUNTO 2 & 12) -->
        <div class="grid2" style="margin-bottom:10px;">
          <div class="box" style="border-color:var(--gold-bd);">
            <h4 style="color:var(--gold-lt);">🏛️ Presidente del Senato (Palazzo Madama — 2ª Carica)</h4>
            <p style="font-size:11px; margin-bottom:4px;">${draftIsReshuffle ? 'In carica per la Legislatura (Art. 63 Cost. — un rimpasto di governo non sostituisce i Presidenti d\'Aula).' : 'Supplente del Presidente della Repubblica (+3 Peso Cencelli al partito scelto).'}</p>
            <select onchange="setDraftOfficeSlot('senate', this.value)" style="font-size:12px; padding:6px;" ${draftIsReshuffle ? 'disabled' : ''}>
              ${POLITICIANS.filter(x => isPoliticianActive(x) && ids.has(getEffectivePoliticianPartyId(x)) && getPoliticianAge(x) >= 40).map(pol => {
                const pO = partyById.get(getEffectivePoliticianPartyId(pol));
                const busy = lookupDraftOffice(pol, 'senate');
                return `<option value="${pol.id}" ${pol.id===draftSenateId?'selected':''} ${busy?'disabled':''}>${pol.name} (${getPoliticianAge(pol)}a, ${pO?pO.short:'Magg.'})${busy?` [Già: ${busy}]`:''}</option>`;
              }).join('')}
            </select>
          </div>
          <div class="box" style="border-color:var(--gold-bd);">
            <h4 style="color:var(--gold-lt);">🪑 Presidente della Camera (Montecitorio — 3ª Carica)</h4>
            <p style="font-size:11px; margin-bottom:4px;">${draftIsReshuffle ? 'In carica per la Legislatura (Art. 63 Cost. — un rimpasto di governo non sostituisce i Presidenti d\'Aula).' : 'Controlla il calendario dei DDL in Aula (+3 Peso Cencelli, +10% voto leggi).'}</p>
            <select onchange="setDraftOfficeSlot('chamber', this.value)" style="font-size:12px; padding:6px;" ${draftIsReshuffle ? 'disabled' : ''}>
              ${POLITICIANS.filter(x => isPoliticianActive(x) && ids.has(getEffectivePoliticianPartyId(x)) && getPoliticianAge(x) >= 25).map(pol => {
                const pO = partyById.get(getEffectivePoliticianPartyId(pol));
                const busy = lookupDraftOffice(pol, 'chamber');
                return `<option value="${pol.id}" ${pol.id===draftChamberId?'selected':''} ${busy?'disabled':''}>${pol.name} (${getPoliticianAge(pol)}a, ${pO?pO.short:'Magg.'})${busy?` [Già: ${busy}]`:''}</option>`;
              }).join('')}
            </select>
          </div>
        </div>

        <!-- SEZIONE 15 MINISTRI SCELTI MANUALMENTE (PUNTI 2, 12, 16, 17) -->
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; max-height:310px; overflow-y:auto; padding-right:4px;">
          ${MINISTRIES.map(m => {
            const curId = draftCabinet[m.id];
            return `
              <div class="box" style="padding:8px; margin-bottom:0;">
                <div style="display:flex; justify-content:space-between; font-size:11.5px; margin-bottom:3px;">
                  <strong style="color:var(--gold-lt);">${m.name}</strong>
                  <span style="color:var(--muted);">Peso ${m.weight}</span>
                </div>
                <select onchange="setDraftOfficeSlot('${m.id}', this.value)" style="font-size:11.5px; padding:5px;">
                  ${pool.map(pol => {
                    const pO = partyById.get(pol.partyId);
                    const polBadge = pO ? pO.short : getIndependentIdeologyMeta(pol).shortBadge;
                    const busy = lookupDraftOffice(pol, m.id);
                    const exPmBlocked = isExcludedAsRecentExPremierFromCabinet(pol, pol.name, draftPMName);
                    const isDis = Boolean(busy || exPmBlocked);
                    const disTag = busy ? ` [Già: ${busy}]` : (exPmBlocked ? ` [Ex Premier uscente — non ministrabile]` : '');
                    return `<option value="${pol.id}" ${pol.id===curId?'selected':''} ${isDis?'disabled':''}>${pol.isPlayer?'👤 [TU] ':''}${pol.name} (${polBadge} • Comp.${pol.comp})${pol.pref===m.id?' ⭐':''}${disTag}</option>`;
                  }).join('')}
                </select>
              </div>
            `;
          }).join('')}
        </div>
      `;

      const box = document.getElementById('mChoices');
      box.innerHTML = '';
      const btnConfirm = document.createElement('button');
      btnConfirm.className = 'btn-gold';
      btnConfirm.style.marginTop = '8px';
      btnConfirm.innerHTML = `🇮🇹 Sciogli la Riserva, Giura nelle mani di ${game.president.name} e Vota la Fiducia alle Camere →`;
      btnConfirm.onclick = () => {
        finalizeManualGovernment();
      };
      box.appendChild(btnConfirm);

      if (!game.isDictatorship && game.stateForm !== 'presidenziale') {
        const btnDecline = document.createElement('button');
        btnDecline.className = 'm-btn';
        btnDecline.style.marginTop = '6px';
        btnDecline.innerHTML = `<strong>↩️ Rimetti il Mandato al Quirinale (Rinuncia all'Incarico)</strong><span>Chiudi il tavolo e lascia che il Presidente ${game.president.name} prosegua le consultazioni con altri leader</span>`;
        btnDecline.onclick = () => {
          const prevKey = game.pendingDecision?.reopenType === 'manual_gov_formation' ? game.pendingDecision.key : null;
          if (prevKey) clearPendingDecision(prevKey);
          recordInstitutionalMemory({
            polId: 'player_leader_pol',
            name: game.leader.name,
            partyId: game.playerPartyId || 'ind',
            kind: 'mandate_refusal',
            cooldownDays: 730,
            reason: 'Rinuncia all\'incarico in fase di composizione della lista dei Ministri'
          });
          addFeed(`↩️ <strong>Rinuncia ALL'INCARICO:</strong> <strong>${game.leader.name}</strong> rimette il mandato nelle mani del Presidente <strong>${game.president.name}</strong> prima del giuramento.`, 'cr');
          closeModal({ resolveDecision: true, eventKey: prevKey });
          openQuirinaleCrisisConsultationsModal(game.currentPM, !!game.isTechnicalGov, { playerDeclinedMandate: true });
          updateAllUI();
        };
        box.appendChild(btnDecline);
      }
    }

export function finalizeManualGovernment() {
      if (game.pendingDecision?.reopenType === 'manual_gov_formation') {
        clearPendingDecision(game.pendingDecision.key);
      }
      const ids = new Set(draftGovParties.map(p => p.id));
      const totS = draftGovParties.reduce((s,p)=>s+p.seats,0) || 1;
      const totalCencelliWeight = MINISTRIES.reduce((s,m)=>s+m.weight, 0) + 6;
      const isReshuffleOnly = Boolean(draftIsReshuffle);
      setDraftIsReshuffle(false);
      game.parties.forEach(p => { p.inGov = ids.has(p.id); });
      if (!isReshuffleOnly) {
        registerNewSwornCabinet({
          pmName: draftPMName,
          kind: 'political',
          coalName: getCoalName(draftCoalKey),
          partyShorts: draftGovParties.map(p => p.short)
        });
      } else if (Array.isArray(game.governmentHistory) && game.governmentHistory.length > 0) {
        const curRec = game.governmentHistory[game.governmentHistory.length - 1];
        if (curRec && curRec.endTurn === null) curRec.partyShorts = draftGovParties.map(p => p.short);
      }
      game.currentPM = draftPMName;
      game.currentGovCoalId = draftCoalKey;
      game.isTechnicalGov = false;
      game.techGovMode = null;
      game.govStability = 80;
      // Art. 60 Cost.: un rimpasto o cambio di Governo a legislatura in corso NON proroga i 5 anni della Legislatura (aggiorna solo se la scadenza era già superata)
      if (!game.nextElectionDate || game.nextElectionDate <= game.date) {
        game.nextElectionDate = new Date(game.date.getFullYear() + 5, game.date.getMonth(), game.date.getDate());
      }

      if (!isReshuffleOnly) {
        recordPoliticianHistory(draftPMName, `Presidente del Consiglio dei Ministri — ${game.currentGovName}`, `Presidente del Consiglio`);
      }

      const fallbackActivePool = POLITICIANS.filter(x => isPoliticianActive(x, { excludePlayer: true }) && (ids.has(getEffectivePoliticianPartyId(x)) || getEffectivePoliticianPartyId(x) === 'tech'));
      const fallbackMinPool = fallbackActivePool.filter(x => !isExcludedAsRecentExPremierFromCabinet(x, x.name, null));
      const usedFinalIds = new Set();
      MINISTRIES.forEach(m => {
        const rawMinPol = POLITICIANS.find(x => x.id === draftCabinet[m.id] && isPoliticianActive(x));
        const minPol = (rawMinPol && !isExcludedAsRecentExPremierFromCabinet(rawMinPol, rawMinPol.name, null))
          ? rawMinPol
          : fallbackMinPool.find(x => !usedFinalIds.has(x.id));
        const mClean = m.name.split(' (')[0];
        if (minPol) {
          game.cabinet[m.id] = minPol;
          usedFinalIds.add(minPol.id);
          recordPoliticianHistory(minPol.name, `Ministro ${mClean}`, `Ministro ${mClean}`);
        }
      });
      if (!isReshuffleOnly) {
        game.senateSpeaker = POLITICIANS.find(x => x.id === draftSenateId && isPoliticianActive(x))
          || fallbackActivePool.find(x => !usedFinalIds.has(x.id) && getPoliticianAge(x) >= 40)
          || fallbackActivePool[0];
        if (game.senateSpeaker) usedFinalIds.add(game.senateSpeaker.id);
        game.chamberSpeaker = POLITICIANS.find(x => x.id === draftChamberId && isPoliticianActive(x))
          || fallbackActivePool.find(x => !usedFinalIds.has(x.id) && getPoliticianAge(x) >= 25)
          || fallbackActivePool[1] || fallbackActivePool[0];
        if (game.senateSpeaker) {
          recordPoliticianHistory(game.senateSpeaker.name, `Presidente del Senato della Repubblica`, `Presidente del Senato`);
        }
        if (game.chamberSpeaker) {
          recordPoliticianHistory(game.chamberSpeaker.name, `Presidente della Camera dei Deputati`, `Presidente della Camera`);
        }
      }
      enforceSingleOfficeRule();

      const pmPartyObj = draftGovParties.find(pt => normPolName(pt.leader) === normPolName(draftPMName))
        || draftGovParties.find(pt => pt.id === POLITICIANS.find(x => normPolName(x.name) === normPolName(draftPMName))?.partyId);
      const totalCencelliWeightFinal = totalCencelliWeight + (pmPartyObj ? 4 : 0);

      draftGovParties.forEach(p => {
        const expW = Math.round((p.seats / totS) * totalCencelliWeightFinal);
        let actW = MINISTRIES.filter(m => game.cabinet[m.id]?.partyId === p.id).reduce((s,m)=>s+m.weight, 0);
        if (game.senateSpeaker?.partyId === p.id) actW += 3;
        if (game.chamberSpeaker?.partyId === p.id) actW += 3;
        if (pmPartyObj && pmPartyObj.id === p.id) actW += 4;
        game.allySatisfaction[p.id] = Math.max(20, Math.min(100, Math.round(78 + (actW - expW) * 5)));
      });

      // PUNTO 4 (1.9): I Vicepremier sono prioritariamente i Segretari Nazionali dei principali partiti alleati di coalizione (es. Tajani per FI, Salvini per Lega)!
      if (!game.isTechnicalGov) {
        const pmPartyId = pmPartyObj?.id || POLITICIANS.find(x => normPolName(x.name) === normPolName(draftPMName))?.partyId || game.playerPartyId;
        const alliedGovParties = draftGovParties.filter(p => p.id !== pmPartyId).sort((a,b) => b.seats - a.seats || b.poll - a.poll);
        const newVPs = [];
        for (const ap of alliedGovParties) {
          if (newVPs.length >= 2) break;
          const secInCab = Object.values(game.cabinet).find(m => m && m.partyId === ap.id && normPolName(m.name) === normPolName(ap.leader));
          if (secInCab) {
            newVPs.push(secInCab.id);
          } else {
            const apMinisters = Object.values(game.cabinet).filter(m => m && m.partyId === ap.id);
            if (apMinisters.length > 0) {
              apMinisters.sort((a,b) => (getPoliticianReputation(b) + (b.comp || 0)) - (getPoliticianReputation(a) + (a.comp || 0)));
              newVPs.push(apMinisters[0].id);
            }
          }
        }
        game.vicePremiers = newVPs;
      } else {
        game.vicePremiers = [];
      }

      const myMin = getPlayerMinistry();
      addFeed(isReshuffleOnly
        ? `🏛️ <strong>RIMPASTO DEL ${game.currentGovName.toUpperCase()}:</strong> Giurano al Quirinale i nuovi Ministri dell'Esecutivo guidato da <strong>${game.currentPM}</strong>.`
        : `🏛️ <strong>GIURAMENTO AL QUIRINALE E FIDUCIA:</strong> Nasce il <strong>${game.currentGovName}</strong> (${game.currentPM})! Eletti <strong>${game.senateSpeaker.name}</strong> Presidente del Senato e <strong>${game.chamberSpeaker.name}</strong> Presidente della Camera.${myMin && game.currentPM !== game.leader.name ? ` <strong>Il Premier ${game.currentPM} ti ha nominato Ministro (${myMin.ministry.name})!</strong>` : ''}`, 'ok');
      setTicker(isReshuffleOnly
        ? `RIMPASTO: Aggiornata la squadra di governo del ${game.currentGovName}.`
        : `NUOVO GOVERNO: Giura al Quirinale il ${game.currentGovName} (${game.currentPM})!`);
      closeModal();
      updateAllUI();
    }

export function autoFormGovAI(govParties, pmName, coalKey, opts = {}) {
      setDraftIsReshuffle(false);
      setDraftGovParties(govParties);
      setDraftPMName(pmName);
      setDraftCoalKey(coalKey);
      generateCencelliDraft(govParties, opts);
      finalizeManualGovernment();
    }


export function prisonAction(mode) {
      if (!game.isImprisoned) return;
      if (mode === 'memoir') {
        if (game.ap < 20) { notifyGame("Servono 20 ⚡!"); return; }
        if (!useTurnAction('prison_memoir', 'Memoriale da Rebibbia')) return;
        game.ap -= 20;
        adjustPlayerReputation(1, 'Direttiva ministeriale');
        if (game.leader._ministryTracker) game.leader._ministryTracker.actionsCount++;
        game.prisonDaysLeft = Math.max(0, game.prisonDaysLeft - 120);
        addFeed(`📖 <strong>Memoriale da Rebibbia:</strong> Il libro scritto in cella da <strong>${game.leader.name}</strong> riaccende il dibattito nel Paese (+2 Reputazione, -120 giorni di pena per buona condotta).`);
      } else if (mode === 'appeal') {
        if (game.ap < 30 || game.funds < 25) { notifyGame("Servono € 25k e 30 ⚡ per il collegio difensivo in Cassazione/CEDU!"); return; }
        if (!useTurnAction('prison_appeal', 'Ricorso in Cassazione/CEDU')) return;
        game.ap -= 30;
        applyFundsDelta(-25, { source: "Ricorso Cassazione/CEDU", feedFn: addFeed });
        game.prisonDaysLeft = Math.max(0, game.prisonDaysLeft - 365);
        addFeed(`⚖️ <strong>Sentenza di revisione:</strong> Il collegio difensivo ottiene uno sconto di pena di 1 anno per <strong>${game.leader.name}</strong>!`);
      } else if (mode === 'pardon') {
        if (game.ap < 40) { notifyGame("Servono 40 ⚡!"); return; }
        if (game.prisonDaysLeft > 730 && game.president.trust < 65) {
          notifyGame(`Il Quirinale respinge l'istanza: devi aver ridotto la pena residua sotto i 2 anni (730 giorni, attuali: ${game.prisonDaysLeft}g) o avere almeno il 65% di Fiducia al Colle!`);
          return;
        }
        if (!useTurnAction('prison_pardon', 'Istanza di Grazia')) return;
        game.ap -= 40;
        game.isImprisoned = false;
        game.prisonDaysLeft = 0;
        game.prisonReason = null;
        addFeed(`🕊️ <strong>Grazia presidenziale del Quirinale:</strong> Il Presidente ${game.president.name} firma il decreto di Grazia per <strong>${game.leader.name}</strong>! Torni in libertà come Indipendente.`, 'ok');
      } else if (mode === 'escape') {
        if (game.ap < 45 || game.funds < 45) { notifyGame("Servono € 45k e 45 ⚡ per organizzare un piano di evasione clandestina!"); return; }
        if (!useTurnAction('prison_escape', 'Piano di Evasione')) return;
        game.ap -= 45;
        applyFundsDelta(-45, { source: "Piano di evasione", feedFn: addFeed });
        if (Math.random() < 0.45) {
          game.isImprisoned = false;
          game.prisonDaysLeft = 0;
          game.inExile = true;
          game.exileHost = (game.foreignRels.russia || 18) >= 50 ? "Mosca (Russia)" : "Sudamerica";
          addFeed(`🚁 <strong>Clamorosa evasione da Rebibbia!</strong> <strong>${game.leader.name}</strong> evade con l'aiuto di un commando esterno e ripara in esilio politico a <strong>${game.exileHost}</strong>!`, 'cr');
        } else {
          game.prisonDaysLeft += 365;
          adjustPlayerReputation(-10, 'Tentativo di evasione fallito');
          addFeed(`🚓 <strong>Evasione sventata a Rebibbia!</strong> La Polizia Penitenziaria blocca il tentativo di fuga di <strong>${game.leader.name}</strong>: +1 anno di carcere duro!`, 'cr');
        }
      }
      if (game.isImprisoned && game.prisonDaysLeft <= 0) {
        game.isImprisoned = false;
        game.prisonDaysLeft = 0;
        game.prisonReason = null;
        addFeed(`🔓 <strong>Scarcerazione da Rebibbia:</strong> <strong>${game.leader.name}</strong> ha scontato l'intera pena e torna in libertà!`, 'ok');
      }
      updateAllUI();
    }

export function indAction(type) {
      if (game.isImprisoned) { notifyGame("Sei detenuto a Rebibbia! Devi prima uscire dal carcere."); return; }
      if (game.isRetired) { notifyGame("❌ ModalitÀ spettatore:\nSei ritirato dalla vita politica attiva!"); return; }
      if (type === 'found_party' && game.president.isPlayer && game.stateForm !== 'presidenziale') {
        notifyGame("❌ IncompatibilitÀ costituzionale:\nIl Capo dello Stato è figura super partes e non può fondare partiti politici durante il mandato al Quirinale! Rassegna prima le dimissioni dal Colle.");
        return;
      }
      if (type === 'saggio') {
        if (game.ap < 20) { notifyGame("Servono 20 ⚡!"); return; }
        if (!useTurnAction('ind_saggio', 'Pubblica Saggio Programmatico')) return;
        game.ap -= 20; adjustPlayerReputation(1, 'Saggio programmatico');
        addFeed(`📘 Il nuovo libro-manifesto di <strong>${game.leader.name}</strong> è in libreria (+1 Reputazione).`);
      } else if (type === 'cernobbio') {
        if (game.ap < 25) { notifyGame("Servono 25 ⚡!"); return; }
        if (!useTurnAction('ind_cernobbio', 'Relazione al Forum di Cernobbio')) return;
        game.ap -= 25; const _cernRes = applyFundsDelta(40, { source: "Forum di Cernobbio", notifyOnCap: true, feedFn: addFeed }); adjustPlayerReputation(2, 'Forum di Cernobbio');
        addFeed(`🎙️ Intervento al Forum Ambrosetti di Cernobbio di <strong>${game.leader.name}</strong> (+2 Reputazione${_cernRes.applied > 0 ? `, +€ ${_cernRes.applied}k` : ""})${_cernRes.overflow > 0 ? ` — tetto € 500k raggiunto` : ""}.`);
      } else if (type === 'found_party') {
        if (game.funds < 80 || game.ap < 35) { notifyGame("Servono € 80k e 35 ⚡ per fondare un nuovo partito nazionale!"); return; }
        if (hasUsedTurnAction('ind_found_party')) {
          notifyGame(`⏳ Hai già svolto Fondazione Partito oggi (${fmtDate(game.date)})!\nFai avanzare il calendario di almeno +1 Giorno prima di ripetere la stessa azione.`);
          return;
        }
        openCustomPartyCreationModal('found');
        return;
      } else notifyGame("Risorse insufficienti!");
      updateAllUI();
    }

export function internalPartyAction(mode) {
      if (game.isRetired) { notifyGame("❌ ModalitÀ spettatore:\nSei ritirato dalla vita politica attiva!"); return; }
      if (game.president.isPlayer && game.stateForm !== 'presidenziale') {
        notifyGame("❌ NeutralitÀ del quirinale:\nIl Capo dello Stato è super partes e non partecipa alla vita interna di correnti o partiti!");
        return;
      }
      const p = getP();
      if (mode === 'build_faction') {
        if (game.funds < 25 || game.ap < 20) { notifyGame("Servono € 25k e 20 ⚡!"); return; }
        if (!useTurnAction('party_build_faction', 'Raduna i Circoli della Tua Corrente')) return;
        applyFundsDelta(-25, { source: "Assemblea corrente", feedFn: addFeed }); game.ap -= 20;
        game.leader.internalSupport = Math.min(95, game.leader.internalSupport + 8);
        if (game.partyRole === 'member') p.leaderTrust = Math.max(25, (p.leaderTrust || 75) - 6);
        addFeed(`🤝 Assemblea nazionale della tua corrente in <strong>${p.short}</strong>: il tuo peso interno sale al <strong>${game.leader.internalSupport}%</strong>!`);
      } else if (mode === 'challenge_congress') {
        const resolvedCand = resolveValidCongressChallenger(p);
        if (!resolvedCand || normPolName(resolvedCand.opponentName) === normPolName(game.leader.name)) {
          notifyGame(`🏛️ Nessuna sfida congressuale disponibile:\nNon è presente alcun candidato alternativo valido contro cui convocare un congresso in ${p.short}.`);
          return;
        }
        const curY = game.date.getFullYear();
        const nextCongY = p.nextCongYear || (curY + 2);
        const turnsSinceLastCong = game.turn - (game.lastCongressTurn || -365);
        const isCrisis = ((p.leaderTrust || 75) <= 42 || game.leader.internalSupport >= 68);
        if (curY < nextCongY && !isCrisis) {
          notifyGame(`⏳ Congresso ordinario non ancora convocabile (Art. 12 Statuto):`);
          return;
        }
        if (turnsSinceLastCong < 180) {
          notifyGame(`⏳ Hai già celebrato un Congresso di recente in ${p.short}! Devono trascorrere almeno 180 giorni tra due assisi congressuali (ancora ${180 - turnsSinceLastCong} giorni).`);
          return;
        }
        if (game.ap < 35) { notifyGame("Servono 35 ⚡ per raccogliere le firme dei delegati e convocare il Congresso!"); return; }
        if (!useTurnAction('party_challenge_congress', 'Convocazione Congresso')) return;
        game.ap -= 35;
        openPartyCongressModal(p, `Raccolta firme promossa da ${game.leader.name} per sfidare la segreteria di ${resolvedCand.opponentName}`);
      } else if (mode === 'pacify') {
        if (game.ap < 20) { notifyGame("Servono 20 ⚡!"); return; }
        if (!useTurnAction('party_pacify', 'Patto Interno coi Capicorrente')) return;
        game.ap -= 20;
        p.cohesion = Math.min(100, (p.cohesion || 75) + 10);
        p.leaderTrust = Math.min(95, (p.leaderTrust || 75) + 8);
        addFeed(`🕊️ Accordo unitario in direzione nazionale di <strong>${p.short}</strong> (+10% Coesione, +8% Fiducia Base).`);
      } else if (mode === 'split') {
        if (game.ap < 40) { notifyGame("Servono 40 ⚡!"); return; }
        if (hasUsedTurnAction('party_split')) {
          notifyGame(`⏳ Hai già svolto Guida una Scissione oggi (${fmtDate(game.date)})!\nFai avanzare il calendario di almeno +1 Giorno prima di ripetere la stessa azione.`);
          return;
        }
        openCustomPartyCreationModal('split', p);
        return;
      } else if (mode === 'go_ind') {
        if (!useTurnAction('party_go_ind', 'Uscita dal Partito')) return;
        const oldP = p;
        const wasPM = (game.currentPM === game.leader.name);
        const isHistoricalFounder = Boolean(oldP.founderLeader && normPolName(oldP.founderLeader) === normPolName(game.leader.name));
        const wasSecOrPM = (game.partyRole === 'secretary' || wasPM);
        detachPlayerFromParty(oldP, (pid) => generateNewPolitician(pid));
        game.leader.lastPartyChangeTurn = game.turn || 0;
        recordPoliticianPartyChange('player_leader_pol', 'ind', `Restituzione tessera ${oldP.short} (Indipendente)`);
        adjustPlayerReputation(wasSecOrPM ? -7 : -5, `Uscita da ${oldP.short} (Indipendente)`);
        game.partyRole = 'independent';
        game.playerPartyId = 'ind';
        ensurePlayerInPoliticians();
        syncGovernorsPartyAffiliation();
        ensurePartyRegionalCoverage(oldP.id);
        recordPoliticianHistory(game.leader.name, `Restituisce la tessera di ${oldP.name} (${oldP.short}) e diventa Indipendente`, `Personalità Indipendente`);
        document.body.classList.add('theme-ind');
        addFeed(`📄 <strong>Uscita dal partito:</strong> <strong>${game.leader.name}</strong> restituisce la tessera di ${oldP.name} e prosegue l'attività politica da <strong>Indipendente</strong>!`);
        if (wasPM) {
          checkAndTriggerPremierDefectionCrisis(oldP, "uscita dal partito per diventare Indipendente");
        } else if (isHistoricalFounder) {
          openPersonalPartyFateModal(oldP, null);
        } else if (oldP.poll < 1.0 && oldP.seats === 0) {
          dissolveParty(oldP, `Esaurimento elettorale dopo l'uscita di ${game.leader.name}`);
        }
      }
      updateAllUI();
    }

export function joinPartyAsMember(targetId) {
      if (game.isRetired) {
        notifyGame("❌ ModalitÀ spettatore:\nSei ritirato dalla vita politica attiva e non puoi tesserarti in un partito!");
        return;
      }
      if (game.president.isPlayer && game.stateForm !== 'presidenziale') {
        notifyGame("❌ IncompatibilitÀ costituzionale (Artt. 84 e 87 Cost.):");
        return;
      }
      if (game.inExile) {
        notifyGame("❌ Sei in esilio ALL'ESTERO:\nNon puoi tesserarti in un partito italiano mentre sei ricercato o rifugiato all'estero! Richiedi prima l'amnistia o la riabilitazione al Quirinale.");
        return;
      }
      if (game.ap < 30) { notifyGame("Servono 30 ⚡!"); return; }
      const target = game.parties.find(x => x.id === targetId);
      if (!target) return;

      // Punto 20: Bussola Politica Personale e compatibilità statutaria
      const myIdeo = game.leader.compass?.ideoScore ?? game.leader.personalIdeo ?? 2.0;
      const targetIdeo = getPartyIdeoScore(target);
      const ideoDist = Math.abs(myIdeo - targetIdeo);
      const joinRep = getPoliticianReputation(game.leader);
      if (joinRep < 25) {
        notifyGame(`❌ Isolamento politico:\nCon Reputazione ${joinRep}/100 (sotto 25) nessun partito accetta il tuo tesseramento al momento.`);
        return;
      }
      const maxJoinDist = joinRep < 35 ? 0.90 : (joinRep < 55 ? 1.40 : 1.85);
      if (ideoDist > maxJoinDist) {
        notifyGame(`❌ TESSERAMENTO RESPINTO DALLA DIREZIONE NAZIONALE DI ${target.short.toUpperCase()}:\n` +
              `La tua collocazione politica personale (${getIdeoLabel(myIdeo)}) è incompatibile con lo statuto di ${target.name} (${getIdeoLabel(targetIdeo)})!\n` +
              `Distanza ideologica eccessiva (${ideoDist.toFixed(1)} pt). Rivedi le tue posizioni o rivolgiti a una forza politica affine.`);
        return;
      }

      if (!useTurnAction('join_party', 'Cambio di Partito')) return;
      game.ap -= 30;

      const oldP = (game.partyRole !== 'independent' && game.playerPartyId !== 'ind') ? getP() : null;
      const wasPM = (oldP && game.currentPM === game.leader.name);
      const isHistoricalFounder = Boolean(oldP && oldP.founderLeader && normPolName(oldP.founderLeader) === normPolName(game.leader.name));

      if (oldP) {
        detachPlayerFromParty(oldP, (pid) => generateNewPolitician(pid));
        ensurePartyRegionalCoverage(oldP.id);
        setBetrayal(oldP.id, target.id, 1460, `Passaggio di ${game.leader.name} da ${oldP.short} a ${target.short}`);
        const swDist = Math.abs(getPartyIdeoScore(oldP) - getPartyIdeoScore(target));
        const swPen = -Math.round(Math.min(12, Math.max(5, 5 + swDist * 4.5)));
        game.leader.lastPartyChangeTurn = game.turn || 0;
        adjustPlayerReputation(swPen, `Cambio partito (${oldP.short} → ${target.short})`);
        addFeed(`⚡ <strong>Cambio di partito:</strong> <strong>${game.leader.name}</strong> lascia <strong>${oldP.short}</strong> ed entra in <strong>${target.short}</strong>!`, 'cr');
      }

      game.playerPartyId = target.id;
      game.selectedDossierPartyId = target.id;
      game.partyRole = 'member';
      syncPlayerFlagshipIssues(target);
      document.body.classList.remove('theme-ind');
      target.wingLeader = game.leader.name;
      target.wingAge = game.leader.age;
      game.leader.internalSupport = 42;
      ensurePlayerInPoliticians();
      recordPoliticianPartyChange('player_leader_pol', target.id, oldP ? `Passaggio da ${oldP.short} a ${target.short}` : `Tesseramento in ${target.short}`);
      syncGovernorsPartyAffiliation();
      {
        const t2d = computeStancesCompass2D(target.stances);
        const curC = getPoliticianCurrentCompass(ensurePlayerInPoliticians());
        shiftPoliticianCompass(ensurePlayerInPoliticians(), (t2d.economic - curC.economic) * 0.20, (t2d.social - curC.social) * 0.20, `Adesione a ${target.short}`, { maxStep: 0.22, anchorPlasticity: 0.35 });
      }
      recordPoliticianHistory(game.leader.name, `Aderisce a ${target.name} (${target.short}) come Capocorrente nazionale`, `Capocorrente ${target.short}`);
      addFeed(`➡️ <strong>INGRESSO IN ${target.short}:</strong> <strong>${game.leader.name}</strong> entra nella direzione nazionale di <strong>${target.name}</strong> (guidato da ${target.leader}) come Capocorrente col 42% dei delegati!`);
      updateAllUI();

      // Se era Presidente del Consiglio (es. Meloni che passa da FdI a Italia Viva), il Governo CADE immediatamente! (Bug Fix 2)
      if (wasPM) {
        checkAndTriggerPremierDefectionCrisis(oldP, `passaggio a ${target.name} (${getCoalName(target.coalId)})`);
      }
      // Solo il fondatore storico decide le sorti del proprio partito personale (1.9.6: Direttiva C.3)
      else if (isHistoricalFounder) {
        openPersonalPartyFateModal(oldP, target);
      } else if (oldP && oldP.poll < 1.0 && oldP.seats === 0) {
        dissolveParty(oldP, `Esaurimento elettorale dopo l'uscita di ${game.leader.name}`, target);
      }
    }

    /* PUNTO 2: MODAL PER LA CHIUSURA O TRASFORMAZIONE RADICALE DI UN PARTITO QUANDO LA SUA FIGURA DI SPICCO SE NE VA */
export function openPersonalPartyFateModal(oldParty, destParty) {
      document.getElementById('mTag').textContent = `CRISI ESISTENZIALE DI ${oldParty.name.toUpperCase()} (PUNTO 2)`;
      document.getElementById('mTitle').textContent = `⚰️ Il Destino di ${oldParty.name} senza ${game.leader.name}`;
      document.getElementById('mBody').innerHTML = `
        <strong>${oldParty.name} (${oldParty.short})</strong> era fortemente legato alla tua figura carismatica e alla tua leadership.<br><br>
        Ora che hai lasciato il partito ${destParty ? `per entrare in <strong>${destParty.name}</strong>` : 'per diventare Indipendente'}, la struttura di ${oldParty.short} (${oldParty.poll}%, ${oldParty.seats} seggi) è allo sbando.<br>
        Cosa succede a <strong>${oldParty.name}</strong>?
      `;
      const box = document.getElementById('mChoices');
      box.innerHTML = '';

      if (destParty) {
        const b1 = document.createElement('button');
        b1.className = 'm-btn';
        b1.innerHTML = `<strong>⚰️ Sciogli ${oldParty.name} e fai confluire parlamentari, elettori e tesoreria in ${destParty.name}!</strong><span>${oldParty.short} chiude ufficialmente i battenti; porti in dote a ${destParty.short} +${oldParty.seats} seggi e la tua Forza Corrente in ${destParty.short} sale subito al 58%!</span>`;
        b1.onclick = () => {
          game.leader.internalSupport = Math.min(90, game.leader.internalSupport + 16);
          dissolveParty(oldParty, `Scioglimento e confluenza in ${destParty.name} guidata da ${game.leader.name}`, destParty);
          closeModal(); updateAllUI();
        };
        box.appendChild(b1);
      }

      const b2 = document.createElement('button');
      b2.className = 'm-btn';
      b2.innerHTML = `<strong>🔄 Trasformazione Radicale dei Superstiti (guidati da ${oldParty.leader})</strong><span>${oldParty.name} cambia radicalmente nome in "${oldParty.splitName || ('Riformisti ex-' + oldParty.short)}", perde il 60% dei consensi e tenta di sopravvivere senza di te.</span>`;
      b2.onclick = () => {
        const oldName = oldParty.name;
        oldParty.name = oldParty.splitName || `Nuova ${oldParty.short}`;
        oldParty.short = oldParty.splitShort || (`N${oldParty.short.slice(0,2)}`);
        oldParty.personalParty = false;
        BLOCS.forEach(b => { game.blocSympathy[oldParty.id][b.id] = (game.blocSympathy[oldParty.id][b.id] || 5) * 0.4; });
        if (destParty && oldParty.seats > 1) {
          const moved = Math.ceil(oldParty.seats * 0.5);
          oldParty.seats -= moved;
          destParty.seats += moved;
        }
        recalcPolls(true);
        addFeed(`🔄 <strong>Mutazione radicale:</strong> Rimasto orfano di ${game.leader.name}, <strong>${oldName}</strong> perde oltre metà dei consensi e si trasforma in <strong>${oldParty.name} (${oldParty.short})</strong> sotto ${oldParty.leader}!`, 'cr');
        closeModal(); updateAllUI();
      };
      box.appendChild(b2);

      const b3 = document.createElement('button');
      b3.className = 'm-btn';
      b3.innerHTML = `<strong>💀 Scioglimento Immediato di ${oldParty.name} per fine dell'esperienza politica</strong><span>Il partito chiude definitivamente e i suoi elettori si disperdono negli altri partiti affini.</span>`;
      b3.onclick = () => {
        dissolveParty(oldParty, `Chiusura definitiva dopo l'addio del leader fondatore ${game.leader.name}`, destParty);
        closeModal(); updateAllUI();
      };
      box.appendChild(b3);

      const fateKey = `personal_party_fate:${oldParty.id}:${game.turn}`;
      openModal(undefined, undefined, undefined, {
        kind: 'decision',
        eventKey: fateKey,
        pendingDecision: {
          key: fateKey,
          title: `Destino di ${oldParty.short}`,
          reopenType: 'personal_party_fate',
          payload: { partyId: oldParty.id }
        },
        reopenHandler: () => openPersonalPartyFateModal(oldParty, destParty)
      });
    }


export function campAct(t) {
      if (game.isRetired) { notifyGame("❌ ModalitÀ spettatore:\nSei ritirato dalla vita politica attiva!"); return; }
      if (game.president.isPlayer && game.stateForm !== 'presidenziale') {
        notifyGame("❌ NeutralitÀ del quirinale:\nIl Capo dello Stato è garante super partes e non partecipa a comizi o duelli TV di parte!");
        return;
      }
      const p = getP();
      if (t==='duello') {
        if (game.funds < 40 || game.ap < 25) { notifyGame("Fondi o Capitale Politico insufficienti!"); return; }
        if (!useTurnAction('camp_duello', 'Confronto Finale su Rai 1')) return;
        applyFundsDelta(-40, { source: "Confronto TV", feedFn: addFeed }); game.ap-=25; shiftBloc(p.id,game.commStrategy.targetBloc1,6); shiftBloc(p.id,game.commStrategy.targetBloc2,6); addFeed(`📺 Duello TV su Rai 1 vinto da ${game.leader.name}!`);
      } else if (t==='piazza') {
        if (game.funds < 65 || game.ap < 30) { notifyGame("Fondi o Capitale Politico insufficienti!"); return; }
        if (!useTurnAction('camp_piazza', 'Chiusura a Piazza San Giovanni')) return;
        applyFundsDelta(-65, { source: "Chiusura in piazza", feedFn: addFeed }); game.ap-=30; BLOCS.forEach(b=>shiftBloc(p.id,b.id,3.5,true)); recalcPolls(true); addFeed(`🇮🇹 Piazza San Giovanni gremita per ${p.name}!`);
      }
      updateAllUI();
    }

export function orgAct(t) {
      if (game.isRetired) { notifyGame("❌ ModalitÀ spettatore:\nSei ritirato dalla vita politica attiva!"); return; }
      if (t === 'funds' && game.president.isPlayer && game.stateForm !== 'presidenziale') {
        notifyGame("❌ NeutralitÀ del quirinale:\nIl Capo dello Stato non effettua raccolte fondi di partito!");
        return;
      }
      const p = getP();
      if (t==='funds') {
        if (game.funds >= MAX_PERSONAL_FUNDS_K) { notifyGame("Hai già raggiunto il tetto massimo di € 500.000 (€ 500k): nuovi introiti verrebbero assorbiti dalle spese correnti."); return; }
        if (game.ap < 25) { notifyGame("Capitale Politico insufficiente!"); return; }
        if (!useTurnAction('org_funds', 'Tesseramento / Donazioni')) return;
        game.ap-=25; const _fRes = applyFundsDelta(95, { source: "Tesseramento / Donazioni", notifyOnCap: true, feedFn: addFeed }); addFeed(`💶 Raccolti +€ ${_fRes.applied}k per la struttura politica${_fRes.overflow > 0 ? " (tetto € 500k raggiunto)" : ""}.`);
      } else if (t==='cred') {
        if (game.ap < 30) { notifyGame("Capitale Politico insufficiente!"); return; }
        if (!useTurnAction('org_cred', 'Conferenza Programmatica')) return;
        game.ap-=30;
        adjustPlayerReputation(1, 'Conferenza programmatica');
        if (p.id !== 'ind') p.credibility = Math.min(100, p.credibility + 5);
        recalcPolls(true);
        addFeed(`🏛️ Conferenza Programmatica: salgono Reputazione (${getPoliticianReputation(game.leader)}/100) e Credibilità.`);
      }
      updateAllUI();
    }

    /* PUNTI 1, 3, 16: PROGRAMMA A 5 POSIZIONI CON ORIENTAMENTO CHIARO DA ESTREMA SINISTRA A ESTREMA DESTRA + COERENZA STATUTARIA */

export function launchIdeologicalConstituent() {
      const p = getP();
      if (game.partyRole !== 'secretary') { notifyGame("Solo il Segretario Nazionale può convocare una Costituente Ideologica!"); return; }
      if (game.leader.internalSupport < 70) { notifyGame(`Serve almeno il 70% di Forza Corrente per imporre una Rifondazione Ideologica (hai il ${game.leader.internalSupport}%)!`); return; }
      if (game.ap < 45) { notifyGame("Servono 45 ⚡!"); return; }
      if (!useTurnAction('constituent', 'Costituente di Rifondazione Ideologica')) return;
      game.ap -= 45;
      p.baseStances = { ...p.stances };
      p.baseIdeo = getPartyIdeoScore(p);
      p.area = getIdeoLabel(p.baseIdeo).replace(/^[^\s]+\s/, '');
      p.leaderTrust = 80;
      adjustPlayerReputation(-7, `Svolta costituente di ${p.short}`);
      addFeed(`🔥 <strong>Costituente ideologica di ${p.short}:</strong> ${game.leader.name} rifonda lo Statuto su posizioni <strong>${p.area}</strong>! L'ala tradizionalista rompe e fonda una scissione.`, 'cr');
      executePartySplit(p, false);
      checkIdeologicalCoherenceAndConsequences(p);
      updateAllUI();
    }

export function setStance(key, idx) {
      const p = getP();
      // Punto 13: Il programma ufficiale può essere modificato solo dal Segretario Nazionale!
      if (game.partyRole === 'member') {
        notifyGame(`❌ PREROGATIVA STATUTARIA DI ${p.short}:\n` +
              `Come semplice membro/militante non hai il potere statutario di modificare la linea del Programma Elettorale!\n` +
              `Questa funzione appartiene esclusivamente al Segretario Nazionale (${p.leader}).\n` +
              `Puoi sfidare il Segretario al prossimo Congresso Nazionale o promuovere una scissione per fondare un tuo movimento.`);
        return;
      }
      const cost = 12;
      if (p.stances[key] === idx) return;
      if (game.ap < cost) { notifyGame(`Servono ${cost} ⚡ di Capitale Politico!`); return; }
      if (!useTurnAction('stance_' + key, `Modifica Dossier ${key.toUpperCase()}`)) return;
      game.ap -= cost;

      // Calibrazione 1.9.9.2: spostamento programmatico visibile su tutti i 14 dossier
      function computeDossierStepDelta(dossierKey, deltaSteps, scale = 0.075) {
        const w = DOSSIER_COMPASS_WEIGHTS[dossierKey] || { econ: 0.5, soc: 0.5 };
        return { econ: deltaSteps * scale * w.econ, soc: deltaSteps * scale * w.soc };
      }

      if (game.partyRole === 'independent') {
        const oldVal = game.personalStances[key] ?? 2;
        game.personalStances[key] = idx;
        const d = computeDossierStepDelta(key, idx - oldVal, 0.075);
        const dObj = DOSSIERS.find(x => x.key === key);
        shiftPoliticianCompass(ensurePlayerInPoliticians(), d.econ, d.soc, `Linea programmatica su ${dObj ? dObj.title.replace(/^\d+\.\s*/, '') : key.toUpperCase()}`, { maxStep: 0.18, anchorPlasticity: 0.35 });
        addFeed(`📜 Aggiornata la tua piattaforma programmatica personale su <em>${key.toUpperCase()}</em> (${STANCE_LABELS[idx].tag}).`);
      } else {
        const oldVal = p.stances[key] ?? 2;
        const baseVal = p.baseStances?.[key] ?? oldVal;
        const distFromBase = Math.abs(idx - baseVal);
        const wasCloserToBase = Math.abs(oldVal - baseVal) > distFromBase;

        p.stances[key] = idx;
        game.personalStances[key] = idx;
        if (game.flagshipIssues?.has?.(key) && distFromBase >= 2 && Math.abs(idx - oldVal) >= 2) {
          adjustPlayerReputation(-5, `Promessa tradita su ${key.toUpperCase()}`);
        }
        const d = computeDossierStepDelta(key, idx - oldVal, 0.075);
        const dObj = DOSSIERS.find(x => x.key === key);
        shiftPoliticianCompass(ensurePlayerInPoliticians(), d.econ, d.soc, `Linea programmatica su ${dObj ? dObj.title.replace(/^\d+\.\s*/, '') : key.toUpperCase()}`, { maxStep: 0.18, anchorPlasticity: 0.35 });
        p.area = getIdeoLabel(getPartyIdeoScore(p)).replace(/^[^\s]+\s/, '');

        if (wasCloserToBase) {
          // Riavvicinarsi alla linea storica del partito ricuce lo strappo con la base
          p.leaderTrust = Math.min(92, (p.leaderTrust || 75) + 4);
          p.cohesion = Math.min(95, (p.cohesion || 75) + 3);
        } else if (distFromBase >= 2) {
          // PUNTO 1: Tradire la linea storica su un Dossier fa crollare Fiducia del Segretario, Forza Corrente e Coesione!
          const trustHit = distFromBase >= 3 ? 13 : 8;
          p.leaderTrust = Math.max(10, (p.leaderTrust || 78) - trustHit);
          game.leader.internalSupport = Math.max(12, game.leader.internalSupport - Math.round(trustHit * 0.75));
          p.cohesion = Math.max(15, (p.cohesion || 80) - 9);
          addFeed(`⚠️ <strong>Protesta della base di ${p.short}:</strong> La svolta su <em>${key.toUpperCase()}</em> (${STANCE_LABELS[idx].short}) tradisce la linea storica del partito! Fiducia nel Segretario scesa al <strong>${p.leaderTrust}%</strong>.`, 'cr');
        } else {
          p.cohesion = Math.max(20, (p.cohesion || 80) - 3);
        }

        recalcPolls(true);
        checkIdeologicalCoherenceAndConsequences(p);
        if (p.cohesion <= 38 && p.wingLeader && p.poll >= 4.5 && !document.getElementById('modalBg').classList.contains('open')) {
          executePartySplit(p, false);
        }
      }
      updateAllUI();
    }

export function toggleFlag(key) {
      if (game.isRetired) { notifyGame("❌ ModalitÀ spettatore:\nSei ritirato dalla vita politica attiva!"); return; }
      if (game.president.isPlayer && game.stateForm !== 'presidenziale') {
        notifyGame("❌ NeutralitÀ del quirinale:\nIl Capo dello Stato non gestisce programmi elettorali di partito!");
        return;
      }
      if (game.partyRole === 'member') {
        notifyGame("❌ Prerogativa del segretario:\nSolo il Segretario Nazionale può modificare i 3 Temi Bandiera ufficiali del partito!");
        return;
      }
      if (game.flagshipIssues.has(key)) game.flagshipIssues.delete(key);
      else {
        if (game.flagshipIssues.size >= 3) { notifyGame("Massimo 3 Promesse Bandiera contemporaneamente!"); return; }
        game.flagshipIssues.add(key);
      }
      const p = getP();
      if (p && p.id !== 'ind') {
        p.flagshipIssues = Array.from(game.flagshipIssues);
      }
      recalcPolls(true);
      updateAllUI();
    }

    // =========================================================================
    // TAB 4: TEMI CALDI, STATO LEGALE IN ITALIA & REFERENDUM (PUNTO 9 + ADATTAMENTO DITTATURA)
    // =========================================================================

export function campaignReferendumAction(side) {
      if (!game.activeReferendum) return;
      if (game.isRetired) { notifyGame("❌ ModalitÀ spettatore:\nSei ritirato dalla vita politica attiva!"); return; }
      if (game.president.isPlayer && game.stateForm !== 'presidenziale') {
        notifyGame("❌ NeutralitÀ del quirinale:\nIl Capo dello Stato indice i referendum con decreto ma rimane rigorosamente neutrale nella campagna referendaria!");
        return;
      }
      const used = game.activeReferendum.ralliesUsed || 0;
      const maxR = game.activeReferendum.maxRallies || 3;
      if (used >= maxR) {
        notifyGame(`🛑 Hai già tenuto il massimo di ${maxR} grandi mobilitazioni nazionali in questa campagna referendaria! Ora attendi il verdetto delle urne.`);
        return;
      }
      if (game.ap < 18) { notifyGame("Servono 18 ⚡ per organizzare una mobilitazione referendaria nazionale!"); return; }
      if (!useTurnAction('ref_campaign_act', 'Mobilitazione Campagna Referendaria')) return;
      game.ap -= 18;
      game.activeReferendum.ralliesUsed = used + 1;
      game.activeReferendum.playerSide = side === 'yes' ? 'yes' : 'no';

      // PUNTO 1 (1.8.2): Bilanciamento impatto comizio in proporzione al peso elettorale del partito e carisma del leader
      const p = getP();
      const pollShare = (p && p.id !== 'ind' && game.partyRole !== 'independent') ? (p.poll || 2.0) : Math.max(1.0, getPoliticianReputation(game.leader) * 0.08);
      // Formula: partito all'1% sposta ~0.5% - 0.7%; partito al 10% sposta ~2.0%; partito al 30% sposta ~5.0% (max 6.0%)
      const baseShift = Math.max(0.4, Math.min(6.0, +(0.25 + (pollShare * 0.15) + (getPoliticianReputation(game.leader) * 0.015)).toFixed(1)));
      const delta = side === 'yes' ? baseShift : -baseShift;
      game.activeReferendum.yesPct = Math.max(10, Math.min(88, +(game.activeReferendum.yesPct + delta).toFixed(1)));
      addFeed(`📣 <strong>Campagna referendaria (${game.activeReferendum.title} — Comizio ${game.activeReferendum.ralliesUsed}/${maxR}):</strong> Mobilitazione di ${game.leader.name} (${p?.short || 'Indipendente'}, ${pollShare.toFixed(1)}% consensi) per il <strong>${side === 'yes'? 'SÌ': 'NO'}</strong>! Spostamento opinione pubblica: <strong>${delta > 0? '+': ''}${delta.toFixed(1)}%</strong>. I sondaggi sul SÌ sono ora al <strong>${game.activeReferendum.yesPct.toFixed(1)}%</strong>.`);
      updateAllUI();
    }

export function imposeHotLawByDecree(lawId, targetIdx) {
      if (game.isImprisoned) return;
      const law = HOT_LAWS.find(l => l.id === lawId);
      if (!law) return;
      if (game.ap < 15) { notifyGame("Servono 15 ⚡!"); return; }
      if (!useTurnAction('decree_law_' + lawId, `Decreto su ${law.title}`)) return;
      game.ap -= 15;
      const opt = law.options.find(o => o.idx === targetIdx);
      if (!opt) return;
      game.lawStates[law.id] = targetIdx;
      game.lawCooldowns[law.id] = game.turn + 180;
      if (opt.eff) opt.eff(game);
      game.revoltRisk = Math.min(100, game.revoltRisk + 4);
      recalcPolls(true);
      addFeed(`🦅 <strong>Decreto dittatoriale:</strong> ${game.leader.name} impone senza voto parlamentare la nuova legge su <em>"${law.title}"</em> → <strong>${opt.status}</strong>! (+4% Tensione/Rivolta)`);
      updateAllUI();
    }

    /* PUNTI 3 & 4 (v6.2.1): COERENZA PROGRAMMATICA OBBLIGATORIA SUI DDL E MORATORIA LEGISLATIVA DI 180 GIORNI */
export function proposeHotLawParliament(lawId, targetIdx, forceAgainstParty = false) {
      if (game.isImprisoned) { notifyGame("Sei detenuto a Rebibbia!"); return; }
      // PUNTO 9 (1.8): Il Presidente della Repubblica è garante neutrale e non propone DDL di parte
      if (game.president.isPlayer && game.stateForm !== 'presidenziale') {
        notifyGame("❌ Prerogativa costituzionale:\nIn qualità di Capo dello Stato rappresenti la Nazione e sei super partes!\nNon puoi presentare DDL di parte in Parlamento; puoi esercitare la Pressione istituzionale o rinviare le leggi prive di copertura alle Camere.");
        return;
      }
      const law = HOT_LAWS.find(l => l.id === lawId);
      if (!law) return;

      const lawCdLeft = Math.max(0, (game.lawCooldowns[lawId] || 0) - game.turn);
      if (lawCdLeft > 0) {
        notifyGame(`⏳ Moratoria Legislativa in vigore su "${law.title}"!`);
        return;
      }

      const opt = law.options.find(o => o.idx === targetIdx);
      if (!opt) return;
      const targetStance = opt.targetStance ?? 2;

      const p = getP();
      const isInd = (game.partyRole === 'independent' || p.id === 'ind');

      // Punti 14 & 15: Prerogativa parlamentare - servono seggi o carica esecutiva!
      if (p.seats === 0 && game.currentPM !== game.leader.name && !getPlayerMinistry()) {
        notifyGame("❌ PREROGATIVA COSTITUZIONALE:\n" +
              "Non hai parlamentari a Montecitorio o al Senato (0 seggi) e non fai parte dell'Esecutivo!\n" +
              "Non puoi presentare direttamente Disegni di Legge (DDL) in Aula.\n\n" +
              "Strumenti civici a tua disposizione:\n" +
              "• Raccolta firme per indire un Referendum Popolare (500.000 firme);\n" +
              "• Proposta di Legge d'Iniziativa Popolare (50.000 firme certificate);\n" +
              "• Pressione mediatica e mobilitazione pubblica.");
        return;
      }

      const dObj = DOSSIERS.find(d => d.key === law.dossier);
      const dTitle = dObj ? dObj.title : law.dossier.toUpperCase();
      const myPartyStance = isInd ? (game.personalStances[law.dossier] ?? 2) : (p.stances[law.dossier] ?? Math.round(getPartyIdeoScore(p)));
      const myDist = Math.abs(myPartyStance - targetStance);

      // Punto 4 (v6.2.1): Il DDL deve essere in linea con il Programma vigente del partito!
      if (!isInd && myDist >= 2 && !forceAgainstParty) {
        openModal(`⛔ Veto dei Capigruppo di ${p.short}: DDL Contrario al Programma Vigente!`,
          `<div style="font-size:13px; color:var(--txt); line-height:1.55;">
            I Capigruppo parlamentari di <strong>${p.name}</strong> alla Camera e al Senato rifiutano di sottoscrivere e depositare il DDL <strong>«${opt.status}»</strong> su <em>${law.title}</em> perché è in <strong>aperto contrasto con il Programma vigente del tuo partito</strong>!<br><br>
            <div class="box" style="background:var(--bg-2); border-color:#ef4444; margin-bottom:10px;">
              • <strong>Dossier programmatico:</strong> ${dTitle}<br>
              • <strong>Posizione attuale nel Programma di ${p.short}:</strong> <span style="color:#fde047; font-weight:800;">${STANCE_LABELS[myPartyStance].tag}</span> ${dObj ? `— <em>"${dObj.opts[myPartyStance]}"</em>` : ''}<br>
              • <strong>Posizione richiesta dal DDL proposto:</strong> <span style="color:#f87171; font-weight:800;">${STANCE_LABELS[targetStance].tag}</span> — <em>"${opt.label}"</em>
            </div>
            
            1. <strong>Modifica prima il Programma (Consigliato):</strong> vai nella scheda <strong>📜 Programma (14 Dossier)</strong> e sposta la posizione ufficiale di <strong>${p.short}</strong> sul dossier <em>${dTitle}</em> verso una linea compatibile con questo DDL (distanza &le; 1), assumendotene gli effetti su correnti ed elettorato.<br>
            2. <strong>Forzatura in Aula contro il partito:</strong> se forzi comunque la calendarizzazione oggi <em>senza</em> aver cambiato il Programma di ${p.short}, <strong>i parlamentari del tuo stesso partito voteranno CONTRO il DDL</strong> in Aula seguendo il programma ufficiale e subirai <strong>-12% Fiducia della Base</strong>!
          </div>`,
          [
            { label: `🔙 Ritira il DDL (0 ⚡ spesi)`, fn: () => { closeModal(); } },
            { label: `📜 Vai a 'Programma (14 Dossier)' per cambiare la linea di ${p.short}`, fn: () => { closeModal(); showTab('tProg', document.querySelectorAll('.nav-item')[2]); } },
            { label: `⚠️ Forza comunque il voto in Aula contro il Programma di ${p.short} (25 ⚡ • I tuoi deputati voteranno NO!)`, fn: () => { closeModal(); proposeHotLawParliament(lawId, targetIdx, true); } }
          ]
        );
        return;
      }

      if (game.ap < 25) { notifyGame("Servono 25 ⚡ di Capitale Politico per calendarizzare e mettere ai voti il DDL a Montecitorio!"); return; }
      if (!useTurnAction('ddl_' + lawId, `DDL su ${law.title}`)) return;
      game.ap -= 25;

      if (!isInd && myDist >= 2 && forceAgainstParty) {
        p.leaderTrust = Math.max(10, (p.leaderTrust ?? 78) - 12);
        p.cohesion = Math.max(15, (p.cohesion ?? 80) - 8);
      }
      {
        const wD = DOSSIER_COMPASS_WEIGHTS[law.dossier] || { econ: 0.5, soc: 0.5 };
        const dir = targetStance - 2;
        const sc = forceAgainstParty ? 0.085 : 0.060;
        const plC = getPoliticianCurrentCompass(ensurePlayerInPoliticians());
        const dE = dir === 0 ? -Math.sign(plC.economic) * 0.04 * wD.econ : dir * sc * wD.econ;
        const dS = dir === 0 ? -Math.sign(plC.social) * 0.04 * wD.soc : dir * sc * wD.soc;
        shiftPoliticianCompass(ensurePlayerInPoliticians(), dE, dS, `DDL ${law.title}`, { maxStep: 0.16, anchorPlasticity: 0.32 });
      }

      let yesVotes = 0;
      let noVotes = 0;
      let breakdown = [];

      game.parties.forEach(pt => {
        if (!pt.seats) return;
        const ptStance = pt.stances[law.dossier] ?? Math.round(getPartyIdeoScore(pt));
        const dist = Math.abs(ptStance - targetStance);
        const sameCoal = !isInd && ((p.inGov && pt.inGov) || (p.coalId !== 'none' && pt.coalId === p.coalId));
        // La disciplina di coalizione scatta solo se il DDL proposto è coerente col programma del partito proponente (myDist <= 1)!
        const validCoalBill = sameCoal && myDist <= 1;
        let yesShare = 0.02;

        if (pt.id === game.playerPartyId && !isInd) {
          // I deputati del tuo partito votano secondo il PROGRAMMA VIGENTE del partito (ptStance) e la coesione rispetto allo Statuto!
          const baseSt = (pt.baseStances && pt.baseStances[law.dossier] !== undefined) ? pt.baseStances[law.dossier] : ptStance;
          const statutoDrift = Math.abs(baseSt - targetStance);
          const rebelDrag = statutoDrift >= 3 ? Math.max(0, (90 - (pt.cohesion || 80)) * 0.006 + 0.16) : (statutoDrift === 2 ? 0.06 : 0);
          if (dist === 0) {
            yesShare = Math.max(0.60, Math.min(0.98, 0.82 + (pt.cohesion || 80) * 0.0020 - rebelDrag));
          } else if (dist === 1) {
            yesShare = Math.max(0.55, Math.min(0.95, 0.78 + (pt.cohesion || 80) * 0.0020 - rebelDrag));
          } else if (dist === 2) {
            yesShare = 0.04;
          } else {
            yesShare = 0.01;
          }
        } else {
          const satFactor = Math.max(0.75, Math.min(1.08, (game.allySatisfaction[pt.id] ?? 78) / 76));
          if (dist === 0) {
            yesShare = validCoalBill ? 0.96 : 0.74;
          } else if (dist === 1) {
            yesShare = validCoalBill ? Math.min(0.93, 0.88 * satFactor) : 0.16;
          } else if (dist === 2) {
            // Un alleato moderato di governo (es. FI su un DDL di FdI/Lega) vota in parte per disciplina di coalizione, ma con franchi tiratori
            yesShare = validCoalBill ? Math.min(0.74, 0.66 * satFactor) : 0.03;
          } else {
            yesShare = 0.01;
          }
        }

        // Il bonus dei Presidenti di Camera/Senato aiuta solo nei gruppi parlamentari ideologicamente compatibili (dist <= 1)
        if (dist <= 1 && myDist <= 1) {
          if (game.chamberSpeaker?.partyId === game.playerPartyId || (validCoalBill && game.parties.find(x=>x.id===game.chamberSpeaker?.partyId)?.inGov)) {
            yesShare = Math.min(0.98, yesShare + 0.04);
          }
          if (game.senateSpeaker?.partyId === game.playerPartyId || (validCoalBill && game.parties.find(x=>x.id===game.senateSpeaker?.partyId)?.inGov)) {
            yesShare = Math.min(0.98, yesShare + 0.03);
          }
        }

        const y = Math.round(pt.seats * yesShare);
        const n = pt.seats - y;
        yesVotes += y;
        noVotes += n;
        if (pt.seats >= 5) breakdown.push(`${pt.short}: ${y} SÌ / ${n} NO`);
      });

      // PUNTO 18 (1.9): Nella Repubblica Federale delle Autonomie il Senato Federale delle Regioni incide sul voto legislativo!
      if (game.stateForm === 'federale' && game.governors) {
        let alignedRegs = 0;
        let opposedRegs = 0;
        Object.values(game.governors).forEach(g => {
          if (!g) return;
          const gp = game.parties.find(x => x.id === g.partyId);
          const gStance = gp ? (gp.stances[law.dossier] ?? 2) : 2;
          if (Math.abs(gStance - targetStance) <= 1) alignedRegs++;
          else opposedRegs++;
        });
        const fedShift = Math.round((alignedRegs - opposedRegs) * 0.8);
        if (fedShift !== 0) {
          yesVotes = Math.max(0, Math.min(400, yesVotes + fedShift));
          noVotes = 400 - yesVotes;
          breakdown.push(`Senato Federale Regioni: ${fedShift > 0 ? '+' : ''}${fedShift} voti (${alignedRegs}/20 Giunte favorevoli)`);
        }
      }

      const passed = yesVotes >= 201;
      if (passed) {
        game.lawStates[law.id] = targetIdx;
        // Punto 3 (v6.2.1): Moratoria legislativa di 180 giorni dopo l'approvazione di una legge per impedire cambi continui avanti e indietro!
        game.lawCooldowns[law.id] = game.turn + 180;
        if (opt.eff) opt.eff(game);
        adjustPlayerReputation(3, 'Approvazione legge d'iniziativa');
        recalcPolls(true);
        addFeed(`🏛️ <strong>Riforma approvata dal Parlamento (${yesVotes} SÌ - ${noVotes} NO):</strong> Cambia la legge italiana su <em>"${law.title}"</em> → <strong>${opt.status}</strong>! (Moratoria legislativa: 180 giorni)`, 'ok');
      } else {
        // Se bocciato, il regolamento della Camera impedisce di ripresentare lo stesso DDL per 90 giorni
        game.lawCooldowns[law.id] = game.turn + 90;
        addFeed(`❌ <strong>DDL bocciato DALL'AULA (${yesVotes} SÌ - ${noVotes} NO):</strong> La proposta di ${game.leader.name} su <em>"${law.title}"</em> viene respinta a Montecitorio (Non riproponibile in Aula per 90 giorni).`, 'cr');
      }

      openModal(
        passed ? `🏛️ Legge Approvata: ${law.title}` : `❌ DDL Respinto in Aula: ${law.title}`,
        `<div style="font-size:13px; color:var(--text);">
          Proposta messa ai voti: <strong style="color:var(--gold-lt);">${opt.status}</strong><br>
          <span style="color:var(--muted); font-size:12px;">${opt.label}</span>
          ${!isInd && myDist >= 2 ? `<div style="margin-top:6px; padding:6px 8px; border-radius:6px; background:rgba(239,68,68,0.16); border:1px solid #ef4444; color:#fca5a5; font-size:11.5px;">⚠️ <strong>Ribellione del Gruppo Parlamentare ${p.short}:</strong> poiché il DDL era contrario al Programma vigente del partito su <em>${dTitle}</em>, i deputati di ${p.short} hanno votato in massa CONTRO (-12% Fiducia Base)!</div>` : ''}
          <div style="display:flex; justify-content:space-around; background:rgba(8,13,24,0.85); border:1px solid var(--bd); border-radius:9px; padding:12px; margin:12px 0;">
            <div style="text-align:center;"><div style="font-size:11px; color:var(--muted);">FAVOREVOLI (SÌ)</div><div style="font-size:24px; font-weight:900; color:#34d399;">${yesVotes}</div></div>
            <div style="text-align:center;"><div style="font-size:11px; color:var(--muted);">QUORUM AULA</div><div style="font-size:20px; font-weight:700; color:var(--gold-lt);">201</div></div>
            <div style="text-align:center;"><div style="font-size:11px; color:var(--muted);">CONTRARI (NO)</div><div style="font-size:24px; font-weight:900; color:#f87171;">${noVotes}</div></div>
          </div>
          <div style="font-size:11px; color:var(--muted);"><strong>Spaccato Voti Gruppi (in base al Programma di ciascun partito su ${dTitle}):</strong><br>${breakdown.join(' • ')}</div>
        </div>`,
        [{ label: "Chiudi Tabellone Elettronico", fn: () => { closeModal(); updateAllUI(); } }]
      );
      updateAllUI();
    }

    /* PUNTO 4 (v6.2) & PUNTI 13, 16, 18 (1.9): INDIZIONE DEL REFERENDUM POPOLARE FUNZIONANTE AL 100% (30G, O 15G IN ASSEMBLEARISMO) */
export function launchHotLawReferendum(lawId, targetIdx) {
      if (game.isImprisoned) { notifyGame("Sei detenuto a Rebibbia!"); return; }
      if (game.isRetired) { notifyGame("❌ ModalitÀ spettatore:\nSei ritirato dalla vita politica attiva!"); return; }
      if (game.president.isPlayer && game.stateForm !== 'presidenziale') {
        notifyGame("❌ Prerogativa costituzionale:\nIl Capo dello Stato non raccoglie firme per referendum di parte, ma li indice con decreto una volta convalidati dalla Cassazione!");
        return;
      }
      const p = getP();
      if (game.activeReferendum) {
        notifyGame(`⏳ C'è già una Campagna Referendaria nazionale in corso su "${game.activeReferendum.title}" (urne tra ${game.activeReferendum.daysLeft} giorni)! Attendi lo scrutinio prima di depositare un nuovo quesito.`);
        return;
      }
      const cdLeft = Math.max(0, (game.referendumCooldowns[lawId] || 0) - game.turn);
      if (cdLeft > 0) {
        notifyGame(`⛔ Non puoi indire un nuovo referendum su questo stesso tema subito dopo averne celebrato uno! Per legge costituzionale devono trascorrere almeno 365 giorni (ancora ${cdLeft} giorni).`);
        return;
      }
      const law = HOT_LAWS.find(l => l.id === lawId);
      if (!law) return;
      const isDirectDemo = (game.stateForm === 'assembleare');
      const reqAP = isDirectDemo ? 15 : 30;
      const reqFunds = isDirectDemo ? 20 : 45;
      const campDays = isDirectDemo ? 15 : 30;
      const maxRallies = isDirectDemo ? 4 : 3;

      if (game.ap < reqAP || game.funds < reqFunds) {
        notifyGame(`Servono € ${reqFunds}k e ${reqAP} ⚡ per raccogliere le firme autenticate e aprire i ${campDays} giorni di Campagna Referendaria!`);
        return;
      }
      const opt = law.options.find(o => o.idx === targetIdx);
      if (!opt) return;
      if (!useTurnAction('launch_ref', 'Indizione Referendum Popolare')) return;
      game.ap -= reqAP;
      applyFundsDelta(-reqFunds, { source: "Referendum popolare", feedFn: addFeed });

      const targetStance = opt.targetStance ?? 2;
      let weightedSupport = 0;
      let totalWeight = 0;
      game.parties.forEach(pt => {
        const ptStance = pt.stances[law.dossier] ?? Math.round(getPartyIdeoScore(pt));
        const dist = Math.abs(ptStance - targetStance);
        const s = dist === 0 ? 82 : (dist === 1 ? 58 : (dist === 2 ? 32 : 12));
        weightedSupport += s * pt.poll;
        totalWeight += pt.poll;
      });
      const leaderBonus = (getPoliticianReputation(game.leader) - 52) * 0.14;
      const initYesPct = Math.max(24, Math.min(74, +(weightedSupport / Math.max(1, totalWeight) + leaderBonus).toFixed(1)));

      const curOpt = law.options.find(o => o.idx === (game.lawStates[law.id] ?? law.currentIdx)) || law.options[0];
      const cleanTarget = opt.status.replace(/^(?:🟢|🟡|🔴)\s*/u, '');
      const cleanCur = curOpt.status.replace(/^(?:🟢|🟡|🔴)\s*/u, '');
      const yesMeta = getAlignmentMeta(opt.alignment ?? opt.targetStance ?? 2);
      const noMeta = getAlignmentMeta(curOpt.alignment ?? curOpt.targetStance ?? 2);
      const isGovSponsored = !!(p.inGov || normPolName(game.currentPM) === normPolName(game.leader.name) || getPlayerMinistry());

      const shortMeta = buildReferendumShortMeta({ kind: 'law', lawId: law.id, targetIdx, currentIdx: curOpt.idx, title: law.title, targetLabel: cleanTarget }, game.lawStates);
      game.activeReferendum = {
        kind: 'law',
        lawId: law.id,
        currentIdx: curOpt.idx,
        targetIdx: targetIdx,
        cooldownKey: law.id,
        title: `Referendum: ${shortMeta.question}`,
        shortQuestion: shortMeta.question,
        yesOutcome: shortMeta.yesOutcome,
        noOutcome: shortMeta.noOutcome,
        targetLabel: `${cleanTarget} (${opt.label})`,
        currentLabel: `${cleanCur} (${curOpt.label})`,
        yesAlignment: yesMeta.key,
        yesAlignmentLabel: yesMeta.proposalLabel,
        noAlignment: noMeta.key,
        noAlignmentLabel: noMeta.label,
        yesExplanation: `SÌ = ${shortMeta.yesOutcome}`,
        noExplanation: `NO = ${shortMeta.noOutcome}`,
        sponsoredByGov: isGovSponsored,
        sponsorPartyId: p.id,
        launchedByPlayer: true,
        playerSide: 'yes',
        citizenVote: null,
        totalDays: campDays,
        daysLeft: campDays,
        yesPct: initYesPct,
        ralliesUsed: 0,
        maxRallies
      };

      const rr = document.getElementById('refRibbon');
      if (rr) rr.style.display = 'block';
      {
        const wRef = DOSSIER_COMPASS_WEIGHTS[law.dossier] || { econ: 0.5, soc: 0.5 };
        const dirRef = (opt.targetStance ?? 2) - (curOpt.targetStance ?? 2);
        if (dirRef !== 0) {
          shiftPoliticianCompass(ensurePlayerInPoliticians(), Math.sign(dirRef) * 0.050 * wRef.econ, Math.sign(dirRef) * 0.050 * wRef.soc, `Promozione referendum: ${law.title}`, { maxStep: 0.14, anchorPlasticity: 0.32 });
        }
      }

      addFeed(`🗳️ <strong>Indetto referendum popolare su "${law.title.toUpperCase()}"!</strong> La Corte di Cassazione convalida le firme: parte la <strong>Campagna Referendaria di ${campDays} giorni</strong> verso <em>${cleanTarget}</em> (${yesMeta.label}, SÌ iniziale: ${initYesPct}%)!`, 'ok');
      setTicker(`Campagna referendaria (${campDays} giorni): Urne convocate su "${law.title}" (${cleanTarget})!`);

      document.getElementById('mTag').textContent = `CORTE SUPREMA DI CASSAZIONE • UFFICIO CENTRALE PER IL REFERENDUM`;
      openModal(`🗳️ Referendum Popolare Ammesso: ${law.title}`,
        `<div style="font-size:13px; line-height:1.55; color:var(--text);">
          L'Ufficio Centrale della Cassazione e la Corte Costituzionale hanno dichiarato ammissibile il quesito referendario promosso da <strong>${game.leader.name}</strong>!<br><br>
          <div style="background:var(--bg-2); border:1px solid #8b5cf6; border-radius:10px; padding:12px; margin-bottom:10px;">
            <div><strong style="color:#34d399;">✅ Se vince il SÌ</strong> <span style="font-size:10.5px; font-weight:800; padding:2px 7px; border-radius:5px; color:${yesMeta.color}; background:${yesMeta.bg}; border:1px solid ${yesMeta.border}; margin:0 4px;">${yesMeta.proposalLabel}</span> ${game.activeReferendum.yesExplanation}</div>
            <div style="margin-top:6px;"><strong style="color:#f87171;">❌ Se vince il NO</strong> <span style="font-size:10.5px; font-weight:800; padding:2px 7px; border-radius:5px; color:${noMeta.color}; background:${noMeta.bg}; border:1px solid ${noMeta.border}; margin:0 4px;">SCHIERAMENTO: ${noMeta.label}</span> ${game.activeReferendum.noExplanation}</div>
          </div>
          • <strong>Durata Campagna Referendaria:</strong> <strong>${campDays} giorni</strong> (al termine voterai personalmente in cabina elettorale prima dello scrutinio!)<br>
          • <strong>Sondaggio Iniziale SWG:</strong> <strong style="color:#34d399;">SÌ ${initYesPct}%</strong> vs <strong style="color:#f87171;">NO ${(100 - initYesPct).toFixed(1)}%</strong><br>
          • Puoi tenere fino a <strong>${maxRallies} grandi comizi nazionali</strong> nella scheda <em>Temi Caldi & Referendum</em> per spostare l'opinione pubblica!
        </div>`,
        [{ label: `📣 Avvia la Campagna Referendaria (${campDays} giorni)`, fn: () => { closeModal(); updateAllUI(); } }]
      );
      updateAllUI();
    }

    // =========================================================================
    // TAB 5: PARTITI, COALIZIONI, VETI DINAMICI & MESSA FUORILEGGE IN DITTATURA
    // =========================================================================

export function requestJoinExistingCoalition(targetCoalId) {
      if (game.isImprisoned || game.isRetired || game.partyRole === 'independent' || (game.president.isPlayer && game.stateForm !== 'presidenziale')) return;
      if (game.partyRole !== 'secretary') {
        notifyGame(`❌ Prerogativa del segretario nazionale:\nCome Capocorrente non puoi decidere le alleanze nazionali del partito! Questa scelta spetta al Segretario (${getP().leader}).`);
        return;
      }
      if (game.ap < 20) { notifyGame("Servono 20 ⚡ per negoziare l'ingresso al tavolo della coalizione!"); return; }
      const p = getP();
      if (isClosedRegionalParty(p)) {
        notifyGame(`❌ Partito regionale chiuso:\n${p.short} rappresenta una minoranza territoriale e non partecipa a coalizioni nazionali.`);
        return;
      }
      if (getPoliticianReputation(game.leader) < 35) {
        notifyGame(`❌ Isolamento politico:\nCon Reputazione ${getPoliticianReputation(game.leader)}/100 (sotto 35) le coalizioni diffidano e bloccano le trattative d'ingresso.`);
        return;
      }
      const vote = checkCoalitionAdmissionVote(targetCoalId, p);
      if (!vote.approved) {
        notifyGame(`⛔ Richiesta d'ingresso in ${getCoalName(targetCoalId)} respinta!\nMotivo: ${vote.reason}`);
        return;
      }
      if (!useTurnAction('join_coal_' + targetCoalId, `Ingresso in ${getCoalName(targetCoalId)}`)) return;
      game.ap -= 20;
      p.coalId = targetCoalId;
      addFeed(`🤝 <strong>Ingresso in coalizione:</strong> Con il voto favorevole degli alleati, <strong>${p.name}</strong> entra in <strong>${getCoalName(targetCoalId)}</strong>!`, 'ok');
      updateAllUI();
    }

export function expelCoalitionMember(allyId) {
      if (game.isImprisoned || game.isRetired || game.partyRole === 'independent' || (game.president.isPlayer && game.stateForm !== 'presidenziale')) return;
      const p = getP();
      if (!isPlayerCoalitionMajoritySecretary(p.coalId)) {
        const cLead = getCoalLeaderParty(p.coalId);
        notifyGame(`❌ PREROGATIVA DEL SEGRETARIO DEL PARTITO DI MAGGIORANZA:\nSolo il Segretario del partito capofila della coalizione (${cLead ? `${cLead.leader} — ${cLead.short}` : 'capofila'}) può espellere un alleato!`);
        return;
      }
      const ally = game.parties.find(x => x.id === allyId);
      if (!ally || ally.coalId !== p.coalId) return;
      if (!useTurnAction('expel_' + allyId, `Espulsione di ${ally.short}`)) return;
      const cName = getCoalName(p.coalId);
      const oldCoalId = p.coalId;
      ally.coalId = 'none';
      if (!game.coalitionCooldowns) game.coalitionCooldowns = {};
      game.coalitionCooldowns[ally.id] = game.turn + 180;
      if (ally.inGov && p.inGov) {
        handlePartyExitFromGovernment(ally, {
          reason: `Espulsione di ${ally.short} da ${cName}`,
          stabilityHit: 18
        });
      }
      setBetrayal(p.id, ally.id, 730, `Espulsione di ${ally.short} da ${cName} decisa da ${game.leader.name}`);
      addFeed(`🚨 <strong>Espulsione dal polo:</strong> ${game.leader.name} espelle <strong>${ally.name} (${ally.short})</strong> da <strong>${cName}</strong>!`, 'cr');
      reconcileCoalitionsState();
      if (game.coalitions?.[oldCoalId]) checkCoalitionRenameOrLeadershipShift(oldCoalId);
      updateAllUI();
    }

export function outlawPartyByRegime(targetId) {
      if (!game.isDictatorship) return;
      if (game.ap < 15) { notifyGame("Servono 15 ⚡ per firmare il Decreto di Scioglimento e Messa Fuorilegge!"); return; }
      const target = game.parties.find(x => x.id === targetId);
      if (!target) return;
      game.ap -= 15;
      const p = getP();
      const revoltHit = Math.max(2, Math.round(target.poll * 0.8));
      applyFundsDelta(35, { source: "Confisca beni partito", notifyOnCap: true, feedFn: addFeed });
      game.revoltRisk = Math.min(100, game.revoltRisk + revoltHit);
      game.outlawedParties.push({ id: target.id, name: target.name, short: target.short, leader: target.leader });
      const gainedSeats = target.seats;
      dissolveParty(target, `Messo fuori legge e sciolto dal Regime di ${game.leader.name} (seggi e beni confiscati)`, p);
      recalcPolls(true);
      addFeed(`🚫 <strong>Partito messo fuori legge:</strong> Il Tribunale Speciale scioglie <strong>${target.name} (${target.short})</strong>! Confiscati +€ 35k e assegnati +${gainedSeats} seggi a ${p.short}. I militanti di ${target.leader} entrano in clandestinità (+${revoltHit}% Rischio Rivolta).`, 'cr');
      if (game.revoltRisk >= 100) triggerRegimeOverthrow();
      updateAllUI();
    }

export function outlawAllOppositionParties() {
      if (!game.isDictatorship) return;
      if (game.ap < 40) { notifyGame("Servono 40 ⚡ per promulgare il Decreto sul Partito Unico!"); return; }
      const p = getP();
      const others = game.parties.filter(x => x.id !== p.id);
      if (others.length === 0) return;
      game.ap -= 40;
      let totalRevolt = 0;
      others.forEach(target => {
        totalRevolt += Math.round(target.poll * 0.55);
        applyFundsDelta(15, { source: "Confisca beni partito", notifyOnCap: true, feedFn: addFeed });
        game.outlawedParties.push({ id: target.id, name: target.name, short: target.short, leader: target.leader });
        dissolveParty(target, `Messo fuori legge col Decreto sul Partito Unico di ${game.leader.name}`, p);
      });
      p.seats = 400;
      p.poll = 100.0;
      game.revoltRisk = Math.min(98, game.revoltRisk + Math.max(12, totalRevolt));
      addFeed(`🦅 <strong>Decreto sul partito unico:</strong> ${game.leader.name} mette fuori legge tutti i partiti d'opposizione! <strong>${p.name}</strong> detiene ora tutti i 400 seggi dell'Assemblea Nazionale (Rischio Rivolta salito al ${game.revoltRisk}%).`, 'cr');
      updateAllUI();
    }

function openFoundPlayerCoalitionModal(chosenName) {
      const p = getP();
      if (isClosedRegionalParty(p)) {
        notifyGame(`❌ Partito regionale chiuso:\n${p.short} rappresenta una minoranza territoriale e non partecipa a coalizioni nazionali.`);
        return;
      }
      const cleanName = (chosenName && chosenName.trim() && chosenName.trim().toLowerCase() !== 'non coalizzati')
        ? chosenName.trim()
        : null;
      const eligiblePartners = (game.parties || [])
        .filter(o => o && o.id !== p.id && o.id !== 'ind' && !isClosedRegionalParty(o))
        .map(o => ({ o, cmp: computeCompat(p, o) }))
        .filter(({ cmp }) => !cmp.vetoed && cmp.score >= 48)
        .sort((a, b) => b.cmp.score - a.cmp.score);

      if (eligiblePartners.length === 0) {
        openModal('🤝 Nessun Alleato Pronto per Fondare una Coalizione',
          `<div style="font-size:13px; color:var(--text); line-height:1.55;">
            Per fondare una nuova coalizione servono almeno <strong>2 partiti compatibili</strong> (senza veti attivi e con compatibilità ≥ 48%).<br><br>
            Al momento nessun partito soddisfa il requisito: usa prima <strong>🤝 Vertice (12 ⚡)</strong> o <strong>🕊️ Patto di Disgelo (20 ⚡)</strong> nella schermata Alleanze per costruire una convergenza programmatica.
          </div>`,
          [{ label: 'Chiudi', fn: closeModal }]
        );
        return;
      }

      const actions = eligiblePartners.slice(0, 8).map(({ o, cmp }) => ({
        label: `🤝 Co-fonda con ${o.name} (${o.short}, ${o.poll.toFixed(1)}% • Compatibilità ${cmp.score}%) — 22 ⚡`,
        fn: () => {
          if (game.ap < 22) { notifyGame('Servono 22 ⚡ per fondare una nuova coalizione!'); return; }
          if (o.coalId !== 'none') {
            const curLead = getCoalLeaderParty(o.coalId);
            const curRel = curLead ? getPairRel(o.id, curLead.id) : 60;
            const myRel = getPairRel(o.id, p.id);
            if (curRel > myRel + 8 && (game.allySatisfaction[o.id] || 70) >= 50) {
              notifyGame(`❌ ${o.leader} rifiuta: ${o.short} è ancora fedele a "${getCoalName(o.coalId)}". Intensifica prima i vertici bilaterali.`);
              return;
            }
          }
          if (!useTurnAction(`diplo_invite_${o.id}`, `Fondazione Coalizione con ${o.short}`)) return;
          game.ap -= 22;
          const prevOId = o.coalId;
          const cid = `coal_${p.id}_${game.turn}`;
          const finalName = cleanName || generateRealisticCoalitionName([p, o], Object.values(game.coalitions || {}).map(c => c?.name));
          game.coalitions[cid] = {
            id: cid,
            name: finalName,
            leaderPartyId: p.poll >= o.poll ? p.id : o.id,
            consecutiveDefeats: 0,
            formedTurn: game.turn,
            lastRenamedTurn: game.turn,
            isCustomNamed: Boolean(cleanName)
          };
          p.coalId = cid;
          o.coalId = cid;
          if (prevOId && prevOId !== 'none') reconcileCoalitionsState();
          refreshAllCoalitionNames({ structural: true, silent: true });
          const effectiveCoalName = game.coalitions[cid]?.name || finalName;
          addFeed(`🤝 <strong>Nuova coalizione fondata:</strong> <strong>${p.name}</strong> e <strong>${o.name}</strong> fondano <strong>"${effectiveCoalName}"</strong>!`, 'ok');
          closeModal();
          updateAllUI();
        }
      }));
      actions.push({ label: 'Annulla', fn: closeModal });
      openModal(`🤝 Fonda Nuova Coalizione${cleanName? `: "${cleanName}"` : ''}`,
        `<div style="font-size:13px; color:var(--text); line-height:1.55;">
          Una coalizione nasce con almeno <strong>2 partiti alleati</strong>. Scegli il partito co-fondatore con cui siglare il patto (costo: <strong>22 ⚡</strong>):
        </div>`,
        actions
      );
    }

export function renamePlayerCoalition() {
      if (game.isRetired || (game.president.isPlayer && game.stateForm !== 'presidenziale')) return;
      if (game.partyRole !== 'secretary') {
        notifyGame("❌ Prerogativa del segretario:\nSolo il Segretario Nazionale del partito capofila può fondare o rinominare una coalizione!");
        return;
      }
      const p = getP();
      const inp = document.getElementById('customCoalInput');
      const newName = (inp?.value || '').trim();
      if (p.coalId === 'none') {
        openFoundPlayerCoalitionModal(newName);
        return;
      }
      if (!newName) return;
      if (game.coalitions[p.coalId]) {
        const leader = getCoalLeaderParty(p.coalId);
        if (!isPlayerCoalitionMajoritySecretary(p.coalId)) {
          openModal("Azione non consentita",
            `<p>Soltanto il Segretario del partito capofila della coalizione (<strong>${leader ? `${leader.name}, ${leader.poll.toFixed(1)}%` : 'partito di maggioranza'}</strong>) ha il rango e l'autorità politica per modificarne la denominazione ufficiale.</p>`,
            [{ label: 'Chiudi', fn: closeModal }]
          );
          return;
        }
        game.coalitions[p.coalId].name = newName;
        game.coalitions[p.coalId].isCustomNamed = true;
        game.coalitions[p.coalId].lastRenamedTurn = game.turn;
        addFeed(`🤝 <strong>Nuovo nome del polo:</strong> ${game.leader.name} ribattezza la coalizione in <strong>"${newName}"</strong>!`, 'ok');
      }
      updateAllUI();
    }

export function leaveCurrentCoalition() {
      if (game.isRetired || (game.president.isPlayer && game.stateForm !== 'presidenziale')) return;
      if (game.partyRole !== 'secretary') {
        notifyGame(`❌ Prerogativa del segretario nazionale:\nCome Capocorrente non puoi rompere le alleanze nazionali del partito! Questa decisione spetta al Segretario (${getP().leader}).`);
        return;
      }
      const p = getP();
      const oldC = getCoalName(p.coalId);
      executePartyCoalitionExit(p, `Uscita volontaria da ${oldC}`, { customFeed: true });
      addFeed(`🚪 <strong>Rottura D'ALLEANZA:</strong> ${p.name} lascia <strong>${oldC}</strong> e corre come forza autonoma!`);
      checkAndTriggerPremierDefectionCrisis(p, "Uscita dalla coalizione di maggioranza");
      updateAllUI();
    }

export function diploAct(targetId, mode) {
      if (game.isImprisoned || game.isRetired) return;
      if (game.president.isPlayer && game.stateForm !== 'presidenziale') {
        notifyGame("❌ NeutralitÀ costituzionale del quirinale:\nIl Capo dello Stato è super partes e non stringe alleanze né attacca i partiti politici!");
        return;
      }
      if ((mode === 'invite' || mode === 'liftVeto') && game.partyRole === 'member') {
        notifyGame(`❌ Prerogativa del segretario nazionale:\nCome Capocorrente puoi tenere incontri o dibattiti, ma i patti di coalizione e la rimozione dei veti spettano al Segretario (${getP().leader})!`);
        return;
      }
      const p = getP();
      const o = game.parties.find(x => x.id === targetId);
      if (!o) return;
      if (mode === 'summit') {
        if (game.ap < 12) { notifyGame("Servono 12 ⚡!"); return; }
        if (!useTurnAction(`diplo_summit_${targetId}`, `Vertice con ${o.short}`)) return;
        game.ap -= 12;
        adjPairRel(p.id, o.id, 12);
        recalcDynamicVetoes();
        addFeed(`🤝 Vertice bilaterale tra ${game.leader.name} e ${o.leader} (${o.short}): +12 relazione bilaterale.`);
      } else if (mode === 'liftVeto') {
        if (game.ap < 20) { notifyGame("Servono 20 ⚡ per siglare il Patto di Disgelo!"); return; }
        if (!useTurnAction(`diplo_lift_${targetId}`, `Patto di Disgelo con ${o.short}`)) return;
        game.ap -= 20;
        p.vetoes = (p.vetoes || []).filter(v => v !== o.id);
        o.vetoes = (o.vetoes || []).filter(v => v !== p.id);
        if (game.betrayalMemory[p.id]) delete game.betrayalMemory[p.id][o.id];
        if (game.betrayalMemory[o.id]) delete game.betrayalMemory[o.id][p.id];
        adjPairRel(p.id, o.id, 18);
        addFeed(`🕊️ <strong>Patto di disgelo storico:</strong> Grazie alla convergenza programmatica, <strong>${p.short}</strong> e <strong>${o.short}</strong> rimuovono i veti incrociati!`);
      } else if (mode === 'attack') {
        if (game.ap < 10) { notifyGame("Servono 10 ⚡!"); return; }
        if (!useTurnAction(`diplo_attack_${targetId}`, `Attacco politico a ${o.short}`)) return;
        game.ap -= 10;
        adjPairRel(p.id, o.id, -15);
        adjustPlayerReputation(1, 'Iniziativa diplomatica');
        recalcPolls(true);
        addFeed(`⚔️ Duro scontro politico tra ${game.leader.name} e ${o.leader} (${o.short}): cala il feeling ma si compatta la base.`);
      } else if (mode === 'invite') {
        if (isClosedRegionalParty(p) || isClosedRegionalParty(o)) {
          notifyGame(`❌ Partito regionale chiuso:\n${isClosedRegionalParty(o) ? o.short : p.short} rappresenta una minoranza territoriale e non partecipa a coalizioni nazionali.`);
          return;
        }
        if (p.coalId !== 'none' && !isPlayerCoalitionMajoritySecretary(p.coalId)) {
          const cLead = getCoalLeaderParty(p.coalId);
          notifyGame(`❌ PREROGATIVA DEL PARTITO CAPOFILA:\nGli inviti a entrare in "${getCoalName(p.coalId)}" spettano esclusivamente al Segretario del partito di maggioranza della coalizione (${cLead ? `${cLead.leader}, ${cLead.short}` : 'capofila'}).`);
          return;
        }
        if (game.ap < 22) { notifyGame("Servono 22 ⚡!"); return; }
        const comp = computeCompat(p, o);
        if (comp.vetoed) {
          notifyGame(`❌ Invito respinto: Tra ${p.short} e ${o.short} vige un veto insormontabile! Sigla prima un Patto di Disgelo.`);
          return;
        }
        if (comp.score < 48) {
          notifyGame(`❌ Invito respinto: L'affinità programmatica tra ${p.short} e ${o.short} è insufficiente (${comp.score}%). Serve almeno il 48% di convergenza sui dossier chiave per federarsi.`);
          return;
        }
        if (o.coalId !== 'none') {
          const curLead = getCoalLeaderParty(o.coalId);
          const curRel = curLead ? getPairRel(o.id, curLead.id) : 60;
          const myRel = getPairRel(o.id, p.id);
          if (curRel > myRel + 8 && (game.allySatisfaction[o.id] || 70) >= 50) {
            notifyGame(`❌ Invito respinto: ${o.leader} rifiuta l'invito: ${o.short} è fedele all'alleanza "${getCoalName(o.coalId)}" (Relazione con alleati: ${curRel} vs con te: ${myRel}). Riduci la compatibilità dei loro vertici o intensifica i contatti bilaterali prima di riprovare.`);
            return;
          }
        }
        if (!useTurnAction(`diplo_invite_${targetId}`, `Patto di Coalizione con ${o.short}`)) return;
        game.ap -= 22;
        const prevOId = o.coalId;
        if (p.coalId === 'none') {
          const cid = `coal_${p.id}_${game.turn}`;
          const customInp = document.getElementById('customCoalInput')?.value?.trim();
          const hasCustom = Boolean(customInp && customInp.toLowerCase() !== 'non coalizzati');
          const coalName = hasCustom ? customInp : generateRealisticCoalitionName([p, o], Object.values(game.coalitions || {}).map(c => c?.name));
          game.coalitions[cid] = {
            id: cid,
            name: coalName,
            leaderPartyId: p.poll >= o.poll ? p.id : o.id,
            consecutiveDefeats: 0,
            formedTurn: game.turn,
            lastRenamedTurn: game.turn,
            isCustomNamed: hasCustom
          };
          p.coalId = cid;
        }
        o.coalId = p.coalId;
        addFeed(`🎉 <strong>Patto di coalizione:</strong> ${o.name} entra in <strong>${getCoalName(p.coalId)}</strong>!`);
        if (prevOId && prevOId !== 'none') reconcileCoalitionsState();
        checkCoalitionRenameOrLeadershipShift(p.coalId);
      }
      updateAllUI();
    }

    // =========================================================================
    // TAB 6: CONSIGLIO DEI 15 MINISTRI, DICASTERO DEL GIOCATORE & PRESIDENTI DI CAMERA E SENATO (PUNTI 2, 16, 17)
    // =========================================================================

export function playerMinistryAction(mode) {
      const myMin = getPlayerMinistry();
      if (!myMin || game.isImprisoned) return;
      const p = getP();
      if (mode === 'directive') {
        if (game.ap < 18) { notifyGame("Servono 18 ⚡!"); return; }
        if (!useTurnAction('min_directive', 'Direttiva Ministeriale')) return;
        game.ap -= 18;
        adjustPlayerReputation(1, 'Direttiva ministeriale');
        if (game.leader._ministryTracker) game.leader._ministryTracker.actionsCount++;
        if (p.id !== 'ind') {
          shiftBloc(p.id, 'impiegati', 4);
          shiftBloc(p.id, 'manager', 4);
        }
        addFeed(`💼 <strong>Direttiva del ${myMin.ministry.name.toUpperCase()}:</strong> Il Ministro <strong>${game.leader.name}</strong> firma un decreto attuativo di grande impatto (+1 Reputazione)!`, 'ok');
      } else if (mode === 'funds') {
        if (game.ap < 20 || game.funds < 25) { notifyGame("Servono € 25k e 20 ⚡!"); return; }
        if (!useTurnAction('min_funds', 'Sblocco Cantieri del Ministero')) return;
        game.ap -= 20;
        applyFundsDelta(-25, { source: "Cantieri ministero", feedFn: addFeed });
        if (game.leader._ministryTracker) game.leader._ministryTracker.actionsCount++;
        game.gdp = Math.min(3.5, +(game.gdp + 0.08).toFixed(2));
        game.govStability = Math.min(100, game.govStability + 4);
        addFeed(`🏗️ <strong>Piano D'INVESTIMENTO del ${myMin.ministry.name.toUpperCase()}:</strong> Il Ministro <strong>${game.leader.name}</strong> sblocca i cantieri del dicastero (+0.08% PIL, +4% Stabilità)!`, 'ok');
      } else if (mode === 'media') {
        if (game.ap < 14) { notifyGame("Servono 14 ⚡!"); return; }
        if (!useTurnAction('min_media', 'Conferenza Stampa al Ministero')) return;
        game.ap -= 14;
        if (p.id !== 'ind') p.credibility = Math.min(100, (p.credibility || 75) + 4);
        adjustPlayerReputation(1, 'Conferenza stampa ministeriale');
        if (game.leader._ministryTracker) game.leader._ministryTracker.actionsCount++;
        recalcPolls(true);
        addFeed(`🎙️ <strong>Conferenza stampa al ${myMin.ministry.name.toUpperCase()}:</strong> Il Ministro <strong>${game.leader.name}</strong> presenta i risultati del dicastero (+4% Credibilità).`);
      }
      updateAllUI();
    }

export function callSpeakerElectionVote(chamberType) {
      if (game.isImprisoned) return;
      const selEl = document.getElementById(chamberType === 'senate' ? 'selCandSenate' : 'selCandChamber');
      if (!selEl || !selEl.value) return;
      const pol = POLITICIANS.find(x => x.id === selEl.value);
      if (!pol) return;
      if (!isPoliticianActive(pol)) {
        notifyGame(`${pol.name} non è più in attività politica e non può essere eletto.`);
        renderMinTab();
        return;
      }

      const curSpeaker = chamberType === 'senate' ? game.senateSpeaker : game.chamberSpeaker;
      if (curSpeaker && curSpeaker.id === pol.id) {
        notifyGame(`${pol.name} ricopre già questa carica!`);
        return;
      }

      // Punto 2 v6.2: Controllo rigoroso contro il cumulo delle cariche!
      const conflict = getPersonCurrentOffice(pol, chamberType, false);
      if (conflict) {
        notifyGame(`⛔ Cumulo delle cariche vietato! ${pol.name} ricopre già l'incarico di "${conflict}". Scegli una personalità libera da altri incarichi istituzionali o ministeriali!`);
        renderMinTab();
        return;
      }

      const cost = game.isDictatorship ? 15 : 25;
      if (game.ap < cost) { notifyGame(`Servono ${cost} ⚡ per convocare l'Aula ed eleggere il nuovo Presidente!`); return; }
      if (!useTurnAction('speaker_vote_' + chamberType, `Voto Presidente ${chamberType==='senate'?'Senato':'Camera'}`)) return;
      game.ap -= cost;

      if (game.isDictatorship) {
        if (chamberType === 'senate') game.senateSpeaker = { id: pol.id, name: pol.name, age: pol.age, partyId: pol.partyId };
        else game.chamberSpeaker = { id: pol.id, name: pol.name, age: pol.age, partyId: pol.partyId };
        addFeed(`🦅 <strong>Nomina del regime:</strong> <strong>${pol.name}</strong> insediato alla guida ${chamberType==='senate'?'del Senato':'della Camera'}.`);
        updateAllUI();
        return;
      }

      // Reazione del partito a cui viene tolta la Presidenza di Camera o Senato
      const oldPartyId = curSpeaker?.partyId;
      if (oldPartyId && oldPartyId !== pol.partyId) {
        game.allySatisfaction[oldPartyId] = Math.max(15, (game.allySatisfaction[oldPartyId] ?? 75) - 22);
        adjPairRel(game.playerPartyId, oldPartyId, -18);
      }

      // Scrutinio segreto in Aula (su 400 equivalenti parlamentari): i partiti di maggioranza votano in base alla loro soddisfazione Cencelli
      let yesVotes = 0;
      let blankOrOppVotes = 0;
      game.parties.forEach(pt => {
        if (!pt.seats) return;
        if (pt.inGov) {
          const sat = game.allySatisfaction[pt.id] ?? 78;
          const loyaltyRate = pt.id === pol.partyId ? 0.96 : Math.max(0.45, Math.min(0.94, sat / 100));
          const y = Math.round(pt.seats * loyaltyRate);
          yesVotes += y;
          blankOrOppVotes += (pt.seats - y);
        } else {
          blankOrOppVotes += pt.seats;
        }
      });

      const passed = yesVotes >= 201;
      const chamberTitle = chamberType === 'senate' ? 'Presidente del Senato (Palazzo Madama)' : 'Presidente della Camera (Montecitorio)';
      const candParty = game.parties.find(x => x.id === pol.partyId);

      if (passed) {
        if (chamberType === 'senate') game.senateSpeaker = { id: pol.id, name: pol.name, age: pol.age, partyId: pol.partyId };
        else game.chamberSpeaker = { id: pol.id, name: pol.name, age: pol.age, partyId: pol.partyId };
        if (pol.partyId) game.allySatisfaction[pol.partyId] = Math.min(100, (game.allySatisfaction[pol.partyId] ?? 75) + 12);
        recordPoliticianHistory(pol.name, `Eletto ${chamberTitle} con ${yesVotes} voti a scrutinio segreto`, chamberType === 'senate' ? 'Presidente del Senato' : 'Presidente della Camera');
        addFeed(`🏛️ <strong>Fumata bianca a scrutinio segreto (${yesVotes} voti su 400):</strong> <strong>${pol.name} (${candParty?.short||'Magg.'})</strong> è eletto nuovo <strong>${chamberTitle}</strong>!`, 'ok');
      } else {
        game.govStability = Math.max(10, game.govStability - 14);
        addFeed(`❌ <strong>Fumata nera e franchi tiratori (${yesVotes} voti, quorum 201):</strong> La maggioranza va sotto nello scrutinio segreto per eleggere ${pol.name} come ${chamberTitle}! Resta in carica ${curSpeaker?.name}.`, 'cr');
      }

      openModal(
        passed ? `🏛️ Fumata Bianca: Eletto ${pol.name}` : `❌ Fumata Nera nello Scrutinio Segreto`,
        `<div style="font-size:13px; color:var(--text);">
          Scrutinio segreto per l'elezione del <strong>${chamberTitle}</strong>:<br>
          Candidato della Maggioranza: <strong style="color:var(--gold-lt);">${pol.name} (${candParty?.name || 'Maggioranza'})</strong>
          <div style="display:flex; justify-content:space-around; background:rgba(8,13,24,0.85); border:1px solid var(--bd); border-radius:9px; padding:12px; margin:12px 0;">
            <div style="text-align:center;"><div style="font-size:11px; color:var(--muted);">VOTI A ${pol.name.toUpperCase()}</div><div style="font-size:24px; font-weight:900; color:${passed?'#34d399':'#f87171'};">${yesVotes}</div></div>
            <div style="text-align:center;"><div style="font-size:11px; color:var(--muted);">QUORUM MAGGIORANZA</div><div style="font-size:20px; font-weight:700; color:var(--gold-lt);">201</div></div>
            <div style="text-align:center;"><div style="font-size:11px; color:var(--muted);">OPPOSIZIONE / FRANCHI TIRATORI</div><div style="font-size:24px; font-weight:900; color:var(--muted);">${blankOrOppVotes}</div></div>
          </div>
          <p style="font-size:12px; color:var(--muted);">${passed ? `${pol.name} sale sullo scranno più alto dell'Assemblea tra gli applausi della maggioranza!` : 'I franchi tiratori dei partiti alleati scontenti hanno affossato la candidatura nel segreto dell’urna (-14% Stabilità di Governo).'}</p>
        </div>`,
        [{ label: "Chiudi", fn: () => { closeModal(); updateAllUI(); } }]
      );
      updateAllUI();
    }

export function assignMin(minId, polId) {
      if (!polId || game.isImprisoned) return;
      // PUNTO 2 (1.8.1): Prerogativa esclusiva del Presidente del Consiglio
      const isPlayerPM = (game.currentPM === game.leader.name || game.currentPM === `${game.leader.name} (Tecnico)`);
      if (!isPlayerPM) {
        notifyGame("❌ Prerogativa costituzionale esclusiva:\nSolo il Presidente del governo può proporre la nomina e il rimpasto dei Ministri del governo!");
        return;
      }
      if (game.isRetired) {
        notifyGame("❌ ModalitÀ spettatore:\nSei ritirato dalla vita politica attiva e non puoi nominare ministri!");
        return;
      }
      if (game.ap < 12) { notifyGame("Servono 12 ⚡ per un rimpasto ministeriale!"); return; }
      const pol = POLITICIANS.find(x => x.id === polId);
      const mInfo = MINISTRIES.find(m => m.id === minId);
      if (!pol || !mInfo) return;
      if (!isPoliticianActive(pol)) {
        notifyGame(`${pol.name} non è più in attività politica e non può essere nominato Ministro.`);
        renderMinTab();
        return;
      }

      // Punto 2 v6.2: Controllo rigoroso contro il cumulo delle cariche!
      const conflict = getPersonCurrentOffice(pol, minId, false);
      if (conflict) {
        notifyGame(`⛔ Cumulo delle cariche vietato! ${pol.name} ricopre già l'incarico di "${conflict}". Ogni personalità può avere una sola carica istituzionale o ministeriale!`);
        renderMinTab();
        return;
      }

      // Verifica che il candidato appartenga davvero alla maggioranza di governo o sia un tecnico
      const candParty = game.parties.find(x => x.id === pol.partyId);
      if (pol.partyId !== 'tech' && (!candParty || !candParty.inGov)) {
        notifyGame("Nella realtà costituzionale non puoi nominare Ministro un esponente di un partito che siede all'Opposizione!");
        return;
      }

      if (!useTurnAction('assign_min_' + minId, `Rimpasto ${mInfo.name}`)) return;

      if (!game.isDictatorship && game.stateForm !== 'presidenziale' && (minId === 'mef' || minId === 'esteri' || minId === 'giustizia') && pol.comp < 68 && game.president.trust < 70 && !game.president.isPlayer) {
        game.president.trust = Math.max(15, game.president.trust - 10);
        notifyGame(`⚠️ AltolÀ del quirinale: Il Capo dello Stato ${game.president.name} oppone rilievi costituzionali sulla nomina di ${pol.name} a ${mInfo.name}!`);
        addFeed(`🏛️ <strong>Rilievo del Quirinale:</strong> Il Capo dello Stato blocca la nomina di ${pol.name} a ${mInfo.name}!`, 'cr');
        updateAllUI();
        return;
      }

      const prevMin = game.cabinet[minId];
      if (prevMin && prevMin.partyId && prevMin.partyId !== 'tech' && prevMin.partyId !== pol.partyId) {
        const hit = mInfo.weight * 6;
        game.allySatisfaction[prevMin.partyId] = Math.max(15, (game.allySatisfaction[prevMin.partyId] ?? 78) - hit);
        const oldP = game.parties.find(x => x.id === prevMin.partyId);
        if (oldP) addFeed(`⚠️ <strong>Tensione cencelli:</strong> ${oldP.short} protesta per la perdita del dicastero ${mInfo.name} (-${hit}% soddisfazione alleato).`, 'cr');
      }
      if (pol.partyId && pol.partyId !== 'tech') {
        game.allySatisfaction[pol.partyId] = Math.min(100, (game.allySatisfaction[pol.partyId] ?? 75) + mInfo.weight * 4);
      }

      game.ap -= 12;
      game.cabinet[minId] = pol;
      if (prevMin && Array.isArray(game.vicePremiers) && game.vicePremiers.length > 0) {
        game.vicePremiers = game.vicePremiers.filter(vid => vid !== prevMin.id && vid !== prevMin.id?.replace(/_p$/, ''));
      }
      recordPoliticianHistory(pol.name, `Nominato ${mInfo.name} (Governo ${game.currentPM})`, mInfo.name);
      if ((minId === 'interni' || minId === 'difesa') && pol.partyId === game.playerPartyId) {
        game.militaryLoyalty = Math.min(95, game.militaryLoyalty + 8);
      }
      addFeed(`🏛️ <strong>Rimpasto ministeriale:</strong> ${game.stateForm === 'presidenziale'? 'Per decreto presidenziale diretto': 'Su proposta del Governo'}, ${pol.name} (${candParty? candParty.short: 'Tecnico'}) assume l'incarico di Ministro (${mInfo.name}).`);
      updateAllUI();
    }

    // =========================================================================
    // TAB 7: GOVERNO, SLIDER CONTINUI, DECRETI ESECUTIVI PALAZZO CHIGI, STATO & GOLPE

export function updateBudgetPreview() {
      const estDef = computeStructuralDeficit(game.budget, game.defenseSpendGDP, game.fiscalAdjustment);
      const el = document.getElementById('lblEstDeficit');
      if (el) {
        el.innerText = estDef + '%';
        el.style.color = estDef > 3.5 ? '#f87171' : (estDef > 3.0 ? '#fde047' : '#34d399');
      }
    }


export function executeGovDecree(decreeId) {
      if (game.isImprisoned) return;
      const p = getP();
      if (!p.inGov) { notifyGame("Solo il Governo in carica può emanare Decreti-Legge da Palazzo Chigi!"); return; }
      const dec = EXEC_DECREES.find(x => x.id === decreeId);
      if (!dec) return;
      if (game.ap < dec.costAP) {
        notifyGame(`Servono ${dec.costAP} ⚡ di Capitale Politico per varare questo Decreto-Legge in governo!`);
        return;
      }
      const curDef = computeStructuralDeficit(game.budget, game.defenseSpendGDP, game.fiscalAdjustment);
      const decImpact = Number(dec.deficitImpact) || 0;
      if (!game.isDictatorship && decImpact > 0 && (curDef + decImpact) > 6.5) {
        notifyGame(`⚖️ Rilievo della ragioneria generale E del quirinale:`);
        return;
      }
      if (!useTurnAction('exec_dec_' + decreeId, dec.title)) return;
      game.ap -= dec.costAP;
      dec.run(game, game.playerPartyId);
      game.budget.deficit = computeStructuralDeficit(game.budget, game.defenseSpendGDP, game.fiscalAdjustment);
      {
        const isExpansion = (Number(dec.deficitImpact) || 0) > 0;
        const dE = isExpansion ? -0.08 : 0.08;
        const dS = isExpansion ? -0.03 : 0.04;
        const plPol = ensurePlayerInPoliticians();
        shiftPoliticianCompass(plPol, dE, dS, `Decreto ${dec.title}`, { maxStep: 0.12, anchorPlasticity: 0.32 });
        const mefPol = game.cabinet?.mef ? getPoliticianById(game.cabinet.mef.id || game.cabinet.mef.name) : null;
        if (mefPol && mefPol.id !== plPol.id) {
          shiftPoliticianCompass(mefPol, dE * 0.5, dS * 0.5, `Decreto ${dec.title}`, { maxStep: 0.08, anchorPlasticity: 0.20 });
        }
      }
      recalcPolls(true);
      addFeed(`🏛️ <strong>Consiglio dei ministri:</strong> Varato il <strong>${dec.title}</strong> su impulso di ${game.leader.name} (Deficit pubblico al ${game.budget.deficit}%)!`, 'ok');
      openModal(`🏛️ Decreto-Legge Varato a Palazzo Chigi: ${dec.title}`,
        `<div style="font-size:13px; color:var(--text); line-height:1.55;">
          Il Consiglio dei Ministri ha approvato il <strong>${dec.icon} ${dec.title}</strong> su proposta di <strong>${game.leader.name}</strong>.<br><br>
          ${dec.desc}<br><br>
          • <strong>Copertura Finanziaria:</strong> A carico del Bilancio dello Stato (nessun addebito alla tesoreria privata di partito; Deficit pubblico aggiornato al <strong>${game.budget.deficit}%</strong>).<br>
          • Il provvedimento è controfirmato dal Quirinale e pubblicato in Gazzetta Ufficiale.
        </div>`,
        [{ label: "Prendi Atto del Decreto", fn: () => { closeModal(); updateAllUI(); } }]
      );
      updateAllUI();
    }

    // --- RIFORME DELL'ORDINAMENTO DELLO STATO (PUNTO 5 & PUNTI 16, 18 v1.9) ---
export function proposeConstitutionalReform(targetFormId) {
      if (game.isImprisoned || game.isRetired) return;
      if (game.president.isPlayer && game.stateForm !== 'presidenziale') {
        notifyGame("❌ Prerogativa costituzionale (Artt. 87 e 138 Cost.):\nIl Capo dello Stato è garante della Costituzione vigente e non ha iniziativa di revisione costituzionale in Parlamento!");
        return;
      }
      const pCheck = getP();
      if (!game.isDictatorship && pCheck.seats === 0 && normPolName(game.currentPM) !== normPolName(game.leader.name) && !getPlayerMinistry()) {
        notifyGame("❌ Prerogativa parlamentare (Artt. 71 e 138 Cost.):\nPer depositare un Disegno di Legge Costituzionale in Parlamento occorre disporre di rappresentanza parlamentare o far parte del Governo!");
        return;
      }
      if (!game.isDictatorship && game.partyRole === 'member' && normPolName(game.currentPM) !== normPolName(game.leader.name) && !getPlayerMinistry()) {
        notifyGame(`❌ Disciplina dei gruppi parlamentari:\nCome Capocorrente senza incarichi di Governo non puoi depositare unilateralmente una Riforma Costituzionale dell'Ordinamento dello Stato senza il mandato del Segretario (${pCheck.leader})!`);
        return;
      }
      const sf = STATE_FORMS.find(s => s.id === targetFormId);
      if (!sf) return;
      const cost = game.isDictatorship ? 25 : 35;
      if (game.ap < cost) { notifyGame(`Servono ${cost} ⚡ per avviare la Riforma dell'Ordinamento dello Stato!`); return; }
      if (!useTurnAction('const_ref_' + targetFormId, `Riforma Costituzionale (${sf.name})`)) return;
      game.ap -= cost;

      if (game.isDictatorship) {
        applyStateFormChange(sf);
        addFeed(`🦅 <strong>Nuovo ordinamento imposto dal regime:</strong> ${game.leader.name} proclama il passaggio a <strong>${sf.name}</strong>!`);
        updateAllUI();
        return;
      }

      const p = getP();
      let yesSeats = 0;
      let noSeats = 0;

      game.parties.forEach(pt => {
        if (!pt.seats) return;
        const ptInst = pt.stances.inst ?? Math.round(getPartyIdeoScore(pt));
        const dist = Math.abs(ptInst - sf.targetStance);
        let share = 0.08;
        if (pt.id === game.playerPartyId && game.partyRole !== 'independent') share = 0.96;
        else if (pt.coalId === p.coalId && p.coalId !== 'none') share = dist <= 1 ? 0.88 : 0.64;
        else if (dist === 0) share = 0.76;
        else if (dist === 1) share = 0.42;
        else share = 0.05;

        if (game.senateSpeaker?.partyId === game.playerPartyId || game.chamberSpeaker?.partyId === game.playerPartyId) {
          share = Math.min(0.98, share + 0.06);
        }
        const y = Math.round(pt.seats * share);
        yesSeats += y;
        noSeats += (pt.seats - y);
      });

      if (yesSeats >= 267) {
        applyStateFormChange(sf);
        if (sf.id === 'presidenziale' && !game.isDictatorship) {
          openDirectPresidentialElectionModal();
        } else {
          openModal(`🏛️ Riforma Costituzionale Approvata coi 2/3 (${yesSeats}/400)!`,
            `<div style="font-size:13px; color:var(--text);">
              Storico voto in Parlamento! Con <strong>${yesSeats} voti favorevoli su 400</strong> (oltre i 2/3 richiesti dall'Art. 138 Cost.), la riforma <strong>"${sf.name}"</strong> entra immediatamente in vigore senza bisogno di Referendum confermativo!<br><br>
              <div style="background:rgba(16,185,129,0.12); border:1px solid #10b981; border-radius:8px; padding:10px;">
                <strong>Nuovo Ordinamento della Repubblica:</strong> ${sf.icon} ${sf.name}<br>
                <span style="font-size:12px; color:var(--muted);">${sf.desc}</span>
              </div>
            </div>`,
            [{ label: "Viva la Nuova Repubblica!", fn: () => { closeModal(); updateAllUI(); } }]
          );
        }
      } else if (yesSeats >= 201) {
        openModal(`📜 Approvazione a Maggioranza Assoluta (${yesSeats}/400) — Referendum Costituzionale`,
          `<div style="font-size:13px; color:var(--text);">
            Le Camere hanno approvato la riforma <strong>"${sf.name}"</strong> con <strong>${yesSeats} SÌ e ${noSeats} NO</strong> (maggioranza assoluta, ma sotto la soglia dei 2/3 di 267 deputati).<br><br>
            Ai sensi dell'<strong>Art. 138 della Costituzione</strong>, la riforma passa ora al <strong>Referendum Costituzionale Confermativo</strong> (valido senza quorum).
          </div>`,
          [{ label: "🗳️ Celebra il Referendum Costituzionale", fn: () => { closeModal(); runConstitutionalReferendum(sf, yesSeats); } }]
        );
      } else {
        addFeed(`❌ <strong>Riforma costituzionale bocciata (${yesSeats} SÌ - ${noSeats} NO):</strong> La proposta di passare a <em>"${sf.name}"</em> si ferma sotto i 201 seggi.`);
        openModal(`❌ Riforma Costituzionale Respinta dall'Aula (${yesSeats}/400)`,
          `<p>La proposta di trasformare la Repubblica in <strong>${sf.name}</strong> ha ottenuto <strong>${yesSeats} SÌ</strong> contro <strong>${noSeats} NO</strong> (servivano almeno 201 voti per il Referendum o 267 per l'approvazione diretta).</p>`,
          [{ label: "Chiudi", fn: closeModal }]
        );
      }
      updateAllUI();
    }

export function runConstitutionalReferendum(sf, parlYesSeats, hasVotedCitizen = false, citizenVote = null) {
      const sfMeta = getAlignmentMeta(sf.alignment ?? sf.targetStance ?? 2);
      if (!hasVotedCitizen && !game.isImprisoned && !game.inExile) {
        openReferendumCitizenVotingBoothModal({
          kind: 'constitutional',
          dossier: 'inst',
          sfTargetStance: sf.targetStance ?? 2,
          title: `Referendum Costituzionale: ${sf.name}`,
          targetLabel: `Passaggio a ${sf.icon} ${sf.name}`,
          yesAlignment: sfMeta.key,
          yesAlignmentLabel: sfMeta.proposalLabel,
          noAlignment: 'centro',
          noAlignmentLabel: '⚖️ MANTENIMENTO ASSETTO VIGENTE',
          yesExplanation: sf.desc || `Entra in vigore l'ordinamento: ${sf.name}`,
          noExplanation: 'Resta in vigore la forma di Stato costituzionale attuale'
        }, (choice) => {
          runConstitutionalReferendum(sf, parlYesSeats, true, choice);
        });
        return;
      }
      const p = getP();
      const baseYes = (parlYesSeats / 400) * 100;
      const leaderFactor = (getPoliticianReputation(game.leader) - 52) * 0.22 + (p.poll - 14) * 0.25;
      const qFactor = (game.president.trust - 55) * 0.12;
      const voteDelta = citizenVote === 'yes' ? 0.3 : (citizenVote === 'no' ? -0.3 : 0);
      const yesPct = Math.max(24, Math.min(78, +(baseYes + leaderFactor + qFactor + (Math.random() * 8 - 4) + voteDelta).toFixed(1)));
      const noPct = +(100 - yesPct).toFixed(1);
      const passed = yesPct > 50.0 || (yesPct === 50.0 && citizenVote === 'yes');

      if (passed) {
        applyStateFormChange(sf, { deferDirectElection: true });
        adjustPlayerReputation(5, 'Successo riforma costituzionale');
        addFeed(`🗳️ <strong>Trionfo al referendum costituzionale (${yesPct}% SÌ):</strong> I cittadini approvano il passaggio a <strong>${sf.name}</strong>!`, 'ok');
      } else {
        adjustPlayerReputation(-6, 'Sconfitta riforma costituzionale');
        if (p.inGov) game.govStability = Math.max(15, game.govStability - 20);
        addFeed(`🗳️ <strong>Referendum costituzionale bocciato (${noPct}% NO):</strong> Gli elettori respingono la riforma <em>"${sf.name}"</em>.`, 'cr');
      }

      openModal(
        passed ? `🎉 Referendum Costituzionale Approvato (${yesPct}% SÌ)!` : `❌ Referendum Costituzionale Respinto (${noPct}% NO)`,
        `<div style="font-size:13px; color:var(--text);">
          Quesito Costituzionale: <strong>Passaggio a ${sf.icon} ${sf.name}</strong>
          <span style="display:inline-block; font-size:10.5px; font-weight:800; padding:2px 7px; border-radius:5px; color:${sfMeta.color}; background:${sfMeta.bg}; border:1px solid ${sfMeta.border}; margin-left:6px;">${sfMeta.proposalLabel}</span>
          ${citizenVote ? `<div style="background:rgba(56,189,248,0.12); border:1px solid rgba(56,189,248,0.45); border-radius:8px; padding:8px 11px; margin-top:10px; font-size:12.5px;">🗳️ <strong>Il tuo voto registrato nell'urna:</strong> <strong style="color:${citizenVote === 'yes' ? '#34d399' : '#f87171'};">${citizenVote === 'yes' ? 'SÌ' : 'NO'}</strong></div>` : ''}
          <div style="display:flex; justify-content:space-around; background:rgba(8,13,24,0.85); border:1px solid var(--bd); border-radius:9px; padding:12px; margin:12px 0;">
            <div style="text-align:center;"><div style="font-size:11px; color:var(--muted);">SÌ (RIFORMA)</div><div style="font-size:26px; font-weight:900; color:#34d399;">${yesPct}%</div></div>
            <div style="text-align:center;"><div style="font-size:11px; color:var(--muted);">NO (STATUS QUO)</div><div style="font-size:26px; font-weight:900; color:#f87171;">${noPct}%</div></div>
          </div>
          <p style="font-size:12px; color:var(--muted);">${passed ? `Entra ufficialmente in vigore il nuovo ordinamento: <strong>${sf.name}</strong>!` : 'La riforma viene respinta dagli elettori; resta in vigore l’attuale assetto costituzionale.'}</p>
        </div>`,
        [{
          label: passed && sf.id === 'presidenziale' ? "🗳️ Procedi alle Prime Elezioni Dirette del Presidente della Repubblica →" : "Chiudi",
          fn: () => {
            closeModal();
            if (passed && sf.id === 'presidenziale' && !game.isDictatorship) {
              openDirectPresidentialElectionModal();
            } else {
              updateAllUI();
            }
          }
        }]
      );
      updateAllUI();
    }

export function applyStateFormChange(sfOrId, opts = {}) {
      const sf = typeof sfOrId === 'string' ? (STATE_FORMS.find(x => x.id === sfOrId) || { id: sfOrId, name: sfOrId }) : sfOrId;
      if (!sf) return;
      const prevForm = game.stateForm;
      game.stateForm = sf.id;

      // Se si esce dal Presidenzialismo tornando a una forma con Capo dello Stato neutrale, separa di nuovo Quirinale e Palazzo Chigi
      if (prevForm === 'presidenziale' && sf.id !== 'presidenziale') {
        if (game.president.isPlayer && game.playerPartyId !== 'ind') {
          const guarantor = PRES_CANDIDATES.find(c => normPolName(c.name) !== normPolName(game.leader.name) && !game.parties.some(pt => normPolName(pt.leader) === normPolName(c.name))) || { name: 'Sergio Mattarella', age: 85 };
          const gMeta = getIndependentIdeologyMeta(guarantor.name);
          game.president.name = guarantor.name;
          game.president.age = guarantor.age || 75;
          game.president.indArea = gMeta.areaKey;
          game.president.area = gMeta.fullLabel;
          game.president.isPlayer = false;
        } else if (normPolName(game.president.name) === normPolName(game.currentPM)) {
          const leadGovP = [...game.parties].filter(x => x.inGov && x.seats > 0).sort((a, b) => b.seats - a.seats)[0]
            || [...game.parties].sort((a, b) => b.seats - a.seats)[0];
          if (game.president.isPlayer) {
            game.partyRole = 'president_rep';
            game.playerPartyId = 'ind';
            const plMeta = getIndependentIdeologyMeta('player_leader_pol');
            game.president.indArea = plMeta.areaKey;
            game.president.area = plMeta.fullLabel;
            if (leadGovP) game.currentPM = leadGovP.leader;
          } else {
            const guarantor = PRES_CANDIDATES.find(c => normPolName(c.name) !== normPolName(game.currentPM) && !game.parties.some(pt => normPolName(pt.leader) === normPolName(c.name))) || { name: 'Sergio Mattarella', age: 85 };
            const gMeta2 = getIndependentIdeologyMeta(guarantor.name);
            game.president.name = guarantor.name;
            game.president.age = guarantor.age || 75;
            game.president.indArea = gMeta2.areaKey;
            game.president.area = gMeta2.fullLabel;
          }
        }
      }

      if (sf.id === 'presidenziale') {
        // PUNTO 21 (1.7) & PUNTO 18 (1.9): Nella Repubblica Presidenziale il Presidente della Repubblica e il Capo dell'Esecutivo si unificano tramite elezione diretta!
        game.govStability = Math.min(100, game.govStability + 18);
        game.isTechnicalGov = false;
        addFeed(`🦅 <strong>Repubblica presidenziale in vigore:</strong> Introdotta l'elezione popolare diretta del Capo dello Stato e Capo del governo! Abolita la fiducia parlamentare (separazione dei poteri e possibile Coabitazione).`);
        if (!opts?.deferDirectElection && !game.isDictatorship) {
          openDirectPresidentialElectionModal();
        }
      } else if (sf.id === 'premierato') {
        game.govStability = Math.min(100, game.govStability + 15);
        game.isTechnicalGov = false;
        addFeed(`👑 <strong>Premierato elettivo in vigore:</strong> Elezione diretta del Primo Ministro con premio di governabilità del 55%, divieto di governi tecnici e ribaltoni (norma antiribaltone <em>simul stabunt, simul cadent</em>)!`);
      } else if (sf.id === 'cancellierato') {
        game.govStability = Math.min(100, game.govStability + 15);
        addFeed(`⚖️ <strong>Cancellierato in vigore:</strong> Introdotta la <strong>Sfiducia Costruttiva</strong>: il Parlamento può sfiduciare il Cancelliere solo eleggendone contestualmente un altro a maggioranza assoluta!`);
      } else if (sf.id === 'federale') {
        game.gdp = Math.min(3.5, +(game.gdp + 0.3).toFixed(2));
        game.lawStates['law_autonomy'] = 2;
        addFeed(`🏛️ <strong>Repubblica Federale attiva:</strong> autonomia fiscale alle 20 Regioni e Senato federale con voto dei governatori.`, 'ok');
      } else if (sf.id === 'assembleare') {
        game.isTechnicalGov = false;
        addFeed(`🚩 <strong>Repubblica Assembleare attiva:</strong> Camera unica proporzionale (soglia 1,5%), referendum in 15 giorni (15 ⚡ · € 20k) e sfiducia con 25 deputati.`, 'ok');
      } else {
        addFeed(`🇮🇹 <strong>Repubblica parlamentare classica in vigore:</strong> Ripristinato il modello costituzionale del 1948.`);
      }
    }

    // --- GOLPE, SCIOGLIMENTO PARTITO EVERSIVO & PROCESSO PERSONALE (PUNTI 4, 8, 17) ---
export function prepareCoupAction(type) {
      if (game.isImprisoned || game.isRetired) return;
      if (game.president.isPlayer && game.stateForm !== 'presidenziale') {
        notifyGame("❌ Alto tradimento escluso:\nIl Capo dello Stato è Comandante delle Forze Armate e custode della Costituzione: non può preparare operazioni eversive!");
        return;
      }
      if (type === 'security') {
        if (game.ap < 22 || game.funds < 45) { notifyGame("Servono € 45k e 22 ⚡ per infiltrare i vertici degli apparati di sicurezza!"); return; }
        if (!useTurnAction('coup_prep_sec', 'Infiltra Apparati Sicurezza')) return;
        game.ap -= 22;
        applyFundsDelta(-45, { source: "Infiltrazione apparati", feedFn: addFeed });
        game.militaryLoyalty = Math.min(95, game.militaryLoyalty + 12);
        addFeed(`🪖 <strong>Dossier riservato:</strong> Contatti segreti con alti gradi delle Forze Armate portano la fedeltà degli apparati al ${game.militaryLoyalty}%.`);
      } else {
        if (game.ap < 18) { notifyGame("Servono 18 ⚡!"); return; }
        if (!useTurnAction('coup_prep_mil', 'Mobilitazione Piazze & Milizie')) return;
        game.ap -= 18;
        game.militaryLoyalty = Math.min(95, game.militaryLoyalty + 7);
        addFeed(`🔥 <strong>Mobilitazione radicale:</strong> Comitati d'azione e militanti presidiano le piazze strategiche della Capitale.`);
      }
      updateAllUI();
    }

export function attemptCoupDetat(chance) {
      if (game.isImprisoned) { notifyGame("Sei detenuto nel Carcere di Rebibbia! Non puoi tentare un colpo di Stato dalla cella."); return; }
      if (game.isRetired) { notifyGame("❌ ModalitÀ spettatore:\nSei ritirato dalla vita politica attiva!"); return; }
      if (game.president.isPlayer && game.stateForm !== 'presidenziale') {
        notifyGame("❌ Garante supremo della costituzione:\nIl Capo dello Stato non tenta colpi di Stato!");
        return;
      }
      if (game.ap < 45) { notifyGame("Servono 45 ⚡ per lanciare un Colpo di Stato!"); return; }
      game.ap -= 45;

      const p = getP();
      const pIdeo = getPartyIdeoScore(p);
      const isModerate = (pIdeo > 1.25 && pIdeo < 2.75);
      const roll = Math.random() * 100;

      if (roll <= chance) {
        // GOLPE RIUSCITO -> DITTATURA (Punti 4 & 17)
        game.isDictatorship = true;
        game.isImprisoned = false;
        game.prisonDaysLeft = 0;
        game.prisonReason = null;
        game.imprisonedLeader = null;
        game.inExile = false;
        game.dictatorshipName = pIdeo <= 1.2 ? `Repubblica Popolare Rivoluzionaria (${p.short})` : `Stato Nazionale d'Eccezione (${p.short})`;
        game.parties.forEach(pt => pt.inGov = (pt.id === p.id));
        game.currentPM = game.leader.name;
        game.currentGovCoalId = p.coalId;
        game.govStability = 95;
        game.revoltRisk = p.poll >= 25 ? 16 : 46;
        game.militaryLoyalty = Math.max(68, game.militaryLoyalty + 15);
        game.foreignRels.eu_com = Math.max(5, (game.foreignRels.eu_com || 70) - 45);
        game.foreignRels.usa = Math.max(10, (game.foreignRels.usa || 70) - 30);
        game.spread = Math.min(550, game.spread + 75);

        addFeed(`🦅 <strong>Colpo di stato riuscito a Roma!</strong> ${game.leader.name} (${p.short}) occupa Palazzo Chigi, il Viminale e la RAI, esautora le Camere e instaura <strong>${game.dictatorshipName}</strong>!`);
        openModal("🦅 Colpo di stato riuscito — instaurazione della dittatura",
          `<div style="font-size:13px; color:var(--text);">
            Nella notte i reparti fedeli e i militanti di <strong>${p.name}</strong> hanno preso il controllo di Palazzo Chigi, Montecitorio e delle reti televisive.<br><br>
            Hai sospeso le garanzie costituzionali e instaurato <strong>${game.dictatorshipName}</strong>.<br>
            <ul style="font-size:12px; color:var(--muted); margin:8px 0;">
              <li><strong>Nuovi Poteri nei Menu:</strong> Nella scheda <em>Partiti & Coalizioni</em> puoi ora <strong>mettere fuori legge gli altri partiti</strong> e confiscarne i seggi; nella scheda <em>Temi Caldi</em> puoi legiferare per <strong>Decreto Dittatoriale</strong>!</li>
              <li><strong>Consenso Popolare attuale:</strong> ${p.poll.toFixed(1)}% • <strong>Rischio Rivolta:</strong> ${game.revoltRisk}%</li>
              <li><strong>Reazione Internazionale:</strong> Sanzioni da Bruxelles e Washington (+75 pt Spread).</li>
            </ul>
          </div>`,
          [
            { label: "🦅 Assumi i Pieni Poteri (Mantieni Opposizioni Vigilate)", fn: () => { closeModal(); updateAllUI(); } },
            { label: "🚫 Emana Subito il Decreto di Partito Unico (Metti Fuori Legge Tutti i Partiti!)", fn: () => { closeModal(); game.ap += 40; outlawAllOppositionParties(); } }
          ]
        );
      } else {
        // GOLPE FALLITO -> SCIOGLIMENTO E MESSA FUORILEGGE DEL PARTITO EVERSIVO + ARRESTO PERSONALE DEL LEADER!
        const whyFailed = isModerate
          ? `Essendo <strong>${p.name}</strong> un partito moderato/centrista, i cittadini e le Forze Armate si sono rifiutati di appoggiare un'avventura eversiva nonostante il tuo ${p.poll.toFixed(1)}% nei sondaggi!`
          : `I reparti fedeli alla Costituzione e al Quirinale hanno circondato i palazzi romani e sventato il tentativo eversivo.`;

        addFeed(`🚓 <strong>Golpe fallito a Roma!</strong> Il tentativo di colpo di Stato di ${game.leader.name} viene sventato dall'Esercito e dai Carabinieri! La Magistratura dispone lo <strong>scioglimento immediato di ${p.name} per eversione</strong> e l'arresto di ${game.leader.name}!`, 'cr');
        openFailedCoupTrialModal(whyFailed);
      }
      updateAllUI();
    }

export function openFailedCoupTrialModal(whyFailed) {
      const oldP = getP();
      const oldPartyName = oldP && oldP.id !== 'ind' ? oldP.name : "Movimento Eversivo";
      const canExileRussia = (game.foreignRels.russia || 18) >= 58;
      const canExileChina = (game.foreignRels.china || 44) >= 68;

      // 1) IL PARTITO CHE HA TENTATO IL GOLPE VIENE IMMEDIATAMENTE MESSO FUORI LEGGE E SCIOLTO!
      if (oldP && oldP.id !== 'ind') {
        game.outlawedParties.push({ id: oldP.id, name: oldP.name, short: oldP.short, leader: game.leader.name });
        dissolveParty(oldP, `Messo fuori legge e sciolto per tentato Colpo di Stato (Art. 283 c.p.) da parte di ${game.leader.name}`);
      }
      game.partyRole = 'independent';
      game.playerPartyId = 'ind';
      game.funds = Math.min(game.funds, 35); enforceFundsCap({ silent: true }); // Confisca dei fondi del partito eversivo!
      recalcPolls(true);

      openModal("⚖️ Corte D'ASSISE di roma — partito messo fuori legge & processo per alto tradimento",
        `<div style="font-size:13px; color:var(--text);">
          <div style="background:rgba(239,68,68,0.16); border:1px solid #ef4444; border-radius:8px; padding:10px; margin-bottom:10px;">
            🚓 <strong>GOLPE SVENTATO E PARTITO SCIOLTO:</strong> ${whyFailed}<br><br>
            🚫 Con decreto d'urgenza e sentenza della Magistratura, <strong>${oldPartyName} è stato dichiarato organizzazione eversiva, messo fuori legge e sciolto</strong> (sedi e tesoreria confiscate dallo Stato).<br><br>
            ⛓️ <strong>TU (${game.leader.name})</strong> sei stato arrestato in flagranza per <strong>Attentato contro la Costituzione dello Stato (Art. 283 c.p.)</strong> e <strong>Insurrezione armata (Art. 284 c.p.)</strong>. Il gioco resta legato alla tua persona:
          </div>
          Quale linea adotti davanti alla Corte d'Assise di Roma?
        </div>`,
        [
          {
            label: `⛓️ Reclusione nel Carcere di Rebibbia da Prigioniero Politico Irredento (Condanna a 4 Anni / 1.460 giorni in cella)`,
            fn: () => {
              game.isImprisoned = true;
              game.prisonDaysLeft = 1460;
              game.prisonReason = `Art. 283 c.p. — Tentato Golpe alla guida del disciolto ${oldPartyName}`;
              adjustPlayerReputation(-18, 'Tentato golpe fallito');
              closeModal();
              addFeed(`⛓️ <strong>Condanna e detenzione a Rebibbia:</strong> <strong>${game.leader.name}</strong> viene tradotto nel carcere di Rebibbia (1.460 giorni di pena) mentre ${oldPartyName} è messo fuori legge!`, 'cr');
              showTab('tCareer', document.querySelectorAll('.nav-item')[0]);
              updateAllUI();
            }
          },
          {
            label: "⚖️ Patteggiamento, Dissociazione Costituzionale & Collaborazione (Pena ridotta a 18 Mesi / 540 giorni, -20 Reputazione)",
            fn: () => {
              game.isImprisoned = true;
              game.prisonDaysLeft = 540;
              game.prisonReason = `Art. 283 c.p. (Patteggiamento e dissociazione) — Ex ${oldPartyName}`;
              adjustPlayerReputation(-20, 'Condanna per tentato golpe (patteggiamento)');
              closeModal();
              addFeed(`⚖️ <strong>Patteggiamento in corte D'ASSISE:</strong> <strong>${game.leader.name}</strong> ripudia il tentativo eversivo ottenendo una condanna ridotta a 540 giorni di detenzione (-20 Reputazione).`, 'cr');
              showTab('tCareer', document.querySelectorAll('.nav-item')[0]);
              updateAllUI();
            }
          },
          ...(canExileRussia || canExileChina ? [{
            label: `✈️ Esfiltrazione Clandestina prima della Sentenza: Fuga in Esilio a ${canExileRussia ? 'Mosca' : 'Pechino'}`,
            fn: () => {
              game.isImprisoned = false;
              game.prisonDaysLeft = 0;
              game.inExile = true;
              game.exileHost = canExileRussia ? "Mosca (Russia)" : "Pechino (Cina)";
              adjustPlayerReputation(-18, 'Condanna per tentato golpe');
              closeModal();
              addFeed(`✈️ <strong>Latitanza ed esilio A ${game.exileHost.toUpperCase()}:</strong> Mentre ${oldPartyName} viene messo fuori legge in Italia, <strong>${game.leader.name}</strong> sfugge alla cattura riparando all'estero!`, 'cr');
              showTab('tCareer', document.querySelectorAll('.nav-item')[0]);
              updateAllUI();
            }
          }] : [])
        ]
      );
    }

export function regimeAction(mode) {
      const p = getP();
      if (mode === 'welfare') {
        if (game.ap < 25 || game.funds < 60) { notifyGame("Servono € 60k e 25 ⚡!"); return; }
        if (!useTurnAction('regime_welfare', 'Decreto Sociale del Regime')) return;
        game.ap -= 25;
        applyFundsDelta(-60, { source: "Decreto sociale regime", feedFn: addFeed });
        applyPersistentPollDelta(game, p.id, 2.2);
        recalcPolls(true);
        game.revoltRisk = Math.max(0, game.revoltRisk - 14);
        addFeed(`🍞 <strong>Decreto popolare del regime:</strong> Sussidi straordinari e calmieri sui prezzi aumentano il consenso (+2.2%) e riducono il rischio rivolta al ${game.revoltRisk}%.`);
      } else if (mode === 'propaganda') {
        if (game.ap < 20) { notifyGame("Servono 20 ⚡!"); return; }
        if (!useTurnAction('regime_propaganda', 'Propaganda a Reti Unificate')) return;
        game.ap -= 20;
        applyPersistentPollDelta(game, p.id, 1.2);
        recalcPolls(true);
        game.revoltRisk = Math.max(0, game.revoltRisk - 10);
        addFeed(`📺 <strong>Propaganda a reti unificate:</strong> Le celebrazioni nazionali riducono il rischio insurrezione (-10%).`);
      } else if (mode === 'purge') {
        if (game.ap < 22) { notifyGame("Servono 22 ⚡!"); return; }
        if (!useTurnAction('regime_purge', 'Polizia Segreta & Coprifuoco')) return;
        game.ap -= 22;
        game.militaryLoyalty = Math.min(100, game.militaryLoyalty + 12);
        game.revoltRisk = Math.max(0, game.revoltRisk - 18);
        applyPersistentPollDelta(game, p.id, -1.0);
        recalcPolls(true);
        addFeed(`🕵️ <strong>Stato D'ASSEDIO E polizia segreta:</strong> Repressi i nuclei clandestini (-18% rischio rivolta, +12% fedeltà militare), ma cala la simpatia popolare.`);
      } else if (mode === 'restoreDemo') {
        if (game.ap < 30) { notifyGame("Servono 30 ⚡!"); return; }
        if (!useTurnAction('regime_restore', 'Ripristino Democrazia')) return;
        game.ap -= 30;
        game.isDictatorship = false;
        game.dictatorshipName = null;
        game.revoltRisk = 0;
        adjustPlayerReputation(3, 'Propaganda di regime');
        addFeed(`🕊️ <strong>Ritorno alla democrazia costituzionale:</strong> ${game.leader.name} scioglie il Consiglio Supremo e ripristina le libertà parlamentari!`);
      }
      updateAllUI();
    }

export function passBudget() {
      if (game.isImprisoned) return;
      if (game.ap < 30) { notifyGame("Servono 30 ⚡!"); return; }
      if (!useTurnAction('pass_budget', 'Approva Legge di Bilancio')) return;
      game.ap -= 30;
      // L'approvazione della Legge di Bilancio assorbe metà degli scostamenti una-tantum nella nuova manovra strutturale
      game.fiscalAdjustment = +((game.fiscalAdjustment || 0) * 0.5).toFixed(2);
      game.budget.deficit = computeStructuralDeficit(game.budget, game.defenseSpendGDP, game.fiscalAdjustment);

      if (game.budget.deficit > 3.5) {
        game.spread = Math.min(520, game.spread + 14);
        game.foreignRels.eu_com = Math.max(10, (game.foreignRels.eu_com || 70) - 8);
        addFeed(`📜 Legge di Bilancio approvata in deficit (${game.budget.deficit}%): spinta espansiva ma Bruxelles apre i rilievi sul Patto di Stabilità (+14 pt Spread).`);
      } else {
        game.spread = Math.max(68, game.spread - 12);
        game.foreignRels.eu_com = Math.min(100, (game.foreignRels.eu_com || 70) + 6);
        addFeed(`📜 Legge di Bilancio approvata con conti in ordine (Deficit ${game.budget.deficit}%): plauso di mercati e UE (-12 pt Spread).`);
      }
      openModal(`📜 Approvazione Legge di Bilancio (Deficit: ${game.budget.deficit}%)`,
        `<div style="font-size:13px; color:var(--text); line-height:1.55;">
          Il Parlamento ha approvato in via definitiva la <strong>Manovra Finanziaria annuale</strong>.<br><br>
          • <strong>Deficit Strutturale Programmato:</strong> <strong>${game.budget.deficit}%</strong> del PIL (Soglia Patto UE: 3.0%).<br>
          • <strong>Reazione dei Mercati:</strong> Spread BTP-Bund a <strong>${game.spread} pt</strong> (${game.budget.deficit > 3.5 ? '+14 pt per sforamento parametri' : '-12 pt per sostenibilità dei conti'}).<br>
          • <strong>Relazioni con Bruxelles:</strong> Fiducia Commissione UE a <strong>${game.foreignRels.eu_com || 70}/100</strong>.
        </div>`,
        [{ label: "Prendi Atto della Manovra", fn: () => { closeModal(); updateAllUI(); } }]
      );
      recalcPolls(true);
      updateAllUI();
    }

export function govVerifica() {
      if (game.isImprisoned) return;
      if (game.ap < 20) { notifyGame("Servono 20 ⚡!"); return; }
      if (!useTurnAction('gov_verifica', 'Verifica di Maggioranza')) return;
      game.ap -= 20;
      game.govStability = Math.min(100, game.govStability + 15);
      addFeed(`🤝 Vertice di maggioranza a Palazzo Chigi: rilanciato il patto di coalizione (+15% Stabilità).`);
      openModal("🤝 Vertice di Maggioranza — Esito Verifica a Palazzo Chigi",
        `<div style="font-size:13px; color:var(--text); line-height:1.55;">
          Si è concluso a tarda notte il vertice di maggioranza a Palazzo Chigi.<br><br>
          • <strong>Patto di Coalizione Rilanciato:</strong> Superati i nodi programmatici, la <strong>Stabilità dell'Esecutivo risale al ${game.govStability}%</strong> (+15%).<br>
          • <strong>Clima tra gli Alleati:</strong> Accordo raggiunto su nomine e calendario dei decreti.
        </div>`,
        [{ label: "Chiudi Vertice", fn: () => { closeModal(); updateAllUI(); } }]
      );
      updateAllUI();
    }

export function openCrisis() {
      if (game.isImprisoned || game.isRetired) return;
      if (game.president.isPlayer && game.stateForm !== 'presidenziale') {
        notifyGame("❌ Prerogativa costituzionale:\nIl Capo dello Stato non apre crisi politiche di parte! Usa le prerogative del Quirinale nella scheda Emiciclo & Quirinale.");
        return;
      }
      const p = getP();
      const isPlayerPM = normPolName(game.currentPM) === normPolName(game.leader.name);

      if (!isPlayerPM && game.partyRole === 'member') {
        notifyGame(`❌ Prerogativa del segretario nazionale:\nCome Capocorrente non puoi ritirare unilateralmente la delegazione di ${p.short} dal Governo! Questa decisione appartiene al Segretario Nazionale (${p.leader}) o al Premier.`);
        return;
      }

      // PUNTO 21 (1.7): Nella Repubblica Presidenziale non esistono crisi parlamentari di governo (separazione dei poteri)!
      if (game.stateForm === 'presidenziale') {
        if (game.president.isPlayer || isPlayerPM) {
          openManualGovernmentFormationModal(game.parties.filter(x => x.inGov && x.seats > 0), game.currentPM, game.currentGovCoalId, { isReshuffle: true });
        } else {
          notifyGame("🦅 Separazione dei poteri (Repubblica Presidenziale):\nNel Presidenzialismo solo il Capo dello Stato eletto dal popolo può nominare o rimpastare i Ministri del governo!");
        }
        return;
      }

      // PUNTO 21 (1.7): Nel Premierato Elettivo vige la clausola "Simul Stabunt, Simul Cadent" (niente ribaltoni né governi tecnici!)
      if (game.stateForm === 'premierato') {
        if (!isPlayerPM) {
          // Un alleato minore si sfila: dimissioni ministri e verifica soglia 201 (Simul Stabunt, Simul Cadent)
          const exitRes = handlePartyExitFromGovernment(p, {
            reason: `Ritiro della fiducia di ${p.short} nel premierato`,
            stabilityHit: 15,
            silentFeed: true
          });
          const remSeats = exitRes.remainingSeats;
          if (remSeats < 201) {
            startElectoralCampaign(`Rottura della coalizione eletta (${p.short} ritira la fiducia) — Simul Stabunt, Simul Cadent!`);
          } else {
            game.govStability = Math.max(25, game.govStability);
            addFeed(`🚪 <strong>${p.short} Esce dalla maggioranza:</strong> I ministri di ${p.short} si dimettono; il Premier eletto ${game.currentPM} conserva comunque ${remSeats} seggi e prosegue la legislatura!`, 'cr');
          }
          updateAllUI();
          return;
        }
        game.govStability = 10;
        addFeed(`💣 <strong>Crisi nel premierato elettivo:</strong> Per la norma costituzionale <em>Simul Stabunt, Simul Cadent</em> non sono ammessi ribaltoni o governi tecnici!`, 'cr');
        openModal("👑 Crisi nel Premierato Elettivo — Norma Antiribaltone (Simul Stabunt, Simul Cadent)",
          `<p>Nella forma di stato del <strong>Premierato Elettivo</strong>, la Costituzione vieta ribaltoni parlamentari o governi tecnici: puoi procedere a un <strong>rimpasto immediato nella stessa coalizione eletta</strong> oppure si procede allo <strong>scioglimento automatico delle Camere</strong> per tornare subito al voto dei cittadini!</p>`,
          [
            {
              label: `🏛️ Rimpasto Esecutivo nella Coalizione Eletta (${getCoalName(p.coalId)})`,
              fn: () => { closeModal(); openManualGovernmentFormationModal(game.parties.filter(x => x.coalId === p.coalId && x.seats > 0), game.currentPM, p.coalId, { isReshuffle: true }); }
            },
            {
              label: "🗳️ Simul Stabunt, Simul Cadent: Dimissioni del Premier Eletto e Scioglimento Automatico delle Camere (45g)",
              fn: () => { closeModal(); startElectoralCampaign("Dimissioni del Premier eletto (clausola Simul Stabunt, Simul Cadent)"); }
            }
          ]
        );
        updateAllUI();
        return;
      }

      // PUNTO 11 (1.9) + Direttiva C.2 (1.9.8): Se il giocatore è Segretario di un PARTITO CON MINISTRI AL GOVERNO (o inGov) e NON è Premier, ritira i propri Ministri e la fiducia!
      const partyCabinetMins = (p && p.id !== 'ind') ? getPartyCabinetMinisters(p.id) : [];
      const effectivePartyInGov = Boolean(p && p.id !== 'ind' && (p.inGov || partyCabinetMins.length > 0));
      if (!isPlayerPM && effectivePartyInGov) {
        const wasTech = !!game.isTechnicalGov;
        const outgoingPM = game.currentPM;
        p.inGov = false;
        const remGovParties = game.parties.filter(x => x.inGov && x.seats > 0);
        const remSeats = remGovParties.reduce((s, x) => s + x.seats, 0);
        const leadGov = [...remGovParties].sort((a, b) => b.seats - a.seats)[0];
        if (leadGov && !wasTech) {
          setBetrayal(p.id, leadGov.id, 365, `Ritiro della delegazione di ${p.short} dal Governo ${outgoingPM}`);
        }
        // Sostituisci o dimetti tutti i ministri del partito uscito (controllando il partito effettivo post-scissione, con fallback tecnico garantito)
        syncCabinetWithSupportingParties({
          reason: `Ritiro della delegazione di ${p.short} dal Governo ${outgoingPM}`,
          fallbackGenerator: () => generateNewPolitician('tech', { pushToRoster: true, minAge: 48, maxAge: 68 })
        });

        if (remSeats >= 201) {
          game.govStability = Math.max(22, game.govStability - 18);
          game.leader._stableGovDays = 0;
          game.leader._govHadCrisisInLeg = true;
          adjustPlayerReputation(-6, `Ritiro di ${p.short} dal Governo`);
          addFeed(`🚪 <strong>STRAPPO DI ${p.short.toUpperCase()}:</strong> ${game.leader.name} ritira i Ministri dal Governo ${outgoingPM}, che però conserva la maggioranza in Aula (${remSeats}/400 seggi) e va avanti! ${p.short} passa all'Opposizione.`, 'cr');
          openModal(`🚪 ${p.name} Esce dal Governo — L'governo ${outgoingPM} Regge (${remSeats} Seggi)`,
            `<div style="font-size:13px; line-height:1.55; color:var(--text);">
              Hai ritirato la delegazione ministeriale di <strong>${p.name}</strong> dal Consiglio dei Ministri!<br><br>
              Tuttavia i tuoi <strong>${p.seats} deputati</strong> non erano numericamente determinanti: gli altri partiti di maggioranza dispongono ancora di <strong>${remSeats} seggi su 400</strong> (quorum: 201).<br>
              • Il Premier <strong>${outgoingPM}</strong> sostituisce i tuoi Ministri e ottiene la fiducia (-18% Stabilità, ora al ${game.govStability}%).<br>
              • <strong>${p.short}</strong> siede da oggi sui banchi dell'<strong>Opposizione</strong>!
            </div>`,
            [{ label: "⚔️ Passa ai Banchi dell'Opposizione", fn: () => { closeModal(); updateAllUI(); } }]
          );
          updateAllUI();
          return;
        }

        // I seggi dell'alleato erano DETERMINANTI (< 201 rimasti): il Governo CADE!
        game.govStability = 0;
        game.leader._stableGovDays = 0;
        game.leader._govHadCrisisInLeg = true;
        adjustPlayerReputation(game.govStability <= 0 && (p.seats || 0) > 0 ? -9 : -8, `Crisi di governo aperta da ${p.short}`);
        recordOutgoingPremierForCabinetBan(outgoingPM, `Caduta del Governo per ritiro delegazione di ${p.short}`);
        recordInstitutionalMemory({
          polId: wasTech ? (game.technocratPM || null) : null,
          name: cleanPolDisplayName(outgoingPM),
          partyId: wasTech ? 'tech' : null,
          kind: wasTech ? 'tech_pm_term_ended' : 'gov_collapse_pm',
          cooldownDays: wasTech ? 1460 : 365,
          reason: `Caduta del Governo per ritiro delegazione di ${p.short}`
        });
        recordInstitutionalMemory({
          partyId: p.id,
          name: p.short,
          kind: 'coalition_breaker',
          cooldownDays: 180,
          reason: `${p.short} ha ritirato i ministri aprendo la crisi di governo`
        });
        addFeed(`💥 <strong>Crisi di governo determinante!</strong> ${game.leader.name} (${p.short}) ritira i Ministri e fa mancare i numeri in Aula (maggioranza scesa a ${remSeats}/400 seggi): cade il Governo <strong>${outgoingPM}</strong>!`, 'cr');
        openQuirinaleCrisisConsultationsModal(outgoingPM, wasTech, { coalitionBroken: true, brokenByPartyId: p.id });
        updateAllUI();
        return;
      }

      const prevStabBeforeCrisis = game.govStability;
      game.govStability = 10;
      game.leader._stableGovDays = 0;
      game.leader._govHadCrisisInLeg = true;
      adjustPlayerReputation(prevStabBeforeCrisis >= 60 ? -10 : -8, 'Crisi di governo aperta volontariamente');
      const wasTech = !!game.isTechnicalGov;
      const outgoingPM = game.currentPM;
      recordOutgoingPremierForCabinetBan(outgoingPM, isPlayerPM ? 'Crisi di governo aperta volontariamente dal Premier' : 'Crisi di governo');
      if (isPlayerPM) {
        recordInstitutionalMemory({
          polId: 'player_leader_pol',
          name: game.leader.name,
          partyId: game.playerPartyId || 'ind',
          kind: 'pm_resignation',
          cooldownDays: (wasTech || game.partyRole === 'independent' || game.playerPartyId === 'ind') ? 1460 : 730,
          reason: 'Crisi di governo aperta volontariamente dal Premier'
        });
      }
      addFeed(`💣 <strong>Crisi di governo ufficiale:</strong> Il Premier ${game.leader.name} sale al Quirinale e apre formalmente la crisi a Palazzo Chigi! Il Presidente ${game.president.name} avvia le consultazioni.`);
      openQuirinaleCrisisConsultationsModal(outgoingPM, wasTech, { pmResignedVoluntarily: isPlayerPM });
      updateAllUI();
    }

export function oppHearing() {
      if (game.isImprisoned) return;
      if (game.president.isPlayer && game.stateForm !== 'presidenziale') {
        notifyGame("❌ Prerogativa costituzionale:\nIl Capo dello Stato non partecipa al Question Time d'opposizione contro il Governo!");
        return;
      }
      const p = getP();
      if (p.seats === 0) {
        notifyGame("❌ Nessun seggio in parlamento:\nNon hai deputati a Montecitorio (0 seggi)!\nIl Question Time e le interrogazioni a risposta immediata sono riservate ai parlamentari eletti.\nUsa i comizi territoriali e i social media per fare opposizione civica.");
        return;
      }
      if (game.ap < 15) { notifyGame("Servono 15 ⚡!"); return; }
      if (!useTurnAction('opp_hearing', 'Question Time a Montecitorio')) return;
      game.ap -= 15;
      game.govStability = Math.max(5, game.govStability - 7);
      adjustPlayerReputation(1, 'Intervento in opposizione');
      recalcPolls(true);
      addFeed(`🔍 Question Time di ${game.leader.name} in Aula: il governo va in difficoltà (-7% Stabilità Governo).`);
      openModal("🔍 Question Time a Montecitorio — Esito Interrogazione a Risposta Immediata",
        `<div style="font-size:13px; color:var(--text); line-height:1.55;">
          Hai incalzato i Ministri a Montecitorio durante il Question Time a reti unificate.<br><br>
          • <strong>Effetto sull'Esecutivo:</strong> I Ministri sono andati in difficoltà sulle risposte, la <strong>Stabilità del Governo cala al ${game.govStability}%</strong> (-7%).<br>
          • <strong>Reputazione:</strong> Opposizione puntuale riconosciuta (+1 Reputazione, attuale: <strong>${getPoliticianReputation(game.leader)}/100</strong>).
        </div>`,
        [{ label: "Chiudi Aula", fn: () => { closeModal(); updateAllUI(); } }]
      );
      updateAllUI();
    }

export function oppFilibuster() {
      if (game.isImprisoned) return;
      if (game.president.isPlayer && game.stateForm !== 'presidenziale') {
        notifyGame("❌ Prerogativa costituzionale:\nIl Capo dello Stato non può condurre ostruzionismo parlamentare contro i decreti del Governo!");
        return;
      }
      const p = getP();
      if (p.seats === 0) {
        notifyGame("❌ Nessun seggio in parlamento:\nNon hai deputati nelle Commissioni parlamentari (0 seggi)!\nL'ostruzionismo tecnico richiede di depositare sub-emendamenti d'Aula da parte di eletti.");
        return;
      }
      if (game.ap < 20) { notifyGame("Servono 20 ⚡!"); return; }
      if (!useTurnAction('opp_filibuster', 'Ostruzionismo in Commissione Bilancio')) return;
      game.ap -= 20;
      game.govStability = Math.max(5, game.govStability - 11);
      addFeed(`🧱 Ostruzionismo parlamentare in Commissione: lavori rallentati e fibrillazione nella maggioranza (-11% Stabilità).`);
      openModal("🧱 Ostruzionismo Parlamentare — Esito dei Lavori in Commissione",
        `<div style="font-size:13px; color:var(--text); line-height:1.55;">
          I tuoi parlamentari hanno depositato centinaia di sub-emendamenti bloccando i lavori delle Commissioni legislative.<br><br>
          • <strong>Effetto sui Lavori:</strong> Calendarizzazione paralizzata, vertici notturni della maggioranza e <strong>Stabilità del Governo scesa al ${game.govStability}%</strong> (-11%).
        </div>`,
        [{ label: "Chiudi Commissione", fn: () => { closeModal(); updateAllUI(); } }]
      );
      updateAllUI();
    }

    /* PUNTI 1, 2, 5, 14, 15 & 21: MOZIONE DI SFIDUCIA CON REGOLE COSTITUZIONALI REALI E ADATTAMENTO ALLA FORMA DI STATO */
export function tableSfiducia() {
      if (game.isImprisoned) return;
      const p = getP();

      // PUNTO 9 (1.8): Il Presidente della Repubblica è garante neutrale super partes e non può sfiduciare il Governo!
      if (game.president.isPlayer && game.stateForm !== 'presidenziale') {
        notifyGame("❌ Prerogativa costituzionale:\nIn qualità di Capo dello Stato rappresenti l'unità nazionale e sei super partes!\nNon puoi presentare mozioni di sfiducia parlamentari contro il Governo.");
        return;
      }

      // PUNTO 21 (1.7): Nella Repubblica Presidenziale vige la separazione dei poteri: il Parlamento NON può sfiduciare il Presidente eletto dal popolo!
      if (game.stateForm === 'presidenziale') {
        notifyGame("🦅 Separazione costituzionale dei poteri (Repubblica Presidenziale):");
        return;
      }

      if (p.seats === 0) {
        notifyGame("❌ Prerogativa costituzionale:\nNon hai deputati a Montecitorio (0 seggi)!\n, la mozione di sfiducia deve essere sottoscritta da almeno un decimo dei componenti della Camera (almeno 40 deputati). Non può essere presentata da forze extra-parlamentari.");
        return;
      }

      const myCoalParties = (p.id !== 'ind')
        ? game.parties.filter(x => !x.inGov && x.seats > 0 && !isClosedRegionalParty(x) && (x.id === p.id || (p.coalId !== 'none' && x.coalId === p.coalId) || (!computeCompat(p, x).vetoed && computeCompat(p, x).score >= 58)))
        : game.parties.filter(x => !x.inGov && x.seats > 0 && !isClosedRegionalParty(x));
      const altSeats = myCoalParties.reduce((s,x)=>s+x.seats, 0);
      const altLead = [...myCoalParties].sort((a,b)=>b.seats-a.seats)[0] || p;

      // Art. 94 comma 5 Costituzione: la mozione di sfiducia deve essere firmata da almeno 1/10 dei componenti della Camera (40 deputati su 400, ridotti a 25 nell'Assemblearismo)
      const reqSignatories = game.stateForm === 'assembleare' ? 25 : 40;
      const signatories = Math.max(p.seats, altSeats);
      if (signatories < reqSignatories) {
        notifyGame(`❌ Quorum di firme insufficiente:\nL'ordinamento vigente richiede che la mozione di sfiducia sia firmata da almeno ${reqSignatories} deputati su 400!\nIl tuo gruppo e gli alleati compatibili d'opposizione raccolgono solo ${signatories}/${reqSignatories} firme. Costruisci prima intese parlamentari con altri gruppi d'opposizione!`);
        return;
      }

      // PUNTO 21 (1.7): Nel Cancellierato vige la SFIDUCIA COSTRUTTIVA (Art. 67 Grundgesetz): ammissibile solo se l'opposizione ha >= 201 seggi per eleggere contestualmente il nuovo Cancelliere!
      if (game.stateForm === 'cancellierato' && altSeats < 201) {
        notifyGame(`⚖️ Sfiducia costruttiva inammissibile (Ordinamento del Cancellierato):`);
        return;
      }

      if (game.ap < 30) { notifyGame("Servono 30 ⚡!"); return; }
      if (!useTurnAction('table_sfiducia', 'Mozione di Sfiducia al Governo')) return;
      game.ap -= 30;
      const oppSeats = game.parties.filter(x => !x.inGov).reduce((s,x)=>s+x.seats, 0);
      const passChance = (game.govStability < 38 ? 0.55 : (game.govStability < 52 ? 0.25 : 0.08)) + (oppSeats >= 195 ? 0.25 : 0);

      if (Math.random() < passChance) {
        game.govStability = 0;
        const fallenPM = game.currentPM;
        adjustPlayerReputation(2, 'Mozione di sfiducia');
        addFeed(`⚖️ <strong>Mozione di sfiducia approvata a Montecitorio!</strong> Il Governo <strong>${fallenPM}</strong> va sotto in Aula e rassegna le dimissioni nelle mani del Capo dello Stato ${game.president.name}!`, 'cr');
        setTicker(`Cade il governo ${fallenPM.toUpperCase()}: Approvata la mozione di sfiducia di ${game.leader.name}!`);

        // PUNTO 21: Nel Premierato Elettivo, se cade il Premier eletto scatta Simul Stabunt Simul Cadent (scioglimento automatico delle Camere)!
        if (game.stateForm === 'premierato') {
          openModal(`👑 Cade il Governo ${fallenPM} — Simul Stabunt, Simul Cadent!`,
            `<div style="font-size:13px; color:var(--text);">
              La mozione di sfiducia contro il Premier eletto <strong>${fallenPM}</strong> è stata approvata dall'Aula!<br><br>
              In base alla norma costituzionale del <strong>Premierato Elettivo (<em>Simul Stabunt, Simul Cadent</em>)</strong>, non sono consentiti ribaltoni né governi tecnici: la caduta dell'Esecutivo comporta lo <strong>scioglimento immediato e automatico delle Camere</strong>!
            </div>`,
            [
              {
                label: "🗳️ Scioglimento Automatico delle Camere e Ritorno alle Urne (45 giorni)",
                fn: () => { closeModal(); startElectoralCampaign(`Caduta del Governo ${fallenPM} nel Premierato Elettivo (Simul Stabunt, Simul Cadent)!`); }
              }
            ]
          );
          updateAllUI();
          return;
        }

        if (game.stateForm === 'cancellierato' && altSeats >= 201) {
          const newChanc = (altLead.id === p.id && game.partyRole === 'secretary') ? game.leader.name : altLead.leader;
          openModal(`⚖️ Sfiducia Costruttiva Approvata (${altSeats} Seggi) — Eletto Cancelliere ${newChanc}!`,
            `<div style="font-size:13px; color:var(--text); line-height:1.55;">
              In base alla regola della <strong>Sfiducia Costruttiva</strong> del Cancellierato, sfiduciando <strong>${fallenPM}</strong> il Parlamento ha contestualmente eletto nuovo Cancelliere <strong>${newChanc}</strong> con <strong>${altSeats} voti</strong>!<br><br>
              Nessuna crisi al buio e nessun governo tecnico: il nuovo Esecutivo entra subito nel pieno delle funzioni.
            </div>`,
            [{
              label: normPolName(newChanc) === normPolName(game.leader.name)
                ? `🏛️ Componi il Nuovo Gabinetto del Cancelliere ${newChanc} →`
                : `🏛️ Insedia il Governo del Cancelliere ${newChanc} →`,
              fn: () => {
                closeModal();
                openManualGovernmentFormationModal(myCoalParties, newChanc, p.coalId || 'none');
                updateAllUI();
              }
            }]
          );
          updateAllUI();
          return;
        }

        const wasTechOnSfiducia = !!game.isTechnicalGov;
        recordOutgoingPremierForCabinetBan(fallenPM, `Mozione di sfiducia approvata in Aula contro il Governo ${fallenPM}`);
        recordInstitutionalMemory({
          polId: wasTechOnSfiducia ? (game.technocratPM || null) : null,
          name: cleanPolDisplayName(fallenPM),
          partyId: wasTechOnSfiducia ? 'tech' : null,
          kind: wasTechOnSfiducia ? 'tech_pm_term_ended' : 'gov_collapse_pm',
          cooldownDays: wasTechOnSfiducia ? 1460 : 365,
          reason: `Mozione di sfiducia approvata in Aula contro il Governo ${fallenPM}`
        });
        openQuirinaleCrisisConsultationsModal(fallenPM, wasTechOnSfiducia, { noConfidencePassed: true });
      } else {
        game.govStability = Math.max(10, game.govStability - 10);
        addFeed(`⚖️ Mozione di Sfiducia respinta dalla maggioranza, ma il Governo esce indebolito dal voto (-10% Stabilità).`);
        // PUNTO 4 (1.8): Modal di riscontro per la mozione di sfiducia respinta
        openModal(`⚖️ Mozione di Sfiducia Respinta a Montecitorio`,
          `<div style="font-size:13px; color:var(--text); line-height:1.55;">
            L'Aula della Camera dei Deputati ha votato sulla <strong>Mozione di Sfiducia al Governo ${game.currentPM}</strong>.<br><br>
            La maggioranza parlamentare ha fatto quadrato attorno al Presidente del Consiglio. La mozione è stata <strong>respinta</strong>.<br>
            Tuttavia, lo scontro in Aula ha accentuato le divisioni nella coalizione e la <strong>Stabilità del Governo scende al ${game.govStability}%</strong> (-10%).
          </div>`,
          [{ label: "Prendi Atto dell'Esito", fn: () => { closeModal(); updateAllUI(); } }]
        );
      }
      updateAllUI();
    }

    // =========================================================================
    // TAB 8: POLITICA ESTERA, UNIONE EUROPEA & PATTO ATLANTICO NATO (SOLO AL GOVERNO!)
    // =========================================================================

export function changeForeignRel(powerId, delta) {
      const fp = FOREIGN_POWERS.find(x => x.id === powerId);
      if (!fp) return;
      const oldVal = game.foreignRels[powerId] ?? 50;
      game.foreignRels[powerId] = Math.max(0, Math.min(100, Math.round(oldVal + delta)));

      if (delta > 0) {
        Object.entries(fp.rivals || {}).forEach(([rId, mult]) => {
          const curR = game.foreignRels[rId] ?? 50;
          const change = Math.round(delta * mult);
          game.foreignRels[rId] = Math.max(0, Math.min(100, curR + change));
        });
        Object.entries(fp.allies || {}).forEach(([aId, mult]) => {
          if (game.foreignRels[aId] !== undefined) {
            const curA = game.foreignRels[aId];
            game.foreignRels[aId] = Math.max(0, Math.min(100, Math.round(curA + delta * mult * 0.45)));
          }
        });
      } else if (delta < 0) {
        Object.entries(fp.rivals || {}).forEach(([rId, mult]) => {
          const curR = game.foreignRels[rId] ?? 50;
          const bonus = Math.round(Math.abs(delta * mult) * 0.5);
          game.foreignRels[rId] = Math.max(0, Math.min(100, curR + bonus));
        });
      }
    }

export function foreignAction(powerId, mode) {
      const p = getP();
      if ((!p.inGov && !game.isDictatorship) || game.isImprisoned) {
        notifyGame("Solo chi è al Governo può gestire i rapporti diplomatici ufficiali della Repubblica Italiana!");
        return;
      }
      const fp = FOREIGN_POWERS.find(x => x.id === powerId);
      if (!fp) return;

      if (mode === 'summit') {
        if (game.ap < 18) { notifyGame("Servono 18 ⚡!"); return; }
        if (!useTurnAction(`for_summit_${powerId}`, `Vertice con ${fp.country}`)) return;
        game.ap -= 18;
        changeForeignRel(powerId, +14);
        const rivalNames = Object.keys(fp.rivals || {}).map(rId => FOREIGN_POWERS.find(x => x.id === rId)?.leader || rId).join(' e ');
        if (powerId === 'russia') game.spread = Math.min(450, game.spread + 10);
        if (powerId === 'eu_com' || powerId === 'usa') game.spread = Math.max(60, game.spread - 8);
        addFeed(`✈️ <strong>Vertice diplomatico con ${fp.flag} ${fp.leader.toUpperCase()}:</strong> Il Governo rafforza l'asse con ${fp.country} (+14). Reazione irritata di <strong>${rivalNames || 'cancellerie rivali'}</strong>, le cui relazioni con Roma calano!`);
      } else if (mode === 'trade') {
        if (game.ap < 15) { notifyGame("Servono 15 ⚡!"); return; }
        if (!useTurnAction(`for_trade_${powerId}`, `Accordo con ${fp.country}`)) return;
        game.ap -= 15;
        changeForeignRel(powerId, +9);
        game.gdp = Math.min(3.5, +(game.gdp + 0.08).toFixed(2));
        addFeed(`🚢 <strong>Partnership commerciale ed energetica con ${fp.flag} ${fp.country}:</strong> Cresce il PIL (+0.08%), ma si raffreddano i rapporti coi blocchi geopolitici rivali.`);
      } else if (mode === 'sanction') {
        if (game.ap < 14) { notifyGame("Servono 14 ⚡!"); return; }
        if (!useTurnAction(`for_sanction_${powerId}`, `Sanzioni a ${fp.country}`)) return;
        game.ap -= 14;
        changeForeignRel(powerId, -16);
        addFeed(`⚡ <strong>Sanzioni contro ${fp.flag} ${fp.country.toUpperCase()}:</strong> Roma inasprisce la linea diplomatica (-16 relazione con ${fp.leader}; migliorano i rapporti coi suoi avversari).`);
      }
      recalcPolls(true);
      updateAllUI();
    }

export function euAction(mode) {
      const p = getP();
      if ((!p.inGov && !game.isDictatorship) || game.isImprisoned) {
        notifyGame("Solo il Governo in carica può negoziare il PNRR o porre il veto al Consiglio Europeo!");
        return;
      }
      if (mode === 'pnrr') {
        if (game.ap < 20) { notifyGame("Servono 20 ⚡!"); return; }
        if (!useTurnAction('eu_pnrr', 'Sblocca Rata PNRR')) return;
        game.ap -= 20;
        changeForeignRel('eu_com', +10);
        shiftPoliticianCompass(ensurePlayerInPoliticians(), 0.03, -0.08, 'Intesa PNRR con Bruxelles', { maxStep: 0.12, anchorPlasticity: 0.32 });
        game.spread = Math.max(60, game.spread - 14);
        game.gdp = Math.min(3.5, +(game.gdp + 0.12).toFixed(2));
        addFeed(`💶 <strong>Intesa con Bruxelles:</strong> Sbloccata la nuova rata del PNRR (+0.12% PIL, -14 pt Spread).`);
      } else if (mode === 'veto') {
        if (game.ap < 18) { notifyGame("Servono 18 ⚡!"); return; }
        if (!useTurnAction('eu_veto', 'Veto Italiano a Bruxelles')) return;
        game.ap -= 18;
        changeForeignRel('eu_com', -14);
        shiftPoliticianCompass(ensurePlayerInPoliticians(), -0.02, 0.10, 'Veto al Consiglio Europeo', { maxStep: 0.12, anchorPlasticity: 0.32 });
        game.spread += 12;
        shiftBloc(game.playerPartyId, 'identitari', 6);
        shiftBloc(game.playerPartyId, 'nazionalisti', 6);
        recalcPolls(true);
        addFeed(`✋ <strong>Veto italiano al consiglio europeo:</strong> ${game.leader.name} blocca le direttive di Bruxelles! Esulta l'elettorato sovranista, ma sale lo Spread (+12 pt).`);
      }
      updateAllUI();
    }

export function natoAction(mode) {
      const p = getP();
      if ((!p.inGov && !game.isDictatorship) || game.isImprisoned) {
        notifyGame("Solo il Governo in carica può modificare il bilancio della Difesa NATO!");
        return;
      }
      if (mode === 'boost2pct') {
        if (game.ap < 20) { notifyGame("Servono 20 ⚡!"); return; }
        if (!useTurnAction('nato_boost', 'Spesa Difesa NATO')) return;
        game.ap -= 20;
        game.defenseSpendGDP = +(Math.min(3.0, game.defenseSpendGDP + 0.35)).toFixed(2);
        changeForeignRel('usa', +12);
        shiftPoliticianCompass(ensurePlayerInPoliticians(), 0.03, 0.06, 'Aumento spese difesa NATO', { maxStep: 0.12, anchorPlasticity: 0.32 });
        changeForeignRel('ukraine', +10);
        addFeed(`🪖 <strong>VERTICE NATO:</strong> L'Italia porta la spesa per la Difesa al <strong>${game.defenseSpendGDP}% del PIL</strong>. Plauso di Washington e Zelensky, dura nota di Mosca!`);
      } else if (mode === 'cutSpend') {
        if (game.ap < 18) { notifyGame("Servono 18 ⚡!"); return; }
        if (!useTurnAction('nato_cut', 'Taglio Spese Militari NATO')) return;
        game.ap -= 18;
        game.defenseSpendGDP = +(Math.max(0.9, game.defenseSpendGDP - 0.30)).toFixed(2);
        changeForeignRel('usa', -14);
        shiftPoliticianCompass(ensurePlayerInPoliticians(), -0.04, -0.08, 'Taglio spese militari', { maxStep: 0.12, anchorPlasticity: 0.32 });
        changeForeignRel('ukraine', -15);
        changeForeignRel('russia', +12);
        addFeed(`🕊️ <strong>Stop invio armi & taglio spese militari (${game.defenseSpendGDP}% PIL):</strong> Gelo con Casa Bianca e Zelensky, mentre Putin apre al dialogo energetico con Roma.`);
      }
      recalcPolls(true);
      updateAllUI();
    }

export function launchExitReferendum(type) {
      const p = getP();
      if (game.isRetired) { notifyGame("❌ ModalitÀ spettatore:\nSei ritirato dalla vita politica attiva!"); return; }
      if (game.president.isPlayer && game.stateForm !== 'presidenziale') {
        notifyGame("❌ Prerogativa costituzionale:\nIl Capo dello Stato non può promuovere unilateralmente la denuncia dei Trattati Internazionali!");
        return;
      }
      if ((!p.inGov && !game.isDictatorship) || game.isImprisoned) {
        notifyGame("Solo il Governo in carica può attivare la procedura di denuncia dei Trattati UE/NATO!");
        return;
      }
      if (type === 'eu' || type === 'nato') {
        if (game.activeReferendum) {
          notifyGame(`⏳ C'è già una Campagna Referendaria in corso (${game.activeReferendum.title})! Attendi la chiusura delle urne tra ${game.activeReferendum.daysLeft} giorni.`);
          return;
        }
        const cdKey = 'treaty_' + type;
        const cdLeft = Math.max(0, (game.referendumCooldowns[cdKey] || 0) - game.turn);
        if (cdLeft > 0) {
          notifyGame(`⛔ Su questo Trattato Internazionale si è già tenuto un referendum di recente! Attendi ${cdLeft} giorni.`);
          return;
        }
      }
      const reqAP = game.stateForm === 'assembleare' ? 20 : 35;
      const campDays = game.stateForm === 'assembleare' ? 15 : 30;
      if (game.ap < reqAP) { notifyGame(`Servono ${reqAP} ⚡ per indire un Referendum sui Trattati Internazionali!`); return; }
      if (!useTurnAction('treaty_ref_' + type, 'Referendum Trattati Internazionali')) return;
      game.ap -= reqAP;

      if (type === 'eu') {
        let leaveSupport = 32 + (100 - (game.foreignRels.eu_com || 70)) * 0.28 + (game.spread > 180 ? 8 : 0);
        if ((p.stances.eu ?? 2) >= 3 || (p.stances.eu ?? 2) === 0) leaveSupport += p.poll * 0.48;
        const initYes = Math.max(24, Math.min(76, +(leaveSupport).toFixed(1)));
        game.activeReferendum = {
          kind: 'treaty',
          treatyType: 'eu',
          cooldownKey: 'treaty_eu',
          title: 'Referendum: Uscire dall’Unione Europea?',
          shortQuestion: 'Uscire dall’Unione Europea?',
          yesOutcome: 'l’Italia lascia UE ed euro',
          noOutcome: 'l’Italia resta nell’UE',
          targetLabel: "Uscita da UE ed Eurozona",
          yesExplanation: "SÌ = l’Italia lascia UE ed euro",
          noExplanation: "NO = l’Italia resta nell’UE",
          yesAlignment: 'destra',
          yesAlignmentLabel: 'Fronte sovranista',
          noAlignment: 'centro',
          noAlignmentLabel: 'Fronte europeista',
          sponsoredByGov: true,
          sponsorPartyId: p.id,
          launchedByPlayer: true,
          playerSide: 'yes',
          citizenVote: null,
          totalDays: campDays,
          daysLeft: campDays,
          yesPct: initYes,
          ralliesUsed: 0,
          maxRallies: game.stateForm === 'assembleare' ? 4 : 3
        };
        const rr = document.getElementById('refRibbon');
        if (rr) rr.style.display = 'block';
        addFeed(`🇮🇹 <strong>Referendum sull’UE:</strong> Uscire dall’Unione Europea? SÌ = l’Italia lascia UE ed euro; NO = resta nell’UE. Urne tra ${campDays} giorni (SÌ stimato ${Math.round(initYes)}%).`, 'cr');
        setTicker(`Referendum: Uscire dall’Unione Europea? Urne tra ${campDays} giorni · SÌ ${Math.round(initYes)}%.`);
        openModal("🇮🇹 Referendum: uscire dall’Unione Europea?",
          `<div style="font-size:13px; line-height:1.55; color:var(--text);">
            <strong>SÌ</strong> = l’Italia lascia UE ed euro · <strong>NO</strong> = l’Italia resta nell’UE.<br><br>
            Urne tra <strong>${campDays} giorni</strong> · SÌ stimato: <strong style="color:#34d399;">${Math.round(initYes)}%</strong>.<br>
            Puoi fare campagna dalla scheda <em>Temi Caldi & Referendum</em>.
          </div>`,
          [{ label: "Avvia campagna", fn: () => { closeModal(); updateAllUI(); } }]
        );
      } else if (type === 'nato') {
        let leaveSupport = 35 + (100 - (game.foreignRels.usa || 70)) * 0.30 + ((game.foreignRels.russia || 18) * 0.22);
        if ((p.stances.foreign ?? 2) === 0 || (p.stances.foreign ?? 2) === 4) leaveSupport += p.poll * 0.48;
        const initYes = Math.max(24, Math.min(76, +(leaveSupport).toFixed(1)));
        game.activeReferendum = {
          kind: 'treaty',
          treatyType: 'nato',
          cooldownKey: 'treaty_nato',
          title: 'Referendum: Uscire dalla NATO?',
          shortQuestion: 'Uscire dalla NATO?',
          yesOutcome: 'l’Italia lascia la NATO e diventa neutrale',
          noOutcome: 'l’Italia resta nella NATO',
          targetLabel: "Uscita dalla NATO e neutralità",
          yesExplanation: "SÌ = l’Italia lascia la NATO e diventa neutrale",
          noExplanation: "NO = l’Italia resta nella NATO",
          yesAlignment: 'sinistra',
          yesAlignmentLabel: 'Fronte neutralista / sovranista',
          noAlignment: 'centro',
          noAlignmentLabel: 'Fronte atlantista',
          sponsoredByGov: true,
          sponsorPartyId: p.id,
          launchedByPlayer: true,
          playerSide: 'yes',
          citizenVote: null,
          totalDays: campDays,
          daysLeft: campDays,
          yesPct: initYes,
          ralliesUsed: 0,
          maxRallies: game.stateForm === 'assembleare' ? 4 : 3
        };
        const rr = document.getElementById('refRibbon');
        if (rr) rr.style.display = 'block';
        addFeed(`🕊️ <strong>Referendum sulla NATO:</strong> Uscire dalla NATO? SÌ = neutralità militare; NO = resta nella NATO. Urne tra ${campDays} giorni (SÌ stimato ${Math.round(initYes)}%).`, 'cr');
        setTicker(`Referendum: Uscire dalla NATO? Urne tra ${campDays} giorni · SÌ ${Math.round(initYes)}%.`);
        openModal("🕊️ Indetto Referendum Popolare sull'Alleanza Atlantica (NATO)",
          `<div style="font-size:13px; line-height:1.55; color:var(--text);">
            Il Consiglio dei Ministri ha indetto il Referendum popolare sulla permanenza dell'Italia nella NATO!<br><br>
            • <strong>Durata Campagna:</strong> <strong>${campDays} giorni</strong> • <strong>SÌ iniziale stimato:</strong> <strong style="color:#34d399;">${initYes}%</strong><br>
            • Puoi sostenere la campagna con i comizi nazionali nella scheda <em>Temi Caldi & Referendum</em>.
          </div>`,
          [{ label: "Avvia Campagna Referendaria", fn: () => { closeModal(); updateAllUI(); } }]
        );
      } else if (type === 'rejoin_eu') {
        game.inEU = true;
        changeForeignRel('eu_com', +25);
        game.spread = Math.max(80, game.spread - 45);
        addFeed(`🇪🇺 <strong>Rientro NELL'Unione Europea:</strong> L'Italia firma il nuovo trattato di adesione con Bruxelles!`);
      } else if (type === 'rejoin_nato') {
        game.inNATO = true;
        changeForeignRel('usa', +25);
        addFeed(`🛡️ <strong>Rientro nella NATO:</strong> L'Italia riattiva la partecipazione al Comando Alleato.`);
      }
      recalcPolls(true);
      updateAllUI();
    }

    // =========================================================================
    // TAB 9: MAPPA REGIONALE ISTAT INTERATTIVA (CON BILANCIAMENTO CAMPAGNA E COOLDOWN 7G — PUNTO 11)
    // =========================================================================

export function investReg(regId, type) {
      if (game.isImprisoned || game.isRetired) return;
      if (game.president.isPlayer && game.stateForm !== 'presidenziale') {
        notifyGame("❌ NeutralitÀ costituzionale del quirinale:\nIl Capo dello Stato non tiene comizi elettorali né inaugura sedi di partito nelle Regioni!");
        return;
      }
      const cdLeft = Math.max(0, (game.regCooldowns[regId] || 0) - game.turn);
      if (cdLeft > 0) {
        notifyGame(`⏳ Hai già svolto un'iniziativa organizzativa in ${regId} questa settimana! Potrai intervenire di nuovo in questa regione tra ${cdLeft} giorni.`);
        return;
      }
      if (!game.regOrg[regId] || typeof game.regOrg[regId] !== 'object') game.regOrg[regId] = {};
      const curOrg = game.regOrg[regId][game.playerPartyId] || 50;

      if (type === 'comizio') {
        if (game.ap < 22 || game.funds < 15) { notifyGame("Servono € 15k e 22 ⚡ per organizzare un Comizio Regionale!"); return; }
        if (!useTurnAction('reg_act_' + regId, `Iniziativa in ${regId}`)) return;
        game.ap -= 22;
        applyFundsDelta(-15, { source: "Comizio regionale", feedFn: addFeed });
        const gain = curOrg >= 72 ? 2 : 3;
        game.regOrg[regId][game.playerPartyId] = Math.min(100, curOrg + gain);
        game.regCooldowns[regId] = game.turn + 7;
        const p = getP();
        if (p.id !== 'ind') p.orgStrength = Math.min(100, +(p.orgStrength + 0.25).toFixed(2));
        addFeed(`🎤 Comizio regionale di ${game.leader.name} in <strong>${regId}</strong> (+${gain} Radicamento territoriale; prossimo evento in regione tra 7 giorni).`);
      } else {
        if (game.funds < 55 || game.ap < 25) { notifyGame("Servono € 55k e 25 ⚡ per inaugurare nuove Sedi Provinciali!"); return; }
        if (!useTurnAction('reg_act_' + regId, `Apertura Sedi in ${regId}`)) return;
        applyFundsDelta(-55, { source: "Sedi provinciali", feedFn: addFeed });
        game.ap -= 25;
        const gain = curOrg >= 72 ? 3 : 5;
        game.regOrg[regId][game.playerPartyId] = Math.min(100, curOrg + gain);
        game.regCooldowns[regId] = game.turn + 7;
        const p = getP();
        if (p.id !== 'ind') p.orgStrength = Math.min(100, +(p.orgStrength + 0.45).toFixed(2));
        addFeed(`🏢 Nuove Sedi provinciali inaugurate in <strong>${regId}</strong> (+${gain} Radicamento territoriale; prossima apertura in regione tra 7 giorni).`);
      }
      recalcPolls(true);
      updateAllUI();
    }

    /* PUNTO 10 (1.7.1): POLITICA REGIONALE COMPLETA — GOVERNATORI DI REGIONE, RELAZIONI STATO-REGIONI ED ELEZIONI REGIONALI */
export function checkScheduledRegionalElections() {
      if (!game.governors) return null;
      const curY = game.date.getFullYear();
      const curM = game.date.getMonth() + 1;
      for (const [regId, gov] of Object.entries(game.governors)) {
        if (!gov) continue;
        const nextY = gov.nextElectionYear || 2028;
        const nextM = gov.nextElectionMonth || 10;
        // PUNTO 1 (1.8): Solo scadenza naturale a 5 anni o collasso istituzionale della giunta (approval <= 18%)
        const isExpired = curY > nextY || (curY === nextY && curM >= nextM);
        const isCrisis = (gov.approval !== undefined && gov.approval <= 18);
        if (isExpired || isCrisis) {
          const cdLeft = Math.max(0, (game.regionalElectionCooldowns?.[regId] || 0) - game.turn);
          if (cdLeft <= 0) return regId;
        }
      }
      return null;
    }

/* PUNTO 5 (1.9): PRE-ASSEGNAZIONE INTELLIGENTE DEI CANDIDATI GOVERNATORI DI DEFAULT IN TUTTE LE 20 REGIONI PER IL SEGRETARIO DI PARTITO (PRIORITÀ ASSOLUTA AI RADICATI!) */
export function assignDefaultRegionalCandidatesForPlayer(force = false) {
      if (game.partyRole !== 'secretary' || game.playerPartyId === 'ind' || (game.president?.isPlayer && game.stateForm !== 'presidenziale') || game.isRetired) {
        return;
      }
      const p = getP();
      if (!p || p.id === 'ind') return;
      if (!game.governors || Object.keys(game.governors).length === 0) {
        game.governors = JSON.parse(JSON.stringify(INITIAL_GOVERNORS));
      }
      const myCoal = p.coalId && p.coalId !== 'none' ? p.coalId : 'none';
      const allPartySecNames = new Set((game.parties || []).map(pt => normPolName(pt.leader)).filter(Boolean));
      const usedDefaultIds = new Set();

      // Preserva eventuali scelte manuali già fatte dal giocatore per il proprio partito (se ancora eleggibili e vive)
      for (const r of FALLBACK_REGIONS) {
        const g = game.governors[r.id];
        if (g?.customCandidate && !isCandidateEligibleForGovernorship(g.customCandidate, r.id)) {
          delete g.customCandidate;
        }
        if (g?.customCandidate?.isManual && g.customCandidate.partyId === p.id && !force) {
          usedDefaultIds.add(g.customCandidate.polId);
        }
      }

      for (const r of FALLBACK_REGIONS) {
        const regId = r.id;
        if (!game.governors[regId]) game.governors[regId] = { ...INITIAL_GOVERNORS[regId] };
        const gov = game.governors[regId];
        if (gov.customCandidate?.isManual && gov.customCandidate.partyId === p.id && !force) {
          continue;
        }

        // 1. Se il Governatore uscente appartiene già al nostro partito ed è ricandidabile (1° mandato), resta il candidato naturale
        if (gov.partyId === p.id && (gov.termsServed || 1) < 2 && !allPartySecNames.has(normPolName(gov.name))) {
          const incPol = POLITICIANS.find(x => x.id === gov.polId || normPolName(x.name) === normPolName(gov.name));
          if (incPol && isPoliticianActive(incPol, { excludePlayer: true }) && isCandidateEligibleForGovernorship(incPol, regId) && !usedDefaultIds.has(incPol.id)) {
            gov.customCandidate = {
              polId: incPol.id,
              name: incPol.name,
              partyId: p.id,
              coalId: myCoal,
              isDefault: true,
              isManual: false,
              isNative: incPol.region === regId
            };
            usedDefaultIds.add(incPol.id);
            continue;
          }
        }

        // 2. Altrimenti scegli il miglior esponente vivo ed eleggibile del partito dando PREFERENZA ASSOLUTA ai radicati nella regione!
        const eligible = POLITICIANS.filter(pol => {
          if (getEffectivePoliticianPartyId(pol) !== p.id || !isPoliticianActive(pol, { excludePlayer: true })) return false;
          if (usedDefaultIds.has(pol.id)) return false;
          const n = normPolName(pol.name);
          if (allPartySecNames.has(n) || n === normPolName(p.leader)) return false;
          if (!isCandidateEligibleForGovernorship(pol, regId)) return false;
          const off = getPersonCurrentOffice(pol);
          return !off || off === `Presidente della Regione ${regId}`;
        }).sort((a, b) => {
          const aNative = a.region === regId ? 1 : 0;
          const bNative = b.region === regId ? 1 : 0;
          if (bNative !== aNative) return bNative - aNative; // Priorità assoluta ai radicati nella regione!
          return ((b.comp || 75) + getPoliticianReputation(b)) - ((a.comp || 75) + getPoliticianReputation(a));
        });

        const chosen = eligible[0];
        if (chosen) {
          gov.customCandidate = {
            polId: chosen.id,
            name: chosen.name,
            partyId: p.id,
            coalId: myCoal,
            isDefault: true,
            isManual: false,
            isNative: chosen.region === regId
          };
          usedDefaultIds.add(chosen.id);
        }
      }
    }

/* Direttiva 5 (1.9.9.2): Profilo ideologico e indice di polarizzazione regionale (polIdx ∈ [0, 1]) */
export function computeRegionalIdeologicalProfile(regId) {
  const rPolls = game.regionPolls?.[regId] || {};
  const activeParties = (game.parties || []).filter(p => p && p.id !== 'ind');
  const regShare = (pt) => Math.max(0.1, Number(rPolls[pt.id] ?? pt.poll ?? 0.2));
  const wSum = activeParties.reduce((s, pt) => s + regShare(pt), 0) || 1;
  let leftShare = 0, centerShare = 0, rightShare = 0, meanIdeo = 0;
  for (const pt of activeParties) {
    const sc = getPartyIdeoScore(pt);
    const w = regShare(pt) / wSum;
    meanIdeo += sc * w;
    if (sc < 1.75) leftShare += w;
    else if (sc > 2.25) rightShare += w;
    else centerShare += w;
  }
  const domPole = leftShare >= rightShare ? 'left' : 'right';
  const oppPole = domPole === 'left' ? 'right' : 'left';
  const domShare = Math.max(leftShare, rightShare);
  const polIdx = Math.max(0, Math.min(1,
    0.65 * (Math.max(0, domShare - 0.48) / 0.30) +
    0.35 * (Math.max(0, 0.14 - centerShare) / 0.10)
  ));
  return {
    regId,
    leftShare: +leftShare.toFixed(4),
    centerShare: +centerShare.toFixed(4),
    rightShare: +rightShare.toFixed(4),
    domPole,
    oppPole,
    domShare: +domShare.toFixed(4),
    meanIdeo: +meanIdeo.toFixed(3),
    polIdx: +polIdx.toFixed(3)
  };
}

/* PUNTI 3 & 7 (1.9.1): CANDIDATI REGIONALI CON PARTITI REALI, COLORI REALI E CALCOLO COERENTE COI SONDAGGI E LA FORZA TERRITORIALE */
export function getRegionalCandidatesForElection(regId) {
      const gov = game.governors?.[regId] || INITIAL_GOVERNORS[regId];
      const rPolls = game.regionPolls?.[regId] || {};
      const norm = normPolName;
      const incumbentTermLimitReached = (gov && (gov.termsServed || 1) >= 2);
      const activeParties = game.parties.filter(p => p && p.id !== 'ind');
      const regShare = (pt) => Math.max(0.1, Number(rPolls[pt.id] ?? pt.poll ?? 0.2));

      // 1. Raggruppa dinamicamente per coalizione reale (nessuna etichetta generica e nessun doppio conteggio)
      const coalBuckets = new Map();
      const nonAligned = [];
      for (const pt of activeParties) {
        if (pt.coalId && pt.coalId !== 'none') {
          if (!coalBuckets.has(pt.coalId)) coalBuckets.set(pt.coalId, []);
          coalBuckets.get(pt.coalId).push(pt);
        } else {
          nonAligned.push(pt);
        }
      }

      const buildCandidateForGroup = (partyList, coalKey) => {
        const sortedList = [...partyList].sort((a, b) => regShare(b) - regShare(a));
        const leadParty = sortedList[0];
        if (!leadParty) return null;
        const leadShare = regShare(leadParty);
        const coalPollSum = sortedList.reduce((s, p) => s + regShare(p), 0);
        const pIds = new Set(sortedList.map(p => p.id));
        const incInCoal = Boolean(gov && pIds.has(gov.partyId));
        const incParty = incInCoal ? sortedList.find(p => p.id === gov.partyId) : null;
        const customInCoal = Boolean(gov?.customCandidate && pIds.has(gov.customCandidate.partyId));

        const allPartySecNames = new Set((game.parties || []).map(pt => norm(pt.leader)).filter(Boolean));
        let chosenObj = null;

        // a) Scelta manuale esplicita del giocatore appartenente a questa coalizione / partito (soggetta a limite 2 mandati e stato vivo!)
        if (customInCoal && gov.customCandidate.isManual && isCandidateEligibleForGovernorship(gov.customCandidate, regId)) {
          const cPol = POLITICIANS.find(x => x.id === gov.customCandidate.polId || norm(x.name) === norm(gov.customCandidate.name));
          if (!cPol || isPoliticianActive(cPol)) {
            const candParty = sortedList.find(p => p.id === gov.customCandidate.partyId) || leadParty;
            const isNative = Boolean(cPol?.region === regId || gov.customCandidate.isNative);
            const isInc = Boolean(gov && !incumbentTermLimitReached && norm(gov.name) === norm(gov.customCandidate.name));
            chosenObj = {
              polId: gov.customCandidate.polId,
              name: gov.customCandidate.name,
              partyId: candParty.id,
              region: cPol?.region || regId,
              isNative,
              isIncumbent: isInc
            };
          }
        }

        // b) Governatore uscente ricandidabile se ha ancora peso credibile nella coalizione
        if (!chosenObj && gov && !incumbentTermLimitReached && incParty) {
          const credibleIncumbent = (incParty.id === leadParty.id) || (regShare(incParty) >= leadShare * 0.45 && (gov.approval ?? 55) >= 46);
          if (credibleIncumbent) {
            const incPol = POLITICIANS.find(x => x.id === gov.polId || norm(x.name) === norm(gov.name));
            if (incPol && isPoliticianActive(incPol) && isCandidateEligibleForGovernorship(incPol, regId) && !getPersonCurrentOffice(incPol, 'gov:' + regId)) {
              chosenObj = {
                polId: incPol.id,
                name: incPol.name,
                partyId: incParty.id,
                region: incPol.region || regId,
                isNative: incPol.region === regId,
                isIncumbent: true
              };
            }
          }
        }

        // c) Candidato predefinito del Segretario solo se guida il partito leader (o almeno il 75% dello stesso), vivo ed eleggibile
        if (!chosenObj && customInCoal && !gov.customCandidate.isManual && isCandidateEligibleForGovernorship(gov.customCandidate, regId)) {
          const cParty = sortedList.find(p => p.id === gov.customCandidate.partyId);
          if (cParty && (cParty.id === leadParty.id || regShare(cParty) >= leadShare * 0.75)) {
            const cPol = POLITICIANS.find(x => x.id === gov.customCandidate.polId || norm(x.name) === norm(gov.customCandidate.name));
            if (cPol && isPoliticianActive(cPol)) {
              chosenObj = {
                polId: gov.customCandidate.polId,
                name: gov.customCandidate.name,
                partyId: cParty.id,
                region: cPol?.region || regId,
                isNative: Boolean(cPol?.region === regId || gov.customCandidate.isNative),
                isIncumbent: false
              };
            }
          }
        }

        // d) Cerca prima nel partito più forte nella regione, poi negli alleati in ordine decrescente di consenso (solo vivi, attivi, non segretari, eleggibili)
        if (!chosenObj) {
          for (const pt of sortedList) {
            const eligibleInParty = POLITICIANS.filter(x => {
              const curPid = getEffectivePoliticianPartyId(x);
              if (curPid !== pt.id) return false;
              if (!isPoliticianActive(x, { excludePlayer: true })) return false;
              if (allPartySecNames.has(norm(x.name))) return false;
              if (norm(x.name) === norm(gov?.name)) return false;
              if (!isCandidateEligibleForGovernorship(x, regId)) return false;
              const off = getPersonCurrentOffice(x);
              return !off || off === `Presidente della Regione ${regId}`;
            }).sort((a, b) => {
              const aNat = a.region === regId ? 1 : 0;
              const bNat = b.region === regId ? 1 : 0;
              if (bNat !== aNat) return bNat - aNat;
              return ((b.comp || 75) + getPoliticianReputation(b)) - ((a.comp || 75) + getPoliticianReputation(a));
            });
            if (eligibleInParty.length > 0) {
              const best = eligibleInParty[0];
              chosenObj = {
                polId: best.id,
                name: best.name,
                partyId: pt.id,
                region: best.region || regId,
                isNative: best.region === regId,
                isIncumbent: false
              };
              break;
            }
          }
        }

        const finalParty = game.parties.find(p => p.id === chosenObj?.partyId) || leadParty;
        if (!chosenObj) {
          const emergencyPol = generateNewPolitician(finalParty.id, { pushToRoster: true, region: regId });
          chosenObj = {
            polId: emergencyPol.id,
            name: emergencyPol.name,
            partyId: finalParty.id,
            region: regId,
            isNative: true,
            isIncumbent: false
          };
        }

        const orgVal = (typeof game.regOrg?.[regId] === 'object' ? game.regOrg[regId]?.[finalParty.id] : 50) ?? 50;
        const orgMult = 0.92 + (Math.max(0, Math.min(100, orgVal)) / 100) * 0.16;
        const nativeBonus = chosenObj.isNative ? (coalPollSum * 0.07 + 1.0) : 0;
        const chosenPol = POLITICIANS.find(x => x.id === chosenObj.polId || norm(x.name) === norm(chosenObj.name));
        const candQualityMod = Math.max(-2.2, Math.min(2.6, ((((chosenPol?.comp ?? 76) + getPoliticianReputation(chosenPol) + 12) / 2) - 78) * 0.14));
        const natGovDrag = (finalParty.inGov && !game.isTechnicalGov)
          ? (-Math.max(0, (66 - (game.govStability || 60)) * 0.06) - 0.8)
          : 0.4;
        const isOutgoingCampSubstitute = Boolean(!chosenObj.isIncumbent && incumbentTermLimitReached && incInCoal);
        const incBonus = chosenObj.isIncumbent
          ? (((gov?.approval ?? 53) - 53) * 0.42 + natGovDrag - 1.2)
          : (isOutgoingCampSubstitute ? (((gov?.approval ?? 52) - 52) * 0.12) : 0);
        const baseShare = Math.max(0.4, coalPollSum * orgMult + nativeBonus + candQualityMod + incBonus);
        const coalName = (coalKey && coalKey !== 'none' && sortedList.length > 1) ? getCoalName(coalKey) : null;

        return {
          ...chosenObj,
          isTermLimitSuccessor: isOutgoingCampSubstitute,
          partyName: finalParty.name,
          partyShort: finalParty.short,
          color: finalParty.color || '#64748b',
          coalId: coalKey || 'none',
          coalName,
          coalPollSum: +coalPollSum.toFixed(1),
          label: `${finalParty.name} (${finalParty.short})`,
          baseShare: +baseShare.toFixed(2)
        };
      };

      const list = [];
      // Coalizioni attive (una lista/candidato per coalizione)
      const sortedCoals = [...coalBuckets.entries()].sort((a, b) =>
        b[1].reduce((s, p) => s + regShare(p), 0) - a[1].reduce((s, p) => s + regShare(p), 0)
      );
      for (const [cid, members] of sortedCoals) {
        const c = buildCandidateForGroup(members, cid);
        if (c) list.push(c);
      }

      // Partiti non coalizzati: corrono individualmente col proprio nome e colore reali (MAI sommati in un finto "Polo Civico")
      const sortedNonAligned = [...nonAligned].sort((a, b) => regShare(b) - regShare(a));
      let minorAdded = 0;
      for (const pt of sortedNonAligned) {
        const share = regShare(pt);
        const mustInclude = (pt.id === game.playerPartyId) || (gov && gov.partyId === pt.id) || (gov?.customCandidate?.partyId === pt.id);
        if (!mustInclude && share < 2.5) {
          if (list.length >= 4 || minorAdded >= 2) continue;
          minorAdded++;
        }
        const c = buildCandidateForGroup([pt], 'none');
        if (c) list.push(c);
      }

      // Direttiva A.3 (1.9.9) + Direttiva 5 (1.9.9.2): Candidati Indipendenti coerenti con polarizzazione e spazio elettorale regionale
      const regProfile = computeRegionalIdeologicalProfile(regId);
      const { leftShare, centerShare, rightShare, domPole, oppPole, polIdx } = regProfile;
      const hashRegElec = (str) => {
        let h = 2166136261 >>> 0;
        for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
        return h >>> 0;
      };
      // Gruppo 6 (1.13): Equilibrio autoregolante (banda obiettivo 1-4/20), max 1 indipendente per elezione e convergenza partiti d'area
      const otherIndCount = Object.entries(game.governors || {}).filter(([rid, g]) => rid !== regId && isIndependentGovernor(g)).length;
      const homeo = otherIndCount === 0
        ? { openProb: 0.90, contestedProb: 0.78, scoreBonus: 6.5, coalConvProb: 0.42 }
        : (otherIndCount === 1
          ? { openProb: 0.72, contestedProb: 0.56, scoreBonus: 2.5, coalConvProb: 0.28 }
          : (otherIndCount === 2
            ? { openProb: 0.50, contestedProb: 0.38, scoreBonus: 0.0, coalConvProb: 0.16 }
            : (otherIndCount === 3
              ? { openProb: 0.30, contestedProb: 0.20, scoreBonus: -4.0, coalConvProb: 0.0 }
              : { openProb: 0.10, contestedProb: 0.04, scoreBonus: otherIndCount >= 5 ? -13.0 : -8.5, coalConvProb: 0.0 })));
      const regElecHash = hashRegElec(`${regId}:${gov?.nextElectionYear || game.date.getFullYear()}`);

      const canPartySupportInd = (pt, polObj, cIdeo) => {
        if (!pt || pt.id === 'ind' || pt.id === game.playerPartyId || isClosedRegionalParty(pt)) return false;
        const pIdeo = getPartyIdeoScore(pt);
        if (Math.abs(pIdeo - cIdeo) > 0.62) return false;
        // Verifica passato politico del candidato (originPartyId / history / bio)
        if (polObj?.originPartyId && polObj.originPartyId !== 'ind' && polObj.originPartyId !== 'tech') {
          const origPt = game.parties.find(x => x.id === polObj.originPartyId);
          if (origPt && (Math.abs(getPartyIdeoScore(origPt) - pIdeo) > 0.95 || computeCompat(origPt, pt).vetoed)) return false;
        }
        const pastText = `${Array.isArray(polObj?.history) ? polObj.history.join(' ') : ''} ${polObj?.bio || ''}`.toLowerCase();
        if (pastText.trim()) {
          for (const otherPt of (game.parties || [])) {
            if (!otherPt || otherPt.id === 'ind' || otherPt.id === pt.id || otherPt.id === 'tech') continue;
            const oName = String(otherPt.name || '').toLowerCase();
            if (oName.length >= 6 && pastText.includes(oName)) {
              if (Math.abs(getPartyIdeoScore(otherPt) - pIdeo) > 1.15 || computeCompat(otherPt, pt).vetoed) return false;
            }
          }
        }
        return true;
      };

      const arePartiesCompatibleForIndConvergence = (partyGroup) => {
        for (let i = 0; i < partyGroup.length; i++) {
          for (let j = i + 1; j < partyGroup.length; j++) {
            const pA = partyGroup[i];
            const pB = partyGroup[j];
            if (computeCompat(pA, pB).vetoed) return false;
            if (getPairRel(pA.id, pB.id) < 42) return false;
            if (Math.abs(getPartyIdeoScore(pA) - getPartyIdeoScore(pB)) > 0.95) return false;
          }
        }
        return true;
      };

      const buildIndependentCandEntry = (polObj, isPlCand, isIncCand, isNatCand) => {
        const cIdeo = getPoliticianCurrentCompass(polObj).ideoScore;
        const indMeta = getIndependentIdeologyMeta(polObj, { prevArea: isIncCand ? (gov?.indArea || null) : null });
        const areaKey = indMeta.areaKey;
        const areaLabel = indMeta.fullLabel;
        const areaBadge = indMeta.shortBadge;
        const solidColor = indMeta.solidColor;
        const prest = isPlCand ? getPoliticianReputation(game.leader) : getPoliticianReputation(polObj);
        const comp = isPlCand ? Math.max(66, Math.round(52 + prest * 0.45)) : (polObj.comp || 78);

        // Convergenza partiti d'area sull'unico candidato indipendente (micro-partiti e, se banda lo consente, eventuale coalizione/lista compatibile)
        const supportedByShorts = [];
        const supportedPartyObjs = [];
        let supportedPollSum = 0;
        const convFactor = 0.78 + ((regElecHash % 9) / 100); // 0.78..0.86

        if (prest >= 74) {
          for (let i = list.length - 1; i >= 0; i--) {
            if (list.filter(x => !x.isIndependent).length <= 1) break;
            const c = list[i];
            if (c.isIndependent || c.coalId !== 'none') continue;
            const pt = game.parties.find(x => x.id === c.partyId);
            if (!pt || (!isIncCand && pt.id === gov?.partyId)) continue;
            if (regShare(pt) >= 10.0) continue;
            if (!canPartySupportInd(pt, polObj, cIdeo)) continue;
            if (!arePartiesCompatibleForIndConvergence([...supportedPartyObjs, pt])) continue;
            supportedPartyObjs.push(pt);
            supportedByShorts.push(pt.short);
            supportedPollSum += regShare(pt) * convFactor;
            list.splice(i, 1);
          }
        }

        // Eventuale convergenza di una lista/coalizione d'area quando gli indipendenti in carica sono sotto/dentro la banda (<= 2)
        if (!isPlCand && homeo.coalConvProb > 0 && prest >= 74 && (((regElecHash >>> 12) % 100) / 100) < homeo.coalConvProb) {
          const coalCandIdx = list.findIndex(c => {
            if (c.isIndependent) return false;
            if (!isIncCand && gov && !isIndependentGovernor(gov) && c.partyId === gov.partyId) return false;
            if (c.coalId === 'none') return false;
            const members = game.parties.filter(pt => pt.coalId === c.coalId);
            if (members.length === 0 || members.some(pt => pt.id === game.playerPartyId || isClosedRegionalParty(pt))) return false;
            const wSum = members.reduce((s, pt) => s + Math.max(0.1, regShare(pt)), 0);
            const coalIdeo = wSum > 0 ? members.reduce((s, pt) => s + getPartyIdeoScore(pt) * Math.max(0.1, regShare(pt)), 0) / wSum : 2.0;
            if (Math.abs(coalIdeo - cIdeo) > 0.62) return false;
            if (!members.every(pt => canPartySupportInd(pt, polObj, cIdeo))) return false;
            return arePartiesCompatibleForIndConvergence([...supportedPartyObjs, ...members]);
          });
          if (coalCandIdx !== -1 && list.filter(x => !x.isIndependent).length >= 2) {
            const cCoal = list[coalCandIdx];
            const members = game.parties.filter(pt => pt.coalId === cCoal.coalId);
            members.forEach(pt => {
              if (!supportedByShorts.includes(pt.short)) supportedByShorts.push(pt.short);
              supportedPartyObjs.push(pt);
            });
            supportedPollSum += members.reduce((s, pt) => s + regShare(pt), 0) * convFactor;
            list.splice(coalCandIdx, 1);
          }
        }

        const coreCivic = 6.2 + Math.max(0, prest - 58) * 0.36 + Math.max(0, comp - 70) * 0.16;
        let spaceMult = 1.0;
        let polarFit = 0;
        if (areaKey === 'center') {
          const effCenterSpace = centerShare + 0.22 * (1 - polIdx);
          spaceMult = Math.max(0.48, Math.min(1.12, 0.52 + 1.80 * effCenterSpace));
          polarFit = 3.6 * (1 - polIdx) - 4.5 * Math.max(0, polIdx - 0.48);
        } else {
          const poleShare = (areaKey === 'left') ? leftShare : rightShare;
          spaceMult = Math.max(0.50, Math.min(1.22, 0.50 + 1.05 * poleShare));
          polarFit = (areaKey === domPole)
            ? (2.2 + 8.8 * polIdx)
            : (-3.2 - 3.8 * polIdx);
        }
        const nativeMod = isNatCand ? 4.2 : -3.0;
        const specialRegBonus = (["Valle d'Aosta", "Sardegna", "Molise", "Basilicata"].includes(regId) && areaKey !== oppPole) ? 3.2 : 0;
        const openOrCrisisBonus = (incumbentTermLimitReached ? 4.8 : 0) + ((gov?.approval ?? 55) < 46 ? (46 - (gov?.approval ?? 55)) * 0.38 : 0) + specialRegBonus;
        const incIndBonus = isIncCand ? (2.2 + ((gov?.approval ?? 53) - 53) * 0.48) : 0;
        const strongPartyIncPenalty = (!incumbentTermLimitReached && !isIncCand && gov && !isIndependentGovernor(gov) && (gov.approval ?? 55) >= 58)
          ? Math.min(4.2, ((gov.approval ?? 55) - 56) * 0.35)
          : 0;
        const homeoBonus = isPlCand ? 0 : homeo.scoreBonus;
        const rawTarget = Math.max(3.0, (coreCivic * spaceMult) + nativeMod + polarFit + openOrCrisisBonus + incIndBonus + supportedPollSum + homeoBonus - strongPartyIncPenalty);

        // Direttiva F.2 (1.12): voto disgiunto e attrazione civica a somma conservata dalle coalizioni/liste ideologicamente prossime
        const partyCands = list.filter(c => !c.isIndependent && (c.baseShare || 0) > 1.0);
        const competitivePartyCount = partyCands.filter(c => (c.baseShare || 0) >= 15.0).length;
        const fragDamp = competitivePartyCount >= 4 ? 0.72 : 1.0;
        const drawPool = Math.max(0, (rawTarget - 7.5) * 0.64) * fragDamp;
        let sumTaken = 0;
        if (drawPool > 0 && partyCands.length > 0) {
          const weights = partyCands.map(c => {
            let candIdeo = 2.0;
            if (c.coalId && c.coalId !== 'none') {
              const members = game.parties.filter(pt => pt.coalId === c.coalId);
              const wSum = members.reduce((s, pt) => s + Math.max(0.1, regShare(pt)), 0);
              if (wSum > 0) candIdeo = members.reduce((s, pt) => s + getPartyIdeoScore(pt) * Math.max(0.1, regShare(pt)), 0) / wSum;
            } else {
              const pt = game.parties.find(x => x.id === c.partyId);
              if (pt) candIdeo = getPartyIdeoScore(pt);
            }
            const prox = Math.max(0.08, 1 - Math.abs(candIdeo - cIdeo) / 1.35);
            const incShield = c.isIncumbent
              ? ((gov?.approval ?? 55) >= 58 ? 0.72 : ((gov?.approval ?? 55) < 48 ? 1.20 : 1.0))
              : 1.0;
            return Math.max(0.01, (c.baseShare || 0) * prox * incShield);
          });
          const sumW = weights.reduce((s, w) => s + w, 0);
          if (sumW > 0) {
            partyCands.forEach((c, idx) => {
              const shareWanted = drawPool * (weights[idx] / sumW);
              const maxTake = Math.max(0, Math.min((c.baseShare || 0) * 0.38, (c.baseShare || 0) - 1.0));
              const taken = Math.min(maxTake, shareWanted);
              if (taken > 0) {
                c.baseShare = +((c.baseShare || 0) - taken).toFixed(2);
                sumTaken += taken;
              }
            });
          }
        }
        const baseShare = +(Math.min(7.5, rawTarget) + (rawTarget - Math.min(7.5, rawTarget)) * 0.36 + sumTaken).toFixed(2);
        return {
          polId: polObj.id || (isPlCand ? 'player_leader_pol' : norm(polObj.name)),
          name: polObj.name,
          partyId: 'ind',
          isIndependent: true,
          indArea: areaKey,
          partyName: areaLabel,
          partyShort: areaBadge,
          coalId: 'none',
          coalName: supportedByShorts.length ? `Sostegno civico: ${supportedByShorts.join(', ')}` : null,
          supportedByShorts,
          coalPollSum: +supportedPollSum.toFixed(1),
          label: `${areaLabel} (${areaBadge})`,
          isIncumbent: isIncCand,
          region: polObj.region || regId,
          isNative: isNatCand,
          color: solidColor,
          baseShare
        };
      };

      // Strettamente al massimo 1 candidato indipendente per elezione (priorità: giocatore > uscente IA > nuovo civico IA)
      let independentAdded = false;

      // 1) Giocatore indipendente autocandidato
      if (!independentAdded && gov?.customCandidate?.partyId === 'ind' && isCandidateEligibleForGovernorship(gov.customCandidate, regId) && !list.some(c => norm(c.name) === norm(gov.customCandidate.name))) {
        const plPol = isPlayerPolitician(gov.customCandidate.name) ? ensurePlayerInPoliticians() : (getPoliticianById(gov.customCandidate.polId) || { id: gov.customCandidate.polId, name: gov.customCandidate.name, region: regId });
        const isInc = Boolean(gov && !incumbentTermLimitReached && norm(gov.name) === norm(gov.customCandidate.name));
        list.push(buildIndependentCandEntry(plPol, isPlayerPolitician(plPol), isInc, Boolean(gov.customCandidate.isNative || plPol.region === regId)));
        independentAdded = true;
      }

      // 2) Governatore uscente indipendente IA al 1° mandato
      if (!independentAdded && gov && isIndependentGovernor(gov) && !incumbentTermLimitReached && !list.some(c => norm(c.name) === norm(gov.name))) {
        const incPol = getPoliticianById(gov.polId) || getPoliticianById(gov.name);
        if (incPol && isPoliticianActive(incPol, { excludePlayer: true }) && isCandidateEligibleForGovernorship(incPol, regId)) {
          list.push(buildIndependentCandEntry(incPol, false, true, incPol.region === regId));
          independentAdded = true;
        }
      }

      // 3) Candidato civico indipendente IA regolato omeostaticamente (target 1-4 regioni su 20)
      if (!independentAdded) {
        const h = regElecHash;
        const isSpecialOrAuton = ["Valle d'Aosta", "Sardegna", "Friuli-Venezia Giulia", "Sicilia"].includes(regId);
        const isOpenRace = ((gov?.approval ?? 55) <= 44 || incumbentTermLimitReached || isSpecialOrAuton);
        const prob = isOpenRace ? homeo.openProb : homeo.contestedProb;
        if ((h % 100) / 100 < prob) {
          const areaRoll = ((h >>> 8) % 100) / 100;
          let desiredArea = 'center';
          if (polIdx >= 0.55) {
            desiredArea = areaRoll < 0.66 ? domPole : (areaRoll < 0.88 ? oppPole : 'center');
          } else if (polIdx >= 0.32) {
            desiredArea = areaRoll < 0.46 ? domPole : (areaRoll < 0.80 ? 'center' : oppPole);
          } else {
            desiredArea = areaRoll < 0.48 ? 'center' : (areaRoll < 0.76 ? domPole : oppPole);
          }

          let aiIndPol = POLITICIANS.filter(x => {
            const ep = getEffectivePoliticianPartyId(x);
            if (ep !== 'ind' && ep !== 'tech') return false;
            if (x.region !== regId || !isPoliticianActive(x, { excludePlayer: true })) return false;
            if (list.some(c => norm(c.name) === norm(x.name))) return false;
            if (classifyIndependentCompassArea(x) !== desiredArea) return false;
            const age = getPoliticianAge(x);
            if (age < 36 || age > 78 || getPoliticianReputation(x) < 56) return false;
            return !getPersonCurrentOffice(x) && isCandidateEligibleForGovernorship(x, regId);
          }).sort((a, b) => (getPoliticianReputation(b) + (b.comp || 75)) - (getPoliticianReputation(a) + (a.comp || 75)))[0];

          if (!aiIndPol) {
            const targetIdeo = desiredArea === 'left'
              ? +(1.10 + ((h % 45) / 100)).toFixed(2)
              : (desiredArea === 'right'
                ? +(2.46 + ((h % 45) / 100)).toFixed(2)
                : +(1.85 + ((h % 31) / 100)).toFixed(2));
            const highProfileProb = (otherIndCount <= 1 || (polIdx >= 0.45 && desiredArea === domPole) || incumbentTermLimitReached) ? 0.50 : 0.30;
            const isHighProfile = (((h >>> 16) % 100) / 100) < highProfileProb;
            aiIndPol = generateNewPolitician('ind', { pushToRoster: true, region: regId, minAge: 42, maxAge: 66, targetIdeo });
            aiIndPol.reputation = isHighProfile ? (64 + (h % 7)) : (56 + (h % 7));
            aiIndPol.comp = isHighProfile ? (84 + ((h >>> 4) % 10)) : (76 + ((h >>> 4) % 9));
            aiIndPol.role = getIndependentIdeologyMeta(aiIndPol).fullLabel;
            invalidatePoliticianCache();
          }
          list.push(buildIndependentCandEntry(aiIndPol, false, false, true));
          independentAdded = true;
        }
      }

      // Garanzia finale: al massimo 1 candidato indipendente per elezione
      let seenInd = false;
      const finalList = list.filter(c => {
        if (!c.isIndependent) return true;
        if (seenInd) return false;
        seenInd = true;
        return true;
      });
      return finalList.sort((a, b) => b.baseShare - a.baseShare);
    }

export function openRegionalElectionModal(regId, isEarly = false) {
      const gov = game.governors?.[regId] || INITIAL_GOVERNORS[regId];
      if (!gov) return;
      const regEvKey = `regional_election:${regId}:${gov.nextElectionYear || game.date.getFullYear()}:${gov.nextElectionMonth || (game.date.getMonth() + 1)}:${isEarly ? 'early' : 'sched'}`;
      if (isEventResolved(regEvKey)) return;
      const cands = getRegionalCandidatesForElection(regId);
      const totalBase = cands.reduce((s, c) => s + c.baseShare, 0) || 100;
      const p = getP();

      // Notizia ANSA quando il Presidente uscente lascia per limite dei 2 mandati consecutivi (1.9.5)
      if ((gov.termsServed || 1) >= 2 && gov._termLimitFeedYear !== game.date.getFullYear()) {
        gov._termLimitFeedYear = game.date.getFullYear();
        const incPartyShort = isIndependentGovernor(gov)
          ? getGovernorVisualMeta(gov).areaBadge
          : ((game.parties.find(x => x.id === gov.partyId)?.short) || String(gov.partyId || 'IND-C').toUpperCase());
        const succCand = cands.find(c => c.isTermLimitSuccessor) || cands[0];
        addFeed(`🏛️ <strong>Limite dei due mandati in ${regId.toUpperCase()}:</strong> Concluso il secondo mandato consecutivo (L. 165/2004), il Presidente uscente <strong>${gov.name}</strong> (${incPartyShort}) lascia la guida della Regione e non si ricandida${succCand? `; lo schieramento punta su <strong>${succCand.name}</strong>` : ''}.`, 'ai');
      }

      const isPlayerRunning = cands.some(c => c.name === game.leader.name || c.polId === 'player_leader_pol');
      const isIndNonRunning = (game.partyRole === 'independent' || p.id === 'ind') && !isPlayerRunning;

      document.getElementById('mTag').textContent = `ELEZIONI REGIONALI IN ${regId.toUpperCase()} • LEGGE TATARELLA (TURNO UNICO)`;
      document.getElementById('mTitle').textContent = `🗳️ Urne Aperte per la Presidenza della Regione ${regId}`;
      document.getElementById('mBody').innerHTML = `
        <div style="font-size:13px; line-height:1.55; color:var(--text);">
          I cittadini di <strong>${regId}</strong> sono chiamati alle urne per eleggere a <strong>turno unico</strong> il <strong>Presidente della Giunta Regionale (Governatore)</strong> e il Consiglio Regionale (Premio di Maggioranza al 55-60% dei seggi).<br>
          • <strong>Governatore Uscente:</strong> <strong>${gov.name}</strong> (${(game.parties.find(x=>x.id===gov.partyId)?.short)||gov.partyId.toUpperCase()} — Mandati svolti: <strong>${gov.termsServed || 1}/2</strong> — Gradimento: <strong>${gov.approval}%</strong>)<br>
          ${(gov.termsServed || 1) >= 2 ? `<span style="color:#f87171; font-weight:800;">🔒 Limite dei 2 mandati consecutivi raggiunto (L. 165/2004): l'uscente non è ricandidabile.</span><br>` : ''}
          <div style="margin:12px 0; display:grid; grid-template-columns:repeat(auto-fit,minmax(160px,1fr)); gap:8px;">
            ${cands.map(c => {
              const estPct = ((c.baseShare / totalBase) * 100).toFixed(1);
              return `<div class="box" style="margin:0; padding:10px; border-top:3.5px solid ${c.color};">
                <div style="font-size:10.5px; text-transform:uppercase; font-weight:800; color:${c.color};">${c.partyName || c.label} (${c.partyShort || c.partyId.toUpperCase()})</div>
                <div style="font-size:14px; font-weight:900; margin:4px 0; color:#fff;">${c.name} ${c.isIncumbent ? '👑' : ''}</div>
                ${c.coalName ? `<div style="font-size:10.5px; color:var(--muted);">Coalizione: <strong>${c.coalName}</strong></div>` : `<div style="font-size:10.5px; color:var(--muted);">Corsa autonoma</div>`}
                ${c.isNative ? `<div style="font-size:10px; color:#34d399; font-weight:800;">🏡 Radicato in ${regId}</div>` : ''}
                <div style="font-size:16px; font-weight:900; color:var(--gold-lt); margin-top:5px;">~${estPct}%</div>
              </div>`;
            }).join('')}
          </div>
          ${isIndNonRunning 
            ? `In qualità di personalità Indipendente fuori dai partiti, osservi l'esito della consultazione elettorale in <strong>${regId}</strong>:` 
            : `Quale strategia elettorale adotti prima dello scrutinio regionale in <strong>${regId}</strong>?`}
        </div>
      `;

      const box = document.getElementById('mChoices');
      box.innerHTML = '';

      // PUNTO 21 (1.8): Opzioni adeguate per Indipendenti senza comizi partitici
      const strategies = isIndNonRunning ? [
        { l: `🔍 Segui i comizi e analizza i dossier di ${regId} (10 ⚡)`, d: `Approfondisci i temi del territorio (+1 Reputazione)`, costAP: 10, costFunds: 0, boost: 0, reputationGain: 1 },
        { l: `📢 Rilascia una dichiarazione neutrale da osservatore civico (8 ⚡)`, d: `Richiamo alla serietà istituzionale (+1 Reputazione)`, costAP: 8, costFunds: 0, boost: 0, reputationGain: 1 },
        { l: `🗳️ Procedi direttamente allo scrutinio delle schede (0 ⚡)`, d: `Prendi atto dell'esito del voto popolare dei cittadini`, costAP: 0, costFunds: 0, boost: 0 }
      ] : [
        { l: `🔥 Blitz Finale del Leader in ${regId} (15 ⚡, € 20k)`, d: `Mobilitazione straordinaria nei capoluoghi (+3.8% al candidato della tua area)`, costAP: 15, costFunds: 20, boost: 3.8 },
        { l: `🤝 Patto con Sindaci, Civiche e Imprese (18 ⚡)`, d: `Rafforza il voto disgiunto (+2.8% voti e +3 Radicamento in ${regId})`, costAP: 18, costFunds: 0, boost: 2.8, orgGain: 3 },
        { l: `🗳️ Procedi allo scrutinio delle schede regionali (0 ⚡)`, d: `Affidati ai rapporti di forza sul territorio`, costAP: 0, costFunds: 0, boost: 0 }
      ];

      strategies.forEach(st => {
        const btn = document.createElement('button');
        btn.className = 'm-btn';
        btn.innerHTML = `<strong>${st.l}</strong><span>${st.d}</span>`;
        btn.onclick = () => {
          if (game.ap < st.costAP || game.funds < st.costFunds) {
            notifyGame(`Risorse insufficienti! Servono ${st.costAP} ⚡ e € ${st.costFunds}k.`);
            return;
          }
          game.ap -= st.costAP;
          applyFundsDelta(-st.costFunds, { source: "Iniziativa regionale", feedFn: addFeed });
          if (st.reputationGain) adjustPlayerReputation(st.reputationGain, `Iniziativa regionale in ${regId}`);
          if (st.orgGain && game.regOrg[regId] && p.id !== 'ind') {
            game.regOrg[regId][game.playerPartyId] = Math.min(100, (game.regOrg[regId][game.playerPartyId] || 50) + st.orgGain);
          }
          clearPendingDecision(regEvKey);
          runRegionalElectionVote(regId, cands, st.boost);
        };
        box.appendChild(btn);
      });

      openModal(undefined, undefined, undefined, {
        kind: 'decision',
        eventKey: regEvKey,
        pendingDecision: {
          key: regEvKey,
          title: `Elezioni Regionali ${regId}`,
          reopenType: 'regional_election',
          payload: { regId, isEarly }
        }
      });
    }

export function runRegionalElectionVote(regId, cands = null, playerBoost = 0, hasVotedCitizen = false) {
      if (!Array.isArray(cands)) cands = getRegionalCandidatesForElection(regId);
      // PUNTO 11 (1.8.1): Se il giocatore è residente in questa regione, entra prima in cabina elettorale come comune cittadino
      const isPlayerResident = (game.leader.region === regId);
      if (isPlayerResident && !hasVotedCitizen && !game.isImprisoned && !game.inExile) {
        openRegionalCitizenVotingBoothModal(regId, cands, (votedCand) => {
          runRegionalElectionVote(regId, cands, playerBoost, true, votedCand);
        });
        return;
      }
      const votedCandObj = arguments.length >= 5 ? arguments[4] : null;
      const gov = game.governors?.[regId] || INITIAL_GOVERNORS[regId];
      const p = getP();
      const myCoal = (p && p.coalId && p.coalId !== 'none') ? String(p.coalId).toLowerCase() : null;

      let sum = 0;
      const scored = cands.map(c => {
        // Oscillazione elettorale proporzionale e realistica (±10% civici/indipendenti, ±8.5% coalizioni partitiche)
        const varSpan = c.isIndependent ? 0.20 : 0.17;
        let s = c.baseShare * (1 + (Math.random() * varSpan - (varSpan / 2))) + (Math.random() * 3.2 - 1.6);
        const matchesPlayer = (game.playerPartyId === 'ind' || game.partyRole === 'independent')
          ? (normPolName(c.name) === normPolName(game.leader.name) || c.polId === 'player_leader_pol')
          : ((c.partyId === game.playerPartyId) || (myCoal && String(c.coalId || '').toLowerCase() === myCoal));
        if (matchesPlayer) s += playerBoost;
        if (votedCandObj && (votedCandObj.polId === c.polId || votedCandObj.name === c.name)) s += 0.15;
        s = Math.max(0.4, s);
        sum += s;
        return { ...c, rawScore: s };
      });

      scored.forEach(c => {
        c.finalPct = +((c.rawScore / (sum || 1)) * 100).toFixed(1);
      });
      scored.sort((a,b) => b.finalPct - a.finalPct);
      const winner = scored[0];
      const runnerUp = scored[1] || scored[0];
      const curYear = game.date.getFullYear();
      const curMonth = game.date.getMonth() + 1;

      const oldGovName = gov?.name;
      const oldGovPartyId = gov?.partyId;
      const oldGovCoalId = gov?.coalId;
      if (oldGovName && (gov?.termsServed || 1) >= 2) {
        recordRegionalTermForPerson(oldGovName, regId, gov.termsServed);
      }
      const wPol = POLITICIANS.find(x => x.id === winner.polId || normPolName(x.name) === normPolName(winner.name));
      const isReelected = Boolean((gov?.polId && winner.polId && gov.polId === winner.polId) || (oldGovName && normPolName(oldGovName) === normPolName(winner.name)));
      const prevWinTerms = getRegionalTermsServedByPerson(wPol || winner.name, regId);
      const newTermsServed = isReelected ? Math.min(2, Math.max(prevWinTerms, gov?.termsServed || 1) + 1) : Math.max(1, prevWinTerms + 1);
      recordRegionalTermForPerson(winner.name, regId, newTermsServed);
      const sameCamp = Boolean(winner.partyId === oldGovPartyId || (oldGovCoalId && oldGovCoalId !== 'none' && winner.coalId === oldGovCoalId));

      const winIsInd = Boolean(winner.isIndependent || winner.partyId === 'ind');
      const margin = Math.max(0, (winner.finalPct || 45) - (runnerUp?.finalPct || 40));
      const wComp = wPol?.comp ?? 76;
      const wClout = wPol ? getPoliticianReputation(wPol) : 58;
      const rawStartApp = (isReelected ? 52 : 55)
        + Math.min(10, margin * 0.48)
        + ((wComp - 76) * 0.22)
        + ((wClout - 76) * 0.14)
        + (winner.isNative ? 2.5 : -2.5)
        + (Math.random() * 7.0 - 3.5);
      const startApproval = Math.max(44, Math.min(72, Math.round(rawStartApp)));
      game.governors[regId] = {
        regId,
        polId: winner.polId,
        name: winner.name,
        age: getPoliticianAge(wPol || winner.name),
        partyId: winIsInd ? 'ind' : winner.partyId,
        isIndependent: winIsInd,
        indArea: winIsInd ? classifyIndependentCompassArea(wPol || winner.name, isReelected ? (gov?.indArea || null) : null) : null,
        supportedByShorts: winIsInd ? (winner.supportedByShorts || []) : [],
        coalId: winIsInd ? 'none' : (winner.coalId || 'none'),
        approval: startApproval,
        initialApproval: startApproval,
        _approvalExact: startApproval,
        _approvalTrend: +((Math.random() - 0.5) * 4.0).toFixed(2),
        termsServed: newTermsServed,
        termLimitedPolId: null,
        termLimitedPolNorm: null,
        majorityPct: winner.finalPct,
        sinceYear: isReelected ? (gov.sinceYear || curYear - 5) : curYear,
        termStartYear: curYear,
        nextElectionYear: curYear + 5,
        nextElectionMonth: curMonth,
        isPlayer: (normPolName(winner.name) === normPolName(game.leader.name) || winner.polId === 'player_leader_pol')
      };

      if (game.governors[regId]?.isPlayer) {
        adjustPlayerReputation(4, `Elezione a Presidente della Regione ${regId}`);
      }
      recordPoliticianHistory(winner.name, `Presidente della Regione ${regId} (${newTermsServed}° Mandato)`, `Presidente della Regione ${regId}`);
      enforceSingleOfficeRule();
      syncAllPoliticianCareersWithCurrentState();
      const winParty = game.parties.find(x => x.id === winner.partyId);
      const winPartyLabel = winParty ? `${winParty.name} (${winParty.short})` : (winner.partyName || winner.partyId.toUpperCase());

      addFeed(`🏛️ <strong>Elezioni regionali ${regId.toUpperCase()}:</strong> <strong>${winner.name}</strong> (${winPartyLabel}${winner.coalName? ` — ${winner.coalName}` : ''}) è eletto <strong>Presidente della Regione ${regId}</strong> col <strong>${winner.finalPct}%</strong> contro ${runnerUp.name} (${runnerUp.finalPct}%)!`, 'ok');
      setTicker(`REGIONALI ${regId.toUpperCase()}: Vince ${winner.name} (${winParty?.short || winner.partyShort}, ${winner.finalPct}%) eletto Governatore!`);

      document.getElementById('mTag').textContent = `SCRUTINIO DEFINITIVO VIMINALE • REGIONE ${regId.toUpperCase()}`;
      document.getElementById('mTitle').textContent = `👑 ${winner.name} eletto Presidente della Regione ${regId} (${winner.finalPct}%)`;
      document.getElementById('mBody').innerHTML = `
        <div style="font-size:13px; line-height:1.55;">
          Lo spoglio delle sezioni elettorali in <strong>${regId}</strong> è concluso. Grazie al premio di maggioranza regionale, la forza o coalizione vincente ottiene il <strong>60% dei seggi nel Consiglio Regionale</strong>.<br>
          ${isReelected
            ? `<div style="margin-top:6px; color:#34d399; font-weight:800;">✅ CONFERMA IN GIUNTA: ${winner.name} guida la Regione per il quinquennio ${curYear}–${curYear+5} (${newTermsServed}° mandato).</div>`
            : (sameCamp
              ? `<div style="margin-top:6px; color:#34d399; font-weight:800;">✅ CONTINUITÀ DI SCHIERAMENTO IN GIUNTA: ${winner.name} raccoglie il testimone dall'uscente ${oldGovName}!</div>`
              : `<div style="margin-top:6px; color:#fbbf24; font-weight:800;">⚡ RIBALTONE IN GIUNTA: ${winner.name} subentra all'uscente ${oldGovName}!</div>`)}
          <div style="margin-top:12px; display:flex; flex-direction:column; gap:8px;">
            ${scored.map((c, idx) => {
              const pt = game.parties.find(x => x.id === c.partyId);
              const pName = pt?.name || c.partyName || c.partyId.toUpperCase();
              const pShort = pt?.short || c.partyShort || c.partyId.toUpperCase();
              const pColor = pt?.color || c.color;
              return `<div style="background:var(--bg-2); border:1px solid ${idx===0?'var(--gold-bd)':'var(--border)'}; border-left:4px solid ${pColor}; border-radius:8px; padding:10px;">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px; gap:8px; flex-wrap:wrap;">
                  <strong>${idx===0?'🏆 ':''}${c.name} <span style="font-size:11.5px; color:${pColor};">(${pName} — ${pShort}${c.coalName ? ` • ${c.coalName}` : ''})</span></strong>
                  <span style="font-size:15px; font-weight:900; color:${idx===0?'#34d399':'var(--text)'};">${c.finalPct}%</span>
                </div>
                <div style="height:7px; background:#0f172a; border-radius:4px; overflow:hidden;">
                  <div style="height:100%; width:${c.finalPct}%; background:${pColor};"></div>
                </div>
              </div>`;
            }).join('')}
          </div>
        </div>
      `;
      const box = document.getElementById('mChoices');
      box.innerHTML = '';
      const okBtn = document.createElement('button');
      okBtn.className = 'btn-gold';
      okBtn.innerHTML = (winner.name === game.leader.name)
        ? `🏛️ Insedia la Nuova Giunta Regionale di ${regId} →`
        : `🏛️ Prendi atto dell'esito elettorale e insedia la Giunta →`;
      okBtn.onclick = () => { closeModal(); updateAllUI(); };
      box.appendChild(okBtn);
    }

export function regionalGovAction(regId, mode) {
      if (game.isImprisoned || game.isRetired) return;
      if (game.president.isPlayer && game.stateForm !== 'presidenziale') {
        notifyGame("❌ Prerogativa costituzionale:\nIl Capo dello Stato rappresenta l'unità nazionale e non interferisce nelle giunte regionali né designa candidati alle elezioni regionali!");
        return;
      }
      const gov = game.governors?.[regId] || INITIAL_GOVERNORS[regId];
      if (!gov) return;
      const p = getP();

      if (mode === 'pact') {
        if (game.ap < 16) { notifyGame("Servono 16 ⚡ per siglare un Patto Istituzionale col Governatore!"); return; }
        if (!useTurnAction(`reg_pact_${regId}`, `Patto Istituzionale in ${regId}`)) return;
        game.ap -= 16;
        gov.approval = Math.min(88, (gov.approval || 55) + 5);
        gov._approvalExact = gov.approval;
        if (!game.regOrg[regId]) game.regOrg[regId] = {};
        game.regOrg[regId][game.playerPartyId] = Math.min(100, (game.regOrg[regId][game.playerPartyId] || 50) + 3);
        game.govStability = Math.min(100, game.govStability + 2);
        addFeed(`🤝 <strong>Intesa STATO-REGIONE in ${regId.toUpperCase()}:</strong> Accordo su sanità e infrastrutture col Governatore <strong>${gov.name}</strong> (+5% Gradimento Governatore, +3 Radicamento in ${regId}).`, 'ok');
      } else if (mode === 'challenge_gov') {
        if (game.ap < 18) { notifyGame("Servono 18 ⚡ per lanciare un'offensiva politica contro la Giunta Regionale!"); return; }
        if (!useTurnAction(`reg_chal_${regId}`, `Inchiesta Politica sulla Giunta ${regId}`)) return;
        game.ap -= 18;
        gov.approval = Math.max(18, (gov.approval || 55) - 7);
        gov._approvalExact = gov.approval;
        if (!game.regOrg[regId]) game.regOrg[regId] = {};
        game.regOrg[regId][game.playerPartyId] = Math.min(100, (game.regOrg[regId][game.playerPartyId] || 50) + 3);
        addFeed(`⚡ <strong>Attacco alla giunta regionale (${regId.toUpperCase()}):</strong> ${game.leader.name} denuncia liste d'attesa e bilanci della Giunta di <strong>${gov.name}</strong> (-7% Gradimento Governatore, +3 Radicamento in ${regId})!`, 'cr');
      } else if (mode === 'propose_cand') {
        proposeRegionalCandidateModal(regId);
        return;
      }
      recalcPolls(true);
      updateAllUI();
    }

export function proposeRegionalCandidateModal(regId) {
      if (game.isRetired) {
        notifyGame("❌ ModalitÀ spettatore:\nSei ritirato dalla vita politica attiva e non puoi proporre candidature!");
        return;
      }
      if (game.president.isPlayer && game.stateForm !== 'presidenziale') {
        notifyGame("❌ Prerogativa costituzionale:\nIn qualità di Capo dello Stato sei super partes e non puoi designare o proporre candidati alla Presidenza di Regione!");
        return;
      }
      const gov = game.governors?.[regId] || INITIAL_GOVERNORS[regId];
      const p = getP();
      const isInd = (game.partyRole === 'independent' || p.id === 'ind');
      const myCoal = isInd ? 'none' : (p.coalId || 'none');

      // Direttiva A.3 (1.9.9) + Limite 2 mandati (1.9.9.1): Autocandidatura del giocatore Indipendente
      if (isInd) {
        const playerRegTerms = getRegionalTermsServedByPerson(game.leader.name, regId);
        if (playerRegTerms >= 2) {
          openModal(`🔒 Limite dei Due Mandati Raggiunto in ${regId}`,
            `<div style="font-size:13px; line-height:1.55; color:var(--text);">
              Hai già completato <strong>${playerRegTerms} mandati</strong> come Presidente della Regione <strong>${regId}</strong> (L. 165/2004).<br><br>
              Non puoi candidarti per un <strong>terzo mandato</strong> nella stessa Regione, né da Indipendente né tramite designazione di partito.<br>
              <em>Resta possibile candidarti in una Regione diversa, nel rispetto delle regole di incompatibilità istituzionale.</em>
            </div>`,
            [{ label: 'Ho capito', fn: closeModal }],
            { kind: 'info' }
          );
          return;
        }
        const block = getRegionalCandidacyBlockReason(game.leader.name, regId);
        if (block && !block.canResignBeforeRunning) {
          const msg = block.code === 'other_region_governor'
            ? `Sei già Presidente della Regione ${block.regId}: non puoi candidarti in un'altra Regione (${regId}) mentre sei in carica.`
            : `Ricopri già la carica incompatibile di ${block.officeLabel} e non puoi candidarti in ${regId}.`;
          notifyGame(`⛔ Candidatura non ammessa in ${regId.toUpperCase()}:\n${msg}`);
          return;
        }
        if (!isCandidateEligibleForGovernorship(game.leader.name, regId, { allowResignablePrompt: Boolean(block?.canResignBeforeRunning) })) {
          openModal(`🔒 Candidatura Non Ammessa in ${regId}`,
            `<div style="font-size:13px; line-height:1.55; color:var(--text);">Non risulti eleggibile alla Presidenza della Regione <strong>${regId}</strong> per limite di mandati (L. 165/2004) o incompatibilità vigente.</div>`,
            [{ label: 'Ho capito', fn: closeModal }],
            { kind: 'info' }
          );
          return;
        }
        const isNative = (game.leader.region === regId);
        const minPrest = isNative ? 38 : 48;
        if (getPoliticianReputation(game.leader) < Math.max(48, minPrest - 15)) {
          notifyGame(`❌ Reputazione insufficiente:\nPer correre da Indipendente in ${regId} serve almeno ${Math.max(48, minPrest - 15)}/100 di Reputazione (attuale: ${getPoliticianReputation(game.leader)}/100).`);
          return;
        }
        const plPol = ensurePlayerInPoliticians();
        const areaKey = classifyIndependentCompassArea(plPol);
        const areaLabel = areaKey === 'left' ? 'Indipendente di Sinistra' : (areaKey === 'right' ? 'Indipendente di Destra' : 'Indipendente di Centro');
        const confirmIndCand = () => {
          if (!game.governors[regId]) game.governors[regId] = { ...INITIAL_GOVERNORS[regId] };
          game.governors[regId].customCandidate = { polId: plPol.id, name: game.leader.name, partyId: 'ind', isIndependent: true, coalId: 'none', isManual: true, isDefault: false, isNative };
          recordPoliticianHistory(game.leader.name, `Candidato Indipendente alla Presidenza della Regione ${regId}`, 'Candidato Governatore');
          addFeed(`🗳️ <strong>Candidatura indipendente in ${regId.toUpperCase()}:</strong> <strong>${game.leader.name}</strong> (${areaLabel}) si candida alla Presidenza della Regione ${regId}!`, 'ok');
          closeModal();
          updateAllUI();
        };
        if (block && block.canResignBeforeRunning) {
          openModal(`⚠️ Carica Incompatibile: ${block.officeLabel}`,
            `<div style="font-size:13px; line-height:1.55; color:var(--text);">Ricopri l'incarico di <strong>${block.officeLabel}</strong>. Per candidarti da Indipendente in <strong>${regId}</strong> devi prima rassegnare le dimissioni (-3% Stabilità del Governo).</div>`,
            [
              { label: `📜 Dimettiti da ${block.officeLabel} e Candidati in ${regId}`, fn: () => { const resType = block.code === 'minister' ? 'minister' : (block.chamber === 'senate' ? 'senate' : 'chamber'); resignPlayerOffice(resType); game.govStability = Math.max(10, game.govStability - 3); confirmIndCand(); } },
              { label: `Annulla (Resta ${block.officeLabel})`, fn: closeModal }
            ]
          );
          return;
        }
        openModal(`🙋 Candidatura Indipendente alla Presidenza di ${regId}`,
          `<div style="font-size:13px; line-height:1.55; color:var(--text);">Corri come <strong>${areaLabel}</strong> (Bussola: ${getPoliticianCurrentCompass(plPol).ideoScore.toFixed(2)}/4.0) alle prossime elezioni regionali in <strong>${regId}</strong>.<br>• Radicamento: <strong>${isNative ? `🏡 Nativo di ${regId}` : `Fuori regione (${game.leader.region})`}</strong> • Reputazione: <strong>${getPoliticianReputation(game.leader)}/100</strong></div>`,
          [
            { label: `🗳️ Conferma Candidatura Indipendente in ${regId}`, fn: confirmIndCand },
            { label: `Annulla`, fn: closeModal }
          ]
        );
        return;
      }

      // PUNTO 1 (1.8.1) + Direttive A.1 & A.2 (1.9.8) + Limite 2 mandati (1.9.9.1): qualsiasi giocatore non Segretario (capocorrente o membro semplice)
      if (!isInd && game.partyRole !== 'secretary') {
        const playerRegTerms = getRegionalTermsServedByPerson(game.leader.name, regId);
        if (playerRegTerms >= 2) {
          openModal(`🔒 Limite dei Due Mandati Raggiunto in ${regId}`,
            `<div style="font-size:13px; line-height:1.55; color:var(--text);">
              Hai già completato <strong>${playerRegTerms} mandati</strong> come Presidente della Regione <strong>${regId}</strong> (L. 165/2004).<br><br>
              Non puoi candidarti per un <strong>terzo mandato</strong> nella stessa Regione, nemmeno chiedendo la designazione alla Segreteria di <strong>${p.short}</strong>.<br>
              <em>Resta possibile candidarti in una Regione diversa, nel rispetto delle regole di incompatibilità istituzionale.</em>
            </div>`,
            [{ label: 'Ho capito', fn: closeModal }],
            { kind: 'info' }
          );
          return;
        }
        const block = getRegionalCandidacyBlockReason(game.leader.name, regId);
        if (block && !block.canResignBeforeRunning) {
          const msg = block.code === 'other_region_governor'
            ? `Sei già Presidente della Regione ${block.regId}: non puoi candidarti alla guida di un'altra Regione (${regId}) mentre sei in carica.`
            : `Ricopri già la carica incompatibile di ${block.officeLabel} e non puoi candidarti alla Presidenza della Regione ${regId}.`;
          notifyGame(`⛔ Candidatura non ammessa in ${regId.toUpperCase()}:\n${msg}`);
          return;
        }
        if (!isCandidateEligibleForGovernorship(game.leader.name, regId, { allowResignablePrompt: Boolean(block?.canResignBeforeRunning) })) {
          openModal(`🔒 Limite dei Due Mandati Raggiunto in ${regId}`,
            `<div style="font-size:13px; line-height:1.55; color:var(--text);">Hai già svolto 2 mandati alla Presidenza della Regione <strong>${regId}</strong> (L. 165/2004) e non sei ricandidabile per un terzo mandato in questa Regione.</div>`,
            [{ label: 'Ho capito', fn: closeModal }],
            { kind: 'info' }
          );
          return;
        }
        const secName = p.leader;
        const isNative = (game.leader.region === regId);
        const submitMemberCandidacy = () => {
          const score = (isNative ? 40 : 12) + (getPoliticianReputation(game.leader) * 0.40) + (game.leader.internalSupport * 0.35);
          const accepted = score >= 50 || Math.random() * 100 < score;
          if (accepted) {
            if (!game.governors[regId]) game.governors[regId] = { ...INITIAL_GOVERNORS[regId] };
            game.governors[regId].customCandidate = { polId: 'player_leader_pol', name: game.leader.name, partyId: p.id, coalId: myCoal, isManual: true, isDefault: false, isNative };
            recordPoliticianHistory(game.leader.name, `Designato candidato ufficiale alla Presidenza della Regione ${regId} dalla Segreteria di ${p.short}`, 'Candidato Governatore');
            addFeed(`🏆 <strong>Candidatura accolta!</strong> Il Segretario <strong>${secName}</strong> (${p.short}) accoglie la tua richiesta e ti candida a <strong>Governatore della Regione ${regId}</strong>!`, 'ok');
            setTicker(`REGIONALI ${regId.toUpperCase()}: ${game.leader.name} candidato Governatore per ${p.short}!`);
            openModal(`🏆 Candidatura Ufficiale Accolta in ${regId}!`,
              `<div style="font-size:13px; line-height:1.55; color:var(--text);">
                La Segreteria Nazionale di <strong>${p.name}</strong> guidata da <strong>${secName}</strong> ha accolto la tua disponibilità!<br><br>
                Sei ufficialmente il <strong>Candidato Presidente della Regione ${regId}</strong> per le prossime elezioni regionali.
              </div>`,
              [{ label: "Ottimo, prepara la campagna regionale", fn: () => { closeModal(); updateAllUI(); } }]
            );
          } else {
            addFeed(`✋ <strong>Candidatura respinta:</strong> Il Segretario ${secName} ha respinto la tua autocandidatura per la Regione ${regId}: 'Il partito punta su dirigenti con altro profilo territoriale'.`);
            openModal(`✋ Autocandidatura Respinta dalla Segreteria di ${p.short}`,
              `<div style="font-size:13px; line-height:1.55; color:var(--text);">
                Il Segretario Nazionale <strong>${secName}</strong> non ha accolto la tua proposta di candidatura per la Regione <strong>${regId}</strong>.<br><br>
                • <strong>Motivazione politica:</strong> radicamento territoriale o peso interno della tua corrente ancora insufficienti. Rafforza la tua Reputazione e il sostegno nei circoli prima di riprovare!
              </div>`,
              [{ label: "Prendi atto", fn: () => { closeModal(); updateAllUI(); } }]
            );
          }
          updateAllUI();
        };

        // Direttiva A.2 (1.9.8): Se il giocatore è Ministro o Presidente di Camera/Senato, deve dimettersi esplicitamente PRIMA di candidarsi!
        if (block && block.canResignBeforeRunning) {
          document.getElementById('mTag').textContent = `INCOMPATIBILITÀ ISTITUZIONALE • REGIONE ${regId.toUpperCase()}`;
          openModal(`⚠️ Carica Incompatibile: ${block.officeLabel}`,
            `<div style="font-size:13px; line-height:1.55; color:var(--text);">
              Ricopri attualmente l'incarico di <strong>${block.officeLabel}</strong>.<br><br>
              Per candidarti alla Presidenza della Regione <strong>${regId}</strong> devi prima <strong>rassegnare ufficialmente le dimissioni</strong> dal tuo incarico nazionale:<br>
              • Conseguenze delle dimissioni anticipate: <strong>-3% Stabilità del Governo</strong>, <strong>-4% Soddisfazione Alleati</strong> e rimpasto immediato della tua carica.<br>
              • Una volta dimesso, la tua richiesta di candidatura sarà sottoposta al Segretario Nazionale <strong>${secName}</strong>.
            </div>`,
            [
              {
                label: `📜 Dimettiti da ${block.officeLabel} e Chiedi Candidatura in ${regId}`,
                fn: () => {
                  const resType = block.code === 'minister' ? 'minister' : (block.chamber === 'senate' ? 'senate' : 'chamber');
                  resignPlayerOffice(resType);
                  game.govStability = Math.max(10, game.govStability - 3);
                  if (p.id && game.allySatisfaction?.[p.id] !== undefined) {
                    game.allySatisfaction[p.id] = Math.max(15, game.allySatisfaction[p.id] - 4);
                  }
                  addFeed(`📜 <strong>Dimissioni per corsa regionale:</strong> <strong>${game.leader.name}</strong> lascia l'incarico di <strong>${block.officeLabel}</strong> per candidarsi alla Presidenza della Regione <strong>${regId}</strong> (-3% stabilità governo).`, 'ai');
                  submitMemberCandidacy();
                }
              },
              {
                label: `Annulla (Resta ${block.officeLabel})`,
                fn: closeModal
              }
            ]
          );
          return;
        }

        document.getElementById('mTag').textContent = `TAVOLO ELETTORALE • PROPOSTA CANDIDATURA IN ${regId.toUpperCase()}`;
        document.getElementById('mTitle').textContent = `🙋 Proponiti come Candidato Governatore in ${regId}`;
        document.getElementById('mBody').innerHTML = `
          <div style="font-size:13px; line-height:1.55; color:var(--text);">
            In qualità di <strong>semplice membro di partito</strong> in <strong>${p.name}</strong>, la designazione ufficiale dei candidati spetta statutariamente al <strong>Segretario Nazionale ${secName}</strong>.<br><br>
            Puoi avanzare la <strong>richiesta di candidatura personale</strong> alla segreteria per guidare la coalizione alle prossime <strong>Elezioni Regionali in ${regId}</strong>.<br>
            • Tuo Radicamento: <strong>${isNative ? `🏡 Nativo di ${regId} (+Bonus Radicamento +4.5% alle Urne)` : `Fuori regione (residente in ${game.leader.region})`}</strong><br>
            • Reputazione: <strong>${getPoliticianReputation(game.leader)}/100</strong> • Sostegno Interno: <strong>${game.leader.internalSupport}%</strong><br><br>
            Il Segretario <strong>${secName}</strong> valuterà se accogliere la tua autocandidatura.
          </div>
        `;
        const box = document.getElementById('mChoices');
        box.innerHTML = '';

        const btnProp = document.createElement('button');
        btnProp.className = 'm-btn';
        btnProp.innerHTML = `<strong>🙋 Chiedi l'Accettazione della Candidatura al Segretario ${secName}</strong><span>Sottoponi il tuo profilo alla Segreteria Nazionale per correre in ${regId}</span>`;
        btnProp.onclick = submitMemberCandidacy;
        box.appendChild(btnProp);

        const btnBack = document.createElement('button');
        btnBack.className = 'm-btn';
        btnBack.innerHTML = `<strong>Rinuncia</strong><span>Non avanzare richieste di candidatura per ${regId}</span>`;
        btnBack.onclick = closeModal;
        box.appendChild(btnBack);
        openModal();
        return;
      }

      // PUNTO 6 (1.8.1): Se sei Segretario Nazionale:
      // - Candidabili SOLO membri del PROPRIO partito (NON di altri partiti della coalizione!)
      // - In nessun caso può essere candidato un Segretario di Partito (inclusi te stesso o segretari di altri partiti)!
      const allPartySecNames = new Set((game.parties || []).map(pt => normPolName(pt.leader)));
      const playerPolForInd = isInd ? ensurePlayerInPoliticians() : null;
      const candidates = (isInd
        ? [
            ...(playerPolForInd && isCandidateEligibleForGovernorship(playerPolForInd, regId) ? [playerPolForInd] : []),
            ...POLITICIANS.filter(pol => getEffectivePoliticianPartyId(pol) === 'tech' && pol.region === regId && isPoliticianActive(pol, { excludePlayer: true }) && isCandidateEligibleForGovernorship(pol, regId))
          ]
        : POLITICIANS.filter(pol => {
            if (getEffectivePoliticianPartyId(pol) !== p.id) return false;
            if (!isPoliticianActive(pol)) return false;
            const pNameNorm = normPolName(pol.name);
            if (allPartySecNames.has(pNameNorm)) return false;
            if (pNameNorm === normPolName(p.leader)) return false;
            if (!isCandidateEligibleForGovernorship(pol, regId)) return false;
            const off = getPersonCurrentOffice(pol);
            return (!off || off === `Presidente della Regione ${regId}`);
          })
      ).sort((a, b) => {
        const aNat = a?.region === regId ? 1 : 0;
        const bNat = b?.region === regId ? 1 : 0;
        if (bNat !== aNat) return bNat - aNat; // Preferenza assoluta ai radicati!
        return ((b?.comp || 75) + getPoliticianReputation(b)) - ((a?.comp || 75) + getPoliticianReputation(a));
      });

      document.getElementById('mTag').textContent = `TAVOLO ELETTORALE • CANDIDATURA REGIONE ${regId.toUpperCase()}`;
      document.getElementById('mTitle').textContent = `🏛️ Designa il Candidato Governatore per ${p.short} in ${regId}`;
      document.getElementById('mBody').innerHTML = `
        <div style="font-size:13px; line-height:1.5;">
          In qualità di <strong>Segretario Nazionale di ${p.name}</strong>, scegli il candidato ufficiale del tuo partito per le prossime <strong>Elezioni Regionali in ${regId}</strong> (scadenza naturale: <strong>${gov?.nextElectionYear || 2028}</strong>).<br>
          • <strong>Regola Costituzionale:</strong> I candidati possono appartenere esclusivamente al tuo partito (<strong>${p.short}</strong>). I Segretari Nazionali di partito non possono candidarsi a Governatore.<br>
          • <em>I dirigenti nativi di ${regId} godono del <strong>Bonus Radicamento Nativo (+4.5%)</strong> alle urne!</em>
        </div>
      `;
      const box = document.getElementById('mChoices');
      box.innerHTML = '';
      if (candidates.length === 0) {
        // Direttiva B.2 (1.9.8): Eliminazione del soft-lock — 3 vie d'uscita concrete quando nessun quadro libero è disponibile
        const notice = document.createElement('div');
        notice.style.cssText = 'padding:10px; margin-bottom:8px; border-radius:8px; background:var(--bg-2); border:1px solid var(--bd); color:var(--muted); font-size:12.5px;';
        notice.innerHTML = `Nessun quadro libero di <strong>${p.short}</strong> disponibile al momento in ${regId} (tutti i dirigenti eleggibili sono già impegnati in cariche incompatibili o al limite dei 2 mandati). Scegli una delle seguenti opzioni:`;
        box.appendChild(notice);

        const btnGen = document.createElement('button');
        btnGen.className = 'm-btn';
        btnGen.style.borderColor = '#10b981';
        btnGen.innerHTML = `<strong>✨ Promuovi e Designa un Nuovo Quadro Territoriale in ${regId}</strong><span>Recluta un amministratore radicato in ${regId} (${isInd ? 'profilo civico' : `di ${p.short}`}) con Bonus Radicamento +4.5% e candidalo subito</span>`;
        btnGen.onclick = () => {
          const targetPid = isInd ? 'tech' : p.id;
          const fresh = generateNewPolitician(targetPid, { pushToRoster: true, region: regId, minAge: 36, maxAge: 58 });
          fresh.role = isInd ? `Candidato Civico ${regId}` : `Quadro Regionale ${p.short}`;
          invalidatePoliticianCache();
          if (!game.governors[regId]) game.governors[regId] = { ...INITIAL_GOVERNORS[regId] };
          game.governors[regId].customCandidate = { polId: fresh.id, name: fresh.name, partyId: isInd ? 'ind' : p.id, coalId: myCoal, isManual: true, isDefault: false, isNative: true };
          recordPoliticianHistory(fresh.name, `Promosso dai circoli territoriali e designato candidato Governatore in ${regId}`, 'Candidato Governatore');
          addFeed(`🗳️ <strong>Nuovo volto in ${regId.toUpperCase()}:</strong> <strong>${p.short}</strong> promuove il quadro territoriale <strong>${fresh.name}</strong> come candidato ufficiale alla Presidenza della Regione ${regId}!`, 'ok');
          closeModal();
          updateAllUI();
        };
        box.appendChild(btnGen);

        const btnDefer = document.createElement('button');
        btnDefer.className = 'm-btn';
        btnDefer.innerHTML = `<strong>⏳ Rinvia la Designazione</strong><span>Chiudi la finestra senza designare ora (potrai riprovare prima delle urne)</span>`;
        btnDefer.onclick = closeModal;
        box.appendChild(btnDefer);

        const btnRenounce = document.createElement('button');
        btnRenounce.className = 'm-btn';
        btnRenounce.style.borderColor = '#ef4444';
        btnRenounce.innerHTML = `<strong>🏳️ Rinuncia a Presentare un Candidato Proprio in ${regId}</strong><span>Ritira la candidatura diretta di ${p.short} per questa tornata regionale (-2% radicamento locale)</span>`;
        btnRenounce.onclick = () => {
          if (!game.governors[regId]) game.governors[regId] = { ...INITIAL_GOVERNORS[regId] };
          game.governors[regId].customCandidate = null;
          game.governors[regId].renouncedByPartyId = isInd ? 'ind' : p.id;
          if (!isInd && game.regOrg?.[regId]?.[p.id] !== undefined) {
            game.regOrg[regId][p.id] = Math.max(10, game.regOrg[regId][p.id] - 2);
          }
          addFeed(`🏳️ <strong>RINUNCIA IN ${regId.toUpperCase()}:</strong> <strong>${p.short}</strong> rinuncia a presentare un proprio candidato Governatore alle prossime regionali in ${regId}.`, 'ai');
          closeModal();
          updateAllUI();
        };
        box.appendChild(btnRenounce);
      } else {
        candidates.slice(0, 10).forEach(cand => {
          const isNative = (cand.region === regId);
          const btn = document.createElement('button');
          btn.className = 'm-btn';
          btn.innerHTML = `<strong>👤 ${cand.name} (${p.short}) ${isNative ? '🏡 [Radicato in ' + regId + ' +4.5%]' : ''}</strong><span>Competenza: ${cand.comp || 82} • Reputazione: ${getPoliticianReputation(cand)} • ${cand.role || 'Quadro Regionale'}</span>`;
          btn.onclick = () => {
            if (!game.governors[regId]) game.governors[regId] = { ...INITIAL_GOVERNORS[regId] };
            game.governors[regId].customCandidate = { polId: cand.id, name: cand.name, partyId: isInd ? 'ind' : p.id, coalId: myCoal, isManual: true, isDefault: false, isNative };
            recordPoliticianHistory(cand.name, `Designato candidato ufficiale del partito alla Presidenza della Regione ${regId}`, 'Candidato Governatore');
            addFeed(`🗳️ <strong>CANDIDATURA IN ${regId.toUpperCase()}:</strong> <strong>${cand.name}</strong> è il candidato ufficiale di <strong>${p.short}</strong> alla Presidenza della Regione ${regId}!`, 'ok');
            closeModal();
            updateAllUI();
          };
          box.appendChild(btn);
        });
        const btnCancel = document.createElement('button');
        btnCancel.className = 'm-btn';
        btnCancel.innerHTML = `<strong>Annulla / Chiudi</strong><span>Mantieni l'attuale assetto per ${regId}</span>`;
        btnCancel.onclick = closeModal;
        box.appendChild(btnCancel);
      }
      openModal();
    }

    // =========================================================================
    // TAB 10: EMICICLO MONTECITORIO (SINISTRA A SINISTRA, DESTRA A DESTRA) & QUIRINALE
    // =========================================================================

export function quirinaleAudienceAction() {
      if (game.ap < 15) { notifyGame("Servono 15 ⚡!"); return; }
      if (!useTurnAction('quirinale_audience', 'Udienza al Quirinale')) return;
      game.ap -= 15;
      game.president.trust = Math.min(100, game.president.trust + 8);
      addFeed(`🏛️ Colloquio cordiale al Quirinale col Presidente <strong>${game.president.name}</strong> (+8% Fiducia Istituzionale).`);
      updateAllUI();
    }

    /* PUNTO 9 (v6.2): AZIONI COSTITUZIONALI QUANDO IL GIOCATORE È ELETTO PRESIDENTE DELLA REPUBBLICA */
export function quirinalePlayerAction(mode) {
      if (!game.president.isPlayer || game.isImprisoned) return;
      if (mode === 'moral_suasion') {
        if (game.ap < 15) { notifyGame("Servono 15 ⚡!"); return; }
        if (!useTurnAction('q_moral', 'Monito del Quirinale')) return;
        game.ap -= 15;
        adjustPlayerReputation(2, 'Monito del Capo dello Stato');
        game.govStability = Math.min(100, game.govStability + 8);
        game.spread = Math.max(60, game.spread - 6);
        addFeed(`👑 <strong>Monito del presidente della Repubblica:</strong> Dal Quirinale il Presidente <strong>${game.leader.name}</strong> richiama le forze politiche alla coesione nazionale (+2 Reputazione, +8% Stabilità, -6 pt Spread)!`, 'ok');
      } else if (mode === 'remand') {
        if (game.ap < 20) { notifyGame("Servono 20 ⚡!"); return; }
        if (!useTurnAction('q_remand', 'Rinvio Legge')) return;
        game.ap -= 20;
        game.president.trust = Math.min(100, game.president.trust + 8);
        adjustPlayerReputation(2, 'Rinvio legge alle Camere');
        addFeed(`⚖️ <strong>Rinvio alle camere ex art. 74 cost.:</strong> Il Capo dello Stato <strong>${game.leader.name}</strong> rifiuta la firma di una norma priva di copertura finanziaria e la rinvia con messaggio motivato al Parlamento (+8% Fiducia Colle, +2 Reputazione)!`, 'ok');
      } else if (mode === 'consult') {
        // PUNTO 17 (1.9): Nella Repubblica Parlamentare il Presidente della Repubblica NON può ordinare rimpasti arbitrari quando il Governo gode della piena fiducia!
        if (game.stateForm === 'presidenziale') {
          if (game.ap < 25) { notifyGame("Servono 25 ⚡!"); return; }
          if (!useTurnAction('q_consult', 'Rimpasto Gabinetto Presidenziale')) return;
          game.ap -= 25;
          openManualGovernmentFormationModal(game.parties.filter(x => x.inGov && x.seats > 0), game.currentPM, game.currentGovCoalId);
          return;
        }
        const govSeatsNow = game.parties.filter(pt => pt.inGov).reduce((s, pt) => s + pt.seats, 0);
        if (govSeatsNow >= 201 && game.govStability > 38) {
          notifyGame(`❌ LIMITE COSTITUZIONALE DEL QUIRINALE (Artt. 92 e 94 Cost.):\n` +
                `Nella Repubblica Parlamentare il Presidente della Repubblica NON può imporre un rimpasto ministeriale a un Governo che gode della piena fiducia delle Camere (${govSeatsNow}/400 seggi, Stabilità: ${game.govStability}%)!\n\n` +
                `Il Capo dello Stato può rinviare il Governo alle Camere per una verifica di fiducia solo quando l'Esecutivo entra in crisi politica (Stabilità <= 38% o perdita della maggioranza di 201 seggi).`);
          return;
        }
        if (game.ap < 25) { notifyGame("Servono 25 ⚡!"); return; }
        if (!useTurnAction('q_consult', 'Rinvio Governo alle Camere per Verifica')) return;
        game.ap -= 25;
        const survived = govSeatsNow >= 201 && Math.random() < (0.35 + game.govStability * 0.01);
        if (survived) {
          game.govStability = Math.min(78, game.govStability + 14);
          addFeed(`🏛️ <strong>Parlamentarizzazione della crisi:</strong> Su invito del Capo dello Stato ${game.leader.name}, il Governo ${game.currentPM} si presenta alle Camere e ottiene la fiducia (+14% Stabilità)!`, 'ok');
          openModal(`⚖️ Verifica Parlamentare Superata dal Governo ${game.currentPM}`,
            `<div style="font-size:13px; line-height:1.55; color:var(--text);">
              Hai convocato il Presidente del Consiglio <strong>${game.currentPM}</strong> al Quirinale invitandolo a parlamentarizzare la crisi davanti alle Camere.<br><br>
              La maggioranza (${govSeatsNow} deputati) ha ricompattato i ranghi votando la fiducia: la <strong>Stabilità risale al ${game.govStability}%</strong>.
            </div>`,
            [{ label: "Prendi atto dal Colle", fn: () => { closeModal(); updateAllUI(); } }]
          );
        } else {
          const fallen = game.currentPM;
          const wasTech = !!game.isTechnicalGov;
          game.govStability = 0;
          recordOutgoingPremierForCabinetBan(fallen, 'Mancata fiducia nella parlamentarizzazione della crisi');
          recordInstitutionalMemory({
            polId: wasTech ? (game.technocratPM || null) : null,
            name: cleanPolDisplayName(fallen),
            partyId: wasTech ? 'tech' : null,
            kind: wasTech ? 'tech_pm_term_ended' : 'gov_collapse_pm',
            cooldownDays: wasTech ? 1460 : 365,
            reason: `Mancata fiducia in Aula dopo rinvio del Quirinale`
          });
          addFeed(`💥 <strong>Il governo ${fallen.toUpperCase()} cade in aula:</strong> Rinviato alle Camere dal Presidente ${game.leader.name}, il governo non ottiene la fiducia e rassegna le dimissioni al Quirinale!`, 'cr');
          openQuirinaleCrisisConsultationsModal(fallen, wasTech, { coalitionBroken: true, noConfidencePassed: true });
        }
        updateAllUI();
        return;
      } else if (mode === 'dissolve') {
        if (game.ap < 35) { notifyGame("Servono 35 ⚡!"); return; }
        // Punto 2: Limiti costituzionali Art. 88 Cost.
        if (isSemestreBianco()) {
          notifyGame("❌ IMPEDIMENTO COSTITUZIONALE (Art. 88 comma 2 Cost.):\n" +
                "Il Presidente della Repubblica non può sciogliere le Camere negli ultimi 6 mesi del suo mandato presidenziale (Semestre Bianco), salvo che essi coincidano in tutto o in parte con gli ultimi 6 mesi della legislatura!");
          return;
        }
        const govSeats = game.parties.filter(p => p.inGov).reduce((s,p) => s + p.seats, 0);
        if (govSeats >= 201 && game.govStability > 40) {
          notifyGame(`❌ PREROGATIVA COSTITUZIONALE:\n` +
                `Il Governo in carica gode del sostegno di una maggioranza parlamentare solida (${govSeats} seggi su 400, Stabilità: ${game.govStability}%).\n` +
                `Il Presidente della Repubblica non può sciogliere arbitrariamente un Parlamento che esprime un Esecutivo con la piena fiducia delle Camere!\n` +
                `Lo scioglimento anticipato è un potere di garanzia che presuppone una paralisi parlamentare o una crisi insanabile.`);
          return;
        }
        if (!useTurnAction('q_dissolve', 'Scioglimento delle Camere')) return;
        game.ap -= 35;
        startElectoralCampaign(`Decreto di scioglimento anticipato delle Camere firmato dal Presidente della Repubblica ${game.leader.name}!`);
        return;
      }
      updateAllUI();
    }

    /* PUNTO 22: AZIONI DI ESILIO ESTERO PER IL GIOCATORE LATITANTE / RIFUGIATO */
export function exileAction(mode) {
      if (!game.inExile) return;
      if (mode === 'broadcast') {
        if (game.ap < 15) { notifyGame("Servono 15 ⚡!"); return; }
        if (!useTurnAction('exile_broadcast', 'Comizio Clandestino')) return;
        game.ap -= 15;
        adjustPlayerReputation(1, 'Comunicato dall'esilio');
        if (game.isDictatorship) game.revoltRisk = Math.min(98, game.revoltRisk + 8);
        addFeed(`📻 <strong>Comunicato clandestino DALL'ESTERO:</strong> Da <strong>${game.exileHost || 'esilio estero'}</strong>, <strong>${game.leader.name}</strong> trasmette un discorso a reti unificate via web (+1 Reputazione${game.isDictatorship? ', +8% Rischio Rivolta in Italia': ''})!`, 'ok');
      } else if (mode === 'diaspora') {
        if (game.funds >= MAX_PERSONAL_FUNDS_K) { notifyGame("Hai già raggiunto il tetto massimo di € 500.000 (€ 500k): nuovi introiti verrebbero assorbiti dalle spese correnti."); return; }
        if (game.ap < 18) { notifyGame("Servono 18 ⚡!"); return; }
        if (!useTurnAction('exile_diaspora', 'Raccolta Fondi Diaspora')) return;
        game.ap -= 18;
        const _dRes = applyFundsDelta(40, { source: "Raccolta diaspora", notifyOnCap: true, feedFn: addFeed });
        addFeed(`💰 <strong>Sostegno della diaspora:</strong> Entrano <strong>€ ${_dRes.applied}k</strong> nelle casse della tua causa${_dRes.overflow > 0 ? " (tetto € 500k raggiunto)" : ""}!`, 'ok');
      } else if (mode === 'diplomacy') {
        if (game.ap < 22) { notifyGame("Servono 22 ⚡!"); return; }
        if (!useTurnAction('exile_diplomacy', 'Udienza Diplomatica')) return;
        game.ap -= 22;
        adjustPlayerReputation(2, 'Udienza diplomatica dall'esilio');
        const host = (game.exileHost || '').includes('Russia') ? 'russia' : ((game.exileHost || '').includes('Pechino') ? 'china' : 'usa');
        if (game.foreignRels[host]) game.foreignRels[host] = Math.min(100, game.foreignRels[host] + 12);
        addFeed(`🏛️ <strong>Incontro al vertice internazionale:</strong> I vertici governativi di <strong>${game.exileHost || 'Paese Ospitante'}</strong> ti accolgono con gli onori di leader d’opposizione (+2 Reputazione, +12 Relazione diplomatica)!`);
      } else if (mode === 'amnesty') {
        if (game.ap < 35) { notifyGame("Servono 35 ⚡!"); return; }
        if (game.president.trust < 60 && getPoliticianReputation(game.leader) < 60) {
          notifyGame(`❌ Istanza D'AMNISTIA non accolta:\nServono almeno il 60% di Fiducia al Colle (attuale: ${game.president.trust}%) o 60/100 di Reputazione (attuale: ${getPoliticianReputation(game.leader)}/100) per la riabilitazione.`);
          return;
        }
        if (!useTurnAction('exile_amnesty', 'Istanza di Amnistia al Quirinale')) return;
        game.ap -= 35;
        game.inExile = false;
        game.exileHost = null;
        adjustPlayerReputation(3, 'Amnistia e riabilitazione');
        addFeed(`🕊️ <strong>Decreto di amnistia e riabilitazione:</strong> Il Presidente ${game.president.name} firma il decreto di amnistia e riabilitazione costituzionale! <strong>${game.leader.name}</strong> torna liberamente in Italia e può riprendere l'attività politica parlamentare!`, 'ok');
        setTicker(`Rientro DALL'ESILIO: Amnistia per ${game.leader.name}, rientro trionfale in Italia!`);
      }
      updateAllUI();
    }

    // =========================================================================

// =========================================================================
// HELPER METHODS PER VERIFICA E REGOLAZIONE REGOLE 1.8
// =========================================================================

export function isEligibleForPremier(name) {
  if (name === game.leader.name && (game.premierTermsServed || 1) >= 2 && game.currentPM === name) {
    return false;
  }
  return true;
}

export function isEligibleForPresident(polOrName) {
  if (!polOrName) return false;
  const isPl = (polOrName === 'player_leader_pol') || isPlayerPolitician(polOrName);
  if (isPl) {
    if (game.isDead || game.isRetired || game.isImprisoned || game.inExile) return false;
    return getPoliticianAge(game.leader) >= 50;
  }
  const polObj = (typeof polOrName === 'object')
    ? (POLITICIANS.find(x => (polOrName.id && x.id === polOrName.id) || (polOrName.name && normPolName(x.name) === normPolName(polOrName.name))) || polOrName)
    : (POLITICIANS.find(x => x.id === polOrName || normPolName(x.name) === normPolName(polOrName)) || null);
  if (polObj?.isDeceased) return false;
  if (polObj?.isRetiredPol && !polObj?.isStatesperson && normPolName(polObj.name) !== normPolName(game.president?.name)) return false;
  const ageVal = getPoliticianAge(polObj || polOrName);
  if (ageVal < 50) return false;
  if (game.imprisonedLeader && normPolName(game.imprisonedLeader) === normPolName(polObj?.name || polOrName)) return false;
  return true;
}

export function isCandidateEligibleForGovernorship(polOrName, regId, opts = {}) {
  if (!polOrName) return false;
  const isObj = typeof polOrName === 'object';
  const polObj = isObj
    ? (POLITICIANS.find(x => (polOrName.id && x.id === polOrName.id) || (polOrName.polId && x.id === polOrName.polId) || normPolName(x.name) === normPolName(polOrName.name)) || null)
    : getPoliticianById(polOrName);
  const cId = polObj?.id || (isObj ? (polOrName.id || polOrName.polId || null) : null);
  const cNorm = normPolName(isObj ? polOrName.name : (polObj?.name || polOrName));
  if (!cNorm) return false;

  if (isPlayerPolitician(polObj || polOrName)) {
    if (game.isDead || game.isRetired || game.isImprisoned) return false;
  } else if (polObj && !isPoliticianActive(polObj)) {
    return false;
  }

  // Direttiva A.1 & A.2 (1.9.8): Incompatibilità assoluta con presidenza di altra regione, ministero, premierato, presidenza Camere, Quirinale o segreteria
  if (!opts.allowResignablePrompt) {
    const block = getRegionalCandidacyBlockReason(polObj || polOrName, regId);
    if (block) return false;
  }

  if (getRegionalTermsServedByPerson(polObj || polOrName, regId) >= 2) {
    return false;
  }

  const gov = game.governors?.[regId] || INITIAL_GOVERNORS[regId];
  if (gov) {
    const isCurrentIncumbent = Boolean((cId && gov.polId && cId === gov.polId) || (gov.name && normPolName(gov.name) === cNorm));
    if (isCurrentIncumbent && (gov.termsServed || 1) >= 2) {
      return false;
    }
    const isResignedTermLimited = Boolean(
      (cId && gov.termLimitedPolId && cId === gov.termLimitedPolId) ||
      (gov.termLimitedPolNorm && gov.termLimitedPolNorm === cNorm)
    );
    if (isResignedTermLimited) {
      return false;
    }
  }
  return true;
}

export function getQuirinaleQuorum(ballotNum, totalElectors = 458) {
  const n = Math.max(1, Number(totalElectors) || 458);
  return ballotNum <= 3 ? Math.ceil((n * 2) / 3) : (Math.floor(n / 2) + 1);
}

export function calculateRegionalCandidateBonus(candidate, regId) {
  return (candidate && candidate.region === regId) ? 4.5 : 0;
}

export function buildReferendumQuestionText(law, targetIdx) {
  const opt = law?.options?.find(o => o.idx === targetIdx) || law?.options?.[0] || { status: 'Riforma', label: 'Nuova norma' };
  const curIdx = game.lawStates[law?.id] ?? law?.currentIdx ?? 0;
  const curOpt = law?.options?.find(o => o.idx === curIdx) || law?.options?.[0] || { status: 'Vigente', label: 'Norma in vigore' };
  return {
    yesMeaning: `Introduce la riforma: "${opt.status}" — ${opt.label}`,
    noMeaning: `Mantiene la normativa attuale: "${curOpt.status}" — ${curOpt.label}`
  };
}

export function applyReferendumDefeatShock() {
  game.govStability = Math.max(0, game.govStability - 18);
  game.spread = Math.min(450, game.spread + 9);
}

export function calcRevoltRisk() {
  const p = getP();
  const outlawedCount = game.outlawedParties ? game.outlawedParties.length : 0;
  if (game.isDictatorship) {
    const baseRevolt = outlawedCount * 6.5 + (100 - (p?.poll || 20)) * 0.25;
    return Math.max(game.revoltRisk || 0, Math.min(100, Math.round(baseRevolt)));
  }
  return game.revoltRisk || 0;
}

export function challengeLeadershipInternal() {
  const p = getP();
  if (!p || p.id === 'ind') return { won: false, reason: 'Non appartieni a un partito strutturato.' };
  const turnsSinceLastCong = game.turn - (game.lastCongressTurn || -365);
  if (turnsSinceLastCong < 52) {
    return { won: false, reason: 'Congresso celebrato di recente: cooldown di 52 settimane / 1 anno attivo.' };
  }
  const incumbentTrust = p.leaderTrust || 75;
  const isEntrenched = ['Matteo Salvini', 'Giorgia Meloni', 'Giuseppe Conte', 'Elly Schlein'].includes(p.leader);
  const incumbentPower = incumbentTrust + (isEntrenched ? 35 : 15);
  const challengerPower = (game.leader.internalSupport || 50) * 0.65 + getPoliticianReputation(game.leader) * 0.35;
  const won = challengerPower > incumbentPower;
  return { won, challengerPower, incumbentPower, reason: won ? 'Mozione vincente.' : 'Mozione respinta dai delegati.' };
}

export function triggerAiPoliticianDefection() {
  const eligibleParties = game.parties.filter(p => p.id !== 'ind' && p.seats >= 0);
  if (eligibleParties.length < 2) return false;

  // Scegli un partito di provenienza in crisi di coesione o calo consensi
  const fromParties = eligibleParties.filter(p => (p.cohesion || 75) <= 65 || p.poll < (p.initialPoll || p.poll));
  const fromParty = fromParties.length > 0 ? fromParties[Math.floor(Math.random() * fromParties.length)] : eligibleParties[Math.floor(Math.random() * eligibleParties.length)];

  const fromPols = POLITICIANS.filter(p => p.partyId === fromParty.id && !p.isPlayer && !p.isRetiredPol && !p.isDeceased && !getPersonCurrentOffice(p));
  if (fromPols.length === 0) return false;

  const pol = fromPols[Math.floor(Math.random() * fromPols.length)];
  const polIdeo = pol.compass?.ideoScore ?? getPartyIdeoScore(fromParty);

  // Trova partiti di destinazione compatibili per distanza ideologica (<= 0.8 pt) ed esclusione estremi opposti
  const compatibleDestParties = eligibleParties.filter(dest => {
    if (dest.id === fromParty.id) return false;
    const destIdeo = getPartyIdeoScore(dest);
    if (Math.abs(destIdeo - polIdeo) > 0.8) return false;
    // PUNTI 5 & 10 (1.8.1): Esclusione categorica tra estremi opposti (CasaPound/FN non possono andare a Sinistra/Comunisti e viceversa)
    if (polIdeo >= 3.2 && destIdeo <= 2.2) return false;
    if (polIdeo <= 0.8 && destIdeo >= 1.8) return false;
    return true;
  });

  if (compatibleDestParties.length === 0) return false;

  // Score bilanciato per affinità ideologica, coesione e saturazione (1.9.4: penalizza partiti già saturi >28% o logorati)
  const scoreDest = (dest) => {
    const ideoAff = (1 - Math.abs(getPartyIdeoScore(dest) - polIdeo)) * 40;
    const cohBonus = ((dest.cohesion || 75) >= 55 ? 12 : -15);
    const satPenalty = (dest.poll || 0) > 28 ? -((dest.poll - 28) * 2.5) : 0;
    const momentum = (dest.poll || 0) >= (dest.initialPoll || dest.poll) ? 8 : -4;
    return ideoAff + cohBonus + satPenalty + momentum + (Math.random() * 14);
  };
  compatibleDestParties.sort((a, b) => scoreDest(b) - scoreDest(a));
  const toParty = compatibleDestParties[0];

  // Se la destinazione è il partito del giocatore e il giocatore è Segretario, apri la richiesta formale
  if (toParty.id === game.playerPartyId && game.partyRole === 'secretary' && !document.getElementById('modalBg')?.classList.contains('open')) {
    openDefectionOfferModal(pol, fromParty, toParty);
    return true;
  }

  // Transfughismo IA universale rigorosamente a somma zero (1.9.4)
  pol.partyId = toParty.id;
  if (!game.politicianPartyMap) game.politicianPartyMap = {};
  game.politicianPartyMap[pol.id] = toParty.id;
  {
    const t2d = computeStancesCompass2D(toParty.stances);
    const c = getPoliticianCurrentCompass(pol);
    shiftPoliticianCompass(pol, (t2d.economic - c.economic) * 0.20, (t2d.social - c.social) * 0.20, `Adesione a ${toParty.short}`, { maxStep: 0.22, anchorPlasticity: 0.35 });
  }

  const transfer = Math.min(0.12, Math.max(0.03, (fromParty.poll || 1) * 0.025));
  applyPersistentPollDelta(game, toParty.id, transfer);
  applyPersistentPollDelta(game, fromParty.id, -transfer);
  toParty.cohesion = Math.max(20, (toParty.cohesion || 80) - 2);

  // PUNTO 7 (1.8.1) & 1.9.7: Se chi lascia era Segretario, il vecchio partito elegge un nuovo Segretario maturo
  if (fromParty.leader === pol.name) {
    const newLead = selectBestPartyLeaderCandidate(fromParty.id, {
      excludeNames: [pol.name],
      role: 'secretary',
      fallbackGenerator: (pid, o) => generateNewPolitician(pid, o)
    }) || generateNewPolitician(fromParty.id, { pushToRoster: true, minAge: 42, maxAge: 58 });
    fromParty.leader = newLead.name;
    fromParty.leaderAge = getPoliticianAge(newLead);
    reconcilePlayerPartyLeadership(fromParty);
    syncPartyNameWithLeader(fromParty, newLead.name);
    recordPoliticianHistory(newLead.name, `Eletto nuovo Segretario Nazionale di ${fromParty.short} in seguito all'addio di ${pol.name}`, `Segretario Nazionale ${fromParty.short}`);
  }

  // GARANZIA 20 REGIONI (1.9.5): copre immediatamente eventuale regione scoperta nel vecchio partito
  ensurePartyRegionalCoverage(fromParty.id);

  recordPoliticianPartyChange(pol, toParty.id, `Passaggio da ${fromParty.short} a ${toParty.short}`);
  addFeed(`🔄 <strong>Transfughismo a Montecitorio:</strong> <strong>${pol.name}</strong> lascia <strong>${fromParty.name}</strong> e passa a <strong>${toParty.name} (${toParty.short})</strong>!`);
  setTicker(`TRANSFUGHI: ${pol.name} (${fromParty.short}) passa a ${toParty.short}!`);

  recalcPolls(true);
  updateAllUI();
  return true;
}

export function checkAiPartySplit(p) {
  if (!p || (p.cohesion || 75) > 45 || !p.wingLeader || p.poll < 6.5 || game.parties.length >= 22) {
    return false;
  }
  executePartySplit(p, false);
  return true;
}


/* Calcolo target 2D coerente con la convenzione assi (sociale negativo = progressista/europeista, positivo = conservatore/sovranista) per voti referendari — 1.9.9.2 */
export function computeReferendumVoteCompassTarget(ref, choice, currentCompass = null) {
  const cur = currentCompass || getPoliticianCurrentCompass(ensurePlayerInPoliticians());
  if (!ref) return { targetE: cur.economic, targetS: cur.social, kContra: 0.14, kOut: 0.10, maxStep: 0.18 };

  // Referendum su trattati (Italexit / Uscita NATO):
  // Nota quesito in gioco: 'yes' = Uscita dal trattato, 'no' = Permanenza nel trattato.
  // Convenzione assi (correzione Kairo): sociale negativo = progressista/europeista; sociale positivo = conservatore/sovranista.
  if (ref.kind === 'treaty' || ref.treatyType === 'eu' || ref.treatyType === 'nato') {
    if (ref.treatyType === 'eu') {
      const isProEU = ref.isProTreatyYes ? (choice === 'yes') : (choice === 'no');
      return isProEU
        ? { targetE: 0.15, targetS: -1.05, kContra: 0.15, kOut: 0.11, maxStep: 0.20 }
        : { targetE: -0.15, targetS: 1.35, kContra: 0.15, kOut: 0.11, maxStep: 0.20 };
    }
    if (ref.treatyType === 'nato') {
      const isProNATO = ref.isProTreatyYes ? (choice === 'yes') : (choice === 'no');
      return isProNATO
        ? { targetE: 0.35, targetS: 0.35, kContra: 0.14, kOut: 0.10, maxStep: 0.18 }
        : { targetE: -0.35, targetS: -0.45, kContra: 0.14, kOut: 0.10, maxStep: 0.18 };
    }
  }

  // Referendum costituzionale
  if (ref.kind === 'constitutional' || ref.dossier === 'inst') {
    const wInst = DOSSIER_COMPASS_WEIGHTS.inst || { econ: 0.25, soc: 0.80 };
    const sfStance = Number.isFinite(Number(ref.sfTargetStance)) ? Number(ref.sfTargetStance) : 2;
    const rawDir = (choice === 'yes') ? (sfStance - 2) : -(sfStance - 2) * 0.6;
    const dir = Math.max(-2, Math.min(2, rawDir));
    return {
      targetE: +(dir * 0.85 * wInst.econ + cur.economic * (1 - wInst.econ)).toFixed(3),
      targetS: +(dir * 0.80 * wInst.soc + cur.social * (1 - wInst.soc)).toFixed(3),
      kContra: 0.14,
      kOut: 0.10,
      maxStep: 0.18
    };
  }

  // Referendum su legge ordinaria (HOT_LAWS)
  const law = ref.lawId ? HOT_LAWS.find(l => l.id === ref.lawId) : null;
  if (law) {
    const wD = DOSSIER_COMPASS_WEIGHTS[law.dossier] || { econ: 0.5, soc: 0.5 };
    const curIdx = game.lawStates?.[law.id] ?? 1;
    const yesStance = law.options?.[ref.targetIdx]?.targetStance ?? 2;
    const noStance = law.options?.[curIdx]?.targetStance ?? 2;
    const chosenStance = (choice === 'yes') ? yesStance : noStance;
    const otherStance = (choice === 'yes') ? noStance : yesStance;
    const dir = Math.max(-2, Math.min(2, (chosenStance - 2) !== 0 ? (chosenStance - 2) : -Math.sign(otherStance - 2)));
    return {
      targetE: +(dir * 0.85 * wD.econ + cur.economic * (1 - wD.econ)).toFixed(3),
      targetS: +(dir * 0.80 * wD.soc + cur.social * (1 - wD.soc)).toFixed(3),
      kContra: 0.14,
      kOut: 0.10,
      maxStep: 0.18
    };
  }

  const al = (choice === 'yes') ? String(ref.yesAlignment || '') : String(ref.noAlignment || '');
  if (/sinistr/i.test(al)) return { targetE: -1.0, targetS: -0.95, kContra: 0.14, kOut: 0.10, maxStep: 0.18 };
  if (/destr/i.test(al)) return { targetE: 1.0, targetS: 0.95, kContra: 0.14, kOut: 0.10, maxStep: 0.18 };
  return { targetE: cur.economic, targetS: cur.social, kContra: 0.10, kOut: 0.08, maxStep: 0.14 };
}

/* PUNTI 2 & 3 (1.8.2) & PUNTO 3 (1.9.1): CABINA ELETTORALE REGIONALE CON PARTITI E COLORI REALI */
export function openRegionalCitizenVotingBoothModal(regId, cands, onVoted) {
  const boothKey = `regional_booth:${regId}:${game.date.getFullYear()}:${game.turn}`;
  openModal(`🗳️ Cabina Elettorale di ${regId} — Esercizio del Voto di Cittadino`,
    `<div style="font-size:13.5px; line-height:1.6; color:var(--text);">
      Sei regolarmente iscritto nelle liste elettorali della Regione <strong>${regId}</strong> (tua regione di residenza).<br><br>
      Entri nella cabina del tuo seggio elettorale con scheda e matita copiativa per esprimere il tuo <strong>voto personale e segreto</strong> per il Presidente della Giunta Regionale.<br><br>
      Traccia il segno sul candidato Governatore e sul partito prescelto:
    </div>`,
    cands.map(cand => {
      const pName = cand.partyName || cand.label || cand.partyId.toUpperCase();
      const pShort = cand.partyShort || cand.partyId.toUpperCase();
      return {
        label: `🗳️ Vota ${cand.name} — <span style="color:${cand.color || '#93c5fd'};">${pName} (${pShort})</span>${cand.coalName ? ` • ${cand.coalName}` : ''}`,
        fn: () => {
          clearPendingDecision(boothKey);
          {
            let c2D = null;
            if (cand.isIndependent || cand.partyId === 'ind') {
              c2D = getPoliticianCurrentCompass(cand.polId || cand.name);
            } else {
              const cPt = game.parties.find(x => x.id === cand.partyId);
              if (cPt) c2D = computeStancesCompass2D(cPt.stances);
            }
            if (c2D) {
              applyTargetVoteCompassShift(
                ensurePlayerInPoliticians(),
                c2D.economic,
                c2D.social,
                `Voto regionale in ${regId} (${pShort})`,
                { kContra: 0.10, kOut: 0.07, maxStep: 0.14 }
              );
            }
          }
          addFeed(`🗳️ <strong>Voto regionale espresso:</strong> Nella cabina di ${regId} hai espresso il tuo voto per <strong>${cand.name}</strong> (${pName} — ${pShort}).`, 'ok');
          closeModal();
          if (onVoted) onVoted(cand);
        }
      };
    }),
    {
      kind: 'decision',
      eventKey: boothKey,
      pendingDecision: {
        key: boothKey,
        title: `Cabina Elettorale ${regId}`,
        reopenType: 'regional_election',
        payload: { regId, isEarly: false }
      },
      reopenHandler: () => openRegionalCitizenVotingBoothModal(regId, cands, onVoted)
    }
  );
}

/* PUNTO 5 & PUNTO 8 (1.9.1): CABINA ELETTORALE DEL CITTADINO PER I REFERENDUM */
export function openReferendumCitizenVotingBoothModal(ref, onVoted) {
  const mTagEl = document.getElementById('mTag');
  if (mTagEl) mTagEl.textContent = 'VOTO REFERENDARIO';
  const refMeta = buildReferendumShortMeta(ref, game.lawStates);
  const refKey = `referendum_vote:${ref.id || ref.title}:${game.turn}`;

  openModal(`🗳️ Referendum: ${refMeta.question}`,
    `<div style="font-size:14px; line-height:1.65; color:var(--text);">
      <div class="ev-meta-line">📅 ${fmtDate(game.date)} · Urne aperte</div>
      Esprimi il tuo voto personale prima dello spoglio:
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-top:12px;">
        <div style="background:rgba(16,185,129,0.16); border:1.5px solid #10b981; border-radius:10px; padding:10px 12px;">
          <div style="font-size:12px; font-weight:900; color:#34d399; letter-spacing:0.4px;">✅ SÌ</div>
          <div style="font-size:12.5px; color:#d1fae5; margin-top:4px;">${refMeta.yesOutcome}</div>
        </div>
        <div style="background:rgba(239,68,68,0.16); border:1.5px solid #ef4444; border-radius:10px; padding:10px 12px;">
          <div style="font-size:12px; font-weight:900; color:#f87171; letter-spacing:0.4px;">❌ NO</div>
          <div style="font-size:12.5px; color:#fee2e2; margin-top:4px;">${refMeta.noOutcome}</div>
        </div>
      </div>
    </div>`,
    [
      {
        label: `✅ Vota SÌ — ${refMeta.yesOutcome}`,
        fn: () => {
          clearPendingDecision(refKey);
          {
            const plPol = ensurePlayerInPoliticians();
            const tgt = computeReferendumVoteCompassTarget(ref, 'yes', getPoliticianCurrentCompass(plPol));
            applyTargetVoteCompassShift(plPol, tgt.targetE, tgt.targetS, `Voto referendario (SÌ): ${refMeta.question}`, tgt);
          }
          addFeed(`🗳️ <strong>Voto al referendum:</strong> hai votato <strong>SÌ</strong> (${refMeta.question}).`, 'ok');
          closeModal();
          if (onVoted) onVoted('yes');
        }
      },
      {
        label: `❌ Vota NO — ${refMeta.noOutcome}`,
        fn: () => {
          clearPendingDecision(refKey);
          {
            const plPol = ensurePlayerInPoliticians();
            const tgt = computeReferendumVoteCompassTarget(ref, 'no', getPoliticianCurrentCompass(plPol));
            applyTargetVoteCompassShift(plPol, tgt.targetE, tgt.targetS, `Voto referendario (NO): ${refMeta.question}`, tgt);
          }
          addFeed(`🗳️ <strong>Voto al referendum:</strong> hai votato <strong>NO</strong> (${refMeta.question}).`, 'ok');
          closeModal();
          if (onVoted) onVoted('no');
        }
      }
    ],
    {
      kind: 'decision',
      eventKey: refKey,
      pendingDecision: {
        key: refKey,
        title: `Referendum: ${ref.title}`,
        reopenType: 'referendum_vote',
        payload: { ref }
      },
      reopenHandler: () => openReferendumCitizenVotingBoothModal(ref, onVoted)
    }
  );
}

export function openNationalCitizenVotingBoothModal(reason, onVoted) {
  const eligibleParties = [...game.parties].filter(p => p.id !== 'ind').sort((a,b) => b.poll - a.poll);
  const natKey = `national_booth:${game.date.getFullYear()}:${game.turn}`;
  openModal("🗳️ Cabina Elettorale — Elezioni Politiche della Repubblica",
    `<div style="font-size:13px; line-height:1.55; color:var(--text);">
      È il giorno delle <strong>Elezioni Politiche per la Camera dei Deputati (400 Seggi)</strong>!<br><br>
      Come ogni cittadino della Repubblica Italiana, ti rechi al seggio elettorale della tua sezione con tessera elettorale e documento d'identità.<br><br>
      Esprimi il tuo voto sulla scheda rosa per Montecitorio tracciando il segno sulla lista desiderata:
    </div>`,
    eligibleParties.map(pt => ({
      label: `🗳️ Vota ${pt.name} (${pt.short}) — Sondaggi: ${pt.poll}%`,
      fn: () => {
        clearPendingDecision(natKey);
        {
          const pt2D = computeStancesCompass2D(pt.stances);
          applyTargetVoteCompassShift(
            ensurePlayerInPoliticians(),
            pt2D.economic,
            pt2D.social,
            `Voto politico nazionale per ${pt.short}`,
            { kContra: 0.20, kOut: 0.13, maxStep: 0.26 }
          );
        }
        applyPersistentPollDelta(game, pt.id, 0.08);
        recalcPolls(true);
        addFeed(`🗳️ <strong>Scheda depositata NELL'URNA:</strong> Hai espresso il tuo voto di cittadino per <strong>${pt.name} (${pt.short})</strong>!`, 'ok');
        closeModal();
        if (onVoted) onVoted(pt);
      }
    })),
    {
      kind: 'decision',
      eventKey: natKey,
      pendingDecision: {
        key: natKey,
        title: 'Elezioni Politiche',
        reopenType: 'national_elections',
        payload: { reason }
      },
      reopenHandler: () => openNationalCitizenVotingBoothModal(reason, onVoted)
    }
  );
}

/* PUNTO 15 (1.8.1) & PUNTO 15 (1.9): MODAL DIMISSIONI VOLONTARIE SENZA FINTI POLITICI E CON PASSAGGIO COSTITUZIONALE IMMEDIATO */
export function openResignationModal() {
  const offices = getPlayerOfficesList();
  const canLeaveParty = (game.partyRole === 'secretary' || game.partyRole === 'member') && game.playerPartyId !== 'ind';
  if (offices.length === 0 && !canLeaveParty) {
    openModal("📜 Dimissioni da Incarichi Istituzionali",
      `<div style="font-size:13px; line-height:1.5; color:var(--text);">
        Al momento non ricopri alcuna carica istituzionale, di governo o di partito da cui rassegnare le dimissioni.<br><br>
        Sei una personalità indipendente libera da cariche (se hai almeno 50 anni puoi anche concorrere come figura <em>super partes</em> alle elezioni del Presidente della Repubblica!).
      </div>`,
      [{ label: "Chiudi", fn: closeModal }]
    );
    return;
  }

  const actions = [
    ...offices.map(off => ({
      label: `🔴 Rassegna Dimissioni da: ${off.label}`,
      fn: () => {
        const wasTech = !!game.isTechnicalGov;
        const outgoingName = game.leader.name;
        resignPlayerOffice(off.type);
        closeModal();
        if (off.type === 'president') {
          updateAllUI();
          openQuirinaleSuccessionAnnouncementModal({
            kind: 'player_resignation',
            name: outgoingName,
            age: getPoliticianAge(outgoingName),
            date: new Date(game.date.getTime()),
            supplenteName: game.president?.name || game.senateSpeaker?.name || 'Il Presidente del Senato'
          });
          return;
        }
        addFeed(`📜 <strong>Dimissioni formalizzate:</strong> ${outgoingName} ha rassegnato le dimissioni irrevocabili da <strong>${off.label}</strong>!`, 'cr');
        setTicker(`DIMISSIONI: ${outgoingName} si dimette da ${off.label}.`);
        updateAllUI();

        if (off.type === 'pm') {
          if (game.stateForm === 'premierato') {
            startElectoralCampaign(`Dimissioni volontarie del Premier eletto ${outgoingName} (Simul Stabunt, Simul Cadent)!`);
          } else if (game.stateForm !== 'presidenziale') {
            openQuirinaleCrisisConsultationsModal(outgoingName, wasTech, { pmResignedVoluntarily: true });
          }
        }
      }
    }))
  ];

  if (canLeaveParty) {
    const curP = getP();
    actions.push({
      label: `📄 Dimettiti da ${game.partyRole === 'secretary' ? `Segretario Nazionale di ${curP.short}` : `Capocorrente di ${curP.short}`} e diventa Statista Indipendente neutrale`,
      fn: () => {
        closeModal();
        internalPartyAction('go_ind');
      }
    });
  }

  actions.push({ label: "Annulla", fn: closeModal });

  openModal("📜 Rassegna Dimissioni da Incarichi Istituzionali o di Partito",
    `<div style="font-size:13px; line-height:1.55; color:var(--text);">
      La Costituzione garantisce la facoltà di rimettere il proprio mandato in qualsiasi momento.<br>
      Seleziona la carica istituzionale o partitica da cui intendi <strong>rassegnare formalmente le dimissioni</strong>:
    </div>`,
    actions
  );
}

/* PUNTO 4 (1.8.2): AZIONE DI NOMINA / REVOCA DEL TITOLO ACCESSORIO DI VICEPREMIER */
export function toggleVicePremierAction(polId) {
  const isPlayerPM = (game.currentPM === game.leader.name) || (game.stateForm === 'presidenziale' && game.president.isPlayer) || game.isDictatorship;
  if (!isPlayerPM) {
    notifyGame("❌ Prerogativa del Premier:\nSolo chi guida il governo può conferire o revocare la funzione di Vicepresidente del governo.");
    return;
  }
  const isMinister = Object.values(game.cabinet).some(p => p && p.id === polId);
  if (!isMinister) {
    notifyGame("❌ Carica accessoria:\nPer regolamento costituzionale, un Vicepremier deve essere prima di tutto titolare di un Ministero!");
    return;
  }
  const pol = POLITICIANS.find(p => p.id === polId);
  const polName = pol ? pol.name : polId;
  const wasVP = (game.vicePremiers || []).includes(polId);
  if (wasVP) {
    game.vicePremiers = (game.vicePremiers || []).filter(id => id !== polId);
    addFeed(`⭐ <strong>Revoca vicepremier:</strong> Revocata la funzione accessoria di Vicepremier a <strong>${polName}</strong>.`);
  } else {
    if (!game.vicePremiers) game.vicePremiers = [];
    if (game.vicePremiers.length >= 2) {
      const removedId = game.vicePremiers.shift();
      const remPol = POLITICIANS.find(p => p.id === removedId);
      addFeed(`ℹ️ Massimo 2 Vicepremier consentiti: <strong>${remPol?.name || removedId}</strong> cede il ruolo di Vicepremier.`);
    }
    game.vicePremiers.push(polId);
    addFeed(`⭐ <strong>Nomina vicepremier:</strong> <strong>${polName}</strong> è nominato <strong>Vicepresidente del governo</strong>!`, 'ok');
  }
  updateAllUI();
}

/* DIRETTIVA 4 (1.9.9.3): PRESSIONE POLITICA SU EX SEGRETARIO MINISTRO / VICEPREMIER (ART. 92 COST. — NESSUNA DECADENZA AUTOMATICA, ZERO LOOP) */
export function registerExSecretaryCabinetPressure(party, oldSecName, newSecName, meta = {}) {
  if (!party || !party.inGov || game.isDictatorship) return null;
  if (game.isTechnicalGov && game.techGovMode === 'pure_tech') return null;
  if (!oldSecName || !newSecName) return null;
  const oldNorm = normPolName(oldSecName);
  const newNorm = normPolName(newSecName);
  if (!oldNorm || !newNorm || oldNorm === newNorm) return null;
  if (normPolName(game.currentPM) === oldNorm) return null;

  // Trova se l'ex segretario è attualmente titolare di un Ministero
  let minIdFound = null;
  let oldSecPol = null;
  for (const m of MINISTRIES) {
    const h = game.cabinet?.[m.id];
    if (h && normPolName(h.name) === oldNorm) {
      minIdFound = m.id;
      oldSecPol = h;
      break;
    }
  }
  if (!minIdFound || !oldSecPol) return null;

  const newSecPol = normPolName(game.leader?.name) === newNorm
    ? ensurePlayerInPoliticians()
    : (POLITICIANS.find(x => normPolName(x.name) === newNorm) || { id: `sec_${party.id}`, name: newSecName, partyId: party.id });

  const wasVicePremier = isVicePremier(oldSecPol.id) || isVicePremier(oldSecPol.name);
  const wShare = Number(meta.winnerShare) || 56;
  const lShare = Number(meta.loserShare) || (100 - wShare);
  const congressMargin = Math.abs(wShare - lShare);

  const oldC = getPoliticianCurrentCompass(oldSecPol.id || oldSecPol.name) || { economic: 0, social: 0 };
  const newC = getPoliticianCurrentCompass(newSecPol.id || newSecPol.name) || { economic: 0, social: 0 };
  const ideoDist = Math.hypot((newC.economic - oldC.economic), (newC.social - oldC.social));

  const marginPts = Math.min(26, congressMargin * 0.72);
  const ideoPts = Math.min(20, ideoDist * 10);
  const vpPts = wasVicePremier ? 18 : 6;
  const minPts = (MINISTRIES.find(m => m.id === minIdFound)?.weight || 1) * 4;
  const fragilityPts = Math.max(0, (78 - (game.govStability || 75)) * 0.32);
  const cohesionRelief = Math.max(0, ((party.cohesion || 70) - 70) * 0.40);
  const pressureScore = Math.max(10, Math.min(98, Math.round(16 + marginPts + ideoPts + vpPts + minPts + fragilityPts - cohesionRelief)));

  const isPlayerNewSec = normPolName(game.leader?.name) === newNorm;
  const isPlayerOldSec = normPolName(game.leader?.name) === oldNorm;
  const isPlayerPM = normPolName(game.currentPM) === normPolName(game.leader?.name);
  const involvesPlayer = Boolean(isPlayerNewSec || isPlayerOldSec || (isPlayerPM && pressureScore >= 42));

  if (!Array.isArray(game.pendingCabinetPressures)) game.pendingCabinetPressures = [];
  // Al massimo 1 record pendente per partito
  game.pendingCabinetPressures = game.pendingCabinetPressures.filter(r => r && !(r.partyId === party.id && r.status === 'pending'));

  const rec = {
    key: `exsec_cab:${party.id}:${game.turn}`,
    partyId: party.id,
    oldSecId: oldSecPol.id,
    oldSecName: oldSecPol.name,
    newSecId: newSecPol.id,
    newSecName: newSecPol.name,
    ministryId: minIdFound,
    wasVicePremier,
    congressMargin,
    pressureScore,
    createdTurn: game.turn,
    resolveOnTurn: game.turn + (involvesPlayer ? 2 : 7),
    status: 'pending',
    outcome: null,
    source: meta.source || 'congress'
  };
  game.pendingCabinetPressures.push(rec);

  const mObj = MINISTRIES.find(m => m.id === minIdFound);
  const mLabel = mObj ? mObj.name.split(' (')[0] : minIdFound;
  addFeed(`⚖️ <strong>Nodo delegazione ${party.short.toUpperCase()} al governo:</strong> Dopo l'elezione di <strong>${newSecPol.name}</strong> alla segreteria, l'ex segretario <strong>${oldSecPol.name}</strong> resta per ora ${wasVicePremier? '<strong>Vicepremier e Ministro</strong>': '<strong>Ministro</strong>'} (${mLabel}, Art. 92 Cost.). Si apre un confronto politico sulla delegazione (pressione: <strong>${pressureScore}/100</strong>).`, 'ai');
  return rec;
}

export function applyExSecretaryPressureOutcome(rec, outcome, opts = {}) {
  if (!rec || rec.status === 'resolved') return outcome;
  rec.status = 'resolved';
  rec.outcome = outcome;
  markEventResolved(rec.key);
  clearPendingDecision(rec.key);

  const party = (game.parties || []).find(p => p.id === rec.partyId);
  const mObj = MINISTRIES.find(m => m.id === rec.ministryId);
  const mClean = mObj ? mObj.name.split(' (')[0] : rec.ministryId;
  const oldPol = game.cabinet?.[rec.ministryId] || POLITICIANS.find(x => x.id === rec.oldSecId || normPolName(x.name) === normPolName(rec.oldSecName));
  const newPol = normPolName(game.leader?.name) === normPolName(rec.newSecName)
    ? ensurePlayerInPoliticians()
    : POLITICIANS.find(x => x.id === rec.newSecId || normPolName(x.name) === normPolName(rec.newSecName));

  const newPolExistingMin = Object.entries(game.cabinet || {}).find(([, h]) => h && normPolName(h.name) === normPolName(rec.newSecName));
  const pmParty = (game.parties || []).find(pt => normPolName(pt.leader) === normPolName(game.currentPM)) || (game.parties || []).find(pt => pt.inGov);

  const transferVPToNew = () => {
    if (!rec.wasVicePremier || !newPol) return false;
    game.vicePremiers = (game.vicePremiers || []).filter(vid => vid !== rec.oldSecId && normPolName(vid) !== normPolName(rec.oldSecName));
    if (!game.vicePremiers.includes(newPol.id)) {
      if (game.vicePremiers.length >= 2) game.vicePremiers.shift();
      game.vicePremiers.push(newPol.id);
    }
    return true;
  };

  const replaceMinisterWithNewOrLoyalist = () => {
    const usedIds = new Set(Object.values(game.cabinet || {}).filter(Boolean).map(x => x.id));
    if (newPol && !newPolExistingMin && !getPersonCurrentOffice(newPol, rec.ministryId, false) && !isExcludedAsRecentExPremierFromCabinet(newPol, newPol.name, null)) {
      game.cabinet[rec.ministryId] = newPol;
      recordPoliticianHistory(newPol.name, `Ministro ${mClean}`, `Ministro ${mClean}`);
      transferVPToNew();
      return newPol;
    }
    const loyalist = POLITICIANS.find(x => isPoliticianActive(x, { excludePlayer: true }) && getEffectivePoliticianPartyId(x) === rec.partyId && !usedIds.has(x.id) && normPolName(x.name) !== normPolName(rec.oldSecName) && !getPersonCurrentOffice(x.name) && !isExcludedAsRecentExPremierFromCabinet(x, x.name, null))
      || POLITICIANS.find(x => isPoliticianActive(x, { excludePlayer: true }) && getEffectivePoliticianPartyId(x) === 'tech' && !usedIds.has(x.id) && !getPersonCurrentOffice(x.name));
    if (loyalist) {
      game.cabinet[rec.ministryId] = loyalist;
      recordPoliticianHistory(loyalist.name, `Ministro ${mClean}`, `Ministro ${mClean}`);
    }
    if (newPolExistingMin) {
      transferVPToNew();
    } else {
      game.vicePremiers = (game.vicePremiers || []).filter(vid => vid !== rec.oldSecId && normPolName(vid) !== normPolName(rec.oldSecName));
      if (loyalist && rec.wasVicePremier && game.vicePremiers.length < 2) game.vicePremiers.push(loyalist.id);
    }
    return loyalist || newPol;
  };

  if (outcome === 'accord_stay') {
    if (party) party.cohesion = Math.min(96, (party.cohesion || 72) + 5);
    game.govStability = Math.min(95, (game.govStability || 75) + 2);
    addFeed(`🤝 <strong>Patto di unità in ${party?.short || 'MAGGIORANZA'}:</strong> Accordo tra il nuovo segretario <strong>${rec.newSecName}</strong> e l'uscente <strong>${rec.oldSecName}</strong>, che resta ${rec.wasVicePremier? 'Vicepremier e Ministro': 'Ministro'} (${mClean}) per garantire stabilità al Governo.`, 'ok');
  } else if (outcome === 'accord_transfer_vp') {
    if (newPolExistingMin) {
      transferVPToNew();
      if (party) party.cohesion = Math.min(95, (party.cohesion || 72) + 2);
      game.govStability = Math.max(15, (game.govStability || 75) - 1);
      addFeed(`⭐ <strong>Staffetta alla vicepresidenza (${party?.short || 'Magg.'}):</strong> <strong>${rec.oldSecName}</strong> conserva il Ministero (${mClean}), mentre il nuovo segretario <strong>${rec.newSecName}</strong> assume i gradi di <strong>Vicepremier</strong>.`, 'ok');
    } else {
      if (party) party.cohesion = Math.min(95, (party.cohesion || 72) + 3);
      addFeed(`🤝 <strong>Compromesso di delegazione (${party?.short || 'Magg.'}):</strong> <strong>${rec.oldSecName}</strong> resta al Ministero (${mClean}) con mandato concordato con la nuova segreteria di <strong>${rec.newSecName}</strong>.`, 'ok');
    }
  } else if (outcome === 'voluntary_stepdown') {
    const sub = replaceMinisterWithNewOrLoyalist();
    if (party) party.cohesion = Math.max(30, (party.cohesion || 72) - 3);
    game.govStability = Math.max(15, (game.govStability || 75) - 3);
    if (normPolName(game.leader?.name) === normPolName(rec.oldSecName)) {
      adjustPlayerReputation(2, 'Passo indietro istituzionale');
    }
    addFeed(`📜 <strong>Passo indietro istituzionale:</strong> L'ex segretario <strong>${rec.oldSecName}</strong> lascia spontaneamente ${rec.wasVicePremier? 'la Vicepresidenza del Consiglio e il Ministero': 'il Ministero'} (${mClean})${sub? `; subentra <strong>${sub.name}</strong>` : ''}.`, 'ok');
  } else if (outcome === 'reshuffle_replaced') {
    const keepOldAsPlainMin = Boolean(newPolExistingMin && rec.pressureScore < 70 && !opts.forceFullMinisterReplacement);
    if (keepOldAsPlainMin) {
      transferVPToNew();
      if (party) party.cohesion = Math.max(30, (party.cohesion || 72) - 3);
      game.govStability = Math.max(15, (game.govStability || 75) - 2);
      addFeed(`🏛️ <strong>Rimpasto mirato a Palazzo Chigi:</strong> Su richiesta di ${party?.short || 'partito'}, il Premier <strong>${game.currentPM}</strong> trasferisce la carica di <strong>Vicepremier</strong> al nuovo segretario <strong>${rec.newSecName}</strong> (<strong>${rec.oldSecName}</strong> resta semplice Ministro ${mClean}).`, 'ok');
    } else {
      const sub = replaceMinisterWithNewOrLoyalist();
      if (party) party.cohesion = Math.max(25, (party.cohesion || 72) - 7);
      game.govStability = Math.max(12, (game.govStability || 75) - 5);
      addFeed(`🏛️ <strong>Rimpasto di delegazione (${party?.short || 'Magg.'}):</strong> Il Premier <strong>${game.currentPM}</strong> accetta il rimpasto chiesto da <strong>${rec.newSecName}</strong>: <strong>${rec.oldSecName}</strong> lascia il Ministero (${mClean})${rec.wasVicePremier? ' e la Vicepresidenza': ''}${sub? `; entra <strong>${sub.name}</strong>` : ''}.`, 'ok');
    }
  } else if (outcome === 'coalition_crisis_strain') {
    if (party) {
      game.allySatisfaction[party.id] = Math.max(15, (game.allySatisfaction[party.id] ?? 75) - 20);
      if (pmParty && pmParty.id !== party.id) adjPairRel(party.id, pmParty.id, -14);
      party.cohesion = Math.max(25, (party.cohesion || 72) - 6);
    }
    game.govStability = Math.max(10, (game.govStability || 75) - 15);
    addFeed(`⚡ <strong>Braccio di ferro a Palazzo Chigi:</strong> <strong>${game.currentPM}</strong> rifiuta il rimpasto chiesto da <strong>${rec.newSecName}</strong> (${party?.short || 'Magg.'}) e blinda <strong>${rec.oldSecName}</strong> al Ministero (${mClean}) (-15% Stabilità Governo, -20% Soddisfazione ${party?.short || 'alleato'})!`, 'cr');

    const govSeatsWithoutParty = (game.parties || []).filter(pt => pt.inGov && pt.id !== rec.partyId).reduce((s, pt) => s + (pt.seats || 0), 0);
    const triggersCrisis = Boolean(
      !game.isDictatorship &&
      (game.govStability <= 24 || (opts.ultimatum && govSeatsWithoutParty < 201 && game.govStability < 42))
    );
    if (triggersCrisis) {
      const outPM = game.currentPM;
      const wasTech = !!game.isTechnicalGov;
      enforceSingleOfficeRule();
      openQuirinaleCrisisConsultationsModal(outPM, wasTech, { coalitionBroken: true, brokenByPartyId: rec.partyId });
      return 'coalition_crisis_triggered';
    }
  }

  enforceSingleOfficeRule();
  updateAllUI();
  return outcome;
}

export function processPendingCabinetPressures() {
  if (!Array.isArray(game.pendingCabinetPressures) || game.pendingCabinetPressures.length === 0) return false;
  const dueIdx = game.pendingCabinetPressures.findIndex(r => r && r.status === 'pending' && game.turn >= (r.resolveOnTurn || 0));
  if (dueIdx < 0) return false;
  const rec = game.pendingCabinetPressures[dueIdx];

  // Verifica che partito e ministro siano ancora validi e al governo
  const party = (game.parties || []).find(p => p.id === rec.partyId);
  const stillHolder = game.cabinet?.[rec.ministryId] && normPolName(game.cabinet[rec.ministryId].name) === normPolName(rec.oldSecName);
  if (!party || !party.inGov || !stillHolder || game.isDictatorship) {
    rec.status = 'resolved';
    rec.outcome = 'obsolete';
    markEventResolved(rec.key);
    return false;
  }

  const isPlayerNewSec = normPolName(game.leader?.name) === normPolName(rec.newSecName);
  const isPlayerOldSec = normPolName(game.leader?.name) === normPolName(rec.oldSecName);
  const isPlayerPM = normPolName(game.currentPM) === normPolName(game.leader?.name);

  if (!game.isRetired && !game.isImprisoned && (isPlayerNewSec || isPlayerOldSec || (isPlayerPM && rec.pressureScore >= 42))) {
    openExSecretaryCabinetPressureModal(rec);
    return true;
  }

  // Risoluzione autonoma IA (nessun pop-up)
  const ps = rec.pressureScore || 50;
  const roll = Math.random();
  let chosenOutcome = 'accord_stay';
  if (ps < 42) {
    chosenOutcome = roll < 0.55 ? 'accord_stay' : (roll < 0.80 ? 'accord_transfer_vp' : 'voluntary_stepdown');
  } else if (ps < 68) {
    chosenOutcome = roll < 0.20 ? 'accord_stay' : (roll < 0.45 ? 'accord_transfer_vp' : (roll < 0.70 ? 'voluntary_stepdown' : (roll < 0.92 ? 'reshuffle_replaced' : 'coalition_crisis_strain')));
  } else {
    chosenOutcome = roll < 0.08 ? 'accord_stay' : (roll < 0.32 ? 'voluntary_stepdown' : (roll < 0.80 ? 'reshuffle_replaced' : 'coalition_crisis_strain'));
  }
  applyExSecretaryPressureOutcome(rec, chosenOutcome);
  return false;
}

export function openExSecretaryCabinetPressureModal(rec) {
  if (!rec || rec.status !== 'pending') return;
  const party = (game.parties || []).find(p => p.id === rec.partyId);
  const mObj = MINISTRIES.find(m => m.id === rec.ministryId);
  const mClean = mObj ? mObj.name.split(' (')[0] : rec.ministryId;
  const pmParty = (game.parties || []).find(pt => normPolName(pt.leader) === normPolName(game.currentPM)) || (game.parties || []).find(pt => pt.inGov);
  const isPlayerNewSec = normPolName(game.leader?.name) === normPolName(rec.newSecName);
  const isPlayerOldSec = normPolName(game.leader?.name) === normPolName(rec.oldSecName);
  const isPlayerPM = normPolName(game.currentPM) === normPolName(game.leader?.name);

  const mTag = document.getElementById('mTag');
  if (mTag) mTag.textContent = `PALAZZO CHIGI • VERIFICA DELEGAZIONE ${party?.short?.toUpperCase() || ''}`;

  const title = isPlayerNewSec
    ? `⚖️ Nodo Governo dopo il Congresso di ${party?.short || ''}: il ruolo di ${rec.oldSecName}`
    : (isPlayerOldSec
      ? `⚖️ Pressione sulla tua carica al Governo dopo il Congresso di ${party?.short || ''}`
      : `⚖️ Richiesta di Rimpasto dal nuovo Segretario di ${party?.short || ''} (${rec.newSecName})`);

  const bodyHtml = `
    <div style="font-size:13px; line-height:1.58; color:var(--text);">
      Ai sensi dell'<strong>Art. 92 Cost.</strong>, un cambio di Segretario di partito <strong>non fa decadere automaticamente</strong> i Ministri né i Vicepremier già nominati dal Quirinale.<br><br>
      <div class="box" style="margin-bottom:10px; border-color:var(--gold-bd);">
        • <strong>Partito:</strong> ${party?.name || rec.partyId} (${party?.seats || 0} seggi in maggioranza)<br>
        • <strong>Nuovo Segretario:</strong> <strong>${rec.newSecName}</strong> · <strong>Ex Segretario in CdM:</strong> <strong>${rec.oldSecName}</strong> (${rec.wasVicePremier ? '⭐ Vicepremier e ' : ''}Ministro ${mClean})<br>
        • <strong>Pressione politica interna:</strong> <strong style="color:${rec.pressureScore >= 65 ? '#f87171' : '#fde047'};">${rec.pressureScore}/100</strong> (margine congressuale: ${rec.congressMargin} pt)
      </div>
      Come intendi gestire politicamente questo passaggio? <em>(Nessun costo in ⚡ richiesto.)</em>
    </div>
  `;

  let choices = [];
  if (isPlayerNewSec && !isPlayerPM) {
    const pAcceptBase = Math.max(0.20, Math.min(0.88,
      0.32 + ((party?.seats || 20) / 150) + (rec.pressureScore - 50) * 0.008 + ((pmParty ? getPairRel(party.id, pmParty.id) : 60) - 50) * 0.007
    ));
    choices = [
      {
        label: `🤝 Patto d'Unità: conferma ${rec.oldSecName} al Governo (+5% Coesione ${party?.short || ''})`,
        fn: () => { closeModal(); applyExSecretaryPressureOutcome(rec, 'accord_stay'); }
      },
      {
        label: `⚖️ Chiedi a ${game.currentPM} l'adeguamento della delegazione (Vicepremier / Rimpasto ${party?.short || ''})`,
        fn: () => {
          closeModal();
          if (Math.random() < pAcceptBase) {
            applyExSecretaryPressureOutcome(rec, 'reshuffle_replaced');
          } else if (rec.pressureScore >= 72 && Math.random() < 0.28) {
            applyExSecretaryPressureOutcome(rec, 'voluntary_stepdown');
          } else {
            applyExSecretaryPressureOutcome(rec, 'accord_stay');
            if (party) game.allySatisfaction[party.id] = Math.max(20, (game.allySatisfaction[party.id] ?? 75) - 10);
            game.govStability = Math.max(15, (game.govStability || 75) - 6);
            addFeed(`🔒 <strong>Palazzo Chigi frena sul rimpasto:</strong> ${game.currentPM} invita ${party?.short || 'il partito'} alla responsabilità e conferma per ora ${rec.oldSecName} (-6% Stabilità).`, 'cr');
            updateAllUI();
          }
        }
      },
      {
        label: `⚡ Ultimatum Politico a ${game.currentPM}: cambio immediato o verifica di maggioranza`,
        fn: () => {
          closeModal();
          if (Math.random() < Math.min(0.94, pAcceptBase + 0.20)) {
            applyExSecretaryPressureOutcome(rec, 'reshuffle_replaced', { forceFullMinisterReplacement: true });
          } else {
            applyExSecretaryPressureOutcome(rec, 'coalition_crisis_strain', { ultimatum: true });
          }
        }
      }
    ];
  } else if (isPlayerOldSec) {
    const newSecAcceptPact = Math.max(0.20, Math.min(0.85, 0.74 - (rec.pressureScore - 45) * 0.011));
    const pmShieldProb = Math.max(0.15, Math.min(0.80, 0.55 + (getPoliticianReputation(game.leader) - 62) * 0.012 - (rec.pressureScore - 50) * 0.01));
    choices = [
      {
        label: `📜 Passo indietro istituzionale: dimettiti da ${rec.wasVicePremier ? 'Vicepremier e Ministro' : 'Ministro'} (+2 Reputazione)`, 
        fn: () => { closeModal(); applyExSecretaryPressureOutcome(rec, 'voluntary_stepdown'); }
      },
      {
        label: `🤝 Negozia con ${rec.newSecName} un patto di corrente (cedi la Vicepresidenza, tieni il Ministero)`,
        fn: () => {
          closeModal();
          if (Math.random() < newSecAcceptPact) {
            applyExSecretaryPressureOutcome(rec, rec.wasVicePremier ? 'accord_transfer_vp' : 'accord_stay');
          } else {
            applyExSecretaryPressureOutcome(rec, 'reshuffle_replaced', { forceFullMinisterReplacement: true });
          }
        }
      },
      {
        label: `🛡️ Resisti in Consiglio dei Ministri appellandoti all'Art. 92 Cost. (decide ${game.currentPM})`,
        fn: () => {
          closeModal();
          if (Math.random() < pmShieldProb) {
            applyExSecretaryPressureOutcome(rec, 'accord_stay');
            if (party) party.cohesion = Math.max(25, (party.cohesion || 70) - 10);
            updateAllUI();
          } else {
            applyExSecretaryPressureOutcome(rec, 'reshuffle_replaced', { forceFullMinisterReplacement: true });
          }
        }
      }
    ];
  } else {
    // Giocatore = Presidente del Consiglio
    choices = [
      {
        label: `✅ Concedi il rimpasto di delegazione a ${rec.newSecName} (+8% Soddisfazione ${party?.short || ''})`,
        fn: () => {
          closeModal();
          if (party) game.allySatisfaction[party.id] = Math.min(100, (game.allySatisfaction[party.id] ?? 75) + 8);
          applyExSecretaryPressureOutcome(rec, 'reshuffle_replaced', { forceFullMinisterReplacement: rec.pressureScore >= 65 });
        }
      },
      {
        label: `🤝 Mediazione: ${rec.oldSecName} resta Ministro, Vicepresidenza/garanzie a ${rec.newSecName}`,
        fn: () => {
          closeModal();
          if (party) game.allySatisfaction[party.id] = Math.min(100, (game.allySatisfaction[party.id] ?? 75) + 2);
          applyExSecretaryPressureOutcome(rec, 'accord_transfer_vp');
        }
      },
      {
        label: `🔒 Respingi il rimpasto (Art. 92 Cost.: i Ministri non decadono coi congressi)`,
        fn: () => { closeModal(); applyExSecretaryPressureOutcome(rec, 'coalition_crisis_strain'); }
      }
    ];
  }

  openModal(title, bodyHtml, choices, {
    kind: 'decision',
    eventKey: rec.key,
    pendingDecision: {
      key: rec.key,
      title: `Verifica Delegazione ${party?.short || ''}`,
      reopenType: 'ex_secretary_cabinet_pressure',
      payload: { key: rec.key }
    }
  });
}

export function requestAlliedDelegationAdjustment() {
  if (game.isImprisoned || game.isRetired || game.inExile) return;
  const p = getP();
  if (!p || !p.inGov || game.partyRole !== 'secretary') {
    notifyGame('❌ Azione riservata al Segretario Nazionale di un partito della Maggioranza.');
    return;
  }
  if (normPolName(game.currentPM) === normPolName(game.leader?.name)) {
    notifyGame('ℹ️ Come Premier puoi già modificare Ministri e Vicepremier direttamente in questa schermata.');
    return;
  }
  const cdLeft = 180 - (game.turn - (game.lastDelegationCheckTurn || -365));
  if (cdLeft > 0) {
    notifyGame(`⏳ Hai già aperto una verifica di delegazione di recente (attendi ancora ${cdLeft} giorni).`);
    return;
  }
  // Cerca un Ministro/Vicepremier del partito che non è il giocatore (priorità a Vicepremier o wingLeader)
  const partyMins = MINISTRIES
    .map(m => ({ m, holder: game.cabinet?.[m.id] }))
    .filter(x => x.holder && getEffectivePoliticianPartyId(x.holder) === p.id && !isPlayerPolitician(x.holder));
  const targetEntry = partyMins.find(x => isVicePremier(x.holder.id))
    || partyMins.find(x => p.wingLeader && normPolName(x.holder.name) === normPolName(p.wingLeader))
    || partyMins[0];
  if (!targetEntry) {
    notifyGame('ℹ️ Nessun altro esponente del tuo partito occupa attualmente un dicastero o la Vicepresidenza da ridiscutere.');
    return;
  }
  if (game.ap < 20) { notifyGame('Servono 20 ⚡ per convocare il vertice di maggioranza sulla delegazione!'); return; }
  if (!useTurnAction('allied_delegation_check', 'Verifica delegazione governo')) return;
  game.ap -= 20;
  game.lastDelegationCheckTurn = game.turn;

  const rec = registerExSecretaryCabinetPressure(p, targetEntry.holder.name, game.leader.name, {
    winnerShare: Math.max(55, game.leader.internalSupport || 60),
    loserShare: Math.min(45, 100 - (game.leader.internalSupport || 60)),
    source: 'manual_delegation_check'
  });
  if (rec) {
    rec.resolveOnTurn = game.turn;
    openExSecretaryCabinetPressureModal(rec);
  }
}

// =========================================================================
// MOTORE DI CONSULTAZIONI AL QUIRINALE E TRATTATIVE DI GOVERNO (1.9.6)
// =========================================================================

function buildElectionSeatsTableHtml(sortedParties) {
  if (!Array.isArray(sortedParties) || sortedParties.length === 0) return '';
  const withSeats = sortedParties.filter(pt => pt && pt.seats > 0);
  return `
    <div style="background:var(--bg-2); border:1px solid var(--border); border-radius:8px; padding:9px; margin-bottom:10px;">
      <div style="font-size:11px; text-transform:uppercase; font-weight:800; color:var(--gold-lt); margin-bottom:5px;">📊 Seggi Definitivi alla Camera dei Deputati (400 Seggi)</div>
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:4px; font-size:12px;">
        ${withSeats.map(pt => `<div><span style="color:${pt.color};">●</span> <strong>${pt.short}:</strong> ${pt.poll}% (<strong>${pt.seats}</strong> seggi) — <em>${getCoalName(pt.coalId)}</em></div>`).join('')}
      </div>
    </div>
  `;
}

function getConcessionsSummaryHtml(concessions = []) {
  if (!Array.isArray(concessions) || concessions.length === 0) return 'Nessuna concessione extra necessaria (intesa naturale sul programma e Cencelli ordinario).';
  return concessions.map(c => {
    const pShort = game.parties.find(x => x.id === c.partnerId)?.short || c.partnerId;
    const parts = [];
    if (c.usedMinistryConcession) parts.push('Ministero di peso / Cencelli rafforzato');
    if (c.dossierConcession) parts.push(`impegno programmatico su "${c.dossierConcession.title}"`);
    return `<strong>${pShort}</strong> (${parts.join(' + ')})`;
  }).join(', ');
}

export function buildParliamentaryForcesRanking(opts = {}) {
  const brokenByPartyId = opts?.brokenByPartyId || null;
  const groups = {};
  (game.parties || []).forEach(pt => {
    if (!pt || pt.seats <= 0) return;
    const isBrokenSingle = Boolean(brokenByPartyId && pt.id === brokenByPartyId);
    let key = (pt.coalId && pt.coalId !== 'none' && !isBrokenSingle) ? pt.coalId : `SOLO_${pt.id}`;
    if (!groups[key]) groups[key] = { key, members: [], seats: 0, pollSum: 0 };
    groups[key].members.push(pt);
    groups[key].seats += pt.seats;
    groups[key].pollSum += Number(pt.poll) || 0;
  });

  // Se una coalizione resta con 1 solo partito parlamentare (es. dopo lo strappo di un alleato), trattalo come forza singola
  const normalized = [];
  Object.values(groups).forEach(g => {
    g.members.sort((a, b) => (b.seats - a.seats) || (b.poll - a.poll));
    const lead = g.members[0];
    const isSingle = g.key.startsWith('SOLO_') || g.members.length === 1;
    const totalSeats = g.members.reduce((s, m) => s + m.seats, 0) || 1;
    const weightedIdeo = g.members.reduce((s, m) => s + getPartyIdeoScore(m) * m.seats, 0) / totalSeats;
    normalized.push({
      key: isSingle ? `SOLO_${lead.id}` : g.key,
      label: isSingle ? lead.name : getCoalName(g.key),
      isSingleParty: isSingle,
      members: g.members,
      seats: g.seats,
      pollSum: +g.pollSum.toFixed(1),
      lead,
      weightedIdeo: +weightedIdeo.toFixed(2)
    });
  });

  normalized.sort((a, b) => (b.seats - a.seats) || (b.pollSum - a.pollSum));
  return normalized;
}

export function resolveMandateCandidateForForce(force, opts = {}) {
  if (!force || !force.lead) return { formateurName: null, formateurParty: null, isColleagueSub: false, blockedLeaderName: null };
  const leadP = force.lead;
  const leadName = leadP.leader;
  const leadNorm = normPolName(leadName);
  const playerNorm = normPolName(game.leader?.name);

  const isNameInvalid = (n) => {
    if (!n) return true;
    const nn = normPolName(n);
    if (game.president?.name && normPolName(game.president.name) === nn) return true;
    if (playerNorm && nn === playerNorm && (game.isRetired || game.isImprisoned || game.inExile || game.president?.isPlayer)) return true;
    const pol = POLITICIANS.find(x => normPolName(x.name) === nn);
    if (pol && !isPoliticianActive(pol, { excludePlayer: false })) return true;
    if (pol && game.governors && Object.values(game.governors).some(g => g && normPolName(g.name) === nn)) return true;
    return false;
  };

  const cdRec = getActiveInstitutionalCooldownRecord(null, leadName, 'pm');
  const allowBisException = Boolean(
    opts?.origin === 'crisis' &&
    !opts?.pmResignedVoluntarily &&
    !opts?.noConfidencePassed &&
    !opts?.pmDefected &&
    force.seats >= 135 &&
    (leadP.leaderTrust || 75) >= 52 &&
    !game.bisMandateUsedInLegislature &&
    cdRec && cdRec.kind === 'gov_collapse_pm'
  );
  const leadBlocked = isNameInvalid(leadName) || (Boolean(cdRec) && !allowBisException);

  if (!leadBlocked) {
    return {
      formateurName: leadName,
      formateurParty: leadP,
      isColleagueSub: false,
      isCoalitionRelay: false,
      blockedLeaderName: null,
      isBisMandate: Boolean(allowBisException)
    };
  }

  // Direttiva 1.3 (1.9.7.1): vietato designare un sostituto interno allo stesso partito mentre il Segretario resta in carica.
  // Se la maggioranza uscente è stata sfiduciata in Aula, si passa direttamente all'alternanza (2° Incarico).
  if (opts?.noConfidencePassed && leadP.inGov) {
    return {
      formateurName: null,
      formateurParty: leadP,
      isColleagueSub: false,
      isCoalitionRelay: false,
      blockedLeaderName: leadName,
      isBisMandate: false,
      reason: 'Maggioranza uscente sfiduciata in Aula'
    };
  }

  // Staffetta di coalizione concordata col leader di un partito alleato pesante (>= 22 seggi, >= 35% dei seggi del partito guida, relazione >= 60)
  const isPlayerBlockedLeadParty = Boolean(leadP.id === game.playerPartyId && game.partyRole === 'secretary');
  if (!isPlayerBlockedLeadParty) {
    for (const mem of force.members.slice(1)) {
      if ((mem.seats || 0) < 22) continue;
      if ((mem.seats / Math.max(1, leadP.seats || 1)) < 0.35) continue;
      if (getPairRel(leadP.id, mem.id) < 60) continue;
      if (!isNameInvalid(mem.leader) && !isBlockedByInstitutionalCooldown(null, mem.leader, 'pm')) {
        return {
          formateurName: mem.leader,
          formateurParty: mem,
          isColleagueSub: false,
          isCoalitionRelay: true,
          relayAgreedWithLeader: leadName,
          relayAgreedWithPartyShort: leadP.short,
          blockedLeaderName: leadName,
          isBisMandate: false
        };
      }
    }
  }

  return {
    formateurName: null,
    formateurParty: leadP,
    isColleagueSub: false,
    isCoalitionRelay: false,
    blockedLeaderName: leadName,
    isBisMandate: false,
    reason: 'Segretario del partito guida in cooldown senza staffetta alleata disponibile'
  };
}

export function evaluateNegotiationOffer(leadParty, currentTableMembers, targetGroupOrParty, roundNum = 1, budgetLeft = 36, opts = {}) {
  const candidates = Array.isArray(targetGroupOrParty) ? targetGroupOrParty : [targetGroupOrParty];
  const validCands = candidates.filter(c => c && c.seats > 0 && !currentTableMembers.some(m => m.id === c.id));
  if (validCands.length === 0) return { accepted: false, reason: 'Nessun seggio disponibile' };

  const leadIdeo = getPartyIdeoScore(leadParty);
  const maxIdeoDist = roundNum === 1 ? 1.45 : 1.55;
  const maxPairwiseIdeoDist = 1.65;
  const acceptThreshold = roundNum === 1 ? 50 : 49;
  const progBonusVal = roundNum === 1 ? 7 : 8;
  const isPoached = Boolean(opts?.isPoached);
  const loyaltyPenalty = isPoached ? 6 : 0;
  const dossierConcessionsUsed = Number(opts?.dossierConcessionsUsed) || 0;
  const brokenByPartyId = opts?.brokenByPartyId || null;

  let totalCost = 0;
  let localDossierUsed = dossierConcessionsUsed;
  const memberConcessions = [];
  let minEffectiveScore = 100;

  for (const cand of validCands) {
    if (isClosedRegionalParty(cand)) {
      return { accepted: false, reason: `La ${cand.short} è un partito regionale chiuso dell'Alto Adige e non entra in governi nazionali né accetta dicasteri.` };
    }
    if (brokenByPartyId && leadParty.inGov && cand.id === brokenByPartyId) {
      return { accepted: false, reason: `${cand.short} ha appena aperto la crisi contro la maggioranza uscente` };
    }
    if (getBetrayal(leadParty.id, cand.id)) {
      return { accepted: false, reason: `Rancore politico attivo tra ${leadParty.short} e ${cand.short}` };
    }
    for (const ex of currentTableMembers) {
      if (getBetrayal(cand.id, ex.id)) {
        return { accepted: false, reason: `Veto/rancore attivo tra ${cand.short} e ${ex.short}` };
      }
    }

    const candIdeo = getPartyIdeoScore(cand);
    // Barriera simmetrica anti-accozzaglia sugli estremi
    if (leadIdeo >= 3.15 && candIdeo < 1.90) {
      return { accepted: false, reason: `Barriera ideologica: ${leadParty.short} (area destra) non può allearsi con ${cand.short}` };
    }
    if (leadIdeo <= 0.85 && candIdeo > 2.10) {
      return { accepted: false, reason: `Barriera ideologica: ${leadParty.short} (area sinistra) non può allearsi con ${cand.short}` };
    }
    if (Math.abs(leadIdeo - candIdeo) > maxIdeoDist) {
      return { accepted: false, reason: `Distanza ideologica eccessiva (${Math.abs(leadIdeo - candIdeo).toFixed(2)} > ${maxIdeoDist})` };
    }
    for (const ex of currentTableMembers) {
      const exIdeo = getPartyIdeoScore(ex);
      if (Math.abs(candIdeo - exIdeo) > maxPairwiseIdeoDist) {
        return { accepted: false, reason: `Incoerenza interna tra ${cand.short} e ${ex.short} (${Math.abs(candIdeo - exIdeo).toFixed(2)} > ${maxPairwiseIdeoDist})` };
      }
    }

    let diff = 0;
    DOSSIERS.forEach(d => { diff += Math.abs((leadParty.stances[d.key] ?? 2) - (cand.stances[d.key] ?? 2)); });
    const progScore = Math.max(0, Math.round(100 - (diff / 56) * 100));
    const rel = getPairRel(leadParty.id, cand.id);
    let repNegMod = 0;
    if ((leadParty.id === game.playerPartyId || cand.id === game.playerPartyId) && game.partyRole !== 'independent') {
      repNegMod = getReputationTier(getPoliticianReputation(game.leader)).negMod;
    }
    const baseScore = Math.round(progScore * 0.65 + rel * 0.35) - loyaltyPenalty + repNegMod;

    let effectiveScore = baseScore;
    let cost = 0;
    let usedMinistryConcession = false;
    let dossierConcession = null;

    if (effectiveScore < acceptThreshold) {
      // 1. Offerta Ministeriale (+8 pts, costo 8 budget)
      if (totalCost + 8 <= budgetLeft) {
        effectiveScore += 8;
        cost += 8;
        usedMinistryConcession = true;
      }
    }
    if (effectiveScore < acceptThreshold && localDossierUsed < 2) {
      // 2. Compromesso programmatico (+7 pts R1 / +8 pts R2, costo 7 budget, max 2 in tutta la trattativa)
      const bestDossier = DOSSIERS
        .map(d => {
          const lv = leadParty.stances[d.key] ?? 2;
          const cv = cand.stances[d.key] ?? 2;
          return { d, gap: Math.abs(lv - cv), targetVal: cv > lv ? lv + 1 : lv - 1 };
        })
        .filter(x => x.gap >= 2)
        .sort((a, b) => b.gap - a.gap)[0];
      if (bestDossier && totalCost + cost + 7 <= budgetLeft) {
        effectiveScore += progBonusVal;
        cost += 7;
        localDossierUsed++;
        dossierConcession = {
          dossierKey: bestDossier.d.key,
          title: bestDossier.d.title,
          targetVal: bestDossier.targetVal
        };
      }
    }

    if (effectiveScore < acceptThreshold) {
      return {
        accepted: false,
        baseScore,
        effectiveScore,
        reason: `Affinità insufficiente (${effectiveScore}/${acceptThreshold}) con ${cand.short}`
      };
    }

    totalCost += cost;
    if (effectiveScore < minEffectiveScore) minEffectiveScore = effectiveScore;
    memberConcessions.push({
      partnerId: cand.id,
      baseScore,
      effectiveScore,
      cost,
      usedMinistryConcession,
      dossierConcession,
      isPoached
    });
  }

  return {
    accepted: true,
    members: validCands,
    seatsAdded: validCands.reduce((s, x) => s + x.seats, 0),
    cost: totalCost,
    dossierUsedCount: localDossierUsed - dossierConcessionsUsed,
    effectiveScore: minEffectiveScore,
    baseScore: Math.min(...memberConcessions.map(x => x.baseScore)),
    concessions: memberConcessions
  };
}

export function attemptPoliticalMajorityNegotiation(mandateForce, roundNum = 1, opts = {}) {
  const excludedIds = opts?.excludedPartyIds instanceof Set ? opts.excludedPartyIds : new Set();
  const candInfo = resolveMandateCandidateForForce(mandateForce, opts);
  if (!candInfo.formateurName || !candInfo.formateurParty) {
    return {
      ok: false,
      roundNum,
      force: mandateForce,
      formateurName: mandateForce?.lead?.leader || 'Nessuno',
      formateurParty: mandateForce?.lead || null,
      members: [],
      seats: 0,
      maxReachedSeats: 0,
      concessions: [],
      reason: 'Nessun leader disponibile fuori cooldown istituzionale'
    };
  }

  const formateurParty = candInfo.formateurParty;
  let tableMembers = mandateForce.members.filter(m => m && m.seats > 0 && !excludedIds.has(m.id));
  if (tableMembers.length === 0) {
    return {
      ok: false,
      roundNum,
      force: mandateForce,
      formateurName: candInfo.formateurName,
      formateurParty,
      members: [],
      seats: 0,
      maxReachedSeats: 0,
      concessions: [],
      reason: 'Forza priva di seggi disponibili al tavolo'
    };
  }

  let seats = tableMembers.reduce((s, m) => s + m.seats, 0);
  if (seats >= 201) {
    return {
      ok: true,
      alreadyMajority: true,
      roundNum,
      force: mandateForce,
      formateurName: candInfo.formateurName,
      formateurParty,
      isColleagueSub: candInfo.isColleagueSub,
      isCoalitionRelay: candInfo.isCoalitionRelay,
      relayAgreedWithLeader: candInfo.relayAgreedWithLeader || null,
      relayAgreedWithPartyShort: candInfo.relayAgreedWithPartyShort || null,
      blockedLeaderName: candInfo.blockedLeaderName,
      isBisMandate: candInfo.isBisMandate,
      members: tableMembers,
      seats,
      maxReachedSeats: seats,
      concessions: [],
      rejectedNotes: []
    };
  }

  let budgetLeft = roundNum === 1 ? 36 : (opts?.origin === 'crisis' ? 46 : 42);
  let dossierConcessionsUsed = 0;
  const concessions = [];
  const rejectedNotes = [];

  // Costruisce pool di coalizioni esterne intere e singoli partiti esterni
  const evalNextRound = (requireStrongForExtra = false) => {
    const inTableIds = new Set(tableMembers.map(m => m.id));
    const extParties = (game.parties || []).filter(pt => pt && pt.seats > 0 && !inTableIds.has(pt.id) && !excludedIds.has(pt.id) && !isClosedRegionalParty(pt));

    // 1. Coalizioni esterne intere (senza loyaltyPenalty)
    const extCoalGroups = {};
    extParties.forEach(pt => {
      if (pt.coalId && pt.coalId !== 'none') {
        if (!extCoalGroups[pt.coalId]) extCoalGroups[pt.coalId] = [];
        extCoalGroups[pt.coalId].push(pt);
      }
    });

    const options = [];
    Object.entries(extCoalGroups).forEach(([cid, group]) => {
      if (group.length < 2) return;
      const res = evaluateNegotiationOffer(formateurParty, tableMembers, group, roundNum, budgetLeft, {
        ...opts,
        isPoached: false,
        dossierConcessionsUsed
      });
      if (res.accepted) {
        if (!requireStrongForExtra || res.baseScore >= 60) {
          options.push({ kind: 'coal', cid, res, rankScore: res.effectiveScore * 1.2 + res.seatsAdded * 0.45 + 6 });
        }
      } else if (!requireStrongForExtra && rejectedNotes.length < 5) {
        rejectedNotes.push(res.reason);
      }
    });

    // 2. Singoli partiti esterni (poaching con loyaltyPenalty se appartiene a un'altra coalizione multi-membro)
    extParties.forEach(pt => {
      const coalCount = (pt.coalId && pt.coalId !== 'none') ? game.parties.filter(x => x.coalId === pt.coalId && x.seats > 0).length : 0;
      const isPoached = coalCount >= 2;
      const res = evaluateNegotiationOffer(formateurParty, tableMembers, pt, roundNum, budgetLeft, {
        ...opts,
        isPoached,
        dossierConcessionsUsed
      });
      if (res.accepted) {
        if (!requireStrongForExtra || res.baseScore >= 60) {
          options.push({ kind: 'party', pt, res, rankScore: res.effectiveScore * 1.2 + res.seatsAdded * 0.45 });
        }
      } else if (!requireStrongForExtra && rejectedNotes.length < 5) {
        rejectedNotes.push(res.reason);
      }
    });

    options.sort((a, b) => b.rankScore - a.rankScore);
    return options[0] || null;
  };

  let guard = 0;
  while (seats < 201 && guard < 20) {
    guard++;
    const best = evalNextRound(false);
    if (!best) break;
    best.res.members.forEach(m => tableMembers.push(m));
    seats += best.res.seatsAdded;
    budgetLeft -= best.res.cost;
    dossierConcessionsUsed += best.res.dossierUsedCount;
    best.res.concessions.forEach(c => { if (c.usedMinistryConcession || c.dossierConcession) concessions.push(c); });
  }

  // Se la maggioranza è appena sopra 201 (< 216), aggancia un eventuale ulteriore partner molto affine (baseScore >= 60)
  if (seats >= 201 && seats < 216) {
    const extra = evalNextRound(true);
    if (extra) {
      extra.res.members.forEach(m => tableMembers.push(m));
      seats += extra.res.seatsAdded;
      budgetLeft -= extra.res.cost;
      extra.res.concessions.forEach(c => { if (c.usedMinistryConcession || c.dossierConcession) concessions.push(c); });
    }
  }

  tableMembers.sort((a, b) => (b.seats - a.seats) || (b.poll - a.poll));
  // Al 2° turno se un partito alleato ha >= 25 seggi ed è più grande del pivot (e non è la forza del 1° tentativo fallito), guida lui
  let finalFormateurParty = formateurParty;
  let finalFormateurName = candInfo.formateurName;
  if (roundNum === 2 && tableMembers[0] && tableMembers[0].id !== formateurParty.id && tableMembers[0].seats >= 25 && tableMembers[0].id !== opts?.avoidLeaderPartyId) {
    const altCand = resolveMandateCandidateForForce({ members: [tableMembers[0]], lead: tableMembers[0], seats: tableMembers[0].seats }, opts);
    if (altCand.formateurName) {
      finalFormateurParty = tableMembers[0];
      finalFormateurName = altCand.formateurName;
    }
  }

  return {
    ok: seats >= 201,
    alreadyMajority: false,
    roundNum,
    force: mandateForce,
    formateurName: finalFormateurName,
    formateurParty: finalFormateurParty,
    isColleagueSub: candInfo.isColleagueSub,
    isCoalitionRelay: candInfo.isCoalitionRelay,
    relayAgreedWithLeader: candInfo.relayAgreedWithLeader || null,
    relayAgreedWithPartyShort: candInfo.relayAgreedWithPartyShort || null,
    blockedLeaderName: candInfo.blockedLeaderName,
    isBisMandate: candInfo.isBisMandate,
    members: tableMembers,
    seats,
    maxReachedSeats: seats,
    concessions,
    rejectedNotes: [...new Set(rejectedNotes)].slice(0, 4)
  };
}

export function applyNegotiatedConcessions(leadParty, members, concessions = [], coalKey = 'none') {
  if (!leadParty) return coalKey;
  let appliedDossiers = 0;
  (concessions || []).forEach(c => {
    if (c.dossierConcession && appliedDossiers < 2) {
      leadParty.stances[c.dossierConcession.dossierKey] = Math.max(0, Math.min(4, c.dossierConcession.targetVal));
      adjPairRel(leadParty.id, c.partnerId, 8);
      appliedDossiers++;
    }
    if (c.usedMinistryConcession) {
      game.allySatisfaction[c.partnerId] = Math.min(96, (game.allySatisfaction[c.partnerId] || 78) + 10);
      adjPairRel(leadParty.id, c.partnerId, 6);
    }
  });

  // Se un partito esterno ha abbandonato una vecchia coalizione lasciando fuori ex alleati con seggi, esce dalla vecchia coalizione
  const memberIds = new Set(members.map(m => m.id));
  let anyCoalChanged = false;
  members.forEach(pt => {
    if (!pt || !pt.coalId || pt.coalId === 'none') return;
    const leftBehind = (game.parties || []).some(other => other.coalId === pt.coalId && other.seats > 0 && !memberIds.has(other.id));
    if (leftBehind) {
      const oldCName = getCoalName(pt.coalId);
      pt.coalId = 'none';
      anyCoalChanged = true;
      addFeed(`🔄 <strong>Riallineamento parlamentare:</strong> <strong>${pt.name} (${pt.short})</strong> lascia <em>${oldCName}</em> per sostenere la nuova maggioranza guidata da <strong>${leadParty.short}</strong>.`, 'ai');
    }
  });
  if (anyCoalChanged) reconcileCoalitionsState();

  // Se il partito guida era fuori coalizione (es. Fiamma Sovrana) e forma una maggioranza di >= 2 partiti, fonda la nuova coalizione di governo
  const coalEligibleMembers = members.filter(pt => pt && !isClosedRegionalParty(pt));
  let finalCoalKey = (coalKey && !String(coalKey).startsWith('SOLO_') && coalKey !== 'none') ? coalKey : leadParty.coalId;
  if ((!finalCoalKey || finalCoalKey === 'none') && coalEligibleMembers.length >= 2 && !isClosedRegionalParty(leadParty)) {
    const newCid = `coal_gov_${leadParty.id}_${game.turn}`;
    const usedNames = Object.values(game.coalitions || {}).map(c => c?.name).filter(Boolean);
    const coalName = generateRealisticCoalitionName(coalEligibleMembers, usedNames);
    if (!game.coalitions) game.coalitions = { none: { id: 'none', name: 'Non Coalizzati' } };
    game.coalitions[newCid] = {
      id: newCid,
      name: coalName,
      leaderPartyId: leadParty.id,
      consecutiveDefeats: 0,
      formedTurn: game.turn,
      lastRenamedTurn: game.turn,
      isCustomNamed: false
    };
    leadParty.coalId = newCid;
    coalEligibleMembers.forEach(pt => {
      if (pt.id !== leadParty.id && (!pt.coalId || pt.coalId === 'none') && computeCompat(leadParty, pt).score >= 52) {
        pt.coalId = newCid;
      }
    });
    finalCoalKey = newCid;
    reconcileCoalitionsState();
    refreshAllCoalitionNames({ structural: true, silent: true });
    addFeed(`🤝 <strong>Nasce la nuova coalizione "${coalName.toUpperCase()}":</strong> Intesa di governo attorno a <strong>${leadParty.short}</strong> (${coalEligibleMembers.map(m => m.short).join('-')}).`, 'ok');
  }
  return finalCoalKey || 'none';
}

export function selectSecondMandateForce(forces, failedFirstForce, opts = {}) {
  const candidates = forces.filter(f => f.key !== failedFirstForce?.key);
  if (candidates.length === 0) return null;
  const secondForce = candidates[0];
  const pivotForce = candidates.find(f => f.key !== secondForce.key && f.weightedIdeo >= 1.40 && f.weightedIdeo <= 2.60 && f.seats >= 18) || null;
  const round2Opts = { ...opts, avoidLeaderPartyId: failedFirstForce?.lead?.id || null };

  const attemptSecond = attemptPoliticalMajorityNegotiation(secondForce, 2, round2Opts);
  if (attemptSecond.ok) return attemptSecond;

  if (pivotForce) {
    const attemptPivot = attemptPoliticalMajorityNegotiation(pivotForce, 2, round2Opts);
    if (attemptPivot.ok) return attemptPivot;
  }
  return attemptSecond;
}

export function isIndependentPlayerEligibleForEmergencySummon() {
  if (game.partyRole !== 'independent' || game.playerPartyId !== 'ind') return false;
  if (game.isRetired || game.isImprisoned || game.inExile || game.president?.isPlayer) return false;
  if (isBlockedByInstitutionalCooldown('player_leader_pol', game.leader?.name, 'pm')) return false;
  if (getPoliticianAge(game.leader) < 50) return false;
  if (getPoliticianReputation(game.leader) < 75) return false;
  const hist = Array.isArray(game.leader?.history) ? game.leader.history : [];
  const highOfficeRe = /Presidente del Consiglio|Ministro|Presidente del Senato|Presidente della Camera|Presidente della Regione|Governatore/i;
  const hasHighOffice = hist.some(entry => highOfficeRe.test(String(entry || '')));
  const isLongTrustedStatesman = (game.turn >= 1095 && (game.president?.trust || 0) >= 82);
  if (!hasHighOffice && !isLongTrustedStatesman) return false;
  return Math.random() < 0.30;
}

function clearConsultationPendingDecisions() {
  if (game.pendingDecision && (game.pendingDecision.reopenType === 'consultations' || game.pendingDecision.reopenType === 'manual_gov_formation')) {
    clearPendingDecision(game.pendingDecision.key);
  }
}

function openQuirinaleConsultationsChronicleModal(title, bodyHtml, buttonLabel = '🏛️ Prendi atto') {
  clearConsultationPendingDecisions();
  openModal(title, bodyHtml, [{ label: buttonLabel, fn: () => {
    closeModal();
    updateAllUI();
    if (game._pendingPlayerSpeakerOffer) {
      const off = game._pendingPlayerSpeakerOffer;
      game._pendingPlayerSpeakerOffer = null;
      openPlayerSpeakerOfferModal(off);
    }
  } }]);
}

function openCoalitionGovOfferToPlayerModal(result, context, onDecision) {
  const player = getP();
  const conc = (result.concessions || []).find(c => c.partnerId === player.id);
  const elecHtml = context.origin === 'elections' ? buildElectionSeatsTableHtml(context.electionSortedParties) : '';
  const offerDetail = conc
    ? `Offerta speciale per <strong>${player.short}</strong>: ${conc.usedMinistryConcession ? '<strong>Ministero di peso / Cencelli rafforzato</strong>' : ''}${conc.usedMinistryConcession && conc.dossierConcession ? ' + ' : ''}${conc.dossierConcession ? `<strong>compromesso programmatico su "${conc.dossierConcession.title}"</strong>` : ''}.`
    : `Ripartizione ordinaria dei Ministeri col <strong>Manuale Cencelli</strong> in proporzione ai tuoi <strong>${player.seats} seggi</strong>.`;

  const offerKey = `consultations:coal_offer:${result.formateurParty.id}:${game.turn}`;
  openModal(`🤝 Proposta di Governo da ${result.formateurName} (${result.formateurParty.short})`,
    `<div style="font-size:13px; line-height:1.55; color:var(--text);">
      ${elecHtml}
      Il Presidente del Consiglio incaricato <strong>${result.formateurName}</strong> (${result.formateurParty.name}) chiede ufficialmente a <strong>${player.name} (${player.short})</strong> di entrare nella maggioranza di governo (<strong>${result.seats}/400 seggi</strong> totali con ${result.members.map(m => m.short).join('-')}).<br><br>
      <div style="background:var(--bg-2); border:1px solid var(--gold-bd); border-radius:8px; padding:10px; margin-bottom:8px;">
        ${offerDetail}
      </div>
      Decidi esclusivamente per il tuo partito <strong>${player.short}</strong>:
    </div>`,
    [
      {
        label: `🤝 Accetta il Patto di Governo: ${player.short} entra nella Maggioranza ${result.formateurName}`,
        fn: () => { clearPendingDecision(offerKey); closeModal(); onDecision(true); }
      },
      {
        label: `⚔️ Rifiuta e porta ${player.short} all'Opposizione`,
        fn: () => { clearPendingDecision(offerKey); closeModal(); onDecision(false); }
      }
    ],
    {
      kind: 'decision',
      eventKey: offerKey,
      pendingDecision: { key: offerKey, title: `Proposta Governo ${result.formateurName}`, reopenType: 'consultations', payload: { ctx: context } },
      reopenHandler: () => openCoalitionGovOfferToPlayerModal(result, context, onDecision)
    }
  );
}

function openUnityGovPartyChoiceForPlayerModal(context, reasonLabel, onDecision) {
  const player = getP();
  const elecHtml = context.origin === 'elections' ? buildElectionSeatsTableHtml(context.electionSortedParties) : '';
  const unityKey = `consultations:unity_choice:${game.turn}`;
  openModal(`🏛️ Governo di Unità Nazionale — Scelta di ${player.short}`,
    `<div style="font-size:13px; line-height:1.55; color:var(--text);">
      ${elecHtml}
      <strong>Motivazione del Quirinale:</strong> ${reasonLabel}.<br><br>
      Il Presidente della Repubblica <strong>${game.president.name}</strong> conferisce l'incarico per un <strong>Governo di Unità Nazionale</strong> e invita i gruppi parlamentari responsabili a sostenere l'esecutivo.<br><br>
      In quanto Segretario di <strong>${player.name} (${player.short}, ${player.seats} seggi)</strong>, decidi esclusivamente la posizione del tuo partito:
    </div>`,
    [
      {
        label: `🤝 Entra nella Maggioranza di Unità Nazionale (${player.short} ottiene dicasteri col Cencelli)`,
        fn: () => { clearPendingDecision(unityKey); closeModal(); onDecision(true); }
      },
      {
        label: `⚔️ Scegli l'Opposizione Costituzionale (${player.short} resta fuori dal Governo)`,
        fn: () => { clearPendingDecision(unityKey); closeModal(); onDecision(false); }
      }
    ],
    {
      kind: 'decision',
      eventKey: unityKey,
      pendingDecision: { key: unityKey, title: `Governo di Unità Nazionale`, reopenType: 'consultations', payload: { ctx: context } },
      reopenHandler: () => openUnityGovPartyChoiceForPlayerModal(context, reasonLabel, onDecision)
    }
  );
}

function openPlayerFormateurNegotiationModal(force, roundNum, context, restoredState = null) {
  const player = getP();
  const baseMembers = force.members.filter(m => m.seats > 0);
  const selectedIds = new Set(
    (Array.isArray(restoredState?.selectedIds) && restoredState.selectedIds.length > 0)
      ? restoredState.selectedIds
      : baseMembers.map(m => m.id)
  );
  let budgetLeft = Number.isFinite(Number(restoredState?.budgetLeft)) ? Number(restoredState.budgetLeft) : (roundNum === 1 ? 36 : 42);
  let dossierUsed = Number.isFinite(Number(restoredState?.dossierUsed)) ? Number(restoredState.dossierUsed) : 0;
  const acceptedConcessions = Array.isArray(restoredState?.acceptedConcessions) ? [...restoredState.acceptedConcessions] : [];
  const negKey = `consultations:formateur_neg:${roundNum}:${game.turn}`;
  let resolved = false;

  const renderTable = () => {
    if (resolved) return;
    const curMembers = game.parties.filter(pt => selectedIds.has(pt.id));
    const curSeats = curMembers.reduce((s, m) => s + m.seats, 0);
    const elecHtml = context.origin === 'elections' ? buildElectionSeatsTableHtml(context.electionSortedParties) : '';
    const external = game.parties.filter(pt => pt.seats > 0 && !selectedIds.has(pt.id)).sort((a, b) => b.seats - a.seats);

    const extRows = external.map(pt => {
      const coalCount = (pt.coalId && pt.coalId !== 'none') ? game.parties.filter(x => x.coalId === pt.coalId && x.seats > 0).length : 0;
      const ev = evaluateNegotiationOffer(player, curMembers, pt, roundNum, budgetLeft, {
        ...context,
        isPoached: coalCount >= 2,
        dossierConcessionsUsed: dossierUsed
      });
      return { pt, ev };
    });

    const lockedRows = extRows.slice(0, 6).filter(({ ev }) => !ev.accepted);
    const lockedHtml = lockedRows.length > 0
      ? `<div style="margin-top:8px; padding:7px 9px; border-radius:8px; background:rgba(15,23,42,0.55); border:1px solid var(--border); font-size:11.5px; color:var(--muted);">
          <strong style="color:#cbd5e1;">Gruppi indisponibili al tavolo:</strong>
          ${lockedRows.map(({ pt, ev }) => `<div style="margin-top:3px;">🔒 <strong>${pt.short}</strong> (+${pt.seats} seggi): ${ev.reason}</div>`).join('')}
        </div>`
      : '';

    const boxHtml = `
      <div style="font-size:13px; line-height:1.5; color:var(--text);">
        ${elecHtml}
        <strong>${roundNum}° Incarico con Riserva conferito a ${game.leader.name} (${player.short})</strong><br>
        Maggioranza attuale al tavolo: <strong style="color:${curSeats >= 201 ? '#34d399' : '#fbbf24'};">${curSeats} / 400 seggi</strong> (servono <strong>201</strong>) • Budget concessioni residuo: <strong>${budgetLeft}</strong> • Compromessi programmatici usati: <strong>${dossierUsed}/2</strong><br>
        <em>Alleati al tavolo: ${curMembers.map(m => `${m.short} (${m.seats})`).join(', ')}</em>
        ${lockedHtml}
      </div>
    `;

    const actions = [];
    if (curSeats >= 201) {
      actions.push({
        label: `🇮🇹 Sciogli Positivamente la Riserva (${curSeats}/400 seggi) e Componi i Ministri →`,
        fn: () => {
          if (resolved) return;
          resolved = true;
          clearPendingDecision(negKey);
          closeModal({ resolveDecision: true, eventKey: negKey });
          const finalKey = applyNegotiatedConcessions(player, curMembers, acceptedConcessions, force.key);
          openManualGovernmentFormationModal(curMembers, game.leader.name, finalKey);
        }
      });
    }

    extRows.slice(0, 6).forEach(({ pt, ev }) => {
      if (ev.accepted) {
        const conc = ev.concessions[0];
        const tag = conc?.usedMinistryConcession || conc?.dossierConcession
          ? ` [Concessioni: ${conc.usedMinistryConcession ? 'Ministero ' : ''}${conc.dossierConcession ? `"${conc.dossierConcession.title}"` : ''}]`
          : ' [Intesa naturale]';
        actions.push({
          label: `🤝 Aggrega ${pt.name} (${pt.short}, +${pt.seats} seggi • Aff. ${ev.effectiveScore})${tag}`,
          fn: () => {
            if (resolved) return;
            selectedIds.add(pt.id);
            budgetLeft -= ev.cost;
            dossierUsed += ev.dossierUsedCount;
            ev.concessions.forEach(c => acceptedConcessions.push(c));
            addFeed(`🤝 <strong>Tavolo di governo:</strong> ${pt.short} (+${pt.seats} seggi) entra nella maggioranza in formazione con ${game.leader.name}!`, 'ok');
            renderTable();
          }
        });
      }
    });

    actions.push({
      label: `📜 Rimetti il Mandato al Quirinale (rinuncia all'incarico)`,
      fn: () => {
        if (resolved) return;
        resolved = true;
        clearPendingDecision(negKey);
        closeModal({ resolveDecision: true, eventKey: negKey });
        recordInstitutionalMemory({
          polId: 'player_leader_pol',
          name: game.leader.name,
          partyId: player.id,
          kind: 'mandate_refusal',
          cooldownDays: 730,
          reason: `Rimissione del ${roundNum}° mandato esplorativo al Quirinale`
        });
        addFeed(`📜 <strong>Mandato rimesso:</strong> ${game.leader.name} (${player.short}) rimette il ${roundNum}° incarico nelle mani di ${game.president.name}.`, 'cr');
        runQuirinaleConsultationsFlow({
          ...context,
          _skipPlayerFormateurRound: roundNum,
          _forcedFailedFirst: force,
          _forcedFailedFirstKey: force.key
        });
      }
    });

    openModal(`🏛️ Trattative di Governo — ${roundNum}° Incarico (${curSeats}/201 seggi)`, boxHtml, actions, {
      kind: 'decision',
      eventKey: negKey,
      pendingDecision: {
        key: negKey,
        title: `Trattative di Governo (${roundNum}° Incarico)`,
        reopenType: 'consultations',
        payload: {
          subType: 'formateur_neg',
          roundNum,
          forceKey: force.key,
          selectedIds: [...selectedIds],
          budgetLeft,
          dossierUsed,
          acceptedConcessions: [...acceptedConcessions],
          ctx: { ...context, _skipPlayerFormateurRound: roundNum - 1 }
        }
      },
      reopenHandler: () => renderTable()
    });
  };

  renderTable();
}

function evaluateCrisisPartyLeadershipChallenge(fallenPMName, ctx = {}) {
  if (ctx?.origin !== 'crisis' || ctx?.wasTechnicalGov || !fallenPMName) return null;
  const fNorm = normPolName(fallenPMName);
  const pmParty = (game.parties || []).find(pt => pt && normPolName(pt.leader) === fNorm);
  if (!pmParty || pmParty.id === game.playerPartyId) return null;

  const weakened = Boolean(
    ctx.noConfidencePassed ||
    ctx.pmResignedVoluntarily ||
    (pmParty.leaderTrust || 75) < 60 ||
    (pmParty.cohesion || 75) < 60 ||
    game.bisMandateUsedInLegislature
  );
  if (!weakened) return null;

  const pChange = ctx.noConfidencePassed
    ? 0.38
    : (ctx.pmResignedVoluntarily ? 0.30 : ((pmParty.leaderTrust || 75) < 55 ? 0.32 : 0.20));
  if (Math.random() >= pChange) return null;

  const newSec = selectBestPartyLeaderCandidate(pmParty.id, {
    excludeNames: [fallenPMName],
    role: 'secretary',
    fallbackGenerator: (pid, o) => generateNewPolitician(pid, o)
  });
  if (!newSec || normPolName(newSec.name) === fNorm) return null;

  const oldSec = pmParty.leader;
  pmParty.leader = newSec.name;
  pmParty.leaderAge = getPoliticianAge(newSec);
  const oldPol = POLITICIANS.find(x => normPolName(x.name) === fNorm);
  if (oldPol && isPoliticianActive(oldPol, { excludePlayer: true }) && getEffectivePoliticianPartyId(oldPol) === pmParty.id) {
    pmParty.wingLeader = oldSec;
    pmParty.wingAge = getPoliticianAge(oldPol);
  }
  pmParty.cohesion = Math.max(35, (pmParty.cohesion || 75) - 12);
  pmParty.leaderTrust = 74;
  applyPersistentPollDelta(game, pmParty.id, -0.45);
  recalcPolls(true);
  syncPartyNameWithLeader(pmParty, newSec.name);
  recordPoliticianHistory(oldSec, `Lascia la Segreteria Nazionale di ${pmParty.short} dopo la caduta del Governo`, `Ex Segretario ${pmParty.short}`);
  recordPoliticianHistory(newSec.name, `Eletto Segretario Nazionale di ${pmParty.short} al Congresso Straordinario dopo la crisi di governo`, `Segretario Nazionale ${pmParty.short}`);
  addFeed(`⚡ <strong>Resa dei conti in ${pmParty.short.toUpperCase()}:</strong> La caduta del Governo travolge la segreteria di <strong>${oldSec}</strong>, che lascia la guida del partito (-0.4% nei sondaggi, coesione al ${pmParty.cohesion}%). L'Assemblea elegge nuovo Segretario Nazionale <strong>${newSec.name}</strong>!`, 'cr');
  setTicker(`Cambio segreteria ${pmParty.short}: ${oldSec} lascia la guida, eletto ${newSec.name}!`);
  return { partyId: pmParty.id, partyShort: pmParty.short, oldLeader: oldSec, newLeader: newSec.name };
}

function describeExPremierDestiny(fallenPMName, newPMName) {
  if (!fallenPMName) return '';
  const cleanFallen = cleanPolDisplayName(fallenPMName);
  const fNorm = normPolName(cleanFallen);
  const nNorm = normPolName(newPMName || '');
  if (!fNorm) return '';
  if (nNorm && fNorm === nNorm) {
    return `${cleanFallen} ottiene la riconferma a Palazzo Chigi`;
  }
  const fPol = POLITICIANS.find(x => normPolName(x.name) === fNorm);
  const fPid = fPol ? getEffectivePoliticianPartyId(fPol) : null;
  const pt = (game.parties || []).find(p => normPolName(p.leader) === fNorm)
    || (fPid ? (game.parties || []).find(p => p.id === fPid) : null);
  if (pt && pt.inGov) {
    if (normPolName(pt.leader) === fNorm) {
      return `${cleanFallen} resta alla guida politica di ${pt.short} fuori dal Consiglio dei Ministri`;
    }
    return `${cleanFallen} lascia Palazzo Chigi e la segreteria di ${pt.short}, restando fuori dal nuovo esecutivo`;
  }
  return `${cleanFallen} guida ${pt ? pt.short : "l'area"} dai banchi dell'Opposizione`;
}

function finalizePoliticalGovAndNotify(result, context, chronicleLines, showSummaryForPlayerParty = false) {
  if (context?.consultationCycleId && game.lastResolvedConsultationCycleId === context.consultationCycleId) return;
  if (context?.consultationCycleId) game.lastResolvedConsultationCycleId = context.consultationCycleId;
  clearConsultationPendingDecisions();
  const leadP = result.formateurParty;
  if (result.isBisMandate) game.bisMandateUsedInLegislature = true;
  const finalCoalKey = applyNegotiatedConcessions(leadP, result.members, result.concessions, result.force?.key || leadP.coalId);
  autoFormGovAI(result.members, result.formateurName, finalCoalKey, { isNewLegislature: context?.origin === 'elections' });

  const player = getP();
  const concTxt = getConcessionsSummaryHtml(result.concessions);
  const elecHtml = context.origin === 'elections' ? buildElectionSeatsTableHtml(context.electionSortedParties) : '';
  const destinyTxt = (context.origin === 'crisis' && context.fallenPM) ? describeExPremierDestiny(context.fallenPM, result.formateurName) : '';
  if (destinyTxt) {
    chronicleLines.push(`<strong>Destino dell'ex Premier:</strong> ${destinyTxt}.`);
  }
  const relayTag = result.isCoalitionRelay ? ` (staffetta concordata con ${result.relayAgreedWithLeader} / ${result.relayAgreedWithPartyShort})` : '';
  const summaryNote = `${result.roundNum}° incarico${relayTag}: Governo politico ${result.formateurName} (${result.members.map(m => m.short).join('-')}, ${result.seats} seggi).`;
  game.lastConsultationsSummary = {
    turn: game.turn,
    dateStr: fmtDate(game.date),
    rounds: result.roundNum,
    outcomeType: result.alreadyMajority
      ? (result.isBisMandate ? 'crisis_bis_reshuffle' : 'political_majority_ready')
      : (result.roundNum === 1
        ? (result.isBisMandate ? 'crisis_bis_enlarged' : (result.isCoalitionRelay ? 'crisis_coalition_relay' : 'political_round1_negotiated'))
        : 'political_round2_negotiated'),
    pmName: result.formateurName,
    pmPartyId: leadP.id,
    seats: result.seats,
    playerSummoned: false,
    reason: summaryNote
  };

  addFeed(`🏛️ <strong>Giura il governo ${result.formateurName.toUpperCase()} (${result.seats}/400 seggi):</strong> ${result.alreadyMajority? (result.isBisMandate? 'Rimpasto e riconferma della maggioranza': 'Maggioranza uscita dalle urne'): `Intesa raggiunta al ${result.roundNum}° incarico con ${result.members.map(m => m.short).join('-')}`}${relayTag}.${destinyTxt ? ` ${destinyTxt}.` : ''}`, 'ok');

  let playerPartyBox = '';
  if (showSummaryForPlayerParty && player && player.id !== 'ind') {
    const myPartyMins = MINISTRIES.filter(m => game.cabinet[m.id]?.partyId === player.id);
    const vpPols = (game.vicePremiers || []).map(vid => POLITICIANS.find(x => x.id === vid)).filter(Boolean);
    const myMin = getPlayerMinistry();
    playerPartyBox = `
      <div style="background:var(--bg-2); border:1px solid var(--gold-bd); border-radius:8px; padding:10px; margin-top:8px;">
        <strong style="color:${player.color};">📊 Delegazione di ${player.name} (${player.seats} seggi) — ${myPartyMins.length} Dicasteri:</strong><br>
        ${myPartyMins.length ? myPartyMins.map(m => `• <strong>${m.name}:</strong> ${game.cabinet[m.id]?.name}${vpPols.some(v => v.id === game.cabinet[m.id]?.id) ? ' ⭐ <em>(Vicepremier)</em>' : ''}`).join('<br>') : '• Rappresentanza parlamentare di maggioranza'}
        ${myMin ? `<div style="margin-top:6px; color:#34d399; font-weight:800;">💼 Tuo Incarico Personale: ${myMin.ministry.name}</div>` : ''}
      </div>
    `;
  }

  openQuirinaleConsultationsChronicleModal(
    `🏛️ Consultazioni Concluse — Nasce il Governo ${result.formateurName} (${result.seats} seggi)`,
    `<div style="font-size:13px; line-height:1.55; color:var(--text);">
      ${elecHtml}
      <div style="margin-bottom:8px;">${chronicleLines.map(l => `<div>• ${l}</div>`).join('')}</div>
      <div style="background:var(--bg-2); border:1px solid var(--border); border-radius:8px; padding:9px;">
        <strong>Presidente del Consiglio:</strong> <strong style="color:var(--gold-lt);">${result.formateurName}</strong> (${leadP.name})<br>
        <strong>Maggioranza:</strong> ${result.members.map(m => m.short).join('-')} (<strong>${result.seats}/400 seggi</strong>)<br>
        <strong>Concessioni negoziate:</strong> ${concTxt}
      </div>
      ${playerPartyBox}
    </div>`,
    showSummaryForPlayerParty ? '🇮🇹 Prendi atto del Giuramento della Maggioranza' : '🏛️ Prendi atto del Giuramento al Quirinale'
  );
}

function openQuirinalePresidentPlayerDeskModal(context, forces) {
  const f1 = forces[0];
  const f2 = forces[1] || null;
  const elecHtml = context.origin === 'elections' ? buildElectionSeatsTableHtml(context.electionSortedParties) : '';
  const daysSinceLastElec = game.turn - (game.lastElectionTurn || -999);
  const canDissolve = !isSemestreBianco() && (context.wasTechnicalGov || context.pmResignedVoluntarily || context.brokenByPartyId || (f1.seats < 201 && daysSinceLastElec >= 60));

  const actions = [];
  if (f1) {
    actions.push({
      label: `🏛️ Conferisci Mandato alla 1ª Forza: ${f1.label} (${f1.lead.leader}, ${f1.seats} seggi)`,
      fn: () => {
        closeModal();
        const r1 = attemptPoliticalMajorityNegotiation(f1, 1, context);
        if (r1.ok) {
          finalizePoliticalGovAndNotify(r1, context, [`Dal Colle hai conferito il mandato a <strong>${r1.formateurName}</strong> che ha costruito una maggioranza di <strong>${r1.seats} seggi</strong>.`]);
        } else {
          addFeed(`📜 <strong>Mandato fallito:</strong> ${r1.formateurName} si ferma a ${r1.maxReachedSeats}/201 seggi e rimette l'incarico al Colle.`, 'cr');
          openQuirinalePresidentPlayerDeskModal({ ...context, reasonText: `${r1.formateurName} ha fallito il mandato (${r1.maxReachedSeats}/201 seggi).` }, forces);
        }
      }
    });
  }
  if (f2) {
    actions.push({
      label: `🧭 Conferisci Mandato Esplorativo alla 2ª Forza / Pivot (${f2.label}, ${f2.seats} seggi)`,
      fn: () => {
        closeModal();
        const r2 = selectSecondMandateForce(forces, f1, context);
        if (r2 && r2.ok) {
          finalizePoliticalGovAndNotify(r2, context, [`Dal Colle hai conferito il mandato esplorativo a <strong>${r2.formateurName}</strong> che ha raggiunto <strong>${r2.seats} seggi</strong>.`]);
        } else {
          addFeed(`📜 <strong>2° Mandato fallito:</strong> Anche ${r2?.formateurName || f2.lead.leader} si ferma sotto la maggioranza assoluta.`, 'cr');
          openQuirinalePresidentPlayerDeskModal({ ...context, reasonText: 'Entrambi i mandati esplorativi sono falliti.' }, forces);
        }
      }
    });
  }
  if (game.stateForm !== 'premierato') {
    actions.push({
      label: `🤝 Nomina un Governo di Unità Nazionale a Guida Tecnica`,
      fn: () => {
        closeModal();
        formTechnicalGovernment(null, 'stabilità', { mode: 'unity' });
        if (context.origin === 'elections') game.nextElectionDate = new Date(game.date.getFullYear() + 2, game.date.getMonth(), game.date.getDate());
        updateAllUI();
      }
    });
    actions.push({
      label: `🛡️ Nomina un Governo Tecnico Puro del Presidente`,
      fn: () => {
        closeModal();
        formTechnicalGovernment(null, 'stabilità', { mode: 'pure_tech' });
        if (context.origin === 'elections') game.nextElectionDate = new Date(game.date.getFullYear() + 2, game.date.getMonth(), game.date.getDate());
        updateAllUI();
      }
    });
  }
  if (canDissolve) {
    actions.push({
      label: `🗳️ Firma il Decreto di Scioglimento delle Camere (Art. 88 Cost., elezioni in 45g)`,
      fn: () => {
        closeModal();
        startElectoralCampaign(`Scioglimento anticipato delle Camere firmato dal Presidente della Repubblica ${game.leader.name}.`);
      }
    });
  }

  const deskKey = `consultations:pres_desk:${game.turn}`;
  openModal(`👑 Studio alla Vetrata — Decisione Presidenziale di ${game.leader.name}`,
    `<div style="font-size:13px; line-height:1.55; color:var(--text);">
      ${elecHtml}
      In qualità di <strong>Presidente della Repubblica Italiana</strong>, eserciti le prerogative costituzionali degli Artt. 88 e 92 Cost.<br>
      <em>${context.reasonText || `Crisi dopo il Governo ${context.fallenPM || game.currentPM}`}</em>
    </div>`,
    actions.map(a => ({ ...a, fn: () => { clearPendingDecision(deskKey); a.fn(); } })),
    {
      kind: 'decision',
      eventKey: deskKey,
      pendingDecision: { key: deskKey, title: 'Consultazioni al Quirinale (Studio alla Vetrata)', reopenType: 'consultations', payload: { ctx: context } },
      reopenHandler: () => openQuirinalePresidentPlayerDeskModal(context, forces)
    }
  );
}

export function runQuirinaleConsultationsFlow(context = {}) {
  const origin = context.origin === 'elections' ? 'elections' : 'crisis';
  const consultationCycleId = context.consultationCycleId || `cc_${game.turn}_${game.governmentIndex || 1}_${origin}`;
  if (game.lastResolvedConsultationCycleId === consultationCycleId) {
    clearConsultationPendingDecisions();
    return;
  }
  const ctx = {
    origin,
    consultationCycleId,
    reasonText: context.reasonText || (origin === 'elections' ? 'Nuova Legislatura dopo le elezioni politiche.' : `Crisi del Governo ${context.fallenPM || game.currentPM}.`),
    fallenPM: context.fallenPM || game.currentPM,
    wasTechnicalGov: !!context.wasTechnicalGov,
    brokenByPartyId: context.brokenByPartyId || null,
    pmResignedVoluntarily: !!context.pmResignedVoluntarily,
    noConfidencePassed: !!context.noConfidencePassed,
    pmDefected: !!context.pmDefected,
    _skipPlayerFormateurRound: Number(context._skipPlayerFormateurRound) || 0,
    _forcedFailedFirstKey: context._forcedFailedFirstKey || context._forcedFailedFirst?.key || null,
    _leadershipChallengeChecked: Boolean(context._leadershipChallengeChecked),
    _leadershipShiftInfo: context._leadershipShiftInfo || null,
    electionSortedParties: context.electionSortedParties || [...game.parties].sort((a, b) => b.seats - a.seats)
  };

  if (game.stateForm === 'premierato' && origin === 'crisis') {
    game.lastResolvedConsultationCycleId = consultationCycleId;
    clearConsultationPendingDecisions();
    startElectoralCampaign(`Caduta del Governo ${ctx.fallenPM} nel Premierato Elettivo (Simul Stabunt, Simul Cadent)!`);
    return;
  }

  const skipRound = ctx._skipPlayerFormateurRound;
  let leadershipShiftInfo = ctx._leadershipShiftInfo || null;
  if (origin === 'crisis' && ctx.fallenPM) {
    recordOutgoingPremierForCabinetBan(ctx.fallenPM, ctx.reasonText);
    if (skipRound === 0 && !ctx._leadershipChallengeChecked) {
      leadershipShiftInfo = evaluateCrisisPartyLeadershipChallenge(ctx.fallenPM, ctx);
      ctx._leadershipChallengeChecked = true;
      ctx._leadershipShiftInfo = leadershipShiftInfo;
    }
  }

  const forces = buildParliamentaryForcesRanking(ctx);
  if (forces.length === 0) return;
  const f1 = forces[0];

  // Caso speciale: Giocatore È Presidente della Repubblica (unico caso in cui decide il Quirinale!)
  if (game.president?.isPlayer && game.stateForm !== 'presidenziale') {
    if (origin === 'elections' && f1.seats >= 201) {
      const r1 = attemptPoliticalMajorityNegotiation(f1, 1, ctx);
      const art92Key = `consultations:pres_art92:${game.turn}`;
      openModal(`👑 Prassi Costituzionale — Incarico alla Maggioranza`,
        `<div style="font-size:13px; line-height:1.55; color:var(--text);">
          ${buildElectionSeatsTableHtml(ctx.electionSortedParties)}
          La coalizione <strong>${f1.label}</strong> ha raggiunto la maggioranza assoluta (<strong>${f1.seats}/400 seggi</strong>). Per prassi costituzionale conferisci l'incarico a <strong>${r1.formateurName}</strong>.
        </div>`,
        [{ label: `🏛️ Conferisci l'Incarico a ${r1.formateurName}`, fn: () => { clearPendingDecision(art92Key); closeModal(); finalizePoliticalGovAndNotify(r1, ctx, [`Incarico conferito dal Colle alla maggioranza uscita dalle urne (${f1.seats} seggi).`]); } }],
        {
          kind: 'decision',
          eventKey: art92Key,
          pendingDecision: { key: art92Key, title: 'Incarico alla Maggioranza', reopenType: 'consultations', payload: { ctx } },
          reopenHandler: () => runQuirinaleConsultationsFlow(ctx)
        }
      );
      return;
    }
    openQuirinalePresidentPlayerDeskModal(ctx, forces);
    return;
  }

  const player = getP();
  const chronicle = [];
  if (leadershipShiftInfo) {
    chronicle.push(`<strong>Cambio di Segreteria in ${leadershipShiftInfo.partyShort}:</strong> ${leadershipShiftInfo.oldLeader} lascia la guida del partito; eletto nuovo Segretario Nazionale <strong>${leadershipShiftInfo.newLeader}</strong>.`);
  }

  // === PASSO 1: PRIMO INCARICO CON RISERVA ===
  let r1 = null;
  if (skipRound >= 1) {
    r1 = { ok: false, roundNum: 1, force: f1, formateurName: game.leader.name, formateurParty: player, maxReachedSeats: f1.seats, reason: 'Mandato rimesso dal Formateur' };
    chronicle.push(`<strong>1° Incarico:</strong> ${game.leader.name} (${player.short}) ha rimesso il mandato al Quirinale.`);
  } else {
    const r1Cand = resolveMandateCandidateForForce(f1, ctx);
    if (!r1Cand.formateurName) {
      chronicle.push(`<strong>1° Incarico (${f1.label}):</strong> nessun formateur disponibile (${r1Cand.reason || 'Segretario in cooldown'}); il Quirinale passa al mandato esplorativo.`);
      addFeed(`📜 <strong>Passaggio di mano in ${f1.lead.short.toUpperCase()}:</strong> Escluso un reincarico a <strong>${r1Cand.blockedLeaderName || f1.lead.leader}</strong> e scartata l'ipotesi di un Premier di secondo piano interno al partito, il Presidente ${game.president.name} passa al 2° incarico esplorativo.`, 'ai');
      r1 = { ok: false, roundNum: 1, force: f1, formateurName: r1Cand.blockedLeaderName || f1.lead.leader, formateurParty: f1.lead, maxReachedSeats: 0, reason: r1Cand.reason || 'Nessun formateur disponibile' };
    } else {
      const relayMsg = r1Cand.isCoalitionRelay ? ` (staffetta di coalizione concordata con ${r1Cand.relayAgreedWithLeader} / ${r1Cand.relayAgreedWithPartyShort})` : (r1Cand.isBisMandate ? ' (reincarico per rimpasto / maggioranza allargata)' : '');
      addFeed(`🏛️ <strong>Consultazioni al Quirinale (1° incarico):</strong> Il Presidente ${game.president.name} conferisce l'incarico con riserva a <strong>${r1Cand.formateurName}</strong> (${f1.label}, ${f1.seats} seggi)${relayMsg}.`, 'ai');

    const isPlayerFormateur1 = Boolean(
      r1Cand.formateurParty &&
      r1Cand.formateurParty.id === game.playerPartyId &&
      game.partyRole === 'secretary' &&
      !game.isRetired && !game.isImprisoned && !game.inExile &&
      normPolName(r1Cand.formateurName) === normPolName(game.leader.name)
    );

    if (isPlayerFormateur1) {
      if (f1.seats >= 201) {
        const finalMems = f1.members.filter(m => m.seats > 0);
        const resMandKey = `consultations:reserve_mandate:${game.turn}`;
        openModal(`🇮🇹 Incarico con Riserva a ${game.leader.name} (${f1.seats}/400 seggi)`,
          `<div style="font-size:13px; line-height:1.55; color:var(--text);">
            ${origin === 'elections' ? buildElectionSeatsTableHtml(ctx.electionSortedParties) : ''}
            Il Presidente della Repubblica <strong>${game.president.name}</strong> ti conferisce l'incarico con riserva per formare il nuovo Governo (<strong>${f1.label}</strong>, <strong>${f1.seats} seggi</strong>).
          </div>`,
          [
            { label: `🇮🇹 Accetta l'Incarico e Componi la Lista dei Ministri →`, fn: () => { clearPendingDecision(resMandKey); closeModal(); openManualGovernmentFormationModal(finalMems, game.leader.name, f1.key); } },
            {
              label: `📜 Rinuncia all'Incarico`,
              fn: () => {
                clearPendingDecision(resMandKey);
                closeModal();
                recordInstitutionalMemory({ polId: 'player_leader_pol', name: game.leader.name, partyId: player.id, kind: 'mandate_refusal', cooldownDays: 730, reason: 'Rifiuto del 1° incarico al Quirinale' });
                addFeed(`📜 <strong>Rinuncia ALL'INCARICO:</strong> ${game.leader.name} declina il mandato di ${game.president.name}.`, 'cr');
                runQuirinaleConsultationsFlow({ ...ctx, _skipPlayerFormateurRound: 1, _forcedFailedFirst: f1 });
              }
            }
          ],
          {
            kind: 'decision',
            eventKey: resMandKey,
            pendingDecision: { key: resMandKey, title: `Incarico con Riserva a ${game.leader.name}`, reopenType: 'consultations', payload: { ctx } },
            reopenHandler: () => runQuirinaleConsultationsFlow(ctx)
          }
        );
        return;
      }
      openPlayerFormateurNegotiationModal(f1, 1, ctx);
      return;
    }

    r1 = attemptPoliticalMajorityNegotiation(f1, 1, ctx);
    if (r1.ok) {
      chronicle.push(`<strong>1° Incarico (${r1.formateurName}, ${r1.formateurParty.short}):</strong> ${r1.alreadyMajority ? `maggioranza pronta dalle urne (${r1.seats} seggi).` : `trattative riuscite (${r1.seats}/400 seggi con ${r1.members.map(m => m.short).join('-')}).`}`);
      const playerCourted = Boolean(
        player && player.id !== 'ind' && player.seats > 0 &&
        game.partyRole === 'secretary' && !game.isRetired && !game.isImprisoned &&
        r1.members.some(m => m.id === player.id) &&
        r1.formateurParty.id !== player.id
      );
      if (playerCourted) {
        openCoalitionGovOfferToPlayerModal(r1, ctx, (accepted) => {
          if (accepted) {
            finalizePoliticalGovAndNotify(r1, ctx, chronicle, true);
          } else {
            player.inGov = false;
            if (player.coalId && player.coalId !== 'none' && player.coalId === r1.formateurParty.coalId) {
              player.coalId = 'none';
              reconcileCoalitionsState();
            }
            setBetrayal(player.id, r1.formateurParty.id, 365, `Rifiuto di ${player.short} di entrare nel Governo ${r1.formateurName}`);
            const r1Retry = attemptPoliticalMajorityNegotiation(f1, 1, { ...ctx, excludedPartyIds: new Set([player.id]) });
            if (r1Retry.ok) {
              chronicle.push(`Dopo il no di <strong>${player.short}</strong>, ${r1Retry.formateurName} chiude comunque una maggioranza alternativa a <strong>${r1Retry.seats} seggi</strong>.`);
              finalizePoliticalGovAndNotify(r1Retry, ctx, chronicle, false);
            } else {
              addFeed(`📜 <strong>1° Incarico fallito:</strong> Senza ${player.short}, ${r1.formateurName} scende a ${r1Retry.maxReachedSeats}/201 seggi e rimette il mandato al Quirinale!`, 'cr');
              runQuirinaleConsultationsFlow({ ...ctx, _skipPlayerFormateurRound: 1, _forcedFailedFirst: f1 });
            }
          }
        });
        return;
      }
      finalizePoliticalGovAndNotify(r1, ctx, chronicle, false);
      return;
    }

    chronicle.push(`<strong>1° Incarico fallito (${r1.formateurName}, ${r1.formateurParty?.short || f1.lead.short}):</strong> trattative interrotte a quota <strong>${r1.maxReachedSeats}/201 seggi</strong>.`);
    addFeed(`📜 <strong>1° Incarico fallito al Quirinale:</strong> Trattative interrotte a quota ${r1.maxReachedSeats}/201 seggi: <strong>${r1.formateurName}</strong> rimette il mandato al Presidente ${game.president.name}.`, 'cr');
    }
  }

  // === PASSO 2: SECONDO INCARICO ESPLORATIVO / POLITICO ===
  const failedFirst = context._forcedFailedFirst || (ctx._forcedFailedFirstKey ? forces.find(f => f.key === ctx._forcedFailedFirstKey) : null) || f1;
  let r2 = null;
  if (skipRound < 2 && forces.length >= 2) {
    const f2Cand = forces.find(f => f.key !== failedFirst.key);
    if (f2Cand) {
      const f2Res = resolveMandateCandidateForForce(f2Cand, ctx);
      const isPlayerFormateur2 = Boolean(
        f2Res.formateurParty &&
        f2Res.formateurParty.id === game.playerPartyId &&
        game.partyRole === 'secretary' &&
        !game.isRetired && !game.isImprisoned && !game.inExile &&
        normPolName(f2Res.formateurName) === normPolName(game.leader.name)
      );
      addFeed(`🧭 <strong>Consultazioni al Quirinale (2° incarico):</strong> Fallito il primo tentativo, il Presidente ${game.president.name} conferisce il mandato esplorativo a <strong>${f2Res.formateurName || f2Cand.lead.leader}</strong> (${f2Cand.label}, ${f2Cand.seats} seggi).`, 'ai');
      if (isPlayerFormateur2) {
        openPlayerFormateurNegotiationModal(f2Cand, 2, ctx);
        return;
      }
    }

    r2 = selectSecondMandateForce(forces, failedFirst, ctx);
    if (r2 && r2.ok) {
      chronicle.push(`<strong>2° Incarico (${r2.formateurName}, ${r2.formateurParty.short}):</strong> maggioranza alternativa raggiunta (${r2.seats}/400 seggi con ${r2.members.map(m => m.short).join('-')}).`);
      const playerCourted2 = Boolean(
        player && player.id !== 'ind' && player.seats > 0 &&
        game.partyRole === 'secretary' && !game.isRetired && !game.isImprisoned &&
        r2.members.some(m => m.id === player.id) &&
        r2.formateurParty.id !== player.id
      );
      if (playerCourted2) {
        openCoalitionGovOfferToPlayerModal(r2, ctx, (accepted) => {
          if (accepted) {
            finalizePoliticalGovAndNotify(r2, ctx, chronicle, true);
          } else {
            player.inGov = false;
            setBetrayal(player.id, r2.formateurParty.id, 365, `Rifiuto di ${player.short} di entrare nel Governo ${r2.formateurName}`);
            const r2Retry = attemptPoliticalMajorityNegotiation(r2.force, 2, { ...ctx, excludedPartyIds: new Set([player.id]), avoidLeaderPartyId: failedFirst.lead?.id });
            if (r2Retry.ok) {
              finalizePoliticalGovAndNotify(r2Retry, ctx, chronicle, false);
            } else {
              addFeed(`📜 <strong>2° Incarico fallito:</strong> Senza ${player.short}, ${r2.formateurName} non raggiunge i 201 seggi.`, 'cr');
              runQuirinaleConsultationsFlow({ ...ctx, _skipPlayerFormateurRound: 2, _forcedFailedFirst: failedFirst });
            }
          }
        });
        return;
      }
      finalizePoliticalGovAndNotify(r2, ctx, chronicle, false);
      return;
    }

    chronicle.push(`<strong>2° Incarico fallito (${r2?.formateurName || 'nessun pivot'}):</strong> anche il mandato esplorativo si ferma a quota <strong>${r2?.maxReachedSeats || 0}/201 seggi</strong> — stallo politico accertato.`);
    addFeed(`⚠️ <strong>Stallo politico accertato:</strong> Fallito anche il 2° mandato esplorativo (${r2?.maxReachedSeats || 0}/201 seggi). Il Quirinale valuta lo scioglimento o un governo di garanzia.`, 'cr');
  } else if (skipRound >= 2) {
    chronicle.push(`<strong>2° Incarico:</strong> mandato rimesso al Quirinale — stallo politico accertato.`);
  }

  // === PASSO 3: RISOLUZIONE COSTITUZIONALE (SOLO DOPO FALLIMENTO REALE DI PASSO 1 E PASSO 2) ===
  if (game.stateForm === 'premierato') {
    game.lastResolvedConsultationCycleId = consultationCycleId;
    clearConsultationPendingDecisions();
    startElectoralCampaign(`Stallo parlamentare nel Premierato Elettivo dopo due incarichi falliti!`);
    return;
  }

  const daysSinceLastElec = game.turn - (game.lastElectionTurn || -999);
  const isAcuteEmergency = (game.spread >= 210 || (game.budget?.deficit || 0) >= 4.2 || game.gdp <= -0.8);
  const canDissolve = !isSemestreBianco() && daysSinceLastElec >= 180;

  let shouldDissolve = false;
  if (canDissolve && ctx.wasTechnicalGov && !isAcuteEmergency) {
    shouldDissolve = true;
  } else if (canDissolve && !ctx.wasTechnicalGov && !isAcuteEmergency && daysSinceLastElec >= 300) {
    const pDiss = (ctx.noConfidencePassed || ctx.pmResignedVoluntarily)
      ? (game.spread < 185 ? 0.68 : 0.45)
      : (game.spread < 185 ? 0.52 : 0.35);
    shouldDissolve = Math.random() < pDiss;
  }

  if (shouldDissolve) {
    game.lastResolvedConsultationCycleId = consultationCycleId;
    clearConsultationPendingDecisions();
    game.lastConsultationsSummary = {
      turn: game.turn,
      dateStr: fmtDate(game.date),
      rounds: 2,
      outcomeType: 'dissolution_after_deadlock',
      pmName: null,
      seats: 0,
      playerSummoned: false,
      reason: 'Scioglimento anticipato dopo fallimento di due incarichi politici'
    };
    chronicle.push(`<strong>Decisione del Quirinale:</strong> Scioglimento anticipato delle Camere e ritorno alle urne in 45 giorni.`);
    startElectoralCampaign(`Scioglimento delle Camere disposto da ${game.president.name} dopo il fallimento di due tentativi politici.`);
    openQuirinaleConsultationsChronicleModal(
      `🗳️ Stallo Politico — ${game.president.name} Scioglie le Camere`,
      `<div style="font-size:13px; line-height:1.55; color:var(--text);">
        ${chronicle.map(l => `<div>• ${l}</div>`).join('')}<br>
        Le urne si riapriranno tra <strong>45 giorni</strong>.
      </div>`,
      '🗳️ Prendi atto dello Scioglimento delle Camere'
    );
    return;
  }

  const techReason = isAcuteEmergency
    ? `Stallo politico dopo due incarichi falliti ed emergenza economica (Spread ${game.spread} pt, Deficit ${game.budget?.deficit || 0}%)`
    : (isSemestreBianco()
      ? 'Stallo politico in Semestre Bianco (Art. 88 c. 2 Cost., scioglimento vietato)'
      : (daysSinceLastElec < 180
        ? 'Stallo politico a Camere appena elette (evitato voto ravvicinato)'
        : 'Stallo parlamentare dopo due incarichi politici falliti'));

  // Verifica rara e rigorosa per eventuale convocazione eccezionale del giocatore indipendente (0% in cooldown!)
  if (isIndependentPlayerEligibleForEmergencySummon()) {
    const broadTop = [...game.parties].filter(x => x.seats > 0 && !isClosedRegionalParty(x)).sort((a, b) => b.seats - a.seats).slice(0, 4);
    game.lastConsultationsSummary = {
      turn: game.turn,
      dateStr: fmtDate(game.date),
      rounds: 3,
      outcomeType: 'player_emergency_summon',
      pmName: game.leader.name,
      seats: broadTop.reduce((s, x) => s + x.seats, 0),
      playerSummoned: true,
      reason: techReason
    };
    const indSumKey = `consultations:ind_summon:${game.turn}`;
    openModal(`🇮🇹 Convocazione Straordinaria al Quirinale — Emergenza dopo Stallo`,
      `<div style="font-size:13px; line-height:1.55; color:var(--text);">
        ${origin === 'elections' ? buildElectionSeatsTableHtml(ctx.electionSortedParties) : ''}
        <div style="margin-bottom:8px;">${chronicle.map(l => `<div>• ${l}</div>`).join('')}</div>
        <strong>Motivazione:</strong> ${techReason}.<br>
        In virtù del tuo alto profilo istituzionale, età (${getPoliticianAge(game.leader)}a) e Reputazione (${getPoliticianReputation(game.leader)}/100), il Presidente <strong>${game.president.name}</strong> ti propone eccezionalmente la guida di un <strong>Governo Istituzionale di Garanzia</strong>.
      </div>`,
      [
        {
          label: `🇮🇹 Accetta l'Incarico Istituzionale d'Emergenza`,
          fn: () => {
            clearPendingDecision(indSumKey);
            closeModal({ resolveDecision: true, eventKey: indSumKey });
            openManualGovernmentFormationModal(broadTop, game.leader.name, 'none');
          }
        },
        {
          label: `📜 Declina l'Incarico (il Quirinale nomina un Premier Tecnico)`,
          fn: () => {
            clearPendingDecision(indSumKey);
            closeModal({ resolveDecision: true, eventKey: indSumKey });
            if (game.lastResolvedConsultationCycleId === consultationCycleId) return;
            game.lastResolvedConsultationCycleId = consultationCycleId;
            recordInstitutionalMemory({ polId: 'player_leader_pol', name: game.leader.name, partyId: 'ind', kind: 'mandate_refusal', cooldownDays: 730, reason: 'Rifiuto incarico istituzionale d\'emergenza' });
            formTechnicalGovernment(null, 'stabilità', { mode: (game.spread >= 255 || (game.budget?.deficit || 0) >= 4.5) ? 'pure_tech' : 'unity' });
            const cap2y = new Date(game.date.getFullYear() + 2, game.date.getMonth(), game.date.getDate());
            if (origin === 'elections' || !game.nextElectionDate || game.nextElectionDate > cap2y) game.nextElectionDate = cap2y;
            updateAllUI();
          }
        }
      ],
      {
        kind: 'decision',
        eventKey: indSumKey,
        pendingDecision: {
          key: indSumKey,
          title: 'Convocazione Straordinaria al Quirinale',
          reopenType: 'consultations',
          payload: { subType: 'ind_summon', ctx: { ...ctx, _skipPlayerFormateurRound: 2 } }
        }
      }
    );
    return;
  }

  const techMode = (game.spread >= 255 || (game.budget?.deficit || 0) >= 4.5) ? 'pure_tech' : 'unity';
  const antiSystemIds = new Set(['cpi', 'fnv', 'itx', 'dsp', 'prc', 'pap']);
  const canAskPlayerPartyForUnity = Boolean(
    techMode === 'unity' &&
    player && player.id !== 'ind' && player.seats > 0 &&
    !antiSystemIds.has(player.id) && !isExtremeParty(player) &&
    game.partyRole === 'secretary' && !game.isRetired && !game.isImprisoned
  );

  const applyTechOutcome = (playerInGovChoice) => {
    if (game.lastResolvedConsultationCycleId === consultationCycleId) {
      clearConsultationPendingDecisions();
      return;
    }
    game.lastResolvedConsultationCycleId = consultationCycleId;
    clearConsultationPendingDecisions();
    formTechnicalGovernment(null, 'stabilità', { mode: techMode, playerInGov: playerInGovChoice });
    const cap2y = new Date(game.date.getFullYear() + 2, game.date.getMonth(), game.date.getDate());
    if (origin === 'elections' || !game.nextElectionDate || game.nextElectionDate > cap2y) {
      game.nextElectionDate = cap2y;
    }
    game.lastConsultationsSummary = {
      turn: game.turn,
      dateStr: fmtDate(game.date),
      rounds: 3,
      outcomeType: techMode === 'pure_tech' ? 'technical_pure_after_deadlock' : 'technical_unity_after_deadlock',
      pmName: game.currentPM,
      seats: game.parties.filter(pt => pt.inGov).reduce((s, pt) => s + pt.seats, 0),
      playerSummoned: false,
      reason: techReason
    };
    const techDestiny = (origin === 'crisis' && ctx.fallenPM) ? describeExPremierDestiny(ctx.fallenPM, game.currentPM) : '';
    addFeed(`🛡️ <strong>Motivazione Quirinale:</strong> ${techReason}. Nominato <strong>${game.currentPM}</strong> (${techMode === 'pure_tech'? 'Governo Tecnico Puro': 'Unità Nazionale'}).${techDestiny? ` ${techDestiny}.` : ''}`, 'ai');
    chronicle.push(`<strong>Decisione del Quirinale:</strong> ${techReason}. Nasce il <strong>Governo ${game.currentPM}</strong> (${techMode === 'pure_tech' ? 'Tecnico Puro' : 'Unità Nazionale'}).`);
    if (techDestiny) chronicle.push(`<strong>Destino dell'ex Premier:</strong> ${techDestiny}.`);
    openQuirinaleConsultationsChronicleModal(
      `⚖️ ${techMode === 'pure_tech' ? 'Governo Tecnico Puro' : 'Governo di Unità Nazionale'} — ${game.currentPM}`,
      `<div style="font-size:13px; line-height:1.55; color:var(--text);">
        ${origin === 'elections' ? buildElectionSeatsTableHtml(ctx.electionSortedParties) : ''}
        <div style="margin-bottom:8px;">${chronicle.map(l => `<div>• ${l}</div>`).join('')}</div>
        <div style="background:var(--bg-2); border:1px solid var(--border); border-radius:8px; padding:9px;">
          <strong>Motivazione:</strong> ${techReason}.<br>
          <strong>Prossime elezioni politiche (termine max):</strong> ${fmtDate(game.nextElectionDate)}.
        </div>
      </div>`,
      '🏛️ Prendi atto della Nomina del Quirinale'
    );
  };

  if (canAskPlayerPartyForUnity) {
    openUnityGovPartyChoiceForPlayerModal({ ...ctx, _skipPlayerFormateurRound: 2 }, techReason, (join) => applyTechOutcome(join));
  } else {
    applyTechOutcome(undefined);
  }
}

/* CONSULTAZIONI AL COLLE DEL QUIRINALE (ARTT. 88 E 92 COST.) — DELEGA AL MOTORE UNIFICATO 1.9.6 */
export function openQuirinaleCrisisConsultationsModal(fallenPM = game.currentPM, wasTechnicalGov = !!game.isTechnicalGov, opts = {}) {
  return runQuirinaleConsultationsFlow({
    origin: 'crisis',
    fallenPM,
    wasTechnicalGov: !!wasTechnicalGov,
    brokenByPartyId: opts?.brokenByPartyId || null,
    pmResignedVoluntarily: !!opts?.pmResignedVoluntarily,
    coalitionBroken: !!opts?.coalitionBroken,
    noConfidencePassed: !!opts?.noConfidencePassed,
    pmDefected: !!opts?.pmDefected,
    _skipPlayerFormateurRound: opts?.playerDeclinedMandate ? 1 : (Number(opts?._skipPlayerFormateurRound) || 0)
  });
}

/* PUNTO 10 (1.8.2): MODAL DRAMMATICO ED EVIDENTE PER LA CADUTA DEL GOVERNO */
export function triggerDramaticGovFallModal(reason = "Crollo irreversibile della stabilità politica di maggioranza") {
  const norm = normPolName;
  const isPlayerPM = (norm(game.currentPM) === norm(game.leader.name));
  const pmDisplayName = game.currentPM;
  const wasTech = !!game.isTechnicalGov;
  const debtDisplay = game.budget?.debtToGDP ?? 137.8;

  recordOutgoingPremierForCabinetBan(pmDisplayName, reason);
  recordInstitutionalMemory({
    polId: wasTech ? (game.technocratPM || null) : null,
    name: cleanPolDisplayName(pmDisplayName),
    partyId: wasTech ? 'tech' : null,
    kind: wasTech ? 'tech_pm_term_ended' : 'gov_collapse_pm',
    cooldownDays: wasTech ? 1460 : 365,
    reason: reason
  });

  const govFallKey = `gov_fall:${game.turn}`;
  openModal("🚨 Crisi di governo — il governo È caduto!",
    `<div style="font-size:13.5px; line-height:1.6; color:var(--text);">
      <div style="background:rgba(239, 68, 68, 0.15); border:1.5px solid #ef4444; border-radius:9px; padding:12px; margin-bottom:12px; text-align:center;">
        <div style="font-size:18px; font-weight:900; color:#f87171; letter-spacing:0.5px;">
          💥 PALAZZO CHIGI IN CRISI: DIMISSIONI DELL'ESECUTIVO
        </div>
        <div style="font-size:12px; color:#fca5a5; margin-top:4px;">
          ${reason}
        </div>
      </div>

      Il Governo presieduto da <strong>${pmDisplayName}</strong> ${isPlayerPM ? '(il tuo Esecutivo)' : ''} non ha più la maggioranza parlamentare alla Camera e al Senato!<br><br>
      • <strong>Stabilità dell'Esecutivo:</strong> <span style="color:#f87171; font-weight:800;">0% (Crollo Totale)</span><br>
      • <strong>Tensione sui Mercati:</strong> Spread a <strong>${game.spread} pt</strong> (Debito Pubblico al <strong>${debtDisplay}%</strong>)<br>
      • <strong>Passaggio Istituzionale:</strong> Il Presidente della Repubblica <strong>${game.president.name}</strong> prende atto della fine del Governo e apre formalmente le <strong>Consultazioni al Quirinale</strong> (Artt. 88-92 Costituzione).<br><br>
      <em>Tutti i leader di partito e i capigruppo sono convocati al Colle per verificare se sia possibile formare un nuovo governo politico, un Governo di Unità Nazionale o un Governo Tecnico del Presidente.</em>
    </div>`,
    [
      {
        label: game.stateForm === 'premierato'
          ? "🗳️ Simul Stabunt, Simul Cadent: Scioglimento Automatico delle Camere ed Elezioni (45g) →"
          : "🏛️ Sali al Colle per le Consultazioni del Presidente della Repubblica →",
        fn: () => {
          clearPendingDecision(govFallKey);
          closeModal();
          if (game.stateForm === 'premierato') {
            startElectoralCampaign(`Caduta del Governo ${pmDisplayName} nel Premierato Elettivo (Simul Stabunt, Simul Cadent)!`);
          } else {
            openQuirinaleCrisisConsultationsModal(pmDisplayName, wasTech);
          }
        }
      }
    ],
    {
      kind: 'decision',
      eventKey: govFallKey,
      pendingDecision: {
        key: govFallKey,
        title: 'Crisi di Governo',
        reopenType: 'gov_fall',
        payload: { reason }
      }
    }
  );
  addFeed(`🚨 <strong>Crisi di governo aperta:</strong> Il Governo presieduto da <strong>${pmDisplayName}</strong> è caduto! Il Capo dello Stato apre le consultazioni al Quirinale.`, 'cr');
  setTicker(`Crisi istituzionale: Caduto il Governo ${pmDisplayName}. Consultazioni aperte al Quirinale!`);
  updateAllUI();
}

/* PUNTO 12 (1.8.2) + Direttiva C.3 (1.9.8): MODAL DI APPROVAZIONE INGRESSO IN COALIZIONE SOLO PER IL SEGRETARIO DEL PARTITO DI MAGGIORANZA */
export function openCoalitionAdmissionRequestModal(applicantParty, coalId) {
  if (!isPlayerCoalitionMajoritySecretary(coalId)) {
    const cLead = getCoalLeaderParty(coalId);
    const vote = checkCoalitionAdmissionVote(coalId, applicantParty);
    if (vote.approved) {
      applicantParty.coalId = coalId;
      addFeed(`🤝 <strong>Riconfigurazione alleanze:</strong> Il tavolo guidato da ${cLead? `${cLead.leader} (${cLead.short})` : 'la coalizione'} approva l'ingresso di <strong>${applicantParty.name}</strong> in <strong>${getCoalName(coalId)}</strong>!`, 'ai');
      checkCoalitionRenameOrLeadershipShift(coalId);
    }
    return;
  }
  const coalAdmKey = `coalition_admission:${applicantParty.id}:${coalId}:${game.turn}`;
  if (isEventResolved(coalAdmKey)) return;
  const p = getP();
  const comp = computeCompat(p, applicantParty);
  openModal(`🤝 Richiesta di Ingresso nella Coalizione ${getCoalName(coalId)}`,
    `<div style="font-size:13.5px; line-height:1.6; color:var(--text);">
      In qualità di <strong>Leader e partito capofila della coalizione ${getCoalName(coalId)}</strong> (${p.name}), ti viene sottoposta la richiesta ufficiale di adesione:<br><br>
      • <strong>Partito Richiedente:</strong> <strong style="color:${applicantParty.color};">${applicantParty.name} (${applicantParty.short})</strong><br>
      • <strong>Segretario Nazionale:</strong> ${applicantParty.leader}<br>
      • <strong>Peso Elettorale:</strong> ${applicantParty.poll}% nei sondaggi (${applicantParty.seats} Deputati a Montecitorio)<br>
      • <strong>Compatibilità Programmatica coi tuoi Dossier:</strong> <strong>${comp.progScore}%</strong><br><br>
      Nella tua coalizione la leadership ti garantisce il <strong>diritto di veto e la decisione vincolante</strong>:<br>
      Accogli l'ingresso di ${applicantParty.short} nella tua alleanza o poni il veto politico del Leader (bloccando nuove richieste di ${applicantParty.short} per 6 mesi)?
    </div>`,
    [
      {
        label: `✅ Accetta l'ingresso di ${applicantParty.short} in ${getCoalName(coalId)}`,
        fn: () => {
          clearPendingDecision(coalAdmKey);
          applicantParty.coalId = coalId;
          if (game.coalitionVetoCooldowns) delete game.coalitionVetoCooldowns[applicantParty.id];
          refreshAllCoalitionNames({ structural: true, silent: true });
          addFeed(`🤝 <strong>Accordo di coalizione:</strong> ${game.leader.name} ha accolto la richiesta di <strong>${applicantParty.name} (${applicantParty.short})</strong>, che entra nella coalizione <strong>${getCoalName(coalId)}</strong>!`, 'ok');
          closeModal();
          updateAllUI();
        }
      },
      {
        label: `⛔ Poni il Veto Politico del Leader (Respingi per 180 giorni)`,
        fn: () => {
          clearPendingDecision(coalAdmKey);
          if (!game.coalitionVetoCooldowns) game.coalitionVetoCooldowns = {};
          game.coalitionVetoCooldowns[applicantParty.id] = game.turn + 180;
          adjPairRel(p.id, applicantParty.id, -6);
          addFeed(`✋ <strong>Veto del leader:</strong> Dal vertice di ${p.short}, ${game.leader.name} ha posto il <strong>veto politico</strong> all'ingresso di <strong>${applicantParty.short}</strong> nella coalizione ${getCoalName(coalId)} (nuova richiesta bloccata per 6 mesi)!`);
          closeModal();
          updateAllUI();
        }
      }
    ],
    {
      kind: 'decision',
      eventKey: coalAdmKey,
      pendingDecision: {
        key: coalAdmKey,
        title: `Ingresso ${applicantParty.short} in ${getCoalName(coalId)}`,
        reopenType: 'coalition_admission',
        payload: { applicantPartyId: applicantParty.id, coalId }
      }
    }
  );
}

// Gruppo 1 (1.14): Eliminata la deriva passiva mensile sul Political Compass.
// Senza azioni, voti, dichiarazioni o eventi espliciti con causa leggibile, il compass resta fermo.
export function monthlyCompassProgramTraction() {
  return;
}
