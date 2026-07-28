# Igniscope

Igniscope est une application web publique de visualisation des anomalies thermiques et des feux signalés en France métropolitaine et en Corse. Elle distingue explicitement détection satellite, regroupement algorithmique et confirmation officielle.

> Igniscope est un outil d’information, pas un système officiel d’alerte ou d’évacuation.

## MVP

- carte satellite IGN responsive basée sur MapLibre GL JS ;
- import automatisé NASA FIRMS (VIIRS S-NPP, NOAA-20, NOAA-21 et MODIS) toutes les 15 minutes ;
- conservation de sept jours dans Netlify Blobs ;
- regroupement réversible à 2 km / 24 h, sans suppression des observations brutes ;
- timeline de 168 heures avec lecture animée et marques d’activité ;
- URL partageable (date, centre, zoom, vue et événement) ;
- vue liste filtrable et navigable au clavier ;
- contexte de vent Open-Meteo ;
- mode Essentiel / Expert et états explicites des sources indisponibles ;
- repli sur des données de démonstration clairement identifiées lorsqu’aucun flux direct n’est disponible.

## Installation locale

Prérequis : Node.js 20 ou supérieur.

```bash
npm install
cp .env.example .env
npm run dev
```

Le serveur Vite seul affiche le jeu de démonstration. Pour exécuter aussi les fonctions et Netlify Blobs :

```bash
npx netlify dev
```

Créer une clé gratuite dans l’interface [NASA FIRMS](https://firms.modaps.eosdis.nasa.gov/api/map_key/) et renseigner `FIRMS_MAP_KEY` dans `.env`.

## Vérifications

```bash
npm test
npm run build
```

Les tests couvrent le regroupement réversible, le filtrage temporel, les 168 heures de timeline, la sérialisation d’URL et la validation du CSV FIRMS.

## Déploiement Netlify

1. Publier le dépôt sur GitHub.
2. Créer un site Netlify depuis ce dépôt.
3. Ajouter `FIRMS_MAP_KEY` dans les variables d’environnement.
4. Déployer. `netlify.toml` configure le build, les fonctions, les redirections SPA et le cache.
5. Déclencher une première fois `/.netlify/functions/sync-firms` ou attendre l’exécution planifiée.

Commande de build : `npm run build`. Répertoire publié : `dist`.

`EFFIS_GEOJSON_URL` est facultative. Sans endpoint autorisé, la couche est affichée comme indisponible et aucune donnée n’est inventée.

## Architecture

```text
src/
  components/       interface Vue et MapLibre
  data/             repli de démonstration
  lib/              regroupement, temporalité, état URL
netlify/functions/
  sync-firms.ts     import planifié et déduplication
  incidents.ts      lecture publique des sept jours
  effis.ts          adaptateur optionnel EFFIS
```

Le front reste un client statique. Les clés ne sont jamais envoyées au navigateur. Le code ne dépend pas de Netlify hors de la mince couche de stockage dans les fonctions, ce qui permet de substituer un autre stockage objet.

## Documentation

- [Méthodologie des données](docs/METHODOLOGIE.md)
- [Sources et licences](docs/SOURCES.md)
- [Guide de contribution](CONTRIBUTING.md)
- [Politique de sécurité](SECURITY.md)
- [Cahier des charges](CDC_Igniscope.md)

Le code est distribué sous licence EUPL-1.2. Les données conservent les licences de leurs producteurs.

## Contribution et automatisation

Les pull requests vers `main` exécutent automatiquement les tests et le build. Dependabot surveille chaque semaine les dépendances npm et mensuellement les actions GitHub. Utilisez les modèles d’issues pour conserver le contexte technique et la traçabilité des données.
