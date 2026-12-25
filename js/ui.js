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
  getAlignmentMeta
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
  normPolName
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
const ALL_WINDOW_IDS = ['tCareer','tComm','tProg','tLaws','tCoal','tMin','tGov','tForeign','tMap','tParl','tDash'];
const _lastNumMap = new Map();
const _activeTweens = new Map();
let _rafId = 0;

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
  if (!_lastNumMap.has(key) || Math.abs(_lastNumMap.get(key) - targetNum) < 0.001) {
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
  return `<span class="pol-click-link" style="cursor:pointer; text-decoration:underline; text-decoration-color:rgba(253,224,71,0.45); text-underline-offset:2px; ${extraStyle}" onclick="event.stopPropagation();openPoliticianCardModal('${safeArg}')" title="Clicca per aprire la Scheda Biografica e la Bussola 2D di ${raw.replace(/"/g, '&quot;')}">${lbl}</span>`;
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

export function applyPresetPreview() {
      const id = document.getElementById('selRealPolitician').value;
      const pr = PRESET_POLITICIANS.find(x => x.id === id) || PRESET_POLITICIANS[0];
      if (pr.partyId !== 'ind' && pr.role !== 'president') {
        setSelectedStartPartyIdState(pr.partyId);
        document.body.classList.remove('theme-ind');
      } else {
        document.body.classList.add('theme-ind');
      }
      const roleTxt = pr.role === 'president'
        ? '🏛️ Presidente della Repubblica in carica (Quirinale)'
        : (pr.role === 'secretary'
          ? '👑 Segretario / Leader Nazionale in carica'
          : (pr.role === 'member'
            ? '⚔️ Governatore / Capocorrente interno (Può sfidare il Segretario al Congresso!)'
            : '📄 Personalità Indipendente della Repubblica (Tema Bianco)'));
      document.getElementById('presetInfoCard').innerHTML = `
        <h4 style="color:var(--party-readable);">${pr.name} (${pr.age} anni • ${pr.region})</h4>
        <div style="font-size:11px; color:var(--muted); font-weight:700; margin-bottom:4px;">${roleTxt} • Orientamento: ${getIdeoLabel(pr.ideo)}</div>
        <p>${pr.desc}</p>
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
        const matchPol = PRESET_POLITICIANS.find(x => x.partyId === partyId && x.role === 'secretary')
          || PRESET_POLITICIANS.find(x => x.partyId === partyId);
        const selEl = document.getElementById('selRealPolitician');
        if (matchPol && selEl) {
          selEl.value = matchPol.id;
          applyPresetPreview();
          return;
        }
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
      document.getElementById('mTag').textContent = "GUIDA UFFICIALE A MONTECITORIO 1.9.1.4";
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
            <h4>🏛️ 4. Quirinale Super Partes, Premier & Cencelli</h4>
            <p>Il <strong>Presidente della Repubblica</strong> è rigorosamente <strong>Super Partes</strong> (puoi sceglierlo tra i protagonisti reali o farti eleggere al Colle da Indipendente &ge; 50 anni). Solo il <strong>Premier incaricato</strong> compone il Governo (15 Ministri bilanciati col Manuale Cencelli D'Hondt e Segretari alleati Vicepremier).</p>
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
          title: "👑 Prestigio Personale e Autorevolezza Istituzionale",
          val: `${game.leader.prestige}%`,
          desc: "Misura la tua reputazione personale presso gli italiani, il Quirinale e le cancellerie internazionali, indipendentemente dal partito.",
          how: "• <strong>A cosa serve:</strong> Pesa nei Congressi di partito, nei Referendum Costituzionali e permette agli <strong>Indipendenti</strong> (con Prestigio >= 72%) di essere chiamati dal Quirinale a guidare un Governo Tecnico!<br>• <strong>Come sale:</strong> Conferenze programmatiche, successi di governo, interventi a Cernobbio e libri-manifesto."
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
      const resetBtn = document.getElementById('btnNavMapReset');
      if (resetBtn) resetBtn.classList.add('on-map');
      if (refresh) renderMapTab();
    }

export function showTab(tabId, btnEl) {
      if (btnEl && btnEl.classList && btnEl.classList.contains('inst-nav-btn') && activeOverlayTab === tabId) {
        closeOverlayWindow();
        return;
      }
      activeOverlayTab = tabId;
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
      const resetBtn = document.getElementById('btnNavMapReset');
      if (resetBtn) resetBtn.classList.remove('on-map');
      updateAllUI();
    }

export function toggleAnsaDrawer(forceState) {
      const dr = document.getElementById('ansaDrawer');
      const btn = document.getElementById('btnAnsaToggle');
      if (!dr) return;
      const shouldOpen = typeof forceState === 'boolean' ? forceState : dr.classList.contains('collapsed');
      dr.classList.toggle('collapsed', !shouldOpen);
      if (btn) btn.classList.toggle('active', shouldOpen);
    }

export function onMapRegionClick(regId) {
      game.selectedMapRegion = regId;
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
      }).sort((a, b) => ((b.clout || b.prestige || 60) + (b.comp || 60)) - ((a.clout || a.prestige || 60) + (a.comp || 60)));
      const shown = filtered.slice(0, 24);
      if (!shown.length) {
        listEl.innerHTML = `<div style="grid-column:1/-1; font-size:12px; color:var(--muted); padding:10px; text-align:center;">Nessun profilo trovato per "${String(queryStr).replace(/</g,'&lt;')}".</div>`;
        return;
      }
      listEl.innerHTML = shown.map(pol => {
        const curPid = (game.politicianPartyMap && game.politicianPartyMap[pol.id]) ? game.politicianPartyMap[pol.id] : pol.partyId;
        const pt = partyById.get(curPid);
        const col = pt ? readablePartyColor(pt.color) : '#94a3b8';
        const short = pt ? pt.short : (curPid === 'tech' ? 'TECN.' : 'IND');
        const safeId = String(pol.id).replace(/'/g, "\\'");
        return `<button type="button" class="albo-pol-card" onclick="openPoliticianCardModal('${safeId}')">
          <span style="width:28px; height:28px; border-radius:50%; border:1.5px solid ${col}; display:inline-flex; align-items:center; justify-content:center; flex-shrink:0;">${pol.gender === 'F' ? '👩‍💼' : '👨‍💼'}</span>
          <span style="min-width:0; flex:1; display:flex; flex-direction:column;">
            <strong style="color:#fff; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${pol.name}</strong>
            <small style="color:var(--muted); font-size:10px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;"><span style="color:${col}; font-weight:800;">${short}</span> • ${pol.region || 'Nazionale'} • ${pol.age || '?'}a</small>
          </span>
        </button>`;
      }).join('');
    }

    /* TAB 1: CARRIERA, 3 CORRENTI INTERNE, CONGRESSI, MORTE PARTITI PERSONALI & INDIPENDENTI (PUNTI 2, 3, 15, BUG FIX 2) */
export function renderCareerTab() {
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
              <button class="btn btn-m" onclick="prisonAction('memoir')">📖 Scrivi "Memoriale Politico da Rebibbia" (20 ⚡ → +5% Prestigio, -120 giorni pena per buona condotta)</button>
              <button class="btn" onclick="prisonAction('appeal')">⚖️ Ricorso in Cassazione / CEDU (€ 25k • 30 ⚡ → Riduce la condanna di 365 giorni)</button>
              <button class="btn btn-w" onclick="prisonAction('pardon')">🕊️ Chiedi la Grazia Presidenziale a ${game.president.name} (40 ⚡ → Scarcerazione immediata se pena &le; 730g)</button>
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
              <button class="btn btn-m" onclick="exileAction('broadcast')">📻 Comizio Clandestino & Streaming Web (15 ⚡ → +4% Prestigio${game.isDictatorship ? ', +8% Rivolta in Italia' : ''})</button>
              <button class="btn" onclick="exileAction('diaspora')">💰 Sostegno Economico della Diaspora (18 ⚡ → +€ 40k)</button>
              <button class="btn btn-w" onclick="exileAction('diplomacy')">🏛️ Udienza Diplomatica col Governo Ospitante (22 ⚡ → +12 Relazione & +5% Prestigio)</button>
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
              Status Attuale: <strong style="color:#38bdf8;">${game.isImprisoned ? `⛓️ Ex-Leader Detenuto a Rebibbia (${game.prisonDaysLeft} giorni alla libertà)` : (game.inExile ? `✈️ Esule politico a ${game.exileHost}` : (isSuperPartesPres ? '👑 Presidente della Repubblica Italiana — Garante Super Partes (Quirinale)' : (isInd ? '📄 Personalità Indipendente (Tema Bianco Istituzionale)' : (isSec ? `👑 Segretario Nazionale di ${p.name} (Congresso nel ${p.nextCongYear||2028})` : `⚔️ Capocorrente interno in ${p.name} (Segretario: ${polLink(p.leader)}, Congresso nel ${p.nextCongYear||2028})`))))}</strong>
            </p>
            <div style="display:grid; grid-template-columns:repeat(3,1fr); gap:6px; background:var(--bg-1); padding:7px; border-radius:6px; font-size:11px; text-align:center; margin-bottom:8px;">
              <div>Prestigio Personale<br><strong style="color:#d8b4fe; font-size:13px;">${game.leader.prestige}%</strong></div>
              <div>${isInd ? 'Autorevolezza Colle' : 'Forza Tua Corrente'}<br><strong style="color:#34d399; font-size:13px;">${game.leader.internalSupport}%</strong></div>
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
                <button class="btn btn-m" onclick="indAction('saggio')">📘 Pubblica Messaggio &amp; Saggio Costituzionale (20 ⚡ → +6% Prestigio)</button>
                <button class="btn" onclick="indAction('cernobbio')">🎙️ Lectio Magistralis Istituzionale (25 ⚡ → +8% Prestigio)</button>
                <div style="width:100%; font-size:11px; color:var(--gold-lt); background:rgba(212,175,55,0.10); border:1px solid var(--gold-bd); border-radius:6px; padding:6px 9px; margin-top:2px;">
                  ⚖️ <strong>Incompatibilità Assoluta ex Art. 84 Cost.:</strong> come Presidente della Repubblica Super Partes non puoi fondare o dirigere partiti politici finché siedi al Quirinale.
                </div>
              </div>
            ` : (isInd ? `
              <div style="display:flex; gap:6px; flex-wrap:wrap;">
                <button class="btn btn-m" onclick="indAction('saggio')">📘 Pubblica Saggio Programmatico (20 ⚡ → +6% Prestigio)</button>
                <button class="btn" onclick="indAction('cernobbio')">🎙️ Relazione al Forum di Cernobbio (25 ⚡ → +8% Prestigio & +€ 40k)</button>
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
            <h4>🏛️ ${isSuperPartesPres ? 'Neutralità Super Partes del Colle del Quirinale' : `Correnti Politiche Interne in ${isInd ? 'Montecitorio' : p.name}`}</h4>
            ${isSuperPartesPres ? `
              <p>In qualità di <strong>Presidente della Repubblica Italiana</strong> rappresenti l'unità nazionale (Art. 87 Cost.) al di sopra delle parti e degli schieramenti. Esercita le prerogative del Colle (Moral Suasion, Rinvio leggi ex Art. 74 Cost., Verifica di fiducia in caso di crisi e Scioglimento delle Camere ex Art. 88 Cost.) nella scheda <em>🪑 Emiciclo &amp; Quirinale</em>.</p>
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
          <h4>${isSuperPartesPres ? '⚖️ Incompatibilità Costituzionale con l’Iscrizione ai Partiti (Art. 84 Cost.)' : '🔄 Passaggio a un Altro Partito & Effetto sui Partiti Personali'}</h4>
          <p>${isSuperPartesPres
            ? 'Finché ricopri l’ufficio di <strong>Presidente della Repubblica Super Partes</strong> non puoi tesserarti o assumere ruoli di corrente nei partiti politici. Puoi comunque cliccare su qualsiasi partito qui sotto per ispezionarne struttura, segreteria, correnti e programma.'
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
                  <div style="display:flex; align-items:center; gap:8px; cursor:pointer;" onclick="openPartyInspectorModal('${target.id}')" title="Clicca per ispezionare struttura, correnti e programma di ${target.name}">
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
                  <div style="font-size:10.5px; color:var(--gold-lt); margin-top:4px;">⚖️ Carica Super Partes (Quirinale)</div>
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


export function renderCommTab() {
      const p = getP(), s = game.commStrategy;
      const isSuperPartesPres = Boolean(game.president.isPlayer && game.stateForm !== 'presidenziale');
      const isInd = (game.partyRole === 'independent' || game.playerPartyId === 'ind' || p?.id === 'ind' || game.partyRole === 'president_rep' || isSuperPartesPres);
      document.getElementById('cComm').innerHTML = `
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
              👑 <strong>Neutralità Comunicativa del Quirinale:</strong> il Presidente della Repubblica non partecipa a campagne elettorali di partito né raccoglie tesseramenti. Usa <em>Monito del Colle &amp; Moral Suasion</em> nella scheda <em>🪑 Emiciclo &amp; Quirinale</em> per parlare alla Nazione.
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
                <button class="btn btn-m" onclick="orgAct('cred')">🏛️ Conferenza Programmatica (30 ⚡ → +5% Cred./Prestigio)</button>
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
      `;
    }


export function renderProgTab() {
      const p = getP();
      const isSuperPartesPres = Boolean(game.president.isPlayer && game.stateForm !== 'presidenziale');
      const isInd = (game.partyRole === 'independent' || game.playerPartyId === 'ind' || p?.id === 'ind' || game.partyRole === 'president_rep' || isSuperPartesPres);
      const isMember = (game.partyRole === 'member' && !isSuperPartesPres);
      const drift = computePartyDrift(p);
      const curIdeo = getPartyIdeoScore(p);

      document.getElementById('cProg').innerHTML = `
        ${isSuperPartesPres ? `
          <div class="box" style="border:1.5px solid var(--gold); background:rgba(212,175,55,0.12); margin-bottom:12px;">
            <strong style="color:var(--gold-lt); font-size:12.5px;">👑 Garante Super Partes della Costituzione (Quirinale)</strong>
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
                  ? `<span style="font-size:10.5px; color:var(--gold-lt);">⚖️ Quirinale Super Partes</span>`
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
                        ${isBase ? '<span title="Posizione Storica dello Statuto del Partito">🏛️ Statuto</span>' : ''}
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
        { id: 'all', label: 'Tutti (16 Temi)' },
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
      const pollShareForRef = (p && p.id !== 'ind' && game.partyRole !== 'independent' && !isSuperPartesPres) ? (p.poll || 2.0) : Math.max(1.0, (game.leader.prestige || 50) * 0.08);
      const estRefShift = Math.max(0.4, Math.min(6.0, +(0.25 + (pollShareForRef * 0.15) + ((game.leader.prestige || 50) * 0.015)).toFixed(1)));

      box.innerHTML = `
        <!-- PUNTO 14 & 27 (1.8): BARRA FILTRI CATEGORIA TEMI CALDI -->
        <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:12px;">
          ${lawCategories.map(cat => `
            <button class="btn ${curFilter === cat.id ? 'btn-gold' : ''}" style="padding:5px 12px; font-size:11.5px; font-weight:800;" onclick="setLawCategoryFilter('${cat.id}')">
              ${cat.label}
            </button>
          `).join('')}
        </div>
        ${ref ? `
          <div class="box ref-ballot-active" style="margin-bottom:12px;">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:6px;">
              <div>
                <div style="font-family:'Cinzel',serif; font-size:10px; font-weight:900; letter-spacing:1px; color:#1e3a8a;">SCHEDA PER IL REFERENDUM POPOLARE • REPUBBLICA ITALIANA</div>
                <h4 style="margin:2px 0 0 0; color:#0f172a;">🗳️ ${ref.title.toUpperCase()}</h4>
                <div style="font-size:12px; color:#1e293b; margin-top:2px;">Quesito: <strong>${ref.targetLabel}</strong></div>
              </div>
              <span style="background:#1e3a8a; color:#ffffff; font-family:'JetBrains Mono',monospace; font-weight:800; font-size:11px; padding:4px 10px; border-radius:4px;">
                ⏳ ${ref.daysLeft}g • SÌ ${ref.yesPct.toFixed(1)}% • Comizi ${ref.ralliesUsed || 0}/${ref.maxRallies || 3}
              </span>
            </div>
            <div class="ref-yn-boxes">
              <div class="ref-ballot-box">
                <span class="ref-box-letter">SÌ</span>
                <div style="font-size:10.5px; font-weight:800; color:#065f46;">${ref.yesAlignmentLabel || 'SCHIERAMENTO DEL SÌ'}</div>
              </div>
              <div class="ref-ballot-box">
                <span class="ref-box-letter">NO</span>
                <div style="font-size:10.5px; font-weight:800; color:#991b1b;">${ref.noAlignmentLabel || 'SCHIERAMENTO DEL NO'}</div>
              </div>
            </div>
            <div class="p-bar" style="margin:6px 0 9px 0; background:#cbd5e1;"><div class="p-fill" style="width:${ref.yesPct}%; background:linear-gradient(90deg, #059669, #1e3a8a);"></div></div>
            ${isSuperPartesPres ? `
              <div style="font-size:11px; color:#1e3a8a; font-weight:700;">⚖️ Il Presidente della Repubblica mantiene rigorosa neutralità super partes durante la campagna referendaria.</div>
            ` : `
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                <button class="btn btn-m" onclick="campaignReferendumAction('yes')">📣 Comizio Nazionale per il SÌ (18 ⚡ → +${estRefShift.toFixed(1)}% SÌ)</button>
                <button class="btn btn-r" onclick="campaignReferendumAction('no')">🛑 Mobilitazione per il NO (18 ⚡ → +${estRefShift.toFixed(1)}% NO)</button>
              </div>
            `}
          </div>
        ` : ''}
        <div class="box" style="border-color:${game.isDictatorship?'#ef4444':'var(--gold-bd)'}; margin-bottom:12px;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
            <div>
              <h4 style="color:${game.isDictatorship?'#fca5a5':'var(--gold-lt)'};">
                ${game.isDictatorship ? '🦅 Codici del Regime & Decreti Dittatoriali sui 16 Temi Sociali e Civili' : '⚖️ Codice dei Diritti & Stato Legale dei 16 Temi Caldi nella Repubblica Italiana'}
              </h4>
              <p>
                ${game.isDictatorship
                  ? 'Con il Parlamento esautorato, non hai bisogno di votazioni d\'Aula o Referendum: puoi <strong>imporre qualsiasi modifica normativa per Decreto Dittatoriale immediato (15 ⚡)</strong>, ma le misure impopolari faranno salire il Rischio Rivolta!'
                  : 'Consulta lo stato legale attuale in Italia dei 16 grandi temi civili, penali ed economici. Puoi riformarli depositando un <strong>DDL in Parlamento (25 ⚡)</strong> oppure raccogliendo 500.000 firme per un <strong>Referendum Popolare (€ 45k • 30 ⚡ → avvia 30 giorni di Campagna Referendaria con vincolo di 1 anno tra due referendum sullo stesso tema)</strong>.'}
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
                          <span style="font-size:10.5px; color:var(--gold-lt);">⚖️ Quirinale Super Partes (Rinvio ex Art. 74 al Colle)</span>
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
      `;
    }


export function renderCoalTab() {
      const box = document.getElementById('cCoal');
      if (!box) return;
      const p = getP();
      const isSuperPartesPres = Boolean(game.president.isPlayer && game.stateForm !== 'presidenziale');
      const isMember = (game.partyRole === 'member' && !isSuperPartesPres);
      const isInd = (game.partyRole === 'independent' || game.playerPartyId === 'ind' || p?.id === 'ind' || game.partyRole === 'president_rep' || isSuperPartesPres);
      const curCoalName = getCoalName(p.coalId);
      const otherParties = game.parties.filter(o => o.id !== game.playerPartyId).sort((a,b) => b.poll - a.poll);

      const dissolvedHtml = (game.dissolvedParties && game.dissolvedParties.length > 0) ? `
        <div class="box" style="border-color:var(--err); background:rgba(239,68,68,0.08); margin-bottom:12px;">
          <h4 style="color:#fca5a5;">${game.isDictatorship ? '⛓️ Partiti Messi Fuori Legge dal Regime o Disciolti' : '🪦 Partiti Disciolti, Messi Fuori Legge o Confluiti'} (${game.dissolvedParties.length})</h4>
          <div style="display:flex; flex-wrap:wrap; gap:6px; margin-top:6px;">
            ${game.dissolvedParties.map(dp => `<span style="font-size:11px; background:var(--bg-0); border:1px solid var(--bd); padding:3px 8px; border-radius:6px; color:var(--muted);"><strong style="color:${dp.color||'#f87171'};">${dp.short}</strong> (${dp.name}) — <em>${dp.reason} (${dp.date||'Storico'})</em></span>`).join('')}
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
                  In qualità di Capo del Regime (<strong>${game.dictatorshipName}</strong>) puoi <strong>mettere fuori legge e sciogliere gli altri partiti</strong>: confischerai la loro tesoreria (<strong>+€ 35k</strong> ciascuno) e <strong>tutti i loro seggi a Montecitorio passeranno al tuo Partito Unico (${p.short}: ${p.seats}/400 seggi)</strong>! Attenzione: mettere fuori legge partiti molto votati spinge i loro militanti nella resistenza clandestina (+Rischio Rivolta).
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
            <div class="box" style="text-align:center; padding:24px; border-color:var(--gold);">
              <h4 style="color:var(--gold-lt); font-size:16px;">🦅 STATO A PARTITO UNICO (${p.name} — 400 Seggi su 400)</h4>
              <p>Tutte le opposizioni sono state messe fuori legge e sciolte dal Tribunale Speciale. Controlla il Rischio Rivolta (${game.revoltRisk}%) nella scheda Governo!</p>
            </div>
          ` : `
            <div class="grid2">
              ${otherParties.map(o => {
                const revoltHit = Math.max(2, Math.round(o.poll * 0.8));
                return `
                  <div class="box" style="border-color:rgba(239,68,68,0.4); margin-bottom:0;">
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
                      <div style="display:flex; align-items:center; gap:8px;">
                        <div style="width:28px; height:28px;">${getPartySVG(o.id, o.short, o.color)}</div>
                        <div>
                          <strong style="color:${o.color}; font-size:13.5px;">${o.name} (${o.short})</strong>
                          <div style="font-size:10.5px; color:var(--muted);">Leader: <strong>${o.leader}</strong> • ${getIdeoLabel(getPartyIdeoScore(o))}</div>
                        </div>
                      </div>
                      <span style="font-size:11px; padding:2px 8px; border-radius:99px; background:var(--bg-1); font-weight:800;">${o.poll.toFixed(1)}% (${o.seats} seggi)</span>
                    </div>
                    <p style="font-size:11px; margin-bottom:8px;">
                      Stato attuale: <strong style="color:#fde047;">Opposizione Tollerata / Vigilata</strong> • Impatto messa fuori legge: <strong>+${o.seats} seggi a ${p.short}, +€ 35k confiscati, +${revoltHit}% Rischio Rivolta</strong>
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

      const coalMembers = (!isInd && p.coalId !== 'none') ? game.parties.filter(x => x.coalId === p.coalId).sort((a,b)=>b.poll-a.poll) : [p];
      const coalPollSum = coalMembers.reduce((s,x)=>s+(x.poll||0), 0);
      const coalSeatsSum = coalMembers.reduce((s,x)=>s+(x.seats||0), 0);
      const coalLead = (!isInd && p.coalId !== 'none') ? getCoalLeaderParty(p.coalId) : p;
      const isCoalLeader = (!isInd && coalLead && coalLead.id === p.id);
      const existingCoalIds = Array.from(new Set(game.parties.map(x => x.coalId))).filter(cid => cid && cid !== 'none' && cid !== p.coalId);

      const inspTarget = game.parties.find(x => x.id === game.selectedDossierPartyId) || otherParties[0] || game.parties[0];
      const inspCmp = computeCompat(p, inspTarget);

      box.innerHTML = `
        <!-- PUNTO 5 & 6 (v6.2): PANNELLO COMPLETO DI GESTIONE DELLA COALIZIONE & TAVOLO DEI POLI -->
        <div class="box" style="border-color:var(--gold-bd); margin-bottom:12px;">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:10px; margin-bottom:8px;">
            <div>
              <h4 style="color:var(--gold-lt); margin-bottom:3px;">
                🤝 Gestione Coalizione & Alleanze: <strong style="color:#fff;">${isSuperPartesPres ? 'Presidente della Repubblica (Super Partes)' : (isInd ? 'Indipendente / Non Coalizzato' : curCoalName)}</strong>
              </h4>
              <p>
                ${isSuperPartesPres
                  ? 'Come Presidente della Repubblica Super Partes mantieni imparzialità costituzionale verso tutti i gruppi parlamentari. <strong>Tocca qualsiasi partito o politico per consultarne la Scheda Completa!</strong>'
                  : (isInd
                    ? 'Come personalità Indipendente puoi dialogare con tutti i partiti, mediare tra i poli o iscriverti a una forza politica. <strong>Tocca qualsiasi icona di partito o nome di politico per aprirne la Scheda Completa!</strong>'
                    : `Membri del tuo Polo: <strong>${coalMembers.map(m=>m.short).join(' • ')}</strong> — Consenso Totale: <strong style="color:#34d399;">${coalPollSum.toFixed(1)}%</strong> (<strong>${coalSeatsSum} seggi</strong> su 400) • Leader Coalizione: <strong>${coalLead ? polLink(coalLead.leader) + ' (' + coalLead.short + ')' : polLink(p.leader)}</strong>.`)}
              </p>
            </div>
            ${!isInd && !game.isImprisoned && !game.isRetired ? (() => {
              if (isMember) {
                return `
                  <span class="badge" style="background:rgba(245,158,11,0.12); color:#fde047; font-size:11px; padding:6px 10px; border-radius:6px; border:1px solid rgba(245,158,11,0.4);">
                    🔒 Alleanze Nazionali riservate al Segretario di ${p.short} (${polLink(p.leader)})
                  </span>`;
              }
              const cLeader = p.coalId !== 'none' ? getCoalLeaderParty(p.coalId) : null;
              const isLeader = !cLeader || cLeader.id === p.id;
              return `
              <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
                ${isLeader ? `
                  <input type="text" id="customCoalInput" value="${curCoalName}" placeholder="Nome coalizione..." style="width:185px; padding:6px 10px; font-size:12px;" />
                  <button class="btn btn-w" onclick="renamePlayerCoalition()">✏️ ${p.coalId==='none'?'Fonda Polo':'Rinomina Polo'}</button>
                ` : `
                  <span class="badge" style="background:rgba(255,255,255,0.06); color:var(--text-muted); font-size:11px; padding:6px 10px; border-radius:6px; border:1px solid var(--bd);">
                    🔒 Capofila: <strong>${cLeader ? cLeader.name : 'Alleato'}</strong> (${cLeader ? cLeader.poll.toFixed(1) : ''}%) — Solo il capofila può rinominare
                  </span>
                `}
                ${p.coalId !== 'none' ? `<button class="btn btn-r" onclick="leaveCurrentCoalition()">🚪 Esci dal Polo</button>` : ''}
              </div>`;
            })() : ''}
          </div>

          ${!isInd && !game.isImprisoned ? `
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; padding-top:8px; border-top:1px solid var(--bd);">
              <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
                <span style="font-size:11px; color:var(--muted); font-weight:700;">Membri attuali del tuo Polo:</span>
                ${coalMembers.map(m => `
                  <span style="display:inline-flex; align-items:center; gap:5px; background:var(--bg-1); border:1px solid ${m.color}; padding:3px 8px; border-radius:99px; font-size:11px;">
                    <span style="cursor:pointer; font-weight:800; color:${m.color};" onclick="openPartyInspectorModal('${m.id}')">${m.short} (${m.poll.toFixed(1)}% • ${m.seats}s) 🔍</span>
                    ${!isMember && isCoalLeader && m.id !== p.id ? `<button class="btn btn-r" style="padding:1px 6px; font-size:9.5px;" onclick="expelCoalitionMember('${m.id}')" title="Espelli ${m.short} dalla coalizione">✖ Espelli</button>` : ''}
                  </span>
                `).join('')}
              </div>
              ${!isMember && existingCoalIds.length > 0 ? `
                <div style="display:flex; gap:5px; flex-wrap:wrap; align-items:center;">
                  <span style="font-size:11px; color:var(--muted);">Chiedi ingresso in:</span>
                  ${existingCoalIds.map(cid => `<button class="btn" style="padding:4px 8px; font-size:10.5px;" onclick="requestJoinExistingCoalition('${cid}')">➡️ Entra in ${getCoalName(cid)} (20 ⚡)</button>`).join('')}
                </div>
              ` : ''}
            </div>
          ` : ''}
        </div>

        <!-- CONFRONTO PROGRAMMATICO SUI 14 DOSSIER E RAPPORTI COL PARTITO SELEZIONATO (PUNTO 6) -->
        ${inspTarget ? `
          <div class="box" style="border-color:${inspTarget.color}; margin-bottom:12px;">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
              <div style="display:flex; align-items:center; gap:10px; cursor:pointer;" onclick="openPartyInspectorModal('${inspTarget.id}')">
                <div style="width:36px; height:36px;">${getPartySVG(inspTarget.id, inspTarget.short, inspTarget.color)}</div>
                <div>
                  <h4 style="color:${inspTarget.color}; margin:0;">🔍 Confronto Programmatico & Struttura: ${inspTarget.name} (${inspTarget.short})</h4>
                  <div style="font-size:11px; color:var(--muted);">Segretario: <strong>${polLink(inspTarget.leader)} (${inspTarget.leaderAge}a)</strong> • Capocorrente: <strong>${polLink(inspTarget.wingLeader || 'N/D')}</strong> • Compatibilità Globale: <strong style="color:${inspCmp.total>=60?'#34d399':'#fde047'};">${inspCmp.total}%</strong></div>
                </div>
              </div>
              <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
                <select onchange="game.selectedDossierPartyId=this.value;renderCoalTab()" style="width:210px; font-size:11.5px; padding:5px 8px;">
                  ${game.parties.map(pt => `<option value="${pt.id}" ${pt.id===inspTarget.id?'selected':''}>${pt.name} (${pt.short} — ${pt.poll.toFixed(1)}%)</option>`).join('')}
                </select>
                <button class="btn btn-w" style="font-size:11px;" onclick="openPartyInspectorModal('${inspTarget.id}')">🏛️ Apri Scheda Completa & Correnti di ${inspTarget.short}</button>
              </div>
            </div>
            <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(185px, 1fr)); gap:5px; font-size:10.5px;">
              ${DOSSIERS.map(d => {
                const myV = p.stances[d.key] ?? 2;
                const thV = inspTarget.stances[d.key] ?? 2;
                const diff = Math.abs(myV - thV);
                const col = diff === 0 ? '#34d399' : (diff === 1 ? '#fde047' : '#f87171');
                return `
                  <div style="background:var(--bg-1); border:1px solid var(--bd); border-left:3px solid ${col}; padding:4px 7px; border-radius:5px;">
                    <div style="font-weight:800; color:#fff;">${d.title}</div>
                    <div style="color:var(--muted);">Tu: <strong>${STANCE_LABELS[myV].short}</strong> vs ${inspTarget.short}: <strong style="color:${col};">${STANCE_LABELS[thV].short}</strong></div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        ` : ''}

        ${dissolvedHtml}

        <div class="grid2">
          ${otherParties.map(o => {
            const cmp = computeCompat(p, o);
            const same = (!isInd && o.coalId === p.coalId && p.coalId !== 'none');
            const oCoalName = getCoalName(o.coalId);
            return `
              <div class="box" style="border-color:${same?'var(--gold)':'var(--bd)'}; margin-bottom:0;">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
                  <div style="display:flex; align-items:center; gap:8px; cursor:pointer;" onclick="openPartyInspectorModal('${o.id}')" title="Clicca per aprire la scheda completa di ${o.name}">
                    <div style="width:30px; height:30px;">${getPartySVG(o.id, o.short, o.color)}</div>
                    <div>
                      <strong style="color:${o.color}; font-size:13.5px; text-decoration:underline; text-decoration-color:rgba(255,255,255,0.25);">${o.name} (${o.short}) 🔍</strong>
                      <div style="font-size:10.5px; color:var(--muted);">Leader: <strong>${polLink(o.leader)}</strong> • ${getIdeoLabel(getPartyIdeoScore(o))}</div>
                    </div>
                  </div>
                  <span style="font-size:11px; padding:2px 8px; border-radius:99px; background:var(--bg-1); font-weight:800;">${o.poll.toFixed(1)}% (${o.seats} seggi)</span>
                </div>
                <div style="font-size:11px; color:var(--muted); margin-bottom:6px; display:flex; justify-content:space-between; flex-wrap:wrap;">
                  <span>Polo: <strong style="color:var(--txt);">${oCoalName}</strong></span>
                  <span>Affinità Programma: <strong style="color:${cmp.progScore>=60?'#34d399':(cmp.progScore<44?'#f87171':'#fde047')};">${cmp.progScore}%</strong> • Relazione: <strong>${cmp.rel}%</strong></span>
                </div>
                <div style="margin-bottom:8px;">
                  <div style="display:flex; justify-content:space-between; font-size:11px; margin-bottom:3px;">
                    <span>Compatibilità Globale: <strong style="color:${cmp.total>=62?'#34d399':(cmp.total>=45?'#fde047':'#f87171')}">${cmp.total}%</strong></span>
                    <span>${cmp.hasVeto ? '<strong style="color:#f87171;">⛔ VETO ATTIVO</strong>' : '<span style="color:#34d399;">✅ Nessun Veto</span>'}</span>
                  </div>
                  <div class="p-bar"><div class="p-fill" style="width:${cmp.total}%; background:${cmp.total>=62?'#10b981':(cmp.total>=45?'#f59e0b':'#ef4444')}"></div></div>
                </div>
                ${game.isImprisoned ? `<div style="font-size:10.5px; color:#f87171;">🔒 Diplomazia bloccata (Detenuto a Rebibbia)</div>` : (isSuperPartesPres ? `
                  <div style="display:flex; gap:5px; flex-wrap:wrap;">
                    <button class="btn" style="padding:5px 8px; font-size:11px;" onclick="openPartyInspectorModal('${o.id}')">🔍 Struttura & Correnti</button>
                    <button class="btn" style="padding:5px 8px; font-size:11px;" onclick="diploAct('${o.id}','summit')">🤝 Colloquio Istituzionale (12 ⚡)</button>
                  </div>
                ` : `
                  <div style="display:flex; gap:5px; flex-wrap:wrap;">
                    <button class="btn" style="padding:5px 8px; font-size:11px;" onclick="openPartyInspectorModal('${o.id}')">🔍 Struttura & Correnti</button>
                    <button class="btn" style="padding:5px 8px; font-size:11px;" onclick="diploAct('${o.id}','summit')">🤝 Vertice (12 ⚡)</button>
                    <button class="btn" style="padding:5px 8px; font-size:11px;" onclick="diploAct('${o.id}','attack')">⚔️ Attacca (10 ⚡)</button>
                    ${!isMember && cmp.hasVeto && cmp.progScore >= 48 ? `<button class="btn btn-m" style="padding:5px 8px; font-size:11px;" onclick="diploAct('${o.id}','liftVeto')">🕊️ Patto di Disgelo (20 ⚡)</button>` : ''}
                    ${isInd ? `<button class="btn btn-w" style="padding:5px 8px; font-size:11px;" onclick="joinPartyAsMember('${o.id}')">📥 Iscriviti (${o.short})</button>` : (!isMember && !same && !cmp.hasVeto && cmp.total >= 52 ? `<button class="btn btn-m" style="padding:5px 8px; font-size:11px;" onclick="diploAct('${o.id}','invite')">➕ Patto di Coalizione (22 ⚡)</button>` : '')}
                    ${!isMember && same && isCoalLeader ? `<button class="btn btn-r" style="padding:5px 8px; font-size:11px;" onclick="expelCoalitionMember('${o.id}')">✖ Espelli dal Polo</button>` : ''}
                  </div>
                `)}
              </div>
            `;
          }).join('')}
        </div>
      `;
    }


export function renderMinTab() {
      const box = document.getElementById('cMin');
      if (!box) return;
      ensurePlayerInPoliticians();
      const p = getP();
      const govParties = game.parties.filter(pt => pt.inGov && pt.seats > 0);
      const oppParties = game.parties.filter(pt => !pt.inGov && pt.seats > 0);
      const govPartyIds = new Set(govParties.map(pt => pt.id));
      const totalGovSeats = Math.max(1, govParties.reduce((a,b) => a + b.seats, 0));
      const isSuperPartesPres = Boolean(game.president.isPlayer && game.stateForm !== 'presidenziale');
      const isPlayerPM = (normPolName(game.currentPM) === normPolName(game.leader.name) && (p.inGov || game.isTechnicalGov)) || (game.stateForm === 'presidenziale' && game.president.isPlayer) || game.isDictatorship;
      const myMin = getPlayerMinistry();
      const isPresidential = (game.stateForm === 'presidenziale');

      const partyById = new Map(game.parties.map(pt => [pt.id, pt]));
      const needSpeakerSelect = (p.inGov && !game.isImprisoned && !game.isRetired && !isSuperPartesPres && (game.partyRole === 'secretary' || isPlayerPM || game.senateSpeaker?.name === game.leader.name || game.chamberSpeaker?.name === game.leader.name));
      const canReplaceMinisters = (!game.isImprisoned && !game.isRetired && isPlayerPM);
      const lookupOffice = (needSpeakerSelect || canReplaceMinisters) ? buildOfficeLookupMap(false) : null;
      // SOLO politici appartenenti ai partiti della Maggioranza di Governo!
      const majorityPols = needSpeakerSelect ? POLITICIANS.filter(x => govPartyIds.has(x.partyId)) : [];
      // Per i Ministeri: solo politici dei partiti di Maggioranza + Tecnici Indipendenti (calcolato solo se il Premier può rimpastare)
      const ministerPool = canReplaceMinisters ? POLITICIANS.filter(x => govPartyIds.has(x.partyId) || x.partyId === 'tech') : [];

      box.innerHTML = `
        <div class="palace-header-crest">
          ${getRepublicSealSVG('#d4af37', 42)}
          <h3>PRESIDENZA DEL CONSIGLIO DEI MINISTRI • PALAZZO CHIGI</h3>
          <div style="font-size:11px; color:#cbd5e1; margin-top:2px;">Organigramma Solenne dell'Esecutivo, Alte Cariche d'Assemblea &amp; ${MINISTRIES.length} Dicasteri della Repubblica</div>
        </div>

        <!-- VERTICE ORGANIGRAMMA: PALAZZO CHIGI & MAGGIORANZA -->
        <div class="org-apex-row">
        <div class="box palace-mini-card" style="margin-bottom:0;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
            <div>
              <h4 style="color:#fde68a; margin:0;">
                🟢 PARTITI ATTUALMENTE AL GOVERNO (${game.isTechnicalGov ? 'Governo Tecnico di Garanzia' : (isPresidential ? `Esecutivo Presidenziale ${game.president.name}` : `Coalizione ${getCoalName(game.currentGovCoalId)} — Governo ${game.currentPM}`)})
              </h4>
              <div style="font-size:11.5px; color:var(--muted); margin-top:2px;">
                ${isPresidential ? `Presidente della Repubblica e Capo dell'Esecutivo: <strong style="color:var(--gold-lt);">${polLink(game.president.name)}</strong>` : `Presidente del Consiglio in carica: <strong style="color:var(--gold-lt);">${polLink(game.currentPM)}</strong>`} •
                Forza parlamentare della Maggioranza: <strong style="color:#34d399;">${govParties.reduce((s,x)=>s+x.seats,0)} / 400 Deputati</strong>
              </div>
            </div>
            ${(() => {
              const isIndependent = (game.partyRole === 'independent' || p.id === 'ind' || game.partyRole === 'president_rep');
              if (isIndependent) {
                const indStatusLabel = game.president.isPlayer
                  ? '👑 Presidente della Repubblica (Super Partes)'
                  : (isPlayerPM
                    ? '👑 Presidente del Consiglio (Guida dell\'Esecutivo)'
                    : (myMin
                      ? `💼 Ministro della Repubblica (${myMin.ministry.name.replace(/^[^\s]+\s/, '')})`
                      : '👤 Personalità Indipendente fuori dai partiti'));
                return `<span style="background:rgba(148,163,184,0.18); color:#cbd5e1; border:1px solid #94a3b8; padding:4px 10px; border-radius:99px; font-size:11px; font-weight:800;">${indStatusLabel}</span>`;
              }
              return `<span style="background:${p.inGov ? 'rgba(16,185,129,0.2)' : 'rgba(239,68,68,0.2)'}; color:${p.inGov ? '#34d399' : '#f87171'}; border:1px solid ${p.inGov ? '#10b981' : '#ef4444'}; padding:4px 10px; border-radius:99px; font-size:11px; font-weight:800;">
                ${p.inGov ? '✅ Il Tuo Partito è AL GOVERNO' : '⚔️ Il Tuo Partito è ALL\'OPPOSIZIONE'}
              </span>`;
            })()}
          </div>
          <div style="display:flex; flex-wrap:wrap; gap:6px; margin-bottom:6px;">
            ${govParties.map(pt => `
              <div style="display:inline-flex; align-items:center; gap:6px; background:var(--bg-0); border:1.5px solid ${pt.color}; padding:4px 9px; border-radius:8px; cursor:pointer; font-size:11.5px;" onclick="openPartyInspectorModal('${pt.id}')" title="Ispeziona ${pt.name}">
                <span style="width:18px; height:18px; display:inline-flex;">${getPartySVG(pt.id, pt.short, pt.color)}</span>
                <strong style="color:${pt.color};">${pt.name} (${pt.short})</strong>
                <span style="color:#fff; font-weight:800;">${pt.seats} seggi</span>
                <span style="color:var(--muted); font-size:10.5px;">• ${polLink(pt.leader)}</span>
              </div>
            `).join('')}
          </div>
          ${oppParties.length > 0 ? `
            <div style="font-size:11px; color:var(--muted); border-top:1px solid rgba(212,175,55,0.22); padding-top:6px;">
              🔴 <strong>Partiti all'Opposizione (${oppParties.reduce((s,x)=>s+x.seats,0)} seggi):</strong>
              ${oppParties.map(pt => `<span style="cursor:pointer; color:${pt.color}; font-weight:700; margin-left:6px;" onclick="openPartyInspectorModal('${pt.id}')">${pt.short} (${pt.seats}s)</span>`).join(' • ')}
            </div>
          ` : ''}
          ${isPlayerPM && !game.isImprisoned ? `<div style="margin-top:8px; text-align:right;"><button class="btn btn-w" onclick="openManualGovernmentFormationModal(game.parties.filter(x=>x.inGov), game.currentPM, game.currentGovCoalId)">🏛️ ${isPresidential ? 'Rimpasto Diretto del Gabinetto Presidenziale' : 'Rimpasto Generale al Quirinale'}</button></div>` : ''}
        </div>
        </div>

        <div class="org-stem-v"></div>

        <!-- SECONDO LIVELLO: ALTE CARICHE DELLE ASSEMBLEE -->
        <div class="org-speakers-bar">
          <div style="text-align:center; font-family:'Cinzel',serif; font-size:11px; letter-spacing:1px; color:#fde68a; margin-bottom:8px;">
            ${game.isDictatorship ? '🦅 PRESIDENZE DELLE ASSEMBLEE DEL REGIME' : '🏛️ ALTE CARICHE DELLE ASSEMBLEE — 2ª E 3ª CARICA DELLO STATO'}
          </div>
          <div class="org-speakers-row">
            <div class="box palace-mini-card" style="margin-bottom:0;">
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <strong style="color:#fde68a;">🏛️ Presidente del Senato (Palazzo Madama)</strong>
                <span style="font-size:10.5px; font-weight:800; color:#7dd3fc;">2ª Carica dello Stato</span>
              </div>
              <div style="font-size:15px; font-weight:900; color:#fff; margin:5px 0; cursor:pointer;" onclick="openPoliticianCardModal('${game.senateSpeaker?.id || 'larussa'}')" title="Visualizza scheda biografica e bussola 2D">
                ${game.senateSpeaker?.name || 'Ignazio La Russa'} (${(game.parties.find(x=>x.id===game.senateSpeaker?.partyId)?.short)||'FdI'}) 🔍
              </div>
              ${needSpeakerSelect ? `
                <div style="display:flex; gap:6px; align-items:center; margin-top:6px;">
                  <select id="selCandSenate" style="font-size:11.5px; padding:6px; flex:1;">
                    ${majorityPols.map(pol => {
                      const busy = lookupOffice(pol, 'senate');
                      return `<option value="${pol.id}" ${game.senateSpeaker?.id===pol.id?'selected':''} ${busy?'disabled':''}>${pol.name} (${pol.age}a • ${(partyById.get(pol.partyId)?.short)||'Magg.'})${busy?` [Già: ${busy}]`:''}</option>`;
                    }).join('')}
                  </select>
                  <button class="btn btn-w" style="font-size:11px; white-space:nowrap;" onclick="callSpeakerElectionVote('senate')">
                    🗳️ ${game.isDictatorship ? 'Nomina (15 ⚡)' : 'Voto Aula (25 ⚡)'}
                  </button>
                </div>
              ` : `<div style="font-size:11px; color:var(--muted); margin-top:4px;">🔒 ${isSuperPartesPres ? 'Autonomia regolamentare del Senato (Art. 63 Cost.)' : (p.inGov ? 'Proposta riservata ai Segretari di Maggioranza o al Premier' : 'Sei all\'Opposizione: non puoi proporre il Presidente del Senato')}</div>`}
            </div>

            <div class="box palace-mini-card" style="margin-bottom:0;">
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <strong style="color:#fde68a;">🔔 Presidente della Camera (Montecitorio)</strong>
                <span style="font-size:10.5px; font-weight:800; color:#7dd3fc;">3ª Carica dello Stato</span>
              </div>
              <div style="font-size:15px; font-weight:900; color:#fff; margin:5px 0; cursor:pointer;" onclick="openPoliticianCardModal('${game.chamberSpeaker?.id || 'fontana_l'}')" title="Visualizza scheda biografica e bussola 2D">
                ${game.chamberSpeaker?.name || 'Lorenzo Fontana'} (${(game.parties.find(x=>x.id===game.chamberSpeaker?.partyId)?.short)||'Lega'}) 🔍
              </div>
              ${needSpeakerSelect ? `
                <div style="display:flex; gap:6px; align-items:center; margin-top:6px;">
                  <select id="selCandChamber" style="font-size:11.5px; padding:6px; flex:1;">
                    ${majorityPols.map(pol => {
                      const busy = lookupOffice(pol, 'chamber');
                      return `<option value="${pol.id}" ${game.chamberSpeaker?.id===pol.id?'selected':''} ${busy?'disabled':''}>${pol.name} (${pol.age}a • ${(partyById.get(pol.partyId)?.short)||'Magg.'})${busy?` [Già: ${busy}]`:''}</option>`;
                    }).join('')}
                  </select>
                  <button class="btn btn-w" style="font-size:11px; white-space:nowrap;" onclick="callSpeakerElectionVote('chamber')">
                    🗳️ ${game.isDictatorship ? 'Nomina (15 ⚡)' : 'Voto Aula (25 ⚡)'}
                  </button>
                </div>
              ` : `<div style="font-size:11px; color:var(--muted); margin-top:4px;">🔒 ${isSuperPartesPres ? 'Autonomia regolamentare della Camera (Art. 63 Cost.)' : (p.inGov ? 'Proposta riservata ai Segretari di Maggioranza o al Premier' : 'Sei all\'Opposizione: non puoi proporre il Presidente della Camera')}</div>`}
            </div>
          </div>
        </div>

        ${myMin ? `
          <div class="box" style="margin-top:12px; margin-bottom:0; border:2px solid #d4af37; background:linear-gradient(135deg, rgba(212,175,55,0.16), rgba(15,23,42,0.96));">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:6px;">
              <div>
                <h4 style="color:#fde68a; margin:0;">💼 IL TUO DICASTERO MINISTERIALE: ${myMin.ministry.name.toUpperCase()}</h4>
                <p style="margin-top:2px;">
                  Sei titolare di questo Ministero nel <strong>Governo ${polLink(game.currentPM)}</strong> (una sola carica istituzionale consentita). Esercita i poteri del tuo portafoglio ministeriale:
                </p>
              </div>
              <span style="background:rgba(212,175,55,0.22); color:#fde68a; border:1px solid #d4af37; padding:4px 10px; border-radius:99px; font-size:11px; font-weight:800;">
                🏛️ Ministro in Carica (${polLink('player_leader_pol', game.leader.name)})
              </span>
            </div>
            <div class="grid3" style="margin-top:6px;">
              <button class="btn btn-m" onclick="playerMinistryAction('directive')">📜 Direttiva Ministeriale &amp; Decreto Attuativo (18 ⚡ → +5% Prestigio)</button>
              <button class="btn btn-w" onclick="playerMinistryAction('funds')">💶 Sblocca Fondi &amp; Cantieri (€ 25k • 20 ⚡ → +0.08% PIL)</button>
              <button class="btn" onclick="playerMinistryAction('media')">🎙️ Conferenza Stampa al Ministero (14 ⚡ → +4% Credibilità)</button>
            </div>
          </div>
        ` : ''}

        <div class="org-stem-v"></div>

        <!-- TERZO LIVELLO: EQUILIBRIO CENCELLI & ORGANIGRAMMA DEI 15 DICASTERI -->
        <div class="box" style="border-color:rgba(212,175,55,0.34); margin-bottom:10px;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
            <div>
              <h4 style="color:#fde68a; margin:0;">
                ${game.isDictatorship ? `🦅 Giunta Esecutiva del Regime (${polLink(game.currentPM)})` : (isPresidential ? `🦅 Gabinetto Esecutivo Presidenziale (${MINISTRIES.length} Dicasteri)` : `⚖️ Equilibrio Cencelli (${MINISTRIES.length} Dicasteri) — Governo ${polLink(game.currentPM)}`)}
              </h4>
              <p style="margin-top:2px;">
                ${game.isDictatorship
                  ? 'I Ministri rispondono esclusivamente a te come Capo del Regime.'
                  : (isPresidential
                    ? 'I Ministri/Segretari di Stato rispondono direttamente al Presidente della Repubblica eletto dal popolo.'
                    : 'Ogni Ministro dirige <strong>un solo dicastero</strong> senza cumulo di cariche con Quirinale, Palazzo Chigi o Presidenze d\'Assemblea.')}
              </p>
            </div>
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            ${govParties.map(pt => {
              const sat = game.allySatisfaction[pt.id] ?? 78;
              const expPct = Math.round((pt.seats / totalGovSeats) * 100);
              return `
                <div style="flex:1; min-width:135px; background:var(--bg-0); border:1px solid rgba(212,175,55,0.25); border-radius:8px; padding:7px 9px; cursor:pointer;" onclick="openPartyInspectorModal('${pt.id}')">
                  <div style="display:flex; justify-content:space-between; font-size:12px; font-weight:800;">
                    <span style="color:${readablePartyColor(pt.color)};">${pt.short} 🔍</span>
                    <span>Seggi: ${expPct}%</span>
                  </div>
                  <div style="font-size:11px; color:${sat<50?'#f87171':'#34d399'}; margin-top:2px;">
                    Cencelli: <strong>${sat}%</strong>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <div class="org-ministries-grid">
          ${MINISTRIES.map(m => {
            const cur = game.cabinet[m.id] || { id: `vacant_${m.id}`, name: `Vacante (Interim ${m.name})`, age: '--', competence: 75, comp: 75, partyId: 'tech' };
            const mp = partyById.get(cur.partyId);
            const isMe = (cur.isPlayer || cur.name === game.leader.name);
            const canReplaceThis = canReplaceMinisters;
            const allowedCandidates = canReplaceThis ? ministerPool : [];
            const isVP = isVicePremier(cur.id);
            const rankLbl = m.weight >= 5 ? 'RANGO I' : (m.weight === 4 ? 'RANGO II' : 'RANGO III');
            return `
              <div class="box palace-min-card" style="${isMe?'border-color:#fde68a !important; box-shadow:0 0 18px rgba(212,175,55,0.25);':''}">
                <div class="min-rank-band">
                  <span>${rankLbl} • PESO ${m.weight}</span>
                  ${isVP ? `<span style="background:linear-gradient(135deg,#f59e0b,#d97706); color:#fff; font-size:8.5px; padding:1px 6px; border-radius:99px; font-family:'Plus Jakarta Sans',sans-serif;">⭐ VICEPREMIER</span>` : `<span>DICASTERO</span>`}
                </div>
                <div class="min-card-inner">
                  <div style="font-size:11px; color:#fde68a; font-weight:800; margin-bottom:5px;">${m.name}</div>
                  <div style="display:flex; align-items:center; gap:9px; margin-bottom:6px;">
                    <span class="mini-svg" style="width:26px; height:26px;">${mp ? getPartySVG(mp.id, mp.short, mp.color) : getRepublicSealSVG('#38bdf8', 26)}</span>
                    <div style="min-width:0; flex:1;">
                      <div style="font-size:13.5px; font-weight:900; color:#fff; cursor:pointer; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" onclick="openPoliticianCardModal('${cur.id}')" title="Visualizza scheda biografica e bussola 2D di ${cur.name}">
                        ${isMe ? '👑 ' : ''}${cur.name} (${cur.age}a) ${isMe ? '<span style="font-size:9.5px; color:#fde68a;">[TU]</span>' : ''} 🔍
                      </div>
                      <div style="font-size:11px; color:${mp ? readablePartyColor(mp.color) : '#7dd3fc'}; font-weight:800;">
                        ${mp ? `${mp.name} (${mp.short})` : 'Tecnico Indipendente'}
                      </div>
                    </div>
                  </div>
                  <div style="display:flex; justify-content:space-between; font-size:10.5px; color:var(--muted); margin-bottom:3px;">
                    <span>Competenza</span>
                    <strong style="font-family:'JetBrains Mono',monospace; color:#f8fafc;">${cur.comp}/100</strong>
                  </div>
                  <div class="p-bar" style="height:5px; margin-bottom:8px;"><div class="p-fill" style="width:${cur.comp || 75}%; background:${mp ? mp.color : '#38bdf8'};"></div></div>
                  ${canReplaceThis ? `
                    <select onchange="assignMin('${m.id}', this.value)" style="font-size:11px; padding:5px; margin-bottom:5px;">
                      <option value="">-- Proponi Sostituto (12 ⚡) --</option>
                      ${allowedCandidates.filter(pol => pol.id !== cur.id).map(pol => {
                        const pO = partyById.get(pol.partyId);
                        const busy = lookupOffice(pol, m.id);
                        return `<option value="${pol.id}" ${busy?'disabled':''}>${pol.isPlayer?'👤 [TU] ':''}${pol.name} (${pO ? pO.short : 'Tecnico Ind.'} • Comp.${pol.comp})${busy?` [Già: ${busy}]`:''}</option>`;
                      }).join('')}
                    </select>
                    <button class="btn" style="font-size:10px; padding:4px 6px; width:100%; border-color:#d4af37; color:#fde68a; background:rgba(212,175,55,0.14);" onclick="toggleVicePremierAction('${cur.id}')">
                      ${isVP ? '⭐ Revoca Vicepremier' : '⭐ Nomina Vicepremier'}
                    </button>
                  ` : `<div style="font-size:10.5px; color:var(--muted);">${p.inGov ? '🔒 Dicastero assegnato ad altro partito alleato (Serve il Premier)' : '🔒 Sola consultazione (Sei all’Opposizione)'}</div>`}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    }


export function renderGovTab() {
      const box = document.getElementById('cGov');
      if (!box) return;
      const p = getP();
      const isSuperPartesPres = Boolean(game.president.isPlayer && game.stateForm !== 'presidenziale');
      const isPlayerActualPM = (normPolName(game.currentPM) === normPolName(game.leader.name)) || (game.stateForm === 'presidenziale' && game.president.isPlayer) || game.isDictatorship;
      const canOpenGovCrisis = !isSuperPartesPres && !game.isRetired && (isPlayerActualPM || (p.inGov && game.partyRole === 'secretary'));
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

        <!-- PUNTO 5: RIFORMA DELL'ORDINAMENTO COSTITUZIONALE DELLO STATO -->
        <div class="box" style="border-color:var(--gold-bd); margin-bottom:14px;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
            <div>
              <h4 style="color:var(--gold-lt);">📜 Ordinamento Costituzionale dello Stato (Art. 138 Cost.)</h4>
              <p>
                Assetto attuale: <strong style="color:#fff;">${curStateForm.icon} ${curStateForm.name}</strong> — <em>${curStateForm.desc}</em>
              </p>
            </div>
            <span style="font-size:11px; background:var(--bg-0); border:1px solid var(--bd); padding:4px 9px; border-radius:7px; color:var(--gold-lt);">
              267 Seggi (2/3) = Via libera diretto • 201 Seggi = Referendum Costituzionale
            </span>
          </div>
          <div class="grid3">
            ${STATE_FORMS.map(sf => {
              const isCur = sf.id === game.stateForm;
              return `
                <div class="box" style="border-color:${isCur?'var(--gold)':'var(--bd)'}; margin-bottom:0; display:flex; flex-direction:column; justify-content:space-between; gap:6px;">
                  <div>
                    <div style="display:flex; justify-content:space-between; align-items:center;">
                      <strong style="font-size:12.5px; color:${isCur?'var(--gold-lt)':'#fff'};">${sf.icon} ${sf.name}</strong>
                      ${isCur ? '<span style="font-size:10px; background:var(--gold); color:#000; font-weight:800; padding:1px 6px; border-radius:4px;">VIGENTE</span>' : ''}
                    </div>
                    <p style="font-size:11px; margin-top:4px;">${sf.desc}</p>
                  </div>
                  ${!isCur && !game.isImprisoned && !game.isRetired ? (
                    isSuperPartesPres
                      ? `<div style="font-size:10.5px; color:var(--gold-lt);">⚖️ Iniziativa ex Art. 138 Cost. riservata alle Camere e al Governo</div>`
                      : ((!game.isDictatorship && p.seats === 0 && !p.inGov)
                        ? `<div style="font-size:10.5px; color:var(--muted);">🔒 Richiede rappresentanza parlamentare</div>`
                        : `<button class="btn btn-w" style="width:100%; font-size:11px;" onclick="proposeConstitutionalReform('${sf.id}')">
                            🏛️ ${game.isDictatorship ? 'Imponi Nuovo Ordinamento (25 ⚡)' : 'Vota Riforma Costituzionale (35 ⚡)'}
                          </button>`)
                  ) : ''}
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <div class="grid2" style="margin-bottom:14px;">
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
                👑 <strong>Ruolo Costituzionale del Quirinale sul Bilancio (Art. 81 &amp; 87 Cost.):</strong> come Presidente della Repubblica autorizzi la presentazione alle Camere della Legge di Bilancio e ne verifichi la copertura finanziaria prima della promulgazione, senza partecipare all'indirizzo politico di maggioranza o opposizione.<br>
                Usa la scheda <em>🪑 Emiciclo &amp; Quirinale</em> per esercitare <strong>Moral Suasion</strong> (-6 pt Spread), <strong>Rinvio ex Art. 74 Cost.</strong> o <strong>Verifica di Fiducia</strong> se la stabilità scende in crisi (&le; 38%).
              </div>
            ` : ((p.inGov || isPlayerActualPM) && !game.isImprisoned ? `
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
                  ${canOpenGovCrisis ? `
                    <button class="btn btn-r" onclick="openCrisis()">${game.stateForm === 'presidenziale' ? '🦅 Rimpasto Esecutivo Presidenziale' : (isPlayerActualPM ? '💣 Dimissioni / Apri Crisi di Governo' : `💣 Ritira ${p.short} dal Governo (Apri Crisi)`)}</button>
                  ` : ''}
                ` : ''}
              </div>
            ` : `
              <p style="margin-bottom:10px;">${game.isImprisoned ? '🔒 Sei detenuto a Rebibbia: non puoi partecipare alle sessioni di bilancio.' : `Sei all'Opposizione rispetto al Governo <strong>${polLink(game.currentPM)}</strong>. Usa gli strumenti parlamentari per incalzare l'Esecutivo:`}</p>
              ${!game.isImprisoned && !game.isRetired ? `
                <div style="display:flex; flex-direction:column; gap:7px;">
                  <button class="btn" onclick="oppHearing()">🔍 Question Time & Interrogazione a Montecitorio (15 ⚡)</button>
                  <button class="btn" onclick="oppFilibuster()">🧱 Ostruzionismo in Commissione Bilancio (20 ⚡)</button>
                  ${game.stateForm === 'presidenziale'
                    ? `<button class="btn" style="opacity:0.65;" onclick="tableSfiducia()">🦅 Separazione dei Poteri: Nessuna Fiducia Parlamentare nel Presidenzialismo</button>`
                    : `<button class="btn btn-r" onclick="tableSfiducia()">⚖️ ${game.stateForm === 'cancellierato' ? `Deposita Sfiducia Costruttiva al Cancelliere (30 ⚡ • ${oppSignatories}/201 seggi)` : `Deposita Mozione di Sfiducia${game.stateForm === 'assembleare' ? ' Assembleare' : ' ex Art. 94 Cost.'} (30 ⚡ • Firme: ${oppSignatories}/${game.stateForm === 'assembleare' ? 25 : 40})`}</button>`
                  }
                </div>
              ` : ''}
            `)}
          </div>

          <!-- PUNTI 4, 8, 17 & PUNTO 16 (1.9): GARANZIA COSTITUZIONALE PER IL QUIRINALE O OPERAZIONE GOLPE -->
          ${isSuperPartesPres ? `
            <div class="box" style="border-color:var(--gold); background:linear-gradient(145deg, rgba(212,175,55,0.14), rgba(8,13,24,0.94)); margin-bottom:0;">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
                <h4 style="color:var(--gold-lt);">🛡️ Comando delle Forze Armate &amp; Consiglio Supremo di Difesa (Art. 87 Cost.)</h4>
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
            <p style="margin-bottom:8px;">
              Tenta di prendere illegalmente il controllo dello Stato instaurando una Dittatura. Il successo dipende dal <strong>Consenso (${p.poll.toFixed(1)}%)</strong>, dall'<strong>Ideologia del Partito</strong> (${isExtremist ? '<strong style="color:#34d399;">Estremista: +30% appoggio radicale</strong>' : (isModerate ? '<strong style="color:#f87171;">Moderato/Centrista: -38% nessun seguito eversivo!</strong>' : 'Radicale moderato: -10%')}) e dalla <strong>Fedeltà Militare (${game.militaryLoyalty}%)</strong>.<br>
              <strong style="color:#fca5a5;">Conseguenze Realistiche in caso di Fallimento:</strong> il tuo partito verrà <strong>immediatamente messo fuori legge e sciolto per eversione</strong>, e <strong>TU (${game.leader.name}) verrai arrestato e rinchiuso in carcere a Rebibbia</strong>!
            </p>
            ${game.isImprisoned ? `
              <div style="font-size:11.5px; color:#fca5a5; background:rgba(0,0,0,0.4); padding:8px; border-radius:6px; border:1px solid #ef4444;">
                ⛓️ Sei attualmente rinchiuso nel Carcere di Rebibbia (${game.prisonDaysLeft} giorni residui). Non puoi organizzare un golpe dalla cella!
              </div>
            ` : (game.isDictatorship ? `
              <div style="font-size:11.5px; color:#34d399; background:rgba(16,185,129,0.12); padding:8px; border-radius:6px; border:1px solid #10b981;">
                🦅 Hai già preso il potere con successo e instaurato <strong>${game.dictatorshipName}</strong>! Usa il pannello del Regime in alto o metti fuori legge i partiti nella scheda <em>Partiti & Coalizioni</em>.
              </div>
            ` : `
              <div style="display:flex; flex-direction:column; gap:6px;">
                <div style="display:flex; gap:6px; flex-wrap:wrap;">
                  <button class="btn" style="flex:1; font-size:11px;" onclick="prepareCoupAction('security')">🪖 Infiltra Apparati Sicurezza (€ 45k • 22 ⚡)</button>
                  <button class="btn" style="flex:1; font-size:11px;" onclick="prepareCoupAction('militia')">🔥 Mobilitazione Piazze & Milizie (18 ⚡)</button>
                </div>
                <button class="btn btn-r" style="width:100%; font-weight:900; padding:9px;" onclick="attemptCoupDetat(${coupChance})">
                  ⚡ TENTA IL COLPO DI STATO (45 ⚡ — Successo stimato: ${coupChance}%)
                </button>
              </div>
            `)}
          </div>
          `}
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
            <button class="btn btn-w" style="font-size:11px;" onclick="showTab('tLaws')">⚖️ Vai ai 16 Temi Caldi & Referendum →</button>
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
          <h4 style="color:${isSuperPartesPres ? 'var(--gold-lt)' : '#fde047'}; margin-bottom:4px;">${isSuperPartesPres ? '👑 Rappresentanza Internazionale del Capo dello Stato (Art. 87 Cost.)' : '🔒 Prerogativa Esclusiva del Governo in Carica (Palazzo Chigi & Farnesina)'}</h4>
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
  { name: "Francia", lx: -45.1, ly: 101.3, d: "M-282.3,217.2 L-97.8,262.5 L-101.6,217.2 L-33.8,217.2 L-11.2,222.2 L26.5,227.2 L49.0,207.1 L67.9,192.0 L71.6,176.9 L49.0,161.8 L37.7,136.6 L49.0,111.4 L41.5,91.3 L45.3,76.2 L11.4,71.1 L15.2,56.0 L52.8,10.7 L71.6,0.6 L71.6,-44.7 L94.2,-69.9 L26.5,-95.1 L-33.8,-125.3 L-120.4,-175.6 L-282.3,-105.1 Z M139.4,232.3 L143.2,247.4 L143.2,277.6 L135.6,302.8 L131.9,312.8 L116.8,302.8 L109.3,282.6 L109.3,257.4 L124.3,242.3 L135.6,237.3 Z" },
  { name: "Spagna", lx: -112.0, ly: 328.0, d: "M-327.5,549.5 L-240.9,504.2 L-207.0,448.8 L-225.8,408.5 L-180.6,348.1 L-131.7,312.8 L-90.3,267.5 L-97.8,262.5 L-282.3,217.2 L-327.5,232.3 Z M-124.2,408.5 L-94.0,388.4 L-86.5,398.4 L-105.3,418.6 Z M-71.4,383.3 L-52.6,388.4 L-60.1,393.4 L-71.4,388.4 Z" },
  { name: "Svizzera", lx: 94.2, ly: 39.0, d: "M11.4,71.1 L45.3,76.2 L49.0,86.2 L82.9,86.2 L101.8,66.1 L120.6,86.2 L139.4,71.1 L162.0,66.1 L180.8,51.0 L180.8,35.9 L146.9,5.7 L109.3,-4.4 L71.6,0.6 L52.8,10.7 L15.2,56.0 Z" },
  { name: "Germania", lx: 192.1, ly: -32.0, d: "M71.6,0.6 L109.3,-4.4 L146.9,5.7 L169.5,15.7 L203.4,10.7 L244.8,-4.4 L275.0,5.7 L275.0,-9.5 L293.8,-49.7 L305.1,-59.8 L256.1,-110.2 L199.7,-145.4 L30.2,-145.4 L26.5,-95.1 L94.2,-69.9 L71.6,-44.7 Z" },
  { name: "Austria", lx: 305.1, ly: 6.0, d: "M146.9,5.7 L169.5,15.7 L203.4,10.7 L244.8,-4.4 L275.0,5.7 L275.0,-9.5 L293.8,-49.7 L320.1,-49.7 L350.3,-69.9 L421.8,-49.7 L429.3,-19.5 L406.7,10.7 L391.7,35.9 L354.0,51.0 L301.3,56.0 L252.4,45.9 L244.8,30.8 L218.5,30.8 L180.8,35.9 L180.8,51.0 L143.2,25.8 Z" },
  { name: "Slovenia", lx: 344.0, ly: 76.2, d: "M301.3,56.0 L354.0,51.0 L391.7,35.9 L410.5,56.0 L376.6,76.2 L361.6,106.4 L331.4,106.4 L297.5,106.4 L305.1,101.3 L293.8,91.3 L293.8,71.1 Z" },
  { name: "Ungheria", lx: 486.0, ly: 25.8, d: "M391.7,35.9 L406.7,10.7 L429.3,-19.5 L493.3,-14.5 L557.3,-39.7 L643.9,-19.5 L613.8,61.0 L546.1,76.2 L493.3,86.2 L440.6,76.2 L410.5,56.0 Z" },
  { name: "Croazia", lx: 386.0, ly: 112.0, d: "M297.5,106.4 L331.4,106.4 L361.6,106.4 L376.6,76.2 L410.5,56.0 L440.6,76.2 L493.3,86.2 L515.9,121.5 L485.8,136.6 L410.5,121.5 L384.1,131.5 L399.2,171.8 L433.1,217.2 L482.0,257.4 L470.7,252.4 L425.6,222.2 L384.1,197.0 L357.8,171.8 L346.5,141.6 L323.9,116.4 L308.8,141.6 L293.8,111.4 Z" },
  { name: "Bosnia", lx: 452.0, ly: 176.9, d: "M384.1,131.5 L410.5,121.5 L485.8,136.6 L515.9,141.6 L512.2,181.9 L508.4,207.1 L482.0,252.4 L459.5,237.3 L433.1,217.2 L399.2,171.8 Z" },
  { name: "Montenegro", lx: 516.0, ly: 247.4, d: "M482.0,257.4 L482.0,252.4 L508.4,207.1 L534.8,227.2 L549.8,242.3 L538.5,257.4 L515.9,287.7 L500.9,277.6 Z" },
  { name: "Albania", lx: 540.0, ly: 327.9, d: "M515.9,287.7 L538.5,257.4 L557.3,282.6 L561.1,322.9 L576.2,353.1 L561.1,388.4 L538.5,398.4 L523.5,378.3 L515.9,353.1 L519.7,317.9 Z" },
  { name: "Grecia", lx: 602.0, ly: 423.6, d: "M538.5,398.4 L561.1,388.4 L579.9,338.0 L670.3,312.8 L708.0,358.2 L670.3,433.7 L689.1,499.2 L636.4,559.6 L598.8,534.4 L587.5,484.1 L568.6,438.7 L546.1,408.5 Z M527.2,393.4 L538.5,398.4 L542.3,413.6 L534.8,408.5 Z" },
  { name: "Tunisia", lx: 146.9, ly: 594.8, d: "M101.8,534.4 L154.5,519.3 L173.3,544.5 L203.4,529.4 L184.6,564.6 L184.6,594.8 L203.4,609.9 L188.4,650.2 L165.8,690.5 L218.5,725.8 L162.0,761.0 L79.2,710.7 L94.2,609.9 Z" },
  { name: "Malta", lx: 328.0, ly: 606.0, d: "M320.1,584.8 L335.2,589.8 L331.4,594.8 L323.9,589.8 Z" }
];

const ITALY_MARITIME_BORDERS_SVG = [
  "M69.8,194.5 L81.0,214.6 L122.5,224.7 L154.5,237.3 L156.4,277.6 L148.8,315.4 L131.1,316.9 L103.6,315.4 L67.9,322.9",
  "M177.1,463.9 L205.3,501.7 L220.4,526.9 L227.9,562.1 L267.4,594.8 L320.1,568.7 L354.0,570.7 L391.7,579.7",
  "M295.7,101.3 L282.5,113.9 L288.1,149.2 L322.0,194.5 L374.7,239.8 L435.0,292.7 L487.7,335.5 L500.9,370.7 L502.8,411.0 L493.3,463.9"
];

export function renderMapTab() {
      const svg = document.getElementById('itMapSvg');
      const side = document.getElementById('mapSide');
      if (!svg || !side) return;

      if (!game.governors || Object.keys(game.governors).length === 0) {
        game.governors = JSON.parse(JSON.stringify(INITIAL_GOVERNORS));
      }

      const regions = (game.geoRegions && game.geoRegions.length === 20) ? game.geoRegions : FALLBACK_REGIONS;
      const p = getP();
      const isSuperPartesPres = Boolean(game.president.isPlayer && game.stateForm !== 'presidenziale');
      const isInd = (game.partyRole === 'independent' || game.playerPartyId === 'ind' || p?.id === 'ind' || game.partyRole === 'president_rep' || isSuperPartesPres);
      const myGov = getPlayerGovernorship();

      // Calcola gli equilibri nella Conferenza Stato-Regioni
      let cdxRegs = 0, csxRegs = 0, autRegs = 0;
      Object.values(game.governors).forEach(g => {
        const cUp = String(g?.coalId || '').toUpperCase();
        if (cUp === 'CDX') cdxRegs++;
        else if (cUp === 'CSX') csxRegs++;
        else autRegs++;
      });

      const mapStatusEl = document.getElementById('mapStatus');
      if (mapStatusEl) {
        mapStatusEl.innerHTML = `🏛️ Conferenza Stato-Regioni: <strong style="color:#60a5fa;">CDX ${cdxRegs}</strong> • <strong style="color:#f87171;">CSX ${csxRegs}</strong> • <strong style="color:#fde047;">Aut./Altri ${autRegs}</strong>`;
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
        regions.forEach((r, idx) => {
          const gEl = existingGroups[idx];
          const rp = game.regionPolls[r.id] || {};
          let topP = game.parties[0];
          let topVal = -1;
          for (let i = 0; i < game.parties.length; i++) {
            const v = rp[game.parties[i].id] || 0;
            if (v > topVal) { topVal = v; topP = game.parties[i]; }
          }
          const { gov, isAtVote, isInCrisis } = buildRegFlags(r);
          const govParty = game.parties.find(x => x.id === gov?.partyId);
          const govColor = govParty?.color || '#64748b';
          const govShort = govParty?.short || (gov?.partyId === 'ind' ? 'IND' : 'CIV');
          const sel = game.selectedMapRegion === r.id && activeOverlayTab === 'tMap';
          const isMyGovReg = (myGov && myGov.regId === r.id);
          const pathEl = gEl.querySelector?.('path');
          if (pathEl) {
            pathEl.setAttribute('fill', govColor);
            pathEl.setAttribute('class', `reg-shape ${sel ? 'sel-reg' : ''} ${isAtVote ? 'reg-at-vote' : (isInCrisis ? 'reg-in-crisis' : '')}`);
            const titleEl = pathEl.querySelector?.('title');
            if (titleEl) titleEl.textContent = `${r.id}: Presidente ${gov?.name || 'N/D'} (${govParty?.name || govShort}) • 1° Sondaggi: ${topP.name} (${(rp[topP.id]||0).toFixed(1)}%)`;
          }
          const circEl = gEl.querySelector?.('circle');
          if (circEl) {
            circEl.setAttribute('r', isMyGovReg ? '10' : '8.5');
            circEl.setAttribute('stroke', isAtVote ? '#fde047' : (isInCrisis ? '#ef4444' : (isMyGovReg ? '#fde047' : 'rgba(255,255,255,0.45)')));
            circEl.setAttribute('stroke-width', isMyGovReg || isAtVote || isInCrisis ? '1.8' : '0.7');
            circEl.setAttribute('class', isAtVote ? 'reg-vote-ring' : '');
          }
          const txtEl = gEl.querySelector?.('text');
          if (txtEl) {
            txtEl.setAttribute('fill', isMyGovReg || isAtVote ? '#fde047' : '#fff');
            txtEl.textContent = govShort;
          }
        });
      } else {
        const neighborsHtml = NEIGHBOR_COUNTRIES_SVG.map(c => `
          <path d="${c.d}" class="neighbor-country" />
          <text x="${c.lx}" y="${c.ly}" class="neighbor-label">${c.name}</text>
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
          const govParty = game.parties.find(x => x.id === gov?.partyId);
          const govColor = govParty?.color || '#64748b';
          const govShort = govParty?.short || (gov?.partyId === 'ind' ? 'IND' : 'CIV');
          const sel = game.selectedMapRegion === r.id && activeOverlayTab === 'tMap';
          const isMyGovReg = (myGov && myGov.regId === r.id);
          const safeAttr = r.id.replace(/"/g, '&quot;');
          const safeArg = r.id.replace(/'/g, "\\'");
          const ringStroke = isAtVote ? '#fde047' : (isInCrisis ? '#ef4444' : (isMyGovReg ? '#fde047' : 'rgba(255,255,255,0.45)'));
          const ringW = isMyGovReg || isAtVote || isInCrisis ? '1.8' : '0.7';
          return `
            <g data-reg-id="${safeAttr}" onclick="onMapRegionClick('${safeArg}')">
              <path d="${r.path}" fill="${govColor}" class="reg-shape ${sel ? 'sel-reg' : ''} ${isAtVote ? 'reg-at-vote' : (isInCrisis ? 'reg-in-crisis' : '')}"><title>${r.id}: Presidente ${gov?.name || 'N/D'} (${govParty?.name || govShort}) • 1° Sondaggi: ${topP.name} (${(rp[topP.id]||0).toFixed(1)}%)</title></path>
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
          const govParty = game.parties.find(x => x.id === gov?.partyId);
          const govColor = govParty?.color || '#64748b';
          const govShort = govParty?.short || 'IND';
          const rp = game.regionPolls?.[regId] || {};
          const top3 = [...game.parties].sort((a, b) => (rp[b.id] || 0) - (rp[a.id] || 0)).slice(0, 3);
          const cy = game.date.getFullYear(), cm = game.date.getMonth() + 1;
          const mLeft = ((gov?.nextElectionYear || 2028) - cy) * 12 + ((gov?.nextElectionMonth || 10) - cm);
          const atVote = !game.isDictatorship && mLeft <= 2;
          const inCrisis = !game.isDictatorship && (gov?.approval ?? 55) <= 35;
          const monthsShort = ['', 'Gen', 'Feb', 'Mar', 'Apr', 'Mag', 'Giu', 'Lug', 'Ago', 'Set', 'Ott', 'Nov', 'Dic'];
          const vStr = `${monthsShort[gov?.nextElectionMonth || 10] || 'Ott'} ${gov?.nextElectionYear || 2028}`;
          tip.style.borderTopColor = readablePartyColor(govColor);
          tip.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:5px;">
              <strong style="font-family:'Cinzel',serif; font-size:13px; color:#fff;">${regId}</strong>
              ${atVote ? `<span style="background:rgba(253,224,71,0.18); color:#fde047; border:1px solid #fde047; font-size:9px; font-weight:800; padding:1px 6px; border-radius:99px;">🗳️ ALLE URNE</span>` : (inCrisis ? `<span style="background:rgba(239,68,68,0.22); color:#fca5a5; border:1px solid #ef4444; font-size:9px; font-weight:800; padding:1px 6px; border-radius:99px;">⚠️ IN CRISI</span>` : `<span style="font-size:10px; color:var(--muted);">Voto: ${vStr}</span>`)}
            </div>
            <div style="display:flex; align-items:center; gap:8px; padding-bottom:6px; margin-bottom:6px; border-bottom:1px solid rgba(255,255,255,0.10);">
              <span class="mini-svg" style="width:22px; height:22px;">${govParty ? getPartySVG(govParty.id, govParty.short, govParty.color) : getRepublicSealSVG('#94a3b8', 22)}</span>
              <div style="min-width:0; flex:1; font-size:11px; line-height:1.3;">
                <div style="color:#fff; font-weight:800; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${gov?.name || 'N/D'}</div>
                <div style="color:${readablePartyColor(govColor)}; font-weight:700;">${govParty ? `${govParty.name} (${govShort})` : 'Indipendente'} • Grad. ${gov?.approval ?? 55}%</div>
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

      const quickBar = document.getElementById('regQuickBar');
      if (quickBar && activeOverlayTab === 'tMap') {
        quickBar.innerHTML = regions.map(r => {
          const gov = game.governors[r.id] || INITIAL_GOVERNORS[r.id];
          const govParty = game.parties.find(x => x.id === gov?.partyId);
          const col = govParty?.color || '#64748b';
          const isSel = game.selectedMapRegion === r.id;
          const safeArg = r.id.replace(/'/g, "\\'");
          return `<button type="button" class="reg-pill-btn ${isSel ? 'active' : ''}" style="border-left-color:${col};" onclick="onMapRegionClick('${safeArg}')">${r.id}</button>`;
        }).join('');
      }

      const reg = regions.find(r => r.id === game.selectedMapRegion) || regions[8] || regions[0];
      const safeReg = reg.id.replace(/'/g, "\\'");
      const rp = game.regionPolls[reg.id] || {};
      const myOrg = (typeof game.regOrg[reg.id] === 'object' ? game.regOrg[reg.id]?.[game.playerPartyId] : game.regOrg[reg.id]) || 50;
      const sorted = [...game.parties].sort((a,b) => (rp[b.id]||0) - (rp[a.id]||0));
      const topWin = sorted[0] || game.parties[0];
      const regCd = Math.max(0, (game.regCooldowns[reg.id] || 0) - game.turn);

      const gov = game.governors[reg.id] || INITIAL_GOVERNORS[reg.id] || { name: 'Presidente Regionale', age: 55, partyId: topWin.id, coalId: topWin.coalId || 'CDX', approval: 55, majorityPct: 52, sinceYear: 2023, nextElectionYear: 2028, nextElectionMonth: 10 };
      const govParty = game.parties.find(x => x.id === gov.partyId) || topWin;
      const isPlayerThisGov = (gov.isPlayer || gov.name === game.leader.name);
      const monthNamesShort = ['', 'Gen', 'Feb', 'Mar', 'Apr', 'Mag', 'Giu', 'Lug', 'Ago', 'Set', 'Ott', 'Nov', 'Dic'];
      const nextVoteStr = `${monthNamesShort[gov.nextElectionMonth || 10] || 'Ott'} ${gov.nextElectionYear || 2028}`;

      side.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px; flex-wrap:wrap; gap:6px;">
          <h4 style="color:var(--gold-lt); font-size:15px; margin:0;">📍 Regione ${reg.id} <span style="font-size:11px; color:var(--muted); font-weight:600;">(${reg.lean})</span></h4>
          <span style="font-size:11px; padding:2px 8px; border-radius:99px; background:${topWin.color}33; color:#fff; border:1px solid ${topWin.color}; font-weight:800; cursor:pointer;" onclick="openPartyInspectorModal('${topWin.id}')">
            1° Sondaggi: ${topWin.short} (${(rp[topWin.id]||0).toFixed(1)}%) 🔍
          </span>
        </div>

        <!-- PUNTO 10 (1.7.1): PALAZZO DELLA REGIONE, GOVERNATORE IN CARICA & POLITICA REGIONALE -->
        <div style="background:linear-gradient(145deg, rgba(15,23,42,0.92), rgba(8,13,26,0.96)); border:1px solid ${isPlayerThisGov ? 'var(--gold)' : govParty.color + '88'}; border-left:4px solid ${govParty.color}; border-radius:11px; padding:10px 12px; margin-bottom:10px;">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px; flex-wrap:wrap; margin-bottom:6px;">
            <div>
              <div style="font-size:10px; font-weight:800; text-transform:uppercase; letter-spacing:0.6px; color:var(--gold-lt);">
                🦁 Presidente della Regione (Dal ${gov.sinceYear || 2023}) ${isPlayerThisGov ? '• <span style="color:#34d399;">[SEI TU IL GOVERNATORE]</span>' : ''}
              </div>
              <div style="font-size:14px; font-weight:900; color:#fff; margin-top:1px;">
                ${polLink(gov.name)} <span style="font-size:11px; color:var(--muted); font-weight:600;">(${gov.age || 56}a)</span>
              </div>
              <div style="font-size:11px; color:var(--muted); margin-top:2px;">
                Partito: <strong style="color:${govParty.color}; cursor:pointer;" onclick="openPartyInspectorModal('${govParty.id}')">${govParty.name} (${govParty.short})</strong> •
                Giunta: <strong>${getCoalName(gov.coalId)} (${gov.majorityPct || 53}%)</strong>
              </div>
            </div>
            <div style="text-align:right; background:rgba(255,255,255,0.04); padding:4px 8px; border-radius:7px; border:1px solid var(--bd);">
              <div style="font-size:9.5px; color:var(--muted); text-transform:uppercase; font-weight:700;">Elezioni Regionali</div>
              <strong style="font-size:11.5px; color:var(--gold-lt);">🗳️ ${nextVoteStr}</strong>
            </div>
          </div>

          <div style="display:flex; justify-content:space-between; font-size:11px; margin-bottom:3px;">
            <span>Gradimento Cittadini verso il Governatore:</span>
            <strong style="color:${(gov.approval||55)>=55?'#34d399':((gov.approval||55)>=42?'#fde047':'#f87171')};">${gov.approval || 55}%</strong>
          </div>
          <div class="p-bar" style="height:6px; margin-bottom:8px;"><div class="p-fill" style="width:${gov.approval || 55}%; background:${govParty.color};"></div></div>

          ${!game.isImprisoned && !game.isRetired ? (
            isSuperPartesPres ? `
              <div style="font-size:11px; color:var(--gold-lt); background:rgba(212,175,55,0.10); border:1px solid var(--gold-bd); border-radius:7px; padding:7px 9px;">
                ⚖️ <strong>Garante dell'Unità Nazionale (Art. 87 &amp; 126 Cost.):</strong> il Presidente della Repubblica non designa candidati alla Presidenza delle Regioni né interviene nella competizione elettorale regionale.
              </div>
            ` : `
              <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:5px;">
                <button class="btn" style="padding:5px 7px; font-size:10.5px;" onclick="regionalGovAction('${safeReg}', 'pact')">
                  🤝 ${isPlayerThisGov ? 'Piano Opere (16 ⚡)' : 'Vertice Giunta (16 ⚡)'}
                </button>
                <button class="btn" style="padding:5px 7px; font-size:10.5px;" onclick="regionalGovAction('${safeReg}', 'challenge_gov')">
                  ⚔️ ${isPlayerThisGov ? 'Rimpasto Giunta (18 ⚡)' : 'Attacca Giunta (18 ⚡)'}
                </button>
                <button class="btn btn-gold" style="padding:5px 7px; font-size:10.5px;" onclick="regionalGovAction('${safeReg}', 'propose_cand')">
                  ${game.partyRole === 'member' ? '🗳️ Proponi Cand. (15 ⚡)' : '👑 Designa Candidato (15 ⚡)'}
                </button>
              </div>
            `
          ) : ''}
        </div>

        <!-- PUNTO 7 (1.8.2) & PUNTO 5 (1.9): CANDIDATO GOVERNATORE DESIGNATO (PREDEFINITO RADICATO O SCELTO MANUALMENTE) -->
        ${gov.customCandidate ? `
          <div style="background:rgba(217, 119, 6, 0.16); border:1.5px solid #f59e0b; border-left:4px solid #f59e0b; border-radius:10px; padding:9px 12px; margin-bottom:10px;">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap; margin-bottom:3px;">
              <span style="font-size:10px; font-weight:800; text-transform:uppercase; color:#fbbf24; letter-spacing:0.5px;">
                🎯 Candidato Governatore Designato per le Elezioni
              </span>
              <div style="display:flex; gap:4px; align-items:center;">
                ${gov.customCandidate.isNative ? `<span style="background:rgba(16,185,129,0.2); color:#34d399; border:1px solid #10b981; font-size:9px; font-weight:800; padding:1px 6px; border-radius:99px;">🏡 Radicato</span>` : ''}
                <span style="background:#f59e0b33; color:#fbbf24; border:1px solid #f59e0b; font-size:9.5px; font-weight:800; padding:1px 6px; border-radius:99px;">
                  ${game.parties.find(x => x.id === gov.customCandidate.partyId)?.short || gov.customCandidate.coalId}
                </span>
              </div>
            </div>
            <div style="font-size:13.5px; font-weight:900; color:#fff;">
              ${polLink(gov.customCandidate.name)}
            </div>
            <div style="font-size:10.5px; color:#cbd5e1; margin-top:2px;">
              ${gov.customCandidate.isDefault ? 'Candidato predefinito radicato del partito' : 'Candidato ufficiale schierato'} per le elezioni regionali (${nextVoteStr}) — sempre modificabile con <em>Designa Candidato</em>.
            </div>
          </div>
        ` : ''}

        <p style="margin-bottom:5px; font-size:11.5px;">Radicamento Circoli di <strong>${p.short}</strong>: <strong style="color:#34d399;">${myOrg}/100</strong> ${regCd > 0 ? `<span style="color:#fde047; font-size:10.5px;">(⏳ Cooldown: ${regCd}g)</span>` : ''}</p>
        <div class="p-bar" style="margin-bottom:8px;"><div class="p-fill" style="width:${myOrg}%; background:#10b981;"></div></div>

        ${!isInd && !game.isImprisoned && !game.isRetired ? `
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px; margin-bottom:9px;">
            <button class="btn btn-m" style="padding:6px 8px; font-size:11px; ${regCd>0?'opacity:0.55;':''}" onclick="investReg('${safeReg}', 'comizio')">
              🎤 Comizio (€ 15k • 22 ⚡ → +${myOrg>=72?2:3} Rad.)
            </button>
            <button class="btn btn-w" style="padding:6px 8px; font-size:11px; ${regCd>0?'opacity:0.55;':''}" onclick="investReg('${safeReg}', 'sede')">
              🏢 Sedi Prov. (€ 55k • 25 ⚡ → +${myOrg>=72?3:5} Rad.)
            </button>
          </div>
        ` : `<div style="font-size:11px; color:var(--muted); margin-bottom:8px;">${game.isImprisoned ? '🔒 Sei detenuto a Rebibbia.' : (isSuperPartesPres ? '👑 Il Quirinale è estraneo all\'organizzazione territoriale dei partiti.' : 'Come Indipendente puoi candidarti direttamente a Governatore della Regione coi pulsanti qui sopra.')}</div>`}

        <div style="max-height:210px; overflow-y:auto; font-size:11px; padding-right:4px;">
          ${sorted.map((pt, i) => `
            <div style="display:flex; justify-content:space-between; align-items:center; padding:4px 2px; border-bottom:1px solid var(--bd); cursor:pointer;" onclick="openPartyInspectorModal('${pt.id}')" title="Clicca per ispezionare ${pt.name}">
              <span style="color:${pt.color}; font-weight:800; display:flex; align-items:center; gap:5px;">
                <span style="width:14px; height:14px; display:inline-block;">${getPartySVG(pt.id, pt.short, pt.color)}</span>
                ${i+1}. ${pt.name} (${pt.short}) ${pt.id === gov.partyId ? '🦁' : ''} 🔍
              </span>
              <strong>${(rp[pt.id]||0).toFixed(1)}%</strong>
            </div>
          `).join('')}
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

export function renderParlTab() {
      const box = document.getElementById('cParl');
      if (!box) return;

      // Ordina i partiti rigorosamente da ESTREMA SINISTRA (ideoScore 0.0 -> lato sinistro dell'Aula) a ESTREMA DESTRA (ideoScore 4.0 -> lato destro dell'Aula)!
      const ord = [...game.parties].filter(pt => pt.seats > 0).sort((a,b) => getPartyIdeoScore(a) - getPartyIdeoScore(b));

      const assign = [];
      ord.forEach(pt => {
        for (let i = 0; i < pt.seats; i++) assign.push(pt);
      });
      while (assign.length < 400) assign.push({ short: "Misto", color: "#64748b", name: "Gruppo Misto" });

      const dots = _HEMICYCLE_COORDS.map((pt, i) => {
        const partyObj = assign[i] || { color: "#64748b", name: "Gruppo Misto" };
        return `<circle cx="${pt.x}" cy="${pt.y}" r="4.3" fill="${partyObj.color}" stroke="#050811" stroke-width="0.6"><title>${partyObj.name} (${partyObj.seats||0} seggi)</title></circle>`;
      }).join('');

      const govS = game.parties.filter(pt => pt.inGov).reduce((s, pt) => s + pt.seats, 0);
      const govParties = game.parties.filter(pt => pt.inGov && pt.seats > 0);
      const oppParties = game.parties.filter(pt => !pt.inGov && pt.seats > 0);
      const curStateForm = STATE_FORMS.find(s => s.id === game.stateForm) || STATE_FORMS[0];
      const isPresidential = (game.stateForm === 'presidenziale');

      box.innerHTML = `
        <div class="palace-header-crest">
          ${getRepublicSealSVG('#d4af37', 40)}
          <h3>${game.isDictatorship ? 'ASSEMBLEA NAZIONALE DEL REGIME' : 'PARLAMENTO DELLA REPUBBLICA &amp; COLLE DEL QUIRINALE'}</h3>
          <div style="font-size:11px; color:#cbd5e1; margin-top:2px;">Camera dei Deputati (400 Seggi) • Palazzo Madama • Presidenza della Repubblica</div>
        </div>
        <!-- PUNTO 3 (1.7): BANNER ESPLICITO DEI PARTITI AL GOVERNO ANCHE NELLA SCHEDA EMICICLO -->
        <div class="box" style="border-color:#10b981; background:linear-gradient(135deg, rgba(16,185,129,0.10), rgba(11,18,32,0.95)); margin-bottom:12px;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:6px;">
            <div>
              <strong style="color:#34d399; font-size:13px;">🟢 Partiti di Maggioranza al Governo (${govS}/400 seggi — ${game.isTechnicalGov ? 'Governo Tecnico' : `Coalizione ${getCoalName(game.currentGovCoalId)}`}):</strong>
            </div>
            <span style="font-size:11px; color:var(--gold-lt); font-weight:800;">
              ${isPresidential ? `Presidente Esecutivo: ${polLink(game.president.name)}` : `Premier: ${polLink(game.currentPM)}`}
            </span>
          </div>
          <div style="display:flex; flex-wrap:wrap; gap:6px;">
            ${govParties.map(pt => `
              <span style="display:inline-flex; align-items:center; gap:5px; background:var(--bg-0); border:1px solid ${pt.color}; padding:3px 8px; border-radius:6px; font-size:11px; cursor:pointer;" onclick="openPartyInspectorModal('${pt.id}')">
                <span style="color:${pt.color}; font-weight:800;">${pt.name} (${pt.short})</span>
                <strong style="color:#fff;">${pt.seats} seggi</strong>
                <span style="color:var(--muted);">• ${polLink(pt.leader)}</span>
              </span>
            `).join('')}
          </div>
          ${oppParties.length > 0 ? `
            <div style="font-size:10.5px; color:var(--muted); margin-top:6px;">
              🔴 <strong>Opposizione (${400 - govS} seggi):</strong> ${oppParties.map(pt => `<span style="cursor:pointer; color:${pt.color}; font-weight:700;" onclick="openPartyInspectorModal('${pt.id}')">${pt.short} (${pt.seats})</span>`).join(' • ')}
            </div>
          ` : ''}
        </div>

        <div class="grid2">
          <div class="box" style="text-align:center; margin-bottom:0;">
            <h4 style="color:${game.isDictatorship?'#fca5a5':'var(--gold-lt)'}; margin-bottom:4px;">
              ${game.isDictatorship ? `🦅 Assemblea Nazionale del Regime (${govS}/400 Seggi al Regime)` : '🏛️ Emiciclo Camera dei Deputati (Sinistra ⬅️ Centro ➡️ Destra)'}
            </h4>
            <div style="font-size:11px; color:var(--muted); margin-bottom:4px;">
              🔔 Pres. Camera: <strong style="color:#fff;">${polLink(game.chamberSpeaker?.id || 'fontana_l', game.chamberSpeaker?.name || 'Lorenzo Fontana')}</strong> (${(game.parties.find(x=>x.id===game.chamberSpeaker?.partyId)?.short)||'Lega'}) •
              🏛️ Pres. Senato: <strong style="color:#fff;">${polLink(game.senateSpeaker?.id || 'larussa', game.senateSpeaker?.name || 'Ignazio La Russa')}</strong> (${(game.parties.find(x=>x.id===game.senateSpeaker?.partyId)?.short)||'FdI'})
            </div>
            <svg viewBox="0 0 520 260" style="width:100%; max-width:520px; height:auto;">
              <text x="45" y="252" fill="#fca5a5" font-size="9" font-weight="800">⬅️ SINISTRA</text>
              <text x="260" y="252" text-anchor="middle" fill="#67e8f9" font-size="9" font-weight="800">CENTRO</text>
              <text x="475" y="252" text-anchor="end" fill="#93c5fd" font-size="9" font-weight="800">DESTRA ➡️</text>
              ${dots}
              <rect x="200" y="214" width="120" height="20" rx="5" fill="#121b2e" stroke="${game.isDictatorship?'#ef4444':'#e2b93b'}" stroke-width="1.4"/>
              <text x="260" y="227" text-anchor="middle" fill="#fde047" font-size="9.5" font-weight="800">${game.isDictatorship ? `REGIME (${govS})` : `GOVERNO (${govS})`}</text>
            </svg>
            <div style="display:flex; flex-wrap:wrap; gap:6px; justify-content:center; margin-top:6px;">
              ${ord.map(pt => `<div style="background:var(--bg-2); border:1px solid ${pt.color}; padding:3px 7px; border-radius:5px; font-size:10.5px; cursor:pointer;" onclick="openPartyInspectorModal('${pt.id}')" title="Clicca per aprire la scheda di ${pt.name}"><span style="color:${pt.color};">■</span> <strong>${pt.short}:</strong> ${pt.seats} ${pt.inGov?'🟢':''}</div>`).join('')}
            </div>
          </div>

          <div class="box" style="margin-bottom:0;">
            ${game.isDictatorship ? `
              <h4 style="color:#fca5a5; margin-bottom:8px;">🦅 Guida Suprema dello Stato & Controllo Istituzionale</h4>
              <div style="font-size:15px; font-weight:900; color:#fff; margin-bottom:4px;">Capo del Regime: ${polLink('player_leader_pol', game.leader.name)}</div>
              <div style="font-size:11.5px; color:var(--gold-lt); margin-bottom:8px;">Assetto: <strong>${game.dictatorshipName}</strong> (Quirinale esautorato)</div>
              <p style="margin-bottom:10px;">
                Le prerogative del Presidente della Repubblica (${polLink(game.president.name)}) sono state sospese dal Consiglio Supremo.<br>
                • Partiti messi fuori legge dal Regime: <strong style="color:#fca5a5;">${game.outlawedParties.length}</strong><br>
                • Rischio Rivolta Popolare: <strong style="color:${game.revoltRisk>=60?'#ef4444':'#fde047'};">${game.revoltRisk}%</strong>
              </p>
              <button class="btn btn-r" style="width:100%;" onclick="showTab('tCoal')">
                🚫 Vai al Tribunale Speciale per Mettere Fuori Legge i Partiti →
              </button>
            ` : `
              <h4 style="color:var(--gold-lt); margin-bottom:8px;">👑 Colle del Quirinale & Presidenza della Repubblica</h4>
              <div style="font-size:15px; font-weight:900; color:#fff; margin-bottom:3px;">
                Presidente della Repubblica: ${polLink(game.president.name)} (${game.president.age}a) ${game.president.isPlayer ? '<span style="background:var(--gold); color:#000; font-size:10px; padding:2px 6px; border-radius:4px; margin-left:4px;">👑 SEI TU IL PRESIDENTE DELLA REPUBBLICA</span>' : ''}
              </div>
              <div style="font-size:11.5px; color:var(--gold-lt); margin-bottom:6px;">Ordinamento: <strong>${curStateForm.icon} ${curStateForm.name}</strong> • Scadenza: <strong>${fmtDate(game.president.endDate)}</strong></div>
              <p style="margin-bottom:8px;">Ruolo Istituzionale: <strong>${game.president.area}</strong> • Fiducia Istituzionale: <strong>${game.president.trust}%</strong></p>
              <div class="p-bar" style="margin-bottom:12px;"><div class="p-fill" style="width:${game.president.trust}%; background:var(--gold);"></div></div>
              ${!game.isImprisoned && !game.isRetired ? `
                ${game.president.isPlayer ? `
                  <div style="background:rgba(212,175,55,0.12); border:1px solid var(--gold); border-radius:8px; padding:10px; margin-bottom:8px;">
                    <div style="font-size:12px; font-weight:800; color:var(--gold-lt); margin-bottom:6px;">
                      🦅 ${isPresidential ? `Poteri Esecutivi del Presidente della Repubblica (${game.leader.name}):` : `Prerogative Costituzionali del Presidente della Repubblica (${game.leader.name}):`}
                    </div>
                    <div style="display:flex; flex-direction:column; gap:6px;">
                      <button class="btn btn-m" onclick="quirinalePlayerAction('moral_suasion')">🎙️ ${isPresidential ? 'Messaggio Presidenziale alla Nazione (15 ⚡ → +5% Prestigio, +8% Stab., -6 pt Spread)' : 'Monito del Colle & Moral Suasion (15 ⚡ → +5% Prestigio, +8% Stab., -6 pt Spread)'}</button>
                      <button class="btn" onclick="quirinalePlayerAction('remand')">📜 ${isPresidential ? 'Poni Veto Sospensivo Presidenziale su Legge del Parlamento (20 ⚡)' : 'Rinvia Legge alle Camere ex Art. 74 Cost. (20 ⚡ → +8% Fiducia Colle, +6% Prestigio)'}</button>
                      <button class="btn btn-w" style="${!isPresidential && game.govStability > 38 && govS >= 201 ? 'opacity:0.6;' : ''}" onclick="quirinalePlayerAction('consult')">🏛️ ${isPresidential ? 'Nomina / Revoca Direttamente i Ministri del Gabinetto Presidenziale (25 ⚡)' : `Rinvia il Governo ${game.currentPM} alle Camere per Verifica di Fiducia (25 ⚡ • Solo in crisi: Stab. ≤ 38%)`}</button>
                      ${!isPresidential ? `<button class="btn btn-r" onclick="quirinalePlayerAction('dissolve')">🗳️ Sciogli le Camere ex Art. 88 Cost. e Indici Elezioni (35 ⚡)</button>` : ''}
                    </div>
                  </div>
                ` : `
                  <div style="display:flex; flex-direction:column; gap:8px;">
                    <button class="btn" onclick="quirinaleAudienceAction()">🤝 Udienza Riservata al Colle (15 ⚡ → +8% Fiducia Quirinale)</button>
                    <div style="font-size:11px; color:var(--muted); background:rgba(255,255,255,0.03); border:1px solid var(--bd); border-radius:7px; padding:8px 10px; line-height:1.45;">
                      ⚖️ <strong>Art. 85 &amp; 86 Cost. — Mandato Settennale:</strong> l'elezione del Presidente della Repubblica si tiene automaticamente <strong>solo alla scadenza naturale del mandato (${fmtDate(game.president.endDate)})</strong> oppure in caso di dimissioni o impedimento permanente/decesso del Capo dello Stato.
                    </div>
                  </div>
                `}
              ` : `<div style="font-size:11px; color:#f87171;">🔒 ${game.isImprisoned ? 'Sei detenuto a Rebibbia: puoi chiedere la Grazia Presidenziale nella scheda Carriera.' : 'Modalità Spettatore attiva.'}</div>`}
            `}
          </div>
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
          const pr = PRESET_POLITICIANS.find(x => x.id === selEl?.value) || PRESET_POLITICIANS[0];
          if (pr && (pr.partyId === 'ind' || pr.role === 'president')) {
            isInd = true;
            col = '#e2e8f0';
          } else {
            const selP = INITIAL_PARTIES.find(x => x.id === (pr?.partyId || selectedStartPartyId)) || INITIAL_PARTIES[0];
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

      document.body.classList.toggle('theme-ind', isInd && !isRegime && !game.isImprisoned);
      document.body.classList.toggle('theme-regime', isRegime);

      const readable = (isInd && !isRegime && !game.isImprisoned) ? '#f8fafc' : readablePartyColor(col);
      if (rootStyle) {
        rootStyle.setProperty('--party-color', col);
        rootStyle.setProperty('--party-readable', readable);
        rootStyle.setProperty('--party-rgb', hexToRgbTuple(readable));
        rootStyle.setProperty('--party-raw-rgb', hexToRgbTuple(col));
      }
    }

export function updateAllUI() {
      const p = getP();
      if (!p) return;
      applyDynamicPartyTheme();

      const isInd = (game.partyRole === 'independent' || game.playerPartyId === 'ind' || p?.id === 'ind' || game.partyRole === 'president_rep');
      const isSec = (game.partyRole === 'secretary');
      const stateFormObj = STATE_FORMS.find(s => s.id === game.stateForm) || STATE_FORMS[0];
      const myMin = getPlayerMinistry();
      const myGov = getPlayerGovernorship();
      const isSenSpeaker = (!game.isDictatorship && game.senateSpeaker?.name === game.leader.name);
      const isChamSpeaker = (!game.isDictatorship && game.chamberSpeaker?.name === game.leader.name);

      // Aggiorna dinamicamente le etichette del nuovo menu istituzionale (senza mai rimuovere le icone SVG inline)
      const setInstNavLabel = (tabId, text) => {
        const lbl = document.querySelector(`.inst-nav-btn[data-tab="${tabId}"] .inst-nav-label`);
        if (lbl && lbl.textContent !== text) lbl.textContent = text;
      };
      setInstNavLabel('tCareer', game.isImprisoned ? 'Rebibbia' : 'Politici');
      setInstNavLabel('tCoal', game.isDictatorship ? 'Fuorilegge' : 'Partiti');
      setInstNavLabel('tMin', game.isDictatorship ? 'Giunta' : 'Governo');
      setInstNavLabel('tParl', game.isDictatorship ? 'Assemblea' : 'Parlamento');
      const partiesCountEl = document.getElementById('navPartiesCount');
      if (partiesCountEl) partiesCountEl.textContent = String((game.parties || []).length);

      // Topbar Identity (cliccabile per aprire la scheda del proprio partito — Punto 6)
      const logoEl = document.getElementById('topLogo');
      if (logoEl) {
        if (logoEl.dataset?.curParty !== p.id || !logoEl.innerHTML.trim()) {
          logoEl.innerHTML = (p.customLogoCfg)
            ? renderCustomPartyLogoSVG(p.customLogoCfg, p.short, p.color)
            : getPartySVG(p.id, p.short, p.color);
          if (logoEl.dataset) logoEl.dataset.curParty = p.id;
        }
        logoEl.style.cursor = p.id !== 'ind' ? 'pointer' : 'default';
        logoEl.title = p.id !== 'ind' ? `Clicca per ispezionare ${p.name}` : '';
        logoEl.onclick = () => { if (p.id !== 'ind') openPartyInspectorModal(p.id); };
      }
      const leaderEl = document.getElementById('topLeader');
      if (leaderEl) {
        leaderEl.innerText = `${game.leader.name} (${game.leader.age}a)`;
        leaderEl.style.cursor = 'pointer';
        leaderEl.title = `Clicca per aprire la tua scheda politica e carriera`;
        leaderEl.onclick = () => openPoliticianCardModal(game.leader.name);
      }

      // Punto 1, 2, 3, 7, 10 (1.7.1): Badge di ruolo in alto mostra sempre l'unica carica istituzionale effettiva
      const roleEl = document.getElementById('topRole');
      if (roleEl) {
        if (game.isImprisoned) {
          roleEl.className = 'pill-role r-opp';
          roleEl.innerText = `⛓️ Detenuto a Rebibbia (${game.prisonDaysLeft}g)`;
        } else if (game.isDictatorship) {
          roleEl.className = 'pill-role r-dict';
          roleEl.innerText = '🦅 Capo del Regime';
        } else if (game.president.isPlayer) {
          roleEl.className = 'pill-role r-pm';
          roleEl.innerText = '👑 Presidente della Repubblica';
        } else if (normPolName(game.currentPM) === normPolName(game.leader.name) && (p.inGov || game.isTechnicalGov)) {
          roleEl.className = 'pill-role r-pm';
          roleEl.innerText = game.stateForm === 'cancellierato' ? '🏛️ Cancelliere Federale' : '👑 Presidente del Consiglio';
        } else if (isSenSpeaker) {
          roleEl.className = 'pill-role r-pm';
          roleEl.innerText = '🏛️ Presidente del Senato';
        } else if (isChamSpeaker) {
          roleEl.className = 'pill-role r-pm';
          roleEl.innerText = '🔔 Presidente della Camera';
        } else if (myMin) {
          roleEl.className = 'pill-role r-gov';
          roleEl.innerText = `🏛️ Ministro: ${myMin.ministry.name.replace(/^[^\s]+\s/, '')}`;
        } else if (myGov) {
          roleEl.className = 'pill-role r-gov';
          roleEl.innerText = `🦁 Governatore ${myGov.regId}`;
        } else if (isInd) {
          roleEl.className = 'pill-role r-ind';
          roleEl.innerText = p.inGov ? '🏛️ Indipendente al Governo' : '📄 Libero Indipendente';
        } else if (p.inGov) {
          roleEl.className = 'pill-role r-gov';
          roleEl.innerText = '🏛️ Maggioranza di Governo';
        } else {
          roleEl.className = 'pill-role r-opp';
          roleEl.innerText = '⚔️ Opposizione';
        }
      }

      const subEl = document.getElementById('topSub');
      if (subEl) {
        const offTxt = game.president.isPlayer
          ? ' • 👑 Presidente della Repubblica (Quirinale)'
          : (isSenSpeaker
            ? ' • 🏛️ Presidente del Senato (2ª Carica dello Stato)'
            : (isChamSpeaker
              ? ' • 🔔 Presidente della Camera (3ª Carica dello Stato)'
              : (myMin
                ? ` • 💼 Titolare ${myMin.ministry.name}`
                : (myGov ? ` • 🦁 Presidente della Regione ${myGov.regId}` : ''))));
        const rTxt = game.isImprisoned
          ? 'Ex-Leader Detenuto (Partito sciolto per eversione)'
          : (game.president.isPlayer
            ? 'Presidente della Repubblica'
            : (isInd ? 'Personalità Indipendente' : (isSec ? `Segretario di ${p.name}` : `Capocorrente in ${p.name} (Segr: ${p.leader})`)));
        subEl.innerText = `${rTxt}${offTxt} • ${getIdeoLabel(game.leader.personalIdeo)}`;
      }

      // KPI Strip con etichette dinamiche contestuali e animazione fluida dei numeri
      const elPollL = document.getElementById('kPollL');
      if (elPollL) elPollL.innerText = isInd ? (game.president.isPlayer ? 'Autorevolezza' : 'Influenza Civica') : 'Consenso & Seggi';
      const elPoll = document.getElementById('kPoll');
      if (elPoll) {
        if (isInd && game.president.isPlayer) {
          setAnimatedMetric(elPoll, 'kpi_poll', game.president.trust ?? 82, v => `Colle ${Math.round(v)}%`);
        } else if (isInd) {
          setAnimatedMetric(elPoll, 'kpi_poll', p.poll, v => `Inf. ${v.toFixed(1)}%`);
        } else {
          setAnimatedMetric(elPoll, 'kpi_poll', p.poll, v => `${v.toFixed(1)}% (${p.seats}s)`);
        }
      }

      const elIntL = document.getElementById('kIntL');
      if (elIntL) elIntL.innerText = game.president.isPlayer ? 'Equilibrio Colle' : (isInd ? 'Rete Civica' : (isSec ? 'Controllo Partito' : 'Forza Corrente'));
      const elInt = document.getElementById('kInt');
      if (elInt) setAnimatedMetric(elInt, 'kpi_int', game.leader.internalSupport, v => `${Math.round(v)}%`);

      const elTrustL = document.getElementById('kTrustL');
      if (elTrustL) elTrustL.innerText = game.president.isPlayer ? 'Fiducia Quirinale' : (isInd ? 'Autonomia' : (isSec ? 'Fiducia Base' : 'Fiducia Segr.'));
      const elTrust = document.getElementById('kTrust');
      if (elTrust) {
        const tr = game.isImprisoned ? 0 : (game.president.isPlayer ? (game.president.trust ?? 82) : (isInd ? 100 : (p.leaderTrust ?? 78)));
        setAnimatedMetric(elTrust, 'kpi_trust', tr, v => `${Math.round(v)}%`);
        elTrust.style.color = tr < 45 ? '#ef4444' : '#fde047';
      }
      const elPrest = document.getElementById('kPrest');
      if (elPrest) setAnimatedMetric(elPrest, 'kpi_prest', game.leader.prestige, v => `${Math.round(v)}%`);
      const elFunds = document.getElementById('kFunds');
      if (elFunds) setAnimatedMetric(elFunds, 'kpi_funds', game.funds, v => `€ ${Math.round(v)}k`);
      const elAP = document.getElementById('kAP');
      if (elAP) setAnimatedMetric(elAP, 'kpi_ap', game.ap, v => `${Math.round(v)} ⚡`);
      const elStabL = document.getElementById('kStabL');
      if (elStabL) elStabL.innerText = game.isDictatorship ? 'Rischio Rivolta' : (game.isTechnicalGov ? (game.techGovMode === 'pure_tech' ? 'Tenuta Tecnico' : 'Tenuta Unità Naz.') : 'Stabilità Gov');
      const elStab = document.getElementById('kStab');
      if (elStab) {
        if (game.isDictatorship) setAnimatedMetric(elStab, 'kpi_stab', game.revoltRisk, v => `Rivolta ${Math.round(v)}%`);
        else setAnimatedMetric(elStab, 'kpi_stab', game.govStability, v => `${Math.round(v)}%`);
      }
      const elMacro = document.getElementById('kMacro');
      if (elMacro) elMacro.innerText = `${game.spread} pt | ${game.gdp >= 0 ? '+' : ''}${game.gdp}%`;
      const elLegL = document.getElementById('kLegL');
      if (elLegL) elLegL.innerText = game.isDictatorship ? 'Stato Camere' : 'Fine Legislatura';
      const elLegV = document.getElementById('kLegV');
      if (elLegV) elLegV.innerText = game.isDictatorship ? 'Sospesa (Regime)' : fmtDate(game.nextElectionDate);

      // Cronometro della Repubblica (in alto + Pulsantiera Flottante Sempre Visibile — Punto 14)
      const topDateEl = document.getElementById('topDate');
      if (topDateEl) topDateEl.innerText = fmtDate(game.date);
      const turnPill = document.getElementById('topTurnPill');
      if (turnPill) turnPill.innerText = `Giorno ${game.turn} • ${game.isDictatorship ? '🦅 ' + game.dictatorshipName : stateFormObj.icon + ' ' + stateFormObj.name}`;
      const intlPill = document.getElementById('topIntlPill');
      if (intlPill) intlPill.innerText = `${game.inEU ? '🇪🇺 Membro UE' : '🇮🇹 Italexit (Fuori UE)'} • ${game.inNATO ? '🛡️ Membro NATO' : '🕊️ Fuori NATO'}`;

      const fDate = document.getElementById('ftDateTxt');
      if (fDate) fDate.innerText = `📅 ${fmtDate(game.date)}`;
      const fTurn = document.getElementById('ftTurnTxt');
      if (fTurn) fTurn.innerText = `Giorno ${game.turn}`;
      const fAP = document.getElementById('ftApTxt');
      if (fAP) fAP.innerText = `${game.ap} ⚡`;
      const fFunds = document.getElementById('ftFundsTxt');
      if (fFunds) fFunds.innerText = `€ ${game.funds}k`;

      // Ribbons (Campagna Elettorale, Campagna Referendaria 30g, Regime)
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
          const rt = document.getElementById('refRibbonTitle');
          if (rt) rt.innerText = `${game.activeReferendum.title} (${game.activeReferendum.targetLabel})`;
          const rd = document.getElementById('refRibbonDays');
          if (rd) rd.innerText = game.activeReferendum.daysLeft;
          const ry = document.getElementById('refRibbonYes');
          if (ry) ry.innerText = `${game.activeReferendum.yesPct.toFixed(1)}%`;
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

      // Left Sidebar Polls: Scala dinamica + in-place DOM update anti-flicker (Punto 11) + colori leggibili (Punto 3)
      const pollsBox = document.getElementById('pollsBox');
      if (pollsBox) {
        const sortedP = [...game.parties].sort((a,b) => b.poll - a.poll);
        const maxPollVal = Math.max(...sortedP.map(x => x.poll || 0), 35);
        const maxScale = Math.max(40, Math.ceil(maxPollVal / 10) * 10);

        const existingRows = typeof pollsBox.querySelectorAll === 'function' ? pollsBox.querySelectorAll('.poll-r') : [];
        const canReuse = existingRows.length === sortedP.length && Array.from(existingRows).every((row, i) => row.dataset.partyId === sortedP[i].id);

        if (canReuse) {
          sortedP.forEach((x, i) => {
            const row = existingRows[i];
            const fillW = Math.min(100, Math.max(2.5, (x.poll / maxScale) * 100)).toFixed(1);
            const rankEl = row.querySelector('.poll-rank');
            if (rankEl) rankEl.textContent = String(i + 1).padStart(2, '0');
            const valEl = row.querySelector('.poll-val');
            if (valEl) {
              setAnimatedMetric(valEl, `poll_${x.id}`, x.poll, v => `${v.toFixed(1)}% <span style="font-size:10px; color:var(--muted);">(${x.seats}s)</span>`);
            }
            const fillEl = row.querySelector('.p-fill');
            if (fillEl) fillEl.style.width = fillW + '%';
            if (x.id === p.id && !isInd) {
              row.style.background = 'rgba(var(--party-rgb), 0.14)';
              row.style.border = '1px solid var(--party-border)';
            } else {
              row.style.background = '';
              row.style.border = '';
            }
          });
        } else {
          pollsBox.innerHTML = sortedP.map((x, idx) => {
            const fillW = Math.min(100, Math.max(2.5, (x.poll / maxScale) * 100)).toFixed(1);
            const logoSvg = x.customLogoCfg
              ? renderCustomPartyLogoSVG(x.customLogoCfg, x.short, x.color)
              : getPartySVG(x.id, x.short, x.color);
            _lastNumMap.set(`poll_${x.id}`, x.poll);
            return `
              <div class="poll-r" data-party-id="${x.id}" title="Clicca per aprire la scheda di ${x.name}" style="cursor:pointer; ${x.id===p.id && !isInd ? 'background:rgba(var(--party-rgb),0.14); border:1px solid var(--party-border);' : ''}" onclick="openPartyInspectorModal('${x.id}')">
                <div class="poll-h">
                  <span class="poll-id" style="color:${x.id===p.id && !isInd ? 'var(--gold-lt)' : 'var(--txt)'};">
                    <span class="poll-rank">${String(idx + 1).padStart(2, '0')}</span>
                    <span class="mini-svg">${logoSvg}</span>
                    <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap; color:${readablePartyColor(x.color)}; font-weight:700;">${x.short} — ${polLink(x.leader)} ${x.inGov?'<span title="Partito al Governo">🟢</span>':''}</span>
                  </span>
                  <strong class="poll-val">${x.poll.toFixed(1)}% <span style="font-size:10px; color:var(--muted);">(${x.seats}s)</span></strong>
                </div>
                <div class="p-bar"><div class="p-fill" style="width:${fillW}%; background:${x.color}; box-shadow:0 0 8px ${x.color}66;"></div></div>
              </div>
            `;
          }).join('');
        }
      }

      // Quirinale Box (Punto 5 & Punto 6: mai mostrare vecchia carica ministeriale sotto il Presidente della Repubblica)
      const qName = document.getElementById('qName');
      if (qName) {
        qName.innerHTML = game.isDictatorship
          ? `${polLink(game.president.name)} (Esautorato)`
          : `${polLink(game.president.name)} (${game.president.age}a)${game.president.isPlayer ? ' <span style="color:var(--gold-lt);">[TU]</span>' : ''}`;
      }
      const qArea = document.getElementById('qArea');
      if (qArea) {
        const cleanArea = (game.president.area && !/^Ministro\b/i.test(game.president.area) && !/Garante della Costituzione/i.test(game.president.area))
          ? game.president.area
          : 'Presidente della Repubblica';
        qArea.innerText = game.isDictatorship ? 'Prerogative sospese dal Regime' : cleanArea;
      }
      const qEnd = document.getElementById('qEnd');
      if (qEnd) qEnd.innerText = fmtDate(game.president.endDate);
      const qTrust = document.getElementById('qTrust');
      if (qTrust) qTrust.innerText = `${game.president.trust}%`;

      // Coalitions Box (con badge dei partiti cliccabili — Punto 6)
      const coalsBox = document.getElementById('coalsBox');
      if (coalsBox) {
        const coalTotals = {};
        game.parties.forEach(pt => {
          const cid = pt.coalId || 'none';
          if (!coalTotals[cid]) coalTotals[cid] = { poll: 0, seats: 0, parties: [] };
          coalTotals[cid].poll += pt.poll;
          coalTotals[cid].seats += pt.seats;
          coalTotals[cid].parties.push(pt);
        });
        coalsBox.innerHTML = Object.entries(coalTotals).map(([cid, data]) => `
          <div style="background:var(--bg-0); border:1px solid var(--bd); border-radius:7px; padding:6px 8px;">
            <div style="display:flex; justify-content:space-between; font-weight:800;">
              <span style="color:var(--gold-lt);">${getCoalName(cid)}</span>
              <span>${data.poll.toFixed(1)}% (${data.seats} seggi)</span>
            </div>
            <div style="font-size:10.5px; color:var(--muted); margin-top:4px; display:flex; flex-wrap:wrap; gap:4px;">
              ${data.parties.map(pt => `<span style="cursor:pointer; color:${pt.color}; font-weight:800; background:rgba(255,255,255,0.04); padding:1px 5px; border-radius:4px; border:1px solid ${pt.color}55;" onclick="openPartyInspectorModal('${pt.id}')" title="Ispeziona ${pt.name}">${pt.short}${pt.inGov ? ' 🟢' : ''}</span>`).join('')}
            </div>
          </div>
        `).join('');
      }

      // Right Sidebar KPIs (Punto 5, Punto 7 & Punto 21: cliccabilità nomi + Presidente della Repubblica + adattamento forma di Stato)
      const rightKpis = document.getElementById('rightKpis');
      if (rightKpis) {
        const isPresForm = (game.stateForm === 'presidenziale');
        const pmTitle = game.isDictatorship ? 'Capo del Regime:' : (game.stateForm === 'cancellierato' ? 'Cancelliere Federale:' : (game.stateForm === 'premierato' ? 'Premier Eletto:' : 'Presidente del Consiglio:'));
        const senTitle = game.stateForm === 'federale' ? 'Pres. Senato delle Regioni:' : 'Pres. Senato:';
        rightKpis.innerHTML = `
          <div>👑 <strong>${isPresForm ? 'Presidente Repubblica & Esecutivo:' : 'Presidente della Repubblica:'}</strong> ${polLink(game.president.name)}${game.president.isPlayer ? ' <span style="color:var(--gold-lt);">(TU)</span>' : ''}</div>
          ${!isPresForm ? `<div>🏛️ <strong>${pmTitle}</strong> ${polLink(game.currentPM)}</div>` : ''}
          ${myMin ? `<div>💼 <strong>Tuo Dicastero:</strong> <span style="color:#34d399; font-weight:800;">${myMin.ministry.name}</span></div>` : ''}
          ${myGov ? `<div>🦁 <strong>Tua Regione:</strong> <span style="color:#fde047; font-weight:800;">Presidente Regione ${myGov.regId}</span></div>` : ''}
          <div>🪑 <strong>${senTitle}</strong> ${polLink(game.senateSpeaker?.name || 'Ignazio La Russa')}${isSenSpeaker ? ' <span style="color:var(--gold-lt);">(TU)</span>' : ''}</div>
          <div>🔔 <strong>Pres. Camera:</strong> ${polLink(game.chamberSpeaker?.name || 'Lorenzo Fontana')}${isChamSpeaker ? ' <span style="color:var(--gold-lt);">(TU)</span>' : ''}</div>
          <div>📜 <strong>Ordinamento:</strong> ${game.isDictatorship ? '🦅 ' + game.dictatorshipName : stateFormObj.icon + ' ' + stateFormObj.name}</div>
          <div>🌍 <strong>Relazioni Esteri:</strong> 🇺🇸 ${Math.round(game.foreignRels.usa||0)} • 🇪🇺 ${Math.round(game.foreignRels.eu_com||0)} • 🇺🇦 ${Math.round(game.foreignRels.ukraine||0)} • 🇷🇺 ${Math.round(game.foreignRels.russia||0)}</div>
        `;
      }

      // Mappa dell'Italia sempre renderizzata (fissa al centro)
      renderMapTab();

      // Render lazy solo della finestra overlay attualmente aperta (60fps con 920 politici)
      const tabRenderers = {
        tCareer: renderCareerTab,
        tComm: renderCommTab,
        tProg: renderProgTab,
        tLaws: renderLawsTab,
        tCoal: renderCoalTab,
        tMin: renderMinTab,
        tGov: renderGovTab,
        tForeign: renderForeignTab,
        tParl: renderParlTab
      };
      if (activeOverlayTab && tabRenderers[activeOverlayTab]) {
        tabRenderers[activeOverlayTab]();
      }
      const badgeEl = document.getElementById('ansaCountBadge');
      const feedBoxEl = document.getElementById('feedBox');
      if (badgeEl && feedBoxEl && feedBoxEl.children) {
        badgeEl.textContent = String(feedBoxEl.children.length);
      }
    }

    /* PUNTO 6 (v6.2): ISPETTORE GLOBALE DEL PARTITO CLICCABILE DA QUALSIASI MENU DEL GIOCO!
       Mostra struttura interna, 3 correnti, segretario, esponenti/ministri, programma sui 14 dossier, relazioni bilaterali e tutti i pulsanti di interazione! */
/* PUNTO 16 & 20: MODAL SCHEDA POLITICO & BUSSOLA POLITICA 2D */
export function closePoliticianModal() {
  const bg = document.getElementById('politicianModalBg');
  if (bg) bg.classList.remove('open');
}

export function openPoliticianCardModal(polId) {
  let target = null;
  const isPlayer = (polId === 'player_leader_pol' || polId === 'player' || polId === game.leader.name);
  if (!isPlayer && isNonPersonLabel(cleanPolDisplayName(polId))) {
    return;
  }
  if (isPlayer) {
    const pPol = ensurePlayerInPoliticians();
    const rawList = [
      ...(pPol && Array.isArray(pPol.history) ? pPol.history : []),
      ...(Array.isArray(game.leader.history) ? game.leader.history : []),
      ...(Array.isArray(game.politicianHistoryMap?.[pPol?.id || 'player_leader_pol']) ? game.politicianHistoryMap[pPol?.id || 'player_leader_pol'] : [])
    ];
    const mergedHistory = [];
    const seenH = new Set();
    rawList.forEach(h => {
      if (h && !seenH.has(h)) {
        seenH.add(h);
        mergedHistory.push(h);
      }
    });
    if (mergedHistory.length === 0) {
      mergedHistory.push('Deputato della Repubblica (Dal 2022)');
    }
    target = {
      id: pPol ? pPol.id : 'player_leader_pol',
      name: game.leader.name,
      age: game.leader.age || pPol?.age || 49,
      gender: game.leader.gender || pPol?.gender || 'M',
      region: game.leader.region || pPol?.region || 'Lazio',
      partyId: (game.partyRole === 'independent' || game.partyRole === 'president_rep' ? 'ind' : game.playerPartyId),
      role: (game.president?.isPlayer ? 'Presidente della Repubblica' : (normPolName(game.currentPM) === normPolName(game.leader.name) ? 'Presidente del Consiglio' : (game.partyRole === 'secretary' ? 'Segretario Nazionale' : (game.partyRole === 'member' ? 'Membro / Capocorrente' : 'Leader Indipendente')))),
      pref: pPol?.pref || 'governo',
      comp: pPol?.comp || 88,
      clout: game.leader.prestige || pPol?.clout || 80,
      loyalty: pPol?.loyalty || 100,
      ideo: pPol?.ideo,
      compass: pPol?.compass || game.leader.compass || { economic: 0.0, social: 0.0, ideoScore: game.leader.personalIdeo || 2.0 },
      bio: pPol?.bio || `Leader politico protagonista della vita parlamentare italiana. Prestigio personale: ${game.leader.prestige || 75}%, fiducia interna dei militanti: ${game.leader.internalSupport || 75}%.`,
      history: mergedHistory
    };
  } else {
    target = getPoliticianById(polId);
    if (!target) {
      const foundParty = game.parties.find(p => p.leader === polId || p.wingLeader === polId);
      if (foundParty) {
        target = {
          id: polId,
          name: polId,
          age: 54,
          gender: 'M',
          region: 'Italia',
          partyId: foundParty.id,
          role: foundParty.leader === polId ? 'Segretario Nazionale' : 'Capocorrente',
          pref: 'mef',
          comp: 80,
          clout: 78,
          loyalty: 85,
          compass: { economic: 0.0, social: 0.0, ideoScore: foundParty.ideoScore || 2.0 },
          bio: `Figura di vertice di ${foundParty.name}.`,
          history: [
            foundParty.leader === polId ? `Segretario Nazionale ${foundParty.short} (Dal 2022)` : `Deputato della Repubblica (Dal 2022)`
          ]
        };
      } else {
        target = {
          id: polId,
          name: polId,
          age: 55,
          gender: 'M',
          region: 'Italia',
          partyId: 'ind',
          role: 'Personalità Istituzionale',
          pref: 'governo',
          comp: 75,
          clout: 70,
          loyalty: 75,
          compass: { economic: 0.0, social: 0.0, ideoScore: 2.0 },
          bio: 'Personalità del panorama politico e istituzionale italiano.',
          history: ['Deputato della Repubblica (Dal 2022)']
        };
      }
    }
    // Punto 1 & Punto 4 (1.7.1): Sincronizza sempre lo stato dinamico della partita senza duplicare voci aperte/chiuse
    if (target) {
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
  const partyColor = pt ? pt.color : '#38bdf8';
  const partyName = pt ? `${pt.name} (${pt.short})` : (target.partyId === 'tech' ? 'Tecnico Indipendente' : 'Indipendente');
  const activeOffice = getPersonCurrentOffice(target.name);
  const curOffice = activeOffice || target.role || 'Membro dell\'Assemblea';

  // PUNTO 4 (1.7.1): Uniforma rigorosamente tutte le voci della carriera (pre-partita e in-game) nel formato "Carica (YYYY–YYYY)" o "Carica (Dal YYYY)"
  const rawHistory = Array.isArray(target.history) ? [...target.history] : [];
  const closedBaseTitles = new Set();
  rawHistory.forEach(item => {
    const mClosed = String(item).match(/^(.*?)\s*\(\d{4}[–-]\d{4}\)$/);
    if (mClosed) closedBaseTitles.add(mClosed[1].trim().toLowerCase());
  });
  const displayHistory = [];
  const seenClean = new Set();
  rawHistory.forEach(item => {
    const s = String(item).trim();
    if (!s) return;
    // Scarta vecchie voci "(Dal XXXX)" se nella cronologia esiste già la corrispondente voce chiusa "(XXXX–YYYY)"
    const mOngoing = s.match(/^(.*?)\s*\(Dal\s+\d{4}\)$/i);
    if (mOngoing && closedBaseTitles.has(mOngoing[1].trim().toLowerCase()) && rawHistory.indexOf(item) > 0) {
      return;
    }
    if (!seenClean.has(s.toLowerCase())) {
      seenClean.add(s.toLowerCase());
      displayHistory.push(s);
    }
  });

  if (activeOffice) {
    const cleanActive = normalizeCareerTitle(activeOffice);
    const curYear = (game?.date instanceof Date && !isNaN(game.date.getFullYear())) ? game.date.getFullYear() : 2026;
    if (cleanActive && cleanActive !== '__CLOSE_PARTY_LEADER__') {
      const alreadyHasActive = displayHistory.some(h => h.toLowerCase().includes(cleanActive.toLowerCase().slice(0, 18)));
      if (!alreadyHasActive) {
        displayHistory.unshift(`${cleanActive} (Dal ${curYear})`);
      }
    }
  }

  let rawEcon = 0.0, rawSoc = 0.0;
  if (Array.isArray(target.ideo) && target.ideo.length >= 2) {
    rawEcon = target.ideo[0];
    rawSoc = target.ideo[1];
  } else if (target.compass) {
    rawEcon = target.compass.economic ?? 0.0;
    rawSoc = target.compass.social ?? 0.0;
  }
  const econ = Math.max(-2.0, Math.min(2.0, rawEcon));
  const soc = Math.max(-2.0, Math.min(2.0, rawSoc));
  const svgX = 130 + (econ / 2.0) * 100;
  const svgY = 130 - (soc / 2.0) * 100;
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
            <span>${target.age} anni</span> •
            <span>Regione: <strong>${target.region || 'Nazionale'}</strong></span>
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

          <line x1="${svgX}" y1="${svgY}" x2="${svgX}" y2="130" stroke="${readablePartyColor(partyColor)}" stroke-width="1" stroke-dasharray="2,2" opacity="0.8"/>
          <line x1="${svgX}" y1="${svgY}" x2="130" y2="${svgY}" stroke="${readablePartyColor(partyColor)}" stroke-width="1" stroke-dasharray="2,2" opacity="0.8"/>
          <circle cx="${svgX}" cy="${svgY}" r="9" fill="none" stroke="${readablePartyColor(partyColor)}" stroke-width="1.6" />
          <line x1="${svgX - 13}" y1="${svgY}" x2="${svgX + 13}" y2="${svgY}" stroke="${readablePartyColor(partyColor)}" stroke-width="0.9" opacity="0.85"/>
          <line x1="${svgX}" y1="${svgY - 13}" x2="${svgX}" y2="${svgY + 13}" stroke="${readablePartyColor(partyColor)}" stroke-width="0.9" opacity="0.85"/>
          <circle cx="${svgX}" cy="${svgY}" r="3.8" fill="#fde047" stroke="#060b16" stroke-width="1.2" />
        </svg>

        <div style="font-family:'JetBrains Mono',monospace; font-size:10.5px; color:#cbd5e1; margin-top:7px;">
          X: <strong>${econ > 0 ? '+' : ''}${econ.toFixed(2)}</strong> &nbsp;|&nbsp; Y: <strong>${soc > 0 ? '+' : ''}${soc.toFixed(2)}</strong>
        </div>
      </div>

      <!-- TABELLA DATI TECNICI DEL DOSSIER -->
      <div style="display:flex; flex-direction:column; gap:8px;">
        <table class="dossier-table">
          <tr><th>Soggetto</th><td>${target.name} (${target.age} anni)</td></tr>
          <tr><th>Partito / Area</th><td style="color:${readablePartyColor(partyColor)};">${partyName}</td></tr>
          <tr><th>Regione</th><td>${target.region || 'Nazionale'}</td></tr>
          <tr><th>Incarico Attuale</th><td style="color:var(--gold-lt);">${curOffice}</td></tr>
          <tr><th>Asse Economico</th><td>${econLabel}</td></tr>
          <tr><th>Asse Valoriale</th><td>${socLabel}</td></tr>
          <tr><th>Dicastero Pref.</th><td style="text-transform:uppercase;">${(MINISTRIES.find(m => m.id === target.pref)?.name.split(' (')[0] || target.pref || 'Governo')}</td></tr>
          <tr><th>Competenza Gov.</th><td><span style="font-family:'JetBrains Mono',monospace;">${target.competence || target.comp || 75}/100</span><div class="p-bar" style="height:4px; margin-top:3px;"><div class="p-fill" style="width:${target.competence || target.comp || 75}%; background:#38bdf8;"></div></div></td></tr>
          <tr><th>Prestigio / Clout</th><td><span style="font-family:'JetBrains Mono',monospace;">${target.prestige || target.clout || 70}/100</span><div class="p-bar" style="height:4px; margin-top:3px;"><div class="p-fill" style="width:${target.prestige || target.clout || 70}%; background:#f59e0b;"></div></div></td></tr>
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

    <!-- CURRICULUM E STORICO DEGLI INCARICHI (Punto 4: uniforme e sempre aggiornato durante la partita) -->
    <div class="box" style="margin-bottom:8px;">
      <h4 style="color:var(--gold-lt); margin-bottom:4px;">📜 Curriculum & Storico Istituzionale</h4>
      <ul style="margin:0; padding-left:18px; font-size:11.5px; color:var(--muted); line-height:1.6;">
        ${(displayHistory && displayHistory.length > 0)
          ? displayHistory.map((h, i) => `<li><span style="color:${i === 0 ? 'var(--gold-lt)' : '#fff'}; font-weight:${i === 0 ? '800' : '500'};">${h}</span></li>`).join('')
          : `<li><span style="color:var(--gold-lt); font-weight:800;">Deputato della Repubblica (Dal 2022)</span></li>`
        }
      </ul>
    </div>

    <div style="display:flex; justify-content:flex-end; gap:8px;">
      ${pt && !isPlayer ? `<button class="btn btn-w" onclick="closePoliticianModal();openPartyInspectorModal('${pt.id}')">🏛️ Apri Scheda Partito (${pt.short})</button>` : ''}
      <button class="btn" onclick="closePoliticianModal()">Chiudi Scheda</button>
    </div>
  `;

  const bg = document.getElementById('politicianModalBg');
  if (bg) bg.classList.add('open');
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

      // Punto 16a & 16c: Considera anche eventuali trasferimenti registrati in politicianPartyMap
      const partyPols = POLITICIANS.filter(x => {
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
              <span style="cursor:pointer; display:inline-flex; align-items:center; gap:4px; background:var(--bg-0); border:1px solid ${cm.color}88; padding:2px 7px; border-radius:5px; font-weight:800; color:${cm.color};" onclick="openPartyInspectorModal('${cm.id}')" title="Apri scheda di ${cm.name}">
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
              <span style="font-size:11px; color:var(--gold-lt);">⚖️ Neutralità Super Partes del Quirinale (Art. 84 &amp; 87 Cost.)</span>
            </div>
          ` : `
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              <button class="btn" onclick="diploAct('${target.id}','summit');openPartyInspectorModal('${target.id}')">🤝 Vertice Bilaterale con ${target.leader} (12 ⚡ → +12 Rel.)</button>
              <button class="btn" onclick="diploAct('${target.id}','attack');openPartyInspectorModal('${target.id}')">⚔️ Attacca ${target.short} sui Media (10 ⚡ → +Prestigio)</button>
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
                    return `<span style="background:var(--bg-1); border:1px solid var(--bd); padding:2px 6px; border-radius:5px; font-size:10px; color:#fff; cursor:pointer;" onclick="openPoliticianCardModal('${pol.id}')" title="Visualizza scheda e bussola 2D di ${pol.name}">${pol.name} (${pol.age}a)${off ? ` • <strong style="color:var(--gold-lt);">${off}</strong>` : ''} 🔍</span>`;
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
    }

export function closePartyInspectorModal() {
      const bg = document.getElementById('partyInspectorModalBg');
      if (bg) bg.classList.remove('open');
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
          const col = pObj ? pObj.color : '#94a3b8';
          const short = pObj ? pObj.short : 'IND';
          const roleLbl = presetPol.role === 'secretary' ? '👑 Segretario' : (presetPol.role === 'member' ? '⚔️ Capocorrente' : '📄 Indipendente');
          badgeHtml = `<span style="background:${col}26; color:${col}; border:1px solid ${col}88; padding:2px 7px; border-radius:6px; font-size:10.5px; font-weight:900; flex-shrink:0;">${short}</span>`;
          subHtml = `<div style="font-size:11px; color:var(--muted); margin-top:2px;">${roleLbl} • ${presetPol.region} • ${presetPol.desc || ''}</div>`;
        } else if (gamePol) {
          const pObj = partyCatalog.find(p => p.id === gamePol.partyId);
          const col = pObj ? pObj.color : '#38bdf8';
          const short = pObj ? pObj.short : 'TECNICO';
          badgeHtml = `<span style="background:${col}26; color:${col}; border:1px solid ${col}88; padding:2px 7px; border-radius:6px; font-size:10.5px; font-weight:900; flex-shrink:0;">${short}</span>`;
          subHtml = `<div style="font-size:11px; color:var(--muted); margin-top:2px;">Età: ${gamePol.age}a • Competenza: <strong style="color:#34d399;">${gamePol.comp}/100</strong> • Autorevolezza: ${gamePol.clout || 75}</div>`;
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
    }

export function openModal(title, bodyHtml, actions) {
      if (title !== undefined) {
        const tEl = document.getElementById('mTitle');
        if (tEl) tEl.innerHTML = title;
      }
      if (bodyHtml !== undefined) {
        const bEl = document.getElementById('mBody');
        if (bEl) bEl.innerHTML = bodyHtml;
      }
      const actBox = document.getElementById('mChoices');
      if (actions !== undefined && actBox) {
        actBox.innerHTML = '';
        (actions || [{ label: 'Chiudi', fn: closeModal }]).forEach(a => {
          const b = document.createElement('button');
          b.className = 'm-btn';
          b.innerHTML = `<strong>${a.label}</strong>`;
          b.onclick = a.fn;
          actBox.appendChild(b);
        });
      }

      const bg = document.getElementById('modalBg');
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
          if (/(?:^|[^A-Za-zÀ-ÿ])S[ÌI](?:$|[^A-Za-zÀ-ÿ])/i.test(b0) && /(?:^|[^A-Za-zÀ-ÿ])NO(?:$|[^A-Za-zÀ-ÿ])/i.test(b1)) {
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

      // Banner e Footer polimorfici
      if (bannerEl) {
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
    }

export function closeModal() {
      const bg = document.getElementById('modalBg');
      if (bg) bg.classList.remove('open');
      const tagEl = document.getElementById('mTag');
      if (tagEl) tagEl.textContent = 'DISPACCIO ISTITUZIONALE';
    }

export function setTicker(txt) {
      const el = document.getElementById('tickerTxt');
      if (el) el.innerText = txt;
    }

export function addFeed(html, type = '') {
      const box = document.getElementById('feedBox');
      if (!box) return;
      const d = document.createElement('div');
      const allowed = type === 'ok' || type === 'cr' || type === 'ai' ? ` ${type}` : '';
      d.className = `f-item${allowed}`;
      d.innerHTML = `<div class="f-date">📅 ${fmtDate(game.date)}</div><div>${html}</div>`;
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
    drop.innerHTML = '';
    drop.style.display = 'none';
    return;
  }

  const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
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
      return ((b.clout || b.prestige || 70) + (b.comp || 70)) - ((a.clout || a.prestige || 70) + (a.comp || 70));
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
      <button type="button" class="gs-res-item" onclick="clearGlobalSearch();openPartyInspectorModal('${String(pt.id).replace(/'/g, "\\'")}')">
        <span class="gs-res-logo">${getPartySVG(pt.id, pt.short, pt.color)}</span>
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
      const pColor = pt?.color || '#94a3b8';
      const pLabel = pt ? pt.short : (curPid === 'tech' ? 'Super Partes / Tecnico' : 'Indipendente');
      return `
        <button type="button" class="gs-res-item" onclick="clearGlobalSearch();openPoliticianCardModal('${String(pol.id).replace(/'/g, "\\'")}')">
          <span class="gs-res-avatar" style="border-color:${pColor};">${pol.gender === 'F' ? '👩‍💼' : '👨‍💼'}</span>
          <span class="gs-res-main">
            <strong>${esc(pol.name)}</strong>
            <small><span style="color:${pColor}; font-weight:700;">${esc(pLabel)}</span> • ${pol.region ? esc(pol.region) : 'Nazionale'} • ${pol.age || '?'}a</small>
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
  if (typeof window !== 'undefined' && window.innerWidth < 1220) {
    toggleAnsaDrawer(false);
  }
  document.addEventListener('click', (ev) => {
    const wrap = document.getElementById('globalSearchWrap');
    const drop = document.getElementById('globalSearchResults');
    if (wrap && drop && !wrap.contains(ev.target)) {
      drop.style.display = 'none';
    }
  });
  document.addEventListener('keydown', (ev) => {
    if (ev.key !== 'Escape') return;
    if (document.getElementById('gameSelectModalBg')?.classList.contains('open')) return;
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
    if (!document.getElementById('modalBg')?.classList.contains('open') && activeOverlayTab !== null) {
      closeOverlayWindow();
    }
  });
}

export function setMobileZone(zone, btnEl) {
      document.body.classList.remove('mob-view-main', 'mob-view-polls', 'mob-view-news');
      document.body.classList.add('mob-view-' + zone);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }


