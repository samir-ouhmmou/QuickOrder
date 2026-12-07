package QuickOrder.Restauration;

import QuickOrder.Restauration.Model.Categorie;
import QuickOrder.Restauration.Model.Plat;
import QuickOrder.Restauration.Repository.CategoryRepo;
import QuickOrder.Restauration.Repository.PLatRepo;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@SpringBootApplication
public class RestaurationApplication {

	private record PlatInitial(
			String nom,
			String description,
			String prix,
			String categorie,
			String imageUrl
	) {}

	private static final List<PlatInitial> PLATS_INITIAUX = List.of(
			new PlatInitial(
					"Poulet rôti aux olives",
					"Poulet rôti aux olives et au citron confit.",
					"85.00",
					"Plats marocains",
					"/images/djaj.jpg"
			),
			new PlatInitial(
					"Cheeseburger",
					"Burger au fromage, légumes frais et sauce maison.",
					"60.00",
					"Fast Food",
					"/images/dmana_burger.jpg"
			),
			new PlatInitial(
					"Poulet croustillant et frites",
					"Morceaux de poulet croustillants servis avec des frites.",
					"55.00",
					"Fast Food",
					"/images/dmana_plat.jpg"
			),
			new PlatInitial(
					"Sushi assortis",
					"Assortiment de sushi préparés avec du poisson et des légumes frais.",
					"90.00",
					"Cuisine japonaise",
					"/images/dmana_suchi.jpg"
			),
			new PlatInitial(
					"Harira marocaine",
					"Soupe marocaine aux tomates, lentilles et pois chiches.",
					"25.00",
					"Entrées",
					"/images/harira.jpg"
			),
			new PlatInitial(
					"Kabsa au poulet",
					"Riz parfumé aux épices, accompagné de poulet rôti.",
					"80.00",
					"Cuisine du monde",
					"/images/kabsa.jpg"
			),
			new PlatInitial(
					"Mini pastillas aux crevettes",
					"Bouchées croustillantes garnies de crevettes.",
					"35.00",
					"Entrées",
					"/images/peiti_pastilla.jpg"
			),
			new PlatInitial(
					"Pizza Margherita",
					"Pizza à la tomate, mozzarella et basilic.",
					"55.00",
					"Pizzas",
					"/images/pizza1.jpg"
			),
			new PlatInitial(
					"Pizza Végétarienne",
					"Pizza garnie de légumes et d'herbes fraîches.",
					"60.00",
					"Pizzas",
					"/images/pizza2.jpg"
			),
			new PlatInitial(
					"Tacos",
					"Tacos garni de viande, légumes et sauce.",
					"50.00",
					"Fast Food",
					"/images/taco.jpg"
			),
			new PlatInitial(
					"Tajine de viande aux pruneaux",
					"Tajine mijoté aux pruneaux, amandes et graines de sésame.",
					"95.00",
					"Plats marocains",
					"/images/ttajine.jpg"
			),
			new PlatInitial(
					"Tajine de poulet aux citrons confits",
					"Tajine de poulet aux olives et citrons confits.",
					"75.00",
					"Plats marocains",
					"/images/plats/tajine.avif"
			),
			new PlatInitial(
					"Couscous marocain",
					"Couscous traditionnel garni de légumes.",
					"80.00",
					"Plats marocains",
					"/images/plats/conscous.avif"
			),
			new PlatInitial(
					"Pastilla au poulet",
					"Pastilla croustillante au poulet et aux amandes.",
					"70.00",
					"Plats marocains",
					"/images/plats/pastilla.avif"
			),
			new PlatInitial(
					"Thé à la menthe",
					"Thé marocain préparé avec de la menthe fraîche.",
					"12.00",
					"Boissons",
					"/images/plats/na3na3.avif"
			)
	);

	public static void main(String[] args) {
		SpringApplication.run(RestaurationApplication.class, args);
	}

	@Bean
	CommandLineRunner initDatabase(CategoryRepo categoryRepo, PLatRepo platRepo) {
		return args -> {
			Map<String, Categorie> categories = new HashMap<>();
			for (Categorie category : categoryRepo.findAll()) {
				if (category.getNom() != null) {
					categories.putIfAbsent(normalize(category.getNom()), category);
				}
			}

			int created = 0;
			int imagesAdded = 0;
			for (PlatInitial initial : PLATS_INITIAUX) {
				String categoryKey = normalize(initial.categorie());
				Categorie category = categories.get(categoryKey);
				if (category == null) {
					category = new Categorie();
					category.setNom(initial.categorie());
					category.setDescription(descriptionCategorie(initial.categorie()));
					category.setActive(true);
					category.setDisponible(true);
					category = categoryRepo.save(category);
					categories.put(categoryKey, category);
				}

				var existing = platRepo.findByCategorie_IdAndNomIgnoreCase(
						category.getId(),
						initial.nom()
				);
				if (existing.isPresent()) {
					Plat plat = existing.get();
					if (plat.getImageUrl() == null || plat.getImageUrl().isBlank()) {
						plat.setImageUrl(initial.imageUrl());
						platRepo.save(plat);
						imagesAdded++;
					}
					continue;
				}

				Plat plat = new Plat();
				plat.setNom(initial.nom());
				plat.setDescription(initial.description());
				plat.setPrix(new BigDecimal(initial.prix()));
				plat.setImageUrl(initial.imageUrl());
				plat.setDisponible(true);
				plat.setCategorie(category);
				platRepo.save(plat);
				created++;
			}

			System.out.printf(
					"Menu initial vérifié : %d plats créés, %d images ajoutées aux plats existants.%n",
					created,
					imagesAdded
			);
		};
	}

	private static String normalize(String value) {
		return value.toLowerCase(Locale.ROOT);
	}

	private static String descriptionCategorie(String nom) {
		return switch (nom) {
			case "Entrées" -> "Soupes et bouchées à partager.";
			case "Plats marocains" -> "Les recettes traditionnelles de la maison.";
			case "Fast Food" -> "Burgers, tacos et plats rapides.";
			case "Cuisine japonaise" -> "Sushi et spécialités japonaises.";
			case "Cuisine du monde" -> "Plats et saveurs venus d'ailleurs.";
			case "Pizzas" -> "Pizzas préparées à la commande.";
			case "Boissons" -> "Boissons chaudes et fraîches.";
			default -> "Plats préparés à la commande.";
		};
	}
}
