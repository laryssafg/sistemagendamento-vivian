import { authService as firebaseAuthService } from './authService';
import { AdminUser } from '../types';

export const authService = {
  async login(email: string, pass: string): Promise<AdminUser> {
    return firebaseAuthService.login(email, pass);
  },

  async getCurrentUser(): Promise<AdminUser | null> {
    return new Promise((resolve) => {
      const unsubscribe = firebaseAuthService.onAuthStateChanged((user) => {
        unsubscribe();
        resolve(user);
      });
    });
  },

  async logout(): Promise<void> {
    return firebaseAuthService.logout();
  },
};
