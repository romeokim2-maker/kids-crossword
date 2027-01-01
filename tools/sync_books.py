#!/usr/bin/env python3
"""지원지태 그림책을 놀이터 앱(public/books/)으로 옮긴다.

원본: /mnt/project-files/drawing-detectives/library/ (index.html, books.js, reader.js, img*/)
새 편(4탄, 5탄 …)이 books.js와 img4/ 등에 추가되면 이 스크립트를 다시 돌리고
public/sw.js 의 CACHE 이름을 올린 뒤 main 에 푸시하면 된다.
"""
import re, shutil, sys
from pathlib import Path

SRC = Path(sys.argv[1] if len(sys.argv) > 1 else '/mnt/project-files/drawing-detectives/library')
DST = Path(__file__).resolve().parent.parent / 'public' / 'books'

HEAD = '''<base href="/books/">
<link rel="manifest" href="/manifest.webmanifest">
<meta name="theme-color" content="#efe6d2">
<link rel="icon" href="/icons/icon-192.png">
<link rel="apple-touch-icon" href="/icons/apple-180.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="어린이 놀이터">
'''
HOME = ('<a class="home" href="/">⌂ 놀이터</a>\n'
        '<style>.home{position:fixed;left:10px;bottom:10px;z-index:20;background:#fff;color:#3a2a12;'
        'text-decoration:none;border-radius:99px;padding:8px 16px;font:700 18px/1.4 "Gowun Batang",serif;'
        'box-shadow:0 4px 0 rgba(0,0,0,.15)}body:has(#reader:not([hidden])) .home{display:none}</style>\n')
SW = "<script>if('serviceWorker' in navigator)addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}));</script>\n"

def main():
    if DST.exists():
        shutil.rmtree(DST)
    DST.mkdir(parents=True)
    for f in ('books.js', 'reader.js'):
        shutil.copy2(SRC / f, DST / f)
    for d in sorted(SRC.glob('img*')):
        if d.is_dir():
            shutil.copytree(d, DST / d.name)
    html = (SRC / 'index.html').read_text(encoding='utf-8')
    html = html.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n' + HEAD, 1)
    html = re.sub(r'<meta name="claude:[^>]*>\n?', '', html)
    html = re.sub(r'(<body[^>]*>\n)', lambda m: m.group(1) + HOME, html, count=1)
    html = html.replace('</body>', SW + '</body>', 1)
    assert '<base href' in html and 'class="home"' in html and 'serviceWorker' in html
    (DST / 'index.html').write_text(html, encoding='utf-8')
    print('copied to', DST, [p.name for p in sorted(DST.iterdir())])

if __name__ == '__main__':
    main()
