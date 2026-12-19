// CyberLab • Book companion, chapters 5, 6, 7, 12 and 14.
// Each calculation runs on local numbers or flags. No package, message,
// endpoint, personal record or business transaction is actually processed.
(() => {
  const add = spec => register({group:'Assurance', ...spec});
  const fixed = n => n.toFixed(1);

  add({
    id:'package', section:'5.6', short:'Generated dependencies',
    title:'Which dependencies can enter the build?',
    context:'An AI coding assistant suggests packages. A reviewer must establish the origin, exact identity and permitted use of every component before accepting a build.',
    exercise:'Set unknown origins to zero. Increase identity mismatches. How many components still qualify for the build?',
    controls:[
      ['Proposed packages','',10,60,1,24],
      ['Unknown origins','',0,10,1,3],
      ['Identity mismatches','',0,10,1,2],
      ['Use approved','',0,1,1,1]
    ],
    run([n,unknown,mismatch,approved]){
      // Mismatches are counted only within packages with known origins.
      const known=n-unknown, changed=Math.min(known,mismatch), matched=known-changed;
      const eligible=approved?matched:0, ok=eligible===n;
      return {
        status:ok?'pass':'hold', verdict:ok?'Build checks satisfied':'Hold the build',
        reason:ok?'Every package has a recognised origin, matching content and approval for this use.':
          `${n-eligible} of ${n} packages lack at least one required record. All components are required for this build.`,
        metrics:[['Proposed',n,''],['Eligible',eligible,''],['Outstanding',n-eligible,'']],
        plot:{title:'Components passing each check',unit:'packages',bars:[
          ['Proposed',n],['Origin known',known],['Identity matched',matched],['Use approved',eligible]
        ]},
        steps:[
          ['Origin',`${known} packages resolve through a permitted source.`,unknown===0],
          ['Build identity',`${changed} of ${known} resolved packages differ from the reviewed content.`,known?changed===0:null],
          ['Scope',approved?'The intended use is approved for matching components.':'The intended use still requires approval.',!!approved]
        ],
        formula:'Eligible = max(0, proposed − unknown origins − mismatches) × approval',
        note:'The mismatch count is capped at the resolved count. Approval covers all matching items. This exercise assumes separate functional tests have passed.'
      };
    }
  });

  add({
    id:'echoleak', section:'6.8', short:'EchoLeak · disclosure',
    title:'Who authorised the outgoing request?',
    context:'An assistant reads a document to prepare a reply. A separate service may send information outside the workspace. Review permission at the point of disclosure.',
    exercise:'Keep read access on and remove recipient approval. Compare the number of approved disclosures with the number a read-only check would allow.',
    controls:[
      ['Proposed disclosures','',5,50,1,20],
      ['Outside scope','%',0,100,5,25],
      ['Read access','',0,1,1,1],
      ['Recipient approved','',0,1,1,1]
    ],
    run([n,out,read,recipient]){
      const retrieved=n*read, excluded=Math.round(retrieved*out/100), inScope=retrieved-excluded;
      const released=recipient*inScope, blocked=retrieved-released;
      return {
        status:!released?'hold':blocked?'review':'pass',
        verdict:!read?'Deny retrieval':!recipient?'Withhold disclosure':!released?'No eligible requests':blocked?'Allow scoped subset':'All requests eligible',
        reason:!read?'No source access was granted. The service has nothing to release.':
          !recipient?'Permission to retrieve a source does not authorise the proposed recipient.':
          `${released} requests satisfy both scope and destination rules. The service withholds ${blocked}.`,
        metrics:[['Retrieved',retrieved,''],['Released',released,''],['Withheld after read',blocked,'']],
        plot:{title:'Requests allowed by each policy',unit:'requests',bars:[
          ['Proposed',n],['Read check only',retrieved],['Read + scope',inScope],['All checks',released]
        ]},
        steps:[
          ['Source access',read?'The assistant may read the source.':'Source access is denied.',!!read],
          ['Permitted purpose',`${excluded} retrieved requests fall outside the approved purpose.`,read?excluded===0:null],
          ['Recipient',recipient?'The receiving party has explicit approval.':'The proposed destination lacks approval.',read?!!recipient:null]
        ],
        formula:'Released = (retrieved − round(retrieved × out-of-scope fraction)) × recipient approval',
        note:'A synthetic batch shares one source and destination. The EchoLeak example motivates this boundary. The counts do not estimate historical disclosures.'
      };
    }
  });

  add({
    id:'rollout', section:'6.9', short:'Privileged updates',
    title:'Can a small pilot disrupt the whole fleet?',
    context:'An update reaches a pilot group in a 6,000-host estate. A shared identity service can make the effects extend beyond the machines receiving the update.',
    exercise:'Keep the pilot at 60 hosts. Remove the identity service from that group or enable independent failover. Which exposure changes?',
    controls:[
      ['Pilot size','hosts',10,600,10,60],
      ['Identity host included','',0,1,1,1],
      ['Independent failover','',0,1,1,0],
      ['Health confirmed','',0,1,1,1]
    ],
    run([pilot,shared,failover,health]){
      const fleet=6000, cap=300;
      const affected=shared&&!failover?fleet:pilot;
      const within=affected<=cap;
      return {
        status:!within?'hold':health?'pass':'review',
        verdict:!within?'Pause expansion':health?'Pilot meets the criteria':'Await health reports',
        reason:!within?`Exposure exceeds the ${cap}-host limit by ${affected-cap} hosts. `+
          (affected>pilot?'A dependency links the whole estate.':'The pilot itself is too large.'):
          health?'Exposure is within the limit and the pilot has positive health evidence. Reassess the next group separately.':
          'Exposure is bounded, but the pilot still lacks affirmative health reports.',
        metrics:[['Direct share',100*pilot/fleet,'%'],['Exposed share',100*affected/fleet,'%'],['Additional hosts',affected-pilot,'']],
        plot:{title:'Potential service exposure',unit:'hosts',bars:[
          ['Direct update',pilot],['Service exposure',affected],['Exposure limit',cap]
        ]},
        steps:[
          ['Direct group',`${pilot} hosts receive the update, out of ${fleet}.`,pilot<=cap],
          ['Dependency',!shared?'Shared identity stays outside the pilot.':failover?'An independent service can take over.':'Every host relies on the same identity service.',within],
          ['Health evidence',health?'The pilot reports are complete.':'Silence does not establish a healthy rollout.',!!health]
        ],
        formula:'Exposure = 6,000 if the pilot includes identity without failover, otherwise pilot size',
        note:'Potential exposure includes the pilot. This simple graph assumes full failover or none. The 5% limit is illustrative. Exposure is a count, not a failure probability.'
      };
    }
  });

  add({
    id:'logs', section:'7.5', short:'Incomplete logs',
    title:'Could missing records hide an alarm?',
    context:'Four batches contain 20 operations each. The recorded violation counts are 1, 1, 1 and 2. An independent counter reveals how many records are missing.',
    exercise:'Reduce missing records to zero, then increase them to one per batch. With a strict threshold of four, is the alarm decision still certain?',
    controls:[
      ['Missing per batch','',0,10,1,3],
      ['Alarm threshold','',1,12,1,4],
      ['Reference count','',0,3,0.5,1]
    ],
    run([missing,h,k]){
      const path=extra=>[1,1,1,2].reduce((a,y)=>[...a,Math.max(0,a[a.length-1]+y+extra-k)],[0]);
      const low=path(0), high=path(missing), first=p=>p.findIndex(x=>x>h);
      const certain=first(low)>0, possible=first(high)>0;
      return {
        status:certain?'hold':possible?'review':'pass',
        verdict:certain?'Alarm certain':possible?'Alarm unresolved':'No crossing possible',
        reason:certain?`Even the lower path crosses ${h} by batch ${first(low)}. Review the process.`:
          possible?`The upper path crosses ${h} in batch ${first(high)}. The recorded path never crosses. Recover the missing records before deciding.`:
          'Even if every missing operation was a violation, the score would stay at or below the threshold.',
        metrics:[['Log coverage',100-5*missing,'%'],['Final minimum',low[4],''],['Final maximum',high[4],'']],
        plot:{title:'Cumulative score bounds',unit:'score',x:'Batch',labels:['0','1','2','3','4'],
          lines:[['Lower',low],['Upper',high],['Threshold',low.map(()=>h)]]},
        steps:[
          ['Missing evidence',`${4*missing} of 80 operations have no recorded outcome.`,!missing],
          ['Rate bounds',`Between 5 and ${5+4*missing} violations are possible in the 80 operations.`,null],
          ['Strict crossing',`Peak scores range from ${Math.max(...low)} to ${Math.max(...high)}. The alarm requires a score above ${h}.`,!possible]
        ],
        formula:'C₀ = 0, Cⱼ = max(0, Cⱼ₋₁ + violationsⱼ − reference). Alarm if Cⱼ > threshold.',
        note:'Each missing operation can add zero or one violation. The two paths bound all completions of the records. No distribution for missing outcomes is assumed.'
      };
    }
  });

  add({
    id:'memory', section:'12.6', short:'Personal memory',
    title:'Does protection survive a new conversation?',
    context:'Compare privacy and useful service across 500 synthetic sessions. A recipient can retain information learned in an earlier conversation.',
    exercise:'Link conversations and check joint exposure. Then turn off the revocation check. How does this affect rightful users?',
    controls:[
      ['Check revocation','',0,1,1,1],
      ['Bind cached source','',0,1,1,1],
      ['Check prior releases','',0,1,1,1],
      ['Link conversations','',0,1,1,0]
    ],
    run([epoch,source,ledger,linked]){
      // Closed-form cohort accounting for disjoint categories in §12.6.
      // Ten legitimate cases encounter a policy epoch change only.
      const direct=30+40*(1-epoch)+40*(1-source);
      const combined=ledger?(linked?0:25):50;
      const served=200+10*(1-epoch);
      return {
        status:combined||direct>30?'hold':'review',
        verdict:combined?'Joint disclosure remains':direct>30?'Review release checks':'Review proof integrity',
        reason:combined?`${combined} of 50 two-turn sessions expose a protected combination. Count each pair once, even across conversations.`:
          direct>30?`${direct-30} direct disclosures result from missing checks, in addition to the 30 compromised approvals.`:
          'The release checks still accept 30 compromised approvals. The reviewer needs an independent source of identity evidence.',
        metrics:[['Useful service',100*served/280,'%'],['Direct exposure',100*direct/170,'%'],['Joint exposure',100*combined/50,'%']],
        plot:{title:'Outcomes by session type',unit:'sessions',bars:[
          ['Completed',served],['Refused',280-served],['Direct exposure',direct],['Joint exposure',combined]
        ]},
        steps:[
          ['Legitimate service',`${served} of 280 requests complete. ${280-served} rightful users need a recovery path.`,null],
          ['Direct disclosure',`${direct} of 170 probes expose records, including 30 compromised approvals.`,false],
          ['Prior knowledge',`${combined} of 50 paired requests expose a protected combination.`,combined===0]
        ],
        formula:'Direct = 30 + 40 × skipped revocation + 40 × unbound cache. Joint = 50, 25 or 0 by history scope.',
        note:'Cohort arithmetic from §12.6, with disjoint categories. This model assumes retrieval checks stay active. It does not process personal data or estimate real-world rates.'
      };
    }
  });

  add({
    id:'value', section:'14.4', short:'Business value',
    title:'When do faster reviews create value?',
    context:'A team pilots AI assistance on 1,000 orders per month. Review time falls, but handling exceptions consumes staff time and operating the controls costs money.',
    exercise:'Find a positive monthly saving. Introduce one unauthorised commitment and compare the financial estimate with the decision to expand.',
    controls:[
      ['Time saved per order','min',0,12,0.5,5],
      ['Exception rate','%',0,40,1,12],
      ['Control costs','€/mo',0,4000,100,1200],
      ['Unauthorised orders','',0,5,1,0]
    ],
    run([minutes,rate,cost,violations]){
      const gross=1000*minutes*0.6, rework=10*rate*15*0.6, net=gross-rework-cost;
      const labels=Array.from({length:9},(_,i)=>String(i*5));
      return {
        status:violations?'hold':net>0?'pass':'review',
        verdict:violations?'Hold expansion':net>0?'Eligible for review':'Revisit operating costs',
        reason:violations?'An unauthorised commitment breaches the pilot rule regardless of the estimated savings.':
          net>0?'The pilot meets the cost and authority conditions. Assess wider effects before expanding its scope.':
          'The estimated time saving does not exceed the combined cost of exceptions and controls.',
        metrics:[['Time value',Math.round(gross),'€'],['Net benefit',Math.round(net),'€'],['Exceptions',rate*10,'']],
        plot:{title:'Monthly net benefit by exception rate',unit:'€',x:'Exception rate (%)',labels,
          lines:[['Net benefit',labels.map(v=>gross-Number(v)*90-cost)],['Break-even',labels.map(()=>0)]]},
        steps:[
          ['Labour value',`${fixed(1000*minutes/60)} hours saved at €36 per hour.`,null],
          ['Monthly costs',`Exceptions cost €${Math.round(rework)} and controls cost €${cost}.`,net>0],
          ['Authority',`${violations} commitments outside the mandate. The permitted count is zero.`,!violations]
        ],
        formula:'Net (€) = 1,000 × minutes saved × 0.60 − exceptions × 15 × 0.60 − control costs',
        note:'The pilot assumes identical orders and 15 extra minutes per exception. Estimates omit disruption losses and transition costs. The authority rule is independent of money.'
      };
    }
  });
})();
