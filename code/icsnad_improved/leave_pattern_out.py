import json, hashlib
from pathlib import Path
import pandas as pd,numpy as np
from sklearn.preprocessing import RobustScaler
from sklearn.impute import SimpleImputer
from sklearn.ensemble import RandomForestClassifier, HistGradientBoostingClassifier
from sklearn.metrics import confusion_matrix
ROOT=Path(__file__).resolve().parents[2]/'public_data/ics_nad'
OUT=Path(__file__).resolve().parents[2]/'results/ics_nad_improved'
rows=[]
for p in sorted(ROOT.glob('*.csv')):
 d=pd.read_csv(p,low_memory=False); y=(d.state!='BENIGN').to_numpy().astype(int);n=len(d);a,b=int(n*.6),int(n*.8)
 features=[c for c in d.columns if c not in ('state','sAddress','rAddress','sMACs','rMACs','sIPs','rIPs','protocol','startDate','endDate','start','end','startOffset','endOffset')]
 numeric=d[features].apply(pd.to_numeric,errors='coerce').replace([np.inf,-np.inf],np.nan)
 numeric=numeric[[c for c in numeric.columns if numeric[c].iloc[:a].notna().sum()>=10 and numeric[c].iloc[:a].nunique(dropna=True)>1]]
 # pattern groups are computed from source features excluding protocol, address, time and labels
 mat=numeric.fillna(-999999)
 signatures=[hashlib.sha256(np.ascontiguousarray(row,dtype=np.float64).tobytes()).hexdigest()[:10] for row in mat.to_numpy(dtype=np.float64)]
 signatures=np.asarray(signatures)
 patterns=np.unique(signatures[(y[b:]==1).nonzero()[0]+b]);
 for pat in patterns:
  train_mask=(np.arange(n)<a) & ~((y==1) & (signatures==pat))
  test_mask=((np.arange(n)>=b)& (y==0)) | ((np.arange(n)>=b) & (y==1) & (signatures==pat))
  if y[train_mask].sum()==0: continue
  imp=SimpleImputer(strategy='median',add_indicator=True,keep_empty_features=True);xt=imp.fit_transform(numeric.loc[train_mask]);xe=imp.transform(numeric.loc[test_mask]);sc=RobustScaler(quantile_range=(10,90));xt=np.clip(sc.fit_transform(xt),-25,25);xe=np.clip(sc.transform(xe),-25,25)
  for name,clf in [
   ('RF',RandomForestClassifier(n_estimators=160,max_features='sqrt',min_samples_leaf=2,class_weight='balanced_subsample',n_jobs=-1,random_state=20261130)),
   ('HGB',HistGradientBoostingClassifier(max_iter=130,max_leaf_nodes=15,min_samples_leaf=10,learning_rate=.07,class_weight='balanced',random_state=20261130))]:
   clf.fit(xt,y[train_mask]);pred=clf.predict_proba(xe)[:,1]>=.5;tn,fp,fn,tp=confusion_matrix(y[test_mask],pred,labels=[0,1]).ravel();rows.append(dict(file=p.name,pattern_id=pat,method=name,train_attack=int(y[train_mask].sum()),held_attack=int((y[test_mask]).sum()),TP=int(tp),FP=int(fp),FN=int(fn),TN=int(tn),F1=2*tp/(2*tp+fp+fn) if 2*tp+fp+fn else 0))
res=pd.DataFrame(rows);res.to_csv(OUT/'leave_pattern_out.csv',index=False)
print(res.to_string(index=False))
