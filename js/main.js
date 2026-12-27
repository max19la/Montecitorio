// =========================================================================
// MONTECITORIO - js/main.js
// Entry Point, Inizializzazione Applicazione e Binding Window per Handlers
// =========================================================================

import * as Data from './data.js';
import * as State from './state.js';
import * as Engine from './engine.js';
import * as UI from './ui.js';

import {
  DISTINCT_PALETTE,
  FALLBACK_REGIONS,
  PRESET_POLITICIANS,
  POLITICIANS,
  DOSSIERS,
  INITIAL_PARTIES,
  INITIAL_GOVERNORS,
  BLOCS,
  HOT_LAWS,
  LOGO_COLORS,
  LOGO_RINGS,
  LOGO_BANNERS,
  LOGO_SYMBOLS,
  resetBasePoliticians,
  getDefaultFlagshipIssuesForParty,
  generateRealisticPartyIdentity
} from './data.js';

import {
  game,
  charMode,
  selectedStartPartyId,
  getP,
  getPlayerMinistry,
  getPlayerGovernorship,
  enforceSingleOfficeRule,
  computePartyDrift,
  getPartyIdeoScore,
  ensurePlayerInPoliticians,
  recordPoliticianHistory,
  syncPartyNameWithLeader,
  invalidatePoliticianCache,
  syncPlayerFlagshipIssues,
  syncDerivedAgesInState,
  reconcilePlayerPartyLeadership
} from './state.js';

import {
  initDemographicCalibrated,
  initRegOrg,
  initAllPairRelationsAndCabinet,
  recalcPolls,
  computeBlocMatch,
  openRegionalElectionModal,
  runRegionalElectionVote,
  regionalGovAction,
  proposeRegionalCandidateModal,
  populateNewPartyPoliticians,
  assignDefaultRegionalCandidatesForPlayer
} from './engine.js';

import {
  applyPresetPreview,
  renderSetupParties,
  loadOfficialISTATGeoJSON,
  initCustomSelectEngine,
  initGlobalSearchEngine,
  initAnsaDrawerState,
  initMapCornersState,
  toggleMapCorner,
  onCornerCoalitionsClick,
  renderMapCorners,
  setPanoramicaChamber,
  resetKpiTracker,
  setActiveTimeButtonUI,
  setTimeSpeedAndAdvance,
  onTopIdentityClick,
  onTopPartyClick,
  onTopRoleClick,
  onTopDateClick,
  filterJoinPartyList,
  applyDynamicPartyTheme,
  updateAllUI,
  addFeed,
  updateSetupLogoPreview
} from './ui.js';

function buildLeaderCompass(ideoScore, refPol = null) {
  if (refPol?.compass) return { ...refPol.compass };
  const s = Number.isFinite(ideoScore) ? ideoScore : 2.0;
  return {
    economic: +((s - 2.0) * 0.85).toFixed(2),
    social: +((s - 2.0) * 0.80).toFixed(2),
    ideoScore: +s.toFixed(2)
  };
}

