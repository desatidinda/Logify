"""
Test Warehouse Segmentation API
Test the warehouse clustering endpoints
"""

import requests
import json

BASE_URL = "http://localhost:8000"

print("=" * 80)
print("WAREHOUSE SEGMENTATION API TEST")
print("=" * 80)

# 1. Get Model Information
print("\n1. GET MODEL INFORMATION")
print("-" * 80)

response = requests.get(f"{BASE_URL}/api/segment/info")
print("Response:")
print(json.dumps(response.json(), indent=2))


# 2. Get Cluster Profiles
print("\n2. GET CLUSTER PROFILES")
print("-" * 80)

response = requests.get(f"{BASE_URL}/api/segment/profiles")
print("Response:")
print(json.dumps(response.json(), indent=2))


# 3. Get Model Metrics
print("\n3. GET MODEL EVALUATION METRICS")
print("-" * 80)

response = requests.get(f"{BASE_URL}/api/segment/metrics")
print("Response:")
print(json.dumps(response.json(), indent=2))


# 4. Single Warehouse Classification
print("\n4. CLASSIFY SINGLE WAREHOUSE")
print("-" * 80)

warehouse_data = {
    "warehouse_name": "WH_TEST_001",
    "avg_daily_sales": 95.5,
    "days_of_inventory": 42.3,
    "lead_time_days": 5.5,
    "supplier_ontime_pct": 96.2,
    "total_inventory_value_usd": 6500
}

print("Input:")
print(json.dumps(warehouse_data, indent=2))

response = requests.post(
    f"{BASE_URL}/api/segment/classify",
    json=warehouse_data
)

print("\nResponse:")
print(json.dumps(response.json(), indent=2))


# 5. Batch Warehouse Classification
print("\n5. BATCH WAREHOUSE CLASSIFICATION")
print("-" * 80)

batch_data = {
    "warehouses": [
        {
            "warehouse_name": "WH_NEW_001",
            "avg_daily_sales": 110.0,
            "days_of_inventory": 38.5,
            "lead_time_days": 4.0,
            "supplier_ontime_pct": 98.0,
            "total_inventory_value_usd": 7200
        },
        {
            "warehouse_name": "WH_NEW_002",
            "avg_daily_sales": 65.0,
            "days_of_inventory": 55.0,
            "lead_time_days": 8.0,
            "supplier_ontime_pct": 88.5,
            "total_inventory_value_usd": 4200
        },
        {
            "warehouse_name": "WH_NEW_003",
            "avg_daily_sales": 78.5,
            "days_of_inventory": 48.0,
            "lead_time_days": 6.5,
            "supplier_ontime_pct": 94.0,
            "total_inventory_value_usd": 5800
        }
    ]
}

print("Input: 3 warehouses")

response = requests.post(
    f"{BASE_URL}/api/segment/batch",
    json=batch_data
)

print("\nResponse:")
print(json.dumps(response.json(), indent=2))


print("\n" + "=" * 80)
print("SEGMENTATION API TEST COMPLETE!")
print("=" * 80)
