# Self-Update Package

This package provides a simple script to update the monorepo from its git origin:

Usage:
```
pnpm --filter self-update run update
```

Notes:
- The script requires the repo to have `origin` remote and `main` branch.
- It performs `git pull --ff-only` to avoid merge conflicts; if conflicts exist, resolve manually.
