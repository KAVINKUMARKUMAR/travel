from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import LocationSearchAPIView
from . import views
from .views import (
    CarViewSet,
    BookingViewSet,
    ReviewViewSet,
    PromotionViewSet,
    PolicyViewSet,
    TripTypeViewSet,
    AddOnViewSet,
    health_check,
    PackageViewSet,
    OffersListView,
    car_admin_stats,
    car_admin_monthly_revenue,
    car_admin_alerts,
    car_payments_list,
    TripTypeListAPI,
    CarGroupListAPI,
    CarVariantListAPI,
    CarColorListAPI,
    CarTransmissionListAPI,
    CarFeatureListAPI,
    LocationListAPI,
)

router = DefaultRouter()
router.register(r'cars', CarViewSet, basename='car')
router.register(r'bookings', BookingViewSet, basename='booking')
router.register(r'reviews', ReviewViewSet, basename='review')
router.register(r'promotions', PromotionViewSet, basename='promotion')
router.register(r'policies', PolicyViewSet, basename='policy')
router.register(r'triptypes', TripTypeViewSet, basename='triptype')
router.register(r'addons', AddOnViewSet, basename='addon')
router.register(r'packages', PackageViewSet, basename='package')

urlpatterns = [
    path('health/', health_check, name='health-check'),
    path('', include(router.urls)),
    path('api-auth/', include('rest_framework.urls')),
    path('locations/', LocationSearchAPIView.as_view(), name='location-search'),
    path('car/offers/', OffersListView.as_view(), name='offers-list'),
    path('booking-temp/', views.create_temp_booking, name='create_temp_booking'),
    path('booking-temp/<uuid:temp_id>/', views.get_temp_booking, name='get_temp_booking'),
    path('confirm-booking/', views.confirm_booking, name='confirm-booking'),
    path('admin-stats/', views.car_admin_stats, name='car-admin-stats'),
    path('admin-dashboard/monthly-revenue/', car_admin_monthly_revenue, name='car-admin-monthly-revenue'),
    path('admin/alerts/', car_admin_alerts, name='car-admin-alerts'),
    path('payments/', car_payments_list, name='car-payments-list'),
    path('triptypes/', TripTypeListAPI.as_view(), name='triptype-list'),
    path('groups/', CarGroupListAPI.as_view(), name='car-group-list'),
    path('variants/', CarVariantListAPI.as_view(), name='car-variant-list'),
    path('colors/', CarColorListAPI.as_view(), name='car-color-list'),
    path('transmissions/', CarTransmissionListAPI.as_view(), name='car-transmission-list'),
    path('location/', LocationListAPI.as_view(), name='location-list'),
    path('features/', CarFeatureListAPI.as_view(), name='car-feature-list'),
]