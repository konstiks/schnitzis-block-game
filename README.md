# Schnitzis Block Game

Ein kleines HTML5-Schiebepuzzle im Look von Schnitzis Shake Bar: Auf dem Brett liegen bunte Blöcke in Drinkfarben. Schieb jeden Block durch das Tor in seiner Farbe hinaus, bis das Brett leer ist.

## Spielen

`index.html` im Browser öffnen. Es braucht keinen Server und keine Installation.

## Regeln

- Beim ersten Start erklärt eine kurze Anleitung alles Wichtige. Über das ?-Feld oben links lässt sie sich jederzeit wieder öffnen.
- Blöcke mit dem Finger (oder der Maus) übers Brett ziehen. Sie gleiten nur über freie Felder.
- Ein Block verlässt das Brett nur durch ein Tor in seiner Farbe, und nur wenn er ganz hindurchpasst. Ein breiter Block braucht ein breites Tor, oder eine Seite, an der er schmal ist.
- Blöcke mit Doppelpfeil bewegen sich nur in Pfeilrichtung (ab Level 11).
- Barhocker sind feste Hindernisse (ab Level 14).
- Jedes Ziehen zählt als ein Zug, egal wie weit. Die Zahl unter „Ziel" ist die kleinstmögliche Zugzahl. Wer sie schafft, bekommt 3 Sterne.
- Zurück macht den letzten Zug rückgängig, Neustart setzt das Level zurück, Tipp zeigt den nächsten sinnvollen Zug.
- Freigeschaltete Level, Sterne und das zuletzt gespielte Level werden im Browser gespeichert.

## Level

Alle Level werden mit `tools/levels.js` erzeugt (Node.js, keine Pakete nötig). Das Skript baut zufällige Bretter, rechnet jedes mit demselben Löser durch, den auch der Tipp-Knopf benutzt, und nimmt nur lösbare Bretter mit passender Schwierigkeit. Die kleinste Zugzahl landet als `par` („Ziel") im Level.

- Alle Level neu erzeugen und in `index.html` eintragen: `node tools/levels.js`
- Nur ein Level neu erzeugen (Zählung ab 1): `node tools/levels.js 7`. Alle neu dauert einige Minuten, die schweren Level brauchen am längsten.
- Größe, Anzahl Farben und Blöcke, Schwierigkeit pro Level stehen in der Tabelle `PLAN` am Anfang des Skripts.

## iOS-App (TestFlight)

Im Ordner `ios/` liegt ein Xcode-Projekt, das das Spiel als iOS-App verpackt (WKWebView, Spiel liegt offline in der App).

- Nach Änderungen am Spiel: `ios/sync-web.sh` ausführen, damit die App die neue `index.html` bekommt.
- In Xcode `ios/BlockGame.xcodeproj` öffnen, unter Signing & Capabilities das Team wählen, dann Product → Archive → Distribute App → TestFlight.
- Bundle-ID: `com.konstiks.schnitzisblockgame`
