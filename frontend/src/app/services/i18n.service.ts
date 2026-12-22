import { isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';

export type AppLang = 'fr' | 'ar';

const LANG_KEY = 'quickorder_lang';

const TRANSLATIONS = {
  fr: {
    // Navbar
    'nav.about': 'À propos',
    'nav.menus': 'Menus',
    'nav.services': 'Services',
    'nav.reserve': 'Commander',
    'nav.gallery': 'Galerie',
    'nav.testimonials': 'Avis',
    'nav.manager': 'Gestion',
    'nav.tables': 'Tables',
    'nav.stock': 'Stock',
    'nav.payments': 'Paiements',
    'nav.myOrders': 'Mes commandes',
    'nav.myProfile': 'Mon profil',
    'nav.login': 'Se connecter',
    'nav.logout': 'Se déconnecter',
    'nav.openMenu': 'Ouvrir le menu',
    'nav.langSwitch': 'Langue',

    // Hero
    'hero.title1': 'Découvrez la cuisine',
    'hero.titleHighlight': 'marocaine',
    'hero.title2': 'authentique',
    'hero.text':
      'Dar Dmana vous fait découvrir toute la richesse des saveurs et des traditions du Maroc, préparées avec soin.',
    'hero.ctaOrder': 'Commander maintenant',
    'hero.ctaChefs': 'Découvrir nos chefs',
    'hero.scrollDown': 'Défiler vers le bas',

    // Home — About
    'home.aboutCaption': 'Le goût du Maroc',
    'home.aboutEyebrow': 'Notre histoire',
    'home.aboutTitle': 'Un petit goût du',
    'home.aboutHighlight': 'Maroc',
    'home.aboutP1':
      'Chez Dar Dmana, la cuisine rassemble les gens. Nous célébrons les saveurs généreuses, les traditions colorées et l’hospitalité chaleureuse du Maroc.',
    'home.aboutP2':
      'Des tajines mijotés lentement au couscous festif, chaque menu est préparé avec soin pour vos moments de partage autour de la table.',
    'home.aboutCta': 'Découvrir notre carte',

    // Home — Services
    'home.servicesEyebrow': 'Fait pour partager',
    'home.servicesTitle': 'Une table pour',
    'home.servicesHighlight': 'chaque occasion',
    'home.servicesSubtitle':
      'Un service traiteur attentionné inspiré par la richesse de l’hospitalité marocaine.',
    'home.servicesCta': 'Commander une table',
    'home.service1Title': 'Mariages & fêtes',
    'home.service1Desc':
      'Une table marocaine généreuse, préparée avec soin pour les moments que vous voulez garder en mémoire.',
    'home.service2Title': 'Réunions privées',
    'home.service2Desc':
      'Rassemblez famille et amis autour de plats traditionnels faits pour être partagés.',
    'home.service3Title': 'Événements professionnels',
    'home.service3Desc':
      'Offrez à vos invités un accueil chaleureux avec des saveurs authentiques et un service attentif.',

    // Home — Chefs
    'home.chefsTitle': 'Découvrez nos',
    'home.chefsHighlight': 'chefs',
    'home.chefsSubtitle': 'La passion et le savoir-faire derrière chaque plat servi à votre table.',
    'home.chef1Name': 'Chef Taoufik El Mansouri',
    'home.chef1Role': 'Chef exécutif',
    'home.chef1Bio':
      'Avec plus de quinze ans d’expérience dans la cuisine marocaine traditionnelle, Taoufik maîtrise les tajines mijotés et les grands banquets. Chaque plat porte les saveurs transmises par sa famille.',
    'home.chef2Name': 'Chef Athmane Mezine',
    'home.chef2Role': 'Chef pizzas & spécialités',
    'home.chef2Bio':
      'Athmane apporte une touche d’élégance à chaque événement, des pastillas raffinées aux pizzas maison. Sa passion est de marier des ingrédients authentiques à une présentation moderne.',

    // Home — Gallery
    'home.galleryEyebrow': 'De notre cuisine',
    'home.galleryTitle': 'Un festin pour',
    'home.galleryHighlight': 'les sens',
    'home.gallerySubtitle': 'Un aperçu des couleurs et des saveurs qui vous attendent à table.',
    'home.gallery1': 'Tajine mijoté',
    'home.gallery2': 'Pastilla dorée',
    'home.gallery3': 'Couscous du vendredi',
    'home.gallery4': 'Thé à la menthe',

    // Home — Testimonials
    'home.testiEyebrow': 'Autour de la table',
    'home.testiTitle': 'Des moments à',
    'home.testiHighlight': 'retenir',
    'home.testiSubtitle': 'Un bon repas transforme un rassemblement en souvenir inoubliable.',
    'home.testi1Quote':
      'Des plats magnifiquement présentés et des saveurs généreuses qui ont rendu notre fête de famille vraiment spéciale.',
    'home.testi1Occasion': 'Fête de famille',
    'home.testi2Quote':
      'L’accueil chaleureux et le menu traditionnel ont réuni tout le monde autour de la table.',
    'home.testi2Occasion': 'Réunion privée',
    'home.testi3Quote': 'Une façon mémorable de partager la cuisine marocaine avec nos invités.',
    'home.testi3Occasion': 'Événement spécial',

    // Home — Footer
    'footer.brandDesc': 'Cuisine marocaine authentique et hospitalité chaleureuse pour chaque occasion.',
    'footer.explore': 'Explorer',
    'footer.contact': 'Contactez-nous',
    'footer.openMaps': 'Ouvrir dans Google Maps ↗',
    'footer.follow': 'Suivez-nous',
    'footer.backToTop': 'Haut de page ↑',
    'footer.address': 'Faculté des sciences, Oujda',

    // Carte
    'carte.eyebrow': 'Les saveurs du Maroc',
    'carte.title': 'Notre',
    'carte.titleHighlight': 'carte',
    'carte.subtitle':
      'Choisissez une catégorie pour découvrir ses plats, ou recherchez directement vos envies.',
    'carte.cta': 'Composer une commande',
    'carte.searchLabel': 'Rechercher un plat',
    'carte.searchPlaceholder': 'Ex. tajine, couscous...',
    'carte.loading': 'Chargement du catalogue...',
    'carte.emptyCategories': "Aucune catégorie n'est disponible pour le moment.",
    'carte.viewDishes': 'Voir les plats',
    'carte.viewDetails': 'Voir les détails',
    'carte.noResults': 'Aucun plat ne correspond à votre recherche.',
    'carte.showCategories': 'Voir les catégories',
    'carte.dishSingular': 'plat',
    'carte.dishPlural': 'plats',
    'carte.availableSingular': 'disponible',
    'carte.availablePlural': 'disponibles',

    // Plats par catégorie
    'plat.back': 'Toutes les catégories',
    'plat.eyebrow': 'Les saveurs du Maroc',
    'plat.titlePrefix': 'Nos',
    'plat.subtitle':
      'Des recettes généreuses, préparées avec soin et pensées pour être partagées.',
    'plat.myCart': 'Voir mon panier',
    'plat.loading': 'Chargement des plats...',
    'plat.empty': "Aucun plat n'est disponible dans cette catégorie.",
    'plat.homemade': 'Fait maison',
    'plat.allergens': 'Allergènes :',
    'plat.prepPrefix': 'Préparation : ~',
    'plat.unavailable': 'Indisponible',
    'plat.addToCart': '+ Ajouter au panier',
    'plat.otherCategories': 'Autres catégories',
    'plat.goToCart': 'Aller au panier',

    // Détails du plat
    'details.back': 'Retour à la carte',
    'details.loading': 'Chargement des détails du plat...',
    'details.eyebrow': 'Détails du plat',
    'details.noDescription': 'Aucune description disponible.',
    'details.noPrice': 'Prix non renseigné',
    'details.prepTime': 'Temps de préparation estimé :',
    'details.allergens': 'Allergènes :',
    'details.importantInfo': 'Informations importantes :',
    'details.available': 'Disponible',
    'details.unavailable': 'Indisponible',
    'details.unknownAvailability': 'Disponibilité non renseignée',

    // Restaurant / Commande
    'order.back': '← Retour à l’accueil',
    'order.eyebrow': 'Dar Dmana · Cuisine marocaine',
    'order.title': 'Composez votre',
    'order.titleHighlight': 'commande',
    'order.subtitle':
      'Choisissez vos plats, ajustez les quantités et vérifiez votre récapitulatif.',
    'order.qrNoticePrefix': 'Commande depuis le QR code de la',
    'order.qrTableWord': 'Table',
    'order.qrNoticeSuffix': '(mode « Sur place » présélectionné).',
    'order.loginLink': 'Connectez-vous',
    'order.loginNoticeSuffix': 'avec un compte client pour enregistrer votre commande.',
    'order.savedPrefix': 'Commande n°',
    'order.savedMid': 'enregistrée',
    'order.totalLabel': 'Total :',
    'order.trackLive': 'Suivre en direct',
    'order.choosePayment': 'Choisir un mode de paiement',
    'order.freeRewardNotice': 'Votre repas offert sera préparé, aucun paiement n’est nécessaire.',
    'order.menuTitle': 'Notre menu',
    'order.loadingMenu': 'Chargement du menu…',
    'order.noCategories': 'Aucune catégorie disponible pour le moment.',
    'order.noDishesInCategory': 'Aucun plat disponible dans cette catégorie.',
    'order.add': 'Ajouter',
    'order.summaryTitle': 'Récapitulatif',
    'order.emptyCart': 'Votre commande est vide.',
    'order.remove': 'Retirer',
    'order.total': 'Total',
    'order.modeLegend': 'Mode de commande',
    'order.modeSurPlace': 'Sur place',
    'order.modeEmporter': 'À emporter',
    'order.modeDeliveryLegend': 'Comment souhaitez-vous recevoir votre commande ?',
    'order.modeDomicile': 'Livraison à domicile',
    'order.deliveryFree': 'Gratuite',
    'order.tableLabel': 'Table',
    'order.required': '(obligatoire)',
    'order.chooseTable': 'Choisir une table',
    'order.places': 'places',
    'order.addressLabel': 'Adresse de livraison',
    'order.addressPlaceholder': 'Rue, numéro, quartier, ville',
    'order.loyaltyTitle': 'Vos repas offerts',
    'order.loyaltyPointsPrefix': 'Vous avez',
    'order.loyaltyPointsSuffix': 'commande(s) payée(s). Un repas est offert tous les 10 achats.',
    'order.rewardSelectLabel': 'Choisissez votre plat offert',
    'order.rewardNone': 'Ne pas utiliser maintenant',
    'order.rewardHint': 'Un seul repas offert peut être utilisé par commande.',
    'order.loyaltyRemainingPrefix': 'Encore',
    'order.loyaltyRemainingSuffix': 'commande(s) payée(s) avant le prochain repas offert.',
    'order.rewardBadge': 'repas offert',
    'order.rewardSub': 'Récompense fidélité',
    'order.free': 'Offert',
    'order.sending': 'Envoi en cours…',
    'order.submit': 'Confirmer la commande',
    'order.allergens': 'Allergènes :',
    'order.prepPrefix': 'Préparation : ~',

    // Historique
    'history.back': '← Retour à la carte',
    'history.eyebrow': 'Espace client',
    'history.title': 'Historique des',
    'history.titleHighlight': 'commandes',
    'history.subtitle': 'Retrouvez vos commandes précédentes et consultez leur statut.',
    'history.loading': 'Chargement de vos commandes…',
    'history.emptyTitle': 'Aucune commande pour le moment',
    'history.emptyText': 'Vos prochaines commandes apparaîtront ici.',
    'history.emptyAction': 'Passer une commande',
    'history.orderNumber': 'Commande n°',
    'history.deliveryTo': 'Livraison à :',
    'history.rewardUsed': 'Cette commande utilise un repas offert.',
    'history.trackLive': 'Suivre en direct',
    'history.viewPayment': 'Consulter le paiement',

    // Suivi
    'tracking.back': '← Mes commandes',
    'tracking.loading': 'Chargement du suivi de votre commande…',
    'tracking.retry': 'Réessayer',
    'tracking.eyebrow': 'Suivi en direct · Dar Dmana',
    'tracking.orderLabel': 'Commande',
    'tracking.live': 'En direct',
    'tracking.polling': 'Reconnexion auto',
    'tracking.closed': 'Suivi terminé',
    'tracking.readyTitle': 'Votre commande est prête !',
    'tracking.cancelledTitle': 'Commande annulée',
    'tracking.lastUpdate': 'Dernière mise à jour :',
    'tracking.managePayment': 'Gérer le paiement',
    'tracking.refresh': 'Actualiser',
    'tracking.enableNotif': "M'alerter quand elle est prête",
    'tracking.placedOn': 'Passée le',
    'tracking.mode': 'Mode',
    'tracking.deliveryAddress': 'Adresse de livraison',
    'tracking.stepRecue': 'Reçue',
    'tracking.stepRecueDesc': 'Votre commande a bien été enregistrée.',
    'tracking.stepPrep': 'En préparation',
    'tracking.stepPrepDesc': 'Notre cuisine prépare vos plats.',
    'tracking.stepPrete': 'Prête',
    'tracking.stepPreteDesc': 'Votre commande est prête.',
    'tracking.stepTerminee': 'Terminée',
    'tracking.stepTermineeDesc': 'Commande remise. Bon appétit !',

    // Paiement
    'payment.back': '← Retour à la commande',
    'payment.eyebrow': 'Dar Dmana · Paiement',
    'payment.title': 'Finaliser le',
    'payment.titleHighlight': 'paiement',
    'payment.subtitle': 'Choisissez le mode souhaité et vérifiez le statut de votre paiement.',
    'payment.loading': 'Chargement de la commande…',
    'payment.summaryEyebrow': 'Récapitulatif',
    'payment.orderNumber': 'Commande n°',
    'payment.freeOrder': 'Cette commande est entièrement offerte : aucun paiement n’est nécessaire.',
    'payment.noPaymentYet': 'Aucun paiement n’a encore été enregistré.',
    'payment.methodLegend': 'Mode de paiement',
    'payment.cash': 'Espèces',
    'payment.cashDesc': 'À régler auprès du restaurant.',
    'payment.card': 'Carte bancaire',
    'payment.cardDesc': 'Paiement en ligne simulé, sans débit.',
    'payment.cardHolder': 'Nom du titulaire',
    'payment.cardHolderPlaceholder': 'Prénom Nom',
    'payment.cardHolderError': 'Indiquez le nom du titulaire.',
    'payment.cardNumber': 'Numéro de carte',
    'payment.cardNumberError': 'Le numéro doit contenir 16 chiffres.',
    'payment.cardExpiry': 'Expiration (MM/AA)',
    'payment.cardExpiryError': 'Date invalide ou carte expirée.',
    'payment.cardCvc': 'CVC',
    'payment.cardCvcError': 'Le CVC contient 3 chiffres.',
    'payment.notice':
      'Simulation : aucun paiement réel n’est effectué ici. N’utilisez pas une vraie carte ; les informations saisies ne sont ni envoyées ni enregistrées.',
    'payment.saving': 'Paiement…',
    'payment.pay': 'Payer',
    'payment.submit': 'Enregistrer le mode de paiement',
    'payment.cancelled': 'Cette commande a été annulée.',
    'payment.alreadyPaid': 'Cette commande est déjà marquée comme payée.',

    // Profil
    'profile.eyebrow': 'Espace client',
    'profile.title': 'Mon',
    'profile.titleHighlight': 'profil',
    'profile.subtitle': 'Consultez vos informations personnelles et mettez à jour votre nom ou prénom.',
    'profile.loading': 'Chargement de votre profil…',
    'profile.firstName': 'Prénom',
    'profile.firstNameRequired': 'Le prénom est obligatoire.',
    'profile.lastName': 'Nom',
    'profile.lastNameRequired': 'Le nom est obligatoire.',
    'profile.email': 'Adresse e-mail',
    'profile.emailHint': 'L’adresse e-mail n’est pas modifiable depuis cette page.',
    'profile.saving': 'Enregistrement…',
    'profile.submit': 'Enregistrer les modifications',

    // Login & Inscription
    'login.eyebrow': 'Dar Dmana · Cuisine marocaine',
    'login.heroTitle': 'Les saveurs du Maroc,',
    'login.heroHighlight': 'à votre table.',
    'login.heroDesc': 'Connectez-vous pour découvrir notre carte et retrouver vos plats préférés.',
    'login.welcomeBack': 'Heureux de vous revoir',
    'login.title': 'Connexion',
    'login.cartHint': 'Connectez-vous pour ajouter ce plat à votre panier.',
    'login.subtitle': 'Entrez vos identifiants pour continuer.',
    'login.google': 'Continuer avec Google',
    'login.orEmail': 'ou avec votre email',
    'login.emailLabel': 'Adresse email',
    'login.emailError': 'Saisissez une adresse email valide.',
    'login.passwordLabel': 'Mot de passe',
    'login.passwordPlaceholder': 'Votre mot de passe',
    'login.show': 'Afficher',
    'login.hide': 'Masquer',
    'login.passwordError': 'Le mot de passe doit contenir au moins 6 caractères.',
    'login.remember': 'Rester connecté',
    'login.loading': 'Connexion en cours…',
    'login.submit': 'Se connecter',
    'login.noAccount': 'Pas encore de compte ?',
    'login.createAccount': 'Créer un compte',
    'login.backHome': '← Retour à l’accueil',
    'login.footer': 'Un bon repas commence par un bonjour.',
    'login.googleError': 'La connexion Google a échoué. Vérifiez votre compte Google et réessayez.',
    'login.accountCreated': 'Votre compte est créé. Connectez-vous pour continuer.',
    'login.accessDenied': 'Cette interface est réservée aux comptes gérant et administrateur.',

    'signup.heroTitle': 'Rejoignez-nous,',
    'signup.heroHighlight': 'la table est prête.',
    'signup.heroDesc': 'Créez votre compte pour commander, payer et suivre vos commandes.',
    'signup.eyebrow': 'Bienvenue',
    'signup.title': 'Créer un compte',
    'signup.subtitle': 'Quelques informations suffisent.',
    'signup.firstName': 'Prénom',
    'signup.firstNameError': 'Saisissez votre prénom.',
    'signup.lastName': 'Nom',
    'signup.lastNameError': 'Saisissez votre nom.',
    'signup.passwordPlaceholder': '8 caractères minimum',
    'signup.passwordError': 'Le mot de passe doit contenir entre 8 et 72 caractères.',
    'signup.confirmLabel': 'Confirmer le mot de passe',
    'signup.confirmError': 'Les deux mots de passe doivent être identiques.',
    'signup.loading': 'Création du compte…',
    'signup.submit': 'Créer mon compte',
    'signup.haveAccount': 'Déjà un compte ?',

    // Statuts & modes partagés
    'status.EN_ATTENTE': 'En attente',
    'status.EN_PREPARATION': 'En préparation',
    'status.PRETE': 'Prête',
    'status.SERVIE': 'Servie',
    'status.PAYEE': 'Payée',
    'status.ANNULEE': 'Annulée',
    'mode.SUR_PLACE': 'Sur place',
    'mode.A_EMPORTER': 'À emporter',
    'mode.A_DOMICILE': 'Livraison à domicile',
    'mode.UNKNOWN': 'Non précisé',
    'payStatus.EN_ATTENTE': 'En attente — aucun paiement confirmé',
    'payStatus.ACCEPTE': 'Paiement accepté',
    'payStatus.REFUSE': 'Paiement refusé',
    'payStatus.REMBOURSE': 'Paiement remboursé',
    'payMode.ESPECES': 'Espèces',
    'payMode.CARTE': 'Carte bancaire',
  },
  // الدارجة المغربية مكتوبة بالعربية
  ar: {
    // Navbar
    'nav.about': 'علينا',
    'nav.menus': 'المينو',
    'nav.services': 'الخدمات',
    'nav.reserve': 'طلب دابا',
    'nav.gallery': 'التصاور',
    'nav.testimonials': 'الآراء',
    'nav.manager': 'التسيير',
    'nav.tables': 'الطوابل',
    'nav.stock': 'السطوك',
    'nav.payments': 'الخلاص',
    'nav.myOrders': 'الطلبات ديالي',
    'nav.myProfile': 'البروفيل ديالي',
    'nav.login': 'دخل',
    'nav.logout': 'خرج',
    'nav.openMenu': 'حل المينو',
    'nav.langSwitch': 'اللغة',

    // Hero
    'hero.title1': 'ذوق الماكلة',
    'hero.titleHighlight': 'المغربية',
    'hero.title2': 'الأصيلة',
    'hero.text':
      'دار الضمانة كتجيب ليك البنة والتقاليد ديال المغرب، محضرة بالخاطر وخدمة زوينة بزاف.',
    'hero.ctaOrder': 'طلب من دابا',
    'hero.ctaChefs': 'تعرف على الشافات',
    'hero.scrollDown': 'هبط لتحت',

    // Home — About
    'home.aboutCaption': 'بنة المغرب',
    'home.aboutEyebrow': 'الحكاية ديالنا',
    'home.aboutTitle': 'شوية من بنة',
    'home.aboutHighlight': 'المغرب',
    'home.aboutP1':
      'فدار الضمانة، الماكلة هي اللي كتجمع الناس. كنحتافلو بالبنة ديال بلادنا، التقاليد الزوينة، والضيافة المغربية الدافئة.',
    'home.aboutP2':
      'من الطاجين الطايب على المهل حتى للكسكسو ديال الجمعة، كل مينو كنحضروه بعناية باش تفرح مع العائلة والأحباب.',
    'home.aboutCta': 'شوف المينو ديالنا',

    // Home — Services
    'home.servicesEyebrow': 'ديال اللمة والمشاركة',
    'home.servicesTitle': 'طبلة لكل',
    'home.servicesHighlight': 'مناسبة',
    'home.servicesSubtitle': 'خدمة زوينة مستوحاة من الكرم والضيافة المغربية.',
    'home.servicesCta': 'ريزرفي / طلب دابا',
    'home.service1Title': 'العراسات والحفلات',
    'home.service1Desc': 'طبلة مغربية سخية محضرة بالخاطر للمناسبات اللي بغيتي تعقل عليها ديما.',
    'home.service2Title': 'الجمعات العائلية',
    'home.service2Desc': 'جمع العائلة والصحاب على أطباق تقليدية بنينة ديال المشاركة.',
    'home.service3Title': 'لقاءات الخدمة والشركات',
    'home.service3Desc': 'ستقبل ضيافك مزيان بماكلة أصيلة وخدمة نقية وسريعة.',

    // Home — Chefs
    'home.chefsTitle': 'تعرف على',
    'home.chefsHighlight': 'الشافات ديالنا',
    'home.chefsSubtitle': 'الشغف والخبرة اللي ورا كل طبق كيوصل للطبلة ديالك.',
    'home.chef1Name': 'الشاف توفيق المنصوري',
    'home.chef1Role': 'الشاف الرئيسي',
    'home.chef1Bio':
      'أكثر من 15 عام ديال الخبرة فالكوزينة المغربية التقليدية. كيتقن الطواجن والعراضات، وكل طبق كيصاوبو فيه بنة الوصفات العائلية.',
    'home.chef2Name': 'الشاف عثمان مزين',
    'home.chef2Role': 'شاف البيتزا والأطباق الخاصة',
    'home.chef2Bio':
      'عثمان كيزيد لمسة راقية فكل مناسبة، من البسطيلة حتى للبيتزا ديال الدار. كيعجبو يجمع بين المكونات الأصيلة والتقديم العصري.',

    // Home — Gallery
    'home.galleryEyebrow': 'من الكوزينة ديالنا',
    'home.galleryTitle': 'متعة للعين',
    'home.galleryHighlight': 'وللذوق',
    'home.gallerySubtitle': 'نظرة صغيرة على الألوان والنكهات اللي كتسناك فالطبلة.',
    'home.gallery1': 'طاجين على المهل',
    'home.gallery2': 'بسطيلة محمرة',
    'home.gallery3': 'كسكسو ديال الجمعة',
    'home.gallery4': 'أتاي بالنعناع',

    // Home — Testimonials
    'home.testiEyebrow': 'حدا الطبلة',
    'home.testiTitle': 'لحظات كتبقى',
    'home.testiHighlight': 'فالبال',
    'home.testiSubtitle': 'الماكلة الزوينة كترد كل جمعة ذكرى ما كتنساش.',
    'home.testi1Quote':
      'الأطباق زوينة فالتقديم والبنة واعرة، خلات الحفلة ديال العائلة تكون مميزة بزاف.',
    'home.testi1Occasion': 'حفلة عائلية',
    'home.testi2Quote': 'الاستقبال الدافئ والمينو التقليدي جمعو كلشي حدا الطبلة وفرحو.',
    'home.testi2Occasion': 'جمعة خاصة',
    'home.testi3Quote': 'طريقة زوينة باش نشاركو الماكلة المغربية مع الضياف ديالنا.',
    'home.testi3Occasion': 'مناسبة خاصة',

    // Home — Footer
    'footer.brandDesc': 'ماكلة مغربية أصيلة وضيافة دافئة لكل مناسبة.',
    'footer.explore': 'تصفح',
    'footer.contact': 'تواصل معانا',
    'footer.openMaps': 'حل فـ Google Maps ↗',
    'footer.follow': 'تابعونا',
    'footer.backToTop': 'طلع للفوق ↑',
    'footer.address': 'كلية العلوم، وجدة',

    // Carte
    'carte.eyebrow': 'بنة المغرب',
    'carte.title': 'المينو',
    'carte.titleHighlight': 'ديالنا',
    'carte.subtitle': 'اختار شي صنف باش تشوف الأطباق ديالو، ولا قلب ديريكت على اللي بغيتي.',
    'carte.cta': 'بدا الطلب ديالك',
    'carte.searchLabel': 'قلب على شي طبق',
    'carte.searchPlaceholder': 'مثلاً: طاجين، كسكسو...',
    'carte.loading': 'كنحمّلو المينو...',
    'carte.emptyCategories': 'ما كاين حتى صنف دابا.',
    'carte.viewDishes': 'شوف الأطباق',
    'carte.viewDetails': 'شوف التفاصيل',
    'carte.noResults': 'ما لقينا حتى طبق بهاد السمية.',
    'carte.showCategories': 'رجع للأصناف',
    'carte.dishSingular': 'طبق',
    'carte.dishPlural': 'أطباق',
    'carte.availableSingular': 'كاين',
    'carte.availablePlural': 'كاينين',

    // Plats par catégorie
    'plat.back': 'كاع الأصناف',
    'plat.eyebrow': 'بنة المغرب',
    'plat.titlePrefix': 'أطباق',
    'plat.subtitle': 'وصفات بنينة ومحّضرة بالخاطر باش تشاركها مع الأحباب.',
    'plat.myCart': 'شوف البانيي',
    'plat.loading': 'كنحمّلو الأطباق...',
    'plat.empty': 'ما كاين حتى طبق فهاد الصنف.',
    'plat.homemade': 'ديال الدار',
    'plat.allergens': 'الحساسية:',
    'plat.prepPrefix': 'الوجاد: ~',
    'plat.unavailable': 'ما كاينش دابا',
    'plat.addToCart': '+ زيد فالبانيي',
    'plat.otherCategories': 'أصناف أخرى',
    'plat.goToCart': 'سير للبانيي',

    // Détails du plat
    'details.back': 'رجع للمينو',
    'details.loading': 'كنحمّلو تفاصيل الطبق...',
    'details.eyebrow': 'تفاصيل الطبق',
    'details.noDescription': 'ما كاينش وصف دابا.',
    'details.noPrice': 'الثمن ما محددش',
    'details.prepTime': 'وقت الوجاد تقريباً:',
    'details.allergens': 'الحساسية:',
    'details.importantInfo': 'معلومات مهمة:',
    'details.available': 'كاين دابا',
    'details.unavailable': 'ما كاينش دابا',
    'details.unknownAvailability': 'ما معروفش واش كاين',

    // Restaurant / Commande
    'order.back': '→ رجع للرئيسية',
    'order.eyebrow': 'دار الضمانة · ماكلة مغربية',
    'order.title': 'وجد',
    'order.titleHighlight': 'الطلب ديالك',
    'order.subtitle': 'اختار الأطباق اللي بغيتي، بدل الكمية وتأكد من الطوطال.',
    'order.qrNoticePrefix': 'راكم كتطلبو من QR ديال',
    'order.qrTableWord': 'الطابلة',
    'order.qrNoticeSuffix': '(اختاريناليك «فالبلاصة» أوتوماتيك).',
    'order.loginLink': 'دخل للحساب ديالك',
    'order.loginNoticeSuffix': 'باش تسجل الطلب ديالك.',
    'order.savedPrefix': 'الطلب رقم ',
    'order.savedMid': 'تسجل مزيان',
    'order.totalLabel': 'الطوطال:',
    'order.trackLive': 'تبعو ديريكت',
    'order.choosePayment': 'اختار طريقة الخلاص',
    'order.freeRewardNotice': 'هاد الوجبة فابور، ما تخلص والو.',
    'order.menuTitle': 'المينو ديالنا',
    'order.loadingMenu': 'كنحمّلو المينو…',
    'order.noCategories': 'ما كاين حتى صنف دابا.',
    'order.noDishesInCategory': 'ما كاين حتى طبق فهاد الصنف.',
    'order.add': 'زيد',
    'order.summaryTitle': 'الملخص',
    'order.emptyCart': 'البانيي ديالك خاوي.',
    'order.remove': 'حيد',
    'order.total': 'الطوطال',
    'order.modeLegend': 'كيفاش بغيتي الطلب؟',
    'order.modeSurPlace': 'فالبلاصة',
    'order.modeEmporter': 'تجيبو معاك',
    'order.modeDeliveryLegend': 'فين بغيتي يوصلك الطلب؟',
    'order.modeDomicile': 'ليفريزون للدار',
    'order.deliveryFree': 'فابور',
    'order.tableLabel': 'الطابلة',
    'order.required': '(ضروري)',
    'order.chooseTable': 'اختار طابلة',
    'order.places': 'بلايص',
    'order.addressLabel': 'العنوان ديال الليفريزون',
    'order.addressPlaceholder': 'الزنقة، الرقم، الحي، المدينة',
    'order.loyaltyTitle': 'الوجبات فابور ديالك',
    'order.loyaltyPointsPrefix': 'عندك',
    'order.loyaltyPointsSuffix': 'طلب(ات) مخلّصين. كل 10 طلبات كتربح وجبة فابور.',
    'order.rewardSelectLabel': 'اختار الطبق فابور ديالك',
    'order.rewardNone': 'ما نستعملهاش دابا',
    'order.rewardHint': 'وجبة وحدة فابور فكل طلب.',
    'order.loyaltyRemainingPrefix': 'باقي ليك',
    'order.loyaltyRemainingSuffix': 'طلب(ات) مخلّصين باش تربح الوجبة الجاية فابور.',
    'order.rewardBadge': 'وجبة فابور',
    'order.rewardSub': 'هدية الوفاء',
    'order.free': 'فابور',
    'order.sending': 'كنصيفطو الطلب…',
    'order.submit': 'أكد الطلب',
    'order.allergens': 'الحساسية:',
    'order.prepPrefix': 'الوجاد: ~',

    // Historique
    'history.back': '→ رجع للمينو',
    'history.eyebrow': 'فضاء الكليان',
    'history.title': 'تاريخ',
    'history.titleHighlight': 'الطلبات ديالي',
    'history.subtitle': 'شوف كاع الطلبات اللي دازو والحالة ديال كل واحد.',
    'history.loading': 'كنحمّلو الطلبات ديالك…',
    'history.emptyTitle': 'ما عندك حتى طلب دابا',
    'history.emptyText': 'الطلبات الجايين غادي يبانو هنا.',
    'history.emptyAction': 'دير طلب جديد',
    'history.orderNumber': 'طلب رقم ',
    'history.deliveryTo': 'ليفريزون لـ:',
    'history.rewardUsed': 'هاد الطلب فيه وجبة فابور.',
    'history.trackLive': 'تبعو ديريكت',
    'history.viewPayment': 'شوف الخلاص',

    // Suivi
    'tracking.back': '→ الطلبات ديالي',
    'tracking.loading': 'كنحمّلو متابعة الطلب…',
    'tracking.retry': 'عاود جرب',
    'tracking.eyebrow': 'متابعة ديريكت · دار الضمانة',
    'tracking.orderLabel': 'طلب',
    'tracking.live': 'ديريكت',
    'tracking.polling': 'كنعاودو نتصلو',
    'tracking.closed': 'سالات المتابعة',
    'tracking.readyTitle': 'الطلب ديالك واجد!',
    'tracking.cancelledTitle': 'الطلب تلغى',
    'tracking.lastUpdate': 'آخر تحديث:',
    'tracking.managePayment': 'شوف الخلاص',
    'tracking.refresh': 'حدث',
    'tracking.enableNotif': 'علمني ملي يوجد',
    'tracking.placedOn': 'دار نهار',
    'tracking.mode': 'الطريقة',
    'tracking.deliveryAddress': 'العنوان',
    'tracking.stepRecue': 'وصلنا',
    'tracking.stepRecueDesc': 'الطلب ديالك تسجل مزيان.',
    'tracking.stepPrep': 'كيتوجد',
    'tracking.stepPrepDesc': 'الكوزينة كتوجد ليك الأطباق.',
    'tracking.stepPrete': 'واجد',
    'tracking.stepPreteDesc': 'الطلب ديالك واجد!',
    'tracking.stepTerminee': 'سالى',
    'tracking.stepTermineeDesc': 'الطلب تسلم. بالصحة والراحة!',

    // Paiement
    'payment.back': '→ رجع للطلب',
    'payment.eyebrow': 'دار الضمانة · الخلاص',
    'payment.title': 'كمل',
    'payment.titleHighlight': 'الخلاص',
    'payment.subtitle': 'اختار طريقة الخلاص اللي بغيتي وتأكد من الحالة.',
    'payment.loading': 'كنحمّلو الطلب…',
    'payment.summaryEyebrow': 'الملخص',
    'payment.orderNumber': 'طلب رقم ',
    'payment.freeOrder': 'هاد الطلب فابور كامل، ما تخلص والو.',
    'payment.noPaymentYet': 'مازال ما تسجل حتى خلاص.',
    'payment.methodLegend': 'طريقة الخلاص',
    'payment.cash': 'كاش (Espece)',
    'payment.cashDesc': 'كتخلص فالمطعم ولا مع الليفرور.',
    'payment.card': 'لاكارط (Carte)',
    'payment.cardDesc': 'خلاص تجريبي أونلاين، ما كاينش تقطاع.',
    'payment.cardHolder': 'سمية مول لاكارط',
    'payment.cardHolderPlaceholder': 'السمية والكنية',
    'payment.cardHolderError': 'كتب سمية مول لاكارط.',
    'payment.cardNumber': 'نمرة لاكارط',
    'payment.cardNumberError': 'خاص النمرة تكون فيها 16 رقم.',
    'payment.cardExpiry': 'تاريخ الصلاحية (MM/AA)',
    'payment.cardExpiryError': 'التاريخ ما صحيحش ولا لاكارط مسالية.',
    'payment.cardCvc': 'CVC',
    'payment.cardCvcError': 'خاص CVC يكون فيه 3 أرقام.',
    'payment.notice':
      'تجريبي فقط: ما كاينش خلاص حقيقي هنا. ما تستعملش كارط حقيقية؛ المعلومات اللي كتكتب ما كتصيفطش وما كتسجلش.',
    'payment.saving': 'كنخلصو…',
    'payment.pay': 'خلص',
    'payment.submit': 'سجل طريقة الخلاص',
    'payment.cancelled': 'هاد الطلب تلغى.',
    'payment.alreadyPaid': 'هاد الطلب ديجا مخلّص.',

    // Profil
    'profile.eyebrow': 'فضاء الكليان',
    'profile.title': 'البروفيل',
    'profile.titleHighlight': 'ديالي',
    'profile.subtitle': 'شوف معلوماتك وبدل السمية ولا الكنية.',
    'profile.loading': 'كنحمّلو البروفيل…',
    'profile.firstName': 'السمية',
    'profile.firstNameRequired': 'السمية ضرورية.',
    'profile.lastName': 'الكنية',
    'profile.lastNameRequired': 'الكنية ضرورية.',
    'profile.email': 'الإيميل',
    'profile.emailHint': 'ما يمكنش تبدل الإيميل من هاد الصفحة.',
    'profile.saving': 'كنسجلو…',
    'profile.submit': 'سجل التعديلات',

    // Login & Inscription
    'login.eyebrow': 'دار الضمانة · ماكلة مغربية',
    'login.heroTitle': 'بنة المغرب،',
    'login.heroHighlight': 'فالطبلة ديالك.',
    'login.heroDesc': 'دخل باش تشوف المينو والطلبات المفضلة ديالك.',
    'login.welcomeBack': 'مرحبا بيك مرة أخرى',
    'login.title': 'دخل',
    'login.cartHint': 'دخل باش تزيد هاد الطبق فالبانيي.',
    'login.subtitle': 'كتب الإيميل والمودوباس ديالك.',
    'login.google': 'كمل بـ Google',
    'login.orEmail': 'ولا بالإيميل ديالك',
    'login.emailLabel': 'الإيميل',
    'login.emailError': 'كتب إيميل صحيح.',
    'login.passwordLabel': 'المودوباس',
    'login.passwordPlaceholder': 'المودوباس ديالك',
    'login.show': 'وريني',
    'login.hide': 'خبي',
    'login.passwordError': 'المودوباس خاص يكون فيه 6 حروف على الأقل.',
    'login.remember': 'بقى مدخلني',
    'login.loading': 'كندخلوك…',
    'login.submit': 'دخل',
    'login.noAccount': 'مازال ما عندكش كونط؟',
    'login.createAccount': 'دير كونط جديد',
    'login.backHome': '→ رجع للرئيسية',
    'login.footer': 'كل ماكلة بنينة كتبدا بسلام زوين.',
    'login.googleError': 'الدخول بـ Google ما نجحش. عاود جرب.',
    'login.accountCreated': 'الكونط ديالك تسجل. دخل باش تكمل.',
    'login.accessDenied': 'هاد البلاصة خاصة بالجيرون والأدمين.',

    'signup.heroTitle': 'مرحبا بيك،',
    'signup.heroHighlight': 'الطبلة واجدة.',
    'signup.heroDesc': 'دير كونط باش تطلب وتخلص وتبع الطلبات ديالك.',
    'signup.eyebrow': 'مرحبا',
    'signup.title': 'دير كونط جديد',
    'signup.subtitle': 'غير شوية د المعلومات ساهلين.',
    'signup.firstName': 'السمية',
    'signup.firstNameError': 'كتب سميتك.',
    'signup.lastName': 'الكنية',
    'signup.lastNameError': 'كتب كنيتك.',
    'signup.passwordPlaceholder': '8 حروف على الأقل',
    'signup.passwordError': 'المودوباس خاص يكون بين 8 و 72 حرف.',
    'signup.confirmLabel': 'عاود المودوباس',
    'signup.confirmError': 'خاص المودوباسات بجوج يكونو بحال بحال.',
    'signup.loading': 'كنصاوبو الكونط…',
    'signup.submit': 'صاوب الكونط ديالي',
    'signup.haveAccount': 'عندك ديجا كونط؟',

    // Statuts & modes partagés
    'status.EN_ATTENTE': 'كيتسنى',
    'status.EN_PREPARATION': 'كيتوجد',
    'status.PRETE': 'واجد',
    'status.SERVIE': 'تسلم',
    'status.PAYEE': 'مخلّص',
    'status.ANNULEE': 'تلغى',
    'mode.SUR_PLACE': 'فالبلاصة',
    'mode.A_EMPORTER': 'تجيبو معاك',
    'mode.A_DOMICILE': 'ليفريزون للدار',
    'mode.UNKNOWN': 'ما محددش',
    'payStatus.EN_ATTENTE': 'كيتسنى — مازال ما تأكدش الخلاص',
    'payStatus.ACCEPTE': 'الخلاص مقبول',
    'payStatus.REFUSE': 'الخلاص مرفوض',
    'payStatus.REMBOURSE': 'الفلوس رجعات',
    'payMode.ESPECES': 'كاش (Espece)',
    'payMode.CARTE': 'لاكارط (Carte)',
  },
} as const;

export type TranslationKey = keyof typeof TRANSLATIONS.fr;

@Injectable({ providedIn: 'root' })
export class I18nService {
  private readonly platformId = inject(PLATFORM_ID);
  readonly lang = signal<AppLang>(this.readInitialLang());
  readonly isArabic = computed(() => this.lang() === 'ar');

  constructor() {
    this.syncDocumentLang(this.lang());
  }

  setLang(lang: AppLang): void {
    this.lang.set(lang);
    this.syncDocumentLang(lang);
    if (isPlatformBrowser(this.platformId)) {
      localStorage.setItem(LANG_KEY, lang);
    }
  }

  toggleLang(): void {
    this.setLang(this.lang() === 'fr' ? 'ar' : 'fr');
  }

  t(key: TranslationKey): string {
    return TRANSLATIONS[this.lang()][key] ?? TRANSLATIONS.fr[key];
  }

  statusLabel(etat: string): string {
    const key = `status.${etat}` as TranslationKey;
    return key in TRANSLATIONS.fr ? this.t(key) : etat;
  }

  modeLabel(mode: string | null): string {
    if (!mode) return this.t('mode.UNKNOWN');
    const key = `mode.${mode}` as TranslationKey;
    return key in TRANSLATIONS.fr ? this.t(key) : mode;
  }

  paymentStatusLabel(etat: string): string {
    const key = `payStatus.${etat}` as TranslationKey;
    return key in TRANSLATIONS.fr ? this.t(key) : etat;
  }

  paymentModeLabel(mode: string): string {
    const key = `payMode.${mode}` as TranslationKey;
    return key in TRANSLATIONS.fr ? this.t(key) : mode;
  }

  private readInitialLang(): AppLang {
    if (!isPlatformBrowser(this.platformId)) return 'fr';
    const saved = localStorage.getItem(LANG_KEY);
    return saved === 'ar' ? 'ar' : 'fr';
  }

  private syncDocumentLang(lang: AppLang): void {
    if (!isPlatformBrowser(this.platformId)) return;
    document.documentElement.lang = lang === 'ar' ? 'ary' : 'fr';
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }
}
