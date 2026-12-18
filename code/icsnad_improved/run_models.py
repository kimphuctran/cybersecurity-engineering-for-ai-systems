import json,time,hashlib,sys
from pathlib import Path
import numpy as np,pandas as pd
from sklearn.preprocessing import RobustScaler
from sklearn.impute import SimpleImputer
from sklearn.ensemble import ExtraTreesClassifier,RandomForestClassifier,HistGradientBoostingClassifier,IsolationForest
from sklearn.tree import DecisionTreeClassifier,export_text
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import precision_recall_fscore_support,average_precision_score,roc_auc_score,confusion_matrix
from sklearn.pipeline import make_pipeline
from sklearn.svm import OneClassSVM
from sklearn.neighbors import LocalOutlierFactor
from sklearn.feature_selection import VarianceThreshold
ROOT=Path(__file__).resolve().parents[2]/'public_data/ics_nad'
OUT=Path(__file__).resolve().parents[2]/'results/ics_nad_improved'; OUT.mkdir(exist_ok=True)
SEED=20261130
out=[]; selected={}; start=time.time()
for fi, p in enumerate(sorted(ROOT.glob('*.csv'))):
    df=pd.read_csv(p,low_memory=False)
    y=(df.state!='BENIGN').to_numpy().astype(int)
    n=len(df); a,b=int(n*.6),int(n*.8)
    # Known feature availability after flow completion. Drop labels and identifiers, protocol, timestamps.
    candidates=[c for c in df.columns if c not in ('state','sAddress','rAddress','sMACs','rMACs','sIPs','rIPs','protocol','startDate','endDate','start','end','startOffset','endOffset')]
    allnum=df[candidates].apply(pd.to_numeric,errors='coerce')
    # Pure numeric: exclude features never recorded in training or truly constant
    features=[c for c in allnum.columns if allnum[c].iloc[:a].notna().sum()>=10 and allnum[c].iloc[:a].nunique(dropna=True)>1]
    X=allnum[features].replace([np.inf,-np.inf],np.nan)
    imp=SimpleImputer(strategy='median',add_indicator=True,keep_empty_features=True)
    Xtrain=imp.fit_transform(X.iloc[:a]); Xcal=imp.transform(X.iloc[a:b]); Xtest=imp.transform(X.iloc[b:])
    # prevent absurd magnitude from flow-length metrics - apply as fixed train-derived transform
    scal=RobustScaler(quantile_range=(10,90)); Xtrain_s=np.clip(scal.fit_transform(Xtrain),-25,25); Xcal_s=np.clip(scal.transform(Xcal),-25,25); Xtest_s=np.clip(scal.transform(Xtest),-25,25)
    print(p.name,'counts',len(y),np.bincount(y[:a]),np.bincount(y[a:b]),np.bincount(y[b:]),'features',len(features),'indicators',Xtrain_s.shape[1],flush=True)
    saved=[]
    models=[
        ('Decision tree (depth3)',DecisionTreeClassifier(max_depth=3,min_samples_leaf=2,class_weight='balanced',random_state=SEED)),
        ('Random forest',RandomForestClassifier(n_estimators=160,max_features='sqrt',min_samples_leaf=2,class_weight='balanced_subsample',n_jobs=-1,random_state=SEED)),
        ('Extra trees',ExtraTreesClassifier(n_estimators=160,max_features='sqrt',min_samples_leaf=2,class_weight='balanced',n_jobs=-1,random_state=SEED)),
        ('HGB',HistGradientBoostingClassifier(max_iter=130,max_leaf_nodes=15,min_samples_leaf=10,learning_rate=.07,class_weight='balanced',random_state=SEED)),
        ('Logistic',LogisticRegression(max_iter=3000,class_weight='balanced',random_state=SEED))]
    for name,m in models:
        t=time.time()
        try:
            if name=='HGB':
                m.fit(Xtrain_s,y[:a])
            else:
                m.fit(Xtrain_s,y[:a])
            sc=m.predict_proba(Xtest_s)[:,1]; sc_cal=m.predict_proba(Xcal_s)[:,1];
            for thresholdmode in ['nominal_0.5','cal_FPR_05']:
                threshold = 0.5 if thresholdmode=='nominal_0.5' else float(np.quantile(sc_cal[y[a:b]==0],.95))
                pred=(sc > threshold).astype(int) if thresholdmode=='cal_FPR_05' else (sc >= threshold).astype(int)
                tn,fp,fn,tp=confusion_matrix(y[b:],pred,labels=[0,1]).ravel()
                ap=average_precision_score(y[b:],sc)
                auc=roc_auc_score(y[b:],sc)
                prec=tp/(tp+fp) if tp+fp else 0;rec=tp/(tp+fn) if tp+fn else 0;f1=2*prec*rec/(prec+rec) if prec+rec else 0
                row=dict(capture=p.name,method=name,thresholdmode=thresholdmode,threshold=threshold,ntrain=a,ncal=b-a,ntest=n-b,train_attacks=int(y[:a].sum()),cal_attacks=int(y[a:b].sum()),test_attacks=int(y[b:].sum()),tp=int(tp),fp=int(fp),fn=int(fn),tn=int(tn),precision=prec,recall=rec,f1=f1,AP=ap,roc_auc=auc,fit_duration_s=time.time()-t)
                out.append(row);saved.append(row)
            if name.startswith('Decision tree'):
                print('Tree:\n',export_text(m,max_depth=3,feature_names=([*features]+['isna:'+features[i] for i in imp.indicator_.features_])[:Xtrain_s.shape[1]]),flush=True)
        except Exception as e:
            print('ERROR',name,str(e),flush=True)
    for name in ['Isolation forest','LOF novelty','OneClass SVM']:
        t=time.time()
        try:
            benign=Xtrain_s[y[:a]==0]
            if name=='Isolation forest':
                m=IsolationForest(n_estimators=200,max_samples='auto',random_state=SEED,n_jobs=-1);m.fit(benign);sc=-m.score_samples(Xtest_s);sc_cal=-m.score_samples(Xcal_s)
            elif name=='LOF novelty':
                m=LocalOutlierFactor(n_neighbors=35,novelty=True);m.fit(benign);sc=-m.score_samples(Xtest_s);sc_cal=-m.score_samples(Xcal_s)
            else:
                m=OneClassSVM(nu=.05,gamma='scale');m.fit(benign);sc=-m.score_samples(Xtest_s);sc_cal=-m.score_samples(Xcal_s)
            threshold=float(np.quantile(sc_cal[y[a:b]==0],.95));pred=sc>threshold
            tn,fp,fn,tp=confusion_matrix(y[b:],pred,labels=[0,1]).ravel()
            prec=tp/(tp+fp) if tp+fp else 0;rec=tp/(tp+fn) if tp+fn else 0;f1=2*prec*rec/(prec+rec) if prec+rec else 0
            row=dict(capture=p.name,method=name,thresholdmode='cal_FPR_05',threshold=threshold,ntrain=a,ncal=b-a,ntest=n-b,train_attacks=int(y[:a].sum()),cal_attacks=int(y[a:b].sum()),test_attacks=int(y[b:].sum()),tp=int(tp),fp=int(fp),fn=int(fn),tn=int(tn),precision=prec,recall=rec,f1=f1,AP=average_precision_score(y[b:],sc),roc_auc=roc_auc_score(y[b:],sc),fit_duration_s=time.time()-t)
            out.append(row);saved.append(row)
        except Exception as e:
            print('ERROR',name,str(e),flush=True)
    # strictly predeclared transparent protocol matching baseline (evidence of class-label dependence)
    if 'ARP' in df.state.unique():
        indicator=(df.protocol.iloc[b:]=='ARP').to_numpy()
    else:
        indicator=(df.protocol.iloc[b:]=='IPV4-UDP').to_numpy()
    tn,fp,fn,tp=confusion_matrix(y[b:],indicator,labels=[0,1]).ravel()
    prec=tp/(tp+fp) if tp+fp else 0;rec=tp/(tp+fn) if tp+fn else 0;f1=2*prec*rec/(prec+rec) if prec+rec else 0
    out.append(dict(capture=p.name,method='Protocol-only descriptive',thresholdmode='none',threshold=np.nan,ntrain=a,ncal=b-a,ntest=n-b,train_attacks=int(y[:a].sum()),cal_attacks=int(y[a:b].sum()),test_attacks=int(y[b:].sum()),tp=int(tp),fp=int(fp),fn=int(fn),tn=int(tn),precision=prec,recall=rec,f1=f1,AP=np.nan,roc_auc=np.nan,fit_duration_s=0.))
    pd.DataFrame(saved).to_csv(OUT/f'suite_{p.stem}.csv',index=False)
    selected[p.name]=features
    print(pd.DataFrame(saved)[['method','thresholdmode','tp','fp','fn','precision','recall','f1','AP']].to_string(index=False),flush=True)
res=pd.DataFrame(out)
res.to_csv(OUT/'all_comparisons.csv',index=False)
(OUT/'selected_features.json').write_text(json.dumps(selected,indent=2))
(OUT/'experiment_metadata.json').write_text(json.dumps(dict(seed=SEED,train='first 60% labeled; calibration next 20% benign for threshold',test='last 20%',no_identifiers_or_protocol=True,real_capture_unit='single per class per vendor, cannot generalize',sources={p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in ROOT.glob('*.csv')},elapsed_seconds=time.time()-start),indent=2))
print('\nALL DONE',round(time.time()-start,1))
