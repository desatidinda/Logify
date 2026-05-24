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
from services.fpgrowth_service import get_fpgrowth_service
from schemas import GeminiInsightResponse

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/insight",
    tags=["MBA Insights"]
)


@router.get(
    "",
    response_model=GeminiInsightResponse,
    summary="Get MBA Insights",
    description="Return read-only generative insights summarized from precomputed MBA CSV rules."
)
async def get_insights() -> Dict[str, Any]:
    """
    Get generative insights from read-only MBA rules + Gemini summary

    Mengintegrasikan output dari:
    - FP-Growth association rules (dari precomputed MBA CSV)
    - Market basket patterns dari model file
    - Gemini generative analysis

    Returns narrative recommendations dalam bahasa Indonesia.
    Tidak menerima input user; hanya menampilkan hasil model yang sudah ada.
    """
    try:
        logger.info("📝 Generating insights dengan FP-Growth + Gemini...")

        # Get services
        gemini_service = get_gemini_service()
        fpgrowth_service = get_fpgrowth_service()

        # Load real association rules from precomputed MBA CSV exports
        rules_result = await fpgrowth_service.mine_association_rules(
            min_support=0.02,
            min_confidence=0.3,
            use_cache=True
        )

        # Convert rules for Gemini prompt
        mba_rules = []
        if rules_result.get('status') == 'success':
            for rule in rules_result.get('rules', [])[:10]:  # Top 10 rules
                mba_rules.append({
                    'antecedent': rule['antecedent'],
                    'consequent': rule['consequent'],
                    'lift': rule['lift'],
                    'confidence': rule['confidence']
                })

        # Combine with mock demand & segmentation untuk full analysis
        analysis_data = {
            'demand_predictions': [
                {'region': 'Central', 'warehouse_location': 'Jakarta', 'category': 'Technology', 'predicted_qty': 150},
                {'region': 'East', 'warehouse_location': 'Bandung', 'category': 'Office Supplies', 'predicted_qty': 200},
                {'region': 'South', 'warehouse_location': 'Medan', 'category': 'Furniture', 'predicted_qty': 80},
                {'region': 'West', 'warehouse_location': 'Surabaya', 'category': 'Technology', 'predicted_qty': 100}
            ],
            'clusters': [
                {'region': 'Central', 'warehouse_location': 'Jakarta', 'cluster': 'High-Value'},
                {'region': 'East', 'warehouse_location': 'Bandung', 'cluster': 'High-Demand'},
                {'region': 'South', 'warehouse_location': 'Medan', 'cluster': 'Price-Sensitive'},
                {'region': 'West', 'warehouse_location': 'Surabaya', 'cluster': 'Low-Engagement'}
            ],
            'apriori_rules': mba_rules,
            'fpgrowth_metrics': rules_result.get('metrics', {})
        }

        # Generate insights dengan Gemini
        result = await gemini_service.generate_insights(analysis_data)

        logger.info("✅ Insights generated successfully")

        return GeminiInsightResponse(
            executive_summary=result['executive_summary'],
            distribution_recommendations=result['distribution_recommendations'],
            urgent_alerts=result['urgent_alerts']
        )

    except (ValueError, TypeError, KeyError, RuntimeError, AttributeError) as e:
        logger.error("❌ Error generating insights: %s", e)
        raise HTTPException(
            status_code=500,
            detail=f"Error generating insights: {str(e)}"
        ) from e


