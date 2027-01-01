# Changelog

## 0.14.0
- **Adresse du boîtier de liaison** : nouveau capteur de diagnostic sur la fiche du poêle (adresse du convertisseur, port en attribut). Il reste lisible quand le poêle ne répond plus.
- **Reconfigurer** : l'adresse, le port, l'adresse esclave et le mode du convertisseur se modifient sans supprimer l'intégration (*Paramètres → Appareils et services → Iwona Pellets → ⋮ → Reconfigurer*). Les nouveaux réglages sont essayés avant d'être enregistrés ; les entités et l'historique sont conservés.
- **Carte, nouveau feu** : flammes, bûches et braises animées, calées exactement sur la vitre ; en mode pellet, une flamme centrale haute et nerveuse, comme tirée par l'extracteur. La hauteur suit toujours la température des fumées. Poêle arrêté : plus de flammes, seulement des braises tant que les fumées sont chaudes. L'animation s'arrête quand la carte n'est pas visible et s'allège sur les écrans peu puissants.
- **Carte sur iPhone** : seules les zones qui changent sont redessinées ; la page ne remonte plus et une liste ouverte ne se referme plus à l'arrivée d'une mesure.
- **Nettoyage** : la notification de la régulation pièces est retirée quand l'intégration est supprimée. Aucune entité n'est à supprimer à la main.

## 0.13.0
- **Régulation pièces de la distribution d'air chaud** : le sélecteur « Distribution d'air chaud » offre *Automatique* (le poêle règle l'air chaud selon son habillage) ou *Régulation pièces* (l'intégration règle la vitesse selon la moyenne de capteurs de température choisis dans les options, comparée à la « Consigne pièces »). Calcul chaque minute, zone morte 0,5 °C, vitesse maximale à 3 °C d'écart, rampe 10 %/min, vitesse dans les limites du poêle (40–100 %). Retour automatique au mode Auto du poêle hors chauffe, sans capteur valide (âge maximum 120 min), à l'arrêt ou au rechargement ; écriture non confirmée par relecture : régulation désactivée et notification.
- Options : capteurs des pièces (avec poids facultatifs), nombre minimum de capteurs, âge maximum d'une mesure, écart maximal, zone morte, vitesses minimale et maximale, rampe.
- Capteurs de diagnostic : moyenne des pièces, vitesse demandée, état de la régulation. « Vitesse manuelle distribution d'air chaud » (registre 121) reste disponible, désactivée par défaut.
- Le sélecteur d'essai « Mode distribution d'air chaud » (Auto / Manuel) est retiré et supprimé du registre des entités : seuls *Automatique* et *Régulation pièces* sont proposés.
- Carte : choix du mode, consigne pièces (− / +) et moyenne dans la tuile « Soufflage air chaud » ; la pastille du haut devient « Consigne salon » ; flèche du clapet d'air frais sur le tiroir à cendres, remplie selon l'ouverture (capteur *Position du clapet*) ; la photo du poêle fait partie de la carte, l'option `image:` est retirée (une valeur restée dans un tableau de bord est ignorée).
- CI : tests unitaires, vérification de la carte (`node --check`) et test dans un vrai Home Assistant ; tests compatibles Windows.

## 0.12.1
- Intégration et carte disponibles en 7 langues (fr, en, de, es, it, nl, pl).
- Retrait de la fonction « thermostat virtuel » (régulation par sonde externe), qui ne fonctionne pas sur le poêle.
- Adresse esclave Modbus saisie dans une case (et non un curseur) à l’installation, avec une précision : 1 convient dans la plupart des cas.

## 0.11.0
- Capteur « Dernière erreur » (journal d'erreurs), service `export_settings`.

## 0.10.1
- Service de diagnostic `explore_menu` (lecture de l'écran du poêle).

## 0.9.x
- Carte Cheminée : défaut en bas avec bouton d'effacement, sélecteurs programme/combustible, bouton marche/arrêt avec confirmation, consigne plus visible.
- Retrait de la fonction « Démarrage bois ».
