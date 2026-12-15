import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { SignupComponent } from './signup.component';
import { ApiService } from '../app/service/api.service';

describe('SignupComponent', () => {
  let component: SignupComponent;
  let fixture: ComponentFixture<SignupComponent>;
  let apiSpy: jasmine.SpyObj<ApiService>;
  let routerSpy: jasmine.SpyObj<Router>;

  beforeEach(async () => {
    apiSpy = jasmine.createSpyObj('ApiService', [
      'signup',
      'getSubdirecciones',
      'getServiciosResponsables',
    ]);
    apiSpy.getSubdirecciones.and.resolveTo([]);
    apiSpy.getServiciosResponsables.and.resolveTo([]);
    routerSpy = jasmine.createSpyObj('Router', ['navigate']);

    await TestBed.configureTestingModule({
      imports: [SignupComponent],
      providers: [
        { provide: ApiService, useValue: apiSpy },
        { provide: Router, useValue: routerSpy },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(SignupComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load subdirecciones and servicios on init', () => {
    expect(apiSpy.getSubdirecciones).toHaveBeenCalledWith({ limit: 30, skip: 0 });
    expect(apiSpy.getServiciosResponsables).toHaveBeenCalledTimes(6);
  });

  describe('password validation', () => {
    it('should accept a valid password', () => {
      component.usuario.password = 'Abcdef1$';
      expect(component.reqSinEspacios).toBeTrue();
      expect(component.reqLargo).toBeTrue();
      expect(component.reqMayuscula).toBeTrue();
      expect(component.reqNumero).toBeTrue();
      expect(component.reqSimbolo).toBeTrue();
      expect(component.passwordValida).toBeTrue();
    });

    it('should reject password without uppercase', () => {
      component.usuario.password = 'abcdef1$';
      expect(component.passwordValida).toBeFalse();
    });

    it('should reject password shorter than 8 characters', () => {
      component.usuario.password = 'Abc1$';
      expect(component.passwordValida).toBeFalse();
    });

    it('should reject password with spaces', () => {
      component.usuario.password = 'Abc def1$';
      expect(component.reqSinEspacios).toBeFalse();
      expect(component.passwordValida).toBeFalse();
    });

    it('should strip spaces on password change', () => {
      component.usuario.password = 'Abc def1$';
      component.onPasswordCambia();
      expect(component.usuario.password).toBe('Abcdef1$');
    });

    it('should block space keydown', () => {
      const event = { key: ' ', code: 'Space', preventDefault: jasmine.createSpy() } as any;
      component.bloquearEspacio(event);
      expect(event.preventDefault).toHaveBeenCalled();
    });

    it('should not block non-space keydown', () => {
      const event = { key: 'a', code: 'KeyA', preventDefault: jasmine.createSpy() } as any;
      component.bloquearEspacio(event);
      expect(event.preventDefault).not.toHaveBeenCalled();
    });
  });

  describe('guardar', () => {
    it('should not call api when password is invalid', () => {
      component.usuario.password = 'weak';
      component.guardar();
      expect(apiSpy.signup).not.toHaveBeenCalled();
      expect(component.enviando).toBeFalse();
    });

    it('should call signup and navigate to eventos on success', async () => {
      apiSpy.signup.and.resolveTo({ message: 'Usuario creado exitosamente' });
      component.usuario = {
        id: 0,
        nombre: 'Juan Pérez',
        username: 'jperez',
        password: 'Abcdef1$',
        email: 'jperez@example.com',
        role: 'estandar',
        estado: 'A',
        servicio_id: 2,
      };

      component.guardar();
      await fixture.whenStable();

      expect(apiSpy.signup).toHaveBeenCalledWith(component.usuario);
      expect(routerSpy.navigate).toHaveBeenCalledWith(['eventos']);
      expect(component.enviando).toBeFalse();
    });

    it('should show backend detail on 400 error', async () => {
      apiSpy.signup.and.returnValue(Promise.reject({
        response: {
          status: 400,
          data: { detail: 'El username o email ya está registrado' },
        },
      }));
      component.usuario.password = 'Abcdef1$';

      component.guardar();
      await fixture.whenStable();

      expect(component.errorEnvio).toBe('El username o email ya está registrado');
      expect(component.enviando).toBeFalse();
      expect(routerSpy.navigate).not.toHaveBeenCalled();
    });

    it('should show fallback message on 400 error without detail', async () => {
      apiSpy.signup.and.returnValue(Promise.reject({
        response: { status: 400, data: {} },
      }));
      component.usuario.password = 'Abcdef1$';

      component.guardar();
      await fixture.whenStable();

      expect(component.errorEnvio).toBe('Verifica los datos ingresados.');
    });

    it('should show generic message on unexpected error', async () => {
      apiSpy.signup.and.returnValue(Promise.reject({}));
      component.usuario.password = 'Abcdef1$';

      component.guardar();
      await fixture.whenStable();

      expect(component.errorEnvio).toContain('No se pudo completar el registro');
    });
  });

  it('should reset servicio_id when subdireccion changes', () => {
    component.usuario.servicio_id = 3;
    component.onSubdireccionChange();
    expect(component.usuario.servicio_id).toBeNull();
  });

  it('should navigate back to eventos', () => {
    component.volver();
    expect(routerSpy.navigate).toHaveBeenCalledWith(['eventos']);
  });
});
