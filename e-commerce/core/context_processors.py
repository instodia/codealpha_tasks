from products.models import Category
from cart.models import Cart

def store_context(request):
    """
    Global context processor available to all templates.
    Provides categories, cart count, cart preview info, and site meta.
    """
    try:
        categories = Category.objects.all()[:8]
    except Exception:
        categories = []

    cart_count = 0
    cart_subtotal = 0
    current_cart = None

    try:
        if request.user.is_authenticated:
            current_cart = Cart.objects.filter(user=request.user).first()
        else:
            session_key = request.session.session_key
            if session_key:
                current_cart = Cart.objects.filter(session_key=session_key).first()

        if current_cart:
            cart_count = current_cart.total_items
            cart_subtotal = current_cart.subtotal
    except Exception:
        pass

    return {
        'site_name': 'AURA LIVING',
        'site_tagline': 'Curated Essentials for Thoughtful Living',
        'global_categories': categories,
        'cart_count': cart_count,
        'cart_subtotal': cart_subtotal,
        'current_cart': current_cart,
        'currency_symbol': '₹',
    }
