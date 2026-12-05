export interface AuthUser {
  id: string;
  email: string;
  createdAt?: string;
}

export interface LoginApiResponse {
  message: string;
  data: {
    user: AuthUser;
    accessToken: string;
    refreshToken: string;
  };
}

export interface RegisterApiResponse {
  message: string;
  user: AuthUser;
}

export interface CurrentUserApiResponse {
  user: AuthUser;
}
