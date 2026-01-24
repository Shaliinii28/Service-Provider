from flask import Flask, request, jsonify
from flask_cors import CORS
from datetime import datetime
import sqlite3
import hashlib
import os
from google.oauth2 import id_token
from google.auth.transport import requests

app = Flask(__name__)
CORS(app)

DATABASE = 'servicehub.db'

GOOGLE_CLIENT_ID = os.getenv('GOOGLE_CLIENT_ID')  

@app.route('/api/auth/google', methods=['POST'])
def google_auth():
    try:
        data = request.get_json()
        if not data or 'credential' not in data:
            return jsonify({'message': 'Missing Google credential'}), 400

        credential = data['credential']

        id_info = id_token.verify_oauth2_token(
            credential,
            requests.Request(),
            os.getenv('GOOGLE_CLIENT_ID')
        )

        email = id_info['email']
        name = id_info.get('name', email.split('@')[0].title())
        picture = id_info.get('picture')
        google_id = id_info['sub']

        db = get_db()
        cursor = db.cursor()

        # Try to find by google_id first (most reliable), then by email
        cursor.execute("""
            SELECT id, name, email, user_type, picture 
            FROM users 
            WHERE google_id = ? OR email = ?
        """, (google_id, email))
        user = cursor.fetchone()

        if user:
            user_id, _, _, user_type, _ = user
            # Update picture if changed
            if picture and (not user['picture'] or user['picture'] != picture):
                cursor.execute("UPDATE users SET picture = ? WHERE id = ?", (picture, user_id))
        else:
            # New user
            cursor.execute("""
                INSERT INTO users 
                (name, email, password, user_type, google_id, picture, auth_provider) 
                VALUES (?, ?, ?, ?, ?, ?, ?)
            """, (name, email, None, 'customer', google_id, picture, 'google'))
            user_id = cursor.lastrowid
            user_type = 'customer'

        db.commit()

        return jsonify({
            'user': {
                'id': user_id,
                'name': name,
                'email': email,
                'type': user_type,
                'picture': picture or f'https://api.dicebear.com/7.x/avataaars/svg?seed={name}'
            }
        }), 200

    except ValueError as e:
        return jsonify({'message': f'Invalid token: {str(e)}'}), 401
    except Exception as e:
        return jsonify({'message': f'Error: {str(e)}'}), 500

def get_db():
    conn = sqlite3.connect(DATABASE)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    with app.app_context():
        db = get_db()
        with app.open_resource('schema.sql', mode='r') as f:
            db.cursor().executescript(f.read())
        db.commit()
        
        # Add sample data
        cursor = db.cursor()
        
        # Check if data already exists
        cursor.execute('SELECT COUNT(*) FROM users')
        if cursor.fetchone()[0] == 0:
            users = [
                ('Name1', 'name1@gmail.com', hash_password('password123'), 'customer'),
                ('Nimal Perera', 'nimalp@gmail.com', hash_password('password123'), 'provider'),
                ('Suresh Fernando', 'fernandosu@gmail.com', hash_password('password123'), 'provider'),
                ('Chaminda Silva', 'chaminda@gmail.com', hash_password('password123'), 'provider'),
                ('Kasun Jayawardena', 'kasunjaya@gmail.com', hash_password('password123'), 'provider'),
                ('Pradeep Wijesinghe', 'pradeep@gmail.com', hash_password('password123'), 'provider'),
                ('Anandha Silva', 'anandhas@gmail.com', hash_password('password123'), 'provider'),
            ]

            
            cursor.executemany(
                'INSERT INTO users (name, email, password, user_type) VALUES (?, ?, ?, ?)',
                users
            )
            
            providers = [
                (2, 'Plumbing', 'Colombo', 4.8, 'Expert plumber with 10+ years experience', 500, '+94-751236465', 'nimalp@gmail.com', 'Mon-Sat, 9AM-6PM'),
                (3, 'Electrical', 'Kandy', 4.9, 'Certified electrician, residential & commercial', 600, '+94-715616423', 'fernandosu@gmail.com', 'Mon-Fri, 8AM-8PM'),
                (4, 'Cleaning', 'Colombo', 4.7, 'Professional cleaning services for homes and offices', 400, '+94-763534522', 'chaminda@gmail.com', 'Mon-Sun, 7AM-7PM'),
                (5, 'Carpentry', 'Anuradhapura', 4.6, 'Custom furniture and repair services', 550, '+94-771235432', 'kasunjaya@gmail.com', 'Tue-Sat, 9AM-5PM'),
                (6, 'Painting', 'Colombo', 4.9, 'Interior and exterior painting expert', 450, '+94-714686324', 'pradeep@gmail.com', 'Mon-Sat, 8AM-6PM'),
                (7, 'Plumbing', 'Kandy', 4.5, 'Emergency plumbing services available 24/7', 520, '+94-771234863', 'anandhas@gmail.com', '24/7'),
            ]

            
            cursor.executemany(
                'INSERT INTO service_providers (user_id, category, location, rating, description, hourly_rate, phone, email, availability) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
                providers
            )
            
            db.commit()

