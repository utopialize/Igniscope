# Cahier des charges — Application web de suivi des feux en France - Igniscope

## 1. Objet

Créer une application web publique, open source et accessible au grand public permettant de :

* visualiser les feux et anomalies thermiques en France sur une carte satellite ;
* consulter leur évolution sur les sept derniers jours ;
* distinguer clairement données satellitaires, estimations et informations officielles ;
* partager une vue cartographique datée.

L’application sera hébergée sur Netlify et utilisable sans compte.

## 2. Positionnement

L’application constitue un outil d’information et de visualisation, **pas un système officiel d’alerte ou d’évacuation**.

Le terme « temps réel » désigne ici un suivi **quasi temps réel**, dépendant des passages satellites et du délai de publication des sources.

## 3. Public cible

* grand public ;
* habitants et visiteurs des zones concernées ;
* journalistes et collectivités ;
* associations et observateurs ;
* utilisateurs experts souhaitant accéder aux données sources.

L’interface doit rester compréhensible sans connaissance en cartographie ou télédétection.

## 4. Périmètre géographique

Version initiale :

* France métropolitaine ;
* Corse.

Extension ultérieure possible aux territoires ultramarins.

## 5. Fonctionnalités du MVP

### Carte principale

* carte plein écran responsive ;
* fond satellite IGN ;
* navigation par zoom et déplacement ;
* recentrage sur la France ;
* affichage optimisé sur mobile et ordinateur.

### Données incendie

Affichage de trois niveaux distincts :

1. **Détection satellite** : anomalie thermique non confirmée ;
2. **Événement consolidé** : plusieurs observations rapprochées ;
3. **Incendie confirmé** : information issue d’une source officielle.

Chaque élément doit afficher :

* localisation ;
* première et dernière observation ;
* nombre de détections ;
* capteur ou satellite ;
* niveau de confiance ;
* source ;
* fraîcheur de la donnée.

### Historique sur sept jours

* curseur temporel glissant sur 168 heures ;
* sélection d’une date et d’une heure ;
* lecture animée de l’évolution ;
* marques représentant les périodes d’activité ;
* affichage des observations disponibles à l’instant choisi ;
* URL partageable conservant date, position, zoom et événement sélectionné.

### Fiche événement

* nom ou localisation approximative ;
* département et communes proches ;
* statut ;
* niveau de confirmation ;
* première et dernière observation ;
* chronologie des mises à jour ;
* surface brûlée lorsqu’elle est disponible ;
* sources et liens associés ;
* explication pédagogique des données techniques.

### Couches cartographiques

MVP :

* foyers récents ;
* foyers plus anciens ;
* surfaces brûlées disponibles ;
* périmètres EFFIS ;
* direction et vitesse du vent.

Évolutions :

* fumée ;
* danger météo ;
* routes fermées ;
* évacuations ;
* qualité de l’air ;
* moyens aériens confirmés.

### Vue liste

Une vue non cartographique doit présenter les événements :

* triés par récence ;
* filtrables par département et statut ;
* accessibles au clavier et aux lecteurs d’écran.

## 6. Sources de données

| Donnée                   | Source principale                  | Usage                          |
| ------------------------ | ---------------------------------- | ------------------------------ |
| Anomalies thermiques     | NASA FIRMS, VIIRS et MODIS         | Détection quasi temps réel     |
| Périmètres brûlés        | EFFIS / Copernicus                 | Contours et surfaces estimées  |
| Fond satellite           | IGN Géoplateforme                  | Imagerie cartographique        |
| Vent et météo            | Open-Meteo ou Météo-France         | Contexte météorologique        |
| Confirmations            | Préfectures, SDIS, Sécurité civile | Statut officiel                |
| Communes et départements | IGN ou data.gouv.fr                | Géolocalisation administrative |

Chaque donnée devra conserver :

* sa source ;
* son heure d’observation ;
* son heure d’import ;
* sa licence ;
* son niveau de confiance.

## 7. Règles de présentation

* ne jamais présenter automatiquement une détection FIRMS comme un incendie confirmé ;
* ne pas transformer l’intensité FRP en superficie brûlée ;
* distinguer visuellement observation, estimation et information officielle ;
* afficher l’heure exacte et l’ancienneté de chaque donnée ;
* signaler clairement toute source retardée ou indisponible ;
* ne pas interpoler artificiellement le déplacement du feu entre deux observations.

## 8. Direction UX/UI

Référence générale :

* structure cartographique proche de Flamap ;
* narration temporelle et vue événement inspirées d’Ampla ;
* interface sobre, mobile first et peu intrusive.

Principes :

* carte dominante ;
* panneaux flottants compacts ;
* légende toujours accessible ;
* mode « Essentiel » par défaut ;
* mode « Expert » pour les couches techniques ;
* couleurs accompagnées d’icônes, formes ou textures ;
* aucun panneau ne doit masquer durablement une grande partie de la carte.

## 9. Architecture technique

### Front-end

* Vue 3 ;
* Vite ;
* TypeScript ;
* MapLibre GL JS ;
* Supercluster ;
* Turf.js pour les calculs géographiques simples ;
* Progressive Web App facultative.

