const mongoose = require('mongoose');

async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.warn('MONGODB_URI not set. Server started without database connection.');
    return;
  }
  await mongoose.connect(uri);
  console.log('MongoDB Atlas connected');
}

module.exports = connectDB;
