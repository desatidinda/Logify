"""
Logify Backend - Action Router
Approval workflow & decision management endpoints
Milestone 7: Approval Workflow & Action Management
"""

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel
from typing import Dict, Any, List, Optional, Literal
from datetime import datetime
import logging
import uuid

from schemas import ActionApprovalRequest, ActionApprovalResponse, ActionDecision

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/action",
    tags=["Action Management"]
)

# In-memory store untuk action log (dalam production, simpan ke database)
_action_logs: List[Dict[str, Any]] = []


@router.get("/recommendations")
async def get_pending_recommendations(
    status: str = Query("pending", description="Filter by status: pending/approved/rejected")
) -> Dict[str, Any]:
    """
    Get pending recommendations untuk approval

    Returns:
    - List recommendations dengan gemini insights
    - Status & metadata
    """
    try:
        logger.info("📋 Fetching pending recommendations...")

        # Mock recommendations
        recommendations = [
            {
                'id': 'REC-001',
                'created_at': datetime.now().isoformat(),
                'executive_summary': """
                Demand forecast untuk 30 hari menunjukkan peningkatan kebutuhan Technology products
                di Central region sebesar 20% dengan inventory yang adequate untuk supply.
                Rekomendasi: Increase distribution to Central untuk capitalize opportunity.
                """,
                'recommendations': [
                    {
                        'region': 'Central',
                        'product_category': 'Technology',
                        'recommended_quantity': 150,
                        'priority': 'high'
                    }
                ],
                'urgent_alerts': [
                    {
                        'alert_type': 'low_stock',
                        'sku_id': 'TECH-001',
                        'region': 'Central',
                        'description': 'Low stock warning'
                    }
                ],
                'status': 'pending'
            },
            {
                'id': 'REC-002',
                'created_at': datetime.now().isoformat(),
                'executive_summary': 'South region showing price sensitivity...',
                'recommendations': [],
                'urgent_alerts': [],
                'status': 'pending'
            }
        ]

        # Filter by status
        filtered = [r for r in recommendations if r['status'] == status]

        logger.info(f"✅ Retrieved {len(filtered)} {status} recommendations")

        return {
            'status': 'success',
            'total': len(filtered),
            'recommendations': filtered,
            'timestamp': datetime.now().isoformat()
        }

    except Exception as e:
        logger.error(f"❌ Error: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Error fetching recommendations: {str(e)}"
        )


@router.post("/approve")
async def approve_recommendation(
    recommendation_id: str = Query(..., description="Recommendation ID"),
    user_note: Optional[str] = Query(None, description="Optional user note")
) -> Dict[str, Any]:
    """
    Approve recommendation & generate distribution instructions

    Returns:
    - Approval confirmation
    - Generated distribution instructions
    - Document URL
    """
    try:
        logger.info(f"✅ Approving recommendation {recommendation_id}")

        # Create action log entry
        action_log = {
            'id': str(uuid.uuid4()),
            'recommendation_id': recommendation_id,
            'decision': 'approve',
            'user_id': 'user-001',
            'user_note': user_note,
            'created_at': datetime.now().isoformat()
        }

        _action_logs.append(action_log)

        # Generate distribution instructions
        instruction = {
            'instruction_number': f'INSTR-{datetime.now().strftime("%Y%m%d%H%M%S")}',
            'origin_warehouse': 'Jakarta Central',
            'destination_region': 'Central',
            'items': [
                {
                    'sku_id': 'TECH-001',
                    'description': 'Desktop Computer',
                    'quantity': 150,
                    'unit': 'units'
                }
            ],
            'total_units': 150,
            'estimated_departure_date': '2026-05-27',
            'estimated_arrival_date': '2026-05-30',
            'status': 'pending_shipment'
        }

        logger.info(f"✅ Distribution instructions generated: {instruction['instruction_number']}")

        return {
            'status': 'success',
            'decision': 'approve',
            'message': 'Recommendation approved successfully',
            'action_log_id': action_log['id'],
            'instruction_document': instruction,
            'document_url': f'/api/v1/action/instructions/{instruction["instruction_number"]}',
            'timestamp': datetime.now().isoformat()
        }

    except Exception as e:
        logger.error(f"❌ Error: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Error approving recommendation: {str(e)}"
        )


@router.post("/revise")
async def revise_recommendation(
    recommendation_id: str = Query(..., description="Recommendation ID"),
    adjustments: Optional[str] = Query(None, description="JSON adjustments")
) -> Dict[str, Any]:
    """
    Submit revision untuk recommendation

    Parameters:
    - recommendation_id: ID recommendation
    - adjustments: JSON dengan adjustment details

    Returns:
    - Revision confirmation
    """
    try:
        logger.info(f"✏️  Revising recommendation {recommendation_id}")

        # Create action log entry
        action_log = {
            'id': str(uuid.uuid4()),
            'recommendation_id': recommendation_id,
            'decision': 'revise',
            'user_id': 'user-001',
            'adjustments': adjustments,
            'created_at': datetime.now().isoformat()
        }

        _action_logs.append(action_log)

        logger.info(f"✅ Revision submitted for {recommendation_id}")

        return {
            'status': 'success',
            'decision': 'revise',
            'message': 'Revision submitted successfully',
            'action_log_id': action_log['id'],
            'timestamp': datetime.now().isoformat()
        }

    except Exception as e:
        logger.error(f"❌ Error: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Error revising recommendation: {str(e)}"
        )


