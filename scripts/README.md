# Git Workflow Scripts

Helper scripts untuk GitHub CLI dengan HTTPS + GITHUB_TOKEN (lebih mudah dari SSH).

## Setup (One-time)

```bash
bash scripts/setup-gh.sh
```

**Requirements:**
- Add `GITHUB_TOKEN` ke Replit secrets
  - Get from: https://github.com/settings/tokens (Personal access tokens)
  - Scopes: `repo`, `workflow`, `gist`

---

## Scripts Available

### 1. Interactive Commit & Push
```bash
bash scripts/commit-push.sh
# Or dengan message langsung:
bash scripts/commit-push.sh "feat: add new feature"
```

**Features:**
- Show current branch & changes
- Prompts for commit message (if not provided)
- Confirmation sebelum push
- Colored output untuk clarity
- Conventional commit format support

**Example:**
```bash
bash scripts/commit-push.sh "lock: typography stack locked"
```

---

### 2. Quick Push (No Confirmation)
```bash
bash scripts/quick-push.sh "chore: update dependencies"
```

**Features:**
- Ultra-fast (no confirmations)
- Perfect untuk rapid iterations
- Default message: `chore: update code`

**Example:**
```bash
bash scripts/quick-push.sh "feat: implement new API endpoint"
```

---

## Conventional Commit Format

Use saat commit:

```
feat:     New feature
fix:      Bug fix
docs:     Documentation only
style:    Code formatting (no logic change)
refactor: Restructure code
test:     Add/update tests
chore:    Maintenance, dependencies, etc
lock:     Lock design/config tokens
ci:       CI/CD configuration
perf:     Performance improvements
```

---

## Troubleshooting

**"GITHUB_TOKEN is not set"**
→ Add `GITHUB_TOKEN` ke Replit secrets dengan PAT dari GitHub

**"Not in a git repository"**
→ Run scripts dari root folder project

**"Nothing to commit"**
→ No changes detected, make sure ada file yang modified

**"Push rejected"**
→ Pastikan branch udah di GitHub, atau:
```bash
git push -u origin <branch-name>
```

---

## Why HTTPS + GitHub Token?

✅ **Advantages:**
- No SSH key setup needed
- Works everywhere (even restricted networks)
- Token can be rotated easily
- Replit secrets integration untuk security
- Browser-based generation lebih simple

✅ **vs SSH:**
- SSH lebih ribet setup (key generation, etc)
- Token approach lebih flexible & modern
- Dapat expiration date untuk security
