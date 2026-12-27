# Saldo

[Budget öffnen](https://omererek9902-debug.github.io/monatsbudget/)

Saldo ist ein deutschsprachiger Monatsplaner in Schweizer Franken. Die Seite läuft ohne Serverdatenbank, externe Skripte oder Benutzerkonto. Die erste Ansicht zeigt frei erfundene Beispieldaten.

## Mit dem eigenen Budget starten

1. Wähle **Daten → Neues Budget** und gib das Startjahr und den Anfangsbestand ein. Eine vorhandene Saldo-Sicherung kannst du über **Daten → Budget importieren** als JSON öffnen. Beide Aktionen ersetzen das bisherige Budget nach Bestätigung.
2. Lege unter **Budget → Position** Einnahmen, Fixkosten, variable oder unregelmässige Kosten an. Ein Betrag kann für einen Monat, die verbleibenden Monate oder das ganze Jahr gelten. Bezeichnungen und Kategorien gelten für alle Monate.
3. Erfasse tatsächliche Zahlungen mit **+ Buchung**. Das Plus neben einer Budgetposition schlägt den noch offenen Betrag vor. Unter **Buchungen** lassen sich Zahlungen suchen, ändern und löschen.
4. Wechsle zwischen **Geplant** und **Gebucht**. Beide Ansichten rechnen vom selben Anfangsbestand aus. Jede verwendet ausschliesslich ihre eigenen Beträge. Der Restbetrag pro Position ist der Planbetrag abzüglich der Buchungen.
5. Der **Jahresblick** zeigt die Monatssalden und die fortlaufenden Kontostände. Ein Klick auf einen Monat öffnet die Übersicht. Über den Monatsnamen erreichst du weitere Jahre.

## Speicher und Sicherung

Die Eingaben liegen unverschlüsselt im lokalen Speicher des jeweiligen Browserprofils. Es gibt keine automatische Synchronisierung und keine Übermittlung der eingegebenen Beträge an GitHub. Andere Seiten unter derselben Web-Origin können denselben Browserspeicher verwenden. Nutze nur ein vertrauenswürdiges Gerät.

Wähle regelmässig **Daten → Sicherung speichern**. Bewahre die JSON-Datei privat auf, ausserhalb des veröffentlichten Projektordners. Browserwechsel, ein anderes Gerät oder das Löschen der Browserdaten können den Zugriff auf gespeicherte Eingaben beenden. Der CSV-Export enthält nur Buchungen des gewählten Jahres und ist kein vollständiges Backup.

## Entwicklung

Die statische Website braucht keinen Build. Öffne das Projekt über einen lokalen Webserver auf localhost. Die Rechenlogik lässt sich mit `node test.cjs` prüfen. Die Berechnungen erfolgen in Rappen.

Die verwendeten Symbole stammen aus Lucide, siehe [Lizenz](LICENSE-icons.txt).
