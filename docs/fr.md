# Sunsethue

## Présentation

[Sunsethue](https://sunsethue.com) prévoit la beauté d’un lever ou d’un coucher de soleil : les couleurs que le soleil bas allumera sur les nuages, avec un modèle qui suit ses rayons à travers les nuages du modèle météo ICON. Pour chacun de vos lieux (jusqu’à trois), jusqu’à trois jours à l’avance :

- la **qualité** de chaque lever et coucher de soleil, de 0 à 100 %, en cinq classes : médiocre, moyen, bon, très bon, exceptionnel ;
- l’**heure dorée** et l’**heure bleue**, le matin et le soir ;
- la **couverture nuageuse** au moment voulu et la **direction** du soleil.

Sunsethue demande votre propre clé d’API, gratuite. Les prévisions sont mises à jour quatre fois par jour, entre 55° S et 70° N.

![Les widgets Prévision du coucher et Prévisions sur 3 jours d’une maison à Paris, sur une prévision inventée (illustration générée, pas une capture d’écran)](https://raw.githubusercontent.com/William-De71/gladys-sunsethue/main/docs/assets/widgets.fr.png)

## Prérequis

- Gladys Assistant 5.3.0 ou plus récent.
- Un compte Sunsethue gratuit et sa clé d’API : inscrivez-vous sur [sunsethue.com/dev-api](https://sunsethue.com/dev-api), ouvrez le portail API et générez une clé. Elle n’est affichée qu’une fois, et un compte n’a qu’une clé : une nouvelle remplace l’ancienne.
- Une maison localisée dans Gladys (Paramètres > Maisons), ou les coordonnées du lieu (un point de vue, une résidence secondaire).
- Un accès internet depuis Gladys.

L’offre gratuite donne 1 000 crédits par jour, pour un usage personnel et non commercial. Une prévision coûte 5 crédits par événement, 30 pour les six événements de trois jours. L’intégration lit un lieu environ quatre fois par jour, quand un nouveau calcul du modèle est sorti : environ 120 crédits par jour et par lieu, 360 pour trois lieux. L’état de l’intégration affiche les crédits utilisés aujourd’hui.

## Configuration

1. Installez l’intégration depuis **Intégrations** (Sunsethue).
2. Collez votre **clé d’API**.
3. Pour chaque lieu, choisissez une **Maison**, ou saisissez des **coordonnées** (« 43.2965, 5.3698 » ; elles priment sur la maison), puis enregistrez. **Vérifier les lieux** lit Sunsethue tout de suite et affiche chaque prévision et les crédits du jour.
4. Dans l’onglet **Découverte**, ajoutez les appareils voulus.

| Champ              | Par défaut  | Rôle                                                                                    |
| ------------------ | ----------- | --------------------------------------------------------------------------------------- |
| Clé d’API          |             | La clé du portail API de Sunsethue (obligatoire).                                       |
| Maison             |             | Une maison de Gladys : sa position est utilisée.                                        |
| Ou des coordonnées |             | Latitude, longitude : un point de vue, une résidence secondaire. Priment sur la maison. |
| Langue des textes  | Automatique | Noms des fonctionnalités, textes des scènes et état.                                    |

Seules les coordonnées, arrondies à 1 km environ, sont envoyées à Sunsethue, avec votre clé.

## Utilisation

### Appareils

Un appareil par lieu, « Sunsethue <lieu> », en lecture seule :

- **Qualité du prochain coucher de soleil** : la qualité du coucher de ce soir, en %, jusqu’à la fin de son heure bleue ; puis celle de demain.
- **Qualité du prochain lever de soleil** : la même chose pour le lever.
- **Prévision** : les deux, en phrases (« Ce soir, coucher de soleil à 16:53 : bon (52 %). »).

Une condition de scène compare une qualité : 41 % et plus, c’est bon ; 61 %, très bon ; 81 %, exceptionnel. Une valeur sans prévision (au-delà de 70° N, un trou du modèle) n’est pas publiée.

### Scènes

Déclencheurs :

- **Sunsethue : prévision changée** : la classe du prochain lever ou coucher de soleil a changé avec un nouveau calcul du modèle (meilleure ou moins bonne), ou le suivant a pris sa place, avec sa première prévision. Filtres : appareil, lever ou coucher, qualités, changement. Variables : jour, heure, qualité, classe, nuages, direction, heures dorée et bleue, résumé.
- **Sunsethue : début d’heure magique** : une heure dorée ou une heure bleue commence. Filtres : appareil, heure dorée ou bleue, lever ou coucher, qualités de l’événement. Variables : début et fin, qualité, résumé.

La première lecture après un démarrage sert de référence : aucun déclencheur ne rejoue une prévision déjà connue.

Action **Obtenir la prévision du coucher** (lever ou coucher, aujourd’hui, demain ou après-demain) : heure, qualité, classe, nuages, direction, heures dorée et bleue, et une phrase de résumé. Elle lit la prévision en mémoire et ne coûte aucun crédit.

Exemples :

- « Début d’heure magique », heure dorée, coucher, qualité très bonne ou exceptionnelle → envoyer « {{triggerEvent.data.summary}} » : c’est le moment de sortir l’appareil photo.
- « Prévision changée », coucher, qualités très bon et exceptionnel → notifier « {{triggerEvent.data.summary}} ».
- « Début d’heure magique », heure bleue, coucher → allumer doucement le salon.

### Widgets

- **Prévision du coucher** : le prochain coucher (ou lever, ou le prochain des deux, réglage « Événement ») : qualité en jauge, heure, début des heures dorée et bleue, nuages, direction.
- **Prévisions sur 3 jours** : les levers et couchers à venir avec leur qualité, le plus beau en titre.

Les deux citent Sunsethue, comme ses conditions le demandent.

## Dépannage

- **« Saisissez votre clé d’API Sunsethue »** : collez la clé du portail API dans la configuration.
- **« Sunsethue refuse la clé d’API »** : la clé est mal recopiée, supprimée, ou remplacée par une nouvelle (une clé par compte). Collez la clé actuelle.
- **« Les crédits Sunsethue du jour sont épuisés »** : l’intégration attend minuit UTC. Réduisez le nombre de lieux, ou évitez d’appuyer souvent sur « Vérifier les lieux » (environ 30 crédits par lieu à chaque fois).
- **« La maison n’a pas de position »** : localisez la maison dans Paramètres > Maisons, ou saisissez des coordonnées.
- **« Pas de prévision pour ce lieu »** : Sunsethue couvre les latitudes de 55° S à 70° N ; ailleurs, seuls les horaires et les heures magiques sont connus.
- Journaux : l’onglet **Journaux** de l’intégration. En mode développeur, `DEBUG=gladys-integration-sdk` ajoute les journaux du SDK.
