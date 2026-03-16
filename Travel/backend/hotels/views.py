from datetime import datetime
from django.db.models import Avg, Sum, Count, Q, Value, FloatField
from django.db.models.functions import ExtractMonth, Coalesce
from django.shortcuts import get_object_or_404
from back_end.models import Place
from rest_framework import viewsets, generics, permissions, filters, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.generics import CreateAPIView
from rest_framework.decorators import api_view, permission_classes

from django.contrib.auth import get_user_model


from .models import (
    Hotel, Facility, HotelPhoto, Review, Booking, Amenity, RoomCategory, Payment,Room
)
from .serializers import (
    HotelSerializer, FacilitySerializer, HotelPhotoSerializer, ReviewSerializer,
    BookingSerializer, UserSerializer, PaymentSerializer, RoomCategorySerializer, AmenitySerializer,PlaceSerializer,RoomSerializer
)
from back_end.models import State
from back_end.serializers import StateSerializer

from .filters_constants import FACILITIES, ROOM_FACILITIES, RATINGS, CERTIFICATIONS

User = get_user_model()


class HotelViewSet(viewsets.ModelViewSet):
    queryset = Hotel.objects.all().select_related('state', 'place').prefetch_related('rooms', 'facilities')
    serializer_class = HotelSerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        queryset = super().get_queryset()
        params = self.request.query_params

        state_name = params.get('state')
        if state_name:
            queryset = queryset.filter(state__name__icontains=state_name.strip())


        place_names = params.get('place')
        if place_names:
            places = [p.strip() for p in place_names.split(',') if p.strip()]
            filters_q = Q()
            for place in places:
                filters_q |= Q(place__name__iexact=place)
            queryset = queryset.filter(filters_q)


        facility_names = params.get('facilities')
        if facility_names:
            facilities = [f.strip() for f in facility_names.split(',') if f.strip()]
            filters_q = Q()
            for fac in facilities:
                filters_q |= Q(facilities__name__iexact=fac)
            queryset = queryset.filter(filters_q).distinct()


        rating_values = params.get('ratings')
        if rating_values:
            ratings = set()
            for r in rating_values.split(','):
                try:
                    ratings.add(float(r))
                except (ValueError, TypeError):
                    continue
            if ratings:
                min_rating = min(ratings)
                queryset = queryset.annotate(
                    avg_rating=Coalesce(
                        Avg('reviews__rating'),
                        Value(0, output_field=FloatField()),
                        output_field=FloatField(),
                    )
                ).filter(Q(avg_rating__gte=min_rating) | Q(avg_rating=0))


        room_facilities = params.get('room_facilities')
        if room_facilities:
            room_fac_list = [rf.strip() for rf in room_facilities.split(',') if rf.strip()]
            queryset = queryset.filter(rooms__amenities__name__in=room_fac_list).distinct()


        certifications = params.get('certifications')
        if certifications:
            cert_list = [c.strip() for c in certifications.split(',') if c.strip()]
            filters_q = Q()
            for cert in cert_list:
                filters_q |= Q(policies__title__iexact=cert)
            queryset = queryset.filter(filters_q).distinct()


        from_date_str = params.get('from_date')
        to_date_str = params.get('to_date')
        if from_date_str and to_date_str:
            try:
                from_date = datetime.strptime(from_date_str, "%Y-%m-%d").date()
                to_date = datetime.strptime(to_date_str, "%Y-%m-%d").date()

                booked_hotel_ids = Booking.objects.filter(
                    check_in__lt=to_date,
                    check_out__gt=from_date,
                ).values_list('hotel_id', flat=True)

                queryset = queryset.exclude(id__in=booked_hotel_ids)
            except ValueError:
                pass

        return queryset.distinct()

    def get_serializer_context(self):
        return {'request': self.request}


class FacilitiesList(generics.ListAPIView):
    queryset = Facility.objects.all().order_by('name')
    serializer_class = FacilitySerializer
    permission_classes = [permissions.AllowAny]


