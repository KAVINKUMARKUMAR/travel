from rest_framework import viewsets, status
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response
from rest_framework import generics
from rest_framework.views import APIView
from django.utils.dateparse import parse_datetime
from datetime import datetime, timedelta
from django.db.models.functions import TruncMonth
from django.db.models import Q, Avg, Sum, Count
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated
import uuid
from django_filters.rest_framework import DjangoFilterBackend, FilterSet
from django_filters import NumberFilter, CharFilter, BooleanFilter
from rest_framework.filters import OrderingFilter
from django.shortcuts import get_object_or_404
from django.http import Http404
import calendar
from .models import CarGroup,CarVariant,CarColor,CarTransmission,CarFeature
from .serializers import CarGroupSerializer,CarVariantSerializer,CarColorSerializer,CarTransmissionSerializer,CarFeatureSerializer
from django.utils import timezone
import random, string

def random_code():
    return ''.join(random.choices(string.ascii_uppercase + string.digits, k=8))

from .models import (
    Car, Booking, Review, Promotion, Policy, TripType, AddOn, Location, Package, Offer,TempBooking,CarPayment
)
from .serializers import (
    CarSerializer, BookingSerializer, ReviewSerializer,
    PromotionSerializer, PolicySerializer, TripTypeSerializer,
    AddOnSerializer, LocationSerializer, PackageSerializer, OfferSerializer,TempBookingSerializer
)

class CarFilter(FilterSet):
    car_type = CharFilter(field_name='car_type', lookup_expr='iexact')
    min_price = NumberFilter(method='filter_min_price')
    max_price = NumberFilter(method='filter_max_price')
    ac = BooleanFilter(field_name='ac')
    seats = NumberFilter(field_name='seats', lookup_expr='gte')

    class Meta:
        model = Car
        fields = ['car_type', 'ac', 'seats', 'min_price', 'max_price']

    def filter_min_price(self, queryset, name, value):
        return queryset.filter(base_fare__gte=value)

    def filter_max_price(self, queryset, name, value):
        return queryset.filter(base_fare__lte=value)

class CarViewSet(viewsets.ModelViewSet):
    queryset = Car.objects.all()
    serializer_class = CarSerializer
    filter_backends = [DjangoFilterBackend, OrderingFilter]
    filterset_class = CarFilter
    ordering_fields = ['base_fare', 'rating']
    permission_classes = [AllowAny]

    def get_queryset(self):
        qs = super().get_queryset()
        ordering = self.request.query_params.get('ordering')
        if ordering == 'rating':
            qs = qs.annotate(rating_avg=Avg('reviews__rating')).order_by('-rating_avg')
        return qs

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context['request'] = self.request 
        return context

    def create(self, request, *args, **kwargs):
       
        serializer = self.get_serializer(data=request.data)
        if not serializer.is_valid():
            # Log errors to console
            print("DEBUG Car creation errors:", serializer.errors)
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        self.perform_create(serializer)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=['get'])
    def available(self, request):
        
        pickup_location = request.query_params.get('pickup_location')
        start_datetime_str = request.query_params.get('start_datetime')
        end_datetime_str = request.query_params.get('end_datetime')

        print(f"DEBUG Params: pickup_location={pickup_location}, start={start_datetime_str}, end={end_datetime_str}")

        cars = self.get_queryset()

        if pickup_location:
            cars = cars.filter(location__name__icontains=pickup_location)
            print(f"DEBUG After pickup_location filter: {cars.count()} cars")

       
        if start_datetime_str and end_datetime_str:
            start_datetime = parse_datetime(start_datetime_str)
            end_datetime = parse_datetime(end_datetime_str)

            if start_datetime and end_datetime:
                overlapping_bookings = Booking.objects.filter(
                    Q(start_datetime__lt=end_datetime) &
                    Q(end_datetime__gt=start_datetime)
                ).values_list('car_id', flat=True)
                print(f"DEBUG Overlapping bookings: {list(overlapping_bookings)}")
                cars = cars.exclude(id__in=overlapping_bookings)

        elif start_datetime_str:
            start_datetime = parse_datetime(start_datetime_str)
            if start_datetime:
                overlapping_bookings = Booking.objects.filter(
                    Q(start_datetime__lte=start_datetime) &
                    Q(end_datetime__gte=start_datetime)
                ).values_list('car_id', flat=True)
                print(f"DEBUG Overlapping bookings (fallback): {list(overlapping_bookings)}")
                cars = cars.exclude(id__in=overlapping_bookings)

        print(f"DEBUG Final available cars count: {cars.count()}")
        serializer = self.get_serializer(cars, many=True)
        return Response(serializer.data)



