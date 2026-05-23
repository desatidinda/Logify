# 📋 PRE-PUSH CHECKLIST

## Files to DELETE (Old structure - already moved to packages)
- ❌ `schemas.py` → Now in `schemas/` package
- ❌ `database.py` → Now in `database/__init__.py`
- ❌ `__pycache__/` → Auto-generated (git ignored)
- ❌ `routers/__pycache__/` → Auto-generated (git ignored)
- ❌ `services/__pycache__/` → Auto-generated (git ignored)

## Files to KEEP
- ✅ `.env.example` → Template for .env
- ✅ `.gitignore` → Ignore sensitive files
- ✅ `docker-compose.yml` → Docker config
- ✅ `Dockerfile` → Docker image
- ✅ `requirements.txt` → Dependencies
- ✅ All routers, services, schemas/*, utils/*, models/*, database/*, tests/*

## Environment Check
- ✅ `.env.example` exists → Has all required vars
- ✅ `.env` NOT in repo → Only .env.example
- ✅ `.gitignore` configured → Backend-specific exclusions
- ✅ No hardcoded secrets → Check config.py, main.py

## Before Push Commands
```bash
cd Logify/backend

# 1. Remove old files
rm schemas.py database.py

# 2. Clean Python cache
rm -rf __pycache__ routers/__pycache__ services/__pycache__

# 3. Verify structure
ls -la *.py  # Should show: main.py, config.py, requirements.txt, etc
ls -la      # Should NOT show: schemas.py, database.py, __pycache__

# 4. Check git status
git status
git diff --cached  # See what will be committed

# 5. Push
git add .
git commit -m "refactor: reorganize backend structure with schemas and database packages"
git push origin backend
```

## ⚠️ Important
- [ ] No `.env` file (use `.env.example` template)
- [ ] No credentials/API keys in code
- [ ] No `__pycache__` or `.pyc` files
- [ ] No `venv/` folder
- [ ] All imports working (tested with new structure)
