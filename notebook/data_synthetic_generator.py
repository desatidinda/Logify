import pandas as pd
import numpy as np
import os
from datetime import datetime, timedelta
from typing import List, Dict, Set

# ─────────────────────────────────────────────────────────────────────────────
# CONFIGURATION
# ─────────────────────────────────────────────────────────────────────────────
INPUT_FILE = "dataset/inventory_data.csv" 
OUTPUT_DIR = "dataset"
OUTPUT_FILE = os.path.join(OUTPUT_DIR, "synthetic_transactions.csv")
NUM_TRANSACTIONS = 100_000
RANDOM_SEED = 42
DATE_START = datetime(2025, 1, 1)
DATE_END = datetime(2025, 12, 31)

# ─────────────────────────────────────────────────────────────────────────────
# ASSOCIATION RULE DEFINITIONS (Probabilities for pattern injection)
# ─────────────────────────────────────────────────────────────────────────────
ASSOCIATION_RULES = {
    "meat_fresh_produce": 0.70,       
    "seafood_fresh_produce": 0.60,    
    "meat_pantry_seasoning": 0.50,    
    "pantry_bulk_count": (3, 5),      
    "pantry_bulk_probability": 0.65,  
    "personal_care_bundle": 0.55,     
    "fresh_produce_pair": 0.45,       
    "beverage_snack": 0.50,           
    "bakery_dairy": 0.65,             
    "baby_care_bundle": 0.85,         
    "snack_frozen": 0.40,             
    "household_bundle": 0.60,         
    "produce_dairy_healthy": 0.35,    
    "deli_bakery": 0.55              
}

BASKET_SIZE_WEIGHTS = {
    1: 0.05,  
    2: 0.10,
    3: 0.20,
    4: 0.25,
    5: 0.20,
    6: 0.10,
    7: 0.05,
    8: 0.03,
    9: 0.01,
    10: 0.01,
}

# ─────────────────────────────────────────────────────────────────────────────
# CORE FUNCTIONS
# ─────────────────────────────────────────────────────────────────────────────
def load_inventory(filepath: str) -> pd.DataFrame:
    df = pd.read_csv(filepath)
    return df[["SKU_ID", "SKU_Name", "Category"]].drop_duplicates().reset_index(drop=True)

def build_category_index(catalog: pd.DataFrame) -> Dict[str, List[str]]:
    return catalog.groupby("Category")["SKU_ID"].apply(list).to_dict()

def sample_basket_size(rng: np.random.Generator) -> int:
    sizes = list(BASKET_SIZE_WEIGHTS.keys())
    probs = list(BASKET_SIZE_WEIGHTS.values())
    return rng.choice(sizes, p=probs)

