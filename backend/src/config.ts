import { existsSync } from 'node:fs';

export type AppConfig = {
  port: number;
  mongodbUri: string;
  jwtSecret: string;
  jwtExpiresIn: string;
  clientOrigin: string;
  adminEmail: string;
  adminPassword: string;
};

function required(name: string): string {
  const value = process.env[name];
  if (value === undefined || value.trim() === '') {
    throw new Error(`${name} is required`);
  }
  return value;
}

export function loadEnv(): void {
  if (existsSync('.env')) {
    process.loadEnvFile('.env');
  }
}

export function readConfig(): AppConfig {
  const port = Number(required('PORT'));
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be a whole number from 1 to 65535');
  }

  return {
    port,
    mongodbUri: required('MONGODB_URI'),
    jwtSecret: required('JWT_SECRET'),
    jwtExpiresIn: required('JWT_EXPIRES_IN'),
    clientOrigin: required('CLIENT_ORIGIN'),
    adminEmail: required('ADMIN_EMAIL'),
    adminPassword: required('ADMIN_PASSWORD'),
  };
}

export function readJwtConfig(): { jwtSecret: string; jwtExpiresIn: string } {
  return {
    jwtSecret: required('JWT_SECRET'),
    jwtExpiresIn: required('JWT_EXPIRES_IN'),
  };
}

export function allowsOrigin(origin: string | undefined): boolean {
  if (origin === undefined) {
    return true;
  }

  return origin === process.env.CLIENT_ORIGIN;
}
