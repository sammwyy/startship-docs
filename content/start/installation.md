---
title: Install Startship
description: Install Startship on Linux with systemd, Docker Compose, or from source, then secure, update, or uninstall it.
order: 20
---

Use the **systemd installer** for a Linux server, **Docker Compose** to run the daemon in a container, or **build from source** to try a checkout. Use a host you control: Startship has Docker access and executes code from the repositories you deploy. Only give trusted users access; project isolation is not a sandbox for untrusted tenants.

## Linux with systemd

Use Linux amd64 or arm64 with systemd, Docker Engine and the Buildx plugin, Git, curl, and standard Linux account and archive utilities. Check that Docker is running, `docker buildx version` works, and ports 80, 443, and 9000 are free. Docker Engine must provide the `docker` group. Restrict inbound TCP 9000 to trusted clients before installing: the daemon starts immediately and the default dashboard listener binds on all interfaces. The examples below bind it to loopback.

```sh
curl -fsSL https://raw.githubusercontent.com/sammwyy/startship/main/install.sh -o install.sh
# Review install.sh before running it as root.
sudo sh install.sh --dashboard-listen 127.0.0.1:9000
sudo journalctl -u startshipd
```

Once you've reviewed the installer, you can use this one-line equivalent:

```sh
curl -fsSL https://raw.githubusercontent.com/sammwyy/startship/main/install.sh -o install.sh && sudo sh install.sh --dashboard-listen 127.0.0.1:9000
```

