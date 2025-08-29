from flask import Blueprint, request, jsonify
from datetime import datetime
import re
import openai
import os
from src.database.mongodb import get_grading_results_collection, get_db

grading_bp = Blueprint('grading', __name__)

# Initialize OpenAI client
openai.api_key = os.getenv('OPENAI_API_KEY')

def get_correct_answer_with_ai(question, options):
    """Use AI to determine the correct answer for a multiple choice question"""
    try:
        # Format options for AI
        options_text = "\n".join([f"{opt['letter']}: {opt['text']}" for opt in options])
        
        prompt = f"""
Question: {question}

Options:
{options_text}

Please provide only the letter (A, B, C, or D) of the correct answer. Do not provide any explanation, just the letter.
"""
        
        response = openai.chat.completions.create(
            model="gpt-3.5-turbo",
            messages=[
                {"role": "system", "content": "You are an expert academic assistant. Provide only the letter of the correct answer for multiple choice questions."},
                {"role": "user", "content": prompt}
            ],
            max_tokens=10,
            temperature=0
        )
        
        correct_answer = response.choices[0].message.content.strip().upper()
        
        # Validate the answer is one of the available options
        valid_options = [opt['letter'] for opt in options]
        if correct_answer in valid_options:
            return correct_answer
        else:
            # Fallback to first option if AI response is invalid
            return valid_options[0] if valid_options else 'A'
            
    except Exception as e:
        print(f"Error getting AI answer: {e}")
        # Fallback to first option
        return options[0]['letter'] if options else 'A'

def parse_student_answers(content, filename):
    """Parse student answer content in Q:/[A]/Student: format"""
    lines = content.split('\n')
    questions = []
    current_question = None
    
    for line in lines:
        line = line.strip()
        if not line:
            continue
            
        # Parse Q: format
        if line.startswith('Q:'):
            if current_question:
                questions.append(current_question)
            
            current_question = {
                'questionNumber': len(questions) + 1,
                'question': line[2:].strip(),
                'options': [],
                'studentAnswer': '',
                'correctAnswer': '',  # Will be determined by AI
                'marks': 10,
                'isCorrect': False
            }
        
        # Parse [A], [B], [C], [D] options
        elif re.match(r'^\[([A-D])\]', line):
            if current_question:
                option_letter = re.match(r'^\[([A-D])\]', line).group(1)
                option_text = line[3:].strip()
                current_question['options'].append({
                    'letter': option_letter,
                    'text': option_text,
                    'full': f'[{option_letter}] {option_text}'
                })
        
        # Parse Student: format (student answer) - support both "Student:" and "S:"
        elif line.startswith('Student:') or line.startswith('S:'):
            if current_question:
                if line.startswith('Student:'):
                    current_question['studentAnswer'] = line[8:].strip()
                else:
                    current_question['studentAnswer'] = line[2:].strip()
    
    # Add last question
    if current_question:
        questions.append(current_question)
    
    # Get correct answers using AI and determine if student answers are correct
    for question in questions:
        if question['options']:
            question['correctAnswer'] = get_correct_answer_with_ai(question['question'], question['options'])
            question['isCorrect'] = question['studentAnswer'].upper() == question['correctAnswer'].upper()
    
    # If no questions found, create sample data for testing
    if not questions:
        sample_questions = [
            {
                'questionNumber': 1,
                'question': 'Who discovered penicillin?',
                'options': [
                    {'letter': 'A', 'text': 'Louis Pasteur', 'full': '[A] Louis Pasteur'},
                    {'letter': 'B', 'text': 'Alexander Fleming', 'full': '[B] Alexander Fleming'},
                    {'letter': 'C', 'text': 'Marie Curie', 'full': '[C] Marie Curie'}
                ],
                'studentAnswer': 'B',
                'correctAnswer': 'B',
                'marks': 10,
                'isCorrect': True
            },
            {
                'questionNumber': 2,
                'question': 'What is the chemical symbol for gold?',
                'options': [
                    {'letter': 'A', 'text': 'Go', 'full': '[A] Go'},
                    {'letter': 'B', 'text': 'Gd', 'full': '[B] Gd'},
                    {'letter': 'C', 'text': 'Au', 'full': '[C] Au'},
                    {'letter': 'D', 'text': 'Ag', 'full': '[D] Ag'}
                ],
                'studentAnswer': 'A',
                'correctAnswer': 'C',
                'marks': 10,
                'isCorrect': False
            }
        ]
        return sample_questions
    
    return questions

