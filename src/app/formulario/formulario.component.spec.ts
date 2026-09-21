import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { FormularioComponent } from './formulario.component';
import { ApiService } from '../service/api.service';
import { IconService } from '../service/icon.service';
import { DomSanitizer } from '@angular/platform-browser';
import { NO_ERRORS_SCHEMA } from '@angular/core';

describe('FormularioComponent', () => {
  let component: FormularioComponent;
  let fixture: ComponentFixture<FormularioComponent>;
  let apiSpy: jasmine.SpyObj<ApiService>;
  let routerSpy: jasmine.SpyObj<Router>;
  let localStorageSpy: { [key: string]: string };

  const mockActivatedRoute = {
    snapshot: {
      paramMap: {
        get: () => null,
      },
    },
  };

  beforeEach(async () => {
    apiSpy = jasmine.createSpyObj('ApiService', [
      'getActividades', 'getSubdirecciones', 'getServiciosResponsables',
      'getTipoActividad', 'getModalidades', 'getEstados', 'getLugaresRealizacion',
      'createActividad', 'updateActividad', 'verificar'
    ]);
    routerSpy = jasmine.createSpyObj('Router', ['navigate']);

    // Default resolved values for API calls
    apiSpy.getActividades.and.resolveTo([]);
    apiSpy.getSubdirecciones.and.resolveTo([]);
    apiSpy.getServiciosResponsables.and.resolveTo([]);
    apiSpy.getTipoActividad.and.resolveTo([]);
    apiSpy.getModalidades.and.resolveTo([]);
    apiSpy.getEstados.and.resolveTo([]);
    apiSpy.getLugaresRealizacion.and.resolveTo([]);

    localStorageSpy = {};
    spyOn(localStorage, 'getItem').and.callFake((key: string) => localStorageSpy[key] ?? null);
    spyOn(localStorage, 'setItem').and.callFake((key: string, value: string) => { localStorageSpy[key] = value; });

    await TestBed.configureTestingModule({
      imports: [FormularioComponent, FormsModule],
      providers: [
        { provide: ApiService, useValue: apiSpy },
        { provide: Router, useValue: routerSpy },
        { provide: ActivatedRoute, useValue: mockActivatedRoute },
        IconService,
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(FormularioComponent);
    component = fixture.componentInstance;
  });

  afterEach(() => {
    localStorageSpy = {};
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('ngOnInit', () => {
    it('should load role and servicioId from localStorage', () => {
      localStorageSpy['role'] = 'admin';
      localStorageSpy['servicio_id'] = '5';
      localStorageSpy['subId'] = '3';

      fixture.detectChanges();

      expect(component.role).toBe('admin');
      expect(component.localServicioId).toBe(5);
      expect(component.localSub).toBe(3);
    });

    it('should default to 0 when localStorage values are missing', () => {
      fixture.detectChanges();

      expect(component.role).toBe('');
      expect(component.localServicioId).toBe(0);
      expect(component.localSub).toBe(0);
    });
  });

  describe('prepararActividadPayload', () => {
    it('should build correct payload for new activity', () => {
      const actividad = {
        tema: 'Test Activity',
        actividad_id: 1,
        servicio_id: 5,
        subdireccion_id: 3,
        modalidad_id: 2,
        estado_id: 1,
        mes_id: 6,
        persona_responsable: { r0: { nombre: 'Juan', puesto: 'Dir' } },
        detalles: { asistencia: 10, inasistencia: 2, mes: 6, nota: 'OK' },
        metadatos: { user: 'admin', registro: '2025-01-01' },
        tiempo_aproximado: '2h',
        fecha_programada: '2025-06-15',
        horario_programado: '10:00',
        lugar_id: 1,
      };

      const payload = component.prepararActividadPayload(actividad);

      expect(payload.tema).toBe('Test Activity');
      expect(payload.servicio_id).toBe(5);
      expect(payload.detalles.asistencia).toBe(10);
      expect(payload.metadatos.user).toBe('admin');
      expect(payload.id).toBeUndefined();
    });

    it('should include id when esActualizacion is true', () => {
      const actividad = {
        id: 42,
        tema: 'Edit',
        actividad_id: 1,
        servicio_id: 5,
        subdireccion_id: 3,
        modalidad_id: 2,
        estado_id: 1,
        mes_id: 6,
        persona_responsable: {},
        detalles: {},
        metadatos: {},
        tiempo_aproximado: '',
        fecha_programada: '',
        horario_programado: '',
        lugar_id: 0,
      };

      const payload = component.prepararActividadPayload(actividad, true);

      expect(payload.id).toBe(42);
    });

    it('should trim tema and default empty fields', () => {
      const actividad = {
        tema: '  Hello  ',
        actividad_id: 0,
        servicio_id: 0,
        subdireccion_id: 0,
        modalidad_id: 0,
        estado_id: 0,
        mes_id: 0,
        persona_responsable: null,
        detalles: null,
        metadatos: null,
        tiempo_aproximado: null,
        fecha_programada: null,
        horario_programado: null,
        lugar_id: 0,
      };

      const payload = component.prepararActividadPayload(actividad);

      expect(payload.tema).toBe('Hello');
      expect(payload.tiempo_aproximado).toBe('');
      expect(payload.detalles.asistencia).toBe(0);
    });
  });

  describe('agregarResponsable', () => {
    it('should add a new responsible with unique key', () => {
      component.actividad.persona_responsable = {
        r0: { nombre: 'A', puesto: 'P1' },
        r1: { nombre: 'B', puesto: 'P2' },
      };

      component.agregarResponsable();

      const keys = Object.keys(component.actividad.persona_responsable);
      expect(keys.length).toBe(3);
      expect(component.actividad.persona_responsable['r2']).toEqual({ nombre: '', puesto: '' });
    });

    it('should not overwrite existing keys after deletion', () => {
      component.actividad.persona_responsable = {
        r0: { nombre: 'A', puesto: 'P1' },
        r1: { nombre: 'B', puesto: 'P2' },
        r2: { nombre: 'C', puesto: 'P3' },
      };

      delete component.actividad.persona_responsable['r1'];
      component.agregarResponsable();

      expect(component.actividad.persona_responsable['r3']).toBeDefined();
      expect(component.actividad.persona_responsable['r2']).toBeDefined();
    });

    it('should create persona_responsable if null', () => {
      component.actividad.persona_responsable = null as any;

      component.agregarResponsable();

      expect(component.actividad.persona_responsable).toBeDefined();
      expect(component.actividad.persona_responsable['r0']).toBeDefined();
    });
  });

  describe('removerResponsable', () => {
    it('should remove a responsible when more than one exists', () => {
      component.actividad.persona_responsable = {
        r0: { nombre: 'A', puesto: 'P1' },
        r1: { nombre: 'B', puesto: 'P2' },
      };

      component.removerResponsable('r0');

      expect(Object.keys(component.actividad.persona_responsable).length).toBe(1);
      expect(component.actividad.persona_responsable['r0']).toBeUndefined();
    });

    it('should not remove the last responsible', () => {
      component.actividad.persona_responsable = {
        r0: { nombre: 'A', puesto: 'P1' },
      };

      component.removerResponsable('r0');

      expect(Object.keys(component.actividad.persona_responsable).length).toBe(1);
    });
  });

  describe('agregar', () => {
    it('should call createActividad and navigate to tabla', async () => {
      apiSpy.createActividad.and.resolveTo();
      component.actividad.tema = 'New Activity';

      component.agregar();
      await fixture.whenStable();

      expect(apiSpy.createActividad).toHaveBeenCalled();
      expect(routerSpy.navigate).toHaveBeenCalledWith(['tabla']);
    });

    it('should log error on failure', async () => {
      const errorSpy = spyOn(console, 'error');
      apiSpy.createActividad.and.returnValue(Promise.reject(new Error('fail')));
      component.actividad.tema = 'Fail Activity';

      component.agregar();
      await new Promise(resolve => setTimeout(resolve, 0));

      expect(errorSpy).toHaveBeenCalled();
    });
  });

  describe('actualizar', () => {
    it('should call updateActividad and navigate to tabla', async () => {
      apiSpy.updateActividad.and.resolveTo();
      component.actividad.id = 42;
      component.enEdicion = true;

      component.guardar();
      await fixture.whenStable();

      expect(apiSpy.updateActividad).toHaveBeenCalledWith(42, jasmine.any(Object));
      expect(routerSpy.navigate).toHaveBeenCalledWith(['tabla']);
    });
  });

  describe('volver', () => {
    it('should navigate to tabla', () => {
      component.volver();
      expect(routerSpy.navigate).toHaveBeenCalledWith(['tabla']);
    });
  });

  describe('guardar', () => {
    it('should call agregar when not in edit mode', () => {
      spyOn(component, 'agregar');
      component.enEdicion = false;
      component.guardar();
      expect(component.agregar).toHaveBeenCalled();
    });

    it('should call actualizar when in edit mode', () => {
      spyOn(component, 'actualizar');
      component.enEdicion = true;
      component.guardar();
      expect(component.actualizar).toHaveBeenCalled();
    });
  });

  describe('onFechaProgramadaChange', () => {
    it('should set mes_id from date', () => {
      component.actividad.fecha_programada = '2025-06-15';
      component.onFechaProgramadaChange();
      expect(component.actividad.mes_id).toBe(6);
      expect(component.detalle.mes).toBe(6);
    });

    it('should not change mes_id for invalid date', () => {
      component.actividad.fecha_programada = 'invalid';
      component.onFechaProgramadaChange();
      expect(component.actividad.mes_id).toBe(0);
    });
  });

  describe('toggle methods', () => {
    it('toggleServicios should toggle mostrarServicios', () => {
      component.mostrarServicios = true;
      component.toggleServicios();
      expect(component.mostrarServicios).toBeFalse();
      component.toggleServicios();
      expect(component.mostrarServicios).toBeTrue();
    });

    it('toggleActividad should toggle mostrarActividad', () => {
      component.mostrarActividad = true;
      component.toggleActividad();
      expect(component.mostrarActividad).toBeFalse();
    });

    it('toggleDetalle should toggle mostrarDetalle', () => {
      component.mostrarDetalle = false;
      component.toggleDetalle();
      expect(component.mostrarDetalle).toBeTrue();
    });
  });

  describe('validar', () => {
    it('should call verificar and update state', async () => {
      apiSpy.verificar.and.resolveTo({
        valido: true,
        mensaje: 'Sin conflictos',
        coincidencias: []
      });

      await component.validar();

      expect(component.verificado).toBeTrue();
      expect(component.mensajeValidacion).toBe('Sin conflictos');
      expect(component.showMensaje).toBeTrue();
    });
  });
});
