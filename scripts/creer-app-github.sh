#!/usr/bin/env bash
# Crée la GitHub App des agents ZTEAM par le flux « manifest », puis l'installe sur le seul dépôt Gentilleechi/Zteam.
# À lancer par Hadi, une fois, dans un terminal normal (le navigateur s'ouvre tout seul) :
#     bash scripts/creer-app-github.sh
# Clic 1 : « Créer l'App sur GitHub » (page locale) ; clic 2 : « Create GitHub App » (GitHub).
# Puis installation : « Only select repositories » → Zteam → « Install ».
# Résultat : ~/.config/zteam/app/ (dossier 700, fichiers 600) contient app_id, client_id, slug, installation_id
# et cle-privee.pem. Rien n'est écrit dans le dépôt. Relançable sans risque : reprend là où il s'est arrêté.
set -euo pipefail
umask 077
cd "$(dirname "$0")/.."

DIR="${ZTEAM_APP_DIR:-$HOME/.config/zteam/app}"
DEPOT="${ZTEAM_DEPOT:-Gentilleechi/Zteam}"
PROPRIO="${DEPOT%/*}"
PORT="${ZTEAM_PORT:-8765}"
NOM="${ZTEAM_APP_NOM:-ZTEAM agents}"
API=https://api.github.com

for o in python3 openssl curl jq; do command -v "$o" >/dev/null || { echo "Outil manquant : $o" >&2; exit 1; }; done
mkdir -p "$DIR"; chmod 700 "$DIR"

lire() { [ -s "$DIR/$1" ] && tr -d '[:space:]' < "$DIR/$1"; }

# --- 1. Création de l'App (sautée si elle existe déjà) ---------------------------------------------
if [ -s "$DIR/app_id" ] && [ -s "$DIR/cle-privee.pem" ]; then
  echo "App déjà créée (app_id $(lire app_id), $(lire slug)) : on passe à l'installation."
