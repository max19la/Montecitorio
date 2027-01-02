// =========================================================================
// MONTECITORIO - js/state.js
// Stato della Partita, Variabili Reattive, Accessor e Persistenza
// =========================================================================

import { FALLBACK_REGIONS, POLITICIANS, BASE_POLITICIAN_IDS, MINISTRIES, DOSSIERS, DOSSIER_COMPASS_WEIGHTS, HISTORICAL_PREMIER_PREGAME_COUNTS, HISTORICAL_PREMIER_ID_ALIASES, INITIAL_PARTIES, INITIAL_GOVERNORS, PRES_CANDIDATES, getDefaultFlagshipIssuesForParty, COALITION_NAME_POOLS, COALITION_BAND_ORDER, getCoalitionNameBand, getCoalitionIdeoBand, generateSpecificCoalitionName, validateCoalitionNameColors } from './data.js';

const POL_SUFFIX_RE = /\s*\((?:Tecnico|Governo Tecnico|Indip\.|Bis|Commissario Straordinario|Reggente Supplenza[^)]*)\)/gi;
export function cleanPolDisplayName(s) {
  return String(s || '').replace(POL_SUFFIX_RE, '').trim();
}
export function normPolName(s) {
  return cleanPolDisplayName(s).toLowerCase();
}

export function fmtDate(d) {
      if (!d || !(d instanceof Date)) return "03 Nov 2026";
      const days = ["Dom","Lun","Mar","Mer","Gio","Ven","Sab"];
      const months = ["Gen","Feb","Mar","Apr","Mag","Giu","Lug","Ago","Set","Ott","Nov","Dic"];
      return `${days[d.getDay()]} ${String(d.getDate()).padStart(2,'0')} ${months[d.getMonth()]} ${d.getFullYear()}`;
    }

export let charMode = 'preset';
export function setCharModeState(m) { charMode = m; }

export let selectedStartPartyId = 'fdi';
export function setSelectedStartPartyIdState(id) { selectedStartPartyId = id; }

export const TIME_SPEED_INTERVALS_MS = { 1: 3000, 2: 1500, 3: 750, 4: 300 };

export const game = {
      turn:1,
      date:new Date(2026,10,3),
      nextElectionDate:new Date(2027,9,24),
      timeSpeed:1,
      timeUserRunning:false,
      campaignActive:false,
      campaignDaysRemaining:0,
      // PUNTO 4: CAMPAGNA REFERENDARIA DI 30 GIORNI E COOLDOWN DI 5 ANNI PER TEMA (1.9.4)
      activeReferendum:null,
      referendumCooldowns:{},
      referendumHistory:{},
      lastReferendumEndTurn:-365,
      // PUNTO 10 & 11: ANTI-SPAM AZIONI NELLO STESSO TURNO E COOLDOWN REGIONALE MAPPA
      turnActionsUsed:[],
      regCooldowns:{},
      lastNoConfidenceTurn:-999,
      leader:{ name:"Giorgia Meloni", age:49, birthYear:1977, birthMonth:1, birthDay:15, gender:"F", region:"Lazio", personalIdeo:3.3, prestige:84, internalSupport:82, compass:{ economic:0.9, social:1.4, ideoScore:3.3 }, history:["Presidente del Consiglio dei Ministri (Dal 2022)", "Deputato della Repubblica (Dal 2006)", "Ministro della Gioventù (2008–2011)"] },
      politicianHistoryMap:{},
      politicianRoleMap:{},
      politicianPartyMap:{},
      politicianPartyHistoryMap:{},
      searchHistory:[],
      governors: JSON.parse(JSON.stringify(INITIAL_GOVERNORS)),
      regionalElectionCooldowns:{},
      playerPartyId:'fdi',
      partyRole:'secretary', // 'secretary' | 'member' | 'independent'
      funds:450,
      _fundsCapNotified:false,
      ap:100,
      govStability:76,
      spread:126,
      gdp:0.8,
      currentPM:"Giorgia Meloni",
      vicePremiers: ['salvini_p', 'tajani_p'], // PUNTO 4 (1.8.2): Carica accessoria di Vicepremier (Salvini e Tajani)
      currentGovCoalId:"cdx",
      isTechnicalGov:false,
      techGovMode:null,
      techGovStartTurn:0,
      technocratPM:null,
      govPriority:'stabilità',
      fiscalAdjustment:0,
      coalitionVetoCooldowns:{},
      lastElectionTurn:-999,
      legislature:19,
      // MEMORIA ISTITUZIONALE & ANTI-LOOP PREMIER (1.9.6)
      institutionalMemory:[],
      bisMandateUsedInLegislature:false,
      lastConsultationsSummary:null,
      lastResolvedConsultationCycleId:null,
      // ECOLOGIA PARTITI & STATISTICHE SPAWN (1.9.7)
      spawnStats:{ total:0, moderate:0, extremeLeft:0, extremeRight:0, byFamily:{} },
      // COERENZA CRISI DI GOVERNO & DIVIETO EX PREMIER MINISTRO (1.9.7.1)
      governmentIndex:1,
      lastOutgoingPM:null,
      // FLUSSO EVENTI & DECISIONI PENDENTI (1.9.9.1)
      pendingDecision:null,
      resolvedEventKeys:new Set(),
      // STORICO MANDATI REGIONALI PER PERSONA E REGIONE (1.9.9.1)
      regionalTermsHistory:{},
      // VERSIONE MODELLO COMPASS (1.9.9.2)
      compassModelVersion:2,
      // ORDINAMENTO DELLO STATO E REGIME / GOLPE (PUNTI 4, 5, 8, 17)
      stateForm:'parlamentare', // 'parlamentare' | 'presidenziale' | 'premierato' | 'cancellierato' | 'federale' | 'assembleare'
      isDictatorship:false,
      dictatorshipName:null,
      revoltRisk:10,
      militaryLoyalty:30,
      isImprisoned:false,
      prisonDaysLeft:0,
      prisonReason:null,
      imprisonedLeader:null,
      inExile:false,
      exileHost:null,
      outlawedParties:[],
      // ALTE CARICHE DELLO STATO: QUIRINALE + PRESIDENTI DI SENATO E CAMERA (PUNTO 20)
      president:{ name:"Sergio Mattarella", age:85, birthYear:1941, birthMonth:7, birthDay:23, area:"Indipendente di Sinistra", indArea:"left", endDate:new Date(2029,1,2), trust:78, isPlayer:false, termsServed:2, isSupplente:false },
      senateSpeaker:{ id:'larussa', name:"Ignazio La Russa", age:79, partyId:"fdi" },
      chamberSpeaker:{ id:'fontana_l', name:"Lorenzo Fontana", age:46, partyId:"lega" },
      speakerAmbition:null,
      quirinalePlayerCampaignBoost:0,
      pendingCabinetPressures:[],
      lastDelegationCheckTurn:-365,
      // POLITICA ESTERA, UE & NATO (PUNTI 6 & 7)
      inEU:true,
      inNATO:true,
      defenseSpendGDP:1.6,
      foreignRels:{ usa:74, eu_com:72, ukraine:75, russia:18, china:44, med:68 },
      // LEGGI VIGENTI SUI 16 TEMI CALDI (PUNTO 9 + MORATORIA LEGISLATIVA v6.2.1)
      lawStates:{},
      lawCooldowns:{},
      coalitions:{
        cdx:{ id:'cdx', name:'Centrodestra', leaderPartyId:'fdi', consecutiveDefeats:0, formedTurn:0, lastRenamedTurn:-365, isCustomNamed:false },
        csx:{ id:'csx', name:'Centrosinistra', leaderPartyId:'pd', consecutiveDefeats:0, formedTurn:0, lastRenamedTurn:-365, isCustomNamed:false },
        pld_c:{ id:'pld_c', name:'Polo Liberaldemocratico', leaderPartyId:'azione', consecutiveDefeats:0, formedTurn:0, lastRenamedTurn:-365, isCustomNamed:false },
        none:{ id:'none', name:'Non Coalizzati' }
      },
      coalitionCooldowns:{},
      lastAiCoalitionFoundTurn:-365,
      // NOVITÀ 1.8: RITIRO VOLONTARIO, DECESSO NATURALE, LIMITE MANDATI, VARIETÀ PREMIER TECNICI, LOGO BUILDER E FILTRI
      isRetired:false,
      isDead:false,
      premierTermsServed:0,
      presTermsServed:0,
      pastTechPremiers:[],
      pastPresidents:[],
      lastCongressTurn:-365,
      lawCategoryFilter:'all',
      customLogoDraft:{ bgColor:'#1d4ed8', ringStyle:'tricolor_ring', bannerStyle:'tricolor_wave', symbolId:'flame' },
      parties:[],
      dissolvedParties:[],
      pairRelations:{},
      betrayalMemory:{},
      allySatisfaction:{},
      blocSympathy:{},
      personalStances:{ tax:2, work:2, pensions:2, welfare:2, rights:2, imm:2, justice:2, inst:2, eu:2, foreign:2, energy:2, infra:2, edu:2, industry:2 },
      issueSalience:{ tax:25, work:25, pensions:20, welfare:24, rights:16, imm:22, justice:16, inst:14, eu:16, foreign:16, energy:18, infra:15, edu:14, industry:18 },
      commStrategy:{ targetBloc1:'impiegati', targetBloc2:'piva', focusIssue:'imm', weeklyBudget:25 },
      flagshipIssues:new Set(['imm','inst','foreign']),
      cabinet:{},
      budget:{ taxPressure:42.2, healthSpend:6.6, eduSpend:4.1, pensionSpend:16.2, investSpend:3.4, deficit:2.9, debtToGDP:137.8 },
      regOrg:{},
      regionPolls:{},
      geoRegions:FALLBACK_REGIONS,
      selectedMapRegion:"Lazio",
      selectedDossierPartyId:'fdi',
      seenEvents:new Set(),
      votedBills:new Set(),
      paletteIdx:0
    };


export let draftCabinet = {};
export function setDraftCabinet(val) { draftCabinet = val; }

export let draftSenateId = '';
export function setDraftSenateId(val) { draftSenateId = val; }

export let draftChamberId = '';
export function setDraftChamberId(val) { draftChamberId = val; }

export let draftGovParties = [];
export function setDraftGovParties(val) { draftGovParties = val; }

export let draftPMName = '';
export function setDraftPMName(val) { draftPMName = val; }

export let draftCoalKey = '';
export function setDraftCoalKey(val) { draftCoalKey = val; }
export let draftIsReshuffle = false;
export function setDraftIsReshuffle(val) { draftIsReshuffle = Boolean(val); }

export function computeStructuralDeficit(b = game.budget, defSpend = game.defenseSpendGDP, fiscalAdj = game.fiscalAdjustment) {
  if (!b) return 2.9;
  const spend = (Number(b.healthSpend) || 6.6)
    + (Number(b.eduSpend) || 4.1)
    + (Number(b.pensionSpend) || 16.2)
    + (Number(b.investSpend) || 3.4)
    + (Number(defSpend) || 1.6);
  const tax = Number(b.taxPressure) || 42.2;
  const adj = Number(fiscalAdj) || 0;
  // Saldo strutturale unificato (interessi sul debito + funzionamento PA = 13.2% PIL; a valori iniziali 31.9 + 13.2 - 42.2 = 2.9% Deficit/PIL)
  const raw = spend + 13.2 - tax + adj;
  return +(Math.max(-1.8, Math.min(9.8, raw))).toFixed(1);
}

export function getPairRel(idA, idB) {
      if (idA === 'ind' || idB === 'ind') return 60;
      return game.pairRelations[idA]?.[idB] ?? 50;
    }
export function adjPairRel(idA, idB, delta) {
      if (idA === 'ind' || idB === 'ind') return;
      if (!game.pairRelations[idA]) game.pairRelations[idA] = {};
      if (!game.pairRelations[idB]) game.pairRelations[idB] = {};
      const v = Math.max(2, Math.min(100, getPairRel(idA, idB) + delta));
      game.pairRelations[idA][idB] = v;
      game.pairRelations[idB][idA] = v;
    }

export function getCoalName(cId) {
  if (!cId) return "Non Coalizzati";
  const key = String(cId).toLowerCase();
  return game.coalitions[key]?.name || game.coalitions[cId]?.name || cId || "Non Coalizzati";
}

    /* PUNTO 10: BLOCCO SPAM AZIONI NELLO STESSO TURNO/GIORNO */
export function hasUsedTurnAction(key) {
      return Array.isArray(game.turnActionsUsed) && game.turnActionsUsed.includes(key);
    }
export function notifyGame(message, opts = {}) {
      const msg = String(message ?? '');
      if (typeof globalThis !== 'undefined' && typeof globalThis.showGameNotice === 'function') {
        globalThis.showGameNotice(msg, opts);
        return;
      }
      if (!Array.isArray(game._lastNotices)) game._lastNotices = [];
      game._lastNotices.push({
        text: msg,
        tone: opts.tone || 'info',
        turn: game.turn
      });
      if (game._lastNotices.length > 20) game._lastNotices.splice(0, game._lastNotices.length - 20);
    }

export function useTurnAction(key, label = "questa azione") {
      if (!Array.isArray(game.turnActionsUsed)) game.turnActionsUsed = [];
      if (game.turnActionsUsed.includes(key)) {
        notifyGame(`⏳ Hai già svolto ${label} oggi (${fmtDate(game.date)})!\nFai avanzare il calendario di almeno +1 Giorno con la pulsantiera del tempo prima di ripetere la stessa azione.`);
        return false;
      }
      game.turnActionsUsed.push(key);
      return true;
    }

export function adjAllySat(delta) {
      game.parties.filter(p => p.inGov).forEach(p => {
        game.allySatisfaction[p.id] = Math.max(10, Math.min(100, (game.allySatisfaction[p.id] || 75) + delta));
      });
    }

export function getEffectivePoliticianPartyId(pol) {
  if (!pol) return 'tech';
  return (game.politicianPartyMap && pol.id && game.politicianPartyMap[pol.id]) ? game.politicianPartyMap[pol.id] : pol.partyId;
}

export function isPlayerPolitician(polOrName) {
  if (!polOrName) return false;
  const leaderNorm = normPolName(game.leader?.name);
  if (typeof polOrName === 'object') {
    if (polOrName.isPlayer === true || polOrName.id === 'player_leader_pol') return true;
    return Boolean(leaderNorm && normPolName(polOrName.name) === leaderNorm);
  }
  if (polOrName === 'player_leader_pol') return true;
  return Boolean(leaderNorm && normPolName(polOrName) === leaderNorm);
}

export function isPoliticianActive(pol, opts = {}) {
  if (!pol) return false;
  if (pol.isDeceased === true) return false;
  if (pol.isRetiredPol === true) {
    if (!(opts.allowStatespersonForQuirinale === true && pol.isStatesperson === true)) return false;
  }
  if (opts.excludePlayer === true && isPlayerPolitician(pol)) return false;
  return true;
}

    /* PUNTI 1, 2, 3, 4, 7 & 10: GESTIONE RUOLO DEL GIOCATORE, CRONOLOGIA CARRIERA UNIFORME E INCOMPATIBILITÀ ASSOLUTA TRA CARICHE */
export function ensurePlayerInPoliticians() {
      const targetPartyId = (game.partyRole === 'independent' || game.partyRole === 'president_rep' || game.playerPartyId === 'ind') ? 'ind' : game.playerPartyId;
      const cleanLeader = cleanPolDisplayName(game.leader?.name || '');
      const cleanNorm = normPolName(cleanLeader);
      if (!game.politicianPartyMap) game.politicianPartyMap = {};
      // Reset flag isPlayer su tutti i politici per evitare residui di partite precedenti
      POLITICIANS.forEach(x => { x.isPlayer = false; });

      // Cerca prima per polId univoco (1.9.7.1, anti-omonimia), poi fallback per nome normalizzato in BASE_POLITICIAN_IDS
      const prefPolId = (game.leader?.polId && game.leader.polId !== 'player_leader_pol') ? game.leader.polId : null;
      let realMatch = (prefPolId && POLITICIANS.find(x => x.id === prefPolId && BASE_POLITICIAN_IDS.has(x.id)))
        || POLITICIANS.find(x => x.id !== 'player_leader_pol' && BASE_POLITICIAN_IDS.has(x.id) && normPolName(x.name) === cleanNorm);
      if (realMatch) {
        game.leader.polId = realMatch.id;
        // Rimuovi eventuale clone fittizio player_leader_pol o duplicati generati con lo stesso nome
        for (let i = POLITICIANS.length - 1; i >= 0; i--) {
          const x = POLITICIANS[i];
          if (!x || x.id === realMatch.id) continue;
          if (x.id === 'player_leader_pol' || (!BASE_POLITICIAN_IDS.has(x.id) && cleanNorm && normPolName(x.name) === cleanNorm)) {
            POLITICIANS.splice(i, 1);
          }
        }
        realMatch.isPlayer = true;
        realMatch.isDeceased = Boolean(game.isDead);
        realMatch.isRetiredPol = Boolean(game.isRetired);
        if (Number.isFinite(game.leader.birthYear)) {
          realMatch.birthYear = game.leader.birthYear;
          realMatch.birthMonth = game.leader.birthMonth || realMatch.birthMonth || 1;
          realMatch.birthDay = game.leader.birthDay || realMatch.birthDay || 1;
        } else if (Number.isFinite(realMatch.birthYear)) {
          game.leader.birthYear = realMatch.birthYear;
          game.leader.birthMonth = realMatch.birthMonth || 1;
          game.leader.birthDay = realMatch.birthDay || 1;
        }
        realMatch.age = getPoliticianAge(realMatch);
        game.leader.age = realMatch.age;
        realMatch.partyId = targetPartyId;
        game.politicianPartyMap[realMatch.id] = targetPartyId;
        realMatch.comp = Math.max(70, Math.min(99, Math.round(realMatch.comp || (55 + getPoliticianReputation(realMatch) * 0.45))));
        realMatch.reputation = getPoliticianReputation(game.leader);
        if (Array.isArray(realMatch.history) && realMatch.history.length > 0) {
          game.leader.history = [...realMatch.history];
        }
        invalidatePoliticianCache();
        return realMatch;
      }

      // Personaggio custom: rimuovi eventuali duplicati generati con lo stesso nome
      for (let i = POLITICIANS.length - 1; i >= 0; i--) {
        const x = POLITICIANS[i];
        if (!x || x.id === 'player_leader_pol') continue;
        if (!BASE_POLITICIAN_IDS.has(x.id) && cleanNorm && normPolName(x.name) === cleanNorm) {
          POLITICIANS.splice(i, 1);
        }
      }

      ensureBirthDateOnEntity(game.leader, game.leader.age || 45);
      const leaderAgeNow = computeAgeAtDate(game.leader.birthYear, game.leader.birthMonth, game.leader.birthDay, game.date);
      game.leader.age = leaderAgeNow;

      const leaderInitCompass = (game.leader?.compass && Number.isFinite(Number(game.leader.compass.economic)))
        ? {
            economic: Number(game.leader.compass.economic),
            social: Number(game.leader.compass.social) || 0,
            ideoScore: Number.isFinite(Number(game.leader.compass.ideoScore)) ? Number(game.leader.compass.ideoScore) : (Number(game.leader.personalIdeo) || 2.0)
          }
        : (Number.isFinite(Number(game.leader?.personalIdeo))
          ? {
              economic: +((Number(game.leader.personalIdeo) - 2.0) * 0.85).toFixed(3),
              social: +((Number(game.leader.personalIdeo) - 2.0) * 0.80).toFixed(3),
              ideoScore: +Number(game.leader.personalIdeo).toFixed(3)
            }
          : { economic: 0, social: 0, ideoScore: 2.0 });
      const leaderBaseCompass = (game.leader?.baseCompass && Number.isFinite(Number(game.leader.baseCompass.economic)))
        ? { ...game.leader.baseCompass }
        : { ...leaderInitCompass };
      const leaderAnchorCompass = (game.leader?.anchorCompass && Number.isFinite(Number(game.leader.anchorCompass.economic)))
        ? { economic: Number(game.leader.anchorCompass.economic), social: Number(game.leader.anchorCompass.social) || 0 }
        : { economic: leaderInitCompass.economic, social: leaderInitCompass.social };

      const plRepNow = getPoliticianReputation(game.leader);
      let existing = POLITICIANS.find(x => x.id === 'player_leader_pol');
      if (!existing) {
        existing = {
          id: 'player_leader_pol',
          name: game.leader.name,
          age: leaderAgeNow,
          birthYear: game.leader.birthYear,
          birthMonth: game.leader.birthMonth,
          birthDay: game.leader.birthDay,
          region: game.leader.region || 'Lazio',
          partyId: targetPartyId,
          pref: 'esteri',
          isPlayer: true,
          isDeceased: Boolean(game.isDead),
          isRetiredPol: Boolean(game.isRetired),
          comp: Math.max(60, Math.min(96, Math.round(52 + plRepNow * 0.45))),
          reputation: plRepNow,
          compass: { ...leaderInitCompass },
          baseCompass: { ...leaderBaseCompass },
          anchorCompass: { ...leaderAnchorCompass },
          ideo: [leaderInitCompass.economic, leaderInitCompass.social, leaderInitCompass.ideoScore],
          compassLog: Array.isArray(game.leader?.compassLog) ? [...game.leader.compassLog] : [],
          indArea: game.leader?.indArea || classifyIndependentCompassArea(leaderInitCompass.ideoScore),
          history: Array.isArray(game.leader.history) ? [...game.leader.history] : []
        };
        POLITICIANS.unshift(existing);
      } else {
        const nameChanged = normPolName(existing.name) !== normPolName(game.leader.name);
        existing.name = game.leader.name;
        existing.birthYear = game.leader.birthYear;
        existing.birthMonth = game.leader.birthMonth;
        existing.birthDay = game.leader.birthDay;
        existing.age = leaderAgeNow;
        existing.region = game.leader.region || existing.region || 'Lazio';
        existing.partyId = targetPartyId;
        existing.isPlayer = true;
        existing.isDeceased = Boolean(game.isDead);
        existing.isRetiredPol = Boolean(game.isRetired);
        existing.comp = Math.max(60, Math.min(98, Math.round(52 + plRepNow * 0.45)));
        existing.reputation = plRepNow;
        if (nameChanged || !existing.compass || !Number.isFinite(Number(existing.compass.economic))) {
          existing.compass = { ...leaderInitCompass };
        }
        if (nameChanged || !existing.baseCompass || !Number.isFinite(Number(existing.baseCompass.economic))) {
          existing.baseCompass = { ...leaderBaseCompass };
        }
        if (nameChanged || !existing.anchorCompass || !Number.isFinite(Number(existing.anchorCompass.economic))) {
          existing.anchorCompass = { ...leaderAnchorCompass };
        }
        existing.ideo = [existing.compass.economic, existing.compass.social, existing.compass.ideoScore];
        if (nameChanged || !Array.isArray(existing.compassLog)) {
          existing.compassLog = Array.isArray(game.leader?.compassLog) ? [...game.leader.compassLog] : [];
        }
        if (nameChanged || !existing.indArea) {
          existing.indArea = game.leader?.indArea || classifyIndependentCompassArea(existing.compass.ideoScore);
        }
      }
      game.politicianPartyMap['player_leader_pol'] = targetPartyId;
      invalidatePoliticianCache();
      return existing;
    }

export function detachPlayerFromParty(oldParty, fallbackGenerator = null) {
  if (!oldParty || oldParty.id === 'ind') return;

  if (isPlayerPolitician(oldParty.leader)) {
    const newSec = selectBestPartyLeaderCandidate(oldParty.id, {
      excludeNames: [game.leader?.name],
      role: 'secretary',
      fallbackGenerator
    });
    if (newSec) {
      oldParty.leader = newSec.name;
      oldParty.leaderAge = getPoliticianAge(newSec);
      syncPartyNameWithLeader(oldParty, newSec.name);
      recordPoliticianHistory(newSec.name, `Assume la Segreteria Nazionale di ${oldParty.short} dopo l'uscita di ${game.leader?.name || 'il precedente segretario'}`, `Segretario Nazionale ${oldParty.short}`);
    }
  }

  const leaderNorm = normPolName(oldParty.leader);
  if (isPlayerPolitician(oldParty.wingLeader) || (oldParty.wingLeader && normPolName(oldParty.wingLeader) === leaderNorm)) {
    const newWing = selectBestPartyLeaderCandidate(oldParty.id, {
      excludeNames: [oldParty.leader, game.leader?.name],
      role: 'wing',
      fallbackGenerator
    });
    oldParty.wingLeader = newWing ? newWing.name : '';
    oldParty.wingAge = newWing ? getPoliticianAge(newWing) : null;
  }

  if (Array.isArray(oldParty.factions)) {
    oldParty.factions.forEach((f, idx) => {
      if (!f) return;
      if (isPlayerPolitician(f.leader)) {
        const rep = idx === 0 ? oldParty.leader : (oldParty.wingLeader || oldParty.leader);
        f.leader = rep;
        if (typeof f.name === 'string' && game.leader?.name && f.name.includes(game.leader.name)) {
          f.name = f.name.replace(game.leader.name, rep);
        }
      }
    });
  }

  if (game.governors) {
    Object.values(game.governors).forEach(g => {
      if (g?.customCandidate && g.customCandidate.partyId === oldParty.id && isPlayerPolitician(g.customCandidate.name)) {
        delete g.customCandidate;
      }
    });
  }
}

export function syncPartyNameWithLeader(party, newLeaderName) {
  if (!party || !newLeaderName) return;
  const cleanLeader = String(newLeaderName).replace(/\s*\(.*?\)/g, '').trim();
  const parts = cleanLeader.split(/\s+/);
  const lastName = parts.length > 1 ? parts.slice(1).join(' ') : parts[0];
  if (party.id === 'lega' || /Lega.*Premier/i.test(party.name)) {
    party.name = `Lega per ${lastName} Premier`;
  } else if (party.personalParty && party.founderLeader && party.name.includes(party.founderLeader.split(' ').pop())) {
    const oldLast = party.founderLeader.split(' ').pop();
    party.name = party.name.replace(oldLast, lastName);
  }
}

