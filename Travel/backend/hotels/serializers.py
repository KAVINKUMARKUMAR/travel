from rest_framework import serializers
from django.db.models import Avg
from django.contrib.auth import get_user_model
from .models import (
    Payment, Facility, Amenity, HotelPhoto, Review, Booking, RoomCategory,
    HotelRule, Badge, Room, Hotel, State,
)
from back_end.serializers import PlaceSerializer, StateSerializer

from back_end.models import Place, State as BackEndState


User = get_user_model()

class FacilitySerializer(serializers.ModelSerializer):
    class Meta:
        model = Facility
        fields = ['id', 'name']

class HotelRuleSerializer(serializers.ModelSerializer):
    class Meta:
        model = HotelRule
        fields = ['check_in_time', 'check_out_time', 'cancelation_period', 'pets_allowed']

class BadgeSerializer(serializers.ModelSerializer):
    class Meta:
        model = Badge
        fields = ['id', 'label', 'icon']

class AmenitySerializer(serializers.ModelSerializer):
    class Meta:
        model = Amenity
        fields = ['id', 'name', 'icon']

from rest_framework import serializers
from .models import Review

class ReviewSerializer(serializers.ModelSerializer):
    user = serializers.SerializerMethodField()

    class Meta:
        model = Review
        fields = ['id', 'hotel', 'user', 'rating', 'comment', 'created_at']
        read_only_fields = ['id', 'user', 'created_at', 'hotel']

    def get_user(self, obj):
        return obj.user.username if obj.user else 'Anonymous'

    def create(self, validated_data):
        user = self.context['request'].user
        validated_data.pop('user', None)  # Remove user if present in validated_data
        return Review.objects.create(user=user, **validated_data)



class RoomSerializer(serializers.ModelSerializer):
    badges = BadgeSerializer(many=True, read_only=True)
    amenities = AmenitySerializer(many=True, read_only=True)
    main_image_url = serializers.SerializerMethodField()

    class Meta:
        model = Room
        fields = [
            'id', 'name', 'description', 'price_per_night',
            'capacity', 'main_image', 'main_image_url', 'amenities', 'badges'
        ]

    def get_main_image_url(self, obj):
        request = self.context.get('request')
        if obj.main_image and hasattr(obj.main_image, 'url'):
            url = obj.main_image.url
            if request:
                return request.build_absolute_uri(url)
            return url
        return None


class HotelPhotoSerializer(serializers.ModelSerializer):
    class Meta:
        model = HotelPhoto
        fields = ['id', 'image', 'alt_text']


from rest_framework import serializers
from django.db.models import Avg
from .models import Hotel, Amenity, Facility, State, Place, HotelPhoto, Room, Review
from .serializers_related import AmenitySerializer, FacilitySerializer, PlaceSerializer, HotelPhotoSerializer, RoomSerializer, ReviewSerializer

