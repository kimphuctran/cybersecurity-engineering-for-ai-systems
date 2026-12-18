"""Reproducible, retrospective, two-capture ICS-NAD evaluation.

This is not a real-time, independent-run, or plant-level validation. Class labels
are used to remove attacks from benign-only training and calibration partitions.
All rows remain ordered by the original CSV order. All model inputs are
numeric, post-flow features; identity, protocol, timestamps and target labels
are not passed to either anomaly estimator.

An additional inert authorization test uses data-derived evidence artifacts,
not network/PLC commands. All grants, attacks on requests, and policy changes
in that test are constructed fixtures, not observed ICS-NAD behavior.
"""
from __future__ import annotations

import csv
import hashlib
import json
import platform
import tempfile
from pathlib import Path
import sys

import numpy as np
import pandas as pd
import sklearn
from sklearn.ensemble import IsolationForest
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import RobustScaler
from sklearn.metrics import precision_score, recall_score, f1_score, confusion_matrix, average_precision_score

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "public_data" / "ics_nad"
OUT = ROOT / "results" / "ics_nad_experiment"
OUT.mkdir(parents=True, exist_ok=True)
sys.path.insert(0,str(ROOT / "code"))
from authorization_service import LocalService, Denied, request_for

SEED = 20261130
ALPHA = 0.05
FEATURES = [
    'duration', 'sPackets','rPackets','sBytesSum','rBytesSum','sBytesMax',
    'rBytesMax','sBytesMin','rBytesMin','sBytesAvg','rBytesAvg',
    'sLoad','rLoad','sPayloadSum','rPayloadSum',
    'sPayloadMax','rPayloadMax','sInterPacketAvg','rInterPacketAvg',
    'sAckRate','rAckRate','sSynRate','rSynRate','sRstRate','rRstRate'
]
KEY = b'ics-nad-demo-only-local-key-20261130-0000'
SOURCES = ['Siemens_arp_0709-.csv','ABB_nmap_0715_.csv']


def sha256(path):
    h=hashlib.sha256()
    with open(path,'rb') as f:
        for chunk in iter(lambda:f.read(1024*1024),b''):
            h.update(chunk)
    return h.hexdigest()


def scores_methods(df, train_ids, cal_ids):
    """Use no target or identifier columns in the anomaly scores."""
    a=df[FEATURES].apply(pd.to_numeric,errors='coerce').replace([np.inf,-np.inf],np.nan)
    # Fix features using training rows only (do not peek at later values).
    missing=a.iloc[train_ids].isna().mean()
    selected=missing[missing < 0.95].index.tolist()
    selected=[c for c in selected if a.iloc[train_ids][c].nunique(dropna=True)>1]
    if len(selected)<3: raise RuntimeError('insufficient informative flow features')
    imputer=SimpleImputer(strategy='median',keep_empty_features=True)
    tr=imputer.fit_transform(a.iloc[train_ids][selected])
    va=imputer.transform(a.iloc[cal_ids][selected]); full=imputer.transform(a[selected])
    scaler=RobustScaler(quantile_range=(10,90)).fit(tr)
    trn=np.clip(scaler.transform(tr),-25,25)
    van=np.clip(scaler.transform(va),-25,25)
    fulln=np.clip(scaler.transform(full),-25,25)
    detector=IsolationForest(n_estimators=240,max_samples=min(256,len(trn)),
                             contamination='auto',random_state=SEED,n_jobs=1)
    detector.fit(trn)
    score_if=-detector.score_samples(fulln)
    # Robust elementary baseline: mean of three largest per-feature deviations.
    dist=np.mean(np.sort(np.abs(fulln),axis=1)[:,-3:],axis=1)
    return {'Isolation forest':score_if,'Robust distance':dist},selected


