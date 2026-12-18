import json, hashlib
from pathlib import Path
import pandas as pd,numpy as np
from sklearn.preprocessing import RobustScaler
from sklearn.impute import SimpleImputer
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import confusion_matrix
ROOT=Path(__file__).resolve().parents[2]/'public_data/ics_nad'
OUT=Path(__file__).resolve().parents[2]/'results/ics_nad_improved'
s=pd.read_csv(ROOT/'Siemens_arp_0709-.csv',low_memory=False)
a=pd.read_csv(ROOT/'ABB_nmap_0715_.csv',low_memory=False)
sl=(s.state!='BENIGN').to_numpy().astype(int);n=len(s);cut=int(n*.6)
cc=[c for c in s.columns if c not in ('state','sAddress','rAddress','sMACs','rMACs','sIPs','rIPs','protocol','startDate','endDate','start','end','startOffset','endOffset')]
num=s[cc].apply(pd.to_numeric,errors='coerce').replace([np.inf,-np.inf],np.nan)
features=[c for c in num.columns if num[c].iloc[:cut].notna().sum()>=10 and num[c].iloc[:cut].nunique(dropna=True)>1]
imp=SimpleImputer(strategy='median',add_indicator=True,keep_empty_features=True)
xt=imp.fit_transform(num[features].iloc[:cut]);sc=RobustScaler(quantile_range=(10,90));xt=np.clip(sc.fit_transform(xt),-25,25)
model=RandomForestClassifier(n_estimators=160,max_features='sqrt',min_samples_leaf=2,class_weight='balanced_subsample',n_jobs=-1,random_state=20261130).fit(xt,sl[:cut]);
abb_arp=a[(a.state=='BENIGN') & (a.protocol=='ARP')]
newnum=abb_arp[features].apply(pd.to_numeric,errors='coerce').replace([np.inf,-np.inf],np.nan)
xa=np.clip(sc.transform(imp.transform(newnum)),-25,25)
pr=model.predict_proba(xa)[:,1]
result={'siemens_arp_protocol_shortcut_on_abb_benign_arp':{'false_positive':len(abb_arp),'benign_n':len(abb_arp)},'rf_train_siemens_numeric_test_abb_benign_arp':{'false_positive':int((pr>=0.5).sum()),'benign_n':len(pr),'score_median':float(np.median(pr)),'score_min':float(pr.min()),'score_max':float(pr.max())},'assumption':'Cross-vendor diagnostic on benign ARP flows, not a held-out full performance evaluation: Siemens attack recording does not contain normal ARP; ABB capture has 214 benign ARP but is a different deployment.'}
(OUT/'cross_vendor_negative_control.json').write_text(json.dumps(result,indent=2));print(json.dumps(result,indent=2))
