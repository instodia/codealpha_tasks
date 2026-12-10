from decimal import Decimal
from django.core.management.base import BaseCommand
from django.contrib.auth.models import User
from accounts.models import UserProfile, Address
from products.models import Category, Product, ProductImage, ProductVariant, ProductReview
from orders.models import Order, OrderItem

class Command(BaseCommand):
    help = 'Seeds database with 8 popular categories and Flipkart bestsellers in INR'

    def handle(self, *args, **options):
        self.stdout.write("Seeding 8 categories and popular Flipkart products in INR...")

        # 1. Superuser & Demo Customer
        admin_user, _ = User.objects.get_or_create(
            username='admin',
            defaults={
                'email': 'admin@auraliving.in',
                'first_name': 'Aura',
                'last_name': 'Admin',
                'is_staff': True,
                'is_superuser': True,
            }
        )
        admin_user.set_password('admin123456')
        admin_user.save()

        customer_user, _ = User.objects.get_or_create(
            username='customer',
            defaults={
                'email': 'aarav.sharma@example.in',
                'first_name': 'Aarav',
                'last_name': 'Sharma',
                'is_staff': False,
                'is_superuser': False,
            }
        )
        customer_user.set_password('customer123456')
        customer_user.save()

        # Update address
        Address.objects.filter(user=customer_user).delete()
        Address.objects.create(
            user=customer_user,
            full_name='Aarav Sharma',
            phone='+91 98450 12890',
            street_address='Flat 502, Prestige Hermitage, Kensington Road',
            apartment='Near Ulsoor Lake',
            city='Bengaluru',
            state='Karnataka',
            postal_code='560042',
            country='India',
            is_default=True
        )

        # 2. Eight Core Categories
        categories_data = [
            {
                'name': 'Mobiles & Tablets',
                'slug': 'mobiles-tablets',
                'description': 'Latest 5G flagship smartphones, iPads, and high-performance Android tablets from Apple, Samsung, OnePlus, and Moto.',
                'image_url': 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=1200&q=80',
                'display_order': 1,
            },
            {
                'name': 'Laptops & Computers',
                'slug': 'laptops-computers',
                'description': 'Thin & light ultrabooks, student productivity machines, RTX gaming rigs, and ergonomic peripherals from Apple, ASUS, Lenovo, and HP.',
                'image_url': 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=1200&q=80',
                'display_order': 2,
            },
            {
                'name': 'Audio & Headphones',
                'slug': 'audio-headphones',
                'description': 'Industry-leading noise cancelling over-ear headphones, long-battery TWS earbuds, and room-filling Bluetooth home speakers.',
                'image_url': 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1200&q=80',
                'display_order': 3,
            },
            {
                'name': 'Smartwatches & Wearables',
                'slug': 'smartwatches-wearables',
                'description': 'Bluetooth calling smartwatches, health & fitness trackers, AMOLED displays, and luxury hybrid timepieces.',
                'image_url': 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1200&q=80',
                'display_order': 4,
            },
            {
                'name': 'Home & Kitchen Appliances',
                'slug': 'home-appliances',
                'description': 'Digital air fryers, cordless stick vacuums, mixer grinders, and 4K Ultra HD smart entertainment displays.',
                'image_url': 'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=1200&q=80',
                'display_order': 5,
            },
            {
                'name': 'Fashion & Footwear',
                'slug': 'fashion-footwear',
                'description': 'Heritage denim, iconic street sneakers, precision analogue chronographs, and heavy-duty travel gear.',
                'image_url': 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=1200&q=80',
                'display_order': 6,
            },
            {
                'name': 'Beauty & Grooming',
                'slug': 'beauty-grooming',
                'description': 'Cordless all-in-one beard trimmers, intelligent hair stylers, clean clinical skincare serums, and luxury Ayurvedic sets.',
                'image_url': 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=1200&q=80',
                'display_order': 7,
            },
            {
                'name': 'Living & Workspace Furniture',
                'slug': 'living-workspace',
                'description': 'Ergonomic lumbar support chairs, solid sheesham teak study desks, smart ambient lighting, and orthopedic mattresses.',
                'image_url': 'https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?auto=format&fit=crop&w=1200&q=80',
                'display_order': 8,
            },
        ]

        cat_map = {}
        for c_data in categories_data:
            cat, _ = Category.objects.update_or_create(
                slug=c_data['slug'],
                defaults=c_data
            )
            cat_map[cat.slug] = cat

        # 3. 32 Popular Products from Flipkart India
        products_data = [
            # 1. MOBILES & TABLETS
            {
                'category': cat_map['mobiles-tablets'],
                'name': 'Apple iPhone 15 (128 GB)',
                'slug': 'apple-iphone-15-128gb',
                'sku': 'FK-MOB-IP15',
                'short_description': 'Dynamic Island, 48MP Main Camera, A16 Bionic chip, and USB-C in an all-new contoured aerospace glass design.',
                'description': 'Flipkart Top Seller. The iPhone 15 features the groundbreaking Dynamic Island that bubbles up alerts and Live Activities. Powered by the A16 Bionic chip with 5-core GPU, an all-new 48MP Main camera with 2x Telephoto optical zoom, and universal USB-C charging.',
                'price': Decimal('69900.00'),
                'discount_price': Decimal('58999.00'),
                'stock': 28,
                'is_featured': True,
                'is_bestseller': True,
                'rating': Decimal('4.8'),
                'review_count': 1420,
                'primary_image_url': 'https://images.unsplash.com/photo-1695048133142-1a20484d2569?auto=format&fit=crop&w=1000&q=80',
                'gallery': [
                    'https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?auto=format&fit=crop&w=1000&q=80',
                ],
                'specifications': {
                    'Display': '6.1-inch Super Retina XDR OLED, 2000 nits peak outdoor brightness',
                    'Processor': 'A16 Bionic Chip, 6-core CPU, 5-core GPU',
                    'Camera': '48MP Main + 12MP Ultra Wide with 2x Telephoto optical zoom',
                    'Battery': 'Up to 20 hours video playback, MagSafe wireless fast charging',
                    'Warranty': '1 Year Apple India Warranty',
                },
                'variants': [
                    ('color', 'Black', '#1C1D21', Decimal('0.00')),
                    ('color', 'Blue', '#D4E2EC', Decimal('0.00')),
                    ('color', 'Green', '#D6E5D8', Decimal('0.00')),
                    ('size', '128 GB', '', Decimal('0.00')),
                    ('size', '256 GB', '', Decimal('10000.00')),
                ],
            },
            {
                'category': cat_map['mobiles-tablets'],
                'name': 'Samsung Galaxy S24 5G (8GB / 256GB)',
                'slug': 'samsung-galaxy-s24-5g',
                'sku': 'FK-MOB-S24',
                'short_description': 'Galaxy AI with Circle to Search, Live Call Translation, ProVisual Engine, and Armor Aluminum frame.',
                'description': 'Meet Galaxy S24 with next-generation Galaxy AI. Circle to search anything on your screen instantly. Features a compact 6.2-inch FHD+ Dynamic AMOLED 2X 120Hz display, Exynos 2400 flagship 4nm processor, and 50MP triple camera system.',
                'price': Decimal('74999.00'),
                'discount_price': Decimal('64999.00'),
                'stock': 22,
                'is_featured': True,
                'is_bestseller': False,
                'rating': Decimal('4.7'),
                'review_count': 840,
                'primary_image_url': 'https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?auto=format&fit=crop&w=1000&q=80',
                'gallery': [],
                'specifications': {
                    'Display': '6.2-inch Dynamic AMOLED 2X, 1-120Hz Adaptive Refresh, 2600 nits',
                    'RAM & Storage': '8GB LPDDR5X RAM, 256GB UFS 4.0 Storage',
                    'Camera': '50MP (OIS) + 12MP Ultra-Wide + 10MP 3x Telephoto',
                    'Battery': '4000mAh with 25W Fast Wired & 15W Wireless Charging',
                    'Warranty': '1 Year Samsung India Brand Warranty',
                },
                'variants': [
                    ('color', 'Onyx Black', '#1C1C1E', Decimal('0.00')),
                    ('color', 'Cobalt Violet', '#433D52', Decimal('0.00')),
                    ('color', 'Amber Yellow', '#E8DBB5', Decimal('0.00')),
                ],
            },
            {
                'category': cat_map['mobiles-tablets'],
                'name': 'Motorola Edge 50 Pro 5G (12GB / 256GB)',
                'slug': 'motorola-edge-50-pro-5g',
                'sku': 'FK-MOB-MOTO50',
                'short_description': 'World’s 1st Pantone validated 144Hz 1.5K curved pOLED display, 125W TurboPower, and 50MP AI camera.',
                'description': 'One of Flipkart’s highest rated smartphones. Features a luxurious vegan leather finish, IP68 underwater protection, blazing-fast Snapdragon 7 Gen 3 processor, and 125W wired charging that gives 100% in 18 minutes.',
                'price': Decimal('36999.00'),
                'discount_price': Decimal('31999.00'),
                'stock': 35,
                'is_featured': False,
                'is_bestseller': True,
                'rating': Decimal('4.6'),
                'review_count': 2310,
                'primary_image_url': 'https://images.unsplash.com/photo-1598327105666-5b89351aff97?auto=format&fit=crop&w=1000&q=80',
                'gallery': [],
                'specifications': {
                    'Display': '6.7" 1.5K 144Hz 3D Curved pOLED (Pantone Validated)',
                    'Charging': '125W TurboPower Wired + 50W Wireless Charging',
                    'Camera': '50MP OIS + 13MP Macro/Ultra-wide + 10MP 3X Telephoto + 50MP Selfie',
                    'Protection': 'IP68 Water & Dust Resistant',
                },
                'variants': [
                    ('color', 'Luxe Lavender', '#B2A4D4', Decimal('0.00')),
                    ('color', 'Black Beauty', '#1B1C1E', Decimal('0.00')),
                ],
            },
            {
                'category': cat_map['mobiles-tablets'],
                'name': 'OnePlus Nord CE4 5G (8GB / 128GB)',
                'slug': 'oneplus-nord-ce4-5g',
                'sku': 'FK-MOB-NORDCE4',
                'short_description': 'Qualcomm Snapdragon 7 Gen 3, 100W SUPERVOOC charging, and 5500mAh battery with 120Hz AMOLED.',
                'description': 'The reigning battery and performance champion in the mid-range category on Flipkart. Powered by a massive 5500mAh cell with 100W charging, Sony LYT-600 50MP OIS sensor, and Aqua Touch screen usability with wet fingers.',
                'price': Decimal('27999.00'),
                'discount_price': Decimal('24999.00'),
                'stock': 40,
                'is_featured': False,
                'is_bestseller': True,
                'rating': Decimal('4.5'),
                'review_count': 3890,
                'primary_image_url': 'https://images.unsplash.com/photo-1580910051074-3eb694886505?auto=format&fit=crop&w=1000&q=80',
                'gallery': [],
                'specifications': {
                    'Display': '6.7-inch FHD+ 120Hz Fluid AMOLED',
                    'Processor': 'Snapdragon 7 Gen 3 (4nm)',
                    'Battery': '5,500mAh with 100W SuperVOOC included in box',
                    'OS': 'OxygenOS 14 based on Android 14',
                },
                'variants': [
                    ('color', 'Celadon Marble', '#CCE2D7', Decimal('0.00')),
                    ('color', 'Dark Chrome', '#2C2F36', Decimal('0.00')),
                ],
            },

            # 2. LAPTOPS & COMPUTERS
            {
                'category': cat_map['laptops-computers'],
                'name': 'Apple MacBook Air M3 (13.6-inch, 8GB / 256GB SSD)',
                'slug': 'apple-macbook-air-m3-13',
                'sku': 'FK-LAP-MBA-M3',
                'short_description': 'M3 chip with 8-core CPU, up to 18 hours battery life, Liquid Retina display, and MagSafe 3.',
                'description': 'The world’s most popular laptop, supercharged by the Apple M3 chip. Strikingly thin at under 1.13 cm, silent fanless design, up to 18 hours of battery life, dual external display support, and 1080p FaceTime HD camera.',
                'price': Decimal('114900.00'),
                'discount_price': Decimal('104900.00'),
                'stock': 16,
                'is_featured': True,
                'is_bestseller': True,
                'rating': Decimal('4.9'),
                'review_count': 612,
                'primary_image_url': 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=1000&q=80',
                'gallery': [
                    'https://images.unsplash.com/photo-1611186871348-b1ce696e52c9?auto=format&fit=crop&w=1000&q=80',
                ],
                'specifications': {
                    'Chip': 'Apple M3 chip (8-core CPU, 8-core GPU, 16-core Neural Engine)',
                    'Display': '13.6" Liquid Retina with True Tone, 500 nits brightness',
                    'Memory & Storage': '8GB Unified Memory, 256GB Superfast SSD',
                    'Ports': 'MagSafe 3, 2x Thunderbolt / USB 4, 3.5mm headphone jack',
                    'Weight': '1.24 kg',
                },
                'variants': [
                    ('color', 'Midnight', '#1D2530', Decimal('0.00')),
                    ('color', 'Starlight', '#E7E2D4', Decimal('0.00')),
                    ('color', 'Space Grey', '#5B5E63', Decimal('0.00')),
                ],
            },
            {
                'category': cat_map['laptops-computers'],
                'name': 'ASUS TUF Gaming F15 (15.6" 144Hz, Core i5, RTX 3050)',
                'slug': 'asus-tuf-gaming-f15',
                'sku': 'FK-LAP-ASUS-TUF',
                'short_description': 'Intel Core i5 11th Gen, 4GB NVIDIA RTX 3050 Graphics, 16GB RAM, 512GB SSD, 144Hz display.',
                'description': 'Flipkart’s top gaming laptop bestseller. Geared for serious gaming and real-world durability. Powered by Intel Core i5 with GeForce RTX 3050 ray tracing GPU, military-grade MIL-STD-810H durability, and RGB backlit keyboard.',
                'price': Decimal('74990.00'),
                'discount_price': Decimal('53990.00'),
                'stock': 20,
                'is_featured': True,
                'is_bestseller': True,
                'rating': Decimal('4.6'),
                'review_count': 4200,
                'primary_image_url': 'https://images.unsplash.com/photo-1603302576837-37561b2e2302?auto=format&fit=crop&w=1000&q=80',
                'gallery': [],
                'specifications': {
                    'Processor': 'Intel Core i5-11400H (Up to 4.5GHz, 6 Cores, 12 Threads)',
                    'Graphics': 'NVIDIA GeForce RTX 3050 with 4GB GDDR6 VRAM',
                    'Display': '15.6-inch FHD (1920x1080) 144Hz IPS-level anti-glare',
                    'RAM & SSD': '16GB DDR4 3200MHz (expandable to 32GB), 512GB PCIe 3.0 NVMe SSD',
                    'OS': 'Windows 11 Home + MS Office Home & Student 2021',
                },
                'variants': [
                    ('color', 'Graphite Black', '#1C1C1E', Decimal('0.00')),
                ],
            },
            {
                'category': cat_map['laptops-computers'],
                'name': 'Lenovo IdeaPad Slim 3 Intel Core i5 12th Gen',
                'slug': 'lenovo-ideapad-slim-3-i5',
                'sku': 'FK-LAP-LENOVO-SLIM',
                'short_description': '12th Gen Intel Core i5, 16GB RAM, 512GB SSD, 15.6" FHD Anti-Glare display, 1.63 kg lightweight.',
                'description': 'The go-to office, college, and coding laptop on Flipkart. Packed with 16GB RAM for multitasking, rapid charging (80% in 1 hour), camera privacy shutter, and Dolby Audio stereo speakers.',
                'price': Decimal('68490.00'),
                'discount_price': Decimal('49990.00'),
                'stock': 25,
                'is_featured': False,
                'is_bestseller': True,
                'rating': Decimal('4.5'),
                'review_count': 1850,
                'primary_image_url': 'https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?auto=format&fit=crop&w=1000&q=80',
                'gallery': [],
                'specifications': {
                    'Processor': '12th Gen Intel Core i5-12450H (8 Cores, 12 Threads, up to 4.4GHz)',
                    'RAM': '16GB LPDDR5 4800MHz',
                    'Storage': '512GB SSD M.2 2242 PCIe 4.0 NVMe',
                    'Display': '15.6" FHD (1920x1080) IPS 300nits Anti-glare',
                    'Battery': '47Wh with 65W Round Tip adapter',
                },
                'variants': [
                    ('color', 'Arctic Grey', '#B0B5BA', Decimal('0.00')),
                ],
            },
            {
                'category': cat_map['laptops-computers'],
                'name': 'Logitech MX Master 3S Wireless Mouse',
                'slug': 'logitech-mx-master-3s',
                'sku': 'FK-ACC-MX3S',
                'short_description': 'Quiet Clicks, 8K DPI track-on-glass optical sensor, MagSpeed electromagnetic scroll wheel.',
                'description': 'The ultimate ergonomic productivity mouse. Features ultra-quiet clicks with 90% less noise, MagSpeed wheel scrolling 1,000 lines per second, dual Bluetooth + Logi Bolt connectivity, and customizable thumb buttons.',
                'price': Decimal('10995.00'),
                'discount_price': Decimal('8495.00'),
                'stock': 30,
                'is_featured': False,
                'is_bestseller': False,
                'rating': Decimal('4.8'),
                'review_count': 740,
                'primary_image_url': 'https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?auto=format&fit=crop&w=1000&q=80',
                'gallery': [],
                'specifications': {
                    'Sensor': 'Darkfield High Precision (200 - 8000 DPI adjustable in 50 DPI steps)',
                    'Battery': 'Rechargeable Li-Po (500 mAh), up to 70 days on full charge',
                    'Compatibility': 'Windows, macOS, Linux, iPadOS',
                },
                'variants': [
                    ('color', 'Graphite Black', '#2A2C30', Decimal('0.00')),
                    ('color', 'Pale Grey', '#E4E6EA', Decimal('0.00')),
                ],
            },

            # 3. AUDIO & HEADPHONES
            {
                'category': cat_map['audio-headphones'],
                'name': 'Sony WH-1000XM5 Wireless Noise Cancelling Headphones',
                'slug': 'sony-wh-1000xm5',
                'sku': 'FK-AUD-SONY-XM5',
                'short_description': 'Industry-leading Active Noise Cancelling with 8 microphones, 30-hour battery, and LDAC High-Res audio.',
                'description': 'Flipkart’s premium audio flagship. Engineered with two processors controlling 8 microphones for unmatched active noise cancellation. Features ultra-lightweight soft fit leather, speak-to-chat automation, and 30-hour playback.',
                'price': Decimal('34990.00'),
                'discount_price': Decimal('26990.00'),
                'stock': 15,
                'is_featured': True,
                'is_bestseller': True,
                'rating': Decimal('4.8'),
                'review_count': 1650,
                'primary_image_url': 'https://images.unsplash.com/photo-1546435770-a3e426bf472b?auto=format&fit=crop&w=1000&q=80',
                'gallery': [],
                'specifications': {
                    'Noise Cancellation': 'Dual Processor V1 + HD Noise Cancelling Processor QN1',
                    'Driver': '30mm Carbon Fiber composite dome',
                    'Battery Life': 'Up to 30 hours with ANC on (3 min charge gives 3 hours)',
                    'Codecs': 'LDAC, AAC, SBC, DSEE Extreme AI Audio Upscaling',
                },
                'variants': [
                    ('color', 'Black', '#1A1A1A', Decimal('0.00')),
                    ('color', 'Silver / Bone', '#D8D4CC', Decimal('0.00')),
                    ('color', 'Midnight Blue', '#192231', Decimal('500.00')),
                ],
            },
            {
                'category': cat_map['audio-headphones'],
                'name': 'boAt Airdopes 141 Bluetooth TWS Earbuds',
                'slug': 'boat-airdopes-141',
                'sku': 'FK-AUD-BOAT141',
                'short_description': '42 hours total playtime, ENx noise-isolating mic, ASAP charge, 8mm drivers, IPX4 sweatproof.',
                'description': 'The absolute number one best-selling TWS earbud on Flipkart with over 200,000+ customer ratings. Features signature boAt bass sound, instant wake-and-pair tech, low latency BEAST mode for gaming, and touch controls.',
                'price': Decimal('4490.00'),
                'discount_price': Decimal('1199.00'),
                'stock': 85,
                'is_featured': False,
                'is_bestseller': True,
                'rating': Decimal('4.3'),
                'review_count': 12400,
                'primary_image_url': 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=1000&q=80',
                'gallery': [],
                'specifications': {
                    'Playback': 'Up to 42 hours total with case (6 hours earbuds standalone)',
                    'Fast Charge': 'ASAP Charge gives 75 mins playtime in 5 mins',
                    'Microphone': 'Dual Mic with ENx Environmental Noise Cancellation',
                    'Water Resistance': 'IPX4 Splash and Sweat Resistant',
                },
                'variants': [
                    ('color', 'Bold Black', '#1E1E1E', Decimal('0.00')),
                    ('color', 'Cider Cyan', '#3E7D8A', Decimal('0.00')),
                    ('color', 'Pure White', '#F4F4F6', Decimal('0.00')),
                ],
            },
            {
                'category': cat_map['audio-headphones'],
                'name': 'JBL Flip 6 30W Waterproof Portable Bluetooth Speaker',
                'slug': 'jbl-flip-6-speaker',
                'sku': 'FK-AUD-JBL-FLIP6',
                'short_description': '2-way speaker system with racetrack woofer, IP67 waterproof & dustproof, 12 hours playback.',
                'description': 'The benchmark portable party speaker on Flipkart. Engineered with a dedicated tweeter and dual passive bass radiators. Connect multiple PartyBoost compatible speakers for stereophonic immersion.',
                'price': Decimal('13999.00'),
                'discount_price': Decimal('9999.00'),
                'stock': 30,
                'is_featured': False,
                'is_bestseller': True,
                'rating': Decimal('4.7'),
                'review_count': 3100,
                'primary_image_url': 'https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&w=1000&q=80',
                'gallery': [],
                'specifications': {
                    'Output': '30W RMS (20W Woofer + 10W Tweeter)',
                    'Protection': 'IP67 Waterproof and Dustproof',
                    'Battery Life': '12 Hours on single charge (Type-C USB)',
                    'Bluetooth': 'Bluetooth 5.1 with JBL PartyBoost',
                },
                'variants': [
                    ('color', 'Midnight Black', '#1A1A1A', Decimal('0.00')),
                    ('color', 'Ocean Blue', '#194A7A', Decimal('0.00')),
                    ('color', 'Squad Camo', '#515B4C', Decimal('500.00')),
                ],
            },
            {
                'category': cat_map['audio-headphones'],
                'name': 'Marshall Stanmore III Bluetooth Home Speaker',
                'slug': 'marshall-stanmore-iii',
                'sku': 'FK-AUD-MARSHALL-STAN',
                'short_description': 'Legendary Marshall vintage rock aesthetics, 80W stereo room-filling sound, Bluetooth 5.2 & RCA.',
                'description': 'The centerpiece of high-end Indian living rooms. Iconic brass script logo, textured vinyl casing, 50W Class D woofer, and dual 15W tweeters angled outward with updated waveguides for expansive spatial sound.',
                'price': Decimal('37999.00'),
                'discount_price': Decimal('31999.00'),
                'stock': 12,
                'is_featured': True,
                'is_bestseller': False,
                'rating': Decimal('4.9'),
                'review_count': 420,
                'primary_image_url': 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=1000&q=80',
                'gallery': [],
                'specifications': {
                    'Power': '80W RMS Total (1x 50W Woofer + 2x 15W Tweeters)',
                    'Connectivity': 'Bluetooth 5.2, 3.5mm AUX, RCA phono input',
                    'Cabinet': 'Bass-reflex wooden enclosure with brass control knobs',
                },
                'variants': [
                    ('color', 'Black with Brass', '#1A1A1A', Decimal('0.00')),
                    ('color', 'Vintage Cream', '#E8E1CE', Decimal('1000.00')),
                ],
            },

            # 4. SMARTWATCHES & WEARABLES
            {
                'category': cat_map['smartwatches-wearables'],
                'name': 'Apple Watch SE (2nd Gen, GPS 44mm)',
                'slug': 'apple-watch-se-2nd-gen-44mm',
                'sku': 'FK-WCH-AW-SE2',
                'short_description': 'S8 SiP dual-core processor, Crash Detection, Heart rate monitor, 50m water resistant, Retina OLED.',
                'description': 'Top selling premium smartwatch on Flipkart. Advanced health sensors track sleep stages, high/low heart rate alerts, and automatic workout detection. Seamless integration with iPhone and Apple Pay.',
                'price': Decimal('29900.00'),
                'discount_price': Decimal('27900.00'),
                'stock': 18,
                'is_featured': True,
                'is_bestseller': True,
                'rating': Decimal('4.8'),
                'review_count': 910,
                'primary_image_url': 'https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?auto=format&fit=crop&w=1000&q=80',
                'gallery': [],
                'specifications': {
                    'Case Size': '44mm Starlight / Midnight Aluminium Case',
                    'Display': 'Retina LTPO OLED up to 1000 nits brightness',
                    'Sensors': 'Optical heart sensor (2nd gen), Compass, Always-on altimeter',
                    'Water Resistance': '50 meters swimproof',
                },
                'variants': [
                    ('color', 'Starlight Sport Band', '#E4DDCC', Decimal('0.00')),
                    ('color', 'Midnight Sport Band', '#1A1F2B', Decimal('0.00')),
                ],
            },
            {
                'category': cat_map['smartwatches-wearables'],
                'name': 'Samsung Galaxy Watch 6 Bluetooth (40mm)',
                'slug': 'samsung-galaxy-watch-6-40mm',
                'sku': 'FK-WCH-GW6-40',
                'short_description': 'Sapphire Crystal glass, BioActive sensor (ECG, Blood Pressure, BIA Body Composition), Wear OS.',
                'description': 'Samsung’s flagship smartwatch featuring 20% larger display with thinner bezels. Measures skeletal muscle and body fat percentage with BIA sensor, monitors sleep quality with personalized coaching, and supports Google Wallet.',
                'price': Decimal('29999.00'),
                'discount_price': Decimal('19999.00'),
                'stock': 20,
                'is_featured': False,
                'is_bestseller': False,
                'rating': Decimal('4.6'),
                'review_count': 640,
                'primary_image_url': 'https://images.unsplash.com/photo-1579586337278-3befd40fd17a?auto=format&fit=crop&w=1000&q=80',
                'gallery': [],
                'specifications': {
                    'Screen': '1.3-inch Super AMOLED (432x432) Sapphire Crystal',
                    'Processor': 'Exynos W930 Dual Core 1.4GHz',
                    'OS': 'Wear OS Powered by Samsung (One UI 5 Watch)',
                    'Durability': '5ATM + IP68 / MIL-STD-810H',
                },
                'variants': [
                    ('color', 'Graphite Black', '#2A2C30', Decimal('0.00')),
                    ('color', 'Gold Sand', '#DBCFB8', Decimal('0.00')),
                ],
            },
            {
                'category': cat_map['smartwatches-wearables'],
                'name': 'Fire-Boltt Ninja Calling Pro Plus 1.83" Smartwatch',
                'slug': 'fire-boltt-ninja-calling-pro-plus',
                'sku': 'FK-WCH-FB-NINJA',
                'short_description': '1.83" HD display, Bluetooth Calling with quick dial pad, 120+ Sports modes, SpO2 & Heart Rate.',
                'description': 'Flipkart’s chart-topping entry smartwatch. Clear speaker and microphone enable crystal-clear calling directly from your wrist. Features 100+ cloud watch faces, AI voice assistant, and 8-day standby battery.',
                'price': Decimal('7999.00'),
                'discount_price': Decimal('1299.00'),
                'stock': 90,
                'is_featured': False,
                'is_bestseller': True,
                'rating': Decimal('4.2'),
                'review_count': 18900,
                'primary_image_url': 'https://images.unsplash.com/photo-1544117519-31a4b719223d?auto=format&fit=crop&w=1000&q=80',
                'gallery': [],
                'specifications': {
                    'Display': '1.83 inch HD 280 nits peak display',
                    'Calling': 'Bluetooth 5.0 with built-in mic and speaker',
                    'Health Tracking': 'SpO2 Oxygen, 24/7 Heart Rate, Sleep cycle analysis',
                    'Battery': 'Up to 5 days on normal usage, 20 days standby',
                },
                'variants': [
                    ('color', 'Active Black', '#1F1F1F', Decimal('0.00')),
                    ('color', 'Silver Metal Grey', '#B0B0B0', Decimal('0.00')),
                    ('color', 'Rose Gold', '#DDA099', Decimal('100.00')),
                ],
            },
            {
                'category': cat_map['smartwatches-wearables'],
                'name': 'Noise ColorFit Pulse 3 with 1.96" TFT Display',
                'slug': 'noise-colorfit-pulse-3',
                'sku': 'FK-WCH-NOISE-P3',
                'short_description': '1.96" massive TFT display, Tru Sync BT calling, 550 nits brightness, smart DND mode.',
                'description': 'Ultra-popular budget wearable on Flipkart. Offers an edge-to-edge screen with 550 nits peak brightness for direct sunlight visibility, single-chip BT calling for lower battery drain, and Noise Health Suite.',
                'price': Decimal('4999.00'),
                'discount_price': Decimal('1499.00'),
                'stock': 65,
                'is_featured': False,
                'is_bestseller': True,
                'rating': Decimal('4.3'),
                'review_count': 9400,
                'primary_image_url': 'https://images.unsplash.com/photo-1510017803434-a899398421b3?auto=format&fit=crop&w=1000&q=80',
                'gallery': [],
                'specifications': {
                    'Display': '1.96" TFT (240x282), 550 Nits',
                    'Battery': '7 days battery life without calling (2 days with heavy calling)',
                    'Protection': 'IP68 water resistant',
                },
                'variants': [
                    ('color', 'Jet Black', '#18191B', Decimal('0.00')),
                    ('color', 'Vintage Brown Leather', '#7E4C2A', Decimal('200.00')),
                ],
            },

            # 5. HOME & KITCHEN APPLIANCES
            {
                'category': cat_map['home-appliances'],
                'name': 'Philips Digital Air Fryer HD9252/90 (4.1L)',
                'slug': 'philips-digital-air-fryer-hd9252',
                'sku': 'FK-APL-PHILIPS-AF',
                'short_description': 'Rapid Air Technology with up to 90% less oil, 7 preset touch screen menus, Keep Warm mode.',
                'description': 'Flipkart’s #1 best-selling air fryer in India. Cook crispy samosas, french fries, tandoori paneer, and roasted chicken using Rapid Air swirl technology that circulates heat evenly without drowning food in oil.',
                'price': Decimal('11995.00'),
                'discount_price': Decimal('7499.00'),
                'stock': 32,
                'is_featured': True,
                'is_bestseller': True,
                'rating': Decimal('4.6'),
                'review_count': 5600,
                'primary_image_url': 'https://images.unsplash.com/photo-1585515320310-259814833e62?auto=format&fit=crop&w=1000&q=80',
                'gallery': [],
                'specifications': {
                    'Capacity': '4.1 Liters (Up to 0.8kg of fries / 4 servings)',
                    'Power': '1400 Watts with Auto Shut-off',
                    'Controls': 'LED Digital Touch Screen with 7 one-touch presets',
                    'Cleaning': 'Dishwasher-safe non-stick QuickClean basket',
                },
                'variants': [
                    ('color', 'Glossy Piano Black', '#1C1D20', Decimal('0.00')),
                ],
            },
            {
                'category': cat_map['home-appliances'],
                'name': 'Dyson V12 Detect Slim Total Clean Cordless Vacuum',
                'slug': 'dyson-v12-detect-slim',
                'sku': 'FK-APL-DYSON-V12',
                'short_description': 'Laser reveals microscopic dust, Piezo sensor counts particles, 150 AW suction, 2.2kg ultra-light.',
                'description': 'The pinnacle of home floor care. Laser Slim Fluffy cleaner head illuminates invisible dust on hard floors. Acoustic piezo sensor continuously measures dust particle sizes and automatically boosts suction power when needed.',
                'price': Decimal('55900.00'),
                'discount_price': Decimal('47900.00'),
                'stock': 14,
                'is_featured': True,
                'is_bestseller': False,
                'rating': Decimal('4.8'),
                'review_count': 320,
                'primary_image_url': 'https://images.unsplash.com/photo-1558317374-067fb5f30001?auto=format&fit=crop&w=1000&q=80',
                'gallery': [],
                'specifications': {
                    'Suction Power': '150 Air Watts (Root Cyclone technology)',
                    'Run Time': 'Up to 60 minutes fade-free power',
                    'Filtration': 'Whole-machine HEPA filtration traps 99.99% of particles down to 0.1 microns',
                    'Weight': '2.2 kg ergonomically balanced',
                },
                'variants': [
                    ('color', 'Yellow / Iron Nickel', '#C8B038', Decimal('0.00')),
                ],
            },
            {
                'category': cat_map['home-appliances'],
                'name': 'Bajaj Rex 500W Mixer Grinder with 3 Jars',
                'slug': 'bajaj-rex-500w-mixer-grinder',
                'sku': 'FK-APL-BAJAJ-REX',
                'short_description': '500W copper motor, 3 stainless steel jars (Liquidizing, Dry Grinding, Chutney), overload protection.',
                'description': 'A staple in Indian kitchens and a permanent Flipkart bestseller. Grinds tough dry masala, idli batter, and fresh coconut chutney with ease. Features multi-functional stainless steel blades and anti-skid rubber feet.',
                'price': Decimal('3600.00'),
                'discount_price': Decimal('2199.00'),
                'stock': 50,
                'is_featured': False,
                'is_bestseller': True,
                'rating': Decimal('4.4'),
                'review_count': 16500,
                'primary_image_url': 'https://images.unsplash.com/photo-1584269600464-37b1b58a9fe7?auto=format&fit=crop&w=1000&q=80',
                'gallery': [],
                'specifications': {
                    'Motor': '500 Watts 100% Copper Winding Motor',
                    'Jars': '1.2L Liquidizing Jar, 0.8L Multi-purpose Dry Jar, 0.3L Chutney Jar',
                    'Speeds': '3 Speed Control with Incher/Pulse Function',
                    'Warranty': '1 Year Bajaj India Brand Warranty',
                },
                'variants': [
                    ('color', 'Classic White', '#ECECEC', Decimal('0.00')),
                ],
            },
            {
                'category': cat_map['home-appliances'],
                'name': 'Mi 43-inch 4K Ultra HD Smart Google TV',
                'slug': 'mi-43-inch-4k-google-tv',
                'sku': 'FK-APL-MI-TV43',
                'short_description': '4K HDR10, Dolby Audio 30W stereo speakers, Google TV with PatchWall, dual band Wi-Fi.',
                'description': 'Flipkart’s highest volume 4K Smart TV in India. Delivers stunning cinematic clarity with over 1 billion colors, Vivid Picture Engine, MEMC motion smoothing, hands-free Google Assistant voice control, and Chromecast built-in.',
                'price': Decimal('32999.00'),
                'discount_price': Decimal('24999.00'),
                'stock': 24,
                'is_featured': False,
                'is_bestseller': True,
                'rating': Decimal('4.5'),
                'review_count': 8200,
                'primary_image_url': 'https://images.unsplash.com/photo-1593359677879-a4bb92f829d1?auto=format&fit=crop&w=1000&q=80',
                'gallery': [],
                'specifications': {
                    'Display': '43 inch 4K Ultra HD (3840x2160) 60Hz HDR10',
                    'Sound': '30 Watts Dolby Audio + DTS-HD virtual surround',
                    'OS': 'Google TV with Play Store, Netflix, Prime Video, Hotstar',
                    'Connectivity': '3x HDMI 2.1, 2x USB, eARC, Optical, Dual-band Wi-Fi',
                },
                'variants': [
                    ('size', '43-Inch 4K', '', Decimal('0.00')),
                    ('size', '55-Inch 4K', '', Decimal('11000.00')),
                ],
            },

            # 6. FASHION & FOOTWEAR
            {
                'category': cat_map['fashion-footwear'],
                'name': 'Nike Air Jordan 1 Low Retro Lifestyle Sneakers',
                'slug': 'nike-air-jordan-1-low',
                'sku': 'FK-FSH-AJ1-LOW',
                'short_description': 'Encapsulated Air-Sole unit, genuine full-grain leather upper, classic rubber cupsole.',
                'description': 'The most sought-after sneaker silhouette in India. Inspired by the 1985 original, the Air Jordan 1 Low offers a clean, classic look that pairs effortlessly with tailored trousers or casual streetwear.',
                'price': Decimal('8995.00'),
                'discount_price': None,
                'stock': 20,
                'is_featured': True,
                'is_bestseller': True,
                'rating': Decimal('4.9'),
                'review_count': 580,
                'primary_image_url': 'https://images.unsplash.com/photo-1584735935682-2f2b69dff9d2?auto=format&fit=crop&w=1000&q=80',
                'gallery': [],
                'specifications': {
                    'Upper': 'Genuine leather and synthetic overlays',
                    'Cushioning': 'Encapsulated Air unit in heel',
                    'Outsole': 'Solid rubber with deep flex grooves and circular pivot point',
                },
                'variants': [
                    ('size', 'UK 7 (US 8)', '', Decimal('0.00')),
                    ('size', 'UK 8 (US 9)', '', Decimal('0.00')),
                    ('size', 'UK 9 (US 10)', '', Decimal('0.00')),
                    ('size', 'UK 10 (US 11)', '', Decimal('0.00')),
                    ('color', 'Bred Toe (Black / Gym Red)', '#A62626', Decimal('0.00')),
                    ('color', 'Wolf Grey / White', '#B3B8BD', Decimal('0.00')),
                ],
            },
            {
                'category': cat_map['fashion-footwear'],
                'name': "Levi's Men's 511 Slim Fit Dark Indigo Jeans",
                'slug': 'levis-511-slim-fit-jeans',
                'sku': 'FK-FSH-LEVIS-511',
                'short_description': 'Stretch denim, slim from hip to ankle, classic 5-pocket styling with arcuate stitch.',
                'description': 'A modern slim with room to move. Added stretch provides all-day ease of movement. Dyed in deep rinse dark indigo that fades organically with daily wear.',
                'price': Decimal('3999.00'),
                'discount_price': Decimal('2399.00'),
                'stock': 45,
                'is_featured': False,
                'is_bestseller': True,
                'rating': Decimal('4.5'),
                'review_count': 4100,
                'primary_image_url': 'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?auto=format&fit=crop&w=1000&q=80',
                'gallery': [],
                'specifications': {
                    'Fabric': '99% Cotton, 1% Elastane (Water<Less sustainable manufacturing)',
                    'Fit': 'Slim fit below the waist, slim leg (14.5" leg opening)',
                    'Care': 'Machine wash cold inside out with like colors',
                },
                'variants': [
                    ('size', '30W / 32L', '', Decimal('0.00')),
                    ('size', '32W / 32L', '', Decimal('0.00')),
                    ('size', '34W / 32L', '', Decimal('0.00')),
                    ('size', '36W / 32L', '', Decimal('0.00')),
                ],
            },
            {
                'category': cat_map['fashion-footwear'],
                'name': 'Titan Edge Ceramic Slimmest Quartz Watch',
                'slug': 'titan-edge-ceramic-watch',
                'sku': 'FK-FSH-TITAN-EDGE',
                'short_description': 'One of the slimmest ceramic watches in the world at 4.4mm, sapphire crystal, hypoallergenic.',
                'description': 'A masterwork of Indian horology. Titan Edge is renowned globally for its paper-thin 1.15mm quartz caliber housed inside a scratch-resistant satin high-tech ceramic case with butterfly clasp.',
                'price': Decimal('26995.00'),
                'discount_price': Decimal('22995.00'),
                'stock': 10,
                'is_featured': False,
                'is_bestseller': False,
                'rating': Decimal('4.8'),
                'review_count': 230,
                'primary_image_url': 'https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=1000&q=80',
                'gallery': [],
                'specifications': {
                    'Movement': 'Titan In-house Caliber T9081 (1.15mm thickness)',
                    'Case': 'High-Tech Ceramic (4.4mm total thickness)',
                    'Glass': 'Sapphire Crystal scratch-proof glass',
                    'Water Resistance': '30 Meters (3 ATM)',
                },
                'variants': [
                    ('color', 'Midnight Ceramic Black', '#1B1C1E', Decimal('0.00')),
                    ('color', 'Pure White Ceramic', '#F7F7F8', Decimal('0.00')),
                ],
            },
            {
                'category': cat_map['fashion-footwear'],
                'name': 'Wildcraft 45L Rucksack Waterproof Travel Backpack',
                'slug': 'wildcraft-45l-rucksack',
                'sku': 'FK-FSH-WILD-45L',
                'short_description': 'Ergonomic lumbar pad, ripstop nylon with integrated rain cover, walking stick loops.',
                'description': 'Engineered for Himalayan treks and weekend backpacking trips. Lightweight aluminum internal frame distributes weight evenly across your hips, while top-loading hood gives quick access to essentials.',
                'price': Decimal('3999.00'),
                'discount_price': Decimal('2799.00'),
                'stock': 35,
                'is_featured': False,
                'is_bestseller': True,
                'rating': Decimal('4.6'),
                'review_count': 3200,
                'primary_image_url': 'https://images.unsplash.com/photo-1622560480605-d83c853bc5c3?auto=format&fit=crop&w=1000&q=80',
                'gallery': [],
                'specifications': {
                    'Capacity': '45 Liters',
                    'Material': 'High-tensile coated Ripstop Polyester',
                    'Features': 'Integrated high-visibility rain cover in base compartment',
                },
                'variants': [
                    ('color', 'Charcoal & Flame Orange', '#3E4146', Decimal('0.00')),
                    ('color', 'Teal Blue & Olive', '#204B50', Decimal('0.00')),
                ],
            },

            # 7. BEAUTY & GROOMING
            {
                'category': cat_map['beauty-grooming'],
                'name': 'Philips All-in-One Trimmer Series 7000 (14-in-1 Kit)',
                'slug': 'philips-series-7000-trimmer',
                'sku': 'FK-GRM-PHIL-14IN1',
                'short_description': 'Self-sharpening DualCut steel blades, 120 mins runtime, 100% waterproof for shower use.',
                'description': 'The gold standard multi-groomer on Flipkart. Comes with 14 attachments for precision beard styling, hair clipping, body hair trimming, and ear/nose grooming. Stainless steel frame with rubber grip.',
                'price': Decimal('4495.00'),
                'discount_price': Decimal('3499.00'),
                'stock': 50,
                'is_featured': True,
                'is_bestseller': True,
                'rating': Decimal('4.6'),
                'review_count': 7800,
                'primary_image_url': 'https://images.unsplash.com/photo-1621607512214-68297480165e?auto=format&fit=crop&w=1000&q=80',
                'gallery': [],
                'specifications': {
                    'Battery': 'Lithium-ion with 120 minutes runtime per 1 hour charge (5 min quick charge)',
                    'Blades': 'Self-sharpening tempered steel (no blade oil required)',
                    'Waterproof': '100% fully washable showerproof design',
                    'Warranty': '2 + 1 Years Extended Philips India Warranty',
                },
                'variants': [
                    ('color', 'Brushed Metallic Steel', '#8F939A', Decimal('0.00')),
                ],
            },
            {
                'category': cat_map['beauty-grooming'],
                'name': 'Dyson Supersonic Hair Dryer (Intelligent Heat Control)',
                'slug': 'dyson-supersonic-hair-dryer',
                'sku': 'FK-GRM-DYSON-SONIC',
                'short_description': 'Fast drying with no extreme heat, V9 digital motor, 5 magnetic styling attachments including Flyaway.',
                'description': 'Engineered to protect hair from extreme heat damage while producing radiant shine. Air Multiplier technology produces a controlled, high-velocity jet of air for fast drying and precision styling.',
                'price': Decimal('39900.00'),
                'discount_price': Decimal('34900.00'),
                'stock': 12,
                'is_featured': False,
                'is_bestseller': False,
                'rating': Decimal('4.8'),
                'review_count': 410,
                'primary_image_url': 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=1000&q=80',
                'gallery': [],
                'specifications': {
                    'Motor': 'Dyson Digital Motor V9 spinning at up to 110,000rpm',
                    'Heat Settings': '4 precise heat settings (28°C cold shot to 100°C fast drying)',
                    'Attachments': 'Flyaway attachment, Styling concentrator, Diffuser, Gentle air attachment, Wide-tooth comb',
                },
                'variants': [
                    ('color', 'Iron & Fuchsia Pink', '#9C3D62', Decimal('0.00')),
                    ('color', 'Nickel & Copper', '#A2704E', Decimal('0.00')),
                ],
            },
            {
                'category': cat_map['beauty-grooming'],
                'name': 'Minimalist 10% Niacinamide & Zinc Face Serum (30ml)',
                'slug': 'minimalist-niacinamide-serum',
                'sku': 'FK-GRM-MIN-NIAC',
                'short_description': 'Pure Vitamin B3 & Zinc PCA for acne blemishes, oil control, and skin texture restoration.',
                'description': 'A runaway skincare sensation on Indian e-commerce. Fragrance-free clinical formulation enriched with pure grade Niacinamide from Lonza, Switzerland. Clinically proven to reduce sebum and strengthen skin barrier.',
                'price': Decimal('599.00'),
                'discount_price': None,
                'stock': 100,
                'is_featured': False,
                'is_bestseller': True,
                'rating': Decimal('4.5'),
                'review_count': 11200,
                'primary_image_url': 'https://images.unsplash.com/photo-1608248597359-052445e99812?auto=format&fit=crop&w=1000&q=80',
                'gallery': [],
                'specifications': {
                    'Key Actives': '10% Niacinamide + 1% Zinc PCA + EUK-134 Antioxidant',
                    'Formulation': 'Oil-free, fragrance-free, essential oil-free, non-comedogenic',
                    'Volume': '30ml dropper amber bottle',
                },
                'variants': [
                    ('size', 'Standard 30ml', '', Decimal('0.00')),
                ],
            },
            {
                'category': cat_map['beauty-grooming'],
                'name': 'Forest Essentials Ayurvedic Luxury Grooming Gift Box',
                'slug': 'forest-essentials-grooming-box',
                'sku': 'FK-GRM-FOREST-ESS',
                'short_description': 'Sandalwood & Orange Peel facial cleanser, aftershave spray, shaving cream, and body mist.',
                'description': 'Handcrafted according to ancient Ayurvedic Vedic scriptures in Uttarakhand. Infused with pure cold-pressed botanical oils, raw organic honey, and wild-harvested Mysore Sandalwood.',
                'price': Decimal('4450.00'),
                'discount_price': Decimal('3975.00'),
                'stock': 20,
                'is_featured': False,
                'is_bestseller': False,
                'rating': Decimal('4.9'),
                'review_count': 380,
                'primary_image_url': 'https://images.unsplash.com/photo-1571781926291-c477ebfd024b?auto=format&fit=crop&w=1000&q=80',
                'gallery': [],
                'specifications': {
                    'Box Includes': '1x Sandalwood Facial Cleanser (130ml), 1x Shaving Cream (60g), 1x After Shave Spray (100ml), 1x Body Mist (130ml)',
                    'Ingredients': '100% natural cold-pressed Ayurvedic botanicals',
                    'Packaging': 'Keepsake gold-embossed rigid gift box',
                },
                'variants': [
                    ('color', 'Royal Heritage Gold', '#CCA040', Decimal('0.00')),
                ],
            },

            # 8. LIVING & WORKSPACE FURNITURE
            {
                'category': cat_map['living-workspace'],
                'name': 'Green Soul Monster Ultimate Ergonomic Executive Chair',
                'slug': 'green-soul-monster-chair',
                'sku': 'FK-FRN-GS-MONSTER',
                'short_description': 'Spandex breathable mesh, dynamic lumbar support, 4D adjustable armrests, heavy-duty metal base.',
                'description': 'The most praised high-end desk chair on Flipkart. Engineered for 10+ hour coding and work sessions. Features internal lumbar curve adjustment, class-4 pneumatic gas lift, and breathable cool-weave fabric.',
                'price': Decimal('28990.00'),
                'discount_price': Decimal('16990.00'),
                'stock': 16,
                'is_featured': True,
                'is_bestseller': True,
                'rating': Decimal('4.7'),
                'review_count': 2850,
                'primary_image_url': 'https://images.unsplash.com/photo-1580481077197-28564f697d40?auto=format&fit=crop&w=1000&q=80',
                'gallery': [],
                'specifications': {
                    'Mechanism': 'Multi-lock knee tilt mechanism with 90° to 135° recline',
                    'Weight Capacity': '135 kg (Class 4 gas lift tested up to 150 kg)',
                    'Fabric': 'Breathable Spandex & PU leather dual-tone upholstery',
                    'Warranty': '3 Years On-Site Manufacturer Warranty',
                },
                'variants': [
                    ('color', 'Stealth Black', '#1C1C1E', Decimal('0.00')),
                    ('color', 'Ash Grey & White', '#848992', Decimal('0.00')),
                ],
            },
            {
                'category': cat_map['living-workspace'],
                'name': 'Solid Sheesham Teak Wood Study & Computer Desk',
                'slug': 'solid-sheesham-study-desk',
                'sku': 'FK-FRN-TEAK-DESK',
                'short_description': '100% solid seasoned Sheesham rosewood, 2 smooth utility drawers, natural honey teak finish.',
                'description': 'Handcrafted in Rajasthan using kiln-dried solid Sheesham timber. Deep natural wood grain knots, chamfered edge profiles, and heavy solid wood legs built to withstand decades of daily computer usage.',
                'price': Decimal('14999.00'),
                'discount_price': Decimal('8499.00'),
                'stock': 18,
                'is_featured': False,
                'is_bestseller': True,
                'rating': Decimal('4.6'),
                'review_count': 1420,
                'primary_image_url': 'https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?auto=format&fit=crop&w=1000&q=80',
                'gallery': [],
                'specifications': {
                    'Dimensions': '115cm Length x 60cm Depth x 76cm Height',
                    'Material': '100% Grade-A Seasoned Sheesham Wood (No particle board / MDF)',
                    'Finish': 'Natural Honey Teak lacquer with anti-termite treatment',
                },
                'variants': [
                    ('color', 'Honey Teak', '#B87832', Decimal('0.00')),
                    ('color', 'Dark Walnut Brown', '#3A2618', Decimal('500.00')),
                ],
            },
            {
                'category': cat_map['living-workspace'],
                'name': 'Wipro Garnet 12W Smart LED Table Lamp',
                'slug': 'wipro-garnet-smart-table-lamp',
                'sku': 'FK-FRN-WIPRO-LAMP',
                'short_description': '16 Million RGB colors + tunable warm to cool white, app control with Alexa & Google Assistant.',
                'description': 'Bestselling smart desk lighting on Flipkart. Control brightness, set circadian sleep timers, or switch between warm 2700K reading amber and 6500K crisp white light using your smartphone or voice.',
                'price': Decimal('2999.00'),
                'discount_price': Decimal('1899.00'),
                'stock': 40,
                'is_featured': False,
                'is_bestseller': False,
                'rating': Decimal('4.4'),
                'review_count': 2600,
                'primary_image_url': 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=1000&q=80',
                'gallery': [],
                'specifications': {
                    'Luminance': '12 Watts, 650 Lumens, CRI > 85',
                    'Smart Tech': 'Wi-Fi 2.4GHz enabled, works with Wipro Next Smart App, Alexa, Google Home',
                    'Touch Controls': 'Capacitive touch dimming slider on base',
                },
                'variants': [
                    ('color', 'Frost White', '#F2F2F2', Decimal('0.00')),
                ],
            },
            {
                'category': cat_map['living-workspace'],
                'name': 'Wakefit Orthopedic Memory Foam Mattress (Queen Size)',
                'slug': 'wakefit-orthopedic-queen-mattress',
                'sku': 'FK-FRN-WAKEFIT-MATT',
                'short_description': '78x60x6 inch, NextGen memory foam with high resilience core, differential pressure zone support.',
                'description': 'India’s most celebrated direct-to-consumer orthopedic mattress with over 50,000+ positive reviews. Adapts contours to spine curvature, prevents motion transfer between partners, and includes a breathable removable outer cover.',
                'price': Decimal('15999.00'),
                'discount_price': Decimal('10499.00'),
                'stock': 22,
                'is_featured': False,
                'is_bestseller': True,
                'rating': Decimal('4.6'),
                'review_count': 14800,
                'primary_image_url': 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1000&q=80',
                'gallery': [],
                'specifications': {
                    'Dimensions': 'Queen (78 inch L x 60 inch W x 6 inch Thickness)',
                    'Construction': 'Breathable Aeroflow fabric + High density NextGen Memory Foam + Responsive Support Foam',
                    'Trial & Warranty': '100 Nights Free Trial, 10 Years Manufacturer Warranty',
                },
                'variants': [
                    ('size', 'Queen 78x60x6 inch', '', Decimal('0.00')),
                    ('size', 'King 78x72x6 inch', '', Decimal('2200.00')),
                ],
            },
        ]

        # Insert / Update all products
        for p_data in products_data:
            gallery = p_data.pop('gallery', [])
            variants = p_data.pop('variants', [])

            product, _ = Product.objects.update_or_create(
                sku=p_data['sku'],
                defaults=p_data
            )

            # Gallery images
            for idx, img_url in enumerate(gallery):
                ProductImage.objects.get_or_create(
                    product=product,
                    image_url=img_url,
                    defaults={'alt_text': f"{product.name} view {idx+1}", 'sort_order': idx}
                )

            # Variants
            for v_type, v_name, v_val, v_adj in variants:
                ProductVariant.objects.update_or_create(
                    product=product,
                    variant_type=v_type,
                    name=v_name,
                    defaults={'value': v_val, 'price_adjustment': v_adj, 'stock': 20}
                )

            # Verified customer review
            ProductReview.objects.get_or_create(
                product=product,
                author_name="Aditya Singhal",
                defaults={
                    'rating': 5,
                    'title': 'Genuine product with fast delivery in Bengaluru',
                    'comment': 'Ordered this on Flipkart and the packaging was immaculate. Works completely as advertised with valid brand warranty.',
                    'is_verified_purchase': True
                }
            )
            ProductReview.objects.get_or_create(
                product=product,
                author_name="Pooja Kulkarni",
                defaults={
                    'rating': 5,
                    'title': 'Best purchase this season in India!',
                    'comment': 'High performance, great value in INR, and received fast via BlueDart courier.',
                    'is_verified_purchase': True
                }
            )

        self.stdout.write(self.style.SUCCESS(f"Successfully seeded {len(categories_data)} categories and {len(products_data)} popular Flipkart products."))

        # 4. Create Sample Orders
        Order.objects.all().delete()
        iphone = Product.objects.get(sku='FK-MOB-IP15')
        airfryer = Product.objects.get(sku='FK-APL-PHILIPS-AF')

        tax1 = (iphone.effective_price * Decimal('0.18')).quantize(Decimal('0.01'))
        order1 = Order.objects.create(
            user=customer_user,
            full_name='Aarav Sharma',
            email='aarav.sharma@example.in',
            phone='+91 98450 12890',
            shipping_address='Flat 502, Prestige Hermitage, Kensington Road',
            apartment='Near Ulsoor Lake',
            city='Bengaluru',
            state='Karnataka',
            postal_code='560042',
            country='India',
            order_status='CONFIRMED',
            payment_status='PAID',
            payment_method='UPI',
            subtotal=iphone.effective_price,
            shipping_cost=Decimal('0.00'),
            tax=tax1,
            total=iphone.effective_price + tax1,
            tracking_number='BLUEDART-IN-889210',
            shipping_carrier='BlueDart Express India',
            customer_notes='Please call before delivery.'
        )
        OrderItem.objects.create(
            order=order1,
            product=iphone,
            product_name=iphone.name,
            product_sku=iphone.sku,
            variant_details='128 GB, Blue',
            product_image_url=iphone.get_image(),
            unit_price=iphone.effective_price,
            quantity=1,
            line_total=iphone.effective_price
        )

        tax2 = (airfryer.effective_price * Decimal('0.18')).quantize(Decimal('0.01'))
        order2 = Order.objects.create(
            user=customer_user,
            full_name='Aarav Sharma',
            email='aarav.sharma@example.in',
            phone='+91 98450 12890',
            shipping_address='Flat 502, Prestige Hermitage, Kensington Road',
            apartment='Near Ulsoor Lake',
            city='Bengaluru',
            state='Karnataka',
            postal_code='560042',
            country='India',
            order_status='SHIPPED',
            payment_status='PAID',
            payment_method='CARD',
            subtotal=airfryer.effective_price,
            shipping_cost=Decimal('0.00'),
            tax=tax2,
            total=airfryer.effective_price + tax2,
            tracking_number='DELHIVERY-EXP-392014',
            shipping_carrier='Delhivery Surface Express'
        )
        OrderItem.objects.create(
            order=order2,
            product=airfryer,
            product_name=airfryer.name,
            product_sku=airfryer.sku,
            variant_details='Glossy Piano Black',
            product_image_url=airfryer.get_image(),
            unit_price=airfryer.effective_price,
            quantity=1,
            line_total=airfryer.effective_price
        )

        self.stdout.write(self.style.SUCCESS("Created sample Flipkart orders in INR."))