The installer verifies release checksums, installs `startship` and `startshipd` in `/usr/local/bin`, installs Nixpacks, and starts the daemon. It keeps existing settings in the root-owned `/etc/startship/startshipd.env` and the daemon-writable `/etc/startship/config/startship.toml`. It provisions a private [PostgreSQL container](/reference/configuration/#database) with no network access; the daemon connects over a Unix socket and creates and seeds the schema on first start. Other daemon state lives in `/var/lib/startship` by default. The service runs as `startship` with Docker access. Without a running systemd, the script writes the units but cannot start them.

On a first install from a terminal, omit the explicit dashboard listener to let the [setup wizard](/reference/configuration/#setup-wizard) recommend how to reach the dashboard and configure Git source and domain policies. Run `sudo startship setup` to revisit those settings.

To install a specific release instead of the latest, replace `vX.Y.Z` with a tag from the [releases page](https://github.com/sammwyy/startship/releases). Use the installer from that tag and pass the same version:

```sh
version=vX.Y.Z
curl -fsSL "https://raw.githubusercontent.com/sammwyy/startship/$version/install.sh" -o install.sh
sudo sh install.sh --version "$version" --dashboard-listen 127.0.0.1:9000
```

### Installer options

Run `sh install.sh --help` for the full list. Values accept `--option VALUE` or `--option=VALUE`.

| Option | Effect |
| --- | --- |
| `--version TAG` | Install release `TAG` instead of the latest (also `STARTSHIP_VERSION`). |
| `--download-url URL` | Fetch the release assets and `checksums.txt` from `URL` (also `STARTSHIP_DOWNLOAD_URL`). |
| `--data-dir DIR` | Data directory, chosen on first install (also `STARTSHIP_DATA`; default `/var/lib/startship`). |
| `--dashboard-listen ADDRS` | Dashboard and API listeners, comma-separated, such as `127.0.0.1:9000`. |
| `--http-listen ADDRS`, `--https-listen ADDRS` | Application router listeners, comma-separated. |
| `--no-router` | Disable the application router, leaving ports 80 and 443 free. Enable it later with `startship router enable`. |
| `--dashboard-domain HOST` | Also serve the dashboard through the router at `HOST`. |
| `--acme-email EMAIL` | Account email for Let's Encrypt certificates. |
| `--network-firewall` | Enable the optional [network firewall](/guides/firewall/#network-firewall-l4) (also `STARTSHIP_NETWORK_FIREWALL=1`). |
| `--no-nixpacks` | Do not install Nixpacks. |
| `--setup-mode solo\|team` | Run the setup wizard unattended on first install. |
| `--no-setup` | Skip the interactive setup wizard. |
| `--no-start` | Install the systemd services without enabling or starting them. PostgreSQL is still provisioned. |

For example, to keep the dashboard local and leave ports 80 and 443 to another web server:

```sh
sudo sh install.sh --dashboard-listen 127.0.0.1:9000 --no-router
```

Settings options are validated, then written to `/etc/startship/config/startship.toml`; a matching variable in `/etc/startship/startshipd.env` is removed so the file setting takes effect. Running the installer again upgrades the binaries and applies only the options you pass, keeping the other settings and the data directory.

## Docker Compose

Install Docker Engine with the Compose plugin and Git. The checkout builds the daemon image; no host Go or Node.js installation is needed. The Compose file mounts the host Docker socket, keeps daemon files in `startship-data`, and provisions [PostgreSQL on an internal network](/reference/configuration/#database).

```sh
git clone --branch v0.24.0 https://github.com/sammwyy/startship.git
cd startship
docker compose up --build -d
docker compose logs startship
```

The dashboard mapping in [compose.yaml](https://github.com/sammwyy/startship/blob/v0.24.0/compose.yaml) binds to host loopback (`127.0.0.1:9000:9000`). On a remote host, use a private tunnel to reach it. Keep the 80 and 443 mappings if Startship should serve public projects directly. Compose builds the daemon, not the CLI; use a separately built or installed CLI if needed.

System telemetry measures disk usage at `STARTSHIP_HOST_ROOT` (default `/` on a native install). The provided Compose file mounts the host root read-only at `/host` and measures that path. If using a custom container configuration, bind the filesystem to measure read-only and set `STARTSHIP_HOST_ROOT` to its container path; without a host mount, telemetry does not report the container root filesystem as host disk.

## Build from source

Install Go 1.26+, Node.js 22.12+ with npm, Make, Git, Docker Engine, and Buildx. The user running the daemon needs Docker access. Node.js is used to build the embedded dashboard, not to run the compiled binary.

```sh
git clone --branch v0.24.0 https://github.com/sammwyy/startship.git
cd startship
make build
STARTSHIP_DATABASE_URL='postgres://startship@127.0.0.1:5432/startship?sslmode=disable' \
  STARTSHIP_DATABASE_PASSWORD_FILE="$HOME/.config/startship/database-password" \
  STARTSHIP_DASHBOARD_ADDR=127.0.0.1:9000 \
  STARTSHIP_HTTP_ADDR=127.0.0.1:8081 STARTSHIP_HTTPS_ADDR=127.0.0.1:8443 ./startshipd
```

Source builds do not provision PostgreSQL. Before starting the daemon, create an empty database owned by a dedicated login role, save its password in a file readable only by the daemon user, and replace the example connection settings with yours. This example assumes local PostgreSQL and keeps all three Startship listeners local. Native source builds do not install Nixpacks; see [Project pipelines](/guides/pipelines/#build-engines) if you plan to use it. For build and test commands, see [Development](/development/local-build/).

## Sign in and secure access

1. Find the temporary administrator credentials in the daemon logs. For a foreground source build, check the terminal you started it in. Treat these logs as sensitive.
2. Open `http://localhost:9000` from the host (or through a private tunnel), sign in, and change the temporary password. Restarting before setup is complete issues a new temporary password; use the most recent one.
3. Continue to [your first deployment](/start/first-deployment/).

| Default TCP port | Purpose | Exposure |
| --- | --- | --- |
| 9000 | Dashboard and API | Limit to localhost, a trusted private network, or a secured gateway. Do not expose first-run setup. |
| 80 | Application HTTP and ACME HTTP-01 validation | Public if serving public HTTP routes or issuing Let's Encrypt certificates. |
| 443 | Application HTTPS | Public if serving public HTTPS routes. A certificate must match the requested host. |

Both application router ports need to be available on the configured bind addresses even if you are not using HTTPS yet. See [Daemon configuration](/reference/configuration/) for private listeners and TLS. Keep SSH or local console access before enabling the optional [network firewall](/guides/firewall/#network-firewall-l4).

## Upgrade

**Pre-1.0 releases have no migration or compatibility guarantee.** A new release can break existing data or configuration. The daemon creates the current schema for a fresh database; it does not migrate older databases, and it may fail to start with one.

Before changing versions, back up the database, its credentials, the daemon data directory and configuration, and any service or application volumes you need. A service backup alone does not cover the control plane. v0.24.0 does not read or automatically migrate the legacy database file. Use the current installer to provision PostgreSQL when switching a native installation from an older storage backend; replacing the binaries alone does not provision it. If compatibility is uncertain, set up a fresh instance with an empty PostgreSQL database and a fresh data directory, and keep the original data and configuration set aside. See [Operational recovery](/guides/recovery/).

- **Systemd install:** Run `startship update check` to check versions and `sudo startship update` to verify and install the latest release. The updater restarts the daemon. To install a specific release, run `sudo startship update vX.Y.Z`, replacing `vX.Y.Z` with a tag from the [releases page](https://github.com/sammwyy/startship/releases).
- **Dashboard or remote CLI:** A Platform Admin can use **Updates** or `startship update daemon` on a systemd install with the installer's updater running.
- **Compose:** Build the desired revision with `docker compose up --build -d` after choosing which data volume and configuration to use.
- **Source:** Build the desired revision with `make build`, then start the new daemon with the data directory and configuration you intend to use.

## Uninstall

For a systemd install, run `sudo sh install.sh --uninstall` using the installer script. It removes the Startship CLI, daemon, and systemd units, but preserves the database container, data, configuration, credentials, service account, and Nixpacks binary. It does not remove deployed workloads.

For Compose, run `docker compose down` from the checkout to stop and remove the containers while keeping the daemon, database, and credential volumes. Do not add `--volumes` unless you intend to remove Compose-managed data. For a source build, stop the daemon and remove the binaries; keep the database and data directory if you want to reuse them.