export function initSetupUI() {
      const regSel = document.getElementById('inRegion');
      if (regSel) regSel.innerHTML = FALLBACK_REGIONS.map(r => `<option value="${r.id}" ${r.id==='Lazio'?'selected':''}>${r.id} (${r.lean})</option>`).join('');
      const polSel = document.getElementById('selRealPolitician');
      if (polSel) {
        polSel.innerHTML = PRESET_POLITICIANS.map(p => {
          const roleTag = p.role === 'president'
            ? 'Presidente della Repubblica'
            : (p.role === 'secretary' ? 'Segretario' : (p.role === 'member' ? 'Capocorrente / Governatore' : 'Indipendente'));
          return `<option value="${p.id}">${p.name} (${p.age}a) — ${roleTag} [${p.partyId.toUpperCase()}]</option>`;
        }).join('');
      }
      const btnReal = document.getElementById('btnCharReal');
      if (btnReal) btnReal.textContent = `Politico Reale (${PRESET_POLITICIANS.length})`;

      // PUNTO 17 (1.8): Inizializza i selettori del Logo Builder nella schermata di Setup
      const bgSel = document.getElementById('cBgColor');
      if (bgSel && LOGO_COLORS) {
        bgSel.innerHTML = LOGO_COLORS.map(c => `<option value="${c.hex}">${c.name}</option>`).join('');
      }
      const ringSel = document.getElementById('cRingStyle');
      if (ringSel && LOGO_RINGS) {
        ringSel.innerHTML = LOGO_RINGS.map(r => `<option value="${r.id}">${r.name}</option>`).join('');
      }
      const banSel = document.getElementById('cBannerStyle');
      if (banSel && LOGO_BANNERS) {
        banSel.innerHTML = LOGO_BANNERS.map(b => `<option value="${b.id}">${b.name}</option>`).join('');
      }
      const symSel = document.getElementById('cSymbol');
      if (symSel && LOGO_SYMBOLS) {
        symSel.innerHTML = LOGO_SYMBOLS.map(s => `<option value="${s.id}">${s.name}</option>`).join('');
      }

      // PUNTO 4 (1.8.1): Registra listener change su tutti i campi del Logo Builder
      ['cBgColor', 'cRingStyle', 'cBannerStyle', 'cSymbol', 'cShort'].forEach(id => {
        const el = document.getElementById(id);
        if (el && typeof el.addEventListener === 'function') {
          el.addEventListener('change', () => { updateSetupLogoPreview(); });
        }
      });

      applyPresetPreview();
      renderSetupParties();
      loadOfficialISTATGeoJSON();
      updateSetupLogoPreview();
    }


