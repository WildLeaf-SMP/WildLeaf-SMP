# WildLeaf SMP website

A responsive, game-inspired seasonal landing page for WildLeaf SMP, built with plain HTML, CSS and JavaScript. No build tooling is required.

## Run locally

```sh
python3 -m http.server 8000
```

Open http://localhost:8000. For a preview of February's Valentine’s theme, append `?theme=valentine` to the URL. Use `?theme=spring` to preview spring.

## Configure

Edit `config.js` to enter the server IP, Discord invite and the public founder alias. Owner head images come from the MC-Heads URLs supplied for the project. Until configured, the site displays coming-soon messages rather than misleading links. Live status is opt-in; it uses the public mcstatus.io API and reports a fallback if the service is unavailable. Never put API secrets or personal credentials in the repository.

## GitHub Pages

Push the contents of this folder into a dedicated repository, then choose **Settings → Pages → Build and deployment → Deploy from a branch**, choose the default branch and **/(root)**, and save. GitHub Pages can then publish the site.

When the domain is purchased, set the website custom domain in GitHub Pages and follow GitHub's instructions to add the DNS records in Namecheap. Add a separate `play` DNS record pointing to the Minecraft host (and an SRV record if the Java server uses a non-default port), and enable HTTPS for the website once DNS is verified. The website and game should not share a single DNS record. Optionally configure a `discord` subdomain for an HTTPS redirect to the permanent Discord invite.

No personal name or email is included in the website; public GitHub commit history, account profiles, and membership settings are controlled separately.
