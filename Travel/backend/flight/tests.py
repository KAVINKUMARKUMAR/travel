from django.test import TestCase


from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase
from django.contrib.auth.models import User
from .models import Flight, PNR, Booking, Payment, AncillaryService


class FlightBookingAPITests(APITestCase):

    def setUp(self):
    
        self.user = User.objects.create_user(username='testuser', password='testpass')

        
        self.flight1 = Flight.objects.create(
            flight_number='AB123',
            origin='NYC',
            destination='LAX',
            departure_time='2025-08-01T09:00:00Z',
            arrival_time='2025-08-01T12:00:00Z',
        )
        self.flight2 = Flight.objects.create(
            flight_number='CD456',
            origin='NYC',
            destination='LAX',
            departure_time='2025-08-01T15:00:00Z',
            arrival_time='2025-08-01T18:00:00Z',
        )

        
        self.ancillary_service = AncillaryService.objects.create(
            name='Extra Baggage',
            description='Additional 20kg baggage allowance',
            price=50.00
        )

    def test_search_flights(self):
        url = reverse('flight-list')
        response = self.client.get(url, {'origin': 'NYC', 'destination': 'LAX', 'departure_date': '2025-08-01'})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 2)

    def test_create_booking(self):
        url = reverse('booking-create')
        data = {
            'user_id': self.user.id,
            'flight_id': self.flight1.id,
            'seat_class': 'Economy',
        }
        response = self.client.post(url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertIn('pnr', response.data)
        self.assertEqual(response.data['flight']['flight_number'], 'AB123')

    def test_retrieve_booking_by_pnr(self):
        
        booking_url = reverse('booking-create')
        booking_data = {
            'user_id': self.user.id,
            'flight_id': self.flight2.id,
            'seat_class': 'Business',
        }
        booking_response = self.client.post(booking_url, booking_data, format='json')
        pnr_code = booking_response.data['pnr']['pnr_code']

        
        url = reverse('booking-detail', kwargs={'pnr_code': pnr_code})
        response = self.client.get(url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['pnr_code'], pnr_code)
        self.assertEqual(len(response.data['bookings']), 1)

    def test_make_payment(self):
        
        booking_response = self.client.post(reverse('booking-create'), {
            'user_id': self.user.id,
            'flight_id': self.flight1.id,
            'seat_class': 'Economy',
        }, format='json')
        booking_id = booking_response.data['id']

        payment_data = {
            'booking_id': booking_id,
            'amount': '100.00',
            'payment_method': 'Credit Card',
        }
        payment_url = reverse('payment-create')
        response = self.client.post(payment_url, payment_data, format='json')

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['status'], 'Completed')

        
        from .models import Booking
        booking = Booking.objects.get(id=booking_id)
        self.assertEqual(booking.status, 'Confirmed')

    def test_list_ancillary_services(self):
        url = reverse('ancillary-service-list')
        response = self.client.get(url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(any(service['name'] == 'Extra Baggage' for service in response.data))


if __name__ == '__main__':
    import unittest
    unittest.main()
