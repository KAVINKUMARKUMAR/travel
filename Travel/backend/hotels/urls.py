from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    HotelViewSet,
    FacilitiesList,
    RoomFacilitiesList,
    RatingsList,
    CertificationsList,
    StatesFilterList,
    HotelPhotoUploadAPIView,
    HotelPhotosListAPIView,
    HotelReviewListCreateAPIView,
    BookingCreateAPIView,
    RecentBookingsAPIView,
    AdminDashboardStatsAPIView,
    MonthlyBookingsView,
    AdminAlertsAPIView,
    PaymentsListAPIView,
    AmenitiesList,
    RoomCategoryListAPIView,
    AdminProfileAPIView,
    AdminMonthlyRevenueAPIView,
    BookingViewSet,HotelListAPIView,
    FacilityViewSet,
    PlaceViewSet, 
    StateViewSet,
    RoomViewSet
)

router = DefaultRouter()
router.register(r'hotels', HotelViewSet, basename='hotel')
router.register(r'bookings', BookingViewSet, basename='booking')
router.register(r'facilities', FacilityViewSet)
router.register(r'places', PlaceViewSet)
router.register(r'states', StateViewSet)
router.register(r'rooms', RoomViewSet)



urlpatterns = [
    path('', include(router.urls)),
    path('filters/facilities/', FacilitiesList.as_view(), name='facilities-list'),
    path('filters/room-facilities/', RoomFacilitiesList.as_view(), name='room-facilities-list'),
    path('filters/ratings/', RatingsList.as_view(), name='ratings-list'),
    path('filters/certifications/', CertificationsList.as_view(), name='certifications-list'),
    path('filters/states/', StatesFilterList.as_view(), name='states-list'),
    path('room/categories/', RoomCategoryListAPIView.as_view(), name='room-category-list'),

    path('<int:hotel_id>/upload-photos/', HotelPhotoUploadAPIView.as_view(), name='hotelphoto-upload'),
    path('<int:hotel_id>/photos/', HotelPhotosListAPIView.as_view(), name='hotelphoto-list'),

    path('<int:hotel_id>/reviews/', HotelReviewListCreateAPIView.as_view(), name='hotel-reviews'),

    path('bookings/recent/', RecentBookingsAPIView.as_view(), name='recent-bookings'),
    path('bookings/monthly/', MonthlyBookingsView.as_view(), name='monthly-booking'),

    path('admin-stats/', AdminDashboardStatsAPIView.as_view(), name='admin-stats'),
    path('admin/alerts/', AdminAlertsAPIView.as_view(), name='admin-alerts'),


    path('payments/', PaymentsListAPIView.as_view(), name='payments-list'),


    path('admin/profile/', AdminProfileAPIView.as_view(), name='admin-profile'),

    path('filters/amenities/', AmenitiesList.as_view(), name='amenities-list'),
    path('admin-dashboard/monthly-revenue/', AdminMonthlyRevenueAPIView.as_view(), name='admin-monthly-revenue'),
    path('hotels/', HotelListAPIView.as_view(), name='hotel-list'),
    
]
