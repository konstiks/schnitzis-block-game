#!/bin/sh
# Kopiert die aktuelle Spielversion (index.html aus dem Repo) in die iOS-App.
cd "$(dirname "$0")" && cp ../index.html BlockGame/Web/index.html && echo "Web/index.html aktualisiert"
