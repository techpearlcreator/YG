export const PRODUCTS_DATA = [
  {
    id: 'yg-hm-500',
    name: 'Buy Y.G 500g Health Mix (+ Free 50g Premium Hing Powder)',
    category: 'Health Mix',
    mrp: 350,
    price: 335,
    discount: 4,
    rating: 4.9,
    reviewsCount: 42,
    available: 20,
    sold: 7,
    isCombo: true,
    badge: 'COMBO OFFER',
    image: '/images/health_mix.webp',
    bannerImage: '/images/banner_all_products.webp',
    galleryImages: [
      '/images/health_mix.webp',
      '/images/banner_all_products.webp',
      '/images/yg_50g_premium_powder.webp',
      '/images/certificates/fssai.jpg'
    ],
    variants: [
      { id: 'v1', name: '200g Pack', mrp: 140, price: 125, stock: 15, sku: 'yg-hm-200v' },
      { id: 'v2', name: '500g Pack (+ Free 50g Hing)', mrp: 350, price: 335, stock: 20, sku: 'yg-hm-500v' },
      { id: 'v3', name: '1kg Family Saver Pack', mrp: 680, price: 620, stock: 10, sku: 'yg-hm-1kg' }
    ],
    specifications: {
      speciality: 'Natural Multigrain Energy Mix',
      weight: '500g + 50g Free Hing',
      ingredientType: '100% Vegetarian',
      brand: 'Y.G® Authentic',
      form: 'Powder',
      ageRange: 'All Ages (Toddlers to Elderly)',
      netQuantity: '550g Total',
      countryOfOrigin: 'India'
    },
    description: 'Fuel your body with the ultimate blend of nutrition and traditional Tamil Nadu energy. Made from handpicked multigrains, sprouted millets, roasted almonds, cashews, and cardamom, bundled with a complimentary 50g jar of authentic Y.G Asafoetida Powder. Provides 100% natural morning vitality, sustained stamina, and digestive comfort for all age groups from toddlers to elders.',
    customerReviews: [
      {
        id: 'rev-1',
        name: 'Kavitha R.',
        location: 'Chennai, TN',
        rating: 5,
        date: '2 weeks ago',
        verified: true,
        title: 'Authentic taste & unbelievable aroma!',
        comment: 'I have been buying Y.G Health Mix for my family for 3 years now. The free 50g Hing powder included in this combo is super pure! Sambar tastes heavenly.',
        helpfulCount: 24,
        userPhotos: ['/images/health_mix.webp', '/images/certificates/fssai.jpg']
      },
      {
        id: 'rev-2',
        name: 'Suresh Kumar',
        location: 'Bengaluru, KA',
        rating: 5,
        date: '1 month ago',
        verified: true,
        title: 'Best multigrain health mix in South India',
        comment: 'Very easy to digest for my elderly parents. No added sugar or artificial preservatives. Highly recommended combo deal!',
        helpfulCount: 18,
        userPhotos: ['/images/yg_50g_premium_powder.webp']
      },
      {
        id: 'rev-3',
        name: 'Deepa V.',
        location: 'Coimbatore, TN',
        rating: 4,
        date: '1 month ago',
        verified: true,
        title: 'Great value combo pack',
        comment: 'Fresh stock delivered in 2 days. The Hing aroma is so strong that just a pinch is enough for a big pot of Rasam.',
        helpfulCount: 11,
        userPhotos: []
      }
    ]
  },
  {
    id: 'yg-hm-200',
    name: 'Buy Y.G 200g Health Mix (+ Free 50g Gold Asafoetida Cake)',
    category: 'Health Mix',
    mrp: 140,
    price: 99,
    discount: 29,
    rating: 4.8,
    reviewsCount: 28,
    available: 15,
    sold: 12,
    isCombo: true,
    badge: '29% OFF',
    image: '/images/health_mix.webp',
    bannerImage: '/images/banner_all_products.webp',
    galleryImages: [
      '/images/health_mix.webp',
      '/images/banner_all_products.webp',
      '/images/yg_50g_cake_box.webp',
      '/images/certificates/pureveg.jpg'
    ],
    specifications: {
      speciality: 'Sprouted Millets & Multigrain',
      weight: '200g + 50g Free Cake',
      ingredientType: '100% Veg',
      brand: 'Y.G®',
      form: 'Powder & Solid Cake',
      ageRange: 'All Ages',
      netQuantity: '250g',
      countryOfOrigin: 'India'
    },
    description: 'Compact nutritious 200g sprouted multigrain health mix paired with a complimentary 50g block of Y.G Gold Compound Asafoetida Cake. Rich in plant protein, dietary fiber, and natural minerals to kickstart your day with energy and digestive balance.',
    customerReviews: [
      {
        id: 'rev-4',
        name: 'Meenakshi Sundaram',
        location: 'Madurai, TN',
        rating: 5,
        date: '3 weeks ago',
        verified: true,
        title: 'Perfect morning breakfast drink',
        comment: 'Boil with milk or hot water and jaggery. Keeps you energetic till lunchtime. The Hing cake included is top quality!',
        helpfulCount: 15,
        userPhotos: ['/images/yg_50g_cake_box.webp']
      },
      {
        id: 'rev-5',
        name: 'Rajesh Sharma',
        location: 'Hyderabad, TS',
        rating: 5,
        date: '1 month ago',
        verified: true,
        title: 'Excellent product',
        comment: 'Packed nicely with double seal. Authentic flavor and 100% vegetarian guarantee.',
        helpfulCount: 9,
        userPhotos: []
      }
    ]
  },
  {
    id: 'yg-ac-100',
    name: 'Y.G Gold Compound Asafoetida Cake (100g Jar)',
    category: 'Asafoetida',
    mrp: 185,
    price: 165,
    discount: 11,
    rating: 4.95,
    reviewsCount: 65,
    available: 30,
    sold: 25,
    isCombo: false,
    badge: 'BESTSELLER',
    image: '/images/yg_100g_cake_box.webp',
    bannerImage: '/images/banner_asafoetida_cake.webp',
    galleryImages: [
      '/images/yg_100g_cake_box.webp',
      '/images/banner_asafoetida_cake.webp',
      '/images/yg_50g_cake_box.webp',
      '/images/certificates/fssai.jpg'
    ],
    variants: [
      { id: 'v1', name: '50g Box', mrp: 100, price: 85, stock: 40, sku: 'yg-ac-50' },
      { id: 'v2', name: '100g Jar', mrp: 185, price: 165, stock: 30, sku: 'yg-ac-100' },
      { id: 'v3', name: '250g Container', mrp: 420, price: 380, stock: 20, sku: 'yg-ac-250' },
      { id: 'v4', name: '500g Commercial Pack', mrp: 800, price: 720, stock: 15, sku: 'yg-ac-500' }
    ],
    specifications: {
      speciality: 'Pungent Traditional Hing Cake',
      weight: '100g',
      ingredientType: '100% Pure Veg',
      brand: 'Y.G®',
      form: 'Compounded Cake',
      countryOfOrigin: 'India'
    },
    description: 'Handcrafted using a 90-year-old traditional Tamil Nadu family formulation. Extremely potent, aromatic compounded Asafoetida cake block. A small pinch dissolved in warm water or hot ghee tempering infuses wedding-quality aroma into Sambar, Rasam, Vada batter, and curries while soothing digestion.',
    customerReviews: [
      {
        id: 'rev-6',
        name: 'Ananthakrishnan P.',
        location: 'Tiruchirappalli, TN',
        rating: 5,
        date: '1 week ago',
        verified: true,
        title: 'The original Kumbakonam Sambar secret!',
        comment: 'No market brand comes close to Y.G Gold Asafoetida Cake. Pinch a small piece, dissolve in warm water or ghee tempering. Unbeatable aroma!',
        helpfulCount: 32,
        userPhotos: ['/images/yg_100g_cake_box.webp']
      },
      {
        id: 'rev-7',
        name: 'Lakshmi Narayanan',
        location: 'Salem, TN',
        rating: 5,
        date: '2 weeks ago',
        verified: true,
        title: 'Pure and potent Asafoetida',
        comment: 'One 100g jar lasts for months because it is extremely concentrated. 5 stars for purity!',
        helpfulCount: 20,
        userPhotos: []
      }
    ]
  },
  {
    id: 'yg-hp-100',
    name: 'Y.G Premium Powdered Asafoetida (100g Easy Pour Jar)',
    category: 'Asafoetida',
    mrp: 160,
    price: 145,
    discount: 9,
    rating: 4.85,
    reviewsCount: 39,
    available: 25,
    sold: 18,
    isCombo: false,
    badge: 'POPULAR',
    image: '/images/yg_100g_gold_powder.webp',
    bannerImage: '/images/banner_gold_powder.webp',
    galleryImages: [
      '/images/yg_100g_gold_powder.webp',
      '/images/banner_gold_powder.webp',
      '/images/yg_50g_premium_powder.webp',
      '/images/certificates/pureveg.jpg'
    ],
    variants: [
      { id: 'v1', name: '50g Bottle', mrp: 85, price: 75, stock: 35, sku: 'yg-hp-50' },
      { id: 'v2', name: '100g Easy Pour Jar', mrp: 160, price: 145, stock: 25, sku: 'yg-hp-100' },
      { id: 'v3', name: '250g Refill Pouch', mrp: 360, price: 320, stock: 18, sku: 'yg-hp-250' },
      { id: 'v4', name: '500g Bulk Jar', mrp: 690, price: 620, stock: 12, sku: 'yg-hp-500' }
    ],
    specifications: {
      speciality: 'Finely Ground Instant Hing',
      weight: '100g',
      ingredientType: '100% Veg',
      brand: 'Y.G®',
      form: 'Powder',
      countryOfOrigin: 'India'
    },
    description: 'Finely ground, instant free-flowing Asafoetida powder packaged in a dual-flip moisture-seal shaker jar. Designed for quick daily cooking, delivering instant digestive hing aroma to dals, gravies, kootu, and tiffin sambar with zero lump formation.',
    customerReviews: [
      {
        id: 'rev-8',
        name: 'Priya Venkatesh',
        location: 'Bengaluru, KA',
        rating: 5,
        date: '2 weeks ago',
        verified: true,
        title: 'Super easy to sprinkle while cooking',
        comment: 'Love the flip top shaker bottle design. Powder stays dry and fragrant. Great product by Y.G!',
        helpfulCount: 14,
        userPhotos: ['/images/yg_100g_gold_powder.webp']
      }
    ]
  },
  {
    id: 'yg-gf-100',
    name: 'Y.G Pure Gluten-Free Asafoetida (100g Organic Jar)',
    category: 'Gluten Free',
    mrp: 220,
    price: 195,
    discount: 11,
    rating: 4.9,
    reviewsCount: 31,
    available: 18,
    sold: 14,
    isCombo: false,
    badge: '100% GLUTEN-FREE',
    image: '/images/yg_50g_gluten_free.webp',
    bannerImage: '/images/banner_gluten_free.webp',
    galleryImages: [
      '/images/yg_50g_gluten_free.webp',
      '/images/banner_gluten_free.webp',
      '/images/certificates/fssai.jpg'
    ],
    variants: [
      { id: 'v1', name: '50g Gluten-Free Jar', mrp: 120, price: 105, stock: 25, sku: 'yg-gf-50' },
      { id: 'v2', name: '100g Organic Jar', mrp: 220, price: 195, stock: 18, sku: 'yg-gf-100' },
      { id: 'v3', name: '250g Value Pack', mrp: 500, price: 440, stock: 10, sku: 'yg-gf-250' }
    ],
    specifications: {
      speciality: 'Zero Wheat Flour Blend',
      weight: '100g',
      ingredientType: 'Gluten-Free 100% Veg',
      brand: 'Y.G®',
      form: 'Fine Powder',
      countryOfOrigin: 'India'
    },
    description: 'Specially formulated for gluten-sensitive individuals, Celiac diets, and digestive health. Blended without any wheat flour starch while preserving 100% pure Asafoetida resin pungency and appetizing aroma for everyday meals.',
    customerReviews: [
      {
        id: 'rev-9',
        name: 'Dr. Smita Bose',
        location: 'Kolkata, WB',
        rating: 5,
        date: '1 month ago',
        verified: true,
        title: 'Finally a genuine gluten-free hing!',
        comment: 'As someone with Celiac disease, finding gluten-free hing is very hard. Y.G Gluten Free Hing is certified pure and safe.',
        helpfulCount: 27,
        userPhotos: []
      }
    ]
  },
  {
    id: 'yg-sb-100',
    name: 'Y.G Natural Loban Sambrani Dhoop Cups (Pack of 12 Cups)',
    category: 'Benzoin',
    mrp: 150,
    price: 120,
    discount: 20,
    rating: 4.8,
    reviewsCount: 22,
    available: 40,
    sold: 35,
    isCombo: false,
    badge: 'DIVINE AROMA',
    image: '/images/yg_all_products.webp',
    bannerImage: '/images/banner_all_products.webp',
    galleryImages: [
      '/images/yg_all_products.webp',
      '/images/banner_all_products.webp',
      '/images/certificates/pureveg.jpg'
    ],
    variants: [
      { id: 'v1', name: 'Pack of 12 Cups', mrp: 150, price: 120, stock: 40, sku: 'yg-sb-12' },
      { id: 'v2', name: 'Pack of 30 Economy Box', mrp: 350, price: 280, stock: 25, sku: 'yg-sb-30' }
    ],
    specifications: {
      speciality: 'Natural Benzoin Resin Cups',
      weight: 'Pack of 12',
      ingredientType: 'Natural Loban',
      brand: 'Y.G®',
      form: 'Ready-to-Light Dhoop Cups',
      countryOfOrigin: 'India'
    },
    description: 'Handcrafted temple-grade dhoop cups filled with pure natural Benzoin (Loban) resin. When lit, releases a divine, soothing fragrance that purifies indoor air, clears negative energy, and creates a peaceful spiritual ambiance for daily Pooja and meditation.',
    customerReviews: [
      {
        id: 'rev-10',
        name: 'Ganesh Moorthy',
        location: 'Tirupati, AP',
        rating: 5,
        date: '3 weeks ago',
        verified: true,
        title: 'Divine temple fragrance at home',
        comment: 'Burns smoothly for 30 minutes. The Loban smell creates a serene spiritual environment during evening Pooja.',
        helpfulCount: 19,
        userPhotos: []
      }
    ]
  },
  {
    id: 'yg-hc-100',
    name: 'Y.G® Authentic Hing Chips (Granules / Flakes)',
    category: 'Asafoetida',
    mrp: 150,
    price: 135,
    discount: 10,
    rating: 4.9,
    reviewsCount: 34,
    available: 25,
    sold: 19,
    isCombo: false,
    badge: 'NEW ARRIVAL',
    image: '/images/yg_hing_chips.webp',
    bannerImage: '/images/banner_hing_granules.webp',
    galleryImages: [
      '/images/yg_hing_chips.webp',
      '/images/banner_hing_granules.webp',
      '/images/certificates/pureveg.jpg'
    ],
    variants: [
      { id: 'v1', name: '50g Flakes Box', mrp: 85, price: 75, stock: 30, sku: 'yg-hc-50' },
      { id: 'v2', name: '100g Granules Jar', mrp: 150, price: 135, stock: 25, sku: 'yg-hc-100' },
      { id: 'v3', name: '250g Commercial Pouch', mrp: 350, price: 310, stock: 15, sku: 'yg-hc-250' }
    ],
    specifications: {
      speciality: 'Coarse Resin Flakes & Granules',
      weight: '100g',
      ingredientType: '100% Pure Veg',
      brand: 'Y.G®',
      form: 'Granules / Chips',
      countryOfOrigin: 'India'
    },
    description: 'Coarse, golden-brown Asafoetida resin chips and granules. Slow-dissolving in oil or ghee tempering to release a lingering, rich South Indian culinary aroma. Ideal for authentic pickle curing, vatthal, and slow-cooked traditional stews.',
    customerReviews: [
      {
        id: 'rev-11',
        name: 'Vaidyanathan S.',
        location: 'Tirunelveli, TN',
        rating: 5,
        date: '1 week ago',
        verified: true,
        title: 'Outstanding aroma for pickles & Sambar',
        comment: 'Dissolves gradually in warm oil tempering. Gives a rich authentic South Indian hotel sambar aroma.',
        helpfulCount: 22,
        userPhotos: []
      }
    ]
  },
  {
    id: 'yg-hp-pellets',
    name: 'Y.G® Premium Hing Pellets (Solid Tablets)',
    category: 'Asafoetida',
    mrp: 175,
    price: 155,
    discount: 11,
    rating: 4.88,
    reviewsCount: 28,
    available: 30,
    sold: 21,
    isCombo: false,
    badge: 'PRE-PORTIONED',
    image: '/images/yg_hing_pellets.webp',
    bannerImage: '/images/banner_asafoetida_cake.webp',
    galleryImages: [
      '/images/yg_hing_pellets.webp',
      '/images/banner_asafoetida_cake.webp',
      '/images/certificates/fssai.jpg'
    ],
    variants: [
      { id: 'v1', name: '50g Pellets Box', mrp: 95, price: 85, stock: 35, sku: 'yg-hp-pellet50' },
      { id: 'v2', name: '100g Pellets Jar', mrp: 175, price: 155, stock: 30, sku: 'yg-hp-pellet100' }
    ],
    specifications: {
      speciality: 'Pre-portioned Hing Tablets',
      weight: '100g',
      ingredientType: '100% Pure Veg',
      brand: 'Y.G®',
      form: 'Solid Pellets',
      countryOfOrigin: 'India'
    },
    description: 'Pre-portioned solid Hing pellets engineered for effortless cooking. No measuring or breaking required—simply drop 1 pellet into hot ghee to instantly release concentrated aromatic hing for a family meal.',
    customerReviews: [
      {
        id: 'rev-12',
        name: 'Sundararajan K.',
        location: 'Chennai, TN',
        rating: 5,
        date: '2 weeks ago',
        verified: true,
        title: 'Very convenient portioned tablets',
        comment: 'No need to cut or break pieces. Drop 1 pellet into hot ghee and it melts smoothly with divine aroma.',
        helpfulCount: 16,
        userPhotos: []
      }
    ]
  },
  {
    id: 'yg-gold-500',
    name: 'Y.G® 500g Gold Asafoetida Powder Bulk Jar',
    category: 'Asafoetida',
    mrp: 690,
    price: 620,
    discount: 10,
    rating: 4.95,
    reviewsCount: 52,
    available: 20,
    sold: 18,
    isCombo: false,
    badge: 'BULK VALUE',
    image: '/images/yg_500g_gold_powder.webp',
    bannerImage: '/images/banner_gold_powder.webp',
    galleryImages: [
      '/images/yg_500g_gold_powder.webp',
      '/images/banner_gold_powder.webp',
      '/images/certificates/fssai.jpg'
    ],
    specifications: {
      speciality: 'Family & Commercial Bulk Jar',
      weight: '500g',
      ingredientType: '100% Pure Veg',
      brand: 'Y.G®',
      form: 'Fine Powder',
      countryOfOrigin: 'India'
    },
    description: 'High-volume 500g commercial family jar of fine Gold Asafoetida powder. Engineered for catering services, joint families, and commercial kitchens seeking maximum cost savings with uncompromised traditional quality.',
    customerReviews: [
      {
        id: 'rev-13',
        name: 'Rajeswari M.',
        location: 'Coimbatore, TN',
        rating: 5,
        date: '3 weeks ago',
        verified: true,
        title: 'Great savings for bulk use',
        comment: 'Lasts for 6+ months in our joint family kitchen. Best quality Gold Hing powder!',
        helpfulCount: 29,
        userPhotos: []
      }
    ]
  },
  {
    id: 'yg-gf-50',
    name: 'Y.G® 50g Pure Gluten-Free Asafoetida Jar',
    category: 'Gluten Free',
    mrp: 120,
    price: 105,
    discount: 12,
    rating: 4.85,
    reviewsCount: 19,
    available: 25,
    sold: 15,
    isCombo: false,
    badge: '100% GLUTEN-FREE',
    image: '/images/yg_50g_gluten_free.webp',
    bannerImage: '/images/banner_gluten_free.webp',
    galleryImages: [
      '/images/yg_50g_gluten_free.webp',
      '/images/banner_gluten_free.webp',
      '/images/certificates/pureveg.jpg'
    ],
    specifications: {
      speciality: 'Zero Wheat Blend (Celiac Safe)',
      weight: '50g',
      ingredientType: '100% Veg Gluten-Free',
      brand: 'Y.G®',
      form: 'Fine Powder',
      countryOfOrigin: 'India'
    },
    description: 'Compact 50g jar of certified 100% gluten-free Asafoetida powder. Perfect for trial use, small households, and travel without wheat starch adulteration.',
    customerReviews: [
      {
        id: 'rev-14',
        name: 'Archana V.',
        location: 'Pune, MH',
        rating: 5,
        date: '1 month ago',
        verified: true,
        title: 'Safe for celiac diet',
        comment: 'Tested safe and tastes fantastic. Highly recommended for gluten-free homes.',
        helpfulCount: 12,
        userPhotos: []
      }
    ]
  }
];

