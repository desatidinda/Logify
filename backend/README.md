# 🚀 Logify Backend - Complete Setup & Deployment Guide

## 📋 Quick Start (5 Minutes)

### 1. Clone & Setup
```bash
cd Logify/backend
cp .env.example .env
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
```

### 2. Run Server
```bash
uvicorn main:app --reload
```

### 3. Access API
- **Swagger UI:** http://localhost:8000/api/docs
- **ReDoc:** http://localhost:8000/api/redoc
- **Health Check:** http://localhost:8000/health

---

## 🔐 Authentication (Demo Users)

### Login via Swagger
1. Go to `/auth/login` endpoint in Swagger UI
2. Click "Try it out"
3. Enter credentials:

```json
{
  "username": "manager",
  "password": "manager123"
}
```

### Demo Credentials
| Username | Password | Role |
|----------|----------|------|
| manager | manager123 | Supply Chain Manager |
| analyst | analyst123 | Business Analyst |
| warehouse | warehouse123 | Warehouse Staff |
| admin | admin123 | Administrator |

### Get Token
```bash
curl -X POST http://localhost:8000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"manager","password":"manager123"}'
```

### Response
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer",
  "user": {
    "username": "manager",
    "email": "manager@logify.com",
    "full_name": "Supply Chain Manager",
    "role": "supply_chain_manager"
  }
}
```

---

## 📡 API Endpoints

### 1. Authentication (6 endpoints)
```
POST   /auth/login                  - User login
GET    /auth/me                     - Get current user
GET    /auth/verify                 - Verify token
GET    /auth/users                  - List demo users
GET    /auth/status                 - Service status
```

### 2. Data Management (5 endpoints)
```
POST   /api/v1/data/upload          - Upload & process file
GET    /api/v1/data/validate        - Validate data
GET    /api/v1/data/preview         - Preview data
GET    /api/v1/data/summary         - Data summary
POST   /api/v1/data/clear           - Clear data
```

### 3. Demand Prediction (4 endpoints)
```
GET    /api/v1/predict              - Get predictions
GET    /api/v1/predict/metrics      - Model metrics
POST   /api/v1/predict/train        - Train model
GET    /api/v1/predict/status       - Model status
```

### 4. Region Segmentation (5 endpoints)
```
GET    /api/v1/segment              - Get segments
GET    /api/v1/segment/analysis     - Segment analysis
GET    /api/v1/segment/profiles     - Cluster profiles
POST   /api/v1/segment/train        - Train model
GET    /api/v1/segment/status       - Model status
```

### 5. Market Basket Analysis (6 endpoints)
```
GET    /api/v1/apriori              - Association rules
GET    /api/v1/apriori/recommendations - Product recommendations
GET    /api/v1/apriori/bundles      - Product bundles
POST   /api/v1/apriori/config       - Update config
GET    /api/v1/apriori/status       - Service status
POST   /api/v1/apriori/cache/clear  - Clear cache
```

### 6. Generative Insights (4 endpoints)
```
GET    /api/v1/insight              - Get insights
POST   /api/v1/insight/regenerate   - Regenerate insights
GET    /api/v1/insight/status       - Service status
POST   /api/v1/insight/cache/clear  - Clear cache
```

### 7. Action Management (7 endpoints)
```
GET    /api/v1/action/recommendations - Pending recommendations
POST   /api/v1/action/approve         - Approve recommendation
POST   /api/v1/action/revise          - Revise recommendation
POST   /api/v1/action/reject          - Reject recommendation
GET    /api/v1/action/history         - Approval history
GET    /api/v1/action/instructions/{n} - Get distribution instruction
GET    /api/v1/action/status          - Service status
```

**TOTAL: 37 API ENDPOINTS**

---

## 🧪 Testing with Swagger UI

### Step 1: Login & Get Token
1. Open http://localhost:8000/api/docs
2. Scroll to `/auth/login` endpoint
3. Click "Try it out"
4. Enter: `{"username":"manager","password":"manager123"}`
5. Click "Execute" → Copy the `access_token`

### Step 2: Authorize All Endpoints
1. Click "Authorize" button (top right)
2. Paste token in "value" field: `Bearer <your-token>`
3. Click "Authorize"

### Step 3: Test Endpoints
1. Try `/api/v1/predict` (GET)
2. Try `/api/v1/segment` (GET)
3. Try `/api/v1/apriori` (GET)
4. Try `/api/v1/insight` (GET)
5. Try `/api/v1/action/recommendations` (GET)

---

## 🐳 Docker Deployment

### Local Development with Docker
```bash
# Build & run with Docker Compose
docker-compose up --build

