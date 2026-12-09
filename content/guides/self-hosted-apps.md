---
title: Install self-hosted apps
description: Browse the App marketplace, install a recipe, and configure networking and persistent storage.
order: 35
---

Open **Apps** in a workspace and select **Install app** to browse the marketplace
and choose a recipe. App management requires the workspace **Manage apps** permission. Each app's
containers can communicate by service name on their own bridge and are not
attached to projects, managed services or other apps' private networks unless
you add a Connection or a workspace Network. Apps
can still reach public endpoints, including ports deliberately published to
the host.

![Workspace App marketplace filtered to communication apps](/assets/apps-marketplace.png)

Connect a workspace domain to an app's HTTP endpoint. Non-HTTP endpoints such
as Minecraft and TeamSpeak use host ports instead; set a host port to `0` to
leave it unpublished. **Configure** edits install settings and any files
declared by the recipe. Updating re-pulls the recipe's images without replacing
volumes. Deleting keeps the Docker volumes unless **Purge** is selected.

```sh
startship apps recipes list
startship apps install WORKSPACE gitea git --config '{"root_url":"https://git.example.com/"}'
startship apps domains add WORKSPACE git web git.example.com
startship apps ls WORKSPACE
```

See [the recipe format](/guides/recipes/) and [catalog refresh and remote registry setup](/guides/catalogs/).
