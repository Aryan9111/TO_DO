
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

import User from "../models/User.js";

export const protect = async (req, res, next) => {
  try {
    const secret = process.env.JWT_SECRET;

    // Verify that the server has a JWT secret
    if (!secret) {
      console.error("JWT_SECRET is not configured.");

      return res.status(500).json({
        success: false,
        message: "Authentication service is unavailable.",
      });
    }

    // Read the authorization header
    const authorization = req.headers.authorization;

    if (!authorization || !authorization.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Authentication is required to access this resource.",
      });
    }

    // Extract the token
    const token = authorization.substring(7).trim();

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "No authentication token was provided.",
      });
    }

    // Verify and decode the JWT
    const decoded = jwt.verify(token, secret);

    // Check the user ID stored inside the token
    if (
      typeof decoded === "string" ||
      !mongoose.isValidObjectId(decoded.id)
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication token.",
      });
    }

    // Find the corresponding account
    const user = await User.findById(decoded.id);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "The authenticated account no longer exists.",
      });
    }

    // Attach the authenticated user to the request
    req.user = user;

    next();

  } catch (error) {
    if (
      error.name === "JsonWebTokenError" ||
      error.name === "TokenExpiredError" ||
      error.name === "NotBeforeError"
    ) {
      return res.status(401).json({
        success: false,
        message: "Your session is invalid or has expired. Please log in again.",
      });
    }

    console.error("Authentication middleware error:", error);

    return res.status(500).json({
      success: false,
      message: "An error occurred while checking authentication.",
    });
  }
};
