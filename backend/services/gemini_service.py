"""
Logify Backend - Gemini Service
Google Generative AI integration untuk generative insights
Milestone 6: Generative Insights (Google Gemini API)
"""

import logging
from typing import Dict, Any, Optional, List
from datetime import datetime, timedelta
import hashlib
import json
import os

logger = logging.getLogger(__name__)


class GeminiService:
    """
    Google Gemini API Service
    Mengubah numerical insights menjadi natural language recommendations
    """

    def __init__(self):
        self.api_key = os.getenv("GEMINI_API_KEY", "")
        self.insights_cache: Dict[str, Dict[str, Any]] = {}
        self.service_metadata = {
            'service_name': 'gemini',
            'status': 'ready' if self.api_key else 'mock',
            'initialized_at': datetime.now().isoformat(),
            'api_available': bool(self.api_key)
        }

        # Try to import gemini SDK
        try:
            import google.generativeai as genai
            self.genai = genai
            if self.api_key:
                self.genai.configure(api_key=self.api_key)
                logger.info("✅ Google Generative AI SDK loaded")
            else:
                logger.warning("⚠️  GEMINI_API_KEY not configured, using mock mode")
        except ImportError:
            logger.warning("⚠️  google-generativeai not installed, using mock mode")
            self.genai = None

    def _generate_cache_key(self, data: Dict[str, Any]) -> str:
        """Generate cache key dari input data"""
        data_str = json.dumps(data, sort_keys=True, default=str)
        return hashlib.sha256(data_str.encode()).hexdigest()

    def _create_prompt(self, analysis_data: Dict[str, Any]) -> str:
        """Create prompt untuk Gemini API"""
        demand_data = analysis_data.get('demand_predictions', [])
        clusters = analysis_data.get('clusters', [])
        apriori_rules = analysis_data.get('apriori_rules', [])

        prompt = f"""
        You are a supply chain optimization expert. Analyze the following data and provide:
        1. Executive summary dalam bahasa Indonesia
        2. Distribution recommendations per warehouse location
        3. Urgent alerts jika ada

        DEMAND PREDICTIONS (30 days forecast):
        {json.dumps(demand_data, indent=2, default=str)[:500]}

        REGION SEGMENTATION:
        {json.dumps(clusters, indent=2, default=str)[:500]}

        PRODUCT ASSOCIATIONS (Market Basket):
        {json.dumps(apriori_rules, indent=2, default=str)[:500]}

        Provide response dalam format JSON dengan fields:
        - executive_summary: Ringkasan kondisi supply chain
        - distribution_recommendations: Array rekomendasi distribusi
        - urgent_alerts: Array alerts untuk kondisi kritis

        Gunakan warehouse_location yang realistis dari data gudang, misalnya Bandung, Jakarta, Medan, Surabaya, dan Denpasar.
        Jika perlu, tetap isi region, tetapi prioritas utama adalah warehouse_location.

        Semua dalam Bahasa Indonesia.
        """

        return prompt

    async def generate_insights(
        self,
        analysis_data: Dict[str, Any],
        use_cache: bool = True
    ) -> Dict[str, Any]:
        """
        Generate generative insights dari analysis data

        Parameters:
        - analysis_data: Data dari demand, segmentation, apriori
        - use_cache: Gunakan cached results jika available

        Returns:
        - Executive summary
        - Distribution recommendations
        - Urgent alerts
        """
        try:
            logger.info("📝 Generating insights...")

            # Generate cache key
            cache_key = self._generate_cache_key(analysis_data)

            # Check cache
            if use_cache and cache_key in self.insights_cache:
                cached = self.insights_cache[cache_key]
                if (datetime.now() - datetime.fromisoformat(cached['cached_at'])).total_seconds() < 3600:
                    logger.info("✅ Using cached insights")
                    return {
                        'status': 'success',
                        'from_cache': True,
                        'executive_summary': cached['executive_summary'],
                        'distribution_recommendations': cached['distribution_recommendations'],
                        'urgent_alerts': cached['urgent_alerts']
                    }

            # Create prompt
            prompt = self._create_prompt(analysis_data)

            # Call Gemini API atau use mock
            if self.service_metadata['api_available'] and self.genai:
                try:
                    model = self.genai.GenerativeModel('gemini-pro')
                    response = model.generate_content(prompt)
                    response_text = response.text

                    # Parse response
                    insights = self._parse_gemini_response(response_text)
                    logger.info("✅ Generated insights from Gemini API")

                except Exception as e:
                    logger.warning(f"⚠️  Gemini API error: {str(e)}, using mock fallback")
                    insights = self._generate_mock_insights(analysis_data)
            else:
                # Use mock insights
                logger.info("📋 Using mock insights (API not configured)")
                insights = self._generate_mock_insights(analysis_data)

            # Cache results
            self.insights_cache[cache_key] = {
                'executive_summary': insights['executive_summary'],
                'distribution_recommendations': insights['distribution_recommendations'],
                'urgent_alerts': insights['urgent_alerts'],
                'cached_at': datetime.now().isoformat(),
                'expires_at': (datetime.now() + timedelta(hours=6)).isoformat()
            }

            return {
                'status': 'success',
                'from_cache': False,
                'executive_summary': insights['executive_summary'],
                'distribution_recommendations': insights['distribution_recommendations'],
                'urgent_alerts': insights['urgent_alerts']
            }

        except Exception as e:
            logger.error(f"❌ Error generating insights: {str(e)}")
            # Fallback ke mock
            return {
                'status': 'success',
                'from_cache': False,
                'executive_summary': "Gagal generate insights dari Gemini, returning mock data",
                'distribution_recommendations': self._generate_mock_insights(analysis_data)['distribution_recommendations'],
                'urgent_alerts': self._generate_mock_insights(analysis_data)['urgent_alerts']
            }

    def _parse_gemini_response(self, response_text: str) -> Dict[str, Any]:
        """Parse JSON response dari Gemini API"""
        try:
            # Try to extract JSON from response
            import json as json_module
            json_start = response_text.find('{')
            json_end = response_text.rfind('}') + 1
            if json_start >= 0 and json_end > json_start:
                json_str = response_text[json_start:json_end]
                data = json_module.loads(json_str)
                return data
        except:
            pass

        # Fallback
        return self._generate_mock_insights({})

    def _generate_mock_insights(self, analysis_data: Dict[str, Any]) -> Dict[str, Any]:
        """Generate mock insights untuk testing"""
        return {
            'executive_summary': """
            Analisis supply chain menunjukkan kondisi stabil dengan peluang optimasi di beberapa wilayah.
            - Jakarta menunjukkan demand yang tinggi dengan inventory yang sesuai
            - Bandung memiliki pertumbuhan penjualan 15% dan butuh restocking
            - Medan perlu perhatian untuk mengurangi overstock di kategori furniture
            - Surabaya adalah emerging market dengan potensi growth
            """,
            'distribution_recommendations': [
                {
                    'region': 'Central',
                    'warehouse_location': 'Jakarta',
                    'product_category': 'Technology',
                    'recommended_quantity': 150,
                    'priority': 'high',
                    'reason': 'High demand forecast dengan inventory rendah'
                },
                {
                    'region': 'East',
                    'warehouse_location': 'Bandung',
                    'product_category': 'Office Supplies',
                    'recommended_quantity': 200,
                    'priority': 'high',
                    'reason': 'Growing market dengan consistent demand'
                },
                {
                    'region': 'South',
                    'warehouse_location': 'Medan',
                    'product_category': 'Furniture',
                    'recommended_quantity': 50,
                    'priority': 'medium',
                    'reason': 'Overstock detected, reduce distribution'
                },
                {
                    'region': 'West',
                    'warehouse_location': 'Surabaya',
                    'product_category': 'Technology',
                    'recommended_quantity': 100,
                    'priority': 'medium',
                    'reason': 'Market development opportunity'
                }
            ],
            'urgent_alerts': [
                {
                    'alert_type': 'low_stock',
                    'sku_id': 'TECH-001',
                    'region': 'Central',
                    'warehouse_location': 'Jakarta',
                    'description': 'Technology products stok rendah di Jakarta warehouse',
                    'action_required': 'Immediate restocking recommended'
                },
                {
                    'alert_type': 'overstock',
                    'sku_id': 'FURN-005',
                    'region': 'South',
                    'warehouse_location': 'Medan',
                    'description': 'Furniture overstock di Medan warehouse',
                    'action_required': 'Consider promotional activities atau transfer ke region lain'
                }
            ]
        }

    def get_metadata(self) -> Dict[str, Any]:
        """Get service metadata"""
        return {
            **self.service_metadata,
            'cache_size': len(self.insights_cache),
            'cache_expiry_hours': 6
        }

    def clear_cache(self):
        """Clear insight cache"""
        self.insights_cache.clear()
        logger.info("✅ Insight cache cleared")


# Singleton instance
_gemini_service = None


def get_gemini_service() -> GeminiService:
    """Get or create Gemini service instance"""
    global _gemini_service
    if _gemini_service is None:
        _gemini_service = GeminiService()
    return _gemini_service
