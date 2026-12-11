
import { useState, useEffect } from 'react'
import api from './api'

const times = [
  '10:00 AM',
  '11:00 AM',
  '12:00 PM',
  '01:00 PM',
  '02:00 PM',
  '03:00 PM',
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

  const [service, setService] = useState(null)
  const [stylist, setStylist] = useState(null)

  const [customerName, setCustomerName] = useState('')
  const [customerEmail, setCustomerEmail] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')

  const [date, setDate] = useState('')
  const [time, setTime] = useState('')

  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState('error')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [servicesResponse, staffResponse] = await Promise.all([
          api.get('/services'),
          api.get('/staff'),
        ])

        setServices(
          servicesResponse.data.filter(item => item.is_active)
        )

        setStaff(
          staffResponse.data.filter(person => person.is_active)
        )
      } catch (error) {
        console.error('Error loading data:', error)
        setMessage('Could not load services and staff. Please try again.')
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  const handleBooking = async (e) => {
    e.preventDefault()
    setMessage('')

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

    const bookingData = {
      service_id: service.id,
      staff_id: stylist.id,
      customer_name: customerName.trim(),
      customer_email: customerEmail.trim(),
      customer_phone: customerPhone.trim(),
      booking_date: date,
      start_time: convertTo24Hour(time),
    }

    try {
      setSubmitting(true)

      const response = await api.post('/bookings', bookingData)

      setMessageType('success')
      setMessage('Your appointment has been booked successfully!')

      console.log('Booking created:', response.data)

      setService(null)
      setStylist(null)
      setCustomerName('')
      setCustomerEmail('')
      setCustomerPhone('')
      setDate('')
      setTime('')
    } catch (error) {
      console.error('Booking error:', error.response?.data || error)

      const errorData = error.response?.data

      if (error.response?.status === 422) {
        const errors = errorData?.errors

        if (errors) {
          setMessage(
            Object.values(errors).flat().join(' ')
          )
        } else {
          setMessage(
            errorData?.message || 'This time slot is unavailable.'
          )
        }
      } else {
        setMessage(
          errorData?.message ||
          'Booking failed. Please check your connection and try again.'
        )
      }

      setMessageType('error')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#fffaf7] text-gray-800">

      {/* Navigation */}
      <nav className="flex items-center justify-between px-6 md:px-16 py-5 bg-white shadow-sm">
        <h1 className="text-2xl font-bold text-pink-700">
          Glow Beauty Salon
        </h1>

        <div className="hidden md:flex gap-8 text-gray-600">
          <a href="#home">Home</a>
          <a href="#services">Services</a>
          <a href="#staff">Our Team</a>
          <a href="#booking">Book Now</a>
        </div>

        <a
          href="#booking"
          className="bg-pink-600 text-white px-5 py-2 rounded-full hover:bg-pink-700"
        >
          Book Appointment
        </a>
      </nav>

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
            className="inline-block bg-pink-600 text-white px-8 py-3 rounded-full hover:bg-pink-700"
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
                onClick={() => {
                  setService(item)
                  setMessage('')
                }}
                className={`text-left bg-white p-6 rounded-2xl shadow-sm border-2 transition hover:shadow-md ${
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
                onClick={() => {
                  setStylist(person)
                  setMessage('')
                }}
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

                <p className="text-gray-500 mt-1">
                  {person.position}
                </p>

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

            {/* Customer Name */}
            <div>
              <label className="block font-semibold mb-2">
                Your Name
              </label>

              <input
                type="text"
                value={customerName}
                onChange={e => setCustomerName(e.target.value)}
                placeholder="Enter your full name"
                required
                className="w-full border rounded-lg p-3"
              />
            </div>

            {/* Customer Email */}
            <div>
              <label className="block font-semibold mb-2">
                Email Address
              </label>

              <input
                type="email"
                value={customerEmail}
                onChange={e => setCustomerEmail(e.target.value)}
                placeholder="Enter your email"
                required
                className="w-full border rounded-lg p-3"
              />
            </div>

            {/* Customer Phone */}
            <div>
              <label className="block font-semibold mb-2">
                Phone Number
              </label>

              <input
                type="tel"
                value={customerPhone}
                onChange={e => setCustomerPhone(e.target.value)}
                placeholder="Enter your phone number"
                required
                className="w-full border rounded-lg p-3"
              />
            </div>

            {/* Selected Service */}
            <div>
              <label className="block font-semibold mb-2">
                Selected Service
              </label>

              <p className="p-3 bg-gray-50 rounded-lg">
                {service ? service.name : 'Please select a service above'}
              </p>
            </div>

            {/* Selected Stylist */}
            <div>
              <label className="block font-semibold mb-2">
                Selected Stylist
              </label>

              <p className="p-3 bg-gray-50 rounded-lg">
                {stylist ? stylist.name : 'Please select a stylist above'}
              </p>
            </div>

            {/* Date */}
            <div>
              <label className="block font-semibold mb-2">
                Choose Date
              </label>

              <input
                type="date"
                min={new Date().toLocaleDateString('en-CA')}
                value={date}
                onChange={e => setDate(e.target.value)}
                required
                className="w-full border rounded-lg p-3"
              />
            </div>

            {/* Time */}
            <div>
              <label className="block font-semibold mb-3">
                Choose Time
              </label>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {times.map(slot => (
                  <button
                    type="button"
                    key={slot}
                    onClick={() => {
                      setTime(slot)
                      setMessage('')
                    }}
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

            {/* Submit */}
            <button
              type="submit"
              disabled={loading || submitting}
              className="w-full bg-pink-600 text-white py-4 rounded-full font-semibold hover:bg-pink-700 disabled:opacity-50"
            >
              {submitting ? 'Booking...' : 'Confirm Booking'}
            </button>

            {/* Message */}
            {message && (
              <p
                role="status"
                className={`text-center font-medium ${
                  messageType === 'success'
                    ? 'text-green-600'
                    : 'text-red-600'
                }`}
              >
                {message}
              </p>
            )}

          </form>
        </div>
      </section>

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
