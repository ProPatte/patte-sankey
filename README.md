# patte

Eine eigenständige React-Anwendung zur Erstellung interaktiver Sankey-Diagramme für monatliche Ein- und Ausgaben.

## Start

```bash
npm install
npm run dev
```

Die Anwendung läuft anschließend auf `http://localhost:5173`.

## Funktionen

- Einnahmen und Ausgaben mit umbenennbaren Positionen und Beträgen; neue Punkte öffnen automatisch die Titelbearbeitung
- Drag-and-drop-Sortierung an der gesamten Zeile oder am Griff (auch Touch/Pointer) sowie Sortierung per Pfeiltasten
- Unterpositionen zwischen Ausgabenkategorien verschieben, inklusive automatischer Summenberechnung
- Ausgaben mit automatischer Summenbildung über zwei Ebenen
- Sankey-Diagramm mit Euro- und Prozentansicht sowie Budget-, Ausgaben- und Übrig-Summe im Diagramm
- Auswahl aus 12 Preset-Farben für Einnahmen und Ausgabenkategorien mit direkter Aktualisierung der Live-Vorschau
- Individuelle Diagrammhöhe und Live-Vorschau
- Summen, Anteile und Saldo aus Einkommen und Ausgaben
- Benannte lokale Entwürfe speichern, laden und löschen
- JSON-Export und -Import für aktuelle Daten und alle Entwürfe
- Permalink mit kopierbarer Fallback-Ansicht
- Export als PNG, JPEG oder SVG über das Hamburger-Menü des Diagramms
- Lokale Speicherung im Browser sowie helles und dunkles Design
- Responsive Darstellung für Desktop und Smartphone
- English is the default language, with German optional; user-entered names remain unchanged

## Screenshots

The screenshots below use fictional demo data only.

![Dashboard with a Sankey diagram, totals, and expense breakdown](docs/screenshots/dashboard.png)

![Named drafts and JSON backup manager](docs/screenshots/drafts.png)

## Privacy

Eingaben werden ausschließlich lokal im Browser gespeichert. Für die Veröffentlichung sind keine personenbezogenen Finanzdaten vorgesehen. Locale Exporte, Screenshots, `.env`-Dateien und Logs sind in `.gitignore` ausgeschlossen.

## Production Build

```bash
npm run build
npm run preview
```

patte is a local Sankey calculator and does not provide financial advice.
