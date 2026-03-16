from rest_framework import serializers
from .models import Amenity, Facility, State, Place, HotelPhoto, Room, Review
from back_end.models import Place, State as BackEndState
from .serializers import BadgeSerializer
class AmenitySerializer(serializers.ModelSerializer):
    class Meta:
        model = Amenity
        fields = ['id', 'name']

class FacilitySerializer(serializers.ModelSerializer):
    class Meta:
        model = Facility
        fields = ['id', 'name']

class StateSerializer(serializers.ModelSerializer):
    class Meta:
        model = State
        fields = ['id', 'name']

class PlaceSerializer(serializers.ModelSerializer):
    state = serializers.PrimaryKeyRelatedField(
        queryset=BackEndState.objects.all(),
        required=False,
        allow_null=True
    )

    class Meta:
        model = Place
        fields = ['id', 'name', 'description', 'pictures', 'state']

class HotelPhotoSerializer(serializers.ModelSerializer):
    class Meta:
        model = HotelPhoto
        fields = ['id', 'image', 'alt_text']

class RoomSerializer(serializers.ModelSerializer):
    main_image_url = serializers.SerializerMethodField()
    badges = BadgeSerializer(many=True, read_only=True)
    amenities = AmenitySerializer(many=True, read_only=True)

    class Meta:
        model = Room
        fields = [
            'id', 'name', 'description', 'price_per_night',
            'capacity', 'main_image', 'main_image_url',
            'amenities', 'badges'
        ]

    def get_main_image_url(self, obj):
        request = self.context.get('request')
        if obj.main_image and hasattr(obj.main_image, 'url'):
            url = obj.main_image.url
            return request.build_absolute_uri(url) if request else url
        return None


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


