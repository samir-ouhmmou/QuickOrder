package QuickOrder.Restauration;

import QuickOrder.Restauration.Model.Categorie;
import QuickOrder.Restauration.Model.Plat;
import QuickOrder.Restauration.Repository.CategoryRepo;
import QuickOrder.Restauration.Repository.ClientRepo;
import QuickOrder.Restauration.Repository.PLatRepo;
import QuickOrder.Restauration.Repository.UtilisateurRepo;
import QuickOrder.Restauration.Repository.TableRestaurantRepo;
import QuickOrder.Restauration.Repository.IngrediantRepositoryRepo;
import QuickOrder.Restauration.Model.TableRestaurant;
import QuickOrder.Restauration.Model.Etat;
import QuickOrder.Restauration.Model.Ingredient;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.security.crypto.password.PasswordEncoder;
import java.math.BigDecimal;
import java.util.List;

@SpringBootApplication
public class RestaurationApplication {

	public static void main(String[] args) {
		SpringApplication.run(RestaurationApplication.class, args);
	}

	@Bean
	CommandLineRunner initDatabase(
			CategoryRepo categoryRepo,
			PLatRepo platRepo,
			TableRestaurantRepo tableRestaurantRepo,
			IngrediantRepositoryRepo ingredientRepository) {

		return args -> {
			if (tableRestaurantRepo.count() == 0) {
				List<TableRestaurant> tables = List.of(
						createTable(1, 2),
						createTable(2, 2),
						createTable(3, 2),
						createTable(4, 2),
						createTable(5, 4),
						createTable(6, 4),
						createTable(7, 4),
						createTable(8, 4),
						createTable(9, 6),
						createTable(10, 6)
				);
				tableRestaurantRepo.saveAll(tables);
				System.out.println("Tables initiales insérées : " + tables.size());
			}
			if (ingredientRepository.count() == 0) {
				List<Ingredient> ingredients = List.of(
						createIngredient("Farine", "kg", 18, 5),
						createIngredient("Tomate", "kg", 12, 4),
						createIngredient("Poulet", "kg", 8, 3),
						createIngredient("Riz", "kg", 20, 6),
						createIngredient("Huile d'olive", "L", 6, 2),
						createIngredient("Oignon", "kg", 10, 3),
						createIngredient("Citron", "kg", 4, 2),
						createIngredient("Sucre", "kg", 15, 4)
				);
				ingredientRepository.saveAll(ingredients);
				System.out.println("Ingrédients initiaux insérés : " + ingredients.size());
			}

			// Vérifier si les catégories existent déjà
			if (categoryRepo.count() > 0) {
				System.out.println("Les données existent déjà !");
				return;
			}

			// ==============================
			// 1. CRÉATION DES CATÉGORIES
			// ==============================

			Categorie entree = new Categorie();
			entree.setNom("Entrées");
			entree.setDescription("Entrées marocaines et salades");
			entree.setActive(true);
			entree.setDisponible(true);

			Categorie platPrincipal = new Categorie();
			platPrincipal.setNom("Plats principaux");
			platPrincipal.setDescription("Plats traditionnels marocains");
			platPrincipal.setActive(true);
			platPrincipal.setDisponible(true);

			Categorie dessert = new Categorie();
			dessert.setNom("Desserts");
			dessert.setDescription("Desserts marocains");
			dessert.setActive(true);
			dessert.setDisponible(true);

			Categorie boisson = new Categorie();
			boisson.setNom("Boissons");
			boisson.setDescription("Boissons chaudes et froides");
			boisson.setActive(true);
			boisson.setDisponible(true);

			List<Categorie> categories = categoryRepo.saveAll(
					List.of(entree, platPrincipal, dessert, boisson)
			);

			// ==============================
			// 2. CRÉATION DES PLATS
			// ==============================

			Plat saladeMarocaine = new Plat();
			saladeMarocaine.setNom("Salade marocaine");
			saladeMarocaine.setDescription("Tomates, concombres, oignons et huile d'olive");
			saladeMarocaine.setPrix(new BigDecimal("25.00"));
			saladeMarocaine.setDisponible(true);
			saladeMarocaine.setCategorie(entree);

			Plat briouate = new Plat();
			briouate.setNom("Briouates au fromage");
			briouate.setDescription("Feuilles de brick croustillantes au fromage");
			briouate.setPrix(new BigDecimal("30.00"));
			briouate.setDisponible(true);
			briouate.setCategorie(entree);

			Plat tajinePoulet = new Plat();
			tajinePoulet.setNom("Tajine de poulet");
			tajinePoulet.setDescription("Poulet aux olives et citron confit");
			tajinePoulet.setPrix(new BigDecimal("65.00"));
			tajinePoulet.setDisponible(true);
			tajinePoulet.setCategorie(platPrincipal);

			Plat couscous = new Plat();
			couscous.setNom("Couscous marocain");
			couscous.setDescription("Couscous aux légumes et viande");
			couscous.setPrix(new BigDecimal("70.00"));
			couscous.setDisponible(true);
			couscous.setCategorie(platPrincipal);

			Plat pastilla = new Plat();
			pastilla.setNom("Pastilla au poulet");
			pastilla.setDescription("Pastilla traditionnelle aux amandes");
			pastilla.setPrix(new BigDecimal("75.00"));
			pastilla.setDisponible(true);
			pastilla.setCategorie(platPrincipal);

			Plat chebakia = new Plat();
			chebakia.setNom("Chebakia");
			chebakia.setDescription("Pâtisserie marocaine au miel et sésame");
			chebakia.setPrix(new BigDecimal("20.00"));
			chebakia.setDisponible(true);
			chebakia.setCategorie(dessert);

			Plat the = new Plat();
			the.setNom("Thé à la menthe");
			the.setDescription("Thé marocain traditionnel à la menthe");
			the.setPrix(new BigDecimal("12.00"));
			the.setDisponible(true);
			the.setCategorie(boisson);

			Plat jusOrange = new Plat();
			jusOrange.setNom("Jus d'orange");
			jusOrange.setDescription("Jus d'orange frais");
			jusOrange.setPrix(new BigDecimal("15.00"));
			jusOrange.setDisponible(true);
			jusOrange.setCategorie(boisson);

			platRepo.saveAll(List.of(
					saladeMarocaine,
					briouate,
					tajinePoulet,
					couscous,
					pastilla,
					chebakia,
					the,
					jusOrange
			));

			System.out.println("==================================");
			System.out.println("Données initiales insérées !");
			System.out.println("Catégories : " + categoryRepo.count());
			System.out.println("Plats : " + platRepo.count());
			System.out.println("==================================");
		};
	}

	private TableRestaurant createTable(int numero, int capacite) {
		TableRestaurant table = new TableRestaurant();
		table.setNumero(numero);
		table.setCapacite(capacite);
		table.setEtat(Etat.LIBRE);
		return table;
	}

	private Ingredient createIngredient(String nom, String unit, int quantite, int seuil) {
		Ingredient ingredient = new Ingredient();
		ingredient.setNom(nom);
		ingredient.setUnit(unit);
		ingredient.setQuantiteStock(quantite);
		ingredient.setSeuilAlert(seuil);
		return ingredient;
	}
}
