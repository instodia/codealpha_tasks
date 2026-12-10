from decimal import Decimal
from django.shortcuts import render, redirect, get_object_or_404
from django.contrib.auth.decorators import user_passes_test
from django.contrib.auth.models import User
from django.contrib import messages
from django.db.models import Sum, Count, Avg, Q
from products.models import Product, Category
from orders.models import Order, OrderItem
from .forms import ProductAdminForm, CategoryAdminForm, OrderStatusForm

def staff_required(view_func):
    """Restricts access to staff or superusers only."""
    decorated = user_passes_test(
        lambda u: u.is_authenticated and (u.is_staff or u.is_superuser),
        login_url='accounts:login'
    )
    return decorated(view_func)


@staff_required
def index(request):
    """
    Admin Dashboard executive summary.
    KPI cards: Total Revenue, Total Orders, Average Order Value, Registered Customers, Low Stock Alert.
    """
    total_revenue = Order.objects.filter(payment_status='PAID').aggregate(Sum('total'))['total__sum'] or Decimal('0.00')
    total_orders = Order.objects.count()
    avg_order_val = Order.objects.filter(payment_status='PAID').aggregate(Avg('total'))['total__avg'] or Decimal('0.00')
    total_customers = User.objects.filter(is_staff=False).count()
    low_stock_count = Product.objects.filter(stock__lte=5).count()
    pending_orders_count = Order.objects.filter(order_status__in=['PENDING', 'CONFIRMED']).count()

    recent_orders = Order.objects.select_related('user').order_by('-created_at')[:8]
    low_stock_products = Product.objects.filter(stock__lte=10).order_by('stock')[:6]

    # Category product distribution
    categories_stats = Category.objects.annotate(product_count=Count('products'))

    context = {
        'total_revenue': total_revenue,
        'total_orders': total_orders,
        'avg_order_value': avg_order_val,
        'total_customers': total_customers,
        'low_stock_count': low_stock_count,
        'pending_orders_count': pending_orders_count,
        'recent_orders': recent_orders,
        'low_stock_products': low_stock_products,
        'categories_stats': categories_stats,
    }
    return render(request, 'dashboard/index.html', context)


# ---------------- PRODUCT MANAGEMENT ---------------- #

@staff_required
def product_list(request):
    q = request.GET.get('q', '').strip()
    category_id = request.GET.get('category', '')
    
    products = Product.objects.select_related('category').all()
    if q:
        products = products.filter(Q(name__icontains=q) | Q(sku__icontains=q))
    if category_id:
        products = products.filter(category_id=category_id)

    categories = Category.objects.all()
    context = {
        'products': products,
        'categories': categories,
        'query': q,
        'selected_category': category_id,
    }
    return render(request, 'dashboard/product_list.html', context)


@staff_required
def product_create(request):
    if request.method == 'POST':
        form = ProductAdminForm(request.POST)
        if form.is_valid():
            product = form.save()
            messages.success(request, f"Product '{product.name}' created successfully.")
            return redirect('dashboard:product_list')
    else:
        form = ProductAdminForm()
    return render(request, 'dashboard/product_form.html', {'form': form, 'title': 'Create New Product'})


@staff_required
def product_edit(request, product_id):
    product = get_object_or_404(Product, id=product_id)
    if request.method == 'POST':
        form = ProductAdminForm(request.POST, instance=product)
        if form.is_valid():
            form.save()
            messages.success(request, f"Product '{product.name}' updated successfully.")
            return redirect('dashboard:product_list')
    else:
        form = ProductAdminForm(instance=product)
    return render(request, 'dashboard/product_form.html', {'form': form, 'product': product, 'title': f"Edit {product.name}"})


@staff_required
def product_delete(request, product_id):
    product = get_object_or_404(Product, id=product_id)
    if request.method == 'POST':
        name = product.name
        product.delete()
        messages.success(request, f"Product '{name}' has been deleted.")
        return redirect('dashboard:product_list')
    return render(request, 'dashboard/confirm_delete.html', {'object': product, 'type': 'Product', 'cancel_url': 'dashboard:product_list'})


# ---------------- CATEGORY MANAGEMENT ---------------- #

@staff_required
def category_list(request):
    categories = Category.objects.annotate(product_count=Count('products')).all()
    return render(request, 'dashboard/category_list.html', {'categories': categories})


@staff_required
def category_create(request):
    if request.method == 'POST':
        form = CategoryAdminForm(request.POST)
        if form.is_valid():
            cat = form.save()
            messages.success(request, f"Category '{cat.name}' created successfully.")
            return redirect('dashboard:category_list')
    else:
        form = CategoryAdminForm()
    return render(request, 'dashboard/category_form.html', {'form': form, 'title': 'Create New Category'})


@staff_required
def category_edit(request, category_id):
    category = get_object_or_404(Category, id=category_id)
    if request.method == 'POST':
        form = CategoryAdminForm(request.POST, instance=category)
        if form.is_valid():
            form.save()
            messages.success(request, f"Category '{category.name}' updated successfully.")
            return redirect('dashboard:category_list')
    else:
        form = CategoryAdminForm(instance=category)
    return render(request, 'dashboard/category_form.html', {'form': form, 'category': category, 'title': f"Edit {category.name}"})


@staff_required
def category_delete(request, category_id):
    category = get_object_or_404(Category, id=category_id)
    if request.method == 'POST':
        name = category.name
        category.delete()
        messages.success(request, f"Category '{name}' deleted.")
        return redirect('dashboard:category_list')
    return render(request, 'dashboard/confirm_delete.html', {'object': category, 'type': 'Category', 'cancel_url': 'dashboard:category_list'})


# ---------------- ORDER MANAGEMENT ---------------- #

@staff_required
def order_list(request):
    status_filter = request.GET.get('status', '').strip()
    q = request.GET.get('q', '').strip()

    orders = Order.objects.select_related('user').all()
    if status_filter:
        orders = orders.filter(order_status=status_filter)
    if q:
        orders = orders.filter(
            Q(order_number__icontains=q) |
            Q(full_name__icontains=q) |
            Q(email__icontains=q)
        )

    context = {
        'orders': orders,
        'status_filter': status_filter,
        'query': q,
        'status_choices': Order.STATUS_CHOICES,
    }
    return render(request, 'dashboard/order_list.html', context)


@staff_required
def order_detail(request, order_number):
    order = get_object_or_404(Order, order_number=order_number)
    if request.method == 'POST':
        form = OrderStatusForm(request.POST, instance=order)
        if form.is_valid():
            form.save()
            messages.success(request, f"Order #{order.order_number} status updated to {order.get_order_status_display()}.")
            return redirect('dashboard:order_detail', order_number=order.order_number)
    else:
        form = OrderStatusForm(instance=order)

    items = order.items.all()
    context = {
        'order': order,
        'items': items,
        'form': form,
    }
    return render(request, 'dashboard/order_detail.html', context)


# ---------------- CUSTOMER DIRECTORY ---------------- #

@staff_required
def user_list(request):
    q = request.GET.get('q', '').strip()
    users = User.objects.annotate(
        order_count=Count('orders'),
        total_spent=Sum('orders__total', filter=Q(orders__payment_status='PAID'))
    ).order_by('-date_joined')

    if q:
        users = users.filter(
            Q(username__icontains=q) |
            Q(email__icontains=q) |
            Q(first_name__icontains=q) |
            Q(last_name__icontains=q)
        )

    return render(request, 'dashboard/user_list.html', {'users': users, 'query': q})
