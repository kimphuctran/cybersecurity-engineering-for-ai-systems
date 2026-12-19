"""Bundle the teaching cases without any HTTP or Python runtime dependency."""
from pathlib import Path
import re
root=Path(__file__).resolve().parent
web=root/'web'
def bundle():
    doc=(web/'cases.html').read_text(encoding='utf8')
    doc=doc.replace('<body>', '<body data-offline>')
    doc=doc.replace('<link rel="stylesheet" href="cases.css">','<style>'+ (web/'cases.css').read_text(encoding='utf8')+'</style>')
    doc=re.sub(r'<script src="([a-z]+\.js)"></script>',lambda m:'<script>\n'+(web/m[1]).read_text(encoding='utf8')+'\n</script>',doc)
    return doc.replace('<a id="python" href="index.html">Python labs ↗</a>', '<span hidden id="python"></span>')
if __name__=='__main__':
    (root/'CyberLab.html').write_text(bundle(),encoding='utf8')
