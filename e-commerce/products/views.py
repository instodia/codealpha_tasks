from django.shortcuts import render, get_object_or_404, redirect
from django.core.paginator import Paginator, EmptyPage, PageNotAnInteger
from django.db.models import Q, Avg
from django.contrib import messages
from django.contrib.auth.decorators import login_required
from .models import Product, Category, ProductReview, ProductVariant

def product_list(request):
    """
    Search, filter, sort, and paginate products.
    """
    products = Product.objects.filter(is_available=True).select_related('category')
    categories = Category.objects.all()

    # Category Filter
    selected_category_slug = request.GET.get('category', '').strip()
    selected_category = None
    if selected_category_slug:
        selected_category = get_object_or_404(Category, slug=selected_category_slug)
        products = products.filter(category=selected_category)

    # Search Query
    query = request.GET.get('q', '').strip()
    if query:
        products = products.filter(
            Q(name__icontains=query) |
            Q(short_description__icontains=query) |
            Q(description__icontains=query) |
            Q(category__name__icontains=query)
        )

    # Price Filtering
    min_price = request.GET.get('min_price', '').strip()
    max_price = request.GET.get('max_price', '').strip()
    if min_price:
        try:
            products = products.filter(price__gte=float(min_price))
        except ValueError:
            pass
    if max_price:
        try:
            products = products.filter(price__lte=float(max_price))
        except ValueError:
            pass

    # In-stock Filter
    in_stock_only = request.GET.get('in_stock', '') == '1'
    if in_stock_only:
        products = products.filter(stock__gt=0)

    # Sorting
    sort = request.GET.get('sort', 'featured')
    if sort == 'price_asc':
        products = products.order_by('price')
    elif sort == 'price_desc':
        products = products.order_by('-price')
    elif sort == 'newest':
        products = products.order_by('-created_at')
    elif sort == 'rating':
        products = products.order_by('-rating')
    else:
        # Default featured
        products = products.order_by('-is_featured', '-is_bestseller', '-created_at')

    # Pagination
    total_count = products.count()
    paginator = Paginator(products, 9)
    page = request.GET.get('page', 1)

    try:
        paginated_products = paginator.page(page)
    except PageNotAnInteger:
        paginated_products = paginator.page(1)
    except EmptyPage:
        paginated_products = paginator.page(paginator.num_pages)

    context = {
        'products': paginated_products,
        'categories': categories,
        'selected_category': selected_category,
        'selected_category_slug': selected_category_slug,
        'query': query,
        'min_price': min_price,
        'max_price': max_price,
        'in_stock_only': in_stock_only,
        'sort': sort,
        'total_count': total_count,
    }
    return render(request, 'products/product_list.html', context)


def product_detail(request, slug):
    """
    Detailed product showcase with image gallery, specs, variants, and reviews.
    """
    product = get_object_or_404(Product, slug=slug, is_available=True)
    related_products = Product.objects.filter(
        category=product.category,
        is_available=True
    ).exclude(id=product.id)[:4]

    # Organize variants by type
    color_variants = product.variants.filter(variant_type='color')
    size_variants = product.variants.filter(variant_type='size')
    material_variants = product.variants.filter(variant_type='material')

    gallery_images = product.gallery_images.all()
    reviews = product.reviews.all()

    context = {
        'product': product,
        'related_products': related_products,
        'color_variants': color_variants,
        'size_variants': size_variants,
        'material_variants': material_variants,
        'gallery_images': gallery_images,
        'reviews': reviews,
    }
    return render(request, 'products/product_detail.html', context)


@login_required
def submit_review(request, slug):
    """Allows authenticated customers to leave a review."""
    product = get_object_or_404(Product, slug=slug)
    if request.method == 'POST':
        rating = request.POST.get('rating', '5')
        title = request.POST.get('title', '').strip()
        comment = request.POST.get('comment', '').strip()

        try:
            rating_int = int(rating)
            if 1 <= rating_int <= 5 and comment:
                ProductReview.objects.create(
                    product=product,
                    user=request.user,
                    author_name=request.user.get_full_name() or request.user.username,
                    rating=rating_int,
                    title=title,
                    comment=comment,
                    is_verified_purchase=True
                )
                # Recalculate average rating
                avg_rating = product.reviews.aggregate(Avg('rating'))['rating__avg'] or 5.0
                product.rating = round(avg_rating, 1)
                product.review_count = product.reviews.count()
                product.save()

                messages.success(request, "Your review has been published. Thank you!")
            else:
                messages.error(request, "Please provide a valid rating and review comment.")
        except ValueError:
            messages.error(request, "Invalid rating submitted.")

    return redirect('products:product_detail', slug=product.slug)
