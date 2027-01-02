# 🇮🇹 MONTECITORIO 1.13 — Simulatore Politico, Parlamentare & Regionale

Simulatore politico e istituzionale italiano interamente client-side (HTML5, CSS3 ed ES Modules nativi, senza dipendenze esterne o build step obbligatori).

## 🛠️ Modus operandi
Massimiliano gioca, elenca i problemi punto per punto e decide nome versione e merge. Il codice lo scrive Gemini in Antigravity con **Orchestrator in un solo prompt**: **Neon alto pianifica, Helium alto esegue**; se Neon fallisce entra **Carbon medio planner, sempre Helium alto executor**. Kairo tiene continuità, design, prompt completi e verifica indipendente del repository. Branch `versione/<nome>`, PR verso `main`, merge solo dopo prova e ok di Massimiliano. Modelli Claude esclusi: crediti esauriti a metà lavoro.

## ✨ Novità principali della Versione 1.13 (Istituzioni, governo e regioni — Lancio A)
- **Supplenza Quirinale (Gruppo 1)**: la supplenza temporanea (Art. 86 Cost.) non incrementa il contatore dei mandati presidenziali, non compare nell’Albo come mandato pieno e lascia il supplente eleggibile per il 1° mandato.
- **Coerenza ministri e sostenitori del governo (Gruppo 2)**: all’uscita di un partito dal governo i suoi ministri si dimettono subito (`syncCabinetWithSupportingParties` / `handlePartyExitFromGovernment`), aprendo crisi se `< 201` seggi o Premier uscente oppure rimpasto se `>= 201` seggi. I Presidenti di Camera e Senato restano in carica.
- **SVP partito regionale chiuso (Gruppo 3)**: `isClosedRegionalParty` confina consenso e radicamento in Alto Adige (`0%` altrove), bloccando ingresso in governo, dicasteri e coalizioni nazionali, ma preservando i seggi vinti in regione.
- **Nomi delle coalizioni (Gruppo 4)**: pool generalisti per grandi coalizioni (`Centrodestra`, `Centrosinistra`, `Terzo Polo`, `Polo Liberista`, `Polo Liberal-Democratico`) e validazione cromatica HSL (`validateCoalitionNameColors`) così i nomi bicolore compaiono solo per coppie di partiti con quei colori reali.
- **Colori degli indipendenti in zoom regione (Gruppo 5)**: corretto il confronto chiavi (`left`/`right`/`center` oltre a `sinistra`/`destra`/`centro`) e portato il centro indipendente ad ambra (`#d97706`/`#fbbf24`), riservando il grigio (`#64748b`) al solo dato assente.
- **Equilibrio autoregolante governatori indipendenti (Gruppo 6)**: al massimo 1 candidato indipendente per elezione, regolatore omeostatico verso la banda `1–4/20` regioni e convergenza dei partiti d’area compatibili su passato politico e relazioni bilaterali.
- **Gradimento del governatore dinamico (Gruppo 7)**: valore iniziale differenziato dopo ogni elezione (rimosso il default fisso `62%`) e aggiornamento giornaliero continuo (`_approvalExact`, passo max `±0,22`/giorno) basato su sondaggi regionali, competenza, sanità, PIL, spread, allineamento nazionale, usura del mandato e trend mensile.
- **Secondo mandato non automatico (Gruppo 8)**: rielezione dipendente da gradimento, qualità del candidato, logoramento di governo e forza degli avversari, con oscillazione elettorale ampliata.
- **Affiliazioni governatori regionali (Gruppo 9)**: aggiornati i dati verificati dei presidenti regionali (Marguerettaz in Valle d’Aosta, Bucci ind. destra in Liguria, Stefani in Veneto, Kompatscher SVP fuori coalizioni nazionali, Proietti ind. sinistra in Umbria, Rocca ind. destra nel Lazio, Fico in Campania, Decaro in Puglia, Occhiuto 2025–2030 in Calabria) con migrazione sicura dei salvataggi.
- **Mappa Regioni (Gruppo 10)**: rimosso il filtro `feGaussianBlur` dalla viewport animata, aggiunti gradiente marino mediterraneo e contorno nazionale come nella mappa principale, badge scuri leggibili e spessori compensati allo zoom.

