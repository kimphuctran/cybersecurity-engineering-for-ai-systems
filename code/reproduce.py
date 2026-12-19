"""Numerical laboratory for Cybersecurity Engineering of AI Systems in Industrial Applications.

Generate synthetic episodes and evaluate an inert local authorization store.
Run with --out to write results to a chosen directory.
"""
from __future__ import annotations
from dataclasses import dataclass, asdict, replace
from pathlib import Path
import argparse, hashlib, io, itertools, json, math, platform, sqlite3, tempfile, unittest
from concurrent.futures import ThreadPoolExecutor
import numpy as np
import pandas as pd
from scipy.stats import norm, beta, binom
from cold_chain_deadline import run as run_cold, Scenario, continuous_alarm_time, threshold_time, sampled_alarm_time

ROOT = Path(__file__).resolve().parents[1]
@dataclass(frozen=True)
class Config:
    seed: int = 20261013
    calibration_episodes: int = 3999
    test_episodes: int = 6000
    horizon: int = 240
    change_time: int = 81
    nominal_rho: float = 0.35
    ewma_weight: float = 0.2
    cusum_reference: float = 0.5
    episode_alpha: float = 0.05

def validate_config(c):
    if not (-1 < c.nominal_rho < 1 and 0 < c.ewma_weight <= 1 and 0 < c.episode_alpha < 1):
        raise ValueError('Invalid model/calibration parameters')
    if min(c.calibration_episodes, c.test_episodes, c.horizon) < 1 or not 1 <= c.change_time <= c.horizon:
        raise ValueError('Invalid episode sizes')

def rank_threshold(values, alpha):
    a = np.asarray(values, dtype=float)
    if a.ndim != 1 or a.size == 0 or not np.isfinite(a).all() or not 0 < alpha < 1:
        raise ValueError('Finite nonempty one-dimensional calibration scores and alpha in (0,1) required')
    k = math.ceil((a.size + 1) * (1 - alpha))
    return (math.inf if k > a.size else float(np.partition(a, k - 1)[k - 1])), k

def wilson(k, n, confidence=0.95):
    if n <= 0 or not 0 <= k <= n or not 0 < confidence < 1:
        raise ValueError('Invalid count/exposure')
    z = norm.ppf((1 + confidence) / 2)
    phat, den = k / n, 1 + z*z/n
    center = (phat + z*z/(2*n))/den
    half = z * math.sqrt(phat*(1-phat)/n + z*z/(4*n*n))/den
    return max(0., center-half), min(1., center+half)

def episodes(rng, n, c, scenario):
    rho = 0.8 if scenario == 'Dependence stress' else c.nominal_rho
    burn = 300
    if scenario == 'Tail stress':
        noise = rng.standard_t(5, size=(n, c.horizon + burn))*math.sqrt(3/5)
    else:
        noise = rng.standard_normal((n, c.horizon + burn))
    x = np.zeros(n)
    out = np.empty((n, c.horizon))
    for t in range(c.horizon + burn):
        x = rho*x + math.sqrt(1-rho*rho)*noise[:, t]
        if t >= burn:
            out[:, t-burn] = x
    i = c.change_time - 1
    if scenario == 'Abrupt mean': out[:, i:] += 0.8
    if scenario == 'Gradual mean': out[:, i:] += 0.006*np.arange(1, c.horizon-i+1)
    if scenario == 'Scale change': out[:, i:] *= 1.6
    return out

def scores(x, c):
    if x.ndim != 2 or not np.isfinite(x).all():
        raise ValueError('Finite episode matrix required')
    n, h = x.shape
    S = np.abs(x)
    E, C = np.empty_like(x), np.empty_like(x)
    z, up, down = np.zeros(n), np.zeros(n), np.zeros(n)
    sd = math.sqrt(c.ewma_weight/(2-c.ewma_weight))
    for t in range(h):
        z = c.ewma_weight*x[:, t]+(1-c.ewma_weight)*z
        up = np.maximum(0, up+x[:, t]-c.cusum_reference)
        down = np.maximum(0, down-x[:, t]-c.cusum_reference)
        E[:, t] = np.abs(z)/sd
        C[:, t] = np.maximum(up, down)
    return {'Shewhart': S, 'EWMA': E, 'CUSUM': C, 'Fusion': np.maximum.reduce([S/3, E/3, C/5])}

