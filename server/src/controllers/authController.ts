import { Request, Response, NextFunction } from 'express';
import * as authService from '../services/authService.js';
import {
  clearAuthCookies,
  REFRESH_TOKEN_COOKIE,
  setAuthCookies,
} from '../utils/jwt.js';

export async function register(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { user, tokens } = await authService.registerUser(req.body);
    setAuthCookies(res, tokens.accessToken, tokens.refreshToken);
    res.status(201).json({ success: true, data: { user } });
  } catch (err) {
    next(err);
  }
}

export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { user, tokens } = await authService.loginUser(req.body);
    setAuthCookies(res, tokens.accessToken, tokens.refreshToken);
    res.status(200).json({ success: true, data: { user } });
  } catch (err) {
    next(err);
  }
}

export async function refresh(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const rawRefresh = req.cookies?.[REFRESH_TOKEN_COOKIE] as string | undefined;
    const { user, tokens } = await authService.rotateRefreshToken(rawRefresh);
    setAuthCookies(res, tokens.accessToken, tokens.refreshToken);
    res.status(200).json({ success: true, data: { user } });
  } catch (err) {
    clearAuthCookies(res);
    next(err);
  }
}

export async function logout(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const rawRefresh = req.cookies?.[REFRESH_TOKEN_COOKIE] as string | undefined;
    await authService.revokeRefreshToken(rawRefresh);
    clearAuthCookies(res);
    res.status(200).json({ success: true, data: { message: 'Logged out successfully' } });
  } catch (err) {
    next(err);
  }
}

export async function me(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = await authService.getCurrentUser(req.user!.id);
    res.status(200).json({ success: true, data: { user } });
  } catch (err) {
    next(err);
  }
}
