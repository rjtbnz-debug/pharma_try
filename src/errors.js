class AppError extends Error {
  constructor(message, statusCode = 500, details) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.details = details;
  }
}

const errorHandler = (err, req, res, _next) => {
  const statusCode = err.statusCode || 500;
  const response = {
    message: err.message || 'Internal Server Error'
  };

  if (err.details) {
    response.details = err.details;
  }

  res.status(statusCode).json({ error: response });
};

module.exports = {
  AppError,
  errorHandler
};
