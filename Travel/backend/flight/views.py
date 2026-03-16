from rest_framework.views import APIView
from rest_framework.response import Response
from django.db import models
from rest_framework import status, generics, permissions, filters
from rest_framework.permissions import AllowAny,IsAuthenticated,IsAdminUser
from collections import defaultdict
from flight.models import Flight, FareType, Airport, Offer,Seat
from .serializers import (
    FlightSerializer,
    FareTypeSerializer,
    AirportSerializer,
    OfferSerializer,
    BookingSerializer,
    FlightPaymentSerializer,
    SeatSerializer
)

from rest_framework import viewsets
from django.contrib.auth import get_user_model
from django.db.models import Sum
from django.db.models.functions import ExtractMonth
from rest_framework.permissions import IsAdminUser
from django.utils import timezone
from django.utils.dateparse import parse_date
import logging
from .models import Booking,Flight,Payment
from rest_framework.exceptions import NotFound
from django.shortcuts import get_object_or_404

User = get_user_model()

logger = logging.getLogger(__name__)




class FlightListCreateAPIView(generics.ListCreateAPIView):

    queryset = Flight.objects.all()
    serializer_class = FlightSerializer
    permission_classes = [AllowAny] 


class FlightRetrieveUpdateDestroyAPIView(generics.RetrieveUpdateDestroyAPIView):
 
    queryset = Flight.objects.all()
    serializer_class = FlightSerializer
    permission_classes = [AllowAny] 



class FareTypeListCreateAPIView(generics.ListCreateAPIView):

    queryset = FareType.objects.all()
    serializer_class = FareTypeSerializer
    permission_classes = [AllowAny] 


class FareTypeRetrieveUpdateDestroyAPIView(generics.RetrieveUpdateDestroyAPIView):

    queryset = FareType.objects.all()
    serializer_class = FareTypeSerializer
    permission_classes = [AllowAny] 