def summarize_alarm(q, threshold, change_time):
    hit = q > threshold
    first = np.where(hit.any(axis=1), hit.argmax(axis=1)+1, q.shape[1]+1)
    n = len(first)
    k = int((first <= q.shape[1]).sum())
    lo, hi = wilson(k, n)
    survivor = first >= change_time
    alive = int(survivor.sum())
    post = int(((first <= q.shape[1]) & survivor).sum())
    cap = q.shape[1] - change_time + 2
    delay = np.minimum(first[survivor]-change_time+1, cap)
    return dict(episodes=n, alarm_count=k, any_alarm_rate=k/n, ci_low=lo, ci_high=hi,
                pre_change_alarm_count=int((first < change_time).sum()), survivors=alive,
                conditional_detection=post/alive if alive else None,
                restricted_delay=float(delay.mean()) if alive else None,
                censor_cap=cap, censored=alive-post)

def logdet_energy(z, ridge):
    if z.ndim != 2 or z.shape[0] < 1 or z.shape[1] < 2 or not math.isfinite(ridge) or ridge <= 0 or not np.isfinite(z).all():
        raise ValueError('Finite p by n matrix (n>=2), ridge>0 required')
    centered = z-z.mean(axis=1, keepdims=True)
    cov = centered@centered.T/(z.shape[1]-1)
    a = cov+ridge*np.eye(z.shape[0])
    sign, ld = np.linalg.slogdet(a)
    if sign <= 0: raise ValueError('Covariance plus ridge is not positive definite')
    return 0.5*ld, np.linalg.solve(a, centered)/(z.shape[1]-1)

FIELDS = ('identity', 'scope', 'digest', 'revision', 'environment', 'fresh', 'epoch', 'unused', 'envelope')
def permitted(state):
    if set(state) != set(FIELDS) or any(type(v) is not bool for v in state.values()):
        raise ValueError('Exact boolean contract required')
    return all(state.values())

def init_store(path):
    with sqlite3.connect(path) as con:
        con.executescript('CREATE TABLE grants(nonce TEXT PRIMARY KEY, used INTEGER NOT NULL CHECK(used IN (0,1)));'
                          'CREATE TABLE outbox(action_id TEXT PRIMARY KEY, payload TEXT NOT NULL);')
        con.execute('INSERT INTO grants VALUES (?,0)', ('grant-1',))

def commit_once(path, action_id='action-1', fail=False):
    con = sqlite3.connect(path, timeout=10, isolation_level=None)
    try:
        con.execute('BEGIN IMMEDIATE')
        row = con.execute('SELECT used FROM grants WHERE nonce=?', ('grant-1',)).fetchone()
        if row is None or row[0]:
            con.rollback(); return False
        con.execute('UPDATE grants SET used=1 WHERE nonce=? AND used=0', ('grant-1',))
        con.execute('INSERT INTO outbox VALUES (?,?)', (action_id, 'inert-local-record'))
        if fail: raise RuntimeError('injected exception before commit')
        con.commit(); return True
    except BaseException:
        con.rollback(); raise
    finally:
        con.close()

def phase_alarm_time(a, delta, phase):
    if not (math.isfinite(a) and a >= 0 and math.isfinite(delta) and delta > 0
            and math.isfinite(phase) and 0 <= phase < delta):
        raise ValueError('Invalid crossing time, interval, or phase')
    return phase + max(0, math.ceil((a-phase)/delta))*delta

