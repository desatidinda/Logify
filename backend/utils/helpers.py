"""Helper utility functions"""
from typing import Dict, Any, List
from datetime import datetime, timedelta
import json


def format_response(status: str, data: Any = None, message: str = None) -> Dict[str, Any]:
    """Format API response"""
    return {
        "status": status,
        "data": data,
        "message": message,
        "timestamp": datetime.now().isoformat()
    }


def parse_csv_headers(csv_string: str) -> List[str]:
    """Parse CSV headers"""
    if not csv_string:
        return []
    return [h.strip() for h in csv_string.split(',')]


def safe_json_loads(json_str: str, default: Any = None) -> Any:
    """Safely load JSON"""
    try:
        return json.loads(json_str)
    except (json.JSONDecodeError, TypeError):
        return default


def truncate_string(s: str, max_length: int = 100) -> str:
    """Truncate string to max length"""
    return s[:max_length] + "..." if len(s) > max_length else s


def calculate_percentage(value: float, total: float) -> float:
    """Calculate percentage safely"""
    if total == 0:
        return 0.0
    return round((value / total) * 100, 2)


def batch_list(items: List[Any], batch_size: int = 100) -> List[List[Any]]:
    """Split list into batches"""
    return [items[i:i + batch_size] for i in range(0, len(items), batch_size)]
