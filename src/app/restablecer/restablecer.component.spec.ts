import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { RestablecerComponent } from './restablecer.component';
import { ApiService } from '../service/api.service';

describe('RestablecerComponent', () => {
  let component: RestablecerComponent;
  let fixture: ComponentFixture<RestablecerComponent>;
  let apiSpy: jasmine.SpyObj<ApiService>;
  let routerSpy: jasmine.SpyObj<Router>;
  let tokenParam: string | null;

  beforeEach(async () => {
    tokenParam = 'reset-token-123';
    apiSpy = jasmine.createSpyObj('ApiService', ['restablecerContrasena']);
    routerSpy = jasmine.createSpyObj('Router', ['navigate']);

    await TestBed.configureTestingModule({
      imports: [RestablecerComponent],
      providers: [
        { provide: ApiService, useValue: apiSpy },
        { provide: Router, useValue: routerSpy },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: { get: () => tokenParam } } },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(RestablecerComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create and read token from query params', () => {
    expect(component).toBeTruthy();
    expect(component.token).toBe('reset-token-123');
  });

  it('should set token to null when missing', () => {
    tokenParam = null;
    const newFixture = TestBed.createComponent(RestablecerComponent);
    const newComponent = newFixture.componentInstance;
    newFixture.detectChanges();
    expect(newComponent.token).toBeNull();
  });

  describe('password validation', () => {
    it('should accept a valid password and matching confirmation', () => {
      component.form.setValue({ password: 'Abcdef1$', confirm: 'Abcdef1$' });
      expect(component.passwordValida).toBeTrue();
      expect(component.confirmOk).toBeTrue();
    });

    it('should reject mismatched confirmation', () => {
      component.form.setValue({ password: 'Abcdef1$', confirm: 'Abcdef2$' });
      expect(component.passwordValida).toBeTrue();
      expect(component.confirmOk).toBeFalse();
    });

    it('should reject invalid password', () => {
      component.form.setValue({ password: 'weak', confirm: 'weak' });
      expect(component.passwordValida).toBeFalse();
    });

    it('should remove spaces from password', () => {
      component.form.setValue({ password: 'Abc def1$', confirm: 'Abcdef1$' });
      component.onPasswordCambia();
      expect(component.pass).toBe('Abcdef1$');
    });
  });

  describe('restablecer', () => {
    it('should do nothing when token is missing', () => {
      component.token = null;
      component.form.setValue({ password: 'Abcdef1$', confirm: 'Abcdef1$' });

      component.restablecer();

      expect(apiSpy.restablecerContrasena).not.toHaveBeenCalled();
    });

    it('should show error and not call api when form is invalid', () => {
      component.form.setValue({ password: 'weak', confirm: 'weak' });

      component.restablecer();

      expect(component.error).toContain('Verifica que la contraseña');
      expect(apiSpy.restablecerContrasena).not.toHaveBeenCalled();
    });

    it('should call api and set exito on success', async () => {
      apiSpy.restablecerContrasena.and.resolveTo({ message: 'ok' });
      component.form.setValue({ password: 'Abcdef1$', confirm: 'Abcdef1$' });

      component.restablecer();
      await fixture.whenStable();

      expect(apiSpy.restablecerContrasena).toHaveBeenCalledWith(
        'reset-token-123',
        'Abcdef1$',
        'Abcdef1$'
      );
      expect(component.exito).toBeTrue();
      expect(component.enviando).toBeFalse();
    });

    it('should show expired link message on 400 error', async () => {
      apiSpy.restablecerContrasena.and.returnValue(Promise.reject({
        response: { status: 400 },
      }));
      component.form.setValue({ password: 'Abcdef1$', confirm: 'Abcdef1$' });

      component.restablecer();
      await fixture.whenStable();

      expect(component.exito).toBeFalse();
      expect(component.error).toContain('El enlace no es válido o ya expiró');
      expect(component.enviando).toBeFalse();
    });

    it('should show generic message on other errors', async () => {
      apiSpy.restablecerContrasena.and.returnValue(Promise.reject({
        response: { status: 500 },
      }));
      component.form.setValue({ password: 'Abcdef1$', confirm: 'Abcdef1$' });

      component.restablecer();
      await fixture.whenStable();

      expect(component.error).toContain('No se pudo restablecer la contraseña');
    });
  });

  it('should navigate to eventos on irLogin', () => {
    component.irLogin();
    expect(routerSpy.navigate).toHaveBeenCalledWith(['eventos']);
  });
});
