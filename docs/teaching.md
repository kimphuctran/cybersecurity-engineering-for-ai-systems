# Teaching guide: CyberLab

The 36 browser cases and five Python laboratories accompany *Cybersecurity Engineering of AI Systems in Industrial Applications* by Kim Phuc Tran (Elsevier, in press). All exercises run locally with teaching data. No exercise connects to industrial equipment or a third-party service.

[Chapter and Appendix D index](cases.md) · [Screenshot gallery](gallery.md) · [Installation](../README.md#run-the-python-labs)

## A 20-minute demonstration of XAI by design and HCLM

Open `CyberLab.html` in a browser. Ask the class to decide what evidence they would need before accepting an updated cold-store monitor. Have students record each decision before changing the next setting.

| Time | Screen | Activity | Check |
|---|---|---|---|
| 4 min | XAI by design | Reconstruct the score, then remove the temperature excess. | 10 + 40 + 12.5 + 6 = 68.5 points. Removing heat leaves 28.5 points against a review threshold of 65. |
| 4 min | Explanation audit | Keep the display at 20% while moving the heat share to 80%. | The score stays at 0.50. The signed-off explanation may no longer agree with the new inputs. |
| 5 min | HCLM update | Pin the default result. Reduce the step size from 0.50 to 0.30. | The proposed gain moves from 0.670 to 0.802. Only the second clears the 0.750 floor. Ask which terms contributed to the step. |
| 5 min | XAI × HCLM | Pin the default run. Try approval at λ = 0.4. Turn approval off, raise λ to 1.8, then approve. | Approval alone cannot rescue a failed warming test. Once the test passes, the installed weight changes only upon approval. |
| 2 min | Debrief | Export the last comparison. Explain why 0.733 and 0.767 can both be correct. | One value is the score for the current reading. The other is the response to a separately specified test fault. |

The controls in **HCLM update** and **XAI × HCLM** use two different scalar examples. The first exposes the contribution of each derivative. The second follows a proposed thermal weight through testing and human review. The examples share a principle, while their coefficients and input scales differ.

## From a classroom model to a research question

Choose one condition held fixed in the simulation. For example, the warming test uses a single pair of readings. Propose a test set that varies the thermal load and sensor quality across sites. Specify which sites supply calibration data, which remain unseen until evaluation and how many independent operating episodes are needed. Compare missed faults, false alarms and time spent in review. Report any site for which the new model fails the response requirement, even if average error falls.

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
