// API service for frontend-backend communication
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

class ApiService {
  private async request(endpoint: string, options: RequestInit = {}) {
    const url = `${API_BASE_URL}${endpoint}`;
    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    };

    try {
      const response = await fetch(url, config);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      return await response.json();
    } catch (error) {
      console.error('API request failed:', error);
      throw error;
    }
  }

  // Authentication
  async login(email: string, password: string) {
    return this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  }

  async register(userData: {
    username: string;
    email: string;
    password: string;
    role: string;
    firstName: string;
    lastName: string;
  }) {
    return this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
  }

  // Paper management
  async uploadPaper(formData: FormData) {
    return this.request('/papers/upload', {
      method: 'POST',
      body: formData,
      headers: {}, // Let browser set Content-Type for FormData
    });
  }

  async getPapers(userId: string) {
    return this.request(`/papers/user/${userId}`);
  }

  // Grading
  async gradePapers(paperData: {
    files: File[];
    subject: string;
    lecturerId: string;
  }) {
    const formData = new FormData();
    paperData.files.forEach((file, index) => {
      formData.append(`file_${index}`, file);
    });
    formData.append('subject', paperData.subject);
    formData.append('lecturerId', paperData.lecturerId);

    return this.request('/grading/grade', {
      method: 'POST',
      body: formData,
      headers: {}, // Let browser set Content-Type for FormData
    });
  }

  async getGradingResults(userId: string, role: string) {
    const endpoint = role === 'student' 
      ? `/grading/student/${userId}` 
      : `/grading/lecturer/${userId}`;
    return this.request(endpoint);
  }

  // Question bank
  async saveQuestionBank(questionData: {
    subject: string;
    createdBy: string;
    questions: any[];
  }) {
    return this.request('/questions/save', {
      method: 'POST',
      body: JSON.stringify(questionData),
    });
  }

  async getQuestionBanks(subject: string) {
    return this.request(`/questions/subject/${subject}`);
  }

  // Statistics
  async getStudentStatistics(studentId: string) {
    return this.request(`/statistics/student/${studentId}`);
  }

  async getLecturerStatistics(lecturerId: string) {
    return this.request(`/statistics/lecturer/${lecturerId}`);
  }

  // File processing for students
  async processQuestionnaireFiles(formData: FormData) {
    return this.request('/questions/process', {
      method: 'POST',
      body: formData,
      headers: {}, // Let browser set Content-Type for FormData
    });
  }
}

// Create a singleton instance
const apiService = new ApiService();

export default apiService;

