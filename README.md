# 🇮🇹 MONTECITORIO 1.9.1.1 — Simulatore Politico, Parlamentare & Regionale

Simulatore politico e istituzionale italiano interamente client-side (HTML5, CSS3 ed ES Modules nativi, senza dipendenze esterne o build step obbligatori).

## ✨ Novità principali della Versione 1.9.1.1
La `1.9.1.1` introduce un **restyling radicale dell'identità visiva e del layout** (solo presentazione: logica di gioco, calcoli elettorali, dati e salvataggi su `montecitorio_save_v6` invariati):

- **Tema Dinamico del Partito**: sfondo a base scura, sfumature, bordi, glow, titoli, pulsanti e accenti si adattano in tempo reale al colore del partito del giocatore (anche nella schermata di setup e nel Logo Builder). Per gli Indipendenti e la Presidenza della Repubblica Super Partes il gioco adotta un tema neutro bianco/grigio istituzionale; per il Regime un tema rosso scuro/ossidiana.
- **Mappa dell'Italia Fissa al Centro**: la schermata principale di partita è la mappa interattiva delle 20 Regioni, sempre visibile al centro e colorata con il partito del Presidente di Regione in carica. Passando il cursore si apre il tooltip live con Presidente, partito, gradimento e top 3 sondaggi regionali; cliccando si apre il dossier della regione. Le regioni prossime alle urne o con giunta in crisi sono evidenziate visivamente.
- **Menu come Finestre Singole sopra la Mappa**: ogni voce di menu (*Politici, Comunicazione, Programma, Temi & Ref., Partiti, Governo, Economia, Esteri, Regioni, Parlamento, Dashboard*) apre una sola finestra overlay opaca e leggibile sopra la mappa, con chiusura tramite pulsante `✕ Chiudi [Esc]` o tasto `Escape` e transizioni morbide.
- **Barre Fisse & Cronometro Ancorato in Basso**: barra superiore sottile con identità/partito, data e ricerca globale; barra KPI sempre visibile; nastro ANSA scorrevole (in pausa al passaggio del mouse) e colonna ANSA richiudibile; barra del tempo (`+1 Giorno`, `+7 Giorni`, `+30 Giorni`) ancorata stabilmente in basso.
- **Polimorfismo Visivo (6 Superfici Materiali)**:
  - *Gazzetta Ufficiale* (avorio, serif, stemma della Repubblica, timbro del Guardasigilli e firme) per decreti, leggi e norme vigenti;
  - *Dispaccio d'Agenzia* (testata telescrivente con 4 livelli d'urgenza e scelte numerate con effetti evidenziati) per eventi e crisi;
  - *Tabellone Elettorale* (stile maratona TV live con monospace tabellare e barre colorate) per elezioni, scrutini e sondaggi;
  - *Scheda Elettorale* (riquadri fisici `SÌ`/`NO` ed etichette `SINISTRA`/`CENTRO`/`DESTRA`) per referendum e cabina elettorale;
  - *Dossier Tecnico* (tabelle dati e bussola cartesiana tecnica `260×260`) per schede politico, partito e albo in *Politici*;
  - *Palazzo Istituzionale Solenne* (marmo scuro, oro antico e organigramma gerarchico) per Governo, Presidenze Camere e Quirinale.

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

### 2. Mappa delle 20 Regioni Fissa al Centro
- All'avvio della partita la mappa dell'Italia è al centro, interamente visibile, con ogni regione colorata col partito del **Presidente di Regione in carica** e relativa sigla.
- Passa il cursore su una regione: appare il tooltip live con Presidente, partito, gradimento e top 3 sondaggi regionali.
- Clicca una regione: si apre la finestra **Dossier Regione** con la striscia rapida delle 20 regioni.

### 3. Menu come Finestre Singole sopra la Mappa
- Apri in sequenza diversi menu (*Governo, Parlamento, Partiti, Politici, Dashboard*): si apre **una sola finestra alla volta** sopra la mappa con fondo pieno e leggibile.
- Chiudi sia con il pulsante `✕ Chiudi [Esc]` sia con il tasto **`Escape`**: si torna alla mappa centrale libera.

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
