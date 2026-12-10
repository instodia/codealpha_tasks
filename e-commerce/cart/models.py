from django.db import models
from django.contrib.auth.models import User
from products.models import Product, ProductVariant
from decimal import Decimal

class Cart(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, null=True, blank=True, related_name='carts')
    session_key = models.CharField(max_length=40, null=True, blank=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        if self.user:
            return f"Cart ({self.user.username})"
        return f"Guest Cart ({self.session_key})"

    @property
    def total_items(self):
        return sum(item.quantity for item in self.items.all())

    @property
    def subtotal(self):
        return sum(item.line_total for item in self.items.all())

    @property
    def shipping_cost(self):
        # Free shipping threshold across India at ₹999
        if self.subtotal >= Decimal('999.00') or self.subtotal == 0:
            return Decimal('0.00')
        return Decimal('99.00')

    @property
    def tax_estimate(self):
        # 18% GST estimate
        return (self.subtotal * Decimal('0.18')).quantize(Decimal('0.01'))

    @property
    def grand_total(self):
        return self.subtotal + self.shipping_cost + self.tax_estimate

    @property
    def free_shipping_progress(self):
        # Progress percentage towards ₹999 threshold
        threshold = Decimal('999.00')
        if self.subtotal >= threshold:
            return 100
        return int((self.subtotal / threshold) * 100)

    @property
    def free_shipping_remaining(self):
        threshold = Decimal('999.00')
        if self.subtotal >= threshold:
            return Decimal('0.00')
        return threshold - self.subtotal


class CartItem(models.Model):
    cart = models.ForeignKey(Cart, on_delete=models.CASCADE, related_name='items')
    product = models.ForeignKey(Product, on_delete=models.CASCADE)
    variant = models.ForeignKey(ProductVariant, on_delete=models.SET_NULL, null=True, blank=True)
    quantity = models.PositiveIntegerField(default=1)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['created_at']

    def __str__(self):
        return f"{self.quantity}x {self.product.name}"

    @property
    def unit_price(self):
        base_price = self.product.effective_price
        if self.variant and self.variant.price_adjustment:
            return base_price + self.variant.price_adjustment
        return base_price

    @property
    def line_total(self):
        return self.unit_price * self.quantity