export function startGame() {
      resetBasePoliticians();
      invalidatePoliticianCache();
      game.turn = 1;
      game.date = new Date(2026, 10, 3);
      game.nextElectionDate = new Date(2027, 9, 24);
      game.campaignActive = false;
      game.campaignDaysRemaining = 0;
      game.lastNoConfidenceTurn = -999;
      game.lastElectionTurn = -999;
      game.lastCongressTurn = -365;
      game.legislature = 19;
      game.institutionalMemory = [];
      game.bisMandateUsedInLegislature = false;
      game.lastConsultationsSummary = null;
      game.spawnStats = { total: 0, moderate: 0, extremeLeft: 0, extremeRight: 0, byFamily: {} };
      game.funds = 450;
      game.ap = 100;
      game.govStability = 76;
      game.spread = 126;
      game.gdp = 0.8;
      game.currentPM = "Giorgia Meloni";
      game.vicePremiers = ['salvini_p', 'tajani_p'];
      game.currentGovCoalId = "cdx";
      game.isTechnicalGov = false;
      game.techGovMode = null;
      game.techGovStartTurn = 0;
      game.technocratPM = null;
      game.govPriority = 'stabilità';
      game.fiscalAdjustment = 0;
      game.coalitionVetoCooldowns = {};
      game.stateForm = 'parlamentare';
      game.revoltRisk = 10;
      game.militaryLoyalty = 30;
      game.isDictatorship = false;
      game.dictatorshipName = null;
      game.isImprisoned = false;
      game.prisonDaysLeft = 0;
      game.prisonReason = null;
      game.imprisonedLeader = null;
      game.inExile = false;
      game.exileHost = null;
      game.isRetired = false;
      game.isDead = false;
      game.premierTermsServed = 1;
      game.presTermsServed = 1;
      game.pastTechPremiers = [];
      game.pastPresidents = [];
      game.inEU = true;
      game.inNATO = true;
      game.defenseSpendGDP = 1.6;
      game.foreignRels = { usa: 74, eu_com: 72, ukraine: 75, russia: 18, china: 44, med: 68 };
      game.budget = { taxPressure: 42.2, healthSpend: 6.6, eduSpend: 4.1, pensionSpend: 16.2, investSpend: 3.4, deficit: 2.9, debtToGDP: 137.8 };
      game.coalitions = {
        cdx: { id: 'cdx', name: 'Centrodestra' },
        csx: { id: 'csx', name: 'Campo Largo' },
        pld_c: { id: 'pld_c', name: 'Polo Liberaldemocratico' },
        none: { id: 'none', name: 'Non Coalizzati' }
      };
      game.outlawedParties = [];
      game.dissolvedParties = [];
      game.turnActionsUsed = [];
      game.activeReferendum = null;
      game.lawStates = {};
      game.lawCooldowns = {};
      game.referendumCooldowns = {};
      game.referendumHistory = {};
      game.lastReferendumEndTurn = -365;
      game.regCooldowns = {};
      game.regionalElectionCooldowns = {};
      game.politicianHistoryMap = {};
      game.politicianRoleMap = {};
      game.politicianPartyMap = {};
      game.betrayalMemory = {};
      game.allySatisfaction = {};
      game.coalitionCooldowns = {};
      game.lastAiCoalitionFoundTurn = -365;
      game.coalitions = {
        cdx: { id: 'cdx', name: 'Centrodestra', leaderPartyId: 'fdi', consecutiveDefeats: 0, formedTurn: 0, lastRenamedTurn: -365, isCustomNamed: false },
        csx: { id: 'csx', name: 'Campo Largo', leaderPartyId: 'pd', consecutiveDefeats: 0, formedTurn: 0, lastRenamedTurn: -365, isCustomNamed: false },
        pld_c: { id: 'pld_c', name: 'Polo Liberaldemocratico', leaderPartyId: 'azione', consecutiveDefeats: 0, formedTurn: 0, lastRenamedTurn: -365, isCustomNamed: false },
        none: { id: 'none', name: 'Non Coalizzati' }
      };
      game.seenEvents = new Set();
      game.votedBills = new Set();
      game.flagshipIssues = new Set(['tax', 'work', 'welfare']);
      game.lawCategoryFilter = 'all';
      game.governors = JSON.parse(JSON.stringify(INITIAL_GOVERNORS));
      const feedBoxEl = document.getElementById('feedBox');
      if (feedBoxEl) feedBoxEl.innerHTML = '';
      game.president = {
        name: "Sergio Mattarella",
        age: 85,
        area: "Indipendente di Garanzia",
        trust: 78,
        endDate: new Date(2029, 1, 2),
        isPlayer: false,
        dissolutionDoneForCurrentCrisis: false
      };
      game.parties = JSON.parse(JSON.stringify(INITIAL_PARTIES));
      // Salva le posizioni storiche fondative (baseStances, baseIdeo, initialPoll) per ogni partito (Punto 1 v6.2)
      game.parties.forEach(p => {
        p.baseStances = { ...p.stances };
        p.baseIdeo = getPartyIdeoScore(p);
        p.initialPoll = p.poll;
        p.prevMonthPoll = p.poll;
        p.subThresholdWeeks = 0;
        p.consecutiveZeroSeatElections = 0;
        p.lowPollWeeks = 0;
        p.consecutiveGovDays = p.inGov ? 1 : 0;
      });
      // Inizializza lo stato legale dei 22 temi caldi (1.9.4)
      HOT_LAWS.forEach(l => { game.lawStates[l.id] = l.currentIdx; });

      if (charMode === 'preset') {
        const pr = PRESET_POLITICIANS.find(x => x.id === document.getElementById('selRealPolitician').value) || PRESET_POLITICIANS[0];
        const matchPol = POLITICIANS.find(x => x.id === pr.id || x.name === pr.name);
        const hist = (matchPol?.history && matchPol.history.length)
          ? [...matchPol.history]
          : (pr.history && pr.history.length ? [...pr.history] : []);

        if (!hist.length && (pr.role === 'president' || pr.id === 'p_mattarella' || pr.name === 'Sergio Mattarella')) {
          hist.push(
            "Presidente della Repubblica Italiana (Dal 2015)",
            "Giudice della Corte Costituzionale (2011–2015)",
            "Ministro della Difesa (1999–2001)",
            "Vicepresidente del Consiglio dei Ministri (1998–1999)",
            "Ministro della Pubblica Istruzione (1989–1990)",
            "Ministro per i Rapporti con il Parlamento (1987–1989)",
            "Deputato della Repubblica Italiana (1983–2008)"
          );
        } else if (!hist.length) {
          hist.push(`Esponente politico della Repubblica Italiana (${game.date.getFullYear() - pr.age}–)`);
        }

        game.leader = {
          name:pr.name,
          age:pr.age,
          birthYear: Number.isFinite(pr.birthYear) ? pr.birthYear : (2026 - (pr.age || 49)),
          birthMonth: pr.birthMonth || 1,
          birthDay: pr.birthDay || 1,
          gender:pr.gender,
          region:pr.region,
          personalIdeo:pr.ideo,
          prestige:pr.role==='president'?92:85,
          internalSupport:pr.role==='secretary'?82:58,
          compass:buildLeaderCompass(pr.ideo, matchPol),
          history: hist
        };
        if (pr.role === 'president' || pr.id === 'p_mattarella') {
          game.partyRole = 'president_rep';
          game.playerPartyId = 'ind';
          game.president.name = pr.name;
          game.president.age = pr.age;
          game.president.isPlayer = true;
          game.president.area = "Presidente della Repubblica — Super Partes";
        } else {
          game.partyRole = pr.role;
          game.playerPartyId = pr.partyId;
        }
        const pVal = Math.round(pr.ideo);
        DOSSIERS.forEach(d => game.personalStances[d.key] = Math.max(0, Math.min(4, pVal)));
        if (pr.partyId !== 'ind' && pr.role !== 'president') {
          const p = game.parties.find(x => x.id === pr.partyId);
          if (p) {
            game.personalStances = { ...p.stances };
            if (pr.role === 'member') { p.wingLeader = pr.name; p.wingAge = pr.age; }
          }
        }
      } else {
        const name = document.getElementById('inName').value.trim() || "Marco Valeri";
        const age = parseInt(document.getElementById('inAge').value) || 44;
        const gender = document.getElementById('inGender').value;
        const region = document.getElementById('inRegion').value;
        const rawRole = document.getElementById('inStartRole').value;
        // PUNTO 10 (1.9): Un personaggio creato da zero non può mai partire direttamente come Presidente della Repubblica
        const role = (rawRole === 'president') ? 'independent' : rawRole;

        if (role === 'independent') {
          const ideo = parseFloat(document.getElementById('inIndIdeo').value) || 2.0;
          game.leader = {
            name, age, birthYear: 2026 - age, birthMonth: 1, birthDay: 1, gender, region, personalIdeo:ideo, prestige:74, internalSupport:50, compass:buildLeaderCompass(ideo),
            history: [
              'Senatore della Repubblica (Dal 2022)',
              'Deputato della Repubblica (2018–2022)'
            ]
          };
          game.partyRole = 'independent';
          game.playerPartyId = 'ind';
          DOSSIERS.forEach(d => game.personalStances[d.key] = Math.max(0, Math.min(4, Math.round(ideo))));
        } else if (role === 'founder') {
          const cName = document.getElementById('cName').value.trim() || "Alleanza Civica Riformista";
          const cShort = (document.getElementById('cShort').value.trim() || "ACR").toUpperCase().slice(0, 5);
          const cArea = document.getElementById('cArea').value;
          const cBgColor = document.getElementById('cBgColor')?.value || '#2563eb';
          const cRingStyle = document.getElementById('cRingStyle')?.value || 'tricolore';
          const cBannerStyle = document.getElementById('cBannerStyle')?.value || 'onda_tricolore';
          const cSymbol = document.getElementById('cSymbol')?.value || 'fiamma';
          const customLogoCfg = {
            bgColor: cBgColor,
            ringStyle: cRingStyle,
            bannerStyle: cBannerStyle,
            symbolId: cSymbol
          };
          const cColor = cBgColor;
          const areaMapVal = { "Estrema Sinistra":0, "Sinistra":1, "Centro-Sinistra":1, "Movimento":2, "Centro":2, "Centro-Destra":3, "Destra":3, "Estrema Destra":4 };
          const defVal = areaMapVal[cArea] ?? 2;
          const stances = {}; DOSSIERS.forEach(d => stances[d.key] = defVal);
          const genSplit = generateRealisticPartyIdentity(cArea, [...game.parties, { name: cName, short: cShort }]);
          const customP = {
            id:'custom', name:cName, short:cShort, leader:name, leaderAge:age, leaderTrust:88, nextCongYear:2029,
            personalParty:true, founderLeader:name, customLogoCfg,
            area:cArea, coalId:'none', color:cColor, emblemType:1, poll:0.4, initialPoll:0.4, seats:0, inGov:false,
            credibility:68, cohesion:88, orgStrength:24, wingLeader:'', wingAge:42, wingName:"Ala Riformatrice", wingArea:cArea,
            factions:[
              { name:`Area Fondatrice (${name})`, leader:name, share:65, desc:"Corrente guida del partito." }
            ],
            splitName:genSplit.name, splitShort:genSplit.short, bio:`Partito fondato da ${name}.`, vetoes:[], stances, baseStances:{...stances}, baseIdeo:defVal, flagshipIssues: getDefaultFlagshipIssuesForParty(cArea), lowPollWeeks:0, newlyFoundedGraceWeeks:52
          };
          game.parties.push(customP);
          game.playerPartyId = 'custom';
          game.partyRole = 'secretary';
          game.funds = 120;
          game.leader = {
            name, age, birthYear: 2026 - age, birthMonth: 1, birthDay: 1, gender, region, personalIdeo:defVal, prestige:65, internalSupport:85, compass:buildLeaderCompass(defVal),
            history: [
              `Segretario Nazionale ${cShort} (Dal 2026)`,
              'Deputato della Repubblica (Dal 2022)'
            ]
          };
          game.personalStances = { ...stances };
          // Assicura che il segretario fondatore sia inserito una sola volta nel roster prima di generare gli altri 17 esponenti
          ensurePlayerInPoliticians();
      Engine.ensurePartyRegionalCoverage();
      Engine.reconcileCoalitionsState(true);
          const wingPol = Engine.generateNewPolitician('custom');
          customP.wingLeader = wingPol.name;
          customP.wingAge = wingPol.age;
          customP.factions.push(
            { name:"Ala Riformatrice", leader:wingPol.name, share:22, desc:"Spinta tematica e referendaria." },
            { name:"Circoli Territoriali", leader:"Amministratori Locali", share:13, desc:"Rete civica regionale." }
          );
          populateNewPartyPoliticians('custom', 22);
        } else {
          game.playerPartyId = selectedStartPartyId;
          const p = game.parties.find(x => x.id === selectedStartPartyId);
          game.partyRole = role;
          const ideo = getPartyIdeoScore(p);
          const customHist = role === 'secretary'
            ? [
                ...(p.id === 'fdi' ? ['Presidente del Consiglio dei Ministri (Dal 2026)'] : []),
                `Segretario Nazionale ${p.short} (Dal 2026)`,
                'Deputato della Repubblica (Dal 2018)'
              ]
            : [
                'Deputato della Repubblica (Dal 2022)',
                `Consigliere Regionale ${region} (2018–2022)`
              ];
          game.leader = { name, age, birthYear: 2026 - age, birthMonth: 1, birthDay: 1, gender, region, personalIdeo:ideo, prestige:role==='secretary'?82:70, internalSupport:role==='secretary'?80:52, compass:buildLeaderCompass(ideo), history:customHist };
          if (role === 'secretary') {
            p.wingLeader = p.leader; p.wingAge = p.leaderAge;
            p.leader = name; p.leaderAge = age;
            syncPartyNameWithLeader(p, name);
            if (p.id === 'fdi') game.currentPM = name;
          } else {
            p.wingLeader = name; p.wingAge = age;
          }
          game.personalStances = { ...p.stances };
        }
      }

      game.selectedMapRegion = game.leader.region;
      game.selectedDossierPartyId = game.playerPartyId === 'ind' ? 'fdi' : game.playerPartyId;
      ensurePlayerInPoliticians();
      Engine.ensurePartyRegionalCoverage();
      Engine.reconcileCoalitionsState(true);
      initRegOrg();
      initDemographicCalibrated();
      initAllPairRelationsAndCabinet();
      enforceSingleOfficeRule();
      reconcilePlayerPartyLeadership();
      syncDerivedAgesInState();
      // PUNTO 1 (1.9): Sincronizza i 3 Temi Bandiera identitari specifici del partito selezionato
      syncPlayerFlagshipIssues(getP());
      // PUNTO 5 (1.9): Se il giocatore è Segretario, pre-assegna automaticamente i candidati radicati in tutte le 20 Regioni
      assignDefaultRegionalCandidatesForPlayer(true);

      const myMin = getPlayerMinistry();
      const myGov = getPlayerGovernorship();
      const isSenSpeaker = (game.senateSpeaker?.name === game.leader.name);
      const isChamSpeaker = (game.chamberSpeaker?.name === game.leader.name);

      let officeLabel = '';
      if (game.president.isPlayer) {
        officeLabel = '🏛️ Presidente della Repubblica al Quirinale';
      } else if (game.currentPM === game.leader.name) {
        officeLabel = `👑 Presidente del Consiglio dei Ministri e Segretario Nazionale di ${getP().name}`;
      } else if (isSenSpeaker) {
        officeLabel = `🏛️ Presidente del Senato della Repubblica (${getP().short})`;
      } else if (isChamSpeaker) {
        officeLabel = `🔔 Presidente della Camera dei Deputati (${getP().short})`;
      } else if (myMin) {
        officeLabel = `🏛️ ${myMin.ministry.name} (${getP().short})`;
      } else if (myGov) {
        officeLabel = `🦁 Presidente della Regione ${myGov.regId} (${getP().short})`;
      } else if (game.partyRole === 'independent') {
        officeLabel = '📄 Personalità Indipendente della Repubblica';
      } else if (game.partyRole === 'secretary') {
        officeLabel = `👑 Segretario Nazionale di ${getP().name}`;
      } else {
        officeLabel = `⚔️ Capocorrente interno in ${getP().name}`;
      }

      document.getElementById('setupView').style.display = 'none';
      document.getElementById('appView').style.display = 'block';
      const ftd = document.getElementById('floatingTimeDock');
      if (ftd) ftd.style.display = 'flex';
      addFeed(`🏛️ Inizia la carriera politica di <strong>${game.leader.name} (${game.leader.age} anni)</strong> come <strong>${officeLabel}</strong>.`);
      if (typeof UI.closeOverlayWindow === 'function') UI.closeOverlayWindow(false);
      resetKpiTracker();
      setActiveTimeButtonUI(1);
      updateAllUI();
    }

    /* PUNTO 12: MANUALE E GUIDA INTERATTIVA PER I NUOVI GIOCATORI */

