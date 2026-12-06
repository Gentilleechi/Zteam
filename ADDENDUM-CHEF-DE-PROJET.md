# Addendum du chef de projet (Claude) — prioritaire sur LOT-CODEX.md

Lis dans l'ordre : AGENTS.md, TASKS.md (contrat, propriétaires, faits communs), puis LOT-CODEX.md et CAHIER-DES-CHARGES.md.

Adaptations décidées (le dépôt a déjà une chaîne CI/CD complète : ci.yml, cd.yml, ovh.yml) :
1. **Ne crée aucun workflow** et ne touche pas `.github/` : pas de check.yml, deploy-qualif.yml ni deploy-prod.yml.
   La chaîne existante fait déjà tests, release, mise en ligne Pages + OVH, vérification et retour arrière.
2. **Tests** : réécris `tests/run.mjs` pour le nouveau site en GARDANT son infrastructure (serveur statique Node,
   Google Chrome piloté par CDP, contrôle de la construction `scripts/construire.sh` et de la CSP de CHAQUE page construite).
   Aucune dépendance npm (pas de Playwright : la CI lance `node tests/run.mjs` sans installation, contrôle requis `tests`).
   - Accueil : teste le **contrat de TASKS.md** (ids, ordre, 7 sections, boutons, vidéo), pas l'ancien balisage
     (Claude réécrit `index.html` en parallèle : ces tests peuvent échouer dans ta branche tant que la fusion n'est pas faite, c'est attendu).
   - Pages : navigation entre toutes les pages, aucun lien interne cassé (fichiers et ancres), liens HelloAsso exacts sur `tarifs/`,
     aucune erreur console, aucun débordement horizontal en 390/768/1440 px avec captures, mouvement réduit,
     title + meta description uniques par page, un seul h1 par page.
   - `BASE_URL` (facultatif) : si défini, teste ce site en ligne au lieu du serveur local ; `SMOKE=1` : seulement les tests rapides.
   - `package.json` : uniquement des scripts (`"check": "node tests/run.mjs && bash tests/securite.sh"`), aucune dépendance.
   Ne touche pas `tests/securite.sh` ni `tests/chaine.sh` (lot Claude).
3. **Skills** : déjà installés sur ce PC pour Codex (frontend-design, impeccable, skills d'Emil, humanizer, watch). N'installe rien.
4. **Professeurs** : garde l'orthographe du site actuel (« Basil » sur le site ; le cahier dit « Basile » → garde « Basil » et signale-le).
   Ajoute **Laurie** (professeure du cours féminin, ceinture noire, déjà sur le site : `media/equipe/laurie*.webp`) — ne supprime aucune information.
   Photos : `media/equipe/*.webp`. Grades/degrés inconnus → `[À COMPLÉTER]`.
5. **Tarifs** (`tarifs/`) : HTML statique depuis le tableau `TARIFS` de `git show origin/main:index.html`, + sections
   « Votre première séance » et « Questions » (FAQ) déplacées de l'ancien accueil (texte d'origine, réécrit sans changer les faits).
6. **Vidéo** : pas d'URL ni de `video/DROITS.txt` → mode B : prépare seulement `scripts/preparer-clips.sh` (testé avec `bash -n`).
   Ne télécharge rien. N'ajoute pas de fichier vidéo.
7. **Images** : `scripts/optimiser-images.sh` sur `media/` (photos publiques uniquement, jamais `assets/instagram/`), sortie `assets/img/opt/`.
   Utilise ffmpeg (présent) si cwebp/avifenc manquent. Garde le poids raisonnable (< 6 Mo au total pour `assets/img/opt/`).
8. **Git** : commit à chaque étape (message en français). Puis essaie `git push -u origin codex/pages-qualite` ;
   s'il échoue (réseau/identifiants du bac à sable), laisse les commits en local : Claude les récupérera. Ne fusionne rien.
9. Termine par `RAPPORT-CODEX.md` (fait, hypothèses, [À COMPLÉTER], résultats des tests), commité.
