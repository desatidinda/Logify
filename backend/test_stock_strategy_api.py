"""
Test Stock Strategy API
Test the stock strategy endpoints with sample data
"""

import requests
import json

BASE_URL = "http://localhost:8000"

print("=" * 100)
print("STOCK STRATEGY API TEST")
print("=" * 100)


# 1. Single Stock Strategy Calculation
print("\n1. SINGLE STOCK STRATEGY CALCULATION")
print("-" * 100)

strategy_data = {
    "warehouse_name": "WHDPS",
    "avg_daily_sales": 34.99,
    "sales_error_margin": 2.29,
    "lead_time_days": 14,
    "current_stock": 314,
    "category": "Fresh Produce",
    "abc_class": "C",
    "days_of_inventory": 8.97
}

print("Input:")
print(json.dumps(strategy_data, indent=2))

try:
    response = requests.post(
        f"{BASE_URL}/api/predict/stock-strategy",
        json=strategy_data,
        timeout=10
    )
    
    print("\nResponse:")
    print(json.dumps(response.json(), indent=2))
except Exception as e:
    print(f"Error: {e}")


# 2. Stock Strategy with Prediction Combined
print("\n\n2. STOCK STRATEGY WITH DEMAND PREDICTION (ALL-IN-ONE)")
print("-" * 100)

prediction_data = {
    "Category": "Fresh Produce",
    "Warehouse_ID": "WHDPS",
    "ABC_Class": "C",
    "Quantity_On_Hand": 314,
    "Safety_Stock": 254,
    "Reorder_Point": 744,
    "Lead_Time_Days": 14,
    "Supplier_OnTime_Pct": 84.61,
    "Total_Inventory_Value_USD": 456.71
}

print("Input:")
print(json.dumps(prediction_data, indent=2))

try:
    response = requests.post(
        f"{BASE_URL}/api/predict/stock-strategy/with-prediction",
        json=prediction_data,
        timeout=10
    )
    
    print("\nResponse:")
    result = response.json()
    print("\nPrediction:")
    print(json.dumps(result.get("prediction"), indent=2))
    print("\nStrategy:")
    print(json.dumps(result.get("strategy"), indent=2))
except Exception as e:
    print(f"Error: {e}")


# 3. Batch Stock Strategy Calculation
print("\n\n3. BATCH STOCK STRATEGY (MULTIPLE WAREHOUSES)")
print("-" * 100)

batch_data = {
    "items": [
        {
            "warehouse_name": "WHDPS",
            "avg_daily_sales": 34.99,
            "sales_error_margin": 2.29,
            "lead_time_days": 14,
            "current_stock": 314,
            "category": "Fresh Produce",
            "abc_class": "C",
            "days_of_inventory": 8.97
        },
        {
            "warehouse_name": "WHBDG",
            "avg_daily_sales": 28.57,
            "sales_error_margin": 2.29,
            "lead_time_days": 4,
            "current_stock": 359,
            "category": "Pantry",
            "abc_class": "A",
            "days_of_inventory": 12.57
        },
        {
            "warehouse_name": "WHJKT",
            "avg_daily_sales": 25.49,
            "sales_error_margin": 2.29,
            "lead_time_days": 4,
            "current_stock": 281,
            "category": "Seafood",
            "abc_class": "A",
            "days_of_inventory": 11.02
        },
        {
            "warehouse_name": "WHSBY",
            "avg_daily_sales": 78.76,
            "sales_error_margin": 2.29,
            "lead_time_days": 3,
            "current_stock": 1,
            "category": "Fresh Produce",
            "abc_class": "B",
            "days_of_inventory": 14.87,
            "safety_buffer_multiplier": 2.0  # Custom higher safety for this warehouse
        },
        {
            "warehouse_name": "WHMDN",
            "avg_daily_sales": 47.30,
            "sales_error_margin": 2.29,
            "lead_time_days": 3,
            "current_stock": 87,
            "category": "Dairy",
            "abc_class": "C",
            "days_of_inventory": 1.84
        }
    ]
}

print(f"Processing {len(batch_data['items'])} warehouses...")

try:
    response = requests.post(
        f"{BASE_URL}/api/predict/stock-strategy/batch",
        json=batch_data,
        timeout=10
    )
    
    result = response.json()
    
    print("\nBatch Summary:")
    print(json.dumps(result.get("summary"), indent=2))
    
    print(f"\n\nCRITICAL ITEMS ({result.get('critical_count', 0)}):")
    if result.get("critical_items"):
        for item in result["critical_items"]:
            print(f"\n  📍 {item['warehouse_name']}")
            print(f"     Current Stock: {item['current_situation']['current_stock']} units")
            print(f"     Minimum Required: {item['stock_analysis']['minimum_stock_level']} units")
            print(f"     Action: ORDER {item['recommendation']['order_quantity']} units")
            print(f"     Reason: {item['recommendation']['reason']}")
    else:
        print("  None")
    
    print(f"\n\nHIGH URGENCY ITEMS ({result.get('high_urgency_count', 0)}):")
    if result.get("high_urgency_items"):
        for item in result["high_urgency_items"]:
            print(f"\n  ⚠️  {item['warehouse_name']}")
            print(f"     Current Stock: {item['current_situation']['current_stock']} units")
            print(f"     Minimum Required: {item['stock_analysis']['minimum_stock_level']} units")
            print(f"     Action: ORDER {item['recommendation']['order_quantity']} units")
    else:
        print("  None")
    
    print(f"\n\nFull Batch Results ({result.get('total_items', 0)} items):")
    print(json.dumps(result.get("all_recommendations"), indent=2))
    
except Exception as e:
    print(f"Error: {e}")


# 4. Test Different Product Categories and Safety Multipliers
print("\n\n4. TESTING DIFFERENT PRODUCT CATEGORIES (Safety Multiplier Effect)")
print("-" * 100)

categories = [
    ("Dairy", "A"),          # Perishable, high value
    ("Pantry", "B"),         # Long shelf-life, medium value
    ("Beverages", "C"),      # Long shelf-life, low value
]

base_request = {
    "warehouse_name": "WH_TEST",
    "avg_daily_sales": 30.0,
    "sales_error_margin": 2.29,
    "lead_time_days": 7,
    "current_stock": 150,
    "days_of_inventory": 5.0
}

print("Comparing safety buffer across categories (same demand, lead time, stock):\n")

for category, abc_class in categories:
    try:
        request_data = {
            **base_request,
            "category": category,
            "abc_class": abc_class
        }
        
        response = requests.post(
            f"{BASE_URL}/api/predict/stock-strategy",
            json=request_data,
            timeout=10
        )
        
        result = response.json()
        analysis = result["stock_analysis"]
        
        print(f"{category} (Class {abc_class}):")
        print(f"  Minimum Stock Level: {analysis['minimum_stock_level']} units")
        print(f"  Safety Buffer: {analysis['safety_buffer_units']} units")
        print(f"  Safety Multiplier: {analysis['safety_buffer_multiplier']}")
        print(f"  Status: {result['current_situation']['status']}")
        print()
        
    except Exception as e:
        print(f"Error for {category}: {e}\n")


print("\n" + "=" * 100)
print("STOCK STRATEGY TEST COMPLETE")
print("=" * 100)
