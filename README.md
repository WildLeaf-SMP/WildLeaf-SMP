# WildLeaf SMP website

A seasonal Minecraft server community portal for WildLeaf SMP, built with plain HTML, CSS and JavaScript. No build tooling is required.

## Run locally

```sh
python3 -m http.server 8000
```

Open http://localhost:8000. Add `?theme=valentine` to preview February's palette or `?theme=spring` to force spring.

## Update the website

- `index.html`: announcements, owner profiles, and joining instructions. Both owner head images are embedded in the HTML from their supplied MC-Heads URLs, so they work offline and don't depend on an external image request.
- `styles.css`: seasonal theme and responsive layout.
- `config.js`: actual server IP, planned IP, Discord invite, founder alias and optional live status. The planned address is clearly marked and not copyable until the real server address is set. Never store credentials here.

## Hosting

GitHub Pages publishes the default branch from `/(root)`. Preserve the existing `CNAME` for wildleafsmp.xyz. The game server's planned hostname is play.wildleafsmp.xyz; that requires a separate DNS record pointing to the Minecraft host. A custom server port may also require an SRV record.

No personal name or email is included; public GitHub account and organization settings are controlled separately.
