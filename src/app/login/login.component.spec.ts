import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { LoginComponent } from './login.component';
import { ApiService } from '../service/api.service';

describe('LoginComponent', () => {
  let component: LoginComponent;
  let fixture: ComponentFixture<LoginComponent>;
  let apiSpy: jasmine.SpyObj<ApiService>;
  let routerSpy: jasmine.SpyObj<Router>;

  beforeEach(async () => {
    apiSpy = jasmine.createSpyObj('ApiService', ['login', 'solicitarRecuperacion']);
    routerSpy = jasmine.createSpyObj('Router', ['navigate']);

    await TestBed.configureTestingModule({
      imports: [LoginComponent, ReactiveFormsModule],
      providers: [
        { provide: ApiService, useValue: apiSpy },
        { provide: Router, useValue: routerSpy },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(LoginComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('login form', () => {
    it('should start with invalid form', () => {
      expect(component.loginForm.valid).toBeFalse();
    });

    it('should show error message when submitting empty form', () => {
      component.onSubmit();
      expect(component.errorMessage).toBe('Ingresa tu usuario y contraseña.');
    });

    it('should call apiService.login on valid form submit', async () => {
      apiSpy.login.and.resolveTo();
      component.loginForm.setValue({ username: 'admin', password: 'pass123' });

      component.onSubmit();

      expect(apiSpy.login).toHaveBeenCalledWith('admin', 'pass123');
    });

    it('should set loading to true during login', async () => {
      let resolveLogin: () => void;
      apiSpy.login.and.returnValue(new Promise<void>((resolve) => { resolveLogin = resolve; }));

      component.loginForm.setValue({ username: 'admin', password: 'pass123' });
      component.onSubmit();

      expect(component.loading).toBeTrue();

      resolveLogin!();
      await fixture.whenStable();
      expect(component.loading).toBeFalse();
    });

    it('should navigate to dashboard on successful login', async () => {
      apiSpy.login.and.resolveTo();
      component.loginForm.setValue({ username: 'admin', password: 'pass123' });

      component.onSubmit();
      await fixture.whenStable();

      expect(routerSpy.navigate).toHaveBeenCalledWith(['/dashboard']);
    });

    it('should show error message on 401 error', async () => {
      apiSpy.login.and.returnValue(Promise.reject({ response: { status: 401 } }));
      component.loginForm.setValue({ username: 'admin', password: 'wrong' });

      component.onSubmit();
      await fixture.whenStable();

      expect(component.errorMessage).toBe('Usuario o contraseña incorrectos.');
    });

    it('should show error message on 500 error', async () => {
      apiSpy.login.and.returnValue(Promise.reject({ response: { status: 500 } }));
      component.loginForm.setValue({ username: 'admin', password: 'pass' });

      component.onSubmit();
      await fixture.whenStable();

      expect(component.errorMessage).toBe('Error del servidor. Inténtalo más tarde.');
    });

    it('should show generic error on network error', async () => {
      apiSpy.login.and.returnValue(Promise.reject({}));
      component.loginForm.setValue({ username: 'admin', password: 'pass' });

      component.onSubmit();
      await fixture.whenStable();

      expect(component.errorMessage).toContain('No se pudo iniciar sesión');
    });
  });

  describe('getErrorMessage', () => {
    it('should return correct message for 401', () => {
      expect(component.getErrorMessage({ response: { status: 401 } }))
        .toBe('Usuario o contraseña incorrectos.');
    });

    it('should return correct message for 400', () => {
      expect(component.getErrorMessage({ response: { status: 400 } }))
        .toBe('Solicitud incorrecta. Verifica los datos ingresados.');
    });

    it('should return correct message for 500', () => {
      expect(component.getErrorMessage({ response: { status: 500 } }))
        .toBe('Error del servidor. Inténtalo más tarde.');
    });

    it('should return generic message for unknown error', () => {
      expect(component.getErrorMessage({})).toContain('No se pudo iniciar sesión');
    });
  });

  describe('vistas', () => {
    it('should start on login view', () => {
      expect(component.vista).toBe('login');
    });

    it('should switch to recuperar view', () => {
      component.irRecuperar();
      expect(component.vista).toBe('recuperar');
    });

    it('should switch back to login view', () => {
      component.irRecuperar();
      component.volverLogin();
      expect(component.vista).toBe('login');
    });
  });

  describe('recuperacion form', () => {
    it('should call solicitarRecuperacion on valid email', async () => {
      apiSpy.solicitarRecuperacion.and.resolveTo();
      component.recuperacionForm.setValue({ email: 'test@example.com' });

      component.enviarRecuperacion();
      await fixture.whenStable();

      expect(apiSpy.solicitarRecuperacion).toHaveBeenCalledWith('test@example.com');
      expect(component.enviadoCorreo).toBeTrue();
    });

    it('should show rate limit message on 429', async () => {
      apiSpy.solicitarRecuperacion.and.returnValue(Promise.reject({ response: { status: 429 } }));
      component.recuperacionForm.setValue({ email: 'test@example.com' });

      component.enviarRecuperacion();
      // Wait for all microtasks (promise .catch/.finally) to flush
      await new Promise(resolve => setTimeout(resolve, 0));
      fixture.detectChanges();

      expect(component.mensajeRecuperacion).toContain('Demasiados intentos');
    });
  });
});
