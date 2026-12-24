
import "dotenv/config";

import express from "express";
import cors from "cors";

import { connectDatabase } from "./config/database.js";

import authRoutes from "./routes/auth.js";
import taskRoutes from "./routes/tasks.js";

import { notFound } from "./middleware/notFound.js";
import { errorHandler } from "./middleware/errorHandler.js";

const app = express();

const PORT = Number(process.env.PORT) || 3000;

app.disable("x-powered-by");

// Configure CORS
const allowedOrigin =
  process.env.CLIENT_URL || "http://localhost:5173";

app.use(
  cors({
    origin: allowedOrigin,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// Parse JSON request bodies
app.use(
  express.json({
    limit: "100kb",
  })
);

// API welcome route
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Welcome to the Collaborative To-Do API.",
  });
});

// Health check
app.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Server is healthy.",
  });
});

// Application routes
app.use("/api/auth", authRoutes);
app.use("/api/tasks", taskRoutes);

// Handle unknown endpoints
app.use(notFound);

// Centralized error handling
app.use(errorHandler);

// Start application
async function startApplication() {
  try {
    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is not configured.");
    }

    if (!process.env.MONGODB_URI) {
      throw new Error("MONGODB_URI is not configured.");
    }

    await connectDatabase();

    const httpServer = app.listen(PORT, () => {
      console.log(`Server is running at http://localhost:${PORT}`);
      console.log("Database connection established.");
    });

    // Handle unexpected server errors
    httpServer.on("error", (error) => {
      console.error("HTTP server error:", error.message);
      process.exit(1);
    });

  } catch (error) {
    console.error("Unable to start application:", error.message);
    process.exit(1);
  }
}

startApplication();

export default app;
