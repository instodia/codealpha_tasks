from django.urls import path
from . import views

app_name = 'orders'

urlpatterns = [
    path('checkout/', views.checkout, name='checkout'),
    path('place-order/', views.place_order, name='place_order'),
    path('confirmation/<str:order_number>/', views.confirmation, name='confirmation'),
    path('detail/<str:order_number>/', views.order_detail, name='order_detail'),
]
