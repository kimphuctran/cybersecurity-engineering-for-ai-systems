"""Local-only educational CyberLab. No external systems or credentials."""
from __future__ import annotations
import argparse, json, math, sys, tempfile
from dataclasses import replace
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse, parse_qs
import numpy as np
ROOT = Path(__file__).resolve().parent
sys.path.insert(0,str(ROOT/'code'))
from reproduce import Config, episodes, scores, rank_threshold, summarize_alarm
from cold_chain_deadline import Scenario, sampled_alarm_time, threshold_time, policy_result, temperature_with_restoration
from authorization_service import LocalService, Denied, request_for
from case_studies import make_sites, evaluate
from sklearn.ensemble import IsolationForest
from sklearn.metrics import confusion_matrix, average_precision_score

def number(p,k,default,lo,hi):
    v=float(p.get(k,default));
    if not math.isfinite(v) or not lo<=v<=hi: raise ValueError(f'{k} must be between {lo} and {hi}')
    return v

def monitoring(p):
    scenario=p.get('scenario','Abrupt mean'); method=p.get('method','EWMA')
    if scenario not in ['Nominal','Abrupt mean','Gradual mean','Scale change','Dependence stress','Tail stress']: raise ValueError('Unknown scenario')
    if method not in ['Shewhart','EWMA','CUSUM','Fusion']: raise ValueError('Unknown chart')
    alpha=number(p,'alpha',.05,.01,.2)
    c=replace(Config(),calibration_episodes=799,test_episodes=800,episode_alpha=alpha)
    r=np.random.SeedSequence(c.seed).spawn(3)
    cal=scores(episodes(np.random.default_rng(r[0]),c.calibration_episodes,c,'Nominal'),c)
    nom=scores(episodes(np.random.default_rng(r[1]),c.test_episodes,c,'Nominal'),c)
    q=scores(episodes(np.random.default_rng(r[2]),c.test_episodes,c,scenario),c)
    t,_=rank_threshold(cal[method].max(axis=1),alpha); stats=summarize_alarm(q[method],t,c.change_time)
    sample=q[method][0]; hits=np.flatnonzero(sample>t)
    comparison=[]
    for key in q:
        h,_=rank_threshold(cal[key].max(axis=1),alpha)
        n=summarize_alarm(nom[key],h,c.change_time); s=summarize_alarm(q[key],h,c.change_time)
        comparison.append({'method':key,'nominal_alarm':n['any_alarm_rate'],'scenario_alarm':s['any_alarm_rate'],'post_change_detection':s['conditional_detection']})
    return dict(title='Sequential anomaly monitoring',metrics=[['Nominal episode alarm',f"{next(x['nominal_alarm'] for x in comparison if x['method']==method):.1%}"],['Scenario alarm',f"{stats['any_alarm_rate']:.1%}"],['Threshold',f'{t:.3f}'],['Test episodes',str(c.test_episodes)]],chart={'x':list(range(1,c.horizon+1)),'series':[{'name':method,'values':sample.tolist()},{'name':'Calibrated limit','values':[t]*c.horizon}],'xLabel':'Observation','yLabel':'Score'},table=comparison,details={'first_alarm_sample':int(hits[0]+1) if hits.size else None,'change_sample':c.change_time,'alpha':alpha,'calibration_episodes':c.calibration_episodes,'summary':stats},note='Episode-level threshold uses independent nominal calibration. An alarm is evidence of a deviation, not an attribution of cause.')

def thermal(p):
    tau=number(p,'tau',30,10,90); sampling=number(p,'sampling',1,.25,5); review=number(p,'review',2,0,10)
    s=replace(Scenario(),warming_tau_min=tau,sampling_min=sampling); limit=threshold_time(s.engineering_limit_c,s)
    policies=[policy_result('No restoration',s,None,None),policy_result('Local protective action',s,0,.25),policy_result('Reviewed action',s,review,.25)]
    x=np.arange(0,20.01,.25).tolist(); r=policies[-1]; rest=r['restoration_min']
    return dict(title='Industrial cold-chain safety',metrics=[['Engineering deadline',f'{limit:.2f} min'],['Sampled alarm',f'{sampled_alarm_time(s):.2f} min'],['Reviewed restoration',f'{rest:.2f} min'],['Reviewed peak',f"{r['peak_c']:.2f} °C"]],chart={'x':x,'series':[{'name':a['policy'],'values':[temperature_with_restoration(t,a['restoration_min'],s) for t in x]} for a in policies]+[{'name':'Engineering limit','values':[s.engineering_limit_c]*len(x)}],'xLabel':'Minutes','yLabel':'Temperature (°C)'},table=policies,details={'sampling_minutes':sampling,'review_minutes':review,'conservative_margin':r['conservative_margin_min']},note='Constructed thermal model: the engineering limit is illustrative, not a food-safety recommendation. Compare observed sampled timing with the conservative margin.')

