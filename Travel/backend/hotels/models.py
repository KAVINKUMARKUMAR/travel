from django.db import models
from back_end.models import State, Place
from django.contrib.auth import get_user_model
from datetime import timedelta
from django.core.validators import RegexValidator
from django.utils.translation import gettext_lazy as _
from django.conf import settings
from django.db.models.functions import Coalesce
from datetime import datetime
import uuid
import random
import string
User = get_user_model()


class Badge(models.Model):
    label = models.CharField(max_length=100)
    icon = models.CharField(max_length=255)

    def __str__(self):
        return self.label


class Facility(models.Model):
    name = models.CharField(max_length=50, unique=True)

    def __str__(self):
        return self.name


class HotelRule(models.Model):
    check_in_time = models.TimeField()
    check_out_time = models.TimeField()
    cancelation_period = models.DurationField(default=timedelta(days=1))
    pets_allowed = models.BooleanField(default=False)

    def __str__(self):
        pets = "Allowed" if self.pets_allowed else "Not Allowed"
        return f"Check-in: {self.check_in_time}, Check-out: {self.check_out_time}, Cancellation: {self.cancelation_period}, Pets: {pets}"


class Amenity(models.Model):
    name = models.CharField(max_length=100, unique=True)
    icon = models.ImageField(upload_to='amenity_icons/', blank=True, null=True)

    def __str__(self):
        return self.name


class Hotel(models.Model):
    name = models.CharField(max_length=150)
    description = models.TextField(default='No description')
    state = models.ForeignKey(State, related_name='hotels', on_delete=models.CASCADE)
    place = models.ForeignKey(Place, on_delete=models.CASCADE, related_name='hotels', null=True, blank=True)
    address = models.TextField()
    star_rating = models.PositiveSmallIntegerField(default=1)
    amenities = models.ManyToManyField(Amenity, blank=True, related_name='hotels')
    contact_number = models.CharField(max_length=20, blank=True)
    email = models.EmailField(blank=True)
    map_url = models.URLField(blank=True)
    thumbnail = models.ImageField(upload_to='hotel_photos/', default='hotel_photos/default-thumbnail.jpg')
    facilities = models.ManyToManyField(Facility, blank=True, related_name='hotels')
    status = models.CharField(max_length=20, choices=(("Active", "Active"), ("Inactive", "Inactive")))

    def __str__(self):
        return self.name



class HotelPhoto(models.Model):
    hotel = models.ForeignKey(Hotel, related_name='hotelphotos', on_delete=models.CASCADE)
    image = models.ImageField(upload_to='hotels/', blank=True, null=True)
    alt_text = models.CharField(max_length=255, blank=True)

    def __str__(self):
        return f"Image for {self.hotel.name}"


class RoomRentProgression(models.Model):
    room = models.ForeignKey('Room', related_name='rent_progressions', on_delete=models.CASCADE)
    day_number = models.PositiveIntegerField()
    rent_amount = models.DecimalField(max_digits=10, decimal_places=2)

    class Meta:
        unique_together = ('room', 'day_number')
        ordering = ['day_number']

    def __str__(self):
        return f"Day {self.day_number}: {self.rent_amount} for {self.room}"


