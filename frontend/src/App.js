import React, { useState, useEffect } from 'react';
import { Search, Star, MapPin, Calendar, User, LogIn, LogOut, Clock, Phone, Mail, Award } from 'lucide-react';
import { GoogleLogin } from '@react-oauth/google';

const mockAPI = {
  users: [
    { id: 1, name: 'Shalini S', email: 'shalini@gmail.com', password: 'password123', type: 'customer' },
    { id: 2, name: 'Aru N', email: 'arun@gmail.com', password: 'password123', type: 'provider' }
  ],
  providers: [
    { id: 1, userId: 2, name: 'Nimal Perera', category: 'Plumbing', location: 'Colombo', rating: 4.8, description: 'Expert plumber with 10+ years experience', hourlyRate: 500, phone: '+94-751236465', email: 'nimalp@gmail.com', availability: 'Mon-Sat, 9AM-6PM', image: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Jane' },
    { id: 2, userId: 3, name: 'Suresh Fernando', category: 'Electrical', location: 'Kandy', rating: 4.9, description: 'Certified electrician, residential & commercial', hourlyRate: 600, phone: '+94-715616423', email: 'fernandosu@gmail.com', availability: 'Mon-Fri, 8AM-8PM', image: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Mike' },
    { id: 3, userId: 4, name: 'Chaminda Silva', category: 'Cleaning', location: 'Colombo', rating: 4.7, description: 'Professional cleaning services for homes and offices', hourlyRate: 400, phone: '+94-763534522', email: 'chaminda@gmail.com', availability: 'Mon-Sun, 7AM-7PM', image: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Sarah' },
    { id: 4, userId: 5, name: 'Kasun Jayawardena', category: 'Carpentry', location: 'Anuradhapura', rating: 4.6, description: 'Custom furniture and repair services', hourlyRate: 550, phone: '+94-771235432', email: 'kasunjaya@gmail.com', availability: 'Tue-Sat, 9AM-5PM', image: 'https://api.dicebear.com/7.x/avataaars/svg?seed=David' },
    { id: 5, userId: 6, name: 'Pradeep Wijesinghe', category: 'Painting', location: 'Colombo', rating: 4.9, description: 'Interior and exterior painting expert', hourlyRate: 450, phone: '+94-714686324', email: 'pradeep@gmail.com', availability: 'Mon-Sat, 8AM-6PM', image: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Emily' },
    { id: 6, userId: 7, name: 'Anandha Silva', category: 'Plumbing', location: 'Kandy', rating: 4.5, description: 'Emergency plumbing services available 24/7', hourlyRate: 520, phone: '+94-771234863', email: 'anandhas@gmail.com', availability: '24/7', image: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Robert' }
  ],
  bookings: []
};

const App = () => {
  const [currentUser, setCurrentUser] = useState(null);
  const [view, setView] = useState('home');
  const [providers, setProviders] = useState(mockAPI.providers);
  const [filteredProviders, setFilteredProviders] = useState(mockAPI.providers);
  const [bookings, setBookings] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedLocation, setSelectedLocation] = useState('all');
  const [selectedProvider, setSelectedProvider] = useState(null);
  const [reviews, setReviews] = useState([]);

  const categories = ['all', 'Plumbing', 'Electrical', 'Cleaning', 'Carpentry', 'Painting'];
  const locations = ['all', 'Kandy', 'Colombo', 'Anuradhapura'];

  useEffect(() => {
    filterProviders();
  }, [searchQuery, selectedCategory, selectedLocation, providers]);

  const filterProviders = () => {
    let filtered = providers;

    if (searchQuery) {
      filtered = filtered.filter(p => 
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.description.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    if (selectedCategory !== 'all') {
      filtered = filtered.filter(p => p.category === selectedCategory);
    }

    if (selectedLocation !== 'all') {
      filtered = filtered.filter(p => p.location === selectedLocation);
    }

    setFilteredProviders(filtered);
  };

  const handleLogin = (email, password) => {
    const user = mockAPI.users.find(u => u.email === email && u.password === password);
    if (user) {
      setCurrentUser(user);
      setView('home');
      return true;
    }
    return false;
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setView('home');
  };

  const handleBooking = (provider, date, time, description) => {
    const newBooking = {
      id: bookings.length + 1,
      userId: currentUser.id,
      providerId: provider.id,
      providerName: provider.name,
      category: provider.category,
      date,
      time,
      description,
      status: 'pending',
      createdAt: new Date().toISOString()
    };
    setBookings([...bookings, newBooking]);
    alert('Booking request sent successfully!');
    setView('bookings');
  };
  
  const handleReview = async (providerId, rating, comment) => {
	  if (!currentUser) {
		alert('Please login to submit a review');
		return;
	  }

	  try {
		const response = await fetch('http://localhost:5000/api/reviews', {
		  method: 'POST',
		  headers: {
			'Content-Type': 'application/json',
		  },
		  body: JSON.stringify({
			user_id: currentUser.id,
			provider_id: providerId,
			rating: rating,
			comment: comment
		  })
		});

		const data = await response.json();

		if (response.ok) {
		  alert('Review submitted successfully!');
		  // Refresh reviews for the provider
		  fetchProviderReviews(providerId);
		  // Update provider rating in the providers list
		  const updatedProviders = providers.map(p => {
			if (p.id === providerId) {
			  // Recalculate average (this is approximate, backend has the exact value)
			  return { ...p, rating: Math.min(5, p.rating + 0.1) };
			}
			return p;
		  });
		  setProviders(updatedProviders);
		} else {
		  alert(data.error || 'Failed to submit review');
		}
	  } catch (error) {
		console.error('Error submitting review:', error);
		alert('Failed to submit review. Please try again.');
	  }
	};

	const fetchProviderReviews = async (providerId) => {
	  try {
		const response = await fetch(`http://localhost:5000/api/reviews/provider/${providerId}`);
		const data = await response.json();
		setReviews(data);
	  } catch (error) {
		console.error('Error fetching reviews:', error);
	  }
	};

	const hasCompletedBooking = (providerId) => {
	  if (!currentUser) return false;
	  return bookings.some(
		b => b.userId === currentUser.id && 
			 b.providerId === providerId && 
			 b.status === 'completed'
	  );
	};

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2 cursor-pointer" onClick={() => setView('home')}>
              <div className="bg-blue-600 text-white p-2 rounded-lg">
                <Search size={24} />
              </div>
              <h1 className="text-2xl font-bold text-gray-800">ServiceHub</h1>
            </div>
            
            <nav className="hidden md:flex space-x-6">
              <button onClick={() => setView('home')} className="text-gray-600 hover:text-blue-600 font-medium">Home</button>
              <button onClick={() => setView('providers')} className="text-gray-600 hover:text-blue-600 font-medium">Find Services</button>
              {currentUser && (
                <button onClick={() => setView('bookings')} className="text-gray-600 hover:text-blue-600 font-medium">My Bookings</button>
              )}
            </nav>

            <div className="flex items-center space-x-4">
              {currentUser ? (
                <div className="flex items-center space-x-3">
                  <img src={currentUser.picture || `https://api.dicebear.com/7.x/avataaars/svg?seed=${currentUser.name}`} alt={currentUser.name} className="w-8 h-8 rounded-full" />
                  <span className="text-sm text-gray-600">Welcome, {currentUser.name}</span>
                  <button onClick={handleLogout} className="flex items-center space-x-2 px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600">
                    <LogOut size={18} />
                    <span>Logout</span>
                  </button>
                </div>
              ) : (
                <div className="flex items-center space-x-3">
                  <button onClick={() => setView('login')} className="flex items-center space-x-2 px-4 py-2 text-gray-700 hover:text-blue-600 font-medium">
                    <LogIn size={18} />
                    <span>Login</span>
                  </button>
                  <button onClick={() => setView('signup')} className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                    <User size={18} />
                    <span>Sign Up</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {view === 'home' && <HomePage setView={setView} />}
        {view === 'login' && <LoginPage onLogin={handleLogin} setView={setView} setCurrentUser={setCurrentUser} />}
        {view === 'signup' && <SignupPage setView={setView} setCurrentUser={setCurrentUser} />}
        {view === 'providers' && (
          <ProvidersPage 
            providers={filteredProviders}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            selectedCategory={selectedCategory}
            setSelectedCategory={setSelectedCategory}
            selectedLocation={selectedLocation}
            setSelectedLocation={setSelectedLocation}
            categories={categories}
            locations={locations}
            onSelectProvider={(provider) => {
              setSelectedProvider(provider);
              setView('provider-detail');
            }}
          />
        )}
        {view === 'provider-detail' && selectedProvider && (
		  <ProviderDetailPage 
			provider={selectedProvider}
			onBack={() => setView('providers')}
			onBook={currentUser ? handleBooking : () => setView('login')}
			currentUser={currentUser}
			onReview={handleReview}
			reviews={reviews}
			fetchReviews={fetchProviderReviews}
			canReview={hasCompletedBooking(selectedProvider.id)}
		  />
		)}
        {view === 'bookings' && <BookingsPage bookings={bookings.filter(b => b.userId === currentUser?.id)} />}
      </main>

      <footer className="bg-gray-800 text-white mt-16">
        <div className="max-w-7xl mx-auto px-4 py-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div>
              <h3 className="text-lg font-bold mb-4">ServiceHub</h3>
              <p className="text-gray-400 text-sm">Connecting you with trusted service providers in your area.</p>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Quick Links</h4>
              <ul className="space-y-2 text-sm text-gray-400">
                <li><button onClick={() => setView('home')} className="hover:text-white">Home</button></li>
                <li><button onClick={() => setView('providers')} className="hover:text-white">Find Services</button></li>
                <li><button className="hover:text-white">About Us</button></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Contact</h4>
              <p className="text-sm text-gray-400">Email: support@servicehub.com</p>
              <p className="text-sm text-gray-400">Phone: +94-116412971</p>
            </div>
          </div>
          <div className="border-t border-gray-700 mt-8 pt-8 text-center text-sm text-gray-400">
            © 2026 ServiceHub. Built with React & Flask.
          </div>
        </div>
      </footer>
    </div>
  );
};

const StarRating = ({ rating, onRatingChange, readonly = false }) => {
  const [hoverRating, setHoverRating] = useState(0);
  
  return (
    <div className="flex items-center space-x-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          disabled={readonly}
          onClick={() => !readonly && onRatingChange && onRatingChange(star)}
          onMouseEnter={() => !readonly && setHoverRating(star)}
          onMouseLeave={() => !readonly && setHoverRating(0)}
          className={`${readonly ? 'cursor-default' : 'cursor-pointer'} transition-colors`}
        >
          <Star
            size={readonly ? 16 : 24}
            className={`${
              star <= (hoverRating || rating)
                ? 'text-yellow-500 fill-yellow-500'
                : 'text-gray-300'
            }`}
          />
        </button>
      ))}
    </div>
  );
};

const ReviewSection = ({ providerId, reviews, onSubmitReview, currentUser, canReview }) => {
  const [showForm, setShowForm] = useState(false);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');

  const handleSubmit = () => {
    if (rating === 0) {
      alert('Please select a rating');
      return;
    }
    if (!comment.trim()) {
      alert('Please write a comment');
      return;
    }
    
    onSubmitReview(providerId, rating, comment);
    setRating(0);
    setComment('');
    setShowForm(false);
  };

  return (
    <div className="border-t pt-6 mt-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-xl font-bold">Reviews ({reviews.length})</h3>
        {currentUser && canReview && !showForm && (
          <button
            onClick={() => setShowForm(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 text-sm font-medium"
          >
            Write a Review
          </button>
        )}
      </div>

      {showForm && (
        <div className="bg-gray-50 p-4 rounded-lg mb-6">
          <h4 className="font-semibold mb-3">Write Your Review</h4>
          <div className="mb-3">
            <label className="block text-sm font-medium text-gray-700 mb-2">Rating</label>
            <StarRating rating={rating} onRatingChange={setRating} />
          </div>
          <div className="mb-3">
            <label className="block text-sm font-medium text-gray-700 mb-2">Comment</label>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows="4"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              placeholder="Share your experience..."
            />
          </div>
          <div className="flex space-x-2">
            <button
              onClick={handleSubmit}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 font-medium"
            >
              Submit Review
            </button>
            <button
              onClick={() => {
                setShowForm(false);
                setRating(0);
                setComment('');
              }}
              className="bg-gray-300 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-400 font-medium"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {!currentUser && (
        <div className="bg-blue-50 p-4 rounded-lg mb-6 text-center">
          <p className="text-gray-700">Please login to write a review</p>
        </div>
      )}

      {currentUser && !canReview && !showForm && (
        <div className="bg-yellow-50 p-4 rounded-lg mb-6 text-center">
          <p className="text-gray-700">You can write a review after completing a booking with this provider</p>
        </div>
      )}

      <div className="space-y-4">
        {reviews.length === 0 ? (
          <p className="text-gray-500 text-center py-8">No reviews yet. Be the first to review!</p>
        ) : (
          reviews.map((review) => (
            <div key={review.id} className="bg-white border border-gray-200 rounded-lg p-4">
              <div className="flex items-start justify-between mb-2">
                <div>
                  <p className="font-semibold text-gray-800">{review.userName}</p>
                  <StarRating rating={review.rating} readonly={true} />
                </div>
                <span className="text-sm text-gray-500">
                  {new Date(review.createdAt).toLocaleDateString()}
                </span>
              </div>
              <p className="text-gray-700 mt-2">{review.comment}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
};


const HomePage = ({ setView }) => {
  const features = [
    { icon: <Search size={32} />, title: 'Easy Search', desc: 'Find service providers quickly' },
    { icon: <Award size={32} />, title: 'Verified Professionals', desc: 'All providers are verified' },
    { icon: <Star size={32} />, title: 'Ratings & Reviews', desc: 'Choose based on real reviews' },
    { icon: <Calendar size={32} />, title: 'Easy Booking', desc: 'Book services in seconds' }
  ];

  return (
    <div>
      <section className="bg-gradient-to-r from-blue-600 to-blue-800 text-white rounded-2xl p-12 mb-12">
        <div className="max-w-3xl">
          <h2 className="text-5xl font-bold mb-4">Find Trusted Service Providers Near You</h2>
          <p className="text-xl mb-8 text-blue-100">Connect with verified professionals for all your home service needs</p>
          <button onClick={() => setView('providers')} className="bg-white text-blue-600 px-8 py-4 rounded-lg text-lg font-semibold hover:bg-blue-50 transition">
            Get Started
          </button>
        </div>
      </section>

      <section className="mb-12">
        <h3 className="text-3xl font-bold text-center mb-8">Why Choose ServiceHub?</h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {features.map((feature, idx) => (
            <div key={idx} className="bg-white p-6 rounded-xl shadow-sm hover:shadow-md transition text-center">
              <div className="text-blue-600 mb-4 flex justify-center">{feature.icon}</div>
              <h4 className="font-bold text-lg mb-2">{feature.title}</h4>
              <p className="text-gray-600 text-sm">{feature.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-white rounded-xl p-8 shadow-sm">
        <h3 className="text-3xl font-bold text-center mb-8">Popular Categories</h3>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {['Plumbing', 'Electrical', 'Cleaning', 'Carpentry', 'Painting'].map((cat, idx) => (
            <button key={idx} onClick={() => setView('providers')} className="bg-blue-50 p-6 rounded-lg hover:bg-blue-100 transition text-center">
              <p className="font-semibold text-blue-600">{cat}</p>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};

const LoginPage = ({ onLogin, setView, setCurrentUser }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = () => {
    const success = onLogin(email, password);
    if (!success) {
      setError('Invalid credentials..');
    }
  };

	const handleGoogleSuccess = async (credentialResponse) => {
  try {
    const response = await fetch('http://localhost:5000/api/auth/google', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        credential: credentialResponse.credential,
      }),
    });

    const data = await response.json();

    if (response.ok && data.user) {
      setCurrentUser(data.user);
      setView('home');           // just redirect to home
    } else {
      setError(data.message || 'Failed to authenticate with Google');
    }
  } catch (err) {
    console.error('Google login error:', err);
    setError('Failed to login with Google. Please try again.');
  }
};

  const handleGoogleError = () => {
    setError('Google login failed. Please try again.');
  };

  return (
    <div className="max-w-md mx-auto mt-12">
      <div className="bg-white rounded-xl shadow-lg p-8">
        <h2 className="text-3xl font-bold mb-6 text-center">Login to ServiceHub</h2>

        {error && (
          <div className="bg-red-100 text-red-600 p-3 rounded-lg mb-4 text-sm">
            {error}
          </div>
        )}

        {/* Google Login Button */}
        <div className="mb-6">
		  <GoogleLogin
			onSuccess={handleGoogleSuccess}
			onError={handleGoogleError}
			useOneTap={false}         
			theme="outline"
			size="large"
			text="continue_with"          
			shape="rectangular"
			width="100%"
		  />
		</div>

        <div className="relative mb-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-gray-300"></div>
          </div>
          <div className="relative flex justify-center text-sm">
            <span className="px-2 bg-white text-gray-500">Or continue with email</span>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Enter your email here"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="••••••••"
            />
          </div>
          <button
            onClick={handleSubmit}
            className="w-full bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 font-semibold"
          >
            Login
          </button>
        </div>

        <div className="mt-6 text-center">
          <p className="text-sm text-gray-600">
            Don't have an account?{' '}
            <button
              onClick={() => setView('signup')}
              className="text-blue-600 hover:text-blue-700 font-semibold"
            >
              Sign up
            </button>
          </p>
        </div>
      </div>
    </div>
  );
};

const SignupPage = ({ setView, setCurrentUser }) => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    userType: 'customer'
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = () => {
    setError('');

    // Validation
    if (!formData.name || !formData.email || !formData.password || !formData.confirmPassword) {
      setError('Please fill in all fields');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters long');
      return;
    }

    if (!formData.email.includes('@')) {
      setError('Please enter a valid email address');
      return;
    }

    // Check if email already exists in mockAPI
    const existingUser = mockAPI.users.find(u => u.email === formData.email);
    if (existingUser) {
      setError('This email is already registered. Please login instead.');
      return;
    }

    // Create new user
    const newUser = {
      id: mockAPI.users.length + 1,
      name: formData.name,
      email: formData.email,
      password: formData.password,
      type: formData.userType,
      picture: `https://api.dicebear.com/7.x/avataaars/svg?seed=${formData.name}`
    };

    // Add to mockAPI
    mockAPI.users.push(newUser);

    // If user is registering as provider, create provider profile
    if (formData.userType === 'provider') {
      const newProvider = {
        id: mockAPI.providers.length + 1,
        userId: newUser.id,
        name: formData.name,
        category: 'General',
        location: 'Kochi',
        rating: 5.0,
        description: 'New service provider on ServiceHub',
        hourlyRate: 500,
        phone: 'Not provided',
        email: formData.email,
        availability: 'Mon-Fri, 9AM-5PM',
        image: newUser.picture
      };
      mockAPI.providers.push(newProvider);
    }

    setSuccess(true);
    
    // Auto login after signup
    setTimeout(() => {
      setCurrentUser(newUser);
      setView('home');
    }, 2000);
  };

	const handleGoogleSuccess = async (credentialResponse) => {
	  try {
		const response = await fetch('http://localhost:5000/api/auth/google', {
		  method: 'POST',
		  headers: {
			'Content-Type': 'application/json',
		  },
		  body: JSON.stringify({
			credential: credentialResponse.credential,
		  }),
		});

		const data = await response.json();

		if (response.ok && data.user) {
		  setCurrentUser(data.user);
		  setSuccess(true);           // shows success message + auto-redirect
		} else {
		  setError(data.message || 'Google sign-up failed. Try again or use email.');
		}
	  } catch (err) {
		console.error('Google signup error:', err);
		setError('Failed to sign up with Google. Please try again.');
	  }
	};

const handleGoogleError = () => {
  setError('Google sign-up failed. Please try again.');
};

  if (success) {
    return (
      <div className="max-w-md mx-auto mt-12">
        <div className="bg-white rounded-xl shadow-lg p-8 text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Account Created!</h2>
          <p className="text-gray-600 mb-4">Welcome to ServiceHub, {formData.name}!</p>
          <p className="text-sm text-gray-500">Redirecting you to the homepage...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto mt-12">
      <div className="bg-white rounded-xl shadow-lg p-8">
        <h2 className="text-3xl font-bold mb-2 text-center">Create Account</h2>
        <p className="text-gray-600 text-center mb-6">Join ServiceHub today</p>

        {error && <div className="bg-red-100 text-red-600 p-3 rounded-lg mb-4 text-sm">{error}</div>}

        <div className="mb-6">
		  <GoogleLogin
			onSuccess={handleGoogleSuccess}
			onError={handleGoogleError}
			useOneTap={false}
			theme="outline"
			size="large"
			text="signup_with"         
			shape="rectangular"
			width="100%"
		  />
		</div>

        <div className="relative mb-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-gray-300"></div>
          </div>
          <div className="relative flex justify-center text-sm">
            <span className="px-2 bg-white text-gray-500">Or sign up with email</span>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Full Name</label>
            <input 
              type="text" 
              name="name"
              value={formData.name} 
              onChange={handleChange} 
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" 
              placeholder="your name" 
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
            <input 
              type="email" 
              name="email"
              value={formData.email} 
              onChange={handleChange} 
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" 
              placeholder="Enter your email here" 
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Password</label>
            <input 
              type="password" 
              name="password"
              value={formData.password} 
              onChange={handleChange} 
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" 
              placeholder="••••••••" 
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Confirm Password</label>
            <input 
              type="password" 
              name="confirmPassword"
              value={formData.confirmPassword} 
              onChange={handleChange} 
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" 
              placeholder="••••••••" 
            />
          </div>

          <button onClick={handleSubmit} className="w-full bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 font-semibold">
            Create Account
          </button>
        </div>

        <div className="mt-6 text-center">
          <p className="text-sm text-gray-600">
            Already have an account?{' '}
            <button onClick={() => setView('login')} className="text-blue-600 hover:text-blue-700 font-semibold">
              Login
            </button>
          </p>
        </div>
      </div>
    </div>
  );
};

const ProvidersPage = ({ providers, searchQuery, setSearchQuery, selectedCategory, setSelectedCategory, selectedLocation, setSelectedLocation, categories, locations, onSelectProvider }) => {
  return (
    <div>
      <h2 className="text-3xl font-bold mb-6">Find Service Providers</h2>
      
      <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-3 text-gray-400" size={20} />
            <input type="text" placeholder="Search by name or service..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" />
          </div>
          <select value={selectedCategory} onChange={(e) => setSelectedCategory(e.target.value)} className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500">
            {categories.map(cat => <option key={cat} value={cat}>{cat === 'all' ? 'All Categories' : cat}</option>)}
          </select>
          <select value={selectedLocation} onChange={(e) => setSelectedLocation(e.target.value)} className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500">
            {locations.map(loc => <option key={loc} value={loc}>{loc === 'all' ? 'All Locations' : loc}</option>)}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {providers.length === 0 ? (
          <div className="col-span-full text-center py-12 text-gray-500">No providers found matching your criteria</div>
        ) : (
          providers.map(provider => (
            <div key={provider.id} className="bg-white rounded-xl shadow-sm hover:shadow-lg transition overflow-hidden cursor-pointer" onClick={() => onSelectProvider(provider)}>
              <div className="h-48 bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center">
                <img src={provider.image} alt={provider.name} className="w-32 h-32 rounded-full border-4 border-white" />
              </div>
              <div className="p-6">
                <h3 className="text-xl font-bold mb-2">{provider.name}</h3>
                <div className="flex items-center space-x-2 mb-3">
                  <span className="bg-blue-100 text-blue-600 px-3 py-1 rounded-full text-sm font-medium">{provider.category}</span>
                  <div className="flex items-center text-yellow-500">
                    <Star size={16} fill="currentColor" />
                    <span className="ml-1 text-sm font-semibold text-gray-700">{provider.rating}</span>
                  </div>
                </div>
                <div className="flex items-center text-gray-600 text-sm mb-2">
                  <MapPin size={16} className="mr-1" />
                  <span>{provider.location}</span>
                </div>
                <p className="text-gray-600 text-sm mb-4 line-clamp-2">{provider.description}</p>
                <div className="flex items-center justify-between">
                  <div className="flex items-center text-green-600 font-semibold">
                    <span>₹{provider.hourlyRate}/hr</span>
                  </div>
                  <button className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 text-sm font-medium">View Profile</button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

const ProviderDetailPage = ({ provider, onBack, onBook, currentUser, onReview, reviews, fetchReviews, canReview }) => {
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [description, setDescription] = useState('');

  // Fetch reviews when component loads
  React.useEffect(() => {
    fetchReviews(provider.id);
  }, [provider.id]);

  const handleSubmit = () => {
    if (date && time && description) {
      onBook(provider, date, time, description);
    } else {
      alert('Please fill all fields');
    }
  };

  return (
    <div>
      <button onClick={onBack} className="mb-6 text-blue-600 hover:text-blue-700 font-medium">← Back to Providers</button>
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <div className="bg-white rounded-xl shadow-sm p-8">
            <div className="flex items-start space-x-6 mb-6">
              <img src={provider.image} alt={provider.name} className="w-32 h-32 rounded-full border-4 border-blue-100" />
              <div className="flex-1">
                <h2 className="text-3xl font-bold mb-2">{provider.name}</h2>
                <div className="flex items-center space-x-4 mb-3">
                  <span className="bg-blue-100 text-blue-600 px-4 py-1 rounded-full font-medium">{provider.category}</span>
                  <div className="flex items-center text-yellow-500">
                    <Star size={20} fill="currentColor" />
                    <span className="ml-1 text-lg font-semibold text-gray-700">{provider.rating}</span>
                  </div>
                </div>
                <div className="space-y-2 text-gray-600">
                  <div className="flex items-center">
                    <MapPin size={18} className="mr-2" />
                    <span>{provider.location}</span>
                  </div>
                  <div className="flex items-center">
                    <Clock size={18} className="mr-2" />
                    <span>{provider.availability}</span>
                  </div>
                  <div className="flex items-center text-green-600 font-semibold text-lg">
                    <span>₹{provider.hourlyRate}/hour</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="border-t pt-6">
              <h3 className="text-xl font-bold mb-3">About</h3>
              <p className="text-gray-700">{provider.description}</p>
            </div>

            <div className="border-t pt-6 mt-6">
              <h3 className="text-xl font-bold mb-3">Contact Information</h3>
              <div className="space-y-2">
                <div className="flex items-center text-gray-700">
                  <Phone size={18} className="mr-2 text-blue-600" />
                  <span>{provider.phone}</span>
                </div>
                <div className="flex items-center text-gray-700">
                  <Mail size={18} className="mr-2 text-blue-600" />
                  <span>{provider.email}</span>
                </div>
              </div>
            </div>

            <ReviewSection
              providerId={provider.id}
              reviews={reviews}
              onSubmitReview={onReview}
              currentUser={currentUser}
              canReview={canReview}
            />
          </div>
        </div>

        <div className="lg:col-span-1">
          <div className="bg-white rounded-xl shadow-sm p-6 sticky top-24">
            <h3 className="text-xl font-bold mb-4">Book This Service</h3>
            {currentUser ? (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Preferred Date</label>
                  <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Preferred Time</label>
                  <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Service Description</label>
                  <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows="4" className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" placeholder="Describe what you need..."></textarea>
                </div>
                <button onClick={handleSubmit} className="w-full bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 font-semibold">Send Booking Request</button>
              </div>
            ) : (
              <div className="text-center py-6">
                <p className="text-gray-600 mb-4">Please login to book this service</p>
                <button onClick={() => window.location.reload()} className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 font-semibold">Login</button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const BookingsPage = ({ bookings }) => {
  return (
    <div>
      <h2 className="text-3xl font-bold mb-6">My Bookings</h2>
      {bookings.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm p-12 text-center">
          <Calendar size={64} className="mx-auto text-gray-300 mb-4" />
          <p className="text-gray-500 text-lg">No bookings yet</p>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map(booking => (
            <div key={booking.id} className="bg-white rounded-xl shadow-sm p-6">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h3 className="text-xl font-bold mb-2">{booking.providerName}</h3>
                  <div className="space-y-1 text-gray-600">
                    <p className="flex items-center"><span className="font-medium mr-2">Service:</span> {booking.category}</p>
                    <p className="flex items-center"><Calendar size={16} className="mr-2" /> {booking.date} at {booking.time}</p>
                    <p className="flex items-center"><span className="font-medium mr-2">Description:</span> {booking.description}</p>
                  </div>
                </div>
                <span className={`px-4 py-2 rounded-full text-sm font-medium ${
                  booking.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                  booking.status === 'confirmed' ? 'bg-green-100 text-green-700' :
                  'bg-red-100 text-red-700'
                }`}>
                  {booking.status.charAt(0).toUpperCase() + booking.status.slice(1)}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default App;