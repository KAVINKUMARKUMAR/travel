// src/components/HotelDetailPageWrapper.js

import React from 'react';
import { useParams } from 'react-router-dom';
import HotelDetailPage from './HotelDetailPage';

export default function HotelDetailPageWrapper() {
  const { hotelId } = useParams(); // get hotelId from URL params
  return <HotelDetailPage hotelId={hotelId} />;
}
