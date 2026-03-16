import { BrowserRouter as Router, Routes, Route, useLocation, useNavigate } from "react-router-dom";
import { useEffect } from "react";
import ProtectedRoute from './components/ProtectedRoute';
import LoginPage from './components/LoginPage';
import RegisterPage from './components/RegisterPage';
import HomePage from './components/HomePage';
import HotelsPage from './components/HotelPages';
import HotelList from './admin/HotelList';
import HotelForm from './components/HotelForm';
import HotelDetailPageWrapper from './components/HotelDetailPageWrapper';
import BookingPage from './components/BookingPage';
import FlightHome from './components/flight/FlightHome';
import StaffDashboard from './components/StaffDashboard';
import ProfileCard from './components/Profile';
import PlaceDetail from "./components/PlaceDetail";
import Layout from "./components/Layout";
import AdminUserManagement from './components/AdminUserManagement';
import FlightSearchResults from "./components/flight/FlightSearchResults";
import FlightBookingPage from './components/flight/FlightBookingPage';
import BookingSummaryPage from './components/flight/BookingSummaryPage';
import FlightAdminDashboard from "./components/FlightAdminDashboard";
import CarHome from './components/CarHome';
import CarsList from './components/CarsList';
import PlacesPage from './components/PlacesPage';
import CarDetailPage from "./components/CarDetailPage";
import BookingConfirmation from "./components/BookingConfirmation";
import CarAdminUserManagement from "./components/CarAdminUserManagement";

function BackButtonBlocker() {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const blockPaths = ["/home", "/admin-user-management"];

    if (!blockPaths.includes(location.pathname)) {
      return; 
    }

    const handlePopState = (event) => {

      window.history.pushState(null, null, window.location.href);

    };

    window.history.pushState(null, null, window.location.href);
    window.addEventListener("popstate", handlePopState);

    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, [location, navigate]);

  return null; 
}


function App() {
  const token = localStorage.getItem('token');
  const isStaff = localStorage.getItem('isStaff') === 'true';
  const isAdmin = localStorage.getItem('isAdmin') === 'true';



  return (
    <Router>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        <Route element={<ProtectedRoute isAllowed={!!token} />}>
          <Route path="/home" element={<HomePage />} />
          <Route path="/hotels" element={<HotelsPage />} />
          <Route path="/states/:stateId/places" element={<PlacesPage />} />
          <Route path="/hotels/:hotelId" element={<HotelDetailPageWrapper />} />
          <Route path="/booking" element={<BookingPage />} />
          <Route path="/flight" element={<FlightHome />} />
          <Route path="/car-rental" element={<CarHome />} />
          <Route path="/cars-list" element={<CarsList />} />
          <Route path="/cardetail/:id" element={<CarDetailPage />} />
          <Route path="/booking-confirmation" element={<BookingConfirmation />} />
          <Route path="/search-results" element={<FlightSearchResults />} />
          <Route path="/flights/:flightId" element={<FlightBookingPage />} />
          <Route path="/booking/:bookingId" element={<BookingSummaryPage />} />
          <Route element={<Layout />}>
            <Route path="/places/:id" element={<PlaceDetail />} />
            <Route element={<ProtectedRoute />}>
              <Route path="/home" element={<HomePage />} />
              <Route path="/profile" element={<ProfileCard />} />
            </Route>
          </Route>
        </Route>


        <Route element={<ProtectedRoute isAllowed={isStaff} redirectPath="/login" />}>
          <Route path="/staff-dashboard" element={<StaffDashboard />} />
          <Route path="/admin/hotels" element={<HotelList />} />
          <Route path="/admin/hotels/new" element={<HotelForm />} />
          <Route path="/admin/hotels/edit/:id" element={<HotelForm />} />
        </Route>

  
        <Route element={<ProtectedRoute isAllowed={isAdmin} redirectPath="/login" />}>
          <Route path="/admin-user-management" element={<AdminUserManagement />} />
          <Route path="/admin/flights" element={<FlightAdminDashboard />} />
          <Route path="/admin/cars" element={<CarAdminUserManagement />} />
        </Route>

        <Route path="*" element={<LoginPage />} />
      </Routes>
    </Router>
  );
}

export default App;
