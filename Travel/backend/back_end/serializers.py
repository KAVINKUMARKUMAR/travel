from rest_framework import serializers
from .models import Slide, Category, State, Place, UserProfile
from rest_framework.permissions import AllowAny
from django.contrib.auth.models import User
from django.contrib.auth import get_user_model
from rest_framework.serializers import ModelSerializer, CharField
from rest_framework.generics import ListCreateAPIView
from rest_framework.permissions import IsAdminUser

User = get_user_model()

class SlideSerializer(serializers.ModelSerializer):
    class Meta:
        model = Slide
        fields = ['title', 'description', 'image']

class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ['id', 'name']

class StateSerializer(serializers.ModelSerializer):
    categories = CategorySerializer(many=True, read_only=True)

    class Meta:
        model = State
        fields = [
            'id', 'name', 'description', 'image', 'banner_line',
            'hotel_booking_url', 'car_booking_url', 'flight_booking_url',
            'categories',
        ]
        
class PlaceSerializer(serializers.ModelSerializer):
    state = serializers.StringRelatedField()

    class Meta:
        model = Place
        fields = ['id', 'name', 'description', 'pictures', 'state']

class UserProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = UserProfile
        fields = '__all__'

class UserSerializer(serializers.ModelSerializer):
    profile = UserProfileSerializer(source='userprofile', required=False)

    class Meta:
        model = User
        fields ='__all__'

    def update(self, instance, validated_data):
       
        profile_data = validated_data.pop('userprofile', None) or validated_data.pop('profile', None)

      
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()

       
        if profile_data:
            profile = getattr(instance, 'userprofile', None)
            if profile:
                for attr, value in profile_data.items():
                    setattr(profile, attr, value)
                profile.save()

        return instance

