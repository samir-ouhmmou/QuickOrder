import { ComponentFixture, TestBed } from '@angular/core/testing';
import { StatCard } from './stat-card';

describe('StatCard', () => {
  let component: StatCard;
  let fixture: ComponentFixture<StatCard>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StatCard],
    }).compileComponents();

    fixture = TestBed.createComponent(StatCard);
    component = fixture.componentInstance;
    // label et value sont des inputs obligatoires : un parent les fournit toujours.
    fixture.componentRef.setInput('label', 'Commandes');
    fixture.componentRef.setInput('value', 42);
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('renders the label and value, and the hint only when provided', async () => {
    const element: HTMLElement = fixture.nativeElement;
    expect(element.querySelector('.label')?.textContent).toBe('Commandes');
    expect(element.querySelector('.value')?.textContent).toBe('42');
    expect(element.querySelector('.hint')).toBeNull();

    fixture.componentRef.setInput('hint', "Aujourd'hui");
    await fixture.whenStable();
    expect(element.querySelector('.hint')?.textContent).toBe("Aujourd'hui");
  });
});