# Backend running at http://localhost:8000
# Database at localhost:5432
```

### Production Docker Build
```bash
# Build image
docker build -t logify-backend:1.0 .

# Run container
docker run -p 8000:8000 \
  -e DATABASE_URL=postgresql://user:pass@host/logify \
  -e GEMINI_API_KEY=your-key \
  -e SECRET_KEY=your-secret \
  logify-backend:1.0
```

---

## 🚢 Deployment Options

### Option 1: Heroku (Recommended)
```bash
# Install Heroku CLI
brew install heroku

# Login
heroku login

# Create app
heroku create logify-backend-geraldo

# Set environment variables
heroku config:set GEMINI_API_KEY=your-key
heroku config:set DATABASE_URL=postgresql://...
heroku config:set SECRET_KEY=your-secret

# Deploy
git push heroku main

# View logs
heroku logs --tail
```

### Option 2: Railway
```bash
# Connect GitHub repo at railway.app
# Auto-deploys on push to main
# Add environment variables in Railway dashboard
```

### Option 3: AWS Lambda + RDS
```bash
# Package for AWS
pip install zappa
zappa init
zappa deploy production
zappa update production
```

---

## 📊 Testing Checklist

### Authentication Flow
- [ ] Login with manager credentials
- [ ] Get access token
- [ ] Verify token validity
- [ ] Access protected endpoints with token

### Data Pipeline
- [ ] Upload CSV file
- [ ] Validate data
- [ ] View data preview
- [ ] Check data summary

### Analytics Pipeline
- [ ] Get demand predictions
- [ ] View segmentation
- [ ] Get market basket rules
- [ ] Receive insights
- [ ] Approve recommendation

### Full Workflow
- [ ] Complete end-to-end from upload to approval
- [ ] Check audit trail
- [ ] Verify distribution instruction generated

---

## 🔍 Monitoring & Debugging

### Health Checks
```bash
curl http://localhost:8000/health
```

### Service Status
```bash
# Each service has /status endpoint
curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:8000/api/v1/predict/status
```

### Logs
```bash
# See server logs in terminal running `uvicorn main:app --reload`
# Check log level in config.py
```

---

## 📝 Configuration

### Environment Variables
Edit `.env`:
```
ENVIRONMENT=development
DEBUG=True
SECRET_KEY=your-secret-key-change-in-production
DATABASE_URL=postgresql://...
GEMINI_API_KEY=your-api-key
SUPABASE_URL=your-url
SUPABASE_KEY=your-key
```

### Update Defaults
Edit specific files:
- `config.py` - App configuration
- `services/ml_service.py` - ML model paths
- `services/auth_service.py` - Auth settings

---

## 🎯 Common API Requests

### Get Predictions
```bash
TOKEN="your-access-token"
curl -H "Authorization: Bearer $TOKEN" \
  "http://localhost:8000/api/v1/predict?horizon=30&region=Central"
```

### Get Segmentation
```bash
curl -H "Authorization: Bearer $TOKEN" \
  "http://localhost:8000/api/v1/segment"
```

### Get Insights
```bash
curl -H "Authorization: Bearer $TOKEN" \
  "http://localhost:8000/api/v1/insight"
```

### Approve Recommendation
```bash
curl -X POST \
  -H "Authorization: Bearer $TOKEN" \
  "http://localhost:8000/api/v1/action/approve?recommendation_id=REC-001"
```

---

## 🐛 Troubleshooting

### Port Already in Use
```bash
# Use different port
uvicorn main:app --port 8001
```

### Module Not Found
```bash
# Reinstall dependencies
pip install -r requirements.txt
```

### Authentication Fails
```bash
# Check token format
# Token should be: Bearer <actual-token-string>
# Not just <token>
```

### Database Connection
```bash
# Check DATABASE_URL in .env
# Verify database is running
# For local dev, use: postgresql://postgres:postgres@localhost/logify
```

---

## 📚 Documentation

- **Code:** Docstrings in all modules
- **API:** Auto-generated Swagger at `/api/docs`
- **Setup:** This README
- **Architecture:** See project PRD

---

## ✅ Ready for Testing!

```
Backend: ✅ Running
API Docs: ✅ Available
Authentication: ✅ Configured
Demo Users: ✅ Ready
Sample Data: ✅ Mock data available
```

**Next Step:** Open http://localhost:8000/api/docs and start testing! 🚀