def hash_password(password):
    return hashlib.sha256(password.encode()).hexdigest()

@app.route('/api/health', methods=['GET'])
def health():
    return jsonify({'status': 'ok', 'message': 'ServiceHub API is running'})

@app.route('/api/register', methods=['POST'])
def register():
    data = request.json
    name = data.get('name')
    email = data.get('email')
    password = data.get('password')
    user_type = data.get('user_type', 'customer')
    
    if not all([name, email, password]):
        return jsonify({'error': 'Missing required fields'}), 400
    
    # Validate email format
    if '@' not in email:
        return jsonify({'error': 'Invalid email format'}), 400
    
    # Validate password length
    if len(password) < 6:
        return jsonify({'error': 'Password must be at least 6 characters long'}), 400
    
    db = get_db()
    cursor = db.cursor()
    
    # Check if email already exists
    cursor.execute('SELECT id FROM users WHERE email = ?', (email,))
    if cursor.fetchone():
        return jsonify({'error': 'Email already registered'}), 400
    
    # Insert new user
    cursor.execute(
        'INSERT INTO users (name, email, password, user_type) VALUES (?, ?, ?, ?)',
        (name, email, hash_password(password), user_type)
    )
    db.commit()
    
    user_id = cursor.lastrowid
    
    return jsonify({
        'message': 'User registered successfully',
        'user': {
            'id': user_id,
            'name': name,
            'email': email,
            'type': user_type
        }
    }), 201

@app.route('/api/login', methods=['POST'])
def login():
    data = request.json
    email = data.get('email')
    password = data.get('password')
    
    if not all([email, password]):
        return jsonify({'error': 'Missing credentials'}), 400
    
    db = get_db()
    cursor = db.cursor()
    
    cursor.execute(
        'SELECT id, name, email, user_type FROM users WHERE email = ? AND password = ?',
        (email, hash_password(password))
    )
    user = cursor.fetchone()
    
    if not user:
        return jsonify({'error': 'Invalid credentials'}), 401
    
    return jsonify({
        'user': {
            'id': user['id'],
            'name': user['name'],
            'email': user['email'],
            'type': user['user_type']
        }
    })

@app.route('/api/providers', methods=['GET'])
def get_providers():
    category = request.args.get('category')
    location = request.args.get('location')
    search = request.args.get('search')
    
    db = get_db()
    cursor = db.cursor()
    
    query = '''
        SELECT sp.*, u.name 
        FROM service_providers sp 
        JOIN users u ON sp.user_id = u.id 
        WHERE 1=1
    '''
    params = []
    
    if category and category != 'all':
        query += ' AND sp.category = ?'
        params.append(category)
    
    if location and location != 'all':
        query += ' AND sp.location = ?'
        params.append(location)
    
    if search:
        query += ' AND (u.name LIKE ? OR sp.category LIKE ? OR sp.description LIKE ?)'
        search_param = f'%{search}%'
        params.extend([search_param, search_param, search_param])
    
    cursor.execute(query, params)
    providers = cursor.fetchall()
    
    result = []
    for p in providers:
        result.append({
            'id': p['id'],
            'userId': p['user_id'],
            'name': p['name'],
            'category': p['category'],
            'location': p['location'],
            'rating': p['rating'],
            'description': p['description'],
            'hourlyRate': p['hourly_rate'],
            'phone': p['phone'],
            'email': p['email'],
            'availability': p['availability'],
            'image': f'https://api.dicebear.com/7.x/avataaars/svg?seed={p["name"]}'
        })
    
    return jsonify(result)

@app.route('/api/providers/<int:provider_id>', methods=['GET'])
def get_provider(provider_id):
    db = get_db()
    cursor = db.cursor()
    
    cursor.execute('''
        SELECT sp.*, u.name 
        FROM service_providers sp 
        JOIN users u ON sp.user_id = u.id 
        WHERE sp.id = ?
    ''', (provider_id,))
    
    provider = cursor.fetchone()
    
    if not provider:
        return jsonify({'error': 'Provider not found'}), 404
    
    return jsonify({
        'id': provider['id'],
        'userId': provider['user_id'],
        'name': provider['name'],
        'category': provider['category'],
        'location': provider['location'],
        'rating': provider['rating'],
        'description': provider['description'],
        'hourlyRate': provider['hourly_rate'],
        'phone': provider['phone'],
        'email': provider['email'],
        'availability': provider['availability'],
        'image': f'https://api.dicebear.com/7.x/avataaars/svg?seed={provider["name"]}'
    })

