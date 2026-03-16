from django.contrib import admin
from .models import Slide, Category, State, Place, UserProfile

@admin.register(Slide)
class SlideAdmin(admin.ModelAdmin):
    list_display = ('title',)

@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ('name',)

@admin.register(State)
class StateAdmin(admin.ModelAdmin):
    list_display = ('name', 'banner_line')
    filter_horizontal = ('categories',)

@admin.register(Place)
class PlaceAdmin(admin.ModelAdmin):
    list_display = ('name', 'state')
    list_filter = ('state',)
    
@admin.register(UserProfile)
class UserProfileAdmin(admin.ModelAdmin):
    list_display = ('user', 'gender', 'country', 'language')
    search_fields = ('user__username', 'user__email', 'gender', 'country', 'language')
    list_filter = ('gender', 'country')