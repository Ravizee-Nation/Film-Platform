# Private owner preview

A hosted copy of the demonstration, at the owner's domain, that only the owner can open.

**Status: prepared, not deployed.** Nothing in this repository creates a server, an
account or a DNS record. Deploying is a paid-service decision (D11) and needs the
owner's go-ahead for the specific host and cost.

## What it is, and is not

- The website (with its phone layout) and the API, serving **invented demonstration
  content only**.
- Behind one shared password. No member accounts, no sign-in, nothing saved to a server.
- Not indexed by search engines.
- **Not included:** the Agency Admin (it has no staff sign-in, and the API refuses its
  preview mode on any hosted copy) and the phone app (see "Phone app" below).
- Not production. `APP_ENV` is `staging`; the API refuses demonstration content in
  `production`.

## How it is kept private

| Layer   | Setting                | What it does                                                                                                              |
| ------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Website | `PREVIEW_PASSWORD`     | Every request (pages, data routes, files) needs the password. The browser asks once and remembers it. Any user name works |
| Website | (automatic)            | Every response says "do not index"                                                                                        |
| API     | `PREVIEW_ACCESS_TOKEN` | The API answers only the website's server, which sends this token. `/health` stays open and carries no content            |
| API     | startup check          | Refuses to start with demonstration content on a hosted copy unless the token is set                                      |
| Website | fail closed            | If the token is set but the password is missing or shorter than 16 characters, every request gets "not available"         |
| Server  | network                | Only HTTPS (ports 80 and 443) is reachable. The API and database have no public port                                      |

Limits to know:

- It is one shared password, sent on every request. HTTPS is required; never serve the
  preview over plain HTTP.
- There is no limit on password guesses, so the password must be long and random
  (`openssl rand -base64 32`). Do not reuse a password from anywhere else.
- Anyone given the password sees everything. To end access, change the password and
  restart.
- This gate is for a demonstration. It must not be the only protection once real
  accounts or real work exist.

## What the owner needs to provide

1. **The domain**, and the address to use for the preview (for example
   `preview.<your-domain>`). Using a sub-address keeps the main domain free for launch.
2. **A server**: any Linux server with Docker, 2 GB of memory or more, reachable on
   ports 80 and 443. This is the paid part; cost depends on the provider and must be
   approved against the D11 ceiling before it is created.
3. **A DNS record**: an `A` record for the preview address pointing at the server's
   IP address, created at the domain registrar.

## Steps on the server

```bash
git clone https://github.com/Ravizee-Nation/Film-Platform.git
cd Film-Platform/infra/preview
cp .env.example .env
# Fill in .env: the preview address and three secrets (openssl rand -base64 32 for each).
docker compose up -d --build
```

Caddy fetches the HTTPS certificate by itself once the DNS record points at the server.
Database migrations run each time the API container starts.

Check it:

```bash
curl -s -o /dev/null -w '%{http_code}\n' https://<preview address>/            # 401
curl -s -o /dev/null -w '%{http_code}\n' -u owner:<password> https://<preview address>/   # 200
```

To update to the latest `main`: `git pull && docker compose up -d --build`.
To take it down: `docker compose down` (add `-v` to delete the database as well).

## Other hosts

The two images in `infra/preview/Dockerfile` (`--target api`, `--target web`) run on any
container host. Whatever the host, keep these true:

- the API is not reachable from the internet, or at minimum has `PREVIEW_ACCESS_TOKEN` set;
- the website has both `PREVIEW_PASSWORD` and `PREVIEW_ACCESS_TOKEN`;
- `APP_ENV=staging`, `DEMO_CONTENT=on`, and HTTPS only.

## Phone app

The preview is the website, which already has the phone layout. The installed phone
app cannot use a private preview safely: a token built into an app is readable by
anyone who has the app. An installable app needs Apple and Google developer accounts
and member sign-in, which are separate decisions.

## What was tested

- Unit tests for the gate, the token and the startup checks (domain, API, website).
- The built API and website run in preview mode: 401 without the password, 200 with
  it, for pages, data routes and style files; the API answers 401 without the token.
- Both images build and run against a local database, as a non-root user, and neither
  the password nor the token appears in their logs.

Not tested: the Caddy HTTPS front door and `compose.yml` as a whole, which need a real
domain and server.
