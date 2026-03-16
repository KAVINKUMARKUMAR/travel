from django.urls import path,re_path
from rest_framework.routers import DefaultRouter
from .views import (
    SlideListView,
    CategoryListAPIView,
    RegisterView,
    LoginView,
    LogoutView,
    StateListAPIView,
    PlaceListAPIView,
    UserListCreateView,
    UserViewSet,
    UserProfileAPIView,
)

router = DefaultRouter()
router.register(r'users', UserViewSet, basename='user')

urlpatterns = [
    path('slides/', SlideListView.as_view(), name='slides'),
    path('categories/', CategoryListAPIView.as_view(), name='categories'),
    path('register/', RegisterView.as_view(), name='register'),
    path('login/', LoginView.as_view(), name='login'), 
    path('logout/', LogoutView.as_view(), name='logout'),
    path('states/', StateListAPIView.as_view(), name='states'),
    path('places/', PlaceListAPIView.as_view(), name='places'),
    path('users/', UserListCreateView.as_view(), name='user-list-create'),
    path('user/profile/', UserProfileAPIView.as_view(), name='user-profile'),
]