class UserFavoriteHotel(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    hotel = models.ForeignKey(Hotel, on_delete=models.CASCADE)
    added_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('user', 'hotel')


class RoomCategory(models.Model):
    name = models.CharField(max_length=100)
    description = models.TextField(default='No description')

    def __str__(self):
        return self.name


class Room(models.Model):
    hotel = models.ForeignKey(Hotel, on_delete=models.CASCADE, related_name='rooms')
    category = models.ForeignKey(RoomCategory, on_delete=models.SET_NULL, null=True, blank=True, related_name='rooms')
    name = models.CharField(max_length=100, blank=True)  # e.g., Deluxe Room, King Suite
    description = models.TextField(default='No description')
    price_per_night = models.DecimalField(max_digits=10, decimal_places=2)
    capacity = models.PositiveIntegerField(default=1)
    is_available = models.BooleanField(default=True)
    amenities = models.ManyToManyField(Amenity, blank=True, related_name='rooms')
    main_image = models.ImageField(upload_to='rooms/', blank=True, null=True)

    def __str__(self):
        return f"{self.name or self.category} at {self.hotel.name}"


class RoomImage(models.Model):
    room = models.ForeignKey(Room, on_delete=models.CASCADE, related_name='images')
    image = models.ImageField(upload_to='rooms/')
    alt_text = models.CharField(max_length=255, blank=True)

    def __str__(self):
        return f"Image for {self.room}"


class Booking(models.Model):
    hotel = models.ForeignKey(Hotel, on_delete=models.CASCADE, related_name='bookings')
    room = models.ForeignKey(Room, on_delete=models.CASCADE, related_name='bookings')
    check_in = models.DateField()
    check_out = models.DateField()
    adults = models.PositiveIntegerField(default=1)
    children = models.PositiveIntegerField(default=0)

    first_name = models.CharField(max_length=255, default='Unknown')
    last_name = models.CharField(max_length=255, default='Unknown')
    email = models.EmailField(default='unknown@example.com')

    phone_regex = RegexValidator(regex=r'^\d{10}$', message="Phone number must be 10 digits.")
    phone = models.CharField(validators=[phone_regex], max_length=10)

    aadhar_regex = RegexValidator(regex=r'^\d{12}$', message="Aadhar number must be exactly 12 digits.")
    aadhar = models.CharField(validators=[aadhar_regex], max_length=12, default='000000000000', help_text="12 digit Aadhar number")

    pan_regex = RegexValidator(regex=r'^[A-Z]{5}[0-9]{4}[A-Z]{1}$', message="PAN must be in format: 5 letters, 4 digits and 1 letter.")
    pan = models.CharField(max_length=10, default='ABCDE1234F', validators=[pan_regex])

    total_price = models.DecimalField(max_digits=10, decimal_places=2)

    PAYMENT_PENDING = 'pending'
    PAYMENT_SUCCESS = 'success'
    PAYMENT_FAILED = 'failed'

    PAYMENT_STATUS_CHOICES = [
        (PAYMENT_PENDING, _('Pending')),
        (PAYMENT_SUCCESS, _('Success')),
        (PAYMENT_FAILED, _('Failed')),
    ]
    payment_status = models.CharField(max_length=10, choices=PAYMENT_STATUS_CHOICES, default=PAYMENT_PENDING)
    payment_id = models.CharField(max_length=255, blank=True, null=True)  # razorpay payment id

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f'Booking {self.id} for {self.hotel.name} Room: {self.room.name} - {self.first_name} {self.last_name}'


class Review(models.Model):
    hotel = models.ForeignKey(Hotel, on_delete=models.CASCADE, related_name='reviews')
    user = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='hotel_reviews'
    )

    rating = models.PositiveSmallIntegerField(default=5)
    comment = models.TextField(default='No comment')
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Review for {self.hotel.name} by {self.user}"


class Policy(models.Model):
    hotel = models.ForeignKey(Hotel, on_delete=models.CASCADE, related_name='policies')
    title = models.CharField(max_length=255)
    description = models.TextField(default='No description')

    def __str__(self):
        return f"{self.title} for {self.hotel.name}"


class Payment(models.Model):
    booking = models.ForeignKey('Booking', on_delete=models.CASCADE)
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    status = models.CharField(max_length=50)
    payment_date = models.DateTimeField(auto_now_add=True)
    payment_code = models.CharField(max_length=20, unique=True, editable=False, null=True, blank=True)

    def save(self, *args, **kwargs):
        if not self.payment_code:
            rand_str = ''.join(random.choices(string.ascii_uppercase + string.digits, k=6))
            dt_part = datetime.now().strftime('%Y%m%d')
            self.payment_code = f"PAY-{dt_part}{rand_str}"
        super().save(*args, **kwargs)

    def __str__(self):
        return f"Payment {self.payment_code or self.id} ({self.amount})"



