
import { useState, useEffect } from 'react'
import api from './api'
import AdminDashboard from './admin/AdminDashboard'

const times = [
  '10:00 AM', '11:00 AM', '12:00 PM',
  '01:00 PM', '02:00 PM', '03:00 PM',
]

function convertTo24Hour(time) {
  const [clock, period] = time.split(' ')
  let [hours, minutes] = clock.split(':').map(Number)

  if (period === 'PM' && hours !== 12) hours += 12
  if (period === 'AM' && hours === 12) hours = 0

  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`
}

function App() {
  const [services, setServices] = useState([])
  const [staff, setStaff] = useState([])
  const [bookings, setBookings] = useState([])

  const [service, setService] = useState(null)
  const [stylist, setStylist] = useState(null)

  const [customerName, setCustomerName] = useState('')
  const [customerEmail, setCustomerEmail] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')

  const [user, setUser] = useState(null)
  const [authMode, setAuthMode] = useState('login')
  const [showAuth, setShowAuth] = useState(false)

  const [authName, setAuthName] = useState('')
  const [authEmail, setAuthEmail] = useState('')
  const [authPassword, setAuthPassword] = useState('')
  const [authConfirmation, setAuthConfirmation] = useState('')

  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState('error')
  const [authMessage, setAuthMessage] = useState('')
  const [authLoading, setAuthLoading] = useState(false)

  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  const [showBookings, setShowBookings] = useState(false)

  // Load services, staff and existing login
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [servicesResponse, staffResponse] = await Promise.all([
          api.get('/services'),
          api.get('/staff'),
        ])

        const servicesData =
          servicesResponse.data.data || servicesResponse.data

        const staffData =
          staffResponse.data.data || staffResponse.data

        setServices(
          servicesData.filter(item => Number(item.is_active) === 1)
        )

        setStaff(
          staffData.filter(person => Number(person.is_active) === 1)
        )
      } catch (error) {
        console.error('Loading error:', error)
      } finally {
        setLoading(false)
      }
    }

    const checkLogin = async () => {
      const token = localStorage.getItem('auth_token')

      if (!token) return

      try {
        const response = await api.get('/me')
        setUser(response.data.user)
      } catch (error) {
        localStorage.removeItem('auth_token')
        localStorage.removeItem('auth_user')
        setUser(null)
      }
    }

    fetchData()
    checkLogin()
  }, [])

  // Login and registration
  const handleAuth = async (e) => {
    e.preventDefault()
    setAuthMessage('')

    try {
      setAuthLoading(true)

      let response

      if (authMode === 'register') {
        response = await api.post('/register', {
          name: authName,
          email: authEmail,
          password: authPassword,
          password_confirmation: authConfirmation,
        })
      } else {
        response = await api.post('/login', {
          email: authEmail,
          password: authPassword,
        })
      }

      const token = response.data.token
      const loggedInUser = response.data.user

      localStorage.setItem('auth_token', token)
      localStorage.setItem('auth_user', JSON.stringify(loggedInUser))

      setUser(loggedInUser)
      setShowAuth(false)

      setAuthName('')
      setAuthEmail('')
      setAuthPassword('')
      setAuthConfirmation('')

      setMessageType('success')
      setMessage(
        authMode === 'register'
          ? 'Registration successful! You are now logged in.'
          : 'Login successful!'
      )

    } catch (error) {
      const errors = error.response?.data?.errors

      setAuthMessage(
        errors
          ? Object.values(errors).flat().join(' ')
          : error.response?.data?.message || 'Authentication failed.'
      )
    } finally {
      setAuthLoading(false)
    }
  }

  // Logout
  const handleLogout = async () => {
    try {
      await api.post('/logout')
    } catch (error) {
      console.error('Logout error:', error)
    } finally {
      localStorage.removeItem('auth_token')
      localStorage.removeItem('auth_user')
      setUser(null)
      setBookings([])
      setShowBookings(false)
      setMessage('You have logged out successfully.')
      setMessageType('success')
    }
  }

  // Get customer's bookings
  const fetchMyBookings = async () => {
    try {
      const response = await api.get('/my-bookings')
      const data = response.data.data || response.data

      setBookings(data)
      setShowBookings(true)
    } catch (error) {
      setMessage(
        error.response?.data?.message || 'Could not load your bookings.'
      )
      setMessageType('error')
    }
  }

  // Create booking
  const handleBooking = async (e) => {
    e.preventDefault()
    setMessage('')

    if (!user) {
      setShowAuth(true)
      setAuthMode('login')
      setAuthMessage('Please log in before booking an appointment.')
      return
    }

    if (
      !service ||
      !stylist ||
      !customerName.trim() ||
      !customerEmail.trim() ||
      !customerPhone.trim() ||
      !date ||
      !time
    ) {
      setMessageType('error')
      setMessage('Please complete all booking details.')
      return
    }

    try {
      setSubmitting(true)

      await api.post('/bookings', {
        service_id: service.id,
        staff_id: stylist.id,
        customer_name: customerName.trim(),
        customer_email: customerEmail.trim(),
        customer_phone: customerPhone.trim(),
        booking_date: date,
        start_time: convertTo24Hour(time),
      })

      setMessageType('success')
      setMessage('Your appointment has been booked successfully!')

      setService(null)
      setStylist(null)
      setCustomerName('')
      setCustomerEmail('')
      setCustomerPhone('')
      setDate('')
      setTime('')

    } catch (error) {
      const errorData = error.response?.data
      const errors = errorData?.errors

      if (error.response?.status === 401) {
        localStorage.removeItem('auth_token')
        setUser(null)
        setShowAuth(true)
        setAuthMode('login')
        setAuthMessage('Your session has expired. Please log in again.')
      } else {
        setMessage(
          errors
            ? Object.values(errors).flat().join(' ')
            : errorData?.message || 'Booking failed. Please try again.'
        )
        setMessageType('error')
      }
    } finally {
      setSubmitting(false)
    }
  }

  if (window.location.pathname.replace(/\/+$/, '') === '/admin') {
  return <AdminDashboard />
  }
  return (
    <div className="min-h-screen bg-[#fffaf7] text-gray-800">

      {/* Navigation */}
      <nav className="flex flex-wrap items-center justify-between gap-4 px-6 md:px-16 py-5 bg-white shadow-sm">
        <h1 className="text-2xl font-bold text-pink-700">
          Glow Beauty Salon
        </h1>

        <div className="flex flex-wrap gap-5 text-gray-600">
          <a href="#home">Home</a>
          <a href="#services">Services</a>
          <a href="#staff">Our Team</a>
          <a href="#booking">Book Now</a>
        </div>

        {user ? (
          <div className="flex items-center gap-3 flex-wrap">
            <span className="text-pink-700 font-semibold">
              Hello, {user.name}
            </span>

            <button
              onClick={fetchMyBookings}
              className="bg-pink-100 text-pink-700 px-4 py-2 rounded-full"
            >
              My Bookings
            </button>

            <button
              onClick={handleLogout}
              className="bg-gray-800 text-white px-4 py-2 rounded-full"
            >
              Logout
            </button>
          </div>
        ) : (
          <div className="flex gap-2">
            <button
              onClick={() => {
                setAuthMode('login')
                setAuthMessage('')
                setShowAuth(true)
              }}
              className="border border-pink-600 text-pink-600 px-4 py-2 rounded-full"
            >
              Login
            </button>

            <button
              onClick={() => {
                setAuthMode('register')
                setAuthMessage('')
                setShowAuth(true)
              }}
              className="bg-pink-600 text-white px-4 py-2 rounded-full"
            >
              Register
            </button>
          </div>
        )}
      </nav>

      {/* Authentication Form */}
      {showAuth && (
        <section className="px-6 py-12 bg-pink-50">
          <div className="max-w-md mx-auto bg-white p-8 rounded-2xl shadow-lg">

            <h2 className="text-2xl font-bold text-center text-pink-700 mb-6">
              {authMode === 'login' ? 'Customer Login' : 'Create Account'}
            </h2>

            <form onSubmit={handleAuth} className="space-y-4">

              {authMode === 'register' && (
                <input
                  type="text"
                  placeholder="Full Name"
                  value={authName}
                  onChange={e => setAuthName(e.target.value)}
                  required
                  className="w-full border rounded-lg p-3"
                />
              )}

              <input
                type="email"
                placeholder="Email Address"
                value={authEmail}
                onChange={e => setAuthEmail(e.target.value)}
                required
                className="w-full border rounded-lg p-3"
              />

              <input
                type="password"
                placeholder="Password"
                value={authPassword}
                onChange={e => setAuthPassword(e.target.value)}
                minLength={8}
                required
                className="w-full border rounded-lg p-3"
              />

              {authMode === 'register' && (
                <input
                  type="password"
                  placeholder="Confirm Password"
                  value={authConfirmation}
                  onChange={e => setAuthConfirmation(e.target.value)}
                  minLength={8}
                  required
                  className="w-full border rounded-lg p-3"
                />
              )}

              <button
                type="submit"
                disabled={authLoading}
                className="w-full bg-pink-600 text-white py-3 rounded-full font-semibold disabled:opacity-50"
              >
                {authLoading
                  ? 'Please wait...'
                  : authMode === 'login'
                    ? 'Login'
                    : 'Register'}
              </button>

              {authMessage && (
                <p className="text-center text-red-600">
                  {authMessage}
                </p>
              )}
            </form>

            <p className="text-center mt-5">
              {authMode === 'login'
                ? "Don't have an account? "
                : 'Already have an account? '}

              <button
                onClick={() => {
                  setAuthMode(
                    authMode === 'login' ? 'register' : 'login'
                  )
                  setAuthMessage('')
                }}
                className="text-pink-600 font-bold"
              >
                {authMode === 'login' ? 'Register' : 'Login'}
              </button>
            </p>

            <button
              onClick={() => setShowAuth(false)}
              className="block mx-auto mt-4 text-gray-500"
            >
              Close
            </button>
          </div>
        </section>
      )}

      {/* Hero */}
      <section
        id="home"
        className="px-6 md:px-16 py-20 md:py-28 bg-gradient-to-r from-pink-100 to-orange-50"
      >
        <div className="max-w-3xl">
          <p className="text-pink-700 font-semibold mb-4">
            WELCOME TO GLOW BEAUTY SALON
          </p>

          <h2 className="text-4xl md:text-6xl font-bold leading-tight mb-6">
            Beauty begins with
            <span className="text-pink-600"> self-care.</span>
          </h2>

          <p className="text-gray-600 text-lg mb-8">
            Relax, refresh and feel beautiful.
            Book your favourite salon service with our professional team.
          </p>

          <a
            href="#booking"
            className="inline-block bg-pink-600 text-white px-8 py-3 rounded-full"
          >
            Book Your Visit
          </a>
        </div>
      </section>

      {/* Services */}
      <section id="services" className="px-6 md:px-16 py-16">
        <div className="text-center mb-10">
          <p className="text-pink-600 font-semibold">WHAT WE OFFER</p>
          <h2 className="text-3xl font-bold mt-2">Our Services</h2>
        </div>

        {loading ? (
          <p className="text-center">Loading services...</p>
        ) : services.length === 0 ? (
          <p className="text-center">No services available.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {services.map(item => (
              <button
                type="button"
                key={item.id}
                onClick={() => setService(item)}
                className={`text-left bg-white p-6 rounded-2xl shadow-sm border-2 ${
                  service?.id === item.id
                    ? 'border-pink-500'
                    : 'border-transparent'
                }`}
              >
                <div className="text-4xl mb-4">✨</div>
                <h3 className="font-bold text-lg">{item.name}</h3>
                <p className="text-gray-500 mt-2">
                  {item.duration_minutes} minutes
                </p>
                <p className="text-pink-600 font-bold mt-3">
                  Rs. {Number(item.price).toLocaleString()}
                </p>
                {service?.id === item.id && (
                  <p className="text-pink-600 font-semibold mt-3">
                    Selected ✓
                  </p>
                )}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Staff */}
      <section id="staff" className="px-6 md:px-16 py-16 bg-pink-50">
        <div className="text-center mb-10">
          <p className="text-pink-600 font-semibold">MEET OUR EXPERTS</p>
          <h2 className="text-3xl font-bold mt-2">Choose Your Stylist</h2>
        </div>

        {loading ? (
          <p className="text-center">Loading staff...</p>
        ) : staff.length === 0 ? (
          <p className="text-center">No staff available.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {staff.map(person => (
              <button
                type="button"
                key={person.id}
                onClick={() => setStylist(person)}
                className={`bg-white p-7 rounded-2xl shadow-sm border-2 ${
                  stylist?.id === person.id
                    ? 'border-pink-500'
                    : 'border-transparent'
                }`}
              >
                <div className="w-20 h-20 mx-auto rounded-full bg-pink-100 flex items-center justify-center text-3xl mb-4">
                  👩
                </div>
                <h3 className="font-bold text-lg">{person.name}</h3>
                <p className="text-gray-500 mt-1">{person.position}</p>
                {stylist?.id === person.id && (
                  <p className="text-pink-600 font-semibold mt-3">
                    Selected ✓
                  </p>
                )}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Booking Form */}
      <section id="booking" className="px-6 py-16">
        <div className="max-w-2xl mx-auto bg-white rounded-2xl shadow-lg p-6 md:p-10">

          <div className="text-center mb-8">
            <p className="text-pink-600 font-semibold">RESERVE YOUR VISIT</p>
            <h2 className="text-3xl font-bold mt-2">
              Book an Appointment
            </h2>
          </div>

          <form onSubmit={handleBooking} className="space-y-6">

            <div>
              <label className="block font-semibold mb-2">Your Name</label>
              <input
                type="text"
                value={customerName}
                onChange={e => setCustomerName(e.target.value)}
                required
                className="w-full border rounded-lg p-3"
              />
            </div>

            <div>
              <label className="block font-semibold mb-2">Email Address</label>
              <input
                type="email"
                value={customerEmail}
                onChange={e => setCustomerEmail(e.target.value)}
                required
                className="w-full border rounded-lg p-3"
              />
            </div>

            <div>
              <label className="block font-semibold mb-2">Phone Number</label>
              <input
                type="tel"
                value={customerPhone}
                onChange={e => setCustomerPhone(e.target.value)}
                required
                className="w-full border rounded-lg p-3"
              />
            </div>

            <div>
              <label className="block font-semibold mb-2">Selected Service</label>
              <p className="p-3 bg-gray-50 rounded-lg">
                {service ? service.name : 'Please select a service above'}
              </p>
            </div>

            <div>
              <label className="block font-semibold mb-2">Selected Stylist</label>
              <p className="p-3 bg-gray-50 rounded-lg">
                {stylist ? stylist.name : 'Please select a stylist above'}
              </p>
            </div>

            <div>
              <label className="block font-semibold mb-2">Choose Date</label>
              <input
                type="date"
                min={new Date().toLocaleDateString('en-CA')}
                value={date}
                onChange={e => setDate(e.target.value)}
                required
                className="w-full border rounded-lg p-3"
              />
            </div>

            <div>
              <label className="block font-semibold mb-3">Choose Time</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {times.map(slot => (
                  <button
                    type="button"
                    key={slot}
                    onClick={() => setTime(slot)}
                    className={`p-3 rounded-lg border ${
                      time === slot
                        ? 'bg-pink-600 text-white border-pink-600'
                        : 'border-gray-200 hover:border-pink-500'
                    }`}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || submitting}
              className="w-full bg-pink-600 text-white py-4 rounded-full font-semibold disabled:opacity-50"
            >
              {submitting ? 'Booking...' : 'Confirm Booking'}
            </button>

            {message && (
              <p className={`text-center font-medium ${
                messageType === 'success'
                  ? 'text-green-600'
                  : 'text-red-600'
              }`}>
                {message}
              </p>
            )}
          </form>
        </div>
      </section>

      {/* My Bookings */}
      {showBookings && (
        <section className="px-6 py-12 bg-pink-50">
          <div className="max-w-4xl mx-auto bg-white rounded-2xl shadow-lg p-6">
            <h2 className="text-2xl font-bold text-pink-700 mb-6">
              My Bookings
            </h2>

            {bookings.length === 0 ? (
              <p>You have no bookings yet.</p>
            ) : (
              <div className="space-y-4">
                {bookings.map(booking => (
                  <div key={booking.id} className="border rounded-xl p-4">
                    <p><strong>Booking ID:</strong> {booking.id}</p>
                    <p><strong>Service:</strong> {booking.service?.name || booking.service_id}</p>
                    <p><strong>Stylist:</strong> {booking.staff?.name || booking.staff_id}</p>
                    <p><strong>Date:</strong> {booking.booking_date}</p>
                    <p><strong>Time:</strong> {booking.start_time}</p>
                    <p><strong>Status:</strong> {booking.status}</p>
                  </div>
                ))}
              </div>
            )}

            <button
              onClick={() => setShowBookings(false)}
              className="mt-5 bg-pink-600 text-white px-5 py-2 rounded-full"
            >
              Close
            </button>
          </div>
        </section>
      )}

      {/* Footer */}
      <footer className="bg-gray-900 text-white text-center p-8">
        <h2 className="text-xl font-bold">Glow Beauty Salon</h2>
        <p className="text-gray-400 mt-2">
          Beauty, Care and Confidence.
        </p>
        <p className="text-gray-500 mt-4 text-sm">
          © 2026 Glow Beauty Salon. All rights reserved.
        </p>
      </footer>

    </div>
  )
}

export default App
