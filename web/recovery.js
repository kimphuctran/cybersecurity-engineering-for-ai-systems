// CyberLab • Recovery exercises. All workloads, timings and probabilities are synthetic.
// The incident names identify the book discussions that motivate the exercises.
(() => {
  const group = 'Recovery';
  const seq = (n, fn) => Array.from({length: n}, (_, i) => fn(i));
  const sum = a => a.reduce((s, x) => s + x, 0);
  const tiny = n => n > 0 && n < 0.01 ? n.toExponential(2) : +n.toFixed(5);

  register({
    id: 'ukraine', section: '13.2', group, short: 'Ukraine',
    title: 'Two clocks for recovery',
    context: 'The Ukraine power case separates service from supervision. In a packaging exercise, a local team can run a limited service before remote control returns.',
    exercise: 'Remove the independent field record. How much service is lost while the remote path is still being checked?',
    controls: [
      ['Line ready', 'h', 1, 24, 1, 4], ['Remote control ready', 'h', 1, 24, 1, 16],
      ['Local capacity', '%', 10, 100, 5, 65], ['Field record verified', '', 0, 1, 1, 1]
    ],
    run([line, remote, cap, record]) {
      const full = Math.max(line, remote);
      const start = record ? line : full;
      const gap = full - start;
      const average = (100 * (24 - full) + gap * cap) / 24;
      const hours = seq(25, i => i);
      return {
        status: gap ? 'review' : 'pass',
        verdict: gap ? 'Local mode first' : 'Joint restart',
        reason: gap ? 'Limited service can start ' + gap + ' h before remote control. Keep changes outside that local scope on hold.'
          : record ? 'The line becomes ready after or alongside remote qualification. No local-only interval is needed.'
          : 'Without the field record, this exercise permits service only after the line and remote path both qualify.',
        metrics: [['Service starts', start, 'h'], ['Control ready', remote, 'h'], ['Day availability', average, '%']],
        plot: {title: 'Service available over day one', unit: '%', x: 'Elapsed hours',
          lines: [['Average to date', hours.map(t => t ? (Math.max(0, t - full) * 100 + Math.max(0, Math.min(t, full) - start) * cap) / t : 0)],
            ['Wait for both', hours.map(t => t ? Math.max(0, t - full) * 100 / t : 0)]], labels: hours.map(String)},
        steps: [
          ['Local evidence', record ? 'A separate field record supports the local team.' : 'The field record is missing. Local-only work is withheld.', !!record],
          ['Reduced service', gap + ' h at ' + cap + '% capacity before both conditions hold.', null],
          ['Full service', 'The later qualification sets the start at hour ' + full + '.', true]
        ],
        formula: 'Day availability = [local hours × local capacity (%) + full hours × 100] / 24',
        note: 'Assume a qualified remote path provides its own measurements. Both milestones persist. The plot gives cumulative service, with zero at the origin by convention.'
      };
    }
  });

  register({
    id: 'triton', section: '13.3', group, short: 'TRITON',
    title: 'When redundancy shares a risk',
    context: 'The TRITON case raises a question about protective independence. Compare two channel models with identical individual risks and different shared dependencies.',
    exercise: 'Increase the channel count. Then remove the shared cause. Which change lowers the joint risk more?',
    controls: [
      ['Channels', 'units', 2, 5, 1, 2], ['Shared cause q', '%', 0, 2, 0.1, 0.5],
      ['Conditional failure ε', '%', 0, 10, 0.5, 1], ['Risk ceiling', '/10k', 1, 150, 1, 10]
    ],
    run([m, qPct, ePct, limit]) {
      const q = qPct / 100, e = ePct / 100, p = q + (1 - q) * e;
      const joint = k => 10000 * (q + (1 - q) * e ** k);
      const independent = k => 10000 * p ** k;
      const values = [1, 2, 3, 4, 5];
      const ok = joint(m) <= limit + 1e-10;
      return {
        status: ok ? 'pass' : 'hold',
        verdict: ok ? 'Within the model ceiling' : 'Risk exceeds the ceiling',
        reason: ok ? 'The mixture meets this illustrative ceiling. The independence of the engineering paths still needs separate evidence.'
          : 10000 * q >= limit ? 'The shared cause alone reaches the ceiling. Adding copies cannot push joint risk below that floor.'
          : 'Residual channel failures plus the shared cause exceed the selected risk ceiling.',
        metrics: [['Joint failures', tiny(joint(m)), '/10k'], ['Independent', tiny(independent(m)), '/10k'], ['Shared floor', tiny(10000 * q), '/10k']],
        plot: {title: 'All channels fail together', unit: 'per 10,000', x: 'Channel count',
          lines: [['Shared cause', values.map(joint)], ['Independent', values.map(independent)], ['Ceiling', values.map(() => limit)]],
          labels: values.map(String)},
        steps: [
          ['Same marginal', 'Each channel fails with probability ' + (p * 100).toFixed(3) + '% in both models.', null],
          ['Common cause', 'The joint rate cannot fall below ' + tiny(10000 * q) + ' per 10,000 demands.', 10000 * q < limit],
          ['Ceiling test', m + ' channels give ' + tiny(joint(m)) + ' per 10,000 against a ceiling of ' + limit + '.', ok]
        ],
        formula: 'P(all fail) = q + (1 − q) εᵐ. The independent model gives [q + (1 − q) ε]ᵐ.',
        note: 'The shared event disables all channels. Otherwise, failures are independent. Rates and ceiling are teaching assumptions, with no measured controller reliability implied.'
      };
    }
  });

  register({
    id: 'solarwinds', section: '13.4', group, short: 'SolarWinds',
    title: 'How far does a disputed build reach?',
    context: 'A signature can accompany a disputed build. Follow the evidence for two fictional edge releases from their production inputs to their destination approvals.',
    exercise: 'Dispute the builder alone, then remove the shared builder dependency. Which approval regains its supporting evidence?',
    controls: [
      ['Builder A disputed', '', 0, 1, 1, 1], ['B shares builder A', '', 0, 1, 1, 1],
      ['Model B disputed', '', 0, 1, 1, 0], ['Configuration A disputed', '', 0, 1, 1, 0]
    ],
    run([badBuild, shared, badModel, badConfig]) {
      // Edges point from an input to each claim that relies on it.
      const edges = {
        builderA: shared ? ['bundleA', 'bundleB'] : ['bundleA'],
        modelB: ['bundleB'], configA: ['testA'],
        bundleA: ['testA'], bundleB: ['testB'],
        testA: ['approvalA'], testB: ['approvalB']
      };
      const affected = new Set();
      function visit(id) {
        if (affected.has(id)) return;
        affected.add(id);
        (edges[id] || []).forEach(visit);
      }
      if (badBuild) visit('builderA');
      if (badModel) visit('modelB');
      if (badConfig) visit('configA');
      const count = kind => ['A', 'B'].filter(k => affected.has(kind + k)).length;
      const approvals = count('approval');
      const inputs = badBuild + badModel + badConfig;
      const row = k => ['Destination ' + k, affected.has('approval' + k) ?
        'An upstream dependency reopens the approval.' : 'No disputed ancestor in this graph.', !affected.has('approval' + k)];
      return {
        status: approvals ? 'review' : 'pass',
        verdict: approvals ? 'Reassess ' + (approvals === 1 ? 'one approval' : 'both approvals') : 'No disputes propagate',
        reason: approvals ? 'Follow each disputed input through the release records. Affected claims need new evidence before they can support deployment.'
          : 'Neither release has a disputed ancestor in this example. Destination authority still needs a current check.',
        metrics: [['Disputed inputs', inputs, ''], ['Records to review', affected.size, ''], ['Approvals affected', approvals, '/2']],
        plot: {title: 'Unique records requiring review', unit: 'records',
          bars: [['Inputs', inputs], ['Bundles', count('bundle')], ['Tests', count('test')], ['Approvals', approvals]]},
        steps: [['Build relation', shared ? 'A and B use builder A.' : 'A and B rely on separate builders.', null], row('A'), row('B')],
        formula: 'Review set = disputed inputs ∪ all downstream claims reachable from them.',
        note: 'Bundles feed tests, which feed approvals. The A configuration enters its test directly. Reachability flags a review obligation without determining whether the output changed.'
      };
    }
  });

  register({
    id: 'fleet', section: '13.5–13.6', group, short: 'Connected fleet',
    title: 'Twelve sites, limited supervision',
    context: 'Two zones share an identity service and an application. Compare a blanket restart with site-by-site admission and supervised local service over 180 minutes.',
    exercise: 'Delay gateway B by 30 minutes. How many supervisors are needed to bring service loss back below 900 site-minutes?',
    controls: [
      ['Supervisors', 'staff', 0, 12, 1, 2], ['Gateway B delay', 'min', 0, 60, 5, 0],
      ['Application ready', 'min', 55, 120, 5, 75], ['Service target', 'min', 60, 160, 5, 90]
    ],
    run([staff, delay, app, target]) {
      const local = seq(12, i => 20 + 5 * i);
      const remote = local.map((t, i) => Math.max(t, 50, app, i < 6 ? 65 : 100 + delay));
      const starts = remote.slice();
      const events = Array.from(new Set(local.concat(remote))).sort((a, b) => a - b);
      let peak = 0;
      for (const t of events) {
        // The half-open interval releases staff at remote qualification.
        let busy = starts.filter((s, i) => s <= t && t < remote[i]).length;
        for (let i = 0; i < starts.length && busy < staff; i++) {
          if (local[i] <= t && t < starts[i]) { starts[i] = t; busy++; }
        }
        peak = Math.max(peak, busy);
      }
      const loss = sum(starts), blanket = 12 * Math.max(...remote), effort = sum(remote) - loss;
      const late = starts.filter(t => t > target).length;
      const times = seq(37, i => 5 * i);
      const losses = arr => times.map(t => sum(arr.map(s => Math.min(s, t))));
      return {
        status: late ? 'review' : 'pass',
        verdict: late ? late + (late === 1 ? ' site misses target' : ' sites miss target') : 'All sites meet target',
        reason: 'Staged service saves ' + (blanket - loss) + ' site-minutes against a blanket restart. Each remote interface waits for all its prerequisites.',
        metrics: [['Service loss', loss, 'site-min'], ['Staff effort', effort, 'min'], ['Availability', 100 * (1 - loss / 2160), '%']],
        plot: {title: 'Cumulative service loss', unit: 'site-min', x: 'Elapsed minutes',
          lines: [['Staged', losses(starts)], ['By site alone', losses(remote)], ['Blanket', losses(remote.map(() => blanket / 12))]],
          labels: times.map(String)},
        steps: [
          ['Remote gates', 'Identity at 50 min, application at ' + app + ' min, gateways at 65 and ' + (100 + delay) + ' min.', true],
          ['Peak staffing', peak + ' of ' + staff + ' supervisors used simultaneously. Each local site needs one.', peak <= staff],
          ['Planning target', (12 - late) + ' of 12 sites resume within ' + target + ' min. Unsupported remote time is zero.', late === 0]
        ],
        formula: 'Remote start = max(local, identity, application, gateway). Service loss = sum of site start times.',
        note: 'Local checks finish every 5 min from 20 to 75. Staff move in readiness order. The middle curve waits for each remote path. Qualifications persist throughout this exercise.'
      };
    }
  });

  register({
    id: 'clorox', section: '13.7', group, short: 'Clorox',
    title: 'Which orders can resume?',
    context: 'The Clorox discussion motivates a separate ERP exercise from §11.9. A warehouse receives 120 requests for 100 genuine orders. Eight receipts need reconciliation.',
    exercise: 'Withhold the eight receipts. Raise the reconciliation fee. When does freezing all new orders cost less than the restricted restart?',
    controls: [
      ['Prior history available', '', 0, 1, 1, 1], ['Unserved order', '€', 5, 100, 5, 30],
      ['Duplicate effect', '€', 10, 200, 10, 90], ['Reconciliation fee', '€', 0, 300, 2, 6]
    ],
    run([known, late, duplicate, fee]) {
      // Four uncertain orders were already served. Unknown history withholds the other four.
      const valid = 4 + 72 + 4 * known;
      const controls = 120 + 8 * fee;
      const cost = late * (100 - valid) + controls;
      const freeze = late * 96;
      const unchecked = late * 20 + 180 * 32 + duplicate * 12;
      const checks = late * 20 + duplicate * 12 + 120;
      return {
        status: known && cost <= freeze ? 'pass' : 'review',
        verdict: !known ? 'Hold ambiguous requests' : cost > freeze ? 'Review continuity cost' : 'Reconciled release',
        reason: !known ? 'Eight receipts are unavailable. Four past releases still count as fulfilled. No ambiguous request is repeated.'
          : 'The ledger confirms four earlier releases and clears four new ones. Unverified data or revoked authority still blocks 20 orders.',
        metrics: [['Valid service', valid, '/100'], ['Control cost', controls, '€'], ['Shift cost', cost, '€']],
        plot: {title: 'One simulated shift by policy', unit: '€',
          bars: [['Freeze', freeze], ['Unchecked', unchecked], ['Checks only', checks], ['Reconciled', cost]]},
        steps: [
          ['Release evidence', '72 ready orders and 4 prior releases. ' + (known ? 'Four more are cleared.' : 'Four more remain unserved.'), !!known],
          ['Uniqueness', 'The restricted policy has zero extra releases. Checks alone repeat 12.', true],
          ['Cost comparison', 'Freeze costs €' + freeze + '. Restricted restart costs €' + cost + '.', cost <= freeze]
        ],
        formula: 'Cost = missed orders × penalty + €180 × prohibited first effects + repeat costs + control costs.',
        note: 'Synthetic euros, unrelated to reported company expenses. Checks cost €1 per request. Reconciliation covers eight attempts. The two middle policies violate the rules.'
      };
    }
  });

  register({
    id: 'saint-gobain', section: '2.8', group, short: 'Saint-Gobain',
    title: 'What can a factory trace?',
    context: 'After isolation, separate teams recover schedules, material records and traceability records. All three cover the same pool of 100 batches, but their overlap is unknown.',
    exercise: 'Increase the traceability count. Can you guarantee coverage for the target number of batches from the three counts alone?',
    controls: [
      ['Scheduled', 'batches', 0, 100, 1, 90], ['Materials verified', 'batches', 0, 100, 1, 83],
      ['Traceable', 'batches', 0, 100, 1, 72], ['Target', 'batches', 1, 100, 1, 60]
    ],
    run([s, m, t, target]) {
      const lower = Math.max(0, s + m + t - 200);
      const upper = Math.min(s, m, t);
      const enough = lower >= target, impossible = upper < target;
      return {
        status: enough ? 'pass' : impossible ? 'hold' : 'review',
        verdict: enough ? 'Coverage guaranteed' : impossible ? 'Insufficient coverage' : 'Match batch identities',
        reason: enough ? 'Even the smallest feasible overlap meets the volume target. Check individual batch identities before any release.'
          : impossible ? 'The smallest record set rules out the target even if every one of its batches has the other two records.'
          : 'The counts permit both a shortfall and a match. Compare batch identifiers to establish the actual overlap.',
        metrics: [['Guaranteed', lower, ''], ['Possible', upper, ''], ['Target', target, '']],
        plot: {title: 'Batches with all three records', unit: 'batches',
          bars: [['Lower bound', lower], ['Target', target], ['Upper bound', upper]]},
        steps: [
          ['Missing records', (300 - s - m - t) + ' gaps spread across up to ' + (100 - lower) + ' batches.', null],
          ['Best overlap', 'At most ' + upper + ' batches have all three records.', !impossible],
          ['Worst overlap', 'At least ' + lower + ' have all records. The planning target is ' + target + '.', enough]
        ],
        formula: 'max(0, S + M + T − 200) ≤ batches in all three sets ≤ min(S, M, T)',
        note: 'This invented workload uses exact set bounds without assuming independence. Coverage is a planning check. Production approval remains a separate decision.'
      };
    }
  });

  register({
    id: 'hydro', section: '2.8', group, short: 'Norsk Hydro',
    title: 'Can the manual shift keep up?',
    context: 'Manual fallback depends on qualified staff, tested instruments and demonstrated procedures. Check the workload of a fictional production cell over a six-hour shift.',
    exercise: 'Add an operator, then remove the fallback qualification. Which changes alter nominal capacity and which change admissible output?',
    controls: [
      ['Trained operators', 'staff', 1, 8, 1, 3], ['Minutes per batch', 'min', 5, 50, 1, 18],
      ['Batch demand', 'per hour', 1, 24, 1, 12], ['Fallback qualified', '', 0, 1, 1, 1]
    ],
    run([staff, time, demand, ready]) {
      const h = seq(7, i => i);
      const need = h.map(t => t * demand);
      const capacity = h.map(t => staff * Math.floor(60 * t / time));
      const served = need.map((v, i) => ready ? Math.min(v, capacity[i]) : 0);
      const shortage = need[6] - served[6];
      return {
        status: !ready ? 'hold' : shortage ? 'review' : 'pass',
        verdict: !ready ? 'Fallback unqualified' : shortage ? 'Shift exceeds capacity' : 'Shift volume covered',
        reason: !ready ? 'Staff time alone cannot qualify manual work. Without an accepted rehearsal and instruments the model admits no manual output.'
          : shortage ? shortage + ' batches remain at the end of the shift. The recorded manual cycle is too slow for this demand.'
          : 'The six-hour shift can cover the volume with the assumed cycle time and fallback qualification.',
        metrics: [['Nominal capacity', capacity[6], ''], ['Served', served[6], ''], ['Backlog', shortage, '']],
        plot: {title: 'Cumulative shift workload', unit: 'batches', x: 'Shift hours',
          lines: [['Demand', need], ['Served', served], ['Capacity', capacity]], labels: h.map(String)},
        steps: [
          ['Qualification', ready ? 'The rehearsal and instrument checks passed.' : 'The fallback lacks a complete qualification record.', !!ready],
          ['Time budget', 'Each operator can finish ' + Math.floor(360 / time) + ' batches in 360 minutes.', null],
          ['Shift coverage', served[6] + ' out of ' + need[6] + ' batches completed.', shortage === 0]
        ],
        formula: 'Capacity at hour h = operators × floor(60h / cycle minutes). Unqualified output = 0.',
        note: 'All batches are available from the start. Hourly demand marks cumulative targets. Independent operators work continuously. These are illustrative production values.'
      };
    }
  });

  register({
    id: 'jlr', section: '2.8', group, short: 'Jaguar Land Rover',
    title: 'Rehearse a controlled restart',
    context: 'The Jaguar Land Rover shutdown motivates a staged restart exercise. Four fictional production cells must each pass a trial before a shared dispatch service can resume.',
    exercise: 'Make dispatch ready earlier. Now repeat one failed trial. Which dependency sets the earliest joint restart?',
    controls: [
      ['Containment review', 'h', 1, 12, 1, 3], ['Trial per cell', 'h', 1, 6, 1, 2],
      ['Dispatch ready', 'h', 1, 36, 1, 14], ['Repeat one trial', '', 0, 1, 1, 1]
    ],
    run([review, trial, dispatch, retry]) {
      const completion = review + (4 + retry) * trial;
      const restart = Math.max(completion, dispatch);
      const slack = 16 - restart;
      const binding = dispatch === completion ? 'Both paths finish together.' : dispatch > completion ?
        'Dispatch is the last dependency to qualify.' : 'The final cell trial sets the restart time.';
      return {
        status: slack >= 0 ? 'pass' : 'review',
        verdict: slack >= 0 ? 'Within the restart window' : 'Reschedule restart',
        reason: binding + ' ' + (slack >= 0 ? 'The 16-hour planning window is met.' : 'The plan exceeds the window by ' + (-slack) + ' h.'),
        metrics: [['Cells ready', completion, 'h'], ['Joint restart', restart, 'h'], ['Time margin', slack, 'h']],
        plot: {title: 'Milestones after shutdown', unit: 'hours',
          bars: [['Review', review], ['Cell trials', completion], ['Dispatch', dispatch], ['Target', 16]]},
        steps: [
          ['Sequential trials', (4 + retry) + ' trials take ' + ((4 + retry) * trial) + ' hours after the review.', null],
          ['Parallel path', 'Dispatch qualifies at hour ' + dispatch + '. ' + binding, null],
          ['Joint window', 'Both paths qualify by hour ' + restart + '. The target is hour 16.', slack >= 0]
        ],
        formula: 'Joint restart = max(dispatch ready, review time + number of trials × trial duration).',
        note: 'Assume all required trials eventually pass and dispatch is checked in parallel. The 16-hour target and all timings belong only to this planning exercise.'
      };
    }
  });
})();
