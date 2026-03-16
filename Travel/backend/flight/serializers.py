from rest_framework import serializers
from flight.models import Flight, FareType, Airport, Offer, Booking, Passenger, Ticket , Payment,Seat


class FareTypeSerializer(serializers.ModelSerializer):
    class Meta:
        model = FareType
        fields = ['id', 'name', 'description']


class AirportSerializer(serializers.ModelSerializer):
    class Meta:
        model = Airport
        fields = ['id', 'code', 'name', 'city']


class PassengerSerializer(serializers.ModelSerializer):
    class Meta:
        model = Passenger
        fields = ['first_name', 'last_name', 'gender', 'email', 'mobile', 'seat_number']


class TicketSerializer(serializers.ModelSerializer):
    class Meta:
        model = Ticket
        fields = ['ticket_id']


class FlightSerializer(serializers.ModelSerializer):
    departure_airport = AirportSerializer(read_only=True)
    arrival_airport = AirportSerializer(read_only=True)
    fare_type = FareTypeSerializer(read_only=True)
    airlinelogo = serializers.SerializerMethodField()

    class Meta:
        model = Flight
        fields = [
            'id',
            'airline',
            'airlinelogo',
            'flight_number',
            'flight_date',
            'departure_time',
            'departure_airport',
            'departure_terminal',
            'departure_gate',
            'arrival_time',
            'arrival_airport',
            'arrival_terminal',
            'arrival_gate',
            'duration',
            'stops',
            'stops_locations',
            'refundable',
            'fare_type',
            'base_fare',
            'taxes',
            'convenience_fee',
            'total_fare',
            'cancellation_policy',
            'baggage_allowance',
            'luggage_fee',
            'carbon_emission_fee',
            'seat_selection',
            'real_time_seats_left',
            'saved',
            'carbon_emission',
            'flight_tracker_link',
            'seats_available_economy',
            'seats_available_premium_economy',
            'seats_available_business',
            'seats_available_first',
            'fare_economy',
            'fare_premium_economy',
            'fare_business',
            'fare_first',
        ]

    def get_airlinelogo(self, obj):
        request = self.context.get('request')
        if obj.airlinelogo and hasattr(obj.airlinelogo, 'url'):
            if request:
                return request.build_absolute_uri(obj.airlinelogo.url)
            return obj.airlinelogo.url
        return None


class OfferSerializer(serializers.ModelSerializer):
    class Meta:
        model = Offer
        fields = [
            'id',
            'title',
            'description',
            'img_url',
            'cta_text',
            'discount_percent',
            'airline',
            'start_date',
            'end_date',
            'active',
        ]


class BookingSerializer(serializers.ModelSerializer):
    flight_number = serializers.CharField(source='flight.flight_number', read_only=True)
    airline = serializers.CharField(source='flight.airline', read_only=True)
    
    flight = serializers.PrimaryKeyRelatedField(queryset=Flight.objects.all())
    flight_detail = FlightSerializer(source='flight', read_only=True)
    passengers = PassengerSerializer(many=True)
    selected_seats = serializers.ListField(child=serializers.CharField(), required=False)
    total_price = serializers.DecimalField(max_digits=10, decimal_places=2)
    special_requests = serializers.CharField(allow_blank=True, required=False)
    ticket = TicketSerializer(read_only=True)

    class Meta:
        model = Booking
        fields = [
            'id',
            'flight',
            'flight_detail',
            'passengers',
            'selected_seats',
            'total_price',
            'special_requests',
            'booking_id',
            'flight_number',
            'airline',
            'booking_date',
            'passenger_name',
            'passenger_email',
            'passenger_phone',
            'seat_number',
            'confirmed',
            'ticket',
        ]
        read_only_fields = [
            'booking_id', 'booking_date', 'flight', 'passengers', 'passenger_name', 'passenger_email',
            'passenger_phone', 'seat_number', 'confirmed', 'ticket'
        ]
        
    def validate_flight(self, value):
        if not value:
            raise serializers.ValidationError("Flight must be specified.")
        return value

    def create(self, validated_data):
        request = self.context.get('request')
        user = request.user if request else None
        passengers_data = validated_data.pop('passengers')
        selected_seats = validated_data.pop('selected_seats')
        total_price = validated_data.pop('total_price')
        special_requests = validated_data.pop('special_requests', '')

        flight = validated_data.pop('flight')

        booking = Booking.objects.create(
            flight=flight,
            user=user,
            passenger_name=', '.join([p['first_name'] for p in passengers_data]),
            passenger_email=passengers_data[0]['email'] if passengers_data else '',
            passenger_phone=passengers_data[0]['mobile'] if passengers_data else '',
            seat_number=', '.join(selected_seats),
            confirmed=False,
            selected_seats=selected_seats,
            total_price=total_price,
            special_requests=special_requests
        )

        for idx, passenger_data in enumerate(passengers_data):
            passenger_data['seat_number'] = selected_seats[idx] if idx < len(selected_seats) else ''
            Passenger.objects.create(booking=booking, **passenger_data)

        import random
        ticket_id = 'TKT' + ''.join(random.choices('0123456789', k=6))
        Ticket.objects.create(booking=booking, ticket_id=ticket_id)

        return booking

class FlightPaymentSerializer(serializers.ModelSerializer):
    passenger_name = serializers.CharField(source='booking.passenger_name', read_only=True)

    class Meta:
        model = Payment
        fields = ['id', 'payment_code', 'passenger_name', 'amount', 'payment_date', 'status']
class SeatSerializer(serializers.ModelSerializer):
    class Meta:
        model = Seat
        fields = [
            'id',
            'flight',
            'row',
            'label',
            'position',
            'status',
            'seat_class',
            'fare_modifier',
            'booked',
        ]
