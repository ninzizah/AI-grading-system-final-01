from flask import Blueprint, request, jsonify
import hashlib
import jwt
import os
from datetime import datetime, timedelta
from src.database.mongodb import get_users_collection, get_db

auth_bp = Blueprint('auth', __name__)

def hash_password(password):
    """Hash password using SHA-256"""
    return hashlib.sha256(password.encode()).hexdigest()

def generate_token(user_data):
    """Generate JWT token"""
    payload = {
        'user_id': str(user_data['_id']),
        'email': user_data['email'],
        'role': user_data['role'],
        'exp': datetime.utcnow() + timedelta(days=7)
    }
    return jwt.encode(payload, os.getenv('JWT_SECRET', 'secret'), algorithm='HS256')

@auth_bp.route('/register', methods=['POST'])
def register():
    try:
        data = request.get_json()
        
        # Validate required fields
        required_fields = ['username', 'email', 'password', 'role', 'firstName', 'lastName']
        for field in required_fields:
            if field not in data:
                return jsonify({'error': f'{field} is required'}), 400
        
        # Check if MongoDB is available
        db = get_db()
        if not db.db:
            # Return mock success for development
            return jsonify({
                'message': 'User registered successfully (development mode)',
                'user': {
                    'id': 'dev_user_123',
                    'email': data['email'],
                    'role': data['role'],
                    'firstName': data['firstName'],
                    'lastName': data['lastName']
                }
            }), 201
        
        users = get_users_collection()
        
        # Check if user already exists
        existing_user = users.find_one({'email': data['email']})
        if existing_user:
            return jsonify({'error': 'User with this email already exists'}), 400
        
        # Create new user
        user_data = {
            'username': data['username'],
            'email': data['email'],
            'password': hash_password(data['password']),
            'role': data['role'],
            'firstName': data['firstName'],
            'lastName': data['lastName'],
            'createdAt': datetime.utcnow(),
            'updatedAt': datetime.utcnow()
        }
        
        result = users.insert_one(user_data)
        user_data['_id'] = result.inserted_id
        
        # Generate token
        token = generate_token(user_data)
        
        return jsonify({
            'message': 'User registered successfully',
            'token': token,
            'user': {
                'id': str(user_data['_id']),
                'email': user_data['email'],
                'role': user_data['role'],
                'firstName': user_data['firstName'],
                'lastName': user_data['lastName']
            }
        }), 201
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@auth_bp.route('/login', methods=['POST'])
def login():
    try:
        data = request.get_json()
        
        if 'email' not in data or 'password' not in data:
            return jsonify({'error': 'Email and password are required'}), 400
        
        # Check if MongoDB is available
        db = get_db()
        if not db.db:
            # Demo accounts for development (admin account hidden from frontend)
            demo_accounts = {
                'lecturer@edu.com': {
                    'password': 'lecturer123',
                    'role': 'lecturer', 
                    'firstName': 'Dr. Sarah', 
                    'lastName': 'Wilson'
                },
                'student@edu.com': {
                    'password': 'student123',
                    'role': 'student', 
                    'firstName': 'John', 
                    'lastName': 'Smith'
                },
                'admin': {
                    'password': '1212',
                    'role': 'admin', 
                    'firstName': 'System', 
                    'lastName': 'Administrator'
                }
            }
            
            # Check credentials against demo accounts
            user_account = demo_accounts.get(data['email'])
            if user_account and user_account['password'] == data['password']:
                return jsonify({
                    'message': 'Login successful (development mode)',
                    'user': {
                        'id': f"dev_{user_account['role']}_001",
                        'email': data['email'],
                        'role': user_account['role'],
                        'firstName': user_account['firstName'],
                        'lastName': user_account['lastName']
                    }
                }), 200
            else:
                return jsonify({'error': 'Invalid credentials'}), 401
        
        users = get_users_collection()
        
        # Find user by email
        user = users.find_one({'email': data['email']})
        if not user:
            return jsonify({'error': 'Invalid credentials'}), 401
        
        # Check password
        if user['password'] != hash_password(data['password']):
            return jsonify({'error': 'Invalid credentials'}), 401
        
        # Generate token
        token = generate_token(user)
        
        return jsonify({
            'message': 'Login successful',
            'token': token,
            'user': {
                'id': str(user['_id']),
                'email': user['email'],
                'role': user['role'],
                'firstName': user['firstName'],
                'lastName': user['lastName']
            }
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@auth_bp.route('/verify', methods=['POST'])
def verify_token():
    try:
        data = request.get_json()
        token = data.get('token')
        
        if not token:
            return jsonify({'error': 'Token is required'}), 400
        
        try:
            payload = jwt.decode(token, os.getenv('JWT_SECRET', 'secret'), algorithms=['HS256'])
            return jsonify({
                'valid': True,
                'user': {
                    'id': payload['user_id'],
                    'email': payload['email'],
                    'role': payload['role']
                }
            }), 200
        except jwt.ExpiredSignatureError:
            return jsonify({'error': 'Token has expired'}), 401
        except jwt.InvalidTokenError:
            return jsonify({'error': 'Invalid token'}), 401
            
    except Exception as e:
        return jsonify({'error': str(e)}), 500

