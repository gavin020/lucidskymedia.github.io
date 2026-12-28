# Advance Desk — lokale MVP

Een zelfstandige eerste prototype voor artist advancing. Er zijn geen accounts, API-sleutels, Gmail-koppelingen of externe servers nodig.

## Starten

Open `index.html` in een browser. De projecten worden lokaal in de browser opgeslagen met `localStorage`.

## Wat werkt al

- projecten aanmaken, dupliceren en verwijderen;
- gegevens voor artiest, evenement, datum, venue, speeltijd, reis, hotel en transport;
- e-mails, riders en notities plakken;
- tekstbestanden uploaden;
- bronnen bewaren bij een project;
- ontbrekende kerngegevens signaleren;
- vier afdelingsbriefings genereren;
- printen of opslaan als PDF via de browser;
- anoniem lokaal testlog van gebruiksacties;
- testlog exporteren als JSON om met feedback mee te sturen;
- responsive weergave voor mobiel.

## Bewuste beperking

Dit is een workflowprototype. De AI-extractie, Gmail-koppeling, PDF-uitlezing, gebruikersaccounts, database en automatische verzending komen pas na validatie van de gegevensstructuur.

## Testfeedback

De app registreert alleen technische acties in de lokale browser, zoals `project_created`, `source_added` en `briefings_generated`. Er wordt geen e-mailtekst, naam of bestandsinhoud naar internet gestuurd. Via **Testlog exporteren** kan de tester het JSON-logboek handmatig delen.
