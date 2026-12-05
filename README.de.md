# Gladys Sunsethue

[English](README.md) · [Français](README.fr.md) · **Deutsch** · [Español](README.es.md)

[![Lizenz: Apache-2.0](https://img.shields.io/badge/Lizenz-Apache--2.0-blue.svg)](LICENSE)
[![Neueste Version](https://img.shields.io/github/v/release/William-De71/gladys-sunsethue?sort=semver)](https://github.com/William-De71/gladys-sunsethue/releases)
[![CI](https://img.shields.io/github/actions/workflow/status/William-De71/gladys-sunsethue/release.yml?branch=main&label=CI)](https://github.com/William-De71/gladys-sunsethue/actions/workflows/release.yml)
[![Gladys](https://img.shields.io/badge/Gladys-%E2%89%A5%205.3.0-2f6fb5)](https://gladysassistant.com)

![Sunsethue für Gladys Assistant](cover.jpg)

Eine externe Integration für [Gladys Assistant](https://gladysassistant.com), die die Vorhersagen von [Sunsethue](https://sunsethue.com) in Gladys bringt: wie schön die nächsten Sonnenauf- und -untergänge Ihrer Orte werden, mit ihrer goldenen und blauen Stunde. Ein kostenloser persönlicher API-Schlüssel genügt.

Benutzerdokumentation: [English](docs/en.md) · [Français](docs/fr.md) · [Deutsch](docs/de.md) · [Español](docs/es.md).

## Funktionen

- Ein **Gerät pro Ort** (ein Gladys-Haus oder Koordinaten, bis zu drei): Qualität des nächsten Sonnenuntergangs und -aufgangs (%), die Vorhersage als Sätze.
- **2 Szenen-Auslöser**: Vorhersage geändert (besser, schlechter, nächstes Ereignis; Filter auf Auf- oder Untergang und Qualität), Beginn der goldenen oder blauen Stunde.
- **1 Szenen-Aktion**: die Vorhersage eines Sonnenauf- oder -untergangs, heute bis übermorgen, ohne Credits.
- **2 Dashboard-Widgets**: der nächste Sonnenuntergang (Qualitätsanzeige, goldene und blaue Stunde, Wolken, Richtung), der Drei-Tage-Ausblick.
- Abfragen nach den Läufen des Wettermodells, etwa 120 Credits am Tag pro Ort (1.000 im kostenlosen Tarif); Englisch, Französisch, Deutsch und Spanisch überall.

Nicht mit Sunsethue verbunden. Die Bedingungen erlauben private, nicht kommerzielle Nutzung und verlangen, Sunsethue überall zu nennen, wo seine Daten gezeigt werden: Die Widgets tun das.

![Die Widgets Sonnenuntergang und Drei-Tage-Ausblick (generierte Illustration, kein Screenshot)](docs/assets/widgets.de.png)

## Funktionsweise

![Architektur (Illustration)](docs/assets/architecture.svg)

```mermaid
flowchart LR
  G[Gladys<br/>Geräte, Szenen, Widgets] <-- "REST + WebSocket<br/>/api/integration/v1/*" --> I[gladys-sunsethue<br/>Docker-Container]
  I -- "HTTPS, x-api-key" --> S[Sunsethue-API<br/>Vorhersagen für Auf- und Untergang]
```

```mermaid
sequenceDiagram
  participant U as Benutzer
  participant G as Gladys
  participant I as Integration
  participant S as Sunsethue
  U->>G: API-Schlüssel einfügen, Haus wählen, speichern
  G->>I: Konfiguration
  I->>S: /forecast (6 Ereignisse, 3 Tage)
  I->>G: entdecktes Gerät „Sunsethue Zuhause“
  U->>G: Gerät hinzufügen (Reiter Entdecken)
  G->>I: Gerät erstellt
  I->>G: Zustände (Qualität von Unter- und Aufgang, Vorhersage)
  Note over I: jede Minute: magische Stunden, aus dem Speicher
  I->>G: Szenen-Ereignis „Magische Stunde beginnt“
  Note over I,S: nach jedem Lauf des Modells (etwa 4 am Tag)
  I->>S: /forecast
  I->>G: Szenen-Ereignis „Vorhersage geändert“
```

Sunsethue berechnet die Qualität jedes Sonnenauf- und -untergangs aus dem ICON-Modell des DWD (Raster 0,25°, 72 Stunden voraus, vier Läufe am Tag). Die Integration fragt `/forecast` für jeden Ort ab (30 Credits), behält die Antwort bis zu ihrem `next_expected_update` plus 15 Minuten (1 bis 12 Stunden) und liest die Credits des Tages über das kostenlose `/usage`. Widgets, Szenen-Aktionen und magische Stunden kosten nie eine Anfrage. Ein abgelehnter Schlüssel wartet auf eine neue Konfiguration, das Tageskontingent auf Mitternacht UTC.

### Transport

Nur Cloud: Die Integration kontaktiert `api.sunsethue.com` und sonst nichts, mit Ihrem Schlüssel im Header `x-api-key`. Die auf etwa 1 km gerundeten Koordinaten Ihrer Orte werden dorthin gesendet. Der Katalog zeigt das Abzeichen „Cloud“.

## Geräte und Funktionen

| Funktion                               | Kategorie / Typ               | Werte                                                                      |
| -------------------------------------- | ----------------------------- | -------------------------------------------------------------------------- |
| Qualität des nächsten Sonnenuntergangs | `level-sensor` / `decimal`, % | 0 bis 100, der heutige bis zum Ende seiner blauen Stunde, dann der nächste |
| Qualität des nächsten Sonnenaufgangs   | `level-sensor` / `decimal`, % | dasselbe, für den Sonnenaufgang                                            |
| Vorhersage                             | `text` / `text`               | beide, als Sätze                                                           |

## Szenen-Auslöser, Aktionen und Widgets

| Art      | Schlüssel            | Verwendung                                                                                            |
| -------- | -------------------- | ----------------------------------------------------------------------------------------------------- |
| Auslöser | `forecast_changed`   | Die Klasse des nächsten Auf- oder Untergangs hat sich geändert, oder der nächste hat seine Vorhersage |
| Auslöser | `magic_hour_started` | Eine goldene oder blaue Stunde beginnt (Filter: Art, Auf- oder Untergang, Qualität)                   |
| Aktion   | `get_forecast`       | Auf- oder Untergang, heute bis übermorgen: Uhrzeit, Qualität, magische Stunden, Zusammenfassung       |
| Widget   | `next_event`         | Der nächste Untergang (oder Aufgang): Anzeige, Uhrzeit, goldene und blaue Stunde, Wolken              |
| Widget   | `outlook`            | Die kommenden Auf- und Untergänge mit ihrer Qualität                                                  |

Beispiele:

- Goldene Stunde eines sehr guten oder hervorragenden Sonnenuntergangs → `{{triggerEvent.data.summary}}` senden: Kamera raus.
- Der heutige Sonnenuntergang wird sehr gut → eine Benachrichtigung.
- Blaue Stunde am Abend → das Wohnzimmer sanft beleuchten.

## Voraussetzungen

- Gladys Assistant **5.3.0** oder neuer (Hausauswahl, Katalog-Schlüsselwörter, Widgets und Szenen externer Integrationen). Ältere Instanzen können sie nicht installieren.
- Ein kostenloses Sunsethue-Konto und sein API-Schlüssel ([sunsethue.com/dev-api](https://sunsethue.com/dev-api)).
- Ein in Gladys verortetes Haus oder Koordinaten; Internetzugang für Gladys.

## Installation

- **Aus dem Store**: Integrationen → „Sunsethue“ suchen → Installieren.
- **Über die Repository-URL**: Integrationen → Integration installieren → `https://github.com/William-De71/gladys-sunsethue`.
- **Entwicklermodus**: siehe die Gladys-Dokumentation zu externen Integrationen und [Entwicklung](#entwicklung).

## Konfiguration

| Feld                  | Beschreibung                                                            |
| --------------------- | ----------------------------------------------------------------------- |
| API-Schlüssel         | Der Schlüssel aus dem API-Portal von Sunsethue (Pflicht, geheim)        |
| Haus (×3)             | Ein Gladys-Haus: seine Position wird verwendet                          |
| Oder Koordinaten (×3) | „Breite, Länge“, Vorrang vor dem Haus                                   |
| Sprache der Texte     | Namen der Funktionen, Szenentexte und Status; standardmäßig automatisch |

Die Aktion **Orte prüfen** liest Sunsethue sofort (etwa 30 Credits pro Ort) und zeigt jede Vorhersage und die Credits des Tages.

## Verwendung

1. Schlüssel einfügen, Orte konfigurieren und speichern.
2. Im Reiter **Entdecken** die Geräte „Sunsethue …“ hinzufügen.
3. Die Widgets einem Dashboard hinzufügen und Szenen mit den Auslösern und der Aktion erstellen. Details stehen in der [Dokumentation](docs/de.md).

## Entwicklung

```bash
npm install
npm test                       # node --test, nie Netzwerkzugriff (dokumentiertes Antwortformat)
npm run lint && npm run format:check
npx github:GladysAssistant/integration-store . --skip-image-check
scripts/build-cover.sh         # cover.jpg aus docs/assets/cover.svg
docs/illustrations/render.sh   # docs/assets/widgets.<lang>.png
node .github/scripts/release.mjs next
```

Lokal liest das SDK `GLADYS_HOST_API_URL`, `GLADYS_INTEGRATION_TOKEN` und `GLADYS_INTEGRATION_SELECTOR`, und `TZ` legt die Zeitzone der Tage fest; `DEBUG=gladys-integration-sdk` zeigt die Protokolle des SDK. Die Regeln des Projekts stehen in [CLAUDE.md](CLAUDE.md).

## Release-Prozess

![Release-Pipeline (Illustration)](docs/assets/release-pipeline.svg)

Jeder Merge auf `main` startet die CI und berechnet dann die Version aus den [Conventional Commits](https://www.conventionalcommits.org/) seit dem letzten Tag: `feat` → Minor, `fix` / `perf` → Patch, `!` oder `BREAKING CHANGE` → Major (vor 1.0.0 ein Minor); `docs`, `chore`, `ci`, `test`, `style`, `refactor`, `build` allein veröffentlichen nichts. Der Changelog-Abschnitt wird erzeugt, das Tag gepusht, das Multi-Arch-Image gebaut, dann erhält `main` den Release-Commit, das GitHub-Release wird erstellt und ein letzter Job prüft das öffentliche Image, den Store-Validator und das Topic.

- Der Titel des Pull Requests wird zum Squash-Commit und dann zur Changelog-Zeile: Schreiben Sie ihn auf Englisch, für den Benutzer. `CHANGELOG.md` nie von Hand bearbeiten.
- 1.0.0 ist eine Entscheidung: Actions → Release → Run workflow mit `release-as: 1.0.0`. `dry-run` zeigt Version und Notizen, ohne etwas zu veröffentlichen.
- **Geschützter Branch**: Rulesets verlangen einen Pull Request auf `main` und sperren die `v*`-Tags; nur der Maintainer und Deploy Keys kommen durch. Das Release pusht mit dem Deploy Key der Umgebung `release` (Secret `RELEASE_DEPLOY_KEY`, nur `main`): ein Lauf von einem anderen Branch erhält ihn nie. `build.yml` und `github-release.yml` starten nicht bei einem Tag: Das Release ruft sie auf, oder starten Sie sie von Hand (Actions → Run workflow, mit `version` für das Image), um ein Release abzuschließen.

## Fehlerbehebung

Siehe die [Dokumentation](docs/de.md#fehlerbehebung): kein oder abgelehnter Schlüssel, Credits des Tages aufgebraucht, Haus ohne Position, keine Vorhersage jenseits von 70° N.

## Mitwirken

Issues und Pull Requests willkommen. Führen Sie `npm run format:check && npm run lint && npm test` aus, bevor Sie einen Pull Request öffnen, und ändern Sie nie einen gespeicherten Schlüssel (externe IDs, Schlüssel der Auslöser und Aktionen: siehe [CLAUDE.md](CLAUDE.md)).

## Sicherheit

Siehe [SECURITY.md](SECURITY.md): Melden Sie Schwachstellen vertraulich. Der API-Schlüssel ist ein Geheimnis der Konfiguration, wird nur in einem Header an `api.sunsethue.com` gesendet und nie protokolliert; die Integration läuft nur lesend, ohne Root-Rechte, in ihrem Container.

## Kommende Screenshots

Echte Screenshots des Geräts in Gladys (Reiter Entdecken, Geräteseite) ersetzen die generierten Illustrationen, sobald die Integration auf einer echten Instanz mit einem echten Schlüssel läuft.

## Lizenz

[Apache-2.0](LICENSE). Vorhersagen: Sunsethue (Tropoflow), mit dem eigenen Schlüssel jedes Benutzers, für private Nutzung: siehe [NOTICE](NOTICE). Nicht mit Sunsethue verbunden.
