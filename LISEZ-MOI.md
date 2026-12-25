# NZR Planning

Le planning de la lead, des musiciens et de l'équipe média de l'Église du Nazaréen de Rémire-Montjoly.
Application pour téléphone Android, utilisable sans Internet. Les noms et les dates restent dans le téléphone.

## Essayer sur un ordinateur

    python outils/serveur.py

Puis ouvrir http://localhost:4173

## Publier une modification

1. Lancer `python outils/version.py` (il donne un nouveau numéro à l'application).
2. Mettre les fichiers en ligne.

Les téléphones se mettent à jour tout seuls, sans rien réinstaller et sans perdre les données.

## Où se trouve quoi

- `js/donnees.js` : les rôles, les personnes, les dates
- `js/app.js` : les écrans
- `js/dessins.js` : les illustrations
- `js/planning.js` et `js/pdf.js` : le PDF
- `styles/nzr.css` : le style commun de l'église, repris tel quel du kit
- `styles/app.css` : ce qui est propre à NZR Planning
