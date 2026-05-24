# ⚠️ ARCHIVED - Routes Consolidated to Parent Directory

**Date**: May 24, 2026  
**Reason**: Backend structure consolidation for maintainability

---

## What Happened?

The API routers from this directory have been consolidated into the main `/routes/` directory to:
- ✅ Simplify import structure
- ✅ Reduce code duplication
- ✅ Maintain single source of truth
- ✅ Improve code organization

---

## Files in This Directory (Reference Only)

| File | Purpose | Status |
|------|---------|--------|
| `auth_router.py` | Authentication | 🔄 Can be integrated if needed |
| `data_router.py` | Data management | 🔄 Can be integrated if needed |
| `predict_router.py` | Demand prediction (alternative) | ❌ Superseded by `/routes/predictions.py` |
| `segment_router.py` | Segmentation (alternative) | ❌ Superseded by `/routes/segmentation.py` |
| `apriori_router.py` | Apriori analysis | 🔄 Can be integrated if needed |
| `insight_router.py` | Insights generation | 🔄 Can be integrated if needed |
| `action_router.py` | Action recommendations | 🔄 Can be integrated if needed |

---

## How to Restore a Router

If you need to restore functionality from this folder:

### Option 1: Integrate into main `/routes/`
```python
# Copy code from [filename] into appropriate route file
# Add endpoint to /routes/predictions.py or /routes/segmentation.py
```

### Option 2: Create new route module
```python
# Create /routes/[name].py
# Import in /routes/__init__.py
# Include in main.py
```

---

## Current Active Routes

See `/routes/` directory:
- ✅ `predictions.py` - Demand prediction + Stock Strategy
- ✅ `segmentation.py` - Warehouse Segmentation

**All team member features can be added without restructuring again!**

---

## Reference Documentation

See `STRUCTURE_CONSOLIDATION.md` for full consolidation details.

---

## Questions?

Reach out to the maintainer or see backend documentation.

