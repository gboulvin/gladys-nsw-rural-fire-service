# NSW Rural Fire Service

Einsätze des NSW Rural Fire Service rund um Ihr Zuhause

## Installation

1. Öffnen Sie in Gladys **Integrationen** und den Store für externe Integrationen.
2. Suchen Sie **NSW Rural Fire Service** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container startet: die Integration erscheint in der Liste.

## Konfiguration

Die Integration liest den öffentlichen Feed der Großeinsätze des NSW RFS (Cloud, kein Konto, kein API-Schlüssel). Sie ist für Wohnorte in **Australien** gedacht.

- **Breitengrad / Längengrad**: Ihr Zuhause.
- **Radius (km)**: nur Einsätze innerhalb dieser Entfernung werden berücksichtigt (Standard 50).
- **Mindest-Warnstufe**: ignoriert Einsätze unterhalb von _Hinweis_, _Watch and Act_ oder _Notfallwarnung_.
- **Aktualisierungsintervall**: wie oft der Feed gelesen wird (Standard 300 s, mindestens eine Minute).

Mit **NSW-RFS-Feed testen** prüfen Sie die Verbindung, danach fügen Sie das Gerät im Tab Erkennung hinzu.

## Verwendung

Das Gerät **NSW RFS incidents** hat drei Sensoren: Anzahl der Einsätze in der Nähe, höchste Warnstufe (0 keine, 1 Hinweis, 2 Watch and Act, 3 Notfall) und Entfernung des nächsten Einsatzes (km, der letzte Wert bleibt, solange nichts in der Nähe ist).

Das erste Lesen nach einem Start oder einer Konfigurationsänderung merkt sich nur die bekannten Einsätze: es löst nichts aus.

## Szenen und Dashboards

**Auslöser**

- _Neuer Einsatz in der Nähe_: ein Einsatz ist im Radius aufgetaucht. Filter nach Warnstufe; Variablen: Name, Warnstufe, Entfernung, Ort, Art, Status, Größe.
- _Warnstufe erhöht_: die Warnstufe eines nahen Einsatzes ist gestiegen; gleiche Variablen plus vorherige Stufe.

**Aktion**

- _Einsätze aktualisieren_: liest den Feed jetzt und liefert Anzahl, höchste Warnstufe und kürzeste Entfernung (-1, falls keiner).

**Widget** _Brandeinsätze_: Anzahl, nächste Entfernung, höchste Warnstufe, Liste der nächsten Einsätze und eine Schaltfläche zum Aktualisieren.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-nsw-rural-fire-service/issues).

Diese Integration steht in keiner Verbindung zum NSW Rural Fire Service. Folgen Sie zu Ihrer Sicherheit stets den offiziellen Kanälen (Fires Near Me, 000).
