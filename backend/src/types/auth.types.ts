import { Role } from '@prisma/client';

export interface AccessTokenPayload {
  sub: string;
  email: string;
  globalRole: Role;
  firstName: string;
  lastName: string;
  type: 'access';
}

export interface RefreshTokenPayload {
  sub: string;
  tokenId: string;
  type: 'refresh';
}

export interface AuthTokensResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: string;
}
