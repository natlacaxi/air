# TalcoAeronautics

PWA (HTML/CSS/JS, sans dépendance) : quiz sur les 30 principaux aéroports français — codes IATA/OACI, pistes, géographie, décodage des numéros de piste. Installable, fonctionne hors-ligne.

## Déployer sur GitHub Pages
1. Pousse le contenu à la racine d'un dépôt (branche `main`).
2. Dépôt > Settings > Pages > Source : **GitHub Actions**.
3. Le workflow `.github/workflows/pages.yml` publie à chaque push.

Chemins relatifs : fonctionne sur `https://user.github.io/depot/` comme sur un domaine personnalisé.
Le bouton « Installer l'app » demande HTTPS (GitHub Pages l'est).

## Mise à jour
Après toute modification, incrémente `VERSION` dans `sw.js` pour forcer le rafraîchissement du cache.

## Données
Tout est dans `js/data.js`. Document pédagogique : ne pas utiliser pour la navigation (AIP/NOTAM officiels).