## ✨ Novità principali della Versione 1.12 (Stabilità, Quirinale e Categoria Partiti)
- **Motore & Simulazione (Gruppi A–G)**:
  - **Consultazioni e rinuncia al mandato (A)**: chiusura atomica di `pendingDecision` alla rinuncia in trattativa o formazione ministri, guardia anti-loop sui governi tecnici, persistenza al reload e migrazione sblocco salvataggi `1.11.2`.
  - **Incompatibilità candidatura Quirinale (B)**: obbligo di dimissioni da Segreteria e incarichi di governo (Premier, Vicepremier, Ministro) prima di avviare la corsa al Colle (escluso il Presidenzialismo diretto) per Giocatore e IA, con tetto anti-svuotamento IA e decadenza completa delle cariche residue all’elezione.
  - **Terzo mandato eccezionale e visibile (C)**: etichette esplicite ovunque (`3° mandato`), sblocco progressivo dello stallo dal 7° al 10° scrutinio e regola simmetrica Giocatore/IA (`< 2%` delle elezioni, possibile solo con fiducia `>= 88%` e stallo prolungato).
  - **Identità ideologica del Presidente (D)**: fonte unica di verità `getPresidentIdeologyMeta` sul compass dinamico a 3 fasce (`Indipendente di Sinistra` / `Centro` / `Destra`), Mattarella iniziale a `1.65` (`Indipendente di Sinistra`), rimossi gli override `QUIR.` / `neutrale — Quirinale`.
  - **Ricambi generazionali distribuiti (E)**: partizione deterministica giornaliera `O(N/28)` con probabilità mensili esatte su tutti i 12 mesi (zero ondata del 1° gennaio) e mesi di nascita `1–12`.
  - **Governatori indipendenti (F)**: selezione civica differenziata e voto disgiunto a somma conservata per 1–4 regioni/20 guidate da indipendenti (5–18% vittorie regionali).
  - **Partiti zombie a 0% (G)**: estinzione, assorbimento o confluenza scaglionati sotto lo `0,3%` / `0,1%` senza base reale (seggi, governatore o `>= 10%` regionale), tutela modale a 3 scelte per il partito del giocatore e bonifica integrale dei riferimenti.
- **Correzioni interfaccia (Parte 2)**: pulsante ritiro dal governo spostato in `Governo` accanto a "Sostenuto da", `Panoramica` senza sfarfallii né partiti allo `0%`, frecce sondaggi e indicatori unificate su finestra recente a **7 giorni**, collocazione del governo congelata alla nascita (titolo `Governo` sempre identico all’Albo storico) e passata di capitalizzazione su tutta l’interfaccia (referendum in primis).
- **Nuova categoria Partiti (Parte 3)**: sostituisce `Partito` con `Sondaggi` full-screen (22–24 partiti visibili senza scroll), `Alleanze` centrate sulle coalizioni cliccabili con vista dettaglio e rapporti, `Il mio partito` come portale unico (testata, programma, comunicazione, congressi e primarie), `Tesoreria`, e variante indipendente (`Affiliati a un partito` filtrato + `Fonda un partito`, con `Tesoreria personale` in `Personale`).

## ✨ Novità della Versione 1.11.2 (Ordinamento dello Stato e Golpe)
- **Ordinamento dello Stato**: spostato dalla schermata Economia in una voce dedicata dentro `Azione di governo` (visibile solo se al governo, con chiusura sicura al cambio ruolo), preservando forme di Stato, costi e requisiti invariati.
- **Golpe**: spostato dalla schermata Economia in una voce dedicata dentro `Azione di governo`, raggiungibile anche dall’opposizione (quando non si è al governo, `Azione di governo` mostra solo `Golpe`), preservando preparazione, probabilità, tentativo e blocchi esistenti.

## ✨ Novità della Versione 1.11.1 (Menu, Quirinale, Regioni e mappa)
- **Menu riordinato per categorie**: `Panoramica` autonoma in cima; `Istituzioni` (Governo, Parlamento, Quirinale); `Azione di governo` (Economia, Esteri — visibile solo se al governo, con chiusura sicura al cambio ruolo); `Territorio e voto` (Regioni, Referendum); `Partito` e `Personale`.
- **Schermata Quirinale dedicata**: titolo centrato con collocazione e numero mandato, azioni per ruolo (senza duplicati in Parlamento/Azioni) e albo storico dei **14 mandati** presidenziali (12 Presidenti, da De Nicola a Mattarella 2° mandato).
- **Schermata Regioni con zoom fluido**: vista iniziale solo Italia (senza paesi limitrofi), zoom sulla regione selezionata con transizione breve `transform`/`opacity`, pannello laterale con presidente, gradimento, scadenza, sondaggi ordinati e azioni per ruolo.
- **Mappa principale completa**: aggiunti 15 paesi reali mancanti intorno all’Italia da **Natural Earth 1:50m** (Algeria, Libia, Serbia, Slovacchia, Cechia, Kosovo, Macedonia del Nord, Romania, Bulgaria, Polonia, Belgio, Lussemburgo, Ucraina, Andorra, Liechtenstein).

