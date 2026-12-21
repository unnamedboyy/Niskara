import {
  HttpException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class AuthClient {
  private readonly baseUrl: string;
  private readonly key: string;

  constructor(config: ConfigService) {
    this.baseUrl = config.get<string>('AUTH_SERVICE_URL') ?? 'http://localhost:3001';
    this.key = config.get<string>('INTERNAL_API_KEY') ?? '';
  }

  private async request(method: string, path: string, body?: unknown) {
    let res: Response;
    try {
      res = await fetch(`${this.baseUrl}${path}`, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'x-internal-key': this.key,
        },
        body: body ? JSON.stringify(body) : undefined,
      });
    } catch {
      throw new ServiceUnavailableException('Auth Service tidak dapat dihubungi');
    }

    const data: any = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new HttpException(data?.message ?? 'Auth Service error', res.status);
    }
    return data;
  }

  createUser(data: { email: string; password: string; employeeId: number }) {
    return this.request('POST', '/internal/users', data);
  }

  setActive(employeeId: number, isActive: boolean) {
    return this.request('PATCH', `/internal/users/employee/${employeeId}/active`, {
      isActive,
    });
  }

  updateEmail(employeeId: number, email: string) {
    return this.request('PATCH', `/internal/users/employee/${employeeId}/email`, {
      email,
    });
  }

  deleteByEmployee(employeeId: number) {
    return this.request('DELETE', `/internal/users/employee/${employeeId}`);
  }
}