from django.db import models
from django.contrib.auth import get_user_model
from django.utils.timezone import now
from datetime import date
from rest_framework import serializers
from django.contrib.postgres.fields import JSONField
import uuid
import random
import string

User = get_user_model()


class FareType(models.Model):
    name = models.CharField(max_length=50, unique=True)
    description = models.TextField(blank=True, null=True)

    def __str__(self):
        return self.name


class Airport(models.Model):
    code = models.CharField(max_length=3, unique=True) 
    name = models.CharField(max_length=100)
    city = models.CharField(max_length=100)
    state = models.CharField(max_length=100, blank=True, null=True)
    country = models.CharField(max_length=100)
    latitude = models.DecimalField(max_digits=8, decimal_places=5, blank=True, null=True)
    longitude = models.DecimalField(max_digits=8, decimal_places=5, blank=True, null=True)

    def __str__(self):
        return f"{self.name} ({self.code})"


class Flight(models.Model):
    airline = models.CharField(max_length=100, default='Unknown Airline')
    airlinelogo = models.ImageField(upload_to='airlinelogo/', height_field=None, width_field=None, max_length=None)
    flight_number = models.CharField(max_length=20, blank=True, default='Unknown Flight')

    flight_date = models.DateField(default=date.today)
    seat_layout = models.JSONField(blank=True, null=True, default=dict)
    departure_time = models.TimeField(default="00:00:00")
    departure_airport = models.ForeignKey(
        'Airport',
        on_delete=models.PROTECT,
        related_name='departing_flights',
        null=True,
        blank=True,
    )

    arrival_time = models.TimeField(default="00:00:00")
    arrival_airport = models.ForeignKey(
        'Airport',
        on_delete=models.PROTECT,
        related_name='arriving_flights',
        null=True,
        blank=True,
    )

    duration = models.CharField(max_length=20, default='0h 0m', blank=True)
    stops = models.PositiveIntegerField(default=0)
    stops_locations = models.JSONField(blank=True, null=True, default=list)

    refundable = models.BooleanField(default=False)
    fare_type = models.ForeignKey(
        'FareType',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='flights',
    )

    base_fare = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    taxes = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    convenience_fee = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    total_fare = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)

    cancellation_policy = models.TextField(blank=True, null=True, default='')
    baggage_allowance = models.CharField(max_length=50, blank=True, null=True, default='0kg')
    luggage_fee = models.DecimalField(max_digits=10, decimal_places=2, default=0.00, help_text="Extra luggage fee")
    carbon_emission_fee = models.DecimalField(max_digits=10, decimal_places=2, default=0.00, help_text="Carbon emission offset fee")

    seat_selection = models.BooleanField(default=False)
    real_time_seats_left = models.PositiveIntegerField(default=0)
    saved = models.BooleanField(default=False)

    carbon_emission = models.CharField(max_length=50, blank=True, null=True, default='0 kg CO₂')
    flight_tracker_link = models.URLField(blank=True, null=True, default='')

    seats_available_economy = models.PositiveIntegerField(default=0)
    seats_available_premium_economy = models.PositiveIntegerField(default=0)
    seats_available_business = models.PositiveIntegerField(default=0)
    seats_available_first = models.PositiveIntegerField(default=0)

    fare_economy = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    fare_premium_economy = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    fare_business = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    fare_first = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    departure_terminal = models.CharField(max_length=10, blank=True, null=True)
    departure_gate = models.CharField(max_length=10, blank=True, null=True)
    arrival_terminal = models.CharField(max_length=10, blank=True, null=True)
    arrival_gate = models.CharField(max_length=10, blank=True, null=True)

    class Meta:
        verbose_name = "Flight"
        verbose_name_plural = "Flights"
        ordering = ['flight_date', 'departure_time', 'airline', 'flight_number']

    def __str__(self):
        dep_code = self.departure_airport.code if self.departure_airport else "UNKNOWN"
        arr_code = self.arrival_airport.code if self.arrival_airport else "UNKNOWN"
        date_str = self.flight_date.strftime("%Y-%m-%d") if self.flight_date else "UNKNOWN DATE"
        return f"{self.airline} {self.flight_number} {date_str} ({dep_code} → {arr_code})"

    def save(self, *args, **kwargs):
        calculated_total = (self.base_fare or 0) + (self.taxes or 0) + (self.convenience_fee or 0)
        if self.total_fare != calculated_total:
            self.total_fare = calculated_total
        super().save(*args, **kwargs)


