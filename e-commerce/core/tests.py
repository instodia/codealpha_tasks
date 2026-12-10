from decimal import Decimal
from django.test import TestCase, Client
from django.urls import reverse
from django.contrib.auth.models import User
from products.models import Category, Product, ProductVariant
from cart.models import Cart, CartItem
from orders.models import Order, OrderItem
from accounts.models import Address

class FullStackECommerceTests(TestCase):
    def setUp(self):
        self.client = Client()

        # Users
        self.admin_user = User.objects.create_superuser('testadmin', 'admin@example.com', 'adminpass123')
        self.customer_user = User.objects.create_user('testcustomer', 'customer@example.com', 'custpass123')

        # Category & Products
        self.category = Category.objects.create(name='Workspace & Audio', slug='workspace-audio', display_order=1)
        self.product1 = Product.objects.create(
            name='Precision Walnut Lamp',
            slug='precision-walnut-lamp',
            category=self.category,
            sku='TST-LMP-01',
            short_description='Solid walnut lamp with dimming.',
            description='Detailed craftsmanship narrative.',
            price=Decimal('200.00'),
            discount_price=Decimal('180.00'),
            stock=10,
            is_available=True,
            is_featured=True,
            is_bestseller=True
        )
        self.product2 = Product.objects.create(
            name='Hasami Stoneware Mug',
            slug='hasami-stoneware-mug',
            category=self.category,
            sku='TST-MUG-02',
            short_description='Hand-thrown ceramic mug.',
            description='Unglazed porcelain clay blend.',
            price=Decimal('40.00'),
            stock=5,
            is_available=True
        )

        # Variant
        self.variant = ProductVariant.objects.create(
            product=self.product1,
            variant_type='color',
            name='Dark Walnut',
            price_adjustment=Decimal('10.00'),
            stock=5
        )

    def test_01_homepage_renders(self):
        """Verify homepage loads with status 200 and displays brand name and products."""
        response = self.client.get(reverse('core:home'))
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, 'AURA')
        self.assertContains(response, 'Precision Walnut Lamp')

    def test_02_product_listing_and_filtering(self):
        """Verify catalog search, category filtering, and sorting."""
        # All products
        response = self.client.get(reverse('products:product_list'))
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, 'Precision Walnut Lamp')
        self.assertContains(response, 'Hasami Stoneware Mug')

        # Search query
        response = self.client.get(reverse('products:product_list') + '?q=Walnut')
        self.assertContains(response, 'Precision Walnut Lamp')
        self.assertNotContains(response, 'Hasami Stoneware Mug')

        # Category filter
        response = self.client.get(reverse('products:product_list') + f'?category={self.category.slug}')
        self.assertEqual(response.status_code, 200)

        # Price range filter
        response = self.client.get(reverse('products:product_list') + '?min_price=100&max_price=300')
        self.assertContains(response, 'Precision Walnut Lamp')
        self.assertNotContains(response, 'Hasami Stoneware Mug')

    def test_03_product_detail_page(self):
        """Verify individual product view renders specs and variants."""
        response = self.client.get(reverse('products:product_detail', kwargs={'slug': self.product1.slug}))
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, 'Precision Walnut Lamp')
        self.assertContains(response, 'TST-LMP-01')
        self.assertContains(response, 'Dark Walnut')

    def test_04_cart_operations(self):
        """Test guest add to cart, update quantity, and remove item."""
        # Add to cart
        response = self.client.post(reverse('cart:add_to_cart'), {
            'product_id': self.product1.id,
            'quantity': 2,
            'variant_id': self.variant.id,
        })
        self.assertEqual(response.status_code, 302)

        # Verify cart view
        response = self.client.get(reverse('cart:cart_detail'))
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, 'Precision Walnut Lamp')
        self.assertContains(response, 'Dark Walnut')

        # Cart item checks
        cart = Cart.objects.filter(session_key=self.client.session.session_key).first()
        self.assertIsNotNone(cart)
        self.assertEqual(cart.total_items, 2)
        item = cart.items.first()

        # Unit price with variant adjustment (180 + 10 = 190)
        self.assertEqual(item.unit_price, Decimal('190.00'))
        self.assertEqual(item.line_total, Decimal('380.00'))

        # Update quantity
        response = self.client.post(reverse('cart:update_cart_item'), {
            'item_id': item.id,
            'quantity': 3,
        })
        self.assertEqual(response.status_code, 302)
        cart.refresh_from_db()
        self.assertEqual(cart.total_items, 3)

        # Remove item
        response = self.client.post(reverse('cart:remove_cart_item', kwargs={'item_id': item.id}))
        self.assertEqual(response.status_code, 302)
        cart.refresh_from_db()
        self.assertEqual(cart.total_items, 0)

    def test_05_checkout_and_order_creation_stock_deduction(self):
        """Test complete checkout flow, order creation, and stock decrement."""
        initial_stock = self.product2.stock

        # Add product2 to cart
        self.client.post(reverse('cart:add_to_cart'), {
            'product_id': self.product2.id,
            'quantity': 2,
        })

        # Submit checkout form
        checkout_payload = {
            'full_name': 'Aarav Sharma',
            'email': 'aarav@example.in',
            'phone': '+91 98450 12890',
            'street_address': 'Flat 502, Prestige Hermitage, Kensington Road',
            'apartment': 'Near Ulsoor Lake',
            'city': 'Bengaluru',
            'state': 'Karnataka',
            'postal_code': '560042',
            'country': 'India',
            'payment_method': 'UPI',
            'customer_notes': 'Please call before delivery.',
        }
        response = self.client.post(reverse('orders:place_order'), checkout_payload)
        self.assertEqual(response.status_code, 302)

        # Verify order created
        order = Order.objects.filter(email='aarav@example.in').first()
        self.assertIsNotNone(order)
        self.assertTrue(order.order_number.startswith('AL-'))
        self.assertEqual(order.full_name, 'Aarav Sharma')
        self.assertEqual(order.items.count(), 1)

        # Verify frozen order item price
        order_item = order.items.first()
        self.assertEqual(order_item.product_name, self.product2.name)
        self.assertEqual(order_item.unit_price, Decimal('40.00'))
        self.assertEqual(order_item.quantity, 2)
        self.assertEqual(order_item.line_total, Decimal('80.00'))

        # Verify stock decrement (5 - 2 = 3)
        self.product2.refresh_from_db()
        self.assertEqual(self.product2.stock, initial_stock - 2)

        # Verify cart was cleared
        cart = Cart.objects.filter(session_key=self.client.session.session_key).first()
        self.assertEqual(cart.total_items, 0)

        # Verify confirmation page
        response = self.client.get(reverse('orders:confirmation', kwargs={'order_number': order.order_number}))
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, order.order_number)

    def test_06_customer_registration_and_authentication(self):
        """Test user signup, login, profile view, and logout."""
        # Registration
        reg_data = {
            'username': 'newuser123',
            'email': 'newuser@example.com',
            'first_name': 'New',
            'last_name': 'User',
            'password': 'Password123!',
            'confirm_password': 'Password123!',
        }
        response = self.client.post(reverse('accounts:register'), reg_data)
        self.assertEqual(response.status_code, 302)

        # Check logged in
        response = self.client.get(reverse('accounts:profile'))
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, 'newuser123')

        # Logout
        self.client.get(reverse('accounts:logout'))
        response = self.client.get(reverse('accounts:profile'))
        self.assertEqual(response.status_code, 302) # Protected, redirected to login

    def test_07_admin_dashboard_security_and_management(self):
        """Verify that non-staff users cannot access dashboard, but staff can manage products."""
        # Non-staff customer attempts access
        self.client.login(username='testcustomer', password='custpass123')
        response = self.client.get(reverse('dashboard:index'))
        self.assertEqual(response.status_code, 302) # Rejected/Redirected to login

        # Staff user logs in
        self.client.login(username='testadmin', password='adminpass123')
        response = self.client.get(reverse('dashboard:index'))
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, 'Executive Overview & Metrics')

        # Product creation via dashboard
        new_prod_data = {
            'name': 'Solid Copper Espresso Cup',
            'category': self.category.id,
            'sku': 'AL-CPR-09',
            'price': '35.00',
            'stock': 25,
            'is_available': True,
            'short_description': 'Hand hammered copper cup.',
            'description': 'Pure hammered raw solid copper.'
        }
        response = self.client.post(reverse('dashboard:product_create'), new_prod_data)
        self.assertEqual(response.status_code, 302)
        self.assertTrue(Product.objects.filter(sku='AL-CPR-09').exists())

        # Product deletion via dashboard
        prod_to_del = Product.objects.get(sku='AL-CPR-09')
        response = self.client.post(reverse('dashboard:product_delete', kwargs={'product_id': prod_to_del.id}))
        self.assertEqual(response.status_code, 302)
        self.assertFalse(Product.objects.filter(sku='AL-CPR-09').exists())
