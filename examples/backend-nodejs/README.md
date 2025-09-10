# Hybrid Tracking Backend Example

This is a Node.js/Express backend integration example for the Hybrid Tracking library. It provides API endpoints to receive tracking data from the frontend and store it in MongoDB.

## Features

- **Tracking API**: Store tracking events and conversions
- **Analytics Reports**: Generate reports on traffic sources, detection methods, and conversions
- **MongoDB Integration**: Store tracking data with proper indexing
- **Security**: Rate limiting, CORS, and helmet for security headers
- **Attribution**: Track conversion attribution to original traffic sources

## Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment

Copy `.env.example` to `.env` and configure your settings:

```bash
cp .env.example .env
```

Edit `.env`:

```env
PORT=3001
MONGODB_URI=mongodb://localhost:27017/hybrid-tracking
ALLOWED_ORIGINS=http://localhost:3000,https://yourfrontend.com
```

### 3. Start MongoDB

Make sure MongoDB is running on your system. If using Docker:

```bash
docker run -d -p 27017:27017 --name mongodb mongo:latest
```

### 4. Start the Server

Development mode (with auto-restart):
```bash
npm run dev
```

Production mode:
```bash
npm start
```

## API Endpoints

### Tracking

#### POST /api/tracking
Track user events and traffic sources.

**Request Body:**
```json
{
  "utm_source": "facebook",
  "utm_medium": "social",
  "utm_campaign": "summer_sale",
  "tracking_type": "utm",
  "detection_method": "utm_parameters",
  "sessionId": "1699123456_abc123",
  "userId": "user_123",
  "page": "/",
  "eventType": "page_view",
  "url": "https://yoursite.com/",
  "user_agent": "Mozilla/5.0...",
  "timestamp": "2023-11-04T10:30:00.000Z"
}
```

**Response:**
```json
{
  "success": true,
  "trackingId": "654abc123def456789",
  "detectionInfo": {
    "source": "facebook",
    "method": "utm_parameters",
    "type": "utm"
  }
}
```

#### POST /api/tracking/conversion
Track conversion events with attribution.

**Request Body:**
```json
{
  "sessionId": "1699123456_abc123",
  "conversionType": "purchase",
  "conversionValue": 299.99,
  "page": "/checkout/success",
  "eventData": {
    "product": "premium_plan",
    "currency": "USD"
  }
}
```

**Response:**
```json
{
  "success": true,
  "conversionId": "654def456abc789123",
  "attribution": {
    "source": "facebook",
    "medium": "social",
    "campaign": "summer_sale"
  }
}
```

### Reports

#### GET /api/reports/sources
Get traffic sources performance report.

**Query Parameters:**
- `startDate`: ISO date string (optional)
- `endDate`: ISO date string (optional)
- `limit`: Number of results (default: 10)

**Example:**
```
GET /api/reports/sources?startDate=2023-11-01&endDate=2023-11-30&limit=20
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "source": "facebook",
      "medium": "social",
      "sessions": 1234,
      "events": 5678,
      "conversions": 89,
      "conversionValue": 26670,
      "conversionRate": 0.072
    }
  ]
}
```

#### GET /api/reports/detection-methods
Get detection methods accuracy report.

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "type": "utm",
      "method": "utm_parameters",
      "events": 5000,
      "sessions": 1000
    },
    {
      "type": "platform_detection",
      "method": "fbclid_parameter",
      "events": 3000,
      "sessions": 800
    }
  ]
}
```

#### GET /api/reports/conversions
Get conversions report by source and type.

**Query Parameters:**
- `startDate`: ISO date string (optional)
- `endDate`: ISO date string (optional)

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "source": "facebook",
      "conversionType": "purchase",
      "count": 45,
      "totalValue": 13497.55,
      "avgValue": 299.95
    }
  ]
}
```

### Utility

#### GET /health
Health check endpoint.

#### GET /
API documentation and available endpoints.

## Database Schema

### Tracking Collection

```javascript
{
  // UTM Parameters
  utm_source: String,
  utm_medium: String,
  utm_campaign: String,
  utm_term: String,
  utm_content: String,
  
  // Platform IDs
  fbclid: String,
  gclid: String,
  zarsrc: String,
  // ... other platform IDs
  
  // Detection metadata
  tracking_type: String, // 'utm', 'platform_detection', etc.
  detection_method: String,
  raw_referrer: String,
  user_agent_snippet: String,
  
  // Session & User
  sessionId: String,
  userId: String,
  
  // Event data
  page: String,
  eventType: String,
  eventData: Object,
  url: String,
  user_agent: String,
  
  // Analytics
  ip_address: String,
  country: String,
  
  // Conversion data
  converted: Boolean,
  conversionType: String,
  conversionValue: Number,
  
  // Timestamps
  timestamp: Date,
  createdAt: Date,
  updatedAt: Date
}
```

### Conversions Collection

```javascript
{
  sessionId: String,
  trackingId: ObjectId, // Reference to original tracking
  conversionType: String,
  conversionValue: Number,
  page: String,
  eventData: Object,
  
  // Attribution (copied from original tracking)
  utm_source: String,
  utm_medium: String,
  utm_campaign: String,
  tracking_type: String,
  detection_method: String,
  
  timestamp: Date,
  createdAt: Date,
  updatedAt: Date
}
```

## Security Features

- **Rate Limiting**: Prevents abuse with configurable limits
- **CORS**: Configurable allowed origins
- **Helmet**: Security headers
- **Input Validation**: Required field validation
- **Error Handling**: Proper error responses without exposing internals

## Integration with Frontend

Configure your frontend tracking library to use this backend:

```javascript
// React
<TrackingProvider apiEndpoint="http://localhost:3001/api/tracking">

// Vue
app.use(HybridTrackingPlugin, {
  apiEndpoint: 'http://localhost:3001/api/tracking'
});

// Vanilla JS
const tracker = new VanillaHybridTracker({
  apiEndpoint: 'http://localhost:3001/api/tracking'
});
```

## Deployment

### Docker

Create a `Dockerfile`:

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 3001
CMD ["node", "server.js"]
```

### Environment Variables for Production

```env
NODE_ENV=production
PORT=3001
MONGODB_URI=mongodb://your-mongodb-host:27017/hybrid-tracking
ALLOWED_ORIGINS=https://yourfrontend.com,https://www.yourfrontend.com
RATE_LIMIT_MAX_REQUESTS=500
```

## Monitoring

Consider adding:

- **Logging**: Winston or similar for structured logging
- **Metrics**: Prometheus metrics for monitoring
- **Health Checks**: More comprehensive health checks
- **Database Monitoring**: MongoDB monitoring and alerts

This backend example provides a solid foundation for production use with proper error handling, security, and scalability considerations.