class HotelSerializer(serializers.ModelSerializer):
    amenities = serializers.PrimaryKeyRelatedField(queryset=Amenity.objects.all(), many=True, write_only=True)
    facilities = serializers.PrimaryKeyRelatedField(queryset=Facility.objects.all(), many=True, write_only=True)
    review_count = serializers.SerializerMethodField()
    state = serializers.PrimaryKeyRelatedField(queryset=State.objects.all())
    place = serializers.PrimaryKeyRelatedField(queryset=Place.objects.all(), required=False, allow_null=True)
    badges = BadgeSerializer(many=True, read_only=True, source='your_badges_relation_or_method')
    amenities_detail = AmenitySerializer(many=True, read_only=True, source='amenities')
    facilities_detail = FacilitySerializer(many=True, read_only=True, source='facilities')
    state_detail = StateSerializer(read_only=True, source='state')
    place_detail = PlaceSerializer(read_only=True, source='place')
    hotelphotos = HotelPhotoSerializer(many=True, read_only=True)
    rooms = RoomSerializer(many=True, read_only=True)
    reviews = ReviewSerializer(many=True, read_only=True)
    average_rating = serializers.SerializerMethodField()
    thumbnail_url = serializers.SerializerMethodField()

    class Meta:
        model = Hotel
        fields = [
            'id', 'name', 'description', 'state', 'place', 'address', 'star_rating',
            'amenities', 'amenities_detail', 'facilities', 'facilities_detail',
            'contact_number', 'email', 'map_url', 'thumbnail', 'thumbnail_url',
            'hotelphotos', 'rooms', 'badges', 'reviews', 'average_rating', 'review_count',
            'status',
            'state_detail', 'place_detail',
        ]
        read_only_fields = [
            'thumbnail_url', 'hotelphotos', 'rooms', 'badges', 'reviews',
            'average_rating', 'review_count', 'state_detail', 'place_detail'
        ]

    def create(self, validated_data):
        amenities = validated_data.pop('amenities', [])
        facilities = validated_data.pop('facilities', [])
        hotel = Hotel.objects.create(**validated_data)
        hotel.amenities.set(amenities)
        hotel.facilities.set(facilities)
        return hotel

    def get_thumbnail_url(self, obj):
        request = self.context.get('request')
        if obj.thumbnail and hasattr(obj.thumbnail, 'url'):
            url = obj.thumbnail.url
            if request:
                return request.build_absolute_uri(url)
            return url
        return None

    def get_average_rating(self, obj):
        avg = obj.reviews.aggregate(avg=Avg('rating'))['avg']
        return round(avg, 2) if avg else 0

    def get_review_count(self, obj):
        return obj.reviews.count()

class PlaceSerializer(serializers.ModelSerializer):
    state = serializers.PrimaryKeyRelatedField(
        queryset=BackEndState.objects.all(),
        required=False,
        allow_null=True
    )

    class Meta:
        model = Place
        fields = ['id', 'name', 'description', 'pictures', 'state']






class StateSerializer(serializers.ModelSerializer):
    class Meta:
        model = State
        fields = ['id', 'name']

class BookingSerializer(serializers.ModelSerializer):
    hotel_id = serializers.PrimaryKeyRelatedField(
        queryset=Hotel.objects.all(),
        source='hotel',
        write_only=True
    )
    room_id = serializers.PrimaryKeyRelatedField(
        queryset=Room.objects.all(),
        source='room',
        write_only=True
    )
    hotel = HotelSerializer(read_only=True)
    room = RoomSerializer(read_only=True)

    class Meta:
        model = Booking
        fields = [
            'id',
            'hotel_id',
            'room_id',
            'hotel',
            'room',
            'check_in',
            'check_out',
            'adults',
            'children',
            'first_name',
            'last_name',
            'email',
            'phone',
            'aadhar',
            'pan',
            'total_price',
            'payment_status',
            'payment_id',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['payment_status', 'payment_id', 'created_at', 'updated_at']

    def validate(self, attrs):
        attrs = super().validate(attrs)
        hotel = attrs.get('hotel')
        room = attrs.get('room')
        check_in = attrs.get('check_in')
        check_out = attrs.get('check_out')
        adults = attrs.get('adults')

        if room and hotel and room.hotel != hotel:
            raise serializers.ValidationError("The specified room does not belong to the selected hotel.")

        if check_in and check_out and check_in >= check_out:
            raise serializers.ValidationError("Check-out date must be after check-in date.")

        if adults is not None and adults <= 0:
            raise serializers.ValidationError("At least one adult is required.")

        overlapping_bookings = Booking.objects.filter(
            room=room,
            check_in__lt=check_out,
            check_out__gt=check_in,
        ).exists()
        if overlapping_bookings:
            raise serializers.ValidationError("The selected room is already booked for the given dates.")

        return attrs

    def create(self, validated_data):
        return Booking.objects.create(**validated_data)

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'first_name', 'last_name']

class PaymentSerializer(serializers.ModelSerializer):
    user_name = serializers.SerializerMethodField()

    class Meta:
        model = Payment
        fields = ['payment_code', 'user_name', 'amount', 'payment_date', 'status']

    def get_user_name(self, obj):
        return f"{obj.booking.first_name} {obj.booking.last_name}".strip()


class RoomCategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = RoomCategory
        fields = ['id', 'name']
