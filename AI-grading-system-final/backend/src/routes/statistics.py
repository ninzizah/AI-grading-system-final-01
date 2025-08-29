from flask import Blueprint, jsonify
from src.database.mongodb import get_grading_results_collection, get_db

statistics_bp = Blueprint('statistics', __name__)

@statistics_bp.route('/student/<student_id>', methods=['GET'])
def get_student_statistics(student_id):
    try:
        # Check if MongoDB is available
        db = get_db()
        if not db.db:
            # Return mock data for development
            return jsonify({
                'statistics': {
                    'totalTests': 12,
                    'averageScore': 85.5,
                    'totalMarks': 1200,
                    'totalCorrectAnswers': 102,
                    'subjectBreakdown': [
                        {'subject': 'Mathematics', 'averageScore': 88, 'testsCount': 5},
                        {'subject': 'Physics', 'averageScore': 82, 'testsCount': 4},
                        {'subject': 'Chemistry', 'averageScore': 86, 'testsCount': 3}
                    ],
                    'recentTests': [
                        {
                            'subject': 'Mathematics',
                            'score': 85,
                            'date': '2024-01-15',
                            'status': 'Completed'
                        },
                        {
                            'subject': 'Physics',
                            'score': 92,
                            'date': '2024-01-14',
                            'status': 'Completed'
                        }
                    ]
                }
            }), 200
        
        grading_results = get_grading_results_collection()
        
        # Aggregate statistics
        pipeline = [
            {'$match': {'studentId': student_id}},
            {
                '$group': {
                    '_id': None,
                    'totalTests': {'$sum': 1},
                    'averageScore': {'$avg': '$studentScore'},
                    'totalMarks': {'$sum': '$totalMarks'},
                    'totalCorrectAnswers': {'$sum': '$correctAnswers'}
                }
            }
        ]
        
        stats_result = list(grading_results.aggregate(pipeline))
        stats = stats_result[0] if stats_result else {
            'totalTests': 0,
            'averageScore': 0,
            'totalMarks': 0,
            'totalCorrectAnswers': 0
        }
        
        # Subject breakdown
        subject_pipeline = [
            {'$match': {'studentId': student_id}},
            {
                '$group': {
                    '_id': '$subject',
                    'averageScore': {'$avg': '$studentScore'},
                    'testsCount': {'$sum': 1}
                }
            }
        ]
        
        subject_stats = list(grading_results.aggregate(subject_pipeline))
        subject_breakdown = [
            {
                'subject': stat['_id'],
                'averageScore': round(stat['averageScore'], 1),
                'testsCount': stat['testsCount']
            }
            for stat in subject_stats
        ]
        
        # Recent tests
        recent_tests = list(grading_results.find(
            {'studentId': student_id}
        ).sort('createdAt', -1).limit(5))
        
        recent_tests_formatted = [
            {
                'subject': test['subject'],
                'score': test['studentScore'],
                'date': test['createdAt'].strftime('%Y-%m-%d') if 'createdAt' in test else '2024-01-15',
                'status': 'Completed'
            }
            for test in recent_tests
        ]
        
        return jsonify({
            'statistics': {
                'totalTests': stats['totalTests'],
                'averageScore': round(stats['averageScore'], 1) if stats['averageScore'] else 0,
                'totalMarks': stats['totalMarks'],
                'totalCorrectAnswers': stats['totalCorrectAnswers'],
                'subjectBreakdown': subject_breakdown,
                'recentTests': recent_tests_formatted
            }
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@statistics_bp.route('/lecturer/<lecturer_id>', methods=['GET'])
def get_lecturer_statistics(lecturer_id):
    try:
        # Check if MongoDB is available
        db = get_db()
        if not db.db:
            # Return mock data for development
            return jsonify({
                'statistics': {
                    'totalPapersGraded': 124,
                    'totalStudents': 45,
                    'averageScore': 78.5,
                    'subjectBreakdown': [
                        {'subject': 'Mathematics', 'averageScore': 82, 'papersCount': 45},
                        {'subject': 'Physics', 'averageScore': 75, 'papersCount': 38},
                        {'subject': 'Chemistry', 'averageScore': 79, 'papersCount': 41}
                    ],
                    'recentGradings': [
                        {
                            'studentName': 'John Doe',
                            'subject': 'Mathematics',
                            'score': 85,
                            'date': '2024-01-15'
                        },
                        {
                            'studentName': 'Jane Smith',
                            'subject': 'Physics',
                            'score': 92,
                            'date': '2024-01-14'
                        }
                    ]
                }
            }), 200
        
        grading_results = get_grading_results_collection()
        
        # Aggregate statistics
        pipeline = [
            {'$match': {'lecturerId': lecturer_id}},
            {
                '$group': {
                    '_id': None,
                    'totalPapersGraded': {'$sum': 1},
                    'averageScore': {'$avg': '$studentScore'},
                    'uniqueStudents': {'$addToSet': '$studentId'}
                }
            },
            {
                '$project': {
                    'totalPapersGraded': 1,
                    'averageScore': 1,
                    'totalStudents': {'$size': '$uniqueStudents'}
                }
            }
        ]
        
        stats_result = list(grading_results.aggregate(pipeline))
        stats = stats_result[0] if stats_result else {
            'totalPapersGraded': 0,
            'averageScore': 0,
            'totalStudents': 0
        }
        
        # Subject breakdown
        subject_pipeline = [
            {'$match': {'lecturerId': lecturer_id}},
            {
                '$group': {
                    '_id': '$subject',
                    'averageScore': {'$avg': '$studentScore'},
                    'papersCount': {'$sum': 1}
                }
            }
        ]
        
        subject_stats = list(grading_results.aggregate(subject_pipeline))
        subject_breakdown = [
            {
                'subject': stat['_id'],
                'averageScore': round(stat['averageScore'], 1),
                'papersCount': stat['papersCount']
            }
            for stat in subject_stats
        ]
        
        # Recent gradings
        recent_gradings = list(grading_results.find(
            {'lecturerId': lecturer_id}
        ).sort('createdAt', -1).limit(5))
        
        recent_gradings_formatted = [
            {
                'studentName': f"Student {grading['studentId'][-3:]}",  # Mock student name
                'subject': grading['subject'],
                'score': grading['studentScore'],
                'date': grading['createdAt'].strftime('%Y-%m-%d') if 'createdAt' in grading else '2024-01-15'
            }
            for grading in recent_gradings
        ]
        
        return jsonify({
            'statistics': {
                'totalPapersGraded': stats['totalPapersGraded'],
                'totalStudents': stats['totalStudents'],
                'averageScore': round(stats['averageScore'], 1) if stats['averageScore'] else 0,
                'subjectBreakdown': subject_breakdown,
                'recentGradings': recent_gradings_formatted
            }
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@statistics_bp.route('/overview', methods=['GET'])
def get_system_overview():
    try:
        # Check if MongoDB is available
        db = get_db()
        if not db.db:
            # Return mock data for development
            return jsonify({
                'overview': {
                    'totalUsers': 150,
                    'totalPapers': 1250,
                    'totalGradings': 890,
                    'averageSystemScore': 79.2,
                    'topSubjects': [
                        {'subject': 'Mathematics', 'popularity': 45},
                        {'subject': 'Physics', 'popularity': 38},
                        {'subject': 'Chemistry', 'popularity': 32}
                    ]
                }
            }), 200
        
        # In a real implementation, you would aggregate data from multiple collections
        # For now, return basic statistics
        grading_results = get_grading_results_collection()
        
        total_gradings = grading_results.count_documents({})
        
        # Average score across all gradings
        avg_pipeline = [
            {
                '$group': {
                    '_id': None,
                    'averageScore': {'$avg': '$studentScore'}
                }
            }
        ]
        
        avg_result = list(grading_results.aggregate(avg_pipeline))
        average_score = avg_result[0]['averageScore'] if avg_result else 0
        
        # Top subjects by number of gradings
        subject_pipeline = [
            {
                '$group': {
                    '_id': '$subject',
                    'count': {'$sum': 1}
                }
            },
            {'$sort': {'count': -1}},
            {'$limit': 5}
        ]
        
        subject_stats = list(grading_results.aggregate(subject_pipeline))
        top_subjects = [
            {
                'subject': stat['_id'],
                'popularity': stat['count']
            }
            for stat in subject_stats
        ]
        
        return jsonify({
            'overview': {
                'totalUsers': 150,  # Would come from users collection
                'totalPapers': 1250,  # Would come from papers collection
                'totalGradings': total_gradings,
                'averageSystemScore': round(average_score, 1),
                'topSubjects': top_subjects
            }
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

