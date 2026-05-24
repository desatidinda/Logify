"""
Logify Backend - Apriori Service
Market Basket Analysis using Association Rule Mining
Milestone 5: Market Basket Analysis
"""

import logging
from typing import Dict, List, Tuple, Any, Optional
from datetime import datetime, timedelta
import pandas as pd
from mlxtend.frequent_patterns import apriori, association_rules
from mlxtend.preprocessing import TransactionEncoder
import hashlib

logger = logging.getLogger(__name__)


class AprioriService:
    """
    Apriori Algorithm Service untuk Market Basket Analysis
    Menemukan association rules antar produk per wilayah
    """

    def __init__(self):
        self.rules_cache: Dict[str, Dict[str, Any]] = {}
        self.default_min_support = 0.05
        self.default_min_confidence = 0.3
        self.service_metadata = {
            'service_name': 'apriori',
            'status': 'ready',
            'initialized_at': datetime.now().isoformat()
        }

    def _generate_cache_key(self, region: str, min_support: float, min_confidence: float) -> str:
        """Generate cache key dari parameters"""
        key_str = f"{region}_{min_support}_{min_confidence}"
        return hashlib.sha256(key_str.encode()).hexdigest()

    def _generate_mock_transactions(self, region: str, n_transactions: int = 100) -> List[List[str]]:
        """Generate mock transaction data per region"""
        import random

        # Product categories
        products = {
            'Central': ['Furniture', 'Office Supplies', 'Technology', 'Accessories'],
            'East': ['Technology', 'Office Supplies', 'Furniture', 'Electronics'],
            'South': ['Furniture', 'Accessories', 'Household', 'Office Supplies'],
            'West': ['Technology', 'Furniture', 'Electronics', 'Office Supplies']
        }

        region_products = products.get(region, products['Central'])
        transactions = []

        for _ in range(n_transactions):
            # 2-4 items per transaction
            n_items = random.randint(2, 4)
            transaction = random.sample(region_products, min(n_items, len(region_products)))
            transactions.append(transaction)

        return transactions

    async def mine_association_rules(
        self,
        region: str,
        min_support: float = None,
        min_confidence: float = None,
        transactions: Optional[List[List[str]]] = None
    ) -> Dict[str, Any]:
        """
        Mine association rules dari transaction data

        Parameters:
        - region: Region untuk filter
        - min_support: Minimum support threshold (0.0-1.0)
        - min_confidence: Minimum confidence threshold (0.0-1.0)
        - transactions: Transaction data (jika None, gunakan mock)

        Returns:
        - Dictionary dengan rules, metrics, dan cache info
        """
        try:
            # Gunakan default jika tidak specified
            min_support = min_support or self.default_min_support
            min_confidence = min_confidence or self.default_min_confidence

            # Validate parameters
            if not (0 < min_support < 1):
                min_support = self.default_min_support
            if not (0 < min_confidence < 1):
                min_confidence = self.default_min_confidence

            logger.info(f"🔍 Mining rules for {region} (support={min_support}, confidence={min_confidence})")

            # Check cache
            cache_key = self._generate_cache_key(region, min_support, min_confidence)
            if cache_key in self.rules_cache:
                cached = self.rules_cache[cache_key]
                if (datetime.now() - datetime.fromisoformat(cached['cached_at'])).total_seconds() < 3600:
                    logger.info(f"✅ Using cached rules for {region}")
                    return {
                        'status': 'success',
                        'region': region,
                        'from_cache': True,
                        'rules': cached['rules'],
                        'metrics': cached['metrics']
                    }

            # Generate mock data jika tidak provided
            if transactions is None:
                transactions = self._generate_mock_transactions(region, n_transactions=100)

            # TransactionEncoder
            te = TransactionEncoder()
            te_ary = te.fit(transactions).transform(transactions)
            df = pd.DataFrame(te_ary, columns=te.columns_)

            # Apriori algorithm
            frequent_itemsets = apriori(df, min_support=min_support, use_colnames=True)

            if len(frequent_itemsets) < 2:
                logger.info(f"⚠️  No frequent itemsets found for {region}")
                return {
                    'status': 'success',
                    'region': region,
                    'rules': [],
                    'metrics': {
                        'total_rules': 0,
                        'avg_support': 0,
                        'avg_confidence': 0,
                        'avg_lift': 0
                    }
                }

            # Association rules
            rules_df = association_rules(
                frequent_itemsets,
                metric="confidence",
                min_threshold=min_confidence
            )

            if len(rules_df) == 0:
                logger.info(f"⚠️  No association rules found for {region}")
                return {
                    'status': 'success',
                    'region': region,
                    'rules': [],
                    'metrics': {
                        'total_rules': 0,
                        'avg_support': 0,
                        'avg_confidence': 0,
                        'avg_lift': 0
                    }
                }

            # Format rules untuk response
            rules_list = []
            for _, row in rules_df.iterrows():
                antecedent = ', '.join(list(row['antecedents']))
                consequent = ', '.join(list(row['consequents']))

                rule = {
                    'antecedent': antecedent,
                    'consequent': consequent,
                    'support': float(row['support']),
                    'confidence': float(row['confidence']),
                    'lift': float(row['lift']),
                    'leverage': float(row['leverage']) if 'leverage' in row else 0
                }
                rules_list.append(rule)

            # Sort by lift descending
            rules_list.sort(key=lambda x: x['lift'], reverse=True)

            # Calculate metrics
            metrics = {
                'total_rules': len(rules_list),
                'avg_support': float(rules_df['support'].mean()),
                'avg_confidence': float(rules_df['confidence'].mean()),
                'avg_lift': float(rules_df['lift'].mean()),
                'max_lift': float(rules_df['lift'].max())
            }

            # Cache results
            self.rules_cache[cache_key] = {
                'rules': rules_list,
                'metrics': metrics,
                'cached_at': datetime.now().isoformat(),
                'expires_at': (datetime.now() + timedelta(hours=1)).isoformat()
            }

            logger.info(f"✅ Mined {len(rules_list)} rules for {region}")

            return {
                'status': 'success',
                'region': region,
                'from_cache': False,
                'rules': rules_list,
                'metrics': metrics
            }

        except Exception as e:
            logger.error(f"❌ Error mining rules: {str(e)}")
            raise

    async def get_product_recommendations(
        self,
        product: str,
        region: str,
        min_lift: float = 1.0
    ) -> List[Dict[str, Any]]:
        """
        Get product recommendations yang sering dibeli bersama

        Parameters:
        - product: Produk referensi
        - region: Wilayah
        - min_lift: Minimum lift threshold (hanya strong associations)

        Returns:
        - List produk yang recommended
        """
        try:
            logger.info(f"🔍 Getting recommendations for {product} in {region}")

            # Mine rules
            rules_result = await self.mine_association_rules(region)

            if not rules_result['rules']:
                return []

            recommendations = []
            for rule in rules_result['rules']:
                # Check if product is antecedent
                if product.lower() in rule['antecedent'].lower():
                    if rule['lift'] >= min_lift:
                        recommendations.append({
                            'recommended_product': rule['consequent'],
                            'confidence': rule['confidence'],
                            'lift': rule['lift'],
                            'probability': f"{rule['confidence']*100:.1f}%"
                        })

            # Sort by lift
            recommendations.sort(key=lambda x: x['lift'], reverse=True)

            logger.info(f"✅ Found {len(recommendations)} recommendations")
            return recommendations

        except Exception as e:
            logger.error(f"❌ Error getting recommendations: {str(e)}")
            return []

    async def get_bundling_suggestions(
        self,
        region: str,
        top_n: int = 5
    ) -> List[Dict[str, Any]]:
        """
        Get top N product bundles untuk logistik bundling optimization

        Parameters:
        - region: Wilayah
        - top_n: Jumlah bundles

        Returns:
        - Top product bundles berdasarkan lift & confidence
        """
        try:
            logger.info(f"📦 Getting bundling suggestions for {region}")

            rules_result = await self.mine_association_rules(region)

            if not rules_result['rules']:
                return []

            # Score each bundle
            bundles = []
            for rule in rules_result['rules']:
                bundle_score = (rule['confidence'] * 0.6) + (rule['lift'] * 0.4)
                bundles.append({
                    'bundle': f"{rule['antecedent']} + {rule['consequent']}",
                    'antecedent': rule['antecedent'],
                    'consequent': rule['consequent'],
                    'confidence': rule['confidence'],
                    'lift': rule['lift'],
                    'bundle_score': bundle_score,
                    'recommendation': 'Bundle these products together for optimal logistics'
                })

            # Sort by bundle score and get top N
            bundles.sort(key=lambda x: x['bundle_score'], reverse=True)
            top_bundles = bundles[:top_n]

            logger.info(f"✅ Generated {len(top_bundles)} bundling suggestions")
            return top_bundles

        except Exception as e:
            logger.error(f"❌ Error getting bundling suggestions: {str(e)}")
            return []

    def get_metadata(self) -> Dict[str, Any]:
        """Get service metadata"""
        return {
            **self.service_metadata,
            'cache_size': len(self.rules_cache),
            'default_min_support': self.default_min_support,
            'default_min_confidence': self.default_min_confidence
        }

    def update_parameters(self, min_support: float = None, min_confidence: float = None):
        """Update default parameters"""
        if min_support and 0 < min_support < 1:
            self.default_min_support = min_support
            logger.info(f"✅ Updated min_support to {min_support}")

        if min_confidence and 0 < min_confidence < 1:
            self.default_min_confidence = min_confidence
            logger.info(f"✅ Updated min_confidence to {min_confidence}")

    def clear_cache(self):
        """Clear all cached rules"""
        self.rules_cache.clear()
        logger.info("✅ Cache cleared")


# Singleton instance
_apriori_service = None


def get_apriori_service() -> AprioriService:
    """Get or create Apriori service instance"""
    global _apriori_service
    if _apriori_service is None:
        _apriori_service = AprioriService()
    return _apriori_service
