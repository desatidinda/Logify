"""
Logify Backend - Apriori Router
Market basket analysis endpoints
Milestone 5: Market Basket Analysis
"""

from fastapi import APIRouter, HTTPException, Query
from typing import Dict, Any, List, Optional
from datetime import datetime
import logging

from backend.services.mba_service import get_apriori_service
from schemas import AprioriRule, AprioriResponse

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/apriori",
    tags=["Market Basket Analysis"]
)


@router.get("", response_model=AprioriResponse)
async def get_association_rules(
    region: str = Query("Central", description="Region (Central/East/South/West)"),
    min_support: float = Query(0.05, ge=0.01, le=0.5, description="Minimum support (0.01-0.5)"),
    min_confidence: float = Query(0.3, ge=0.1, le=0.9, description="Minimum confidence (0.1-0.9)")
) -> Dict[str, Any]:
    """
    Get association rules untuk market basket analysis per wilayah

    Query Parameters:
    - region: Wilayah (Central/East/South/West)
    - min_support: Minimum support threshold
    - min_confidence: Minimum confidence threshold

    Returns:
    - List association rules dengan support, confidence, lift
    - Quality metrics
    """
    try:
        logger.info(f"📊 Getting association rules for {region}")

        apriori_service = get_apriori_service()

        # Mine rules
        result = await apriori_service.mine_association_rules(
            region=region,
            min_support=min_support,
            min_confidence=min_confidence
        )

        if result['status'] != 'success':
            raise HTTPException(status_code=500, detail="Failed to mine rules")

        # Convert to response model
        rules_list = []
        for rule in result['rules']:
            apriori_rule = AprioriRule(
                antecedent=rule['antecedent'],
                consequent=rule['consequent'],
                support=rule['support'],
                confidence=rule['confidence'],
                lift=rule['lift'],
                region=region
            )
            rules_list.append(apriori_rule)

        logger.info(f"✅ Retrieved {len(rules_list)} association rules")

        return AprioriResponse(
            total_rules=len(rules_list),
            rules=rules_list,
            parameters={
                "min_support": min_support,
                "min_confidence": min_confidence,
                "region": region
            }
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"❌ Error getting rules: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Error getting rules: {str(e)}"
        )


@router.get("/recommendations")
async def get_product_recommendations(
    product: str = Query(..., description="Product name"),
    region: str = Query("Central", description="Region"),
    min_lift: float = Query(1.0, ge=0.5, le=5.0, description="Minimum lift")
) -> Dict[str, Any]:
    """
    Get product recommendations yang sering dibeli bersama dengan product tertentu

    Query Parameters:
    - product: Produk referensi
    - region: Wilayah
    - min_lift: Minimum lift threshold (hanya strong associations)

    Returns:
    - List produk yang recommended
    - Confidence & lift metrics
    """
    try:
        logger.info(f"🎯 Getting recommendations for {product} in {region}")

        apriori_service = get_apriori_service()

        recommendations = await apriori_service.get_product_recommendations(
            product=product,
            region=region,
            min_lift=min_lift
        )

        logger.info(f"✅ Generated {len(recommendations)} recommendations")

        return {
            "status": "success",
            "product": product,
            "region": region,
            "recommendations": recommendations,
            "timestamp": datetime.now().isoformat()
        }

    except Exception as e:
        logger.error(f"❌ Error: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Error getting recommendations: {str(e)}"
        )


@router.get("/bundles")
async def get_bundling_suggestions(
    region: str = Query("Central", description="Region"),
    top_n: int = Query(5, ge=1, le=20, description="Number of bundles")
) -> Dict[str, Any]:
    """
    Get top N product bundles untuk logistik optimization

    Query Parameters:
    - region: Wilayah
    - top_n: Jumlah bundles (1-20)

    Returns:
    - Top product bundles berdasarkan lift & confidence
    - Bundle scores untuk ranking
    """
    try:
        logger.info(f"📦 Getting bundling suggestions for {region}")

        apriori_service = get_apriori_service()

        bundles = await apriori_service.get_bundling_suggestions(
            region=region,
            top_n=top_n
        )

        logger.info(f"✅ Generated {len(bundles)} bundling suggestions")

        return {
            "status": "success",
            "region": region,
            "total_bundles": len(bundles),
            "bundles": bundles,
            "timestamp": datetime.now().isoformat()
        }

    except Exception as e:
        logger.error(f"❌ Error: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Error getting bundles: {str(e)}"
        )


@router.post("/config")
async def update_apriori_config(
    min_support: Optional[float] = Query(None, ge=0.01, le=0.5),
    min_confidence: Optional[float] = Query(None, ge=0.1, le=0.9)
) -> Dict[str, Any]:
    """
    Update default Apriori parameters

    Query Parameters:
    - min_support: New minimum support (0.01-0.5)
    - min_confidence: New minimum confidence (0.1-0.9)

    Returns:
    - Updated configuration
    """
    try:
        logger.info("⚙️  Updating Apriori configuration")

        apriori_service = get_apriori_service()
        apriori_service.update_parameters(
            min_support=min_support,
            min_confidence=min_confidence
        )

        logger.info("✅ Configuration updated")

        return {
            "status": "success",
            "message": "Configuration updated successfully",
            "config": {
                "min_support": apriori_service.default_min_support,
                "min_confidence": apriori_service.default_min_confidence
            },
            "timestamp": datetime.now().isoformat()
        }

    except Exception as e:
        logger.error(f"❌ Error: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Error updating config: {str(e)}"
        )


@router.get("/status")
async def get_apriori_status() -> Dict[str, Any]:
    """Get Apriori service status & metadata"""
    try:
        apriori_service = get_apriori_service()

        return {
            "status": "success",
            "service": apriori_service.get_metadata(),
            "timestamp": datetime.now().isoformat()
        }

    except Exception as e:
        logger.error(f"❌ Error: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Error getting status: {str(e)}"
        )


@router.post("/cache/clear")
async def clear_cache() -> Dict[str, Any]:
    """Clear cached association rules"""
    try:
        logger.info("🧹 Clearing Apriori cache")

        apriori_service = get_apriori_service()
        apriori_service.clear_cache()

        logger.info("✅ Cache cleared")

        return {
            "status": "success",
            "message": "Cache cleared successfully",
            "timestamp": datetime.now().isoformat()
        }

    except Exception as e:
        logger.error(f"❌ Error: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Error clearing cache: {str(e)}"
        )
