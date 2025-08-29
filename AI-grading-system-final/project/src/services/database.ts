import { MongoClient, Db, Collection } from 'mongodb';

// MongoDB connection configuration
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://your-username:your-password@cluster0.mongodb.net/ai-grading-system?retryWrites=true&w=majority';
const DATABASE_NAME = 'ai-grading-system';

class DatabaseService {
  private client: MongoClient | null = null;
  private db: Db | null = null;

  async connect(): Promise<void> {
    try {
      this.client = new MongoClient(MONGODB_URI);
      await this.client.connect();
      this.db = this.client.db(DATABASE_NAME);
      console.log('Connected to MongoDB successfully');
    } catch (error) {
      console.error('Failed to connect to MongoDB:', error);
      throw error;
    }
  }

  async disconnect(): Promise<void> {
    if (this.client) {
      await this.client.close();
      this.client = null;
      this.db = null;
      console.log('Disconnected from MongoDB');
    }
  }

  getDatabase(): Db {
    if (!this.db) {
      throw new Error('Database not connected. Call connect() first.');
    }
    return this.db;
  }

  getCollection(name: string): Collection {
    return this.getDatabase().collection(name);
  }

  // User management
  async createUser(userData: {
    username: string;
    email: string;
    password: string;
    role: 'student' | 'lecturer' | 'admin';
    firstName: string;
    lastName: string;
  }) {
    const users = this.getCollection('users');
    const result = await users.insertOne({
      ...userData,
      createdAt: new Date(),
      updatedAt: new Date()
    });
    return result;
  }

  async findUserByEmail(email: string) {
    const users = this.getCollection('users');
    return await users.findOne({ email });
  }

  async findUserById(id: string) {
    const users = this.getCollection('users');
    return await users.findOne({ _id: id });
  }

  // Paper management
  async savePaper(paperData: {
    fileName: string;
    subject: string;
    uploadedBy: string;
    content: string;
    type: 'student_answer' | 'questionnaire';
  }) {
    const papers = this.getCollection('papers');
    const result = await papers.insertOne({
      ...paperData,
      createdAt: new Date(),
      updatedAt: new Date()
    });
    return result;
  }

  async getPapersByUser(userId: string) {
    const papers = this.getCollection('papers');
    return await papers.find({ uploadedBy: userId }).toArray();
  }

  // Grading results management
  async saveGradingResult(gradingData: {
    paperId: string;
    studentId: string;
    lecturerId: string;
    subject: string;
    totalQuestions: number;
    totalMarks: number;
    studentScore: number;
    correctAnswers: number;
    answers: Array<{
      questionNumber: number;
      question: string;
      options: Array<{
        letter: string;
        text: string;
        full: string;
      }>;
      studentAnswer: string;
      correctAnswer: string;
      marks: number;
      isCorrect: boolean;
    }>;
  }) {
    const gradingResults = this.getCollection('grading_results');
    const result = await gradingResults.insertOne({
      ...gradingData,
      createdAt: new Date(),
      updatedAt: new Date()
    });
    return result;
  }

  async getGradingResultsByStudent(studentId: string) {
    const gradingResults = this.getCollection('grading_results');
    return await gradingResults.find({ studentId }).toArray();
  }

  async getGradingResultsByLecturer(lecturerId: string) {
    const gradingResults = this.getCollection('grading_results');
    return await gradingResults.find({ lecturerId }).toArray();
  }

  // Question bank management
  async saveQuestionBank(questionData: {
    subject: string;
    createdBy: string;
    questions: Array<{
      questionNumber: number;
      question: string;
      options: Array<{
        letter: string;
        text: string;
        full: string;
      }>;
      correctAnswer: string;
      explanation: string;
      marks: number;
    }>;
  }) {
    const questionBanks = this.getCollection('question_banks');
    const result = await questionBanks.insertOne({
      ...questionData,
      createdAt: new Date(),
      updatedAt: new Date()
    });
    return result;
  }

  async getQuestionBanksBySubject(subject: string) {
    const questionBanks = this.getCollection('question_banks');
    return await questionBanks.find({ subject }).toArray();
  }

  // Statistics and analytics
  async getStudentStatistics(studentId: string) {
    const gradingResults = this.getCollection('grading_results');
    const pipeline = [
      { $match: { studentId } },
      {
        $group: {
          _id: null,
          totalTests: { $sum: 1 },
          averageScore: { $avg: '$studentScore' },
          totalMarks: { $sum: '$totalMarks' },
          totalCorrectAnswers: { $sum: '$correctAnswers' }
        }
      }
    ];
    const result = await gradingResults.aggregate(pipeline).toArray();
    return result[0] || {
      totalTests: 0,
      averageScore: 0,
      totalMarks: 0,
      totalCorrectAnswers: 0
    };
  }

  async getLecturerStatistics(lecturerId: string) {
    const gradingResults = this.getCollection('grading_results');
    const pipeline = [
      { $match: { lecturerId } },
      {
        $group: {
          _id: null,
          totalPapersGraded: { $sum: 1 },
          averageScore: { $avg: '$studentScore' },
          totalStudents: { $addToSet: '$studentId' }
        }
      },
      {
        $project: {
          totalPapersGraded: 1,
          averageScore: 1,
          totalStudents: { $size: '$totalStudents' }
        }
      }
    ];
    const result = await gradingResults.aggregate(pipeline).toArray();
    return result[0] || {
      totalPapersGraded: 0,
      averageScore: 0,
      totalStudents: 0
    };
  }
}

// Create a singleton instance
const databaseService = new DatabaseService();

export default databaseService;