// =========================================================================
// BINDING GLOBALE SU WINDOW (REGOLA CRITICA PER GESTORI INLINE HTML ONCLICK)
// =========================================================================
const targetScope = typeof window !== 'undefined' ? window : globalThis;
Object.assign(targetScope, Data);
Object.assign(targetScope, State);
Object.assign(targetScope, Engine);
Object.assign(targetScope, UI);

// Mantieni binding live su window per tutte le variabili mutabili di State usate da handler inline HTML
Object.defineProperties(targetScope, {
  charMode: { get: () => State.charMode, configurable: true },
  selectedStartPartyId: { get: () => State.selectedStartPartyId, configurable: true },
  draftCabinet: { get: () => State.draftCabinet, configurable: true },
  draftSenateId: { get: () => State.draftSenateId, configurable: true },
  draftChamberId: { get: () => State.draftChamberId, configurable: true },
  draftGovParties: { get: () => State.draftGovParties, configurable: true },
  draftPMName: { get: () => State.draftPMName, configurable: true },
  draftCoalKey: { get: () => State.draftCoalKey, configurable: true }
});

targetScope.initSetupUI = initSetupUI;
targetScope.startGame = startGame;
targetScope.onTopIdentityClick = onTopIdentityClick;
targetScope.onTopPartyClick = onTopPartyClick;
targetScope.onTopRoleClick = onTopRoleClick;
targetScope.onTopDateClick = onTopDateClick;
targetScope.setTimeSpeedAndAdvance = setTimeSpeedAndAdvance;
targetScope.setActiveTimeButtonUI = setActiveTimeButtonUI;
targetScope.filterJoinPartyList = filterJoinPartyList;
targetScope.initAnsaDrawerState = initAnsaDrawerState;
targetScope.initMapCornersState = initMapCornersState;
targetScope.toggleMapCorner = toggleMapCorner;
targetScope.onCornerCoalitionsClick = onCornerCoalitionsClick;
targetScope.renderMapCorners = renderMapCorners;
targetScope.setPanoramicaChamber = setPanoramicaChamber;
targetScope.resetKpiTracker = resetKpiTracker;
targetScope.openPoliticianCardModal = UI.openPoliticianCardModal;
targetScope.closePoliticianModal = UI.closePoliticianModal;
targetScope.formTechnicalGovernment = Engine.formTechnicalGovernment;
targetScope.exileAction = Engine.exileAction;
targetScope.openResignationModal = Engine.openResignationModal;
targetScope.resignPlayerOffice = State.resignPlayerOffice;
targetScope.updateSetupLogoPreview = UI.updateSetupLogoPreview;
targetScope.openRegionalCitizenVotingBoothModal = Engine.openRegionalCitizenVotingBoothModal;
targetScope.openNationalCitizenVotingBoothModal = Engine.openNationalCitizenVotingBoothModal;
targetScope.openReferendumCitizenVotingBoothModal = Engine.openReferendumCitizenVotingBoothModal;
targetScope.isVicePremier = State.isVicePremier;
targetScope.toggleVicePremier = State.toggleVicePremier;
targetScope.toggleVicePremierAction = Engine.toggleVicePremierAction;
targetScope.triggerDramaticGovFallModal = Engine.triggerDramaticGovFallModal;
targetScope.openQuirinaleCrisisConsultationsModal = Engine.openQuirinaleCrisisConsultationsModal;
targetScope.openCoalitionAdmissionRequestModal = Engine.openCoalitionAdmissionRequestModal;
targetScope.getRegionalCandidatesForElection = Engine.getRegionalCandidatesForElection;
targetScope.assignDefaultRegionalCandidatesForPlayer = Engine.assignDefaultRegionalCandidatesForPlayer;
targetScope.spawnNewAiMovement = Engine.spawnNewAiMovement;
targetScope.triggerBalancedAiResignation = Engine.triggerBalancedAiResignation;
targetScope.syncPlayerFlagshipIssues = State.syncPlayerFlagshipIssues;
targetScope.getDefaultFlagshipIssuesForParty = Data.getDefaultFlagshipIssuesForParty;
targetScope.computeStructuralDeficit = State.computeStructuralDeficit;
targetScope.applyPersistentPollDelta = Data.applyPersistentPollDelta;
targetScope.recordInstitutionalMemory = State.recordInstitutionalMemory;
targetScope.getActiveInstitutionalCooldownRecord = State.getActiveInstitutionalCooldownRecord;
targetScope.isBlockedByInstitutionalCooldown = State.isBlockedByInstitutionalCooldown;
targetScope.clearPoliticalCooldownsAfterElectionWin = State.clearPoliticalCooldownsAfterElectionWin;
targetScope.isExtremeParty = State.isExtremeParty;
targetScope.getPartyFamilyKey = State.getPartyFamilyKey;
targetScope.computeLeadershipSuitabilityScore = State.computeLeadershipSuitabilityScore;
targetScope.selectBestPartyLeaderCandidate = State.selectBestPartyLeaderCandidate;
targetScope.POLL_SYMP_EXPONENT = Data.POLL_SYMP_EXPONENT;

// Auto-inizializzazione immediata e robusta della schermata di setup
export function bootstrapApp() {
  try {
    initCustomSelectEngine();
  } catch (err) {
    console.error('Errore initCustomSelectEngine:', err);
  }
  try {
    initGlobalSearchEngine();
  } catch (err) {
    console.error('Errore initGlobalSearchEngine:', err);
  }
  try {
    initAnsaDrawerState();
  } catch (err) {
    console.error('Errore initAnsaDrawerState:', err);
  }
  try {
    initMapCornersState();
  } catch (err) {
    console.error('Errore initMapCornersState:', err);
  }
  try {
    initSetupUI();
  } catch (err) {
    console.error('Errore initSetupUI:', err);
  }
}

targetScope.bootstrapApp = bootstrapApp;

// Esegui immediatamente se il DOM è già disponibile (script a fine body)
if (typeof document !== 'undefined') {
  if (document.getElementById('selRealPolitician') || document.readyState === 'interactive' || document.readyState === 'complete') {
    bootstrapApp();
  } else {
    document.addEventListener('DOMContentLoaded', bootstrapApp);
    window.addEventListener('load', bootstrapApp);
  }
}
