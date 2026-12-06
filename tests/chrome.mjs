// Client CDP minimal de la suite ZTEAM. Node fournit WebSocket depuis la version 22.
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

export async function attendre(obtenir, delai = 10_000) {
  const fin = Date.now() + delai;
  do {
    const resultat = await obtenir();
    if (resultat) return resultat;
    await sleep(50);
  } while (Date.now() < fin);
  return null;
}

export async function chrome(profil) {
  const bin = process.env.CHROME_BIN || ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser']
    .find(cmd => spawnSync('command -v ' + cmd, { shell: true, stdio: 'ignore' }).status === 0);
  if (!bin) throw new Error('Chrome introuvable (variable CHROME_BIN).');

  const processus = spawn(bin, [
    '--headless=new', '--remote-debugging-port=0', '--no-first-run', '--no-sandbox',
    '--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required',
    '--disable-background-networking', `--user-data-dir=${profil}`, 'about:blank',
  ], { stdio: 'ignore' });
  let erreur;
  processus.on('error', e => { erreur = e; });
  let ws;
  async function fermer() {
    const actif = () => processus.pid && processus.exitCode === null && processus.signalCode === null;
    if (actif()) {
      const sorti = once(processus, 'exit');
      if (ws?.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ id: -1, method: 'Browser.close' }));
        await Promise.race([sorti, sleep(3_000, undefined, { ref: false })]);
      }
      if (actif()) {
        processus.kill();
        await Promise.race([sorti, sleep(3_000, undefined, { ref: false })]);
      }
      if (actif()) {
        processus.kill('SIGKILL');
        await sorti;
      }
    }
    ws?.close();
  }

  try {
    const cible = await attendre(async () => {
      if (erreur) throw erreur;
      if (processus.exitCode !== null) throw new Error(`Chrome s’est arrêté (code ${processus.exitCode}).`);
      try {
        const [port] = (await readFile(join(profil, 'DevToolsActivePort'), 'utf8')).split('\n');
        const res = await fetch(`http://127.0.0.1:${port}/json/list`, { signal: AbortSignal.timeout(1_000) });
        return (await res.json()).find(t => t.type === 'page');
      } catch {
        return null;
      }
    }, 30_000);
    if (!cible) throw new Error('Le port CDP ne répond pas.');
    ws = new WebSocket(cible.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      const delai = setTimeout(() => reject(new Error('Connexion CDP : délai dépassé.')), 5_000);
      ws.addEventListener('open', () => { clearTimeout(delai); resolve(); }, { once: true });
      ws.addEventListener('error', () => { clearTimeout(delai); reject(new Error('Connexion CDP impossible.')); }, { once: true });
    });

    let compteur = 0;
    const enAttente = new Map(), auditeurs = new Map();

    function send(method, params = {}) {
      return new Promise((resolve, reject) => {
        if (ws.readyState !== WebSocket.OPEN) {
          reject(new Error(`CDP fermé avant ${method}.`));
          return;
        }
        const id = ++compteur;
        const delai = setTimeout(() => {
          enAttente.delete(id);
          reject(new Error(`CDP ${method} : délai dépassé.`));
        }, 20_000);
        enAttente.set(id, { resolve, reject, delai });
        ws.send(JSON.stringify({ id, method, params }));
      });
    }

    ws.addEventListener('message', ({ data }) => {
      const m = JSON.parse(data);
      if (m.id) {
        const attente = enAttente.get(m.id);
        if (!attente) return;
        clearTimeout(attente.delai);
        enAttente.delete(m.id);
        if (m.error) attente.reject(new Error(m.error.message));
        else attente.resolve(m.result);
      } else {
        for (const auditeur of auditeurs.get(m.method) || []) auditeur(m.params);
      }
    });
    ws.addEventListener('close', () => {
      for (const attente of enAttente.values()) {
        clearTimeout(attente.delai);
        attente.reject(new Error('Connexion CDP interrompue.'));
      }
      enAttente.clear();
    });

    function on(evenement, auditeur) {
      if (!auditeurs.has(evenement)) auditeurs.set(evenement, []);
      auditeurs.get(evenement).push(auditeur);
    }
    async function evaluer(fonction, ...args) {
      const expression = `(${fonction})(...${JSON.stringify(args)})`;
      const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
      return r.result.value;
    }

    const charges = new Map();
    on('Page.lifecycleEvent', e => {
      if (e.name === 'DOMContentLoaded' || e.name === 'load') charges.set(e.loaderId, e.name);
    });
    async function ouvrir(url, rapide = false) {
      const r = await send('Page.navigate', { url });
      if (r.errorText) throw new Error(`${url} : ${r.errorText}`);
      if (r.loaderId) {
        const charge = await attendre(() => rapide ? charges.has(r.loaderId) : charges.get(r.loaderId) === 'load', 15_000);
        if (!charge) throw new Error(`${url} : document non chargé à temps.`);
      }
    }

    await send('Page.enable');
    await send('Page.setLifecycleEventsEnabled', { enabled: true });
    return { send, on, evaluer, ouvrir, fermer };
  } catch (e) {
    await fermer();
    throw e;
  }
}