@app.route('/api/bookings', methods=['POST'])
def create_booking():
    data = request.json
    user_id = data.get('user_id')
    provider_id = data.get('provider_id')
    service_date = data.get('date')
    service_time = data.get('time')
    description = data.get('description')
    
    if not all([user_id, provider_id, service_date, service_time, description]):
        return jsonify({'error': 'Missing required fields'}), 400
    
    db = get_db()
    cursor = db.cursor()
    
    cursor.execute(
        '''INSERT INTO bookings 
        (user_id, provider_id, service_date, service_time, description, status, created_at) 
        VALUES (?, ?, ?, ?, ?, ?, ?)''',
        (user_id, provider_id, service_date, service_time, description, 'pending', datetime.now().isoformat())
    )
    db.commit()
    
    booking_id = cursor.lastrowid
    
    return jsonify({
        'message': 'Booking created successfully',
        'booking_id': booking_id
    }), 201

@app.route('/api/bookings/user/<int:user_id>', methods=['GET'])
def get_user_bookings(user_id):
    db = get_db()
    cursor = db.cursor()
    
    cursor.execute('''
        SELECT b.*, sp.category, u.name as provider_name
        FROM bookings b
        JOIN service_providers sp ON b.provider_id = sp.id
        JOIN users u ON sp.user_id = u.id
        WHERE b.user_id = ?
        ORDER BY b.created_at DESC
    ''', (user_id,))
    
    bookings = cursor.fetchall()
    
    result = []
    for b in bookings:
        result.append({
            'id': b['id'],
            'userId': b['user_id'],
            'providerId': b['provider_id'],
            'providerName': b['provider_name'],
            'category': b['category'],
            'date': b['service_date'],
            'time': b['service_time'],
            'description': b['description'],
            'status': b['status'],
            'createdAt': b['created_at']
        })
    
    return jsonify(result)

@app.route('/api/bookings/provider/<int:provider_id>', methods=['GET'])
def get_provider_bookings(provider_id):
    db = get_db()
    cursor = db.cursor()
    
    cursor.execute('''
        SELECT b.*, u.name as customer_name, u.email as customer_email
        FROM bookings b
        JOIN users u ON b.user_id = u.id
        WHERE b.provider_id = ?
        ORDER BY b.created_at DESC
    ''', (provider_id,))
    
    bookings = cursor.fetchall()
    
    result = []
    for b in bookings:
        result.append({
            'id': b['id'],
            'userId': b['user_id'],
            'customerName': b['customer_name'],
            'customerEmail': b['customer_email'],
            'date': b['service_date'],
            'time': b['service_time'],
            'description': b['description'],
            'status': b['status'],
            'createdAt': b['created_at']
        })
    
    return jsonify(result)

@app.route('/api/bookings/<int:booking_id>/status', methods=['PUT'])
def update_booking_status(booking_id):
    data = request.json
    status = data.get('status')
    
    if status not in ['pending', 'confirmed', 'cancelled', 'completed']:
        return jsonify({'error': 'Invalid status'}), 400
    
    db = get_db()
    cursor = db.cursor()
    
    cursor.execute('UPDATE bookings SET status = ? WHERE id = ?', (status, booking_id))
    db.commit()
    
    if cursor.rowcount == 0:
        return jsonify({'error': 'Booking not found'}), 404
    
    return jsonify({'message': 'Booking status updated successfully'})

@app.route('/api/reviews', methods=['POST'])
def create_review():
    data = request.json
    user_id = data.get('user_id')
    provider_id = data.get('provider_id')
    rating = data.get('rating')
    comment = data.get('comment')
    
    if not all([user_id, provider_id, rating]):
        return jsonify({'error': 'Missing required fields'}), 400
    
    if not (1 <= rating <= 5):
        return jsonify({'error': 'Rating must be between 1 and 5'}), 400
    
    db = get_db()
    cursor = db.cursor()
    
    cursor.execute(
        'INSERT INTO reviews (user_id, provider_id, rating, comment, created_at) VALUES (?, ?, ?, ?, ?)',
        (user_id, provider_id, rating, comment, datetime.now().isoformat())
    )
    db.commit()
    
    # Update provider average rating
    cursor.execute(
        'SELECT AVG(rating) as avg_rating FROM reviews WHERE provider_id = ?',
        (provider_id,)
    )
    avg_rating = cursor.fetchone()['avg_rating']
    
    cursor.execute(
        'UPDATE service_providers SET rating = ? WHERE id = ?',
        (round(avg_rating, 1), provider_id)
    )
    db.commit()
    
    return jsonify({'message': 'Review submitted successfully'}), 201

@app.route('/api/reviews/provider/<int:provider_id>', methods=['GET'])
def get_provider_reviews(provider_id):
    db = get_db()
    cursor = db.cursor()
    
    cursor.execute('''
        SELECT r.*, u.name as user_name
        FROM reviews r
        JOIN users u ON r.user_id = u.id
        WHERE r.provider_id = ?
        ORDER BY r.created_at DESC
    ''', (provider_id,))
    
    reviews = cursor.fetchall()
    
    result = []
    for r in reviews:
        result.append({
            'id': r['id'],
            'userName': r['user_name'],
            'rating': r['rating'],
            'comment': r['comment'],
            'createdAt': r['created_at']
        })
    
    return jsonify(result)

if __name__ == '__main__':
    if not os.path.exists(DATABASE):
        init_db()
    app.run(debug=True, port=5000)