# Teaching guide: CyberLab

The five local simulation laboratories support a graduate engineering, data science, cybersecurity or industrial AI course. No exercise connects to industrial equipment or a third-party service. These exercises accompany *Cybersecurity Engineering of AI Systems in Industrial Applications* (Elsevier, in press). The repository contains code and teaching materials.

## A three-hour practical session

| Time | Lab | Activity / assessed evidence |
|---|---|---|
| 15 min | Introduction | Identify assets, observations, model output, authority and permitted operations. |
| 35 min | Sequential monitoring | Compare the four charts at alpha=0.05; repeat with dependence stress. Record nominal and scenario alarm rates. |
| 30 min | Cold chain | Find a review and sampling combination that violates the modeled engineering deadline. Explain sampling phase and conservative margin. |
| 35 min | Execution governance | Compare six fixture scenarios. Explain revocation at execution time and duplicate handling. |
| 30 min | Learned anomaly evidence | Compare shift 0 and 2, then vary target alpha. Explain false positives and why anomalies are not necessarily malicious. |
| 25 min | Fleet recovery | Vary supervisors from 0 to 4, compare with immediate and blanket policies. Plot availability and exposure. |
| 10 min | Debrief | Propose an evidence-based decision, define scope and state what remains unvalidated. |

## Deliverables

Export one JSON per lab; submit a concise report interpreting the metrics and one counterexample to an unjustified security claim. Grade reproducibility (20%), correct interpretation (30%), comparison and sensitivity analysis (30%), and limitations/decision rationale (20%).

## Extended practicals

- Reproduce the full numerical study via `python code/reproduce.py --out results/numerics`. Inspect thresholds, monitoring, diagnosis, gradient, primal-dual, saddle and conformance outputs. Investigate which quantities have statistical guarantees under stated assumptions.
- Run `python -m unittest discover -s code -p 'test_*.py'`. Read the local authorization service and design additional negative tests for stale observations and wrong artifact identity. Do not expose the fixture issuer as an externally accessible service.
- Run `python code/case_studies.py`: compare staffing sensitivity and common-cause exposure.
- Optional offline ICS-NAD exercise: acquire the two labeled CSVs from the original dataset repository (see provenance) and validate checksums. Compare chronological holdout performance with leave-pattern-out and cross-vendor diagnostics. Do not interpret one capture per pattern/vendor as deployment-ready performance.

## Lab setup

Install on each workstation or a student VM. Launch only on `127.0.0.1`. For a live class, the instructor can screen-share their local instance; each student can launch a separate instance and export their own results. No real credentials or industrial endpoints are required.
