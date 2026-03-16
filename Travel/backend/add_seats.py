import os
import django

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "backend.settings")
django.setup()

from flight.models import Flight, Seat

# Get all flights to add seats for
flights = Flight.objects.all()

# Define rows and seat labels for the seat layout
rows = [str(i) for i in range(1, 11)]  # Rows 1 to 10
labels = ['A', 'B', 'C', 'D', 'E', 'F']  # Seat labels A-F

for flight in flights:
    print(f"Adding seats for flight: {flight.flight_number}")
    for row in rows:
        for label in labels:
            seat, created = Seat.objects.get_or_create(
                flight=flight,
                row=row,
                label=label,
                defaults={
                    "position": None,
                    "status": "available",
                    "seat_class": "Standard",
                    "fare_modifier": 1.0,
                    "booked": False,
                }
            )
            if created:
                print(f"Created seat {seat}")
            else:
                print(f"Seat {seat} already exists")