## ✨ Novità della Versione 1.11 (Governo e Parlamento)
La versione `1.11 — Governo e Parlamento` rinnova le schermate **Governo** e **Parlamento** e introduce l’albo storico completo della Repubblica, senza modificare meccaniche, probabilità, costi, effetti o bilanciamento:

- **Schermata Governo ordinata**: titolo centrato `Governo <Cognome> [II/III...] (<Collocazione>)` con 5 collocazioni canoniche (`Sinistra`, `Centrosinistra`, `Centro`, `Centrodestra`, `Destra`), partiti sostenitori con seggi e pulsante `Rimpasto` solo per il Premier, due blocchi Presidenti Senato/Camera (solo cognome colorato/cliccabile), 15 ministri in 3 colonne compatte con stellina vicepremier e `Sostituisci` riservati al Premier, barra dicastero riservata al Ministro.
- **Albo storico dei 68 governi della Repubblica**: database statico separato dai salvataggi da `De Gasperi II` (13 luglio 1946) a `Meloni` (22 ottobre 2022), unito senza duplicazioni ai governi nati in partita.
- **Schermata Parlamento rinnovata**: titolo dinamico di legislatura (`XIX`, `XX`, `XXI`...), emiciclo SVG leggero da 400 poltrone (`<symbol>` riutilizzato, zero blur/animazioni, memoizzato per Apple Silicon) con soglia `201` e hover sincronizzato, lista partiti ordinata per seggi con contorni verde/rosso (`inGov`) e zero sondaggi, colonna sticky `Attività parlamentare` (mozione di sfiducia spostata qui senza duplicati, Presidenze d’aula, accesso compatto al Quirinale).

## ✨ Novità della Versione 1.10.1 (Testi chiari)
La versione `1.10.1 — Testi chiari` riscrive in italiano giornalistico e diretto i testi di referendum, ANSA, ticker, eventi, scelte, alert e ribbon, senza modificare meccaniche, probabilità, costi, effetti o layout:

- **Referendum leggibili in 2 secondi**: formato unico `Referendum: <domanda>? · SÌ = <esito> · NO = <esito> · Urne tra X giorni · SÌ Y%` su barra superiore, scheda, urna e risultato per tutti i canali (leggi calde, opposizione, governo, trattati UE/NATO), con piena retrocompatibilità per i salvataggi `1.10`.
- **ANSA, ticker, eventi e alert senza maiuscole gridate né burocratese**: rimossi i titoli TUTTO MAIUSCOLO e i richiami giuridici decorativi, mantenendo chiari effetti numerici e regole reali.

## ✨ Novità della Versione 1.10 (Pseudo-live)
La versione `1.10 — Pseudo-live` trasforma l'avanzamento a turni in uno scorrimento pseudo-live con pausa automatica su ogni decisione del giocatore e ottimizzazione CPU/GPU, mantenendo intatte tutte le meccaniche di simulazione e la piena compatibilità con i salvataggi `montecitorio_save_v6`:

- **Scheduler Pseudo-Live Unico (`1×`..`4×` + Pausa/Riprendi)**: `1×` (`3s/giorno`), `2×` (`1,5s/giorno`), `3×` (`0,75s/giorno`), `4×` (`0,3s/giorno`), basato su `setTimeout` singolo auto-cadenzato con guardia anti-rientro e respiro minimo garantito `45 ms` per tick (zero code arretrate, zero doppi avanzamenti, zero recuperi al rientro da scheda in background). Scorciatoia `Barra Spaziatrice` per Pausa/Riprendi e passi manuali `+1g` / `+7g` / `+30g` sempre disponibili in pausa.
- **Pausa Automatica su Tutte le Decisioni del Giocatore**: consultazioni al Quirinale, formazione governo, crisi di governo, congressi del proprio partito (rimosso il `setTimeout` asincrono), elezioni, offerte di carica, richieste di coalizione, morte del proprio partito ed eventi a scelta fermano sempre il tempo finché non si decide; qualsiasi modale aperta sospende lo scheduler durante la lettura, mentre le notizie puramente informative scorrono in ANSA senza pause.
- **Ottimizzazione CPU/GPU (Mac SoC)**: eliminate le animazioni GPU infinite sull'SVG filtrato della mappa (`pulseRegBadge`), rimosso `background-attachment: fixed`, memoizzati `:root` CSS variables (`applyDynamicPartyTheme`), mappa SVG (`renderMapTab`) e anagrafica (`syncDerivedAgesInState`), e disattivato il tween `requestAnimationFrame` a velocità `3×`/`4×`.
- **Migrazione Salvataggi `1.9.9.4`**: velocità preferita memorizzata nella partita; ogni salvataggio caricato parte sempre in pausa (`timeUserRunning = false`).

