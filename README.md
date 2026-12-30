# TrueShade

Petite application web pour trouver la référence DMC Mouliné la plus proche d'un fil. Vise le fil avec la caméra du téléphone, ou prends une photo. Fais une mesure sur une feuille blanche pour corriger la lumière. L'application propose alors les 5 teintes les plus proches parmi 489 références.

## Utilisation

1. Pose le fil sur une feuille blanche, à la lumière du jour, sans soleil direct.
2. « Viser en direct » : vise d'abord le papier, puis appuie sur « Mémoriser le blanc ». Vise ensuite le fil dans le cercle.
3. Autre possibilité : « Prendre une photo », puis touche le fil et le papier blanc sur l'image.

## Méthode

- La couleur est mesurée sur une zone, pas sur un seul point. Les 20 % de pixels les plus sombres et les 20 % les plus clairs sont écartés, pour ignorer les ombres et les reflets entre les brins.
- La couleur est corrigée en ramenant le papier à un blanc neutre, avec un réglage par canal.
- L'écart de couleur est calculé avec la formule CIEDE2000, dans l'espace CIELAB (illuminant D65).

## Limites

Les résultats sont **indicatifs**. La couleur mesurée dépend de la lumière, de l'appareil photo et de la brillance du fil. Les valeurs RGB de référence sont des valeurs communautaires approximatives. Elles n'ont jamais été mesurées sur un écheveau. Vérifie toujours sur un nuancier DMC réel.

## Charte graphique

Voir [charte.html](charte.html) : logo, palette, typographies, pictogrammes et motifs. Typographies libres sous SIL OFL 1.1 : Abril Fatface (TypeTogether), Sacramento (Astigmatic) et Alegreya Sans (Huerta Tipográfica), chargées depuis Google Fonts. Tous les dessins sont originaux.

## Timed

Le dossier [journal/](journal/) contient une seconde application, indépendante de TrueShade : chronomètre, jours de broderie, photos de fin de séance et suivi de la progression. Elle s'installe sur l'écran d'accueil et fonctionne hors connexion. Les données restent sur l'appareil ; l'onglet Journal permet de les sauvegarder et de les réimporter dans un fichier `.zip`.

## Source des couleurs

Perles : Miyuki Delica 11/0 (1 288 codes, dont 76 arrêtés, exclus des résultats), couleur moyenne des photos officielles Miyuki. Fils : DMC Mouliné.


[makebead/craft-color-codes](https://github.com/makebead/craft-color-codes) (fichier `dmc-floss.csv`), sous licence [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Les noms des couleurs sont en anglais, d'après la même source.

TrueShade n'est pas affilié à DMC. DMC est une marque de son propriétaire.