export function normalizeCareerTitle(rawEntry, newRole = null) {
  const src = String(newRole || rawEntry || '').trim();
  const full = String(rawEntry || '').trim();
  if (!src && !full) return '';

  // Se è un evento di fine mandato / sconfitta congressuale / uscita senza nuova carica istituzionale, ritorna marker di sola chiusura
  if (/^(?:Sfiduciato|Sconfitto al Congresso|Lascia la Segreteria|Restituisce la tessera|Lascia\s+\w+\s+e\s+aderisce|Cofondatore e Capocorrente|Aderisce a\s+)/i.test(full)
      || /^Capocorrente\b|^Ex Segretario\b|^Dirigente Nazionale\b|^Personalità Indipendente\b/i.test(src)) {
    return '__CLOSE_PARTY_LEADER__';
  }

  let s = src || full;
  // Rimuove emoji iniziali
  s = s.replace(/^[^\wÀ-ÿ]+/, '').trim();
  // Rimuove date o note tra parentesi finali (es. "(Governo Meloni)", "(3° scrutinio, 512 voti)", "(battuto ...)")
  s = s.replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim();

  if (/Presidente della Repubblica/i.test(s) || /Presidente della Repubblica/i.test(full)) {
    return 'Presidente della Repubblica';
  }
  if (/Presidente del Consiglio|Premier/i.test(s) || /Presidente del Consiglio/i.test(full)) {
    return 'Presidente del Consiglio dei Ministri';
  }
  if (/Presidente del Senato/i.test(s) || /Presidente del Senato/i.test(full)) {
    return 'Presidente del Senato della Repubblica';
  }
  if (/Presidente della Camera/i.test(s) || /Presidente della Camera/i.test(full)) {
    return 'Presidente della Camera dei Deputati';
  }
  const govMatch = (full + ' ' + s).match(/Presidente della Regione\s+([A-Za-zÀ-ÿ\s'-]+?)(?:\s*\(|$)/i);
  if (govMatch) {
    return `Presidente della Regione ${govMatch[1].trim()}`;
  }
  // Ministeri: converte "Ministero dell'Economia" o "Ministro: Economia" in "Ministro ..."
  if (/Ministro|Ministero/i.test(s) || /Ministro|Ministero/i.test(full)) {
    let mName = s.replace(/^.*?(?:Nominato|Nominata)\s+/i, '').replace(/^[^\wÀ-ÿ]+/, '').trim();
    mName = mName.replace(/^Ministero\b/i, 'Ministro').replace(/^Ministro:\s*/i, 'Ministro ').trim();
    if (!/^Ministro\b/i.test(mName)) mName = 'Ministro ' + mName;
    return mName;
  }
  // Segretario di partito
  const secMatch = s.match(/^(?:Segretario Nazionale|Segretario Fondatore)\s+([A-Za-z0-9À-ÿ'+-]+)/i)
                || full.match(/Segretario Nazionale di\s+([A-Za-z0-9À-ÿ'+-]+)/i)
                || full.match(/Congresso(?: Nazionale)? di\s+([A-Za-z0-9À-ÿ'+-]+)/i);
  if (secMatch) {
    return `Segretario Nazionale ${secMatch[1].trim()}`;
  }

  // Pulizia generica di fallback
  s = s.replace(/^(?:Eletto|Eletta|Nominato|Nominata|Rieletto|Rieletta|Confermato|Confermata|Assume la guida di|Subentra come)\s+/i, '').trim();
  return s;
}

function getOfficeCategory(title) {
  const low = title.toLowerCase().trim();
  if (low.includes('presidente della repubblica')) return 'quirinale';
  if (low.includes('presidente del consiglio') || low.includes('premier')) return 'pm';
  if (low.includes('presidente del senato')) return 'senate';
  if (low.includes('presidente della camera')) return 'chamber';
  if (low.includes('viceministr') || low.includes('sottosegretar')) return 'sub_ministry';
  if (low.includes('ministro')) return 'ministry';
  if (low.includes('presidente della regione') || low.includes('presidente regione') || low.includes('presidente provincia autonoma') || low.includes('governatore')) return 'governor';
  if (!low.includes('vice') && (low.startsWith('segretari') || low.startsWith('leader ') || low.startsWith('portavoce nazionale') || low.startsWith('presidente m5s') || low.startsWith('presidente pdf'))) return 'party_leader';
  if (low.includes('capogruppo')) return 'capogruppo';
  if (low.includes('deputat') || low.includes('senat') || low.includes('europarlamentare')) return 'mp';
  return 'other';
}

function closePreviousOngoingEntries(histList, newCategory, curYear) {
  if (!Array.isArray(histList)) return;
  for (let i = 0; i < histList.length; i++) {
    const item = histList[i];
    const m = String(item || '').match(/^(.*?)\s*\((?:Dal\s+(\d{4})|(\d{4})[–-]in carica)\)$/i);
    if (!m) continue;
    const baseTitle = m[1].trim();
    const startYr = parseInt(m[2] || m[3], 10);
    const cat = getOfficeCategory(baseTitle);
    // Le cariche esecutive/istituzionali di vertice (Quirinale, Premier, Ministro, Presidenti Camere, Governatore) sono mutuamente esclusive
    const isTopExclusive = ['quirinale', 'pm', 'senate', 'chamber', 'ministry', 'governor'].includes(newCategory)
                        && ['quirinale', 'pm', 'senate', 'chamber', 'ministry', 'governor'].includes(cat);
    const isSameCat = (cat === newCategory && cat !== 'other');
    // PUNTO 22: Segretario di partito e Governatore regionale sono incompatibili tra loro
    const isSecGovIncompatible = (newCategory === 'party_leader' && cat === 'governor')
                              || (newCategory === 'governor' && cat === 'party_leader');
    if (isTopExclusive || isSameCat || isSecGovIncompatible) {
      histList[i] = startYr >= curYear ? `${baseTitle} (${startYr})` : `${baseTitle} (${startYr}–${curYear})`;
    }
  }
}

export function recordPoliticianHistory(polIdOrName, entry, newRole = null) {
  if (!polIdOrName || !entry) return;
  const cleanTarget = String(polIdOrName).replace(/\s*\(Tecnico\)|\s*\(Indip\.\)|\s*\(Bis\)/gi, '').trim();
  const p = getPoliticianById(polIdOrName)
         || getPoliticianById(cleanTarget)
         || POLITICIANS.find(x => x.name === cleanTarget || x.id === cleanTarget);

  const curYear = (game?.date instanceof Date && !isNaN(game.date.getFullYear())) ? game.date.getFullYear() : 2026;
  const cleanTitle = normalizeCareerTitle(entry, newRole);
  if (!cleanTitle) return;

  if (!game.politicianHistoryMap) game.politicianHistoryMap = {};
  if (!game.politicianRoleMap) game.politicianRoleMap = {};

  if (cleanTitle === '__CLOSE_PARTY_LEADER__') {
    if (p && Array.isArray(p.history)) {
      closePreviousOngoingEntries(p.history, 'party_leader', curYear);
      game.politicianHistoryMap[p.id] = [...p.history];
      if (newRole) {
        p.role = newRole;
        game.politicianRoleMap[p.id] = newRole;
      }
    }
    const leaderClean = String(game?.leader?.name || '').replace(/\s*\(Tecnico\)|\s*\(Indip\.\)|\s*\(Bis\)/gi, '').trim();
    if ((cleanTarget === leaderClean || polIdOrName === 'player_leader_pol' || (p && p.isPlayer)) && Array.isArray(game.leader.history)) {
      closePreviousOngoingEntries(game.leader.history, 'party_leader', curYear);
    }
    return;
  }

  const canonNew = resolveCanonicalCareerEntry(cleanTitle, p?.id || null);
  const fullEntry = `${canonNew.canonicalTitle || cleanTitle} (${curYear}–in carica)`;
  const newCat = getOfficeCategory(cleanTitle);

  const hasSameOngoingCanon = (arr) => arr.some(h => {
    if (!/(?:\(Dal\s+\d{4}\)|[–-]in carica\))$/i.test(String(h || ''))) return false;
    return resolveCanonicalCareerEntry(h, p?.id || null).key === canonNew.key;
  });

  if (p) {
    if (!Array.isArray(p.history)) p.history = [];
    // Se la stessa carica canonica è già attiva, non duplicarla
    if (!hasSameOngoingCanon(p.history)) {
      closePreviousOngoingEntries(p.history, newCat, curYear);
      if (!p.history.includes(fullEntry)) {
        p.history.push(fullEntry);
      }
    }
    game.politicianHistoryMap[p.id] = [...p.history];
    if (newRole) {
      p.role = newRole;
      game.politicianRoleMap[p.id] = newRole;
    }
  }

  // Se riguarda il giocatore, aggiorna anche game.leader.history
  const leaderClean = String(game?.leader?.name || '').replace(/\s*\(Tecnico\)|\s*\(Indip\.\)|\s*\(Bis\)/gi, '').trim();
  if (cleanTarget === leaderClean || polIdOrName === 'player_leader_pol' || (p && p.isPlayer)) {
    if (!Array.isArray(game.leader.history)) {
      game.leader.history = p && Array.isArray(p.history) ? [...p.history] : [];
    }
    if (!hasSameOngoingCanon(game.leader.history)) {
      closePreviousOngoingEntries(game.leader.history, newCat, curYear);
      if (!game.leader.history.includes(fullEntry)) {
        game.leader.history.push(fullEntry);
      }
    }
  }
}

// =========================================================================
// STORIA PARTITICA SEPARATA (Gruppo 3 — 1.14)
// =========================================================================
function resolvePartyMetaForHistory(partyId) {
  const norm = String(partyId || 'ind').toLowerCase().trim();
  if (!norm || norm === 'ind' || norm === 'tech' || norm === 'none') {
    return { partyId: 'ind', partyShort: 'Ind.', partyName: 'Indipendente' };
  }
  const all = [...(Array.isArray(game?.parties) ? game.parties : []), ...(Array.isArray(INITIAL_PARTIES) ? INITIAL_PARTIES : [])];
  const pt = all.find(x => x && String(x.id || '').toLowerCase() === norm);
  if (pt) return { partyId: pt.id, partyShort: pt.short || pt.id.toUpperCase(), partyName: pt.name || pt.short || pt.id.toUpperCase() };
  return { partyId: norm, partyShort: norm.toUpperCase(), partyName: norm.toUpperCase() };
}

export function ensurePoliticianPartyHistory(polOrIdOrName) {
  const isPl = polOrIdOrName === 'player_leader_pol' || isPlayerPolitician(polOrIdOrName);
  const pol = isPl
    ? ensurePlayerInPoliticians()
    : (typeof polOrIdOrName === 'object' && polOrIdOrName ? polOrIdOrName : getPoliticianById(polOrIdOrName));
  const polId = isPl ? (pol?.id || 'player_leader_pol') : (pol?.id || null);
  if (!polId) return [];
  if (!game.politicianPartyHistoryMap || typeof game.politicianPartyHistoryMap !== 'object') {
    game.politicianPartyHistoryMap = {};
  }
  let list = game.politicianPartyHistoryMap[polId];
  if (!Array.isArray(list) && isPl && Array.isArray(game.leader?.partyHistory)) {
    list = [...game.leader.partyHistory];
  }
  const curYear = (game?.date instanceof Date && !isNaN(game.date.getFullYear())) ? game.date.getFullYear() : 2026;
  const curDateStr = fmtDate(game.date);
  if (!Array.isArray(list) || list.length === 0) {
    const rawPid = isPl
      ? ((game.partyRole === 'independent' || game.partyRole === 'president_rep' || game.playerPartyId === 'ind') ? 'ind' : game.playerPartyId)
      : (pol ? getEffectivePoliticianPartyId(pol) : 'ind');
    const meta = resolvePartyMetaForHistory(rawPid);
    list = [{
      partyId: meta.partyId,
      partyShort: meta.partyShort,
      partyName: meta.partyName,
      startDateStr: curDateStr,
      startYear: curYear,
      endDateStr: null,
      endYear: null,
      reason: meta.partyId === 'ind' ? 'Attività da indipendente' : 'Appartenenza iniziale'
    }];
  }
  game.politicianPartyHistoryMap[polId] = list;
  if (isPl && game.leader) game.leader.partyHistory = list.map(e => ({ ...e }));
  return list;
}

export function recordPoliticianPartyChange(polOrIdOrName, newPartyId, reason = '') {
  const isPl = polOrIdOrName === 'player_leader_pol' || isPlayerPolitician(polOrIdOrName);
  const pol = isPl
    ? ensurePlayerInPoliticians()
    : (typeof polOrIdOrName === 'object' && polOrIdOrName ? polOrIdOrName : getPoliticianById(polOrIdOrName));
  const polId = isPl ? (pol?.id || 'player_leader_pol') : (pol?.id || null);
  if (!polId) return [];
  const list = ensurePoliticianPartyHistory(pol || polId);
  const meta = resolvePartyMetaForHistory(newPartyId);
  const curYear = (game?.date instanceof Date && !isNaN(game.date.getFullYear())) ? game.date.getFullYear() : 2026;
  const curDateStr = fmtDate(game.date);
  const last = list[list.length - 1];
  if (last && !last.endDateStr && last.partyId === meta.partyId) {
    return list;
  }
  if (last && !last.endDateStr) {
    last.endDateStr = curDateStr;
    last.endYear = curYear;
  }
  list.push({
    partyId: meta.partyId,
    partyShort: meta.partyShort,
    partyName: meta.partyName,
    startDateStr: curDateStr,
    startYear: curYear,
    endDateStr: null,
    endYear: null,
    reason: String(reason || (meta.partyId === 'ind' ? 'Uscita dal partito (indipendente)' : `Adesione a ${meta.partyShort}`)).trim()
  });
  game.politicianPartyHistoryMap[polId] = list;
  if (isPl && game.leader) game.leader.partyHistory = list.map(e => ({ ...e }));
  return list;
}

export function getPoliticianPartyHistory(polOrIdOrName) {
  const curYear = (game?.date instanceof Date && !isNaN(game.date.getFullYear())) ? game.date.getFullYear() : 2026;
  const raw = ensurePoliticianPartyHistory(polOrIdOrName);
  const clean = [];
  for (const e of raw) {
    if (!e || !e.partyId) continue;
    const sYr = Math.min(curYear, Number(e.startYear) || curYear);
    const eYr = e.endYear != null ? Math.min(curYear, Math.max(sYr, Number(e.endYear) || sYr)) : null;
    const prev = clean[clean.length - 1];
    if (prev && prev.partyId === e.partyId && !prev.endDateStr && !e.endDateStr) continue;
    clean.push({
      partyId: e.partyId,
      partyShort: e.partyShort || (e.partyId === 'ind' ? 'Ind.' : e.partyId.toUpperCase()),
      partyName: e.partyName || (e.partyId === 'ind' ? 'Indipendente' : e.partyId.toUpperCase()),
      startDateStr: e.startDateStr || String(sYr),
      startYear: sYr,
      endDateStr: e.endDateStr || null,
      endYear: eYr,
      reason: e.reason || ''
    });
  }
  return clean;
}

export function getPlayerMinistry() {
  if (game.isImprisoned) return null;
  // Se il giocatore è Presidente della Repubblica, Premier o Presidente di Camera/Senato, NON può essere contemporaneamente Ministro
  const cleanLeader = String(game.leader.name || '').replace(/\s*\(Tecnico\)|\s*\(Indip\.\)|\s*\(Bis\)/gi, '').trim();
  const isPres = game.president && (game.president.isPlayer || String(game.president.name).replace(/\s*\(Tecnico\)|\s*\(Indip\.\)|\s*\(Bis\)/gi, '').trim() === cleanLeader);
  const isPM = (game.currentPM === game.leader.name || game.currentPM === `${game.leader.name} (Tecnico)`);
  const isSpeaker = (game.senateSpeaker?.name === cleanLeader || game.chamberSpeaker?.name === cleanLeader);
  if (isPres || isPM || isSpeaker) return null;
  for (const m of MINISTRIES) {
    const holder = game.cabinet[m.id];
    if (holder && (holder.isPlayer || holder.name === game.leader.name || holder.id === 'player_leader_pol')) {
      return { id: m.id, name: m.name, weight: m.weight, ministry: m, pol: holder };
    }
  }
  return null;
}

export function getPlayerGovernorship() {
  if (!game.governors) return null;
  const cleanLeader = String(game.leader?.name || '').replace(/\s*\(Tecnico\)|\s*\(Indip\.\)|\s*\(Bis\)/gi, '').trim();
  for (const [regId, gov] of Object.entries(game.governors)) {
    if (gov && String(gov.name || '').trim().toLowerCase() === cleanLeader.toLowerCase()) {
      return gov;
    }
  }
  return null;
}

export function syncPlayerFlagshipIssues(partyOrId = null) {
  const target = (partyOrId && typeof partyOrId === 'object')
    ? partyOrId
    : (game.parties || []).find(p => p.id === (partyOrId || game.playerPartyId));
  const defaults = getDefaultFlagshipIssuesForParty(target || game.leader?.personalIdeo);
  game.flagshipIssues = new Set(defaults);
  if (defaults[0] && game.commStrategy) {
    game.commStrategy.focusIssue = defaults[0];
  }
  return game.flagshipIssues;
}

export function getQuirinaleCandidacyBlockingOffices(polOrIdOrName) {
  if (!polOrIdOrName) return [];
  // Nel Presidenzialismo diretto il Presidente è Capo dell'Esecutivo e leader politico: nessun obbligo di dimissioni preventive
  if (game.stateForm === 'presidenziale') return [];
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
  if (!cNorm) return [];

  const polObj = isPlayerTarget
    ? ensurePlayerInPoliticians()
    : (typeof polOrIdOrName === 'object' ? polOrIdOrName : (getPoliticianById(polOrIdOrName) || POLITICIANS.find(p => normPolName(p.name) === cNorm)));

  const blocking = [];
  const seenTypes = new Set();

  // 1. Segretario Nazionale di partito
  if (Array.isArray(game.parties)) {
    for (const pt of game.parties) {
      if (!pt || pt.id === 'ind' || pt.id === 'tech') continue;
      const isSecByName = normPolName(pt.leader) === cNorm;
      const isSecByPlayerRole = isPlayerTarget && game.partyRole === 'secretary' && game.playerPartyId === pt.id;
      if (isSecByName || isSecByPlayerRole) {
        blocking.push({ type: 'secretary', partyId: pt.id, label: `Segretario Nazionale (${pt.short})` });
        seenTypes.add('secretary');
        break;
      }
    }
  }

  // 2. Presidente del Consiglio dei Ministri
  if (game.currentPM && normPolName(game.currentPM) === cNorm) {
    blocking.push({ type: 'pm', label: 'Presidente del Consiglio dei Ministri' });
    seenTypes.add('pm');
  }

  // 3. Vicepresidente del Consiglio
  if (isVicePremier(polObj || clean)) {
    blocking.push({ type: 'vice_pm', label: 'Vicepresidente del Consiglio' });
    seenTypes.add('vice_pm');
  }

  // 4. Ministro del Governo
  if (game.cabinet) {
    for (const mId of Object.keys(game.cabinet)) {
      const holder = game.cabinet[mId];
      if (holder && holder.name && normPolName(holder.name) === cNorm) {
        const mObj = MINISTRIES.find(x => x.id === mId);
        const mShort = mObj ? mObj.name.split(' (')[0] : mId;
        blocking.push({ type: 'minister', ministryId: mId, label: `Ministro ${mShort}` });
      }
    }
  }

  return blocking;
}

export function vacateOfficesForPresident(target) {
  if (!target) return [];
  const successionNotes = [];
  const name = typeof target === 'object' ? target.name : target;
  const clean = cleanPolDisplayName(name);
  const cNorm = normPolName(clean);
  const isPresidentialForm = (game.stateForm === 'presidenziale');

  // Rimuovi sempre da Vicepresidenti del Consiglio prima di ogni altra operazione
  if (Array.isArray(game.vicePremiers)) {
    game.vicePremiers = game.vicePremiers.filter(vid => {
      const vp = getPoliticianById(vid);
      if (isPlayerPolitician(clean) && vid === 'player_leader_pol') return false;
      if (target?.id && vid === target.id) return false;
      return vp ? normPolName(vp.name) !== cNorm : true;
    });
  }

  const electedPol = POLITICIANS.find(p => normPolName(p.name) === cNorm || (target?.id && p.id === target.id));
  if (electedPol) {
    ensurePoliticianCompassState(electedPol);
    electedPol.role = isPresidentialForm
      ? "Presidente della Repubblica e Capo dell'Esecutivo"
      : "Presidente della Repubblica";
    if (!isPresidentialForm) {
      electedPol.partyId = 'ind';
      if (!game.politicianPartyMap) game.politicianPartyMap = {};
      game.politicianPartyMap[electedPol.id] = 'ind';
    recordPoliticianPartyChange(electedPol, 'ind', 'Elezione a Presidente della Repubblica (super partes)');
      electedPol.indArea = getIndependentIdeologyMeta(electedPol).areaKey;
    }
    if (!game.politicianRoleMap) game.politicianRoleMap = {};
    game.politicianRoleMap[electedPol.id] = electedPol.role;
  }

  // Nella Repubblica Parlamentare / Federale / Premierato / Cancellierato / Assembleare il Capo dello Stato è RIGOROSAMENTE SUPER PARTES:
  // lascia immediatamente ogni carica di partito (Segretario, Capocorrente, iscrizione partitica)!
  if (!isPresidentialForm) {
    if (Array.isArray(game.parties)) {
      game.parties.forEach(pt => {
        if (isPlayerPolitician(clean)) {
          detachPlayerFromParty(pt);
        }
        if (normPolName(pt.leader) === cNorm) {
          const chosen = selectBestPartyLeaderCandidate(pt.id, { excludeNames: [clean], role: 'secretary' });
          const newSecName = chosen ? chosen.name : pt.leader;
          if (newSecName && normPolName(newSecName) !== cNorm) {
            pt.leader = newSecName;
            pt.leaderAge = getPoliticianAge(chosen || newSecName);
            syncPartyNameWithLeader(pt, pt.leader);
            recordPoliticianHistory(pt.leader, `Eletto Segretario Nazionale di ${pt.short} dopo la salita di ${clean} al Quirinale`, `Segretario Nazionale ${pt.short}`);
          }
        }
        if (pt.wingLeader && normPolName(pt.wingLeader) === cNorm) {
          const altWing = selectBestPartyLeaderCandidate(pt.id, { excludeNames: [clean, pt.leader], role: 'wing' });
          pt.wingLeader = altWing ? altWing.name : '';
          pt.wingAge = altWing ? getPoliticianAge(altWing) : null;
        }
        reconcilePlayerPartyLeadership(pt);
      });
    }
    if (normPolName(game.leader?.name) === cNorm || game.president?.isPlayer) {
      game.partyRole = 'president_rep';
      game.playerPartyId = 'ind';
    }
  }

  if (game.president && normPolName(game.president.name) === cNorm) {
    const presMeta = getPresidentIdeologyMeta(electedPol || clean);
    game.president.indArea = presMeta.areaKey || null;
    game.president.area = isPresidentialForm
      ? `Presidente della Repubblica e Capo dell'Esecutivo (${presMeta.fullLabel})`
      : presMeta.fullLabel;
  }
  // Direttiva C.2 (1.9.9): rimossa la chiamata duplicata a recordPoliticianHistory qui; la voce viene aperta una sola volta al giuramento in electWinner.

  // Nel Presidenzialismo il Presidente della Repubblica È anche Capo dell'Esecutivo
  if (isPresidentialForm) {
    game.currentPM = clean;
  } else {
    // 1. Incompatibilità con la Presidenza del Consiglio
    if (game.currentPM && normPolName(game.currentPM) === cNorm) {
      const govParties = (game.parties || []).filter(pt => pt.inGov).sort((a, b) => b.seats - a.seats);
      const leadGov = govParties[0];
      const leadPol = leadGov && normPolName(leadGov.leader) !== cNorm
        ? POLITICIANS.find(p => normPolName(p.name) === normPolName(leadGov.leader) && isPoliticianActive(p, { excludePlayer: true }))
        : null;
      const govPartyIds = govParties.map(pt => pt.id);
      const successor = leadPol
        || POLITICIANS.find(p => govPartyIds.includes(getEffectivePoliticianPartyId(p)) && isPoliticianActive(p, { excludePlayer: true }) && normPolName(p.name) !== cNorm && !getPersonCurrentOffice(p.name))
        || POLITICIANS.find(p => getEffectivePoliticianPartyId(p) === 'tech' && isPoliticianActive(p, { excludePlayer: true }) && normPolName(p.name) !== cNorm && !getPersonCurrentOffice(p.name));
      if (successor) {
        game.currentPM = game.isTechnicalGov ? `${successor.name} (Tecnico)` : successor.name;
        recordPoliticianHistory(successor.name, "Nominato Presidente del Consiglio dei Ministri", "Presidente del Consiglio");
      }
      game.govStability = Math.max(40, game.govStability - 12);
    }
  }

  // 2. Incompatibilità Presidenza del Senato
  if (game.senateSpeaker && normPolName(game.senateSpeaker.name) === cNorm) {
    const govIds = (game.parties || []).filter(pt => pt.inGov).map(pt => pt.id);
    const alt = POLITICIANS.find(p => govIds.includes(getEffectivePoliticianPartyId(p)) && isPoliticianActive(p, { excludePlayer: true }) && normPolName(p.name) !== cNorm && getPoliticianAge(p) >= 40 && !getPersonCurrentOffice(p.name))
             || POLITICIANS.find(p => getEffectivePoliticianPartyId(p) === 'tech' && isPoliticianActive(p, { excludePlayer: true }) && normPolName(p.name) !== cNorm && getPoliticianAge(p) >= 40 && !getPersonCurrentOffice(p.name));
    if (alt) {
      game.senateSpeaker = { id: alt.id, name: alt.name, age: getPoliticianAge(alt), partyId: getEffectivePoliticianPartyId(alt) };
      recordPoliticianHistory(alt.name, "Eletto Presidente del Senato della Repubblica", "Presidente del Senato");
      successionNotes.push(`🏛️ <strong>Palazzo Madama:</strong> dopo l'elezione di <strong>${clean}</strong> al Quirinale, <strong>${alt.name}</strong> è il nuovo Presidente del Senato della Repubblica.`);
    }
  }

  // 3. Incompatibilità Presidenza della Camera
  if (game.chamberSpeaker && normPolName(game.chamberSpeaker.name) === cNorm) {
    const govIds = (game.parties || []).filter(pt => pt.inGov).map(pt => pt.id);
    const alt = POLITICIANS.find(p => govIds.includes(getEffectivePoliticianPartyId(p)) && isPoliticianActive(p, { excludePlayer: true }) && normPolName(p.name) !== cNorm && getPoliticianAge(p) >= 25 && !getPersonCurrentOffice(p.name))
             || POLITICIANS.find(p => getEffectivePoliticianPartyId(p) === 'tech' && isPoliticianActive(p, { excludePlayer: true }) && normPolName(p.name) !== cNorm && getPoliticianAge(p) >= 25 && !getPersonCurrentOffice(p.name));
    if (alt) {
      game.chamberSpeaker = { id: alt.id, name: alt.name, age: getPoliticianAge(alt), partyId: getEffectivePoliticianPartyId(alt) };
      recordPoliticianHistory(alt.name, "Eletto Presidente della Camera dei Deputati", "Presidente della Camera");
      successionNotes.push(`🏛️ <strong>Montecitorio:</strong> dopo l'elezione di <strong>${clean}</strong> al Quirinale, <strong>${alt.name}</strong> è il nuovo Presidente della Camera dei Deputati.`);
    }
  }

  // 4. Incompatibilità Ministeriale
  if (game.cabinet) {
    for (const mId of Object.keys(game.cabinet)) {
      const holder = game.cabinet[mId];
      if (holder && holder.name && normPolName(holder.name) === cNorm) {
        const mObj = MINISTRIES.find(x => x.id === mId);
        const alt = POLITICIANS.find(p => getEffectivePoliticianPartyId(p) === holder.partyId && isPoliticianActive(p, { excludePlayer: true }) && normPolName(p.name) !== cNorm && !getPersonCurrentOffice(p.name))
                 || POLITICIANS.find(p => getEffectivePoliticianPartyId(p) === 'tech' && isPoliticianActive(p, { excludePlayer: true }) && normPolName(p.name) !== cNorm && !getPersonCurrentOffice(p.name));
        if (alt) {
          game.cabinet[mId] = alt;
          if (mObj) recordPoliticianHistory(alt.name, `Nominato Ministro: ${mObj.name.split(' (')[0]}`, `Ministro ${mObj.name.split(' (')[0]}`);
        }
      }
    }
  }

  // 5. Incompatibilità Presidenza di Regione
  if (game.governors) {
    let govChanged = false;
    for (const [regId, gov] of Object.entries(game.governors)) {
      if (gov && normPolName(gov.name) === cNorm) {
        const prevTerms = gov.termsServed || 1;
        const prevPolId = gov.polId || (electedPol ? electedPol.id : null);
        recordRegionalTermForPerson(clean, regId, prevTerms);
        const sub = POLITICIANS.find(p => p.region === regId && getEffectivePoliticianPartyId(p) === gov.partyId && isPoliticianActive(p, { excludePlayer: true }) && normPolName(p.name) !== cNorm && !getPersonCurrentOffice(p.name))
                 || POLITICIANS.find(p => p.region === regId && getEffectivePoliticianPartyId(p) !== 'tech' && isPoliticianActive(p, { excludePlayer: true }) && normPolName(p.name) !== cNorm && !getPersonCurrentOffice(p.name));
        if (sub) {
          gov.polId = sub.id;
          gov.name = sub.name;
          gov.age = getPoliticianAge(sub);
          gov.partyId = getEffectivePoliticianPartyId(sub);
          gov.isPlayer = false;
          gov.termsServed = 1;
          if (prevTerms >= 2) {
            gov.termLimitedPolId = prevPolId;
            gov.termLimitedPolNorm = cNorm;
          }
          const curMonth = game.date.getMonth() + 1;
          const nextM = curMonth + 2;
          gov.nextElectionYear = nextM > 12 ? (game.date.getFullYear() + 1) : game.date.getFullYear();
          gov.nextElectionMonth = nextM > 12 ? (nextM - 12) : nextM;
          recordPoliticianHistory(sub.name, `Subentra alla guida della Regione ${regId} dopo l'elezione di ${clean} al Quirinale`, `Governatore ${regId}`);
          successionNotes.push(`🗺️ <strong>Regione ${regId}:</strong> con l'elezione di <strong>${clean}</strong> al Quirinale, <strong>${sub.name}</strong> assume la guida della Giunta verso le elezioni regionali anticipate.`);
          govChanged = true;
        }
      }
    }
    if (govChanged) syncGovernorsPartyAffiliation();
  }

  enforceSingleOfficeRule();
  return successionNotes;
}

export function isSemestreBianco() {
  if (!game.president || !game.president.endDate) return false;
  const pEnd = new Date(game.president.endDate).getTime();
  const now = new Date(game.date).getTime();
  const sixMonthsMs = 182.5 * 24 * 3600 * 1000;
  const isPresidentLast6Months = (pEnd - now) <= sixMonthsMs && (pEnd - now) > 0;
  const legEnd = new Date(game.nextElectionDate).getTime();
  const isLegLast6Months = (legEnd - now) <= sixMonthsMs && (legEnd - now) > 0;
  return isPresidentLast6Months && !isLegLast6Months;
}

let _polByIdCache = null;
let _polByNameCache = null;
let _polCacheLen = -1;
let _polCacheFirst = null;
let _polCacheLast = null;

export function invalidatePoliticianCache() {
  _polByIdCache = null;
  _polByNameCache = null;
  _polCacheLen = -1;
}

function ensurePolIndex() {
  const len = POLITICIANS.length;
  const first = len > 0 ? POLITICIANS[0] : null;
  const last = len > 0 ? POLITICIANS[len - 1] : null;
  if (_polByIdCache && _polCacheLen === len && _polCacheFirst === first && _polCacheLast === last) return;
  const byId = new Map();
  const byName = new Map();
  for (let i = 0; i < len; i++) {
    const p = POLITICIANS[i];
    if (!p) continue;
    if (p.id) {
      byId.set(p.id, p);
      if (p.id.endsWith('_p')) {
        const shortAlias = p.id.slice(0, -2);
        if (!byId.has(shortAlias)) byId.set(shortAlias, p);
      }
    }
    if (p.name) {
      byName.set(p.name, p);
      byName.set(normPolName(p.name), p);
    }
  }
  _polByIdCache = byId;
  _polByNameCache = byName;
  _polCacheLen = len;
  _polCacheFirst = first;
  _polCacheLast = last;
}

export function getPoliticiansForParty(partyId) {
  return POLITICIANS.filter(p => p.partyId === partyId && !p.isRetiredPol && !p.isDeceased);
}

// =========================================================================
// FONTE UNICA DI VERITÀ ANAGRAFICA & INVARIANTE LEADERSHIP (1.9.4)
// =========================================================================
export function computeAgeAtDate(birthYear, birthMonth = 1, birthDay = 1, refDate = game.date) {
  const d = (refDate instanceof Date && !isNaN(refDate.getTime())) ? refDate : new Date(2026, 10, 3);
  const by = Number(birthYear);
  if (!Number.isFinite(by)) return 52;
  const bm = Number.isFinite(Number(birthMonth)) ? Number(birthMonth) : 1;
  const bd = Number.isFinite(Number(birthDay)) ? Number(birthDay) : 1;
  let age = d.getFullYear() - by;
  const curM = d.getMonth() + 1;
  const curD = d.getDate();
  if (curM < bm || (curM === bm && curD < bd)) age -= 1;
  return Math.max(18, age);
}

export function ensureBirthDateOnEntity(entity, fallbackAge = 52, refDate = game.date) {
  if (!entity || typeof entity !== 'object') return null;
  const d = (refDate instanceof Date && !isNaN(refDate.getTime())) ? refDate : new Date(2026, 10, 3);
  const rawBy = entity.birthYear;
  const isPlayerEnt = Boolean(entity.isPlayer || entity === game.leader);
  const maxAllowedBirthYear = d.getFullYear() - (isPlayerEnt ? 18 : 25);
  if (rawBy !== null && rawBy !== undefined && rawBy !== '' && Number.isFinite(Number(rawBy)) && Number(rawBy) >= 1900 && Number(rawBy) <= maxAllowedBirthYear) {
    if (!Number.isFinite(Number(entity.birthMonth)) || Number(entity.birthMonth) < 1 || Number(entity.birthMonth) > 12) entity.birthMonth = 1;
    if (!Number.isFinite(Number(entity.birthDay)) || Number(entity.birthDay) < 1 || Number(entity.birthDay) > 28) entity.birthDay = 1;
    return entity;
  }
  const rawAge = Number.isFinite(Number(entity.age)) ? Math.round(Number(entity.age)) : Math.round(Number(fallbackAge) || 52);
  const baseAge = isPlayerEnt ? Math.max(18, rawAge) : Math.max(28, rawAge);
  entity.birthYear = d.getFullYear() - baseAge;
  entity.birthMonth = 1;
  entity.birthDay = 1;
  return entity;
}

function resolveFrozenOrLiveAge(entity, fallbackAge, refDate, isPlayerEnt = false) {
  if (!entity || typeof entity !== 'object') return fallbackAge;
  const isDeadEnt = Boolean(entity.isDeceased || (isPlayerEnt && game.isDead));
  if (isDeadEnt) {
    if (entity.ageAtDeath !== null && entity.ageAtDeath !== undefined && Number.isFinite(Number(entity.ageAtDeath)) && Number(entity.ageAtDeath) > 0) {
      return Math.max(18, Math.round(Number(entity.ageAtDeath)));
    }
    const decYear = Number(entity.deceasedYear);
    if (Number.isFinite(decYear) && decYear >= 1900) {
      const decDate = new Date(
        decYear,
        Math.max(0, Math.min(11, (Number(entity.deceasedMonth) || 7) - 1)),
        Math.max(1, Math.min(28, Number(entity.deceasedDay) || 1))
      );
      ensureBirthDateOnEntity(entity, fallbackAge, decDate);
      const frozen = computeAgeAtDate(entity.birthYear, entity.birthMonth, entity.birthDay, decDate);
      entity.ageAtDeath = frozen;
      return frozen;
    }
    if (Number.isFinite(Number(entity.age))) {
      return Math.max(18, Math.round(Number(entity.age)));
    }
    return fallbackAge;
  }
  ensureBirthDateOnEntity(entity, fallbackAge, refDate);
  return computeAgeAtDate(entity.birthYear, entity.birthMonth, entity.birthDay, refDate);
}

export function getPoliticianAge(polOrIdOrName, refDate = game.date) {
  const d = (refDate instanceof Date && !isNaN(refDate.getTime())) ? refDate : (game.date instanceof Date ? game.date : new Date(2026, 10, 3));
  const playerNorm = normPolName(game.leader?.name);

  if (polOrIdOrName === 'player_leader_pol' || (polOrIdOrName && typeof polOrIdOrName === 'object' && polOrIdOrName.isPlayer)) {
    return resolveFrozenOrLiveAge(game.leader, game.leader?.age || 45, d, true);
  }

  let lookupId = null;
  let lookupName = null;
  if (typeof polOrIdOrName === 'string') {
    lookupId = polOrIdOrName;
    lookupName = polOrIdOrName;
  } else if (polOrIdOrName && typeof polOrIdOrName === 'object') {
    lookupId = polOrIdOrName.polId || polOrIdOrName.id || null;
    lookupName = polOrIdOrName.name || null;
  }

  if (lookupName && playerNorm && normPolName(lookupName) === playerNorm) {
    return resolveFrozenOrLiveAge(game.leader, game.leader?.age || 45, d, true);
  }

  let found = null;
  if (lookupId) found = getPoliticianById(lookupId);
  if (!found && lookupName) found = getPoliticianById(lookupName);
  if (found) {
    return resolveFrozenOrLiveAge(found, found.age || 52, d, Boolean(found.isPlayer));
  }

  const normLook = lookupName ? normPolName(lookupName) : (lookupId ? normPolName(lookupId) : '');
  if (normLook && Array.isArray(PRES_CANDIDATES)) {
    const pc = PRES_CANDIDATES.find(x => x.id === lookupId || normPolName(x.name) === normLook);
    if (pc) {
      return resolveFrozenOrLiveAge(pc, pc.age || 70, d, false);
    }
  }

  if (polOrIdOrName && typeof polOrIdOrName === 'object') {
    return resolveFrozenOrLiveAge(polOrIdOrName, Number(polOrIdOrName.age) || 52, d, Boolean(polOrIdOrName.isPlayer));
  }

  return 52;
}

let _lastAgeSyncSig = '';
export function syncDerivedAgesInState(force = false) {
  const d = game.date instanceof Date && !isNaN(game.date.getTime()) ? game.date : new Date(2026, 10, 3);
  const sig = `${d.getTime()}|${POLITICIANS.length}|${game.isDead ? 1 : 0}|${game.leader?.birthYear || ''}`;
  if (!force && sig === _lastAgeSyncSig) return;
  _lastAgeSyncSig = sig;
  if (game.leader) {
    game.leader.age = resolveFrozenOrLiveAge(game.leader, game.leader.age || 45, d, true);
  }
  for (let i = 0; i < POLITICIANS.length; i++) {
    const pol = POLITICIANS[i];
    if (!pol) continue;
    if (pol.isPlayer) {
      pol.birthYear = game.leader.birthYear;
      pol.birthMonth = game.leader.birthMonth;
      pol.birthDay = game.leader.birthDay;
      pol.isDeceased = Boolean(game.isDead);
      if (game.isDead) {
        pol.deceasedYear = game.leader.deceasedYear || pol.deceasedYear || d.getFullYear();
        pol.ageAtDeath = game.leader.ageAtDeath ?? game.leader.age;
      }
      pol.age = game.leader.age;
    } else {
      pol.age = resolveFrozenOrLiveAge(pol, pol.age || 52, d, false);
    }
  }
  if (game.president?.name) {
    game.president.age = getPoliticianAge(game.president.name, d);
  }
  if (game.senateSpeaker?.name) {
    game.senateSpeaker.age = getPoliticianAge(game.senateSpeaker.id || game.senateSpeaker.name, d);
  }
  if (game.chamberSpeaker?.name) {
    game.chamberSpeaker.age = getPoliticianAge(game.chamberSpeaker.id || game.chamberSpeaker.name, d);
  }
  if (Array.isArray(game.parties)) {
    for (let i = 0; i < game.parties.length; i++) {
      const pt = game.parties[i];
      if (!pt) continue;
      if (pt.leader) pt.leaderAge = getPoliticianAge(pt.leader, d);
      if (pt.wingLeader) pt.wingAge = getPoliticianAge(pt.wingLeader, d);
    }
  }
  if (game.governors) {
    Object.values(game.governors).forEach(gov => {
      if (gov && gov.name) gov.age = getPoliticianAge(gov.polId || gov.name, d);
    });
  }
  if (game.cabinet) {
    Object.values(game.cabinet).forEach(min => {
      if (min && min.name) min.age = getPoliticianAge(min.id || min.name, d);
    });
  }
  if (game.activeQuirinaleElection && Array.isArray(game.activeQuirinaleElection.candidates)) {
    game.activeQuirinaleElection.candidates.forEach(c => {
      if (c && c.name) c.age = getPoliticianAge(c.id || c.name, d);
    });
  }
}

export function reconcilePlayerPartyLeadership(party = null) {
  const targets = party ? [party] : (Array.isArray(game.parties) ? game.parties : []);
  const playerNorm = normPolName(game.leader?.name);
  const playerHasParty = (game.partyRole !== 'independent' && game.partyRole !== 'president_rep' && game.playerPartyId && game.playerPartyId !== 'ind');

  for (const pt of targets) {
    if (!pt || pt.id === 'ind') continue;
    const isPlayerParty = Boolean(playerHasParty && pt.id === game.playerPartyId);

    if (!isPlayerParty) {
      if (isPlayerPolitician(pt.leader) || isPlayerPolitician(pt.wingLeader) || (Array.isArray(pt.factions) && pt.factions.some(f => isPlayerPolitician(f?.leader)))) {
        detachPlayerFromParty(pt);
      }
    } else if (playerNorm && normPolName(pt.leader) === playerNorm && game.partyRole !== 'secretary') {
      game.partyRole = 'secretary';
    }

    const wingNorm = normPolName(pt.wingLeader);
    const wingObj = wingNorm ? POLITICIANS.find(x => normPolName(x.name) === wingNorm) : null;
    const isLegitPlayerMemberWing = Boolean(isPlayerParty && game.partyRole === 'member' && wingNorm && wingNorm === playerNorm);
    const wingInvalid = Boolean(
      wingNorm && !isLegitPlayerMemberWing && (
        wingNorm === normPolName(pt.leader)
        || (isPlayerParty && game.partyRole === 'secretary' && wingNorm === playerNorm)
        || !wingObj
        || !isPoliticianActive(wingObj, { excludePlayer: true })
        || getEffectivePoliticianPartyId(wingObj) !== pt.id
      )
    );

    if (wingInvalid) {
      const best = selectBestPartyLeaderCandidate(pt.id, { excludeNames: [pt.leader], role: 'wing' });
      pt.wingLeader = best ? best.name : '';
      pt.wingAge = best ? getPoliticianAge(best) : null;
    }
  }
  return party || getP();
}

export function getPoliticianById(id) {
  if (!id) return null;
  ensurePolIndex();
  return _polByIdCache.get(id) || _polByNameCache.get(id) || _polByNameCache.get(normPolName(id)) || null;
}

export function buildOfficeLookupMap(useDraft = false) {
  ensurePolIndex();
  const byId = new Map();
  const byNorm = new Map();
  const addEntry = (slot, id, name, label) => {
    const entry = { slot, label };
    if (id && !byId.has(id)) byId.set(id, entry);
    const n = normPolName(name);
    if (n && !byNorm.has(n)) byNorm.set(n, entry);
  };

  if (game.president?.name) {
    const lbl = game.stateForm === 'presidenziale'
      ? "Presidente della Repubblica e Capo dell'Esecutivo"
      : 'Presidente della Repubblica (Quirinale)';
    addEntry('president', null, game.president.name, lbl);
  }
  const pmName = useDraft ? (draftPMName || game.currentPM) : game.currentPM;
  if (pmName) {
    const lbl = game.stateForm === 'presidenziale'
      ? "Presidente della Repubblica e Capo dell'Esecutivo"
      : 'Presidente del Consiglio (Palazzo Chigi)';
    addEntry('pm', null, pmName, lbl);
  }
  const sId = useDraft ? (draftSenateId || game.senateSpeaker?.id) : game.senateSpeaker?.id;
  const sPol = (sId && _polByIdCache.get(sId)) || game.senateSpeaker;
  if (sPol) addEntry('senate', sPol.id, sPol.name, 'Presidente del Senato');

  const cId = useDraft ? (draftChamberId || game.chamberSpeaker?.id) : game.chamberSpeaker?.id;
  const cPol = (cId && _polByIdCache.get(cId)) || game.chamberSpeaker;
  if (cPol) addEntry('chamber', cPol.id, cPol.name, 'Presidente della Camera');

  for (let i = 0; i < MINISTRIES.length; i++) {
    const m = MINISTRIES[i];
    const mPol = useDraft ? _polByIdCache.get(draftCabinet?.[m.id]) : game.cabinet?.[m.id];
    if (mPol) addEntry(m.id, mPol.id, mPol.name, `Ministro: ${m.name.split(' (')[0]}`);
  }
  if (game.governors) {
    for (const [regId, gov] of Object.entries(game.governors)) {
      if (gov) addEntry('gov:' + regId, gov.polId, gov.name, `Presidente della Regione ${regId}`);
    }
  }
  if (Array.isArray(game.parties)) {
    for (let i = 0; i < game.parties.length; i++) {
      const pt = game.parties[i];
      if (pt?.leader) addEntry('secretary', null, pt.leader, `Segretario Nazionale ${pt.short}`);
    }
  }

  return function lookupOffice(pol, ignoreSlot = null) {
    if (!pol) return null;
    const hit = (pol.id && byId.get(pol.id)) || byNorm.get(normPolName(pol.name));
    if (!hit) return null;
    if (hit.slot === ignoreSlot) return null;
    if (ignoreSlot && hit.slot === 'min:' + ignoreSlot) return null;
    if (ignoreSlot === 'governor' && hit.slot.startsWith('gov:')) return null;
    if (game.stateForm === 'presidenziale' && ((ignoreSlot === 'pm' && hit.slot === 'president') || (ignoreSlot === 'president' && hit.slot === 'pm'))) {
      return null;
    }
    return hit.label;
  };
}

    /* Restituisce la carica già ricoperta da un politico (ignorando lo slot che si sta modificando), così NESSUNO può avere 2 cariche contemporaneamente! */
export function getPersonCurrentOffice(polOrIdOrName, ignoreSlot = null, useDraft = false) {
      if (!polOrIdOrName) return null;
      const polObj = typeof polOrIdOrName === 'object'
        ? polOrIdOrName
        : (getPoliticianById(polOrIdOrName) || { id: polOrIdOrName, name: String(polOrIdOrName) });
      const cleanName = cleanPolDisplayName(polObj.name);
      if (!cleanName) return null;

      const matchPerson = (otherId, otherName) => {
        if (otherId && polObj.id && otherId === polObj.id) return true;
        if (!otherName) return false;
        return cleanPolDisplayName(otherName) === cleanName;
      };

      // 1. Presidente della Repubblica (o supplenza temporanea ex Art. 86 Cost.)
      if (ignoreSlot !== 'president' && !(game.stateForm === 'presidenziale' && ignoreSlot === 'pm') && game.president && matchPerson(null, game.president.name)) {
        if (isActingPresidentSupplente(game.president)) {
          return 'Supplente Presidente della Repubblica (Art. 86 Cost.)';
        }
        const pTerms = Number(game.president.termsServed) || 1;
        const termTag = pTerms >= 2 ? ` (${pTerms}° mandato)` : '';
        return game.stateForm === 'presidenziale'
          ? `Presidente della Repubblica e Capo dell'Esecutivo${termTag}`
          : `Presidente della Repubblica${termTag}`;
      }
      // 2. Presidente del Consiglio (Premier)
      const pmName = useDraft ? (typeof draftPMName !== 'undefined' ? draftPMName : game.currentPM) : game.currentPM;
      if (ignoreSlot !== 'pm' && !(game.stateForm === 'presidenziale' && ignoreSlot === 'president') && pmName && matchPerson(null, pmName)) {
        return game.stateForm === 'presidenziale'
          ? "Presidente della Repubblica e Capo dell'Esecutivo"
          : 'Presidente del Consiglio (Palazzo Chigi)';
      }
      // 3. Presidente del Senato
      if (ignoreSlot !== 'senate') {
        const sId = useDraft ? (typeof draftSenateId !== 'undefined' ? draftSenateId : game.senateSpeaker?.id) : game.senateSpeaker?.id;
        const sPol = POLITICIANS.find(x => x.id === sId) || game.senateSpeaker;
        if (sPol && matchPerson(sPol.id, sPol.name)) return 'Presidente del Senato';
      }
      // 4. Presidente della Camera
      if (ignoreSlot !== 'chamber') {
        const cId = useDraft ? (typeof draftChamberId !== 'undefined' ? draftChamberId : game.chamberSpeaker?.id) : game.chamberSpeaker?.id;
        const cPol = POLITICIANS.find(x => x.id === cId) || game.chamberSpeaker;
        if (cPol && matchPerson(cPol.id, cPol.name)) return 'Presidente della Camera';
      }
      // 5. Titolare di uno dei 15 Ministeri
      for (const m of MINISTRIES) {
        if (ignoreSlot === m.id || ignoreSlot === 'min:' + m.id) continue;
        if (useDraft && typeof draftCabinet !== 'undefined') {
          const mPolId = draftCabinet[m.id];
          const mPol = POLITICIANS.find(x => x.id === mPolId);
          if (mPol && matchPerson(mPol.id, mPol.name)) return `Ministro: ${m.name.split(' (')[0]}`;
        } else {
          const mPol = game.cabinet?.[m.id];
          if (mPol && matchPerson(mPol.id, mPol.name)) return `Ministro: ${m.name.split(' (')[0]}`;
        }
      }
      // 6. Presidente di Regione (Governatore) - Incompatibilità costituzionale Art. 122 Cost. e incompatibilità con Segretario di Partito (PUNTO 22)
      if (game.governors && ignoreSlot !== 'governor') {
        for (const [regId, gov] of Object.entries(game.governors)) {
          if (ignoreSlot === 'gov:' + regId) continue;
          if (gov && matchPerson(gov.polId, gov.name)) {
            return `Presidente della Regione ${regId}`;
          }
        }
      }
      // 7. PUNTO 22, 23 & PUNTO 6 (1.8.1): I Segretari Nazionali di partito non possono candidarsi a Governatore (incompatibilità con la carica)
      if (ignoreSlot === 'governor' || (typeof ignoreSlot === 'string' && ignoreSlot.startsWith('gov:'))) {
        const ledParty = (game.parties || []).find(pt => matchPerson(null, pt.leader));
        if (ledParty) return `Segretario Nazionale ${ledParty.short}`;
      }
      // Se non si sta controllando lo slot secretary, segnala se la persona è Segretario Nazionale di partito
      if (ignoreSlot !== 'secretary') {
        const ledParty = (game.parties || []).find(pt => matchPerson(null, pt.leader));
        if (ledParty) return `Segretario Nazionale ${ledParty.short}`;
      }
      return null;
    }

// Direttiva C.1 (1.9.9) + Rafforzamento 1.9.9.1: Chiave canonica univoca per ogni incarico (elimina duplicati da abbreviazioni/varianti)
export function resolveCanonicalCareerEntry(rawTitle, polId = null) {
  const s = String(rawTitle || '').replace(/\s*\((?:Dal\s+\d{4}|\d{4}(?:[–-]\d{4})?)\)\s*$/i, '').trim();
  const low = s.toLowerCase();
  if (!s) return { key: 'other:', canonicalTitle: '', category: 'other', rank: 12 };

  const resolvePartyKeyAndShort = (rawPartyRef) => {
    const cleaned = String(rawPartyRef || '')
      .replace(/^(?:del(?:la|lo|l['’])?|di|d['’]|dei|degli|delle|in)\s+/i, '')
      .replace(/[()]/g, '')
      .trim();
    if (!cleaned) return { pKey: '', pShort: '' };
    const lowRef = cleaned.toLowerCase();
    const allParties = [...(Array.isArray(game?.parties) ? game.parties : []), ...(Array.isArray(INITIAL_PARTIES) ? INITIAL_PARTIES : [])];
    const matched = allParties.find(pt =>
      pt && (
        String(pt.id || '').toLowerCase() === lowRef ||
        String(pt.short || '').toLowerCase() === lowRef ||
        String(pt.name || '').toLowerCase() === lowRef
      )
    );
    if (matched) return { pKey: String(matched.id || matched.short).toLowerCase(), pShort: matched.short || cleaned };
    return { pKey: lowRef.replace(/[^a-z0-9]+/g, '_'), pShort: cleaned };
  };

  if (low.includes('presidente della repubblica') && !low.includes('supplente')) {
    return { key: 'quirinale', canonicalTitle: 'Presidente della Repubblica', category: 'quirinale', rank: 1 };
  }
  if ((low.includes('presidente del consiglio') || /\bpremier\b/i.test(low)) &&
      !/regionale|provinciale|nazionale|superiore|di stato|vicepresidente/i.test(low)) {
    const govTag = s.match(/—\s*(Governo\s+.+)$/i);
    const title = govTag ? `Presidente del Consiglio dei Ministri — ${govTag[1].trim()}` : 'Presidente del Consiglio dei Ministri';
    return { key: 'pm', canonicalTitle: title, category: 'pm', rank: 2 };
  }
  if (low.includes('presidente del senato')) {
    return { key: 'senate', canonicalTitle: 'Presidente del Senato della Repubblica', category: 'senate', rank: 3 };
  }
  if (low.includes('presidente della camera')) {
    return { key: 'chamber', canonicalTitle: 'Presidente della Camera dei Deputati', category: 'chamber', rank: 4 };
  }
  if (low.includes('viceministr') || low.includes('sottosegretar')) {
    return { key: `sub:${low.replace(/[^a-z0-9]+/g, '_')}`, canonicalTitle: s, category: 'sub_ministry', rank: 9 };
  }
  if (low.includes('ministro') || low.includes('vicepremier mit')) {
    const minPatterns = [
      ['mef', /mef|economia|finanze/i, "Ministro dell'Economia e delle Finanze"],
      ['interni', /intern[oi]|viminale/i, "Ministro dell'Interno"],
      ['esteri', /esteri|farnesina/i, 'Ministro degli Affari Esteri'],
      ['difesa', /difesa/i, 'Ministro della Difesa'],
      ['giustizia', /giustizia/i, 'Ministro della Giustizia'],
      ['mimit', /mimit|mise|imprese|sviluppo economico/i, 'Ministro delle Imprese e del Made in Italy'],
      ['lavoro', /lavoro/i, 'Ministro del Lavoro e delle Politiche Sociali'],
      ['salute', /salute|sanit[àa]/i, 'Ministro della Salute'],
      ['mit', /\bmit\b|infrastrutture|trasporti/i, 'Ministro delle Infrastrutture e dei Trasporti'],
      ['mase', /mase|ambiente/i, "Ministro dell'Ambiente e della Sicurezza Energetica"],
      ['mim', /\bmim\b|istruzione/i, "Ministro dell'Istruzione e del Merito"],
      ['cultura', /cultura|\bmic\b/i, 'Ministro della Cultura'],
      ['mur', /\bmur\b|universit/i, "Ministro dell'Università e della Ricerca"],
      ['turismo', /turismo/i, 'Ministro del Turismo'],
      ['agricoltura', /masaf|agricoltura/i, "Ministro dell'Agricoltura"]
    ];
    for (const [mId, re, canon] of minPatterns) {
      if (re.test(s)) return { key: `ministry:${mId}`, canonicalTitle: canon, category: 'ministry', rank: 5 };
    }
    if (/^ministro$/i.test(s) && polId) {
      for (const [mId, pid] of Object.entries(INITIAL_CABINET_MAP || {})) {
        if (pid === polId) {
          const found = minPatterns.find(x => x[0] === mId);
          if (found) return { key: `ministry:${mId}`, canonicalTitle: found[2], category: 'ministry', rank: 5 };
        }
      }
    }
    return { key: `ministry:hist_${low.replace(/[^a-z0-9]+/g, '_')}`, canonicalTitle: s, category: 'ministry', rank: 5 };
  }
  const govAliasMap = [
    ['Friuli-Venezia Giulia', /friuli|fvg/i],
    ['Trentino-Alto Adige', /trentino|alto adige|provincia autonoma bolzano|provincia autonoma trento/i],
    ['Sicilia', /sicilia/i],
    ["Valle d'Aosta", /valle d['’]aosta|vda/i]
  ];
  if (/presidente.*regione|presidente.*giunta regionale|presidente fvg|presidente provincia autonoma|governatore/i.test(low)) {
    for (const [rName, re] of govAliasMap) {
      if (re.test(s)) return { key: `governor:${rName.toLowerCase()}`, canonicalTitle: `Presidente della Regione ${rName}`, category: 'governor', rank: 6 };
    }
    for (const r of (FALLBACK_REGIONS || [])) {
      if (low.includes(r.id.toLowerCase())) {
        return { key: `governor:${r.id.toLowerCase()}`, canonicalTitle: `Presidente della Regione ${r.id}`, category: 'governor', rank: 6 };
      }
    }
    return { key: `governor:${low.replace(/[^a-z0-9]+/g, '_')}`, canonicalTitle: s, category: 'governor', rank: 6 };
  }
  if (!low.includes('vice') && (/^(?:segretari[oa]|leader\s|coordinatore\s+nazionale|portavoce\s+nazionale|presidente\s+m5s|presidente\s+pdf|obmann\s)/i.test(s))) {
    const sh = s.replace(/^(?:Segretario Nazionale|Segretaria Nazionale|Segretario Fondatore|Segretario|Segretaria|Coordinatore Nazionale|Leader|Portavoce Nazionale|Presidente|Obmann)\s+/i, '').trim();
    const { pKey, pShort } = resolvePartyKeyAndShort(sh);
    return { key: `party_leader:${pKey || sh.toLowerCase()}`, canonicalTitle: pShort ? `Segretario Nazionale ${pShort}` : s, category: 'party_leader', rank: 7 };
  }
  if (/^(?:capocorrente|leader\s+di\s+corrente)\b/i.test(s)) {
    const sh = s.replace(/^(?:Capocorrente\s+di\s+Minoranza|Capocorrente\s+interno|Capocorrente|Leader\s+di\s+Corrente)\s*/i, '').trim();
    const { pKey, pShort } = resolvePartyKeyAndShort(sh);
    return { key: `party_wing:${pKey || sh.toLowerCase()}`, canonicalTitle: pShort ? `Capocorrente ${pShort}` : s, category: 'party_wing', rank: 8 };
  }
  if (low.includes('capogruppo') || low.includes('vicesegretari')) {
    const normSub = low.replace(/\b(?:del|della|di|in)\b/g, ' ').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
    return { key: `party_role:${normSub}`, canonicalTitle: s, category: 'capogruppo', rank: 10 };
  }
  if (low.includes('senatore a vita')) {
    return { key: 'mp:senatore_a_vita', canonicalTitle: 'Senatore a vita', category: 'mp', rank: 10 };
  }
  if (low.includes('europarlamentare') || low.includes('deputato europeo') || low.includes('parlamentare europeo')) {
    return { key: 'mp:europarlamentare', canonicalTitle: 'Europarlamentare', category: 'mp', rank: 11 };
  }
  if (/\bdeputat[oa]\b/i.test(low)) {
    return { key: 'mp:deputato', canonicalTitle: 'Deputato della Repubblica', category: 'mp', rank: 11 };
  }
  if (/\bsenat(?:ore|rice)\b/i.test(low)) {
    return { key: 'mp:senatore', canonicalTitle: 'Senatore della Repubblica', category: 'mp', rank: 11 };
  }
  if (low.includes('consigliere regionale')) {
    const rFound = (FALLBACK_REGIONS || []).find(r => low.includes(r.id.toLowerCase()));
    if (rFound) {
      return { key: `regional_council:${rFound.id.toLowerCase()}`, canonicalTitle: `Consigliere Regionale ${rFound.id}`, category: 'other', rank: 12 };
    }
  }
  if (/^sindac[oa]\b/i.test(s)) {
    const city = s.replace(/^Sindac[oa]\s+(?:di\s+)?/i, '').trim();
    if (city) return { key: `mayor:${city.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`, canonicalTitle: `Sindaco di ${city}`, category: 'other', rank: 12 };
  }
  return { key: `other:${low.replace(/[^a-z0-9]+/g, '_')}`, canonicalTitle: s, category: 'other', rank: 12 };
}

export function sanitizePoliticianHistoryList(histList, liveEntries, curYear, polId = null, isInactive = false) {
  const list = Array.isArray(histList) ? histList : [];
  const liveByKey = new Map(liveEntries.map(e => [e.canonical.key, e]));
  const hasTopInst = liveEntries.some(e => ['quirinale', 'pm', 'senate', 'chamber', 'ministry', 'governor'].includes(e.canonical.category));
  const partyOnlyRe = /^(?:Restituisce la tessera|Aderisce a\s|Lascia\s+.*?(?:ed\s+entra|e\s+aderisce)|Personalit[àa]\s+Indipendente|Dirigente\s+\S+\s*\()/i;

  const ongoingMap = new Map();
  const closedList = [];

  const parseItem = (raw) => {
    const str = String(raw || '').trim();
    if (!str) return null;
    const mOn = str.match(/^(.*?)\s*\((?:Dal\s+(\d{4})|(\d{4})[–-]in carica)\)$/i);
    if (mOn) return { base: mOn[1].trim(), isOngoing: true, startYear: parseInt(mOn[2] || mOn[3], 10), endYear: null };
    const mRange = str.match(/^(.*?)\s*\((\d{4})[–-](\d{4})\)$/);
    if (mRange) return { base: mRange[1].trim(), isOngoing: false, startYear: parseInt(mRange[2], 10), endYear: parseInt(mRange[3], 10) };
    const mSingle = str.match(/^(.*?)\s*\((\d{4})\)$/);
    if (mSingle) return { base: mSingle[1].trim(), isOngoing: false, startYear: parseInt(mSingle[2], 10), endYear: parseInt(mSingle[2], 10) };
    return { base: str, isOngoing: false, startYear: 0, endYear: 0 };
  };

  for (const raw of list) {
    const strRaw = String(raw || '').trim();
    if (!strRaw || partyOnlyRe.test(strRaw)) continue;
    const p = parseItem(strRaw);
    if (!p || !p.base || partyOnlyRe.test(p.base)) continue;
    // Nessuna carica futura
    if (p.startYear > curYear) continue;
    if (p.endYear && p.endYear > curYear) p.endYear = curYear;
    if (p.startYear && p.endYear && p.endYear < p.startYear) p.endYear = p.startYear;

    const canon = resolveCanonicalCareerEntry(p.base, polId);
    const liveMatch = liveByKey.get(canon.key) || (canon.category === 'pm' && liveEntries.find(e => e.canonical.category === 'pm'));

    if (p.isOngoing) {
      const isTrackedClosed = ['quirinale', 'pm', 'senate', 'chamber', 'ministry', 'governor', 'party_leader', 'party_wing', 'sub_ministry'].includes(canon.category);
      const shouldKeepOpen = !isInactive && (
        Boolean(liveMatch) ||
        (!isTrackedClosed && !(hasTopInst && ['mp', 'capogruppo', 'other'].includes(canon.category)))
      );
      if (shouldKeepOpen) {
        const keyUse = liveMatch ? liveMatch.canonical.key : canon.key;
        const titleUse = liveMatch ? liveMatch.canonical.canonicalTitle : canon.canonicalTitle;
        const rankUse = liveMatch ? liveMatch.canonical.rank : canon.rank;
        const prev = ongoingMap.get(keyUse);
        if (!prev) {
          ongoingMap.set(keyUse, { key: keyUse, title: titleUse, startYear: p.startYear || curYear, rank: rankUse, cat: canon.category });
        } else {
          if (p.startYear && (!prev.startYear || p.startYear < prev.startYear)) prev.startYear = p.startYear;
          if (liveMatch && titleUse.length >= prev.title.length) prev.title = titleUse;
        }
      } else {
        const sYr = p.startYear || curYear;
        closedList.push({ key: canon.key, title: canon.canonicalTitle || p.base, startYear: sYr, endYear: curYear, rank: canon.rank, cat: canon.category });
      }
    } else {
      closedList.push({ key: canon.key, title: canon.canonicalTitle || p.base, startYear: p.startYear, endYear: p.endYear, rank: canon.rank, cat: canon.category });
    }
  }

  if (!isInactive) {
    for (const le of liveEntries) {
      const existing = ongoingMap.get(le.canonical.key);
      if (!existing) {
        ongoingMap.set(le.canonical.key, {
          key: le.canonical.key,
          title: le.canonical.canonicalTitle,
          startYear: Math.min(curYear, le.sinceYear || curYear),
          rank: le.canonical.rank,
          cat: le.canonical.category
        });
      } else {
        existing.title = le.canonical.canonicalTitle;
      }
    }
  }

  // Nessuna carica attiva sovrapposta incompatibile
  const topCats = new Set(['quirinale', 'pm', 'senate', 'chamber', 'ministry', 'governor']);
  const openTops = Array.from(ongoingMap.values()).filter(o => topCats.has(o.cat));
  if (openTops.length > 1) {
    openTops.sort((a, b) => {
      const aLive = liveByKey.has(a.key) ? 0 : 1;
      const bLive = liveByKey.has(b.key) ? 0 : 1;
      return (aLive - bLive) || (a.rank - b.rank) || (b.startYear - a.startYear);
    });
    const winner = openTops[0];
    for (let i = 1; i < openTops.length; i++) {
      const lose = openTops[i];
      if (lose.key === winner.key) continue;
      ongoingMap.delete(lose.key);
      closedList.push({ key: lose.key, title: lose.title, startYear: lose.startYear, endYear: curYear, rank: lose.rank, cat: lose.cat });
    }
  }
  const hasQuir = Array.from(ongoingMap.values()).some(o => o.cat === 'quirinale');
  const hasGov = Array.from(ongoingMap.values()).some(o => o.cat === 'governor');
  for (const [k, o] of Array.from(ongoingMap.entries())) {
    if ((hasQuir && (o.cat === 'party_leader' || o.cat === 'party_wing')) || (hasGov && o.cat === 'party_leader')) {
      ongoingMap.delete(k);
      closedList.push({ key: o.key, title: o.title, startYear: o.startYear, endYear: curYear, rank: o.rank, cat: o.cat });
    }
  }

  // Fusione anti-duplicato
  const byKeyClosed = new Map();
  for (const c of closedList) {
    const on = ongoingMap.get(c.key);
    if (on && c.endYear && c.endYear >= on.startYear) {
      if (c.startYear && c.startYear < on.startYear) on.startYear = c.startYear;
      continue;
    }
    if (!byKeyClosed.has(c.key)) byKeyClosed.set(c.key, []);
    byKeyClosed.get(c.key).push(c);
  }

  const filteredClosed = [];
  for (const [, arr] of byKeyClosed.entries()) {
    const dated = arr.filter(x => x.startYear > 0).sort((a, b) => (a.startYear - b.startYear) || (a.endYear - b.endYear));
    const undated = arr.filter(x => !x.startYear);
    if (undated.length > 0 && dated.length === 0) {
      filteredClosed.push(undated[0]);
    }
    const merged = [];
    for (const item of dated) {
      const last = merged[merged.length - 1];
      if (last && item.startYear <= last.endYear) {
        last.endYear = Math.max(last.endYear, item.endYear);
        if (item.title.length > last.title.length) last.title = item.title;
      } else {
        merged.push({ ...item });
      }
    }
    filteredClosed.push(...merged);
  }

  // Ordine cronologico crescente: passati (vecchio -> recente), poi incarichi attuali in fondo
  const closedOrdered = filteredClosed.sort((a, b) => ((a.startYear || 0) - (b.startYear || 0)) || ((a.endYear || 0) - (b.endYear || 0)) || (a.rank - b.rank));
  const openOrdered = Array.from(ongoingMap.values()).sort((a, b) => ((a.startYear || 0) - (b.startYear || 0)) || (a.rank - b.rank));

  return [
    ...closedOrdered.map(c => {
      if (!c.startYear) return c.title;
      return (c.endYear && c.endYear > c.startYear) ? `${c.title} (${c.startYear}–${c.endYear})` : `${c.title} (${c.startYear})`;
    }),
    ...openOrdered.map(o => `${o.title} (${o.startYear}–in carica)`)
  ];
}

// Fonte unica di verità per lo storico biografico di qualsiasi politico (dossier, carriera giocatore e schermata di morte) — 1.9.9.1
export function getPoliticianBiographyHistory(polOrIdOrName) {
  const curYear = (game?.date instanceof Date && !isNaN(game.date.getFullYear())) ? game.date.getFullYear() : 2026;
  const isPlayerTarget = isPlayerPolitician(polOrIdOrName) || polOrIdOrName === 'player_leader_pol';
  let pol = null;
  if (isPlayerTarget) {
    pol = ensurePlayerInPoliticians();
  } else if (polOrIdOrName && typeof polOrIdOrName === 'object') {
    pol = getPoliticianById(polOrIdOrName.id || polOrIdOrName.polId || polOrIdOrName.name) || polOrIdOrName;
  } else if (polOrIdOrName) {
    pol = getPoliticianById(polOrIdOrName);
  }

  const name = isPlayerTarget ? (game.leader?.name || pol?.name || '') : (pol?.name || (typeof polOrIdOrName === 'string' ? polOrIdOrName : ''));
  const polId = pol?.id || (isPlayerTarget ? 'player_leader_pol' : null);
  const pNorm = normPolName(name);
  const isInactive = isPlayerTarget
    ? Boolean(game.isDead || game.isRetired)
    : Boolean(pol?.isDeceased || pol?.isRetiredPol);

  const rawList = [];
  if (isPlayerTarget && Array.isArray(game.leader?.history)) rawList.push(...game.leader.history);
  if (pol && Array.isArray(pol.history)) rawList.push(...pol.history);
  if (polId && game.politicianHistoryMap && Array.isArray(game.politicianHistoryMap[polId])) {
    rawList.push(...game.politicianHistoryMap[polId]);
  }

  const liveEntries = [];
  if (!isInactive && pNorm) {
    if (normPolName(game.president?.name) === pNorm) {
      liveEntries.push({ canonical: resolveCanonicalCareerEntry('Presidente della Repubblica', polId), sinceYear: curYear });
    } else if (normPolName(game.currentPM) === pNorm) {
      const pmTitle = game.currentGovName ? `Presidente del Consiglio dei Ministri — ${game.currentGovName}` : 'Presidente del Consiglio dei Ministri';
      liveEntries.push({ canonical: resolveCanonicalCareerEntry(pmTitle, polId), sinceYear: curYear });
    } else if (normPolName(game.senateSpeaker?.name) === pNorm) {
      liveEntries.push({ canonical: resolveCanonicalCareerEntry('Presidente del Senato della Repubblica', polId), sinceYear: curYear });
    } else if (normPolName(game.chamberSpeaker?.name) === pNorm) {
      liveEntries.push({ canonical: resolveCanonicalCareerEntry('Presidente della Camera dei Deputati', polId), sinceYear: curYear });
    } else if (game.cabinet) {
      for (const m of MINISTRIES) {
        const holder = game.cabinet[m.id];
        if (holder && normPolName(holder.name) === pNorm) {
          liveEntries.push({ canonical: resolveCanonicalCareerEntry(`Ministro ${m.name.split(' (')[0]}`, polId), sinceYear: curYear });
          break;
        }
      }
    }
    if (game.governors) {
      for (const [regId, gov] of Object.entries(game.governors)) {
        if (gov && normPolName(gov.name) === pNorm) {
          liveEntries.push({ canonical: resolveCanonicalCareerEntry(`Presidente della Regione ${regId}`, polId), sinceYear: gov.sinceYear || gov.termStartYear || curYear });
          break;
        }
      }
    }
    if (normPolName(game.president?.name) !== pNorm && Array.isArray(game.parties)) {
      const ledPt = game.parties.find(pt => pt && pt.leader && normPolName(pt.leader) === pNorm);
      if (ledPt) {
        liveEntries.push({ canonical: resolveCanonicalCareerEntry(`Segretario Nazionale ${ledPt.short}`, polId), sinceYear: curYear });
      } else {
        const wingPt = game.parties.find(pt => pt && pt.wingLeader && normPolName(pt.wingLeader) === pNorm);
        if (wingPt) {
          liveEntries.push({ canonical: resolveCanonicalCareerEntry(`Capocorrente ${wingPt.short}`, polId), sinceYear: curYear });
        }
      }
    }
  }

  return sanitizePoliticianHistoryList(rawList, liveEntries, curYear, polId, isInactive);
}

    /* PUNTO 6 + Direttiva C.2 (1.9.9): SINCRONIZZAZIONE AUTOMATICA, DEDUPLICAZIONE E ORDINAMENTO CARICHE NEL CV */
export function syncAllPoliticianCareersWithCurrentState() {
      const curYear = (game?.date instanceof Date && !isNaN(game.date.getFullYear())) ? game.date.getFullYear() : 2026;
      const norm = normPolName;

      const activePres = isActingPresidentSupplente(game.president) ? '' : norm(game.president?.name);
      const activePM = norm(game.currentPM);
      const activeSen = norm(game.senateSpeaker?.name);
      const activeCham = norm(game.chamberSpeaker?.name);

      const activeMinMap = new Map();
      if (game.cabinet) {
        for (const m of MINISTRIES) {
          const holder = game.cabinet[m.id];
          if (holder && holder.name) {
            activeMinMap.set(norm(holder.name), `Ministro ${m.name.split(' (')[0]}`);
          }
        }
      }

      const activeGovMap = new Map();
      if (game.governors) {
        for (const [regId, gov] of Object.entries(game.governors)) {
          if (gov && gov.name) {
            activeGovMap.set(norm(gov.name), { regId, sinceYear: gov.sinceYear || gov.termStartYear || curYear });
          }
        }
      }

      const activeLeaderMap = new Map();
      const activeWingMap = new Map();
      if (Array.isArray(game.parties)) {
        for (const pt of game.parties) {
          if (pt && pt.leader) {
            activeLeaderMap.set(norm(pt.leader), pt.short || pt.name);
          }
          if (pt && pt.wingLeader) {
            activeWingMap.set(norm(pt.wingLeader), pt.short || pt.name);
          }
        }
      }

      if (!game.politicianHistoryMap) game.politicianHistoryMap = {};
      if (!game.politicianRoleMap) game.politicianRoleMap = {};

      const buildLiveEntriesFor = (pNorm, polId) => {
        const entries = [];
        if (pNorm === activePres) {
          entries.push({ canonical: resolveCanonicalCareerEntry('Presidente della Repubblica', polId), sinceYear: curYear });
        } else if (pNorm === activePM) {
          const pmTitle = game.currentGovName ? `Presidente del Consiglio dei Ministri — ${game.currentGovName}` : 'Presidente del Consiglio dei Ministri';
          entries.push({ canonical: resolveCanonicalCareerEntry(pmTitle, polId), sinceYear: curYear });
        } else if (pNorm === activeSen) {
          entries.push({ canonical: resolveCanonicalCareerEntry('Presidente del Senato della Repubblica', polId), sinceYear: curYear });
        } else if (pNorm === activeCham) {
          entries.push({ canonical: resolveCanonicalCareerEntry('Presidente della Camera dei Deputati', polId), sinceYear: curYear });
        } else if (activeMinMap.has(pNorm)) {
          entries.push({ canonical: resolveCanonicalCareerEntry(activeMinMap.get(pNorm), polId), sinceYear: curYear });
        } else if (activeGovMap.has(pNorm)) {
          const gInfo = activeGovMap.get(pNorm);
          entries.push({ canonical: resolveCanonicalCareerEntry(`Presidente della Regione ${gInfo.regId}`, polId), sinceYear: gInfo.sinceYear });
        }
        if (pNorm !== activePres && activeLeaderMap.has(pNorm)) {
          entries.push({ canonical: resolveCanonicalCareerEntry(`Segretario Nazionale ${activeLeaderMap.get(pNorm)}`, polId), sinceYear: curYear });
        } else if (pNorm !== activePres && activeWingMap.has(pNorm)) {
          entries.push({ canonical: resolveCanonicalCareerEntry(`Capocorrente ${activeWingMap.get(pNorm)}`, polId), sinceYear: curYear });
        }
        return entries;
      };

      for (const pol of POLITICIANS) {
        const pNorm = norm(pol.name);
        if (!pNorm) continue;
        const isInactive = Boolean(pol.isDeceased || pol.isRetiredPol);
        const liveEntries = isInactive ? [] : buildLiveEntriesFor(pNorm, pol.id);
        const sanitized = sanitizePoliticianHistoryList(pol.history, liveEntries, curYear, pol.id, isInactive);
        pol.history = sanitized;

        let currentRoleBadge = null;
        if (pNorm === activePres) {
          currentRoleBadge = game.stateForm === 'presidenziale' ? "Presidente della Repubblica e Capo dell'Esecutivo" : 'Presidente della Repubblica';
        } else if (pNorm === activePM) {
          currentRoleBadge = activeLeaderMap.has(pNorm) ? `Presidente del Consiglio & Segretario ${activeLeaderMap.get(pNorm)}` : 'Presidente del Consiglio dei Ministri';
        } else if (pNorm === activeSen) {
          currentRoleBadge = 'Presidente del Senato della Repubblica';
        } else if (pNorm === activeCham) {
          currentRoleBadge = 'Presidente della Camera dei Deputati';
        } else if (activeMinMap.has(pNorm)) {
          currentRoleBadge = activeLeaderMap.has(pNorm) ? `${activeMinMap.get(pNorm)} & Segretario ${activeLeaderMap.get(pNorm)}` : activeMinMap.get(pNorm);
        } else if (activeGovMap.has(pNorm)) {
          currentRoleBadge = `Presidente della Regione ${activeGovMap.get(pNorm).regId}`;
        } else if (activeLeaderMap.has(pNorm)) {
          currentRoleBadge = `Segretario Nazionale ${activeLeaderMap.get(pNorm)}`;
        } else if (pol.role && /^(?:Presidente del Consiglio|Ministro\b|Vicepremier|Presidente del Senato|Presidente della Camera|Presidente della Regione|Governatore|Segretario Nazionale)/i.test(pol.role)) {
          currentRoleBadge = pol.partyId === 'tech' ? 'Personalità Istituzionale / Tecnico' : 'Parlamentare & Dirigente Nazionale';
        }

        if (currentRoleBadge && pol.role !== currentRoleBadge) {
          pol.role = currentRoleBadge;
          game.politicianRoleMap[pol.id] = currentRoleBadge;
        }
        game.politicianHistoryMap[pol.id] = [...pol.history];
      }

      const leaderNorm = norm(game.leader?.name);
      if (leaderNorm) {
        const matchingPol = POLITICIANS.find(p => norm(p.name) === leaderNorm);
        if (matchingPol && Array.isArray(matchingPol.history) && matchingPol.history.length > 0) {
          game.leader.history = [...matchingPol.history];
        } else if (Array.isArray(game.leader?.history)) {
          const isInactivePl = Boolean(game.isDead || game.isRetired);
          game.leader.history = sanitizePoliticianHistoryList(game.leader.history, isInactivePl ? [] : buildLiveEntriesFor(leaderNorm, game.leader.polId), curYear, game.leader.polId, isInactivePl);
        }
      }
    }

export function syncCabinetWithSupportingParties(opts = {}) {
  const resignedMinisters = [];
  if (!game.cabinet) return { resignedMinisters, replacedCount: 0, remainingSeats: 0 };
  if (!game.isDictatorship && !game.campaignActive) {
    (game.parties || []).forEach(pt => {
      if (pt && pt.inGov && ((pt.seats || 0) <= 0 || isClosedRegionalParty(pt))) pt.inGov = false;
    });
  }
  const supportingParties = (game.parties || []).filter(pt => pt && pt.inGov && (pt.seats || 0) > 0 && !isClosedRegionalParty(pt));
  const govPartyIdSet = new Set(supportingParties.map(pt => pt.id));
  const usedNames = new Set();
  if (game.president?.name) usedNames.add(normPolName(game.president.name));
  if (game.currentPM) usedNames.add(normPolName(game.currentPM));
  if (game.senateSpeaker?.name) usedNames.add(normPolName(game.senateSpeaker.name));
  if (game.chamberSpeaker?.name) usedNames.add(normPolName(game.chamberSpeaker.name));
  const govNames = new Set(Object.values(game.governors || {}).map(g => normPolName(g?.name)).filter(Boolean));
  const isOkSub = (p) => {
    if (!p || !isPoliticianActive(p, { excludePlayer: true })) return false;
    const pn = normPolName(p.name);
    if (!pn || usedNames.has(pn) || govNames.has(pn)) return false;
    if (isExcludedAsRecentExPremierFromCabinet(p, p.name, null)) return false;
    return true;
  };
  let replacedCount = 0;
  // Pre-pass: riserva i nomi dei ministri che restano in carica così nessun rimpiazzo può creare doppie cariche
  for (const m of MINISTRIES) {
    const holder = game.cabinet[m.id];
    if (!holder) continue;
    const hEffPid = getEffectivePoliticianPartyId(holder);
    const allowed = hEffPid === 'tech' || hEffPid === 'ind' || govPartyIdSet.has(hEffPid);
    if (allowed) {
      usedNames.add(normPolName(holder.name));
    }
  }
  for (const m of MINISTRIES) {
    const holder = game.cabinet[m.id];
    if (!holder) continue;
    const hEffPid = getEffectivePoliticianPartyId(holder);
    const allowed = hEffPid === 'tech' || hEffPid === 'ind' || govPartyIdSet.has(hEffPid);
    if (allowed) continue;
    resignedMinisters.push({ ministryId: m.id, ministryName: m.name.split(' (')[0], name: holder.name, partyId: hEffPid });
    if (!opts.silentHistory) {
      recordPoliticianHistory(holder.name, opts.reason || 'Dimissioni da Ministro per uscita del partito dalla maggioranza', 'Ex Ministro');
    }
    const pureTechOnly = game.isTechnicalGov && game.techGovMode === 'pure_tech';
    let sub = null;
    if (!pureTechOnly && govPartyIdSet.size > 0) {
      sub = POLITICIANS.find(p => govPartyIdSet.has(getEffectivePoliticianPartyId(p)) && p.pref === m.id && isOkSub(p))
         || POLITICIANS.find(p => govPartyIdSet.has(getEffectivePoliticianPartyId(p)) && isOkSub(p));
    }
    if (!sub) {
      sub = POLITICIANS.find(p => getEffectivePoliticianPartyId(p) === 'tech' && isOkSub(p));
    }
    if (!sub && typeof opts.fallbackGenerator === 'function') {
      sub = opts.fallbackGenerator();
    }
    if (sub) {
      game.cabinet[m.id] = sub;
      usedNames.add(normPolName(sub.name));
      replacedCount++;
    } else {
      delete game.cabinet[m.id];
    }
  }
  if (Array.isArray(game.vicePremiers)) {
    const activeCabIds = new Set(Object.values(game.cabinet).filter(Boolean).map(cm => cm.id));
    game.vicePremiers = game.vicePremiers.filter(vid => {
      if (!activeCabIds.has(vid)) return false;
      const vp = Object.values(game.cabinet).find(cm => cm && cm.id === vid);
      if (!vp) return false;
      const vPid = getEffectivePoliticianPartyId(vp);
      return vPid === 'tech' || vPid === 'ind' || govPartyIdSet.has(vPid);
    });
  }
  const remainingSeats = supportingParties.reduce((s, pt) => s + (pt.seats || 0), 0);
  return { resignedMinisters, replacedCount, remainingSeats };
}

    /* PUNTO 1, 3, 7, 10, 22, 23, 28 & PUNTO 14, 16 (1.8.1): GARANZIA ANTI-DOPPIE CARICHE, ESCLUSIONE RITIRATI ED EX-PRESIDENTI */
export function enforceSingleOfficeRule() {
      const seenNames = new Set();
      const norm = normPolName;

      // PUNTI 14 & 16 (1.8.1): Gli Ex-Presidenti della Repubblica e chi è ritirato dalla vita politica (Modalità Spettatore) NON possono assumere ministeri o presidenza del consiglio
      const exPresNames = new Set(['sergio mattarella', 'mattarella', 'giorgio napolitano']);
      if (game.pastPresidents) {
        game.pastPresidents.forEach(p => exPresNames.add(norm(p)));
      }
      const findLiveTech = (minAge = 50, excludeSet = seenNames) =>
        POLITICIANS.find(p => getEffectivePoliticianPartyId(p) === 'tech' && isPoliticianActive(p, { excludePlayer: true }) && getPoliticianAge(p) >= minAge && !excludeSet.has(norm(p.name)));
      const isHolderDeadOrRetired = (polOrName) => {
        if (!polOrName || isPlayerPolitician(polOrName)) return false;
        const resolved = (typeof polOrName === 'object' && polOrName.id)
          ? (POLITICIANS.find(x => x.id === polOrName.id) || POLITICIANS.find(x => norm(x.name) === norm(polOrName.name)))
          : POLITICIANS.find(x => norm(x.name) === norm(polOrName));
        return Boolean(resolved && !isPoliticianActive(resolved));
      };

      if (game.isRetired && game.leader?.name) {
        seenNames.add(norm(game.leader.name));
        const liveTech = findLiveTech(50, seenNames);
        const liveTechName = liveTech ? liveTech.name : 'Marta Cartabia';
        if (norm(game.currentPM) === norm(game.leader.name)) {
          game.currentPM = `${liveTechName} (Tecnico)`;
        }
        if (game.president?.isPlayer || norm(game.president?.name) === norm(game.leader.name)) {
          game.president.isPlayer = false;
          game.president.name = liveTechName;
          game.president.area = 'Presidente della Repubblica';
        }
      }

      // 1. Presidente della Repubblica (Quirinale) ha priorità assoluta
      const presIsSupplente = isActingPresidentSupplente(game.president);
      const presName = norm(game.president?.name);
      if (presName) seenNames.add(presName);

      // 2. Presidente del Consiglio (Palazzo Chigi)
      let pmName = norm(game.currentPM);
      if (pmName) {
        const pmNeedsReplace = (game.stateForm !== 'presidenziale' && seenNames.has(pmName)) || isHolderDeadOrRetired(game.currentPM);
        if (pmNeedsReplace) {
          const govPartyIds = (game.parties || []).filter(pt => pt.inGov).map(pt => pt.id);
          const altPM = POLITICIANS.find(p => govPartyIds.includes(getEffectivePoliticianPartyId(p)) && isPoliticianActive(p, { excludePlayer: true }) && !seenNames.has(norm(p.name)))
                     || findLiveTech(50, seenNames);
          if (altPM) {
            game.currentPM = game.isTechnicalGov ? `${altPM.name} (Tecnico)` : altPM.name;
            pmName = norm(altPM.name);
          }
        }
        seenNames.add(pmName);
      }

      // 3. Presidente del Senato (Art. 58 Cost.: età minima 40 anni; Art. 63 Cost.: resta in carica per la legislatura anche se cambia la maggioranza; Art. 86 Cost.: resta in carica durante la supplenza)
      const senName = norm(game.senateSpeaker?.name);
      const senAge = game.senateSpeaker ? getPoliticianAge(game.senateSpeaker.id || game.senateSpeaker.name) : 50;
      if (senName) {
        const senConflict = seenNames.has(senName) && !(presIsSupplente && senName === presName);
        if (senConflict || senAge < 40 || isHolderDeadOrRetired(game.senateSpeaker)) {
          const govPartyIds = (game.parties || []).filter(pt => pt.inGov).map(pt => pt.id);
          const altSen = POLITICIANS.find(p => (govPartyIds.includes(getEffectivePoliticianPartyId(p)) || getEffectivePoliticianPartyId(p) === 'fdi') && isPoliticianActive(p, { excludePlayer: true }) && getPoliticianAge(p) >= 40 && !seenNames.has(norm(p.name)))
                      || findLiveTech(40, seenNames);
          if (altSen) {
            game.senateSpeaker = { id: altSen.id, name: altSen.name, age: getPoliticianAge(altSen), partyId: getEffectivePoliticianPartyId(altSen) };
            seenNames.add(norm(altSen.name));
          }
        } else {
          seenNames.add(senName);
        }
      }

      // 4. Presidente della Camera
      const chamName = norm(game.chamberSpeaker?.name);
      if (chamName) {
        if (seenNames.has(chamName) || isHolderDeadOrRetired(game.chamberSpeaker)) {
          const govPartyIds = (game.parties || []).filter(pt => pt.inGov).map(pt => pt.id);
          const altCham = POLITICIANS.find(p => (govPartyIds.includes(getEffectivePoliticianPartyId(p)) || getEffectivePoliticianPartyId(p) === 'lega') && isPoliticianActive(p, { excludePlayer: true }) && getPoliticianAge(p) >= 25 && !seenNames.has(norm(p.name)))
                       || findLiveTech(25, seenNames);
          if (altCham) {
            game.chamberSpeaker = { id: altCham.id, name: altCham.name, age: getPoliticianAge(altCham), partyId: getEffectivePoliticianPartyId(altCham) };
            seenNames.add(norm(altCham.name));
          }
        } else {
          seenNames.add(chamName);
        }
      }

      // Nomi dei Segretari Nazionali di Partito (PUNTO 22 & 23: incompatibili con la carica di Governatore di Regione; la Segreteria Nazionale ha priorità!)
      const partySecretaryNames = new Set(
        (game.parties || []).map(pt => norm(pt?.leader)).filter(Boolean)
      );
      if (game.partyRole === 'secretary' && game.leader?.name) {
        partySecretaryNames.add(norm(game.leader.name));
      }

      // Nomi dei Governatori regionali attuali (che NON siano divenuti Segretari Nazionali) per evitare di assegnarli per errore a un Ministero automatico
      const activeGovernorNames = new Set(
        Object.values(game.governors || {})
          .map(g => norm(g?.name))
          .filter(n => n && !partySecretaryNames.has(n))
      );

      // 5. I 15 Ministeri del Governo: nessuno può essere contemporaneamente Presidente della Repubblica, Premier, Presidente di Camera/Senato, Governatore, doppio Ministro, ex Premier del governo precedente, deceduto/ritirato o appartenente a un partito fuori dalla maggioranza (salvo tecnici/indipendenti)!
      if (game.cabinet) {
        if (!game.isDictatorship && !game.campaignActive) {
          (game.parties || []).forEach(pt => {
            if (pt && pt.inGov && ((pt.seats || 0) <= 0 || isClosedRegionalParty(pt))) pt.inGov = false;
          });
        }
        const govPartyIds = (game.parties || []).filter(pt => pt && pt.inGov && (pt.seats || 0) > 0 && !isClosedRegionalParty(pt)).map(pt => pt.id);
        const govPartyIdSet = new Set(govPartyIds);
        for (const m of MINISTRIES) {
          const holder = game.cabinet[m.id];
          const hName = norm(holder?.name);
          const hEffPid = holder ? getEffectivePoliticianPartyId(holder) : null;
          const isNonGovPartyMin = Boolean(holder && hEffPid && hEffPid !== 'tech' && hEffPid !== 'ind' && !govPartyIdSet.has(hEffPid));
          if (!holder || !hName || isNonGovPartyMin || seenNames.has(hName) || activeGovernorNames.has(hName) || isHolderDeadOrRetired(holder) || isExcludedAsRecentExPremierFromCabinet(holder, holder?.name, null)) {
            const targetPartyId = (game.isTechnicalGov && game.techGovMode === 'pure_tech')
              ? 'tech'
              : (isNonGovPartyMin ? (govPartyIds[0] || 'tech') : (govPartyIdSet.has(holder?.partyId) ? holder.partyId : (govPartyIds[0] || 'tech')));
            const isOkMinRep = (p) => isPoliticianActive(p, { excludePlayer: true }) && !seenNames.has(norm(p.name)) && !activeGovernorNames.has(norm(p.name)) && !isExcludedAsRecentExPremierFromCabinet(p, p.name, null);
            let replacement = POLITICIANS.find(p => getEffectivePoliticianPartyId(p) === targetPartyId && isOkMinRep(p) && p.pref === m.id)
                           || POLITICIANS.find(p => getEffectivePoliticianPartyId(p) === targetPartyId && isOkMinRep(p))
                           || POLITICIANS.find(p => govPartyIdSet.has(getEffectivePoliticianPartyId(p)) && isOkMinRep(p))
                           || POLITICIANS.find(p => getEffectivePoliticianPartyId(p) === 'tech' && isOkMinRep(p));
            if (replacement) {
              game.cabinet[m.id] = replacement;
              seenNames.add(norm(replacement.name));
            } else if (isNonGovPartyMin) {
              delete game.cabinet[m.id];
            }
          } else {
            seenNames.add(hName);
          }
        }
        if (Array.isArray(game.vicePremiers)) {
          const activeCabIds = new Set(Object.values(game.cabinet).filter(Boolean).map(cm => cm.id));
          game.vicePremiers = game.vicePremiers.filter(vid => {
            if (!activeCabIds.has(vid)) return false;
            const vp = Object.values(game.cabinet).find(cm => cm && cm.id === vid);
            if (!vp) return false;
            const vPid = getEffectivePoliticianPartyId(vp);
            return vPid === 'tech' || vPid === 'ind' || govPartyIdSet.has(vPid);
          });
        }
      }

      // 6. I 20 Governatori Regionali (PUNTI 22, 23 & 28):
      // - Se un Governatore è diventato Segretario Nazionale di partito, è deceduto/ritirato o ha assunto una carica nazionale superiore, lascia la Regione e subentra un nuovo Governatore!
      // - Se un Governatore ha cambiato partito (rimanendo semplice membro), aggiorna gov.partyId e gov.coalId col nuovo partito!
      if (game.governors) {
        for (const [regId, gov] of Object.entries(game.governors)) {
          if (!gov) continue;
          const gName = norm(gov.name);
          const polObj = POLITICIANS.find(p => p.id === gov.polId || norm(p.name) === gName);
          const effPid = polObj ? getEffectivePoliticianPartyId(polObj) : gov.partyId;
          if (polObj && effPid && effPid !== 'tech' && effPid !== 'ind' && effPid !== gov.partyId) {
            gov.partyId = effPid;
            const ptObj = (game.parties || []).find(pt => pt.id === effPid);
            if (ptObj) gov.coalId = ptObj.coalId || 'none';
          }
          if (gName && (seenNames.has(gName) || partySecretaryNames.has(gName) || isHolderDeadOrRetired(polObj || gName))) {
            const sub = POLITICIANS.find(p => getEffectivePoliticianPartyId(p) === gov.partyId && isPoliticianActive(p, { excludePlayer: true }) && p.region === regId && !seenNames.has(norm(p.name)) && !partySecretaryNames.has(norm(p.name)))
                     || POLITICIANS.find(p => getEffectivePoliticianPartyId(p) === gov.partyId && isPoliticianActive(p, { excludePlayer: true }) && !seenNames.has(norm(p.name)) && !partySecretaryNames.has(norm(p.name)))
                     || POLITICIANS.find(p => p.region === regId && getEffectivePoliticianPartyId(p) !== 'tech' && isPoliticianActive(p, { excludePlayer: true }) && !seenNames.has(norm(p.name)) && !partySecretaryNames.has(norm(p.name)))
                     || POLITICIANS.find(p => getEffectivePoliticianPartyId(p) === 'tech' && isPoliticianActive(p, { excludePlayer: true }) && !seenNames.has(norm(p.name)) && !partySecretaryNames.has(norm(p.name)));
            if (sub) {
              gov.polId = sub.id;
              gov.name = sub.name;
              gov.age = getPoliticianAge(sub);
              gov.partyId = getEffectivePoliticianPartyId(sub) === 'tech' ? gov.partyId : getEffectivePoliticianPartyId(sub);
              gov.isPlayer = false;
              gov.termsServed = 1;
              seenNames.add(norm(sub.name));
            }
          } else if (gName) {
            seenNames.add(gName);
          }
        }
      }

      // 6b. Sincronizza game.vicePremiers: un Vicepremier deve essere sempre un Ministro attualmente in carica (e vuoto nei Governi Tecnici Puri)
      if (game.isTechnicalGov && game.techGovMode === 'pure_tech') {
        game.vicePremiers = [];
      } else if (Array.isArray(game.vicePremiers) && game.vicePremiers.length > 0 && game.cabinet) {
        const cabMinisters = Object.values(game.cabinet).filter(Boolean);
        const validVPs = [];
        for (const vpId of game.vicePremiers) {
          const matchCab = cabMinisters.find(m => m.id === vpId || m.id === vpId + '_p' || (m.id?.endsWith('_p') && m.id.slice(0, -2) === vpId) || norm(m.name) === norm(vpId));
          if (matchCab && !validVPs.includes(matchCab.id)) {
            validVPs.push(matchCab.id);
          }
        }
        game.vicePremiers = validVPs.slice(0, 2);
      }

      // 7. Sincronizza immediatamente i CV di tutti i politici (PUNTO 6) e rimuove pre-candidature regionali divenute incompatibili (1.9.8)
      clearIncompatibleRegionalCustomCandidates();
      syncGovernorsPartyAffiliation();
      invalidatePoliticianCache();
      syncAllPoliticianCareersWithCurrentState();
    }

export function getP() {
      if (game.partyRole === 'independent' || game.playerPartyId === 'ind' || game.partyRole === 'president_rep') {
        const indMeta = getIndependentIdeologyMeta('player_leader_pol');
        const plRep = getPoliticianReputation(game.leader);
        return {
          id:'ind', name:`${indMeta.fullLabel} (${game.leader.name})`, short:indMeta.shortBadge, leader:game.leader.name,
          area:indMeta.fullLabel, coalId:'none', color:'#f8fafc', poll:+(plRep * 0.05).toFixed(1),
          seats:0, inGov:(game.currentPM === game.leader.name || !!getPlayerMinistry()),
          credibility:plRep, cohesion:100, orgStrength:35, stances:game.personalStances, baseStances:game.personalStances, vetoes:[]
        };
      }
      const partyList = (game.parties && game.parties.length > 0) ? game.parties : INITIAL_PARTIES;
      return partyList.find(p => p.id === game.playerPartyId) || partyList[0];
    }

export function getPartyIdeoScore(p) {
      const st = p?.stances || game.personalStances;
      let sum = 0, cnt = 0;
      for (const k in st) {
        sum += st[k];
        cnt++;
      }
      return +(sum / (cnt || 1)).toFixed(2);
    }

export function getIdeoLabel(score) {
      if (score < 0.65) return "🚩 Estrema Sinistra / Rivoluzionaria";
      if (score < 1.25) return "🌹 Sinistra Radicale / Eco-Socialista";
      if (score < 1.75) return "🌿 Centro-Sinistra Progressista";
      if (score < 2.35) return "⚖️ Centro Liberale / Riformista";
      if (score < 2.85) return "🔵 Centro-Destra Popolare / Moderato";
      if (score < 3.45) return "🛡️ Destra Conservatrice / Sovranista";
      return "🦅 Estrema Destra / Nazionalista";
    }

// =========================================================================
// CLASSIFICAZIONE FAMIGLIE IDEOLOGICHE & SELEZIONE LEADERSHIP (1.9.7)
// =========================================================================
const HISTORICAL_ANTI_SYSTEM_IDS = new Set(['cpi', 'fnv', 'itx', 'dsp', 'prc', 'pap']);

export function isExtremeParty(party) {
  if (!party || party.id === 'ind') return false;
  if (HISTORICAL_ANTI_SYSTEM_IDS.has(party.id)) return true;
  const sc = getPartyIdeoScore(party);
  return sc < 0.65 || sc >= 3.45;
}

export function isRegionalParty(party) {
  return Boolean(party && party.regionalBase && party.regionalBase.regId);
}

export function isClosedRegionalParty(party) {
  return Boolean(party && (party.id === 'svp' || party.regionalBase?.linguisticRoot === true));
}

export function qualifiesByRegionalConcentration(party) {
  if (!isRegionalParty(party)) return false;
  const regId = party.regionalBase.regId;
  const threshold = Number(party.regionalBase.seatThresholdPct) || 20.0;
  const regShare = Number(game.regionPolls?.[regId]?.[party.id]) || 0;
  return regShare >= threshold;
}

export function getPartyFamilyKey(party) {
  if (!party) return 'centro';
  if (party.id === 'm5s') return 'm5s';
  if (isRegionalParty(party) || ['svp', 'scn'].includes(party.id)) return 'autonomisti';
  const sc = getPartyIdeoScore(party);
  if (sc < 0.65) return 'estrema_sinistra';
  if (sc < 1.25) return 'sinistra';
  if (sc < 1.75) return 'centrosinistra';
  if (sc <= 2.35) return 'centro';
  if (sc <= 2.85) return 'centrodestra';
  if (sc < 3.45) return 'destra';
  return 'estrema_destra';
}

// =========================================================================
// CLASSIFICAZIONE MACRO-BLOCCHI & NOMI COALIZIONE DINAMICI (1.9.9.4)
// =========================================================================
export function classifyPartyMacroBloc(party) {
  if (!party || party.id === 'ind' || party.id === 'tech') return 'center';
  if (isRegionalParty(party)) return 'regional';
  const ideo = getPartyIdeoScore(party);
  const c2d = computeStancesCompass2D(party.stances);
  if (ideo < 1.45 && c2d.social >= 0.65) return 'antisystem_cross';
  if (ideo < 1.80) return 'left';
  if (ideo > 2.20) return 'right';
  return 'center';
}

export function isRelevantBlocParty(party) {
  if (!party) return false;
  return (Number(party.poll) || 0) >= 1.2 || (Number(party.seats) || 0) >= 2;
}

export function getPartyBlocWeight(party, totalAssignedSeats = null) {
  if (!party) return 0;
  const seatsTot = (totalAssignedSeats !== null && totalAssignedSeats !== undefined)
    ? totalAssignedSeats
    : (game.parties || []).reduce((s, p) => s + (Number(p?.seats) || 0), 0);
  const poll = Math.max(0, Number(party.poll) || 0);
  const seats = Math.max(0, Number(party.seats) || 0);
  if (seatsTot > 0) {
    return 0.55 * poll + 0.45 * (100 * (seats / seatsTot));
  }
  return poll;
}

export function evaluateBroadBlocCoalitionName(coalId, opts = {}) {
  const result = {
    broadName: null,
    targetBloc: null,
    isTransversal: false,
    coverage: 0,
    weightedIdeo: 2.0,
    band: 'centro',
    reason: 'specific'
  };
  if (!coalId || coalId === 'none' || !game.coalitions?.[coalId]) return result;
  const coal = game.coalitions[coalId];
  const allParties = (game.parties || []).filter(Boolean);
  const members = allParties.filter(p => p.coalId === coalId);
  if (members.length < 2) return result;

  const totalAssignedSeats = allParties.reduce((s, p) => s + (Number(p.seats) || 0), 0);
  const wMap = new Map();
  const blocMap = new Map();
  for (const p of allParties) {
    wMap.set(p.id, getPartyBlocWeight(p, totalAssignedSeats));
    blocMap.set(p.id, classifyPartyMacroBloc(p));
  }

  let totPoll = 0;
  let sumIdeo = 0;
  let totalMemberWeight = 0;
  let leftWIn = 0;
  let rightWIn = 0;
  let hasMajorLeft = false;
  let hasMajorRight = false;
  let hasOppLeft = false;
  let hasOppRight = false;

  for (const m of members) {
    const pw = Math.max(0.2, Number(m.poll) || 0.2);
    const mw = wMap.get(m.id) || 0;
    const mb = blocMap.get(m.id);
    totPoll += pw;
    sumIdeo += getPartyIdeoScore(m) * pw;
    totalMemberWeight += mw;
    if (mb === 'left') {
      if (isRelevantBlocParty(m)) leftWIn += mw;
      if ((Number(m.poll) || 0) >= 2.2 || (Number(m.seats) || 0) >= 6) hasOppLeft = true;
      if ((Number(m.poll) || 0) >= 2.5 || (Number(m.seats) || 0) >= 8) hasMajorLeft = true;
    } else if (mb === 'right') {
      if (isRelevantBlocParty(m)) rightWIn += mw;
      if ((Number(m.poll) || 0) >= 2.2 || (Number(m.seats) || 0) >= 6) hasOppRight = true;
      if ((Number(m.poll) || 0) >= 2.5 || (Number(m.seats) || 0) >= 8) hasMajorRight = true;
    }
  }

  result.weightedIdeo = totPoll > 0 ? (sumIdeo / totPoll) : 2.0;
  result.band = getCoalitionIdeoBand(result.weightedIdeo);

  // Larga intesa / coalizione trasversale: mai Centrodestra o Centrosinistra
  if (hasMajorLeft && hasMajorRight) {
    result.isTransversal = true;
    result.band = 'trasversale';
    result.reason = 'transversal';
    return result;
  }

  const targetBloc = leftWIn > rightWIn ? 'left' : (rightWIn > leftWIn ? 'right' : null);
  if (!targetBloc) return result;
  result.targetBloc = targetBloc;

  const oppHasRelevant = targetBloc === 'left' ? hasOppRight : hasOppLeft;
  const oppWeightShare = totalMemberWeight > 0
    ? ((targetBloc === 'left' ? rightWIn : leftWIn) / totalMemberWeight)
    : 0;
  if (oppHasRelevant || oppWeightShare >= 0.12) {
    result.isTransversal = oppHasRelevant;
    if (oppHasRelevant) result.band = 'trasversale';
    result.reason = 'opposite_bloc_present';
    return result;
  }

  const blocParties = allParties.filter(p => blocMap.get(p.id) === targetBloc && isRelevantBlocParty(p));
  if (blocParties.length === 0) return result;
  const totalBlocWeight = blocParties.reduce((s, p) => s + (wMap.get(p.id) || 0), 0);
  if (totalBlocWeight <= 0.01) return result;

  const wIn = targetBloc === 'left' ? leftWIn : rightWIn;
  const cov = wIn / totalBlocWeight;
  result.coverage = cov;

  const sortedBloc = [...blocParties].sort((a, b) => (wMap.get(b.id) || 0) - (wMap.get(a.id) || 0));
  const topBlocParty = sortedBloc[0];
  const topBlocWeight = topBlocParty ? (wMap.get(topBlocParty.id) || 0) : 0;
  const memberIdSet = new Set(members.map(m => m.id));
  const hasTopBlocParty = Boolean(topBlocParty && memberIdSet.has(topBlocParty.id));
  const maxInBlocWeight = members
    .filter(m => blocMap.get(m.id) === targetBloc)
    .reduce((mx, m) => Math.max(mx, wMap.get(m.id) || 0), 0);

  const desiredName = targetBloc === 'right' ? 'Centrodestra' : 'Centrosinistra';
  const currentlyBroad = (opts.assumeCurrentlyBroad !== undefined)
    ? Boolean(opts.assumeCurrentlyBroad)
    : (coal.name === desiredName);

  const outsideBloc = blocParties.filter(p => !memberIdSet.has(p.id));
  const maxOutsideW = outsideBloc.reduce((mx, p) => Math.max(mx, wMap.get(p.id) || 0), 0);
  const maxOutsidePoll = outsideBloc.reduce((mx, p) => Math.max(mx, Number(p.poll) || 0), 0);
  const maxOutsideSeats = outsideBloc.reduce((mx, p) => Math.max(mx, Number(p.seats) || 0), 0);

  // Verifica coalizioni rivali attive nello stesso blocco
  let maxRivalCov = 0;
  let maxRivalW = 0;
  for (const otherCid of Object.keys(game.coalitions || {})) {
    if (otherCid === 'none' || otherCid === coalId) continue;
    const otherMems = allParties.filter(p => p.coalId === otherCid);
    if (otherMems.length < 2) continue;
    const otherW = otherMems
      .filter(p => blocMap.get(p.id) === targetBloc && isRelevantBlocParty(p))
      .reduce((s, p) => s + (wMap.get(p.id) || 0), 0);
    if (otherW > maxRivalW) maxRivalW = otherW;
    const otherCov = otherW / totalBlocWeight;
    if (otherCov > maxRivalCov) maxRivalCov = otherCov;
  }

  if (currentlyBroad) {
    const keepTopOk = hasTopBlocParty || (topBlocWeight - maxInBlocWeight <= 1.5);
    const keepOutsideOk = maxOutsideW < 9.0 && maxOutsidePoll < 9.0 && maxOutsideSeats < 36;
    const keepRivalOk = maxRivalCov < 0.25 && maxRivalW < 8.0;
    if (cov >= 0.70 && keepTopOk && keepOutsideOk && keepRivalOk) {
      result.broadName = desiredName;
      result.reason = 'broad_maintained';
    } else {
      result.reason = !keepRivalOk ? 'split_rival' : (!keepOutsideOk ? 'major_party_outside' : 'low_coverage');
    }
  } else {
    const acqOutsideOk = maxOutsideW < 7.5 && maxOutsidePoll < 7.5 && maxOutsideSeats < 30;
    const acqRivalOk = maxRivalCov < 0.20 && maxRivalW < 6.5;
    if (cov >= 0.78 && hasTopBlocParty && acqOutsideOk && acqRivalOk) {
      result.broadName = desiredName;
      result.reason = 'broad_acquired';
    } else {
      result.reason = !acqRivalOk ? 'split_rival' : (!acqOutsideOk ? 'major_party_outside' : 'low_coverage');
    }
  }
  return result;
}

export function hasRealInstitutionalOrRegionalBase(party) {
  if (!party || party.id === 'ind' || party.id === 'tech') return false;
  if ((Number(party.seats) || 0) > 0) return true;
  if (game.governors && Object.values(game.governors).some(g => g && !g.isIndependent && g.partyId === party.id)) {
    return true;
  }
  if (isRegionalParty(party)) {
    const regShare = Number(game.regionPolls?.[party.regionalBase.regId]?.[party.id]) || 0;
    if (regShare >= 10.0) return true;
  }
  return false;
}

export function cleanupOrphanPartyReferences() {
  const validPartyIds = new Set((game.parties || []).map(p => p && p.id).filter(Boolean));
  const fallbackParty = (game.parties || [])[0] || null;

  const resolveOrphanPid = (pid, polNameOrId = null) => {
    if (!pid || pid === 'ind' || pid === 'tech' || validPartyIds.has(pid)) return pid;
    if (polNameOrId) {
      const polObj = POLITICIANS.find(x => x.id === polNameOrId || normPolName(x.name) === normPolName(polNameOrId));
      if (polObj) {
        const eff = getEffectivePoliticianPartyId(polObj);
        if (eff && (eff === 'ind' || eff === 'tech' || validPartyIds.has(eff))) return eff;
      }
    }
    return 'ind';
  };

  if (game.blocSympathy && typeof game.blocSympathy === 'object') {
    Object.keys(game.blocSympathy).forEach(pid => {
      if (!validPartyIds.has(pid)) delete game.blocSympathy[pid];
    });
  }
  if (game.regOrg && typeof game.regOrg === 'object') {
    Object.values(game.regOrg).forEach(regMap => {
      if (!regMap || typeof regMap !== 'object') return;
      Object.keys(regMap).forEach(pid => {
        if (!validPartyIds.has(pid)) delete regMap[pid];
      });
    });
  }
  if (game.regionPolls && typeof game.regionPolls === 'object') {
    Object.values(game.regionPolls).forEach(regMap => {
      if (!regMap || typeof regMap !== 'object') return;
      Object.keys(regMap).forEach(pid => {
        if (!validPartyIds.has(pid)) delete regMap[pid];
      });
    });
  }
  if (game.allySatisfaction && typeof game.allySatisfaction === 'object') {
    Object.keys(game.allySatisfaction).forEach(pid => {
      if (!validPartyIds.has(pid)) delete game.allySatisfaction[pid];
    });
  }
  if (game.coalitionCooldowns && typeof game.coalitionCooldowns === 'object') {
    Object.keys(game.coalitionCooldowns).forEach(pid => {
      if (!validPartyIds.has(pid)) delete game.coalitionCooldowns[pid];
    });
  }
  if (game.coalitionVetoCooldowns && typeof game.coalitionVetoCooldowns === 'object') {
    Object.keys(game.coalitionVetoCooldowns).forEach(pid => {
      if (!validPartyIds.has(pid)) delete game.coalitionVetoCooldowns[pid];
    });
  }
  if (game.betrayalMemory && typeof game.betrayalMemory === 'object') {
    Object.keys(game.betrayalMemory).forEach(pid => {
      if (!validPartyIds.has(pid)) {
        delete game.betrayalMemory[pid];
        return;
      }
      const row = game.betrayalMemory[pid];
      if (row && typeof row === 'object') {
        Object.keys(row).forEach(otherId => {
          if (!validPartyIds.has(otherId)) delete row[otherId];
        });
      }
    });
  }
  if (game.pairRelations && typeof game.pairRelations === 'object') {
    Object.keys(game.pairRelations).forEach(pid => {
      if (!validPartyIds.has(pid)) {
        delete game.pairRelations[pid];
        return;
      }
      const row = game.pairRelations[pid];
      if (row && typeof row === 'object') {
        Object.keys(row).forEach(otherId => {
          if (!validPartyIds.has(otherId)) delete row[otherId];
        });
      }
    });
  }
  (game.parties || []).forEach(pt => {
    if (Array.isArray(pt.vetoes)) {
      pt.vetoes = pt.vetoes.filter(v => validPartyIds.has(v));
    }
  });
  if (game.cabinet && typeof game.cabinet === 'object') {
    Object.values(game.cabinet).forEach(min => {
      if (!min) return;
      const newPid = resolveOrphanPid(min.partyId, min.id || min.name);
      if (newPid !== min.partyId) {
        min.partyId = newPid;
        const ptObj = (game.parties || []).find(x => x.id === newPid);
        min.partyShort = ptObj ? ptObj.short : getIndependentIdeologyMeta(min.id || min.name, { prevArea: min.indArea || null }).shortBadge;
        if (newPid === 'ind' || newPid === 'tech') {
          min.indArea = getIndependentIdeologyMeta(min.id || min.name, { prevArea: min.indArea || null }).areaKey;
        }
      }
    });
  }
  ['chamberSpeaker', 'senateSpeaker'].forEach(key => {
    const sp = game[key];
    if (!sp) return;
    const newPid = resolveOrphanPid(sp.partyId, sp.polId || sp.name);
    if (newPid !== sp.partyId) {
      sp.partyId = newPid;
      const ptObj = (game.parties || []).find(x => x.id === newPid);
      sp.partyShort = ptObj ? ptObj.short : getIndependentIdeologyMeta(sp.polId || sp.name).shortBadge;
    }
  });
  if (game.governors && typeof game.governors === 'object') {
    Object.values(game.governors).forEach(gObj => {
      if (!gObj) return;
      if (gObj.partyId && gObj.partyId !== 'ind' && !validPartyIds.has(gObj.partyId)) {
        gObj.partyId = resolveOrphanPid(gObj.partyId, gObj.polId || gObj.name);
        if (gObj.partyId === 'ind') gObj.coalId = 'none';
      }
      if (gObj.customCandidate && gObj.customCandidate.partyId && gObj.customCandidate.partyId !== 'ind' && !validPartyIds.has(gObj.customCandidate.partyId)) {
        gObj.customCandidate.partyId = resolveOrphanPid(gObj.customCandidate.partyId, gObj.customCandidate.polId || gObj.customCandidate.name);
      }
    });
  }
  if (game.coalitions && typeof game.coalitions === 'object') {
    Object.values(game.coalitions).forEach(c => {
      if (!c || c.id === 'none') return;
      if (c.leaderPartyId && !validPartyIds.has(c.leaderPartyId)) {
        const lead = getCoalLeaderParty(c.id);
        c.leaderPartyId = lead ? lead.id : null;
      }
    });
  }
  if (game.selectedDossierPartyId && !validPartyIds.has(game.selectedDossierPartyId) && fallbackParty) {
    game.selectedDossierPartyId = fallbackParty.id;
  }
}

export function computeLeadershipSuitabilityScore(pol, party = null, role = 'secretary') {
  if (!pol) return -999;
  const age = getPoliticianAge(pol);
  const skillBase = getPoliticianReputation(pol) * 0.55 + (Number(pol.comp) || 74) * 0.45;
  const enteredTurn = Number.isFinite(Number(pol.enteredPoliticsTurn)) ? Number(pol.enteredPoliticsTurn) : -1825;
  const tenureYears = Math.max(0, Math.min(24, (game.turn - enteredTurn) / 365));
  const seniorityBonus = +(Math.min(10, tenureYears * 0.65)).toFixed(2);
  const careerRe = /Ministro|Presidente del Consiglio|Presidente della Regione|Governatore|Presidente del Senato|Presidente della Camera|Capocorrente|Segretario/i;
  const hasCareer = Array.isArray(pol.history) && pol.history.some(h => careerRe.test(String(typeof h === 'string' ? h : (h?.title || ''))));
  const careerBonus = hasCareer ? 7 : 0;
  let ageMaturityMod = 0;
  if (age >= 44 && age <= 56) ageMaturityMod = 12;
  else if ((age >= 38 && age <= 43) || (age >= 57 && age <= 62)) ageMaturityMod = 7;
  else if ((age >= 35 && age <= 37) || (age >= 63 && age <= 67)) ageMaturityMod = 2;
  else if (age >= 30 && age <= 34) ageMaturityMod = -1;
  else if (age >= 68 && age <= 72) ageMaturityMod = -8;
  else ageMaturityMod = -20;
  const wingBonus = (role === 'secretary' && party?.wingLeader && normPolName(pol.name) === normPolName(party.wingLeader) && age >= 35) ? 5 : 0;
  return +(skillBase + seniorityBonus + careerBonus + ageMaturityMod + wingBonus).toFixed(2);
}

export function selectBestPartyLeaderCandidate(partyId, opts = {}) {
  const { excludeNames = [], role = 'secretary', fallbackGenerator = null } = opts || {};
  const excludedNorms = new Set((excludeNames || []).map(normPolName).filter(Boolean));
  if (game.president?.name) excludedNorms.add(normPolName(game.president.name));
  const party = (game.parties || []).find(pt => pt.id === partyId) || null;
  const minStdAge = role === 'wing' ? 32 : 35;

  const isEligible = (pol) => {
    if (!pol || getEffectivePoliticianPartyId(pol) !== partyId) return false;
    if (!isPoliticianActive(pol, { excludePlayer: true })) return false;
    if (excludedNorms.has(normPolName(pol.name))) return false;
    const age = getPoliticianAge(pol);
    if (age < 30 || age > 76) return false;
    if (age < minStdAge) {
      return Boolean(pol.isProdigy === true || (getPoliticianReputation(pol) >= 72 && (Number(pol.comp) || 0) >= 88));
    }
    return true;
  };

  const eligible = POLITICIANS.filter(isEligible)
    .sort((a, b) => computeLeadershipSuitabilityScore(b, party, role) - computeLeadershipSuitabilityScore(a, party, role));

  if (eligible.length > 0) {
    const winner = eligible[0];
    if (role === 'secretary' && getPoliticianAge(winner) < 35) {
      winner.electedAsProdigySecretary = true;
    }
    return winner;
  }

  // Fallback: genera un dirigente senior maturo (42..58 anni) se il partito non ha candidati eleggibili 35..76
  if (typeof fallbackGenerator === 'function') {
    const gen = fallbackGenerator(partyId, { pushToRoster: true, minAge: 42, maxAge: 58 });
    if (gen) return gen;
  }
  // Ultimo paracadute se non viene passato fallbackGenerator (es. da state.js): scegli il più maturo >= 30 attivo del partito
  const matureAny = POLITICIANS.filter(pol =>
    pol && getEffectivePoliticianPartyId(pol) === partyId &&
    isPoliticianActive(pol, { excludePlayer: true }) &&
    !excludedNorms.has(normPolName(pol.name)) &&
    getPoliticianAge(pol) >= 30
  ).sort((a, b) => computeLeadershipSuitabilityScore(b, party, role) - computeLeadershipSuitabilityScore(a, party, role));
  return matureAny[0] || null;
}

export function computePartyDrift(p) {
      if (!p || p.id === 'ind' || !p.baseStances) return 0;
      let diff = 0;
      for (let i = 0; i < DOSSIERS.length; i++) {
        const k = DOSSIERS[i].key;
        diff += Math.abs((p.stances[k] ?? 2) - (p.baseStances[k] ?? 2));
      }
      return +(diff / DOSSIERS.length).toFixed(2);
    }

export function setBetrayal(idA, idB, days = 1825, reason = "Scissione / Tradimento politico") {
      if (!game.betrayalMemory[idA]) game.betrayalMemory[idA] = {};
      if (!game.betrayalMemory[idB]) game.betrayalMemory[idB] = {};
      game.betrayalMemory[idA][idB] = { days, reason };
      game.betrayalMemory[idB][idA] = { days, reason };
      adjPairRel(idA, idB, -60);
    }
export function getBetrayal(idA, idB) {
      const b = game.betrayalMemory[idA]?.[idB];
      return (b && b.days > 0) ? b : null;
    }

    /* PUNTO 1: RICALCOLO DINAMICO DEI VETI IN BASE AL PROGRAMMA EFFETTIVO! */
export function recalcDynamicVetoes() {
      const parties = game.parties;
      const n = parties.length;
      const ideoScores = new Array(n);
      for (let i = 0; i < n; i++) {
        if (!parties[i].vetoes) parties[i].vetoes = [];
        ideoScores[i] = getPartyIdeoScore(parties[i]);
      }
      const dLen = DOSSIERS.length;
      for (let i = 0; i < n; i++) {
        const a = parties[i];
        const aSt = a.stances;
        for (let j = i + 1; j < n; j++) {
          const b = parties[j];
          const bSt = b.stances;
          let diff = 0;
          for (let k = 0; k < dLen; k++) {
            const key = DOSSIERS[k].key;
            diff += Math.abs((aSt[key] ?? 2) - (bSt[key] ?? 2));
          }
          const progScore = Math.max(0, Math.round(100 - (diff / 56) * 100));
          const ideoDist = Math.abs(ideoScores[i] - ideoScores[j]);
          const hasBetrayal = !!getBetrayal(a.id, b.id);

          // Se due partiti ora hanno un programma molto simile (progScore >= 70% o ideoDist <= 0.75) e non c'è tradimento personale attivo, il vecchio veto ideologico CADE!
          if (!hasBetrayal && (progScore >= 70 || ideoDist <= 0.75)) {
            const idxAB = a.vetoes.indexOf(b.id);
            if (idxAB !== -1) a.vetoes.splice(idxAB, 1);
            const idxBA = b.vetoes.indexOf(a.id);
            if (idxBA !== -1) b.vetoes.splice(idxBA, 1);
            if (getPairRel(a.id, b.id) < 55) {
              if (!game.pairRelations[a.id]) game.pairRelations[a.id] = {};
              if (!game.pairRelations[b.id]) game.pairRelations[b.id] = {};
              game.pairRelations[a.id][b.id] = 58;
              game.pairRelations[b.id][a.id] = 58;
            }
          }
          // Viceversa, se si sono allontanati oltre 1.9 punti ideologici (o progScore < 28%), scatta il veto ideologico!
          else if (ideoDist >= 1.95 || progScore < 28) {
            if (!a.vetoes.includes(b.id)) a.vetoes.push(b.id);
            if (!b.vetoes.includes(a.id)) b.vetoes.push(a.id);
          }
        }
      }
    }

// =========================================================================
// SALVATAGGIO E CARICAMENTO PARTITA (PERSISTENZA)
// =========================================================================
export function saveGame() {
  try {
    syncDerivedAgesInState();
    const basePoliticianLifecycle = {};
    for (let i = 0; i < POLITICIANS.length; i++) {
      const p = POLITICIANS[i];
      if (!p || !p.id || !BASE_POLITICIAN_IDS.has(p.id)) continue;
      const compassChanged = Boolean(
        p.compassLog?.length ||
        p.indArea ||
        (p.baseCompass && p.compass && (p.compass.economic !== p.baseCompass.economic || p.compass.social !== p.baseCompass.social)) ||
        (p.anchorCompass && p.baseCompass && (p.anchorCompass.economic !== p.baseCompass.economic || p.anchorCompass.social !== p.baseCompass.social))
      );
      const repChanged = Number.isFinite(Number(p.reputation));
      if (p.isRetiredPol || p.isDeceased || p.isStatesperson || p.retiredYear || p.deceasedYear || (p.ageAtDeath != null && Number.isFinite(Number(p.ageAtDeath)) && Number(p.ageAtDeath) > 0) || compassChanged || repChanged) {
        basePoliticianLifecycle[p.id] = {
          isRetiredPol: !!p.isRetiredPol,
          isDeceased: !!p.isDeceased,
          retiredYear: p.retiredYear || null,
          deceasedYear: p.deceasedYear || null,
          deceasedMonth: p.deceasedMonth || null,
          deceasedDay: p.deceasedDay || null,
          ageAtDeath: (p.ageAtDeath != null && Number.isFinite(Number(p.ageAtDeath)) && Number(p.ageAtDeath) > 0) ? Number(p.ageAtDeath) : null,
          isStatesperson: !!p.isStatesperson,
          role: p.role || null,
          birthYear: p.birthYear,
          birthMonth: p.birthMonth,
          birthDay: p.birthDay,
          reputation: Number.isFinite(Number(p.reputation)) ? Math.max(0, Math.min(100, Math.round(Number(p.reputation)))) : null,
          compass: p.compass ? { economic: p.compass.economic, social: p.compass.social, ideoScore: p.compass.ideoScore } : null,
          baseCompass: p.baseCompass ? { economic: p.baseCompass.economic, social: p.baseCompass.social, ideoScore: p.baseCompass.ideoScore } : null,
          anchorCompass: p.anchorCompass ? { economic: p.anchorCompass.economic, social: p.anchorCompass.social } : null,
          indArea: p.indArea || null,
          compassLog: Array.isArray(p.compassLog) ? p.compassLog.slice(0, 8) : []
        };
      }
    }
    const serialized = {
      game: {
        ...game,
        date: game.date instanceof Date ? game.date.toISOString() : game.date,
        nextElectionDate: game.nextElectionDate instanceof Date ? game.nextElectionDate.toISOString() : game.nextElectionDate,
        president: game.president ? {
          ...game.president,
          endDate: game.president.endDate instanceof Date ? game.president.endDate.toISOString() : game.president.endDate
        } : null,
        seenEvents: Array.from(game.seenEvents || []),
        votedBills: Array.from(game.votedBills || []),
        flagshipIssues: Array.from(game.flagshipIssues || []),
        resolvedEventKeys: Array.from(game.resolvedEventKeys || []),
        pendingDecision: game.pendingDecision ? { ...game.pendingDecision } : null
      },
      generatedPoliticians: POLITICIANS.filter(p => !BASE_POLITICIAN_IDS.has(p.id)),
      basePoliticianLifecycle,
      charMode,
      selectedStartPartyId
    };
    localStorage.setItem('montecitorio_save_v6', JSON.stringify(serialized));
    return true;
  } catch (err) {
    console.error("Errore nel salvataggio partita:", err);
    return false;
  }
}

export function loadGame() {
  try {
    if (typeof globalThis !== 'undefined' && typeof globalThis._stopPseudoLiveSchedulerForLifecycle === 'function') {
      globalThis._stopPseudoLiveSchedulerForLifecycle();
    }
    const raw = localStorage.getItem('montecitorio_save_v6');
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.game) return false;

    if (parsed.game.date) parsed.game.date = new Date(parsed.game.date);
    if (parsed.game.nextElectionDate) parsed.game.nextElectionDate = new Date(parsed.game.nextElectionDate);
    if (parsed.game.president && parsed.game.president.endDate) {
      parsed.game.president.endDate = new Date(parsed.game.president.endDate);
    }
    parsed.game.seenEvents = new Set(parsed.game.seenEvents || []);
    parsed.game.votedBills = new Set(parsed.game.votedBills || []);
    parsed.game.flagshipIssues = new Set(parsed.game.flagshipIssues || ['tax','work','welfare']);
    parsed.game.resolvedEventKeys = new Set(parsed.game.resolvedEventKeys || []);

    Object.assign(game, parsed.game);
    if (parsed.charMode) charMode = parsed.charMode;
    if (parsed.selectedStartPartyId) selectedStartPartyId = parsed.selectedStartPartyId;

    // Default sicuri per salvataggi pre-1.9.9.1 e sblocco soft-lock consultazioni 1.11.2 (Direttiva A.4)
    if (!game.pendingDecision || typeof game.pendingDecision !== 'object' || !game.pendingDecision.reopenType) {
      game.pendingDecision = null;
    } else if (
      (game.pendingDecision.reopenType === 'consultations' || game.pendingDecision.reopenType === 'manual_gov_formation') &&
      (Number(game.govStability) || 0) >= 70 &&
      game.lastConsultationsSummary &&
      Number(game.lastConsultationsSummary.turn) === Number(game.pendingDecision.turn)
    ) {
      game.pendingDecision = null;
    }
    if (game.lastResolvedConsultationCycleId === undefined) {
      game.lastResolvedConsultationCycleId = null;
    }
    if (!(game.resolvedEventKeys instanceof Set)) {
      game.resolvedEventKeys = new Set(Array.isArray(game.resolvedEventKeys) ? game.resolvedEventKeys : []);
    }
    if (!game.regionalTermsHistory || typeof game.regionalTermsHistory !== 'object') {
      game.regionalTermsHistory = {};
    }

    // Default sicuri per salvataggi pre-1.9.4
    if (!game.referendumHistory || typeof game.referendumHistory !== 'object') game.referendumHistory = {};
    if (!Number.isFinite(Number(game.lastReferendumEndTurn))) game.lastReferendumEndTurn = -365;
    if (Array.isArray(game.parties)) {
      game.parties.forEach(pt => {
        if (!Number.isFinite(Number(pt.consecutiveGovDays))) {
          pt.consecutiveGovDays = pt.inGov ? 180 : 0;
        }
      });
    }

    // Ripristina/resetta flag di ciclo di vita sui politici base prima di applicare il salvataggio
    POLITICIANS.forEach(p => {
      if (BASE_POLITICIAN_IDS.has(p.id)) {
        p.isRetiredPol = false;
        p.isDeceased = false;
        p.retiredYear = null;
        p.deceasedYear = null;
        p.deceasedMonth = null;
        p.deceasedDay = null;
        p.ageAtDeath = null;
        p.anchorCompass = p.compass ? { economic: p.compass.economic, social: p.compass.social } : null;
        p.indArea = null;
      }
    });

    if (parsed.basePoliticianLifecycle && typeof parsed.basePoliticianLifecycle === 'object') {
      for (const [polId, lc] of Object.entries(parsed.basePoliticianLifecycle)) {
        const pol = POLITICIANS.find(x => x.id === polId);
        if (pol && lc) {
          pol.isRetiredPol = !!lc.isRetiredPol;
          pol.isDeceased = !!lc.isDeceased;
          if (lc.retiredYear) pol.retiredYear = lc.retiredYear;
          if (lc.deceasedYear) pol.deceasedYear = lc.deceasedYear;
          if (lc.deceasedMonth) pol.deceasedMonth = lc.deceasedMonth;
          if (lc.deceasedDay) pol.deceasedDay = lc.deceasedDay;
          if (lc.ageAtDeath != null && Number.isFinite(Number(lc.ageAtDeath)) && Number(lc.ageAtDeath) > 0) pol.ageAtDeath = Number(lc.ageAtDeath);
          if (lc.isStatesperson) pol.isStatesperson = true;
          if (lc.role) pol.role = lc.role;
          if (Number.isFinite(Number(lc.birthYear))) {
            pol.birthYear = lc.birthYear;
            pol.birthMonth = lc.birthMonth || pol.birthMonth || 1;
            pol.birthDay = lc.birthDay || pol.birthDay || 1;
          }
          if (lc.baseCompass && Number.isFinite(Number(lc.baseCompass.economic))) {
            pol.baseCompass = { economic: Number(lc.baseCompass.economic), social: Number(lc.baseCompass.social) || 0, ideoScore: Number(lc.baseCompass.ideoScore) ?? 2.0 };
          }
          if (lc.compass && Number.isFinite(Number(lc.compass.economic))) {
            pol.compass = { economic: Number(lc.compass.economic), social: Number(lc.compass.social) || 0, ideoScore: Number(lc.compass.ideoScore) ?? 2.0 };
            pol.ideo = [pol.compass.economic, pol.compass.social, pol.compass.ideoScore];
          }
          if (lc.anchorCompass && Number.isFinite(Number(lc.anchorCompass.economic))) {
            pol.anchorCompass = { economic: Number(lc.anchorCompass.economic), social: Number(lc.anchorCompass.social) || 0 };
          } else if (pol.compass) {
            pol.anchorCompass = { economic: pol.compass.economic, social: pol.compass.social };
          }
          if (lc.indArea) pol.indArea = lc.indArea;
          if (lc.reputation != null && Number.isFinite(Number(lc.reputation))) {
            pol.reputation = Math.max(0, Math.min(100, Math.round(Number(lc.reputation))));
          }
          if (Array.isArray(lc.compassLog)) {
            pol.compassLog = lc.compassLog.slice(0, 8);
          }
        }
      }
    }

    if (Array.isArray(parsed.generatedPoliticians)) {
      const savedYearGp = (game.date instanceof Date && !isNaN(game.date.getTime())) ? game.date.getFullYear() : 2026;
      const hashStrGp = (s) => {
        let h = 2166136261 >>> 0;
        const str = String(s || 'pol');
        for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
        return h >>> 0;
      };
      for (const gp of parsed.generatedPoliticians) {
        if (gp?.id && !POLITICIANS.some(x => x.id === gp.id)) {
          if (!gp.isPlayer) {
            const rawBy = gp.birthYear;
            const validBy = rawBy !== null && rawBy !== undefined && rawBy !== '' && Number.isFinite(Number(rawBy));
            if (!validBy || (savedYearGp - Number(rawBy)) < 28) {
              const h = hashStrGp(gp.id || gp.name);
              const repAge = gp.partyId === 'tech' ? (50 + (h % 16)) : (38 + (h % 20));
              gp.birthYear = savedYearGp - repAge;
              gp.birthMonth = (h % 10) + 1;
              gp.birthDay = ((h >>> 4) % 28) + 1;
              gp.age = computeAgeAtDate(gp.birthYear, gp.birthMonth, gp.birthDay, game.date);
            }
          }
          ensureBirthDateOnEntity(gp, gp.age || 45, game.date);
          POLITICIANS.push(gp);
        }
      }
      invalidatePoliticianCache();
    }

    // Migrazione birthYear per il leader del giocatore nei salvataggi pre-1.9.4
    if (game.leader && !Number.isFinite(Number(game.leader.birthYear))) {
      const savedYear = (game.date instanceof Date && !isNaN(game.date.getTime())) ? game.date.getFullYear() : 2026;
      game.leader.birthYear = savedYear - (Number(game.leader.age) || 45);
      game.leader.birthMonth = 1;
      game.leader.birthDay = 1;
    }

    // Migrazione 1.14 (Gruppo 6): applica il tetto € 500.000 ai salvataggi esistenti
    enforceFundsCap({ silent: true });

    // Ripristina la carriera dinamica, il ruolo e il partito dei politici salvati (PUNTI 1 & 16)
    if (game.politicianHistoryMap) {
      for (const [polId, hist] of Object.entries(game.politicianHistoryMap)) {
        const pol = POLITICIANS.find(x => x.id === polId);
        if (pol && Array.isArray(hist)) pol.history = [...hist];
      }
    }
    if (game.politicianRoleMap) {
      for (const [polId, role] of Object.entries(game.politicianRoleMap)) {
        const pol = POLITICIANS.find(x => x.id === polId);
        if (pol && role) pol.role = role;
      }
    }
    if (game.politicianPartyMap) {
      for (const [polId, partyId] of Object.entries(game.politicianPartyMap)) {
        const pol = POLITICIANS.find(x => x.id === polId);
        if (pol && partyId) pol.partyId = partyId;
      }
    }
    if (!game.governors || Object.keys(game.governors).length === 0) {
      game.governors = JSON.parse(JSON.stringify(INITIAL_GOVERNORS));
    }
    if (!game.regionalElectionCooldowns) game.regionalElectionCooldowns = {};

    // Migrazione 1.14 (Gruppo 7): cronologia ricerche legata alla partita corrente, ripulita da ID assenti
    if (!Array.isArray(game.searchHistory)) {
      game.searchHistory = [];
    } else {
      game.searchHistory = game.searchHistory.filter(item => {
        if (!item || !item.kind || !item.id) return false;
        if (item.kind === 'party') return Array.isArray(game.parties) && game.parties.some(pt => pt && pt.id === item.id);
        if (item.kind === 'pol') return item.id === 'player_leader_pol' || POLITICIANS.some(pol => pol && pol.id === item.id);
        return false;
      }).slice(0, 5);
    }

    // Ricollega i ministri clonati in game.cabinet alle istanze vive di POLITICIANS
    if (game.cabinet) {
      Object.keys(game.cabinet).forEach(mId => {
        const min = game.cabinet[mId];
        if (!min) return;
        const live = (min.id && POLITICIANS.find(x => x.id === min.id))
          || (min.name && POLITICIANS.find(x => normPolName(x.name) === normPolName(min.name)));
        if (live) game.cabinet[mId] = live;
      });
    }

    // Migrazione anagrafica per vecchi salvataggi privi di basePoliticianLifecycle: ritira ultranovantenni inattivi
    if (!parsed.basePoliticianLifecycle) {
      const activeLeaders = new Set((game.parties || []).flatMap(pt => [normPolName(pt.leader), normPolName(pt.wingLeader)]).filter(Boolean));
      POLITICIANS.forEach(pol => {
        if (!pol || pol.isPlayer || pol.isRetiredPol || pol.isDeceased) return;
        const ageNow = getPoliticianAge(pol, game.date);
        if (ageNow >= 93 && !getPersonCurrentOffice(pol.name) && !activeLeaders.has(normPolName(pol.name))) {
          pol.isRetiredPol = true;
          pol.retiredYear = (game.date instanceof Date ? game.date.getFullYear() : 2026);
        }
      });
    }

    // Migrazione 1.9.5 (Passo 1): Deduplica POLITICIANS per id e rimuovi duplicati generati con stesso nome/birthYear di base o giocatore
    const seenPolIds = new Set();
    const baseByNorm = new Map();
    POLITICIANS.forEach(x => {
      if (x && BASE_POLITICIAN_IDS.has(x.id)) baseByNorm.set(normPolName(x.name), x);
    });
    const leaderNormForDedup = normPolName(game.leader?.name);
    for (let i = POLITICIANS.length - 1; i >= 0; i--) {
      const x = POLITICIANS[i];
      if (!x || !x.id || seenPolIds.has(x.id)) {
        POLITICIANS.splice(i, 1);
        continue;
      }
      seenPolIds.add(x.id);
      if (!BASE_POLITICIAN_IDS.has(x.id) && x.id !== 'player_leader_pol') {
        const xn = normPolName(x.name);
        const baseMatch = baseByNorm.get(xn);
        const dupOfBase = Boolean(baseMatch && Math.abs((Number(x.birthYear) || 0) - (Number(baseMatch.birthYear) || 0)) <= 2);
        const dupOfLeader = Boolean(leaderNormForDedup && xn === leaderNormForDedup);
        if (dupOfBase || dupOfLeader) {
          POLITICIANS.splice(i, 1);
        }
      }
    }

    // Migrazione 1.9.5 (Passo 2): Ripristino identità giocatore (isPlayer, partyId, rimozione cloni)
    ensurePlayerInPoliticians();

    // Migrazione 1.9.5 (Passo 3): Metadati coalizioni e scioglimento coalizioni fantasma (<= 1 membro)
    if (!game.coalitionCooldowns || typeof game.coalitionCooldowns !== 'object') game.coalitionCooldowns = {};
    if (!Number.isFinite(Number(game.lastAiCoalitionFoundTurn))) game.lastAiCoalitionFoundTurn = -365;
    if (!game.coalitions || typeof game.coalitions !== 'object') game.coalitions = { none: { id: 'none', name: 'Non Coalizzati' } };
    if (!game.coalitions.none) game.coalitions.none = { id: 'none', name: 'Non Coalizzati' };
    (game.parties || []).forEach(pt => {
      if (pt && pt.coalId && pt.coalId !== 'none' && !game.coalitions[pt.coalId]) {
        game.coalitions[pt.coalId] = { id: pt.coalId, name: pt.coalId };
      }
    });
    Object.keys(game.coalitions).forEach(cid => {
      if (cid === 'none') return;
      const members = (game.parties || []).filter(pt => pt && pt.coalId === cid).sort((a, b) => (b.poll || 0) - (a.poll || 0));
      if (members.length <= 1) {
        if (members.length === 1) members[0].coalId = 'none';
        if (game.currentGovCoalId === cid) game.currentGovCoalId = 'none';
        delete game.coalitions[cid];
        return;
      }
      const cObj = game.coalitions[cid];
      if (!cObj.leaderPartyId) cObj.leaderPartyId = members[0].id;
      if (!Number.isFinite(Number(cObj.consecutiveDefeats))) cObj.consecutiveDefeats = 0;
      if (!Number.isFinite(Number(cObj.formedTurn))) cObj.formedTurn = 0;
      if (!Number.isFinite(Number(cObj.lastRenamedTurn))) cObj.lastRenamedTurn = -365;
      if (typeof cObj.isCustomNamed !== 'boolean') cObj.isCustomNamed = false;
    });

    // Migrazione 1.9.5 (Passo 4): Normalizzazione termsServed governatori e pulizia customCandidate scaduti/deceduti
    if (game.governors) {
      for (const [regId, gov] of Object.entries(game.governors)) {
        if (!gov) continue;
        if (!Number.isFinite(Number(gov.termsServed)) || gov.termsServed < 1) {
          gov.termsServed = INITIAL_GOVERNORS[regId]?.termsServed || 1;
        } else if (gov.termsServed > 2) {
          gov.termsServed = 2;
        }
        if (gov.customCandidate) {
          const ccPol = POLITICIANS.find(x => x.id === gov.customCandidate.polId || normPolName(x.name) === normPolName(gov.customCandidate.name));
          const sameAsLim = (gov.termsServed >= 2) && (normPolName(gov.customCandidate.name) === normPolName(gov.name) || (gov.polId && gov.customCandidate.polId === gov.polId));
          if ((ccPol && !isPoliticianActive(ccPol)) || sameAsLim) {
            delete gov.customCandidate;
          }
        }
      }
    }

    // Migrazione 1.9.5 (Passo 5): Bonifica leadership orfane, segretari deceduti e cariche di defunti
    reconcilePlayerPartyLeadership();
    (game.parties || []).forEach(pt => {
      if (!pt || pt.id === 'ind' || isPlayerPolitician(pt.leader)) return;
      const leadPol = POLITICIANS.find(x => normPolName(x.name) === normPolName(pt.leader));
      if (leadPol && !isPoliticianActive(leadPol)) {
        const succ = selectBestPartyLeaderCandidate(pt.id, { excludeNames: [pt.leader], role: 'secretary' });
        if (succ) {
          pt.leader = succ.name;
          pt.leaderAge = getPoliticianAge(succ);
          syncPartyNameWithLeader(pt, succ.name);
        }
      }
    });

    // Migrazione 1.9.6: Memoria istituzionale anti-loop, flag mandato Bis e riepilogo consultazioni
    if (!Array.isArray(game.institutionalMemory)) {
      game.institutionalMemory = [];
    } else {
      game.institutionalMemory = game.institutionalMemory
        .filter(item => item && typeof item === 'object' && item.kind)
        .map(item => ({
          id: item.id || `im_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          polId: item.polId || null,
          nameNorm: normPolName(item.name || item.nameNorm || ''),
          name: cleanPolDisplayName(item.name || ''),
          partyId: item.partyId || null,
          kind: String(item.kind) === 'mandate_refused' ? 'mandate_refusal' : String(item.kind),
          turn: Number(item.turn) || 0,
          dateStr: String(item.dateStr || ''),
          reason: String(item.reason || ''),
          cooldownUntilTurn: Number(item.cooldownUntilTurn) || 0
        }))
        .slice(-120);
    }
    if (typeof game.bisMandateUsedInLegislature !== 'boolean') {
      game.bisMandateUsedInLegislature = false;
    }
    if (game.lastConsultationsSummary === undefined) {
      game.lastConsultationsSummary = null;
    }

    // Migrazione 1.9.7: Bonifica birthYear generati a 18 anni nei salvataggi 1.9.4-1.9.6 + metadati ecologia partiti
    const savedYear197 = (game.date instanceof Date && !isNaN(game.date.getTime())) ? game.date.getFullYear() : 2026;
    const hashStr197 = (s) => {
      let h = 2166136261 >>> 0;
      const str = String(s || 'pol');
      for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
      return h >>> 0;
    };
    for (let i = 0; i < POLITICIANS.length; i++) {
      const pol = POLITICIANS[i];
      if (!pol) continue;
      if (!BASE_POLITICIAN_IDS.has(pol.id) && !pol.isPlayer) {
        const rawBy = pol.birthYear;
        const validBy = rawBy !== null && rawBy !== undefined && rawBy !== '' && Number.isFinite(Number(rawBy));
        if (!validBy || (savedYear197 - Number(rawBy)) < 28) {
          const h = hashStr197(pol.id || pol.name);
          const repairedAge = getEffectivePoliticianPartyId(pol) === 'tech' ? (50 + (h % 16)) : (38 + (h % 20));
          pol.birthYear = savedYear197 - repairedAge;
          pol.birthMonth = (h % 10) + 1;
          pol.birthDay = ((h >>> 4) % 28) + 1;
          pol.age = computeAgeAtDate(pol.birthYear, pol.birthMonth, pol.birthDay, game.date);
        }
      }
      if (!Number.isFinite(Number(pol.enteredPoliticsTurn))) {
        pol.enteredPoliticsTurn = BASE_POLITICIAN_IDS.has(pol.id)
          ? -Math.max(365, Math.max(1, (getPoliticianAge(pol, game.date) - 30)) * 365)
          : Math.max(0, (game.turn || 1) - 730);
      }
    }
    (game.parties || []).forEach(pt => {
      if (!pt) return;
      if (!Number.isFinite(Number(pt.subThresholdWeeks))) pt.subThresholdWeeks = 0;
      if (!Number.isFinite(Number(pt.consecutiveZeroSeatElections))) pt.consecutiveZeroSeatElections = 0;
      if (!Number.isFinite(Number(pt.prevMonthPoll))) pt.prevMonthPoll = Number(pt.poll) || 1.0;
    });
    if (!game.spawnStats || typeof game.spawnStats !== 'object') {
      game.spawnStats = { total: 0, moderate: 0, extremeLeft: 0, extremeRight: 0, byFamily: {} };
    }
    // Migrazione 1.9.7.1: Indice governo, divieto ex Premier ministro e polId leader
    if (!Number.isFinite(Number(game.governmentIndex)) || Number(game.governmentIndex) < 1) {
      game.governmentIndex = 1;
    }
    if (game.lastOutgoingPM === undefined) {
      game.lastOutgoingPM = null;
    }
    if (game.leader && game.leader.polId === undefined) {
      game.leader.polId = null;
    }

    // Migrazione 1.9.9 (Gruppo B): inizializza baseCompass, compass e compassLog su tutti i politici e sul leader
    POLITICIANS.forEach(pol => ensurePoliticianCompassState(pol));
    if (game.leader) {
      const plPol199 = ensurePlayerInPoliticians();
      if (plPol199) {
        ensurePoliticianCompassState(plPol199);
        if (!game.leader.compass) game.leader.compass = { ...plPol199.compass };
        if (!game.leader.baseCompass) game.leader.baseCompass = { ...(plPol199.baseCompass || game.leader.compass) };
        if (!Array.isArray(game.leader.compassLog)) game.leader.compassLog = Array.isArray(plPol199.compassLog) ? [...plPol199.compassLog] : [];
        game.leader.personalIdeo = game.leader.compass.ideoScore;
      }
    }

    // Migrazione 1.9.9 (Gruppo D): base storica e nome ufficiale del governo corrente senza doppia numerazione
    if (!parsed.game.currentGovName || !parsed.game.premierCabinetCounts) {
      game.currentGovName = null;
      game.premierCabinetCounts = null;
      game.governmentHistory = [];
    }
    if (!game.premierCabinetCounts || typeof game.premierCabinetCounts !== 'object' || !game.currentGovName) {
      const counts = { ...HISTORICAL_PREMIER_PREGAME_COUNTS };
      const pastSet = new Set();
      (game.institutionalMemory || []).forEach(im => {
        if (im && ['gov_collapse_pm', 'pm_resignation', 'tech_pm_term_ended'].includes(im.kind) && im.name) {
          const pk = resolvePremierPersonKey(im.polId || im.name);
          const kSig = `${pk}|${im.turn || 0}`;
          if (!pastSet.has(kSig)) {
            pastSet.add(kSig);
            counts[pk] = (counts[pk] || 0) + 1;
          }
        }
      });
      if ((counts['meloni_p'] || 0) < 1) counts['meloni_p'] = 1;
      const curClean = cleanPolDisplayName(game.currentPM || 'Giorgia Meloni');
      const curKey = resolvePremierPersonKey(curClean);
      if (curKey === 'meloni_p' && Number(game.governmentIndex || 1) === 1) {
        counts['meloni_p'] = 1;
      } else {
        const baseMin = (HISTORICAL_PREMIER_PREGAME_COUNTS[curKey] || 0) + 1;
        if ((counts[curKey] || 0) < baseMin) counts[curKey] = baseMin;
      }
      game.premierCabinetCounts = counts;
      const curNum = counts[curKey] || 1;
      const curLabel = resolveDisambiguatedPremierLabel(curKey, curClean);
      game.currentGovName = formatCabinetOfficialName(curLabel, curNum);
      game.currentGovNumberForPM = curNum;
      game.currentGovCaretaker = (game.govStability <= 0)
        ? { regentName: curClean, regentRole: 'Presidente del Consiglio dimissionario', sinceDateStr: fmtDate(game.date) }
        : null;
      if (!Array.isArray(game.governmentHistory) || game.governmentHistory.length === 0) {
        game.governmentHistory = [{
          govIndex: Number(game.governmentIndex) || 1,
          name: game.currentGovName,
          pmId: curKey,
          pmName: curClean,
          cabinetNumber: curNum,
          kind: game.isTechnicalGov ? (game.techGovMode === 'pure_tech' ? 'technical_pure' : 'technical_unity') : 'political',
          coalName: game.isTechnicalGov ? 'Tecnico / Unità Nazionale' : getCoalName(game.currentGovCoalId),
          partyShorts: (game.parties || []).filter(pt => pt.inGov).map(pt => pt.short),
          startTurn: game.turn || 1,
          startDateStr: fmtDate(game.date),
          endTurn: null,
          endDateStr: null,
          endReason: null
        }];
      }
    }

    // Migrazione 1.9.8: se il giocatore è ritirato in un salvataggio pre-1.9.8, sgancialo da ogni partito, corrente e candidatura regionale
    if (game.isRetired) {
      if (game.playerPartyId && game.playerPartyId !== 'ind') {
        const oldPt = (game.parties || []).find(pt => pt.id === game.playerPartyId);
        if (oldPt) detachPlayerFromParty(oldPt);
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
      const plPolRet = ensurePlayerInPoliticians();
      if (plPolRet) {
        plPolRet.isRetiredPol = true;
        if (!plPolRet.retiredYear) plPolRet.retiredYear = (game.date instanceof Date ? game.date.getFullYear() : 2026);
        plPolRet.partyId = 'ind';
        if (!game.politicianPartyMap) game.politicianPartyMap = {};
        game.politicianPartyMap[plPolRet.id] = 'ind';
      }
    }

    // Migrazione 1.9.9.1:
    // 1) Rimuove mandati parlamentari inventati (pre-1.9.9.1) sui personaggi custom
    if (charMode === 'custom') {
      const legacyInvented = new Set([
        'senatore della repubblica (dal 2022)',
        'deputato della repubblica (2018–2022)',
        'deputato della repubblica (2018-2022)',
        'deputato della repubblica (dal 2022)',
        'deputato della repubblica (dal 2018)'
      ]);
      const stripLegacy = (arr) => Array.isArray(arr) ? arr.filter(h => !legacyInvented.has(String(h || '').trim().toLowerCase())) : [];
      if (game.leader && Array.isArray(game.leader.history)) {
        game.leader.history = stripLegacy(game.leader.history);
      }
      const plPolMig = POLITICIANS.find(x => x.isPlayer || x.id === 'player_leader_pol' || (game.leader?.name && normPolName(x.name) === normPolName(game.leader.name)));
      if (plPolMig && Array.isArray(plPolMig.history)) {
        plPolMig.history = stripLegacy(plPolMig.history);
        if (game.politicianHistoryMap && Array.isArray(game.politicianHistoryMap[plPolMig.id])) {
          game.politicianHistoryMap[plPolMig.id] = stripLegacy(game.politicianHistoryMap[plPolMig.id]);
        }
      }
    }
    // 2) Congela età alla morte per politici deceduti in salvataggi pre-1.9.9.1
    POLITICIANS.forEach(pol => {
      if (pol && pol.isDeceased) {
        pol.age = getPoliticianAge(pol);
      }
    });
    // 3) Sincronizza storico mandati regionali e pulisce candidature non eleggibili
    syncRegionalTermsHistoryFromState();
    // 4) Sanitizza e deduplica tutte le biografie caricate dal salvataggio
    syncAllPoliticianCareersWithCurrentState();

    // Migrazione 1.9.9.2 (Compass ancorato & riparazione chirurgica Caso 17 senza riscrivere la storia)
    const prevCompassVer = Number(parsed.game.compassModelVersion) || 1;
    if (prevCompassVer < 2 && game.leader) {
      const isCustomChar = (charMode === 'custom' || game.leader.polId === 'player_leader_pol');
      const bC = game.leader.baseCompass || game.leader.compass || { economic: 0, social: 0, ideoScore: 2.0 };
      const cC = game.leader.compass || { economic: 0, social: 0, ideoScore: 2.0 };
      const noLog = !Array.isArray(game.leader.compassLog) || game.leader.compassLog.length === 0;
      if (isCustomChar && Math.abs(Number(bC.economic) || 0) < 0.02 && Math.abs(Number(bC.social) || 0) < 0.02 && Math.hypot(Number(cC.economic) || 0, Number(cC.social) || 0) < 0.15 && noLog) {
        const st2D = computeStancesCompass2D(game.personalStances);
        if (Math.abs(st2D.ideoScore - 2.0) >= 0.35) {
          const restored = { economic: st2D.economic, social: st2D.social, ideoScore: st2D.ideoScore };
          game.leader.compass = { ...restored };
          game.leader.baseCompass = { ...restored };
          game.leader.anchorCompass = { economic: restored.economic, social: restored.social };
          game.leader.personalIdeo = +restored.ideoScore.toFixed(2);
          game.leader.indArea = classifyIndependentCompassArea(restored.ideoScore);
          const plPolFix = POLITICIANS.find(x => x.isPlayer || x.id === 'player_leader_pol' || normPolName(x.name) === normPolName(game.leader.name));
          if (plPolFix) {
            plPolFix.compass = { ...restored };
            plPolFix.baseCompass = { ...restored };
            plPolFix.anchorCompass = { economic: restored.economic, social: restored.social };
            plPolFix.ideo = [restored.economic, restored.social, restored.ideoScore];
            plPolFix.indArea = game.leader.indArea;
          }
        }
      }
    }
    POLITICIANS.forEach(pol => {
      if (!pol) return;
      ensurePoliticianCompassState(pol);
      if (!pol.anchorCompass || !Number.isFinite(Number(pol.anchorCompass.economic))) {
        pol.anchorCompass = { economic: pol.compass.economic, social: pol.compass.social };
      }
    });
    if (game.cabinet) {
      Object.values(game.cabinet).forEach(min => {
        if (!min) return;
        const mPid = getEffectivePoliticianPartyId(min);
        if (mPid === 'ind' || mPid === 'tech') {
          min.indArea = getIndependentIdeologyMeta(min.id || min.name, { prevArea: min.indArea || null }).areaKey;
        }
      });
    }
    syncGovernorsPartyAffiliation();
    game.compassModelVersion = 2;

    // Migrazione 1.9.9.3 (Istituzioni, Quirinale, rieleggibilità e pressione ex segretario)
    if (!Array.isArray(game.pendingCabinetPressures)) game.pendingCabinetPressures = [];
    if (game.speakerAmbition === undefined) game.speakerAmbition = null;
    if (!Number.isFinite(Number(game.quirinalePlayerCampaignBoost))) game.quirinalePlayerCampaignBoost = 0;
    if (!Number.isFinite(Number(game.lastDelegationCheckTurn))) game.lastDelegationCheckTurn = -365;
    if (game.president && isActingPresidentSupplente(game.president)) {
      game.president.isSupplente = true;
      game.president.termsServed = 0;
    } else if (game.president && typeof game.president.termsServed !== 'number') {
      if (normPolName(game.president.name) === 'sergio mattarella') {
        game.president.termsServed = 2;
      } else if (game.president.isPlayer) {
        game.president.termsServed = Math.max(1, Number(game.presTermsServed) || 1);
      } else {
        game.president.termsServed = 1;
      }
    }
    if (Array.isArray(game.presidentHistory)) {
      game.presidentHistory = game.presidentHistory.filter(x => x && !x.isSupplente && !/supplen/i.test(String(x.alignment || '')));
    }
    const playerBio1993 = getPoliticianBiographyHistory('player_leader_pol') || [];
    const playerWasEverPres = Boolean(game.president?.isPlayer) || playerBio1993.some(h => /Presidente della Repubblica/i.test(h));
    if (!playerWasEverPres) game.presTermsServed = 0;
    const playerNorm1993 = normPolName(game.leader?.name);
    const playerGovCount1993 = (game.governmentHistory || []).filter(g => g && normPolName(g.pmName) === playerNorm1993).length;
    const playerWasEverPM = playerGovCount1993 > 0 || normPolName(game.currentPM) === playerNorm1993 || playerBio1993.some(h => /Presidente del Consiglio/i.test(h));
    if (!playerWasEverPM) game.premierTermsServed = 0;

    // Migrazione 1.9.9.4 (Coalizioni dinamiche, regionalBase su SVP/ScN, bonifica riferimenti fantasma senza riscrivere governmentHistory)
    (game.parties || []).forEach(p => {
      if (!p) return;
      if (p.id === 'svp' && !p.regionalBase) {
        p.regionalBase = { regId: 'Trentino-Alto Adige', seatThresholdPct: 20.0, linguisticRoot: true };
        const regVal = Number(game.regionPolls?.['Trentino-Alto Adige']?.svp);
        p.regionalStrength = Number.isFinite(regVal) && regVal > 0 ? Math.max(6, Math.min(45, regVal)) : 36.0;
        p.regionalPeakCap = p.regionalPeakCap || 44.0;
      } else if (p.id === 'scn' && !p.regionalBase) {
        p.regionalBase = { regId: 'Sicilia', seatThresholdPct: 20.0, linguisticRoot: false };
        const regVal = Number(game.regionPolls?.['Sicilia']?.scn);
        p.regionalStrength = Number.isFinite(regVal) && regVal > 0 ? Math.max(4, Math.min(38, regVal)) : 14.0;
        p.regionalPeakCap = p.regionalPeakCap || 36.0;
      }
      if (isRegionalParty(p) && !Number.isFinite(Number(p.regionalStrength))) {
        const regVal = Number(game.regionPolls?.[p.regionalBase.regId]?.[p.id]);
        p.regionalStrength = Number.isFinite(regVal) && regVal > 0 ? Math.max(5, Math.min(45, regVal)) : 22.0;
        p.regionalPeakCap = p.regionalPeakCap || 40.0;
      }
      // Migrazione 1.13 (Gruppo 3): partiti regionali chiusi (es. SVP) restano confinati alla regione madre, senza governo né coalizioni nazionali
      if (isClosedRegionalParty(p)) {
        p.coalId = 'none';
        p.inGov = false;
        const homeReg = p.regionalBase?.regId || (p.id === 'svp' ? 'Trentino-Alto Adige' : null);
        if (homeReg && game.regionPolls && typeof game.regionPolls === 'object') {
          Object.keys(game.regionPolls).forEach(rId => {
            if (rId !== homeReg && game.regionPolls[rId] && p.id in game.regionPolls[rId]) {
              game.regionPolls[rId][p.id] = 0;
            }
          });
        }
      }
    });
    // Corregge Renzo Testolin in Valle d'Aosta se il salvataggio 1.9.9.3 lo aveva ancora sotto SVP
    const testolinPol = POLITICIANS.find(x => x.id === 'testolin');
    if (testolinPol && testolinPol.partyId === 'svp') {
      testolinPol.partyId = 'ind';
      if (game.politicianPartyMap?.testolin === 'svp') game.politicianPartyMap.testolin = 'ind';
    }
    if (game.governors?.["Valle d'Aosta"] && game.governors["Valle d'Aosta"].polId === 'testolin' && game.governors["Valle d'Aosta"].partyId === 'svp') {
      game.governors["Valle d'Aosta"].partyId = 'ind';
    }
    cleanupOrphanPartyReferences();
    // Ricalcola nomi coalizione live in modo coerente con la composizione attuale senza toccare game.governmentHistory
    if (typeof globalThis !== 'undefined' && typeof globalThis.refreshAllCoalitionNames === 'function') {
      globalThis.refreshAllCoalitionNames({ structural: true, silent: true });
    } else if (game.coalitions) {
      const activeCids = Object.keys(game.coalitions).filter(cid => cid !== 'none');
      const used = new Set();
      activeCids.forEach(cid => {
        const coal = game.coalitions[cid];
        const mems = (game.parties || []).filter(p => p && p.coalId === cid);
        if (!coal || mems.length < 2) return;
        if (coal.isCustomNamed && mems.some(m => m.id === game.playerPartyId)) {
          used.add(String(coal.name || '').toLowerCase());
          return;
        }
        const ev = evaluateBroadBlocCoalitionName(cid);
        if (ev.broadName && !used.has(ev.broadName.toLowerCase())) {
          coal.name = ev.broadName;
          used.add(ev.broadName.toLowerCase());
        } else if (coal.name === 'Centrodestra' || coal.name === 'Centrosinistra' || used.has(String(coal.name || '').toLowerCase()) || !validateCoalitionNameColors(coal.name, mems)) {
          coal.name = generateSpecificCoalitionName(mems, [...used], ev.weightedIdeo, { isTransversal: ev.isTransversal, deterministic: true });
          used.add(coal.name.toLowerCase());
        } else {
          used.add(String(coal.name || '').toLowerCase());
        }
      });
    }

    // Migrazione 1.12 (Gruppo D): identità ideologica coerente del Presidente (compass dinamico 3 fasce, Mattarella 1.65)
    if (game.president && game.president.name && !isActingPresidentSupplente(game.president)) {
      const presPol112 = game.president.isPlayer
        ? ensurePlayerInPoliticians()
        : POLITICIANS.find(x => normPolName(x.name) === normPolName(game.president.name));
      if (presPol112 && normPolName(presPol112.name) === 'sergio mattarella' && Math.abs((presPol112.compass?.ideoScore ?? 1.8) - 1.8) < 0.02 && (!Array.isArray(presPol112.compassLog) || presPol112.compassLog.length === 0)) {
        presPol112.compass = { economic: -0.1, social: -0.5, ideoScore: 1.65 };
        presPol112.baseCompass = { ...presPol112.compass };
        presPol112.anchorCompass = { economic: -0.1, social: -0.5 };
        presPol112.ideo = [-0.1, -0.5, 1.65];
        presPol112.indArea = 'left';
      }
      if (presPol112 && game.stateForm !== 'presidenziale') {
        presPol112.partyId = 'ind';
        if (!game.politicianPartyMap) game.politicianPartyMap = {};
        game.politicianPartyMap[presPol112.id] = 'ind';
      }
      const pMeta112 = getPresidentIdeologyMeta(presPol112 || game.president.name);
      game.president.indArea = pMeta112.areaKey || null;
      if (game.stateForm !== 'presidenziale') {
        game.president.area = pMeta112.fullLabel;
      }
      if (Array.isArray(game.presidentHistory)) {
        game.presidentHistory.forEach(pr => {
          if (!pr || !pr.name) return;
          const pm = getPresidentIdeologyMeta(pr.name);
          if (pm && pm.fullLabel) pr.alignment = pm.fullLabel;
        });
      }
    }

    // Migrazione 1.13 (Gruppo 9): aggiorna affiliazione reale dei governatori ancora in carica (Bucci, Proietti, Rocca indipendenti; Kompatscher SVP fuori coalizioni nazionali) senza sovrascrivere eventuali nuovi eletti
    if (game.governors && typeof game.governors === 'object') {
      const indFixMap = {
        Liguria: { polId: 'bucci_m', indArea: 'right', supportedByShorts: ['FdI', 'Lega', 'FI', 'NM'] },
        Umbria: { polId: 'proietti_s', indArea: 'left', supportedByShorts: ['PD', 'M5S', 'AVS'] },
        Lazio: { polId: 'rocca_f', indArea: 'right', supportedByShorts: ['FdI', 'Lega', 'FI', 'NM'] }
      };
      for (const [rId, cfg] of Object.entries(indFixMap)) {
        const g = game.governors[rId];
        if (g && g.polId === cfg.polId && !g.isIndependent && g.partyId !== 'ind') {
          g.partyId = 'ind';
          g.isIndependent = true;
          g.indArea = cfg.indArea;
          g.coalId = 'none';
          if (!Array.isArray(g.supportedByShorts) || g.supportedByShorts.length === 0) {
            g.supportedByShorts = [...cfg.supportedByShorts];
          }
          const pol = POLITICIANS.find(x => x.id === cfg.polId);
          if (pol) { pol.partyId = 'ind'; pol.indArea = cfg.indArea; }
          if (game.politicianPartyMap) game.politicianPartyMap[cfg.polId] = 'ind';
        }
      }
      const taaGov = game.governors['Trentino-Alto Adige'];
      if (taaGov && taaGov.polId === 'kompatscher' && taaGov.partyId === 'svp') {
        taaGov.coalId = 'none';
      }
    }

    // Migrazione 1.13 (Gruppo 7): inizializza campi dinamici del gradimento governatori senza sovrascrivere i valori salvati
    if (game.governors && typeof game.governors === 'object') {
      Object.values(game.governors).forEach(gov => {
        if (!gov) return;
        const curApp = Number.isFinite(Number(gov.approval)) ? Number(gov.approval) : 55;
        gov.approval = Math.max(20, Math.min(88, Math.round(curApp)));
        if (!Number.isFinite(Number(gov.initialApproval))) gov.initialApproval = gov.approval;
        if (!Number.isFinite(Number(gov._approvalExact))) gov._approvalExact = gov.approval;
        if (!Number.isFinite(Number(gov._approvalTrend))) gov._approvalTrend = 0;
      });
    }

    // Migrazione 1.12 (Gruppo G): inizializza contatori scaglionati partiti sotto soglia minima (<0.3% / <0.1%) senza estinzioni simultanee
    if (Array.isArray(game.parties)) {
      game.parties.forEach(p => {
        if (!p) return;
        const hasBase = hasRealInstitutionalOrRegionalBase(p);
        const pollVal = Number(p.poll) || 0;
        if (typeof p.belowMinPollWeeks !== 'number') {
          p.belowMinPollWeeks = (!hasBase && pollVal < 0.3) ? Math.min(20, p.subThresholdWeeks || 0) : 0;
        }
        if (typeof p.belowZeroOneWeeks !== 'number') {
          p.belowZeroOneWeeks = (!hasBase && pollVal < 0.1) ? Math.min(18, p.subThresholdWeeks || 0) : 0;
        }
      });
    }

    // Migrazione 1.12 (Parte 2): congela e allinea collocazione governo tra titolo Governo e Albo storico
    getCurrentGovernmentAlignment5();

    // Migrazione 1.10 (Pseudo-live: velocità memorizzata, caricamento SEMPRE in pausa)
    const rawSpeed = Number(game.timeSpeed);
    game.timeSpeed = (rawSpeed === 1 || rawSpeed === 2 || rawSpeed === 3 || rawSpeed === 4) ? rawSpeed : 1;
    game.timeUserRunning = false;

    // Migrazione 1.14 (Gruppo 2): Reputazione unica 0-100 per giocatore e politici (rimuove leader.prestige)
    if (game.leader && typeof game.leader === 'object') {
      if (!Number.isFinite(Number(game.leader.reputation))) {
        const legacyP = Number(game.leader.prestige);
        game.leader.reputation = Number.isFinite(legacyP)
          ? Math.max(0, Math.min(98, Math.round(legacyP)))
          : computeInitialReputation(game.leader);
      } else {
        game.leader.reputation = Math.max(0, Math.min(100, Math.round(Number(game.leader.reputation))));
      }
      if (!Number.isFinite(Number(game.leader._reputationExact))) game.leader._reputationExact = game.leader.reputation;
      if (!Number.isFinite(Number(game.leader.lastPlayerActionTurn))) game.leader.lastPlayerActionTurn = game.turn || 0;
      if (!Number.isFinite(Number(game.leader.lastPartyChangeTurn))) game.leader.lastPartyChangeTurn = 0;
      if (!Array.isArray(game.leader.reputationLog)) game.leader.reputationLog = [];
      if (!Number.isFinite(Number(game.leader._stableGovDays))) game.leader._stableGovDays = 0;
      if (typeof game.leader._govHadCrisisInLeg !== 'boolean') game.leader._govHadCrisisInLeg = false;
      if (game.leader._ministryTracker === undefined) game.leader._ministryTracker = null;
      delete game.leader.prestige;
    }
    POLITICIANS.forEach(pol => {
      if (!pol) return;
      if (!Number.isFinite(Number(pol.reputation))) {
        pol.reputation = isPlayerPolitician(pol) ? getPoliticianReputation(game.leader) : computeInitialReputation(pol);
      } else {
        pol.reputation = Math.max(0, Math.min(100, Math.round(Number(pol.reputation))));
      }
    });

    // Migrazione 1.14 (Gruppo 3): inizializza mappa storia partitica
    if (!game.politicianPartyHistoryMap || typeof game.politicianPartyHistoryMap !== 'object') {
      game.politicianPartyHistoryMap = {};
    }
    ensurePoliticianPartyHistory('player_leader_pol');

    enforceSingleOfficeRule();
    reconcilePlayerPartyLeadership();
    syncDerivedAgesInState(true);

    return true;
  } catch (err) {
    console.error("Errore nel caricamento partita:", err);
    return false;
  }
}

export function hasSavedGame() {
  return !!localStorage.getItem('montecitorio_save_v6');
}

// =========================================================================
// MEMORIA ISTITUZIONALE E ANTI-LOOP PREMIER (1.9.6)
// =========================================================================
const PM_BLOCKING_MEMORY_KINDS = new Set([
  'pm_resignation',
  'pm_defection',
  'mandate_refusal',
  'tech_pm_term_ended',
  'gov_collapse_pm'
]);

export function recordInstitutionalMemory({ polId = null, name = '', partyId = null, kind = '', reason = '', cooldownDays = 0 } = {}) {
  if (!kind || (!name && !polId && !partyId)) return null;
  if (!Array.isArray(game.institutionalMemory)) game.institutionalMemory = [];
  const cleanName = cleanPolDisplayName(name || '');
  const nameNorm = normPolName(cleanName);
  const polObj = (polId && POLITICIANS.find(x => x.id === polId))
    || (nameNorm && POLITICIANS.find(x => normPolName(x.name) === nameNorm))
    || null;
  const resolvedPolId = polId || polObj?.id || (nameNorm && isPlayerPolitician(cleanName) ? 'player_leader_pol' : null);
  const cdDays = Math.max(0, Number(cooldownDays) || 0);
  const rec = {
    id: `im_${game.turn}_${game.institutionalMemory.length}_${Math.random().toString(36).slice(2, 6)}`,
    polId: resolvedPolId,
    nameNorm,
    name: cleanName || polObj?.name || '',
    partyId: partyId || null,
    kind: String(kind),
    turn: game.turn,
    dateStr: fmtDate(game.date),
    reason: String(reason || ''),
    cooldownUntilTurn: cdDays > 0 ? (game.turn + cdDays) : game.turn
  };
  game.institutionalMemory.push(rec);
  if (game.institutionalMemory.length > 120) {
    game.institutionalMemory.splice(0, game.institutionalMemory.length - 120);
  }
  return rec;
}

export function getActiveInstitutionalCooldownRecord(polOrId, nameFallback = '', roleCheck = 'pm') {
  const mem = Array.isArray(game.institutionalMemory) ? game.institutionalMemory : [];
  if (mem.length === 0) return null;
  const targetId = (typeof polOrId === 'object' && polOrId) ? polOrId.id : (typeof polOrId === 'string' ? polOrId : null);
  const targetName = (typeof polOrId === 'object' && polOrId) ? (polOrId.name || nameFallback) : (nameFallback || (typeof polOrId === 'string' ? polOrId : ''));
  const targetNorm = normPolName(targetName);
  const idMatchObj = targetId ? POLITICIANS.find(x => x.id === targetId) : null;
  const resolvedNorm = targetNorm || (idMatchObj ? normPolName(idMatchObj.name) : '');
  const resolvedId = (idMatchObj ? idMatchObj.id : targetId) || (resolvedNorm && isPlayerPolitician(resolvedNorm) ? 'player_leader_pol' : null);

  let best = null;
  for (let i = 0; i < mem.length; i++) {
    const rec = mem[i];
    if (!rec || (Number(rec.cooldownUntilTurn) || 0) <= game.turn) continue;
    if (roleCheck === 'pm' && !PM_BLOCKING_MEMORY_KINDS.has(rec.kind)) continue;
    const idMatches = Boolean(resolvedId && rec.polId && rec.polId === resolvedId);
    const nameMatches = Boolean(resolvedNorm && rec.nameNorm && rec.nameNorm === resolvedNorm);
    if (idMatches || nameMatches) {
      if (!best || rec.cooldownUntilTurn > best.cooldownUntilTurn) best = rec;
    }
  }
  return best;
}

export function isBlockedByInstitutionalCooldown(polOrId, nameFallback = '', roleCheck = 'pm') {
  return Boolean(getActiveInstitutionalCooldownRecord(polOrId, nameFallback, roleCheck));
}

export function clearPoliticalCooldownsAfterElectionWin(winningLeadParty) {
  if (!winningLeadParty || !winningLeadParty.leader || winningLeadParty.id === 'ind') return;
  const mem = Array.isArray(game.institutionalMemory) ? game.institutionalMemory : [];
  const winNorm = normPolName(winningLeadParty.leader);
  if (!winNorm) return;
  const clearable = new Set(['pm_resignation', 'gov_collapse_pm', 'mandate_refusal']);
  for (let i = 0; i < mem.length; i++) {
    const rec = mem[i];
    if (!rec || (Number(rec.cooldownUntilTurn) || 0) <= game.turn) continue;
    if (rec.nameNorm === winNorm && clearable.has(rec.kind)) {
      rec.cooldownUntilTurn = game.turn;
    }
  }
}

// =========================================================================
// COERENZA CRISI DI GOVERNO & DIVIETO EX PREMIER MINISTRO (1.9.7.1)
// =========================================================================
export function recordOutgoingPremierForCabinetBan(pmNameOrPol, reason = '') {
  const rawName = (pmNameOrPol && typeof pmNameOrPol === 'object') ? pmNameOrPol.name : String(pmNameOrPol || '');
  const cleanName = cleanPolDisplayName(rawName);
  const nameNorm = normPolName(cleanName);
  if (!nameNorm) return null;
  const polObj = (pmNameOrPol && typeof pmNameOrPol === 'object' && pmNameOrPol.id)
    ? pmNameOrPol
    : POLITICIANS.find(x => normPolName(x.name) === nameNorm) || null;
  const polId = polObj?.id || (isPlayerPolitician(cleanName) ? (game.leader?.polId || 'player_leader_pol') : null);
  const partyId = polObj ? getEffectivePoliticianPartyId(polObj) : (isPlayerPolitician(cleanName) ? (game.playerPartyId || 'ind') : null);
  const govIdx = Number(game.governmentIndex) || 1;
  // Evita di sovrascrivere nello stesso turno un'uscita già registrata del vero Premier dimissionario con un reggente ad interim
  if (game.lastOutgoingPM && game.lastOutgoingPM.leftAtGovIndex === govIdx && game.lastOutgoingPM.leftAtTurn === game.turn && game.lastOutgoingPM.nameNorm !== nameNorm) {
    return game.lastOutgoingPM;
  }
  game.lastOutgoingPM = {
    polId,
    nameNorm,
    name: cleanName,
    partyId,
    leftAtGovIndex: govIdx,
    leftAtTurn: Number(game.turn) || 1,
    reason: String(reason || '')
  };
  return game.lastOutgoingPM;
}

export function advanceGovernmentIndexOnNewCabinet(newPMName) {
  const cleanNew = cleanPolDisplayName(newPMName || '');
  const newNorm = normPolName(cleanNew);
  const curGovIdx = Number(game.governmentIndex) || 1;
  const pendingOut = (game.lastOutgoingPM && game.lastOutgoingPM.leftAtGovIndex === curGovIdx) ? game.lastOutgoingPM : null;
  const prevNorm = pendingOut ? pendingOut.nameNorm : normPolName(game.currentPM);

  if (prevNorm && newNorm && prevNorm !== newNorm) {
    if (!pendingOut) {
      recordOutgoingPremierForCabinetBan(game.currentPM, 'Avvicendamento a Palazzo Chigi');
    }
    game.governmentIndex = curGovIdx + 1;
  } else if (prevNorm && newNorm && prevNorm === newNorm) {
    if (pendingOut && pendingOut.nameNorm === newNorm) {
      game.lastOutgoingPM = null;
    }
    game.governmentIndex = curGovIdx + 1;
  } else {
    game.governmentIndex = curGovIdx + 1;
  }
  return game.governmentIndex;
}

export function isExcludedAsRecentExPremierFromCabinet(polOrId, nameFallback = '', candidateNewPMName = null) {
  if (!polOrId && !nameFallback) return false;
  const targetId = (typeof polOrId === 'object' && polOrId) ? polOrId.id : (typeof polOrId === 'string' && POLITICIANS.some(x => x.id === polOrId) ? polOrId : null);
  const targetName = (typeof polOrId === 'object' && polOrId) ? (polOrId.name || nameFallback) : (nameFallback || (typeof polOrId === 'string' ? polOrId : ''));
  const targetNorm = normPolName(targetName);
  const resolvedPol = targetId ? POLITICIANS.find(x => x.id === targetId) : null;
  const resolvedNorm = targetNorm || (resolvedPol ? normPolName(resolvedPol.name) : '');
  const resolvedId = resolvedPol?.id || targetId || (resolvedNorm && isPlayerPolitician(resolvedNorm) ? (game.leader?.polId || 'player_leader_pol') : null);
  if (!resolvedNorm && !resolvedId) return false;

  const curGovIdx = Number(game.governmentIndex) || 1;
  const rec = game.lastOutgoingPM;

  // Caso 1: durante la formazione/bozza di un nuovo governo con candidato Premier esplicito
  if (candidateNewPMName) {
    const candNewNorm = normPolName(candidateNewPMName);
    const useRec = Boolean(rec && (rec.leftAtGovIndex === curGovIdx || rec.leftAtTurn === game.turn));
    const outNorm = useRec ? rec.nameNorm : normPolName(game.currentPM);
    const outId = useRec ? rec.polId : null;
    if (!outNorm || candNewNorm === outNorm) return false;
    if (resolvedNorm && resolvedNorm === outNorm) return true;
    if (resolvedId && outId && resolvedId === outId) return true;
    return false;
  }

  // Caso 2: governo già insediato (rimpasti singoli, enforceSingleOfficeRule, sostituzioni)
  if (!rec || !rec.nameNorm) return false;
  if (curGovIdx > (Number(rec.leftAtGovIndex) || 0) + 1) return false;
  if (normPolName(game.currentPM) === rec.nameNorm) return false;
  if (resolvedNorm && resolvedNorm === rec.nameNorm) return true;
  if (resolvedId && rec.polId && resolvedId === rec.polId) return true;
  return false;
}

// =========================================================================
// CLASSIFICAZIONE COMPLETA DEI 920 POLITICI INIZIALI & ETICHETTA RUOLO (1.9.7.1)
// =========================================================================
export const INITIAL_CABINET_MAP = {
  mef: 'giorgetti_p', interni: 'piantedosi', esteri: 'tajani_p', difesa: 'crosetto', giustizia: 'nordio',
  mimit: 'urso', lavoro: 'calderone', salute: 'schillaci', mit: 'salvini_p', mase: 'pichetto',
  mim: 'valditara', cultura: 'giuli_p', mur: 'bernini', turismo: 'santanche', agricoltura: 'lollobrigida'
};

export function classifyInitialPoliticianSetupProfile(pol) {
  if (!pol) return null;
  const pNorm = normPolName(pol.name);
  const isPresidentRep = (pol.id === 'mattarella' || pol.role === 'Presidente della Repubblica');
  const isPM = (pol.id === 'meloni_p');
  const partyObj = INITIAL_PARTIES.find(pt => pt.id === pol.partyId) || null;
  const isSecretary = Boolean(partyObj && normPolName(partyObj.leader) === pNorm);
  const isWingLeader = Boolean(partyObj && !isSecretary && normPolName(partyObj.wingLeader) === pNorm);
  const speakerChamber = pol.id === 'larussa' ? 'Senato' : (pol.id === 'fontana_l' ? 'Camera' : null);

  let ministryId = null;
  let ministryName = null;
  for (const [mId, pid] of Object.entries(INITIAL_CABINET_MAP)) {
    if (pid === pol.id) {
      ministryId = mId;
      const mObj = MINISTRIES.find(m => m.id === mId);
      ministryName = mObj ? mObj.name.split(' (')[0] : mId;
      break;
    }
  }

  let governorRegId = null;
  for (const [regId, gov] of Object.entries(INITIAL_GOVERNORS || {})) {
    if (gov && (gov.polId === pol.id || normPolName(gov.name) === pNorm)) {
      governorRegId = regId;
      break;
    }
  }

  const isTechOrInd = (pol.partyId === 'tech' || pol.partyId === 'ind');
  const startPartyRole = isPresidentRep
    ? 'president_rep'
    : (isSecretary ? 'secretary' : (isTechOrInd ? 'independent' : 'member'));
  const startPlayerPartyId = (isPresidentRep || isTechOrInd) ? 'ind' : pol.partyId;

  const categories = new Set();
  if (isSecretary) categories.add('secretary');
  if (isPresidentRep || isPM || speakerChamber || ministryId) categories.add('gov_inst');
  if (governorRegId) categories.add('governor');
  if (isWingLeader) categories.add('wing');
  if (!isPresidentRep && isTechOrInd) categories.add('independent');
  if (!isSecretary && !isPresidentRep && !isTechOrInd) categories.add('member');

  let sortRank = 5;
  if (isPresidentRep || isPM) sortRank = 0;
  else if (isSecretary) sortRank = 1;
  else if (speakerChamber || ministryId) sortRank = 2;
  else if (governorRegId) sortRank = 3;
  else if (isWingLeader) sortRank = 4;

  const indMeta = !partyObj ? getIndependentIdeologyMeta(pol) : null;
  const pShort = partyObj ? partyObj.short : indMeta.shortBadge;
  let displayRoleBadge = '';
  if (isPresidentRep) displayRoleBadge = '🏛️ Presidente della Repubblica';
  else if (isPM) displayRoleBadge = `👑 Presidente del Consiglio & Segretario ${pShort}`;
  else if (isSecretary && ministryName) displayRoleBadge = `👑 Segretario ${pShort} & ${ministryName}`;
  else if (isSecretary) displayRoleBadge = `👑 Segretario Nazionale ${pShort}`;
  else if (speakerChamber) displayRoleBadge = `🏛️ Presidente ${speakerChamber === 'Senato' ? 'del Senato' : 'della Camera'} (${pShort})`;
  else if (ministryName && isTechOrInd) displayRoleBadge = `💼 ${ministryName} (${indMeta.shortBadge})`;
  else if (ministryName) displayRoleBadge = `💼 ${ministryName} (${pShort})`;
  else if (governorRegId) displayRoleBadge = `🦁 Presidente Regione ${governorRegId} (${pShort})`;
  else if (isWingLeader) displayRoleBadge = `⚔️ Capocorrente ${pShort}`;
  else if (isTechOrInd) displayRoleBadge = `📄 ${indMeta.fullLabel}`;
  else displayRoleBadge = `🏛️ Parlamentare / Dirigente ${pShort}`;

  return {
    isPresidentRep,
    isPM,
    partyObj,
    indMeta,
    isSecretary,
    isWingLeader,
    speakerChamber,
    ministryId,
    ministryName,
    governorRegId,
    isTechOrInd,
    startPartyRole,
    startPlayerPartyId,
    categories,
    sortRank,
    displayRoleBadge
  };
}

export function getPlayerPartyRoleLabel(party = null) {
  if (game.president?.isPlayer) return 'Presidente della Repubblica';
  if (game.partyRole === 'independent' || game.playerPartyId === 'ind') {
    const indMeta = getIndependentIdeologyMeta('player_leader_pol');
    return getPlayerMinistry() ? indMeta.ministerLabel : indMeta.fullLabel;
  }
  if (game.partyRole === 'secretary') return 'Segretario Nazionale';
  if (game.partyRole === 'member') {
    const pt = party || getP();
    if (pt && pt.wingLeader && normPolName(pt.wingLeader) === normPolName(game.leader?.name)) {
      return 'Capocorrente interno';
    }
    return 'Parlamentare / Dirigente';
  }
  return 'Esponente Politico';
}

// =========================================================================
// MATRICE INCOMPATIBILITÀ CARICHE, MINISTRI DI PARTITO & COALIZIONI (1.9.8)
// =========================================================================
export function getRegionalCandidacyBlockReason(polOrIdOrName, targetRegId) {
  if (!polOrIdOrName) return null;
  const polObj = (typeof polOrIdOrName === 'object')
    ? polOrIdOrName
    : (getPoliticianById(polOrIdOrName) || { id: null, name: String(polOrIdOrName) });
  const cId = polObj?.id || polObj?.polId || null;
  const cNorm = normPolName(polObj?.name || '');
  if (!cNorm) return null;

  const matches = (otherId, otherName) => {
    if (cId && otherId && cId === otherId) return true;
    if (!otherName) return false;
    return normPolName(otherName) === cNorm;
  };

  // 1. Presidente della Repubblica (incompatibilità assoluta)
  if (game.president && matches(null, game.president.name)) {
    return { code: 'president_rep', officeLabel: 'Presidente della Repubblica', canResignBeforeRunning: false };
  }

  // 2. Segretario Nazionale di qualsiasi partito (incompatibile con candidatura regionale)
  const ledParty = (game.parties || []).find(pt => pt && matches(null, pt.leader));
  if (ledParty) {
    return { code: 'party_secretary', officeLabel: `Segretario Nazionale ${ledParty.short}`, canResignBeforeRunning: false };
  }

  // 3. Presidente di Regione in carica in UN'ALTRA regione (A1: vietato correre altrove mentre si è già Governatore)
  if (game.governors) {
    for (const [regId, gov] of Object.entries(game.governors)) {
      if (!gov || regId === targetRegId) continue;
      if (matches(gov.polId, gov.name)) {
        return { code: 'other_region_governor', regId, officeLabel: `Presidente della Regione ${regId}`, canResignBeforeRunning: false };
      }
    }
  }

  // 4. Presidente del Consiglio in carica
  if (game.currentPM && matches(null, game.currentPM)) {
    return { code: 'pm', officeLabel: 'Presidente del Consiglio dei Ministri', canResignBeforeRunning: false };
  }

  // 5. Ministro in carica (A2: incompatibile senza dimissioni preventive)
  if (game.cabinet) {
    for (const m of MINISTRIES) {
      const holder = game.cabinet[m.id];
      if (holder && matches(holder.id, holder.name)) {
        return { code: 'minister', ministryId: m.id, officeLabel: `Ministro (${m.name.split(' (')[0]})`, canResignBeforeRunning: true };
      }
    }
  }

  // 6. Presidente del Senato o della Camera in carica (incompatibile senza dimissioni preventive)
  if (game.senateSpeaker && matches(game.senateSpeaker.id, game.senateSpeaker.name)) {
    return { code: 'speaker', chamber: 'senate', officeLabel: 'Presidente del Senato', canResignBeforeRunning: true };
  }
  if (game.chamberSpeaker && matches(game.chamberSpeaker.id, game.chamberSpeaker.name)) {
    return { code: 'speaker', chamber: 'chamber', officeLabel: 'Presidente della Camera', canResignBeforeRunning: true };
  }

  return null;
}

export function clearIncompatibleRegionalCustomCandidates() {
  if (!game.governors) return 0;
  let cleared = 0;
  for (const [regId, gov] of Object.entries(game.governors)) {
    if (!gov || !gov.customCandidate) continue;
    const blk = getRegionalCandidacyBlockReason(gov.customCandidate, regId);
    if (blk) {
      delete gov.customCandidate;
      cleared++;
    }
  }
  return cleared;
}

export function getPartyCabinetMinisters(partyId) {
  if (!partyId || partyId === 'ind' || partyId === 'tech' || !game.cabinet) return [];
  const res = [];
  for (const m of MINISTRIES) {
    const holder = game.cabinet[m.id];
    if (!holder) continue;
    const effPid = getEffectivePoliticianPartyId(holder);
    const isPlayerInThisParty = Boolean(partyId === game.playerPartyId && isPlayerPolitician(holder));
    if (effPid === partyId || isPlayerInThisParty) {
      res.push({ ministryId: m.id, ministry: m, ministerPol: holder });
    }
  }
  return res;
}

export function isPlayerCoalitionMajoritySecretary(coalId = null) {
  if (game.isRetired || game.isImprisoned || game.partyRole !== 'secretary') return false;
  if (!game.playerPartyId || game.playerPartyId === 'ind') return false;
  if (game.president?.isPlayer && game.stateForm !== 'presidenziale') return false;
  const p = getP();
  const cid = coalId || p?.coalId;
  if (!p || !cid || cid === 'none') return false;
  const members = (game.parties || []).filter(pt => pt && pt.coalId === cid);
  if (members.length === 0) return false;
  members.sort((a, b) => ((Number(b.poll) || 0) - (Number(a.poll) || 0)) || ((Number(b.seats) || 0) - (Number(a.seats) || 0)));
  return members[0]?.id === p.id;
}


/* PUNTO 15 & 16 (1.8.1): DIMISSIONI VOLONTARIE DA QUALUNQUE CARICA E GESTIONE RITIRO POLITICO COMPLETO */
/* PUNTO 4 (1.8.2): GESTIONE DELLA CARICA ACCESSORIA DI VICEPREMIER */
export function isVicePremier(polOrId) {
  if (!game.vicePremiers || !game.vicePremiers.length || !polOrId) return false;
  const id = typeof polOrId === 'object' ? polOrId.id : String(polOrId);
  const name = typeof polOrId === 'object' ? polOrId.name : String(polOrId);
  const strippedId = id.endsWith('_p') ? id.slice(0, -2) : id;
  for (let i = 0; i < game.vicePremiers.length; i++) {
    const vid = String(game.vicePremiers[i]);
    if (vid === id || vid === strippedId || (vid.endsWith('_p') && vid.slice(0, -2) === strippedId)) return true;
    const p = getPoliticianById(vid);
    if (p && (p.id === id || normPolName(p.name) === normPolName(name))) return true;
  }
  return false;
}

export function toggleVicePremier(polId) {
  if (!game.vicePremiers) game.vicePremiers = [];
  const stripped = String(polId).endsWith('_p') ? String(polId).slice(0, -2) : String(polId);
  const idx = game.vicePremiers.findIndex(v => v === polId || (String(v).endsWith('_p') ? String(v).slice(0, -2) : String(v)) === stripped);
  if (idx >= 0) {
    game.vicePremiers.splice(idx, 1);
    return false;
  } else {
    if (game.vicePremiers.length >= 2) {
      game.vicePremiers.shift(); // Massimo 2 vicepremier consentiti
    }
    game.vicePremiers.push(polId);
    return true;
  }
}

export function getPlayerOfficesList() {
  const norm = (s) => String(s || '').replace(/\s*\(Tecnico\)|\s*\(Indip\.\)|\s*\(Bis\)/gi, '').trim().toLowerCase();
  const leaderName = game.leader.name;
  const lNorm = norm(leaderName);
  const offices = [];

  // 1. Presidente del Consiglio
  if (norm(game.currentPM) === lNorm) {
    offices.push({ type: 'pm', label: 'Presidente del Consiglio dei Ministri (Palazzo Chigi)', desc: 'Apre la crisi di governo e rimette il mandato al Quirinale.' });
  }

  // 2. Presidente della Repubblica
  if (game.president?.isPlayer || norm(game.president?.name) === lNorm) {
    offices.push({ type: 'president', label: 'Presidente della Repubblica (Colle del Quirinale)', desc: 'Dimissioni anticipate dal Colle: supplenza al Presidente del Senato e convocazione elezioni.' });
  }

  // 3. Presidente del Senato
  if (norm(game.senateSpeaker?.name) === lNorm) {
    offices.push({ type: 'senate', label: 'Presidente del Senato della Repubblica (Palazzo Madama)', desc: 'Dimissioni dalla seconda carica dello Stato; subentra una nuova presidenza d\'aula.' });
  }

  // 4. Presidente della Camera
  if (norm(game.chamberSpeaker?.name) === lNorm) {
    offices.push({ type: 'chamber', label: 'Presidente della Camera dei Deputati (Montecitorio)', desc: 'Dimissioni dalla presidenza di Montecitorio; subentra una nuova presidenza d\'aula.' });
  }

  // 5. Ministro
  if (game.cabinet) {
    for (const m of MINISTRIES) {
      if (norm(game.cabinet[m.id]?.name) === lNorm) {
        offices.push({ type: 'minister', minId: m.id, label: `Ministro: ${m.name.split(' (')[0]}`, desc: `Riconsegna il portafoglio ministeriale; interim assunto dal Presidente del Consiglio.` });
      }
    }
  }

  // 6. Governatore Regionale
  if (game.governors) {
    for (const [regId, gov] of Object.entries(game.governors)) {
      if (norm(gov?.name) === lNorm || gov?.polId === 'player_leader_pol') {
        offices.push({ type: 'governor', regId, label: `Presidente della Regione ${regId} (Governatore)`, desc: `Dimissioni dalla guida della Regione: commissariamento ad acta e voto anticipato.` });
      }
    }
  }

  // 7. Segretario di Partito
  if (game.partyRole === 'secretary') {
    const p = getP();
    offices.push({ type: 'secretary', label: `Segretario Nazionale di ${p.name} (${p.short})`, desc: `Lascia la segreteria del partito e torni semplice militante/parlamentare della base.` });
  }

  return offices;
}

export function resignPlayerOffice(officeType, opts = {}) {
  const norm = normPolName;
  const leaderName = game.leader.name;
  const lNorm = norm(leaderName);
  let resigned = false;
  let resignedKind = null;

  // PUNTO 15 (1.9): MAI assegnare stringhe fittizie come "In Consultazione (Quirinale)" a game.currentPM!
  if (officeType === 'all' || officeType === 'pm') {
    if (norm(game.currentPM) === lNorm) {
      recordOutgoingPremierForCabinetBan(leaderName, 'Dimissioni volontarie da Presidente del Consiglio');
      const wasTechOrInd = Boolean(game.isTechnicalGov || game.partyRole === 'independent' || game.playerPartyId === 'ind');
      recordInstitutionalMemory({
        polId: 'player_leader_pol',
        name: leaderName,
        partyId: game.playerPartyId || 'ind',
        kind: 'pm_resignation',
        cooldownDays: wasTechOrInd ? 1460 : 730,
        reason: 'Dimissioni volontarie da Presidente del Consiglio'
      });
      recordPoliticianHistory(leaderName, 'Rassegna le dimissioni da Presidente del Consiglio dei Ministri (Crisi di Governo)', 'Presidente del Consiglio');
      const vpPol = (game.vicePremiers || []).map(id => getPoliticianById(id)).find(pol => pol && isPoliticianActive(pol, { excludePlayer: true }) && norm(pol.name) !== lNorm);
      const govParties = (game.parties || []).filter(pt => pt.inGov).sort((a, b) => b.seats - a.seats);
      const allyLeadName = govParties.map(pt => pt.leader).find(n => {
        if (!n || norm(n) === lNorm) return false;
        const lp = POLITICIANS.find(x => norm(x.name) === norm(n));
        return !lp || isPoliticianActive(lp, { excludePlayer: true });
      });
      const fallbackTech = POLITICIANS.find(p => getEffectivePoliticianPartyId(p) === 'tech' && isPoliticianActive(p, { excludePlayer: true }) && getPoliticianAge(p) >= 50 && norm(p.name) !== lNorm && !getPersonCurrentOffice(p.name));
      const realInterimName = vpPol?.name || allyLeadName || fallbackTech?.name || 'Marta Cartabia';
      markCurrentCabinetCollapsed('Dimissioni volontarie da Presidente del Consiglio');
      game.currentGovCaretaker = { regentName: realInterimName, regentRole: vpPol ? 'Vicepresidente del Consiglio' : 'Reggente ad interim', sinceDateStr: fmtDate(game.date) };
      game.currentPM = (!vpPol && !allyLeadName) ? `${realInterimName} (Tecnico)` : realInterimName;
      game.govStability = officeType === 'all' ? 68 : 15;
      resigned = true;
    }
  }

  if (officeType === 'all' || officeType === 'president') {
    if (game.president?.isPlayer || norm(game.president?.name) === lNorm) {
      const outgoingPresName = cleanPolDisplayName(leaderName);
      recordPoliticianHistory(outgoingPresName, 'Rassegna le dimissioni anticipate da Presidente della Repubblica', 'Presidente della Repubblica');
      if (!Array.isArray(game.pastPresidents)) game.pastPresidents = [];
      if (outgoingPresName && !game.pastPresidents.includes(outgoingPresName)) {
        game.pastPresidents.push(outgoingPresName);
      }
      const endDateStr = fmtDate(game.date);
      if (Array.isArray(game.presidentHistory) && game.presidentHistory.length > 0) {
        const lastPresEntry = game.presidentHistory[game.presidentHistory.length - 1];
        if (lastPresEntry && !lastPresEntry.endDateStr) lastPresEntry.endDateStr = endDateStr;
      } else if (norm(outgoingPresName) === 'sergio mattarella') {
        game.mattarellaEndDateStr = endDateStr;
      }
      game.president.isPlayer = false;
      const senPol = (game.senateSpeaker && norm(game.senateSpeaker.name) !== lNorm)
        ? game.senateSpeaker
        : (POLITICIANS.find(p => getEffectivePoliticianPartyId(p) === 'tech' && isPoliticianActive(p, { excludePlayer: true }) && getPoliticianAge(p) >= 50 && norm(p.name) !== lNorm) || { name: 'Marta Cartabia', age: 63 });
      game.president.name = cleanPolDisplayName(senPol.name);
      game.president.age = getPoliticianAge(senPol.id || senPol.name) || senPol.age || 65;
      game.president.area = 'Supplente Presidente della Repubblica (Art. 86 Cost.)';
      game.president.indArea = null;
      game.president.isSupplente = true;
      game.president.supplenteFor = outgoingPresName;
      game.president.supplenzaStartDateStr = endDateStr;
      game.president.termsServed = 0;
      game.president.endDate = new Date(game.date.getTime());
      if (game.partyRole === 'president_rep') {
        game.partyRole = 'independent';
        game.playerPartyId = 'ind';
      }
      resigned = true;
    }
  }

  if (officeType === 'all' || officeType === 'minister') {
    if (game.cabinet) {
      const govIds = (game.parties || []).filter(pt => pt.inGov).map(pt => pt.id);
      for (const m of MINISTRIES) {
        if (norm(game.cabinet[m.id]?.name) === lNorm) {
          const prevPartyId = game.cabinet[m.id]?.partyId || game.playerPartyId;
          recordPoliticianHistory(leaderName, `Rassegna le dimissioni da Ministro: ${m.name.split(' (')[0]}`, 'Ministro');
          const subMin = POLITICIANS.find(p => getEffectivePoliticianPartyId(p) === prevPartyId && isPoliticianActive(p, { excludePlayer: true }) && norm(p.name) !== lNorm && !getPersonCurrentOffice(p.name))
                      || POLITICIANS.find(p => govIds.includes(getEffectivePoliticianPartyId(p)) && isPoliticianActive(p, { excludePlayer: true }) && norm(p.name) !== lNorm && !getPersonCurrentOffice(p.name))
                      || POLITICIANS.find(p => getEffectivePoliticianPartyId(p) === 'tech' && isPoliticianActive(p, { excludePlayer: true }) && norm(p.name) !== lNorm && !getPersonCurrentOffice(p.name));
          if (subMin) {
            game.cabinet[m.id] = subMin;
            recordPoliticianHistory(subMin.name, `Subentra come Ministro ${m.name.split(' (')[0]}`, `Ministro ${m.name.split(' (')[0]}`);
          } else {
            delete game.cabinet[m.id];
          }
          game.vicePremiers = (game.vicePremiers || []).filter(vid => {
            const vp = getPoliticianById(vid);
            return vp && norm(vp.name) !== lNorm;
          });
          resigned = true;
        }
      }
    }
  }

  if (officeType === 'all' || officeType === 'senate') {
    if (norm(game.senateSpeaker?.name) === lNorm) {
      recordPoliticianHistory(leaderName, 'Rassegna le dimissioni da Presidente del Senato', 'Presidente del Senato');
      const govIds = (game.parties || []).filter(pt => pt.inGov).map(pt => pt.id);
      const altSen = POLITICIANS.find(p => govIds.includes(getEffectivePoliticianPartyId(p)) && isPoliticianActive(p, { excludePlayer: true }) && getPoliticianAge(p) >= 40 && norm(p.name) !== lNorm && !getPersonCurrentOffice(p.name))
                  || POLITICIANS.find(p => getEffectivePoliticianPartyId(p) === 'tech' && isPoliticianActive(p, { excludePlayer: true }) && getPoliticianAge(p) >= 40 && norm(p.name) !== lNorm && !getPersonCurrentOffice(p.name));
      if (altSen) {
        game.senateSpeaker = { id: altSen.id, name: altSen.name, age: getPoliticianAge(altSen), partyId: getEffectivePoliticianPartyId(altSen) };
      }
      resigned = true;
    }
  }

  if (officeType === 'all' || officeType === 'chamber') {
    if (norm(game.chamberSpeaker?.name) === lNorm) {
      recordPoliticianHistory(leaderName, 'Rassegna le dimissioni da Presidente della Camera', 'Presidente della Camera');
      const govIds = (game.parties || []).filter(pt => pt.inGov).map(pt => pt.id);
      const altCham = POLITICIANS.find(p => govIds.includes(getEffectivePoliticianPartyId(p)) && isPoliticianActive(p, { excludePlayer: true }) && getPoliticianAge(p) >= 25 && norm(p.name) !== lNorm && !getPersonCurrentOffice(p.name))
                   || POLITICIANS.find(p => getEffectivePoliticianPartyId(p) === 'tech' && isPoliticianActive(p, { excludePlayer: true }) && getPoliticianAge(p) >= 25 && norm(p.name) !== lNorm && !getPersonCurrentOffice(p.name));
      if (altCham) {
        game.chamberSpeaker = { id: altCham.id, name: altCham.name, age: getPoliticianAge(altCham), partyId: getEffectivePoliticianPartyId(altCham) };
      }
      resigned = true;
    }
  }

  if (officeType === 'all' || officeType === 'governor') {
    if (game.governors) {
      for (const [regId, gov] of Object.entries(game.governors)) {
        if (norm(gov?.name) === lNorm || gov?.polId === 'player_leader_pol') {
          recordPoliticianHistory(leaderName, `Rassegna le dimissioni da Presidente della Regione ${regId}`, 'Governatore');
          const wasAtTermLimit = (gov.termsServed || 1) >= 2;
          const prevPolId = gov.polId || 'player_leader_pol';
          const sub = POLITICIANS.find(p => p.region === regId && getEffectivePoliticianPartyId(p) === gov.partyId && isPoliticianActive(p, { excludePlayer: true }) && norm(p.name) !== lNorm && !getPersonCurrentOffice(p.name))
                   || POLITICIANS.find(p => p.region === regId && getEffectivePoliticianPartyId(p) !== 'tech' && isPoliticianActive(p, { excludePlayer: true }) && norm(p.name) !== lNorm && !getPersonCurrentOffice(p.name));
          if (sub) {
            gov.polId = sub.id;
            gov.name = sub.name;
            gov.age = getPoliticianAge(sub);
            gov.partyId = getEffectivePoliticianPartyId(sub);
            gov.isPlayer = false;
            gov.termsServed = 1;
            if (wasAtTermLimit) {
              gov.termLimitedPolId = prevPolId;
              gov.termLimitedPolNorm = lNorm;
            }
            gov.nextElectionYear = game.date.getFullYear();
            gov.nextElectionMonth = game.date.getMonth() + 1;
          }
          resigned = true;
        }
      }
    }
  }

  if (officeType === 'all' || officeType === 'secretary') {
    if (game.partyRole === 'secretary') {
      const p = getP();
      const newSec = selectBestPartyLeaderCandidate(p.id, { excludeNames: [leaderName], role: 'secretary' });
      if (newSec) {
        recordPoliticianHistory(leaderName, `Rassegna le dimissioni da Segretario Nazionale di ${p.short}`, 'Segretario');
        game.partyRole = 'member';
        p.leader = newSec.name;
        p.leaderAge = getPoliticianAge(newSec);
        if (norm(p.leader) !== lNorm) {
          p.wingLeader = leaderName;
          p.wingAge = getPoliticianAge(game.leader);
        }
        syncPartyNameWithLeader(p, newSec.name);
        recordPoliticianHistory(newSec.name, `Eletto nuovo Segretario Nazionale di ${p.short} a seguito delle dimissioni di ${leaderName}`, `Segretario ${p.short}`);
        reconcilePlayerPartyLeadership(p);
        resigned = true;
      }
    }
  }

  if (resigned && !opts?.strongReason) {
    const isTop = (officeType === 'all' || officeType === 'pm' || officeType === 'president');
    const isMid = (officeType === 'minister' || officeType === 'governor');
    const isEarly = (game.turn || 0) <= 180;
    const pen = isTop ? (isEarly ? -8 : -6) : (isMid ? (isEarly ? -7 : -5) : (isEarly ? -6 : -4));
    if (officeType === 'all' || officeType === 'pm') {
      game.leader._stableGovDays = 0;
      game.leader._govHadCrisisInLeg = true;
    }
    adjustPlayerReputation(pen, 'Dimissioni volontarie senza motivo forte');
  }

  enforceSingleOfficeRule();
  syncAllPoliticianCareersWithCurrentState();
  return resigned;
}

// =========================================================================
// POLITICAL COMPASS DINAMICO (Direttiva B.2 — 1.9.9 + Modello Ancorato 1.9.9.2)
// =========================================================================
export function ensurePoliticianCompassState(pol) {
  if (!pol || typeof pol !== 'object') return null;
  const isPl = isPlayerPolitician(pol);
  let src = null;
  if (pol.compass && Number.isFinite(Number(pol.compass.economic))) {
    src = pol.compass;
  } else if (Array.isArray(pol.ideo) && pol.ideo.length >= 2 && Number.isFinite(Number(pol.ideo[0]))) {
    src = { economic: pol.ideo[0], social: pol.ideo[1], ideoScore: pol.ideo[2] ?? +(2.0 + 0.63 * pol.ideo[0] + 0.58 * pol.ideo[1]).toFixed(3) };
  } else if (isPl && game.leader?.compass && Number.isFinite(Number(game.leader.compass.economic))) {
    src = game.leader.compass;
  } else if (isPl && Number.isFinite(Number(game.leader?.personalIdeo))) {
    const s = Number(game.leader.personalIdeo);
    src = { economic: +((s - 2.0) * 0.85).toFixed(3), social: +((s - 2.0) * 0.80).toFixed(3), ideoScore: +s.toFixed(3) };
  } else {
    src = { economic: 0, social: 0, ideoScore: 2.0 };
  }
  const econ = Math.max(-2.0, Math.min(2.0, Number.isFinite(Number(src.economic)) ? Number(src.economic) : 0));
  const soc = Math.max(-2.0, Math.min(2.0, Number.isFinite(Number(src.social)) ? Number(src.social) : 0));
  const score = Math.max(0.0, Math.min(4.0, Number.isFinite(Number(src.ideoScore)) ? Number(src.ideoScore) : +(2.0 + 0.63 * econ + 0.58 * soc).toFixed(3)));
  pol.compass = { economic: +econ.toFixed(3), social: +soc.toFixed(3), ideoScore: +score.toFixed(3) };
  if (!pol.baseCompass || !Number.isFinite(Number(pol.baseCompass.economic))) {
    pol.baseCompass = (isPl && game.leader?.baseCompass && Number.isFinite(Number(game.leader.baseCompass.economic)))
      ? { ...game.leader.baseCompass }
      : { ...pol.compass };
  }
  if (!pol.anchorCompass || !Number.isFinite(Number(pol.anchorCompass.economic))) {
    pol.anchorCompass = (isPl && game.leader?.anchorCompass && Number.isFinite(Number(game.leader.anchorCompass.economic)))
      ? { economic: Number(game.leader.anchorCompass.economic), social: Number(game.leader.anchorCompass.social) || 0 }
      : { economic: pol.compass.economic, social: pol.compass.social };
  }
  pol.ideo = [pol.compass.economic, pol.compass.social, pol.compass.ideoScore];
  if (!Array.isArray(pol.compassLog)) pol.compassLog = [];
  if (pol.compassLog.length > 8) pol.compassLog = pol.compassLog.slice(0, 8);
  pol.indArea = classifyIndependentCompassArea(pol.compass.ideoScore, pol.indArea || (isPl ? (game.leader?.indArea || null) : null));
  if (isPl && game.leader) {
    game.leader.compass = { ...pol.compass };
    if (!game.leader.baseCompass || !Number.isFinite(Number(game.leader.baseCompass.economic))) {
      game.leader.baseCompass = { ...pol.baseCompass };
    }
    game.leader.anchorCompass = { ...pol.anchorCompass };
    game.leader.personalIdeo = +pol.compass.ideoScore.toFixed(2);
    game.leader.indArea = pol.indArea;
    game.leader.compassLog = [...pol.compassLog];
  }
  return pol.compass;
}

export function getPoliticianCurrentCompass(polOrIdOrName) {
  if (!polOrIdOrName) return { economic: 0, social: 0, ideoScore: 2.0 };
  if (typeof polOrIdOrName === 'object') {
    return ensurePoliticianCompassState(polOrIdOrName) || { economic: 0, social: 0, ideoScore: 2.0 };
  }
  if (polOrIdOrName === 'player_leader_pol' || isPlayerPolitician(polOrIdOrName)) {
    const pPol = ensurePlayerInPoliticians();
    return ensurePoliticianCompassState(pPol) || game.leader?.compass || { economic: 0, social: 0, ideoScore: game.leader?.personalIdeo ?? 2.0 };
  }
  const found = getPoliticianById(polOrIdOrName);
  if (found) return ensurePoliticianCompassState(found);
  return { economic: 0, social: 0, ideoScore: 2.0 };
}

export function computeStancesCompass2D(stances) {
  if (!stances || typeof stances !== 'object') return { economic: 0, social: 0, ideoScore: 2.0 };
  let sumE = 0, wE = 0, sumS = 0, wS = 0, sumI = 0, cntI = 0;
  for (const [k, w] of Object.entries(DOSSIER_COMPASS_WEIGHTS)) {
    const v = Number(stances[k]);
    if (!Number.isFinite(v)) continue;
    const centered = Math.max(-2, Math.min(2, v - 2));
    sumE += centered * w.econ; wE += w.econ;
    sumS += centered * w.soc; wS += w.soc;
    sumI += Math.max(0, Math.min(4, v)); cntI++;
  }
  const economic = wE > 0 ? Math.max(-2, Math.min(2, +(sumE / wE).toFixed(3))) : 0;
  const social = wS > 0 ? Math.max(-2, Math.min(2, +(sumS / wS).toFixed(3))) : 0;
  const ideoScore = cntI > 0 ? Math.max(0, Math.min(4, +(sumI / cntI).toFixed(3))) : 2.0;
  return { economic, social, ideoScore };
}

// =========================================================================
// REPUTAZIONE UNICA 0–100 (Gruppo 2 — 1.14)
// =========================================================================
export function computeInitialReputation(polOrOpts = {}) {
  const obj = (polOrOpts && typeof polOrOpts === 'object') ? polOrOpts : {};
  if (obj.isUnknown === true) {
    if (obj.role === 'secretary') return 54;
    if (obj.role === 'member') return 50;
    if (obj.role === 'founder') return 50;
    return 48;
  }
  const roleStr = `${obj.role || ''} ${Array.isArray(obj.history) ? obj.history.join(' | ') : ''}`;
  const isPres = Boolean(obj.isPresidentRep || (normPolName(obj.name) && normPolName(obj.name) === normPolName(game.president?.name)));
  const isTopOffice = /Presidente della Repubblica|Presidente del Consiglio|\bPremier\b|Presidente del Senato|Presidente della Camera/i.test(roleStr) || Boolean(obj.isStatesperson);
  const isHighOffice = /\bMinistr[oa]\b|Presidente della Regione|Governatore|Segretari[oa] Nazionale|Leader\b/i.test(roleStr);
  const histLen = Array.isArray(obj.history) ? obj.history.length : 0;
  const hasPartyWithSeats = Boolean(obj.partyId && obj.partyId !== 'ind' && obj.partyId !== 'tech');
  const isKnown = Boolean(isPres || isTopOffice || isHighOffice || histLen > 0 || (obj.role && obj.role.trim().length > 0 && obj.partyId !== 'ind'));
  if (!isKnown) {
    return 48;
  }
  let score = 55;
  if (isPres) score += 5;
  if (isTopOffice) score += 4;
  else if (isHighOffice) score += 3;
  else if (hasPartyWithSeats) score += 1;
  score += Math.min(3, Math.floor(histLen / 2));
  const rawBase = Number(obj.clout ?? obj.prestige ?? obj.comp ?? 75);
  if (Number.isFinite(rawBase)) {
    score += Math.max(0, Math.min(3, Math.round((rawBase - 70) / 8)));
  }
  return Math.max(55, Math.min(70, Math.round(score)));
}

export function getPoliticianReputation(polOrIdOrName) {
  if (!polOrIdOrName) return 50;
  if (typeof polOrIdOrName === 'object') {
    if (polOrIdOrName === game.leader || isPlayerPolitician(polOrIdOrName)) {
      const r = Number(game.leader?.reputation ?? polOrIdOrName.reputation);
      if (Number.isFinite(r)) return Math.max(0, Math.min(100, Math.round(r)));
      const initR = computeInitialReputation(game.leader);
      if (game.leader) { game.leader.reputation = initR; game.leader._reputationExact = initR; }
      return initR;
    }
    if (Number.isFinite(Number(polOrIdOrName.reputation))) {
      return Math.max(0, Math.min(100, Math.round(Number(polOrIdOrName.reputation))));
    }
    const initR = computeInitialReputation(polOrIdOrName);
    polOrIdOrName.reputation = initR;
    return initR;
  }
  if (polOrIdOrName === 'player_leader_pol' || isPlayerPolitician(polOrIdOrName)) {
    return getPoliticianReputation(game.leader);
  }
  const found = getPoliticianById(polOrIdOrName);
  if (found) return getPoliticianReputation(found);
  return 50;
}

export function getReputationTier(rep = 50) {
  const v = Number.isFinite(Number(rep)) ? Number(rep) : 50;
  if (v >= 75) return { id: 'alta', label: 'Alta (Garanzia)', color: '#34d399', negMod: 8, quirinaleMod: 8 };
  if (v >= 55) return { id: 'normale', label: 'Normale', color: '#e2e8f0', negMod: 0, quirinaleMod: 0 };
  if (v >= 35) return { id: 'diffidenza', label: 'Diffidenza', color: '#fbbf24', negMod: -8, quirinaleMod: -6 };
  return { id: 'isolamento', label: 'Isolamento', color: '#f87171', negMod: -16, quirinaleMod: -18 };
}

export function markPlayerPoliticalActivity() {
  if (game.leader) {
    game.leader.lastPlayerActionTurn = game.turn || 0;
  }
}

export function adjustPlayerReputation(delta, reason = '', opts = {}) {
  if (!game.leader) return 50;
  const rawD = Number(delta) || 0;
  let exact = Number.isFinite(Number(game.leader._reputationExact))
    ? Number(game.leader._reputationExact)
    : getPoliticianReputation(game.leader);
  let effD = rawD;
  if (effD > 0 && !opts.raw) {
    if (exact >= 90) effD *= 0.35;
    else if (exact >= 82) effD *= 0.60;
  }
  exact = Math.max(0, Math.min(100, +(exact + effD).toFixed(3)));
  const rounded = Math.max(0, Math.min(100, Math.round(exact)));
  game.leader._reputationExact = exact;
  game.leader.reputation = rounded;
  if (!opts.isPassiveDecay && !opts.noActivityBump) {
    game.leader.lastPlayerActionTurn = game.turn || 0;
  }
  const pPol = POLITICIANS.find(x => x && (x.id === 'player_leader_pol' || isPlayerPolitician(x)));
  if (pPol) pPol.reputation = rounded;
  if (reason && Math.abs(rawD) >= 0.5) {
    if (!Array.isArray(game.leader.reputationLog)) game.leader.reputationLog = [];
    game.leader.reputationLog.unshift({
      turn: game.turn || 0,
      dateStr: fmtDate(game.date),
      delta: +(effD).toFixed(1),
      value: rounded,
      reason: String(reason).trim()
    });
    if (game.leader.reputationLog.length > 15) game.leader.reputationLog.length = 15;
  }
  return rounded;
}

export function computeCompassProfile(polOrIdOrName) {
  const pol = (typeof polOrIdOrName === 'object' && polOrIdOrName)
    ? polOrIdOrName
    : (isPlayerPolitician(polOrIdOrName) ? ensurePlayerInPoliticians() : getPoliticianById(polOrIdOrName));
  if (!pol) {
    return { age: 40, ageFactor: 0.78, statusTier: 0, statusLabel: 'Sconosciuto', statusWeight: 0, notorietyFactor: 0, mobility: 0.78, repCostMult: 0 };
  }
  const isPl = isPlayerPolitician(pol);
  const pNorm = normPolName(pol.name);
  const age = getPoliticianAge(pol);

  let ageFactor = 1.0;
  if (age <= 25) ageFactor = 1.0;
  else if (age <= 39) ageFactor = 1.0 - ((age - 25) / 14) * 0.22;
  else if (age <= 54) ageFactor = 0.78 - ((age - 39) / 15) * 0.22;
  else if (age <= 69) ageFactor = 0.56 - ((age - 54) / 15) * 0.20;
  else ageFactor = Math.max(0.22, 0.36 - (age - 70) * 0.008);

  const rawHist = [];
  if (isPl && Array.isArray(game.leader?.history)) rawHist.push(...game.leader.history);
  if (Array.isArray(pol.history)) rawHist.push(...pol.history);
  if (pol.id && Array.isArray(game.politicianHistoryMap?.[pol.id])) rawHist.push(...game.politicianHistoryMap[pol.id]);
  const histJoined = rawHist.join(' | ');
  const roleStr = `${pol.role || ''} | ${histJoined}`;
  const isFounder = Boolean((game.parties || []).some(pt => pt?.founderLeader && normPolName(pt.founderLeader) === pNorm));
  const isCurPres = Boolean(pNorm && normPolName(game.president?.name) === pNorm);
  const isCurPM = Boolean(pNorm && normPolName(game.currentPM) === pNorm);
  const isCurSpeaker = Boolean(pNorm && (normPolName(game.senateSpeaker?.name) === pNorm || normPolName(game.chamberSpeaker?.name) === pNorm));
  const isCurMin = Boolean(pNorm && Object.values(game.cabinet || {}).some(m => m && normPolName(m.name) === pNorm));
  const isCurGov = Boolean(pNorm && Object.values(game.governors || {}).some(g => g && normPolName(g.name) === pNorm));
  const isCurSec = Boolean(pNorm && (game.parties || []).some(pt => pt?.leader && normPolName(pt.leader) === pNorm));
  const isCurWing = Boolean(pNorm && (game.parties || []).some(pt => pt?.wingLeader && normPolName(pt.wingLeader) === pNorm));
  const effPid = isPl ? (game.partyRole === 'independent' ? 'ind' : game.playerPartyId) : getEffectivePoliticianPartyId(pol);

  let statusTier = 0;
  let statusWeight = 0;
  let statusLabel = 'Sconosciuto';
  if (isCurPres || isCurPM || isCurSpeaker || pol.isStatesperson ||
      /Presidente della Repubblica|Presidente del Consiglio|\bPremier\b|Presidente del Senato|Presidente della Camera/i.test(roleStr)) {
    statusTier = 4;
    statusWeight = 0.42;
    statusLabel = 'Alta carica / Statista';
  } else if (isCurMin || isCurGov || isCurSec || isFounder ||
      /\bMinistr[oa]\b|Presidente della Regione|Governatore|Segretari[oa] Nazionale/i.test(roleStr)) {
    statusTier = 3;
    statusWeight = 0.30;
    statusLabel = 'Ex/attuale Ministro, Governatore o Segretario';
  } else if (isCurWing || rawHist.length >= 2 ||
      /\bDeputat[oa]\b|\bSenat(?:ore|rice)\b|Parlamentar|Capocorrente|Capogruppo|Dirigente/i.test(roleStr)) {
    statusTier = 2;
    statusWeight = 0.18;
    statusLabel = 'Parlamentare / Dirigente affermato';
  } else if (rawHist.length >= 1 || (effPid && effPid !== 'ind' && effPid !== 'tech')) {
    statusTier = 1;
    statusWeight = 0.06;
    statusLabel = 'Esponente / Tesserato';
  }

  const rawRep = getPoliticianReputation(pol);
  const notorietyFactor = Math.max(0, (Number(rawRep) - 52) / 48) * 0.14;
  const mobility = Math.max(0.16, Math.min(1.0, +(ageFactor * (1 - statusWeight) - notorietyFactor).toFixed(3)));
  const repCostMult = statusWeight >= 0.30 ? 1.0 : (statusWeight >= 0.18 ? 0.55 : 0);

  return {
    age,
    ageFactor: +ageFactor.toFixed(3),
    statusTier,
    statusLabel,
    statusWeight,
    notorietyFactor: +notorietyFactor.toFixed(3),
    mobility,
    repCostMult
  };
}

export function shiftPoliticianCompass(polOrIdOrName, rawDEcon, rawDSoc, reasonLabel = '', opts = {}) {
  const pol = (typeof polOrIdOrName === 'object' && polOrIdOrName)
    ? polOrIdOrName
    : (isPlayerPolitician(polOrIdOrName) ? ensurePlayerInPoliticians() : getPoliticianById(polOrIdOrName));
  if (!pol) return null;
  ensurePoliticianCompassState(pol);

  if (opts.passiveDrift === true) return pol.compass;
  const cleanReason = String(reasonLabel || '').trim();
  if (!cleanReason && !opts.allowUnlabeled) return pol.compass;

  const rawMax = Number.isFinite(Number(opts.maxStep)) ? Number(opts.maxStep) : 0.15;
  const maxStep = Math.max(0.01, Math.min(0.28, rawMax));
  const clDE = Math.max(-maxStep, Math.min(maxStep, Number(rawDEcon) || 0));
  const clDS = Math.max(-maxStep, Math.min(maxStep, Number(rawDSoc) || 0));
  if (Math.abs(clDE) < 0.0005 && Math.abs(clDS) < 0.0005) return pol.compass;

  const profile = computeCompassProfile(pol);
  const mobility = profile.mobility;

  const dampAxis = (cur, anc, rawD) => {
    let d = rawD * mobility;
    const distFromAnc = Math.abs(cur - anc);
    if ((cur - anc) * d > 0 && distFromAnc > 0.85) {
      d *= 1 / (1 + (distFromAnc - 0.85) * 0.75);
    }
    if (cur * d > 0 && Math.abs(cur) > 1.50) {
      d *= Math.max(0.18, 1 - ((Math.abs(cur) - 1.50) / 0.50) * 0.82);
    }
    return Math.max(-2.0, Math.min(2.0, +(cur + d).toFixed(3)));
  };

  const curE = pol.compass.economic;
  const curS = pol.compass.social;
  const curI = pol.compass.ideoScore;
  const newE = dampAxis(curE, pol.anchorCompass.economic, clDE);
  const newS = dampAxis(curS, pol.anchorCompass.social, clDS);
  const effDE = +(newE - curE).toFixed(3);
  const effDS = +(newS - curS).toFixed(3);
  const newI = Math.max(0.0, Math.min(4.0, +(curI + 0.63 * effDE + 0.58 * effDS).toFixed(3)));

  pol.compass = { economic: newE, social: newS, ideoScore: newI };
  pol.ideo = [newE, newS, newI];

  const ancPlasticity = Number.isFinite(Number(opts.anchorPlasticity)) ? Number(opts.anchorPlasticity) : 0.32;
  const effAncPlast = ancPlasticity * Math.max(0.25, mobility);
  if (effAncPlast > 0) {
    pol.anchorCompass.economic = Math.max(-2.0, Math.min(2.0, +(pol.anchorCompass.economic + effAncPlast * effDE).toFixed(3)));
    pol.anchorCompass.social = Math.max(-2.0, Math.min(2.0, +(pol.anchorCompass.social + effAncPlast * effDS).toFixed(3)));
  }

  pol.indArea = classifyIndependentCompassArea(newI, pol.indArea || null);

  let repDelta = 0;
  const baseE = Number(pol.baseCompass?.economic) || 0;
  const baseS = Number(pol.baseCompass?.social) || 0;
  const distBefore = Math.hypot(curE - baseE, curS - baseS);
  const distAfter = Math.hypot(newE - baseE, newS - baseS);
  const stepDist = Math.hypot(effDE, effDS);
  const signFlip = (Math.abs(baseE) >= 0.45 && curE * newE < 0) || (Math.abs(baseS) >= 0.45 && curS * newS < 0);
  if (profile.repCostMult > 0 && !opts.noRepCost && (opts.isMajorVolteFace || signFlip || (distAfter > distBefore + 0.025 && stepDist >= 0.025))) {
    repDelta = opts.isMajorVolteFace
      ? -Math.min(6, Math.max(2, Math.round(4 * profile.repCostMult)))
      : -Math.min(4, Math.max(1, Math.round(stepDist * 14 * profile.repCostMult)));
    if (isPlayerPolitician(pol) && game.leader) {
      adjustPlayerReputation(repDelta, `Svolta ideologica: ${cleanReason}`, { raw: true });
    } else if (typeof pol.reputation === 'number') {
      pol.reputation = Math.max(0, Math.min(100, Math.round(pol.reputation + repDelta)));
    }
  }

  if (cleanReason && (Math.abs(effDE) + Math.abs(effDS)) >= 0.008) {
    if (!Array.isArray(pol.compassLog)) pol.compassLog = [];
    const top = pol.compassLog[0];
    if (top && top.label === cleanReason && Math.abs((game.turn || 0) - (top.turn || 0)) <= 60) {
      top.turn = game.turn || 0;
      top.dateStr = fmtDate(game.date);
      top.dEcon = +(top.dEcon + effDE).toFixed(2);
      top.dSoc = +(top.dSoc + effDS).toFixed(2);
      if (repDelta) top.repDelta = (top.repDelta || 0) + repDelta;
    } else {
      pol.compassLog.unshift({
        turn: game.turn || 0,
        dateStr: fmtDate(game.date),
        label: cleanReason,
        dEcon: +effDE.toFixed(2),
        dSoc: +effDS.toFixed(2),
        ...(repDelta ? { repDelta } : {})
      });
      if (pol.compassLog.length > 8) pol.compassLog.length = 8;
    }
  }

  if (isPlayerPolitician(pol) && game.leader) {
    game.leader.compass = { ...pol.compass };
    game.leader.anchorCompass = { ...pol.anchorCompass };
    game.leader.personalIdeo = +newI.toFixed(2);
    game.leader.indArea = pol.indArea;
    game.leader.compassLog = [...(pol.compassLog || [])];
  }
  // Aggiorna con isteresi l'area ideologica se il politico è Governatore o Ministro Indipendente in carica
  const pNorm = normPolName(pol.name);
  if (game.governors) {
    for (const gov of Object.values(game.governors)) {
      if (!gov || !isIndependentGovernor(gov)) continue;
      if ((gov.polId && gov.polId === pol.id) || normPolName(gov.name) === pNorm) {
        gov.indArea = classifyIndependentCompassArea(newI, gov.indArea || pol.indArea || null);
      }
    }
  }
  if (game.cabinet) {
    for (const min of Object.values(game.cabinet)) {
      if (!min) continue;
      const mPid = getEffectivePoliticianPartyId(min);
      if (mPid !== 'ind' && mPid !== 'tech') continue;
      if ((min.id && min.id === pol.id) || normPolName(min.name) === pNorm) {
        min.indArea = classifyIndependentCompassArea(newI, min.indArea || pol.indArea || null);
      }
    }
  }
  return pol.compass;
}

// Regola asimmetrica per i voti (nazionali, referendari, regionali): coerente rinforza senza deriva a 0 né muro ±2; contrario sposta verso il target (1.9.9.2)
export function applyTargetVoteCompassShift(polOrIdOrName, targetE, targetS, reasonLabel = '', opts = {}) {
  const pol = (typeof polOrIdOrName === 'object' && polOrIdOrName)
    ? polOrIdOrName
    : (isPlayerPolitician(polOrIdOrName) ? ensurePlayerInPoliticians() : getPoliticianById(polOrIdOrName));
  if (!pol) return null;
  ensurePoliticianCompassState(pol);

  const kContra = Number.isFinite(Number(opts.kContra)) ? Number(opts.kContra) : 0.16;
  const kOut = Number.isFinite(Number(opts.kOut)) ? Number(opts.kOut) : 0.10;
  const maxStep = Number.isFinite(Number(opts.maxStep)) ? Number(opts.maxStep) : 0.22;
  const anchorPlasticity = Number.isFinite(Number(opts.anchorPlasticity)) ? Number(opts.anchorPlasticity) : 0.36;

  const axisDelta = (cur, base, t) => {
    if (!Number.isFinite(t)) return 0;
    if (cur * t > 0 && Math.abs(t) <= Math.abs(cur)) {
      return 0.05 * (base - cur);
    }
    const k = (cur * t >= 0) ? kOut : kContra;
    return k * (t - cur);
  };

  const dE = axisDelta(pol.compass.economic, pol.baseCompass.economic, Number(targetE));
  const dS = axisDelta(pol.compass.social, pol.baseCompass.social, Number(targetS));
  return shiftPoliticianCompass(pol, dE, dS, reasonLabel, { maxStep, anchorPlasticity });
}

// Selettore unico collocazione ideologica dinamica per politici non affiliati a un partito (1.9.9.2)
export function getIndependentIdeologyMeta(polOrIdOrName, opts = {}) {
  let pol = null;
  const isPl = polOrIdOrName === 'player_leader_pol' || isPlayerPolitician(polOrIdOrName);
  if (isPl) {
    pol = ensurePlayerInPoliticians();
  } else if (polOrIdOrName && typeof polOrIdOrName === 'object') {
    pol = getPoliticianById(polOrIdOrName.id || polOrIdOrName.polId || polOrIdOrName.name) || polOrIdOrName;
  } else if (polOrIdOrName) {
    pol = getPoliticianById(polOrIdOrName);
  }
  const prevArea = opts?.prevArea || pol?.indArea || (isPl ? (game.leader?.indArea || null) : null);
  const c = pol ? getPoliticianCurrentCompass(pol) : (typeof polOrIdOrName === 'number' ? { ideoScore: polOrIdOrName } : { ideoScore: 2.0 });
  const areaKey = classifyIndependentCompassArea(c.ideoScore, prevArea);
  if (pol && typeof pol === 'object') pol.indArea = areaKey;
  if (isPl && game.leader) game.leader.indArea = areaKey;

  if (areaKey === 'left') {
    return {
      areaKey: 'left',
      fullLabel: 'Indipendente di Sinistra',
      ministerLabel: 'Ministro Indipendente di Sinistra',
      pmLabel: 'Premier Indipendente di Sinistra',
      shortBadge: 'IND-SX',
      solidColor: '#dc2626',
      readableColor: '#f87171',
      borderColor: 'rgba(220,38,38,0.55)'
    };
  }
  if (areaKey === 'right') {
    return {
      areaKey: 'right',
      fullLabel: 'Indipendente di Destra',
      ministerLabel: 'Ministro Indipendente di Destra',
      pmLabel: 'Premier Indipendente di Destra',
      shortBadge: 'IND-DX',
      solidColor: '#2563eb',
      readableColor: '#60a5fa',
      borderColor: 'rgba(37,99,235,0.55)'
    };
  }
  return {
    areaKey: 'center',
    fullLabel: 'Indipendente di Centro',
    ministerLabel: 'Ministro Indipendente di Centro',
    pmLabel: 'Premier Indipendente di Centro',
    shortBadge: 'IND-C',
    solidColor: '#d97706',
    readableColor: '#fbbf24',
    borderColor: 'rgba(217,119,6,0.55)'
  };
}

// =========================================================================
// GOVERNATORI INDIPENDENTI & CLASSIFICAZIONE MAPPA TRATTEGGIATA (Direttive A.1–A.2 — 1.9.9)
// =========================================================================
export function classifyIndependentCompassArea(polOrScore, prevArea = null) {
  const score = (typeof polOrScore === 'number' && Number.isFinite(polOrScore))
    ? polOrScore
    : getPoliticianCurrentCompass(polOrScore).ideoScore;
  if (prevArea === 'left') {
    if (score > 2.33) return 'right';
    if (score >= 1.83) return 'center';
    return 'left';
  }
  if (prevArea === 'right') {
    if (score < 1.67) return 'left';
    if (score <= 2.17) return 'center';
    return 'right';
  }
  if (prevArea === 'center') {
    if (score <= 1.67) return 'left';
    if (score >= 2.33) return 'right';
    return 'center';
  }
  if (score < 1.75) return 'left';
  if (score > 2.25) return 'right';
  return 'center';
}

export function isIndependentGovernor(gov) {
  if (!gov) return false;
  if (gov.isIndependent === true || gov.partyId === 'ind' || gov.partyId === 'tech') return true;
  return !(game.parties || []).some(pt => pt && pt.id === gov.partyId);
}

export function getGovernorVisualMeta(gov, surface = 'main') {
  if (!gov) {
    return { isIndependent: false, partyObj: null, fill: '#64748b', solidColor: '#64748b', readableColor: '#cbd5e1', shortBadge: 'N/D', areaBadge: 'N/D', fullLabel: 'N/D', areaKey: null, areaLabel: null };
  }
  if (!isIndependentGovernor(gov)) {
    const govParty = (game.parties || []).find(pt => pt && pt.id === gov.partyId);
    if (govParty) {
      return {
        isIndependent: false,
        partyObj: govParty,
        fill: govParty.color || '#64748b',
        solidColor: govParty.color || '#64748b',
        readableColor: govParty.color || '#cbd5e1',
        shortBadge: govParty.short,
        areaBadge: govParty.short,
        fullLabel: `${govParty.name} (${govParty.short})`,
        areaKey: null,
        areaLabel: null
      };
    }
  }
  const pol = (gov.isPlayer || isPlayerPolitician(gov.name))
    ? ensurePlayerInPoliticians()
    : (getPoliticianById(gov.polId) || getPoliticianById(gov.name));
  const areaKey = classifyIndependentCompassArea(pol || gov.name, gov.indArea || null);
  gov.indArea = areaKey;
  gov.isIndependent = true;
  gov.partyId = 'ind';
  const prefix = surface === 'pan' ? 'panIndHatch' : 'indHatch';
  const cfg = areaKey === 'left'
    ? { solidColor: '#dc2626', readableColor: '#f87171', areaLabel: 'Indipendente di Sinistra', areaBadge: 'IND-SX', patternId: `${prefix}Left` }
    : (areaKey === 'right'
      ? { solidColor: '#2563eb', readableColor: '#60a5fa', areaLabel: 'Indipendente di Destra', areaBadge: 'IND-DX', patternId: `${prefix}Right` }
      : { solidColor: '#d97706', readableColor: '#fbbf24', areaLabel: 'Indipendente di Centro', areaBadge: 'IND-C', patternId: `${prefix}Center` });
  const supNote = Array.isArray(gov.supportedByShorts) && gov.supportedByShorts.length > 0
    ? ` (sost. ${gov.supportedByShorts.join(', ')})`
    : '';
  return {
    isIndependent: true,
    partyObj: null,
    fill: `url(#${cfg.patternId})`,
    solidColor: cfg.solidColor,
    readableColor: cfg.readableColor,
    shortBadge: 'IND',
    areaBadge: cfg.areaBadge,
    fullLabel: `${cfg.areaLabel}${supNote}`,
    areaKey,
    areaLabel: cfg.areaLabel
  };
}

export function syncGovernorsPartyAffiliation() {
  if (!game.governors) return;
  for (const gov of Object.values(game.governors)) {
    if (!gov || !gov.name) continue;
    const isPl = Boolean(gov.isPlayer || isPlayerPolitician(gov.name) || gov.polId === 'player_leader_pol');
    const pol = isPl ? ensurePlayerInPoliticians() : (getPoliticianById(gov.polId) || getPoliticianById(gov.name));
    const effPid = isPl
      ? ((game.partyRole === 'independent' || game.playerPartyId === 'ind') ? 'ind' : game.playerPartyId)
      : (pol ? getEffectivePoliticianPartyId(pol) : gov.partyId);
    const activePt = (effPid && effPid !== 'ind' && effPid !== 'tech')
      ? (game.parties || []).find(pt => pt && pt.id === effPid)
      : null;
    if (activePt) {
      gov.partyId = activePt.id;
      gov.isIndependent = false;
      gov.indArea = null;
      gov.supportedByShorts = [];
      gov.coalId = activePt.coalId || 'none';
    } else {
      gov.partyId = 'ind';
      gov.isIndependent = true;
      gov.coalId = 'none';
      gov.indArea = classifyIndependentCompassArea(pol || gov.name, gov.indArea || null);
    }
  }
}

// =========================================================================
// NOMI DEI GOVERNI CON NUMERAZIONE ROMANA & STORICO (Direttive D.1–D.3 — 1.9.9)
// =========================================================================
export function toRomanNumeral(n) {
  let num = Math.floor(Number(n) || 0);
  if (num <= 1) return '';
  const vals = [[50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  let out = '';
  for (const [v, sym] of vals) {
    while (num >= v) { out += sym; num -= v; }
  }
  return out;
}

export function resolvePremierPersonKey(polOrIdOrName) {
  if (!polOrIdOrName) return 'person:unknown';
  if (typeof polOrIdOrName === 'object') {
    const id = polOrIdOrName.id;
    if (id && HISTORICAL_PREMIER_ID_ALIASES[id]) return HISTORICAL_PREMIER_ID_ALIASES[id];
    if (id) return id;
    return resolvePremierPersonKey(polOrIdOrName.name);
  }
  const raw = String(polOrIdOrName).trim();
  if (HISTORICAL_PREMIER_ID_ALIASES[raw]) return HISTORICAL_PREMIER_ID_ALIASES[raw];
  if (POLITICIANS.some(x => x.id === raw)) return raw;
  const clean = cleanPolDisplayName(raw);
  const cNorm = normPolName(clean);
  if (isPlayerPolitician(clean)) {
    const pPol = ensurePlayerInPoliticians();
    return pPol?.id || 'player_leader_pol';
  }
  const byName = POLITICIANS.find(x => normPolName(x.name) === cNorm);
  if (byName) return HISTORICAL_PREMIER_ID_ALIASES[byName.id] || byName.id;
  const byPres = (PRES_CANDIDATES || []).find(x => normPolName(x.name) === cNorm);
  if (byPres) return HISTORICAL_PREMIER_ID_ALIASES[byPres.id] || byPres.id;
  return `person:${cNorm}`;
}

export function extractItalianSurname(fullName) {
  const clean = cleanPolDisplayName(fullName).replace(/\s*\([^)]*\)/g, '').replace(/\s+Jr\.?$/i, '').trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return clean || 'Governo';
  const particles = new Set(['de', 'di', 'dal', 'dalla', 'delle', 'della', 'del', 'lo', 'la', 'li', 'da', 'degli', 'dei', 'san', "sant'"]);
  const secondGiven = new Set(['luigi', 'maria', 'marco', 'elena', 'paolo', 'quintino', 'federico', 'vittoria', 'teresa', 'cristina', 'verita', 'emilio', 'ferdinando', 'azeglio', 'alberto', 'antonio', 'carlo', 'giuseppe', 'battista']);
  let start = 1;
  if (parts.length >= 3 && !particles.has(parts[0].toLowerCase()) && secondGiven.has(parts[1].toLowerCase())) {
    start = 2;
  }
  return parts.slice(start).join(' ');
}

export function resolveDisambiguatedPremierLabel(personKey, fullName) {
  const clean = cleanPolDisplayName(fullName);
  const surname = extractItalianSurname(clean);
  const sLow = surname.toLowerCase();
  const counts = game.premierCabinetCounts || HISTORICAL_PREMIER_PREGAME_COUNTS;
  let hasSameSurnameOther = false;
  let hasSameInitialOther = false;
  const myFirst = (clean.split(/\s+/)[0] || '');
  const myInit = myFirst ? myFirst[0].toUpperCase() : '';

  for (const [k, cnt] of Object.entries(counts)) {
    if (k === personKey || !(Number(cnt) >= 1)) continue;
    const otherPol = POLITICIANS.find(x => x.id === k) || (PRES_CANDIDATES || []).find(x => x.id === k);
    const otherName = otherPol ? otherPol.name : (k.startsWith('person:') ? k.slice(7) : '');
    if (!otherName) continue;
    if (extractItalianSurname(otherName).toLowerCase() === sLow) {
      hasSameSurnameOther = true;
      const oFirst = (cleanPolDisplayName(otherName).split(/\s+/)[0] || '');
      if (oFirst && oFirst[0].toUpperCase() === myInit) hasSameInitialOther = true;
    }
  }
  if (!hasSameSurnameOther) return surname;
  if (!hasSameInitialOther && myInit) return `${myInit}. ${surname}`;
  return clean;
}

export function toRomanNumeralStrict(n) {
  let num = Math.floor(Number(n) || 0);
  if (num < 1) return 'I';
  const map = [[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']];
  let out = '';
  for (const [v, sym] of map) {
    while (num >= v) { out += sym; num -= v; }
  }
  return out;
}

export function classifyGovernmentAlignment5(govParties = null, opts = {}) {
  const parties = Array.isArray(govParties)
    ? govParties.filter(pt => pt && (pt.seats || 0) > 0)
    : (game.parties || []).filter(pt => pt && pt.inGov && (pt.seats || 0) > 0);
  const isTech = opts.isTechnicalGov !== undefined ? Boolean(opts.isTechnicalGov) : Boolean(game.isTechnicalGov);
  const totalSeats = parties.reduce((s, pt) => s + (pt.seats || 0), 0);
  if (totalSeats <= 0) return 'Centro';

  let leftSeats = 0;
  let rightSeats = 0;
  let weightedSum = 0;
  for (const pt of parties) {
    const sc = getPartyIdeoScore(pt);
    const w = pt.seats || 0;
    weightedSum += sc * w;
    if (sc <= 1.65) leftSeats += w;
    else if (sc >= 2.35) rightSeats += w;
  }
  const avg = weightedSum / totalSeats;
  const isBroadGrandCoalition = (leftSeats / totalSeats) >= 0.25 && (rightSeats / totalSeats) >= 0.25;
  if (isBroadGrandCoalition) return 'Centro';
  if (isTech) {
    if (avg < 1.10) return 'Sinistra';
    if (avg < 1.65) return 'Centrosinistra';
    if (avg <= 2.35) return 'Centro';
    if (avg <= 3.15) return 'Centrodestra';
    return 'Destra';
  }
  if (avg < 0.80) return 'Sinistra';
  if (avg < 1.72) return 'Centrosinistra';
  if (avg <= 2.28) return 'Centro';
  if (avg <= 3.42) return 'Centrodestra';
  return 'Destra';
}

export function getPresidentIdeologyMeta(polOrName = null) {
  const ref = polOrName || (game.president?.isPlayer ? 'player_leader_pol' : game.president?.name);
  const isPresidential = (game.stateForm === 'presidenziale');
  const isPl = Boolean(
    ref === 'player_leader_pol' ||
    (game.president?.isPlayer && (!polOrName || normPolName(typeof ref === 'object' ? ref.name : ref) === normPolName(game.leader?.name)))
  );
  const pol = isPl
    ? ensurePlayerInPoliticians()
    : (typeof ref === 'object' && ref
      ? (POLITICIANS.find(x => (ref.id && x.id === ref.id) || (ref.name && normPolName(x.name) === normPolName(ref.name))) || ref)
      : POLITICIANS.find(x => x.id === ref || normPolName(x.name) === normPolName(ref)));
  if (isPresidential && pol) {
    const pid = isPl ? game.playerPartyId : getEffectivePoliticianPartyId(pol);
    const pt = (pid && pid !== 'ind' && pid !== 'tech') ? (game.parties || []).find(x => x.id === pid) : null;
    if (pt) {
      return {
        areaKey: null,
        partyObj: pt,
        fullLabel: `${pt.name} (${pt.short})`,
        shortBadge: pt.short,
        solidColor: pt.color,
        readableColor: pt.color,
        borderColor: `${pt.color}88`
      };
    }
  }
  const prevArea = pol?.indArea || (normPolName(pol?.name || (typeof ref === 'string' ? ref : '')) === normPolName(game.president?.name) ? (game.president?.indArea || null) : null);
  const meta = getIndependentIdeologyMeta(pol || ref || 'Sergio Mattarella', { prevArea });
  return { ...meta, partyObj: null };
}

export function classifyPersonAlignment5(polOrName, areaHint = '') {
  const rawName = typeof polOrName === 'object' ? (polOrName?.name || '') : String(polOrName || '');
  if (/mattarella/i.test(rawName)) return 'Centrosinistra';
  const pol = (typeof polOrName === 'object' && polOrName?.id)
    ? polOrName
    : (POLITICIANS.find(x => normPolName(x.name) === normPolName(rawName)) || null);
  if (pol) {
    const pid = getEffectivePoliticianPartyId(pol);
    const pt = (game.parties || []).find(x => x.id === pid);
    if (pt && pt.id !== 'ind' && pt.id !== 'tech') {
      const sc = getPartyIdeoScore(pt);
      if (sc < 0.80) return 'Sinistra';
      if (sc < 1.72) return 'Centrosinistra';
      if (sc <= 2.28) return 'Centro';
      if (sc <= 3.42) return 'Centrodestra';
      return 'Destra';
    }
    const comp = getPoliticianCurrentCompass(pol);
    if (comp && Number.isFinite(comp.ideoScore)) {
      const sc = comp.ideoScore;
      if (sc < 0.80) return 'Sinistra';
      if (sc < 1.75) return 'Centrosinistra';
      if (sc <= 2.25) return 'Centro';
      if (sc <= 3.42) return 'Centrodestra';
      return 'Destra';
    }
    if (comp && Number.isFinite(comp.economic) && Number.isFinite(comp.social)) {
      const axis = (comp.economic + comp.social) / 2;
      if (axis <= -0.52) return 'Sinistra';
      if (axis <= -0.18) return 'Centrosinistra';
      if (axis < 0.18) return 'Centro';
      if (axis < 0.52) return 'Centrodestra';
      return 'Destra';
    }
  }
  const low = String(areaHint || '').toLowerCase();
  if (low.includes('sinistra radicale') || low.includes('estrema sinistra')) return 'Sinistra';
  if (low.includes('centrosinistra') || low.includes('progressist')) return 'Centrosinistra';
  if (low.includes('centrodestra') || low.includes('conservator')) return 'Centrodestra';
  if (low.includes('destra')) return 'Destra';
  if (low.includes('sinistra')) return 'Sinistra';
  return 'Centro';
}

export function isActingPresidentSupplente(pres = game.president) {
  return Boolean(pres && (pres.isSupplente === true || /supplen/i.test(String(pres.area || ''))));
}

export function getPersonPresidentialTermsServed(polOrName) {
  const rawName = (polOrName && typeof polOrName === 'object') ? (polOrName.name || polOrName.id || '') : (polOrName || '');
  const cleanName = cleanPolDisplayName(rawName);
  const targetNorm = normPolName(cleanName);
  if (!targetNorm) return 0;
  const basePrior = targetNorm === 'sergio mattarella' ? 2 : 0;
  const histCount = (Array.isArray(game.presidentHistory) ? game.presidentHistory : []).filter(entry => {
    if (!entry || entry.isSupplente || /supplen/i.test(String(entry.alignment || ''))) return false;
    return normPolName(entry.name) === targetNorm;
  }).length;
  let total = basePrior + histCount;
  if (game.president && !isActingPresidentSupplente(game.president) && normPolName(game.president.name) === targetNorm) {
    const hasActiveHist = (Array.isArray(game.presidentHistory) ? game.presidentHistory : []).some(entry => entry && !entry.isSupplente && normPolName(entry.name) === targetNorm);
    if (!hasActiveHist) {
      total = Math.max(total, Number(game.president.termsServed) || 1);
    }
  }
  return total;
}

export function registerNewPresidentTerm({ name, area = '', termNumber = null, isSupplente = false }) {
  if (isSupplente || /supplen/i.test(String(area || ''))) return;
  const cleanName = cleanPolDisplayName(name || game.president?.name || 'Presidente');
  const surname = extractItalianSurname(cleanName);
  const dateStr = fmtDate(game.date);
  if (!Array.isArray(game.presidentHistory)) game.presidentHistory = [];
  if (game.presidentHistory.length > 0) {
    const prev = game.presidentHistory[game.presidentHistory.length - 1];
    if (prev && !prev.endDateStr) prev.endDateStr = dateStr;
  }
  const priorTerms = getPersonPresidentialTermsServed(cleanName);
  const term = Number.isFinite(Number(termNumber)) && Number(termNumber) >= 1
    ? Number(termNumber)
    : (priorTerms + 1);
  const presMeta = getPresidentIdeologyMeta(cleanName);
  const alignment = presMeta?.fullLabel || area || 'Indipendente di Centro';
  game.presidentHistory.push({
    name: cleanName,
    surname,
    alignment,
    term,
    startDateStr: dateStr,
    endDateStr: null
  });
}

export function formatCabinetOfficialName(premierLabel, num) {
  const rom = toRomanNumeral(num);
  return rom ? `Governo ${premierLabel} ${rom}` : `Governo ${premierLabel}`;
}

export function markCurrentCabinetCollapsed(reason = 'Crisi di governo') {
  game._pendingGovEndReason = reason;
  if (Array.isArray(game.governmentHistory) && game.governmentHistory.length > 0) {
    const openRec = game.governmentHistory[game.governmentHistory.length - 1];
    if (openRec && !openRec.endReason) openRec.endReason = reason;
  }
}

export function registerNewSwornCabinet({ pmName, pmPolId = null, kind = 'political', coalName = '', partyShorts = [] }) {
  const cleanName = cleanPolDisplayName(pmName || game.currentPM || 'N/D');
  const dateStr = fmtDate(game.date);
  if (!Array.isArray(game.governmentHistory)) game.governmentHistory = [];
  if (game.governmentHistory.length > 0) {
    const prev = game.governmentHistory[game.governmentHistory.length - 1];
    if (prev && prev.endTurn === null) {
      prev.endTurn = game.turn || 1;
      prev.endDateStr = dateStr;
      prev.endReason = game._pendingGovEndReason || prev.endReason || 'Giuramento nuovo Esecutivo';
    }
  }
  game._pendingGovEndReason = null;
  game.currentGovCaretaker = null;

  advanceGovernmentIndexOnNewCabinet(cleanName);
  if (!game.premierCabinetCounts || typeof game.premierCabinetCounts !== 'object') {
    game.premierCabinetCounts = { ...HISTORICAL_PREMIER_PREGAME_COUNTS, meloni_p: 1 };
  }
  const personKey = resolvePremierPersonKey(pmPolId || cleanName);
  const num = (Number(game.premierCabinetCounts[personKey]) || 0) + 1;
  game.premierCabinetCounts[personKey] = num;

  const label = resolveDisambiguatedPremierLabel(personKey, cleanName);
  const govName = formatCabinetOfficialName(label, num);
  game.currentGovName = govName;
  game.currentGovNumberForPM = num;

  const govPartiesLive = (game.parties || []).filter(pt => pt && pt.inGov && (pt.seats || 0) > 0);
  const alignment5 = classifyGovernmentAlignment5(govPartiesLive, { isTechnicalGov: kind.startsWith('technical') });
  game.currentGovAlignment5 = alignment5;
  const rec = {
    govIndex: Number(game.governmentIndex) || 1,
    name: govName,
    pmId: personKey,
    pmName: cleanName,
    cabinetNumber: num,
    kind,
    alignment5,
    coalName: coalName || (kind.startsWith('technical') ? 'Tecnico / Unità Nazionale' : getCoalName(game.currentGovCoalId)),
    partyShorts: Array.isArray(partyShorts) ? [...partyShorts] : [],
    startTurn: game.turn || 1,
    startDateStr: dateStr,
    endTurn: null,
    endDateStr: null,
    endReason: null
  };
  game.governmentHistory.push(rec);
  if (game.governmentHistory.length > 120) game.governmentHistory.shift();
  return rec;
}

export function getCurrentGovernmentAlignment5() {
  const allowed = new Set(['Sinistra', 'Centrosinistra', 'Centro', 'Centrodestra', 'Destra']);
  if (Array.isArray(game.governmentHistory) && game.governmentHistory.length > 0) {
    for (let i = game.governmentHistory.length - 1; i >= 0; i--) {
      const gr = game.governmentHistory[i];
      if (gr && (gr.endTurn === null || gr.endTurn === undefined) && allowed.has(gr.alignment5)) {
        game.currentGovAlignment5 = gr.alignment5;
        return gr.alignment5;
      }
    }
  }
  if (allowed.has(game.currentGovAlignment5)) return game.currentGovAlignment5;
  const govPartiesLive = (game.parties || []).filter(pt => pt && pt.inGov && (pt.seats || 0) > 0);
  const computed = classifyGovernmentAlignment5(govPartiesLive, { isTechnicalGov: Boolean(game.isTechnicalGov) });
  game.currentGovAlignment5 = computed;
  if (Array.isArray(game.governmentHistory) && game.governmentHistory.length > 0) {
    const cur = game.governmentHistory[game.governmentHistory.length - 1];
    if (cur && (cur.endTurn === null || cur.endTurn === undefined)) cur.alignment5 = computed;
  }
  return computed;
}

export function getCurrentGovernmentDisplayLabel(opts = {}) {
  const base = game.currentGovName || `Governo ${extractItalianSurname(game.currentPM || 'Meloni')}`;
  if (opts.withStatus && game.currentGovCaretaker?.regentName) {
    return `${base} (Affari Correnti — Reggente ${game.currentGovCaretaker.regentName})`;
  }
  if (opts.withKind && game.isTechnicalGov && !game.currentGovCaretaker) {
    return `${base} (${game.techGovMode === 'pure_tech' ? 'Tecnico' : 'Unità Nazionale'})`;
  }
  return base;
}

// =========================================================================
// FLUSSO EVENTI, DECISIONI PENDENTI E GUARDIA ANTI-DUPLICATO (1.9.9.1)
// =========================================================================
let _pendingDecisionReopenHandler = null;

export function setPendingDecisionReopenHandler(fn) {
  _pendingDecisionReopenHandler = (typeof fn === 'function') ? fn : null;
}

export function getPendingDecisionReopenHandler() {
  return _pendingDecisionReopenHandler;
}

export function markEventResolved(eventKey) {
  if (!eventKey) return;
  if (!(game.resolvedEventKeys instanceof Set)) {
    game.resolvedEventKeys = new Set(Array.isArray(game.resolvedEventKeys) ? game.resolvedEventKeys : []);
  }
  game.resolvedEventKeys.add(String(eventKey));
}

export function isEventResolved(eventKey) {
  if (!eventKey) return false;
  if (game.resolvedEventKeys instanceof Set) return game.resolvedEventKeys.has(String(eventKey));
  if (Array.isArray(game.resolvedEventKeys)) return game.resolvedEventKeys.includes(String(eventKey));
  return false;
}

export function setPendingDecision(dec, reopenHandler = null) {
  if (!dec || !dec.reopenType) {
    game.pendingDecision = null;
    _pendingDecisionReopenHandler = null;
    return null;
  }
  const key = dec.key ? String(dec.key) : `${dec.reopenType}:${game.turn}`;
  game.pendingDecision = {
    key,
    title: String(dec.title || 'Decisione istituzionale'),
    reopenType: String(dec.reopenType),
    payload: dec.payload && typeof dec.payload === 'object' ? dec.payload : {},
    turn: Number.isFinite(Number(dec.turn)) ? Number(dec.turn) : (game.turn || 1),
    dateIso: dec.dateIso || (game.date instanceof Date && !isNaN(game.date.getTime()) ? game.date.toISOString() : null)
  };
  if (typeof reopenHandler === 'function') {
    _pendingDecisionReopenHandler = reopenHandler;
  }
  return game.pendingDecision;
}

export function clearPendingDecision(markResolvedKey = null) {
  const prevKey = game.pendingDecision?.key || null;
  if (markResolvedKey) {
    markEventResolved(markResolvedKey);
  } else if (prevKey) {
    markEventResolved(prevKey);
  }
  game.pendingDecision = null;
  _pendingDecisionReopenHandler = null;
}

export function hasPendingDecision() {
  return Boolean(game.pendingDecision && game.pendingDecision.reopenType);
}

// =========================================================================
// STORICO MANDATI REGIONALI PER PERSONA E REGIONE (LIMITE 2 MANDATI — 1.9.9.1)
// =========================================================================
export function recordRegionalTermForPerson(personNameOrObj, regId, termCount = 1) {
  if (!personNameOrObj || !regId) return 0;
  const rawName = (typeof personNameOrObj === 'object') ? personNameOrObj.name : String(personNameOrObj);
  const pNorm = normPolName(rawName);
  if (!pNorm) return 0;
  if (!game.regionalTermsHistory || typeof game.regionalTermsHistory !== 'object') {
    game.regionalTermsHistory = {};
  }
  const key = `${regId}|${pNorm}`;
  const prev = Number(game.regionalTermsHistory[key]) || 0;
  const next = Math.max(prev, Number(termCount) || 1);
  game.regionalTermsHistory[key] = next;
  return next;
}

export function getRegionalTermsServedByPerson(personNameOrObj, regId) {
  if (!personNameOrObj || !regId) return 0;
  const isObj = typeof personNameOrObj === 'object';
  const polObj = isObj
    ? (POLITICIANS.find(x => (personNameOrObj.id && x.id === personNameOrObj.id) || (personNameOrObj.polId && x.id === personNameOrObj.polId) || normPolName(x.name) === normPolName(personNameOrObj.name)) || personNameOrObj)
    : getPoliticianById(personNameOrObj);
  const cId = polObj?.id || (isObj ? (personNameOrObj.id || personNameOrObj.polId || null) : null);
  const cNorm = normPolName(isObj ? personNameOrObj.name : (polObj?.name || personNameOrObj));
  if (!cNorm) return 0;

  let maxTerms = 0;

  // 1. Registro persistente game.regionalTermsHistory
  const key = `${regId}|${cNorm}`;
  if (game.regionalTermsHistory && Number.isFinite(Number(game.regionalTermsHistory[key]))) {
    maxTerms = Math.max(maxTerms, Number(game.regionalTermsHistory[key]));
  }

  // 2. Governatore attuale o termLimitedPol in game.governors[regId]
  const gov = game.governors?.[regId];
  if (gov) {
    const isInc = Boolean((cId && gov.polId && cId === gov.polId) || (gov.name && normPolName(gov.name) === cNorm));
    if (isInc) {
      maxTerms = Math.max(maxTerms, Number(gov.termsServed) || 1);
    }
    const isTermLim = Boolean((cId && gov.termLimitedPolId && cId === gov.termLimitedPolId) || (gov.termLimitedPolNorm && gov.termLimitedPolNorm === cNorm));
    if (isTermLim) {
      maxTerms = Math.max(maxTerms, 2);
    }
  }

  // 3. Governatore iniziale (es. presidenti già al 2° mandato a inizio partita)
  const initGov = INITIAL_GOVERNORS?.[regId];
  if (initGov) {
    const isInit = Boolean((cId && initGov.polId && cId === initGov.polId) || (initGov.name && normPolName(initGov.name) === cNorm));
    if (isInit && Number(initGov.termsServed) >= 2) {
      maxTerms = Math.max(maxTerms, Number(initGov.termsServed));
    }
  }

  // 4. Fallback da storico biografico per salvataggi pre-1.9.9.1 (2 mandati già completati in quella regione)
  if (maxTerms < 2) {
    const histSources = [
      ...(Array.isArray(polObj?.history) ? polObj.history : []),
      ...(isPlayerPolitician(polObj || personNameOrObj) && Array.isArray(game.leader?.history) ? game.leader.history : []),
      ...(cId && Array.isArray(game.politicianHistoryMap?.[cId]) ? game.politicianHistoryMap[cId] : [])
    ];
    const targetKey = `governor:${String(regId).toLowerCase()}`;
    const spans = [];
    for (const raw of histSources) {
      const str = String(raw || '').trim();
      if (!str) continue;
      if (resolveCanonicalCareerEntry(str, cId).key !== targetKey) continue;
      const mRange = str.match(/\((\d{4})[–-](\d{4})\)$/);
      const mOn = str.match(/\(Dal\s+(\d{4})\)$/i);
      if (mRange) {
        const s = parseInt(mRange[1], 10);
        const e = parseInt(mRange[2], 10);
        if (!spans.some(sp => sp.s === s && sp.e === e)) spans.push({ s, e });
      } else if (mOn) {
        const s = parseInt(mOn[1], 10);
        const e = game.date instanceof Date ? game.date.getFullYear() : 2026;
        if (!spans.some(sp => sp.s === s && sp.e === e)) spans.push({ s, e });
      }
    }
    if (spans.length >= 2) {
      maxTerms = Math.max(maxTerms, 2);
    } else if (spans.length === 1 && (spans[0].e - spans[0].s) >= 9) {
      maxTerms = Math.max(maxTerms, 2);
    }
  }

  return maxTerms;
}

export function syncRegionalTermsHistoryFromState() {
  if (!game.regionalTermsHistory || typeof game.regionalTermsHistory !== 'object') {
    game.regionalTermsHistory = {};
  }
  for (const [regId, initGov] of Object.entries(INITIAL_GOVERNORS || {})) {
    if (initGov?.name && Number(initGov.termsServed) >= 1) {
      recordRegionalTermForPerson(initGov.name, regId, Number(initGov.termsServed));
    }
  }
  for (const [regId, gov] of Object.entries(game.governors || {})) {
    if (gov?.name && Number(gov.termsServed) >= 1) {
      recordRegionalTermForPerson(gov.name, regId, Number(gov.termsServed));
    }
    if (gov?.termLimitedPolNorm) {
      const key = `${regId}|${gov.termLimitedPolNorm}`;
      game.regionalTermsHistory[key] = Math.max(Number(game.regionalTermsHistory[key]) || 0, 2);
    }
  }
}

/* =====================================================================
   1.10.1 — FONDAMENTA EDITORIALI: FORMATI BREVI REFERENDUM (TUTTI I CANALI)
   ===================================================================== */
export const REFERENDUM_COPY_BY_LAW = {
  law_cannabis: {
    questions: {
      0: 'Legalizzare la cannabis?',
      1: 'Tornare alla cannabis illegale ma depenalizzata?',
      2: 'Introdurre la tolleranza zero sulla cannabis?'
    },
    states: {
      0: 'La cannabis diventa legale',
      1: 'Resta illegale ma depenalizzata',
      2: 'Carcere anche per uso personale'
    },
    keepStates: {
      0: 'Resta legale',
      1: 'Resta vietata (uso personale depenalizzato)',
      2: 'Resta la tolleranza zero'
    }
  },
  law_marriage: {
    questions: {
      0: 'Introdurre matrimonio egualitario e adozioni?',
      1: 'Mantenere solo le unioni civili?',
      2: 'Abolire le unioni civili?'
    },
    states: {
      0: 'Matrimonio egualitario e adozioni legali',
      1: 'Solo unioni civili senza adozioni',
      2: 'Unioni civili abolite'
    },
    keepStates: {
      0: 'Resta il matrimonio egualitario',
      1: 'Restano solo le unioni civili',
      2: 'Restano abolite le unioni civili'
    }
  },
  law_eutanasia: {
    questions: {
      0: 'Legalizzare l’eutanasia?',
      1: 'Limitare il fine vita alle regole della Consulta?',
      2: 'Vietare del tutto l’eutanasia?'
    },
    states: {
      0: 'L’eutanasia diventa legale',
      1: 'Solo casi ammessi dalla Corte Costituzionale',
      2: 'Divieto penale assoluto'
    },
    keepStates: {
      0: 'Resta legale',
      1: 'Restano le regole attuali della Consulta',
      2: 'Resta vietata'
    }
  },
  law_weapons: {
    questions: {
      0: 'Restringere il porto d’armi privato?',
      1: 'Tornare al porto d’armi regolamentato?',
      2: 'Liberalizzare il porto d’armi e la difesa privata?'
    },
    states: {
      0: 'Stretta severa sulle armi private',
      1: 'Porto d’armi regolamentato',
      2: 'Porto d’armi libero e difesa allargata'
    },
    keepStates: {
      0: 'Restano i limiti severi',
      1: 'Restano le regole attuali sulle armi',
      2: 'Resta il porto d’armi libero'
    }
  },
  law_citizenship: {
    questions: {
      0: 'Introdurre lo Ius Soli e la cittadinanza in 5 anni?',
      1: 'Tornare alla cittadinanza dopo 10 anni?',
      2: 'Portare la cittadinanza a 15 anni con revoca?'
    },
    states: {
      0: 'Cittadinanza dopo 5 anni o nascita/scuola in Italia',
      1: 'Cittadinanza dopo 10 anni di residenza',
      2: '15 anni di residenza e revoca possibile'
    },
    keepStates: {
      0: 'Resta lo Ius Soli / 5 anni',
      1: 'Restano i 10 anni attuali',
      2: 'Resta la stretta a 15 anni'
    }
  },
  law_minwage: {
    questions: {
      0: 'Introdurre il salario minimo a 10 €/ora?',
      1: 'Abolire il salario minimo legale?'
    },
    states: {
      0: 'Salario minimo legale a 10 €/ora',
      1: 'Solo contratti collettivi nazionali'
    },
    keepStates: {
      0: 'Resta il salario minimo a 10 €/ora',
      1: 'Restano solo i contratti collettivi'
    }
  },
  law_nuclear: {
    questions: {
      0: 'Vietare di nuovo il nucleare in Italia?',
      1: 'Costruire centrali nucleari in Italia?'
    },
    states: {
      0: 'Stop alle centrali nucleari',
      1: 'Via libera ai nuovi reattori nucleari'
    },
    keepStates: {
      0: 'Resta vietato',
      1: 'Il piano nucleare prosegue'
    }
  },
  law_gpa: {
    questions: {
      0: 'Legalizzare la maternità surrogata solidale?',
      1: 'Tornare al divieto solo in Italia sulla surrogata?',
      2: 'Rendere la surrogata reato anche all’estero?'
    },
    states: {
      0: 'Maternità surrogata solidale legale',
      1: 'Vietata solo in Italia',
      2: 'Reato punibile anche all’estero'
    },
    keepStates: {
      0: 'Resta legale in forma solidale',
      1: 'Resta vietata solo in Italia',
      2: 'Resta reato universale'
    }
  },
  law_prostitution: {
    questions: {
      0: 'Mantenere la legge Merlin sulle case chiuse?',
      1: 'Riaprire e tassare le case chiuse?',
      2: 'Multare e punire i clienti della prostituzione?'
    },
    states: {
      0: 'Case chiuse vietate, attività non reato',
      1: 'Case chiuse legali e tassate',
      2: 'Reato e multe per i clienti'
    },
    keepStates: {
      0: 'Resta la legge Merlin',
      1: 'Restano legali le case chiuse',
      2: 'Resta il modello proibizionista'
    }
  },
  law_abortion: {
    questions: {
      0: 'Potenziare la 194 con obbligo di non obiettori?',
      1: 'Tornare alla legge 194 attuale?',
      2: 'Restringere l’accesso all’aborto?'
    },
    states: {
      0: 'Obbligo di medici non obiettori negli ospedali',
      1: 'Aborto legale entro 90 giorni con obiezione',
      2: 'Forte stretta sull’aborto'
    },
    keepStates: {
      0: 'Resta la 194 potenziata',
      1: 'Resta la legge 194 attuale',
      2: 'Restano le restrizioni sull’aborto'
    }
  },
  law_41bis: {
    questions: {
      0: 'Superare l’ergastolo ostativo?',
      1: 'Blindare 41-bis ed ergastolo ostativo?'
    },
    states: {
      0: 'Riforma garantista dell’ergastolo ostativo',
      1: '41-bis ed ergastolo ostativo confermati'
    },
    keepStates: {
      0: 'Resta la riforma garantista',
      1: 'Restano 41-bis ed ergastolo ostativo'
    }
  },
  law_autonomy: {
    questions: {
      0: 'Abrogare l’autonomia differenziata?',
      1: 'Mantenere l’autonomia con vincoli sui LEP?',
      2: 'Passare al federalismo fiscale pieno?'
    },
    states: {
      0: 'Autonomia abrogata e fondo per il Sud',
      1: 'Autonomia con livelli essenziali garantiti',
      2: '23 materie e gettito fiscale alle Regioni'
    },
    keepStates: {
      0: 'Resta lo Stato unitario',
      1: 'Resta la legge attuale con vincoli LEP',
      2: 'Resta il federalismo fiscale pieno'
    }
  },
  law_magistrates: {
    questions: {
      0: 'Mantenere la carriera unica dei magistrati?',
      1: 'Separare le carriere di PM e giudici?'
    },
    states: {
      0: 'Carriera unica e CSM unico',
      1: 'Carriere separate e doppio CSM a sorteggio'
    },
    keepStates: {
      0: 'Resta la carriera unica',
      1: 'Restano le carriere separate'
    }
  },
  law_rdc: {
    questions: {
      0: 'Ripristinare il Reddito di Cittadinanza?',
      1: 'Sostituire il RdC con l’Assegno di Inclusione?'
    },
    states: {
      0: 'Torna il Reddito di Cittadinanza universale',
      1: 'Sussidio solo per fragili e non occupabili'
    },
    keepStates: {
      0: 'Resta il Reddito di Cittadinanza',
      1: 'Resta l’Assegno di Inclusione'
    }
  },
  law_wealth_tax: {
    questions: {
      0: 'Introdurre la patrimoniale del 2% sopra 1 milione?',
      1: 'Tornare all’IRPEF a 3 aliquote?',
      2: 'Introdurre la Flat Tax al 15% per tutti?'
    },
    states: {
      0: 'Patrimoniale 2% oltre 1 milione di euro',
      1: 'IRPEF a 3 aliquote e flat tax fino a 85.000 €',
      2: 'Tassa piatta al 15% per tutti'
    },
    keepStates: {
      0: 'Resta la patrimoniale',
      1: 'Resta l’IRPEF attuale',
      2: 'Resta la Flat Tax al 15%'
    }
  },
  law_greendeal: {
    questions: {
      0: 'Confermare lo stop alle auto benzina/diesel nel 2035?',
      1: 'Chiedere una deroga italiana al Green Deal UE?'
    },
    states: {
      0: 'Stop motori termici dal 2035',
      1: 'Deroga nazionale con biocarburanti'
    },
    keepStates: {
      0: 'Resta lo stop UE al 2035',
      1: 'Resta la deroga nazionale'
    }
  },
  law_jus_scholae: {
    questions: {
      0: 'Introdurre lo Ius Scholae dopo 5 anni di scuola?',
      1: 'Mantenere la cittadinanza a 18 anni per i nati in Italia?',
      2: 'Inasprire la naturalizzazione a 12 anni?'
    },
    states: {
      0: 'Cittadinanza ai minori dopo 5 anni di scuola',
      1: 'Richiesta a 18 anni per chi nasce in Italia',
      2: '12 anni, esame B2 e soglia di reddito'
    },
    keepStates: {
      0: 'Resta lo Ius Scholae',
      1: 'Resta la legge attuale',
      2: 'Resta la stretta a 12 anni'
    }
  },
  law_short_week: {
    questions: {
      0: 'Incentivare la settimana lavorativa di 36 ore?',
      1: 'Tornare alle 40 ore ordinarie?',
      2: 'Detassare gli straordinari con orari flessibili?'
    },
    states: {
      0: 'Settimana corta a 36 ore con incentivi',
      1: 'Orario ordinario a 40 ore',
      2: 'Flessibilità aziendale e straordinari detassati'
    },
    keepStates: {
      0: 'Resta la settimana corta',
      1: 'Restano le 40 ore',
      2: 'Resta la flessibilità aziendale'
    }
  },
  law_public_health: {
    questions: {
      0: 'Ridurre la sanità privata convenzionata e assumere nel SSN?',
      1: 'Mantenere il sistema sanitario misto attuale?',
      2: 'Equiparare sanità pubblica e privata con detrazioni?'
    },
    states: {
      0: 'Tetto al privato e piano assunzioni SSN',
      1: 'Sistema misto pubblico e convenzionato',
      2: 'Parità pubblico-privato e polizze detraibili'
    },
    keepStates: {
      0: 'Resta il tetto al privato',
      1: 'Resta il sistema misto',
      2: 'Resta la parità pubblico-privato'
    }
  },
  law_rai_reform: {
    questions: {
      0: 'Rendere la RAI indipendente dai partiti?',
      1: 'Mantenere la governance RAI e il canone attuale?',
      2: 'Abolire il canone RAI e privatizzare una rete?'
    },
    states: {
      0: 'Fondazione RAI indipendente stile BBC',
      1: 'Nomine parlamentari e canone in bolletta',
      2: 'Via il canone e privatizzazione di una rete'
    },
    keepStates: {
      0: 'Resta la RAI indipendente',
      1: 'Resta la RAI attuale',
      2: 'Resta la RAI senza canone'
    }
  },
  law_beach_concessions: {
    questions: {
      0: 'Mettere subito a gara le spiagge con 50% di spiagge libere?',
      1: 'Prorogare le concessioni balneari fino al 2027?',
      2: 'Tutelare i gestori balneari storici?'
    },
    states: {
      0: 'Gare immediate e metà spiagge libere',
      1: 'Proroga con indennizzi fino al 2027',
      2: 'Prelazione per i concessionari storici'
    },
    keepStates: {
      0: 'Restano le gare immediate',
      1: 'Resta la proroga al 2027',
      2: 'Resta la tutela dei gestori storici'
    }
  },
  law_voting_age_16: {
    questions: {
      0: 'Dare il voto ai sedicenni e ai fuorisede?',
      1: 'Mantenere il voto a 18 anni con prova fuorisede?',
      2: 'Limitare il voto ai 18 anni nel comune di residenza?'
    },
    states: {
      0: 'Voto a 16 anni e voto digitale/fuorisede',
      1: 'Voto a 18 anni con sperimentazione fuorisede',
      2: 'Voto solo a 18 anni nel comune di residenza'
    },
    keepStates: {
      0: 'Resta il voto ai 16enni',
      1: 'Resta il voto a 18 anni con prova fuorisede',
      2: 'Resta il voto solo in residenza'
    }
  }
};

function capitalizeSentenceStart(str) {
  const s = String(str ?? '').trim();
  if (!s) return s;
  return /^[a-zàèéìòù]/.test(s) ? (s[0].toUpperCase() + s.slice(1)) : s;
}

export function buildReferendumShortMeta(ref, lawStates = null) {
  if (!ref) return { question: 'Referendum popolare', yesOutcome: 'Approva la proposta', noOutcome: 'Resta tutto invariato' };
  if (ref.shortQuestion && ref.yesOutcome && ref.noOutcome) {
    return {
      question: capitalizeSentenceStart(ref.shortQuestion),
      yesOutcome: capitalizeSentenceStart(ref.yesOutcome),
      noOutcome: capitalizeSentenceStart(ref.noOutcome)
    };
  }
  if (ref.kind === 'treaty') {
    if (ref.treatyType === 'eu') {
      return {
        question: 'Uscire dall’Unione Europea?',
        yesOutcome: 'L’Italia lascia UE ed euro',
        noOutcome: 'L’Italia resta nell’UE'
      };
    }
    if (ref.treatyType === 'nato') {
      return {
        question: 'Uscire dalla NATO?',
        yesOutcome: 'L’Italia lascia la NATO e diventa neutrale',
        noOutcome: 'L’Italia resta nella NATO'
      };
    }
  }
  const copy = ref.lawId ? REFERENDUM_COPY_BY_LAW[ref.lawId] : null;
  if (copy) {
    const tIdx = Number(ref.targetIdx);
    const statesMap = lawStates || (typeof game !== 'undefined' ? game.lawStates : null) || {};
    const curIdx = Number.isFinite(Number(ref.currentIdx)) ? Number(ref.currentIdx) : Number(statesMap[ref.lawId]);
    const question = copy.questions[tIdx] || `Cambiare le regole su ${String(ref.title || '').replace(/^Referendum\s+Popolare\s+su\s+/i, '').replace(/^\d+\.\s*/, '')}?`;
    const yesOutcome = capitalizeSentenceStart(copy.states[tIdx] || String(ref.targetLabel || 'Approva la riforma').slice(0, 60));
    const noOutcome = capitalizeSentenceStart((Number.isFinite(curIdx) && copy.keepStates[curIdx]) ? copy.keepStates[curIdx] : 'Resta la legge attuale');
    return { question, yesOutcome, noOutcome };
  }
  const cleanTitle = String(ref.title || 'Referendum popolare')
    .replace(/^Referendum\s+(?:Popolare\s+)?su\s+/i, '')
    .replace(/^\d+\.\s*/, '')
    .trim();
  const cleanTarget = capitalizeSentenceStart(String(ref.targetLabel || 'Approva la proposta').replace(/\s*\([^)]*\)/g, '').trim());
  return {
    question: capitalizeSentenceStart(cleanTitle.endsWith('?') ? cleanTitle : `${cleanTitle}?`),
    yesOutcome: cleanTarget.length > 52 ? cleanTarget.slice(0, 49) + '…' : cleanTarget,
    noOutcome: 'Resta la situazione attuale'
  };
}

export function formatReferendumRibbon(ref, lawStates = null) {
  if (!ref) return '';
  const meta = buildReferendumShortMeta(ref, lawStates);
  const days = Math.max(0, Math.round(Number(ref.daysLeft ?? 0)));
  const daysTxt = days === 1 ? '1 giorno' : `${days} giorni`;
  const yesPct = Math.round(Number(ref.yesPct ?? 50));
  return `Referendum: ${meta.question} · SÌ = ${meta.yesOutcome} · NO = ${meta.noOutcome} · Urne tra ${daysTxt} · SÌ ${yesPct}%`;
}

// =========================================================================
// TETTO PATRIMONIALE PERSONALE € 500.000 (1.14 — GRUPPO 6)
// =========================================================================
export const MAX_PERSONAL_FUNDS_K = 500;

export function enforceFundsCap(opts = {}) {
  const raw = Number(game.funds);
  const before = Number.isFinite(raw) ? raw : 0;
  const rounded = Math.round(before);
  const overflow = Math.max(0, rounded - MAX_PERSONAL_FUNDS_K);
  game.funds = Math.max(0, Math.min(MAX_PERSONAL_FUNDS_K, rounded));
  if (game.funds < MAX_PERSONAL_FUNDS_K - 20) {
    game._fundsCapNotified = false;
  }
  if (!opts.silent && overflow > 0) {
    const feed = opts.feedFn || (typeof globalThis !== 'undefined' ? globalThis.addFeed : null);
    if (typeof feed === 'function' && !game._fundsCapNotified) {
      game._fundsCapNotified = true;
      feed(`💶 <strong>Tetto patrimoniale di € 500.000 raggiunto:</strong> eccedenza di <strong>€ ${overflow}k</strong> assorbita da spese correnti e tenore di vita.`);
    }
  }
  return {
    before,
    after: game.funds,
    overflow,
    hitCap: overflow > 0 || game.funds >= MAX_PERSONAL_FUNDS_K
  };
}

export function applyFundsDelta(deltaK, opts = {}) {
  const beforeRaw = Number(game.funds);
  const before = Number.isFinite(beforeRaw) ? beforeRaw : 0;
  const delta = Number(deltaK) || 0;
  const rawNext = before + delta;
  const roundedNext = Math.round(rawNext);
  const after = Math.max(0, Math.min(MAX_PERSONAL_FUNDS_K, roundedNext));
  const overflow = delta > 0 ? Math.max(0, roundedNext - MAX_PERSONAL_FUNDS_K) : 0;
  game.funds = after;

  if (after < MAX_PERSONAL_FUNDS_K - 20) {
    game._fundsCapNotified = false;
  }

  if (delta > 0 && overflow > 0) {
    const shouldNotify = Boolean(opts.notifyOnCap) || !game._fundsCapNotified;
    if (shouldNotify && !opts.silent) {
      game._fundsCapNotified = true;
      const feed = opts.feedFn || (typeof globalThis !== 'undefined' ? globalThis.addFeed : null);
      if (typeof feed === 'function') {
        const src = opts.source ? ` (${opts.source})` : '';
        feed(`💶 <strong>Tetto patrimoniale di € 500.000 raggiunto${src}:</strong> eccedenza di <strong>€ ${overflow}k</strong> assorbita da spese correnti e tenore di vita.`);
      }
    }
  }

  return {
    before,
    after,
    applied: after - before,
    overflow
  };
}

