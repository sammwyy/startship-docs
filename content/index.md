---
title: Startship documentation
description: Deploy apps, APIs, and static sites on your own Docker host with Startship. Start with installation, then ship your first project.
order: 0
---

Startship is a self-hosted deployment platform for web apps, APIs, and static sites. Deploy from Git or ZIP, run applications and managed services on a server you control, and route traffic through your own domains with HTTPS.

These guides cover [Startship v0.24.0](https://github.com/sammwyy/startship/releases/tag/v0.24.0).
Visit the [Startship website](https://startship.sh) for a product overview.

## Start here

- [Install Startship](/start/installation/) on a Linux server, with Docker Compose, or from source.
- [Deploy your first project](/start/first-deployment/) and connect a domain.
- [Explore the platform](/concepts/platform/) to learn how projects, releases, and the application router fit together.

![The Startship workspace dashboard showing projects, containers, and deployment activity](/assets/dashboard.png)

## Keep building

Use [project pipelines](/guides/pipelines/) to change how code is built and deployed, and [environments](/guides/environments/) to separate deployment targets. Manage Startship from a terminal with the [CLI](/cli/commands/), or connect automation and assistants with [access tokens and MCP](/api/mcp/).

Use [continuous GitOps](/guides/blueprints/#continuous-gitops) to detect drift or reconcile workspace configuration from Git, and keep the [recovery runbook](/guides/recovery/) handy for outages and upgrades.
