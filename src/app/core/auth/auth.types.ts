import { Permission } from './permissions';

export interface AuthUser {
  id?: string;
  email?: string;
  role?: string;
  permissions?: Permission[];
  profile?: {
    firstName?: string;
    lastName?: string;
    phone?: string;
  };
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface LoginResponse {
  accessToken?: string;
  refreshToken?: string;
  user?: AuthUser;
}
