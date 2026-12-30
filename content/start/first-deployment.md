---
title: Deploy your first project
description: Deploy from Git or ZIP, configure a domain and HTTPS, and connect Startship to GitHub.
order: 30
---

This guide starts with a running daemon and a completed administrator sign-in. If you haven't set those up, start with [Installation](/start/installation/).

## 1. Connect a repository

Open your workspace, go to **Projects**, and select **New project**. Give the project a name and enter its Git URL and branch. Leave the root at the repository root unless the app lives in a subdirectory. To connect a private repository with a Git token, use an HTTPS Git URL.

Startship uses one source and one release history per project. With automatic detection, a repository can deploy one runnable app or several detected servers together. In the project, review **Source**, **Pipeline**, and **Environment** before deploying. Start with automatic detection or choose an explicit template or build engine where needed; see [Project pipelines](/guides/pipelines/).

## 2. Deploy and check the result

Open **Deployments** and select **Deploy**. Open the release to see its build output. For a containerized app, listen on `0.0.0.0` at the configured internal port so Startship can reach it. If the build or health check fails, use the release output to diagnose it; a failed release does not replace the preceding healthy release.

Use **Build without cache** when you need a fresh build. **Redeploy selected** starts a previously successful release from its retained artifacts, using the current project environment without cloning or rebuilding.

## 3. Route a domain

1. For a public app, point DNS for a hostname you control at the Startship host. If the workspace doesn't already allow the hostname, have a workspace administrator add it under workspace **Domains**.
2. In the project, open **Domains** and select **Connect domain**. Enter the hostname and a path prefix such as `/`. If your release has more than one container, select the destination. Use the resulting route URL, not the dashboard port, to open your app.
3. To use HTTPS, request or upload a matching certificate under workspace **Certificates**. See [Daemon configuration](/reference/configuration/#https-and-certificates) for ACME prerequisites.

For a local source build with the [installation example](/start/installation/#build-from-source), use `localhost` as the hostname and `/` as the path, then open `http://localhost:8081`. If workspace domain restrictions are enabled, check the [platform security policies](/reference/configuration/#platform-security-policies) before attaching the route.

For redirects, URL rewrites, or response headers, use [routing rules](/guides/environments/#edge-routing-rules) on the selected environment.

## 4. Add data and automate future releases

- Create a database or cache under workspace **Services**. In the project, app or service, use **Connections** to link it (each link gets its own private network and hostname), then redeploy so the running container receives the connection settings. To let several resources talk to each other, add them to a workspace **Network**. Keep services private unless you need external access.
- Use workspace **Volumes** for persistent storage, and **Backups** to schedule copies for a service backed by a volume.
- To deploy matching GitHub pushes automatically, set up [GitHub webhook delivery](#github-webhook-urls), then enable [deployments on push](#control-deployments-on-push).

## Connect a GitHub account

A Platform Admin creates or registers one GitHub App for the Startship
instance. In your workspace, open **Integrations → Connect GitHub**, then
install the App on an account or organization you manage and grant it access
to the repositories you want to deploy. GitHub may require an organization
owner to approve the installation.

Choose **GitHub** in the project's source form and select a repository from a
workspace installation. The App sends signed events for those repositories
through its shared webhook; don't add a repository webhook for an App-connected
project. If you disconnect the installation or revoke repository access,
select an authorized source again before deploying.

## GitHub webhook URLs

In Startship v0.31.1, the URL depends on the source and on whether you configured
a separate **Public webhook URL**:

| Configure this in GitHub | Using a separate public webhook host | Using a dashboard reachable from GitHub |
| --- | --- | --- |
| GitHub App settings, for projects connected through the App | `https://hooks.example.com/_public/webhooks/github/app` | `https://dashboard.example.com/api/webhooks/github/app` |
| Repository settings, for a project connected by Git URL | `https://hooks.example.com/_public/webhooks/github/<project-id>` | `https://dashboard.example.com/api/webhooks/github/<project-id>` |

Replace the example host and use the Startship project ID, not the GitHub
repository name or ID. A separate public webhook host lets you keep the
dashboard private. Keep raw dashboard port 9000 private either way.

**Public webhook URL** under **System → Network → Dashboard** tells Startship
where to receive webhooks. A detected address is only a suggestion, not a
reachability check. **Create GitHub App** supplies the App webhook URL when
creating a new App; browser callbacks still use the dashboard address.
For a manually registered App, use the webhook URL shown in Startship's App
settings and the App's webhook secret, not a project secret.
Creating a project doesn't create a repository webhook in GitHub, and saving or
changing the public URL doesn't update existing App or repository hooks.
If you move the endpoint, edit the corresponding webhook URL in GitHub.

## Add a repository webhook manually

1. For a Git URL source, open the project's **Source → GitHub webhook** and copy the **Payload URL** and **Webhook secret**. The displayed URL uses the dashboard address. If you configured a separate public webhook host, use that host and the `/_public/webhooks/github/<project-id>` path from the table instead.
2. In the GitHub repository, open **Settings → Webhooks → Add webhook**. Paste the project endpoint into **Payload URL**, select `application/json` as **Content type**, and paste the project's **Webhook secret** into **Secret**. Select **Just the push event** and leave **Active** checked.
3. Enable deployments on push, then push a commit to the tracked branch. Check **Recent Deliveries** in GitHub for delivery status and **Latest GitHub push** under **Source** for Startship's deployment decision.

If a repository ping returns `401 invalid signature`, check that it went to
the project-ID URL, not the App's `/app` URL. Set the project secret so GitHub
sends `X-Hub-Signature-256`, and select `application/json` instead of
`application/x-www-form-urlencoded`. A successful ping checks delivery; it
doesn't trigger a deploy.

## Control deployments on push

In the project, open **Environment**, select the target (for example,
**Production**), and under **Settings → Target settings**, set **Source ref**
to the project default branch or a specific branch. Check or uncheck **Deploy
on matching pushes** and save. Turning it off doesn't remove the GitHub webhook.

Both App and manual webhook pushes respect project [webhook filters](/cli/commands/#github-repositories-and-webhook-filters)
for branch globs, path includes/excludes, and skip markers. A branch filter
doesn't change which branch a target tracks. To deploy another branch, set up
a persistent environment tracking it or enable previews.
`*` matches within a segment and `**` matches any number of segments.
A push passes path filtering if at least one reported added, modified, or
removed file matches an include (if set) and no exclude for that file.
By default, a head commit message containing `[skip ci]` or `[ci skip]` skips
the push (case-insensitive). Clear the marker list to disable that behavior.
Filters do not block preview cleanup on branch deletion or PR closure.

## Sleep when idle

In the project overview, enable **Sleep when idle** and choose idle minutes (1–10080).
This setting applies immediately. Startship stops all runtime containers in the active
release without deleting them; static-only projects cannot enable it. In-flight
requests, including long-lived WebSocket and SSE connections, keep the project awake.
The idle timer starts again when the last request finishes.

The next allowed request wakes the entire project and waits for its health checks
before being proxied. There is no loading page or redirect, so API clients work
normally, but that first request takes longer. A failed wake returns HTTP 503;
the next request retries. The active release displays **Sleeping** while stopped.

From the CLI, use `startship projects update ID '{"sleep_after":15}'` to configure
idle minutes (`0` disables), `startship projects sleep ID` to sleep immediately,
and `startship projects wake ID` to wake. Manual sleep is explicit and can interrupt
in-flight connections. Sleep/wake requires deploy permission; configuring the timer
requires project settings permission.
