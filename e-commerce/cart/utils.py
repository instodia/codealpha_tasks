from .models import Cart, CartItem

def get_or_create_cart(request):
    """
    Retrieves or initializes the cart for the current session or authenticated user.
    Handles seamless cart merging when a guest user logs in.
    """
    if request.user.is_authenticated:
        # Check if user already has an active cart
        cart, created = Cart.objects.get_or_create(user=request.user)
        
        # Check if there is an anonymous session cart to merge
        session_key = request.session.session_key
        if session_key:
            guest_cart = Cart.objects.filter(session_key=session_key, user__isnull=True).first()
            if guest_cart and guest_cart != cart:
                for guest_item in guest_cart.items.all():
                    existing_item = cart.items.filter(
                        product=guest_item.product,
                        variant=guest_item.variant
                    ).first()
                    if existing_item:
                        existing_item.quantity += guest_item.quantity
                        existing_item.save()
                    else:
                        guest_item.cart = cart
                        guest_item.save()
                guest_cart.delete()
        return cart
    else:
        # Guest user - maintain session key
        if not request.session.session_key:
            request.session.save()
        session_key = request.session.session_key
        cart, created = Cart.objects.get_or_create(session_key=session_key, user__isnull=True)
        return cart
