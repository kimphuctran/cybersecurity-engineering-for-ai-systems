# Cybersecurity Engineering of AI Systems in Industrial Applications

**English** · [Français](README.fr.md) · [Nederlands](README.nl.md) · [Tiếng Việt](README.vi.md)

Kim Phuc Tran · Univ. Lille, ENSAIT, GEMTEX  
**Elsevier, in press.**

A cold store changes its load. A new model fits the recent readings better, yet misses a warming fault. Should the operator accept the update?

**CyberLab** lets students inspect the score, change the learning objective and decide which evidence would justify a release. The companion covers the book’s 14 chapters through 36 interactive cases and five Python labs.

[Download CyberLab.html](https://github.com/kimphuctran/cybersecurity-engineering-for-ai-systems/raw/refs/heads/master/CyberLab.html) · [Browse 43 screenshots](docs/gallery.md) · [Find a case by chapter](docs/cases.md) · [Teaching guide](docs/teaching.md)

## XAI by design and Human-Centered Learning Mechanics

Save [CyberLab.html](CyberLab.html) and open it in a browser. All 36 cases run offline. Start with **XAI × HCLM** and select **Pin run** to save the first result for comparison.

[![The proposed model fits the new data but loses a protected fault signal](docs/cyberlab-bridge.webp)](docs/gallery.md)

The installed monitor scores the current observation at 0.800. Thermal deviation contributes 0.560 and sensor disagreement contributes 0.240. A proposed change to the thermal weight cuts the training loss from 0.072 to 0.018. A separate warming test reveals what that improvement costs.

| Trial | Risk weight λ | Protected test, minimum 0.750 | Active score | Decision |
|---|---:|---:|---:|---|
| Initial proposal | 0.4 | 0.662 | 0.800 | Keep the installed model |
| [Increase the risk weight](docs/cyberlab-bridge-review.webp) | 1.8 | 0.767 | 0.800 | Wait for the reviewer |
| [Grant approval](docs/cyberlab-bridge-approved.webp) | 1.8 | 0.767 | 0.733 | Use the new weight |

The protected test fixes the temperature deviation at 5 °C and the sensor disagreement at 1 °C. The current observation uses 4 °C and 1.6 °C. This is why the active score can fall below the alarm threshold while the updated model still detects the test fault.

| XAI by design · §4.5 | HCLM · §8.7 |
|---|---|
| [![Score contributions](docs/cyberlab-xai.webp)](docs/cyberlab-xai.webp) | [![Learning step contributions](docs/cyberlab-hclm.webp)](docs/cyberlab-hclm.webp) |
| The monitor adds four visible terms. Remove the temperature excess and see which contributions remain. | Inspect the task, information, structure and risk terms in one learning step. Change the step size and test the retained fault response. |

## Explore the cases

| Theme | Cases | Classroom question |
|---|---:|---|
| [XAI and HCLM](docs/gallery.md#xai-by-design-and-hclm) | 7 | Can an explanation become inaccurate while the score stays fixed? |
| [Industrial systems](docs/gallery.md#industrial-systems) | 6 | Can a vehicle or warehouse robot stop within the available time or distance? |
| [AI assurance](docs/gallery.md#ai-assurance) | 6 | Does permission to read a document also cover sending its contents to someone else? |
| [Incident recovery](docs/gallery.md#incident-recovery) | 8 | Which services can restart while remote supervision is still unavailable? |
| [Engineering design problems](docs/gallery.md#engineering-design-problems) | 9 | After a lost acknowledgement, what evidence shows that the receiver acted only once? |

| Warehouse robot · §11.10 | Connected fleet · §§13.5–13.6 |
|---|---|
| [![Stopping distance and fresh permission](docs/cyberlab-robot.webp)](docs/cyberlab-robot.webp) | [![Recovery across twelve sites](docs/cyberlab-fleet.webp)](docs/cyberlab-fleet.webp) |

Each case includes a live plot, a decision trace, an exercise and the model assumptions. Change one input at a time and use **Export JSON** to save both the pinned run and the current result. The [case index](docs/cases.md) also maps all 15 worked design problems in Appendix D to experiments.

## Run the Python labs

Use Python 3.12 for the five additional local experiments.

```bash
git clone https://github.com/kimphuctran/cybersecurity-engineering-for-ai-systems.git
cd cybersecurity-engineering-for-ai-systems
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python cyberlab.py
```

Open the [Python dashboard](http://127.0.0.1:8000) or the [case explorer](http://127.0.0.1:8000/cases.html#bridge). Both run on the same local server. The dashboard computes each experiment in Python and can export the results as JSON.

| Lab | Learning objective | Book topic |
|---|---|---|
| Sequential monitoring | Calibrate episode-level alarms and compare four charts | Sequential statistical evidence |
| Industrial cold chain | Compare deadlines, sampling and response policies | Industrial sensing and safety |
| Execution governance | Check grants, exact artifact identity, revocation and idempotent execution | Tool authority and secure deployment |
| Learned anomaly evidence | Fit on normal data and evaluate a separate synthetic test population | Learned anomaly evidence |
| Fleet recovery | Compare service availability, exposure and supervisory capacity | Incident recovery |

[![Sequential monitoring results](docs/cyberlab-monitoring.webp)](docs/gallery.md#python-labs)

See the [teaching guide](docs/teaching.md) for a 20-minute demonstration, a three-hour practical session and assessment criteria.

## Reproduce the companion numerical studies

```bash
python code/reproduce.py --out results/numerics
python code/case_studies.py
python -m unittest discover -s code -p 'test_*.py'
python -m unittest discover -s tests
```

The `code/` directory contains the numerical and local authorization implementations from the book's companion source package. The CyberLab application calls these implementations directly for four laboratories and adds a normal-only Isolation Forest exercise. Results in `results/` are generated by running the supplied code. All default teaching data are constructed, synthetic and reproducible. The full numerical-run and recovery reports document their settings and checks.

### Rebuild and check the offline explorer

After editing the case explorer in `web/`, rebuild the standalone HTML and run the checks. The JavaScript tests use Node.js and its built-in modules.

```bash
python build_offline.py
node tests/cases.test.js
python -m unittest discover -s tests
```

### Offline ICS-NAD analysis

Optional research scripts in `code/ics_nad_experiment.py` and `code/icsnad_improved/` work with locally acquired labeled CSVs. The [ICS-NAD dataset](https://doi.org/10.57760/sciencedb.25938) file identities and download references are in `public_data/ics_nad/provenance.json`. Place the two named CSVs in that directory, then run `python code/audit_ics_nad.py` and `python code/ics_nad_experiment.py`. Additional diagnostics are standalone scripts; read their split assumptions before comparing results. Dataset CSVs are not redistributed here. No network capture or live scanning is performed by the teaching application.

## Scope

CyberLab uses synthetic classroom data. Named incidents motivate the recovery questions. Their simulated timings, costs and outcomes are illustrative. Assessing a deployed system or diagnosing the cause of an alarm requires independent evidence. The book manuscript is separate from this repository.

[Kim Phuc Tran · Academic website](https://sites.google.com/view/kim-phuc-tran)