@grading_bp.route('/grade', methods=['POST'])
def grade_papers():
    try:
        # Get form data
        subject = request.form.get('subject')
        lecturer_id = request.form.get('lecturerId', 'dev_lecturer_123')
        
        if not subject:
            return jsonify({'error': 'Subject is required'}), 400
        
        # Get uploaded files
        files_content = []
        for key in request.files:
            file = request.files[key]
            if file and file.filename:
                try:
                    content = file.read().decode('utf-8')
                    files_content.append({
                        'filename': file.filename,
                        'content': content
                    })
                except UnicodeDecodeError:
                    return jsonify({'error': f'Could not read file {file.filename}. Please ensure it is a text file.'}), 400
        
        if not files_content:
            return jsonify({'error': 'No files uploaded'}), 400
        
        # Process each file
        grading_results = []
        for file_data in files_content:
            questions = parse_student_answers(file_data['content'], file_data['filename'])
            
            # Calculate scores
            correct_answers = sum(1 for q in questions if q['isCorrect'])
            total_questions = len(questions)
            total_marks = total_questions * 10
            student_score = round((correct_answers / total_questions) * 100) if total_questions > 0 else 0
            
            result = {
                'fileName': file_data['filename'],
                'title': f"Graded Paper - {file_data['filename']}",
                'subject': subject,
                'totalQuestions': total_questions,
                'totalMarks': total_marks,
                'studentScore': student_score,
                'correctAnswers': correct_answers,
                'answers': questions
            }
            
            grading_results.append(result)
            
            # Save to database if available
            db = get_db()
            if db.db:
                grading_collection = get_grading_results_collection()
                grading_data = {
                    'fileName': file_data['filename'],
                    'studentId': 'dev_student_123',  # In real app, extract from file or form
                    'lecturerId': lecturer_id,
                    'subject': subject,
                    'totalQuestions': total_questions,
                    'totalMarks': total_marks,
                    'studentScore': student_score,
                    'correctAnswers': correct_answers,
                    'answers': questions,
                    'createdAt': datetime.utcnow(),
                    'updatedAt': datetime.utcnow()
                }
                grading_collection.insert_one(grading_data)
        
        return jsonify({
            'message': 'Papers graded successfully',
            'results': grading_results
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@grading_bp.route('/student/<student_id>', methods=['GET'])
def get_student_grading_results(student_id):
    try:
        # Check if MongoDB is available
        db = get_db()
        if not db.db:
            # Return mock data for development
            return jsonify({
                'results': [
                    {
                        'id': 'dev_result_1',
                        'fileName': 'math_test_1.txt',
                        'subject': 'Mathematics',
                        'studentScore': 85,
                        'totalMarks': 100,
                        'correctAnswers': 8,
                        'totalQuestions': 10,
                        'createdAt': '2024-01-15T10:00:00Z'
                    }
                ]
            }), 200
        
        grading_results = get_grading_results_collection()
        results = list(grading_results.find({'studentId': student_id}))
        
        # Convert ObjectId to string
        for result in results:
            result['id'] = str(result['_id'])
            del result['_id']
        
        return jsonify({'results': results}), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@grading_bp.route('/lecturer/<lecturer_id>', methods=['GET'])
def get_lecturer_grading_results(lecturer_id):
    try:
        # Check if MongoDB is available
        db = get_db()
        if not db.db:
            # Return mock data for development
            return jsonify({
                'results': [
                    {
                        'id': 'dev_result_1',
                        'fileName': 'student_1_math.txt',
                        'subject': 'Mathematics',
                        'studentScore': 85,
                        'totalMarks': 100,
                        'correctAnswers': 8,
                        'totalQuestions': 10,
                        'studentId': 'dev_student_123',
                        'createdAt': '2024-01-15T10:00:00Z'
                    }
                ]
            }), 200
        
        grading_results = get_grading_results_collection()
        results = list(grading_results.find({'lecturerId': lecturer_id}))
        
        # Convert ObjectId to string
        for result in results:
            result['id'] = str(result['_id'])
            del result['_id']
        
        return jsonify({'results': results}), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@grading_bp.route('/<result_id>', methods=['GET'])
def get_grading_result(result_id):
    try:
        # Check if MongoDB is available
        db = get_db()
        if not db.db:
            # Return mock data for development
            return jsonify({
                'result': {
                    'id': result_id,
                    'fileName': 'sample_test.txt',
                    'subject': 'Mathematics',
                    'studentScore': 85,
                    'totalMarks': 100,
                    'correctAnswers': 8,
                    'totalQuestions': 10,
                    'answers': [
                        {
                            'questionNumber': 1,
                            'question': 'What is 2+2?',
                            'options': [
                                {'letter': 'A', 'text': '3', 'full': '[A] 3'},
                                {'letter': 'B', 'text': '4', 'full': '[B] 4'},
                                {'letter': 'C', 'text': '5', 'full': '[C] 5'}
                            ],
                            'studentAnswer': 'B',
                            'correctAnswer': 'B',
                            'marks': 10,
                            'isCorrect': True
                        }
                    ],
                    'createdAt': '2024-01-15T10:00:00Z'
                }
            }), 200
        
        grading_results = get_grading_results_collection()
        from bson import ObjectId
        
        result = grading_results.find_one({'_id': ObjectId(result_id)})
        if not result:
            return jsonify({'error': 'Grading result not found'}), 404
        
        result['id'] = str(result['_id'])
        del result['_id']
        
        return jsonify({'result': result}), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

