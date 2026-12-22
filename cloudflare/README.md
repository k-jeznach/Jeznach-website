# Weather data relay

The Ubuntu server publishes readings to Cloudflare over outbound HTTPS; no router port forwarding is needed. The Worker stores readings in D1 and serves public, read-only data to the website. Only the publisher can write, using a secret token.

## Cloudflare

From this directory, create the database and configure its ID in `wrangler.toml` (`binding` must stay `DB`; use the example file on a fresh checkout):

```powershell
npx wrangler login
npx wrangler d1 create jeznach-weather-data
npx wrangler d1 execute jeznach-weather-data --remote --file=schema.sql
npx wrangler deploy
```

Generate a token in PowerShell:

```powershell
$bytes = New-Object byte[] 32
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($bytes)
$token = -join ($bytes | ForEach-Object { $_.ToString("x2") })
$rng.Dispose()
$token
```

After the first deploy, run `npx wrangler secret put INGEST_TOKEN` and enter the token. This deploys it immediately. Keep it private; use the same value in the server config.

The website reads `GET /api/weather?hours=24`; the publisher writes to `POST /ingest`. Set the `weather-api-url` meta tag in `weather/index.html` to the public Worker URL.

## Ubuntu publisher

From Windows PowerShell, copy the files to the server (replace the host with its LAN IP):

```powershell
scp .\publish_weather.py .\weather-publisher.service .\weather-publisher.timer user-name@YOUR_SERVER_IP:/home/user-name/
```

On Ubuntu, install them and create `/etc/weather-publisher.conf` containing the local Flask URL, Worker `/ingest` URL, and the same token. Set the config file owner to `root:user-name` and permissions to `0640`.

```sh
sudo install -D -o root -g root -m 755 /home/user-name/publish_weather.py /opt/weather-publisher/publish_weather.py
sudo install -D -o root -g root -m 644 /home/user-name/weather-publisher.service /etc/systemd/system/weather-publisher.service
sudo install -D -o root -g root -m 644 /home/user-name/weather-publisher.timer /etc/systemd/system/weather-publisher.timer
sudo nano /etc/weather-publisher.conf
sudo chown root:user-name /etc/weather-publisher.conf
sudo chmod 640 /etc/weather-publisher.conf
sudo systemctl daemon-reload
sudo systemctl start weather-publisher.service
sudo journalctl -u weather-publisher.service -n 20 --no-pager
```

After the service reports a successful publish, enable the five-minute timer:

```sh
sudo systemctl enable --now weather-publisher.timer
```

The publisher sends only new measurement timestamps, so timer retries do not create duplicate readings.
