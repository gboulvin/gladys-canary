# Canary

Canary-Kameras: Bewegung, Überwachungsmodi, Luft- und Temperatursensoren. Die Integration nutzt die Canary-Cloud (kein lokaler Zugriff): Sie benötigt eine Internetverbindung und dein Canary-Konto.

## Installation

1. Öffne in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suche nach **Canary** und klicke auf **Installieren**.
3. Warte, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

Öffne den Tab **Konfiguration** und trage E-Mail und Passwort deines Canary-Kontos ein (sie werden nur an Canary gesendet). Die Schaltfläche **Canary-Konto testen** prüft sie. Das Aktualisierungsintervall (standardmäßig 60 s, mindestens 30 s) bestimmt, wie oft Canary gelesen wird, und damit den Takt der Bewegungserkennung.

## Verwendung

Öffne den Tab **Erkennung**: Jeder Canary-Standort erscheint als Gerät mit seinem **Überwachungsmodus** (Text), jedes Canary-Gerät (View, Flex, All-in-One) als Kamera mit ihrem **Bild** (die letzte Bewegungsvorschau), einem **Bewegungssensor** und je nach Modell Sensoren für **Temperatur**, **Luftfeuchtigkeit**, **Luftqualität** und **Batterie**. Kein Live-Videostream: Gladys erhält Standbilder.

## Szenen und Dashboards

- Auslöser: **Bewegung erkannt** (Filter nach Kamera), **Überwachungsmodus geändert** (Filter nach Standort und Modus), **Gerät offline**.
- Aktionen: **Überwachungsmodus ändern** (Zuhause, Abwesend oder Nacht, auf dem Standortgerät) und **Canary aktualisieren**.
- Widget **Canary**: Modus und Verbindung jedes Standorts, eine Live-Temperaturkachel und Schaltflächen Zuhause / Abwesend / Nacht.

## Hilfe

Eine Frage oder ein Problem? Frage im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffne ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-canary/issues).
