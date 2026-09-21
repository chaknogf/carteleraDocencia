import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { DashboardComponent } from './dashboard.component';
import { ApiService } from '../service/api.service';
import { ComunicacionService } from '../service/comunicacion.service';
import { Ejecucion } from '../interface/interfaces';

describe('DashboardComponent', () => {
  let component: DashboardComponent;
  let fixture: ComponentFixture<DashboardComponent>;
  let apiSpy: jasmine.SpyObj<ApiService>;
  let routerSpy: jasmine.SpyObj<Router>;
  let comSpy: jasmine.SpyObj<ComunicacionService>;

  beforeEach(async () => {
    apiSpy = jasmine.createSpyObj('ApiService', [
      'getSubdirecciones', 'getServiciosResponsables', 'getReporteActividades',
      'getExcel', 'getEjecucion', 'getResumenAnual'
    ]);
    routerSpy = jasmine.createSpyObj('Router', ['navigate']);
    comSpy = jasmine.createSpyObj('ComunicacionService', [
      'setReporteConfig', 'clearReporteConfig', 'setAnioSeleccionado'
    ]);

    // Default resolved values
    apiSpy.getSubdirecciones.and.resolveTo([]);
    apiSpy.getServiciosResponsables.and.resolveTo([]);
    apiSpy.getEjecucion.and.resolveTo([]);
    apiSpy.getResumenAnual.and.resolveTo([]);

    await TestBed.configureTestingModule({
      imports: [DashboardComponent],
      providers: [
        { provide: ApiService, useValue: apiSpy },
        { provide: Router, useValue: routerSpy },
        { provide: ComunicacionService, useValue: comSpy },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(DashboardComponent);
    component = fixture.componentInstance;
  });

  afterEach(() => {
    jasmine.clock().uninstall();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('ejecucionPorcentaje', () => {
    it('should return 0 if total is 0', () => {
      const data: Ejecucion = {
        subdireccion_id: 1, subdireccion: 'Sub', servicio_id: 1,
        servicio_encargado: 'Enc', anio: 2025, completa: 0,
        programada: 0, reprogramada: 0, suspendida: 0, total: 0, ejecutado: 0
      };
      expect(component.ejecucionPorcentaje(data)).toBe(0);
    });

    it('should calculate percentage correctly', () => {
      const data: Ejecucion = {
        subdireccion_id: 1, subdireccion: 'Sub', servicio_id: 1,
        servicio_encargado: 'Enc', anio: 2025, completa: 5,
        programada: 10, reprogramada: 0, suspendida: 0, total: 10, ejecutado: 5
      };
      expect(component.ejecucionPorcentaje(data)).toBe(50);
    });

    it('should cap at 100', () => {
      const data: Ejecucion = {
        subdireccion_id: 1, subdireccion: 'Sub', servicio_id: 1,
        servicio_encargado: 'Enc', anio: 2025, completa: 15,
        programada: 10, reprogramada: 0, suspendida: 0, total: 10, ejecutado: 15
      };
      expect(component.ejecucionPorcentaje(data)).toBe(100);
    });

    it('should handle null ejecutado', () => {
      const data: Ejecucion = {
        subdireccion_id: 1, subdireccion: 'Sub', servicio_id: 1,
        servicio_encargado: 'Enc', anio: 2025, completa: 0,
        programada: 10, reprogramada: 0, suspendida: 0, total: 10, ejecutado: null as any
      };
      expect(component.ejecucionPorcentaje(data)).toBe(0);
    });
  });

  describe('totalProgramadas getter', () => {
    it('should sum all programada values', () => {
      component.ejecutados = [
        { programada: 5 } as Ejecucion,
        { programada: 3 } as Ejecucion,
      ];
      expect(component.totalProgramadas).toBe(8);
    });

    it('should handle empty ejecutados', () => {
      component.ejecutados = [];
      expect(component.totalProgramadas).toBe(0);
    });
  });

  describe('totalCompletadas getter', () => {
    it('should sum all completa values', () => {
      component.ejecutados = [
        { completa: 10 } as Ejecucion,
        { completa: 2 } as Ejecucion,
      ];
      expect(component.totalCompletadas).toBe(12);
    });
  });

  describe('puedeReporte', () => {
    it('should return true when reporteTodos is true', () => {
      component.reporteTodos = true;
      expect(component.puedeReporte).toBeTrue();
    });

    it('should return true when sub and servicio are selected', () => {
      component.reporteTodos = false;
      component.subdireccionId = 1;
      component.servicioId = 2;
      expect(component.puedeReporte).toBeTrue();
    });

    it('should return false when no selection', () => {
      component.reporteTodos = false;
      component.subdireccionId = 0;
      component.servicioId = 0;
      expect(component.puedeReporte).toBeFalse();
    });
  });

  describe('cargarAnalitica', () => {
    it('should set cargandoAnalitica to false after completion', async () => {
      apiSpy.getEjecucion.and.resolveTo([]);
      apiSpy.getResumenAnual.and.resolveTo([]);

      await component.cargarAnalitica();
      expect(component.cargandoAnalitica).toBeFalse();
    });

    it('should set cargandoAnalitica to false even on error', async () => {
      apiSpy.getEjecucion.and.returnValue(Promise.reject(new Error('fail')));
      apiSpy.getResumenAnual.and.resolveTo([]);

      await component.cargarAnalitica();
      expect(component.cargandoAnalitica).toBeFalse();
    });
  });

  describe('generarReporte', () => {
    it('should not generate if cannot report', async () => {
      component.reporteTodos = false;
      component.subdireccionId = 0;
      component.servicioId = 0;

      await component.generarReporte();
      expect(apiSpy.getReporteActividades).not.toHaveBeenCalled();
    });

    it('should generate report when reporteTodos is true', async () => {
      apiSpy.getReporteActividades.and.resolveTo([{ id: 1, tema: 'Test' }]);
      component.reporteTodos = true;

      await component.generarReporte();

      expect(component.reporte.length).toBe(1);
      expect(component.reporteGenerado).toBeTrue();
    });

    it('should show message when no results found', async () => {
      apiSpy.getReporteActividades.and.resolveTo([]);
      component.reporteTodos = true;

      await component.generarReporte();

      expect(component.mensajeReporte).toContain('No se encontraron');
    });
  });

  describe('descargarExcel', () => {
    it('should not download if cannot report', async () => {
      component.reporteTodos = false;
      component.subdireccionId = 0;
      component.servicioId = 0;

      await component.descargarExcel();
      expect(apiSpy.getExcel).not.toHaveBeenCalled();
    });

    it('should show 404 alert on 404 error', async () => {
      spyOn(window, 'alert');
      apiSpy.getExcel.and.returnValue(Promise.reject({ response: { status: 404 } }));
      component.reporteTodos = true;

      await component.descargarExcel();

      expect(window.alert).toHaveBeenCalledWith('No hay datos para generar el reporte');
    });

    it('should show generic alert on other errors', async () => {
      spyOn(window, 'alert');
      apiSpy.getExcel.and.returnValue(Promise.reject({ response: { status: 500 } }));
      component.reporteTodos = true;

      await component.descargarExcel();

      expect(window.alert).toHaveBeenCalledWith('Error al descargar el reporte');
    });
  });

  describe('buildFiltrosReporte', () => {
    it('should use snake_case keys for sub/servicio', () => {
      component.reporteTodos = false;
      component.subdireccionId = 3;
      component.servicioId = 7;
      component.anioSeleccion = 2025;
      component.mesSeleccionado = 5;

      // Access private method via bracket notation
      const filtros = (component as any).buildFiltrosReporte();

      expect(filtros.subdireccion_id).toBe(3);
      expect(filtros.servicio_id).toBe(7);
      expect(filtros.anio).toBe(2025);
      expect(filtros.mes).toBe(5);
    });

    it('should not include sub/servicio when reporteTodos is true', () => {
      component.reporteTodos = true;
      component.anioSeleccion = 2025;

      const filtros = (component as any).buildFiltrosReporte();

      expect(filtros.subdireccion_id).toBeUndefined();
      expect(filtros.servicio_id).toBeUndefined();
    });

    it('should not include mes when mesSeleccionado is 0', () => {
      component.reporteTodos = true;
      component.anioSeleccion = 2025;
      component.mesSeleccionado = 0;

      const filtros = (component as any).buildFiltrosReporte();

      expect(filtros.mes).toBeUndefined();
    });
  });

  describe('helpers', () => {
    it('nombreSubdireccion should return name or empty', () => {
      component.subdirecciones = [{ id: 1, nombre: 'Sub A' } as any];
      expect(component.nombreSubdireccion(1)).toBe('Sub A');
      expect(component.nombreSubdireccion(99)).toBe('');
    });

    it('estadoInfo should return correct CSS class', () => {
      expect(component.estadoInfo('C').css).toBe('badge-completada');
      expect(component.estadoInfo('P').css).toBe('badge-programada');
      expect(component.estadoInfo('S').css).toBe('badge-suspendida');
      expect(component.estadoInfo('R').css).toBe('badge-reprogramada');
      expect(component.estadoInfo('X').css).toBe('badge-default');
    });
  });
});
