# 🗺️ Feuille de route — 421 Au Comptoir

## ✅ Phase 1 — Version Web / PWA (Actuelle)
- Moteur de règles maison (`421` cul sec, `Mac 7..2` > `Zanzi 6..2`, Suites, Nombres, `Nénette` +2 gorgées direct, départages).
- Modes Solo vs Bots, Multijoueur sur un même appareil, et Mixte.
- Effets sonores Web Audio 100 % hors-ligne.
- Icônes PNG dédiées iPhone (`180×180`) et Android (`192×192`, `512×512`, `maskable`) + Service Worker hors-ligne.
- Hébergement gratuit via **GitHub Pages**.

## 🚀 Phase 2 — Multijoueur temps réel (chacun sur son téléphone)
- Création d'une table avec un **code court à 4 lettres** (ou QR code à scanner au bar).
- Chaque ami rejoint depuis son propre iPhone / Android et lance ses dés sur son écran.
- Synchronisation en temps réel de la table, des dés gardés, des annonces (« Mac 5 en 1 coup ! »), des Nénettes et des culs secs.
- Pistes techniques légères : Cloudflare Workers + Durable Objects, PartyKit, ou Supabase Realtime (le moteur `src/engine.js` est déjà pur et réutilisable côté serveur/client).

## 📱 Phase 3 — Publication App Store (iOS) & Google Play (Android)
- Empaquetage natif du projet web existant via **Capacitor** (sans réécrire le jeu).
- Ajout de retours haptiques natifs (vibrations réalistes lors du lancer de dés / 421 / Nénette).
- Préparation des fiches stores (captures, icônes, politique de confidentialité, builds iOS via Xcode & Android via Android Studio).
