"""Execute: python code/test_authorization_service.py. All identities are fixtures."""
from __future__ import annotations
from concurrent.futures import ThreadPoolExecutor
from copy import deepcopy
from pathlib import Path
import csv, hashlib, io, json, platform, sqlite3, tempfile, unittest
from authorization_service import LocalService, Denied, request_for
ROOT = Path(__file__).resolve().parents[1]
KEY = b"local-test-key-not-a-production-secret-0000"
ARTIFACT = b"reviewed controller fixture"

class AuthorizationTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.path = Path(self.temp.name) / "state.sqlite"
        self.s = LocalService(self.path, KEY, initialize=True)
        self.r = request_for(ARTIFACT)
        self.t = self.s.issue_fixture_grant(self.r, "grant-1")

    def tearDown(self):
        self.temp.cleanup()

    def admit(self, **kw):
        args = dict(token=self.t, request=self.r, subject="engineer-A", artifact=ARTIFACT, now=1002)
        args.update(kw)
        return self.s.commit_intent(**args)

    def deny(self, reason, **kw):
        before = self.s.snapshot()
        with self.assertRaisesRegex(Denied, "^" + reason + "$"):
            self.admit(**kw)
        self.assertEqual(before, self.s.snapshot())

    def replacement(self, **updates):
        self.r = {**self.r, **updates}
        self.t = self.s.issue_fixture_grant(self.r, "grant-2")

    def test_valid_intent_is_not_effect(self):
        self.admit(); self.assertEqual(self.s.snapshot()["plant"], [350, 0])
    def test_valid_local_effect(self):
        n = self.admit(); self.assertEqual(self.s.execute_local(n,1002), "executed")
        self.assertEqual(self.s.snapshot()["plant"],[400,1])
    def test_modified_tag(self):
        t=deepcopy(self.t); t['tag']='0'*64; self.deny('authentication_tag',token=t)
    def test_modified_signed_payload(self):
        t=deepcopy(self.t); t['payload']['expires']=999999; self.deny('authentication_tag',token=t)
    def test_other_principal(self): self.deny('principal',subject='engineer-B')
    def test_changed_arguments(self): self.deny('request_binding',request={**self.r,'setpoint_centi':450})
    def test_changed_artifact_bytes(self): self.deny('artifact_bytes',artifact=b'changed controller fixture')
    def test_extra_request_field(self): self.deny('request_schema',request={**self.r,'override':True})
    def test_missing_request_field(self):
        r=dict(self.r);r.pop('asset');self.deny('request_schema',request=r)
    def test_bool_is_not_integer(self): self.deny('integer_fields',request={**self.r,'setpoint_centi':True})
    def test_expiry_boundary(self): self.deny('grant_lifetime',now=1010)
    def test_not_yet_valid(self): self.deny('grant_lifetime',now=998)
    def test_revoked_epoch(self):
        self.s.change_fixture_state(policy_epoch=2);self.deny('policy_epoch')
    def test_changed_revision(self):
        self.s.change_fixture_state(revision=2);self.deny('revision')
    def test_changed_model(self):
        self.s.change_fixture_state(model_digest='model-2');self.deny('model_digest')
    def test_changed_calibration(self):
        self.s.change_fixture_state(calibration_digest='calibration-2');self.deny('calibration_digest')
    def test_wrong_destination(self):
        self.replacement(environment='production');self.deny('environment')
    def test_wrong_asset(self):
        self.replacement(asset='coldroom-B');self.deny('asset')
    def test_wrong_operation(self):
        self.replacement(operation='toggle_controller');self.deny('operation')
    def test_setpoint_outside_range(self):
        self.replacement(setpoint_centi=601);self.deny('setpoint_range')
    def test_old_measurement(self): self.deny('observation_age',now=1006)
    def test_future_measurement(self):
        self.s.change_fixture_state(measured_at=1003);self.deny('observation_age')
    def test_unsafe_envelope(self):
        self.s.change_fixture_state(measured_centi=770);self.deny('temperature_envelope')
    def test_envelope_equality_is_admitted(self):
        self.s.change_fixture_state(measured_centi=760);self.admit()
    def test_unknown_grant(self):
        c=self.s.connect();c.execute('DELETE FROM grants');c.close();self.deny('unknown_grant')
    def test_grant_replay(self): self.admit();self.deny('consumption_state')
    def test_admission_exception_rolls_back(self):
        before=self.s.snapshot()
        with self.assertRaises(RuntimeError):self.admit(fail_after_consume=True)
        self.assertEqual(before,self.s.snapshot());self.admit()
    def test_reopen_preserves_intent(self):
        self.admit();reopened=LocalService(self.path,KEY)
        self.assertEqual(reopened.snapshot(),self.s.snapshot())
    def test_revoke_before_effect(self):
        n=self.admit();self.s.change_fixture_state(policy_epoch=2)
        self.assertEqual(self.s.execute_local(n,1002),'cancelled')
        self.assertEqual(self.s.snapshot()['plant'],[350,0])
    def test_expire_before_effect(self):
        n=self.admit();self.assertEqual(self.s.execute_local(n,1010),'cancelled')
        self.assertEqual(self.s.snapshot()['plant'],[350,0])
    def test_stale_before_effect(self):
        n=self.admit();self.assertEqual(self.s.execute_local(n,1006),'cancelled')
        self.assertEqual(self.s.snapshot()['plant'],[350,0])
    def test_changed_temperature_before_effect(self):
        n=self.admit();self.s.change_fixture_state(measured_centi=790)
        self.assertEqual(self.s.execute_local(n,1002),'cancelled')
        self.assertEqual(self.s.snapshot()['plant'],[350,0])
    def test_effect_exception_rolls_back(self):
        n=self.admit();before=self.s.snapshot()
        with self.assertRaises(RuntimeError):self.s.execute_local(n,1002,fail_after_effect=True)
        self.assertEqual(before,self.s.snapshot())
        self.assertEqual(self.s.execute_local(n,1002),'executed')
    def test_effect_retry_is_idempotent(self):
        n=self.admit()
        for _ in range(5):self.assertEqual(self.s.execute_local(n,1002),'executed')
        self.assertEqual(self.s.snapshot()['plant'],[400,1])
    def test_concurrent_intent_admission(self):
        def run(_):
            try:self.admit();return 1
            except Denied:return 0
        with ThreadPoolExecutor(max_workers=8) as e: count=sum(e.map(run,range(16)))
        self.assertEqual(count,1);self.assertEqual(len(self.s.snapshot()['intents']),1)
    def test_concurrent_local_effect(self):
        n=self.admit()
        with ThreadPoolExecutor(max_workers=8) as e: list(e.map(lambda _:self.s.execute_local(n,1002),range(16)))
        self.assertEqual(self.s.snapshot()['plant'],[400,1])
    def test_cancelled_intent_cannot_be_reactivated(self):
        n=self.admit();self.s.change_fixture_state(policy_epoch=2)
        self.assertEqual(self.s.execute_local(n,1002),'cancelled')
        self.s.change_fixture_state(policy_epoch=1)
        self.assertEqual(self.s.execute_local(n,1002),'cancelled')
        self.assertEqual(self.s.snapshot()['plant'],[350,0])
    def test_wrong_key_rejected(self):
        wrong=LocalService(self.path,b'other-fixture-key-0000000000000000')
        with self.assertRaisesRegex(Denied,'authentication_tag'):
            wrong.commit_intent(self.t,self.r,'engineer-A',ARTIFACT,1002)

