<p align="center">
  <img src="docs/icon.png" alt="" width="128">
</p>

# Gasprice Card

[Deutsch](#deutsch) · [English](#english)

## Deutsch

Spritpreise im Tankstellenstil für Home Assistant, nach Orten gruppiert und komplett über die Oberfläche einstellbar.

![Vorschau der Karte mit erfundenen Beispieldaten](docs/vorschau.png)

*Vorschau mit erfundenen Beispieldaten.*

Karte und Editor erscheinen auf Deutsch, wenn Home Assistant auf Deutsch eingestellt ist, sonst auf Englisch.

### Funktionen

- Beliebig viele Orte, je Ort beliebig viele Tankstellen
- Preisanzeige in Sieben-Segment-Ziffern wie an der Preistafel
- Marke, Adresse, Kraftstoffart und Öffnungsstatus kommen automatisch aus den Sensoren
- Sortierung nach Preis (geschlossene Tankstellen unten), günstigste in Grün (Vergleich auf volle Cent)
- Optionaler Durchschnittspreis je Tankstelle über einen frei wählbaren Zeitraum (Stunden oder Tage), ohne zusätzliche Helfer
- Antippen öffnet die Detailansicht des Sensors
- Keine weiteren Karten nötig, keine Abrufe bei externen Diensten

### Voraussetzung

Die Integration [Tankerkönig](https://www.home-assistant.io/integrations/tankerkoenig/) mit den gewünschten Tankstellen.

### Installation

#### Marketplace

[![Repository im Home-Assistant-Marketplace öffnen](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=teddybaerd&repository=ha-gasprice-card&category=plugin)

Oder von Hand:

1. **Einstellungen → Marketplace → Über Link hinzufügen** und `https://github.com/teddybaerd/ha-gasprice-card` eintragen (falls nach dem Typ gefragt wird: **Dashboard**).
2. „Gasprice Card“ öffnen und installieren.
3. Browser neu laden (in der App: Frontend-Cache zurücksetzen).

Für Repositorys außerhalb des Katalogs fragt der Marketplace einmalig nach einer GitHub-Verbindung. Unter Home Assistant 2026.10 oder älter führt der Button zu HACS.

#### Manuell

1. `ha-gasprice-card.js` nach `<config>/www/` kopieren.
2. Unter den Dashboard-Ressourcen `/local/ha-gasprice-card.js` als **JavaScript-Modul** hinzufügen.

### Einrichtung

Dashboard bearbeiten → Karte hinzufügen → **Gasprice Card**. Im Editor Orte anlegen und je Ort die Preissensoren auswählen.

### YAML (optional)

```yaml
type: custom:ha-gasprice-card
title: Benzinpreise          # optional
subtitle: Super E10          # optional, sonst aus der Kraftstoffart
average_period: 72           # Standard-Zeitraum für Durchschnitte
average_unit: hours          # hours oder days
locations:
  - name: Musterstadt
    stations:
      - entity: sensor.nordsprit_hafenweg_3_super_e10
        average: true        # Durchschnitt mit Standard-Zeitraum
      - entity: sensor.sonnentank_lindenallee_41_super_e10
  - name: Beispielhausen
    stations:
      - entity: sensor.bergol_ringstrasse_112_super_e10
        average: true
        average_period: 7    # eigener Zeitraum
        average_unit: days
```

### Hinweise zum Durchschnitt

Berechnet wird aus der [Langzeitstatistik](https://www.home-assistant.io/docs/configuration/long-term-statistics/) (Stundenwerte). Die Dauer des normalen Verlaufs (`purge_keep_days`) spielt deshalb keine Rolle. Es zählen nur Daten, seit es den Sensor gibt; liegen noch deutlich weniger vor als gewählt, steht das in der Karte. Neue Werte erscheinen mit bis zu etwa einer Stunde Verzögerung.

## English

Fuel prices in gas station style for Home Assistant, grouped by location and fully configurable in the UI.

![Card preview with made-up sample data](docs/preview-en.png)

*Preview with made-up sample data.*

Card and editor are shown in German if Home Assistant is set to German, otherwise in English.

### Features

- Any number of locations, any number of stations per location
- Seven-segment price display like on a station's price sign
- Brand, address, fuel type and opening status come from the sensors
- Sorted by price (closed stations last), cheapest in green (compared on whole cents)
- Optional average price per station over a period you choose (hours or days), no helpers needed
- Tap a station to open the sensor's details
- No other cards required, no requests to external services

### Requirement

The [Tankerkoenig](https://www.home-assistant.io/integrations/tankerkoenig/) integration with your stations. It covers stations in Germany.

### Installation

#### Marketplace

[![Open this repository in the Home Assistant Marketplace](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=teddybaerd&repository=ha-gasprice-card&category=plugin)

Or by hand:

1. **Settings → Marketplace → Add from link** and enter `https://github.com/teddybaerd/ha-gasprice-card` (if asked for a type: **Dashboard**).
2. Open "Gasprice Card" and install it.
3. Reload your browser (in the app: reset the frontend cache).

For repositories outside the catalog, the Marketplace asks you once to connect GitHub. On Home Assistant 2026.10 or older the button opens HACS.

#### Manual

1. Copy `ha-gasprice-card.js` to `<config>/www/`.
2. Add `/local/ha-gasprice-card.js` as a **JavaScript module** under dashboard resources.

### Setup

Edit your dashboard → add card → **Gasprice Card**. Create locations in the editor and pick the price sensors for each.

### YAML (optional)

```yaml
type: custom:ha-gasprice-card
title: Fuel prices           # optional
subtitle: Super E10          # optional, otherwise taken from the fuel type
average_period: 72           # default period for averages
average_unit: hours          # hours or days
locations:
  - name: Sampletown
    stations:
      - entity: sensor.nordsprit_hafenweg_3_super_e10
        average: true        # average over the default period
      - entity: sensor.sonnentank_lindenallee_41_super_e10
  - name: Exampleville
    stations:
      - entity: sensor.bergol_ringstrasse_112_super_e10
        average: true
        average_period: 7    # own period
        average_unit: days
```

### About the average

It is calculated from [long-term statistics](https://www.home-assistant.io/docs/configuration/long-term-statistics/) (hourly values), so the length of your normal history (`purge_keep_days`) does not matter. Only data since the sensor exists counts; if there is clearly less than the chosen period, the card says so. New values show up with a delay of up to about an hour.

## Lizenz / License

MIT
