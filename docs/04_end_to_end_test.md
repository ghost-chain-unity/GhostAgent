# 04 - End-to-End Testing

1. Ensure all services are up.
2. Log into Studio via GitHub and grant access to repository (install app).
3. In Studio select 'Fix My Repo' -> GitHub -> choose repository
4. Submit a sample request to fix a lint error or failing test.
5. Verify worker created PR or returned ZIP with fixes.
6. Inspect PR: it should contain metadata in commit message with agent id and prompt-hash.

Useful debug endpoints:
- GET /health on API
- GET /status on sandbox (if implemented)
- GET /generate test on TGI
