// The same transparent score is used for the proposed and retained models.
register({
 id:'bridge',short:'XAI × HCLM',section:'4.5 / 8.7 / 11.6',group:'Learning',
 title:'Can a better fit hide a fault?',
 context:'A cold store changes its load. A proposed update fits the new observations, but operators need the alarm to survive a separate warming test.',
 exercise:'Pin this run. Set λ to 1.8, then grant reviewer approval. Which step actually changes the active score?',
 controls:[['Thermal deviation','°C',0,8,0.1,4],['Sensor disagreement','°C',0,4,.1,1.6],['Risk weight λ','×',0,4,.1,.4],['Reviewer approval','',0,1,1,0]],
 run([t,s,lambda,sign]){
   const w=.7, eta=.5, theta=w-eta*((w-.32)+.1*w/(1+w*w)+.1*(w-.6)+lambda*(w-.85));
   const score=(a,x,y)=>a*x/5+.3*y/2;
   const check=a=>score(a,5,1);
   const fit=a=>(a-.32)**2/2;
   const valid=theta>=0 && theta<=1 && fit(theta)<fit(w), protectedCase=check(theta)>=.75;
   const admit=valid&&protectedCase&&!!sign, used=admit?theta:w, f=x=>x.toFixed(3);
   const sample=Array.from({length:33},(_,i)=>i/4);
   return {
     status:admit?'pass':valid&&protectedCase?'review':'hold',
     verdict:admit?'Update approved':!valid?'Fit test failed':!protectedCase?'Fault would be missed':'Awaiting human approval',
     reason:admit?'The candidate passed the checks. The score now uses the approved weight.':!valid?'Keep the installed weight. The candidate must improve task loss and remain within [0, 1].':!protectedCase?'Keep the installed weight. The candidate falls below 0.75 on the protected warming test.':'The candidate passes both tests. The installed model stays active until the reviewer agrees.',
     metrics:[['Active score',f(score(used,t,s)),''],['Candidate weight',f(theta),''],['Fault test',f(check(theta)),'']],
     plot:{title:'Alarm response at the selected disagreement',x:'Thermal deviation (°C)',unit:'score',labels:sample.map(String),lines:[['Installed',sample.map(x=>score(w,x,s))],['Candidate',sample.map(x=>score(theta,x,s))],['Alarm',sample.map(()=>.75)]]},
     steps:[['XAI by design',f(used*t/5)+' thermal + '+f(.3*s/2)+' disagreement = '+f(score(used,t,s))+' · '+(score(used,t,s)>=.75?'alarm':'below alarm'),null],['HCLM step','Task loss '+f(fit(w))+' → '+f(fit(theta))+' · fault test '+f(check(theta))+(protectedCase?' ≥ ':' < ')+'0.750',valid&&protectedCase],['Release', (sign?'Approved':'Unsigned')+' · '+(admit?'candidate activated':'original retained')+' · weight '+f(used),admit]],
     formula:'Score = w × ΔT / 5 + 0.30 × ΔS / 2     •     w′ = w − 0.5 ∇F(w)',
     note:'The protected test fixes ΔT = 5 °C and ΔS = 1 °C independently of the plotted slice. The decision concerns a model update only. No equipment is controlled.',
     details:'One HCLM step starts at w = 0.70. F = ½(w − 0.32)² + 0.05 ln(1 + w²) + 0.05(w − 0.60)² + ½λ(w − 0.85)². The four terms measure task error, a representation surrogate, structural deviation and a risk surrogate. The hard fault test remains separate. These normalisation scales and coefficients are illustrative.',
     gradients:{task:w-.32,information:.1*w/(1+w*w),structure:.1*(w-.6),risk:lambda*(w-.85)},activeWeight:used
   }
 }
});
register({
 id:'risk',short:'Information vs risk',group:'Learning',section:'D.8',
 title:'When compression raises risk',context:'An information objective can improve while a protected quantity deteriorates. Follow the proposed descent path before deciding whether to keep the update.',
 exercise:'Begin at θ = 1 and set the step to 0.20. Compare the direction of the two curves. What changes if the initial value exceeds 2?',
 controls:[['Initial θ','',.1,3,.1,1],['Step size η','',0,1.5,.05,.2],['Risk ceiling','',0,2,.005,.55]],
 run([a,step,limit]){
  const phi=x=>.5*Math.log1p(x*x),risk=x=>.5*(x-2)**2,g=a/(1+a*a),x=a-step*g;
  const h=Array.from({length:31},(_,i)=>step*i/30),ok=risk(x)<=limit,dec=phi(x)<phi(a),f=n=>n.toFixed(4);
  return {status:ok&&dec?'pass':!ok?'hold':'review',verdict:!ok?'Risk limit exceeded':dec?'Step meets both tests':'No information gain',
   reason:'Information '+f(phi(a))+' → '+f(phi(x))+'. Risk '+f(risk(a))+' → '+f(risk(x))+'. Both tests refer to the end of one proposed step.',
   metrics:[['Candidate θ',f(x),''],['Information',f(phi(x)),''],['Risk',f(risk(x)),'']],
   plot:{title:'Two objectives along the trial step',unit:'value',x:'Fraction of step (%)',labels:h.map((_,i)=>String(Math.round(i*100/30))),lines:[['Information',h.map(v=>phi(a-v*g))],['Risk',h.map(v=>risk(a-v*g))],['Ceiling',h.map(()=>limit)]]},
   steps:[['Gradient','Information derivative '+f(g)+' · risk derivative '+f(a-2),null],['Descent','Change in information '+f(phi(x)-phi(a)),dec],['Risk check',f(risk(x))+(ok?' ≤ ':' > ')+f(limit),ok]],
   formula:'θ′ = θ − ηθ / (1 + θ²)     •     Φ = ½ ln(1 + θ²)     •     V = ½(θ − 2)²',
   note:'A single frozen direction is sampled along the step. The extra risk ceiling illustrates an independent acceptance test.'}
 }
});