def authority(p):
    variant=p.get('scenario','Valid request')
    if variant not in ['Valid request','Expired approval','Changed artifact','Revoked policy','Stale observation','Duplicate execution']: raise ValueError('Unknown scenario')
    artifact=b'reviewed controller fixture'; now=1000; audit=[]
    with tempfile.TemporaryDirectory() as d:
        service=LocalService(Path(d)/'lab.db',b'educational-fixture-key-32-bytes!',initialize=True)
        request=request_for(artifact); grant=service.issue_fixture_grant(request,'lab-1'); audit.append({'stage':'Approval','outcome':'Issued for exact request'})
        if variant=='Expired approval': now=1010
        if variant=='Changed artifact': artifact=b'different fixture'
        if variant=='Stale observation': service.change_fixture_state(measured_at=990)
        try:
            intent=service.commit_intent(grant,request,'engineer-A',artifact,now); audit.append({'stage':'Reference monitor','outcome':'Intent committed'})
            if variant=='Revoked policy': service.change_fixture_state(policy_epoch=2)
            status=service.execute_local(intent,now); audit.append({'stage':'Execution recheck','outcome':status})
            if variant=='Duplicate execution': audit.append({'stage':'Retry','outcome':service.execute_local(intent,now)})
        except Denied as e:
            status='denied'; audit.append({'stage':'Reference monitor','outcome':str(e)})
        snapshot=service.snapshot(); effect=snapshot['plant'][1]
        if snapshot['intents'] and snapshot['intents'][0][2]: audit.append({'stage':'Reason','outcome':snapshot['intents'][0][2]})
    return dict(title='Governed execution and authorization',metrics=[['Decision',status.upper()],['Physical effects (sim.)',str(effect)],['Approved identity','engineer-A'],['Policy boundary','LOCAL']],chart=None,table=audit,details=snapshot,note='The Python reference monitor authenticates a fixture grant, binds exact request and artifact, commits a durable intent, and rechecks authority before an inert SQLite update. No device is connected.')

def recovery(p):
    staff=int(number(p,'staff',2,0,12)); delay=number(p,'delay',20,0,90); sites=make_sites(delay)
    results=[evaluate(sites,k,staff) for k in ('immediate','blanket','staged')]; rows=[r[0] for r in results]; detail=results[-1][1]
    x=list(range(0,181,5)); series=[{'name':row['policy'].capitalize(),'values':[sum(s['service_start_min']<=t for s in ds) for t in x]} for row,ds in results]
    staged=rows[-1]
    return dict(title='Qualified fleet recovery',metrics=[['Sites',str(len(sites))],['Supervisors',str(staff)],['Staged availability',f"{staged['availability_fraction']:.1%}"],['Unqualified remote time',f"{staged['unqualified_remote_site_min']:.0f} site-min"]],chart={'x':x,'series':series,'xLabel':'Minutes','yLabel':'Sites restored'},table=rows,details=detail,note='Synthetic twelve-site fleet. Compare availability with exposure to unqualified remote operation and limited local supervision; these inputs do not describe an actual incident.')

def learned(p):
    strength=number(p,'shift',2,0,5); alpha=number(p,'alpha',.05,.01,.2); rng=np.random.default_rng(2026)
    train=rng.normal(size=(500,3)); cal=rng.normal(size=(399,3)); normal=rng.normal(size=(250,3)); shifted=rng.normal(size=(100,3))+[strength,0,strength/2]; test=np.concatenate([normal,shifted]); truth=np.r_[np.zeros(len(normal),dtype=int),np.ones(len(shifted),dtype=int)]
    model=IsolationForest(n_estimators=80,random_state=2026,n_jobs=1).fit(train)
    ca=-model.score_samples(cal); score=-model.score_samples(test); threshold,_=rank_threshold(ca,alpha); pred=score>threshold
    tn,fp,fn,tp=map(int,confusion_matrix(truth,pred,labels=[0,1]).ravel()); ap=average_precision_score(truth,score)
    return dict(title='Learned anomaly evidence',metrics=[['Precision',f'{tp/max(tp+fp,1):.1%}'],['Recall',f'{tp/(tp+fn):.1%}'],['False positive rate',f'{fp/(fp+tn):.1%}'],['Average precision',f'{ap:.3f}']],chart={'x':list(range(1,len(test)+1)),'series':[{'name':'Isolation Forest score','values':score.tolist()},{'name':'Calibrated limit','values':[threshold]*len(test)}],'xLabel':'Independent test observation','yLabel':'Anomaly score'},table=[{'class':'Normal','accepted':tn,'flagged':fp},{'class':'Shifted','accepted':fn,'flagged':tp}],details={'training_normal':500,'calibration_normal':399,'test_normal':250,'test_shifted':100,'shift':strength,'threshold':threshold},note='Fresh synthetic experiment: normal-only fitting and separate calibration. The score is not a probability of malicious activity. Labeled shifted observations are used only for evaluation.')

LABS={'monitoring':monitoring,'thermal':thermal,'authority':authority,'recovery':recovery,'learned':learned}
class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        u=urlparse(self.path)
        if u.path.startswith('/api/'):
            try:
                fun=LABS.get(u.path[5:]);
                if fun is None: self.send_error(404); return
                out=json.dumps(fun({k:v[-1] for k,v in parse_qs(u.query).items()}),allow_nan=False).encode(); self.send_response(200); self.send_header('Content-Type','application/json'); self.send_header('Cache-Control','no-store'); self.end_headers(); self.wfile.write(out)
            except (ValueError,TypeError) as e:
                self.send_error(400,str(e))
            return
        names={'/':'index.html','/index.html':'index.html','/style.css':'style.css','/app.js':'app.js'}
        for page in ('cases.html','cases.css','bridge.js','learning.js','physical.js','trust.js','recovery.js','design.js','explorer.js'):
            names['/'+page]=page
        if u.path not in names: self.send_error(404);return
        path=ROOT/'web'/names[u.path]; self.send_response(200); self.send_header('Content-Type',{'html':'text/html; charset=utf-8','css':'text/css','js':'application/javascript'}[path.suffix[1:]]);self.send_header('X-Content-Type-Options','nosniff');self.end_headers();self.wfile.write(path.read_bytes())

def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--port',type=int,default=8000);a=p.parse_args(); server=ThreadingHTTPServer(('127.0.0.1',a.port),Handler); print(f'CyberLab: http://127.0.0.1:{a.port}',flush=True)
    try:server.serve_forever()
    except KeyboardInterrupt:pass
    finally:server.server_close()
if __name__=='__main__':main()