class RoomFacilitiesList(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        return Response(ROOM_FACILITIES)


class RatingsList(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        return Response(RATINGS)


class CertificationsList(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        return Response(CERTIFICATIONS)


class StatesFilterList(generics.ListAPIView):
    queryset = State.objects.all()
    serializer_class = StateSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]


class HotelDetailAPIView(generics.RetrieveAPIView):
    queryset = Hotel.objects.all()
    serializer_class = HotelSerializer
    permission_classes = [permissions.IsAuthenticated]


class HotelPhotoUploadAPIView(APIView):
    parser_classes = [MultiPartParser, FormParser]
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, hotel_id, format=None):
        hotel = get_object_or_404(Hotel, id=hotel_id)
        files = request.FILES.getlist('photos')
        photos = []
        for file in files:
            photo = HotelPhoto(hotel=hotel, image=file)
            photo.save()
            photos.append(photo)

        serializer = HotelPhotoSerializer(photos, many=True, context={'request': request})
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class HotelPhotosListAPIView(generics.ListAPIView):
    serializer_class = HotelPhotoSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

    def get_queryset(self):
        hotel_id = self.kwargs.get('hotel_id')
        return HotelPhoto.objects.filter(hotel_id=hotel_id)


class StateViewSet(viewsets.ModelViewSet):
    queryset = State.objects.all()
    serializer_class = StateSerializer

class HotelReviewListCreateAPIView(generics.ListCreateAPIView):
    serializer_class = ReviewSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

    def get_queryset(self):
        hotel_id = self.kwargs['hotel_id']
        return Review.objects.filter(hotel_id=hotel_id).order_by('-created_at')

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        if not serializer.is_valid():
            print('Serializer validation errors:', serializer.errors)  # Debug print of errors
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        self.perform_create(serializer)
        headers = self.get_success_headers(serializer.data)
        return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)

    def perform_create(self, serializer):
        hotel = Hotel.objects.get(pk=self.kwargs['hotel_id'])
        serializer.save(user=self.request.user, hotel=hotel)




class BookingCreateAPIView(CreateAPIView):
    queryset = Booking.objects.all()
    serializer_class = BookingSerializer
    permission_classes = [permissions.IsAuthenticated]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)
        return Response(
            {"booking_id": serializer.instance.id, "message": "Booking created successfully"},
            status=status.HTTP_201_CREATED,
        )
    


class AdminDashboardStatsAPIView(APIView):
    permission_classes = [permissions.IsAdminUser]

    def get(self, request):
        total_users = User.objects.count()
        total_bookings = Booking.objects.count()
        total_revenue_agg = Booking.objects.aggregate(total=Sum('total_price'))
        total_revenue = total_revenue_agg['total'] or 0
        data = {
            'totalUsers': total_users,
            'totalBookings': total_bookings,
            'totalRevenue': total_revenue,
        }
        return Response(data)


class RecentBookingsAPIView(generics.ListAPIView):
    serializer_class = BookingSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Booking.objects.order_by('-created_at')[:5]


class MonthlyBookingsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        current_year = datetime.now().year
        monthly_counts = (
            Booking.objects.filter(check_in__year=current_year)
            .annotate(month=ExtractMonth('check_in'))
            .values('month')
            .annotate(count=Count('id'))
            .order_by('month')
        )

        result = [0] * 12
        for entry in monthly_counts:
            result[entry['month'] - 1] = entry['count']

        return Response({"monthly_bookings": result})


class AdminAlertsAPIView(APIView):
    permission_classes = [permissions.IsAdminUser]

    def get(self, request):
        recent_bookings = Booking.objects.order_by('-created_at')[:5]
        alerts = []

        for booking in recent_bookings:
            hotel_name = booking.hotel.name if booking.hotel else "Unknown Hotel"
            customer_name = f"{booking.first_name} {booking.last_name}".strip()
            alert = f"Room booked by {customer_name} in {hotel_name}"
            alerts.append(alert)

        return Response({"alerts": alerts})


