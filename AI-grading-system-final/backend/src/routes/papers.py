from flask import Blueprint, request, jsonify
from datetime import datetime
from src.database.mongodb import get_papers_collection, get_db

papers_bp = Blueprint('papers', __name__)

@papers_bp.route('/upload', methods=['POST'])
def upload_paper():
    try:
        # Get form data
        subject = request.form.get('subject')
        uploaded_by = request.form.get('uploadedBy', 'dev_user_123')
        paper_type = request.form.get('type', 'student_answer')
        
        if not subject:
            return jsonify({'error': 'Subject is required'}), 400
        
        # Get uploaded files
        files = []
        for key in request.files:
            file = request.files[key]
            if file and file.filename:
                try:
                    content = file.read().decode('utf-8')
                    files.append({
                        'filename': file.filename,
                        'content': content
                    })
                except UnicodeDecodeError:
                    return jsonify({'error': f'Could not read file {file.filename}. Please ensure it is a text file.'}), 400
        
        if not files:
            return jsonify({'error': 'No files uploaded'}), 400
        
        # Check if MongoDB is available
        db = get_db()
        if not db.db:
            # Return mock success for development
            return jsonify({
                'message': 'Papers uploaded successfully (development mode)',
                'papers': [{'id': f'dev_paper_{i}', 'filename': f['filename']} for i, f in enumerate(files)]
            }), 201
        
        papers = get_papers_collection()
        
        # Save each file as a separate paper
        saved_papers = []
        for file_data in files:
            paper_data = {
                'fileName': file_data['filename'],
                'subject': subject,
                'uploadedBy': uploaded_by,
                'content': file_data['content'],
                'type': paper_type,
                'createdAt': datetime.utcnow(),
                'updatedAt': datetime.utcnow()
            }
            
            result = papers.insert_one(paper_data)
            saved_papers.append({
                'id': str(result.inserted_id),
                'filename': file_data['filename']
            })
        
        return jsonify({
            'message': 'Papers uploaded successfully',
            'papers': saved_papers
        }), 201
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@papers_bp.route('/user/<user_id>', methods=['GET'])
def get_user_papers(user_id):
    try:
        # Check if MongoDB is available
        db = get_db()
        if not db.db:
            # Return mock data for development
            return jsonify({
                'papers': [
                    {
                        'id': 'dev_paper_1',
                        'fileName': 'sample_paper_1.txt',
                        'subject': 'Mathematics',
                        'type': 'student_answer',
                        'createdAt': '2024-01-15T10:00:00Z'
                    },
                    {
                        'id': 'dev_paper_2',
                        'fileName': 'sample_paper_2.txt',
                        'subject': 'Physics',
                        'type': 'questionnaire',
                        'createdAt': '2024-01-14T15:30:00Z'
                    }
                ]
            }), 200
        
        papers = get_papers_collection()
        user_papers = list(papers.find({'uploadedBy': user_id}))
        
        # Convert ObjectId to string
        for paper in user_papers:
            paper['id'] = str(paper['_id'])
            del paper['_id']
        
        return jsonify({'papers': user_papers}), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@papers_bp.route('/<paper_id>', methods=['GET'])
def get_paper(paper_id):
    try:
        # Check if MongoDB is available
        db = get_db()
        if not db.db:
            # Return mock data for development
            return jsonify({
                'paper': {
                    'id': paper_id,
                    'fileName': 'sample_paper.txt',
                    'subject': 'Mathematics',
                    'content': 'Q: What is 2+2?\n[A] 3\n[B] 4\n[C] 5\nS: B',
                    'type': 'student_answer',
                    'createdAt': '2024-01-15T10:00:00Z'
                }
            }), 200
        
        papers = get_papers_collection()
        from bson import ObjectId
        
        paper = papers.find_one({'_id': ObjectId(paper_id)})
        if not paper:
            return jsonify({'error': 'Paper not found'}), 404
        
        paper['id'] = str(paper['_id'])
        del paper['_id']
        
        return jsonify({'paper': paper}), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@papers_bp.route('/<paper_id>', methods=['DELETE'])
def delete_paper(paper_id):
    try:
        # Check if MongoDB is available
        db = get_db()
        if not db.db:
            # Return mock success for development
            return jsonify({'message': 'Paper deleted successfully (development mode)'}), 200
        
        papers = get_papers_collection()
        from bson import ObjectId
        
        result = papers.delete_one({'_id': ObjectId(paper_id)})
        if result.deleted_count == 0:
            return jsonify({'error': 'Paper not found'}), 404
        
        return jsonify({'message': 'Paper deleted successfully'}), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

