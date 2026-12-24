
export const errorHandler = (error, req, res, next) => {
  // If headers have already been sent, delegate to Express
  if (res.headersSent) {
    return next(error);
  }

  // Invalid JSON request
  if (
    error instanceof SyntaxError &&
    error.status === 400 &&
    Object.hasOwn(error, "body")
  ) {
    return res.status(400).json({
      success: false,
      message: "Invalid JSON format in request body.",
    });
  }

  // Mongoose validation errors
  if (error.name === "ValidationError") {
    const errors = Object.values(error.errors).map(
      (item) => item.message
    );

    return res.status(400).json({
      success: false,
      message: "Please check the submitted information.",
      errors,
    });
  }

  // Invalid MongoDB document ID
  if (error.name === "CastError") {
    return res.status(400).json({
      success: false,
      message: "Invalid document identifier.",
    });
  }

  // Duplicate database values
  if (error.code === 11000) {
    return res.status(409).json({
      success: false,
      message: "This information already exists.",
    });
  }

  // Log unexpected errors on the server
  console.error("Application error:", error);

  return res.status(500).json({
    success: false,
    message: "An unexpected server error occurred.",
  });
};
