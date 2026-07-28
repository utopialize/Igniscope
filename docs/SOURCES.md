# Sources et licences des données

| Donnée | Fournisseur | Usage dans Igniscope | Licence / conditions |
| --- | --- | --- | --- |
| Anomalies thermiques | [NASA FIRMS](https://firms.modaps.eosdis.nasa.gov/) | VIIRS et MODIS quasi temps réel | [NASA Earth Science Data and Information System](https://www.earthdata.nasa.gov/engage/open-data-services-and-software/data-and-information-policy) |
| Fond satellite et repères | [IGN Géoplateforme](https://geoservices.ign.fr/) | Flux WMTS ORTHOIMAGERY.ORTHOPHOTOS et PLAN IGN | [Conditions d’utilisation IGN](https://www.ign.fr/institut/conditions-dutilisation-des-donnees) |
| Vent à 10 m | [Open-Meteo](https://open-meteo.com/) | Contexte au point suivi | [Licence et attribution Open-Meteo](https://open-meteo.com/en/licence) |
| Périmètres | [EFFIS / Copernicus](https://effis.jrc.ec.europa.eu/) | Adaptateur GeoJSON optionnel | Conditions Copernicus/EFFIS applicables au flux configuré |
| Confirmations | Préfectures, SDIS, Sécurité civile | Futur rattachement officiel | Conditions de chaque publication |

Les données ne sont pas redistribuées sous la licence du code. Chaque enregistrement conserve l’attribution et le lien de sa source.

Le fond satellite est demandé directement à la Géoplateforme IGN et son attribution reste visible dans la carte. Open-Meteo est appelé sans clé depuis le navigateur uniquement pour le vent au point suivi. La clé FIRMS est exclusivement utilisée dans la fonction serveur.
