
export const notFound = (req, res) => {
  return res.status(404).json({
    success: false,
    message: "The requested API endpoint was not found.",
    path: req.originalUrl,
    method: req.method,
  });
};