@router.post("/reject")
async def reject_recommendation(
    recommendation_id: str = Query(..., description="Recommendation ID"),
    reason: Optional[str] = Query(None, description="Rejection reason")
) -> Dict[str, Any]:
    """
    Reject recommendation

    Parameters:
    - recommendation_id: ID recommendation
    - reason: Rejection reason

    Returns:
    - Rejection confirmation
    """
    try:
        logger.info(f"❌ Rejecting recommendation {recommendation_id}")

        # Create action log entry
        action_log = {
            'id': str(uuid.uuid4()),
            'recommendation_id': recommendation_id,
            'decision': 'reject',
            'user_id': 'user-001',
            'user_note': reason,
            'created_at': datetime.now().isoformat()
        }

        _action_logs.append(action_log)

        logger.info(f"✅ Rejection recorded for {recommendation_id}")

        return {
            'status': 'success',
            'decision': 'reject',
            'message': 'Recommendation rejected successfully',
            'action_log_id': action_log['id'],
            'reason': reason,
            'timestamp': datetime.now().isoformat()
        }

    except Exception as e:
        logger.error(f"❌ Error: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Error rejecting recommendation: {str(e)}"
        )


@router.get("/history")
async def get_action_history(
    recommendation_id: Optional[str] = Query(None, description="Filter by recommendation ID")
) -> Dict[str, Any]:
    """
    Get approval history (audit trail)

    Returns:
    - List semua actions yang pernah dilakukan
    - Decision history per recommendation
    """
    try:
        logger.info("📊 Fetching action history...")

        # Filter history
        history = _action_logs
        if recommendation_id:
            history = [a for a in history if a['recommendation_id'] == recommendation_id]

        logger.info(f"✅ Retrieved {len(history)} action logs")

        return {
            'status': 'success',
            'total_actions': len(history),
            'actions': history,
            'timestamp': datetime.now().isoformat()
        }

    except Exception as e:
        logger.error(f"❌ Error: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Error fetching history: {str(e)}"
        )


@router.get("/instructions/{instruction_number}")
async def get_distribution_instruction(
    instruction_number: str = "INSTR-20260527120000"
) -> Dict[str, Any]:
    """
    Get distribution instruction document

    Returns:
    - Complete instruction details
    - Packing list
    - Shipping information
    """
    try:
        logger.info(f"📦 Fetching instruction {instruction_number}")

        instruction = {
            'instruction_number': instruction_number,
            'status': 'success',
            'created_at': datetime.now().isoformat(),
            'origin_warehouse': 'Jakarta Central',
            'destination_region': 'Central',
            'destination_address': 'Toko Retail Central, Jalan Sudirman, Jakarta',
            'items': [
                {
                    'sku_id': 'TECH-001',
                    'description': 'Desktop Computer Pro 15"',
                    'quantity': 150,
                    'unit': 'units',
                    'unit_weight': 2.5,
                    'total_weight': 375.0
                },
                {
                    'sku_id': 'TECH-002',
                    'description': 'Wireless Mouse',
                    'quantity': 300,
                    'unit': 'units',
                    'unit_weight': 0.1,
                    'total_weight': 30.0
                }
            ],
            'summary': {
                'total_units': 450,
                'total_weight_kg': 405.0,
                'estimated_volume_m3': 0.5
            },
            'shipping': {
                'estimated_departure_date': '2026-05-27',
                'estimated_arrival_date': '2026-05-30',
                'transport_mode': 'Truck',
                'tracking_number': 'TRK-20260527-001',
                'driver_name': 'Budi Santoso',
                'driver_phone': '+62-812-3456-7890'
            },
            'approvals': {
                'approved_by': 'Supply Chain Manager',
                'approved_at': '2026-05-26T10:30:00',
                'approval_notes': 'Approved for immediate shipment'
            }
        }

        logger.info(f"✅ Instruction {instruction_number} retrieved")

        return instruction

    except Exception as e:
        logger.error(f"❌ Error: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Error fetching instruction: {str(e)}"
        )


@router.get("/status")
async def get_action_service_status() -> Dict[str, Any]:
    """Get action service status"""
    try:
        return {
            'status': 'success',
            'service': 'action_management',
            'total_actions_logged': len(_action_logs),
            'last_action': _action_logs[-1] if _action_logs else None,
            'timestamp': datetime.now().isoformat()
        }

    except Exception as e:
        logger.error(f"❌ Error: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Error getting status: {str(e)}"
        )