class FlightSearchAPIView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        try:
            from_code = request.query_params.get('from') or request.query_params.get('origin')
            to_code = request.query_params.get('to') or request.query_params.get('destination')

            from_date_str = request.query_params.get('from_date')
            to_date_str = request.query_params.get('to_date')
            fare_type_name = request.query_params.get('class', 'Standard')
            passengers_str = request.query_params.get('passengers', '1')
            refundable_only_str = request.query_params.get('refundable_only')
            min_price_str = request.query_params.get('min_price')
            max_price_str = request.query_params.get('max_price')

            if not all([from_code, to_code, from_date_str, to_date_str]):
                return Response(
                    {"error": "Parameters 'from' (or 'origin'), 'to' (or 'destination'), 'from_date', and 'to_date' are required."},
                    status=status.HTTP_400_BAD_REQUEST,
                )


            try:
                passengers = int(passengers_str)
                if passengers < 1:
                    raise ValueError("Passengers must be a positive integer.")
            except (ValueError, TypeError):
                return Response(
                    {"error": "Invalid 'passengers' parameter, must be a positive integer."},
                    status=status.HTTP_400_BAD_REQUEST,
                )


            from_date = parse_date(from_date_str)
            to_date = parse_date(to_date_str)
            if not from_date or not to_date:
                return Response(
                    {"error": "Invalid 'from_date' or 'to_date' format. Expected 'YYYY-MM-DD'."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            if from_date > to_date:
                return Response(
                    {"error": "'from_date' cannot be after 'to_date'."},
                    status=status.HTTP_400_BAD_REQUEST,
                )


            try:
                fare_type = FareType.objects.get(name__iexact=fare_type_name)
            except FareType.DoesNotExist:
                return Response(
                    {"error": f"FareType '{fare_type_name}' not found."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

 
            try:
                departure_airport = Airport.objects.get(code__iexact=from_code)
            except Airport.DoesNotExist:
                return Response(
                    {"error": f"Departure airport code '{from_code}' not found."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            try:
                arrival_airport = Airport.objects.get(code__iexact=to_code)
            except Airport.DoesNotExist:
                return Response(
                    {"error": f"Arrival airport code '{to_code}' not found."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            queryset = Flight.objects.filter(
                departure_airport=departure_airport,
                arrival_airport=arrival_airport,
                fare_type=fare_type,
                real_time_seats_left__gte=passengers,
                flight_date__range=[from_date, to_date],
            )


            if refundable_only_str and refundable_only_str.lower() == 'true':
                queryset = queryset.filter(refundable=True)

            if min_price_str:
                try:
                    min_price = float(min_price_str)
                    queryset = queryset.filter(total_fare__gte=min_price)
                except ValueError:

                    logger.warning(f"Invalid min_price filter: {min_price_str}")

            if max_price_str:
                try:
                    max_price = float(max_price_str)
                    queryset = queryset.filter(total_fare__lte=max_price)
                except ValueError:

                    logger.warning(f"Invalid max_price filter: {max_price_str}")

   
            queryset = queryset.order_by('flight_date', 'departure_time', 'flight_number')


            serializer = FlightSerializer(queryset, many=True, context={'request': request})
            return Response(serializer.data, status=status.HTTP_200_OK)

        except Exception as e:
            logger.exception("Error occurred in FlightSearchAPIView")
            return Response(
                {"error": f"An unexpected error occurred: {str(e)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )




class FareTypeListAPIView(generics.ListAPIView):
    queryset = FareType.objects.all()
    serializer_class = FareTypeSerializer
    permission_classes = [AllowAny]


class FareTypeDetailAPIView(generics.RetrieveUpdateDestroyAPIView):
    queryset = FareType.objects.all()
    serializer_class = FareTypeSerializer
    permission_classes = [AllowAny]




class AirportListAPIView(generics.ListAPIView):
    queryset = Airport.objects.all()
    serializer_class = AirportSerializer
    permission_classes = [AllowAny]
    filter_backends = [filters.SearchFilter]
    search_fields = ['code', 'name', 'city']




class ActiveOfferListAPIView(generics.ListAPIView):
    serializer_class = OfferSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        today = timezone.now().date()
        return Offer.objects.filter(
            active=True
        ).filter(
            models.Q(start_date__lte=today) | models.Q(start_date__isnull=True),
            models.Q(end_date__gte=today) | models.Q(end_date__isnull=True),
        )
class BookingDetailView(APIView):
    def get(self, request, *args, **kwargs):
        booking_id = kwargs.get('booking_id') 
        booking = get_object_or_404(Booking, booking_id=booking_id)
        serializer = BookingSerializer(booking)
        return Response(serializer.data)
    
class FlightSeatsAPIView(APIView):
    permission_classes = [AllowAny]
    
    def get(self, request, flight_id):
        flight = get_object_or_404(Flight, pk=flight_id)
        

        seats_qs = Seat.objects.filter(flight=flight).order_by('row', 'label')

        seat_layout_dict = defaultdict(list)
        for seat in seats_qs:
            seat_layout_dict[seat.row].append({
                'label': seat.label,
                'booked': seat.booked,
            })

        seat_layout = []
        for row in sorted(seat_layout_dict.keys(), key=lambda x: int(x) if x.isdigit() else x):
            seat_layout.append({
                'row': row,
                'seats': seat_layout_dict[row],
            })
        
        return Response(seat_layout)

class FlightFareAPIView(APIView):
    permission_classes = [AllowAny]
    def get(self, request, flight_id):
        flight = get_object_or_404(Flight, pk=flight_id)
        data = {
            "baseFare": float(flight.base_fare),
            "convenienceFee": float(flight.convenience_fee),
            "taxes": float(flight.taxes),
            "discounts": 0,
        }
        return Response(data)
    
class OfferListAPIView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        today = now().date()
        offers = Offer.objects.filter(active=True).filter(
            start_date__lte=today, end_date__gte=today
        ).order_by('start_date')
        serializer = OfferSerializer(offers, many=True)
        return Response(serializer.data)
    
    
class BookFlightAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        print("Raw request.data:", request.data)  
        serializer = BookingSerializer(data=request.data, context={'request': request})
        if serializer.is_valid():
            booking = serializer.save()
            data = {
                'bookingId': booking.booking_id,
                'ticketId': booking.ticket.ticket_id,
            }
            return Response(data, status=status.HTTP_201_CREATED)
        else:
            print("Validation errors:", serializer.errors) 
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class BookingDetailAPIView(APIView):
    permission_classes = [IsAuthenticated] 

    def get(self, request, booking_id):

        booking = get_object_or_404(Booking, booking_id=booking_id)


        serializer = BookingSerializer(booking)
        return Response(serializer.data)
    
class FlightAdminStatsAPIView(APIView):
    permission_classes = [IsAdminUser]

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
    
class FlightAdminMonthlyRevenueAPIView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        current_year = timezone.now().year
        monthly_data = (
            Booking.objects.filter(booking_date__year=current_year) 
            .annotate(month=ExtractMonth('booking_date'))
            .values('month')
            .annotate(total_revenue=Sum('total_price'))
            .order_by('month')
        )

        monthly_labels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
                          'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
        monthly_revenue = [0] * 12

        for entry in monthly_data:
            month_index = entry['month'] - 1
            monthly_revenue[month_index] = float(entry['total_revenue'] or 0)

        total_revenue = sum(monthly_revenue)
        total_bookings = Booking.objects.filter(booking_date__year=current_year).count()

        return Response({
            "monthlyLabels": monthly_labels,
            "monthlyRevenue": monthly_revenue,
            "totalRevenue": total_revenue,
            "totalBookings": total_bookings,
        })
        
class FlightAdminAlertsAPIView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):

        recent_bookings = Booking.objects.order_by('-booking_date')[:5]
        alerts = []

        for booking in recent_bookings:
            flight_info = f"{booking.flight.airline} {booking.flight.flight_number}" if booking.flight else "Unknown Flight"
            passenger_name = booking.passenger_name or "Unknown Passenger"
            alert_text = f"Flight booked by {passenger_name} on {flight_info}"
            alerts.append(alert_text)

        return Response({"alerts": alerts})
    
class FlightBookingViewSet(viewsets.ModelViewSet):
    queryset = Booking.objects.all()
    serializer_class = BookingSerializer
    permission_classes = [permissions.IsAuthenticated]
    
class FlightPaymentsAPIView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        queryset = Payment.objects.select_related('booking').all().order_by('-payment_date')

        from_date = request.query_params.get('from')
        to_date = request.query_params.get('to')
        status = request.query_params.get('status')

        if from_date:
            queryset = queryset.filter(payment_date__date__gte=from_date)
        if to_date:
            queryset = queryset.filter(payment_date__date__lte=to_date)
        if status:
            queryset = queryset.filter(status=status)

        serializer = FlightPaymentSerializer(queryset, many=True)
        return Response(serializer.data)
    
class SeatViewSet(viewsets.ModelViewSet):
    queryset = Seat.objects.all()
    serializer_class = SeatSerializer