export const TESTIMONIALS = [
  {
    id: 1,
    name: 'S. Ramanathan',
    location: 'Chennai, Tamil Nadu',
    rating: 5,
    comment: 'Y.G Gold Asafoetida cake is an absolute staple in our kitchen. Just a pinch transforms our Sambar and Rasam into wedding-feast quality!'
  },
  {
    id: 2,
    name: 'Dr. Radhika Sen',
    location: 'Bengaluru, Karnataka',
    rating: 5,
    comment: 'The 500g Health Mix porridge is my daily morning breakfast. Clean, authentic, and no artificial sweeteners. My kids love it!'
  },
  {
    id: 3,
    name: 'Venkatesh Iyer',
    location: 'Coimbatore, Tamil Nadu',
    rating: 5,
    comment: 'Y.G has been our family brand for 3 generations. The aroma of their Hing powder is 100% pure and digestive friendly.'
  }
];

// ZED, ISO 22000, and IEC certification entries are pending real logo
// files from the user (public/images/certificates/) before being added here.
export const CERTIFICATIONS = [
  { id: 'fssai', name: 'FSSAI Certified', code: 'Lic No. 12423026000934', desc: 'Food Safety & Standards Authority of India', image: '/images/certificates/fssai.jpg' },
  { id: 'msme', name: 'MSME Registered', code: 'Government Recognized Enterprise', desc: 'Micro, Small & Medium Enterprises', image: '/images/certificates/msme.png' },
  { id: 'nsic', name: 'NSIC Member', code: 'Quality Standard Certified', desc: 'National Small Industries Corporation', image: '/images/certificates/nsic.jpg' },
  { id: 'zed', name: 'ZED Certified', code: 'Zero Defect Zero Effect', desc: 'Government of India Quality Certification', image: '/images/certificates/zed.png' },
  { id: 'iso22000', name: 'ISO 22000 Certified', code: 'Food Safety Management', desc: 'International Food Safety Standard', image: '/images/certificates/ISO.webp' },
  { id: 'iec', name: 'IEC Registered', code: 'Import Export Code', desc: 'Directorate General of Foreign Trade', image: '/images/certificates/IEC.jpg' }
];

export const MARKETPLACES = [
  { id: 'amazon', name: 'Amazon', tag: 'Prime 1-Day Delivery', url: 'https://www.amazon.in', badge: 'Official Store' },
  { id: 'flipkart', name: 'Flipkart', tag: 'Flipkart Assured', url: 'https://www.flipkart.com', badge: 'Verified Seller' },
  { id: 'bigbasket', name: 'BigBasket', tag: 'bbnow Express', url: 'https://www.bigbasket.com', badge: 'Fresh Stock' },
  { id: 'jiomart', name: 'JioMart', tag: 'Direct Savings', url: 'https://www.jiomart.com', badge: 'Super Saver' },
  { id: 'blinkit', name: 'Blinkit', tag: '10-Min Delivery', url: 'https://blinkit.com', badge: 'Instant Delivery' },
  { id: 'zepto', name: 'Zepto', tag: 'Superfast Delivery', url: 'https://www.zeptonow.com', badge: 'Quick Commerce' }
];
