"""
Logify Backend - Unit Tests
Testing for core services
Milestone 9: Testing & Documentation
"""

import pytest
from datetime import datetime
from services.etl_service import ETLService
from services.ml_service import DemandPredictionService, SegmentationService
from services.apriori_service import AprioriService
from services.auth_service import AuthService
import pandas as pd
import io


# ETL Service Tests
class TestETLService:
    """Test ETL pipeline service"""

    @pytest.fixture
    def etl_service(self):
        return ETLService()

    def test_extract_csv(self, etl_service):
        """Test CSV file extraction"""
        csv_content = b"col1,col2,col3\n1,2,3\n4,5,6"
        df = pd.read_csv(io.BytesIO(csv_content))
        assert len(df) == 2
        assert list(df.columns) == ['col1', 'col2', 'col3']

    def test_validate_data(self, etl_service):
        """Test data validation"""
        df = pd.DataFrame({'A': [1, 2, 3], 'B': [4, 5, 6]})
        is_valid, errors, warnings = etl_service.validate_data(df)
        assert is_valid == True
        assert len(errors) == 0

    def test_handle_missing_values(self, etl_service):
        """Test missing value imputation"""
        df = pd.DataFrame({'A': [1, 2, None, 4], 'B': [5, None, None, 8]})
        df_filled = etl_service.handle_missing_values(df)
        assert df_filled.isnull().sum().sum() == 0

    def test_detect_outliers(self, etl_service):
        """Test outlier detection"""
        df = pd.DataFrame({'A': [1, 2, 3, 4, 5, 100]})
        df_clipped = etl_service.detect_outliers(df, threshold=2.0)
        assert df_clipped['A'].max() < 100  # Outlier clipped


# ML Service Tests
class TestMLServices:
    """Test ML services"""

    @pytest.fixture
    def demand_service(self):
        return DemandPredictionService()

    @pytest.fixture
    def segment_service(self):
        return SegmentationService()

    def test_demand_prediction_mock(self, demand_service):
        """Test demand prediction with mock model"""
        import numpy as np
        X = pd.DataFrame(np.random.randn(10, 5))
        predictions = demand_service.model.predict(X)
        assert len(predictions) == 10
        assert all(10 <= p <= 100 for p in predictions)

    def test_segmentation_mock(self, segment_service):
        """Test segmentation with mock model"""
        import numpy as np
        X = pd.DataFrame(np.random.randn(4, 5))
        clusters = segment_service.model.predict(X)
        assert len(clusters) == 4
        assert all(0 <= c < 4 for c in clusters)


# Apriori Service Tests
class TestAprioriService:
    """Test Apriori service"""

    @pytest.fixture
    def apriori_service(self):
        return AprioriService()

    @pytest.mark.asyncio
    async def test_mine_rules(self, apriori_service):
        """Test association rule mining"""
        result = await apriori_service.mine_association_rules('Central')
        assert result['status'] == 'success'
        assert 'rules' in result
        assert 'metrics' in result

    @pytest.mark.asyncio
    async def test_bundling_suggestions(self, apriori_service):
        """Test bundling suggestions"""
        bundles = await apriori_service.get_bundling_suggestions('Central', top_n=3)
        assert len(bundles) <= 3
        assert all('bundle' in b for b in bundles)

    def test_parameter_update(self, apriori_service):
        """Test parameter updates"""
        apriori_service.update_parameters(min_support=0.1, min_confidence=0.5)
        assert apriori_service.default_min_support == 0.1
        assert apriori_service.default_min_confidence == 0.5


# Auth Service Tests
class TestAuthService:
    """Test authentication service"""

    @pytest.fixture
    def auth_service(self):
        return AuthService()

    @pytest.mark.asyncio
    async def test_authenticate_valid_user(self, auth_service):
        """Test authentication with valid credentials"""
        user = await auth_service.authenticate_user('manager', 'manager123')
        assert user is not None
        assert user['username'] == 'manager'
        assert user['role'] == 'supply_chain_manager'

    @pytest.mark.asyncio
    async def test_authenticate_invalid_user(self, auth_service):
        """Test authentication with invalid credentials"""
        user = await auth_service.authenticate_user('invalid', 'wrong')
        assert user is None

    def test_create_token(self, auth_service):
        """Test JWT token creation"""
        token = auth_service.create_access_token({"sub": "testuser"})
        assert isinstance(token, str)
        assert len(token) > 0

    def test_verify_token(self, auth_service):
        """Test JWT token verification"""
        token = auth_service.create_access_token({"sub": "testuser"})
        data = auth_service.verify_token(token)
        assert data is not None
        assert data['sub'] == 'testuser'

    def test_verify_invalid_token(self, auth_service):
        """Test verification of invalid token"""
        data = auth_service.verify_token("invalid.token.here")
        assert data is None


# Integration Tests
class TestIntegration:
    """Integration tests untuk full workflow"""

    @pytest.mark.asyncio
    async def test_full_workflow(self):
        """Test end-to-end workflow"""
        # 1. User authentication
        auth_service = AuthService()
        user = await auth_service.authenticate_user('manager', 'manager123')
        assert user is not None

        # 2. Token creation
        token = auth_service.create_access_token({"sub": user['username']})
        assert token is not None

        # 3. Token verification
        data = auth_service.verify_token(token)
        assert data is not None
        assert data['sub'] == user['username']


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
