import { TestBed } from '@angular/core/testing';
import { AuthService } from './auth.service';
import { ApiService } from './api.service';

describe('AuthService', () => {
  let service: AuthService;
  let apiSpy: jasmine.SpyObj<ApiService>;
  let localStorageSpy: { [key: string]: string };

  beforeEach(() => {
    apiSpy = jasmine.createSpyObj('ApiService', ['authGoogle', 'getCurrentUser', 'clearAuthToken']);

    localStorageSpy = {};
    spyOn(localStorage, 'getItem').and.callFake((key: string) => localStorageSpy[key] ?? null);
    spyOn(localStorage, 'setItem').and.callFake((key: string, value: string) => { localStorageSpy[key] = value; });
    spyOn(localStorage, 'removeItem').and.callFake((key: string) => { delete localStorageSpy[key]; });

    TestBed.configureTestingModule({
      providers: [
        AuthService,
        { provide: ApiService, useValue: apiSpy },
      ],
    });

    service = TestBed.inject(AuthService);
  });

  afterEach(() => {
    localStorageSpy = {};
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('getToken', () => {
    it('should return null if no token stored', () => {
      expect(service.getToken()).toBeNull();
    });

    it('should return null for "undefined" string', () => {
      localStorageSpy['access_token'] = 'undefined';
      expect(service.getToken()).toBeNull();
    });

    it('should return null for "null" string', () => {
      localStorageSpy['access_token'] = 'null';
      expect(service.getToken()).toBeNull();
    });

    it('should return valid token', () => {
      localStorageSpy['access_token'] = 'real-token';
      expect(service.getToken()).toBe('real-token');
    });
  });

  describe('isAuthenticated', () => {
    it('should return false if no token', () => {
      expect(service.isAuthenticated()).toBeFalse();
    });

    it('should return true if valid token exists', () => {
      localStorageSpy['access_token'] = 'valid-token';
      expect(service.isAuthenticated()).toBeTrue();
    });

    it('should return false for "undefined" token', () => {
      localStorageSpy['access_token'] = 'undefined';
      expect(service.isAuthenticated()).toBeFalse();
    });
  });

  describe('loginWithGoogle', () => {
    it('should store token and load user data on success', async () => {
      apiSpy.authGoogle.and.resolveTo({ access_token: 'google-token-123' });
      apiSpy.getCurrentUser.and.resolveTo({ username: 'guser', role: 'user' });

      await service.loginWithGoogle('id-token-abc');

      expect(localStorageSpy['access_token']).toBe('google-token-123');
      expect(apiSpy.getCurrentUser).toHaveBeenCalled();
    });

    it('should throw if no access_token in response', async () => {
      apiSpy.authGoogle.and.resolveTo({});

      try {
        await service.loginWithGoogle('bad-token');
        fail('Should have thrown');
      } catch (error: any) {
        expect(error.message).toContain('No se recibió token de Google');
      }
    });
  });

  describe('logout', () => {
    it('should remove all localStorage keys', () => {
      localStorageSpy['access_token'] = 'tok';
      localStorageSpy['username'] = 'user';
      localStorageSpy['role'] = 'admin';
      localStorageSpy['servicio_id'] = '1';
      localStorageSpy['subId'] = '2';

      service.logout();

      expect(localStorage.removeItem).toHaveBeenCalledWith('access_token');
      expect(localStorage.removeItem).toHaveBeenCalledWith('username');
      expect(localStorage.removeItem).toHaveBeenCalledWith('role');
      expect(localStorage.removeItem).toHaveBeenCalledWith('servicio_id');
      expect(localStorage.removeItem).toHaveBeenCalledWith('subId');
    });

    it('should call clearAuthToken on ApiService', () => {
      service.logout();
      expect(apiSpy.clearAuthToken).toHaveBeenCalled();
    });
  });
});
