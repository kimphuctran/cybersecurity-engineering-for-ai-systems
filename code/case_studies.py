"""Inert recovery-planning examples for Chapter 13.

All times and component probabilities are specified synthetic inputs, not incident
measurements. No controller, network service, credential, or external API is used.
Run from the project root: python code/case_studies.py
"""
from __future__ import annotations
import csv
import json
import math
import unittest
from dataclasses import dataclass
from pathlib import Path
from typing import Iterable

ROOT = Path(__file__).resolve().parents[1]

@dataclass(frozen=True)
class Site:
    name: str
    zone: str
    local_ready: float
    remote_ready: float


def validate(sites: Iterable[Site], horizon: float) -> list[Site]:
    result = list(sites)
    if not result or not math.isfinite(horizon) or horizon <= 0:
        raise ValueError('Nonempty sites and a finite positive horizon are required.')
    if len({s.name for s in result}) != len(result):
        raise ValueError('Site names must be unique.')
    for s in result:
        if (not math.isfinite(s.local_ready) or not math.isfinite(s.remote_ready)
                or s.local_ready < 0 or s.remote_ready < s.local_ready):
            raise ValueError('Readiness times must satisfy 0 <= local <= remote.')
    return result


def make_sites(extra_gateway_delay: float = 0.0) -> list[Site]:
    if not math.isfinite(extra_gateway_delay) or extra_gateway_delay < 0:
        raise ValueError('Additional gateway delay must be finite and nonnegative.')
    sites = []
    for i in range(12):
        zone = 'A' if i < 6 else 'B'
        local = 20.0 + 5.0 * i
        identity = 50.0
        artifact = 75.0
        gateway = 65.0 if zone == 'A' else 100.0 + extra_gateway_delay
        sites.append(Site(f'S{i+1:02d}', zone, local,
                          max(local, identity, artifact, gateway)))
    return sites


def staged_starts(sites: list[Site], supervisors: int) -> dict[str, float]:
    """Event-driven FIFO admission to separately qualified local operation.

    A local session consumes one supervisor until that site's remote readiness.
    At each event, remote-ready sites release staff before new admissions. Staff
    constraints concern simultaneous qualified-local sessions, not field repair.
    """
    validate(sites, 1.0)
    if type(supervisors) is not int or supervisors < 0:
        raise ValueError('Supervisor count must be a nonnegative integer.')
    starts: dict[str, float] = {}
    active: set[str] = set()
    by_name = {s.name: s for s in sites}
    events = sorted({t for s in sites for t in (s.local_ready, s.remote_ready)})
    for t in events:
        active = {name for name in active if by_name[name].remote_ready > t}
        for s in sites:
            if s.remote_ready <= t and s.name not in starts:
                starts[s.name] = s.remote_ready
        waiting = sorted((s for s in sites if s.name not in starts
                          and s.local_ready <= t < s.remote_ready),
                         key=lambda s: (s.local_ready, s.name))
        for s in waiting[:max(0, supervisors-len(active))]:
            starts[s.name] = t
            active.add(s.name)
        if len(active) > supervisors:
            raise AssertionError('Supervisor capacity violated.')
    if len(starts) != len(sites):
        raise AssertionError('Not all sites received a start time.')
    return starts


def evaluate(sites: list[Site], policy: str, supervisors: int = 2,
             horizon: float = 180.0, deadline: float = 90.0) -> tuple[dict, list[dict]]:
    sites = validate(sites, horizon)
    if not math.isfinite(deadline) or deadline < 0:
        raise ValueError('Deadline must be finite and nonnegative.')
    if policy == 'immediate':
        starts = {s.name: s.local_ready for s in sites}
        remote = dict(starts)
    elif policy == 'blanket':
        ready = max(s.remote_ready for s in sites)
        starts = {s.name: ready for s in sites}
        remote = dict(starts)
    elif policy == 'staged':
        starts = staged_starts(sites, supervisors)
        remote = {s.name: s.remote_ready for s in sites}
    else:
        raise ValueError('Unknown policy.')
    details = []
    for s in sites:
        # Restrict both integrals to [0, horizon].
        loss = min(starts[s.name], horizon)
        exposure = max(0.0, min(s.remote_ready, horizon)-min(remote[s.name], horizon))
        staff = max(0.0, min(s.remote_ready, horizon)-min(starts[s.name], horizon)) if policy == 'staged' else 0.0
        details.append({'site': s.name, 'zone': s.zone,
                        'local_ready_min': s.local_ready,
                        'remote_ready_min': s.remote_ready,
                        'service_start_min': starts[s.name],
                        'remote_start_min': remote[s.name],
                        'service_loss_site_min': loss,
                        'unqualified_remote_site_min': exposure,
                        'supervisor_min': staff})
    loss = sum(d['service_loss_site_min'] for d in details)
    summary = {'policy': policy, 'supervisors': supervisors if policy == 'staged' else 0,
               'horizon_min': horizon, 'service_loss_site_min': loss,
               'availability_fraction': 1.0-loss/(len(sites)*horizon),
               'unqualified_remote_site_min': sum(d['unqualified_remote_site_min'] for d in details),
               'supervisor_min': sum(d['supervisor_min'] for d in details),
               'sites_started_after_90_min': sum(starts[s.name] > deadline for s in sites)}
    return summary, details


def common_cause(q: float, epsilon: float, channels: int) -> float:
    if not 0 <= q <= 1 or not 0 <= epsilon <= 1 or type(channels) is not int or channels < 1:
        raise ValueError('Probability parameters and positive integer channels required.')
    return q + (1-q)*epsilon**channels


