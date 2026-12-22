import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AdminClients } from './client';

describe('AdminClients', () => {
  let component: AdminClients;
  let fixture: ComponentFixture<AdminClients>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminClients],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(AdminClients);
    component = fixture.componentInstance;
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should load paginated clients and support filtering', () => {
    fixture.detectChanges();

    const req = httpMock.expectOne((r) => r.url.endsWith('/admin/clients/page'));
    expect(req.request.params.get('page')).toBe('0');
    expect(req.request.params.get('size')).toBe('10');
    req.flush({
      content: [
        {
          id: 1,
          nom: 'El Amrani',
          prenom: 'Amine',
          email: 'amine@quickorder.test',
          actif: true,
          pointAchat: 5,
        },
      ],
      page: 0,
      size: 10,
      totalElements: 1,
      totalPages: 1,
      first: true,
      last: true,
    });

    expect(component.clients().length).toBe(1);
    expect(component.totalClients).toBe(1);
    expect(component.activeClients).toBe(1);
  });
});
