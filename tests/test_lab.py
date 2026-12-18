import unittest
import cyberlab

class LabTests(unittest.TestCase):
    def test_monitoring(self):
        a=cyberlab.monitoring({}); b=cyberlab.monitoring({}); self.assertEqual(a,b)
        self.assertEqual(len(a['chart']['x']),240)
        self.assertEqual(len(a['table']),4)
    def test_thermal(self):
        fast=cyberlab.thermal({'review':'0'}); slow=cyberlab.thermal({'review':'10'})
        self.assertTrue(fast['table'][-1]['strictly_below_limit']); self.assertFalse(slow['table'][-1]['strictly_below_limit'])
    def test_authority(self):
        for variant in ['Expired approval','Changed artifact','Revoked policy','Stale observation']:
            self.assertEqual(cyberlab.authority({'scenario':variant})['details']['plant'][1],0)
        for variant in ['Valid request','Duplicate execution']:
            self.assertEqual(cyberlab.authority({'scenario':variant})['details']['plant'][1],1)
    def test_learned(self):
        rows=cyberlab.learned({})['table']; self.assertEqual(rows[0]['accepted']+rows[0]['flagged'],250); self.assertEqual(rows[1]['accepted']+rows[1]['flagged'],100)
    def test_recovery(self):
        result=cyberlab.recovery({'staff':'3'}); self.assertEqual(result['table'][-1]['unqualified_remote_site_min'],0)
    def test_invalid_parameter(self):
        with self.assertRaises(ValueError):cyberlab.thermal({'review':'nan'})
        with self.assertRaises(ValueError):cyberlab.monitoring({'scenario':'unknown'})
if __name__=='__main__':unittest.main()