class BookingViewSet(viewsets.ModelViewSet):
    queryset = Booking.objects.all()
    serializer_class = BookingSerializer
    permission_classes = [IsAuthenticated]

    def perform_create(self, serializer):
        user = self.request.user
        if not user or not user.is_authenticated:
            raise PermissionDenied("Authentication required to create booking")
        serializer.save(user=user)

    def get_queryset(self):
        user = self.request.user
        if user.is_staff:
            return Booking.objects.all()
        if user.is_authenticated:
            return Booking.objects.filter(user=user)
        return Booking.objects.none()


class ReviewViewSet(viewsets.ModelViewSet):
    queryset = Review.objects.all()
    serializer_class = ReviewSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        car_id = self.request.query_params.get('car')
        if car_id:
            return self.queryset.filter(car_id=car_id)
        return self.queryset


class PromotionViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Promotion.objects.filter(is_active=True)
    serializer_class = PromotionSerializer
    permission_classes = [AllowAny]

    @action(detail=False, methods=['post'])
    def validate_code(self, request):
        code = request.data.get('code', '').upper()
        try:
            promo = Promotion.objects.get(code=code, is_active=True)
            serializer = self.get_serializer(promo)
            return Response({'valid': True, 'promo': serializer.data})
        except Promotion.DoesNotExist:
            return Response({'valid': False, 'error': 'Invalid promo code'}, status=status.HTTP_400_BAD_REQUEST)


class PolicyViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Policy.objects.filter(is_active=True)
    serializer_class = PolicySerializer
    permission_classes = [AllowAny]


class TripTypeViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = TripType.objects.all()
    serializer_class = TripTypeSerializer
    permission_classes = [AllowAny]


class AddOnViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = AddOn.objects.all()
    serializer_class = AddOnSerializer
    permission_classes = [AllowAny]


class LocationSearchAPIView(generics.ListAPIView):
    queryset = Location.objects.all()
    serializer_class = LocationSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        query = self.request.query_params.get('search', '').strip()
        if query:
            return self.queryset.filter(name__icontains=query)
        return Location.objects.none()


class PackageViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Package.objects.all()
    serializer_class = PackageSerializer
    permission_classes = [AllowAny]


class OffersListView(APIView):
    queryset = Offer.objects.all()
    serializer_class = OfferSerializer
    permission_classes = [AllowAny]

    def get(self, request):
        offers = Offer.objects.filter(is_active=True)
        serializer = OfferSerializer(offers, many=True)
        return Response(serializer.data)


@api_view(['GET'])
@permission_classes([AllowAny])
def health_check(request):
  
    return Response({"status": "ok", "message": "API is healthy."})


class CarImageUploadView(APIView):
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request, car_id):
        car = get_object_or_404(Car, id=car_id)
        files = request.FILES.getlist('images')
        for f in files:
            CarImage.objects.create(car=car, image=f)
        return Response({"status": "success"})


