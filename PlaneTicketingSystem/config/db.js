const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

let mongoServer;

const connectDB = async () => {
  let mongoURI = process.env.MONGO_URI;

  if (!mongoURI) {
    console.log('No MONGO_URI environment variable detected. Spinning up in-memory MongoDB database...');
    try {
      mongoServer = await MongoMemoryServer.create({ replSet: { dbName: "planeticketing" } });
      mongoURI = mongoServer.getUri();
      console.log('In-memory MongoDB started at:', mongoURI);
    } catch (err) {
      console.error('Failed to start in-memory MongoDB server:', err);
      process.exit(1);
    }
  }

  try {
    await mongoose.connect(mongoURI, {
      serverSelectionTimeoutMS: 15000, // Timeout after 15 seconds
    });
    console.log('MongoDB connected successfully');
  }
  catch (err) {
    console.error('Error connecting to MongoDB:', err);
    process.exit(1);
  }
};

module.exports = connectDB;