class PaymentsListAPIView(generics.ListAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = PaymentSerializer

    def get_queryset(self):
        queryset = Payment.objects.select_related('booking').order_by('-payment_date')
        from_date = self.request.query_params.get("from")
        to_date = self.request.query_params.get("to")
        status = self.request.query_params.get("status")

        if from_date:
            queryset = queryset.filter(payment_date__gte=from_date)
        if to_date:
            queryset = queryset.filter(payment_date__lte=to_date)
        if status:
            queryset = queryset.filter(status__iexact=status)
        return queryset





class AdminProfileAPIView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user
        data = {
            "username": user.username,
            "email": user.email,
            "notifications_enabled": getattr(user, "notifications_enabled", False),
        }
        return Response(data)

    def put(self, request):
        user = request.user
        data = request.data

        user.email = data.get("email", user.email)

        if hasattr(user, "notifications_enabled"):
            user.notifications_enabled = data.get("notifications_enabled", user.notifications_enabled)

        current_password = data.get("current_password")
        new_password = data.get("new_password")

        if current_password and new_password:
            if not user.check_password(current_password):
                return Response({"detail": "Current password is incorrect."}, status=status.HTTP_400_BAD_REQUEST)
            try:
                from django.contrib.auth.password_validation import validate_password
                from django.core.exceptions import ValidationError

                validate_password(new_password, user)
            except ValidationError as e:
                return Response({"detail": e.messages}, status=status.HTTP_400_BAD_REQUEST)
            user.set_password(new_password)

        user.save()
        return Response({"detail": "Profile updated successfully"})


class AmenitiesList(generics.ListAPIView):
    queryset = Amenity.objects.all().order_by('name')
    serializer_class = AmenitySerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]


class RoomCategoryListAPIView(generics.ListAPIView):
    queryset = RoomCategory.objects.all().order_by('name')
    serializer_class = RoomCategorySerializer
    permission_classes = [permissions.AllowAny]


class AdminMonthlyRevenueAPIView(APIView):
    permission_classes = [permissions.IsAdminUser]

    def get(self, request):
        current_year = datetime.now().year
        monthly_data = (
            Booking.objects.filter(check_in__year=current_year)
            .annotate(month=ExtractMonth('check_in'))
            .values('month')
            .annotate(total_revenue=Sum('total_price'))
            .order_by('month')
        )

        monthly_revenue = [0] * 12
        monthly_labels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
                          'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

        for entry in monthly_data:
            month_index = entry['month'] - 1
            monthly_revenue[month_index] = float(entry['total_revenue'] or 0)

        total_revenue = sum(monthly_revenue)
        total_bookings = Booking.objects.filter(check_in__year=current_year).count()

        data = {
            "monthlyLabels": monthly_labels,
            "monthlyRevenue": monthly_revenue,
            "totalRevenue": total_revenue,
            "totalBookings": total_bookings,
        }
        return Response(data)


@api_view(['GET'])
@permission_classes([permissions.IsAdminUser])
def admin_stats(request):
    try:
        total_users = User.objects.count()
        total_bookings = Booking.objects.count()
        total_revenue = Booking.objects.aggregate(total_revenue_sum=Sum('total_price'))['total_revenue_sum'] or 0

        return Response({
            'totalUsers': total_users,
            'totalBookings': total_bookings,
            'totalRevenue': total_revenue,
        }, status=status.HTTP_200_OK)

    except Exception as e:
        return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class BookingViewSet(viewsets.ModelViewSet):
    queryset = Booking.objects.all().order_by('-created_at')
    serializer_class = BookingSerializer
    permission_classes = [permissions.AllowAny]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['first_name', 'last_name', 'email']
    ordering_fields = ['check_in', 'created_at']


class HotelListAPIView(generics.ListAPIView):
    queryset = Hotel.objects.filter(status="Active").order_by('name')
    serializer_class = HotelSerializer
    permission_classes = [permissions.AllowAny]


class AmenityViewSet(viewsets.ModelViewSet):
    queryset = Amenity.objects.all()
    serializer_class = AmenitySerializer

class FacilityViewSet(viewsets.ModelViewSet):
    queryset = Facility.objects.all()
    serializer_class = FacilitySerializer

class PlaceViewSet(viewsets.ModelViewSet):
    queryset = Place.objects.all()
    serializer_class = PlaceSerializer
    
class RoomViewSet(viewsets.ModelViewSet):
    queryset = Room.objects.all()
    serializer_class = RoomSerializer
    
