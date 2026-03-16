import React from "react";
import { Outlet, useLocation } from "react-router-dom";
import Navbar from "./Navbar"; // make sure path is correct
import Footer from './Footer';

export default function Layout() {
  const location = useLocation();
  const hideOn = ["/login", "/register"];
  const showNavbar = !hideOn.includes(location.pathname);

  return (
    <>
      {showNavbar && <Navbar />}
      <main>
        <Outlet />
      </main>
    </>
  );
}