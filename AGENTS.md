# Montecitorio — Protocollo di lavoro

Questo file descrive come si lavora su Montecitorio. Chiunque operi su questo
repository (umano o agente AI) deve seguire queste regole.

## Principio

Ogni sessione di lavoro è un ciclo chiuso:

1. Massimiliano gioca alla versione attuale e raccoglie bug, problemi e
   modifiche desiderate in un elenco puntato.
2. Quell'elenco è l'unico input della sessione: niente modifiche fuori
   elenco, niente refactoring non richiesto, niente lavoro "a sentimento".
3. Ogni ciclo produce una nuova versione. Il nome della versione lo decide
   Massimiliano nel prompt di sessione, mai l'agente.
4. Tutto il lavoro avviene su GitHub: branch dedicato, commit, pull request,
   merge. La storia del progetto resta leggibile versione per versione.

## Ruoli

- **Massimiliano**: gioca, osserva, elenca i punti. Decide il nome della
  versione. Approva e fa il merge della pull request.
- **Agente AI (Orchestrator, un solo prompt)**: riceve l'elenco in un unico
  prompt con specifica completa; il planner pianifica e passa internamente
  all'executor senza conferme intermedie. Squadra titolare: **Neon alto
  planner, Helium alto executor** (Helium High è il default ottimizzato:
  stessa intelligenza di Hydrogen al massimo con oltre il 40% di token in
  meno). Se Neon fallisce o progetta male, entra dalla panchina **Carbon
  medio planner, sempre Helium alto executor**. I modelli Claude non si
  usano: i crediti finiscono a metà lavoro (provato il 1° gennaio 2027).
- **Kairo**: verifica lo stato del repository prima della sessione e lo
  rilegge dopo il merge per confermare che sia cambiato solo ciò che l'elenco
  chiedeva. Non scrive codice.

## Regole per l'agente

- Lavora sempre su un branch dedicato chiamato `versione/<nome-versione>`,
  mai direttamente su `main`.
- Piano ed esecuzione avvengono nello stesso prompt Orchestrator: niente
  prompt separato di solo piano, niente "non eseguire nulla".
- Tocca solo ciò che serve per i punti dell'elenco. Nessuna modifica fuori
  elenco, nessun refactoring non richiesto, nessuna "miglioria" spontanea.
- Aggiorna il nome della versione dove compare nel progetto (titolo in
  `index.html`, `README.md`, eventuali stringhe di versione nel codice) al
  nome deciso da Massimiliano.
- Se un punto non è risolvibile o è ambiguo, dillo esplicitamente nella pull
  request e spiega perché, invece di improvvisare una soluzione.
- Non eliminare file o codice senza mostrarlo prima nel diff e ricevere
  conferma, salvo che l'elenco lo chieda esplicitamente.

## Pull request

Ogni sessione si chiude con una pull request verso `main` che contiene:

- Il nome della nuova versione nel titolo.
- Il riepilogo punto per punto: per ciascun punto dell'elenco, cosa è stato
  fatto; per i punti non risolti, il motivo.
- Come verificare ogni punto: passi concreti per riprodurre il problema prima
  della modifica e confermare la correzione dopo.
- L'elenco dei file toccati.

## Struttura del progetto

- `index.html`: guscio HTML + CSS, carica solo
  `<script type="module" src="./js/main.js"></script>`. Non deve contenere
  JavaScript inline duplicato.
- `js/data.js`, `js/state.js`, `js/engine.js`, `js/ui.js`, `js/main.js`:
  i 5 moduli ES del gioco, collegati da import relativi tra fratelli (`./`).
  Il codice vive solo qui: una sola fonte di verità.
- `README.md`: avvio locale, moduli, pubblicazione, verifica funzionale.
- `.nojekyll`: pubblicazione GitHub Pages senza elaborazione Jekyll.

## Template del prompt di sessione

```
Nuova versione di Montecitorio: [NOME VERSIONE].

Ho giocato alla versione attuale e questi sono i punti da sistemare, in ordine:
1. [bug/modifica: dove succede, cosa mi aspettavo, cosa succede invece]
2. [...]
3. [...]

Segui il protocollo in AGENTS.md: branch versione/[NOME VERSIONE], piano
d'azione punto per punto, nessuna modifica fuori elenco, nome versione
aggiornato ovunque compare, pull request verso main con riepilogo e passi di
verifica per ogni punto.
```
