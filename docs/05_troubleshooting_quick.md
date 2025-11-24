# 05 - Troubleshooting Quick Reference

## Common Issues
- TGI not reachable -> check TGI_URL and firewall, ensure container running.
- GitHub App 401 -> check private key formatting and app permissions.
- Sandbox timeouts -> increase SANDBOX timeout or optimize test run.

Check logs:
- `docker compose logs llm`
- API logs (Railway / local terminal)
- Studio console for network errors
