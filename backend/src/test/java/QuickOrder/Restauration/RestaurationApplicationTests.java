package QuickOrder.Restauration;

import QuickOrder.Restauration.Model.Categorie;
import QuickOrder.Restauration.Model.Plat;
import QuickOrder.Restauration.Repository.CategoryRepo;
import QuickOrder.Restauration.Repository.PLatRepo;
import QuickOrder.Restauration.Repository.TableRestaurantRepo;
import QuickOrder.Restauration.Repository.IngrediantRepositoryRepo;
import org.junit.jupiter.api.Test;
import org.springframework.boot.CommandLineRunner;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.atomic.AtomicLong;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class RestaurationApplicationTests {

	@Test
	void seedsAllImageDishesWithoutReplacingExistingMenuDataOrDuplicatingOnRestart() throws Exception {
		CategoryRepo categoryRepo = mock(CategoryRepo.class);
		PLatRepo platRepo = mock(PLatRepo.class);
		List<Categorie> categories = new ArrayList<>();
		List<Plat> plats = new ArrayList<>();
		AtomicLong categoryIds = new AtomicLong(2);
		AtomicLong platIds = new AtomicLong(4);

		Categorie fastFood = category(1L, "Fast Food");
		Categorie pizzas = category(2L, "Pizzas");
		categories.addAll(List.of(fastFood, pizzas));
		plats.add(plat(1L, "Tacos", fastFood, "42.00"));
		plats.add(plat(2L, "Cheeseburger", fastFood, "48.00"));
		plats.add(plat(3L, "Pizza Margherita", pizzas, "55.00"));
		plats.add(plat(4L, "Pizza Végétarienne", pizzas, "59.00"));

		when(categoryRepo.findAll()).thenAnswer(invocation -> new ArrayList<>(categories));
		when(categoryRepo.save(any(Categorie.class))).thenAnswer(invocation -> {
			Categorie category = invocation.getArgument(0);
			category.setId(categoryIds.incrementAndGet());
			categories.add(category);
			return category;
		});
		when(platRepo.findByCategorie_IdAndNomIgnoreCase(anyLong(), anyString())).thenAnswer(invocation -> {
			Long categoryId = invocation.getArgument(0);
			String name = invocation.getArgument(1);
			return plats.stream()
					.filter(plat -> categoryId.equals(plat.getCategorie().getId()))
					.filter(plat -> name.equalsIgnoreCase(plat.getNom()))
					.findFirst();
		});
		when(platRepo.save(any(Plat.class))).thenAnswer(invocation -> {
			Plat plat = invocation.getArgument(0);
			if (plat.getId() == null) {
				plat.setId(platIds.incrementAndGet());
				plats.add(plat);
			}
			return plat;
		});

		CommandLineRunner initializer = new RestaurationApplication().initDatabase(
				categoryRepo,
				platRepo,
				mock(TableRestaurantRepo.class),
				mock(IngrediantRepositoryRepo.class));
		initializer.run();
		initializer.run();

		assertEquals(15, plats.size());
		assertEquals(7, categories.size());
		assertEquals(15, plats.stream().map(Plat::getImageUrl).distinct().count());
		assertEquals(new BigDecimal("42.00"), findPlat(plats, "Tacos").getPrix());
		assertEquals("/images/taco.jpg", findPlat(plats, "Tacos").getImageUrl());
	}

	private static Categorie category(Long id, String name) {
		Categorie category = new Categorie();
		category.setId(id);
		category.setNom(name);
		category.setActive(true);
		category.setDisponible(true);
		return category;
	}

	private static Plat plat(Long id, String name, Categorie category, String price) {
		Plat plat = new Plat();
		plat.setId(id);
		plat.setNom(name);
		plat.setPrix(new BigDecimal(price));
		plat.setDisponible(true);
		plat.setCategorie(category);
		return plat;
	}

	private static Plat findPlat(List<Plat> plats, String name) {
		return plats.stream()
				.filter(plat -> name.equalsIgnoreCase(plat.getNom()))
				.findFirst()
				.orElseThrow();
	}
}
