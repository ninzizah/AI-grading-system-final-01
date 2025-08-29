from flask import Blueprint, request, jsonify
from src.database.mongodb import get_users_collection, get_db
from bson.objectid import ObjectId
from datetime import datetime
import hashlib

admin_bp = Blueprint('admin', __name__)

def hash_password(password):
    """Hash password using SHA-256"""
    return hashlib.sha256(password.encode()).hexdigest()

@admin_bp.route('/users', methods=['GET'])
def get_all_users():
    """Get all users for admin dashboard"""
    try:
        users = get_users_collection()
        
        if not users:
            # Return mock users for development mode
            mock_users = [
                {
                    'id': 'user_001',
                    'email': 'lecturer@edu.com',
                    'role': 'lecturer',
                    'firstName': 'Dr. Sarah',
                    'lastName': 'Wilson',
                    'createdAt': '2024-01-15'
                },
                {
                    'id': 'user_002',
                    'email': 'student@edu.com',
                    'role': 'student',
                    'firstName': 'John',
                    'lastName': 'Smith',
                    'createdAt': '2024-01-14'
                }
            ]
            return jsonify({'users': mock_users}), 200
        
        # Get all users from database
        user_list = []
        for user in users.find({}):
            user_list.append({
                'id': str(user['_id']),
                'email': user['email'],
                'role': user['role'],
                'firstName': user['firstName'],
                'lastName': user['lastName'],
                'createdAt': user['createdAt'].strftime('%Y-%m-%d') if 'createdAt' in user else 'Unknown'
            })
        
        return jsonify({'users': user_list}), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@admin_bp.route('/users/<user_id>', methods=['PUT'])
def update_user(user_id):
    """Update user information"""
    try:
        data = request.get_json()
        users = get_users_collection()
        
        if not users:
            return jsonify({'error': 'Database not connected - running in development mode'}), 400
        
        # Remove _id from data if present
        data.pop('_id', None)
        data.pop('id', None)
        
        # Add updated timestamp
        data['updatedAt'] = datetime.utcnow()
        
        # If password is being updated, hash it
        if 'password' in data:
            data['password'] = hash_password(data['password'])
        
        result = users.update_one(
            {'_id': ObjectId(user_id)},
            {'$set': data}
        )
        
        if result.matched_count == 0:
            return jsonify({'error': 'User not found'}), 404
        
        return jsonify({'message': 'User updated successfully'}), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@admin_bp.route('/users/<user_id>', methods=['DELETE'])
def delete_user(user_id):
    """Delete a user"""
    try:
        users = get_users_collection()
        
        if not users:
            return jsonify({'error': 'Database not connected - running in development mode'}), 400
        
        result = users.delete_one({'_id': ObjectId(user_id)})
        
        if result.deleted_count == 0:
            return jsonify({'error': 'User not found'}), 404
        
        return jsonify({'message': 'User deleted successfully'}), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@admin_bp.route('/system-settings', methods=['GET'])
def get_system_settings():
    """Get system settings"""
    try:
        db = get_db()
        
        if not db.db:
            # Return mock settings for development mode
            mock_settings = {
                'jwtTokenExpiry': '7 days',
                'passwordPolicy': {
                    'minLength': 6,
                    'requireUppercase': False,
                    'requireNumbers': False,
                    'requireSpecialChars': False
                },
                'systemSettings': {
                    'autoGrading': True,
                    'fileUploadMaxSize': '10MB',
                    'allowedFileTypes': ['pdf', 'doc', 'docx', 'txt']
                }
            }
            return jsonify(mock_settings), 200
        
        settings_collection = db.db.system_settings
        settings = settings_collection.find_one({'type': 'global'})
        
        if not settings:
            # Create default settings
            default_settings = {
                'type': 'global',
                'jwtTokenExpiry': '7 days',
                'passwordPolicy': {
                    'minLength': 6,
                    'requireUppercase': False,
                    'requireNumbers': False,
                    'requireSpecialChars': False
                },
                'systemSettings': {
                    'autoGrading': True,
                    'fileUploadMaxSize': '10MB',
                    'allowedFileTypes': ['pdf', 'doc', 'docx', 'txt']
                },
                'createdAt': datetime.utcnow(),
                'updatedAt': datetime.utcnow()
            }
            settings_collection.insert_one(default_settings)
            settings = default_settings
        
        # Remove MongoDB-specific fields
        settings.pop('_id', None)
        settings.pop('type', None)
        
        return jsonify(settings), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@admin_bp.route('/system-settings', methods=['PUT'])
def update_system_settings():
    """Update system settings"""
    try:
        data = request.get_json()
        db = get_db()
        
        if not db.db:
            return jsonify({'error': 'Database not connected - running in development mode'}), 400
        
        settings_collection = db.db.system_settings
        
        # Add updated timestamp
        data['updatedAt'] = datetime.utcnow()
        
        result = settings_collection.update_one(
            {'type': 'global'},
            {'$set': data},
            upsert=True
        )
        
        return jsonify({'message': 'System settings updated successfully'}), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@admin_bp.route('/statistics', methods=['GET'])
def get_admin_statistics():
    """Get system statistics for admin dashboard"""
    try:
        db = get_db()
        
        if not db.db:
            # Return mock statistics for development mode
            mock_stats = {
                'totalUsers': 150,
                'totalPapers': 1250,
                'totalGradings': 890,
                'averageSystemScore': 79.2,
                'topSubjects': [
                    {'subject': 'Mathematics', 'popularity': 45},
                    {'subject': 'Physics', 'popularity': 38},
                    {'subject': 'Chemistry', 'popularity': 32},
                    {'subject': 'Biology', 'popularity': 28},
                    {'subject': 'Computer Science', 'popularity': 25}
                ]
            }
            return jsonify(mock_stats), 200
        
        users_collection = get_users_collection()
        papers_collection = db.db.papers
        gradings_collection = db.db.gradings
        
        # Count users
        total_users = users_collection.count_documents({}) if users_collection else 0
        
        # Count papers
        total_papers = papers_collection.count_documents({}) if papers_collection else 0
        
        # Count gradings
        total_gradings = gradings_collection.count_documents({}) if gradings_collection else 0
        
        # Calculate average score (mock for now)
        average_score = 79.2
        
        # Get top subjects (mock for now)
        top_subjects = [
            {'subject': 'Mathematics', 'popularity': 45},
            {'subject': 'Physics', 'popularity': 38},
            {'subject': 'Chemistry', 'popularity': 32},
            {'subject': 'Biology', 'popularity': 28},
            {'subject': 'Computer Science', 'popularity': 25}
        ]
        
        stats = {
            'totalUsers': total_users,
            'totalPapers': total_papers,
            'totalGradings': total_gradings,
            'averageSystemScore': average_score,
            'topSubjects': top_subjects
        }
        
        return jsonify(stats), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

