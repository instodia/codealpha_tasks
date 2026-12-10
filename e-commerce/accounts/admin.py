from django.contrib import admin
from .models import UserProfile, Address

@admin.register(UserProfile)
class UserProfileAdmin(admin.ModelAdmin):
    list_display = ('user', 'phone', 'city', 'country', 'newsletter_subscribed', 'created_at')
    search_fields = ('user__username', 'user__email', 'phone', 'city')
    list_filter = ('newsletter_subscribed', 'country')

@admin.register(Address)
class AddressAdmin(admin.ModelAdmin):
    list_display = ('full_name', 'user', 'city', 'state', 'country', 'is_default')
    search_fields = ('full_name', 'street_address', 'city', 'postal_code')
    list_filter = ('is_default', 'country')
