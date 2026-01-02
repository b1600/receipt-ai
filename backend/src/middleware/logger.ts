import { Request, Response, NextFunction } from 'express';

/**
 * Request logging middleware
 * Logs all incoming requests with method, path, status, and response time
 */
export function requestLogger(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const startTime = Date.now();

  // Log request start
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${req.method} ${req.path}`);

  // Log request completion when response finishes
  res.on('finish', () => {
    const duration = Date.now() - startTime;
    const statusColor = getStatusColor(res.statusCode);
    
    console.log(
      `[${new Date().toISOString()}] ${req.method} ${req.path} ${statusColor}${res.statusCode}\x1b[0m ${duration}ms`
    );
  });

  next();
}

/**
 * Get ANSI color code for HTTP status code
 */
function getStatusColor(statusCode: number): string {
  if (statusCode >= 200 && statusCode < 300) {
    return '\x1b[32m'; // Green
  } else if (statusCode >= 300 && statusCode < 400) {
    return '\x1b[33m'; // Yellow
  } else if (statusCode >= 400 && statusCode < 500) {
    return '\x1b[31m'; // Red
  } else if (statusCode >= 500) {
    return '\x1b[35m'; // Magenta
  }
  return '\x1b[0m'; // Reset
}

/**
 * Development-only detailed request logger
 * Logs request body, query params, and headers (excluding sensitive data)
 */
export function detailedLogger(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  if (process.env.NODE_ENV === 'development') {
    console.log('Request Details:', {
      method: req.method,
      path: req.path,
      query: req.query,
      body: sanitizeBody(req.body),
      headers: sanitizeHeaders(req.headers),
    });
  }
  next();
}

/**
 * Remove sensitive data from request body
 */
function sanitizeBody(body: any): any {
  if (!body || typeof body !== 'object') {
    return body;
  }

  const sensitiveKeys = ['password', 'token', 'secret', 'apiKey', 'authorization'];
  const sanitized = { ...body };

  for (const key of sensitiveKeys) {
    if (key in sanitized) {
      sanitized[key] = '[REDACTED]';
    }
  }

  return sanitized;
}

/**
 * Remove sensitive data from headers
 */
function sanitizeHeaders(headers: any): any {
  const sensitiveHeaders = ['authorization', 'cookie', 'x-api-key'];
  const sanitized = { ...headers };

  for (const header of sensitiveHeaders) {
    const lowerHeader = header.toLowerCase();
    if (lowerHeader in sanitized) {
      sanitized[lowerHeader] = '[REDACTED]';
    }
  }

  return sanitized;
}

