import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { SerResponsablesComponent } from './serResponsables.component';
import { ApiService } from '../../service/api.service';
import { NO_ERRORS_SCHEMA } from '@angular/core';

describe('SerResponsablesComponent', () => {
  let component: SerResponsablesComponent;
  let fixture: ComponentFixture<SerResponsablesComponent>;
  let apiSpy: jasmine.SpyObj<ApiService>;

  beforeEach(async () => {
    apiSpy = jasmine.createSpyObj('ApiService', [
      'getServiciosResponsables', 'getSubdirecciones'
    ]);
    apiSpy.getServiciosResponsables.and.resolveTo([]);
    apiSpy.getSubdirecciones.and.resolveTo([]);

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
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
