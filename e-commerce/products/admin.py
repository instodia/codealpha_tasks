from django.contrib import admin
from .models import Category, Product, ProductImage, ProductVariant, ProductReview

class ProductImageInline(admin.TabularInline):
    model = ProductImage
    extra = 1

class ProductVariantInline(admin.TabularInline):
    model = ProductVariant
    extra = 1

class ProductReviewInline(admin.TabularInline):
    model = ProductReview
    extra = 0
    readonly_fields = ('user', 'author_name', 'rating', 'title', 'comment', 'created_at')

@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ('name', 'slug', 'is_featured', 'display_order', 'created_at')
    prepopulated_fields = {'slug': ('name',)}
    list_editable = ('is_featured', 'display_order')
    search_fields = ('name', 'description')

@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ('name', 'sku', 'category', 'price', 'discount_price', 'stock', 'is_available', 'is_featured', 'is_bestseller', 'rating')
    list_filter = ('category', 'is_available', 'is_featured', 'is_bestseller')
    search_fields = ('name', 'sku', 'short_description')
    prepopulated_fields = {'slug': ('name',)}
    list_editable = ('price', 'discount_price', 'stock', 'is_available')
    inlines = [ProductImageInline, ProductVariantInline, ProductReviewInline]

@admin.register(ProductReview)
class ProductReviewAdmin(admin.ModelAdmin):
    list_display = ('product', 'author_name', 'rating', 'title', 'is_verified_purchase', 'created_at')
    list_filter = ('rating', 'is_verified_purchase')
    search_fields = ('author_name', 'title', 'comment', 'product__name')