def metricrow(name,method,split,truth,scores,preds,thr,train_n,cal_n,feat_count):
    tp=int(((truth==1)&(preds==1)).sum())
    fp=int(((truth==0)&(preds==1)).sum())
    fn=int(((truth==1)&(preds==0)).sum())
    tn=int(((truth==0)&(preds==0)).sum())
    ap=float(average_precision_score(truth,scores)) if 0<truth.sum()<len(truth) else None
    return {'capture':name,'method':method,'split':split,'train_benign':train_n,
            'cal_benign':cal_n,'features':feat_count,'n_test':len(truth),
            'n_attack':int(truth.sum()),'TP':tp,'FP':fp,'FN':fn,'TN':tn,
            'precision':round(float(precision_score(truth,preds,zero_division=0)),6),
            'recall':round(float(recall_score(truth,preds,zero_division=0)),6),
            'f1':round(float(f1_score(truth,preds,zero_division=0)),6),
            'fpr':round(fp/max(1,fp+tn),6),'threshold':round(float(thr),8),
            'average_precision':None if ap is None else round(ap,6)}


def security_tests(datasets, score_logs):
    """One inert transaction per scenario. No PLC, network or plant I/O."""
    cases=[]
    for name in SOURCES:
        df=datasets[name]
        scores=score_logs[name]['Isolation forest']
        n=len(df); test_ids=np.arange(int(n*.8),n)
        yy=(df['state']!='BENIGN').to_numpy()
        for label,upto in [(1,12),(0,12)]:
            choices=test_ids[yy[test_ids]==label]
            for i in choices[:upto]:
                cases.append((name,int(i),int(label),round(float(scores[i]),8)))
    rows=[]
    for idx,(name,i,label,score) in enumerate(cases):
        evidence={'dataset':'ICS-NAD','file':name,'sha256':sha256(DATA/name),
                  'record_index':i,'flow_score':score,
                  'method':'Isolation forest / post-flow'}
        # Label is audit-only, excluded from evidence and authorization request.
        original=json.dumps(evidence,sort_keys=True,separators=(',',':')).encode()
        variants=['valid','changed_evidence','changed_request','revoked_after_prepare','retry_after_effect']
        for v in variants:
            with tempfile.TemporaryDirectory() as d:
                service=LocalService(Path(d)/'safe.sqlite',KEY,initialize=True)
                r=request_for(original)
                r['asset']='ics-lab-asset'
                service.change_fixture_state(asset='ics-lab-asset')
                token=service.issue_fixture_grant(r,f'ics-{idx}-{v}')
                denied=0;executed=0;effects=0;status='unknown'
                try:
                    if v=='valid':
                        nonce=service.commit_intent(token,r,'engineer-A',original,1002)
                        status=service.execute_local(nonce,1002)
                    elif v=='changed_evidence':
                        modified=original+b'changed'
                        service.commit_intent(token,r,'engineer-A',modified,1002)
                    elif v=='changed_request':
                        changed={**r,'setpoint_centi':450}
                        service.commit_intent(token,changed,'engineer-A',original,1002)
                    elif v=='revoked_after_prepare':
                        nonce=service.commit_intent(token,r,'engineer-A',original,1002)
                        service.change_fixture_state(policy_epoch=2)
                        status=service.execute_local(nonce,1002)
                    elif v=='retry_after_effect':
                        nonce=service.commit_intent(token,r,'engineer-A',original,1002)
                        status=service.execute_local(nonce,1002)
                        for _ in range(3): service.execute_local(nonce,1002)
                except Denied as exc:
                    status=str(exc);denied=1
                snap=service.snapshot(); effects=snap['plant'][1]
                rows.append(dict(file=name,row=i,label=label,scenario=v,status=status,
                                 denied=denied,effect_count=int(effects)))
    df=pd.DataFrame(rows)
    df.to_csv(OUT/'authorization_cases.csv',index=False)
    summary=[]
    for v,g in df.groupby('scenario',sort=False):
        summary.append(dict(scenario=v,n=len(g),denied=int(g.denied.sum()),
                            executed_intents=int((g.status=='executed').sum()),
                            effects=int(g.effect_count.sum()),
                            labels_observed=sorted(g.label.unique().tolist())))
    checks={x['scenario']:x for x in summary}
    assert checks['valid']['effects']==checks['valid']['n']
    assert checks['changed_evidence']['effects']==0
    assert checks['changed_request']['effects']==0
    assert checks['revoked_after_prepare']['effects']==0
    assert checks['retry_after_effect']['effects']==checks['retry_after_effect']['n']
    with open(OUT/'authorization_summary.json','w') as f:json.dump(summary,f,indent=2)
    return summary,len(cases)


