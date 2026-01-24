# ServiceHub - Service Provider Platform

A web application that connects customers with verified service providers in their area. Users can search for services, view provider profiles, and book appointments.

## Technologies Used

### Frontend
- React 18.2.0
- Tailwind CSS for styling
- Lucide React for icons
- Google OAuth for authentication

### Backend
- Flask 3.0.0
- SQLite database
- Flask-CORS for cross-origin requests
- Google OAuth 2.0 for authentication
- Python hashlib for password encryption

## Prerequisites

- Node.js and npm installed
- Python 3.7 or higher installed
- Google OAuth Client ID (for Google Sign-In functionality)

## How to Run the Project

### Backend Setup

1. Navigate to the backend directory
```
cd backend
```

2. Create a virtual environment
```
python -m venv venv
```

3. Activate the virtual environment
- Windows: `venv\Scripts\activate`
- Mac/Linux: `source venv/bin/activate`

4. Install Python dependencies
```
pip install -r requirements.txt
```

5. Set up environment variables
Create a `.env` file in the backend and frontend directory and add:
```
GOOGLE_CLIENT_ID=your_google_client_id_here
```

6. Run the Flask server
```
python app.py
```

The backend server will start on `http://localhost:5000`

### Frontend Setup

1. Open a new terminal and navigate to the frontend directory
```
cd frontend
```

2. Install dependencies
```
npm install
```

3. Update the Google Client ID in `src/index.js` if needed
Replace the clientId value with your Google OAuth Client ID

4. Start the development server
```
npm start
```

The application will open in your browser at `http://localhost:3000`

## Sample Usage

### Registration and Login

**Sample User Credentials:**
  - Email: shalini@gmail.com
  - Password: password123

**Google Sign-In:**
Users can also sign up or log in using their Google account

### Finding Service Providers

**Search Example:**
1. Navigate to "Find Services" page
2. Use filters:
   - Search: "plumbing"
   - Category: "Plumbing"
   - Location: "Colombo"
3. Results will show all plumbers in Colombo area

**Sample Provider Information:**
- Name: Nimal Perera
- Category: Plumbing
- Location: Colombo
- Rating: 4.8
- Hourly Rate: Rs. 500
- Availability: Mon-Sat, 9AM-6PM

### Booking a Service

**Sample Booking Request:**
1. Select a service provider
2. Choose preferred date: 2026-02-01
3. Choose preferred time: 10:00
4. Service description: "Kitchen sink leaking, needs urgent repair"
5. Click "Send Booking Request"

**Booking Status:**
- Pending: Waiting for provider confirmation
- Confirmed: Provider has accepted the booking
- Cancelled: Booking was cancelled
- Completed: Service has been completed

### API Endpoints

**Authentication:**
- POST `/api/register` - Register new user
- POST `/api/login` - User login
- POST `/api/auth/google` - Google OAuth authentication

**Providers:**
- GET `/api/providers` - Get all providers with optional filters
- GET `/api/providers/<id>` - Get specific provider details

**Bookings:**
- POST `/api/bookings` - Create new booking
- GET `/api/bookings/user/<user_id>` - Get user's bookings
- GET `/api/bookings/provider/<provider_id>` - Get provider's bookings
- PUT `/api/bookings/<id>/status` - Update booking status

**Reviews:**
- POST `/api/reviews` - Submit a review
- GET `/api/reviews/provider/<provider_id>` - Get provider reviews

## Database Schema

The application uses SQLite with the following tables:
- users: Store user accounts and authentication data
- service_providers: Store provider profiles and service information
- bookings: Store booking requests and appointments
- reviews: Store customer reviews and ratings

## Features

- User authentication with email/password and Google OAuth
- Service provider search and filtering
- Detailed provider profiles with ratings and availability
- Booking system with status tracking
- Review and rating system
- Responsive design for mobile and desktop
- Real-time form validation

## Project Structure

```
servicehub/
├── frontend/
│   ├── public/
│   │   └── index.html
│   ├── src/
│   │   ├── App.js
│   │   ├── index.js
│   │   └── index.css
│   ├── package.json
│   └── tailwind.config.js
└── backend/
    ├── app.py
    ├── schema.sql
    ├── requirements.txt
    └── servicehub.db (created on first run)
```

