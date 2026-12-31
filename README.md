# WildLeaf SMP website

A news-led community hub for the WildLeaf Minecraft Java SMP. HTML, CSS, and JavaScript use no build dependencies. Both owner's heads are embedded from their provided avatars. The custom domain is wildleafsmp.xyz.

## Configure

Edit `config.js` for the game address, Discord invite, seasonal theme, and optional game status. The planned address is clearly marked until the server address is configured.

For local development, run `python3 -m http.server 8000` and open http://localhost:8000. Add `?theme=valentine` or `?theme=spring` to preview themes. Initial announcements are in `index.html` and remain visible when the Discord feed is empty or unavailable.

## Automatic Discord announcements

The `Publish website & Discord announcements` workflow publishes the site and up to eight recent messages from the designated Discord channel approximately every fifteen minutes, on a push, or on manual dispatch (GitHub may delay scheduled jobs).

1. In the Discord Developer Portal, create a private bot application for WildLeaf. Enable Message Content Intent, and generate an invite for the bot with only View Channels and Read Message History. Add it to WildLeaf and restrict its channel access to the announcements channel. Only staff should be allowed to send messages in that channel.
2. At GitHub repository Settings → Secrets and variables → Actions → New repository secret, create `DISCORD_BOT_TOKEN`. Paste the token into that secret only. Never put it in a source file, browser code, Discord message, or chat.
3. The target channel is already configured as `1500194462209413211` in the workflow. Optionally override it with an Actions repository variable named `DISCORD_ANNOUNCEMENTS_CHANNEL_ID`.
4. In repository Settings → Pages → Build and deployment, switch Source to **GitHub Actions**. Keep the current custom domain.
5. In the Actions tab, select **Publish website & Discord announcements** and choose Run workflow. Verify the published website and the job log.

Each announcement should use its first line as its headline and subsequent lines as the body. An attached PNG, JPEG, WebP, or GIF under 4 MB is copied into the public Pages artifact as its image. Synced content and attachments are intentionally public; don't post private information in the announcements channel. A bot token is never delivered to the browser. If the Discord API temporarily fails, deployment fails safely and the previously published site remains available.

## Future accounts and purchases

GitHub Pages is static hosting; actual player login, accounts, purchases, and reward fulfillment require a secure authentication/database/payment backend. Do not add client-side passwords or payment secrets to this repository.
