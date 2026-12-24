# Cybersecurity Engineering of AI Systems in Industrial Applications

[English](README.md) · [Français](README.fr.md) · **Nederlands** · [Tiếng Việt](README.vi.md)

Kim Phuc Tran · Univ. Lille, ENSAIT, GEMTEX  
**Verschijnt bij Elsevier.**

De belasting van een koelhuis verandert. Een nieuw model past beter bij de recente metingen, maar merkt een abnormale opwarming niet meer op. Moet de beheerder de update goedkeuren?

In **CyberLab** ontleden studenten de score, wijzigen ze het leerdoel en bepalen ze welke gegevens een ingebruikname rechtvaardigen. De 36 interactieve casussen en vijf Python-practica behandelen alle 14 hoofdstukken van het boek.

[CyberLab.html downloaden](https://github.com/kimphuctran/cybersecurity-engineering-for-ai-systems/raw/refs/heads/master/CyberLab.html) · [43 schermafbeeldingen bekijken](docs/gallery.md) · [Casus per hoofdstuk zoeken](docs/cases.md) · [Docentenhandleiding](docs/teaching.md)

## Uitlegbaarheid vanaf het ontwerp en mensgerichte leermechanismen

Sla [CyberLab.html](CyberLab.html) op en open het bestand in een browser. Alle 36 casussen werken offline. Begin met **XAI × HCLM** en kies **Vastzetten** om de eerste uitkomst te bewaren voor de vergelijking.

[![Het voorgestelde model past beter bij de nieuwe gegevens, maar verliest een belangrijk storingssignaal](docs/cyberlab-bridge.webp)](docs/gallery.md)

Het huidige model geeft de meting een score van 0,800. De temperatuurafwijking draagt 0,560 bij en het verschil tussen de sensoren 0,240. Met de voorgestelde wijziging van het temperatuurgewicht daalt het trainingsverlies van 0,072 naar 0,018. Een afzonderlijke opwarmingstest laat zien wat die winst kost.

| Proef | Risicogewicht λ | Beschermde test, minimum 0,750 | Actieve score | Beslissing |
|---|---:|---:|---:|---|
| Eerste voorstel | 0,4 | 0,662 | 0,800 | Huidig model behouden |
| [Risicogewicht verhogen](docs/cyberlab-bridge-review.webp) | 1,8 | 0,767 | 0,800 | Op beoordeling wachten |
| [Wijziging goedkeuren](docs/cyberlab-bridge-approved.webp) | 1,8 | 0,767 | 0,733 | Nieuw gewicht gebruiken |

Bij de beschermde test is de temperatuurafwijking 5 °C en het verschil tussen de sensoren 1 °C. Bij de huidige meting zijn die waarden 4 °C en 1,6 °C. De actieve score kan daardoor onder de alarmdrempel dalen terwijl het bijgewerkte model de teststoring nog steeds herkent.

| XAI vanaf het ontwerp · §4.5 | HCLM · §8.7 |
|---|---|
| [![Bijdragen aan de score](docs/cyberlab-xai.webp)](docs/cyberlab-xai.webp) | [![Bijdragen aan één leerstap](docs/cyberlab-hclm.webp)](docs/cyberlab-hclm.webp) |
| De monitor telt vier zichtbare termen op. Zet de temperatuuroverschrijding op nul en bekijk welke bijdragen overblijven. | Bekijk de termen voor taak, informatie, structuur en risico in één leerstap. Wijzig de stapgrootte en test of de monitor nog op de storing reageert. |

## De casussen verkennen

| Thema | Aantal | Vraag voor de les |
|---|---:|---|
| [XAI en HCLM](docs/gallery.md#xai-by-design-and-hclm) | 7 | Kan een uitleg onjuist worden terwijl de score gelijk blijft? |
| [Industriële systemen](docs/gallery.md#industrial-systems) | 6 | Kan een voertuig of magazijnrobot binnen de beschikbare tijd of afstand stoppen? |
| [Borging van AI-systemen](docs/gallery.md#ai-assurance) | 6 | Mag iemand met leesrechten de inhoud van een document ook naar iemand anders sturen? |
| [Herstel na incidenten](docs/gallery.md#incident-recovery) | 8 | Welke diensten kunnen herstarten zolang toezicht op afstand ontbreekt? |
| [Technische ontwerpvragen](docs/gallery.md#engineering-design-problems) | 9 | Hoe toon je na verlies van een ontvangstbevestiging aan dat de ontvanger maar één keer heeft gehandeld? |

| Magazijnrobot · §11.10 | Verbonden wagenpark · §§13.5–13.6 |
|---|---|
| [![Remweg en geldigheid van de toestemming](docs/cyberlab-robot.webp)](docs/cyberlab-robot.webp) | [![Herstel op twaalf locaties](docs/cyberlab-fleet.webp)](docs/cyberlab-fleet.webp) |

Elke casus bevat een dynamische grafiek, het verloop van de beslissing, een oefening en de modelaannames. Verander één invoerwaarde tegelijk. Sla met **JSON exporteren** zowel de vastgezette als de actuele uitkomst op. De [casusindex](docs/cases.md) koppelt ook alle 15 uitgewerkte ontwerpopgaven uit bijlage D aan experimenten.

## De Python-practica starten

Gebruik Python 3.12 voor de vijf aanvullende lokale experimenten.

```bash
git clone https://github.com/kimphuctran/cybersecurity-engineering-for-ai-systems.git
cd cybersecurity-engineering-for-ai-systems
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python cyberlab.py
```

Open het [Python-dashboard](http://127.0.0.1:8000) of de [casusverkenner](http://127.0.0.1:8000/cases.html#bridge). Beide draaien op dezelfde lokale server. Het dashboard voert de berekeningen voor elk experiment uit in Python en kan de uitkomsten als JSON exporteren.

| Practicum | Leerdoel | Onderwerp in het boek |
|---|---|---|
| Sequentiële bewaking | Alarmen per episode kalibreren en vier regelkaarten vergelijken | Sequentieel statistisch bewijs |
| Industriële koelketen | Tijdslimieten, bemonstering en reactiestrategieën vergelijken | Industriële sensoren en veiligheid |
| Beheer van de uitvoering | Toestemming, exacte identiteit van het artefact, intrekking en idempotente uitvoering controleren | Bevoegdheden van hulpmiddelen en veilige ingebruikname |
| Anomaliedetectie met een getraind model | Trainen op normale gegevens en evalueren op een afzonderlijke synthetische testpopulatie | Aangeleerde aanwijzingen voor afwijkingen |
| Herstel van een wagenpark | Beschikbaarheid van diensten, blootstelling en toezichtcapaciteit vergelijken | Herstel na incidenten |

[![Uitkomsten van de sequentiële bewaking](docs/cyberlab-monitoring.webp)](docs/gallery.md#python-labs)

De [docentenhandleiding](docs/teaching.md) bevat een demonstratie van 20 minuten, een practicum van drie uur en beoordelingscriteria.

## De numerieke studies uit het boek reproduceren

```bash
python code/reproduce.py --out results/numerics
python code/case_studies.py
python -m unittest discover -s code -p 'test_*.py'
python -m unittest discover -s tests
```

De map `code/` bevat de numerieke berekeningen en de lokale autorisatiemodules uit het bronpakket van het boek. CyberLab roept deze code rechtstreeks aan voor vier practica en voegt een oefening toe met een Isolation Forest dat alleen op normale gegevens wordt getraind. De meegeleverde code genereert de bestanden in `results/`. De standaardgegevens voor het onderwijs zijn synthetisch en reproduceerbaar. De volledige verslagen over de berekeningen en het herstel beschrijven de instellingen en controles.

### De offline casusverkenner opnieuw bouwen en controleren

Maak na wijzigingen in `web/` het zelfstandige HTML-bestand opnieuw aan en voer de controles uit. De JavaScript-tests gebruiken Node.js en de ingebouwde modules.

```bash
python build_offline.py
node tests/cases.test.js
python -m unittest discover -s tests
```

### ICS-NAD offline analyseren

De optionele onderzoeksscripts in `code/ics_nad_experiment.py` en `code/icsnad_improved/` werken met lokaal opgeslagen, gelabelde CSV-bestanden. In `public_data/ics_nad/provenance.json` vind je de bestandskenmerken en downloadverwijzingen voor de [ICS-NAD-dataset](https://doi.org/10.57760/sciencedb.25938). Plaats beide genoemde CSV-bestanden in die map en voer achtereenvolgens `python code/audit_ics_nad.py` en `python code/ics_nad_experiment.py` uit. Controleer bij aanvullende diagnoses hoe elk afzonderlijk script de gegevens opsplitst voordat je de resultaten vergelijkt. De CSV-bestanden worden hier niet verspreid. De onderwijsapplicatie onderschept geen netwerkverkeer en scant geen actieve netwerken.

## Reikwijdte

CyberLab gebruikt synthetische lesgegevens. Bestaande incidenten vormden de aanleiding voor de herstelvragen. De gesimuleerde tijden, kosten en uitkomsten dienen als voorbeeld. Om een operationeel systeem te beoordelen of de oorzaak van een alarm te achterhalen is onafhankelijk bewijs nodig. Het boekmanuscript wordt apart bewaard.

[Kim Phuc Tran · Academische website](https://sites.google.com/view/kim-phuc-tran)
