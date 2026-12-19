// CyberLab • Learning and interpretable decisions.
// All incident values are teaching fixtures. No request reaches a real asset.
(() => {
  'use strict';
  const f = (x, digits = 2) => (Math.abs(x) < 0.5 * 10 ** -digits ? 0 : x).toFixed(digits);
  const group = 'Learning';

  register({
    id: 'xai', section: '4.5', group, short: 'XAI by design',
    title: 'What drove the cooling alert?',
    context: 'A cold room is warming under load. This additive monitor displays the exact contribution of each measured concept to its score.',
    exercise: 'Set the temperature excess to zero. Can the other terms alone reach the default review threshold?',
    controls: [
      ['Temperature excess', '°C', 0, 4, 0.1, 3.2],
      ['Flow deficit', '%', 0, 40, 1, 20],
      ['Missing frames', 'of 10', 0, 10, 1, 4],
      ['Review threshold', 'pts', 30, 95, 1, 65]
    ],
    run([temp, flow, gaps, limit]) {
      // Values above the current load reference, below target flow and missing in a ten-frame window.
      const terms = [['Baseline', 10], ['Heat', 50 * temp / 4], ['Flow', 25 * flow / 40], ['Gaps', 15 * gaps / 10]];
      const score = terms.reduce((a, [, value]) => a + value, 0);
      const review = score >= limit - 1e-10;
      const noHeat = score - terms[1][1];
      return {
        status: review ? 'review' : 'pass',
        verdict: review ? 'Request operator review' : 'Continue monitoring',
        reason: review
          ? 'The score reaches the review line. Check the process and sensor records before attributing a cause.'
          : 'The score is below the review line. Independent protection remains active.',
        metrics: [['Alert score', score, 'pts'], ['Review line', limit, 'pts'], ['Score − line', score - limit, 'pts']],
        plot: {title: 'How the score adds up', unit: 'pts', bars: terms},
        steps: [
          ['Normalise inputs', 'Heat ' + f(temp / 4) + ' · Flow ' + f(flow / 40) + ' · Missing frames ' + f(gaps / 10), null],
          ['Add contributions', terms.map(t => f(t[1])).join(' + ') + ' = ' + f(score) + ' points', null],
          ['Remove heat term', 'The score would be ' + f(noHeat) + ' points with the other inputs fixed.', null]
        ],
        formula: 'Score = 10 + 50 × (excess / 4) + 25 × (deficit / 40) + 15 × (missing / 10)',
        note: 'Excess is relative to expected temperature at this load. Deficit is relative to target flow. The weights and ranges are illustrative. A score is not a probability.'
      };
    }
  });

  register({
    id: 'fidelity', section: '4.4', group, short: 'Explanation audit',
    title: 'Can the score hide a change?',
    context: 'Heat and communication irregularity share equal weight. Exchange their values while the displayed explanation stays fixed. The score remains 0.50.',
    exercise: 'Change the heat share from 20% to 80%. Is the displayed explanation still faithful? Then match the display to the current reading.',
    controls: [
      ['Heat share', '%', 0, 100, 1, 20],
      ['Displayed heat share', '%', 0, 100, 1, 20],
      ['Grant current', '', 0, 1, 1, 1],
      ['Request matches', '', 0, 1, 1, 1]
    ],
    run([current, shown, grant, matching]) {
      const c = current / 100, d = shown / 100;
      const score = 0.5 * c + 0.5 * (1 - c);
      const distance = (a, b) => Math.hypot(a - b, (1 - a) - (1 - b));
      const fit = distance(d, c), drift = distance(d, 0.8);
      const faithful = fit <= 1e-12, stable = drift <= 0.5, permission = Boolean(grant && matching);
      const status = !faithful || !permission ? 'hold' : stable ? 'pass' : 'review';
      const reasons = [];
      if (!faithful) reasons.push('The display disagrees with the model.');
      if (!grant) reasons.push('The grant is stale.');
      if (!matching) reasons.push('The request differs from the grant.');
      if (faithful && !stable) reasons.push('The explanation has drifted.');
      return {
        status,
        verdict: status === 'hold' ? 'Withhold advisory' : stable ? 'Accept advisory' : 'Reassess the change',
        reason: reasons.join(' ') || 'The display matches the recomputed explanation, stays within the review limit and carries current approval.',
        metrics: [['Model score', f(score), ''], ['Display error', f(fit, 4), ''], ['Reference shift', f(drift, 4), '']],
        plot: {title: 'Share assigned to heat', unit: '%', bars: [['Reference', 80], ['Recomputed', current], ['Displayed', shown]]},
        steps: [
          ['Display fidelity', 'Distance to the recomputed pair is ' + f(fit, 4) + ' (tolerance 10⁻¹²).', faithful],
          ['Reference check', 'Distance to the 80/20 split is ' + f(drift, 4) + ' (limit 0.50).', stable],
          ['Permission', (grant ? 'Current' : 'Expired') + ' grant · ' + (matching ? 'same' : 'different') + ' request · scope and physical checks pass.', permission]
        ],
        formula: 'Score = ½[heat + (1 − heat)]  ·  Distance between two shares a and b = √2 × |a − b|',
        note: 'Shares are fractions in the formula. This controlled swap tests the display against a known calculation. A review does not change the plant.'
      };
    }
  });

  register({
    id: 'hclm', section: '8.7', group, short: 'HCLM update',
    title: 'Which learning step preserves the fault signal?',
    context: 'Human-Centered Learning Mechanics (HCLM) makes the proposed update inspectable. An engineer sets a minimum response to a unit fault before training.',
    exercise: 'Lower β until the candidate meets the response floor. Reset β and try a smaller step. Which change preserves more of the signal?',
    controls: [
      ['Information weight β', '', -1, 1, 0.05, 0.45],
      ['Risk weight λ', '', 0, 2, 0.05, 0.6],
      ['Step size η', '', 0.05, 1, 0.05, 0.5],
      ['Response floor', '', 0.5, 1, 0.05, 0.75]
    ],
    run([beta, lambda, rate, floor]) {
      // z = θx with unit sample variance in x. A positive β favours a smaller log-volume.
      const loss = t => (t - 0.5) ** 2 / 2;
      const energy = t => loss(t) + beta * Math.log(t * t + 0.25) / 2 +
        0.1 * t * t / 2 + lambda * (t - 1.5) ** 2 / 2;
      const initial = 1;
      const derivatives = [
        ['Task', initial - 0.5],
        ['Information', beta * initial / (initial ** 2 + 0.25)],
        ['Structure', 0.1 * initial],
        ['Risk', lambda * (initial - 1.5)]
      ];
      const changes = derivatives.map(([term, value]) => [term, -rate * value]);
      const move = changes.reduce((acc, [, value]) => acc + value, 0);
      const candidate = initial + move;
      const progress = loss(initial) - loss(candidate);
      const decrease = energy(initial) - energy(candidate);
      const taskOK = progress > 1e-12, objectiveOK = decrease > 1e-12, protectedOK = candidate >= floor - 1e-12;
      const eligible = taskOK && objectiveOK && protectedOK;
      return {
        status: eligible ? 'pass' : 'hold',
        verdict: eligible ? 'Advance to calibration' : 'Keep the current gain',
        reason: !protectedOK ? 'The candidate would attenuate the protected signal below the human-set floor.'
          : !taskOK ? 'The candidate fails the strict task improvement test.'
          : !objectiveOK ? 'The full objective fails to decrease at the proposed step size.'
          : 'Both losses decrease and the unit fault remains visible above or at the floor. Release still requires separate approval.',
        metrics: [['Proposed gain', f(candidate, 3), ''], ['Response floor', f(floor), ''], ['Retained gain', f(eligible ? candidate : initial, 3), '']],
        plot: {title: 'Signed contributions to the HCLM step', unit: 'Δθ', bars: [...changes, ['Net step', move]]},
        steps: [
          ['Task loss', f(loss(initial), 4) + ' → ' + f(loss(candidate), 4) + ' · target gain 0.50', taskOK],
          ['Full objective', f(energy(initial), 4) + ' → ' + f(energy(candidate), 4) + ' · must decrease', objectiveOK],
          ['Protected response', 'Unit fault × ' + f(candidate, 3) + ' gives a margin of ' + f(candidate - floor, 3) + '.', protectedOK]
        ],
        formula: '2F(θ) = (θ − 0.5)² + β ln(θ² + 0.25) + 0.1θ² + λ(θ − 1.5)²  ·  θ′ = 1 − η F′(1)',
        note: 'Scalar teaching model with unit input variance. Gain θ scales the signal. Log-volume measures spread. The risk term favours gain 1.5 and the floor is a separate constraint.'
      };
    }
  });

  register({
    id: 'promotion', section: '9.6', group, short: 'Governed action',
    title: 'Does a feasible setting have permission?',
    context: 'A cooling model proposes the closest permitted setting to its target. An operator must check the model release, the exact grant and the evidence at execution.',
    exercise: 'Age the measurement by two more seconds. Then reset it and revoke the grant. Which check changes while the proposal stays fixed?',
    controls: [
      ['Preferred setting', '°C', 2, 8, 0.1, 8],
      ['Reading age', 's', 0, 10, 1, 2],
      ['Model release approved', '', 0, 1, 1, 1],
      ['Exact grant valid', '', 0, 1, 1, 1]
    ],
    run([target, age, approved, grant]) {
      const proposed = Math.max(3, Math.min(5, target));
      const upper = elapsed => (780 + 5 * (elapsed + 2)) / 100;
      const bound = upper(age), thermal = bound <= 8;
      const times = Array.from({length: 11}, (_, i) => i);
      const admitted = Boolean(approved && grant && thermal);
      const blockers = [];
      if (!approved) blockers.push('model approval missing');
      if (!grant) blockers.push('no valid grant for this setting');
      if (!thermal) blockers.push('temperature bound above 8 °C');
      return {
        status: admitted ? 'pass' : 'hold',
        verdict: admitted ? 'Admit simulated request' : 'Withhold the request',
        reason: admitted ? 'All three checks pass for the proposed setting in this simulated transaction.'
          : 'Request blocked — ' + blockers.join(' · ') + '.',
        metrics: [['Proposal', proposed, '°C'], ['Upper bound', bound, '°C'], ['Headroom', 8 - bound, '°C']],
        plot: {title: 'Temperature bound by reading age', unit: '°C', x: 'Reading age (s)',
          lines: [['Upper bound', times.map(upper)], ['Limit', times.map(() => 8)]], labels: times.map(String)},
        steps: [
          ['Model promotion', approved ? 'Calibration accepted and release approved.' : 'No approved calibration and release record.', Boolean(approved)],
          ['Exact operation', (grant ? 'Valid' : 'Missing or expired') + ' grant for the proposed ' + f(proposed) + ' °C setting.', Boolean(grant)],
          ['Physical evidence', '7.60 + 0.20 + 0.05 × (' + age + ' + 2) = ' + f(bound) + ' °C · maximum 8.00 °C', thermal]
        ],
        formula: 'Proposal = min(5, max(3, target))  ·  Upper bound = reading + error + warming rate × (age + delay)',
        note: 'This example assumes a 2 s delay and a warming bound of 0.05 °C/s. The setting is distinct from the estimated temperature. No command leaves the exercise.'
      };
    }
  });

  register({
    id: 'federation', section: '2.5', group, short: 'Federated learning',
    title: 'Whose data shapes the shared correction?',
    context: 'Two sites estimate different temperature offsets. A coordinator receives local means and sample counts. A pooled correction can increase error at one site.',
    exercise: 'Move the sample share of site A towards 50%. Does the worst local error fall as the pooled estimate moves away from A?',
    controls: [
      ['Site A offset', '°C', -2, 2, 0.1, 1.2],
      ['Site B offset', '°C', -2, 2, 0.1, -0.4],
      ['Site A sample share', '%', 5, 95, 5, 85],
      ['Local error limit', '°C', 0.1, 2, 0.05, 0.9]
    ],
    run([a, b, weight, cap]) {
      const w = weight / 100;
      const pooled = w * a + (1 - w) * b;
      const errors = [Math.abs(a - pooled), Math.abs(b - pooled)];
      const valid = errors.map(e => e <= cap + 1e-10);
      const feasible = Math.abs(a - b) <= 2 * cap + 1e-10;
      const ok = valid.every(Boolean);
      return {
        status: ok ? 'pass' : feasible ? 'review' : 'hold',
        verdict: ok ? 'Both sites within limit' : feasible ? 'Reassess the shared offset' : 'No common offset fits',
        reason: ok ? 'Both sites meet the local bias bound on these inputs. Check the new calibration before release.'
          : feasible ? 'The weighted mean misses a site limit. The midpoint satisfies both bounds in this example.'
          : 'The site offsets are more than two error limits apart. No single offset can satisfy both sites.',
        metrics: [['Shared offset', pooled, '°C'], ['Worst local error', Math.max(...errors), '°C'], ['Best worst error', Math.abs(a-b)/2, '°C']],
        plot: {title: 'Absolute residual bias by site', unit: '°C', bars: [['A before', Math.abs(a)], ['A after', errors[0]], ['B before', Math.abs(b)], ['B after', errors[1]], ['Limit', cap]]},
        steps: [
          ['Federated mean', weight + '% × ' + f(a) + ' + ' + (100-weight) + '% × ' + f(b) + ' = ' + f(pooled, 3) + ' °C', null],
          ...errors.map((e, i) => ['Site ' + (i ? 'B' : 'A'), 'Residual bias magnitude ' + f(e, 3) + ' °C · limit ' + f(cap) + ' °C', valid[i]])
        ],
        formula: 'Shared offset = wA + (1 − w)B  ·  Smallest possible worst error = |A − B| / 2',
        note: 'This one-round calculation compares mean biases. A site can differ because of its operating conditions. Sharing local estimates alone does not guarantee privacy.'
      };
    }
  });
})();
