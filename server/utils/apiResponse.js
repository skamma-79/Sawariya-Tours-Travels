function sendSuccess(res, { statusCode = 200, data = null, message = 'OK', legacy = {} } = {}) {
  return res.status(statusCode).json({
    success: true,
    data,
    message,
    error: null,
    ...legacy
  });
}

module.exports = { sendSuccess };
