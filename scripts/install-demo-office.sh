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
 location / {return 404;}
}
NGINX
nginx -t
systemctl daemon-reload
systemctl enable --now raia-demo-office
systemctl restart raia-demo-office
systemctl reload nginx
ufw allow 8443/tcp comment 'Archivio demo RAIA con identita Vercel'

