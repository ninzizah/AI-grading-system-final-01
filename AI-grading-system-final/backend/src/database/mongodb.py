import os
from pymongo import MongoClient
from pymongo.database import Database
from pymongo.collection import Collection

# MongoDB connection configuration
MONGODB_URI = os.getenv('MONGODB_URI', 'mongodb+srv://your-username:your-password@cluster0.mongodb.net/ai-grading-system?retryWrites=true&w=majority')
DATABASE_NAME = 'ai-grading-system'

class MongoDB:
    def __init__(self):
        self.client = None
        self.db = None

    def connect(self):
        try:
            self.client = MongoClient(MONGODB_URI)
            self.db = self.client[DATABASE_NAME]
            # Test the connection
            self.client.admin.command('ping')
            print('Connected to MongoDB successfully')
        except Exception as error:
            print(f'Failed to connect to MongoDB: {error}')
            # For development, we'll continue without MongoDB
            self.client = None
            self.db = None

    def get_database(self) -> Database:
        if not self.db:
            raise Exception('Database not connected. Call connect() first.')
        return self.db

    def get_collection(self, name: str) -> Collection:
        return self.get_database()[name]

    def disconnect(self):
        if self.client:
            self.client.close()
            self.client = None
            self.db = None
            print('Disconnected from MongoDB')

# Create a singleton instance
mongodb = MongoDB()

def init_db():
    """Initialize database connection"""
    mongodb.connect()

def get_db():
    """Get database instance"""
    return mongodb

# Collection helpers
def get_users_collection():
    return mongodb.get_collection('users')

def get_papers_collection():
    return mongodb.get_collection('papers')

def get_grading_results_collection():
    return mongodb.get_collection('grading_results')

def get_question_banks_collection():
    return mongodb.get_collection('question_banks')

