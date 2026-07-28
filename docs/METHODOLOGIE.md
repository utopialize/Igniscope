# Méthodologie des données

## Import et conservation

La fonction `sync-firms` interroge les flux de zone NASA FIRMS pour la France métropolitaine et la Corse. Elle valide les coordonnées, les dates et les valeurs numériques, puis crée un identifiant déterministe à partir du point, de l’heure, du satellite et du capteur. Cette clé permet une déduplication sans altérer les lignes sources.

Les observations sont stockées par jour (`days/YYYY-MM-DD.json`) dans Netlify Blobs. Les fichiers de plus de huit jours sont supprimés après une synchronisation réussie. L’API publique limite la fenêtre demandée à 168 heures.

Chaque observation conserve :

- l’heure d’observation satellitaire ;
- l’heure d’import ;
- le satellite et l’instrument ;
- le niveau de confiance fourni ou dérivé de la valeur FIRMS ;
- la FRP et la température de brillance lorsqu’elles sont disponibles ;
- le nom, le lien et la licence de la source.

## Regroupement

Le regroupement public est calculé côté client pour conserver une architecture simple :

- distance maximale : 2 km, calculée avec Turf ;
- écart avec la dernière observation du groupe : 24 heures ;
- un groupe contenant au moins deux observations devient « événement consolidé » ;
- un groupe consolidé n’est jamais présenté comme « incendie confirmé » ;
- toutes les observations brutes restent attachées à l’événement et consultables.

Le regroupement est recalculable et donc réversible. Une future source officielle pourra verrouiller deux événements distincts afin d’empêcher une fusion algorithmique.

## Lecture temporelle

À l’heure sélectionnée, seules les observations antérieures ou égales à cet instant et situées dans les 168 heures précédentes sont affichées. Les points de moins de 24 heures sont qualifiés de récents. Aucun déplacement n’est interpolé entre deux passages satellites.

## Interprétation

Une anomalie FIRMS signale un pixel anormalement chaud. Elle peut correspondre à un feu, mais aussi à une installation industrielle, une activité agricole ou une autre source thermique. La Fire Radiative Power (FRP) représente une puissance radiative instantanée en MW ; elle n’est jamais convertie en superficie brûlée.

Un statut « confirmé » ne doit être créé qu’avec une publication officielle vérifiable (préfecture, SDIS ou Sécurité civile), dont le lien et l’heure sont conservés.

## Dégradation contrôlée

Si le stockage est vide, mal configuré ou indisponible, l’API renvoie un petit jeu illustratif avec `mode: "demo"`. L’interface affiche alors un avertissement permanent et indique qu’aucune situation réelle ne peut en être déduite. Une synchronisation vieille de plus d’une heure est marquée « retardée ».
