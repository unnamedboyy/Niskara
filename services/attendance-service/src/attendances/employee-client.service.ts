import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface EmployeeSummary {
  id: number;
  nik: string;
  fullName: string;
}

@Injectable()
export class EmployeeClient {
  private readonly baseUrl: string;
  private readonly key: string;

  constructor(config: ConfigService) {
    this.baseUrl =
      config.get<string>('EMPLOYEE_SERVICE_URL') ?? 'http://localhost:3002';
    this.key = config.get<string>('INTERNAL_API_KEY') ?? '';
  }

  private async get(path: string) {
    let res: Response;
    try {
      res = await fetch(`${this.baseUrl}${path}`, {
        headers: { 'x-internal-key': this.key },
      });
    } catch {
      throw new ServiceUnavailableException(
        'Employee Service tidak dapat dihubungi',
      );
    }
    if (!res.ok) {
      throw new ServiceUnavailableException('Employee Service error');
    }
    return res.json();
  }

  lookup(ids: number[]): Promise<EmployeeSummary[]> {
    if (ids.length === 0) return Promise.resolve([]);
    return this.get(`/internal/employees/lookup?ids=${ids.join(',')}`);
  }

  exists(id: number): Promise<{ exists: boolean; isActive: boolean }> {
    return this.get(`/internal/employees/${id}/exists`);
  }
}