# Gladys Sunsethue

[English](README.md) · **Français** · [Deutsch](README.de.md) · [Español](README.es.md)

[![Licence : Apache-2.0](https://img.shields.io/badge/licence-Apache--2.0-blue.svg)](LICENSE)
[![Dernière version](https://img.shields.io/github/v/release/William-De71/gladys-sunsethue?sort=semver)](https://github.com/William-De71/gladys-sunsethue/releases)
[![CI](https://img.shields.io/github/actions/workflow/status/William-De71/gladys-sunsethue/release.yml?branch=main&label=CI)](https://github.com/William-De71/gladys-sunsethue/actions/workflows/release.yml)
[![Gladys](https://img.shields.io/badge/Gladys-%E2%89%A5%205.3.0-2f6fb5)](https://gladysassistant.com)

![Sunsethue pour Gladys Assistant](cover.jpg)

Une intégration externe pour [Gladys Assistant](https://gladysassistant.com) qui apporte les prévisions de [Sunsethue](https://sunsethue.com) dans Gladys : la beauté des prochains levers et couchers de soleil de vos lieux, avec leurs heures dorée et bleue. Une clé d’API personnelle gratuite suffit.

Documentation utilisateur : [English](docs/en.md) · [Français](docs/fr.md) · [Deutsch](docs/de.md) · [Español](docs/es.md).

## Fonctionnalités

- Un **appareil par lieu** (une maison de Gladys ou des coordonnées, jusqu’à trois) : qualité du prochain coucher et du prochain lever de soleil (%), la prévision en phrases.
- **2 déclencheurs de scène** : prévision changée (meilleure, moins bonne, événement suivant ; filtres sur lever ou coucher et qualité), début d’heure dorée ou bleue.
- **1 action de scène** : la prévision d’un lever ou coucher, d’aujourd’hui à après-demain, sans aucun crédit.
- **2 widgets** : le prochain coucher (jauge de qualité, heures dorée et bleue, nuages, direction), les prévisions sur 3 jours.
- Lectures calées sur les calculs du modèle météo, environ 120 crédits par jour et par lieu (1 000 dans l’offre gratuite) ; anglais, français, allemand et espagnol partout.

Non affiliée à Sunsethue. Ses conditions autorisent un usage personnel et non commercial et demandent de citer Sunsethue partout où ses données sont affichées : les widgets le font.

![Les widgets Prévision du coucher et Prévisions sur 3 jours (illustration générée, pas une capture d’écran)](docs/assets/widgets.fr.png)

## Fonctionnement

![Architecture (illustration)](docs/assets/architecture.svg)

```mermaid
flowchart LR
  G[Gladys<br/>appareils, scènes, widgets] <-- "REST + WebSocket<br/>/api/integration/v1/*" --> I[gladys-sunsethue<br/>conteneur Docker]
  I -- "HTTPS, x-api-key" --> S[API Sunsethue<br/>prévisions des levers et couchers]
```

```mermaid
sequenceDiagram
  participant U as Utilisateur
  participant G as Gladys
  participant I as Intégration
  participant S as Sunsethue
  U->>G: colle la clé d’API, choisit une maison, enregistre
  G->>I: configuration
  I->>S: /forecast (6 événements, 3 jours)
  I->>G: appareil découvert « Sunsethue Maison »
  U->>G: ajoute l’appareil (onglet Découverte)
  G->>I: appareil créé
  I->>G: états (qualité du coucher et du lever, prévision)
  Note over I: chaque minute : heures magiques, en mémoire
  I->>G: événement « Début d’heure magique »
  Note over I,S: après chaque calcul du modèle (environ 4 par jour)
  I->>S: /forecast
  I->>G: événement « Prévision changée »
```

Sunsethue calcule la qualité de chaque lever et coucher de soleil à partir du modèle ICON du DWD (grille de 0,25°, 72 heures d’avance, quatre calculs par jour). L’intégration demande `/forecast` pour chaque lieu (30 crédits), la garde jusqu’au `next_expected_update` de la réponse plus 15 minutes (entre 1 et 12 heures), et lit les crédits du jour sur `/usage`, gratuit. Les widgets, les actions de scène et les heures magiques ne coûtent jamais de requête. Une clé refusée attend une nouvelle configuration, le quota du jour attend minuit UTC.

### Transport

Cloud uniquement : l’intégration contacte `api.sunsethue.com` et rien d’autre, avec votre clé dans l’en-tête `x-api-key`. Les coordonnées de vos lieux, arrondies à 1 km environ, y sont envoyées. Le catalogue affiche le badge « cloud ».

## Appareils et fonctionnalités

| Fonctionnalité                        | Catégorie / type              | Valeurs                                                                      |
| ------------------------------------- | ----------------------------- | ---------------------------------------------------------------------------- |
| Qualité du prochain coucher de soleil | `level-sensor` / `decimal`, % | 0 à 100, celui de ce soir jusqu’à la fin de son heure bleue, puis le suivant |
| Qualité du prochain lever de soleil   | `level-sensor` / `decimal`, % | la même chose, pour le lever                                                 |
| Prévision                             | `text` / `text`               | les deux, en phrases                                                         |

## Déclencheurs, actions et widgets

| Type        | Clé                  | Usage                                                                                    |
| ----------- | -------------------- | ---------------------------------------------------------------------------------------- |
| Déclencheur | `forecast_changed`   | La classe du prochain lever ou coucher a changé, ou le suivant a sa prévision            |
| Déclencheur | `magic_hour_started` | Une heure dorée ou bleue commence (filtres : type, lever ou coucher, qualité)            |
| Action      | `get_forecast`       | Lever ou coucher, d’aujourd’hui à après-demain : heure, qualité, heures magiques, résumé |
| Widget      | `next_event`         | Le prochain coucher (ou lever) : jauge, heure, heures dorée et bleue, nuages             |
| Widget      | `outlook`            | Les levers et couchers à venir avec leur qualité                                         |

Exemples :

- Heure dorée d’un coucher très bon ou exceptionnel → envoyer `{{triggerEvent.data.summary}}` : sortez l’appareil photo.
- Le coucher de ce soir devient très bon → une notification.
- Heure bleue du soir → allumer doucement le salon.

## Prérequis

- Gladys Assistant **5.3.0** ou plus récent (sélecteur de maison, mots-clés du catalogue, widgets et scènes des intégrations externes). Les instances plus anciennes ne peuvent pas l’installer.
- Un compte Sunsethue gratuit et sa clé d’API ([sunsethue.com/dev-api](https://sunsethue.com/dev-api)).
- Une maison localisée dans Gladys, ou des coordonnées ; un accès internet depuis Gladys.

## Installation

- **Depuis le store** : Intégrations → chercher « Sunsethue » → Installer.
- **Depuis l’URL du dépôt** : Intégrations → Installer une intégration → `https://github.com/William-De71/gladys-sunsethue`.
- **Mode développeur** : voir la documentation de Gladys sur les intégrations externes, et [Développement](#développement).

## Configuration

| Champ                   | Description                                                                  |
| ----------------------- | ---------------------------------------------------------------------------- |
| Clé d’API               | La clé du portail API de Sunsethue (obligatoire, secrète)                    |
| Maison (×3)             | Une maison de Gladys : sa position est utilisée                              |
| Ou des coordonnées (×3) | « latitude, longitude », prioritaires sur la maison                          |
| Langue des textes       | Noms des fonctionnalités, textes des scènes et état ; automatique par défaut |

L’action **Vérifier les lieux** lit Sunsethue tout de suite (environ 30 crédits par lieu) et affiche chaque prévision et les crédits du jour.

## Utilisation

1. Collez la clé, configurez les lieux et enregistrez.
2. Dans l’onglet **Découverte**, ajoutez les appareils « Sunsethue … ».
3. Ajoutez les widgets à un tableau de bord et créez des scènes avec les déclencheurs et l’action. Les détails sont dans la [documentation](docs/fr.md).

## Développement

```bash
npm install
npm test                       # node --test, ne touche jamais le réseau (format de réponse documenté)
npm run lint && npm run format:check
npx github:GladysAssistant/integration-store . --skip-image-check
scripts/build-cover.sh         # cover.jpg depuis docs/assets/cover.svg
docs/illustrations/render.sh   # docs/assets/widgets.<lang>.png
node .github/scripts/release.mjs next
```

En local, le SDK lit `GLADYS_HOST_API_URL`, `GLADYS_INTEGRATION_TOKEN` et `GLADYS_INTEGRATION_SELECTOR`, et `TZ` fixe le fuseau des jours ; `DEBUG=gladys-integration-sdk` affiche les journaux du SDK. Les règles du projet sont dans [CLAUDE.md](CLAUDE.md).

## Processus de release

![Pipeline de release (illustration)](docs/assets/release-pipeline.svg)

Chaque fusion sur `main` lance la CI, puis calcule la version à partir des [Conventional Commits](https://www.conventionalcommits.org/) depuis le dernier tag : `feat` → mineure, `fix` / `perf` → correctif, `!` ou `BREAKING CHANGE` → majeure (une mineure avant 1.0.0) ; `docs`, `chore`, `ci`, `test`, `style`, `refactor`, `build` seuls ne publient rien. La section du changelog est générée, le tag poussé, l’image multi-architecture construite, puis `main` reçoit le commit de release, la GitHub Release est créée et un dernier job vérifie l’image publique, le validateur du store et le topic.

- Le titre de la pull request devient le commit squash, puis la ligne du changelog : écrivez-le en anglais, pour l’utilisateur. Ne modifiez jamais `CHANGELOG.md` à la main.
- 1.0.0 est une décision : Actions → Release → Run workflow avec `release-as: 1.0.0`. `dry-run` montre la version et les notes sans rien publier.
- **Branche protégée** : des rulesets imposent une pull request sur `main` et verrouillent les tags `v*` ; seuls le mainteneur et les deploy keys passent. La release pousse avec la deploy key de l’environnement `release` (secret `RELEASE_DEPLOY_KEY`, `main` seulement) : un run lancé depuis une autre branche ne l’obtient jamais. `build.yml` et `github-release.yml` ne démarrent pas sur un tag : la release les appelle, ou lancez-les à la main (Actions → Run workflow, avec `version` pour l’image) pour terminer une release.

## Dépannage

Voir la [documentation](docs/fr.md#dépannage) : pas de clé ou clé refusée, crédits du jour épuisés, maison sans position, pas de prévision au-delà de 70° N.

## Contribuer

Issues et pull requests bienvenues. Lancez `npm run format:check && npm run lint && npm test` avant d’ouvrir une pull request, et ne changez jamais une clé stockée (identifiants externes, clés des déclencheurs et actions : voir [CLAUDE.md](CLAUDE.md)).

## Sécurité

Voir [SECURITY.md](SECURITY.md) : signalez les vulnérabilités en privé. La clé d’API est un secret de la configuration, envoyée seulement à `api.sunsethue.com` dans un en-tête, jamais journalisée ; l’intégration tourne en lecture seule, sans droits root, dans son conteneur.

## Captures à venir

De vraies captures de l’appareil dans Gladys (onglet Découverte, page de l’appareil) remplaceront les illustrations générées dès que l’intégration tournera sur une vraie instance avec une vraie clé.

## Licence

[Apache-2.0](LICENSE). Prévisions : Sunsethue (Tropoflow), avec la clé de chaque utilisateur, pour un usage personnel : voir [NOTICE](NOTICE). Non affiliée à Sunsethue.
