#!/usr/bin/env python3
"""Baut index.html aus den Quelldateien.

seite.html enthält das HTML-Gerüst mit Platzhaltern {{datei}}.
{{app}} wird durch alle Dateien aus app/ ersetzt, in der Reihenfolge ihrer Nummer
(ein einziges Skript). Jede Funktion ist nur einmal festgelegt, und zwar in der Datei
ihres Themas; spätere Dateien überschreiben nichts aus früheren.
Vor dem Veröffentlichen: CACHE-Version in sw.js hochzählen.
Aufruf: python3 bauen.py [ziel.html]
"""
import os, re, sys
Q = os.path.dirname(os.path.abspath(__file__))
lies = lambda p: open(os.path.join(Q, p), encoding='utf-8').read()
app = ''.join(lies('app/' + n) for n in sorted(os.listdir(os.path.join(Q, 'app'))) if n.endswith('.js'))
html = re.sub(r'\{\{([^}]+)\}\}', lambda m: app if m.group(1) == 'app' else lies(m.group(1)), lies('seite.html'))
ziel = sys.argv[1] if len(sys.argv) > 1 else os.path.join(Q, '..', 'index.html')
open(ziel, 'w', encoding='utf-8').write(html)
print('gebaut:', ziel, len(html.encode('utf-8')), 'Bytes')
