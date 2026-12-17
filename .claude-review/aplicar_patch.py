#!/usr/bin/env python3
"""Aplica a integração no repositório (idempotente). Rodar na raiz do repo: python3 aplicar_patch.py"""
import re, sys, pathlib
root = pathlib.Path(".")
idx, sw = root/"index.html", root/"sw.js"
for f in (idx, sw, root/"statement-importer.js", root/"statement-import-ui.js"):
    if not f.exists(): sys.exit(f"Arquivo ausente: {f} (copie o pacote para a raiz do repositório antes).")
h = idx.read_text(encoding="utf-8")
primeira_vez = "statement-import-ui.js" not in h

# 1) Bug: smartCategory não removia acentos (barra invertida duplicada na regex)
bad = 'replace(/[\\\\u0300-\\\\u036f]/g,"")'
good = 'replace(/[\\u0300-\\u036f]/g,"")'
if bad in h:
    h = h.replace(bad, good, 1); print("ok: smartCategory corrigida")
else:
    print("aviso: trecho da smartCategory não encontrado (já corrigido?)")

# 2) Carregar os novos scripts antes de </body>
tags = '<script src="statement-importer.js"></script>\n<script src="statement-import-ui.js"></script>\n'
if "statement-import-ui.js" not in h:
    if "</body>" not in h: sys.exit("</body> não encontrado")
    h = h.replace("</body>", tags + "</body>", 1); print("ok: scripts adicionados")
idx.write_text(h, encoding="utf-8")

# 3) Service worker: novo cache e novos arquivos
s = sw.read_text(encoding="utf-8")
m = re.search(r'minhas-financas-shell-v(\d+)', s)
if m and primeira_vez:
    s = s.replace(m.group(0), f"minhas-financas-shell-v{int(m.group(1))+1}", 1)
    print(f"ok: cache v{m.group(1)} -> v{int(m.group(1))+1}")
if "statement-importer.js" not in s:
    s = s.replace('"./icon.svg"]', '"./icon.svg", "./statement-importer.js", "./statement-import-ui.js"]', 1)
sw.write_text(s, encoding="utf-8")
print("concluído. Rode: node tests/importer.test.js")
