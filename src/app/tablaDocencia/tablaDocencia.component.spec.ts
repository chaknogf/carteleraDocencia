import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { TablaDocenciaComponent } from './tablaDocencia.component';
import { ApiService } from '../service/api.service';
import { ActividadesService } from '../service/actividades.service';
import { NO_ERRORS_SCHEMA } from '@angular/core';

describe('TablaDocenciaComponent', () => {
  let component: TablaDocenciaComponent;
  let fixture: ComponentFixture<TablaDocenciaComponent>;
  let apiSpy: jasmine.SpyObj<ApiService>;
  let actServiceSpy: jasmine.SpyObj<ActividadesService>;
  let routerSpy: jasmine.SpyObj<Router>;
  let localStorageSpy: { [key: string]: string };

  beforeEach(async () => {
    apiSpy = jasmine.createSpyObj('ApiService', ['deleteActividad']);
    actServiceSpy = jasmine.createSpyObj('ActividadesService', ['listar']);
    routerSpy = jasmine.createSpyObj('Router', ['navigate']);

    actServiceSpy.listar.and.resolveTo([]);

    localStorageSpy = {};
    spyOn(localStorage, 'getItem').and.callFake((key: string) => localStorageSpy[key] ?? null);
    spyOn(localStorage, 'setItem').and.callFake((key: string, value: string) => { localStorageSpy[key] = value; });
    spyOn(console, 'error');
    spyOn(console, 'warn');

    await TestBed.configureTestingModule({
      imports: [TablaDocenciaComponent],
      providers: [
        { provide: ApiService, useValue: apiSpy },
        { provide: ActividadesService, useValue: actServiceSpy },
        { provide: Router, useValue: routerSpy },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(TablaDocenciaComponent);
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

      fixture.detectChanges();

      expect(component.roleUser).toBe('admin');
      expect(component.servicioId).toBe(5);
    });

    it('should default to 0 for missing servicioId', () => {
      fixture.detectChanges();

      expect(component.roleUser).toBe('');
      expect(component.servicioId).toBe(0);
    });
  });

  describe('listarActividades', () => {
    it('should set actividades from array response', async () => {
      actServiceSpy.listar.and.resolveTo([
        { id: 1, tema: 'Act 1' },
        { id: 2, tema: 'Act 2' },
      ] as any);

      await component.listarActividades();

      expect(component.actividades.length).toBe(2);
      expect(component.totalActividades).toBe(2);
    });

    it('should set actividades from paginated response', async () => {
      actServiceSpy.listar.and.resolveTo({
        total: 50,
        actividades: [{ id: 1, tema: 'Act 1' } as any]
      });

      await component.listarActividades();

      expect(component.totalActividades).toBe(50);
      expect(component.actividades.length).toBe(1);
    });

    it('should set errorAlCargar on failure', async () => {
      actServiceSpy.listar.and.returnValue(Promise.reject(new Error('fail')));

      await component.listarActividades();

      expect(component.errorAlCargar).toBeTrue();
      expect(component.cargando).toBeFalse();
    });

    it('should add servicio_encargado filter for non-admin users', async () => {
      localStorageSpy['role'] = 'user';
      localStorageSpy['servicio_id'] = '3';
      component.roleUser = 'user';
      component.servicioId = 3;

      await component.listarActividades();

      const callArgs = actServiceSpy.listar.calls.mostRecent().args[0];
      expect(callArgs.servicio_encargado).toBe(3);
    });

    it('should not add servicio_encargado for admin users', async () => {
      localStorageSpy['role'] = 'admin';
      component.roleUser = 'admin';

      await component.listarActividades();

      const callArgs = actServiceSpy.listar.calls.mostRecent().args[0];
      expect(callArgs.servicio_encargado).toBeUndefined();
    });
  });

  describe('paginacion', () => {
    it('maxPagina should return correct max page', () => {
      component.totalActividades = 25;
      component.actividadesPorPagina = 10;
      expect(component.maxPagina).toBe(2);
    });

    it('maxPagina should return 0 for 0 activities', () => {
      component.totalActividades = 0;
      expect(component.maxPagina).toBe(0);
    });

    it('desdeRegistro should return 1 for first page', () => {
      component.paginaActual = 0;
      component.actividadesPorPagina = 10;
      component.totalActividades = 25;
      expect(component.desdeRegistro).toBe(1);
    });

    it('hastaRegistro should not exceed total', () => {
      component.paginaActual = 0;
      component.actividadesPorPagina = 10;
      component.totalActividades = 5;
      expect(component.hastaRegistro).toBe(5);
    });

    it('irPagina should not navigate outside bounds', () => {
      component.totalActividades = 10;
      component.actividadesPorPagina = 10;
      component.paginaActual = 0;

      component.irPagina(-1);
      expect(component.paginaActual).toBe(0);

      component.irPagina(5);
      expect(component.paginaActual).toBe(0);
    });

    it('irPagina should navigate to valid page', async () => {
      component.totalActividades = 25;
      component.actividadesPorPagina = 10;
      component.paginaActual = 0;

      component.irPagina(1);
      expect(component.paginaActual).toBe(1);
    });

    it('cambiarPorPagina should reset to page 0', async () => {
      component.paginaActual = 3;

      component.cambiarPorPagina();

      expect(component.paginaActual).toBe(0);
    });
  });

  describe('filtros', () => {
    it('hayFiltros should return false when no filters active', () => {
      expect(component.hayFiltros).toBeFalse();
    });

    it('hayFiltros should return true when buscarTema has value', () => {
      component.buscarTema = 'Capacitación';
      expect(component.hayFiltros).toBeTrue();
    });

    it('hayFiltros should return true when buscarMes is non-zero', () => {
      component.buscarMes = 5;
      expect(component.hayFiltros).toBeTrue();
    });

    it('limpiarFiltros should reset all filters', () => {
      component.buscarTema = 'test';
      component.buscarPersona = 'Juan';
      component.buscarMes = 5;

      component.limpiarFiltros();

      expect(component.buscarTema).toBe('');
      expect(component.buscarPersona).toBe('');
      expect(component.buscarMes).toBe(0);
      expect(component.paginaActual).toBe(0);
    });
  });

  describe('acciones', () => {
    it('puedeGestionar should return true for admin', () => {
      component.roleUser = 'admin';
      expect(component.puedeGestionar({ servicio_id: 99 } as any)).toBeTrue();
    });

    it('puedeGestionar should return true when servicio_id matches', () => {
      component.roleUser = 'user';
      component.servicioId = 5;
      expect(component.puedeGestionar({ servicio_id: 5 } as any)).toBeTrue();
    });

    it('puedeGestionar should return false when servicio_id does not match', () => {
      component.roleUser = 'user';
      component.servicioId = 5;
      expect(component.puedeGestionar({ servicio_id: 99 } as any)).toBeFalse();
    });

    it('editarDocencia should navigate to edit page', () => {
      component.editarDocencia({ id: 42 } as any);
      expect(routerSpy.navigate).toHaveBeenCalledWith(['editarActividad', 42]);
    });

    it('agregarDocencia should navigate to formulario', () => {
      component.agregarDocencia();
      expect(routerSpy.navigate).toHaveBeenCalledWith(['formulario']);
    });
  });

  describe('confirmarEliminar', () => {
    it('should show error if text is not "eliminar"', async () => {
      component.textoConfirmacion = 'wrong';
      component.actividadAEliminarId = 1;

      await component.confirmarEliminar();

      expect(component.errorConfirmacion).toBeTrue();
    });

    it('should call deleteActividad on valid confirmation', async () => {
      apiSpy.deleteActividad.and.resolveTo();
      component.textoConfirmacion = 'eliminar';
      component.actividadAEliminarId = 42;

      await component.confirmarEliminar();

      expect(apiSpy.deleteActividad).toHaveBeenCalledWith(42);
      expect(component.confirmarVisible).toBeFalse();
    });
  });

  describe('helpers de vista', () => {
    it('isResponsableValido should return false for null', () => {
      expect(component.isResponsableValido(null)).toBeFalse();
    });

    it('isResponsableValido should return true for valid object', () => {
      expect(component.isResponsableValido({ r0: { nombre: 'Juan' } })).toBeTrue();
    });

    it('responsablesLista should return names', () => {
      const doc = { persona_responsable: { r0: { nombre: 'Juan' }, r1: { nombre: 'Ana' } } } as any;
      expect(component.responsablesLista(doc)).toEqual(['Juan', 'Ana']);
    });

    it('iniciales should return first letters', () => {
      expect(component.iniciales('Juan Perez')).toBe('JP');
    });

    it('claseEstado should return correct class', () => {
      expect(component.claseEstado('Completada')).toBe('est-completada');
      expect(component.claseEstado('Suspendida')).toBe('est-suspendida');
      expect(component.claseEstado('Reprogramada')).toBe('est-reprogramada');
      expect(component.claseEstado('Programado')).toBe('est-programado');
    });

    it('claseModalidad should return correct class', () => {
      expect(component.claseModalidad('Virtual')).toBe('mod-virtual');
      expect(component.claseModalidad('Híbrida')).toBe('mod-hibrida');
      expect(component.claseModalidad('Presencial')).toBe('mod-presencial');
    });
  });
});