class FlightFilter(models.Model):
    
    user = models.ForeignKey(User, on_delete=models.CASCADE, null=True, blank=True)

    
    airlines = models.JSONField(
        default=list,
        blank=True,
        help_text="List of airline names to filter, empty means no filter"
    )

   
    price_min = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    price_max = models.DecimalField(max_digits=10, decimal_places=2, default=1000000.00)

    
    stops = models.JSONField(
        default=list,
        blank=True,
        help_text="List of allowed stops count (e.g., [0,1])"
    )

    
    departure_min_hour = models.DecimalField(max_digits=4, decimal_places=2, default=0.0)
    departure_max_hour = models.DecimalField(max_digits=4, decimal_places=2, default=24.0)

    
    arrival_min_hour = models.DecimalField(max_digits=4, decimal_places=2, default=0.0)
    arrival_max_hour = models.DecimalField(max_digits=4, decimal_places=2, default=24.0)

    
    refundable_only = models.BooleanField(default=False)

    
    flights = models.ManyToManyField('Flight', blank=True, related_name='filters')

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"FlightFilter(id={self.id}, user={self.user}, airlines={self.airlines}, price_range=({self.price_min}-{self.price_max}))"


class Offer(models.Model):
    title = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    img_url = models.ImageField(upload_to='offers_images/', height_field=None, width_field=None, max_length=None)
    cta_text = models.CharField(max_length=50, default="Book Now")

    discount_percent = models.DecimalField(max_digits=5, decimal_places=2, default=0.0)
    
    
    airline = models.CharField(max_length=100, blank=True, null=True)
    flights = models.ManyToManyField(Flight, blank=True, related_name='offers')

    start_date = models.DateField(null=True, blank=True)
    end_date = models.DateField(null=True, blank=True)
    active = models.BooleanField(default=True)

    def __str__(self):
        return self.title



class AirportSerializer(serializers.ModelSerializer):
    class Meta:
        model = Airport
        fields = ['id', 'code', 'name', 'city', 'state', 'country', 'latitude', 'longitude']
class Booking(models.Model):
    flight = models.ForeignKey('Flight', on_delete=models.CASCADE, related_name='bookings')
    user = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)
    booking_id = models.CharField(max_length=100, unique=True, blank=True, editable=False)
    booking_date = models.DateTimeField(auto_now_add=True)
    
    passenger_name = models.CharField(max_length=255)
    passenger_email = models.EmailField()
    passenger_phone = models.CharField(max_length=20, blank=True, null=True)
    selected_seats = models.JSONField(default=list, blank=True)
    seat_number = models.CharField(max_length=10, blank=True, null=True)
    confirmed = models.BooleanField(default=False)
    total_price = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    special_requests = models.TextField(blank=True, null=True)
 

    def __str__(self):
        return f"Booking {self.booking_id} for {self.passenger_name} on flight {self.flight}"
    
    def save(self, *args, **kwargs):
        if not self.booking_id:
            self.booking_id = str(uuid.uuid4())
        super().save(*args, **kwargs)
        
class Seat(models.Model):
    flight = models.ForeignKey(Flight, on_delete=models.CASCADE, related_name='seats')
    row = models.CharField(max_length=5)
    label = models.CharField(max_length=2)
    position = models.IntegerField(null=True, blank=True)
    STATUS_CHOICES = [
        ('available', 'Available'),
        ('booked', 'Booked'),
        ('reserved', 'Reserved'),
        ('out_of_service', 'Out of Service'),
    ]
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='available')
    seat_class = models.CharField(max_length=20, default='Standard')
    fare_modifier = models.FloatField(default=1.0)
    booked = models.BooleanField(default=False)

    class Meta:
        unique_together = ('flight', 'row', 'label')
        indexes = [
            models.Index(fields=['flight', 'row', 'label']),
        ]

    def __str__(self):
        return f"{self.flight} Seat {self.row}{self.label} ({self.status})"

class Passenger(models.Model):
    booking = models.ForeignKey('Booking', on_delete=models.CASCADE, related_name='passengers')
    first_name = models.CharField(max_length=100)
    last_name = models.CharField(max_length=100)
    gender = models.CharField(max_length=10)
    email = models.EmailField()
    mobile = models.CharField(max_length=20)
    seat_number = models.CharField(max_length=10)

    def __str__(self):
        return f"{self.first_name} {self.last_name} ({self.seat_number})"


class Ticket(models.Model):
    booking = models.OneToOneField('Booking', on_delete=models.CASCADE, related_name='ticket')
    ticket_id = models.CharField(max_length=100, unique=True)
    issued_date = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Ticket {self.ticket_id} for Booking {self.booking.booking_id}"


class Payment(models.Model):
    booking = models.ForeignKey('Booking', on_delete=models.CASCADE)
    payment_code = models.CharField(max_length=100, unique=True, editable=False)
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    payment_date = models.DateTimeField(auto_now_add=True)
    status = models.CharField(max_length=20)

    def _generate_unique_payment_code(self):
        while True:
            random_part = ''.join(random.choices(string.ascii_uppercase + string.digits, k=6))
            code = f"PAY-{random_part}"
            if not Payment.objects.filter(payment_code=code).exists():
                return code

    def save(self, *args, **kwargs):
        if not self.payment_code:
            self.payment_code = self._generate_unique_payment_code()
        super().save(*args, **kwargs)

    def __str__(self):
        return f"Payment {self.payment_code} ({self.amount})"
