"""Data ingestion and validation schemas"""
from pydantic import BaseModel, Field
from typing import List, Dict, Any
from datetime import datetime


class DataUploadResponse(BaseModel):
    status: str = Field(..., description="Upload status: success/failed")
    rows_processed: int = Field(..., description="Number of rows processed")
    file_name: str = Field(..., description="Uploaded file name")
    summary_stats: Dict[str, Any] = Field(..., description="Data summary statistics")
    timestamp: datetime = Field(default_factory=datetime.now)


class DataValidationResponse(BaseModel):
    is_valid: bool = Field(..., description="Validation result")
    errors: List[str] = Field(default_factory=list, description="Validation errors")
    warnings: List[str] = Field(default_factory=list, description="Validation warnings")
    total_rows: int = Field(..., description="Total rows in data")
    missing_values: Dict[str, int] = Field(..., description="Missing values per column")
