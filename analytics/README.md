# Site analytics

The dashboard runs on the second Oracle VPS behind Caddy at
[analytics.64-181-236-31.sslip.io](https://analytics.64-181-236-31.sslip.io/).
Sign in as `analytics`. Only `/api/public/counters` is public. The homepage
shows a counter when its **Show on homepage** setting is enabled.

## Data

The systemd timer runs every 15 minutes. On its first run, the collector
discovers both Cloudflare datasets' retention and archives their available
history. Later runs fill gaps within that window. SQLite keeps the previously
archived data, including client IPs in the sampled request records. The
dashboard lists the actual archived intervals for each dataset.

Public counts come from Cloudflare's aggregate estimates, not the sample row
count. They track external GET requests to exactly `/` on each host, with 2xx
responses for the homepage and redirect responses for Last.fm. Totals use
completed UTC hour buckets after a ten-minute reporting delay. A configured
offset and bounds affect the displayed count only. Date filters in the
request table use exact times. The trend chart uses UTC hour or day buckets.

## CLI

Curl prompts for the dashboard password:

```sh
curl -fsS -u analytics https://analytics.64-181-236-31.sslip.io/api/dashboard
curl -fsS -u analytics --get https://analytics.64-181-236-31.sslip.io/api/requests \
  --data-urlencode 'host=lastfm.hritish.com' --data-urlencode 'status=301'
```

The SQLite database is `/var/lib/site-analytics/analytics.sqlite3`. The
collector reads its Cloudflare token from `/etc/site-analytics/collector.env`.
The database and collector environment file have restricted permissions.
Use `sudo journalctl -u site-analytics-collect` to inspect sync progress.

## Build and deployment

Run `npm ci` and `npm run build` inside this directory. Deploy `dist/` and the
three Python modules to `/opt/site-analytics/`. The systemd units in
`deploy/` use the unprivileged `site-analytics` account. Caddy imports the
site definition from `/etc/caddy/site-analytics/site.caddy`, with a bcrypt
hash in place of the template placeholder. Validate Caddy's configuration
before reloading it. The dashboard web process does not need the Cloudflare
token.
