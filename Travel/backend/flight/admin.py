from django.contrib import admin
from flight.models import Flight, FareType, Airport, Offer, Seat, Booking ,Payment


@admin.register(Offer)
class OfferAdmin(admin.ModelAdmin):
    list_display = ('title', 'discount_percent', 'airline', 'start_date', 'end_date', 'active')
    list_filter = ('active', 'airline', 'start_date')
    search_fields = ('title', 'description', 'airline')


class SeatInline(admin.TabularInline):
    model = Seat
    extra = 0
    readonly_fields = ('row', 'label', 'seat_class', 'booked')
    can_delete = False
    show_change_link = True


class BookingInline(admin.TabularInline):
    model = Booking
    extra = 0
    readonly_fields = ('booking_id', 'passenger_name', 'passenger_email', 'seat_number', 'confirmed', 'booking_date')
    can_delete = False
    show_change_link = True


@admin.register(Flight)
class FlightAdmin(admin.ModelAdmin):
    list_display = (
        'airline',
        'flight_number',
        'get_departure_airport_code',
        'departure_time',
        'get_arrival_airport_code',
        'arrival_time',
        'fare_type',
        'base_fare',
        'total_fare',
        'real_time_seats_left',
        'refundable',
        'saved',
    )
    list_filter = ('airline', 'fare_type', 'refundable', 'saved')
    search_fields = ('airline', 'flight_number', 'departure_airport__code', 'arrival_airport__code')

    inlines = [SeatInline, BookingInline]

    def get_departure_airport_code(self, obj):
        return obj.departure_airport.code if obj.departure_airport else 'N/A'
    get_departure_airport_code.short_description = 'Departure Airport'
    get_departure_airport_code.admin_order_field = 'departure_airport__code'

    def get_arrival_airport_code(self, obj):
        return obj.arrival_airport.code if obj.arrival_airport else 'N/A'
    get_arrival_airport_code.short_description = 'Arrival Airport'
    get_arrival_airport_code.admin_order_field = 'arrival_airport__code'


@admin.register(FareType)
class FareTypeAdmin(admin.ModelAdmin):
    list_display = ('name', 'description')
    search_fields = ('name',)


@admin.register(Airport)
class AirportAdmin(admin.ModelAdmin):
    list_display = ('code', 'name', 'city', 'state', 'country')
    search_fields = ('code', 'name', 'city', 'country')


@admin.register(Seat)
class SeatAdmin(admin.ModelAdmin):
    list_display = ('flight', 'row', 'label', 'seat_class', 'booked')
    list_filter = ('seat_class', 'booked', 'flight')
    search_fields = ('row', 'label', 'flight__flight_number')


@admin.register(Booking)
class BookingAdmin(admin.ModelAdmin):
    list_display = ('booking_id', 'passenger_name', 'passenger_email', 'flight', 'seat_number', 'confirmed', 'booking_date')
    list_filter = ('confirmed', 'booking_date', 'flight')
    search_fields = ('booking_id', 'passenger_name', 'passenger_email', 'flight__flight_number')

@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = ('payment_code', 'booking', 'amount', 'payment_date', 'status')
    list_filter = ('status', 'payment_date')
    search_fields = ('payment_code', 'booking__booking_id', 'status')