import json, hashlib
from pathlib import Path
import pandas as pd, numpy as np
from sklearn.preprocessing import RobustScaler
from sklearn.impute import SimpleImputer
from sklearn.ensemble import HistGradientBoostingClassifier,RandomForestClassifier
from sklearn.metrics import confusion_matrix,average_precision_score
from sklearn.neighbors import NearestNeighbors
ROOT=Path(__file__).resolve().parents[2]/'public_data/ics_nad'
OUT=Path(__file__).resolve().parents[2]/'results/ics_nad_improved'
rows=[]; data=[]
for p in sorted(ROOT.glob('*.csv')):
 d=pd.read_csv(p,low_memory=False); y=(d.state!='BENIGN').to_numpy().astype(int);n=len(d);a,b=int(n*.6),int(n*.8)
 features=[c for c in d.columns if c not in ('state','sAddress','rAddress','sMACs','rMACs','sIPs','rIPs','protocol','startDate','endDate','start','end','startOffset','endOffset')]
 numeric=d[features].apply(pd.to_numeric,errors='coerce').replace([np.inf,-np.inf],np.nan)
 numeric=numeric[[c for c in numeric.columns if numeric[c].iloc[:a].notna().sum()>=10 and numeric[c].iloc[:a].nunique(dropna=True)>1]]
 # distinct nuisance ablations: missingness-only, value-only, both, core physical flow counts
 blocks={
 'numeric+missingness':numeric,
 'numeric-only':numeric,
 'missingness-only':numeric,
 'core-counts-only':numeric[[c for c in ['duration','sPackets','rPackets','sBytesSum','rBytesSum','sPayloadSum','rPayloadSum','sInterPacketAvg','rInterPacketAvg'] if c in numeric.columns]]
 }
 for task,v in blocks.items():
  imp=SimpleImputer(strategy='median',add_indicator=(task=='numeric+missingness'))
  if task=='missingness-only':
   x=v.isna().astype(float).to_numpy()
  else:
   xtr=imp.fit_transform(v.iloc[:a]);xv=imp.transform(v.iloc[a:]);x=np.vstack([xtr,xv]);
  sc=RobustScaler(quantile_range=(10,90));tr=np.clip(sc.fit_transform(x[:a]),-25,25);te=np.clip(sc.transform(x[b:]),-25,25)
  for method,clf in [
   ('RF',RandomForestClassifier(n_estimators=160,min_samples_leaf=2,class_weight='balanced_subsample',max_features='sqrt',random_state=20261130,n_jobs=-1)),
   ('HGB',HistGradientBoostingClassifier(max_iter=130,max_leaf_nodes=15,min_samples_leaf=10,learning_rate=.07,class_weight='balanced',random_state=20261130))]:
   clf.fit(tr,y[:a]);score=clf.predict_proba(te)[:,1];pred=(score>=.5).astype(int);tn,fp,fn,tp=confusion_matrix(y[b:],pred,labels=[0,1]).ravel();rows.append(dict(file=p.name,feature_set=task,method=method,TP=int(tp),FP=int(fp),FN=int(fn),TN=int(tn),F1=2*tp/(2*tp+fp+fn) if 2*tp+fp+fn else 0,AP=average_precision_score(y[b:],score),n_features=tr.shape[1]))
 # duplicate audit for attack-only given 32 numeric values and missing indicators
 dcols=numeric.columns.tolist()
 def fingerprint(v):
  return hashlib.sha256('|'.join(str(x) for x in v).encode()).hexdigest()
 vec=numeric.astype(object).where(numeric.notna(),'MISSING').astype(str)
 attacks_train=vec.iloc[:a][y[:a]==1];attacks_test=vec.iloc[b:][y[b:]==1]
 attack_train_hashes=set(attacks_train.apply(lambda r:fingerprint(r),axis=1));attack_test_hashes=attacks_test.apply(lambda r:fingerprint(r),axis=1)
 # adversarial field issue protocol vs labels
 if p.name.startswith('ABB'):
  candidate_protocol='IPV4-UDP'
 else:
  candidate_protocol='ARP'
 test=d.iloc[b:]
 same= test.protocol==candidate_protocol
 print(p.name,'exact_attack_duplicates',sum(x in attack_train_hashes for x in attack_test_hashes), 'attack_test',len(attacks_test),'same_protocol_test',sum(same),'benign_in_protocol',sum(same&(test.state=='BENIGN')))
 data.append(dict(file=p.name,attack_train_rows=int(y[:a].sum()),attack_test_rows=int(y[b:].sum()),duplicate_attack_test_rows=int(sum(x in attack_train_hashes for x in attack_test_hashes)),same_protocol_test_rows=int(same.sum()),same_protocol_benign=int((same & (test.state=='BENIGN')).sum()),attack_type=d.state.unique().tolist()))
res=pd.DataFrame(rows);res.to_csv(OUT/'ablation_results.csv',index=False)
(OUT/'leakage_diagnostics.json').write_text(json.dumps(data,indent=2))
print(res[['file','feature_set','method','TP','FP','FN','F1','AP']].to_string(index=False))