def write_csv(path: Path, rows: list[dict]) -> None:
    with path.open('w', newline='', encoding='utf-8') as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0]))
        w.writeheader(); w.writerows(rows)


class CaseStudyTests(unittest.TestCase):
    def test_readiness_order(self):
        self.assertTrue(all(s.remote_ready >= s.local_ready for s in make_sites()))
    def test_invalid_site(self):
        with self.assertRaises(ValueError): evaluate([Site('a','A',2,1)],'staged')
    def test_nonfinite(self):
        with self.assertRaises(ValueError): evaluate([Site('a','A',float('nan'),1)],'staged')
    def test_duplicate(self):
        with self.assertRaises(ValueError): evaluate([Site('a','A',0,1)]*2,'staged')
    def test_bad_staff(self):
        with self.assertRaises(ValueError): staged_starts(make_sites(),True)
    def test_bad_policy(self):
        with self.assertRaises(ValueError): evaluate(make_sites(),'other')
    def test_zero_staff(self):
        sites=make_sites(); starts=staged_starts(sites,0)
        self.assertTrue(all(starts[s.name] == s.remote_ready for s in sites))
    def test_unlimited_staff(self):
        sites=make_sites(); starts=staged_starts(sites,12)
        self.assertTrue(all(starts[s.name] == s.local_ready for s in sites))
    def test_no_early_start(self):
        for b in range(13):
            sites=make_sites(); starts=staged_starts(sites,b)
            self.assertTrue(all(s.local_ready <= starts[s.name] <= s.remote_ready for s in sites))
    def test_staff_capacity(self):
        sites=make_sites()
        for b in range(13):
            starts=staged_starts(sites,b)
            times=sorted({0.0,*starts.values(),*(s.remote_ready for s in sites)})
            for a,c in zip(times,times[1:]):
                t=(a+c)/2
                self.assertLessEqual(sum(starts[s.name] <= t < s.remote_ready for s in sites),b)
    def test_staged_no_unqualified_remote(self):
        for b in range(13): self.assertEqual(evaluate(make_sites(),'staged',b)[0]['unqualified_remote_site_min'],0)
    def test_fixed_metrics(self):
        a,_=evaluate(make_sites(),'immediate'); z,_=evaluate(make_sites(),'blanket')
        self.assertEqual(a['service_loss_site_min'],570)
        self.assertEqual(a['unqualified_remote_site_min'],480)
        self.assertEqual(z['service_loss_site_min'],1200)
    def test_short_horizon(self):
        a,_=evaluate(make_sites(),'immediate',horizon=10)
        self.assertEqual(a['availability_fraction'],0)
        self.assertEqual(a['unqualified_remote_site_min'],0)
    def test_common_cause_endpoints(self):
        self.assertEqual(common_cause(0,.1,2),.1**2)
        self.assertEqual(common_cause(1,.1,2),1)
    def test_common_cause_marginal(self):
        self.assertAlmostEqual(common_cause(.005,.01,1),.01495)
    def test_common_cause_joint(self):
        self.assertAlmostEqual(common_cause(.005,.01,2),.0050995)
    def test_monotone_staff_in_fixture(self):
        vals=[evaluate(make_sites(),'staged',b)[0]['service_loss_site_min'] for b in range(13)]
        self.assertTrue(all(a>=b for a,b in zip(vals,vals[1:])))
    def test_permutation_determinism(self):
        sites=make_sites(); self.assertEqual(staged_starts(sites,2),staged_starts(list(reversed(sites)),2))


def main() -> None:
    out=ROOT/'results'/'case_studies';out.mkdir(parents=True,exist_ok=True)
    sites=make_sites()
    summaries=[]; details=[]
    for policy in ('immediate','blanket','staged'):
        summary,rows=evaluate(sites,policy)
        summaries.append(summary); details.extend({'policy':policy,**r} for r in rows)
    write_csv(out/'policy_summary.csv',summaries)
    write_csv(out/'site_recovery.csv',details)
    sensitivity=[]
    for delay in (0.0,30.0,60.0):
        for b in (0,1,2,4,12):
            summary,_=evaluate(make_sites(delay),'staged',b)
            sensitivity.append({'extra_zone_B_delay_min':delay,**summary})
    write_csv(out/'staffing_sensitivity.csv',sensitivity)
    joint=[]
    for q in (0.0,.001,.005):
        for m in (1,2,3):
            marginal=common_cause(q,.01,1)
            joint.append({'common_cause_probability':q,'conditional_channel_probability':.01,
                          'channels':m,'marginal_probability':marginal,
                          'joint_probability':common_cause(q,.01,m),
                          'independence_with_same_marginals':marginal**m})
    write_csv(out/'common_cause.csv',joint)
    with (out/'tests.txt').open('w') as f:
        result=unittest.TextTestRunner(stream=f,verbosity=2).run(unittest.defaultTestLoader.loadTestsFromTestCase(CaseStudyTests))
    report={'data_origin':'Synthetic fixed inputs; no incident measurements',
            'tests_run':result.testsRun,'failures':len(result.failures),'errors':len(result.errors),
            'sites':len(sites),'staffing_cases':len(sensitivity),'policy_cases':len(summaries)}
    (out/'execution.json').write_text(json.dumps(report,indent=2)+'\n')
    print(json.dumps(report,indent=2))
    if not result.wasSuccessful(): raise SystemExit(1)

if __name__=='__main__': main()
