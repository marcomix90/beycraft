# Beycraft

Eine PWA rund um Beyblade X. Sie läuft offline und lässt sich auf dem Handy installieren.

- **Beycrafting**: Blade, Ratsche und Bit über eine Bilderauswahl frei kombinieren, zufällige Beys und 3er-Decks würfeln (einzelne Teile lassen sich fixieren), Kreationen speichern und als Favoriten markieren.
- **Sammlung**: Markieren, welche Teile ihr besitzt. Fehlende Teile lassen sich selbst anlegen. Zu jedem Teil kann man ein Foto aufnehmen oder aus der Galerie einfügen (es bleibt auf dem Gerät; das ganze Bild bleibt erhalten, leere Ränder werden entfernt) und den Namen im Beyblade-Wiki nachschlagen. Ratschen können mehrere Ausführungen (z. B. Farben) mit eigenem Foto und eigener Anzahl haben; ein Bey bleibt dabei derselbe.
- **Timetrial**: „3, 2, 1, Let it Rip!“-Countdown, wahlweise mit eigenen Sprachaufnahmen, Pieptönen oder Computerstimme. Der Timer startet genau bei „Rip“. Ein Tipp auf denselben Button stoppt ihn. Zeiten werden pro Bey und Spieler gespeichert.
- **Turnier**: KO-Turnier mit zufälligem Turnierbaum, Freilosen und 1 bis 5 nötigen Siegen pro Runde. Ergebnisse lassen sich korrigieren, laufende Turniere bleiben gespeichert.
- **Arenen**: Mehrere Arenen mit eigenem Foto (Sammlung → Arenen). Zeiten werden pro Arena gewertet; Turniere laufen in einer festen Arena oder mit zufälliger, gleichmäßig verteilter Arena je Match.
- **Statistik**: Zeiten pro Bey getrennt nach Arena, Turnier- und Matchsiege pro Bey über alle Arenen.
- **Daten**: Alles wird lokal im Browser gespeichert (IndexedDB). Export und Import als JSON dienen als Sicherung oder zum Umzug auf ein anderes Gerät. Die Fotos sind in der Sicherung enthalten.

Bewusst sind keine offiziellen Produktbilder enthalten, weil sie urheberrechtlich geschützt sind. Fotos macht jeder selbst von seinen eigenen Teilen.

## Entwicklung

```bash
npm install
npm run dev      # Dev-Server
npm test         # Unit-Tests (Vitest)
npm run check    # Typprüfung
npm run build    # Produktions-Build nach dist/
npm run icons    # PWA-Icons aus public/favicon.svg erzeugen
```

Technik: Vite, Svelte 5, TypeScript, Dexie (IndexedDB) und vite-plugin-pwa.

## Deployment

Jeder Push auf `main` baut die App über GitHub Actions und veröffentlicht sie auf GitHub Pages:
`https://<user>.github.io/beycraft/`.

Einmalig einzurichten: Im Repository unter **Settings → Pages → Build and deployment → Source** die Option **GitHub Actions** wählen.

Wird das Repository umbenannt, muss `base` in [vite.config.ts](vite.config.ts) angepasst werden.

## Teile-Katalog

Die eingebauten Teile stehen in [src/lib/catalog.ts](src/lib/catalog.ts). Neue Einträge werden beim nächsten Start automatisch übernommen. Die IDs bestehender Teile dürfen sich nicht ändern, weil gespeicherte Beys auf sie verweisen.

---

Inoffizielles Fan-Projekt. Beyblade ist eine Marke von Takara Tomy und Hasbro. Es besteht keine Verbindung zu den Rechteinhabern.
