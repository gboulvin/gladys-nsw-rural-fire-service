# NSW Rural Fire Service

Incidents du NSW Rural Fire Service autour de chez vous

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis la boutique des intégrations externes.
2. Cherchez **NSW Rural Fire Service** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

L'intégration lit le flux public des incidents majeurs du NSW RFS (cloud, ni compte ni clé d'API). Elle est destinée aux domiciles en **Australie**.

- **Latitude / Longitude** : votre domicile.
- **Rayon (km)** : seuls les incidents à cette distance sont conservés (50 par défaut).
- **Niveau d'alerte minimal** : ignore les incidents sous _Avis_, _Vigilance_ ou _Alerte d'urgence_.
- **Intervalle de rafraîchissement** : fréquence de lecture du flux (300 s par défaut, une minute minimum).

Le bouton **Tester le flux NSW RFS** vérifie la connexion, puis ajoutez l'appareil depuis l'onglet Découverte.

## Utilisation

L'appareil **NSW RFS incidents** a trois capteurs : nombre d'incidents à proximité, niveau d'alerte maximal (0 aucun, 1 avis, 2 vigilance, 3 urgence) et distance de l'incident le plus proche (km, valeur conservée tant qu'aucun incident n'est proche).

La première lecture après un démarrage ou un changement de configuration enregistre seulement les incidents déjà connus : elle ne déclenche rien.

## Scènes et tableaux de bord

**Déclencheurs**

- _Nouvel incident à proximité_ : un incident est apparu dans le rayon. Filtre par niveau d'alerte ; variables : nom, niveau, distance, lieu, type, statut, taille.
- _Niveau d'alerte relevé_ : le niveau d'un incident proche a augmenté ; mêmes variables et niveau précédent.

**Action**

- _Actualiser les incidents_ : lit le flux maintenant et renvoie le nombre d'incidents, le niveau d'alerte maximal et la distance la plus proche (-1 si aucun).

**Widget** _Incidents d'incendie_ : nombre, distance la plus proche, niveau d'alerte maximal, liste des incidents les plus proches et bouton d'actualisation.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-nsw-rural-fire-service/issues).

Cette intégration n'est pas affiliée au NSW Rural Fire Service. Pour votre sécurité, suivez toujours les canaux officiels (Fires Near Me, 000).