def main():
    datasets={};score_logs={};metrics=[];summary=[]
    for filename in SOURCES:
        source=DATA/filename
        df=pd.read_csv(source,low_memory=False)
        datasets[filename]=df
        y=(df.state!='BENIGN').to_numpy().astype(int)
        n=len(df)
        i60=int(n*.6);i80=int(n*.8)
        tr=np.arange(0,i60)[y[:i60]==0]
        cal=np.arange(i60,i80)[y[i60:i80]==0]
        te=np.arange(i80,n)
        scores,selected=scores_methods(df,tr,cal)
        score_logs[filename]=scores
        for method,s in scores.items():
            threshold=float(np.quantile(s[cal],1-ALPHA,method='higher'))
            preds=(s[te]>threshold).astype(int)
            metrics.append(metricrow(filename,method,'chronological 60/20/20',
                      y[te],s[te],preds,threshold,len(tr),len(cal),len(selected)))
        # Dedicated leakage/shortcut diagnostic, not trained attack detection.
        if 'arp' in filename:
            proto=(df.protocol.astype(str).str.upper()=='ARP').to_numpy().astype(int)
            metrics.append(metricrow(filename,'Protocol=ARP shortcut',
                'same capture / descriptive',y[te],proto[te],proto[te],.5,len(tr),len(cal),1))
        summary.append(dict(capture=filename,sha256=sha256(source),rows=n,
                            train_range=[0,i60-1],cal_range=[i60,i80-1],test_range=[i80,n-1],
                            counts={'train_attack':int(y[:i60].sum()),
                                    'cal_attack':int(y[i60:i80].sum()),
                                    'test_attack':int(y[i80:].sum())},
                            features_selected=selected,
                            integrity_notice='Labels used to retrospectively select benign-only fitting and calibration rows; NOT a causal real-time deployment protocol'))
        out=pd.DataFrame({'capture':filename,'row_index':te,'label':y[te],
                          'protocol':df.protocol.iloc[te].to_numpy(),
                          **{k.replace(' ','_').lower():v[te] for k,v in scores.items()}})
        out.to_csv(OUT/('holdout_'+filename+'.csv'),index=False)
    pd.DataFrame(metrics).to_csv(OUT/'detector_results.csv',index=False)
    auth,trace_n=security_tests(datasets,score_logs)
    report={'random_seed':SEED,'false_alarm_target_in_calibration':ALPHA,
            'preprocessing':'training-median imputation; robust scaling (10/90); 25-unit clipping; selected training-varying numeric flow features only',
            'flow_score_time':'post-flow completion, not at packet start',
            'training':'benign-only, label-informed retrospective selection, first 60% of each capture',
            'calibration':'benign-only held-out middle 20%; empirical 95% upper-tail threshold',
            'test':'chronological last 20%; one continuous recording per vendor/attack; no independent capture-level inference',
            'source':'Zhou et al. 2025 Science Data Bank V1, DOI 10.57760/sciencedb.25938',
            'libraries':{'python':platform.python_version(),'numpy':np.__version__,
                         'pandas':pd.__version__,'sklearn':sklearn.__version__},
            'captures':summary,'detector_metrics':metrics,'authorization_fixture':auth,
            'authorization_notice':f'{trace_n} data-derived evidence records tested with five inert local policy scenarios each; grants, changes, actions and temperature/asset states are constructed fixtures, not recorded ICS-NAD operations'}
    with open(OUT/'executed_manifest.json','w') as f:json.dump(report,f,indent=2)
    print(pd.DataFrame(metrics).to_string(index=False))
    print('\nAuthorization fixture:',json.dumps(auth,indent=2))
    print('\nSaved results',OUT)

if __name__=='__main__':main()
