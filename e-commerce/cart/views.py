import json
from decimal import Decimal
from django.shortcuts import render, redirect, get_object_or_404
from django.http import JsonResponse
from django.contrib import messages
from django.views.decorators.http import require_POST
from products.models import Product, ProductVariant
from .models import Cart, CartItem
from .utils import get_or_create_cart

def cart_detail(request):
    """
    Renders shopping cart page with item table, quantities, and order summary.
    """
    cart = get_or_create_cart(request)
    items = cart.items.select_related('product', 'variant').all()

    context = {
        'cart': cart,
        'items': items,
    }
    return render(request, 'cart/cart_detail.html', context)


@require_POST
def add_to_cart(request):
    """
    Adds a product to cart. Supports both standard form submission and AJAX JSON requests.
    Validates stock availability on backend before mutating cart.
    """
    is_ajax = (request.headers.get('x-requested-with') == 'XMLHttpRequest' or
               request.content_type == 'application/json')

    # Parse input from POST or JSON body
    if request.content_type == 'application/json':
        try:
            data = json.loads(request.body)
            product_id = data.get('product_id')
            quantity = int(data.get('quantity', 1))
            variant_id = data.get('variant_id')
        except (ValueError, TypeError, json.JSONDecodeError):
            return JsonResponse({'success': False, 'message': 'Invalid payload.'}, status=400)
    else:
        product_id = request.POST.get('product_id')
        try:
            quantity = int(request.POST.get('quantity', 1))
        except (ValueError, TypeError):
            quantity = 1
        variant_id = request.POST.get('variant_id')

    if quantity < 1:
        quantity = 1

    product = get_object_or_404(Product, id=product_id, is_available=True)
    variant = None
    if variant_id:
        try:
            variant = ProductVariant.objects.get(id=variant_id, product=product)
        except ProductVariant.DoesNotExist:
            variant = None

    cart = get_or_create_cart(request)
    cart_item, created = CartItem.objects.get_or_create(
        cart=cart,
        product=product,
        variant=variant,
        defaults={'quantity': quantity}
    )

    if not created:
        new_quantity = cart_item.quantity + quantity
        # Verify against stock
        if new_quantity > product.stock:
            available_add = product.stock - cart_item.quantity
            if available_add <= 0:
                msg = f"Cannot add more '{product.name}'. Max stock reached ({product.stock} units available)."
                if is_ajax:
                    return JsonResponse({'success': False, 'message': msg, 'cart_count': cart.total_items})
                messages.warning(request, msg)
                return redirect('cart:cart_detail')
            cart_item.quantity = product.stock
            cart_item.save()
            msg = f"Added {available_add} units (maximum stock reached)."
        else:
            cart_item.quantity = new_quantity
            cart_item.save()
            msg = f"Added '{product.name}' to your bag."
    else:
        if quantity > product.stock:
            cart_item.quantity = product.stock
            cart_item.save()
            msg = f"Added '{product.name}' (capped at available stock of {product.stock})."
        else:
            msg = f"Added '{product.name}' to your bag."

    if is_ajax:
        return JsonResponse({
            'success': True,
            'message': msg,
            'cart_count': cart.total_items,
            'subtotal': str(cart.subtotal),
            'shipping_cost': str(cart.shipping_cost),
            'grand_total': str(cart.grand_total),
            'item_id': cart_item.id,
            'item_quantity': cart_item.quantity,
            'item_line_total': str(cart_item.line_total),
        })

    messages.success(request, msg)
    return redirect(request.META.get('HTTP_REFERER', 'cart:cart_detail'))


@require_POST
def update_cart_item(request):
    """
    Updates item quantity in cart with stock validation.
    """
    is_ajax = (request.headers.get('x-requested-with') == 'XMLHttpRequest' or
               request.content_type == 'application/json')

    if request.content_type == 'application/json':
        try:
            data = json.loads(request.body)
            item_id = data.get('item_id')
            quantity = int(data.get('quantity', 1))
        except (ValueError, TypeError, json.JSONDecodeError):
            return JsonResponse({'success': False, 'message': 'Invalid payload.'}, status=400)
    else:
        item_id = request.POST.get('item_id')
        try:
            quantity = int(request.POST.get('quantity', 1))
        except (ValueError, TypeError):
            quantity = 1

    cart = get_or_create_cart(request)
    cart_item = get_object_or_404(CartItem, id=item_id, cart=cart)

    if quantity <= 0:
        cart_item.delete()
        msg = f"Removed '{cart_item.product.name}' from your bag."
        item_removed = True
        line_total = "0.00"
    else:
        if quantity > cart_item.product.stock:
            quantity = cart_item.product.stock
            msg = f"Quantity capped to maximum available stock ({cart_item.product.stock})."
        else:
            msg = "Bag updated successfully."
        cart_item.quantity = quantity
        cart_item.save()
        item_removed = False
        line_total = str(cart_item.line_total)

    if is_ajax:
        return JsonResponse({
            'success': True,
            'message': msg,
            'item_removed': item_removed,
            'item_quantity': 0 if item_removed else cart_item.quantity,
            'item_line_total': line_total,
            'cart_count': cart.total_items,
            'subtotal': str(cart.subtotal),
            'shipping_cost': str(cart.shipping_cost),
            'tax_estimate': str(cart.tax_estimate),
            'grand_total': str(cart.grand_total),
            'free_shipping_progress': cart.free_shipping_progress,
            'free_shipping_remaining': str(cart.free_shipping_remaining),
        })

    messages.success(request, msg)
    return redirect('cart:cart_detail')


@require_POST
def remove_cart_item(request, item_id):
    """
    Removes item from cart.
    """
    cart = get_or_create_cart(request)
    cart_item = get_object_or_404(CartItem, id=item_id, cart=cart)
    prod_name = cart_item.product.name
    cart_item.delete()

    if request.headers.get('x-requested-with') == 'XMLHttpRequest':
        return JsonResponse({
            'success': True,
            'message': f"Removed '{prod_name}' from bag.",
            'cart_count': cart.total_items,
            'subtotal': str(cart.subtotal),
            'shipping_cost': str(cart.shipping_cost),
            'tax_estimate': str(cart.tax_estimate),
            'grand_total': str(cart.grand_total),
            'free_shipping_progress': cart.free_shipping_progress,
            'free_shipping_remaining': str(cart.free_shipping_remaining),
        })

    messages.info(request, f"Removed '{prod_name}' from your bag.")
    return redirect('cart:cart_detail')


def cart_drawer_data(request):
    """
    Returns JSON serialization of active cart for dynamic drawer sidebar.
    """
    cart = get_or_create_cart(request)
    items_data = []
    for item in cart.items.select_related('product', 'variant').all():
        variant_desc = ""
        if item.variant:
            variant_desc = f"{item.variant.get_variant_type_display()}: {item.variant.name}"
        items_data.append({
            'id': item.id,
            'product_name': item.product.name,
            'product_url': f"/products/{item.product.slug}/",
            'image_url': item.product.get_image(),
            'variant': variant_desc,
            'unit_price': str(item.unit_price),
            'quantity': item.quantity,
            'line_total': str(item.line_total),
            'max_stock': item.product.stock,
        })

    return JsonResponse({
        'items': items_data,
        'total_items': cart.total_items,
        'subtotal': str(cart.subtotal),
        'shipping_cost': str(cart.shipping_cost),
        'grand_total': str(cart.grand_total),
        'free_shipping_progress': cart.free_shipping_progress,
        'free_shipping_remaining': str(cart.free_shipping_remaining),
    })
