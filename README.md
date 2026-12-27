# 🎲 421 — Au Comptoir

Petit jeu de 421 en **Web App / PWA** (zéro installation, prêt pour Mac et mobile iOS/Android).

## Lancer sur Mac
1. Double-clique sur `lancer-421.command` (ou dans un terminal : `python3 -m http.server 8421`).
2. Ouvre [http://localhost:8421](http://localhost:8421) dans Safari ou Chrome.

## Jouer sur iPhone / Android
- Héberge simplement ce dossier (ex. GitHub Pages, Netlify, Cloudflare Pages) ou accède à l'IP locale de ton Mac sur le même Wi-Fi (`http://<IP-DU-MAC>:8421`).
- Sur Safari iOS / Chrome Android : **Partager → Sur l'écran d'accueil** pour l'installer comme une vraie application !

## Règles implémentées
1. **421 (`4-2-1`)** : le perdant boit son verre d'une traite (**cul sec**).
2. **Mac 7 à Mac 2** (`1-1-1`, `6-1-1` … `2-1-1`) : 7 à 2 gorgées (toujours plus forts que les Zanzis).
3. **Zanzi de 6 à Zanzi de 2** (`6-6-6` … `2-2-2`) : 6 à 2 gorgées.
4. **Suites** (`6-5-4` > `5-4-3` > `4-3-2` > `3-2-1`) : 2 gorgées.
5. **Nombres simples** (`6-6-5` … `3-2-2`) : 1 gorgée.
6. **Nénette (`2-2-1`)** : **+2 gorgées immédiates** dès qu'elle sort au lancer, puis le joueur continue s'il lui reste des lancers.
7. **Lancers** : le 1er joueur a jusqu'à 3 coups et fixe la limite max pour les autres joueurs.
8. **Égalité** : départage en 1 lancer sec entre les ex-æquo les plus faibles. Le perdant ouvre la manche suivante.
