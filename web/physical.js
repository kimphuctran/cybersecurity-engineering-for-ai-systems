/* Offline teaching models. No command, release or alert reaches an external system. */
(() => {
  const group = 'Operations';
  const seq = (n, fn) => Array.from({length: n}, (_, i) => fn(i));
  const fix = (x, digits = 2) => (Math.abs(x) < 1e-10 ? 0 : x).toFixed(digits);
  const stamp = xs => xs.map(x => String(Number(x.toFixed(2))));
  const line = (xs, y) => xs.map(() => y);

  register({
    id: 'vehicle', section: '2.9', group, short: 'Vehicle stop',
    title: 'Who can initiate a protective stop?',
    context: 'A vehicle detects an object before it can classify it. A reviewer must establish whether an independent protective path can still respond in time.',
    exercise: 'Increase the classification delay beyond the deadline. Why can a separately authorised path still meet the timing test?',
    controls: [
      ['Time budget', 's', 1, 7, 0.1, 3.5],
      ['Classification delay', 's', 0, 5, 0.1, 2.2],
      ['Operator reaction', 's', 0.2, 4, 0.1, 1.4],
      ['Protection authorised', '', 0, 1, 1, 1]
    ],
    run([budget, delay, reaction, auth]) {
      const actuator = 0.3, detectionCheck = 0.2;
      const assisted = delay + reaction + actuator;
      const independent = detectionCheck + actuator;
      const selected = auth ? Math.min(assisted, independent) : assisted;
      const pass = budget > selected + 1e-10, assistedFits = budget > assisted + 1e-10;
      return {
        status: pass ? 'pass' : 'hold',
        verdict: pass ? 'Response fits the budget' : 'Response deadline missed',
        reason: !pass ? 'The available route cannot initiate protection before the deadline. Detection alone gives no timing guarantee.'
          : auth && !assistedFits ? 'Only the independent route meets the deadline. It can act on verified occupancy before the class is known.'
          : 'The operator route fits the assumed budget if attention and reaction time hold.',
        metrics: [['Operator path', assisted, 's'], ['Earliest response', selected, 's'], ['Time left', budget - selected, 's']],
        plot: {title: 'Time to effective response', unit: 's',
          bars: [['Time budget', budget], ['Operator path', assisted], [auth ? 'Independent' : 'If authorised', independent]]},
        steps: [
          ['Operator path', fix(delay, 1) + ' s to classify + ' + fix(reaction, 1) + ' s to react + 0.3 s actuation.', assistedFits],
          ['Local authority', auth ? 'Occupancy check takes 0.2 s, followed by 0.3 s actuation.' : 'The independent route has no authority in this scenario.', !!auth],
          ['Time test', 'Earliest response at ' + fix(selected) + ' s against a ' + fix(budget) + ' s deadline.', pass]
        ],
        formula: 'Admit a timing claim only when the earliest authorised response takes less than the available time.',
        note: 'Hypothetical timing budget from detection to brake onset. This exercise neither reconstructs the Tempe collision nor estimates stopping distance.'
      };
    }
  });

  register({
    id: 'robot', section: '11.10', group, short: 'Warehouse robot',
    title: 'Does the robot still have room to stop?',
    context: 'The warehouse planner proposes a speed. The robot must check the age of its observation, its possible acceleration and its local permission.',
    exercise: 'Set acceleration to zero. At 1.5 m/s, compare delays of 0.25 s and 0.55 s. Return to 0.25 s and allow 0.4 m/s². What changes?',
    controls: [
      ['Initial speed', 'm/s', 0, 2.5, 0.05, 1.5],
      ['Response bound', 's', 0, 1, 0.05, 0.25],
      ['Acceleration bound', 'm/s²', 0, 1, 0.1, 0.4],
      ['Current permission', '', 0, 1, 1, 1]
    ],
    run([v, delay, accel, auth]) {
      const brake = 0.75, reserve = 0.25, clearance = 2.30;
      const distance = (d, a) => v * d + a * d * d / 2 + (v + a * d) ** 2 / (2 * brake) + reserve;
      const need = distance(delay, accel), margin = clearance - need;
      const fits = margin >= -1e-10, pass = fits && !!auth;
      const times = seq(21, i => i / 20);
      return {
        status: pass ? 'pass' : 'hold',
        verdict: pass ? 'Motion bound satisfied' : 'Withhold motion permission',
        reason: !fits ? 'Required clearance exceeds the 2.30 m corridor by ' + fix(-margin, 3) + ' m. A current grant cannot restore the missing space.'
          : !auth ? 'The distance bound holds, but the motion grant is no longer current.' : 'Both checks pass under the stated assumptions. Local protection retains priority.',
        metrics: [['Required', fix(need, 3), 'm'], ['Remaining', fix(margin, 3), 'm'], ['Brake entry', v + accel * delay, 'm/s']],
        plot: {title: 'Clearance needed as response slows', unit: 'm', x: 'Delay (s)', labels: stamp(times),
          lines: [['With acceleration', times.map(t => distance(t, accel))], ['Fixed speed', times.map(t => distance(t, 0))], ['Available', line(times, clearance)]]},
        steps: [
          ['Before braking', fix(v * delay + accel * delay ** 2 / 2, 3) + ' m travelled during the ' + fix(delay) + ' s response interval.', null],
          ['Clearance', fix((v + accel * delay) ** 2 / (2 * brake), 3) + ' m for braking plus a 0.25 m reserve and pre-braking travel.', fits],
          ['Permission', auth ? 'The route and command are current.' : 'The route or command needs renewed approval.', !!auth]
        ],
        formula: 'd = vΔ + aΔ²/2 + (v + aΔ)²/(2b) + 0.25 m, with braking deceleration b = 0.75 m/s².',
        note: 'Straight path and stationary obstacle. The delay includes observation age once. This teaching bound cannot establish real vehicle safety.'
      };
    }
  });

  register({
    id: 'cooling', section: '10.6', group, short: 'Cold chain',
    title: 'Can cooling resume before the limit?',
    context: 'The French refrigeration case in §2.8 motivates a separate thermal model. A trusted probe may read low while a remote review adds delay.',
    exercise: 'Compare 5 min of review and 1 min of actuation with a pre-approved local response of 0 min and 0.25 min. How much time is recovered?',
    controls: [
      ['Warming constant', 'min', 12, 50, 1, 30],
      ['Sampling interval', 'min', 0.25, 3, 0.25, 1],
      ['Review delay', 'min', 0, 7, 0.25, 5],
      ['Actuation delay', 'min', 0.25, 2, 0.25, 1]
    ],
    run([tau, sample, review, actuator]) {
      const warm = t => 24 - 20 * Math.exp(-t / tau);
      const crossing = c => tau * Math.log(20 / (24 - c));
      const alarm = crossing(6.3), limit = crossing(8), delay = review + actuator;
      const aligned = Math.ceil(alarm / sample) * sample;
      const restore = aligned + delay;
      const margin = limit - (alarm + sample + delay);
      const peak = warm(restore);
      const pass = margin > 1e-10;
      const ts = seq(81, i => i / 4);
      const curve = t => t <= restore ? warm(t) : 4 + (peak - 4) * Math.exp(-(t - restore) / 12);
      return {
        status: pass ? 'pass' : peak >= 8 ? 'hold' : 'review',
        verdict: pass ? 'Timing bound satisfied' : peak >= 8 ? 'Limit reached' : 'Sampling phase matters',
        reason: pass ? 'Even a full sampling interval leaves time for review and actuation before 8 °C.'
          : peak >= 8 ? 'With samples aligned to minute zero, the simulated temperature reaches the limit before or at restoration.'
          : 'Aligned sampling avoids the limit, but a full sampling interval would consume the available time.',
        metrics: [['Limit time', limit, 'min'], ['Worst margin', margin, 'min'], ['Aligned peak', peak, '°C']],
        plot: {title: 'Temperature after cooling loss', unit: '°C', x: 'Minutes', labels: stamp(ts),
          lines: [['Aligned response', ts.map(curve)], ['No response', ts.map(warm)], ['Limit', line(ts, 8)]]},
        steps: [
          ['Probe uncertainty', 'With a 0.3 °C under-read, the 6 °C alarm is reached at ' + fix(alarm) + ' min.', null],
          ['Aligned samples', 'Alarm at ' + fix(aligned) + ' min. Cooling resumes at ' + fix(restore) + ' min.', restore < limit],
          ['Any sample phase', 'Response bounded by ' + fix(alarm + sample + delay) + ' min against ' + fix(limit) + ' min.', pass]
        ],
        formula: 'T(t) = 24 − 20 exp(−t/τ). Require t(6.3 °C) + sampling interval + review + actuation < t(8 °C).',
        note: 'Illustrative engineering limit only. Recovery decays towards 4 °C with a 12 min time constant. The margin uses a full sampling wait as in §10.7.'
      };
    }
  });

  register({
    id: 'orders', section: '11.9', group, short: 'Order release',
    title: 'Which orders can the factory release?',
    context: 'An ERP recovery queue contains 100 real orders. The warehouse must reconcile eight missing receipts. Product and shop-floor revisions add a PLM/MES check.',
    exercise: 'Restore the receiving ledger, then clear the 12 unverified records. How many genuine orders remain blocked? Why do retries add no service?',
    controls: [
      ['Master records cleared', 'of 12', 0, 12, 1, 0],
      ['Repeated requests', 'msgs', 0, 20, 1, 8],
      ['Ledger restored', '', 0, 1, 1, 1],
      ['PLM/MES revisions match', '', 0, 1, 1, 1]
    ],
    run([cleared, retries, ledger, match]) {
      // Four earlier releases are benchmark ground truth, hidden from the service when history is unavailable.
      const prior = 4;
      const fresh = match ? 72 + cleared + (ledger ? 4 : 0) : 0;
      const complete = prior + fresh;
      const pending = 100 - complete;
      return {
        status: !match ? 'hold' : !ledger ? 'review' : 'pass',
        verdict: !match ? 'Hold all new releases' : !ledger ? 'Reconcile missing receipts' : 'Release eligible orders',
        reason: !match ? 'The product revision and manufacturing record disagree. Earlier valid releases still count.'
          : !ledger ? 'Eight orders lack trusted receipt history. Others can proceed under the routine uniqueness check.'
          : 'Four uncertain orders were already fulfilled. Four qualify for release. Eight revoked permissions stay blocked.',
        metrics: [['Messages', 112 + retries, ''], ['New releases', fresh, ''], ['Service rate', complete, '%']],
        plot: {title: 'Genuine orders by shift end', unit: 'orders',
          bars: [['Already served', prior], ['Newly served', fresh], ['Still due', pending]]},
        steps: [
          ['ERP validation', 'Reject 12 fabricated requests. Hold 8 revoked and ' + (12 - cleared) + ' unverified orders.', null],
          ['Production revision', match ? 'The approved PLM revision matches the MES record.' : 'Shop-floor and product records differ.', !!match],
          ['Recipient ledger', (ledger ? 'Eight receipts resolved. ' : 'Eight await reconciliation. ') + retries + ' retries yield zero extra effects.', !!ledger]
        ],
        formula: 'New release = current approval ∧ matching revision ∧ known recipient history ∧ zero earlier releases.',
        note: 'One indivisible release per order. The PLM/MES gate extends the ERP example. Service includes four prior effects known to the evaluator even when receipts are missing.'
      };
    }
  });

  register({
    id: 'icsnad', section: '10.8', group, short: 'ICS-NAD evidence',
    title: 'What does a traffic alarm authorise?',
    context: 'A flow monitor raises a review request. A separate local policy checks that the proposed response still matches an approved, current operation.',
    exercise: 'Raise the deviation above the alarm threshold, then withdraw approval. Does the score change when the proposed response loses authority?',
    controls: [
      ['Feature 5 deviation', 'scaled', 1, 10, 0.25, 7],
      ['Frozen threshold', 'score', 1, 6, 0.25, 3],
      ['Operation matches', '', 0, 1, 1, 1],
      ['Current approval', '', 0, 1, 1, 0]
    ],
    run([peak, threshold, match, auth]) {
      const deviations = [0.4, 1.1, 0.7, 2.2, peak];
      const top = deviations.slice().sort((a, b) => b - a).slice(0, 3);
      const score = top.reduce((a, b) => a + b, 0) / 3;
      const alert = score > threshold + 1e-10;
      const effect = alert && !!match && !!auth;
      return {
        status: !alert ? 'review' : effect ? 'pass' : 'hold',
        verdict: !alert ? 'No request generated' : effect ? 'Simulated request admitted' : 'Request blocked',
        reason: !alert ? 'The score does not exceed the threshold. No operation is proposed in this exercise.'
          : !match ? 'The proposed operation differs from the approved one. A score cannot authorise the change.'
          : !auth ? 'There is enough evidence for review, but no current permission for a simulated action.'
          : 'The alarm triggered a proposal. Independent checks admit one inert local effect.',
        metrics: [['Flow score', score, ''], ['Threshold', threshold, ''], ['Local effects', effect ? 1 : 0, '']],
        plot: {title: 'Absolute scaled deviations', unit: 'scaled', bars: deviations.map((d, i) => ['Feature ' + (i + 1), d])},
        steps: [
          ['Top three', 'Mean of ' + top.map(x => fix(x)).join(', ') + ' gives ' + fix(score) + '.', null],
          ['Alarm', fix(score) + (alert ? ' exceeds ' : ' does not exceed ') + fix(threshold) + '.', alert],
          ['Authority', (match ? 'Operation matches. ' : 'Operation mismatch. ') + (auth ? 'Approval current.' : 'Approval missing or revoked.'), !!match && !!auth]
        ],
        formula: 'Score = mean of the three largest absolute scaled deviations. Effect = alarm ∧ match ∧ current approval.',
        note: 'Synthetic features illustrate the ICS-NAD comparator. The cut-off is a teaching input. No raw capture is loaded and no network or device is contacted.'
      };
    }
  });

  // Normal CDF via the standard five-coefficient approximation, for nonnegative z.
  function phi(z) {
    if (z === 0) return 0.5;
    const t = 1 / (1 + 0.2316419 * z);
    const poly = t * (0.319381530 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
    return 1 - Math.exp(-z * z / 2) * poly / Math.sqrt(2 * Math.PI);
  }

  register({
    id: 'diagnosis', section: '10.4', group, short: 'Sensor diagnosis',
    title: 'Can a second sensor identify the shift?',
    context: 'A physical change and a primary sensor offset produce identical primary readings. A trusted second channel can separate the two explanations.',
    exercise: 'Try 110 paired readings at the default noise level. Remove the trusted second channel. Why does averaging more primary readings fail?',
    controls: [
      ['Offset b', 'units', 0, 0.8, 0.01, 0.2],
      ['Sensor noise σ', 'units', 0.1, 1, 0.05, 0.45],
      ['Window W', 'pairs', 1, 200, 1, 110],
      ['Trusted second channel', '', 0, 1, 1, 1]
    ],
    run([offset, noise, window, trusted]) {
      const accuracy = n => 100 * phi(offset * Math.sqrt(n) / (2 * Math.SQRT2 * noise));
      const achieved = trusted ? accuracy(window) : 50;
      const pass = achieved >= 95;
      const ns = seq(window + 1, i => i);
      return {
        status: pass ? 'pass' : 'review',
        verdict: pass ? 'Accuracy target reached' : 'Target remains unmet',
        reason: !trusted ? 'Only the primary channel is eligible. Its distribution is identical under the two hypotheses.'
          : !offset ? 'With zero offset the hypotheses coincide, even with a second channel.'
          : 'The Gaussian model gives ' + fix(achieved) + '% expected accuracy at ' + window + ' pairs against a 95% teaching target.',
        metrics: [['Expected accuracy', achieved, '%'], ['Gain', achieved - 50, 'pp'], ['Primary only', 50, '%']],
        plot: {title: 'Diagnostic accuracy by sample count', unit: '%', x: 'Pairs', labels: stamp(ns),
          lines: [[trusted ? 'Paired' : 'If trusted', ns.map(accuracy)], ['Primary only', line(ns, 50)], ['Target', line(ns, 95)]]},
        steps: [
          ['Channel trust', trusted ? 'The difference cancels a shared physical shift.' : 'Only the primary measurement remains usable.', !!trusted],
          ['Decision threshold', trusted ? 'Use the midpoint b/2 = ' + fix(offset / 2, 3) + ' between the two difference means.' : 'No primary-only threshold distinguishes the two mechanisms.', null],
          ['Expected performance', fix(achieved) + '% correct under equal priors and equal costs.', pass]
        ],
        formula: 'Paired accuracy = Φ(b√W / (2√2 σ)). Primary-only accuracy = ½.',
        note: 'Independent Gaussian errors, equal channel noise and a known change window. The curve at zero pairs starts at chance. The target is illustrative.'
      };
    }
  });
})();