def inject_associations(
    basket: Set[str],
    trigger_sku: str,
    trigger_category: str,
    cat_index: Dict[str, List[str]],
    rng: np.random.Generator,
) -> Set[str]:
    rules = ASSOCIATION_RULES

    if trigger_category == "Meat":
        if rng.random() < rules["meat_fresh_produce"] and "Fresh Produce" in cat_index:
            basket.add(rng.choice(cat_index["Fresh Produce"]))
        if rng.random() < rules["meat_pantry_seasoning"] and "Pantry" in cat_index:
            basket.add(rng.choice(cat_index["Pantry"]))
    elif trigger_category == "Seafood":
        if rng.random() < rules["seafood_fresh_produce"] and "Fresh Produce" in cat_index:
            basket.add(rng.choice(cat_index["Fresh Produce"]))
    elif trigger_category == "Pantry":
        if rng.random() < rules["pantry_bulk_probability"]:
            bulk_min, bulk_max = rules["pantry_bulk_count"]
            n_extra = rng.integers(bulk_min, bulk_max, endpoint=True)
            pantry_skus = cat_index.get("Pantry", [])
            if len(pantry_skus) > n_extra:
                extras = rng.choice(pantry_skus, size=n_extra, replace=False)
                basket.update(extras)
    elif trigger_category == "Personal Care":
        if rng.random() < rules["personal_care_bundle"] and len(cat_index.get("Personal Care", [])) > 1:
            basket.add(rng.choice(cat_index["Personal Care"]))
        for alt_cat in ["Household", "Health", "Baby Care"]:
            if alt_cat in cat_index and rng.random() < 0.30:
                basket.add(rng.choice(cat_index[alt_cat]))
                break
    elif trigger_category == "Fresh Produce":
        if rng.random() < rules["fresh_produce_pair"] and len(cat_index.get("Fresh Produce", [])) > 1:
            basket.add(rng.choice(cat_index["Fresh Produce"]))
        if rng.random() < rules["produce_dairy_healthy"] and "Dairy" in cat_index:
            basket.add(rng.choice(cat_index["Dairy"]))
    elif trigger_category in ("Beverages", "Snacks"):
        if rng.random() < rules["beverage_snack"]:
            target = "Pantry" if trigger_category == "Beverages" else "Beverages"
            if target in cat_index:
                basket.add(rng.choice(cat_index[target]))
        if trigger_category == "Snacks" and rng.random() < rules["snack_frozen"] and "Frozen" in cat_index:
            basket.add(rng.choice(cat_index["Frozen"]))
    elif trigger_category == "Bakery":
        if rng.random() < rules["bakery_dairy"] and "Dairy" in cat_index:
            basket.add(rng.choice(cat_index["Dairy"]))
    elif trigger_category == "Baby Care":
        if rng.random() < rules["baby_care_bundle"] and len(cat_index.get("Baby Care", [])) > 1:
            basket.add(rng.choice(cat_index["Baby Care"]))
    elif trigger_category == "Household":
        if rng.random() < rules["household_bundle"] and len(cat_index.get("Household", [])) > 1:
            basket.add(rng.choice(cat_index["Household"]))
    elif trigger_category == "Deli":
        if rng.random() < rules["deli_bakery"] and "Bakery" in cat_index:
            basket.add(rng.choice(cat_index["Bakery"]))

    return basket

def generate_transactions(
    catalog: pd.DataFrame,
    cat_index: Dict[str, List[str]],
    num_transactions: int,
    rng: np.random.Generator,
) -> pd.DataFrame:
    
    all_skus = catalog["SKU_ID"].values
    sku_to_cat = catalog.set_index("SKU_ID")["Category"].to_dict()
    total_days = (DATE_END - DATE_START).days
    records = []

    for txn_id in range(1, num_transactions + 1):
        txn_date = DATE_START + timedelta(days=int(rng.integers(0, total_days)))
        base_size = sample_basket_size(rng)
        seed_skus = rng.choice(all_skus, size=min(base_size, len(all_skus)), replace=False)
        basket: Set[str] = set(seed_skus)

        for sku in seed_skus:
            category = sku_to_cat.get(sku, "Unknown")
            basket = inject_associations(basket, sku, category, cat_index, rng)

        for sku in basket:
            qty = int(rng.choice([1, 1, 1, 2, 2, 3], size=1)[0])
            records.append({
                "Transaction_ID": txn_id,
                "Date": txn_date.strftime("%Y-%m-%d"),
                "SKU_ID": sku,
                "Quantity": qty,
            })

    return pd.DataFrame(records)

# ─────────────────────────────────────────────────────────────────────────────
# MAIN EXECUTION
# ─────────────────────────────────────────────────────────────────────────────
def main():
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    
    rng = np.random.default_rng(RANDOM_SEED)
    catalog = load_inventory(INPUT_FILE)
    cat_index = build_category_index(catalog)
    
    transactions = generate_transactions(catalog, cat_index, NUM_TRANSACTIONS, rng)
    transactions.to_csv(OUTPUT_FILE, index=False)

if __name__ == "__main__":
    main()