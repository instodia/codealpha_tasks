from django.shortcuts import render, redirect, get_object_or_404
from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.decorators import login_required
from django.contrib.auth.forms import AuthenticationForm
from django.contrib import messages
from .forms import UserRegisterForm, ProfileUpdateForm, AddressForm
from .models import UserProfile, Address
from orders.models import Order
from cart.utils import get_or_create_cart

def register_view(request):
    """Handles new customer registration."""
    if request.user.is_authenticated:
        return redirect('accounts:profile')

    if request.method == 'POST':
        form = UserRegisterForm(request.POST)
        if form.is_valid():
            user = form.save(commit=False)
            user.set_password(form.cleaned_data['password'])
            user.save()

            # Ensure profile exists
            profile, _ = UserProfile.objects.get_or_create(user=user)

            # Auto-login newly registered customer
            login(request, user)
            # Reconcile cart if guest had items
            get_or_create_cart(request)

            messages.success(request, f"Welcome to Aura Living, {user.first_name or user.username}! Your account has been created.")
            return redirect('accounts:profile')
    else:
        form = UserRegisterForm()

    return render(request, 'accounts/register.html', {'form': form})


def login_view(request):
    """Customer authentication."""
    if request.user.is_authenticated:
        return redirect('accounts:profile')

    redirect_to = request.GET.get('next', 'accounts:profile')

    if request.method == 'POST':
        form = AuthenticationForm(request, data=request.POST)
        if form.is_valid():
            username = form.cleaned_data.get('username')
            password = form.cleaned_data.get('password')
            user = authenticate(username=username, password=password)
            if user is not None:
                login(request, user)
                # Merge cart if session had items
                get_or_create_cart(request)
                messages.success(request, f"Welcome back, {user.first_name or user.username}.")
                return redirect(redirect_to)
        else:
            messages.error(request, "Invalid username or password. Please try again.")
    else:
        form = AuthenticationForm()

    return render(request, 'accounts/login.html', {'form': form, 'next': redirect_to})


def logout_view(request):
    """Log out customer and redirect to home."""
    logout(request)
    messages.info(request, "You have been signed out.")
    return redirect('core:home')


@login_required
def profile_view(request):
    """Customer profile dashboard with orders and addresses."""
    user = request.user
    profile, _ = UserProfile.objects.get_or_create(user=user)
    orders = Order.objects.filter(user=user).order_by('-created_at')
    addresses = Address.objects.filter(user=user)

    if request.method == 'POST':
        form = ProfileUpdateForm(request.POST, instance=profile)
        if form.is_valid():
            user.first_name = form.cleaned_data['first_name']
            user.last_name = form.cleaned_data['last_name']
            user.email = form.cleaned_data['email']
            user.save()
            form.save()
            messages.success(request, "Your profile information has been updated.")
            return redirect('accounts:profile')
    else:
        form = ProfileUpdateForm(
            instance=profile,
            initial={
                'first_name': user.first_name,
                'last_name': user.last_name,
                'email': user.email,
            }
        )

    context = {
        'profile': profile,
        'form': form,
        'orders': orders,
        'addresses': addresses,
        'address_form': AddressForm(),
    }
    return render(request, 'accounts/profile.html', context)


@login_required
def add_address(request):
    """Add a new delivery address."""
    if request.method == 'POST':
        form = AddressForm(request.POST)
        if form.is_valid():
            address = form.save(commit=False)
            address.user = request.user
            address.save()
            messages.success(request, "Address successfully saved.")
        else:
            messages.error(request, "Please check the address form for errors.")
    return redirect('accounts:profile')


@login_required
def delete_address(request, address_id):
    """Delete a saved address."""
    address = get_object_or_404(Address, id=address_id, user=request.user)
    address.delete()
    messages.success(request, "Address removed.")
    return redirect('accounts:profile')
