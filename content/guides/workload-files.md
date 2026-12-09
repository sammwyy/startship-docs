---
title: Workload files and terminals
description: Browse volumes and container files, transfer archives, and open a shell from the dashboard or CLI.
order: 120
---

## File explorer

Select **Files** on a workspace or project volume, a deployed project container, or an installed App's container or persistent volume. Use the breadcrumbs to browse, drag in files to upload them, and open UTF-8 text files up to 5 MiB in the syntax-aware editor. Use **Format** for supported languages such as JSON and YAML and **Ctrl+S** (or **⌘S**) to save. Download files directly or folders as ZIP or TAR.GZ. Select files to compress them on the target, or extract ZIP, TAR, and TAR.GZ archives into a directory. Extraction does not replace existing top-level entries.

**Read files** and **Write files** are separate permissions. Project containers and attached project volumes use project permissions; standalone workspace volumes and installed Apps use workspace permissions. Stopped and shell-less containers support browsing and copy-based changes, but not deletion or moving files. Changes to a container's writable layer disappear when it is replaced; put persistent configuration in a volume. Startship-managed service backup volumes use the dedicated Backups screen.

The same operations are available over the CLI's usual HTTPS or Unix-socket connection. Replace the sample identifiers with Startship IDs:

```sh
startship files ls volume:VOLUME_ID /
startship files put volume:VOLUME_ID ./settings.json /settings.json
startship files edit volume:VOLUME_ID /settings.json  # uses $EDITOR
startship files get container:CONTAINER_ID /config ./config.tar.gz
startship files ls app:WORKSPACE_ID/APP_ID/web /
startship files ls app-volume:WORKSPACE_ID/APP_ID/data /
startship files zip volume:VOLUME_ID /config.zip /settings.json
startship files unzip volume:VOLUME_ID /config.zip /restored
```

## Container terminal

Select **Terminal** beside **Files** on a running project or App container, or on a Service's detail page. Startship opens an interactive shell with Bash when available and falls back to sh. The **Open container terminals** permission (`containers.exec`) can be granted at project scope for project containers or at workspace scope for the workspace's containers. Grant it only to users you trust to run commands with the container's configured user and access, including its environment and mounted data.

The CLI uses the same terminal over HTTPS or the local admin socket. Use Startship IDs and pass a command after `--` if you don't want a shell:

```sh
startship exec container:CONTAINER_ID
startship exec app:WORKSPACE_ID/APP_ID/web
startship exec service:SERVICE_ID -- redis-cli --help
```
