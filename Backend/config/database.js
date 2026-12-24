
import mongoose from "mongoose";

export async function connectDatabase() {
  const databaseUrl = process.env.MONGODB_URI;

  if (!databaseUrl) {
    throw new Error(
      "MONGODB_URI is not configured. Please check your .env file."
    );
  }

  try {
    await mongoose.connect(databaseUrl, {
      serverSelectionTimeoutMS: 10000,
    });

    console.log("MongoDB connection established.");

    return mongoose.connection;
  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
    throw error;
  }
}
