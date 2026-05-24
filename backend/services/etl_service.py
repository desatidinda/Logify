"""
Logify Backend - ETL Service
Data extraction, transformation, loading pipeline
Milestone 2: Data Integration & ETL
"""

import pandas as pd
import numpy as np
from pathlib import Path
from typing import Dict, List, Tuple, Any
from datetime import datetime
import logging
from sklearn.preprocessing import StandardScaler, OneHotEncoder
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
import io

logger = logging.getLogger(__name__)


class ETLService:
    """
    ETL Pipeline Service untuk Logify
    Handles: Extract, Transform, Load dari uploaded files
    """

    def __init__(self):
        self.scaler = StandardScaler()
        self.encoder = OneHotEncoder(sparse=False, handle_unknown='ignore')
        self.processed_data = None
        self.processing_stats = {}

    # ============ EXTRACT ============

    async def extract_file(self, file_content: bytes, filename: str) -> pd.DataFrame:
        """Extract data dari CSV atau XLSX file"""
        try:
            if filename.endswith('.csv'):
                df = pd.read_csv(io.BytesIO(file_content))
            elif filename.endswith(('.xlsx', '.xls')):
                df = pd.read_excel(io.BytesIO(file_content))
            else:
                raise ValueError(f"Unsupported file format: {filename}")

            logger.info(f"✅ Extracted {len(df)} rows from {filename}")
            return df

        except Exception as e:
            logger.error(f"❌ Error extracting file {filename}: {str(e)}")
            raise

    # ============ VALIDATE ============

    def validate_data(self, df: pd.DataFrame) -> Tuple[bool, List[str], List[str]]:
        """
        Validate data quality
        Returns: (is_valid, errors, warnings)
        """
        errors = []
        warnings = []

        # Check for empty dataframe
        if df.empty:
            errors.append("DataFrame is empty")
            return False, errors, warnings

        # Check required columns (generic - will be dataset-specific)
        required_columns = [col for col in df.columns if col.lower() not in ['id']]
        if len(required_columns) == 0:
            errors.append("No data columns found")
            return False, errors, warnings

        # Check for duplicate rows
        duplicates = df.duplicated().sum()
        if duplicates > 0:
            warnings.append(f"Found {duplicates} duplicate rows")

        # Check data types
        for col in df.columns:
            if df[col].dtype == 'object' and df[col].str.contains(r'^\s*$', regex=True).any():
                warnings.append(f"Column '{col}' contains empty strings")

        return len(errors) == 0, errors, warnings

    # ============ TRANSFORM ============

    def handle_missing_values(self, df: pd.DataFrame, strategy: str = 'mean') -> pd.DataFrame:
        """Handle missing values dengan strategy tertentu"""
        try:
            # Numeric columns: fill with mean/median
            numeric_cols = df.select_dtypes(include=[np.number]).columns
            for col in numeric_cols:
                if df[col].isnull().any():
                    if strategy == 'mean':
                        fill_value = df[col].mean()
                    elif strategy == 'median':
                        fill_value = df[col].median()
                    else:
                        fill_value = 0
                    df[col].fillna(fill_value, inplace=True)
                    logger.info(f"  Filled {col} with {strategy}: {fill_value}")

            # Categorical columns: fill with mode
            categorical_cols = df.select_dtypes(include=['object']).columns
            for col in categorical_cols:
                if df[col].isnull().any():
                    fill_value = df[col].mode()[0] if not df[col].mode().empty else 'Unknown'
                    df[col].fillna(fill_value, inplace=True)
                    logger.info(f"  Filled {col} with mode: {fill_value}")

            self.processing_stats['missing_values_handled'] = True
            logger.info("✅ Missing values handled")
            return df

        except Exception as e:
            logger.error(f"❌ Error handling missing values: {str(e)}")
            raise

    def detect_outliers(self, df: pd.DataFrame, threshold: float = 3.0) -> pd.DataFrame:
        """Detect dan handle outliers menggunakan Z-score"""
        try:
            numeric_cols = df.select_dtypes(include=[np.number]).columns
            outliers_removed = 0

            for col in numeric_cols:
                mean = df[col].mean()
                std = df[col].std()
                if std > 0:
                    z_scores = np.abs((df[col] - mean) / std)
                    outlier_count = (z_scores > threshold).sum()
                    if outlier_count > 0:
                        # Clip to threshold instead of removing
                        df[col] = df[col].clip(
                            lower=mean - threshold * std,
                            upper=mean + threshold * std
                        )
                        outliers_removed += outlier_count
                        logger.info(f"  Clipped {outlier_count} outliers in {col}")

            self.processing_stats['outliers_handled'] = outliers_removed
            logger.info(f"✅ Handled {outliers_removed} outliers")
            return df

        except Exception as e:
            logger.error(f"❌ Error detecting outliers: {str(e)}")
            raise

    def normalize_numeric_features(self, df: pd.DataFrame) -> pd.DataFrame:
        """Normalize numeric features menggunakan StandardScaler"""
        try:
            numeric_cols = df.select_dtypes(include=[np.number]).columns.tolist()

            if numeric_cols:
                df[numeric_cols] = self.scaler.fit_transform(df[numeric_cols])
                logger.info(f"✅ Normalized {len(numeric_cols)} numeric columns")
                self.processing_stats['normalized_columns'] = numeric_cols

            return df

        except Exception as e:
            logger.error(f"❌ Error normalizing features: {str(e)}")
            raise

    def feature_engineering(self, df: pd.DataFrame) -> pd.DataFrame:
        """Create derived features"""
        try:
            # Date features (if Order Date exists)
            if 'Order Date' in df.columns or 'order_date' in df.columns:
                date_col = 'Order Date' if 'Order Date' in df.columns else 'order_date'
                df[date_col] = pd.to_datetime(df[date_col], errors='coerce')

                # Extract temporal features
                df['year'] = df[date_col].dt.year
                df['month'] = df[date_col].dt.month
                df['quarter'] = df[date_col].dt.quarter
                df['day_of_week'] = df[date_col].dt.dayofweek
                df['is_weekend'] = df['day_of_week'].isin([5, 6]).astype(int)

                logger.info("  Created temporal features: year, month, quarter, day_of_week, is_weekend")

            # Sales-related features
            if 'Quantity' in df.columns and 'Sales' in df.columns:
                df['price_per_unit'] = df['Sales'] / (df['Quantity'] + 1)
                df['has_discount'] = (df.get('Discount', 0) > 0).astype(int)
                logger.info("  Created sales features: price_per_unit, has_discount")

            # Profit margin
            if 'Sales' in df.columns and 'Profit' in df.columns:
                df['profit_margin'] = (df['Profit'] / (df['Sales'] + 1)) * 100
                logger.info("  Created profit_margin feature")

            self.processing_stats['features_engineered'] = True
            logger.info("✅ Feature engineering completed")
            return df

        except Exception as e:
            logger.error(f"❌ Error in feature engineering: {str(e)}")
            logger.warning("  Continuing without feature engineering...")
            return df

    def encode_categorical(self, df: pd.DataFrame) -> pd.DataFrame:
        """Encode categorical variables"""
        try:
            categorical_cols = df.select_dtypes(include=['object']).columns.tolist()

            if categorical_cols:
                # One-hot encoding untuk columns dengan few categories
                for col in categorical_cols:
                    if df[col].nunique() <= 10:
                        encoded = pd.get_dummies(df[col], prefix=col, drop_first=True)
                        df = pd.concat([df.drop(col, axis=1), encoded], axis=1)
                        logger.info(f"  One-hot encoded {col}")

            logger.info(f"✅ Encoded {len(categorical_cols)} categorical columns")
            self.processing_stats['encoded_columns'] = categorical_cols
            return df

        except Exception as e:
            logger.error(f"❌ Error encoding categorical: {str(e)}")
            logger.warning("  Continuing without encoding...")
            return df

    def transform_pipeline(self, df: pd.DataFrame) -> pd.DataFrame:
        """Complete transformation pipeline"""
        try:
            logger.info("🔄 Starting transformation pipeline...")

            # Step 1: Handle missing values
            df = self.handle_missing_values(df, strategy='mean')

            # Step 2: Remove duplicates
            before_dedup = len(df)
            df = df.drop_duplicates()
            after_dedup = len(df)
            if before_dedup != after_dedup:
                logger.info(f"  Removed {before_dedup - after_dedup} duplicate rows")

            # Step 3: Detect outliers
            df = self.detect_outliers(df, threshold=3.0)

            # Step 4: Feature engineering
            df = self.feature_engineering(df)

            # Step 5: Encode categorical
            df = self.encode_categorical(df)

            # Note: Normalize pada akhir untuk avoid scaling date features
            # df = self.normalize_numeric_features(df)

            self.processing_stats['transformation_completed'] = True
            logger.info("✅ Transformation pipeline completed")
            return df

        except Exception as e:
            logger.error(f"❌ Error in transformation pipeline: {str(e)}")
            raise

    # ============ LOAD ============

    def get_summary_statistics(self, df: pd.DataFrame) -> Dict[str, Any]:
        """Generate summary statistics dari processed data"""
        stats = {
            'total_rows': len(df),
            'total_columns': len(df.columns),
            'numeric_columns': len(df.select_dtypes(include=[np.number]).columns),
            'categorical_columns': len(df.select_dtypes(include=['object']).columns),
            'missing_values': int(df.isnull().sum().sum()),
            'memory_usage_mb': df.memory_usage(deep=True).sum() / 1024**2,
            'columns': df.columns.tolist(),
            'data_types': df.dtypes.astype(str).to_dict(),
            'sample_rows': df.head(5).to_dict('records')
        }
        return stats

    # ============ MAIN PIPELINE ============

    async def process_file(self, file_content: bytes, filename: str) -> Tuple[bool, Dict[str, Any]]:
        """
        Main ETL pipeline
        Returns: (success, response_dict)
        """
        try:
            logger.info(f"📥 Starting ETL pipeline for {filename}")

            # Step 1: Extract
            df = await self.extract_file(file_content, filename)
            self.processing_stats['extracted_rows'] = len(df)

            # Step 2: Validate
            is_valid, errors, warnings = self.validate_data(df)
            if not is_valid:
                logger.error(f"❌ Validation failed: {errors}")
                return False, {
                    'status': 'failed',
                    'errors': errors,
                    'warnings': warnings
                }

            logger.info(f"✅ Validation passed ({len(warnings)} warnings)")

            # Step 3: Transform
            df = self.transform_pipeline(df)
            self.processed_data = df

            # Step 4: Get statistics
            summary_stats = self.get_summary_statistics(df)

            logger.info("✅ ETL pipeline completed successfully")

            return True, {
                'status': 'success',
                'filename': filename,
                'rows_processed': len(df),
                'columns': len(df.columns),
                'summary_stats': summary_stats,
                'processing_stats': self.processing_stats,
                'warnings': warnings,
                'timestamp': datetime.now().isoformat()
            }

        except Exception as e:
            logger.error(f"❌ ETL pipeline failed: {str(e)}")
            return False, {
                'status': 'failed',
                'error': str(e),
                'timestamp': datetime.now().isoformat()
            }

    def get_processed_data(self) -> pd.DataFrame:
        """Get processed dataframe"""
        return self.processed_data

    def get_processing_stats(self) -> Dict[str, Any]:
        """Get processing statistics"""
        return self.processing_stats


# Singleton instance
_etl_service = None


def get_etl_service() -> ETLService:
    """Get or create ETL service instance"""
    global _etl_service
    if _etl_service is None:
        _etl_service = ETLService()
    return _etl_service
