# 🇮🇹 MONTECITORIO 1.9.1 — Simulatore Politico, Parlamentare & Regionale

Simulatore politico e istituzionale italiano interamente client-side (HTML5, CSS3 ed ES Modules nativi, senza dipendenze esterne o build step obbligatori).

## ✨ Novità principali della Versione 1.9.1
- **Restyling visivo completo**: gerarchia tipografica nitida, eventi presentati come dispacci leggibili a colpo d'occhio, scelte numerate ad alto contrasto e coerenza estetica tra tutte le schermate.
- **Mappa delle 20 Regioni**: colorazione e sigla basate sul partito del **Presidente di Regione in carica**.
- **Elezioni regionali realistiche**: candidati sempre legati al proprio partito reale con nome e colore autentici (rimosse etichette generiche) e risultati coerenti coi sondaggi e la forza territoriale.
- **Generatore nomi partiti rinnovato**: nuovi partiti e scissioni con nomi brevi, evocativi e in stile politico italiano.
- **Referendum con voto del giocatore e schieramenti espliciti**: etichette chiare **Sinistra / Centro / Destra** su ogni proposta e cabina elettorale personale per esprimere il proprio voto (registrato nello scrutinio finale).
- **Elezione Presidente della Repubblica bilanciata**: scala di autorevolezza omogenea, rosa bilanciata tra le aree e votazioni variabili da partita a partita.
- **Fix segretario duplicato**: eliminata alla radice la duplicazione del segretario nei nuovi partiti e nel ricambio generazionale.
- **Ricerca globale live**: barra di ricerca nella topbar per cercare politici e partiti (anche parziale e case-insensitive) e aprirne direttamente la scheda.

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
| `js/ui.js` | Rendering DOM, dashboard KPI, modali, schede biografiche con bussola 2D, mappa regionale SVG e selettori custom |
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

## ✅ Guida alla Verifica Funzionale

Dopo aver avviato il server HTTP (`http://localhost:8080`) o aperto l'URL GitHub Pages, apri i **DevTools** del browser (`Cmd+Option+I` su macOS / `F12` su Windows/Linux):

### 1. Setup senza errori in Console
- Vai nella scheda **Network**: verifica che `index.html`, `main.js`, `data.js`, `state.js`, `engine.js` e `ui.js` rispondano tutti con stato **`200`** e MIME `text/javascript` (o `application/javascript`).
- Vai nella scheda **Console**: verifica che non ci siano errori rossi (`CORS`, `404`, `SyntaxError` o `ReferenceError`).
- Nella schermata iniziale (`#setupView`) controlla che:
  - il pulsante **Politico Reale** mostri il conteggio popolato e la scheda d'anteprima del leader selezionato;
  - la griglia **I 24 Partiti Politici Italiani** mostri i 24 simboli cliccabili;
  - passando a **Crea Personaggio → Fondatore di un Nuovo Partito**, il *Logo Builder* aggiorni l'anteprima SVG in tempo reale.

### 2. Avvio Partita e Simulazione
- Clicca su **Entra nella Repubblica e Inizia la Carriera →**.
- Verifica che `#setupView` si chiuda, `#appView` e la barra flottante `#floatingTimeDock` diventino visibili, la mappa delle 20 Regioni risulti renderizzata nel tab **20 Regioni & Governatori** e il feed ANSA registri l'inizio carriera.
- Premi **`▶️ +1 Giorno`** o **`⏩ +7 Giorni`**: verifica che la data (`#topDate`), il contatore giorno (`Giorno 2` / `Giorno 8`), la tesoreria e i sondaggi SWG si aggiornino senza errori in Console.

### 3. Salvataggio e Ricaricamento (`localStorage`)
Il modulo `js/state.js` espone su `window` le API di persistenza (`saveGame()`, `loadGame()`, `hasSavedGame()`) sulla chiave `localStorage` `montecitorio_save_v6`:
1. A partita avviata (es. dopo essere avanzato al **Giorno 8**), apri la **Console** dei DevTools ed esegui:
   ```js
   saveGame() // deve restituire true
   hasSavedGame() // deve restituire true
   ```
   *(Puoi anche controllare in **Application → Local Storage** la presenza della chiave `montecitorio_save_v6`).*
2. Ricarica la pagina (`Cmd+R` / `F5`), apri la **Console** e ripristina lo stato salvato:
   ```js
   loadGame() // deve restituire true
   document.getElementById('setupView').style.display = 'none';
   document.getElementById('appView').style.display = 'block';
   document.getElementById('floatingTimeDock').style.display = 'flex';
   updateAllUI();
   ```
3. Verifica che leader, partito, giorno corrente (`game.turn === 8`), data, sondaggi e cariche istituzionali coincidano esattamente con lo stato salvato prima del reload, senza errori in Console.
