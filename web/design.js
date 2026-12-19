/* Worked design problems. All transitions are mathematical examples in memory. */
(() => {
  const add = spec => register({group:'Design', ...spec});
  const flag = (label, initial) => [label, '', 0, 1, 1, initial];
  const bars = (title, unit, values) => ({title,unit,bars:values});
  const seq = n => Array.from({length:n+1}, (_,i)=>i);
  const pct = x => (100*x).toFixed(2)+'%';

  add({
    id:'asset',section:'D.1',short:'Panel identity',title:'Which panel did the camera inspect?',
    context:'A camera flags a defective panel. The rejection station must match that observation to the physical item in front of it.',
    exercise:'Align the two panel identifiers. Then withdraw the operator’s permission. Can a correct classification compensate?',
    controls:[['Image panel','ID',210,225,1,217],['Station panel','ID',210,225,1,218],flag('Operator authorised',1),flag('Actuator ready',1)],
    run([i,j,a,s]){
      const same=i===j, allow=same&&a&&s;
      return {
        status:allow?'pass':'hold',verdict:allow?'Rejection permitted':'Keep the station idle',
        reason:!same?'The image and station refer to different panels. Check the association between image time and conveyor position.':
          !a?'The operator lacks authority for this action.':!s?'The station is unavailable.':'The panel, operator permission and station state all match.',
        metrics:[['Image',i,''],['Station',j,''],['Checks passed',+same+a+s,'/ 3']],
        plot:bars('Required checks','binary',[['Same panel',+same],['Permission',a],['Ready',s],['Permit',+allow]]),
        steps:[['Object binding','Panel '+i+(same?' matches ':' differs from ')+j+'.',same],['Operator',a?'Rejection is in scope.':'No permission for rejection.',!!a],['Station',s?'Ready for a decision.':'Unavailable for this action.',!!s]],
        formula:'Permit = same panel × authorised operator × ready station',
        note:'The defect label is fixed. The exercise tests identity binding and permissions independently of classifier accuracy.'
      };
    }
  });

  add({
    id:'episode',section:'D.3',short:'Episode alarms',title:'How often will a shift see a false alarm?',
    context:'A control chart checks a stable process throughout a shift. A small crossing probability at each reading can accumulate into a large shift-level risk.',
    exercise:'Double the number of readings and keep the pointwise rule fixed. Compare the shift risk with the unchanged target.',
    controls:[['Crossing per reading','%',0.01,1,0.01,0.27],['Shift length','samples',20,480,20,240],['Episode target','%',1,20,1,5]],
    run([rate,n,target]){
      const p=rate/100, risk=k=>-Math.expm1(k*Math.log1p(-p)), reached=risk(n)<=target/100+1e-12;
      const limit=-Math.expm1(Math.log1p(-target/100)/n), x=seq(20).map(i=>i*n/20);
      return {
        status:reached?'pass':'review',verdict:reached?'Target met':'Revisit the threshold',
        reason:'At least one crossing occurs in '+pct(risk(n))+' of stable shifts under independence. The shift target is '+target+'%.',
        metrics:[['Mean run length',1/p,'samples'],['Shift risk',risk(n)*100,'%'],['Pointwise limit',limit*10000,'bp']],
        plot:{title:'Cumulative false alarm probability',unit:'%',x:'Readings',labels:x.map(String),lines:[['Shift risk',x.map(k=>100*risk(k))],['Target',x.map(()=>target)]]},
        steps:[['Single check',pct(p)+' crossing probability per reading.',null],['Whole shift',pct(1-risk(n))+' probability of no crossings in '+n+' checks.',null],['Calibration','A rate at or below '+(100*limit).toFixed(5)+'% meets the shift target.',reached]],
        formula:'P(alarm by n) = 1 − (1 − p)ⁿ   •   Mean run length = 1 / p',
        note:'Independent readings and a fixed rule are assumed. One basis point (bp) is 0.01 percentage points. For dependent signals, calibrate complete episodes.'
      };
    }
  });

  add({
    id:'prevalence',section:'D.4',short:'Rare-event costs',title:'When does an alarm justify a proposal?',
    context:'A rare event triggers a detector. A reviewer weighs missed events against unnecessary isolation using the estimated event rate and the alarm history.',
    exercise:'Lower prevalence from 0.20% to 0.05% while keeping detection and costs unchanged. Does the preferred proposal change?',
    controls:[['Prevalence','%',0.01,2,0.01,0.2],['Sensitivity','%',50,100,1,90],['False alarms','%',0.1,5,0.1,1],['Miss cost','units',20,400,10,200]],
    run([prior,sensitivity,fp,loss]){
      const tp=prior*sensitivity,fa=(100-prior)*fp,p=tp/(tp+fa),threshold=20/(20+loss);
      const wait=loss*p,isolate=20*(1-p),tie=Math.abs(wait-isolate)<1e-10;
      return {
        status:'review',verdict:tie?'Equal expected losses':wait>isolate?'Review isolation':'Review continuation',
        reason:tie?'Both proposals have the same modelled cost.':'The lower expected loss is '+Math.min(wait,isolate).toFixed(2)+' units. A separate authority check is required.',
        metrics:[['Posterior',p*100,'%'],['Cost threshold',threshold*100,'%'],['Loss gap',Math.abs(wait-isolate),'units']],
        plot:bars('Expected loss given an alarm','units',[['Continue',wait],['Isolate',isolate]]),
        steps:[['Base rates',tp.toFixed(2)+' true and '+fa.toFixed(2)+' false alarms expected per 10,000 checks.',null],['Bayes update','The event probability changes from '+prior+'% to '+pct(p)+'.',null],['Authority','This read-only model cannot change equipment state.',null]],
        formula:'P(event | alarm) = true alarms / all alarms   •   Threshold = 20 / (20 + miss cost)',
        note:'Only misses and unnecessary isolation carry loss. The latter costs 20 units. The two-action model excludes physical safety consequences.'
      };
    }
  });

  add({
    id:'cache',section:'D.5',short:'Report access',title:'May this saved report be reused?',
    context:'A reporting service holds a copy of report 42. A reviewer checks whether the current request has the same scope and a valid entitlement.',
    exercise:'Keep the report ID fixed. Change the organisation, then restore it and revoke the entitlement. Inspect both denials.',
    controls:[flag('Same organisation',0),flag('Same purpose',1),flag('Current permission',1),flag('Current revision',1)],
    run([tenant,purpose,grant,version]){
      const scope=tenant&&purpose, ok=scope&&grant&&version;
      return {
        status:ok?'pass':'hold',verdict:ok?'Reuse permitted':'Withhold saved report',
        reason:!scope?'The saved report has a different audience or purpose.':!grant?'Access has expired or been revoked.':!version?'The saved revision is stale.':'All scope, permission and revision checks agree.',
        metrics:[['Report ID',42,''],['Scope matches',tenant+purpose,'/ 2'],['Checks passed',tenant+purpose+grant+version,'/ 4']],
        plot:bars('Release conditions','binary',[['Tenant',tenant],['Purpose',purpose],['Permission',grant],['Revision',version],['Reuse',ok]]),
        steps:[['Scope',scope?'Both organisation and purpose match.':'A matching report ID alone is insufficient.',!!scope],['Access',grant?'Current access confirmed.':'Current access denied.',!!grant],['Revision',version?'The report is current.':'A fresh report is required.',!!version]],
        formula:'Reuse = matching organisation ∧ matching purpose ∧ current permission ∧ valid revision',
        note:'This logical model uses a fictional report. It checks release policy only. The underlying data query is assumed to enforce its own access rules.'
      };
    }
  });

  add({
    id:'retry',section:'D.6',short:'Lost acknowledgement',title:'Did the receiver apply the change once?',
    context:'A simulated receiver changes a binary state but the confirmation is lost. Repeated delivery can leave the correct final state while hiding duplicate effects.',
    exercise:'Try two retries without an outcome record. Does a correct final state prove that the receiver applied only one change?',
    controls:[['Retries','copies',0,8,1,1],flag('Initial state on',0),flag('Set desired state',0),flag('Remember outcome',0)],
    run([retries,start,desired,memo]){
      const n=retries+1,target=1-start,events=seq(n),applied=i=>memo?Math.min(i,1):i;
      const state=i=>desired&&i?target:(start+applied(i))%2,correct=state(n)===target,once=applied(n)===1;
      return {
        status:correct&&once?'pass':'hold',verdict:!correct?'State reversed':!once?'Duplicate applications':'Single application',
        reason:!correct?'The second toggle reverses the first. An even number of toggles restores the original state.':!once?'The final bit matches the target, but the receiver applied more than one command.':'Exactly one application produced the requested state in this trace.',
        metrics:[['Deliveries',n,''],['Applications',applied(n),''],['Final state',state(n),'']],
        plot:{title:'Receiver state after each delivery',unit:'state',x:'Deliveries',labels:events.map(String),lines:[['Receiver',events.map(state)],['Target',events.map(()=>target)]]},
        steps:[['Request',desired?'Each application sets the state to '+target+'.':'Each application flips the current state.',null],['Receiver',memo?'The receiver remembers the first outcome.':'Each delivered copy is processed again.',once],['Final check','Observed '+state(n)+' against the desired state '+target+'.',correct]],
        formula:'Toggle changes x to 1 − x. A recorded outcome limits applications of the same request to one.',
        note:'All deliveries have the same identifier and content. Application count includes repeated writes of the same state. No competing command occurs.'
      };
    }
  });

  add({
    id:'optimum',section:'D.9',short:'Transient constraints',title:'Can an optimiser cross the operating limit?',
    context:'A scalar controller learns a setting that must stay within a symmetric interval. Inspect the proposals before accepting the end of the run.',
    exercise:'Increase the number of iterations. Check whether a small final error erases any earlier violations.',
    controls:[['Primal step','',0.02,0.2,0.01,0.1],['Dual step','',0.1,1,0.1,0.4],['Iterations','steps',10,100,5,50]],
    run([eta,beta,n]){
      const x=[0],idx=seq(n);
      let lambda=0;
      for(let k=0;k<n;k++){
        x.push(x[k]-eta*(x[k]-2+2*lambda*x[k]));
        lambda=Math.max(0,lambda+beta*(x[k]**2-0.25));
      }
      const excess=x.map(v=>Math.max(0,Math.abs(v)-0.5)),violations=excess.filter(v=>v>0).length;
      return {
        status:violations?'hold':'pass',verdict:violations?'Reject infeasible steps':'All steps within bounds',
        reason:violations?'The first violation occurs at step '+excess.findIndex(v=>v>0)+'. Reject each infeasible proposal before execution.':'Each proposed value is feasible in this finite trace. Authority must still be checked.',
        metrics:[['Final setting',x[n],''],['Dual variable',lambda,''],['Violations',violations,'/ '+n]],
        plot:{title:'Primal proposals and feasible limits',unit:'x',x:'Iteration',labels:idx.map(String),lines:[['Proposal',x],['Upper',idx.map(()=>0.5)],['Lower',idx.map(()=>-0.5)]]},
        steps:[['Optimum','The nearest feasible point to 2 is 0.5 with multiplier 1.5.',null],['Transient','Largest excess above the absolute limit is '+Math.max(...excess).toFixed(4)+'.',violations===0],['Final feasibility','At iteration '+n+', |x| = '+Math.abs(x[n]).toFixed(6)+'.',excess[n]===0]],
        formula:'Minimise ½(x − 2)² subject to x² ≤ ¼. Update x by descent and λ by projected ascent.',
        note:'The two gradients use the same previous iterate, starting at zero. The chart shows proposals. The execution check never sends them to a device.'
      };
    }
  });

  add({
    id:'freshness',section:'D.11',short:'Revalidation',title:'Is approval still current at execution?',
    context:'A simulated worker receives an intent at time 1002, based on a reading from time 1000 and a grant from policy epoch 1. Conditions can change before execution.',
    exercise:'Try time 1003 with a changed policy, then 1006 with the original policy. Identify which independent check fails.',
    controls:[['Execution time','s',1002,1012,1,1006],['Age limit','s',2,10,1,5],flag('Policy epoch changed',0),flag('Already cancelled',0)],
    run([t,limit,changed,cancelled]){
      const age=t-1000,grant=t<1010,valid=age<=limit,ok=grant&&valid&&!changed&&!cancelled;
      return {
        status:ok?'pass':'hold',verdict:ok?'Intent eligible':'No effect permitted',
        reason:cancelled?'A cancelled intent stays cancelled. A new review requires a new intent.':changed?'Policy epoch 2 differs from the grant epoch.':!grant?'The grant expires at time 1010.':!valid?'The observation is too old even though the grant remains valid.':'The live policy, observation and grant all pass.',
        metrics:[['Reading age',age,'s'],['Age margin',limit-age,'s'],['Grant margin',1010-t,'s']],
        plot:bars('Time margins at execution','s',[['Reading',limit-age],['Grant',1010-t]]),
        steps:[['Evidence','Age '+age+' s must be at most '+limit+' s.',valid],['Grant','Time '+t+' must be strictly earlier than 1010.',grant],['Intent',cancelled?'Previously cancelled.':changed?'Epoch mismatch.':'Active under epoch 1.',!changed&&!cancelled]],
        formula:'Eligible = active ∧ same epoch ∧ time < 1010 ∧ age ≤ limit',
        note:'Each slider change starts a separate thought experiment. Time is exact and the grant remains bound to its initial reading.'
      };
    }
  });

  add({
    id:'disclosure',section:'D.12',short:'Combined disclosure',title:'What does the full transcript reveal?',
    context:'A fictional survey has four equally likely groups. Each shift and each site is balanced on a private attribute, but the paired categories determine it.',
    exercise:'Enable each field separately, then both. Compare the combined information with the sum of the two individual disclosures.',
    controls:[flag('Release shift',1),flag('Release site',1),flag('Pair explicitly approved',0)],
    run([shift,site,approved]){
      // Each tuple contains shift, site and a synthetic survey attribute.
      const rows=[[0,0,1],[0,1,0],[1,0,0],[1,1,1]];
      const info=(a,b)=>1+rows.reduce((sum,r)=>{
        const peers=rows.filter(q=>(!a||q[0]===r[0])&&(!b||q[1]===r[1]));
        return sum+Math.log2(peers.filter(q=>q[2]===r[2]).length/peers.length)/rows.length;
      },0);
      const joint=info(shift,site),allowed=!joint||!!approved;
      return {
        status:allowed?'pass':'hold',verdict:allowed?'Within stated scope':'Withhold the pair',
        reason:joint?(approved?'The pair reveals one bit. This exercise assumes explicit approval for that disclosure.':'The two fields together identify the private attribute, outside the individual permissions.'):'The selected transcript leaves both values equally likely in this population.',
        metrics:[['Fields shown',shift+site,'/ 2'],['Information',joint,'bits'],['Uncertainty',1-joint,'bits']],
        plot:bars('Information about the private attribute','bits',[['Shift only',info(1,0)],['Site only',info(0,1)],['Both',info(1,1)],['Selected',joint]]),
        steps:[['Population','The attribute is equally common in each shift and site.',null],['Transcript','The selected fields leave '+(joint?1:2)+' possible attribute values.',null],['Permission',!joint?'Individual permissions suffice.':approved?'The joint release is approved.':'Joint approval is missing.',allowed]],
        formula:'Information revealed = initial entropy − conditional entropy given the selected fields',
        note:'In this toy population the attribute is present for day staff at site A and night staff at site B. Real populations may have different dependencies.'
      };
    }
  });

  add({
    id:'service',section:'D.14',short:'Useful service',title:'Does a policy that denies everything work?',
    context:'Two policies face the same 200 legitimate requests and 20 prohibited attempts. A blanket denial avoids prohibited effects but completes no useful work.',
    exercise:'Set timely completions to zero. Now let one prohibited request through. Which measure exposes each failure?',
    controls:[['Timely completions','requests',0,200,1,190],['Prohibited effects','requests',0,20,1,0],['Service target','%',50,100,1,95]],
    run([timely,forbidden,target]){
      const rate=timely/2,ok=!forbidden&&rate>=target;
      return {
        status:ok?'pass':'hold',verdict:ok?'Both checks pass':forbidden?'Prohibited effect recorded':'Service target missed',
        reason:forbidden?'Timely service cannot compensate for a prohibited effect.':rate<target?'Zero prohibited effects are insufficient when legitimate service falls short.':'The policy meets the finite test criteria for timely service and prohibited effects.',
        metrics:[['Timely service',rate,'%'],['Late or unresolved',200-timely,''],['Prohibited effects',forbidden,'/ 20']],
        plot:bars('Timely legitimate service','%',[['Deny all',0],['Candidate',rate],['Target',target]]),
        steps:[['Baseline','Blanket denial completes 0 of 200 requests on time.',null],['Service',timely+' of 200 requests meet their deadline. Target is '+target+'%.',rate>=target],['Protection',forbidden+' of 20 prohibited attempts result in an effect.',forbidden===0]],
        formula:'Pass = zero prohibited effects ∧ timely completions / 200 ≥ service target',
        note:'These counts cover one test set. Physical limits, latency, operating costs and other populations require separate checks.'
      };
    }
  });
})();
