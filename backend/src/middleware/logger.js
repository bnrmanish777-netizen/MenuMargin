/**
 * Lightweight request logger middleware.
 * Logs method, path, response status, and duration in ms.
 */
export const requestLogger = (req, res, next) => {
  const start = Date.now();
  const { method, originalUrl } = req;

  res.on('finish', () => {
    const duration = Date.now() - start;
    const status = res.statusCode;
    const color =
      status >= 500 ? '🔴' : status >= 400 ? '🟡' : status >= 300 ? '🔵' : '🟢';

    if (process.env.NODE_ENV !== 'test') {
      console.log(
        `${color} [${new Date().toISOString()}] ${method} ${originalUrl} -> ${status} (${duration}ms)`
      );
    }
  });

  next();
};

