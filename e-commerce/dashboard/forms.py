from django import forms
from products.models import Product, Category
from orders.models import Order

class ProductAdminForm(forms.ModelForm):
    class Meta:
        model = Product
        fields = [
            'name', 'category', 'sku', 'price', 'discount_price',
            'stock', 'is_available', 'is_featured', 'is_bestseller',
            'primary_image_url', 'short_description', 'description'
        ]
        widgets = {
            'name': forms.TextInput(attrs={'class': 'form-input', 'placeholder': 'e.g. Sculptural Ceramic Vase'}),
            'category': forms.Select(attrs={'class': 'form-select'}),
            'sku': forms.TextInput(attrs={'class': 'form-input', 'placeholder': 'e.g. AL-CRM-05'}),
            'price': forms.NumberInput(attrs={'class': 'form-input', 'step': '0.01'}),
            'discount_price': forms.NumberInput(attrs={'class': 'form-input', 'step': '0.01', 'placeholder': 'Optional'}),
            'stock': forms.NumberInput(attrs={'class': 'form-input'}),
            'is_available': forms.CheckboxInput(attrs={'class': 'form-checkbox'}),
            'is_featured': forms.CheckboxInput(attrs={'class': 'form-checkbox'}),
            'is_bestseller': forms.CheckboxInput(attrs={'class': 'form-checkbox'}),
            'primary_image_url': forms.URLInput(attrs={'class': 'form-input', 'placeholder': 'https://images.unsplash.com/...'}),
            'short_description': forms.TextInput(attrs={'class': 'form-input', 'placeholder': '1-2 sentence overview'}),
            'description': forms.Textarea(attrs={'class': 'form-textarea', 'rows': 4}),
        }


class CategoryAdminForm(forms.ModelForm):
    class Meta:
        model = Category
        fields = ['name', 'description', 'image_url', 'is_featured', 'display_order']
        widgets = {
            'name': forms.TextInput(attrs={'class': 'form-input'}),
            'description': forms.Textarea(attrs={'class': 'form-textarea', 'rows': 3}),
            'image_url': forms.URLInput(attrs={'class': 'form-input', 'placeholder': 'https://images.unsplash.com/...'}),
            'is_featured': forms.CheckboxInput(attrs={'class': 'form-checkbox'}),
            'display_order': forms.NumberInput(attrs={'class': 'form-input'}),
        }


class OrderStatusForm(forms.ModelForm):
    class Meta:
        model = Order
        fields = ['order_status', 'payment_status', 'tracking_number', 'shipping_carrier']
        widgets = {
            'order_status': forms.Select(attrs={'class': 'form-select'}),
            'payment_status': forms.Select(attrs={'class': 'form-select'}),
            'tracking_number': forms.TextInput(attrs={'class': 'form-input', 'placeholder': 'DHL-US-XXXXXX'}),
            'shipping_carrier': forms.TextInput(attrs={'class': 'form-input', 'placeholder': 'DHL Express / FedEx'}),
        }
