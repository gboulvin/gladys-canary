# Canary

Caméras Canary : mouvements, modes de surveillance, capteurs d'air et de température. L'intégration utilise le cloud Canary (pas d'accès local) : il faut une connexion Internet et votre compte Canary.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis la boutique des intégrations externes.
2. Cherchez **Canary** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

Ouvrez l'onglet **Configuration** et saisissez l'e-mail et le mot de passe de votre compte Canary (ils ne sont envoyés qu'à Canary). Le bouton **Tester le compte Canary** les vérifie. L'intervalle de rafraîchissement (60 s par défaut, 30 s minimum) est la fréquence de lecture de Canary, et donc le rythme de détection des mouvements.

## Utilisation

Ouvrez l'onglet **Découverte** : chaque lieu Canary apparaît comme un appareil portant son **mode de surveillance** (texte), et chaque appareil Canary (View, Flex, All-in-One) comme une caméra portant son **image** (la dernière vignette de mouvement), un capteur de **mouvement** et, selon le modèle, des capteurs de **température**, d'**humidité**, de **qualité de l'air** et de **batterie**. Pas de flux vidéo en direct : Gladys reçoit des images fixes.

## Scènes et tableaux de bord

- Déclencheurs : **Mouvement détecté** (filtre par caméra), **Mode de surveillance modifié** (filtre par lieu et mode), **Appareil hors ligne**.
- Actions : **Changer le mode de surveillance** (Maison, Absent ou Nuit, sur l'appareil d'un lieu) et **Rafraîchir Canary**.
- Widget **Canary** : mode et connexion de chaque lieu, une tuile de température en direct et des boutons Maison / Absent / Nuit.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez un ticket sur le [dépôt GitHub](https://github.com/gboulvin/gladys-canary/issues).
