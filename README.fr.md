# Cybersecurity Engineering of AI Systems in Industrial Applications

[English](README.md) · **Français** · [Nederlands](README.nl.md) · [Tiếng Việt](README.vi.md)

Kim Phuc Tran · Univ. Lille, ENSAIT, GEMTEX  
**À paraître chez Elsevier.**

La charge d’un entrepôt frigorifique change. Un nouveau modèle reproduit mieux les mesures récentes, mais ne détecte plus un échauffement anormal. L’opérateur doit-il accepter la mise à jour ?

**CyberLab** permet aux étudiants de décomposer le score, de modifier l’objectif d’apprentissage et de déterminer quelles observations justifieraient la mise en service. Les 36 études de cas interactives et les cinq travaux pratiques en Python couvrent les 14 chapitres du livre.

[Télécharger CyberLab.html](https://github.com/kimphuctran/cybersecurity-engineering-for-ai-systems/raw/refs/heads/master/CyberLab.html) · [Voir les 43 captures d’écran](docs/gallery.md) · [Trouver un cas par chapitre](docs/cases.md) · [Guide pédagogique](docs/teaching.md)

## Explicabilité dès la conception et mécanismes d’apprentissage centrés sur l’humain

Enregistrez [CyberLab.html](CyberLab.html) et ouvrez-le dans un navigateur. Les 36 cas fonctionnent hors ligne. Commencez par **XAI × HCLM** et cliquez sur **Épingler** pour garder le premier résultat comme référence.

[![Le modèle s’ajuste mieux aux nouvelles données mais perd le signal d’un défaut à surveiller](docs/cyberlab-bridge.webp)](docs/gallery.md)

Le modèle en service attribue un score de 0,800 à l’observation actuelle. L’écart de température contribue à hauteur de 0,560 et le désaccord entre capteurs à hauteur de 0,240. La modification proposée du poids thermique réduit la perte d’entraînement de 0,072 à 0,018. Un test d’échauffement distinct révèle la contrepartie de ce gain.

| Essai | Poids du risque λ | Test protégé, minimum 0,750 | Score en service | Décision |
|---|---:|---:|---:|---|
| Proposition initiale | 0,4 | 0,662 | 0,800 | Conserver le modèle en service |
| [Augmenter le poids du risque](docs/cyberlab-bridge-review.webp) | 1,8 | 0,767 | 0,800 | Attendre la validation |
| [Approuver la modification](docs/cyberlab-bridge-approved.webp) | 1,8 | 0,767 | 0,733 | Appliquer le nouveau poids |

Le test protégé fixe l’écart de température à 5 °C et le désaccord entre capteurs à 1 °C. Pour l’observation actuelle, ces valeurs sont de 4 °C et 1,6 °C. Le score en service peut donc passer sous le seuil d’alarme alors que le modèle mis à jour détecte toujours le défaut du test.

| XAI dès la conception · §4.5 | HCLM · §8.7 |
|---|---|
| [![Contributions au score](docs/cyberlab-xai.webp)](docs/cyberlab-xai.webp) | [![Contributions à une étape d’apprentissage](docs/cyberlab-hclm.webp)](docs/cyberlab-hclm.webp) |
| Le système additionne quatre termes visibles. Supprimez l’excès de température et observez les contributions restantes. | Examinez les termes liés à la tâche, à l’information, à la structure et au risque. Modifiez le pas d’apprentissage et vérifiez si le système réagit toujours au défaut. |

## Explorer les cas

| Thème | Cas | Question à débattre |
|---|---:|---|
| [XAI et HCLM](docs/gallery.md#xai-by-design-and-hclm) | 7 | Une explication peut-elle devenir inexacte à score constant ? |
| [Systèmes industriels](docs/gallery.md#industrial-systems) | 6 | Un véhicule ou un robot d’entrepôt peut-il s’arrêter dans le temps ou sur la distance disponibles ? |
| [Garanties des systèmes d’IA](docs/gallery.md#ai-assurance) | 6 | L’autorisation de lire un document permet-elle d’en transmettre le contenu à un tiers ? |
| [Reprise après incident](docs/gallery.md#incident-recovery) | 8 | Quels services peuvent redémarrer en l’absence de supervision à distance ? |
| [Problèmes de conception](docs/gallery.md#engineering-design-problems) | 9 | Si l’accusé de réception se perd, comment établir que le destinataire n’a agi qu’une fois ? |

| Robot d’entrepôt · §11.10 | Flotte connectée · §§13.5–13.6 |
|---|---|
| [![Distance d’arrêt et validité de l’autorisation](docs/cyberlab-robot.webp)](docs/cyberlab-robot.webp) | [![Reprise sur douze sites](docs/cyberlab-fleet.webp)](docs/cyberlab-fleet.webp) |

Chaque cas propose un graphique dynamique, une trace de la décision, un exercice et les hypothèses du modèle. Modifiez une entrée à la fois, puis cliquez sur **Exporter JSON** pour enregistrer le résultat épinglé et le résultat actuel. L’[index des cas](docs/cases.md) relie également les 15 problèmes de conception corrigés de l’annexe D aux expériences.

## Lancer les travaux pratiques en Python

Utilisez Python 3.12 pour les cinq expériences locales complémentaires.

```bash
git clone https://github.com/kimphuctran/cybersecurity-engineering-for-ai-systems.git
cd cybersecurity-engineering-for-ai-systems
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python cyberlab.py
```

Ouvrez le [tableau de bord Python](http://127.0.0.1:8000) ou l’[explorateur de cas](http://127.0.0.1:8000/cases.html#bridge). Tous deux utilisent le même serveur local. Le tableau de bord effectue les calculs en Python et exporte les résultats au format JSON.

| Atelier | Objectif pédagogique | Sujet du livre |
|---|---|---|
| Surveillance séquentielle | Calibrer les alarmes par épisode et comparer quatre cartes | Indices statistiques séquentiels |
| Chaîne du froid industrielle | Comparer les délais, l’échantillonnage et les stratégies de réponse | Capteurs et sécurité industrielle |
| Gouvernance de l’exécution | Vérifier les autorisations, l’identité exacte de l’artefact, la révocation et l’idempotence | Droits des outils et déploiement sécurisé |
| Détection d’anomalies par apprentissage | Entraîner sur des données normales et évaluer sur une population synthétique distincte | Indices d’anomalie appris |
| Reprise d’une flotte | Comparer la disponibilité des services, l’exposition et la capacité de supervision | Reprise après incident |

[![Résultats de surveillance séquentielle](docs/cyberlab-monitoring.webp)](docs/gallery.md#python-labs)

Le [guide pédagogique](docs/teaching.md) propose une démonstration de 20 minutes, une séance de travaux pratiques de trois heures et des critères d’évaluation.

## Reproduire les études numériques du livre

```bash
python code/reproduce.py --out results/numerics
python code/case_studies.py
python -m unittest discover -s code -p 'test_*.py'
python -m unittest discover -s tests
```

Le dossier `code/` regroupe les calculs numériques et les mécanismes d’autorisation locale fournis avec le livre. Quatre ateliers les appellent directement. CyberLab ajoute un exercice sur Isolation Forest entraîné exclusivement sur des observations normales. Le code fourni génère les fichiers de `results/`. Les données pédagogiques par défaut sont synthétiques et reproductibles. Les rapports complets sur les calculs et la reprise précisent les réglages et contrôles.

### Reconstruire et vérifier l’explorateur hors ligne

Après modification de l’explorateur dans `web/`, régénérez le fichier HTML autonome et lancez les vérifications. Les tests JavaScript utilisent Node.js et ses modules intégrés.

```bash
python build_offline.py
node tests/cases.test.js
python -m unittest discover -s tests
```

### Analyse hors ligne d’ICS-NAD

Les scripts facultatifs de `code/ics_nad_experiment.py` et `code/icsnad_improved/` exploitent des fichiers CSV étiquetés obtenus séparément. Le fichier `public_data/ics_nad/provenance.json` indique les identifiants et les références de téléchargement du [jeu de données ICS-NAD](https://doi.org/10.57760/sciencedb.25938). Placez les deux CSV indiqués dans ce dossier, puis lancez `python code/audit_ics_nad.py` et `python code/ics_nad_experiment.py`. Avant de comparer les diagnostics complémentaires, vérifiez comment chaque script indépendant répartit les données. Le dépôt ne redistribue pas les CSV. L’application pédagogique ne capture pas de trafic réseau et ne réalise aucune analyse de réseau en direct.

## Portée

CyberLab emploie des données synthétiques en classe. Des incidents réels inspirent les questions sur la reprise. Les durées, coûts et résultats simulés sont donnés à titre d’illustration. Il faut des éléments indépendants pour évaluer un système en service ou établir la cause d’une alarme. Le manuscrit du livre est conservé séparément.

[Kim Phuc Tran · Site universitaire](https://sites.google.com/view/kim-phuc-tran)