@router.post(
    "/regenerate",
    summary="Refresh MBA Insights",
    description="Reload the precomputed MBA CSV rules and regenerate the summarized insight payload."
)
async def regenerate_insights() -> Dict[str, Any]:
    """
    Force regenerate insights by reloading precomputed MBA CSV data (bypass cache)

    Berguna untuk:
    - Reload MBA rules terbaru dari CSV export
    - Update insights with the latest stored market basket analysis
    - Refresh recommendations
    """
    try:
        logger.info("🔄 Regenerating insights dengan FP-Growth (bypass cache)...")

        # Get services
        gemini_service = get_gemini_service()
        fpgrowth_service = get_fpgrowth_service()

        # Clear cache and reload CSV-backed MBA rules
        fpgrowth_service.clear_cache()

        # Load rules without cache
        rules_result = await fpgrowth_service.mine_association_rules(
            min_support=0.02,
            min_confidence=0.3,
            use_cache=False
        )

        # Convert rules for Gemini prompt
        mba_rules = []
        if rules_result.get('status') == 'success':
            for rule in rules_result.get('rules', [])[:10]:
                mba_rules.append({
                    'antecedent': rule['antecedent'],
                    'consequent': rule['consequent'],
                    'lift': rule['lift'],
                    'confidence': rule['confidence']
                })

        # Combine with demand & segmentation
        analysis_data = {
            'demand_predictions': [
                {'region': 'Central', 'warehouse_location': 'Jakarta', 'category': 'Technology', 'predicted_qty': 150},
                {'region': 'East', 'warehouse_location': 'Bandung', 'category': 'Office Supplies', 'predicted_qty': 200}
            ],
            'clusters': [
                {'region': 'Central', 'warehouse_location': 'Jakarta', 'cluster': 'High-Value'},
                {'region': 'East', 'warehouse_location': 'Bandung', 'cluster': 'High-Demand'}
            ],
            'apriori_rules': mba_rules,
            'fpgrowth_metrics': rules_result.get('metrics', {})
        }

        # Generate insights
        result = await gemini_service.generate_insights(analysis_data, use_cache=False)

        logger.info("✅ Insights regenerated dengan FP-Growth")

        return {
            'status': 'success',
            'message': 'Insights regenerated from precomputed MBA CSV rules',
            'executive_summary': result['executive_summary'],
            'distribution_recommendations': result['distribution_recommendations'],
            'urgent_alerts': result['urgent_alerts'],
            'fpgrowth_rules_mined': len(mba_rules),
            'timestamp': datetime.now().isoformat()
        }

    except (ValueError, TypeError, KeyError, RuntimeError, AttributeError) as e:
        logger.error("❌ Error regenerating insights: %s", e)
        raise HTTPException(
            status_code=500,
            detail=f"Error regenerating insights: {str(e)}"
        ) from e


@router.get(
    "/market-basket",
    summary="Get Market Basket Rules",
    description="Return the stored MBA association rules from the CSV model exports without taking user input."
)
async def get_market_basket_rules() -> Dict[str, Any]:
    """
    Get raw FP-Growth market basket analysis results (read-only)
    
    Displays association rules loaded from the MBA CSV exports.
    No user input needed; this is read-only output.
    
    No parameters needed - data is read directly from the model CSV files.
    """
    try:
        logger.info("📊 Retrieving FP-Growth market basket analysis...")
        
        fpgrowth_service = get_fpgrowth_service()
        
        # Mine association rules
        rules_result = await fpgrowth_service.mine_association_rules(
            min_support=0.02,
            min_confidence=0.3,
            use_cache=True
        )
        
        if rules_result.get('status') != 'success':
            raise HTTPException(status_code=500, detail="Failed to mine rules")
        
        logger.info("✅ Retrieved %s market basket rules", rules_result.get('n_rules', 0))
        
        return {
            'status': 'success',
            'data_source': 'mba_category_rules.csv + mba_sku_rules.csv',
            'total_rules': rules_result.get('n_rules', 0),
            'rules': rules_result.get('rules', []),
            'metrics': rules_result.get('metrics', {}),
            'timestamp': datetime.now().isoformat()
        }
    
    except (ValueError, TypeError, KeyError, RuntimeError, AttributeError) as e:
        logger.error("❌ Error retrieving market basket: %s", e)
        raise HTTPException(
            status_code=500,
            detail=f"Error retrieving market basket: {str(e)}"
        ) from e


@router.get(
    "/status",
    summary="Get MBA Status",
    description="Return service metadata for the MBA and Gemini integration."
)
async def get_insight_status() -> Dict[str, Any]:
    """Get Gemini & MBA service status & metadata"""
    try:
        gemini_service = get_gemini_service()
        fpgrowth_service = get_fpgrowth_service()

        return {
            'status': 'success',
            'services': {
                'gemini': gemini_service.get_metadata(),
                'fpgrowth': fpgrowth_service.get_metadata()
            },
            'timestamp': datetime.now().isoformat()
        }

    except (ValueError, TypeError, KeyError, RuntimeError, AttributeError) as e:
        logger.error("❌ Error getting status: %s", e)
        raise HTTPException(
            status_code=500,
            detail=f"Error getting status: {str(e)}"
        ) from e


@router.post(
    "/cache/clear",
    summary="Clear MBA Cache",
    description="Clear the cached insight payload and force the next request to reload the CSV-backed MBA data."
)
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

    except (ValueError, TypeError, KeyError, RuntimeError, AttributeError) as e:
        logger.error("❌ Error clearing cache: %s", e)
        raise HTTPException(
            status_code=500,
            detail=f"Error clearing cache: {str(e)}"
        ) from e
