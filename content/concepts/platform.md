---
title: Platform overview
description: Understand the Startship control plane, build and release workflow, application router, and management clients.
order: 10
---

- **Control plane:** The Go daemon (`startshipd`) embeds the React dashboard, serves the API and live WebSocket updates, and stores platform state in PostgreSQL. The [installer and Compose file](/reference/configuration/#database) provision a private PostgreSQL container; no separate web server is required.
- **Builds and runtime:** A project has one source (a Git repository or ZIP archive), one pipeline, and one release history. The daemon uses Docker and Buildx to build and run workloads, can serve static artifacts directly, and can deploy multiple detected components together.
- **Application router:** The daemon routes application traffic by hostname and path. By default, the dashboard and API listen on port `9000`, separate from the application router on ports `80` and `443`.
- **Management clients:** The dashboard, `startship` CLI, and MCP clients use the daemon's API. The CLI does not need direct access to Docker or PostgreSQL.

## Deploy and serve

| Feature | What it does |
| --- | --- |
| **Git and ZIP sources** | Use a Git URL with an optional repository token, select a public or private repository through the [GitHub App connection](/start/first-deployment/#connect-a-github-account), or upload a ZIP. Replace ZIP sources manually; they don't receive Git webhooks. |
| **Build, test, and deploy** | Auto-detect application roots, pick a template, or customize pipeline stages. Build with Docker (including a source Dockerfile), Nixpacks, or Buildpacks (Linux amd64). Serve static artifacts directly, run an app in Docker, or deploy multiple detected components in one release. |
| **Release and roll back** | Configure TCP or HTTP readiness checks and keep the previous release serving if a build, test, or readiness check fails. Build without cache or redeploy a successful release from retained artifacts without rebuilding. |
| **Automate deploys and previews** | Use the GitHub App's signed events or configure a signed GitHub webhook manually. Filter pushes by branch, changed paths, or skip markers. Deploy the configured branch and opt into preview releases for other branches, cleaned up on branch deletion or pull request closure. |
| **Route traffic with HTTPS** | Claim domains for a workspace, optionally including subdomains, and route by hostname and path. Issue Let's Encrypt certificates or upload your own when connecting a route, and optionally redirect HTTP to HTTPS. |
| **Environment configuration** | Share variables across environments with [Env Groups](/guides/environments/#workspace-env-groups-and-environment-diff), set [resource limits](/guides/environments/#resource-limits-and-oom-guard-prototype), and apply [edge routing rules](/guides/environments/#edge-routing-rules) without changing the app. |
| **Continuous GitOps** | Use a [workspace blueprint in Git](/guides/blueprints/#continuous-gitops) to detect drift or reconcile configuration without deploying workloads. |
| **Sleep idle projects** | Stop runtime containers after a configurable idle period and wake them on the next allowed request. You can also sleep and wake projects manually. |
| **Organize workloads** | Group resources in workspaces. Move or copy projects, installed apps, services, and eligible volumes between workspaces. |

![Project Deployments view showing the release history and build output](/assets/deployments.png)

## Run services and apps

| Feature | What it does |
| --- | --- |
| **Managed services** | Run engines such as PostgreSQL, Redis, and S3-compatible SeaweedFS. Link projects, apps and services through **Connections** (one private network per link, internal DNS and env vars), or group them in workspace **Networks**. |
| **Volumes and backups** | Mount persistent volumes, including in project containers that run as non-root. Schedule backups for volume-backed services and download or restore them from the dashboard or CLI. |
| **App recipes** | Browse the **App marketplace** and install [self-hosted apps](/guides/self-hosted-apps/) such as Jellyfin, Gitea, Minecraft, or TeamSpeak. Each installation has its own Docker network, volumes, and configuration. Use built-in or remote catalogs for recipes and service engines. |
| **Migration** | Platform Admins can import selected resources from Openship, Dokploy, or Coolify installations on the same host without modifying the source. Supported data varies by source and can include projects, services, volumes, domains, and logs. |

## Monitor, secure, and operate

| Feature | What it does |
| --- | --- |
| **Live dashboard** | Follow build and test output in **Deployments**, container output in **Logs**, and routed requests in **Traffic**. Explore relationships on the workspace Map, jump between resources with the command palette (**Ctrl+K** / **⌘K**), and choose your theme and accent color. |
| **Host telemetry and Docker cleanup** | Platform Admins can see host CPU, memory, and disk usage, Docker storage, and resource use by running Startship workloads under **System → General**. Prune eligible dangling images and build caches after confirming. |
| **Uptime and alerts** | Opt projects into uptime checks, publish selected projects on a workspace status page, and send deployment or uptime notifications to Slack, Discord, or an HTTP webhook. |
| **Traffic policies** | Monitor or block requests with workspace Firewall and WAF rules. Native Linux deployments can opt in to the host-wide network firewall. |
| **Listener interfaces** | Platform Admins can change the interface or port from the dashboard or CLI. Saved listener addresses take precedence over startup defaults. |
| **Roles and audit history** | Assign built-in or custom roles at workspace and project scope. Follow workspace and project activity and review the audit log. |
| **Account and sessions** | Edit your profile, review personal activity, and revoke individual sign-in sessions. |
| **Automation and MCP** | Use scoped personal access tokens with the API, CLI, or built-in [MCP server](/api/mcp/). MCP tools use the same permissions and audit trail as the API. |
| **Updates** | Systemd installs with the update helper can update the daemon from the dashboard or CLI. |
