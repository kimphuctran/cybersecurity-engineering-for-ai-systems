# From the book to CyberLab

*Cybersecurity Engineering of AI Systems in Industrial Applications* · Kim Phuc Tran · Elsevier

[Download CyberLab.html](https://github.com/kimphuctran/cybersecurity-engineering-for-ai-systems/raw/refs/heads/master/CyberLab.html) · [Screenshot gallery](gallery.md) · [Teaching guide](teaching.md)

The 36 browser cases use lightweight mathematical models. The five Python labs run separate experiments with generated data or local test records. The table links each topic to a screenshot. Section numbers refer to the manuscript used for this edition of the companion.

## Chapter map

| Chapter | Topic | Related screens |
|---|---|---|
| 1 | Enterprise decisions | [Order release](cyberlab-orders.webp) · [Panel identity](cyberlab-asset.webp) · [Report access](cyberlab-cache.webp) |
| 2 | Physical signals, federated learning and service continuity | [Federated learning](cyberlab-federation.webp) · [Cold chain](cyberlab-cooling.webp) · [Vehicle stop](cyberlab-vehicle.webp) · [Saint-Gobain](cyberlab-saint-gobain.webp) · [Norsk Hydro](cyberlab-hydro.webp) · [Jaguar Land Rover](cyberlab-jlr.webp) |
| 3 | Sequential statistical evidence | [Episode alarms](cyberlab-episode.webp) · [Sequential monitoring](cyberlab-monitoring.webp) |
| 4 | Anomaly evidence and explanation | [XAI by design](cyberlab-xai.webp) · [Explanation audit](cyberlab-fidelity.webp) · [XAI × HCLM](cyberlab-bridge.webp) · [Rare-event costs](cyberlab-prevalence.webp) · [Learned anomaly evidence](cyberlab-learned.webp) |
| 5 | Generated software and dependency identity | [Generated dependencies](cyberlab-package.webp) |
| 6 | AI assistants, approvals and software supply chains | [EchoLeak · disclosure](cyberlab-echoleak.webp) · [Privileged updates](cyberlab-rollout.webp) · [Lost acknowledgement](cyberlab-retry.webp) · [Execution governance](cyberlab-authority.webp) |
| 7 | Uncertainty from incomplete records | [Incomplete logs](cyberlab-logs.webp) |
| 8 | Security-constrained representation learning | [HCLM update](cyberlab-hclm.webp) · [Information vs risk](cyberlab-risk.webp) · [XAI × HCLM](cyberlab-bridge.webp) |
| 9 | Feasibility and permission to act | [Transient constraints](cyberlab-optimum.webp) · [Governed action](cyberlab-promotion.webp) |
| 10 | Diagnosis, physical deadlines and ICS-NAD | [Sensor diagnosis](cyberlab-diagnosis.webp) · [Cold chain](cyberlab-cooling.webp) · [Industrial cold chain](cyberlab-thermal.webp) · [ICS-NAD evidence](cyberlab-icsnad.webp) |
| 11 | Execution, fresh authority and enterprise operations | [Execution governance](cyberlab-authority.webp) · [Revalidation](cyberlab-freshness.webp) · [XAI × HCLM](cyberlab-bridge.webp) · [Order release](cyberlab-orders.webp) · [Warehouse robot](cyberlab-robot.webp) |
| 12 | Memory, disclosure and legitimate service | [Personal memory](cyberlab-memory.webp) · [Combined disclosure](cyberlab-disclosure.webp) · [Useful service](cyberlab-service.webp) |
| 13 | Incidents, interdependence and recovery | [Ukraine](cyberlab-ukraine.webp) · [TRITON](cyberlab-triton.webp) · [SolarWinds](cyberlab-solarwinds.webp) · [Connected fleet](cyberlab-fleet.webp) · [Fleet recovery](cyberlab-recovery.webp) · [Clorox](cyberlab-clorox.webp) |
| 14 | Business value and explainability by design | [Business value](cyberlab-value.webp) · [XAI by design](cyberlab-xai.webp) · [XAI × HCLM](cyberlab-bridge.webp) |

## Worked design problems in Appendix D

Some problems have their own screen. Others use an existing experiment with the same decision to make. The examples below identify the correspondence even when the exercise uses different values.

| Problem | Case | What to investigate |
|---|---|---|
| D.1 | [Panel identity](cyberlab-asset.webp) | Align the two panel identifiers. Then withdraw the operator’s permission. Can a correct classification compensate? |
| D.2 | [Sensor diagnosis](cyberlab-diagnosis.webp) | Try 110 paired readings at the default noise level. Remove the trusted second channel. Why does averaging more primary readings fail? |
| D.3 | [Episode alarms](cyberlab-episode.webp) | Double the number of readings and keep the pointwise rule fixed. Compare the shift risk with the unchanged target. |
| D.4 | [Rare-event costs](cyberlab-prevalence.webp) | Lower prevalence from 0.20% to 0.05% while keeping detection and costs unchanged. Does the preferred proposal change? |
| D.5 | [Report access](cyberlab-cache.webp) | Keep the report ID fixed. Change the organisation, then restore it and revoke the entitlement. Inspect both denials. |
| D.6 | [Lost acknowledgement](cyberlab-retry.webp) | Try two retries without an outcome record. Does a correct final state prove that the receiver applied only one change? |
| D.7 | [Incomplete logs](cyberlab-logs.webp) | Reduce missing records to zero, then increase them to one per batch. With a strict threshold of four, is the alarm decision still certain? |
| D.8 | [Information vs risk](cyberlab-risk.webp) | Begin at θ = 1 and set the step to 0.20. Compare the direction of the two curves. What changes if the initial value exceeds 2? |
| D.9 | [Transient constraints](cyberlab-optimum.webp) | Increase the number of iterations. Check whether a small final error erases any earlier violations. |
| D.10 | [Cold chain](cyberlab-cooling.webp) | Compare 5 min of review and 1 min of actuation with a pre-approved local response of 0 min and 0.25 min. How much time is recovered? |
| D.11 | [Revalidation](cyberlab-freshness.webp) | Try time 1003 with a changed policy, then 1006 with the original policy. Identify which independent check fails. |
| D.12 | [Combined disclosure](cyberlab-disclosure.webp) | Enable each field separately, then both. Compare the combined information with the sum of the two individual disclosures. |
| D.13 | [Connected fleet](cyberlab-fleet.webp) | Delay gateway B by 30 minutes. How many supervisors are needed to bring service loss back below 900 site-minutes? |
| D.14 | [Useful service](cyberlab-service.webp) | Set timely completions to zero. Now let one prohibited request through. Which measure exposes each failure? |
| D.15 | [Clorox](cyberlab-clorox.webp) | Withhold the eight receipts. Raise the reconciliation fee. When does freezing all new orders cost less than the restricted restart? |

## Experiments by topic

Open the case explorer, choose a group and select a title. In the local Python installation, append the fragment shown in the first column to `http://127.0.0.1:8000/cases.html` to open a case directly. In the offline file, append the same fragment to `CyberLab.html`. Use **Pin run** to preserve a baseline, change one setting, and export both runs as JSON.

The refrigeration exercises draw on the discussion in §2.8 and the thermal model in §10.6. The sections on generated packages, indirect instructions and privileged updates motivate exercises about software identity, disclosure and shared dependencies. The recovery exercises use invented timings, capacities and costs. The named incidents supply context only. No historical measurements are inferred from the simulations.

### XAI by design and HCLM

| Open | Section | Screen | Exercise |
|---|---|---|---|
| `#bridge` | 4.5 / 8.7 / 11.6 | [XAI × HCLM](cyberlab-bridge.webp) | Pin this run. Set λ to 1.8, then grant reviewer approval. Which step actually changes the active score? |
| `#xai` | 4.5 | [XAI by design](cyberlab-xai.webp) | Set the temperature excess to zero. Can the other terms alone reach the default review threshold? |
| `#fidelity` | 4.4 | [Explanation audit](cyberlab-fidelity.webp) | Change the heat share from 20% to 80%. Is the displayed explanation still faithful? Then match the display to the current reading. |
| `#hclm` | 8.7 | [HCLM update](cyberlab-hclm.webp) | Lower β until the candidate meets the response floor. Reset β and try a smaller step. Which change preserves more of the signal? |
| `#risk` | D.8 | [Information vs risk](cyberlab-risk.webp) | Begin at θ = 1 and set the step to 0.20. Compare the direction of the two curves. What changes if the initial value exceeds 2? |
| `#promotion` | 9.6 | [Governed action](cyberlab-promotion.webp) | Age the measurement by two more seconds. Then reset it and revoke the grant. Which check changes while the proposal stays fixed? |
| `#federation` | 2.5 | [Federated learning](cyberlab-federation.webp) | Move the sample share of site A towards 50%. Does the worst local error fall as the pooled estimate moves away from A? |

### Industrial systems

| Open | Section | Screen | Exercise |
|---|---|---|---|
| `#vehicle` | 2.9 | [Vehicle stop](cyberlab-vehicle.webp) | Increase the classification delay beyond the deadline. Why can a separately authorised path still meet the timing test? |
| `#robot` | 11.10 | [Warehouse robot](cyberlab-robot.webp) | Set acceleration to zero. At 1.5 m/s, compare delays of 0.25 s and 0.55 s. Return to 0.25 s and allow 0.4 m/s². What changes? |
| `#cooling` | 10.6 | [Cold chain](cyberlab-cooling.webp) | Compare 5 min of review and 1 min of actuation with a pre-approved local response of 0 min and 0.25 min. How much time is recovered? |
| `#orders` | 11.9 | [Order release](cyberlab-orders.webp) | Restore the receiving ledger, then clear the 12 unverified records. How many genuine orders remain blocked? Why do retries add no service? |
| `#icsnad` | 10.8 | [ICS-NAD evidence](cyberlab-icsnad.webp) | Raise the deviation above the alarm threshold, then withdraw approval. Does the score change when the proposed response loses authority? |
| `#diagnosis` | 10.4 | [Sensor diagnosis](cyberlab-diagnosis.webp) | Try 110 paired readings at the default noise level. Remove the trusted second channel. Why does averaging more primary readings fail? |

### AI assurance

| Open | Section | Screen | Exercise |
|---|---|---|---|
| `#package` | 5.6 | [Generated dependencies](cyberlab-package.webp) | Set unknown origins to zero. Increase identity mismatches. How many components still qualify for the build? |
| `#echoleak` | 6.8 | [EchoLeak · disclosure](cyberlab-echoleak.webp) | Keep read access on and remove recipient approval. Compare the number of approved disclosures with the number a read-only check would allow. |
| `#rollout` | 6.9 | [Privileged updates](cyberlab-rollout.webp) | Keep the pilot at 60 hosts. Remove the identity service from that group or enable independent failover. Which exposure changes? |
| `#logs` | 7.5 | [Incomplete logs](cyberlab-logs.webp) | Reduce missing records to zero, then increase them to one per batch. With a strict threshold of four, is the alarm decision still certain? |
| `#memory` | 12.6 | [Personal memory](cyberlab-memory.webp) | Link conversations and check joint exposure. Then turn off the revocation check. How does this affect rightful users? |
| `#value` | 14.4 | [Business value](cyberlab-value.webp) | Find a positive monthly saving. Introduce one unauthorised commitment and compare the financial estimate with the decision to expand. |

### Incident recovery

| Open | Section | Screen | Exercise |
|---|---|---|---|
| `#ukraine` | 13.2 | [Ukraine](cyberlab-ukraine.webp) | Remove the independent field record. How much service is lost while the remote path is still being checked? |
| `#triton` | 13.3 | [TRITON](cyberlab-triton.webp) | Increase the channel count. Then remove the shared cause. Which change lowers the joint risk more? |
| `#solarwinds` | 13.4 | [SolarWinds](cyberlab-solarwinds.webp) | Dispute the builder alone, then remove the shared builder dependency. Which approval regains its supporting evidence? |
| `#fleet` | 13.5–13.6 | [Connected fleet](cyberlab-fleet.webp) | Delay gateway B by 30 minutes. How many supervisors are needed to bring service loss back below 900 site-minutes? |
| `#clorox` | 13.7 | [Clorox](cyberlab-clorox.webp) | Withhold the eight receipts. Raise the reconciliation fee. When does freezing all new orders cost less than the restricted restart? |
| `#saint-gobain` | 2.8 | [Saint-Gobain](cyberlab-saint-gobain.webp) | Increase the traceability count. Can you guarantee coverage for the target number of batches from the three counts alone? |
| `#hydro` | 2.8 | [Norsk Hydro](cyberlab-hydro.webp) | Add an operator, then remove the fallback qualification. Which changes alter nominal capacity and which change admissible output? |
| `#jlr` | 2.8 | [Jaguar Land Rover](cyberlab-jlr.webp) | Make dispatch ready earlier. Now repeat one failed trial. Which dependency sets the earliest joint restart? |

### Engineering design problems

| Open | Section | Screen | Exercise |
|---|---|---|---|
| `#asset` | D.1 | [Panel identity](cyberlab-asset.webp) | Align the two panel identifiers. Then withdraw the operator’s permission. Can a correct classification compensate? |
| `#episode` | D.3 | [Episode alarms](cyberlab-episode.webp) | Double the number of readings and keep the pointwise rule fixed. Compare the shift risk with the unchanged target. |
| `#prevalence` | D.4 | [Rare-event costs](cyberlab-prevalence.webp) | Lower prevalence from 0.20% to 0.05% while keeping detection and costs unchanged. Does the preferred proposal change? |
| `#cache` | D.5 | [Report access](cyberlab-cache.webp) | Keep the report ID fixed. Change the organisation, then restore it and revoke the entitlement. Inspect both denials. |
| `#retry` | D.6 | [Lost acknowledgement](cyberlab-retry.webp) | Try two retries without an outcome record. Does a correct final state prove that the receiver applied only one change? |
| `#optimum` | D.9 | [Transient constraints](cyberlab-optimum.webp) | Increase the number of iterations. Check whether a small final error erases any earlier violations. |
| `#freshness` | D.11 | [Revalidation](cyberlab-freshness.webp) | Try time 1003 with a changed policy, then 1006 with the original policy. Identify which independent check fails. |
| `#disclosure` | D.12 | [Combined disclosure](cyberlab-disclosure.webp) | Enable each field separately, then both. Compare the combined information with the sum of the two individual disclosures. |
| `#service` | D.14 | [Useful service](cyberlab-service.webp) | Set timely completions to zero. Now let one prohibited request through. Which measure exposes each failure? |

### Python labs

| Screen | Section | Experiment |
|---|---|---|
| [Sequential monitoring](cyberlab-monitoring.webp) | 3.3 | Compare the probability of at least one alarm across four charts over a complete episode. |
| [Industrial cold chain](cyberlab-thermal.webp) | 10.6–10.7 | Vary the sampling interval and response delay. Find when the thermal margin disappears. |
| [Execution governance](cyberlab-authority.webp) | 11.4 | Compare an approved action, an expired or revoked grant, and repeated delivery of the same request. |
| [Learned anomaly evidence](cyberlab-learned.webp) | 4.1 | Fit on normal observations, then compare alarms under two levels of shift on a separate test population. |
| [Fleet recovery](cyberlab-recovery.webp) | 13.5–13.6 | Measure service lost and residual exposure when local supervision is scarce. |
