#!/bin/bash
cd "$(dirname "$0")"
PORT=8421
echo "🎲 Lancement du 421 sur http://localhost:$PORT ..."
echo "Appuie sur Ctrl+C pour arrêter le serveur."
(sleep 1 && open "http://localhost:$PORT") &
python3 -m http.server "$PORT"
