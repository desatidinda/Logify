"""
Logify Backend - Insight Router
Generative insights endpoints
Milestone 6: Generative Insights (Google Gemini API)
"""

from fastapi import APIRouter, HTTPException
from typing import Dict, Any
from datetime import datetime
import logging

from services.gemini_service import get_gemini_service
from schemas import GeminiInsightResponse

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/insight",
    tags=["Generative Insights"]
)


@router.get("", response_model=GeminiInsightResponse)
async def get_insights() -> Dict[str, Any]:
    """
    Get generative insights dari Google Gemini API

    Menggabungkan output dari:
    - Demand predictions
    - Region segmentation
    - Apriori association rules

    Returns narrative recommendations dalam bahasa Indonesia
    """
    try:
        logger.info("📝 Generating insights...")

        gemini_service = get_gemini_service()

        # Mock analysis data (dalam production, ambil dari database)
        analysis_data = {
            'demand_predictions': [
                {'region': 'Central', 'category': 'Technology', 'predicted_qty': 150},
                {'region': 'East', 'category': 'Office Supplies', 'predicted_qty': 200},
                {'region': 'South', 'category': 'Furniture', 'predicted_qty': 80},
                {'region': 'West', 'category': 'Technology', 'predicted_qty': 100}
            ],
            'clusters': [
                {'region': 'Central', 'cluster': 'High-Value'},
                {'region': 'East', 'cluster': 'High-Demand'},
                {'region': 'South', 'cluster': 'Price-Sensitive'},
                {'region': 'West', 'cluster': 'Low-Engagement'}
            ],
            'apriori_rules': [
                {'antecedent': 'Technology', 'consequent': 'Office Supplies', 'lift': 2.3},
                {'antecedent': 'Furniture', 'consequent': 'Accessories', 'lift': 1.8}
            ]
        }

        # Generate insights
        result = await gemini_service.generate_insights(analysis_data)

        logger.info("✅ Insights generated successfully")

        return GeminiInsightResponse(
            executive_summary=result['executive_summary'],
            distribution_recommendations=result['distribution_recommendations'],
            urgent_alerts=result['urgent_alerts']
        )

    except Exception as e:
        logger.error(f"❌ Error generating insights: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Error generating insights: {str(e)}"
        )


@router.post("/regenerate")
async def regenerate_insights() -> Dict[str, Any]:
    """
    Force regenerate insights (bypass cache)

    Berguna untuk:
    - Test dengan data baru
    - Update insights setelah data change
    - Refresh recommendations
    """
    try:
        logger.info("🔄 Regenerating insights (bypass cache)...")

        gemini_service = get_gemini_service()

        # Mock analysis data
        analysis_data = {
            'demand_predictions': [
                {'region': 'Central', 'category': 'Technology', 'predicted_qty': 150},
                {'region': 'East', 'category': 'Office Supplies', 'predicted_qty': 200}
            ],
            'clusters': [
                {'region': 'Central', 'cluster': 'High-Value'},
                {'region': 'East', 'cluster': 'High-Demand'}
            ],
            'apriori_rules': []
        }

        # Generate without cache
        result = await gemini_service.generate_insights(analysis_data, use_cache=False)

        logger.info("✅ Insights regenerated")

        return {
            'status': 'success',
            'message': 'Insights regenerated successfully',
            'executive_summary': result['executive_summary'],
            'distribution_recommendations': result['distribution_recommendations'],
            'urgent_alerts': result['urgent_alerts'],
            'timestamp': datetime.now().isoformat()
        }

    except Exception as e:
        logger.error(f"❌ Error: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Error regenerating insights: {str(e)}"
        )


@router.get("/status")
async def get_insight_status() -> Dict[str, Any]:
    """Get Gemini service status & metadata"""
    try:
        gemini_service = get_gemini_service()

        return {
            'status': 'success',
            'service': gemini_service.get_metadata(),
            'timestamp': datetime.now().isoformat()
        }

    except Exception as e:
        logger.error(f"❌ Error: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Error getting status: {str(e)}"
        )


@router.post("/cache/clear")
async def clear_insight_cache() -> Dict[str, Any]:
    """Clear cached insights"""
    try:
        logger.info("🧹 Clearing insight cache...")

        gemini_service = get_gemini_service()
        gemini_service.clear_cache()

        logger.info("✅ Cache cleared")

        return {
            'status': 'success',
            'message': 'Insight cache cleared successfully',
            'timestamp': datetime.now().isoformat()
        }

    except Exception as e:
        logger.error(f"❌ Error: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Error clearing cache: {str(e)}"
        )
