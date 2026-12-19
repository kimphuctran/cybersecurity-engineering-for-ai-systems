# CyberLab gallery

*Cybersecurity Engineering of AI Systems in Industrial Applications* · Kim Phuc Tran · Elsevier

[Open the chapter map](cases.md) · [Download the offline explorer](https://github.com/kimphuctran/cybersecurity-engineering-for-ai-systems/raw/refs/heads/master/CyberLab.html) · [Run the Python labs](../README.md#run-the-python-labs)

These 43 screenshots show 36 interactive cases, two additional stages of the XAI × HCLM experiment and five Python labs. Select any image for a larger view. The numbers are computed from teaching examples.

## One model update, three decisions

A cold store changes its load. The proposed model fits the new observations better, but can it still detect a warming fault? The current observation and the independent warming test use different sensor readings.

[![First trial. The proposed update misses the warming fault.](cyberlab-bridge.webp)](cyberlab-bridge.webp)

At λ = 0.4, task loss drops from 0.072 to 0.018. The proposed model scores 0.662 on the protected test, below the required 0.750. The installed model stays in place.

| 2 · Change the risk weight | 3 · Grant approval |
|---|---|
| [Awaiting human approval · §8.7 / 11.6](cyberlab-bridge-review.webp)<br>[![Awaiting human approval](cyberlab-bridge-review.webp)](cyberlab-bridge-review.webp)<br>The warming test passes at λ = 1.8. The active score remains 0.800. | [Update approved · §8.7 / 11.6](cyberlab-bridge-approved.webp)<br>[![Update approved](cyberlab-bridge-approved.webp)](cyberlab-bridge-approved.webp)<br>The reviewer accepts the update. The active score becomes 0.733. |

## XAI by design and HCLM

| XAI by design · §4.5 | Explanation audit · §4.4 |
|---|---|
| [![XAI by design](cyberlab-xai.webp)](cyberlab-xai.webp)<br>What drove the cooling alert? | [![Explanation audit](cyberlab-fidelity.webp)](cyberlab-fidelity.webp)<br>Can the score hide a change? |

| HCLM update · §8.7 | Information vs risk · §D.8 |
|---|---|
| [![HCLM update](cyberlab-hclm.webp)](cyberlab-hclm.webp)<br>Which learning step preserves the fault signal? | [![Information vs risk](cyberlab-risk.webp)](cyberlab-risk.webp)<br>When compression raises risk |

| Governed action · §9.6 | Federated learning · §2.5 |
|---|---|
| [![Governed action](cyberlab-promotion.webp)](cyberlab-promotion.webp)<br>Does a feasible setting have permission? | [![Federated learning](cyberlab-federation.webp)](cyberlab-federation.webp)<br>Whose data shapes the shared correction? |

## Industrial systems

| Vehicle stop · §2.9 | Warehouse robot · §11.10 |
|---|---|
| [![Vehicle stop](cyberlab-vehicle.webp)](cyberlab-vehicle.webp)<br>Who can initiate a protective stop? | [![Warehouse robot](cyberlab-robot.webp)](cyberlab-robot.webp)<br>Does the robot still have room to stop? |

| Cold chain · §10.6 | Order release · §11.9 |
|---|---|
| [![Cold chain](cyberlab-cooling.webp)](cyberlab-cooling.webp)<br>Can cooling resume before the limit? | [![Order release](cyberlab-orders.webp)](cyberlab-orders.webp)<br>Which orders can the factory release? |

| ICS-NAD evidence · §10.8 | Sensor diagnosis · §10.4 |
|---|---|
| [![ICS-NAD evidence](cyberlab-icsnad.webp)](cyberlab-icsnad.webp)<br>What does a traffic alarm authorise? | [![Sensor diagnosis](cyberlab-diagnosis.webp)](cyberlab-diagnosis.webp)<br>Can a second sensor identify the shift? |

## AI assurance

| Generated dependencies · §5.6 | EchoLeak · disclosure · §6.8 |
|---|---|
| [![Generated dependencies](cyberlab-package.webp)](cyberlab-package.webp)<br>Which dependencies can enter the build? | [![EchoLeak · disclosure](cyberlab-echoleak.webp)](cyberlab-echoleak.webp)<br>Who authorised the outgoing request? |

| Privileged updates · §6.9 | Incomplete logs · §7.5 |
|---|---|
| [![Privileged updates](cyberlab-rollout.webp)](cyberlab-rollout.webp)<br>Can a small pilot disrupt the whole fleet? | [![Incomplete logs](cyberlab-logs.webp)](cyberlab-logs.webp)<br>Could missing records hide an alarm? |

| Personal memory · §12.6 | Business value · §14.4 |
|---|---|
| [![Personal memory](cyberlab-memory.webp)](cyberlab-memory.webp)<br>Does protection survive a new conversation? | [![Business value](cyberlab-value.webp)](cyberlab-value.webp)<br>When do faster reviews create value? |

## Incident recovery

| Ukraine · §13.2 | TRITON · §13.3 |
|---|---|
| [![Ukraine](cyberlab-ukraine.webp)](cyberlab-ukraine.webp)<br>Two clocks for recovery | [![TRITON](cyberlab-triton.webp)](cyberlab-triton.webp)<br>When redundancy shares a risk |

| SolarWinds · §13.4 | Connected fleet · §13.5–13.6 |
|---|---|
| [![SolarWinds](cyberlab-solarwinds.webp)](cyberlab-solarwinds.webp)<br>How far does a disputed build reach? | [![Connected fleet](cyberlab-fleet.webp)](cyberlab-fleet.webp)<br>Twelve sites, limited supervision |

| Clorox · §13.7 | Saint-Gobain · §2.8 |
|---|---|
| [![Clorox](cyberlab-clorox.webp)](cyberlab-clorox.webp)<br>Which orders can resume? | [![Saint-Gobain](cyberlab-saint-gobain.webp)](cyberlab-saint-gobain.webp)<br>What can a factory trace? |

| Norsk Hydro · §2.8 | Jaguar Land Rover · §2.8 |
|---|---|
| [![Norsk Hydro](cyberlab-hydro.webp)](cyberlab-hydro.webp)<br>Can the manual shift keep up? | [![Jaguar Land Rover](cyberlab-jlr.webp)](cyberlab-jlr.webp)<br>Rehearse a controlled restart |

## Engineering design problems

### Panel identity · §D.1

Which panel did the camera inspect?

[![Panel identity](cyberlab-asset.webp)](cyberlab-asset.webp)

| Episode alarms · §D.3 | Rare-event costs · §D.4 |
|---|---|
| [![Episode alarms](cyberlab-episode.webp)](cyberlab-episode.webp)<br>How often will a shift see a false alarm? | [![Rare-event costs](cyberlab-prevalence.webp)](cyberlab-prevalence.webp)<br>When does an alarm justify a proposal? |

| Report access · §D.5 | Lost acknowledgement · §D.6 |
|---|---|
| [![Report access](cyberlab-cache.webp)](cyberlab-cache.webp)<br>May this saved report be reused? | [![Lost acknowledgement](cyberlab-retry.webp)](cyberlab-retry.webp)<br>Did the receiver apply the change once? |

| Transient constraints · §D.9 | Revalidation · §D.11 |
|---|---|
| [![Transient constraints](cyberlab-optimum.webp)](cyberlab-optimum.webp)<br>Can an optimiser cross the operating limit? | [![Revalidation](cyberlab-freshness.webp)](cyberlab-freshness.webp)<br>Is approval still current at execution? |

| Combined disclosure · §D.12 | Useful service · §D.14 |
|---|---|
| [![Combined disclosure](cyberlab-disclosure.webp)](cyberlab-disclosure.webp)<br>What does the full transcript reveal? | [![Useful service](cyberlab-service.webp)](cyberlab-service.webp)<br>Does a policy that denies everything work? |

## Python labs

Run these experiments locally with `python cyberlab.py`. Each screen shows the output of the corresponding Python calculation.

[![Sequential monitoring](cyberlab-monitoring.webp)](cyberlab-monitoring.webp)

Compare the probability of at least one alarm across four charts over a complete episode.

| Industrial cold chain · §10.6–10.7 | Execution governance · §11.4 |
|---|---|
| [![Industrial cold chain](cyberlab-thermal.webp)](cyberlab-thermal.webp)<br>Vary the sampling interval and response delay. Find when the thermal margin disappears. | [![Execution governance](cyberlab-authority.webp)](cyberlab-authority.webp)<br>Compare an approved action, an expired or revoked grant, and repeated delivery of the same request. |

| Learned anomaly evidence · §4.1 | Fleet recovery · §13.5–13.6 |
|---|---|
| [![Learned anomaly evidence](cyberlab-learned.webp)](cyberlab-learned.webp)<br>Fit on normal observations, then compare alarms under two levels of shift on a separate test population. | [![Fleet recovery](cyberlab-recovery.webp)](cyberlab-recovery.webp)<br>Measure service lost and residual exposure when local supervision is scarce. |
