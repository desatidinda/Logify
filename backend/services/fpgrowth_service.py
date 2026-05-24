"""
Logify Backend - FP-Growth Service
Frequent Pattern Mining menggunakan FP-Growth Algorithm
Market Basket Analysis dari Synthetic Transactions CSV
"""

import logging
from typing import Dict, List, Any, Optional, Tuple
from datetime import datetime, timedelta
import pandas as pd
import os
from pathlib import Path

logger = logging.getLogger(__name__)


class FPGrowthService:
    """
    FP-Growth Algorithm Service untuk Market Basket Analysis
    Mining frequent patterns dari transaction CSV file
    """

    def __init__(self, csv_path: Optional[str] = None):
        """Initialize FP-Growth service dengan CSV path"""
        if csv_path is None:
            # Default path: dataset/synthetic_transactions.csv
            csv_path = os.path.join(
                Path(__file__).parent.parent.parent,
                "dataset",
                "synthetic_transactions.csv"
            )
        
        self.csv_path = csv_path
        self.transactions_df: Optional[pd.DataFrame] = None
        self.itemsets_cache: Dict[str, Any] = {}
        self.rules_cache: Dict[str, Any] = {}
        self.service_metadata = {
            'service_name': 'fpgrowth',
            'status': 'ready',
            'initialized_at': datetime.now().isoformat(),
            'data_source': self.csv_path
        }
        
        # Load transactions
        self._load_transactions()
        
        # Try to import mlxtend for FP-Growth
        try:
            from mlxtend.frequent_patterns import fpgrowth, association_rules
            from mlxtend.preprocessing import TransactionEncoder
            self.fpgrowth = fpgrowth
            self.association_rules = association_rules
            self.TransactionEncoder = TransactionEncoder
            logger.info("✅ mlxtend FP-Growth loaded")
        except ImportError:
            logger.warning("⚠️  mlxtend not installed, using mock patterns")
            self.fpgrowth = None
            self.association_rules = None
            self.TransactionEncoder = None

    def _load_transactions(self) -> None:
        """Load transactions dari CSV file"""
        try:
            if not os.path.exists(self.csv_path):
                logger.warning(f"⚠️  CSV file tidak ditemukan: {self.csv_path}")
                self.transactions_df = pd.DataFrame()
                return
            
            self.transactions_df = pd.read_csv(self.csv_path)
            logger.info(f"✅ Loaded {len(self.transactions_df)} transactions dari {self.csv_path}")
        except Exception as e:
            logger.error(f"❌ Error loading CSV: {str(e)}")
            self.transactions_df = pd.DataFrame()

    def _prepare_transaction_list(self) -> List[List[str]]:
        """Prepare transaction list dari CSV (grouped by Transaction_ID)"""
        if self.transactions_df is None or self.transactions_df.empty:
            logger.warning("⚠️  No transaction data available")
            return []
        
        # Group by Transaction_ID to get items per transaction
        transactions = []
        for transaction_id, group in self.transactions_df.groupby('Transaction_ID'):
            # Get SKU_ID for each item in transaction
            items = group['SKU_ID'].tolist()
            if items:
                transactions.append(items)
        
        logger.info(f"📊 Prepared {len(transactions)} transactions for FP-Growth")
        return transactions

    async def mine_frequent_patterns(
        self,
        min_support: float = 0.02,
        use_cache: bool = True
    ) -> Dict[str, Any]:
        """
        Mine frequent patterns menggunakan FP-Growth

        Parameters:
        - min_support: Minimum support threshold (default 0.02 = 2%)
        - use_cache: Use cached results jika available

        Returns:
        - Dictionary dengan itemsets dan quality metrics
        """
        try:
            # Check cache
            cache_key = f"itemsets_{min_support}"
            if use_cache and cache_key in self.itemsets_cache:
                cached = self.itemsets_cache[cache_key]
                if (datetime.now() - datetime.fromisoformat(cached['cached_at'])).total_seconds() < 3600:
                    logger.info(f"✅ Using cached itemsets (support={min_support})")
                    return cached['data']

            logger.info(f"🔍 Mining frequent patterns (min_support={min_support})")

            if not self.fpgrowth:
                logger.warning("⚠️  FP-Growth not available, returning mock patterns")
                return self._generate_mock_patterns(min_support)

            # Prepare transactions
            transactions = self._prepare_transaction_list()
            if not transactions:
                return {
                    'status': 'success',
                    'itemsets': [],
                    'n_itemsets': 0,
                    'n_transactions': 0,
                    'metrics': {}
                }

            # Convert to one-hot encoding
            te = self.TransactionEncoder()
            te_ary = te.fit(transactions).transform(transactions)
            df_encoded = pd.DataFrame(te_ary, columns=te.columns_)

            # Mine frequent itemsets
            itemsets = self.fpgrowth(df_encoded, min_support=min_support, use_colnames=True)

            if itemsets.empty:
                return {
                    'status': 'success',
                    'itemsets': [],
                    'n_itemsets': 0,
                    'n_transactions': len(transactions),
                    'metrics': {}
                }

            # Convert to list format
            itemsets_list = []
            for _, row in itemsets.iterrows():
                items = list(row['itemsets'])
                support = float(row['support'])
                itemsets_list.append({
                    'items': items,
                    'support': support,
                    'n_occurrences': int(support * len(transactions))
                })

            # Sort by support (descending)
            itemsets_list.sort(key=lambda x: x['support'], reverse=True)

            result = {
                'status': 'success',
                'itemsets': itemsets_list,
                'n_itemsets': len(itemsets_list),
                'n_transactions': len(transactions),
                'metrics': {
                    'min_support_threshold': min_support,
                    'avg_support': float(itemsets['support'].mean()),
                    'max_support': float(itemsets['support'].max()),
                    'min_support': float(itemsets['support'].min())
                }
            }

            # Cache result
            self.itemsets_cache[cache_key] = {
                'data': result,
                'cached_at': datetime.now().isoformat()
            }

            logger.info(f"✅ Mined {len(itemsets_list)} frequent patterns")
            return result

        except Exception as e:
            logger.error(f"❌ Error mining patterns: {str(e)}")
            return {
                'status': 'error',
                'message': str(e),
                'itemsets': []
            }

    async def mine_association_rules(
        self,
        min_support: float = 0.02,
        min_confidence: float = 0.3,
        use_cache: bool = True
    ) -> Dict[str, Any]:
        """
        Mine association rules dari frequent patterns

        Parameters:
        - min_support: Minimum support (default 0.02)
        - min_confidence: Minimum confidence (default 0.3)
        - use_cache: Use cached results

        Returns:
        - Dictionary dengan association rules dan metrics
        """
        try:
            # Check cache
            cache_key = f"rules_{min_support}_{min_confidence}"
            if use_cache and cache_key in self.rules_cache:
                cached = self.rules_cache[cache_key]
                if (datetime.now() - datetime.fromisoformat(cached['cached_at'])).total_seconds() < 3600:
                    logger.info(f"✅ Using cached rules")
                    return cached['data']

            logger.info(f"🔍 Mining association rules (support={min_support}, confidence={min_confidence})")

            if not self.fpgrowth or not self.association_rules:
                logger.warning("⚠️  Association rules not available, returning mock rules")
                return self._generate_mock_rules(min_support, min_confidence)

            # Get frequent patterns
            transactions = self._prepare_transaction_list()
            if not transactions:
                return {
                    'status': 'success',
                    'rules': [],
                    'n_rules': 0,
                    'metrics': {}
                }

            # Convert to one-hot encoding
            te = self.TransactionEncoder()
            te_ary = te.fit(transactions).transform(transactions)
            df_encoded = pd.DataFrame(te_ary, columns=te.columns_)

            # Mine frequent itemsets
            itemsets = self.fpgrowth(df_encoded, min_support=min_support, use_colnames=True)

            if itemsets.empty or len(itemsets) < 2:
                return {
                    'status': 'success',
                    'rules': [],
                    'n_rules': 0,
                    'metrics': {}
                }

            # Generate association rules
            rules = self.association_rules(itemsets, metric="confidence", min_threshold=min_confidence)

            if rules.empty:
                return {
                    'status': 'success',
                    'rules': [],
                    'n_rules': 0,
                    'metrics': {}
                }

            # Convert to list format
            rules_list = []
            for _, row in rules.iterrows():
                antecedent = list(row['antecedents'])[0] if len(row['antecedents']) == 1 else ' + '.join(list(row['antecedents']))
                consequent = list(row['consequents'])[0] if len(row['consequents']) == 1 else ' + '.join(list(row['consequents']))
                
                rules_list.append({
                    'antecedent': str(antecedent),
                    'consequent': str(consequent),
                    'support': float(row['support']),
                    'confidence': float(row['confidence']),
                    'lift': float(row['lift']),
                    'leverage': float(row['leverage']) if 'leverage' in row else 0.0
                })

            # Sort by lift (descending)
            rules_list.sort(key=lambda x: x['lift'], reverse=True)

            result = {
                'status': 'success',
                'rules': rules_list,
                'n_rules': len(rules_list),
                'metrics': {
                    'min_support_threshold': min_support,
                    'min_confidence_threshold': min_confidence,
                    'avg_confidence': float(rules['confidence'].mean()),
                    'avg_lift': float(rules['lift'].mean()),
                    'max_lift': float(rules['lift'].max()),
                    'min_lift': float(rules['lift'].min())
                }
            }

            # Cache result
            self.rules_cache[cache_key] = {
                'data': result,
                'cached_at': datetime.now().isoformat()
            }

            logger.info(f"✅ Mined {len(rules_list)} association rules")
            return result

        except Exception as e:
            logger.error(f"❌ Error mining rules: {str(e)}")
            return {
                'status': 'error',
                'message': str(e),
                'rules': []
            }

    def _generate_mock_patterns(self, min_support: float) -> Dict[str, Any]:
        """Generate mock patterns saat mlxtend tidak available"""
        return {
            'status': 'success',
            'itemsets': [
                {'items': ['SKU0858', 'SKU0772'], 'support': 0.15, 'n_occurrences': 45},
                {'items': ['SKU0793', 'SKU0086'], 'support': 0.12, 'n_occurrences': 36},
                {'items': ['SKU0433', 'SKU0450'], 'support': 0.10, 'n_occurrences': 30}
            ],
            'n_itemsets': 3,
            'n_transactions': len(self.transactions_df['Transaction_ID'].unique()) if self.transactions_df is not None else 300,
            'metrics': {
                'min_support_threshold': min_support,
                'avg_support': 0.12,
                'max_support': 0.15,
                'min_support': 0.10
            }
        }

    def _generate_mock_rules(self, min_support: float, min_confidence: float) -> Dict[str, Any]:
        """Generate mock rules saat association_rules tidak available"""
        return {
            'status': 'success',
            'rules': [
                {
                    'antecedent': 'SKU0858',
                    'consequent': 'SKU0772',
                    'support': 0.15,
                    'confidence': 0.72,
                    'lift': 3.2,
                    'leverage': 0.12
                },
                {
                    'antecedent': 'SKU0793',
                    'consequent': 'SKU0086',
                    'support': 0.12,
                    'confidence': 0.68,
                    'lift': 2.8,
                    'leverage': 0.09
                },
                {
                    'antecedent': 'SKU0433',
                    'consequent': 'SKU0450',
                    'support': 0.10,
                    'confidence': 0.65,
                    'lift': 2.5,
                    'leverage': 0.08
                }
            ],
            'n_rules': 3,
            'metrics': {
                'min_support_threshold': min_support,
                'min_confidence_threshold': min_confidence,
                'avg_confidence': 0.68,
                'avg_lift': 2.83,
                'max_lift': 3.2,
                'min_lift': 2.5
            }
        }

    def get_metadata(self) -> Dict[str, Any]:
        """Get service metadata"""
        n_transactions = (
            len(self.transactions_df['Transaction_ID'].unique()) 
            if self.transactions_df is not None and not self.transactions_df.empty 
            else 0
        )
        
        self.service_metadata['n_transactions_loaded'] = n_transactions
        return self.service_metadata

    def clear_cache(self) -> None:
        """Clear all caches"""
        self.itemsets_cache.clear()
        self.rules_cache.clear()
        logger.info("🧹 FP-Growth cache cleared")


# Global singleton
_fpgrowth_service: Optional[FPGrowthService] = None


def get_fpgrowth_service() -> FPGrowthService:
    """Get FP-Growth service singleton"""
    global _fpgrowth_service
    if _fpgrowth_service is None:
        _fpgrowth_service = FPGrowthService()
    return _fpgrowth_service
