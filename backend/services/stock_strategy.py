"""
Stock Strategy Service
Calculate optimal stock levels and reorder recommendations based on demand predictions
"""

import numpy as np
from dataclasses import dataclass
from typing import Dict, Optional


@dataclass
class StockRecommendation:
    """Stock strategy recommendation"""
    warehouse_name: str
    sku_info: Dict
    demand_forecast: Dict
    stock_analysis: Dict
    current_situation: Dict
    recommendation: Dict


class StockStrategyService:
    """Service for generating stock strategy recommendations"""
    
    def __init__(self):
        self.safety_buffer_multiplier = 1.5  # 1.5σ for 93% confidence
        self.reorder_urgency_threshold = 0.7  # 70% of min stock = urgency
    
    def calculate_stock_strategy(
        self,
        warehouse_name: str,
        avg_daily_sales: float,
        sales_error_margin: float,
        lead_time_days: float,
        current_stock: float,
        category: str = "General",
        abc_class: str = "B",
        days_of_inventory: Optional[float] = None,
        safety_buffer_multiplier: Optional[float] = None
    ) -> Dict:
        """
        Calculate comprehensive stock strategy recommendation
        
        Args:
            warehouse_name: Name/ID of warehouse
            avg_daily_sales: Predicted average daily sales (units/day)
            sales_error_margin: Standard deviation of prediction error
            lead_time_days: Supplier lead time (days)
            current_stock: Current inventory level
            category: Product category (affects safety multiplier)
            abc_class: ABC classification (A/B/C)
            days_of_inventory: Current days of inventory (optional, for context)
            safety_buffer_multiplier: Override default safety multiplier
            
        Returns:
            Dictionary with comprehensive stock analysis and recommendation
        """
        
        # Use provided multiplier or default
        if safety_buffer_multiplier:
            self.safety_buffer_multiplier = safety_buffer_multiplier
        
        # Adjust safety multiplier based on product category/class
        effective_safety_multiplier = self._calculate_safety_multiplier(
            category, abc_class
        )
        
        # 1. Calculate units needed for lead time
        units_for_leadtime = avg_daily_sales * lead_time_days
        
        # 2. Calculate safety buffer
        # Safety buffer = error_margin × multiplier × sqrt(lead_time)
        # sqrt(lead_time) accounts for accumulated error over lead time period
        accumulated_error = sales_error_margin * np.sqrt(lead_time_days)
        safety_buffer_units = accumulated_error * effective_safety_multiplier
        
        # 3. Calculate minimum stock level
        minimum_stock_level = units_for_leadtime + safety_buffer_units
        
        # 4. Analyze current situation
        stock_adequacy = current_stock / minimum_stock_level if minimum_stock_level > 0 else 0
        
        # 5. Calculate reorder recommendation
        if current_stock < minimum_stock_level:
            order_quantity = minimum_stock_level - current_stock
            action = "REORDER_NOW"
            status = "LOW"
            urgency = self._calculate_urgency(stock_adequacy)
        else:
            order_quantity = 0
            action = "NO_ACTION"
            status = "ADEQUATE"
            urgency = "NORMAL"
        
        # 6. Calculate projected stock timeline
        if avg_daily_sales > 0:
            days_until_reorder_point = (current_stock - minimum_stock_level) / avg_daily_sales
        else:
            days_until_reorder_point = 0  # Cannot calculate if no sales
        
        # Build response
        return {
            "warehouse_name": warehouse_name,
            "sku_info": {
                "category": category,
                "abc_class": abc_class
            },
            "demand_forecast": {
                "avg_daily_sales": round(avg_daily_sales, 2),
                "error_margin": round(sales_error_margin, 2),
                "error_unit": "units",
                "confidence_level": "96.7%"  # From model R² score
            },
            "stock_analysis": {
                "lead_time_days": lead_time_days,
                "units_needed_for_leadtime": round(units_for_leadtime, 2),
                "accumulated_error": round(accumulated_error, 2),
                "safety_buffer_multiplier": round(effective_safety_multiplier, 2),
                "safety_buffer_units": round(safety_buffer_units, 2),
                "minimum_stock_level": round(minimum_stock_level, 2),
                "daily_consumption": round(avg_daily_sales, 2)
            },
            "current_situation": {
                "current_stock": round(current_stock, 2),
                "days_of_inventory": round(days_of_inventory, 2) if days_of_inventory else "N/A",
                "stock_adequacy_ratio": round(stock_adequacy, 2),
                "status": status,
                "days_until_reorder_needed": round(max(0, days_until_reorder_point), 1)
            },
            "recommendation": {
                "action": action,
                "order_quantity": round(order_quantity, 0) if order_quantity > 0 else 0,
                "order_unit": "units",
                "urgency": urgency,
                "reason": self._generate_recommendation_reason(
                    action, stock_adequacy, category, abc_class
                ),
                "target_stock_level": round(minimum_stock_level, 2),
                "reorder_point": round(
                    units_for_leadtime + (accumulated_error * 0.5), 2
                )  # Reorder at 50% of full safety buffer
            }
        }
    
    def _calculate_safety_multiplier(self, category: str, abc_class: str) -> float:
        """
        Calculate safety multiplier based on product characteristics
        
        Factors:
        - ABC Class: A items (high value) get higher safety stock
        - Category: Perishables get higher safety stock to avoid waste
        """
        
        # Base multiplier from ABC class
        abc_multiplier = {
            "A": 1.8,  # High value items - more buffer
            "B": 1.5,  # Medium value items - standard
            "C": 1.2   # Low value items - lower buffer acceptable
        }.get(abc_class, 1.5)
        
        # Category adjustment
        category_multiplier = {
            "Dairy": 1.3,           # Perishable
            "Fresh Produce": 1.3,   # Perishable
            "Meat": 1.3,            # Perishable
            "Seafood": 1.3,         # Perishable
            "Frozen": 1.1,          # Semi-perishable
            "Bakery": 1.2,          # Semi-perishable
            "Beverages": 0.9,       # Long shelf-life
            "Pantry": 0.9,          # Long shelf-life
            "General": 1.0          # Default
        }.get(category, 1.0)
        
        return abc_multiplier * category_multiplier
    
    def _calculate_urgency(self, stock_adequacy_ratio: float) -> str:
        """
        Calculate urgency level based on stock adequacy ratio
        
        CRITICAL: < 0.3 (less than 30% of minimum)
        HIGH: 0.3 - 0.5 (30-50% of minimum)
        MEDIUM: 0.5 - 0.7 (50-70% of minimum)
        LOW: > 0.7 (more than 70% of minimum)
        """
        if stock_adequacy_ratio < 0.3:
            return "CRITICAL"
        elif stock_adequacy_ratio < 0.5:
            return "HIGH"
        elif stock_adequacy_ratio < 0.7:
            return "MEDIUM"
        else:
            return "LOW"
    
    def _generate_recommendation_reason(
        self,
        action: str,
        stock_adequacy_ratio: float,
        category: str,
        abc_class: str
    ) -> str:
        """Generate human-readable reason for recommendation"""
        
        if action == "REORDER_NOW":
            adequacy_pct = stock_adequacy_ratio * 100
            return (
                f"Current stock is {adequacy_pct:.0f}% of minimum required level. "
                f"Reorder immediately to prevent stockout. "
                f"({category} - Class {abc_class})"
            )
        else:
            adequacy_pct = stock_adequacy_ratio * 100
            return (
                f"Current stock is {adequacy_pct:.0f}% of minimum required level. "
                f"Stock level is adequate. No immediate action needed."
            )
    
    def calculate_batch_strategy(
        self,
        items: list
    ) -> Dict:
        """
        Calculate stock strategy for multiple items
        
        Args:
            items: List of dictionaries with strategy parameters
            
        Returns:
            Dictionary with batch results and summary
        """
        
        results = []
        critical_items = []
        high_urgency_items = []
        
        for item in items:
            recommendation = self.calculate_stock_strategy(
                warehouse_name=item.get("warehouse_name", "Unknown"),
                avg_daily_sales=item.get("avg_daily_sales", 0),
                sales_error_margin=item.get("sales_error_margin", 0),
                lead_time_days=item.get("lead_time_days", 0),
                current_stock=item.get("current_stock", 0),
                category=item.get("category", "General"),
                abc_class=item.get("abc_class", "B"),
                days_of_inventory=item.get("days_of_inventory"),
                safety_buffer_multiplier=item.get("safety_buffer_multiplier")
            )
            
            results.append(recommendation)
            
            # Track critical and high urgency items
            if recommendation["recommendation"]["urgency"] == "CRITICAL":
                critical_items.append(recommendation)
            elif recommendation["recommendation"]["urgency"] == "HIGH":
                high_urgency_items.append(recommendation)
        
        return {
            "total_items": len(results),
            "critical_count": len(critical_items),
            "high_urgency_count": len(high_urgency_items),
            "critical_items": critical_items,
            "high_urgency_items": high_urgency_items,
            "all_recommendations": results,
            "summary": {
                "immediate_action_required": len(critical_items),
                "monitor_closely": len(high_urgency_items),
                "action_text": (
                    f"{len(critical_items)} items need CRITICAL attention, "
                    f"{len(high_urgency_items)} items need HIGH attention"
                )
            }
        }


# Global singleton instance
_stock_strategy_service = None


def get_stock_strategy_service() -> StockStrategyService:
    """Get or create singleton instance of StockStrategyService"""
    global _stock_strategy_service
    
    if _stock_strategy_service is None:
        _stock_strategy_service = StockStrategyService()
    
    return _stock_strategy_service
