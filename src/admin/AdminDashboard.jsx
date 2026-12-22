
import React, { useState, useEffect } from "react";
import api from "../api";

import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";

import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";

import { Bar } from "react-chartjs-2";
import "../admin.css";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

function getToday() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function AdminDashboard() {
  const [bookings, setBookings] = useState([]);
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [staffLoading, setStaffLoading] = useState(false);
  const [staffError, setStaffError] = useState("");
  const [bookingMessage, setBookingMessage] = useState("");
  const [cancellingId, setCancellingId] = useState(null);

  const [selectedDate, setSelectedDate] = useState(getToday());
  const [selectedStaff, setSelectedStaff] = useState("All");
  const [selectedService, setSelectedService] = useState("All");
  const [search, setSearch] = useState("");

  // Load bookings and staff
  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        setError("");

        const [bookingResponse, staffResponse] = await Promise.all([
          api.get("/bookings"),
          api.get("/staff"),
        ]);

        setBookings(bookingResponse.data.data || []);

        const staffData = staffResponse.data.data || [];

        setStaff(
          staffData.map((member) => ({
            ...member,
            available: true,
          }))
        );
      } catch (err) {
        if (err.response?.status === 401) {
          setError("Please log in to your admin account.");
        } else if (err.response?.status === 403) {
          setError("Access denied. Only administrators can view this dashboard.");
        } else {
          setError(
            err.response?.data?.message ||
              "Unable to load dashboard data. Check Laravel server."
          );
        }
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  // Load availability for selected date
  useEffect(() => {
    if (!selectedDate || staff.length === 0) return;

    let cancelled = false;

    const fetchAvailability = async () => {
      try {
        setStaffLoading(true);
        setStaffError("");

        const results = await Promise.all(
          staff.map(async (member) => {
            const response = await api.get(
              `/staff/${member.id}/availability`,
              { params: { date: selectedDate } }
            );

            return {
              id: member.id,
              available: Boolean(response.data.data.is_available),
            };
          })
        );

        if (!cancelled) {
          setStaff((previous) =>
            previous.map((member) => {
              const result = results.find(
                (item) => item.id === member.id
              );

              return result
                ? { ...member, available: result.available }
                : member;
            })
          );
        }
      } catch (err) {
        if (!cancelled) {
          setStaffError(
            err.response?.data?.message ||
              "Unable to load staff availability."
          );
        }
      } finally {
        if (!cancelled) setStaffLoading(false);
      }
    };

    fetchAvailability();

    return () => {
      cancelled = true;
    };
  }, [selectedDate, staff.length]);

  // Cancel booking
  const cancelBooking = async (bookingId) => {
    const confirmed = window.confirm(
      "Are you sure you want to cancel this booking?"
    );

    if (!confirmed) return;

    try {
      setCancellingId(bookingId);
      setBookingMessage("");

      await api.patch(`/bookings/${bookingId}`, {
        status: "cancelled",
      });

      setBookings((previous) =>
        previous.map((booking) =>
          booking.id === bookingId
            ? { ...booking, status: "cancelled" }
            : booking
        )
      );

      setBookingMessage("Booking cancelled successfully.");
    } catch (err) {
      setBookingMessage(
        err.response?.data?.message ||
          "Unable to cancel booking."
      );
    } finally {
      setCancellingId(null);
    }
  };

  const services = [
    ...new Set(
      bookings.map((booking) => booking.service_name).filter(Boolean)
    ),
  ];

  const filteredBookings = bookings.filter((booking) => {
    const serviceName = booking.service_name || "";
    const staffName = booking.staff_name || "";
    const customerName = booking.customer_name || "";

    const matchesDate =
      !selectedDate || booking.booking_date === selectedDate;

    const matchesStaff =
      selectedStaff === "All" || staffName === selectedStaff;

    const matchesService =
      selectedService === "All" || serviceName === selectedService;

    const matchesSearch = [
      customerName,
      serviceName,
      staffName,
      booking.customer_email || "",
    ]
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase());

    return (
      matchesDate &&
      matchesStaff &&
      matchesService &&
      matchesSearch
    );
  });

  const dailyBookings = bookings.filter(
    (booking) =>
      booking.booking_date === selectedDate &&
      booking.status !== "cancelled"
  );

  const totalBookings = dailyBookings.length;

  const totalRevenue = dailyBookings.reduce(
    (total, booking) =>
      total + Number(booking.service_price || 0),
    0
  );

  // Calendar events
  const calendarEvents = filteredBookings.map((booking) => ({
    id: String(booking.id),
    title: `${booking.service_name || "Service"} - ${
      booking.staff_name || "Staff"
    } (${booking.status})`,
    start: `${booking.booking_date}T${booking.start_time}`,
    end: booking.end_time
      ? `${booking.booking_date}T${booking.end_time}`
      : undefined,
    backgroundColor:
      booking.status === "cancelled" ? "#ef4444" : "#8b5cf6",
    extendedProps: {
      customer: booking.customer_name,
      status: booking.status,
    },
  }));

  // Revenue chart
  const hourlyRevenue = {};

  dailyBookings.forEach((booking) => {
    const hour = booking.start_time?.slice(0, 5) || "Unknown";

    hourlyRevenue[hour] =
      (hourlyRevenue[hour] || 0) +
      Number(booking.service_price || 0);
  });

  const chartLabels = Object.keys(hourlyRevenue).sort();

  const chartData = {
    labels: chartLabels,
    datasets: [
      {
        label: "Revenue (PKR)",
        data: chartLabels.map((hour) => hourlyRevenue[hour]),
        backgroundColor: "#8b5cf6",
        borderRadius: 6,
      },
    ],
  };

  // Update staff availability
  const toggleAvailability = async (member) => {
    const newAvailability = !member.available;

    try {
      setStaffError("");

      await api.patch(`/staff/${member.id}/availability`, {
        date: selectedDate,
        is_available: newAvailability,
      });

      setStaff((previous) =>
        previous.map((item) =>
          item.id === member.id
            ? { ...item, available: newAvailability }
            : item
        )
      );
    } catch (err) {
      setStaffError(
        err.response?.data?.message ||
          "Unable to save staff availability."
      );
    }
  };

  return (
    <div className="admin-dashboard">
      <aside className="admin-sidebar">
        <h2>Glow Salon</h2>
        <p className="sidebar-subtitle">Management Panel</p>

        <a href="#overview">Dashboard</a>
        <a href="#calendar">Bookings Calendar</a>
        <a href="#staff">Staff Availability</a>
        <a href="#revenue">Revenue Reports</a>
      </aside>

      <main className="admin-main">
        <header className="admin-header">
          <div>
            <h1>Admin Dashboard</h1>
            <p>Manage your salon bookings and staff.</p>
          </div>

          <span className="admin-badge">Administrator</span>
        </header>

        {loading && <p>Loading dashboard...</p>}

        {error && (
          <p style={{ color: "red", marginBottom: "20px" }}>
            {error}
          </p>
        )}

        {!loading && !error && (
          <>
            <section className="summary-cards" id="overview">
              <div className="summary-card">
                <h3>Total Bookings</h3>
                <h2>{totalBookings}</h2>
              </div>

              <div className="summary-card">
                <h3>Daily Revenue</h3>
                <h2>Rs. {totalRevenue.toLocaleString()}</h2>
              </div>

              <div className="summary-card">
                <h3>Total Staff</h3>
                <h2>{staff.length}</h2>
              </div>
            </section>

            <section className="admin-section">
              <h2>Search and Filter Bookings</h2>

              <div className="filter-controls">
                <input
                  type="text"
                  placeholder="Search customer, staff or service..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />

                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                />

                <select
                  value={selectedStaff}
                  onChange={(e) => setSelectedStaff(e.target.value)}
                >
                  <option value="All">All Staff</option>

                  {staff.map((member) => (
                    <option key={member.id} value={member.name}>
                      {member.name}
                    </option>
                  ))}
                </select>

                <select
                  value={selectedService}
                  onChange={(e) => setSelectedService(e.target.value)}
                >
                  <option value="All">All Services</option>

                  {services.map((service) => (
                    <option key={service} value={service}>
                      {service}
                    </option>
                  ))}
                </select>

                <button
                  onClick={() => {
                    setSearch("");
                    setSelectedDate(getToday());
                    setSelectedStaff("All");
                    setSelectedService("All");
                  }}
                >
                  Clear Filters
                </button>
              </div>
            </section>

            <section className="admin-section" id="calendar">
              <h2>Bookings Calendar</h2>

              <div className="calendar-container">
                <FullCalendar
                  plugins={[
                    dayGridPlugin,
                    timeGridPlugin,
                    interactionPlugin,
                  ]}
                  initialView="dayGridMonth"
                  headerToolbar={{
                    left: "prev,next today",
                    center: "title",
                    right: "dayGridMonth,timeGridWeek,timeGridDay",
                  }}
                  events={calendarEvents}
                  height="auto"
                />
              </div>

              <h3>Filtered Booking List</h3>

              {bookingMessage && (
                <p style={{ color: "green", margin: "12px 0" }}>
                  {bookingMessage}
                </p>
              )}

              {filteredBookings.length === 0 ? (
                <p>No bookings found for these filters.</p>
              ) : (
                filteredBookings.map((booking) => (
                  <div className="booking-item" key={booking.id}>
                    <div>
                      <strong>
                        {booking.service_name} - {booking.staff_name}
                      </strong>

                      <p>Customer: {booking.customer_name}</p>
                      <p>
                        Status:{" "}
                        <strong
                          style={{
                            color:
                              booking.status === "cancelled"
                                ? "#ef4444"
                                : booking.status === "confirmed"
                                ? "#16a34a"
                                : "#8b5cf6",
                          }}
                        >
                          {booking.status}
                        </strong>
                      </p>

                      {booking.status !== "cancelled" && (
                        <button
                          style={{
                            backgroundColor: "#dc2626",
                            color: "white",
                            border: "none",
                            padding: "8px 14px",
                            borderRadius: "5px",
                            cursor: "pointer",
                            marginTop: "8px",
                          }}
                          disabled={cancellingId === booking.id}
                          onClick={() => cancelBooking(booking.id)}
                        >
                          {cancellingId === booking.id
                            ? "Cancelling..."
                            : "Cancel Booking"}
                        </button>
                      )}
                    </div>

                    <span>
                      {booking.booking_date} {booking.start_time}
                    </span>
                  </div>
                ))
              )}
            </section>

            <section className="admin-section" id="staff">
              <h2>Staff Availability</h2>

              <div className="filter-controls">
                <label htmlFor="availability-date">
                  Select availability date:
                </label>

                <input
                  id="availability-date"
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                />
              </div>

              {staffLoading && <p>Loading staff availability...</p>}

              {staffError && (
                <p style={{ color: "red" }}>{staffError}</p>
              )}

              {staff.map((member) => (
                <div className="staff-item" key={member.id}>
                  <div>
                    <strong>{member.name}</strong>

                    <p>
                      {member.available ? "Available" : "Unavailable"}
                      {" on "}
                      {selectedDate}
                    </p>
                  </div>

                  <button
                    className={
                      member.available
                        ? "available-btn"
                        : "unavailable-btn"
                    }
                    disabled={staffLoading}
                    onClick={() => toggleAvailability(member)}
                  >
                    {member.available
                      ? "Block Staff"
                      : "Make Available"}
                  </button>
                </div>
              ))}
            </section>

            <section className="admin-section" id="revenue">
              <h2>Daily Revenue Report</h2>

              <div className="revenue-chart">
                {chartLabels.length === 0 ? (
                  <p>No revenue data for this date.</p>
                ) : (
                  <Bar
                    data={chartData}
                    options={{
                      responsive: true,
                      plugins: {
                        legend: { display: true },
                        title: {
                          display: true,
                          text: `Revenue for ${selectedDate}`,
                        },
                      },
                    }}
                  />
                )}
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}

export default AdminDashboard;