else
  # Nom pris par une App publique ? (les Apps privées des autres comptes sont invisibles : GitHub le dira sur sa page,
  # où le nom reste modifiable)
  slug=${NOM,,}; slug=${slug// /-}
  if [ -z "${ZTEAM_APP_NOM:-}" ] && curl -fsS -o /dev/null --max-time 15 "$API/apps/$slug" 2>/dev/null; then
    NOM="ZTEAM agents $PROPRIO"; echo "Le nom « ZTEAM agents » est déjà pris : on utilise « $NOM »."
  fi
  if ! python3 -I -c "import socket,sys; s=socket.socket(); s.bind(('127.0.0.1', int(sys.argv[1])))" "$PORT" 2>/dev/null; then
    echo "Le port $PORT est occupé : relancer avec ZTEAM_PORT=8766 bash scripts/creer-app-github.sh" >&2; exit 1
  fi
  SERVEUR=$(mktemp --suffix=.py); trap 'rm -f "$SERVEUR"' EXIT
  cat > "$SERVEUR" <<'PY'
import html, json, os, secrets, sys, threading, time, urllib.parse, urllib.request
from http.server import BaseHTTPRequestHandler, HTTPServer

PORT, DIR, PROPRIO, NOM, DEPOT = int(sys.argv[1]), sys.argv[2], sys.argv[3], sys.argv[4], sys.argv[5]
BASE = "http://127.0.0.1:%d" % PORT
ETAT = secrets.token_urlsafe(24)          # contre la falsification de requête (renvoyé par GitHub)
fini = threading.Event()

MANIFEST = {
    "name": NOM,
    "url": "https://github.com/" + DEPOT,
    "description": "Agents automatiques du site ZTEAM (Claude Code) : branches, pull requests, issues, relance de la CI. Sans webhook, sans droit sur les workflows.",
    "public": False,
    "hook_attributes": {"url": "https://github.com/" + DEPOT, "active": False},   # pas de webhook
    "redirect_url": BASE + "/retour",
    "setup_url": BASE + "/installee",
    "request_oauth_on_install": False,
    "default_events": [],
    "default_permissions": {
        "metadata": "read",
        "contents": "write",        # branches, commits (jamais main : protégée)
        "pull_requests": "write",   # ouvrir, commenter, étiqueter, fusion automatique
        "issues": "write",          # anomalies, incidents, alertes de clés
        "checks": "read",           # état des contrôles tests / securite
        "statuses": "read",
        "actions": "write",         # relancer une exécution, exercice de retour arrière
        # pas de "workflows" : un agent ne peut pas modifier .github/workflows
    },
}

def page(titre, corps):
    return ("<!doctype html><html lang=fr><meta charset=utf-8><title>%s</title>"
            "<style>body{font:17px/1.5 system-ui,sans-serif;max-width:40em;margin:3em auto;padding:0 1em;background:#111;color:#eee}"
            "a.b,button{display:inline-block;font:inherit;background:#b30000;color:#fff;border:0;border-radius:6px;padding:.7em 1.4em;"
            "text-decoration:none;cursor:pointer}code{background:#333;padding:.1em .3em}</style><h1>%s</h1>%s</html>") % (titre, titre, corps)

def ecrire(nom, contenu):
    chemin = os.path.join(DIR, nom)
    fd = os.open(chemin + ".tmp", os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, "w") as f:
        f.write(contenu if contenu.endswith("\n") else contenu + "\n")
    os.chmod(chemin + ".tmp", 0o600)
    os.replace(chemin + ".tmp", chemin)

class H(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass  # rien dans le terminal (l'URL de retour contient le code à usage unique)

    def repondre(self, code, contenu):
        b = contenu.encode()
        self.send_response(code)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(b)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(b)

    def do_GET(self):
        u = urllib.parse.urlparse(self.path)
        q = urllib.parse.parse_qs(u.query)
        if u.path == "/":
            action = "https://github.com/settings/apps/new?state=" + ETAT
            return self.repondre(200, page("App GitHub des agents ZTEAM",
                "<p>Cette page crée l'App <b>%s</b> sur le compte <b>%s</b>. Elle remplacera le jeton à renouveler : "
                "ses clés d'accès durent 1 h et se régénèrent toutes seules.</p>"
                "<p>Droits demandés, sur le seul dépôt %s : contenu, pull requests et issues en écriture ; contrôles et statuts en lecture ; "
                "Actions (relancer une exécution). <b>Aucun</b> droit sur les workflows, aucun webhook, App privée.</p>"
                "<form action='%s' method=post><input type=hidden name=manifest value='%s'>"
                "<button>1. Créer l'App sur GitHub</button></form>"
                "<p>Sur GitHub, clique ensuite sur <b>Create GitHub App</b>.</p>"
                % (html.escape(NOM), html.escape(PROPRIO), html.escape(DEPOT), html.escape(action, quote=True),
                   html.escape(json.dumps(MANIFEST), quote=True))))
        if u.path == "/retour":
            if q.get("state", [""])[0] != ETAT or not q.get("code"):
                return self.repondre(400, page("Lien invalide", "<p>Relance <code>bash scripts/creer-app-github.sh</code>.</p>"))
            code = urllib.parse.quote(q["code"][0], safe="")
            req = urllib.request.Request("https://api.github.com/app-manifests/%s/conversions" % code, data=b"", method="POST",
                                         headers={"Accept": "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28"})
            try:
                with urllib.request.urlopen(req, timeout=30) as r:
                    app = json.load(r)
            except Exception as e:  # le message d'erreur ne contient aucun secret
                print("Conversion refusée par GitHub : %s" % e, file=sys.stderr)
                return self.repondre(502, page("Échec", "<p>GitHub a refusé la conversion (%s). Relance le script.</p>" % html.escape(str(e))))
            proprio = (app.get("owner") or {}).get("login", "")
            if proprio.lower() != PROPRIO.lower():
                print("ATTENTION : l'App a été créée sur le compte %s et non %s." % (proprio, PROPRIO), file=sys.stderr)
            ecrire("cle-privee.pem", app["pem"])
            ecrire("app_id", str(app["id"]))
            ecrire("client_id", app.get("client_id", ""))
            ecrire("slug", app["slug"])
            ecrire("proprietaire", proprio)
            print("App créée : %s (id %s). Clé privée enregistrée dans %s." % (app["slug"], app["id"], DIR))
            lien = "https://github.com/apps/%s/installations/new" % urllib.parse.quote(app["slug"])
            print("Installation : " + lien)
            print("(Si le terminal attend encore 15 min après l'installation, Ctrl+C puis relance ce script : il retrouvera l'installation.)")
            global limite
            limite = min(limite, time.time() + 900)
            return self.repondre(200, page("App créée",
                "<p>L'App <b>%s</b> existe. Dernière étape : l'installer sur le dépôt <b>%s</b> uniquement.</p>"
                "<p><a class=b href='%s'>2. Installer l'App</a></p>"
                "<p>Sur GitHub : choisis <b>Only select repositories</b>, puis <b>%s</b>, puis <b>Install</b>.</p>"
                % (html.escape(app["slug"]), html.escape(DEPOT), html.escape(lien, quote=True), html.escape(DEPOT.split("/")[1]))))
        if u.path == "/installee":
            iid = q.get("installation_id", [""])[0]
            if iid.isdigit() and os.path.exists(os.path.join(DIR, "app_id")):
                ecrire("installation_id", iid)
                print("Installation reçue (id %s)." % iid)
                fini.set()
                return self.repondre(200, page("C'est fait", "<p>L'App est installée. Tu peux fermer cet onglet et revenir au terminal.</p>"))
            return self.repondre(400, page("Installation non reçue", "<p>Reviens au terminal.</p>"))
        self.repondre(404, page("Introuvable", ""))

srv = HTTPServer(("127.0.0.1", PORT), H)
srv.timeout = 2
print("Page ouverte : %s/  (Ctrl+C pour abandonner)" % BASE, flush=True)
limite = time.time() + 3600          # le code de GitHub n'est valable qu'une heure
while not fini.is_set() and time.time() < limite:
    srv.handle_request()
srv.server_close()
PY
  echo "Ouverture du navigateur sur http://127.0.0.1:$PORT/ …"
  [ -n "${ZTEAM_SANS_NAVIGATEUR:-}" ] || ( sleep 1; xdg-open "http://127.0.0.1:$PORT/" >/dev/null 2>&1 || true ) &
  python3 -I "$SERVEUR" "$PORT" "$DIR" "$PROPRIO" "$NOM" "$DEPOT"
fi

# --- 2. Installation (récupère l'id si la page de retour n'a pas été atteinte) ----------------------
[ -s "$DIR/app_id" ] && [ -s "$DIR/cle-privee.pem" ] || { echo "L'App n'a pas été créée : relancer le script." >&2; exit 1; }
appel_jwt() {  # $1 = chemin ; le JWT passe par stdin, jamais dans la ligne de commande
  { printf 'header = "Authorization: Bearer %s"\n' "$(bash scripts/jeton-app.sh --jwt)"
    printf 'header = "Accept: application/vnd.github+json"\n'; } | curl -fsS --max-time 30 --config - "$API$1"
}
if [ ! -s "$DIR/installation_id" ]; then
  slug=$(lire slug)
  echo "Installe l'App : https://github.com/apps/$slug/installations/new  (Only select repositories → ${DEPOT#*/})"
  echo "En attente de l'installation (10 min maximum)…"
  for _ in $(seq 1 120); do
    iid=$(appel_jwt /app/installations 2>/dev/null | jq -r --arg p "$PROPRIO" '.[] | select(.account.login|ascii_downcase == ($p|ascii_downcase)) | .id' | head -1 || true)
    if [[ "$iid" =~ ^[0-9]+$ ]]; then printf '%s\n' "$iid" > "$DIR/installation_id"; break; fi
    sleep 5
  done
fi
[ -s "$DIR/installation_id" ] || { echo "Installation non détectée : installe l'App puis relance ce script." >&2; exit 1; }
# Contrôle : l'installation appartient bien au compte attendu
compte=$(appel_jwt "/app/installations/$(lire installation_id)" | jq -r '.account.login') \
  || { echo "Installation $(lire installation_id) introuvable pour cette App." >&2; rm -f "$DIR/installation_id"; exit 1; }
[ "${compte,,}" = "${PROPRIO,,}" ] || { echo "L'installation appartient à $compte, pas à $PROPRIO : arrêt." >&2; exit 1; }
chmod 600 "$DIR"/*

# --- 3. Vérification finale ---------------------------------------------------------------------------
bash scripts/jeton-app.sh --tester
cat <<FIN

Terminé. Les agents utiliseront l'App dès le prochain cycle (scripts/autopilote.sh la prend en priorité).
Fichiers : $DIR (hors du dépôt). Ne les copie nulle part et ne les envoie à personne.
Quand tout a bien tourné une fois, supprime l'ancien jeton :
  - sur https://github.com/settings/personal-access-tokens (bouton Delete) ;
  - puis : rm ~/.config/zteam/token
FIN
