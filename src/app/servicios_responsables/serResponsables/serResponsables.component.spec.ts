import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { SerResponsablesComponent } from './serResponsables.component';
import { ApiService } from '../../service/api.service';

describe('SerResponsablesComponent', () => {
  let component: SerResponsablesComponent;
  let fixture: ComponentFixture<SerResponsablesComponent>;
  let apiSpy: jasmine.SpyObj<ApiService>;

  beforeEach(async () => {
    apiSpy = jasmine.createSpyObj('ApiService', [
      'getSubdirecciones',
      'getServiciosResponsables',
      'deleteServicioResponsable',
    ]);
    apiSpy.getSubdirecciones.and.resolveTo([]);
    apiSpy.getServiciosResponsables.and.resolveTo([]);

    await TestBed.configureTestingModule({
      imports: [SerResponsablesComponent],
      providers: [
        { provide: ApiService, useValue: apiSpy },
        { provide: Router, useValue: jasmine.createSpyObj('Router', ['navigate']) },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(SerResponsablesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load data on init', () => {
    expect(
      apiSpy.getSubdirecciones.calls.count() + apiSpy.getServiciosResponsables.calls.count()
    ).toBeGreaterThan(0);
  });
});
