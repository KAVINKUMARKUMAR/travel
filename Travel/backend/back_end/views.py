from django.contrib.auth import authenticate
from rest_framework.permissions import IsAdminUser, AllowAny, IsAuthenticated
from rest_framework.authtoken.models import Token
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework import status
from django.contrib.auth.models import User
from rest_framework.generics import ListAPIView, ListCreateAPIView
from rest_framework.permissions import IsAuthenticated
from rest_framework import viewsets
from django.views.generic import View
from django.http import HttpResponse
import os
from .models import Slide, Category, State, Place
from .serializers import (
    SlideSerializer,
    CategorySerializer,
    StateSerializer,
    PlaceSerializer,
    UserSerializer,
    UserProfileSerializer,
)



class LoginView(APIView):
    permission_classes = [AllowAny]  

    def post(self, request, *args, **kwargs):
        username = request.data.get('username')
        password = request.data.get('password')

        if not username or not password:
            return Response(
                {'detail': 'Please provide username and password.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        user = authenticate(username=username, password=password)

        if user is None:
            return Response(
                {'detail': 'Invalid credentials.'},
                status=status.HTTP_401_UNAUTHORIZED
            )

        token, created = Token.objects.get_or_create(user=user)

        
        return Response({
            'token': token.key,
            'username': user.username,
            'is_staff': user.is_staff,
            'is_superuser': user.is_superuser,
           
        }, status=status.HTTP_200_OK)


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
       
        try:
            request.user.auth_token.delete()
        except AttributeError:
            pass
        return Response({'message': 'Logged out successfully'})



class RegisterView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        username = request.data.get('username')
        password = request.data.get('password')
        confirm_password = request.data.get('confirm_password')
        email = request.data.get('email')

        if not username or not password or not confirm_password or not email:
            return Response({'error': 'All fields are required.'}, status=status.HTTP_400_BAD_REQUEST)

        if password != confirm_password:
            return Response({'error': 'Passwords do not match.'}, status=status.HTTP_400_BAD_REQUEST)

        if User.objects.filter(username=username).exists():
            return Response({'error': 'Username already exists'}, status=status.HTTP_400_BAD_REQUEST)

        user = User.objects.create_user(username=username, password=password, email=email)
        token = Token.objects.create(user=user)

        return Response({'token': token.key, 'message': 'User registered successfully'}, status=status.HTTP_201_CREATED)



class SlideListView(ListAPIView):
    queryset = Slide.objects.all()
    serializer_class = SlideSerializer


class CategoryListAPIView(ListAPIView):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer


class StateListAPIView(ListAPIView):
    permission_classes = [AllowAny]
    queryset = State.objects.all()
    serializer_class = StateSerializer


class PlaceListAPIView(ListAPIView):
    queryset = Place.objects.all()
    serializer_class = PlaceSerializer

from django.contrib.auth import authenticate
from rest_framework.permissions import IsAdminUser, AllowAny, IsAuthenticated
from rest_framework.authtoken.models import Token
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework import status
from django.contrib.auth.models import User
from rest_framework.generics import ListAPIView, ListCreateAPIView

from .models import Slide, Category, State, Place
from .serializers import (
    SlideSerializer,
    CategorySerializer,
    StateSerializer,
    PlaceSerializer,
)




class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        
        try:
            request.user.auth_token.delete()
        except AttributeError:
           
            pass
        return Response({'message': 'Logged out successfully'})


class RegisterView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
       
        username = request.data.get('username')
        password = request.data.get('password')
        confirm_password = request.data.get('confirm_password')
        email = request.data.get('email')

        if not username or not password or not confirm_password or not email:
            return Response(
                {'error': 'All fields are required.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        if password != confirm_password:
            return Response(
                {'error': 'Passwords do not match.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        if User.objects.filter(username=username).exists():
            return Response(
                {'error': 'Username already exists'},
                status=status.HTTP_400_BAD_REQUEST
            )

        user = User.objects.create_user(username=username, password=password, email=email)
        token = Token.objects.create(user=user)

        return Response(
            {'token': token.key, 'message': 'User registered successfully'}, 
            status=status.HTTP_201_CREATED
        )




class SlideListView(ListAPIView):
    queryset = Slide.objects.all()
    serializer_class = SlideSerializer
    permission_classes = [AllowAny]  


class CategoryListAPIView(ListAPIView):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    permission_classes = [AllowAny]  


class StateListAPIView(ListAPIView):
    queryset = State.objects.all()
    serializer_class = StateSerializer
    permission_classes = [AllowAny] 


class PlaceListAPIView(ListAPIView):
    queryset = Place.objects.all()
    serializer_class = PlaceSerializer
    permission_classes = [AllowAny]  

class UserListCreateView(ListCreateAPIView):
    permission_classes = [IsAdminUser]
    queryset = User.objects.all()
    serializer_class = UserSerializer
    
class UserViewSet(viewsets.ModelViewSet):
    queryset = User.objects.all()
    serializer_class = UserSerializer
    permission_classes = [IsAdminUser]

    def perform_update(self, serializer):
        if 'password' in serializer.validated_data:
        
            password = serializer.validated_data.pop('password')
            user = serializer.save()
            user.set_password(password)
            user.save()
        else:
            serializer.save()
            
class UserProfileAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        serializer = UserSerializer(request.user)
        return Response(serializer.data)

    def put(self, request):
        serializer = UserSerializer(request.user, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def post(self, request):
       
        user = request.user
        existing_data = UserSerializer(user).data
        post_data = {}

        for field, value in request.data.items():
            if field == 'profile' and isinstance(value, dict):
                profile_data = existing_data.get('profile', {})
                post_profile = {}
                for p_field, p_value in value.items():
                    if profile_data.get(p_field) in [None, "", []] or p_value not in [None, "", []]:
                        post_profile[p_field] = p_value
                if post_profile:
                    post_data['profile'] = post_profile
            else:
                if existing_data.get(field) in [None, "", []] or value not in [None, "", []]:
                    post_data[field] = value

        serializer = UserSerializer(user, data=post_data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

