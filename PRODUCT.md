# Product

ZTEAM Boulogne — site officiel du club de jiu-jitsu brésilien et grappling de Boulogne-Billancourt (zteambjj.com, miroir GitHub Pages).

## Platform

web

## Stack

Site statique HTML/CSS/JS sans framework (index.html, css/, js/, media/, video/). Tests : tests/run.mjs (Node 22 + Chrome via CDP, 320–1440 px). Déploiement automatique GitHub Actions → GitHub Pages et OVH (SFTP). Pas d'étape de build.

## Users

Par ordre de priorité (confirmé par le club, 2026-12-05) :
1. Pratiquants confirmés (déjà gradés) qui cherchent un club ou un créneau à Boulogne.
2. Adultes débutants qui n'ont jamais pratiqué.
3. Femmes intéressées par les cours féminins.

Les parents (cours enfants & ados) sont un public secondaire : l'offre existe et doit rester trouvable.

## Product Purpose

But n°1 : faire venir le visiteur à une première séance d'essai. Le visiteur écrit au club (e-mail) en précisant son expérience et la discipline ; l'équipe lui indique le créneau et l'équipement. Aucune réservation ne se fait sur le site. L'inscription/paiement se fait ensuite sur HelloAsso (association A.M.J. Boulogne-Billancourt, saison 2026-2027).

## Positioning

Club de BJJ ancré dans la tradition du dojo (« The Legacy of Warriors »), plus de vingt ans de tatami, ouvert 7 jours sur 7. Quatre disciplines : Jiu-jitsu brésilien Gi, Grappling No-Gi, Enfants & ados, Féminines.

## Operating Context

Visites majoritairement sur mobile (réseaux sociaux, Instagram du club). Langue : français. Adresse : 1674 rue du Vieux Pont de Sèvres, Espace Forum, 92100 Boulogne-Billancourt.

## Capabilities and Constraints

- Contenu de référence : planning 2026-27, tarifs (fournis par le club), équipe, galerie photo, FAQ.
- Les agents n'inventent jamais horaires, tarifs, noms ou grades : ils viennent du club (BRIEF.md).
- CSP stricte, SRI sur les scripts tiers, cibles tactiles ≥ 44 px, tests automatisés obligatoires avant fusion.

## Brand Commitments

Titre « Z-TEAM » en arc, slogan « THE LEGACY OF WARRIORS ». Palette en place : noir carbone, rouge profond (laque), argent, blanc. Photos du club en noir et blanc. Imagerie samouraï / dojo en ouverture.

## Evidence on Hand

Photos réelles du club (N&B), vidéos d'ouverture (samouraï, dojo), planning issu du post Instagram officiel, lien HelloAsso officiel.

## Product Principles

- Chaque page mène vers la prise de contact pour un essai.
- Information pratique (horaires, lieu, tarifs) exacte et à jour avant tout effet visuel.
- Le spectaculaire ne doit jamais ralentir le mobile ni gêner la lecture.

## Accessibility & Inclusion

Respect de prefers-reduced-motion, focus clavier visible, contrastes suffisants sur fond sombre, texte fonctionnel ≥ 11 px, site utilisable de 320 px à grand écran. Les cours féminins et débutants doivent se sentir explicitement bienvenus.
