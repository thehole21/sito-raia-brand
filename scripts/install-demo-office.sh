set -eu
id raia-office >/dev/null 2>&1 || useradd --system --create-home --home-dir /var/lib/raia-demo --shell /usr/sbin/nologin raia-office
install -d -m 700 -o raia-office -g raia-office /var/lib/raia-demo
install -m 644 /tmp/raia-demo-office.py /usr/local/lib/raia-demo-office.py
cat >/etc/systemd/system/raia-demo-office.service <<'UNIT'
[Unit]
Description=RAIA archivio ordini dimostrativi
After=network.target
[Service]
User=raia-office
ExecStart=/usr/bin/python3 /usr/local/lib/raia-demo-office.py
Environment=TZ=Europe/Rome
Restart=on-failure
NoNewPrivileges=true
ProtectSystem=strict
ReadWritePaths=/var/lib/raia-demo
PrivateTmp=true
UMask=0077
[Install]
WantedBy=multi-user.target
UNIT
cat >/etc/nginx/conf.d/raia-demo-office.conf <<'NGINX'
map $http_origin $raia_panel_origin {
 default "";
 "https://www.raiaweb.it:8443" "http://127.0.0.1:7312";
}
limit_req_zone $binary_remote_addr zone=raia_office:1m rate=10r/s;
server {
 listen 8443 ssl;
 server_name www.raiaweb.it;
 ssl_certificate /etc/letsencrypt/live/raiaweb.it/fullchain.pem;
 ssl_certificate_key /etc/letsencrypt/live/raiaweb.it/privkey.pem;
 client_max_body_size 4m;
 location ~ ^/(save|lookup)$ {
  limit_req zone=raia_office burst=20 nodelay;
  proxy_pass http://127.0.0.1:7311;
 }
 location ^~ /pannello/ {
  auth_basic "RAIA - Pannello ordini demo";
  auth_basic_user_file /etc/nginx/raia-office-users;
  limit_req zone=raia_office burst=12 nodelay;
  add_header X-Robots-Tag "noindex, nofollow, noarchive" always;
  add_header X-Frame-Options DENY always;
  add_header Referrer-Policy no-referrer always;
  add_header Content-Security-Policy "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'" always;
  proxy_set_header Host 127.0.0.1:7312;
  proxy_set_header Origin $raia_panel_origin;
  proxy_set_header Authorization "";
  proxy_redirect / /pannello/;
  sub_filter_once off;
  sub_filter 'action=/status' 'action=/pannello/status';
  sub_filter 'href="/lavorazione/' 'href="/pannello/lavorazione/';
  proxy_pass http://127.0.0.1:7312/;
 }
 location / {return 404;}
}
NGINX
nginx -t
systemctl daemon-reload
systemctl enable --now raia-demo-office
systemctl restart raia-demo-office
systemctl reload nginx
ufw allow 8443/tcp comment 'Archivio demo RAIA con identita Vercel'