class MathematicalChecks(unittest.TestCase):
    def test_sampling_phase_zero(self):
        s=Scenario()
        self.assertAlmostEqual(phase_alarm_time(continuous_alarm_time(s),s.sampling_min,0),sampled_alarm_time(s))
    def test_fast_warming_unfavorable_phase(self):
        s=replace(Scenario(),warming_tau_min=15,sampling_min=2)
        restoration=phase_alarm_time(continuous_alarm_time(s),s.sampling_min,1.5)+.25
        self.assertGreater(restoration,threshold_time(s.engineering_limit_c,s))

    def test_rank_resolution(self):
        self.assertTrue(math.isinf(rank_threshold(np.arange(19), .01)[0]))
        self.assertEqual(rank_threshold(np.arange(19), .05), (18., 19))
    def test_rank_rejects_nonfinite(self):
        with self.assertRaises(ValueError): rank_threshold([1,np.nan],.05)
    def test_strict_ties(self):
        h, _ = rank_threshold(np.ones(99), .05)
        self.assertFalse(bool(np.any(np.ones(10)>h)))
    def test_cusum_identity(self):
        inc=np.array([.3,-.9,.4,.8,-.2]); cumulative=np.r_[0,np.cumsum(inc)]
        c=0.
        for t,u in enumerate(inc,1):
            c=max(0,c+u)
            self.assertAlmostEqual(c,cumulative[t]-min(cumulative[:t+1]))
    def test_logdet_finite_difference(self):
        z=np.random.default_rng(7).normal(size=(4,9)); _,g=logdet_energy(z,.2); h=1e-5
        numeric=np.empty_like(z)
        for idx in np.ndindex(z.shape):
            v=np.zeros_like(z);v[idx]=h
            numeric[idx]=(logdet_energy(z+v,.2)[0]-logdet_energy(z-v,.2)[0])/(2*h)
        self.assertLess(np.max(np.abs(numeric-g)),1e-8)
    def test_logdet_translation(self):
        z=np.random.default_rng(8).normal(size=(4,9));b=np.arange(4)[:,None]
        self.assertAlmostEqual(logdet_energy(z,.2)[0],logdet_energy(z+b,.2)[0])
    def test_logdet_collapse(self):
        self.assertTrue(np.allclose(logdet_energy(np.ones((4,9)),.2)[1],0))
    def test_logdet_singular_supported(self):
        self.assertTrue(np.isfinite(logdet_energy(np.ones((9,3)),.2)[0]))
        for ridge in (0, -1, math.nan, math.inf):
            with self.assertRaises(ValueError): logdet_energy(np.ones((9,3)), ridge)
    def test_entropy_security_counterexample(self):
        self.assertLess(.5*math.log1p(.8**2),.5*math.log(2))
        self.assertGreater(.5*(.8-2)**2,.5*(1-2)**2)
    def test_kernel_counterexample(self):
        m=np.array([[1.,-2.]]);n=np.array([[1.,0.]]);v=np.array([2.,1.])
        self.assertEqual(float((m@v)[0]),0)
        self.assertNotEqual(float((n@v)[0]),0)
    def test_scalar_kkt(self):
        x,lam=.5,1.5
        self.assertEqual(x-2+2*lam*x,0)
        self.assertEqual(lam*(x*x-.25),0)
    def test_extragradient_contraction(self):
        eta=.2; m=np.array([[0.,1.],[-1.,0.]]);z=np.array([2.,-1.]);plus=z-eta*m@(z-eta*m@z)
        self.assertAlmostEqual(float(plus@plus/(z@z)),1-eta**2+eta**4)
    def test_simultaneous_divergence(self):
        eta=.2;x,lam=2.,-1.
        self.assertAlmostEqual(((x-eta*lam)**2+(lam+eta*x)**2)/(x*x+lam*lam),1+eta*eta)
    def test_missingness_bounds(self):
        r,q=.1,.01
        self.assertAlmostEqual((1-r)*q,.009);self.assertAlmostEqual((1-r)*q+r,.109)
    def test_low_prevalence_posterior(self):
        self.assertAlmostEqual(.95*.001/(.95*.001+.01*.999),95/1094)
    def test_conditional_rank_probability(self):
        self.assertLessEqual(binom.sf(58,59,.95),.05)
    def test_diagnostic_accuracy_increases(self):
        acc=lambda w:norm.cdf(.2*math.sqrt(w)/(2*math.sqrt(2)*.45))
        self.assertGreater(acc(110),acc(1))
    def test_wilson_endpoints(self):
        self.assertAlmostEqual(wilson(0,100)[0],0)
        self.assertAlmostEqual(wilson(100,100)[1],1)
        for confidence in (0, 1, math.nan):
            with self.assertRaises(ValueError): wilson(10,100,confidence)
    def test_score_shapes(self):
        for a in scores(np.zeros((2,5)),Config()).values(): self.assertEqual(a.shape,(2,5))
    def test_xor_composition(self):
        records=[(s,b,s^b) for s in (0,1) for b in (0,1)]
        for s,x,y in records:self.assertEqual(s,x^y)
        self.assertEqual([x for s,x,y in records if s==0],[x for s,x,y in records if s==1])