@api_view(['POST'])
@permission_classes([AllowAny]) 
def create_temp_booking(request):
    serializer = TempBookingSerializer(data=request.data)
    if serializer.is_valid():
        booking = serializer.save()
        
        return Response({"temp_id": str(booking.id)}, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

def get_booking_by_uuid(temp_id):
    import uuid
    from django.http import Http404

    
    if not isinstance(temp_id, uuid.UUID):
        try:
            uuid_obj = uuid.UUID(str(temp_id), version=4)
        except ValueError:
            raise Http404("Invalid UUID format")
    else:
        uuid_obj = temp_id 

    booking = TempBooking.objects.filter(id=uuid_obj).first()
    if not booking:
        raise Http404("Booking not found")
    return booking



@api_view(['GET'])
@permission_classes([AllowAny])
def get_temp_booking(request, temp_id):
    booking = get_booking_by_uuid(temp_id)
    serializer = TempBookingSerializer(booking)
    return Response(serializer.data)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def confirm_booking(request):
    try:
        
        print("📥 Incoming POST data:", request.data)

        temp_id = request.data.get("temp_id")
        car_id = request.data.get("car_id")
        plan = request.data.get("plan")
        payment_method = request.data.get("payment_method")
        total_price = request.data.get("total_price")

        
        if not temp_id or not car_id:
            return Response(
                {"error": "Missing required fields: temp_id and/or car_id"},
                status=status.HTTP_400_BAD_REQUEST
            )

        
        try:
            temp = get_object_or_404(TempBooking, id=temp_id)
        except ValidationError:
            return Response(
                {"error": "Invalid temp_id format — must be a valid UUID"},
                status=status.HTTP_400_BAD_REQUEST
            )

       
        try:
            car = get_object_or_404(Car, id=car_id)
        except ValidationError:
            return Response(
                {"error": "Invalid car_id format"},
                status=status.HTTP_400_BAD_REQUEST
            )

        
        booking = Booking.objects.create(
            user=request.user,
            car=car,
            pickup_location=temp.pickup_location,
            destination_location=temp.destination_location,
            start_datetime=temp.start_datetime,
            end_datetime=temp.end_datetime,
            driver_required=temp.driver_required,
            trip_type=None,  
            status=Booking.STATUS_CONFIRMED,
            final_price=total_price if total_price else None
        )


        temp.delete()

        print("✅ Booking created successfully:", booking.id)

        return Response(
            {
                "status": "confirmed",
                "booking_id": booking.id
            },
            status=status.HTTP_201_CREATED
        )

    except Exception as e:
   
        print("❌ Unexpected error while confirming booking:", str(e))
        return Response(
            {"error": "Internal server error", "details": str(e)},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )
    
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def car_admin_stats(request):
    try:

        total_revenue = Booking.objects.filter(
            status=Booking.STATUS_CONFIRMED
        ).aggregate(total=Sum('final_price'))['total'] or 0

   
        total_bookings = Booking.objects.filter(
            status=Booking.STATUS_CONFIRMED
        ).count()

        
        total_cars = Car.objects.count()
        booked_car_ids = Booking.objects.filter(
            status=Booking.STATUS_CONFIRMED,
            start_datetime__lte=datetime.now(),
            end_datetime__gte=datetime.now()
        ).values_list('car_id', flat=True).distinct()
        available_cars = total_cars - booked_car_ids.count()

       
        average_booking_value = round(total_revenue / total_bookings, 2) if total_bookings else 0

        return Response({
            "totalRevenue": total_revenue,
            "totalBookings": total_bookings,
            "availableCars": available_cars,
            "averageBookingValue": average_booking_value
        }, status=status.HTTP_200_OK)

    except Exception as e:
        return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def car_admin_monthly_revenue(request):
    try:
        now = datetime.now()
        twelve_months_ago = now - timedelta(days=30 * 12) 

        
        monthly_data = (
            Booking.objects.filter(
                status=Booking.STATUS_CONFIRMED,
                start_datetime__gte=twelve_months_ago
            )
            .annotate(month=TruncMonth('start_datetime'))
            .values('month')
            .annotate(total_revenue=Sum('final_price'))
            .order_by('month')
        )

        
        revenue_dict = {
            entry['month'].date(): float(entry['total_revenue'] or 0)
            for entry in monthly_data
        }

        
        monthly_labels = []
        monthly_revenue = []

        for i in range(11, -1, -1):  
            month_date = (now.replace(day=1) - timedelta(days=30 * i)).replace(day=1)
            label = month_date.strftime("%b")  
            monthly_labels.append(label)
            monthly_revenue.append(revenue_dict.get(month_date.date(), 0.0))

        return Response({
            'monthlyLabels': monthly_labels,
            'monthlyRevenue': monthly_revenue
        }, status=status.HTTP_200_OK)

    except Exception as e:
        return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def car_admin_alerts(request):
    try:
        now = timezone.now()  
        soon = now + timedelta(days=3)

        upcoming_bookings = Booking.objects.filter(
            status=Booking.STATUS_CONFIRMED,
            start_datetime__gte=now,
            start_datetime__lte=soon,
        ).order_by('start_datetime')[:10]

        alerts = []
        for booking in upcoming_bookings:
            user_name = booking.user.get_full_name() or booking.user.username
            alert_msg = (
                f"{user_name} booked {booking.car.name} starting on "
                f"{booking.start_datetime.strftime('%Y-%m-%d %H:%M')}"
            )
            alerts.append(alert_msg)

        return Response({'alerts': alerts}, status=status.HTTP_200_OK)

    except Exception as e:
        return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def car_payments_list(request):
    from_date = request.query_params.get('from')
    to_date = request.query_params.get('to')
    status_param = request.query_params.get('status')

    payments = Booking.objects.filter(final_price__isnull=False)

    if from_date:
        payments = payments.filter(created_at__gte=from_date)
    if to_date:
        payments = payments.filter(created_at__lte=to_date)
    if status_param:
        payments = payments.filter(status=status_param)

    results = [{
        "id": b.id,
        "payment_code": f"BOOK-{b.id}",
        "user_name": b.user.username,
        "amount": b.final_price,
        "payment_date": b.created_at,
        "status": b.status
    } for b in payments]

    return Response(results)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def car_payments_list(request):
    from_date = request.query_params.get('from')
    to_date = request.query_params.get('to')
    status_param = request.query_params.get('status')

    payments = Booking.objects.filter(final_price__isnull=False)

    if from_date:
        payments = payments.filter(created_at__gte=from_date)
    if to_date:
        payments = payments.filter(created_at__lte=to_date)
    if status_param:
        payments = payments.filter(status=status_param)

    
    def random_code():
        return ''.join(random.choices(string.ascii_uppercase + string.digits, k=8))

    results = [{
        "id": b.id,
        "payment_code": random_code(),  
        "user_name": b.user.username if b.user else None,
        "amount": b.final_price,
        "payment_date": b.created_at,
        "status": b.status
    } for b in payments]

    return Response(results)


class LocationListAPI(generics.ListAPIView):
    serializer_class = LocationSerializer
    permission_classes = []  

    def get_queryset(self):
        query = self.request.query_params.get('search', '').strip()
        if query:
            return Location.objects.filter(name__icontains=query)
        return Location.objects.all()




class TripTypeListAPI(generics.ListAPIView):
    queryset = TripType.objects.all()
    serializer_class = TripTypeSerializer
    permission_classes = [IsAuthenticated]

class CarGroupListAPI(generics.ListAPIView):
    queryset = CarGroup.objects.all()
    serializer_class = CarGroupSerializer
    permission_classes = [IsAuthenticated]

class CarVariantListAPI(generics.ListAPIView):
    queryset = CarVariant.objects.all()
    serializer_class = CarVariantSerializer
    permission_classes = [IsAuthenticated]

class CarColorListAPI(generics.ListAPIView):
    queryset = CarColor.objects.all()
    serializer_class = CarColorSerializer
    permission_classes = [IsAuthenticated]

class CarTransmissionListAPI(generics.ListAPIView):
    queryset = CarTransmission.objects.all()
    serializer_class = CarTransmissionSerializer
    permission_classes = [IsAuthenticated]

class CarFeatureListAPI(generics.ListAPIView):
    queryset = CarFeature.objects.all()
    serializer_class = CarFeatureSerializer
    permission_classes = [IsAuthenticated]