from django.contrib import admin
from django.utils.html import format_html
from .models import (
    Hotel, Room, Facility, HotelRule, UserFavoriteHotel, HotelPhoto, RoomRentProgression,
    Review, Amenity, RoomCategory, RoomImage, Booking, Policy
)


class RestrictToSuperuserAdminMixin:
    def has_permission(self, request):

        return request.user.is_active and request.user.is_superuser



class RoomImageInline(admin.TabularInline):
    model = RoomImage
    extra = 1


class HotelPhotoInline(admin.TabularInline):
    model = HotelPhoto
    extra = 1


class RoomInline(admin.TabularInline):
    model = Room
    extra = 1
    show_change_link = True


class RoomRentProgressionInline(admin.TabularInline):
    model = RoomRentProgression
    extra = 1


@admin.register(Hotel)
class HotelAdmin(RestrictToSuperuserAdminMixin, admin.ModelAdmin):
    list_display = ("name", "state", "place", "star_rating")
    search_fields = ("name", "address")
    list_filter = ("star_rating", "state", "place")
    inlines = [HotelPhotoInline, RoomInline]
    readonly_fields = ["thumbnail_preview"] 

    fieldsets = (
        (None, {
            "fields": ("name", "description", "state", "place", "address", "star_rating")
        }),
        ("Contact/Media", {
            "fields": ("contact_number", "email", "map_url", "thumbnail", "thumbnail_preview")
        }),
        ("Amenities & Facilities", {
            "fields": ("amenities", "facilities")
        }),
    )
    filter_horizontal = ('amenities', 'facilities')

    def thumbnail_preview(self, obj):
        if obj.thumbnail:
            return format_html('<img src="{}" style="max-width: 150px; height: auto;" />', obj.thumbnail.url)
        return "(No image)"

    thumbnail_preview.short_description = "Thumbnail Preview"


@admin.register(Room)
class RoomAdmin(RestrictToSuperuserAdminMixin, admin.ModelAdmin):
    list_display = ("name", "category", "hotel", "price_per_night", "capacity", "is_available")
    list_filter = ("hotel", "category", "is_available")
    search_fields = ("name", "hotel__name")
    inlines = [RoomImageInline, RoomRentProgressionInline]
    autocomplete_fields = ["hotel", "category", "amenities"]


@admin.register(Facility)
class FacilityAdmin(RestrictToSuperuserAdminMixin, admin.ModelAdmin):
    list_display = ("name",)
    search_fields = ("name",)


@admin.register(HotelRule)
class HotelRuleAdmin(RestrictToSuperuserAdminMixin, admin.ModelAdmin):
    list_display = ("check_in_time", "check_out_time", "cancelation_period", "pets_allowed")


@admin.register(UserFavoriteHotel)
class UserFavoriteHotelAdmin(RestrictToSuperuserAdminMixin, admin.ModelAdmin):
    list_display = ("user", "hotel", "added_at")
    search_fields = ("user__username", "hotel__name")
    autocomplete_fields = ["user", "hotel"]


@admin.register(RoomCategory)
class RoomCategoryAdmin(RestrictToSuperuserAdminMixin, admin.ModelAdmin):
    list_display = ("name",)
    search_fields = ("name",)


@admin.register(Amenity)
class AmenityAdmin(RestrictToSuperuserAdminMixin, admin.ModelAdmin):
    list_display = ("name",)
    search_fields = ("name",)


@admin.register(HotelPhoto)
class HotelPhotoAdmin(RestrictToSuperuserAdminMixin, admin.ModelAdmin):
    list_display = ("hotel", "alt_text")
    autocomplete_fields = ["hotel"]


@admin.register(RoomImage)
class RoomImageAdmin(RestrictToSuperuserAdminMixin, admin.ModelAdmin):
    list_display = ("room", "alt_text")
    autocomplete_fields = ["room"]


@admin.register(RoomRentProgression)
class RoomRentProgressionAdmin(RestrictToSuperuserAdminMixin, admin.ModelAdmin):
    list_display = ("room", "day_number", "rent_amount")
    list_filter = ("room",)


@admin.register(Review)
class ReviewAdmin(RestrictToSuperuserAdminMixin, admin.ModelAdmin):
    list_display = ("hotel", "user", "rating", "created_at")
    search_fields = ("hotel__name", "user__username")
    list_filter = ("rating", "created_at")
    autocomplete_fields = ["hotel", "user"]


@admin.register(Booking)
class BookingAdmin(RestrictToSuperuserAdminMixin, admin.ModelAdmin):
    autocomplete_fields = ['hotel', 'room']

    list_display = [
        'id',
        'hotel',
        'room',
        'first_name',
        'last_name',
        'email',
        'phone',
        'check_in',
        'check_out',
        'payment_status',
        'total_price',
        'created_at',
    ]

    list_filter = [
        'payment_status',
        'check_in',
        'check_out',
        'hotel',
    ]

    search_fields = [
        'first_name',
        'last_name',
        'email',
        'phone',
        'aadhar',
        'pan',
    ]


@admin.register(Policy)
class PolicyAdmin(RestrictToSuperuserAdminMixin, admin.ModelAdmin):
    list_display = ("title", "hotel")
    search_fields = ("title", "hotel__name")
    autocomplete_fields = ["hotel"]
