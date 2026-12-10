from decimal import Decimal
from django.shortcuts import render, redirect, get_object_or_404
from django.db import transaction
from django.contrib import messages
from django.contrib.auth.decorators import login_required
from cart.utils import get_or_create_cart
from accounts.models import Address
from products.models import Product
from .models import Order, OrderItem

def checkout(request):
    """
    Renders checkout page with address input, payment method selection,
    and server-side calculated totals.
    """
    cart = get_or_create_cart(request)
    if cart.total_items == 0:
        messages.warning(request, "Your bag is empty. Please select products before checking out.")
        return redirect('products:product_list')

    # Verify inventory availability before proceeding to checkout
    stock_errors = []
    for item in cart.items.select_related('product').all():
        if item.quantity > item.product.stock:
            stock_errors.append(
                f"'{item.product.name}' only has {item.product.stock} units in stock. You have {item.quantity} in your bag."
            )
    if stock_errors:
        for err in stock_errors:
            messages.error(request, err)
        return redirect('cart:cart_detail')

    saved_addresses = []
    default_address = None
    initial_full_name = ''
    initial_email = ''
    initial_phone = ''
    initial_street = ''
    initial_apartment = ''
    initial_city = ''
    initial_state = ''
    initial_postal = ''

    if request.user.is_authenticated:
        saved_addresses = request.user.addresses.all()
        default_address = saved_addresses.filter(is_default=True).first() or saved_addresses.first()
        initial_full_name = request.user.get_full_name() or request.user.username
        initial_email = request.user.email
        if hasattr(request.user, 'profile') and request.user.profile.phone:
            initial_phone = request.user.profile.phone
        
        if default_address:
            initial_full_name = default_address.full_name or initial_full_name
            initial_phone = default_address.phone or initial_phone
            initial_street = default_address.street_address or ''
            initial_apartment = default_address.apartment or ''
            initial_city = default_address.city or ''
            initial_state = default_address.state or ''
            initial_postal = default_address.postal_code or ''

    context = {
        'cart': cart,
        'items': cart.items.select_related('product', 'variant').all(),
        'saved_addresses': saved_addresses,
        'default_address': default_address,
        'initial_full_name': initial_full_name,
        'initial_email': initial_email,
        'initial_phone': initial_phone,
        'initial_street': initial_street,
        'initial_apartment': initial_apartment,
        'initial_city': initial_city,
        'initial_state': initial_state,
        'initial_postal': initial_postal,
    }
    return render(request, 'orders/checkout.html', context)


@transaction.atomic
def place_order(request):
    """
    Validates form data, recalculates order totals on the server, verifies and decrements
    stock atomically, creates Order and OrderItems, and empties the cart.
    """
    if request.method != 'POST':
        return redirect('orders:checkout')

    cart = get_or_create_cart(request)
    if cart.total_items == 0:
        messages.warning(request, "Your bag is empty.")
        return redirect('products:product_list')

    # Gather shipping info from POST
    full_name = request.POST.get('full_name', '').strip()
    email = request.POST.get('email', '').strip()
    phone = request.POST.get('phone', '').strip()
    street_address = request.POST.get('street_address', '').strip()
    apartment = request.POST.get('apartment', '').strip()
    city = request.POST.get('city', '').strip()
    state = request.POST.get('state', '').strip()
    postal_code = request.POST.get('postal_code', '').strip()
    country = request.POST.get('country', 'India').strip()
    payment_method = request.POST.get('payment_method', 'UPI')
    customer_notes = request.POST.get('customer_notes', '').strip()
    save_address = request.POST.get('save_address') == '1'

    # Validation
    if not (full_name and email and phone and street_address and city and state and postal_code):
        messages.error(request, "Please fill in all mandatory shipping address fields.")
        return redirect('orders:checkout')

    # Verify stock atomically with select_for_update to avoid race conditions
    cart_items = list(cart.items.select_related('product', 'variant').all())
    for item in cart_items:
        # Re-fetch product with row-level lock
        prod = Product.objects.select_for_update().get(id=item.product.id)
        if item.quantity > prod.stock:
            messages.error(
                request,
                f"We are sorry! '{prod.name}' has only {prod.stock} items remaining. Please adjust your bag quantity."
            )
            return redirect('cart:cart_detail')

    # Calculate authoritative server totals
    subtotal = cart.subtotal
    shipping_cost = cart.shipping_cost
    tax = cart.tax_estimate
    grand_total = cart.grand_total

    # Create Order
    user = request.user if request.user.is_authenticated else None
    order = Order.objects.create(
        user=user,
        full_name=full_name,
        email=email,
        phone=phone,
        shipping_address=street_address,
        apartment=apartment,
        city=city,
        state=state,
        postal_code=postal_code,
        country=country,
        order_status='CONFIRMED',
        payment_status='PAID',
        payment_method=payment_method,
        subtotal=subtotal,
        shipping_cost=shipping_cost,
        tax=tax,
        total=grand_total,
        shipping_carrier='BlueDart Express India',
        customer_notes=customer_notes
    )

    # Create OrderItems and deduct stock
    for item in cart_items:
        prod = Product.objects.select_for_update().get(id=item.product.id)
        prod.stock = max(0, prod.stock - item.quantity)
        if prod.stock == 0:
            prod.is_available = False
        prod.save()

        variant_desc = ""
        if item.variant:
            variant_desc = f"{item.variant.get_variant_type_display()}: {item.variant.name}"

        OrderItem.objects.create(
            order=order,
            product=prod,
            product_name=prod.name,
            product_sku=prod.sku,
            variant_details=variant_desc,
            product_image_url=prod.get_image(),
            unit_price=item.unit_price,
            quantity=item.quantity,
            line_total=item.line_total
        )

    # Optional address save for logged-in user
    if request.user.is_authenticated and save_address:
        Address.objects.get_or_create(
            user=request.user,
            street_address=street_address,
            defaults={
                'full_name': full_name,
                'phone': phone,
                'apartment': apartment,
                'city': city,
                'state': state,
                'postal_code': postal_code,
                'country': country,
                'is_default': True
            }
        )

    # Empty the cart
    cart.items.all().delete()

    messages.success(request, f"Order #{order.order_number} successfully placed!")
    return redirect('orders:confirmation', order_number=order.order_number)


def confirmation(request, order_number):
    """
    Renders order receipt confirmation page.
    """
    order = get_object_or_404(Order, order_number=order_number)
    items = order.items.all()

    context = {
        'order': order,
        'items': items,
    }
    return render(request, 'orders/confirmation.html', context)


def order_detail(request, order_number):
    """
    Detailed tracking view for customer or guest lookup.
    """
    order = get_object_or_404(Order, order_number=order_number)

    # Security check: If order has an associated user and current user is not that user/staff
    if order.user and (not request.user.is_authenticated or (request.user != order.user and not request.user.is_staff)):
        messages.error(request, "Please log in to view this order.")
        return redirect('accounts:login')

    items = order.items.all()
    context = {
        'order': order,
        'items': items,
    }
    return render(request, 'orders/order_detail.html', context)
