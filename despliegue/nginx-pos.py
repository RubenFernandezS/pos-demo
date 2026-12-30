"""Cambia solo las dos secciones del POS en ferseg.conf. Se puede repetir."""
import re
import sys

ruta = sys.argv[1]
texto = open(ruta, encoding="utf-8").read()

if "zone=pos" in texto:
    print("   nginx ya estaba configurado")
    sys.exit()

app = """    location = /pos {
        return 301 /pos/;
    }

    location /pos/ {
        alias /var/www/pos/;
        index index.html;
        try_files $uri $uri/ /pos/index.html;
        add_header Cache-Control no-cache; # al publicar, el navegador toma la version nueva
    }
"""
texto, n = re.subn(r"    location /pos \{.*?\n    \}\n", lambda _: app, texto, flags=re.S)
assert n == 1, "No se encontró la sección /pos"

limite = "    location /pos-api/ {\n        limit_req zone=pos burst=40 nodelay;\n        limit_req_status 429;\n"
assert texto.count("    location /pos-api/ {\n") == 1, "No se encontró la sección /pos-api/"
texto = texto.replace("    location /pos-api/ {\n", limite)

open(ruta, "w", encoding="utf-8").write(texto)
