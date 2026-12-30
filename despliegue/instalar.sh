#!/bin/bash
# Instala o actualiza la demostración del POS en ferseg.cloud/pos
# Uso, como root y con los dos .tar.gz en la misma carpeta:  bash instalar.sh
# Los .tar.gz se generan con empaquetar.sh. No toca las otras aplicaciones del servidor.
set -euo pipefail
cd "$(dirname "$0")"

ENV=/etc/pos-api.env
API=/opt/pos-api            # fuera de /var/www: nginx no puede publicarla
APP=/var/www/pos
UNIDAD=/etc/systemd/system/pos-api.service
LIMITE=/etc/nginx/conf.d/pos-limite.conf
CONF=$(readlink -f /etc/nginx/sites-enabled/ferseg.conf)
R=/root/respaldo-pos/$(date +%Y%m%d-%H%M%S)

[ "$(id -u)" = 0 ] || { echo "Ejecútelo como root"; exit 1; }
for f in pos-api.tar.gz pos-app.tar.gz nginx-pos.py "$CONF"; do [ -f "$f" ] || { echo "Falta $f"; exit 1; }; done

echo "1. Respaldo en $R"
mkdir -p "$R"; chmod 700 /root/respaldo-pos "$R"
cp "$CONF" "$R/ferseg.conf"
[ -f $UNIDAD ] && cp $UNIDAD "$R/"
[ -f $LIMITE ] && cp $LIMITE "$R/"

echo "2. Base de datos y claves"
if [ ! -f $ENV ]; then
  CLAVE=$(openssl rand -hex 24)
  mysql <<SQL
CREATE DATABASE IF NOT EXISTS mideleite_demo CHARACTER SET utf8mb4;
CREATE USER IF NOT EXISTS 'pos_demo'@'localhost';
ALTER USER 'pos_demo'@'localhost' IDENTIFIED BY '$CLAVE';
GRANT ALL PRIVILEGES ON mideleite_demo.* TO 'pos_demo'@'localhost';
SQL
  (umask 077; cat > $ENV <<TXT
ASPNETCORE_ENVIRONMENT=Production
ASPNETCORE_URLS=http://127.0.0.1:5002
DOTNET_gcServer=0
Demo__Activo=true
Cors__AllowedOrigins__1=https://www.ferseg.cloud
Jwt__Key=$(openssl rand -hex 32)
ConnectionStrings__DefaultConnection="server=localhost;port=3306;database=mideleite_demo;user=pos_demo;password=$CLAVE"
TXT
  )
fi

echo "3. API"
rm -rf $API.nueva; mkdir -p $API.nueva
tar xzf pos-api.tar.gz -C $API.nueva --no-same-owner
chown -R root:root $API.nueva; chmod -R u=rwX,go=rX $API.nueva; chmod 755 $API.nueva/mideleite-api
systemctl stop pos-api 2>/dev/null || true
[ -d $API ] && mv $API "$R/api"
mv $API.nueva $API
cat > $UNIDAD <<'TXT'
[Unit]
Description=API del POS (demostración)
After=network.target mysql.service

[Service]
WorkingDirectory=/opt/pos-api
ExecStart=/opt/pos-api/mideleite-api
EnvironmentFile=/etc/pos-api.env
Restart=always
RestartSec=5
# Usuario temporal sin privilegios, en lugar de root
DynamicUser=yes
ProtectHome=yes
PrivateDevices=yes

[Install]
WantedBy=multi-user.target
TXT
systemctl daemon-reload
systemctl enable -q pos-api
systemctl start pos-api

LISTA=
for i in $(seq 60); do
  curl -fs http://127.0.0.1:5002/api/Demo | grep -q '"activo":true' && { LISTA=1; break; }
  sleep 1
done
if [ -z "$LISTA" ]; then
  echo "La API no arrancó. La App y nginx siguen como estaban. Últimos mensajes:"
  journalctl -u pos-api -n 25 --no-pager
  exit 1
fi
echo "   La API responde"

echo "4. App"
rm -rf $APP.nueva; mkdir -p $APP.nueva
tar xzf pos-app.tar.gz -C $APP.nueva --no-same-owner
chown -R root:root $APP.nueva; chmod -R u=rwX,go=rX $APP.nueva
[ -d $APP ] && mv $APP "$R/app"   # incluye la API vieja, que estaba dentro
mv $APP.nueva $APP

echo "5. nginx"
echo 'limit_req_zone $binary_remote_addr zone=pos:10m rate=10r/s;' > $LIMITE
python3 nginx-pos.py "$CONF"
if nginx -t; then
  systemctl reload nginx
else
  cp "$R/ferseg.conf" "$CONF"
  # Al actualizar, la configuración anterior también necesita el límite
  if [ -f "$R/pos-limite.conf" ]; then cp "$R/pos-limite.conf" $LIMITE; else rm -f $LIMITE; fi
  echo "nginx rechazó el cambio: se dejó la configuración anterior"
  exit 1
fi
sleep 1

echo "6. Comprobación"
for u in / /perfumeria/ /pos/ /pos-api/api/Demo; do
  echo "   $(curl -s -m 15 -o /dev/null -w '%{http_code}' https://ferseg.cloud$u) $u"
done
echo "Listo. Los cuatro deben decir 200. Respaldo: $R"