## 📁 Architettura & Moduli ES (`js/`)

`index.html` funge esclusivamente da guscio HTML + CSS e carica un unico entry point modulare:

```html
<script type="module" src="./js/main.js"></script>
```

La logica applicativa è suddivisa in 5 moduli ES nella cartella `js/`, collegati tramite import relativi (`./`):

| Modulo | Ruolo |
| :--- | :--- |
| `js/data.js` | Costanti, 24 partiti, 920 politici, 20 regioni + cartografia ISTAT, leggi, dossier, ministeri ed eventi |
| `js/state.js` | Stato reattivo della partita (`game`), selettori, gestione cariche e persistenza su `localStorage` (`saveGame`, `loadGame`, `hasSavedGame`) |
| `js/engine.js` | Motore di simulazione giornaliera, sondaggi, elezioni nazionali/regionali, crisi di governo, Quirinale, economia ed esteri |
| `js/ui.js` | Rendering DOM, tema dinamico, gestore finestre overlay, tooltip mappa, superfici polimorfiche, animazioni KPI/sondaggi e ricerca globale |
| `js/main.js` | Bootstrap dell'applicazione (`bootstrapApp`, `initSetupUI`, `startGame`) ed esposizione degli handler su `window` |

## 🚀 Avvio Locale via Server HTTP

> **Importante:** i browser bloccano per sicurezza (CORS) il caricamento di `<script type="module">` tramite protocollo `file://`. Avvia sempre il progetto tramite un server HTTP locale dalla root del repository.

### Opzione 1 — Python 3 (consigliata, già inclusa su macOS/Linux)
```bash
python3 -m http.server 8080
```
Poi apri nel browser: `http://localhost:8080`

### Opzione 2 — Node.js (`npx`)
```bash
npx serve -l 8080 .
```
Poi apri nel browser: `http://localhost:8080`

### Opzione 3 — VS Code Live Server
Apri la cartella del progetto in VS Code, clicca su **Go Live** (estensione *Live Server*) e visita l'URL locale indicato (es. `http://127.0.0.1:5500`).

## 🌐 Pubblicazione su GitHub Pages

Il progetto è pronto per il deploy statico diretto su **GitHub Pages** senza bundler:

