from django.db import models
from django.contrib.auth.models import User

class Slide(models.Model):
    title = models.CharField(max_length=100)
    description = models.TextField()
    image = models.ImageField(upload_to='slides/')

    def __str__(self):
        return self.title


class Category(models.Model):
    name = models.CharField(max_length=100, unique=True)

    def __str__(self):
        return self.name


class State(models.Model):
    name = models.CharField(max_length=100, unique=True)
    description = models.TextField()
    image = models.ImageField(upload_to="states/")
    banner_line = models.TextField()
    hotel_booking_url = models.URLField(null=True, blank=True)
    car_booking_url = models.URLField(null=True, blank=True)
    flight_booking_url = models.URLField(null=True, blank=True)
    categories = models.ManyToManyField(Category, related_name='states', blank=True)

    def __str__(self):
        return self.name
class Place(models.Model):
    state = models.ForeignKey(
        'State',              
        related_name='places',
        on_delete=models.CASCADE
    )
    name = models.CharField(max_length=150)
    description = models.TextField()
    pictures = models.ImageField(upload_to='places/', blank=True, null=True) 

    def __str__(self):
        return f"{self.name} ({self.state.name})"

class UserProfile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE)
    first_name = models.CharField(max_length=30, blank=True) 
    last_name = models.CharField(max_length=30, blank=True)   
    profile_image = models.ImageField(default='default.jpg', upload_to='profile_images')
    gender = models.CharField(max_length=10, blank=True)
    country = models.CharField(max_length=50, blank=True)
    language = models.CharField(max_length=50, blank=True)

    def __str__(self):
        return f"Profile for {self.user.username}"
