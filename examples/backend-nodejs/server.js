const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3001;

// Security middleware
app.use(helmet());
app.use(cors({
  origin: true, // Allow all origins for development
  credentials: true
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000, // limit each IP to 1000 requests per windowMs
  message: 'Too many requests from this IP, please try again later.'
});
app.use(limiter);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// MongoDB connection
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/hybrid-tracking';

mongoose.connect(MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
}).then(() => {
  console.log('Connected to MongoDB');
}).catch((error) => {
  console.error('MongoDB connection error:', error);
});

// Tracking Schema
const trackingSchema = new mongoose.Schema({
  // UTM Parameters
  utm_source: { type: String, required: true },
  utm_medium: { type: String, required: true },
  utm_campaign: { type: String, default: null },
  utm_term: { type: String, default: null },
  utm_content: { type: String, default: null },

  // Platform-specific IDs
  fbclid: { type: String, default: null },
  gclid: { type: String, default: null },
  zarsrc: { type: String, default: null },
  zatype: { type: String, default: null },
  igshid: { type: String, default: null },
  ttclid: { type: String, default: null },

  // Detection metadata
  tracking_type: {
    type: String,
    enum: ['utm', 'platform_detection', 'browser_detection', 'referrer_detection', 'direct'],
    required: true
  },
  detection_method: { type: String, required: true },
  raw_referrer: { type: String, default: null },
  user_agent_snippet: { type: String, default: null },

  // User & Session
  sessionId: { type: String, required: true },
  userId: { type: String, default: null },

  // Event Data
  page: { type: String, required: true },
  eventType: { type: String, required: true },
  eventData: { type: mongoose.Schema.Types.Mixed, default: {} },
  url: { type: String, required: true },
  user_agent: { type: String, required: true },

  // IP and location (for analytics)
  ip_address: { type: String },
  country: { type: String },

  // Conversion data
  converted: { type: Boolean, default: false },
  conversionType: { type: String, default: null },
  conversionValue: { type: Number, default: 0 },

  // Timestamps
  timestamp: { type: Date, default: Date.now },

  // SDK metadata
  _version: { type: String },
  _sdk: { type: String }
}, {
  timestamps: true,
  collection: 'user_tracking'
});

// Indexes for better performance
trackingSchema.index({ sessionId: 1 });
trackingSchema.index({ userId: 1 });
trackingSchema.index({ utm_source: 1, utm_medium: 1 });
trackingSchema.index({ timestamp: -1 });
trackingSchema.index({ tracking_type: 1 });

const Tracking = mongoose.model('Tracking', trackingSchema);

// Conversion Schema
const conversionSchema = new mongoose.Schema({
  sessionId: { type: String, required: true },
  trackingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tracking' },
  conversionType: { type: String, required: true },
  conversionValue: { type: Number, default: 0 },
  page: { type: String, required: true },
  eventData: { type: mongoose.Schema.Types.Mixed, default: {} },

  // Attribution data (copied from original tracking)
  utm_source: String,
  utm_medium: String,
  utm_campaign: String,
  tracking_type: String,
  detection_method: String,

  timestamp: { type: Date, default: Date.now }
}, {
  timestamps: true,
  collection: 'conversions'
});

const Conversion = mongoose.model('Conversion', conversionSchema);

// Helper function to get client IP
function getClientIP(req) {
  return req.headers['x-forwarded-for'] ||
    req.connection.remoteAddress ||
    req.socket.remoteAddress ||
    (req.connection.socket ? req.connection.socket.remoteAddress : null);
}

