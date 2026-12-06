import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';

const TYPES = new Map(Object.entries({
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.css': 'text/css', '.mp4': 'video/mp4', '.webm': 'video/webm', '.avif': 'image/avif',
  '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml', '.json': 'application/json', '.xml': 'application/xml', '.txt': 'text/plain',
}));

// Simule aussi le chemin de base de GitHub Pages avec les mêmes fichiers construits.
export async function servir(racine) {
  const serveur = createServer(async (req, res) => {
    try {
      const { pathname, search } = new URL(req.url, 'http://localhost');
      const chemin = decodeURIComponent(pathname).replace(/^\/Zteam(?=\/|$)/, '');
      let fichier = resolve(racine, '.' + (chemin || '/'));
      if (fichier !== racine && !fichier.startsWith(racine + sep)) {
        res.writeHead(404).end();
        return;
      }

      let info = await stat(fichier);
      if (info.isDirectory()) {
        if (!pathname.endsWith('/')) {
          res.writeHead(308, { Location: pathname + '/' + search }).end();
          return;
        }
        fichier = resolve(fichier, 'index.html');
        info = await stat(fichier);
      }
      if (!info.isFile()) {
        res.writeHead(404).end();
        return;
      }

      const taille = info.size;
      const headers = { 'Content-Type': TYPES.get(extname(fichier)) || 'application/octet-stream', 'Accept-Ranges': 'bytes' };
      let debut = 0, fin = taille - 1;
      if (req.headers.range) {
        const partie = req.headers.range.match(/^bytes=(\d*)-(\d*)$/);
        if (partie) {
          if (partie[1]) {
            debut = Number(partie[1]);
            if (partie[2]) fin = Math.min(fin, Number(partie[2]));
          } else {
            debut = Math.max(0, taille - Number(partie[2]));
          }
        }
        if (!partie || debut > fin) {
          res.writeHead(416, { 'Content-Range': `bytes */${taille}` }).end();
          return;
        }
        headers['Content-Range'] = `bytes ${debut}-${fin}/${taille}`;
      }

      headers['Content-Length'] = fin - debut + 1;
      res.writeHead(req.headers.range ? 206 : 200, headers);
      if (req.method === 'HEAD' || taille === 0) {
        res.end();
        return;
      }
      const flux = createReadStream(fichier, { start: debut, end: fin });
      flux.on('error', () => res.destroy());
      res.on('close', () => flux.destroy());
      flux.pipe(res);
    } catch (e) {
      if (!res.headersSent) res.writeHead(e.code === 'ENOENT' || e.code === 'ENOTDIR' ? 404 : 400);
      res.end();
    }
  });
  await new Promise((resolve, reject) => {
    serveur.once('error', reject);
    serveur.listen(0, '127.0.0.1', resolve);
  });
  return serveur;
}
