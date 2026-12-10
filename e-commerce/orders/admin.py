from django.contrib import admin
from .models import Order, OrderItem

class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0
    readonly_fields = ('product', 'product_name', 'product_sku', 'variant_details', 'unit_price', 'quantity', 'line_total')

@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ('order_number', 'full_name', 'email', 'order_status', 'payment_status', 'payment_method', 'total', 'created_at')
    list_filter = ('order_status', 'payment_status', 'payment_method', 'created_at')
    search_fields = ('order_number', 'full_name', 'email', 'phone', 'shipping_address', 'tracking_number')
    list_editable = ('order_status', 'payment_status')
    inlines = [OrderItemInline]
    readonly_fields = ('order_number', 'subtotal', 'shipping_cost', 'tax', 'total', 'created_at', 'updated_at')
