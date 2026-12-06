# Site analytics

The dashboard runs on the second Oracle VPS behind Caddy at
[analytics.64-181-236-31.sslip.io](https://analytics.64-181-236-31.sslip.io/).
Sign in as `analytics`. Every path requires the password. The homepage reads
its counters from `https://counters.hritish.com/counters.json`, a Cloudflare
Worker in `worker/` that serves them from Workers KV (cached 30 seconds at the
edge). The collector pushes the file after each run, and the dashboard pushes it
when you save counter settings, using a bearer token stored in
`/var/lib/site-analytics/publish/token` that matches the Worker's
`PUBLISH_TOKEN` secret. Deploy the Worker with `npx wrangler deploy` inside
`worker/`. A counter shows only when **Show on homepage** is on.

## Dashboard

The UI is React with shadcn/ui components, Tailwind, Recharts and a d3-geo
world map. Views: **Overview** (KPIs vs the previous period, traffic chart,
generated insights, country map, breakdowns, weekday/hour heatmap, probed
paths), **Requests** (searchable sampled requests with a detail drawer),
**Visitors** (IPs with a scanner/bot/human verdict), **Last.fm** (everyone
who opened the Last.fm redirect, on a map of city-level locations, with
link-preview crawlers, datacenters and scripts separated from people) and
**Counters**. Every table sorts by its column headers. Clicking an IP opens its
details: location, network, reverse DNS, user agents and full request history.
Locations come from the free DB-IP City Lite database, which the collector
downloads once a month to `/var/lib/site-analytics/` (needs the
`python3-maxminddb` package). The refresh button bypasses the server's
90-second cache; new Cloudflare data arrives every 5 minutes. Filters live in the URL, so views can be bookmarked. Click any
breakdown row to filter by it; shift-click to exclude it. The traffic toggle
splits requests into verified bots, scanners (known exploit paths, 403/404/405
responses, and every request from an IP that ever probed an exploit path) and
humans (everything else).

`store.initialize()` adds indexed columns extracted from each request's JSON
payload, plus an insert trigger that fills them for new rows.

For local work, run `serve.py` against a copy of the database with
`ANALYTICS_PORT=8387`, then `npm run dev`.

## Data

The systemd timer runs every 5 minutes. On its first run, the collector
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

## Discord alerts

After each run, `notify.py` posts every new Last.fm visitor to the Discord webhook in
`/var/lib/site-analytics/discord-webhook` (mode 0600, owned by `site-analytics`). Each alert
shows the IP, city, region and country, network, device, referrer and a map link. Verified
crawlers, scanners and scripts are skipped; link previews and datacenter IPs are labeled.
Cloudflare data lags about 10 minutes, so alerts arrive 10 to 15 minutes after a visit.
Run `sudo -u site-analytics python3 notify.py --test` to resend the latest visitor.

## CLI

Curl prompts for the dashboard password:

```sh
curl -fsS -u analytics 'https://analytics.64-181-236-31.sslip.io/api/insights?traffic=humans'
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
