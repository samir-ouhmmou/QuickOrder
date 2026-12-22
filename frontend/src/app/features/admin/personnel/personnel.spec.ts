import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Personnel } from './personnel';

describe('Personnel', () => {
  let component: Personnel;
  let fixture: ComponentFixture<Personnel>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Personnel],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(Personnel);
    component = fixture.componentInstance;
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should load paginated staff and filter by role', () => {
    fixture.detectChanges();

    const req = httpMock.expectOne((r) => r.url.endsWith('/admin/utilisateurs/page'));
    expect(req.request.params.get('page')).toBe('0');
    req.flush({
      content: [
        {
          id: 2,
          nom: 'Bennani',
          prenom: 'Sara',
          email: 'sara@quickorder.ma',
          role: 'GERANT',
          actif: true,
        },
      ],
      page: 0,
      size: 10,
      totalElements: 1,
      totalPages: 1,
      first: true,
      last: true,
    });

    expect(component.personnel().length).toBe(1);
    expect(component.gerants).toBe(1);

    component.roleFilter = 'GERANT';
    component.applyFilters();

    const filteredReq = httpMock.expectOne((r) => r.url.endsWith('/admin/utilisateurs/page'));
    expect(filteredReq.request.params.get('role')).toBe('GERANT');
    filteredReq.flush({
      content: [],
      page: 0,
      size: 10,
      totalElements: 0,
      totalPages: 0,
      first: true,
      last: true,
    });
  });
});