1. Assicurati che nella root del branch `main` siano presenti:
   - `index.html` (con `<script type="module" src="./js/main.js"></script>`)
   - `js/` (`data.js`, `state.js`, `ui.js`, `engine.js`, `main.js`)
   - `.nojekyll` (disabilita l'elaborazione Jekyll su GitHub Pages)
2. Su GitHub vai in **Settings → Pages**.
3. In **Build and deployment**:
   - **Source**: `Deploy from a branch`
   - **Branch**: `main` / cartella `/ (root)` → clicca **Save**.
4. Tutti i percorsi (`./js/main.js` e gli `import './...'` interni a `js/`) sono **relativi**, quindi l'app funziona sia su dominio root sia su sottocartella di progetto (`https://<utente>.github.io/Montecitorio/`).

## ✅ Guida alla Verifica Visiva e Funzionale (6 Scenari)

Avvia il server HTTP (`http://localhost:8080`), apri i **DevTools** (`Cmd+Option+I` su macOS / `F12` su Windows/Linux) e verifica:

### 1. Tema Dinamico (Partito vs Indipendente)
- Nel setup seleziona un partito colorato (es. **Lega** o **PD**): sfondo, luci, accenti e pulsanti devono riflettere il colore del partito.
- Avvia la partita e verifica la coerenza del tema nelle barre e nelle finestre.
- Torna al setup (ricaricando) e seleziona **Crea Personaggio → Indipendente** (o **Sergio Mattarella**): deve attivarsi il tema neutro bianco/grigio istituzionale (`body.theme-ind`), senza colore dominante.

### 2. Mappa Grande al Centro, Confini Nazionali e Paesi Confinanti in Grigio
- All'avvio della partita la mappa dell'Italia riempie l'intera area centrale tra menu sinistro e colonna ANSA, delimitata da una linea di confine nazionale chiara e continua (arco alpino e coste) più confini marittimi, con i 14 paesi confinanti in grigio neutro separati da confini sottili leggibili.
- Passa il cursore su una regione: appare il tooltip live con Presidente, partito, gradimento e top 3 sondaggi regionali.
- Clicca una regione: si apre il **Dossier Regione** a tutto schermo nell'area di lavoro con pulsante `✕ Chiudi` in alto a destra.

### 3. Pannelli Menu a Tutto Spazio Centrale con Titolo Centrato e `✕`
- Clicca in sequenza ogni voce dei tre blocchi del menu a sinistra (**Istituzioni**: *Panoramica, Governo, Parlamento, Regioni, Referendum, Economia, Esteri*; **Partito**: *Il mio partito, Programma, Comunicazione, Congressi e primarie, Tesoreria, Alleanze* oppure da Indipendente *Fonda un partito, Affiliati a un partito, Tesoreria personale*; **Personale**: *Scheda personale, Carriera, Relazioni, Azioni*): il pannello occupa il 100% dello spazio della mappa centrale, lasciando sempre visibili e cliccabili le tre barre della cornice.
- Passa direttamente da una voce a un'altra senza chiudere, poi verifica tutti e 3 i modi di chiusura: pulsante **`✕`** in alto a destra, ri-click sulla voce attiva e tasto **`Escape`**, tornando alla mappa grande centrale.

### 4. Polimorfismo Visivo delle Superfici
- **Decreto / Legge** (da *Economia* → emana un Decreto o vota un DDL): superficie **Gazzetta Ufficiale** (carta avorio, serif, stemma, timbro Guardasigilli e firme).
- **Evento / Crisi**: superficie **Dispaccio d'Agenzia** (testata telescrivente, urgenza cromatica, scelte numerate `01`/`02` con `⚡ EFFETTI:`).
- **Scrutinio / Elezione** (regionale, politica o *Panoramica*): superficie **Tabellone Elettorale** (numeri monospace e barre nei colori dei partiti).
- **Referendum** (attivo in *Referendum* e cabina di voto): superficie **Scheda Elettorale** (riquadri fisici `SÌ`/`NO` ed etichette `SINISTRA`/`CENTRO`/`DESTRA`).
- **Scheda Politico / Partito** (ricerca globale, *Il mio partito* o *Albo* in *Relazioni*): **Dossier Tecnico** con tabelle dati e bussola cartesiana tecnica.
- **Governo / Parlamento**: **Palazzo Istituzionale Solenne** con organigramma gerarchico dei 15 dicasteri e delle alte cariche.

### 5. Pulsantiera Tempo in Basso al Centro, Variazioni e ANSA Persistente
- Premi **`+1 giorno`** e **`+7 giorni`** dalla pulsantiera ancorata in basso al centro: i 4 numeri in alto mostrano variazioni in verde/rosso, la data estesa si aggiorna, la colonna **ANSA — Notizie** si apre/chiude con stato salvato in `montecitorio_ui_ansa_open`, il click sulle notizie rilevanti apre la schermata collegata e la **Console** non mostra errori.

### 6. Salvataggio e Ricaricamento (`localStorage` — `montecitorio_save_v6`)
1. A partita avviata (es. al **Giorno 8**), esegui in Console:
   ```js
   saveGame() // deve restituire true
   hasSavedGame() // deve restituire true
   ```
2. Ricarica la pagina (`Cmd+R` / `F5`), poi esegui in Console:
   ```js
   loadGame() // deve restituire true
   document.getElementById('setupView').style.display = 'none';
   document.getElementById('appView').style.display = 'block';
   document.getElementById('floatingTimeDock').style.display = 'flex';
   closeOverlayWindow(false);
   updateAllUI();
   ```
3. Verifica che leader, partito, tema, giorno corrente, data, sondaggi e cariche coincidano esattamente con lo stato salvato, senza errori in Console.
