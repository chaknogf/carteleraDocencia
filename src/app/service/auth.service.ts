import { Injectable } from '@angular/core';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly TOKEN_KEY = 'access_token';

  constructor(private api: ApiService) { }

  // 🔹 Iniciar sesión con Google
  async loginWithGoogle(id_token: string): Promise<void> {
    const response = await this.api.authGoogle(id_token);
    const token = response?.access_token;
    if (!token) {
      throw new Error('No se recibió token de Google.');
    }
    localStorage.setItem(this.TOKEN_KEY, token);
    await this.api.getCurrentUser();
  }

  // 🔹 Obtener token actual
  getToken(): string | null {
    const token = localStorage.getItem(this.TOKEN_KEY);
    if (!token || token === 'undefined' || token === 'null') return null;
    return token;
  }

  // 🔹 Verificar si hay sesión activa
  isAuthenticated(): boolean {
    return !!this.getToken();
  }

  // 🔹 Cerrar sesión
  logout(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem('username');
    localStorage.removeItem('role');
    localStorage.removeItem('servicio_id');
    localStorage.removeItem('subId');
    this.api.clearAuthToken();
  }
}
