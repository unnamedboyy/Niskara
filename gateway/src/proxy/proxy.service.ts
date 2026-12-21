import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';
import { createProxyMiddleware } from 'http-proxy-middleware';

export type Target = 'auth' | 'employee' | 'attendance';

@Injectable()
export class ProxyService {
  private readonly key: string;
  private readonly proxies: Record<Target, ReturnType<typeof createProxyMiddleware>>;

  constructor(config: ConfigService) {
    this.key = config.get<string>('INTERNAL_API_KEY') ?? '';

    const make = (target: string) =>
      createProxyMiddleware({
        target,
        changeOrigin: true,
        on: {
          error: (_err, _req, res: any) => {
            if (res && typeof res.writeHead === 'function' && !res.headersSent) {
              res.writeHead(503, { 'Content-Type': 'application/json' });
              res.end(
                JSON.stringify({
                  statusCode: 503,
                  message: 'Layanan tidak dapat dihubungi',
                }),
              );
            }
          },
        },
      });

    this.proxies = {
      auth: make(config.get<string>('AUTH_SERVICE_URL') ?? 'http://localhost:3001'),
      employee: make(config.get<string>('EMPLOYEE_SERVICE_URL') ?? 'http://localhost:3002'),
      attendance: make(config.get<string>('ATTENDANCE_SERVICE_URL') ?? 'http://localhost:3003'),
    };
  }

  forward(target: Target, req: Request, res: Response) {
    const user = (req as any).user;

    delete req.headers['authorization'];
    delete req.headers['x-user-employee-id'];
    req.headers['x-internal-key'] = this.key;
    if (user?.employeeId != null) {
      req.headers['x-user-employee-id'] = String(user.employeeId);
    }

    return this.proxies[target](req, res, (err?: unknown) => {
      if (err && !res.headersSent) {
        res.status(502).json({ statusCode: 502, message: 'Gateway error' });
      }
    });
  }
}