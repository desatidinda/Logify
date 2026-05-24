"""
Example Usage of Demand Prediction API
Test the endpoints with these examples
"""

import requests
import json

BASE_URL = "http://localhost:8000"

# 1. Get Model Information
print("=" * 60)
print("1. GET MODEL INFORMATION")
print("=" * 60)

response = requests.get(f"{BASE_URL}/api/predict/info")
print("Response:")
print(json.dumps(response.json(), indent=2))


# 2. Single Demand Prediction
print("\n" + "=" * 60)
print("2. SINGLE DEMAND PREDICTION")
print("=" * 60)

prediction_data = {
    "Category": "Electronics",
    "Warehouse_ID": "WH001",
    "ABC_Class": "A",
    "Quantity_On_Hand": 150,
    "Safety_Stock": 50,
    "Reorder_Point": 75,
    "Lead_Time_Days": 5,
    "Supplier_OnTime_Pct": 95.5,
    "Total_Inventory_Value_USD": 5000
}

response = requests.post(
    f"{BASE_URL}/api/predict/demand",
    json=prediction_data
)

print("Request:")
print(json.dumps(prediction_data, indent=2))
print("\nResponse:")
print(json.dumps(response.json(), indent=2))


# 3. Batch Prediction
print("\n" + "=" * 60)
print("3. BATCH PREDICTION (Multiple Items)")
print("=" * 60)

batch_data = {
    "items": [
        {
            "Category": "Electronics",
            "Warehouse_ID": "WH001",
            "ABC_Class": "A",
            "Quantity_On_Hand": 150,
            "Safety_Stock": 50,
            "Reorder_Point": 75,
            "Lead_Time_Days": 5,
            "Supplier_OnTime_Pct": 95.5,
            "Total_Inventory_Value_USD": 5000
        },
        {
            "Category": "Furniture",
            "Warehouse_ID": "WH002",
            "ABC_Class": "B",
            "Quantity_On_Hand": 200,
            "Safety_Stock": 75,
            "Reorder_Point": 100,
            "Lead_Time_Days": 7,
            "Supplier_OnTime_Pct": 92.0,
            "Total_Inventory_Value_USD": 8000
        }
    ]
}

response = requests.post(
    f"{BASE_URL}/api/predict/demand/batch",
    json=batch_data
)

print("Number of items:", len(batch_data["items"]))
print("\nResponse:")
print(json.dumps(response.json(), indent=2))


# 4. Scenario Analysis
print("\n" + "=" * 60)
print("4. SCENARIO ANALYSIS")
print("=" * 60)

scenario_data = {
    "Category": "Electronics",
    "Warehouse_ID": "WH001",
    "ABC_Class": "A",
    "Quantity_On_Hand": 100,  # Different from normal
    "Safety_Stock": 50,
    "Reorder_Point": 75,
    "Lead_Time_Days": 3,  # Faster delivery
    "Supplier_OnTime_Pct": 98.0,  # Better supplier
    "Total_Inventory_Value_USD": 4500
}

response = requests.post(
    f"{BASE_URL}/api/predict/demand/scenario",
    json=scenario_data
)

print("Scenario parameters:")
print(json.dumps(scenario_data, indent=2))
print("\nResponse:")
print(json.dumps(response.json(), indent=2))


print("\n" + "=" * 60)
print("API INTEGRATION SUCCESSFUL!")
print("=" * 60)
