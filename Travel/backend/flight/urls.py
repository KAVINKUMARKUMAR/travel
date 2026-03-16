from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import (
    FlightListCreateAPIView,
    FlightRetrieveUpdateDestroyAPIView,
    FareTypeRetrieveUpdateDestroyAPIView,
    FlightSearchAPIView,
    FareTypeListAPIView,
    FareTypeDetailAPIView,
    AirportListAPIView,
    ActiveOfferListAPIView,
    BookingDetailView,
    FlightSeatsAPIView,
    FlightFareAPIView,
    OfferListAPIView,
    BookFlightAPIView,
    BookingDetailAPIView,
    FlightAdminStatsAPIView,
    FlightAdminMonthlyRevenueAPIView,
    FlightAdminAlertsAPIView,
    FlightBookingViewSet,
    FlightPaymentsAPIView,
    SeatViewSet,
)


router = DefaultRouter()
router.register(r'flights/bookings', FlightBookingViewSet, basename='flight-booking')
router.register("seats", SeatViewSet)



urlpatterns = [
    
    path('flights/', FlightListCreateAPIView.as_view(), name='flight-list-create'),
    path('flights/<int:pk>/', FlightRetrieveUpdateDestroyAPIView.as_view(), name='flight-detail'),
    
    
    path('flights/search/', FlightSearchAPIView.as_view(), name='flight-search'),

   
    path('faretypes/<int:pk>/', FareTypeRetrieveUpdateDestroyAPIView.as_view(), name='faretype-detail'),
    path('faretypes/', FareTypeListAPIView.as_view(), name='faretype-list'),
    path('faretypes/<int:pk>/', FareTypeDetailAPIView.as_view(), name='faretype-detail'),

    
    path('airports/', AirportListAPIView.as_view(), name='airport-list'),

   
    path('offers/', ActiveOfferListAPIView.as_view(), name='offer-list'),
    path('offers/all/', OfferListAPIView.as_view(), name='offer-all-list'),

   
    path('bookings/<int:booking_id>/', BookingDetailView.as_view(), name='booking-detail'),
    path('book-flight/', BookFlightAPIView.as_view(), name='book-flight'),
    path('booking/<str:booking_id>/', BookingDetailAPIView.as_view(), name='booking-detail-view'),


    path('flights/<int:flight_id>/seats/', FlightSeatsAPIView.as_view(), name='flight-seats'),
    path('flights/<int:flight_id>/fare/', FlightFareAPIView.as_view(), name='flight-fare'),


    path('flights/admin-stats/', FlightAdminStatsAPIView.as_view(), name='flight-admin-stats'),
    path('flights/admin-dashboard/monthly-revenue/', FlightAdminMonthlyRevenueAPIView.as_view(), name='flight-admin-monthly-revenue'),
    path('flights/admin/alerts/', FlightAdminAlertsAPIView.as_view(), name='flight-admin-alerts'),
    path('flights/payments/', FlightPaymentsAPIView.as_view(), name='flight-payments'),
]

urlpatterns += router.urls
