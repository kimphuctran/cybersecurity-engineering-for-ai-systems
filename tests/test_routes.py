import re,threading,unittest
from urllib.request import urlopen
from urllib.error import HTTPError
from http.server import ThreadingHTTPServer
import cyberlab
from build_offline import bundle
class Routes(unittest.TestCase):
    def test_bundle(self):
        page=bundle()
        self.assertNotIn('<script src=',page)
        self.assertNotIn('in press',page.lower())
        self.assertIn('Human-Centered Learning Mechanics',page)
        self.assertEqual(page,(cyberlab.ROOT/'CyberLab.html').read_text(encoding='utf8'))
    def test_static(self):
        with ThreadingHTTPServer(('127.0.0.1',0),cyberlab.Handler) as server:
            url='http://127.0.0.1:'+str(server.server_port)+'/'
            task=threading.Thread(target=server.serve_forever,daemon=True)
            task.start()
            try:
                for route in ['','cases.html']:
                    with urlopen(url+route) as f:
                        page=f.read().decode()
                        self.assertIn('Cybersecurity Engineering of AI Systems in Industrial Applications',page)
                        for asset in re.findall(r'(?:href|src)="([a-z]+\.(?:css|js|html))"',page):
                            with urlopen(url+asset) as src:
                                self.assertTrue(src.read())
                with self.assertRaises(HTTPError) as err:
                    urlopen(url+'code/reproduce.py')
                self.assertEqual(err.exception.code,404)
            finally:
                server.shutdown()
                task.join()