class GovernanceChecks(unittest.TestCase):
    def test_valid_action(self): self.assertTrue(permitted(dict.fromkeys(FIELDS,True)))
    def test_missing_field(self):
        with self.assertRaises(ValueError): permitted({})
    def test_reject_truthy_integers(self):
        with self.assertRaises(ValueError): permitted(dict.fromkeys(FIELDS,1))
    def test_each_failed_field(self):
        for f in FIELDS:
            s=dict.fromkeys(FIELDS,True);s[f]=False
            self.assertFalse(permitted(s))
    def test_sqlite_success(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/'ledger.db';init_store(p);self.assertTrue(commit_once(p))
            with sqlite3.connect(p) as c:self.assertEqual(c.execute('SELECT COUNT(*) FROM outbox').fetchone()[0],1)
    def test_sqlite_replay(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/'ledger.db';init_store(p);commit_once(p);self.assertFalse(commit_once(p))
    def test_sqlite_rollback(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/'ledger.db';init_store(p)
            with self.assertRaises(RuntimeError):commit_once(p,fail=True)
            with sqlite3.connect(p) as c:
                self.assertEqual(c.execute('SELECT used FROM grants').fetchone()[0],0)
                self.assertEqual(c.execute('SELECT COUNT(*) FROM outbox').fetchone()[0],0)
    def test_sqlite_concurrent(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/'ledger.db';init_store(p)
            with ThreadPoolExecutor(max_workers=8) as pool:r=list(pool.map(lambda _:commit_once(p),range(16)))
            self.assertEqual(sum(r),1)
    def test_sqlite_reopen(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/'ledger.db';init_store(p);commit_once(p)
            with sqlite3.connect(p) as c:self.assertEqual(c.execute('SELECT used FROM grants').fetchone()[0],1)
    def test_denied_no_effect(self):
        ledger=[];s=dict.fromkeys(FIELDS,True);s['scope']=False
        if permitted(s):ledger.append('effect')
        self.assertEqual(ledger,[])
    def test_locked_projection(self):
        def view(low,high):return {'text':low['text'], 'state':'locked'}
        low={'text':'public'}
        self.assertEqual(view(low,{'secret':'a'}),view(low,{'secret':'b'}))
    def test_foreign_tenant(self):
        con=sqlite3.connect(':memory:');con.execute('CREATE TABLE r(id INTEGER,tenant INTEGER,body TEXT)')
        con.execute('INSERT INTO r VALUES (1,2,?)',('foreign',))
        self.assertIsNone(con.execute('SELECT body FROM r WHERE id=? AND tenant=?',(1,1)).fetchone());con.close()

def run_checks(cls,out):
    suite=unittest.defaultTestLoader.loadTestsFromTestCase(cls);s=io.StringIO()
    r=unittest.TextTestRunner(stream=s,verbosity=2).run(suite)
    (out/f'{cls.__name__}.txt').write_text(s.getvalue())
    if not r.wasSuccessful():raise RuntimeError(s.getvalue())
    return {'test_methods':r.testsRun,'failures':len(r.failures),'errors':len(r.errors)}

def run(out,c):
    validate_config(c);out.mkdir(parents=True,exist_ok=True)
    reports={cls.__name__:run_checks(cls,out) for cls in (MathematicalChecks,GovernanceChecks)}
    scenarios=['Nominal','Dependence stress','Tail stress','Abrupt mean','Gradual mean','Scale change']
    streams=np.random.SeedSequence(c.seed).spawn(10)
    cal=scores(episodes(np.random.default_rng(streams[0]),c.calibration_episodes,c,'Nominal'),c)
    thresholds={m:rank_threshold(q.max(axis=1),c.episode_alpha)[0] for m,q in cal.items()}
    rows=[];conventional={'Shewhart':3.,'EWMA':3.,'CUSUM':5.,'Fusion':1.}
    for i,scenario in enumerate(scenarios,1):
        qmap=scores(episodes(np.random.default_rng(streams[i]),c.test_episodes,c,scenario),c)
        for method,q in qmap.items():
            for label,h in [('Conventional',conventional[method]),('Episode calibrated',thresholds[method])]:
                rows.append(dict(scenario=scenario,method=method,calibration=label,threshold=h,**summarize_alarm(q,h,c.change_time)))
    pd.DataFrame(rows).to_csv(out/'monitoring.csv',index=False)
    pd.DataFrame([{'method':m,'threshold':h,'conventional':conventional[m]} for m,h in thresholds.items()]).to_csv(out/'thresholds.csv',index=False)
    rng=np.random.default_rng(streams[7]);diag=[];n=20000;b=.2;sig=.45
    for w in (1,10,40,110):
        sd=math.sqrt(2)*sig/math.sqrt(w)
        d0=rng.normal(0,sd,n);d1=rng.normal(b,sd,n)
        correct=int((d0<b/2).sum()+(d1>=b/2).sum());lo,hi=wilson(correct,2*n)
        diag.append({'window':w,'theoretical_accuracy':norm.cdf(b/(2*sd)), 'accuracy':correct/(2*n),'ci_low':lo,'ci_high':hi,'episodes_per_hypothesis':n})
    pd.DataFrame(diag).to_csv(out/'diagnosis.csv',index=False)
    rng=np.random.default_rng(streams[8]);z=rng.normal(size=(5,13));_,g=logdet_energy(z,.2);gradient=[]
    for h in (1e-2,1e-3,1e-4,1e-5,1e-6,1e-7):
        ng=np.empty_like(z)
        for idx in np.ndindex(z.shape):
            v=np.zeros_like(z);v[idx]=h
            ng[idx]=(logdet_energy(z+v,.2)[0]-logdet_energy(z-v,.2)[0])/(2*h)
        gradient.append({'step':h,'max_absolute_error':np.max(abs(ng-g))})
    pd.DataFrame(gradient).to_csv(out/'gradient.csv',index=False)
    # Simultaneous primal-dual scalar example; a numerical trajectory, not a general convergence theorem.
    x,lam=0.,0.;trajectory=[]
    for t in range(6001):
        if t%10==0:trajectory.append({'iteration':t,'x':x,'multiplier':lam,'constraint':x*x-.25,'loss':.5*(x-2)**2})
        old=x;x=x-.02*(x-2+2*lam*x);lam=max(0,lam+.02*(old*old-.25))
    pd.DataFrame(trajectory).to_csv(out/'primal_dual.csv',index=False)
    e=[];eta=.15;za=np.array([1.,.4]);zb=za.copy();m=np.array([[0.,1.],[-1.,0.]])
    for t in range(151):
        e.append({'iteration':t,'simultaneous_norm':np.linalg.norm(za),'extragradient_norm':np.linalg.norm(zb)})
        za=za-eta*m@za;zb=zb-eta*m@(zb-eta*m@zb)
    pd.DataFrame(e).to_csv(out/'saddle.csv',index=False)
    states=[]
    for values in itertools.product((False,True),repeat=len(FIELDS)):
        state=dict(zip(FIELDS,values));states.append({**state,'permitted':permitted(state)})
    pd.DataFrame(states).to_csv(out/'conformance.csv',index=False)
    reports['boolean_conformance']={'configurations':len(states),'allowed':sum(s['permitted'] for s in states),'scope':'Nine Boolean predicate inputs; exhaustive finite truth table'}
    reports['cold_chain']=run_cold(out/'cold_chain')
    phase_rows=[]
    s=replace(Scenario(),warming_tau_min=15,sampling_min=2)
    a=continuous_alarm_time(s);limit=threshold_time(s.engineering_limit_c,s)
    for j in range(1000):
        phase=s.sampling_min*j/1000
        restoration=phase_alarm_time(a,s.sampling_min,phase)+.25
        phase_rows.append({'phase_min':phase,'restoration_min':restoration,'limit_min':limit,'strictly_before_limit':restoration<limit})
    pd.DataFrame(phase_rows).to_csv(out/'sampling_phase.csv',index=False)
    reports['phase_sweep']={'grid_points':1000,'warming_tau_min':15,'sampling_min':2,
                           'points_before_limit':sum(r['strictly_before_limit'] for r in phase_rows),
                           'scope':'Deterministic phase grid, not an observed failure probability'}
    reports.update(status='PASS',config=asdict(c),evidence='Synthetic observations and an inert local implementation',
                   field_validation='NOT_RUN',
                   real_LLM_evaluation='NOT_RUN', real_devices=False,python=platform.python_version(),numpy=np.__version__,pandas=pd.__version__,sqlite=sqlite3.sqlite_version)
    (out/'run_report.json').write_text(json.dumps(reports,indent=2))
    return reports

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--out',type=Path,default=ROOT/'results');a=p.parse_args()
    print(json.dumps(run(a.out,Config()),indent=2))
