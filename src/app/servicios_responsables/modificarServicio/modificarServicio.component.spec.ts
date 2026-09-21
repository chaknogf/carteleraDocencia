import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { ModificarServicioComponent } from './modificarServicio.component';
import { ApiService } from '../../service/api.service';
import { NO_ERRORS_SCHEMA } from '@angular/core';

describe('ModificarServicioComponent', () => {
  let component: ModificarServicioComponent;
  let fixture: ComponentFixture<ModificarServicioComponent>;
  let apiSpy: jasmine.SpyObj<ApiService>;

  beforeEach(async () => {
    apiSpy = jasmine.createSpyObj('ApiService', [
      'getServiciosResponsables', 'getSubdirecciones',
      'createServicioResponsable', 'updateServicioResponsable'
    ]);
    apiSpy.getServiciosResponsables.and.resolveTo([]);
    apiSpy.getSubdirecciones.and.resolveTo([]);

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
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
