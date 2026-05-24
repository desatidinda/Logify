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
    prefix="/insight",
    tags=["Generative Insights"]
)


@router.get("", response_model=GeminiInsightResponse)
async def get_insights() -> Dict[str, Any]:
    """
    Get generative insights dari Google Gemini API + FP-Growth Market Basket Analysis

    Mengintegrasikan output dari:
    - FP-Growth association rules (dari synthetic_transactions.csv)
    - Market basket patterns
    - Gemini generative analysis

    Returns narrative recommendations dalam bahasa Indonesia
    """
    try:
        logger.info("📝 Generating insights dengan FP-Growth + Gemini...")

        # Get services
        gemini_service = get_gemini_service()
        fpgrowth_service = get_fpgrowth_service()

        # Mine real association rules dari CSV
        rules_result = await fpgrowth_service.mine_association_rules(
            min_support=0.02,
            min_confidence=0.3,
            use_cache=True
        )

        # Convert rules untuk Gemini
        apriori_rules = []
        if rules_result.get('status') == 'success':
            for rule in rules_result.get('rules', [])[:10]:  # Top 10 rules
                apriori_rules.append({
                    'antecedent': rule['antecedent'],
                    'consequent': rule['consequent'],
                    'lift': rule['lift'],
                    'confidence': rule['confidence']
                })

        # Combine with mock demand & segmentation untuk full analysis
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
            'apriori_rules': apriori_rules,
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

    except Exception as e:
        logger.error(f"❌ Error generating insights: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Error generating insights: {str(e)}"
        )


@router.post("/regenerate")
async def regenerate_insights() -> Dict[str, Any]:
    """
    Force regenerate insights dengan fresh FP-Growth mining (bypass cache)

    Berguna untuk:
    - Mine FP-Growth rules terbaru dari CSV
    - Update insights dengan market basket analysis terkini
    - Refresh recommendations
    """
    try:
        logger.info("🔄 Regenerating insights dengan FP-Growth (bypass cache)...")

        # Get services
        gemini_service = get_gemini_service()
        fpgrowth_service = get_fpgrowth_service()

        # Clear FP-Growth cache untuk fresh mining
        fpgrowth_service.clear_cache()

        # Mine rules tanpa cache
        rules_result = await fpgrowth_service.mine_association_rules(
            min_support=0.02,
            min_confidence=0.3,
            use_cache=False
        )

        # Convert rules untuk Gemini
        apriori_rules = []
        if rules_result.get('status') == 'success':
            for rule in rules_result.get('rules', [])[:10]:
                apriori_rules.append({
                    'antecedent': rule['antecedent'],
                    'consequent': rule['consequent'],
                    'lift': rule['lift'],
                    'confidence': rule['confidence']
                })

        # Combine with demand & segmentation
        analysis_data = {
            'demand_predictions': [
                {'region': 'Central', 'category': 'Technology', 'predicted_qty': 150},
                {'region': 'East', 'category': 'Office Supplies', 'predicted_qty': 200}
            ],
            'clusters': [
                {'region': 'Central', 'cluster': 'High-Value'},
                {'region': 'East', 'cluster': 'High-Demand'}
            ],
            'apriori_rules': apriori_rules,
            'fpgrowth_metrics': rules_result.get('metrics', {})
        }

        # Generate insights
        result = await gemini_service.generate_insights(analysis_data, use_cache=False)

        logger.info("✅ Insights regenerated dengan FP-Growth")

        return {
            'status': 'success',
            'message': 'Insights regenerated dengan FP-Growth mining',
            'executive_summary': result['executive_summary'],
            'distribution_recommendations': result['distribution_recommendations'],
            'urgent_alerts': result['urgent_alerts'],
            'fpgrowth_rules_mined': len(apriori_rules),
            'timestamp': datetime.now().isoformat()
        }

    except Exception as e:
        logger.error(f"❌ Error: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Error regenerating insights: {str(e)}"
        )


@router.get("/market-basket")
async def get_market_basket_rules() -> Dict[str, Any]:
    """
    Get raw FP-Growth market basket analysis results (read-only)
    
    Displays association rules mined dari synthetic_transactions.csv
    tanpa Gemini processing - hanya untuk viewing patterns
    
    No parameters needed - data dibaca langsung dari CSV file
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
        
        logger.info(f"✅ Retrieved {rules_result.get('n_rules', 0)} market basket rules")
        
        return {
            'status': 'success',
            'data_source': 'synthetic_transactions.csv',
            'total_rules': rules_result.get('n_rules', 0),
            'rules': rules_result.get('rules', []),
            'metrics': rules_result.get('metrics', {}),
            'timestamp': datetime.now().isoformat()
        }
    
    except Exception as e:
        logger.error(f"❌ Error retrieving market basket: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Error retrieving market basket: {str(e)}"
        )


@router.get("/status")
async def get_insight_status() -> Dict[str, Any]:
    """Get Gemini & FP-Growth service status & metadata"""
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
