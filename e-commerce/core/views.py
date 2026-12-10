from django.shortcuts import render, redirect
from django.http import JsonResponse
from django.contrib import messages
from products.models import Product, Category
from accounts.models import UserProfile

def home(request):
    """
    Store homepage featuring hero showcase, featured categories,
    trending curated items, bestsellers, brand philosophy, and newsletter.
    """
    featured_categories = Category.objects.filter(is_featured=True)[:8]
    trending_products = Product.objects.filter(is_featured=True, is_available=True)[:8]
    bestsellers = Product.objects.filter(is_bestseller=True, is_available=True)[:8]
    new_arrivals = Product.objects.filter(is_available=True).order_by('-created_at')[:8]

    context = {
        'featured_categories': featured_categories,
        'trending_products': trending_products,
        'bestsellers': bestsellers,
        'new_arrivals': new_arrivals,
    }
    return render(request, 'core/home.html', context)

def about(request):
    """Brand narrative and design ethos."""
    return render(request, 'core/about.html')

def contact(request):
    """Customer care and inquiry form."""
    if request.method == 'POST':
        name = request.POST.get('name', '').strip()
        email = request.POST.get('email', '').strip()
        subject = request.POST.get('subject', '').strip()
        message = request.POST.get('message', '').strip()

        if name and email and message:
            messages.success(request, f"Thank you, {name}. Your inquiry has been received. Our concierge team will respond within 24 hours.")
            return redirect('core:contact')
        else:
            messages.error(request, "Please fill in all required fields.")

    return render(request, 'core/contact.html')

def newsletter_subscribe(request):
    """Handles newsletter subscriptions via AJAX or standard form."""
    if request.method == 'POST':
        email = request.POST.get('email', '').strip()
        if email and '@' in email:
            if request.user.is_authenticated:
                profile, _ = UserProfile.objects.get_or_create(user=request.user)
                profile.newsletter_subscribed = True
                profile.save()
            if request.headers.get('x-requested-with') == 'XMLHttpRequest':
                return JsonResponse({'success': True, 'message': 'Welcome to the Aura Living collective. You will receive private collection previews.'})
            messages.success(request, 'You have subscribed to Aura Living private releases.')
        else:
            if request.headers.get('x-requested-with') == 'XMLHttpRequest':
                return JsonResponse({'success': False, 'message': 'Please provide a valid email address.'}, status=400)
            messages.error(request, 'Please provide a valid email address.')
    return redirect(request.META.get('HTTP_REFERER', 'core:home'))

def live_search(request):
    """
    Instant search endpoint for navbar dynamic search suggestions.
    Returns JSON list of matching products and categories.
    """
    q = request.GET.get('q', '').strip()
    if len(q) < 2:
        return JsonResponse({'products': [], 'categories': []})

    products = Product.objects.filter(name__icontains=q, is_available=True)[:5]
    categories = Category.objects.filter(name__icontains=q)[:3]

    products_data = [
        {
            'name': p.name,
            'url': f"/products/{p.slug}/",
            'price': str(p.effective_price),
            'image': p.get_image(),
            'category': p.category.name,
        }
        for p in products
    ]

    categories_data = [
        {
            'name': c.name,
            'url': f"/products/?category={c.slug}",
        }
        for c in categories
    ]

    return JsonResponse({
        'products': products_data,
        'categories': categories_data
    })
