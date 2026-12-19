# Zâyiçe derleme: src/template.html içindeki /*@@dosya@@*/ yerlerine src/ dosyalarını koyar.
# Çıktı: dist/zayice.html (masaüstü) ve dist/mobil/ (PWA: index.html, sw.js, simgeler)
import re, os, hashlib, shutil
os.chdir(os.path.dirname(os.path.abspath(__file__)))
t = open('src/template.html', encoding='utf-8').read()
def fill(m):
    return open('src/' + m.group(1), encoding='utf-8').read()
html = re.sub(r'/\*@@([\w.]+)@@\*/', fill, t)
os.makedirs('dist/mobil', exist_ok=True)
open('dist/zayice.html', 'w', encoding='utf-8').write(html)
head = open('src/pwa_head.html', encoding='utf-8').read(); reg = open('src/pwa_reg.html', encoding='utf-8').read()
i = html.index('</title>') + len('</title>\n'); mob = html[:i] + head + html[i:]
j = mob.rindex('\n\n</body>'); mob = mob[:j] + '\n' + reg + mob[j + 1:]
open('dist/mobil/index.html', 'w', encoding='utf-8').write(mob)
h = hashlib.sha1(mob.encode('utf-8')).hexdigest()[:10]
sw = re.sub(r"const CACHE = 'zayice-[^']*';", f"const CACHE = 'zayice-{h}';", open('src/sw_template.js', encoding='utf-8').read())
open('dist/mobil/sw.js', 'w', encoding='utf-8').write(sw)
for f in os.listdir('repo'): shutil.copy('repo/' + f, 'dist/mobil/' + f)
print('ok', len(html), 'sw', h)