### Hébergement

* Netlify Static Hosting ;
* déploiement automatique depuis GitHub ;
* environnement de prévisualisation pour chaque pull request.

### Traitements serveur

* Netlify Scheduled Functions pour les synchronisations ;
* Netlify Background Functions si les traitements dépassent 30 secondes ;
* clés API stockées dans les variables d’environnement Netlify.

### Stockage

MVP :

* Netlify Blobs ;
* fichiers JSON journaliers ;
* conservation d’au moins sept jours ;
* déduplication lors de l’import.

Évolution possible :

* PostgreSQL/PostGIS externe si le volume ou les traitements géographiques deviennent trop importants.

## 10. Fréquence de mise à jour

* vérification FIRMS toutes les 10 à 15 minutes ;
* synchronisation météo toutes les heures ;
* synchronisation EFFIS toutes les 30 à 60 minutes ;
* reprise nocturne des sept derniers jours pour corriger les retards ;
* affichage permanent de la dernière synchronisation réussie.

## 11. Regroupement des observations

Une détection peut être rattachée à un événement existant selon :

* distance maximale configurable, initialement 2 km ;
* proximité temporelle, initialement 24 heures ;
* cohérence entre plusieurs capteurs ;
* persistance de l’activité.

Le regroupement doit rester réversible et ne pas fusionner automatiquement deux événements officiellement distincts.

## 12. Performance

Objectifs :

* premier affichage utile en moins de 3 secondes sur connexion mobile correcte ;
* interface interactive en moins de 5 secondes ;
* chargement progressif des données ;
* regroupement des points selon le zoom ;
* aucune récupération des sept jours complets si elle n’est pas nécessaire ;
* cache CDN des réponses publiques ;
* fonctionnement fluide avec plusieurs milliers de détections.

## 13. Accessibilité

Conformité visée : RGAA / WCAG 2.1 niveau AA.

Exigences principales :

* navigation clavier ;
* contraste suffisant ;
* vue liste équivalente à la carte ;
* textes alternatifs ;
* informations non dépendantes uniquement des couleurs ;
* boutons tactiles suffisamment grands ;
* prise en charge des lecteurs d’écran ;
* interface utilisable dès 320 px de largeur.

## 14. Sécurité et confidentialité

* aucun compte utilisateur ;
* aucune donnée personnelle collectée ;
* aucune géolocalisation imposée ;
* clés API absentes du code client ;
* validation de toutes les données importées ;
* limitation des appels aux fonctions ;
* journalisation des erreurs sans données sensibles ;
* dépendances mises à jour automatiquement.

## 15. Open source et licences

* dépôt GitHub public ;
* code sous licence EUPL 1.2 ou AGPLv3 ;
* documentation d’installation complète ;
* fichier `.env.example` ;
* attribution visible des fournisseurs de données ;
* séparation claire entre licence du code et licences des données.

Le projet doit pouvoir être redéployé hors de Netlify avec un minimum de modifications.

## 16. Administration

Une interface privée légère permettra ultérieurement de :

* rattacher une source officielle à un événement ;
* modifier son nom public ;
* définir son statut ;
* ajouter une superficie annoncée ;
* corriger une fusion d’événements ;
* signaler une source thermique récurrente ;
* publier une information d’évacuation ou de fermeture.

Toutes les modifications devront être historisées.

## 17. Hors périmètre initial

* prédiction du front de feu ;
* simulation physique de la fumée ;
* alertes d’évacuation ;
* détection automatique fiable des largages ;
* application mobile native ;
* comptes utilisateurs ;
* notifications personnalisées ;
* historique national de plusieurs années ;
* remplacement des informations officielles.

## 18. Livrables

* dépôt GitHub complet ;
* application déployée sur Netlify ;
* code front-end et fonctions serverless ;
* import FIRMS automatisé ;
* historique sur sept jours ;
* documentation technique ;
* méthodologie de traitement des données ;
* documentation des sources et licences ;
* tests unitaires essentiels ;
* tests end-to-end des parcours principaux ;
* guide de contribution.

## 19. Critères de validation du MVP

Le MVP sera considéré comme opérationnel lorsque :

* la carte satellite s’affiche sur mobile et ordinateur ;
* les détections FIRMS françaises sont importées automatiquement ;
* les données sont conservées et consultables sur sept jours ;
* le curseur temporel modifie correctement la carte ;
* les observations sont regroupées sans perte des données brutes ;
* chaque donnée affiche sa source et son ancienneté ;
* les détections non confirmées sont clairement identifiées ;
* une vue peut être partagée par URL ;
* une panne de source est signalée sans bloquer l’application ;
* le projet peut être installé localement depuis sa documentation.

## 20. Découpage recommandé

**Phase 1 — Socle**
Carte satellite, import FIRMS, affichage des points et stockage Netlify.

**Phase 2 — Expérience publique**
Regroupement, fiches événement, légende, vue liste et responsive mobile.

**Phase 3 — Temporalité**
Historique sept jours, animation, URL partageable et périmètres EFFIS.

**Phase 4 — Enrichissements**
Vent, confirmations officielles, back-office et couches complémentaires.