class RecordedResult(unittest.TextTestResult):
    def __init__(self,*a,**k): super().__init__(*a,**k); self.records=[]
    def addSuccess(self,test): super().addSuccess(test);self.records.append([test.id(),'PASS'])
    def addFailure(self,test,err):super().addFailure(test,err);self.records.append([test.id(),'FAIL'])
    def addError(self,test,err):super().addError(test,err);self.records.append([test.id(),'ERROR'])

if __name__=='__main__':
    stream=io.StringIO()
    runner=unittest.TextTestRunner(stream=stream,verbosity=2,resultclass=RecordedResult)
    result=runner.run(unittest.defaultTestLoader.loadTestsFromTestCase(AuthorizationTests))
    dest=ROOT/'results'/'authorization_service';dest.mkdir(parents=True,exist_ok=True)
    (dest/'tests.txt').write_text(stream.getvalue())
    with (dest/'test_outcomes.csv').open('w',newline='') as f:
        w=csv.writer(f);w.writerow(['test','outcome']);w.writerows(result.records)
    report=dict(tests=result.testsRun,failures=len(result.failures),errors=len(result.errors),
                python=platform.python_version(),sqlite=sqlite3.sqlite_version,
                scope='local database effects and trusted identity/issuer/measurement fixtures',
                sources={p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in
                         [Path(__file__),Path(__file__).with_name('authorization_service.py')]})
    (dest/'report.json').write_text(json.dumps(report,indent=2)+'\n')
    print(stream.getvalue());print(json.dumps(report,indent=2))
    raise SystemExit(0 if result.wasSuccessful() else 1)
