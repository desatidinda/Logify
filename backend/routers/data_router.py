"""
Logify Backend - Data Router
Data upload, validation, and preview endpoints
Milestone 2: Data Integration & ETL
"""

from fastapi import APIRouter, UploadFile, File, HTTPException, Depends
from fastapi.responses import JSONResponse
from typing import Dict, Any, List
from datetime import datetime
import logging
from pathlib import Path

from services.etl_service import get_etl_service

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/data",
    tags=["Data Management"]
)

# Allowed file types
ALLOWED_EXTENSIONS = {'.csv', '.xlsx', '.xls'}
MAX_FILE_SIZE = 50 * 1024 * 1024  # 50 MB


@router.post("/upload")
async def upload_data(file: UploadFile = File(...)) -> Dict[str, Any]:
    """
    Upload CSV/XLSX file untuk data ingestion

    Flow:
    1. Validate file format & size
    2. Extract data dari file
    3. Transform & clean data
    4. Return processing summary
    """
    try:
        # Validate file format
        file_extension = Path(file.filename).suffix.lower()
        if file_extension not in ALLOWED_EXTENSIONS:
            logger.warning(f"❌ Invalid file format: {file_extension}")
            raise HTTPException(
                status_code=422,
                detail=f"Unsupported file format. Allowed: {', '.join(ALLOWED_EXTENSIONS)}"
            )

        # Read file content
        content = await file.read()

        # Validate file size
        if len(content) > MAX_FILE_SIZE:
            logger.warning(f"❌ File too large: {len(content)} bytes")
            raise HTTPException(
                status_code=422,
                detail=f"File size exceeds {MAX_FILE_SIZE / 1024 / 1024}MB limit"
            )

        logger.info(f"📥 Processing file: {file.filename} ({len(content)} bytes)")

        # Get ETL service & process file
        etl_service = get_etl_service()
        success, response = await etl_service.process_file(content, file.filename)

        if not success:
            logger.error(f"❌ ETL failed: {response.get('error')}")
            raise HTTPException(
                status_code=400,
                detail=response.get('error', 'ETL processing failed')
            )

        logger.info(f"✅ File processing completed: {response['rows_processed']} rows")

        return {
            "status": "success",
            "message": f"Successfully processed {response['rows_processed']} rows",
            "data": response,
            "timestamp": datetime.now().isoformat()
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"❌ Upload error: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Internal server error: {str(e)}"
        )


@router.get("/validate")
async def validate_data() -> Dict[str, Any]:
    """
    Validate previously uploaded & processed data

    Returns:
    - Data completeness
    - Data consistency checks
    - Quality metrics
    """
    try:
        etl_service = get_etl_service()
        df = etl_service.get_processed_data()

        if df is None:
            logger.warning("❌ No processed data available")
            raise HTTPException(
                status_code=400,
                detail="No data has been uploaded yet"
            )

        # Validation checks
        total_rows = len(df)
        total_columns = len(df.columns)
        missing_values = int(df.isnull().sum().sum())
        duplicate_rows = int(df.duplicated().sum())

        # Data quality score
        completeness = ((total_rows * total_columns - missing_values) /
                       (total_rows * total_columns)) * 100
        uniqueness = ((total_rows - duplicate_rows) / total_rows) * 100
        quality_score = (completeness + uniqueness) / 2

        logger.info(f"✅ Data validation completed - Quality: {quality_score:.2f}%")

        return {
            "status": "valid" if quality_score > 80 else "warning",
            "quality_score": round(quality_score, 2),
            "metrics": {
                "total_rows": total_rows,
                "total_columns": total_columns,
                "missing_values": missing_values,
                "duplicate_rows": duplicate_rows,
                "completeness_pct": round(completeness, 2),
                "uniqueness_pct": round(uniqueness, 2),
            },
            "column_info": {
                col: {
                    "type": str(df[col].dtype),
                    "missing": int(df[col].isnull().sum()),
                    "unique": int(df[col].nunique())
                }
                for col in df.columns
            },
            "timestamp": datetime.now().isoformat()
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"❌ Validation error: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Validation error: {str(e)}"
        )


@router.get("/preview")
async def preview_data(rows: int = 5) -> Dict[str, Any]:
    """
    Preview processed data dengan sample rows & statistics

    Query params:
    - rows: Number of sample rows (default: 5, max: 20)
    """
    try:
        if rows < 1 or rows > 20:
            rows = 5

        etl_service = get_etl_service()
        df = etl_service.get_processed_data()

        if df is None:
            raise HTTPException(
                status_code=400,
                detail="No data has been uploaded yet"
            )

        # Get sample rows
        sample_rows = df.head(rows).to_dict('records')

        # Get statistics
        numeric_cols = df.select_dtypes(include=['number']).columns
        stats = {}
        for col in numeric_cols:
            stats[col] = {
                "min": float(df[col].min()),
                "max": float(df[col].max()),
                "mean": float(df[col].mean()),
                "median": float(df[col].median()),
                "std": float(df[col].std())
            }

        logger.info(f"✅ Data preview generated - {rows} sample rows")

        return {
            "status": "success",
            "total_rows": len(df),
            "total_columns": len(df.columns),
            "columns": df.columns.tolist(),
            "sample_rows": sample_rows,
            "statistics": stats,
            "data_types": df.dtypes.astype(str).to_dict(),
            "timestamp": datetime.now().isoformat()
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"❌ Preview error: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Preview error: {str(e)}"
        )


@router.get("/summary")
async def get_data_summary() -> Dict[str, Any]:
    """Get summary of processed data"""
    try:
        etl_service = get_etl_service()
        df = etl_service.get_processed_data()

        if df is None:
            raise HTTPException(
                status_code=400,
                detail="No data has been uploaded yet"
            )

        return {
            "status": "success",
            "total_rows": len(df),
            "total_columns": len(df.columns),
            "columns": df.columns.tolist(),
            "shape": {"rows": len(df), "columns": len(df.columns)},
            "memory_usage_mb": round(df.memory_usage(deep=True).sum() / 1024**2, 2),
            "missing_values": int(df.isnull().sum().sum()),
            "processing_stats": etl_service.get_processing_stats(),
            "timestamp": datetime.now().isoformat()
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"❌ Summary error: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Summary error: {str(e)}"
        )


@router.post("/clear")
async def clear_data() -> Dict[str, Any]:
    """Clear processed data from memory"""
    try:
        etl_service = get_etl_service()
        etl_service.processed_data = None
        etl_service.processing_stats = {}

        logger.info("✅ Data cleared from memory")

        return {
            "status": "success",
            "message": "Data cleared successfully",
            "timestamp": datetime.now().isoformat()
        }

    except Exception as e:
        logger.error(f"❌ Clear error: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Clear error: {str(e)}"
        )
