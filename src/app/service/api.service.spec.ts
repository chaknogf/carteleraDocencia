import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { ApiService } from './api.service';
import { environment as prodEnvironment } from '../../environments/environment.prod';

describe('ApiService', () => {
  let service: ApiService;
  let routerSpy: jasmine.SpyObj<Router>;
  let localStorageData: { [key: string]: any };

  beforeEach(() => {
    routerSpy = jasmine.createSpyObj('Router', ['navigate', 'navigateByUrl']);

    localStorageData = {};
    spyOn(localStorage, 'getItem').and.callFake((key: string) => localStorageData[key] ?? null);
    spyOn(localStorage, 'setItem').and.callFake((key: string, value: string) => { localStorageData[key] = value; });
    spyOn(localStorage, 'removeItem').and.callFake((key: string) => { delete localStorageData[key]; });
    spyOn(console, 'error');

    TestBed.configureTestingModule({
      providers: [
        ApiService,
        { provide: Router, useValue: routerSpy },
      ],
    });

    service = TestBed.inject(ApiService);
  });

  afterEach(() => {
    localStorageData = {};
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('getCurrentUser', () => {
    it('should throw if no token in localStorage', async () => {
      try {
        await service.getCurrentUser();
        fail('Should have thrown');
      } catch (error: any) {
        expect(error.message).toContain('No estás autenticado');
      }
    });
  });

  describe('logOut', () => {
    it('should remove all localStorage keys', () => {
      localStorageData['access_token'] = 'tok';
      localStorageData['username'] = 'user';
      localStorageData['role'] = 'admin';
      localStorageData['servicio_id'] = '1';
      localStorageData['subId'] = '2';

      try { service.logOut(); } catch {}

      expect(localStorage.removeItem).toHaveBeenCalledWith('access_token');
      expect(localStorage.removeItem).toHaveBeenCalledWith('username');
      expect(localStorage.removeItem).toHaveBeenCalledWith('role');
      expect(localStorage.removeItem).toHaveBeenCalledWith('servicio_id');
      expect(localStorage.removeItem).toHaveBeenCalledWith('subId');
    });

    it('should clear the auth header', () => {
      service.setAuthToken('test-token');
      try { service.logOut(); } catch {}
      expect(service['api'].defaults.headers.common['Authorization']).toBeUndefined();
    });
  });

  describe('setAuthToken / clearAuthToken', () => {
    it('should set the Authorization header', () => {
      service.setAuthToken('my-token');
      expect(service['api'].defaults.headers.common['Authorization']).toBe('Bearer my-token');
    });

    it('should clear the Authorization header', () => {
      service.setAuthToken('my-token');
      service.clearAuthToken();
      expect(service['api'].defaults.headers.common['Authorization']).toBeUndefined();
    });
  });

  describe('login', () => {
    it('should store token and call getCurrentUser on success', async () => {
      const mockPost = jasmine.createSpy().and.resolveTo({
        data: { access_token: 'test-token-123' }
      });
      const mockGet = jasmine.createSpy().and.resolveTo({
        data: { username: 'admin', role: 'admin', servicio_id: 1 }
      });

      service['api'] = {
        post: mockPost,
        get: mockGet,
        defaults: { headers: { common: {} } },
        interceptors: { request: { use: jasmine.createSpy() } },
      } as any;

      await service.login('admin', 'pass123');

      expect(mockPost).toHaveBeenCalled();
      expect(localStorageData['access_token']).toBe('test-token-123');
      expect(localStorageData['username']).toBe('admin');
    });

    it('should throw if no token is returned', async () => {
      service['api'] = {
        post: jasmine.createSpy().and.resolveTo({ data: {} }),
        defaults: { headers: { common: {} } },
        interceptors: { request: { use: jasmine.createSpy() } },
      } as any;

      try {
        await service.login('admin', 'wrong');
        fail('Should have thrown');
      } catch (error: any) {
        expect(error.message).toContain('No se recibió el token');
      }
    });
  });

  describe('getCurrentUser with null servicio_id', () => {
    it('should handle null servicio_id gracefully', async () => {
      localStorageData['access_token'] = 'valid-token';

      service['api'] = {
        get: jasmine.createSpy().and.resolveTo({
          data: { username: 'user1', role: 'admin', servicio_id: null }
        }),
        defaults: { headers: { common: {} } },
        interceptors: { request: { use: jasmine.createSpy() } },
      } as any;

      const result = await service.getCurrentUser();

      expect(result.username).toBe('user1');
      expect(localStorageData['servicio_id']).toBe('');
      expect(localStorageData['subId']).toBeUndefined();
    });

    it('should store servicio_id and fetch subId when present', async () => {
      localStorageData['access_token'] = 'valid-token';

      service['api'] = {
        get: jasmine.createSpy()
          .and.returnValues(
            Promise.resolve({ data: { username: 'user1', role: 'user', servicio_id: 5 } }),
            Promise.resolve({ data: [{ subdireccion_id: 3 }] })
          ),
        defaults: { headers: { common: {} } },
        interceptors: { request: { use: jasmine.createSpy() } },
      } as any;

      const result = await service.getCurrentUser();

      expect(localStorageData['servicio_id']).toBe('5');
      expect(localStorageData['subId']).toBe('3');
    });
  });

  describe('limpiarParametros (integration)', () => {
    it('should be accessible via getServiciosResponsables', async () => {
      service['api'] = {
        get: jasmine.createSpy().and.resolveTo({ data: [] }),
        defaults: { headers: { common: {} } },
        interceptors: { request: { use: jasmine.createSpy() } },
      } as any;

      const result = await service.getServiciosResponsables({ id: 1, empty: '' });
      expect(result).toEqual([]);
      const mockApi = service['api'] as any;
      const callArgs = mockApi.get.calls.mostRecent().args;
      expect(callArgs[1].params).toEqual({ id: 1 });
    });
  });

  describe('production environment', () => {
    it('should point API to the project domain', () => {
      expect(prodEnvironment.production).toBeTrue();
      expect(prodEnvironment.apiUrl).toBe('https://hgtecpan.duckdns.org/fad');
    });
  });

  describe('user and password recovery endpoints', () => {
    let mockPost: jasmine.Spy;

    beforeEach(() => {
      mockPost = jasmine.createSpy().and.resolveTo({ data: { message: 'ok' } });
      service['api'] = {
        post: mockPost,
        defaults: { headers: { common: {} } },
        interceptors: { request: { use: jasmine.createSpy() } },
      } as any;
    });

    it('signup should POST to /user/registro as JSON', async () => {
      const payload = {
        nombre: 'Juan',
        username: 'juan',
        email: 'juan@example.com',
        password: 'Abcdef1$',
        role: 'estandar',
        estado: 'A',
        servicio_id: 1,
      };

      const result = await service.signup(payload);

      expect(result).toEqual({ message: 'ok' });
      expect(mockPost).toHaveBeenCalledWith('/user/registro', payload, {
        headers: { 'Content-Type': 'application/json' },
      });
    });

    it('createUser should POST to /user/crear as JSON', async () => {
      const payload = { nombre: 'Ana', username: 'ana' };

      await service.createUser(payload);

      expect(mockPost).toHaveBeenCalledWith('/user/crear', payload, {
        headers: { 'Content-Type': 'application/json' },
      });
    });

    it('solicitarRecuperacion should POST email to /user/recuperar-contrasena', async () => {
      const result = await service.solicitarRecuperacion('ana@example.com');

      expect(result).toEqual({ message: 'ok' });
      expect(mockPost).toHaveBeenCalledWith(
        '/user/recuperar-contrasena',
        JSON.stringify({ email: 'ana@example.com' }),
        { headers: { 'Content-Type': 'application/json' } }
      );
    });

    it('restablecerContrasena should POST token and passwords', async () => {
      const result = await service.restablecerContrasena('tok', 'Abcdef1$', 'Abcdef1$');

      expect(result).toEqual({ message: 'ok' });
      expect(mockPost).toHaveBeenCalledWith(
        '/user/restablecer-contrasena',
        JSON.stringify({
          token: 'tok',
          new_password: 'Abcdef1$',
          confirm_password: 'Abcdef1$',
        }),
        { headers: { 'Content-Type': 'application/json' } }
      );
    });

    it('signup should rethrow errors and log them', async () => {
      const error = { response: { status: 400 } };
      mockPost.and.returnValue(Promise.reject(error));

      try {
        await service.signup({});
        fail('Should have thrown');
      } catch (e: any) {
        expect(e).toBe(error);
        expect(console.error).toHaveBeenCalled();
      }
    });
  });
});
