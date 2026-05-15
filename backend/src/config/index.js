const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '../../.env') });

module.exports = {
  port: process.env.PORT || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGODB_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpire: process.env.JWT_EXPIRE || '7d',
  openrouterApiKey: process.env.OPENROUTER_API_KEY,
  pythonMicroserviceUrl:
    process.env.PYTHON_MICROSERVICE_URL || 'http://localhost:5001',
  corsOrigin:
    process.env.CORS_ORIGIN || 'http://localhost:5173',
  maxFileSize:
    parseInt(process.env.MAX_FILE_SIZE) || 52428800,
  uploadPath:
    process.env.UPLOAD_PATH || './uploads',
};