# Schnitzis Block Game

Ein kleines HTML5-Schiebepuzzle im Look von Schnitzis Shake Bar: Auf dem Brett liegen bunte Blöcke in Drinkfarben. Schieb jeden Block durch das Tor in seiner Farbe hinaus, bis das Brett leer ist.

## Spielen

`index.html` im Browser öffnen. Es braucht keinen Server und keine Installation.

## Regeln

- Beim ersten Start erklärt eine kurze Anleitung alles Wichtige. Über das ?-Feld oben links lässt sie sich jederzeit wieder öffnen.
- Blöcke mit dem Finger (oder der Maus) übers Brett ziehen. Sie gleiten nur über freie Felder.
- Ein Block verlässt das Brett nur durch ein Tor in seiner Farbe, und nur wenn er ganz hindurchpasst. Ein breiter Block braucht ein breites Tor, oder eine Seite, an der er schmal ist.
- Jedes Ziehen zählt als ein Zug, egal wie weit. Die Zahl unter „Ziel" ist die kleinstmögliche Zugzahl. Wer sie schafft, bekommt 3 Sterne.
- Zurück macht den letzten Zug rückgängig, Neustart setzt das Level zurück, Tipp zeigt den nächsten sinnvollen Zug.
- Der Spielstand bleibt erhalten, auch wenn man das Spiel schließt: erreichte Level, Sterne, Power-ups und das gerade laufende Brett. Beim nächsten Start geht es genau dort weiter (nach einem geschafften Level mit dem nächsten).

## Mechaniken

Wenn ein Level zum ersten Mal etwas Neues bringt, erklärt eine kleine Hinweis-Karte, was zu tun ist.

| Ab Level | Mechanik | Was sie macht |
|---|---|---|
| 11 | Pfeil-Blöcke | Bewegen sich nur in Pfeilrichtung (waagerecht oder senkrecht). |
| 21 | Barhocker | Feste Hindernisse auf dem Brett. |
| 36 | Joker-Block | Weiß mit Glitzer, passt durch jedes Tor. |
| 51 | Eis-Block | Gefroren, bis so viele andere Blöcke raus sind, wie die Zahl zeigt. |

## Power-ups

| Freigeschaltet nach | Power-up | Wirkung | Start |
|---|---|---|---|
| Level 15 | Hammer | Haut einen Block weg. | 3 Stück |
| Level 40 | Rakete | Räumt eine ganze Reihe leer. | 2 Stück |
| Level 80 | Shaker | Serviert alle Blöcke einer Farbe auf einmal. | 1 Stück |

Alle 10 neu geschafften Level gibt es von jedem freigeschalteten Power-up eins dazu. Ein Power-up kostet einen Zug und lässt sich nicht mit „Zurück" rückgängig machen.

## Level

Es gibt 400 Level. Die Schwierigkeit steigt langsam an: die Bretter werden größer, es kommen mehr Farben und Blöcke dazu, jedes 10. Level ist etwas härter und das danach zum Durchatmen leichter.

Alle Level werden mit `tools/levels.js` erzeugt (Node.js, keine Pakete nötig). Das Skript baut zufällige Bretter, rechnet jedes mit demselben Löser durch, den auch der Tipp-Knopf benutzt, und nimmt nur lösbare Bretter mit passender Schwierigkeit. Die kleinste Zugzahl landet als „Ziel" im Level. Gespeichert sind die Level kompakt als Text in `LEVELS` in der `index.html`.

- Ein Level neu erzeugen: `node tools/levels.js 7`
- Einen Bereich neu erzeugen: `node tools/levels.js 101 200`
- Alle 400 neu: `node tools/levels.js` (dauert eine Weile)
- Größe, Farben, Dichte, Schwierigkeit und ab wann welche Mechanik kommt, stehen in `plan()` und `INTRO` am Anfang des Skripts.

## iOS-App (TestFlight)

Im Ordner `ios/` liegt ein Xcode-Projekt, das das Spiel als iOS-App verpackt (WKWebView, Spiel liegt offline in der App).

- Nach Änderungen am Spiel: `ios/sync-web.sh` ausführen, damit die App die neue `index.html` bekommt.
- In Xcode `ios/BlockGame.xcodeproj` öffnen, unter Signing & Capabilities das Team wählen, dann Product → Archive → Distribute App → TestFlight.
- Bundle-ID: `com.konstiks.schnitzisblockgame`
- Spielstand: Die App sichert ihn zusätzlich in `UserDefaults` (Schlüssel `sbg.*`), weil der Browserspeicher einer lokal geladenen Seite in WKWebView beim Beenden verloren gehen kann. Das Spiel meldet jede Änderung über `window.webkit.messageHandlers.sbgSave`, beim Start bekommt es den Stand als `window.SBG_SAVED` zurück.