// POST /api/tracking - Main tracking endpoint
app.post('/api/tracking', async (req, res) => {
  try {
    const trackingData = {
      ...req.body,
      ip_address: getClientIP(req),
      timestamp: new Date(req.body.timestamp || Date.now())
    };

    // Validate required fields
    const requiredFields = ['sessionId', 'eventType', 'utm_source', 'utm_medium', 'tracking_type', 'detection_method'];
    for (const field of requiredFields) {
      if (!trackingData[field]) {
        return res.status(400).json({
          success: false,
          error: `Missing required field: ${field}`
        });
      }
    }

    // Save tracking data
    const tracking = new Tracking(trackingData);
    const savedTracking = await tracking.save();

    console.log(`[TRACKING] ${trackingData.eventType} - ${trackingData.utm_source}/${trackingData.utm_medium} - Session: ${trackingData.sessionId}`);

    res.json({
      success: true,
      trackingId: savedTracking._id,
      detectionInfo: {
        source: trackingData.utm_source,
        method: trackingData.detection_method,
        type: trackingData.tracking_type
      }
    });

  } catch (error) {
    console.error('Tracking error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

// POST /api/tracking/conversion - Conversion tracking endpoint
app.post('/api/tracking/conversion', async (req, res) => {
  try {
    const { sessionId, conversionType, conversionValue, page, eventData } = req.body;

    if (!sessionId || !conversionType) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: sessionId, conversionType'
      });
    }

    // Find the original tracking data for attribution
    const originalTracking = await Tracking.findOne({ sessionId }).sort({ timestamp: 1 });

    if (!originalTracking) {
      return res.status(404).json({
        success: false,
        error: 'Original tracking data not found for session'
      });
    }

    // Create conversion record
    const conversion = new Conversion({
      sessionId,
      trackingId: originalTracking._id,
      conversionType,
      conversionValue: conversionValue || 0,
      page,
      eventData,
      // Copy attribution data
      utm_source: originalTracking.utm_source,
      utm_medium: originalTracking.utm_medium,
      utm_campaign: originalTracking.utm_campaign,
      tracking_type: originalTracking.tracking_type,
      detection_method: originalTracking.detection_method
    });

    const savedConversion = await conversion.save();

    // Update original tracking record
    await Tracking.findByIdAndUpdate(originalTracking._id, {
      converted: true,
      conversionType,
      conversionValue: conversionValue || 0
    });

    console.log(`[CONVERSION] ${conversionType} - Value: ${conversionValue} - Session: ${sessionId}`);

    res.json({
      success: true,
      conversionId: savedConversion._id,
      attribution: {
        source: originalTracking.utm_source,
        medium: originalTracking.utm_medium,
        campaign: originalTracking.utm_campaign
      }
    });

  } catch (error) {
    console.error('Conversion tracking error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

// GET /api/reports/sources - Traffic sources report
app.get('/api/reports/sources', async (req, res) => {
  try {
    const { startDate, endDate, limit = 10 } = req.query;

    const matchConditions = {};
    if (startDate && endDate) {
      matchConditions.timestamp = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    const sourcesReport = await Tracking.aggregate([
      { $match: matchConditions },
      {
        $group: {
          _id: {
            source: '$utm_source',
            medium: '$utm_medium'
          },
          sessions: { $addToSet: '$sessionId' },
          events: { $sum: 1 },
          conversions: {
            $sum: { $cond: [{ $eq: ['$converted', true] }, 1, 0] }
          },
          conversionValue: {
            $sum: { $cond: [{ $eq: ['$converted', true] }, '$conversionValue', 0] }
          }
        }
      },
      {
        $project: {
          source: '$_id.source',
          medium: '$_id.medium',
          sessions: { $size: '$sessions' },
          events: 1,
          conversions: 1,
          conversionValue: 1,
          conversionRate: {
            $cond: [
              { $gt: [{ $size: '$sessions' }, 0] },
              { $divide: ['$conversions', { $size: '$sessions' }] },
              0
            ]
          }
        }
      },
      { $sort: { sessions: -1 } },
      { $limit: parseInt(limit) }
    ]);

    res.json({
      success: true,
      data: sourcesReport
    });

  } catch (error) {
    console.error('Sources report error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

// GET /api/reports/detection-methods - Detection methods report
app.get('/api/reports/detection-methods', async (req, res) => {
  try {
    const detectionReport = await Tracking.aggregate([
      {
        $group: {
          _id: {
            type: '$tracking_type',
            method: '$detection_method'
          },
          count: { $sum: 1 },
          sessions: { $addToSet: '$sessionId' }
        }
      },
      {
        $project: {
          type: '$_id.type',
          method: '$_id.method',
          events: '$count',
          sessions: { $size: '$sessions' }
        }
      },
      { $sort: { events: -1 } }
    ]);

    res.json({
      success: true,
      data: detectionReport
    });

  } catch (error) {
    console.error('Detection methods report error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

// GET /api/reports/conversions - Conversions report
app.get('/api/reports/conversions', async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    const matchConditions = {};
    if (startDate && endDate) {
      matchConditions.timestamp = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    const conversionsReport = await Conversion.aggregate([
      { $match: matchConditions },
      {
        $group: {
          _id: {
            source: '$utm_source',
            conversionType: '$conversionType'
          },
          count: { $sum: 1 },
          totalValue: { $sum: '$conversionValue' },
          avgValue: { $avg: '$conversionValue' }
        }
      },
      {
        $project: {
          source: '$_id.source',
          conversionType: '$_id.conversionType',
          count: 1,
          totalValue: 1,
          avgValue: 1
        }
      },
      { $sort: { totalValue: -1 } }
    ]);

    res.json({
      success: true,
      data: conversionsReport
    });

  } catch (error) {
    console.error('Conversions report error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// Root endpoint with API documentation
app.get('/', (req, res) => {
  res.json({
    name: 'Hybrid Tracking API',
    version: '1.0.0',
    endpoints: {
      'POST /api/tracking': 'Track events',
      'POST /api/tracking/conversion': 'Track conversions',
      'GET /api/reports/sources': 'Traffic sources report',
      'GET /api/reports/detection-methods': 'Detection methods report',
      'GET /api/reports/conversions': 'Conversions report',
      'GET /health': 'Health check'
    },
    documentation: 'https://github.com/yourcompany/hybrid-tracking'
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    success: false,
    error: 'Internal server error'
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint not found'
  });
});

app.listen(PORT, () => {
  console.log(`Hybrid Tracking API server running on port ${PORT}`);
  console.log(`MongoDB URI: ${MONGODB_URI}`);
});