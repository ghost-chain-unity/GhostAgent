# 03 - GitHub App Setup

1. Create GitHub App at https://github.com/settings/apps/new
2. Use the `packages/github-app/manifest.yml` as reference for required permissions.
3. App settings:
   - Webhook URL: https://<API_URL>/webhook/github
   - Webhook secret: set GITHUB_WEBHOOK_SECRET in env
   - Callback URL: https://<STUDIO_URL>/api/auth/callback/github (if using OAuth)
4. Generate and download private key. Paste into GITHUB_PRIVATE_KEY environment variable, retaining newlines.
5. Install the app to a repository or organization.
6. Test installation by calling the API to create an installation token:
```bash
curl -X POST "https://<API_URL>/api/test-install" -d '{"installationId": <id>}' -H "Content-Type: application/json"
```
