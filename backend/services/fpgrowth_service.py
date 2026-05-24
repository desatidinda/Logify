"""
Logify Backend - FP-Growth Service
Read-only Market Basket Analysis service backed by precomputed CSV rules.

This service does not accept user input for mining.
It loads MBA results from model CSV exports:
- mba_category_rules.csv
- mba_sku_rules.csv
"""

import logging
import os
import re
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, List, Optional

import pandas as pd

logger = logging.getLogger(__name__)


class FPGrowthService:
    """
    Read-only FP-Growth/MBA service.

    The underlying MBA rules are precomputed and stored in CSV files.
    This class only loads, filters, and summarizes those results.
    """

    def __init__(self, category_rules_path: Optional[str] = None, sku_rules_path: Optional[str] = None):
        base_dir = Path(__file__).resolve().parent.parent
        model_dir = base_dir / "model"

        self.category_rules_path = category_rules_path or str(model_dir / "mba_category_rules.csv")
        self.sku_rules_path = sku_rules_path or str(model_dir / "mba_sku_rules.csv")

        self.category_rules_df: pd.DataFrame = pd.DataFrame()
        self.sku_rules_df: pd.DataFrame = pd.DataFrame()
        self.rules_cache: Dict[str, Dict[str, Any]] = {}

        self.service_metadata = {
            "service_name": "fpgrowth",
            "status": "ready",
            "initialized_at": datetime.now().isoformat(),
            "mode": "read_only",
            "data_sources": {
                "category_rules": self.category_rules_path,
                "sku_rules": self.sku_rules_path,
            },
        }

        self._load_rules()

    def _load_rules(self) -> None:
        """Load MBA rule CSV exports into memory."""
        self.category_rules_df = self._load_rules_csv(self.category_rules_path, "category")
        self.sku_rules_df = self._load_rules_csv(self.sku_rules_path, "sku")

        total_rules = len(self.category_rules_df) + len(self.sku_rules_df)
        self.service_metadata["total_rules_loaded"] = total_rules
        self.service_metadata["category_rules_loaded"] = len(self.category_rules_df)
        self.service_metadata["sku_rules_loaded"] = len(self.sku_rules_df)

        logger.info(
            "✅ Loaded MBA rules: %s category rules, %s SKU rules",
            len(self.category_rules_df),
            len(self.sku_rules_df),
        )

    def _load_rules_csv(self, csv_path: str, rule_type: str) -> pd.DataFrame:
        """Load one CSV file and normalize columns."""
        if not os.path.exists(csv_path):
            logger.warning("⚠️  MBA rules file not found: %s", csv_path)
            return pd.DataFrame()

        df = pd.read_csv(csv_path)
        if df.empty:
            return df

        normalized_rows: List[Dict[str, Any]] = []
        for _, row in df.iterrows():
            antecedent_items = self._parse_frozenset_items(row.get("antecedents", ""))
            consequent_items = self._parse_frozenset_items(row.get("consequents", ""))

            normalized_rows.append(
                {
                    "rule_type": rule_type,
                    "antecedent": antecedent_items,
                    "consequent": consequent_items,
                    "antecedent_label": ", ".join(antecedent_items),
                    "consequent_label": ", ".join(consequent_items),
                    "support": float(row.get("support", 0.0) or 0.0),
                    "confidence": float(row.get("confidence", 0.0) or 0.0),
                    "lift": float(row.get("lift", 0.0) or 0.0),
                    "leverage": float(row.get("leverage", 0.0) or 0.0),
                    "conviction": float(row.get("conviction", 0.0) or 0.0),
                    "rule_text": str(row.get("Rule", "") or "").strip(),
                    "source_file": csv_path,
                }
            )

        return pd.DataFrame(normalized_rows)

    def _parse_frozenset_items(self, value: Any) -> List[str]:
        """Parse frozenset({...}) strings into a list of items."""
        if value is None:
            return []

        text = str(value)
        matches = re.findall(r"'([^']+)'", text)
        if matches:
            return matches

        # Fallback for already-clean strings
        cleaned = text.replace("frozenset(", "").replace(")", "").strip("{}[] ")
        if not cleaned:
            return []
        return [part.strip().strip("'").strip('"') for part in cleaned.split(",") if part.strip()]

    def _df_to_rules(self, df: pd.DataFrame, limit: Optional[int] = None) -> List[Dict[str, Any]]:
        """Convert normalized dataframe rows to JSON-ready rules."""
        if df.empty:
            return []

        ordered = df.sort_values(["lift", "confidence", "support"], ascending=False)
        if limit is not None:
            ordered = ordered.head(limit)

        rules: List[Dict[str, Any]] = []
        for _, row in ordered.iterrows():
            rules.append(
                {
                    "rule_type": row["rule_type"],
                    "antecedent": row["antecedent"],
                    "consequent": row["consequent"],
                    "antecedent_label": row["antecedent_label"],
                    "consequent_label": row["consequent_label"],
                    "support": float(row["support"]),
                    "confidence": float(row["confidence"]),
                    "lift": float(row["lift"]),
                    "leverage": float(row["leverage"]),
                    "conviction": float(row["conviction"]),
                    "rule_text": row["rule_text"],
                    "source_file": row["source_file"],
                }
            )
        return rules

    def _combine_rules(self) -> pd.DataFrame:
        """Combine category and SKU rules into one dataframe."""
        frames = [df for df in [self.category_rules_df, self.sku_rules_df] if not df.empty]
        if not frames:
            return pd.DataFrame()
        return pd.concat(frames, ignore_index=True)

    async def mine_association_rules(
        self,
        min_support: float = 0.0,
        min_confidence: float = 0.0,
        use_cache: bool = True,
        rule_type: str = "all",
    ) -> Dict[str, Any]:
        """
        Return precomputed association rules.

        The parameters are kept for compatibility, but the service does not mine
        anything from user input or transaction data.
        """
        cache_key = f"rules_{rule_type}_{min_support}_{min_confidence}"
        if use_cache and cache_key in self.rules_cache:
            cached = self.rules_cache[cache_key]
            if (datetime.now() - datetime.fromisoformat(cached["cached_at"])).total_seconds() < 3600:
                return cached["data"]

        df = self._select_rules_df(rule_type)
        if df.empty:
            result = {
                "status": "success",
                "rules": [],
                "n_rules": 0,
                "metrics": {},
                "data_sources": self.service_metadata["data_sources"],
            }
        else:
            filtered = df.copy()
            if min_support:
                filtered = filtered[filtered["support"] >= float(min_support)]
            if min_confidence:
                filtered = filtered[filtered["confidence"] >= float(min_confidence)]

            rules = self._df_to_rules(filtered)
            result = {
                "status": "success",
                "rules": rules,
                "n_rules": len(rules),
                "metrics": self._build_metrics(filtered),
                "data_sources": self.service_metadata["data_sources"],
            }

        self.rules_cache[cache_key] = {
            "data": result,
            "cached_at": datetime.now().isoformat(),
        }
        return result

    async def mine_frequent_patterns(
        self,
        min_support: float = 0.0,
        use_cache: bool = True,
        rule_type: str = "all",
    ) -> Dict[str, Any]:
        """Return frequent item combinations inferred from the precomputed rules."""
        cache_key = f"itemsets_{rule_type}_{min_support}"
        if use_cache and cache_key in self.rules_cache:
            cached = self.rules_cache[cache_key]
            if (datetime.now() - datetime.fromisoformat(cached["cached_at"])).total_seconds() < 3600:
                return cached["data"]

        df = self._select_rules_df(rule_type)
        if df.empty:
            result = {
                "status": "success",
                "itemsets": [],
                "n_itemsets": 0,
                "n_transactions": 0,
                "metrics": {},
                "data_sources": self.service_metadata["data_sources"],
            }
        else:
            filtered = df.copy()
            if min_support:
                filtered = filtered[filtered["support"] >= float(min_support)]

            itemset_map: Dict[str, Dict[str, Any]] = {}
            for _, row in filtered.iterrows():
                items = tuple(sorted(set(row["antecedent"] + row["consequent"])))
                key = "|".join(items)
                support = float(row["support"])
                if key not in itemset_map or support > itemset_map[key]["support"]:
                    itemset_map[key] = {
                        "items": list(items),
                        "support": support,
                        "rule_type": row["rule_type"],
                    }

            itemsets = sorted(itemset_map.values(), key=lambda x: x["support"], reverse=True)
            result = {
                "status": "success",
                "itemsets": itemsets,
                "n_itemsets": len(itemsets),
                "n_transactions": len(itemsets),
                "metrics": {
                    "min_support_threshold": float(min_support),
                    "source": "precomputed_mba_csv",
                },
                "data_sources": self.service_metadata["data_sources"],
            }

        self.rules_cache[cache_key] = {
            "data": result,
            "cached_at": datetime.now().isoformat(),
        }
        return result

    def _select_rules_df(self, rule_type: str) -> pd.DataFrame:
        if rule_type == "category":
            return self.category_rules_df
        if rule_type == "sku":
            return self.sku_rules_df
        return self._combine_rules()

    def _build_metrics(self, df: pd.DataFrame) -> Dict[str, Any]:
        if df.empty:
            return {}

        return {
            "total_rules": int(len(df)),
            "avg_support": float(df["support"].mean()),
            "avg_confidence": float(df["confidence"].mean()),
            "avg_lift": float(df["lift"].mean()),
            "max_lift": float(df["lift"].max()),
            "rule_types": df["rule_type"].value_counts().to_dict(),
            "source": "precomputed_mba_csv",
        }

    def get_metadata(self) -> Dict[str, Any]:
        """Get service metadata."""
        metadata = dict(self.service_metadata)
        metadata["cache_size"] = len(self.rules_cache)
        metadata["category_rules_loaded"] = len(self.category_rules_df)
        metadata["sku_rules_loaded"] = len(self.sku_rules_df)
        return metadata

    def clear_cache(self) -> None:
        """Reload CSV rules and clear caches."""
        self.rules_cache.clear()
        self._load_rules()
        logger.info("🧹 MBA rules cache cleared and CSV reloaded")


def get_fpgrowth_service() -> FPGrowthService:
    """Get singleton FP-Growth service."""
    return _FPGROWTH_SERVICE


_FPGROWTH_SERVICE = FPGrowthService()
