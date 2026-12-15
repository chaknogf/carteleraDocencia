import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ModificarServicioComponent } from './modificarServicio.component';
import { ApiService } from '../../service/api.service';

describe('ModificarServicioComponent', () => {
  let component: ModificarServicioComponent;
  let fixture: ComponentFixture<ModificarServicioComponent>;
  let apiSpy: jasmine.SpyObj<ApiService>;

  beforeEach(async () => {
    apiSpy = jasmine.createSpyObj('ApiService', [
      'getSubdirecciones',
      'getServiciosResponsables',
      'createServicioResponsable',
      'updateServicioResponsable',
    ]);
    apiSpy.getSubdirecciones.and.resolveTo([]);
    apiSpy.getServiciosResponsables.and.resolveTo([]);

    await TestBed.configureTestingModule({
      imports: [ModificarServicioComponent],
      providers: [
        { provide: ApiService, useValue: apiSpy },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => null } } } },
        { provide: Router, useValue: jasmine.createSpyObj('Router', ['navigate']) },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(ModificarServicioComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load subdirecciones on init', () => {
    expect(apiSpy.getSubdirecciones).toHaveBeenCalled();
  });
});
