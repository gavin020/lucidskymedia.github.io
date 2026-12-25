# Commerciële portfolio-update

[Open de privépreview](http://127.0.0.1:8876/portfolio/) op de Mac met deze werkmap. Als de server niet meer draait, open dan `Start portfolio-preview.command` in de map `output` of voer vanuit deze Git-werkmap `python3 -m http.server 8876 --bind 127.0.0.1` uit.

## Wat is aangepast

| Onderdeel | Productieversie vóór de update | Privépreview |
| --- | --- | --- |
| Eerste scherm | Showreel domineerde het eerste scherm | Naam, volledige functietitel, bestaande slogan, werk en contact, freelancebeschikbaarheid en een klikbaar beeld uit de showreel |
| Werk | Groot gefilterd archief met projectvensters | 12 uitgelichte projecten, het bestaande gefilterde archief en deelbare projectadressen |
| Diensten en doelgroepen | Diensten kwamen vooral uit projectvoorbeelden naar voren | Vier diensten, een AI-pagina met acht productiestappen en acht deelbare doelgroepselecties |
| Vertrouwen | Merkwerk en prijzen verschenen verspreid | Vroege merkselectie met doorklik naar cases, plus projectprijzen met bronverwijzingen |
| Contact en CV | Contact en CV's in het portfolio | Contact vanaf de homepage, diensten en cases. Dezelfde CV-bestanden en downloads |
| Vindbaarheid | Veel projectadressen gebruikten een fragment na een hekje | 89 statische casepagina's en 16 overzichts-, diensten-, AI- en doelgroeppagina's, met titels, beschrijvingen, canonicals, socialafbeeldingen en sitemapvermelding |

De extra pagina's gebruiken bestaand werk. De volledige projectweergave toont de oorspronkelijke galerijen, video's, storyboards en procesbeelden. Atelier Warisan toont de gekozen schetsen uit de productiebasis, met het gekozen logo, de webshop en de afwerkingen. De bestaande portfolio-interface blijft beschikbaar in het Engels, Nederlands en Spaans. De 105 nieuwe pagina's zijn in het Engels.

## Credits en ontbrekende informatie

- **adidas Nitrocharge Your Game** heeft een D&AD Wood Pencil uit 2014 in Digital Marketing. Goud en zilver bij de Lovies staan in het teamportfolio. [D&AD](https://www.dandad.org/work/d-ad-awards-archive/nitrocharge-your-game) · [Radha & Gavin](https://www.radhaengavin.com/work)
- **WordSmint** staat in het teamportfolio met een bronzen Lovie (Best Voice Application) en een zilveren AMMA (Media Innovation). **Run Like a Refugee** staat er met een zilveren Lovie. De categorie van die zilveren Lovie is nog niet onafhankelijk bevestigd. [Radha & Gavin](https://www.radhaengavin.com/work)
- **McTrax** staat in het teamportfolio met een bronzen Cannes Lion en een ADCN Zilveren Lamp (Next Technology). De conceptcredits noemen Radha Pleijsant, Jan Jesse Bakker en Yacco Vijn. De site koppelt hier geen persoonlijke conceptcredit aan Gavin. **McDonald’s Present Calendar** staat in hetzelfde teamportfolio met een zilveren Effie uit 2016, ook vermeld in de vakpers. De specifieke rol van Gavin bij McTrax en de Cadeau Kalender vraagt om bevestiging. [Radha & Gavin](https://www.radhaengavin.com/work) · [EVMI over de Effies van 2016](https://evmi.nl/nieuws/moestuintjes-en-hertog-jan-winnen-gouden-effie)
- De korte cases gebruiken beschikbare projectdetails, toelichtingen op vaardigheden en beelden uit het project. Voor de uitgelichte cases **L’OR, ParkBee, TCS Amsterdam Marathon, DELA, Porsche, PUMA × Foot Locker, ICI PARIS XL, Heineken, McDonald’s en Run Like a Refugee** kan extra bronmateriaal de opdracht, verdeling van de rollen en uiteindelijke afleveringen concreter maken. Bij **Porsche** is AI-assistentie beschreven als verkenning. Bij **TREE11 Gorilla Padel** en de **Sego X-pitch** zijn de feitelijke toepassingen uit de casebeschrijvingen gebruikt. Nieuwe resultaten of individuele prijzen zijn nergens afgeleid uit teamvermeldingen.

## Metingen en controles

Een vergelijking in dezelfde in-app browser, op **1280 × 720 CSS-pixels**, tussen productie en de lokale preview.

| Meting | Productieversie | Privépreview |
| --- | --- | --- |
| Bovenkant van de hoofdkop | 883 px | 238 px |
| Ingesloten videospelers op de homepage bij eerste weergave | 1 | 0 |
| Afbeeldingselementen na de eerste render | 20 | 17 |
| Showreelbeeld op smalle schermen | Bestaande poster van 1.000 px en 20.295 bytes als vergelijkingsbestand | 560 px en 18.918 bytes |

De homepage laadt de showreelspeler nadat de bezoeker de showreel opent. Het eerste beeld is geprioriteerd. Onderliggende galerijen gebruiken de bestaande uitgestelde beeldlading. Waar beeldmaten bekend zijn, neemt de nieuwe weergave ze op om ruimte vooraf te reserveren. Originele projectmedia zijn in de productie-back-up en de preview beschikbaar. GitHub Pages beheert de HTTP-cache. Video's blijven bij de bestaande providers. De preview verandert de videocompressie en cache-instellingen niet. De meting omvat schermindeling en middelen die de pagina aanspreekt. Netwerkvertragingen, Core Web Vitals en werkelijke mobiele bezoekersdata zijn nog niet gemeten.

- Homepage gecontroleerd op 1440 × 900, 1280 × 720, 1024 × 768, 768 × 1024, 390 × 844 en 360 × 740. De showreel en contactknop pasten in het eerste scherm zonder horizontale overloop. Het uitklapmenu is mobiel gecontroleerd.
- Zoekresultaat voor Porsche, filter Filming, wissen met All work en See more/See less getest. Op de gecontroleerde preview verschenen geen consolefouten. De bestaande snelle projectovergangen zijn behouden.
- 105 nieuwe pagina's gecontroleerd op sitemapvermelding, canonicals, beschrijvingen en plaatselijke links en media. De automatische linkcontrole dekte 2.614 lokale verwijzingen. Alle 15 bestaande PDF-bestanden leverden een geldige PDF-header.
- Alle 89 projectrecords en de bijbehorende lokale galerij-, poster-, thumbnail- en procesbestanden gecontroleerd. De 119 YouTube-verwijzingen bevatten 117 unieke video-ID’s. YouTube bevestigde metadata voor 116. Gillette — Red Background, versie 2, retourneerde HTTP 403 bij de insluitcontrole. Versie 1 is beschikbaar en de oorspronkelijke link voor versie 2 is behouden. Atelier Warisan, het dienstenoverzicht, de AI-workflow en de sportselectie zijn ook in de browser bekeken. Volledige afspeelcontrole per video, alle andere externe bestemmingen en een audit met echte toetsenbord- en schermlezercombinaties staan nog open.
- Engels, Nederlands en Spaans zijn gecontroleerd op toegang via de portfolio-interface. De contactlinks verwijzen naar het bestaande e-mailadres en LinkedIn. Er is geen testbericht verstuurd.

## Goedkeuring vóór eventuele publicatie

- **Vindbaarheid.** De oorspronkelijke fragmentroutes zijn een concrete beperking voor projectindexering. Een zoekopdracht met `site:` gaf tijdens de audit geen resultaat. Dat bepaalt niet welke pagina's Google feitelijk heeft geïndexeerd. Controleer na goedkeuring de homepage en enkele nieuwe routes in de geverifieerde Search Console-property, dien de uitgebreide sitemap in en controleer de gekozen canonical, indexdekking en zoekprestaties. [Google over URL-structuur](https://developers.google.com/search/docs/crawling-indexing/url-structure) · [Google over URL-inspectie](https://support.google.com/webmasters/answer/12482179)
- **Statistieken.** Plausible is een betaalde, verkeersafhankelijke optie. Het gebruikt volgens de leverancier geen cookies en verwerkt sitegegevens in de EU. Begin eventueel met geaggregeerde pageviews en vaste acties voor showreel, CV-download en contactklik. Een contactklik meet intentie. Bevestigde aanvragen zouden apart via een werkende formulierlevering geteld worden. Laat vrije tekst, e-mailadressen en persoonsgegevens buiten de meting. [Plausible](https://plausible.io/) · [Hosting](https://plausible.io/eu-hosted-web-analytics)
- **Formulier.** Formspree kan op de bestaande statische hosting werken. Het gratis abonnement omvat volgens de leverancier 50 inzendingen per maand en 30 dagen inzendgeschiedenis. Een provider verwerkt contactgegevens en briefingtekst, dus leg vooraf vast wie toegang krijgt, welke bewaartermijn geldt en onder welke verwerkersvoorwaarden het werkt. Test daadwerkelijke levering en foutafhandeling vóór publicatie. E-mail en LinkedIn zijn in de preview de werkende contactroutes. [Formspree-abonnementen](https://formspree.io/plans) · [Limieten](https://help.formspree.io/articles/account-management/account-limits) · [Beveiliging](https://formspree.io/security/)
- **Release.** De branch blijft lokaal totdat Gavin publicatie goedkeurt. De nieuwe tracking en formulierverwerking vereisen aparte goedkeuring. Bevestig vooraf ook de bijdrage bij campagnes waarvan het teamportfolio alleen een algemene credit heeft.

## Git, back-up en herstel

- Repository: `gavin020/lucidskymedia.github.io`. De oorspronkelijke productie was `main` op `c59dfdb3cfd6cbe8f5e04126dec0e344755fa1c2` tijdens het vastleggen van de back-up.
- De volledige, gecontroleerde Git-spiegel staat op `/Users/gk/Desktop/Website_GK_AI/output/portfolio-production-backup.git`. Zowel de back-upbranch `portfolio-before-commercial-optimisation` als de tag `portfolio-before-commercial-optimisation-v1` wijzen naar dezelfde productiecommit. `git fsck --full --no-dangling` slaagde.
- De onafhankelijke ontwikkelwerkmap staat op `/Users/gk/Desktop/Website_GK_AI/output/portfolio-commercial-preview`, branch `portfolio-v2-commercial-optimisation`. De reviewcommit in deze map is op te vragen met `git rev-parse HEAD`. Er is niets naar GitHub gepusht. De lokale bronmap `ProjectsVisuals` buiten deze check-out is ongemoeid gelaten. Drie bestaande paren bestandsnamen die enkel in hoofdletters verschillen zitten volledig in de Git-spiegel. De macOS-check-out kan per paar één exemplaar tonen.
- Het terugzetten van de huidige live site is tijdens deze review overbodig. Maak voor een onafhankelijke kopie van de oude site een nieuwe map met de onderstaande opdrachten. Start vervolgens de server en open `http://127.0.0.1:8877/portfolio/`.

```sh
cd /Users/gk/Desktop/Website_GK_AI/output
git clone --branch portfolio-before-commercial-optimisation-v1 \
  ./portfolio-production-backup.git ./portfolio-restore
python3 -m http.server 8877 --bind 127.0.0.1 --directory ./portfolio-restore
```

Als de ontwikkelversie later wordt gepubliceerd, herstel bij voorkeur met een omkeercommit. Begin op de actuele productietak. Voor één direct gepubliceerde releasecommit is dat `git revert RELEASE_COMMIT`. Voor een mergecommit is dat `git revert -m 1 MERGE_COMMIT`. Controleer vóór push de verschillen met de back-uptag en eventuele latere legitieme wijzigingen. Publiceer het herstel alleen na toestemming, via een normale push, en verifieer de GitHub Pages-build en het domein.
