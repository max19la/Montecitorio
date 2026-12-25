# 🇮🇹 MONTECITORIO 1.9.1.3 — Simulatore Politico, Parlamentare & Regionale

Simulatore politico e istituzionale italiano interamente client-side (HTML5, CSS3 ed ES Modules nativi, senza dipendenze esterne o build step obbligatori).

## ✨ Novità principali della Versione 1.9.1.3
La `1.9.1.3` rende la **mappa dell'Italia la presenza protagonista della schermata di partita**, con i paesi confinanti in grigio neutro e i menu che si aprono come pannelli laterali senza mai coprire interamente la mappa (solo presentazione e layout: logica di gioco, calcoli elettorali, dati e salvataggi su `montecitorio_save_v6` invariati):

- **Mappa dell'Italia Grande e a Pieno Spazio**: `#itMapSvg` riempie l'intera area centrale disponibile tra il menu verticale sinistro e la colonna ANSA destra (senza spazi vuoti), con le 20 regioni colorate con il colore del partito del Presidente in carica, badge sigla, hover tooltip live ed evidenziazione voto/crisi.
- **14 Paesi Confinanti e Vicini in Grigio Neutro**: tracciati geografici SVG inline di *Francia (con Corsica), Svizzera, Austria, Slovenia, Croazia, Spagna (con Baleari), Germania, Ungheria, Bosnia, Montenegro, Albania, Grecia, Tunisia* e *Malta* su mare scuro coerente, con etichette discrete così l'Italia risalta come unico elemento colorato.
- **Pannelli Laterali a Destra del Menu (Mappa Sempre Visibile)**: cliccando una voce del menu a sinistra o una regione sulla mappa, il contenuto si apre in un pannello laterale opaco e leggibile a sinistra dell'area centrale mentre la mappa scivola morbidamente a lato e resta sempre visibile. Chiusura in 4 modi: ri-click sulla voce attiva, pulsante `✕`, tasto `Escape` o click sulla mappa fuori dal pannello.
- **Coerenza Completa**: menu istituzionale verticale SVG (`1.9.1.2`), tema dinamico del partito / tema neutro Indipendenti, barre fisse, KPI, feed ANSA, Cronometro ancorato in basso e superfici polimorfiche (`1.9.1.1`) restano invariati.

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

### 2. Mappa Grande al Centro e Paesi Confinanti in Grigio
- All'avvio della partita la mappa dell'Italia riempie l'intera area centrale tra menu sinistro e colonna ANSA, circondata dai 14 paesi confinanti/vicini in grigio neutro su mare scuro, con le 20 regioni colorate per partito del Presidente in carica.
- Passa il cursore su almeno 3 regioni: appare il tooltip live con Presidente, partito, gradimento e top 3 sondaggi regionali.
- Clicca una regione: si apre il **Dossier Regione** nel pannello laterale a sinistra lasciando la mappa visibile a destra.

### 3. Pannello Laterale a Destra del Menu (Mappa Sempre Visibile)
- Clicca in sequenza ogni voce del menu a sinistra (*Dashboard, Parlamento, Governo, Regioni, Temi Caldi & Referendum, Partiti, Politici, Economia, Esteri*, più *Programma* e *Comunicazione*): si apre **una sola sezione alla volta** nel pannello laterale opaco mentre la mappa resta sempre visibile a destra.
- Verifica tutti e 4 i modi di chiusura: ri-click sulla voce attiva, pulsante `✕ Chiudi [Esc]`, tasto **`Escape`** e click sulla mappa fuori dal pannello; alla chiusura la mappa torna a occupare tutto lo spazio centrale con transizione morbida.

### 4. Polimorfismo Visivo delle Superfici
- **Decreto / Legge** (da *Economia* → emana un Decreto o vota un DDL): superficie **Gazzetta Ufficiale** (carta avorio, serif, stemma, timbro Guardasigilli e firme).
- **Evento / Crisi**: superficie **Dispaccio d'Agenzia** (testata telescrivente, urgenza cromatica, scelte numerate `01`/`02` con `⚡ EFFETTI:`).
- **Scrutinio / Elezione** (regionale, politica o *Dashboard*): superficie **Tabellone Elettorale** (numeri monospace e barre nei colori dei partiti).
- **Referendum** (attivo in *Temi & Ref.* e cabina di voto): superficie **Scheda Elettorale** (riquadri fisici `SÌ`/`NO` ed etichette `SINISTRA`/`CENTRO`/`DESTRA`).
- **Scheda Politico / Partito** (ricerca globale o *Albo* in *Politici*): **Dossier Tecnico** con tabelle dati e bussola cartesiana tecnica.
- **Governo / Parlamento**: **Palazzo Istituzionale Solenne** con organigramma gerarchico dei 15 dicasteri e delle alte cariche.

### 5. Barra del Tempo Ancorata, Animazioni e ANSA
- Premi **`+1 Giorno`** e **`+7 Giorni`** dalla barra ancorata in basso (non flottante): KPI e sondaggi si animano con flash verde/rosso sulle variazioni, il nastro ANSA scorre, la colonna ANSA si apre/chiude dal pulsante `ANSA` e la **Console** non mostra errori.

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
