"""
Logify Backend - Apriori Service
Market Basket Analysis menggunakan Model Pre-trained (.pkl)
"""

import logging
import os
import pickle
import pandas as pd
from typing import Dict, List, Any, Optional
from datetime import datetime

logger = logging.getLogger(__name__)

class AprioriService:
    """
    Apriori Algorithm Service untuk Market Basket Analysis.
    Menggunakan model .pkl yang sudah ditraining sebelumnya agar real-time dan ringan.
    """

    def __init__(self):
        self.default_min_support = 0.05
        self.default_min_confidence = 0.3
        self.service_metadata = {
            'service_name': 'apriori',
            'status': 'ready',
            'initialized_at': datetime.now().isoformat()
        }
        
        # Variabel penampung model
        self.category_rules = None
        self.sku_rules = None
        
        # Load model saat service diinisialisasi
        self._load_models()

    def _load_models(self):
        """Meload file .pkl dari folder backend/models"""
        base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        
        cat_path = os.path.join(base_dir, "models", "mba_category_model.pkl")
        sku_path = os.path.join(base_dir, "models", "mba_sku_model.pkl")

        try:
            if os.path.exists(cat_path):
                with open(cat_path, "rb") as f:
                    self.category_rules = pickle.load(f)
                logger.info("✅ Model Category Rules berhasil diload dari PKL.")
            else:
                logger.warning(f"⚠️ File tidak ditemukan: {cat_path}")
                
            if os.path.exists(sku_path):
                with open(sku_path, "rb") as f:
                    self.sku_rules = pickle.load(f)
                logger.info("✅ Model SKU Rules berhasil diload dari PKL.")
            else:
                logger.warning(f"⚠️ File tidak ditemukan: {sku_path}")
        except Exception as e:
            logger.error(f"❌ Gagal meload model PKL: {e}")

    async def mine_association_rules(
        self,
        region: str,
        min_support: float = None,
        min_confidence: float = None,
        transactions: Optional[List[List[str]]] = None
    ) -> Dict[str, Any]:
        """
        Mengambil rule asosiasi tingkat 'Category' untuk overview dashboard
        """
        try:
            min_support = min_support or self.default_min_support
            min_confidence = min_confidence or self.default_min_confidence

            logger.info(f"🔍 Mengambil rules untuk region {region}")

            rules_df = self.category_rules
            if rules_df is None or rules_df.empty:
                return self._empty_response(region)

            # Filter Pandas Dataframe
            filtered_df = rules_df[
                (rules_df['support'] >= min_support) & 
                (rules_df['confidence'] >= min_confidence)
            ]

            if filtered_df.empty:
                return self._empty_response(region)

            # Format ke list of dictionary untuk Router
            rules_list = []
            for _, row in filtered_df.iterrows():
                rules_list.append({
                    'antecedent': ', '.join(list(row['antecedents'])),
                    'consequent': ', '.join(list(row['consequents'])),
                    'support': float(row['support']),
                    'confidence': float(row['confidence']),
                    'lift': float(row['lift'])
                })

            # Urutkan berdasarkan lift
            rules_list.sort(key=lambda x: x['lift'], reverse=True)

            metrics = {
                'total_rules': len(rules_list),
                'avg_support': float(filtered_df['support'].mean()),
                'avg_confidence': float(filtered_df['confidence'].mean()),
                'avg_lift': float(filtered_df['lift'].mean()),
                'max_lift': float(filtered_df['lift'].max())
            }

            return {
                'status': 'success',
                'region': region,
                'from_cache': True,
                'rules': rules_list,
                'metrics': metrics
            }

        except Exception as e:
            logger.error(f"❌ Error saat query rules: {str(e)}")
            raise

    async def get_product_recommendations(
        self,
        product: str,
        region: str,
        min_lift: float = 1.0
    ) -> List[Dict[str, Any]]:
        """
        Mencari rekomendasi. Otomatis cek di model SKU dulu, kalau tidak ada baru ke Category.
        Hasilnya dijamin unik (tidak ada duplikat nama produk yang direkomendasikan).
        """
        try:
            logger.info(f"🔍 Mencari rekomendasi untuk '{product}'")
            product_lower = product.lower()

            def search_in_df(df):
                recs = []
                seen_products = set()  # Pelacak agar tidak ada duplikat rekomendasi
                
                if df is not None and not df.empty:
                    for _, row in df.iterrows():
                        antecedents_lower = [item.lower() for item in row['antecedents']]
                        if product_lower in antecedents_lower and row['lift'] >= min_lift:
                            
                            consequent_str = ', '.join(list(row['consequents']))
                            
                            # Cek apakah produk ini belum pernah direkomendasikan sebelumnya
                            if consequent_str not in seen_products:
                                recs.append({
                                    'recommended_product': consequent_str,
                                    'confidence': float(row['confidence']),
                                    'lift': float(row['lift']),
                                    'probability': f"{float(row['confidence'])*100:.1f}%"
                                })
                                seen_products.add(consequent_str) # Tandai sudah direkomendasikan
                                
                return recs

            # 1. Coba cari di model SKU (rekomendasi presisi)
            recommendations = search_in_df(self.sku_rules)

            # 2. Jika produk spesifik tidak ketemu, cari di model Kategori
            if not recommendations:
                logger.info(f"⚠️ '{product}' tidak ditemukan di SKU rules, fallback ke Category rules...")
                recommendations = search_in_df(self.category_rules)

            # Urutkan berdasarkan lift tertinggi
            recommendations.sort(key=lambda x: x['lift'], reverse=True)
            return recommendations

        except Exception as e:
            logger.error(f"❌ Error mendapat rekomendasi: {str(e)}")
            return []

    async def get_bundling_suggestions(
        self,
        region: str,
        top_n: int = 5
    ) -> List[Dict[str, Any]]:
        """
        Menyarankan bundle produk terbaik dari model SKU_Rules.
        """
        try:
            if self.sku_rules is None or self.sku_rules.empty:
                return []

            # Ambil rules terkuat
            df_sorted = self.sku_rules.sort_values(by=['lift', 'confidence'], ascending=[False, False]).head(top_n)
            
            bundles = []
            for _, row in df_sorted.iterrows():
                antecedent = ', '.join(list(row['antecedents']))
                consequent = ', '.join(list(row['consequents']))
                
                bundle_score = (float(row['confidence']) * 0.6) + (float(row['lift']) * 0.4)
                
                bundles.append({
                    'bundle': f"{antecedent} + {consequent}",
                    'antecedent': antecedent,
                    'consequent': consequent,
                    'confidence': float(row['confidence']),
                    'lift': float(row['lift']),
                    'bundle_score': bundle_score,
                    'recommendation': 'Bundle these products together for optimal logistics'
                })

            return bundles

        except Exception as e:
            logger.error(f"❌ Error saran bundling: {str(e)}")
            return []

    def _empty_response(self, region: str) -> Dict[str, Any]:
        return {
            'status': 'success', 'region': region, 'rules': [],
            'metrics': {'total_rules': 0, 'avg_support': 0, 'avg_confidence': 0, 'avg_lift': 0}
        }

    def get_metadata(self) -> Dict[str, Any]:
        return {
            **self.service_metadata,
            'default_min_support': self.default_min_support,
            'default_min_confidence': self.default_min_confidence,
            'models_loaded': {
                'category': self.category_rules is not None,
                'sku': self.sku_rules is not None
            }
        }

    def update_parameters(self, min_support: float = None, min_confidence: float = None):
        if min_support and 0 < min_support < 1:
            self.default_min_support = min_support
        if min_confidence and 0 < min_confidence < 1:
            self.default_min_confidence = min_confidence

    def clear_cache(self):
        # Karena kita pakai pre-trained model, reload ulang file
        self._load_models()


# Singleton instance
_apriori_service = None

def get_apriori_service() -> AprioriService:
    global _apriori_service
    if _apriori_service is None:
        _apriori_service = AprioriService()
    return _apriori_service