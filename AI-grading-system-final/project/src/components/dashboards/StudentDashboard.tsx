import React, { useState } from 'react';
import { BookOpen, CheckCircle, Clock, TrendingUp, Upload, FileText, Brain, Download } from 'lucide-react';

interface Question {
  questionNumber: number;
  question: string;
  options: Array<{
    letter: string;
    text: string;
    full: string;
  }>;
  correctAnswer: string;
  explanation: string;
}

interface QuestionnaireResult {
  fileName: string;
  totalQuestions: number;
  subject: string;
  questions: Question[];
}

export default function StudentDashboard() {
  const [activeTab, setActiveTab] = useState('overview');
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [selectedResult, setSelectedResult] = useState<QuestionnaireResult | null>(null);
  const [selectedSubject, setSelectedSubject] = useState('');
  const [fileContents, setFileContents] = useState<string[]>([]);

  const stats = [
    { label: 'Completed Tests', value: '12', icon: CheckCircle, color: 'bg-green-500' },
    { label: 'Average Score', value: '85%', icon: TrendingUp, color: 'bg-blue-500' },
    { label: 'Pending Tests', value: '3', icon: Clock, color: 'bg-orange-500' },
    { label: 'Study Sessions', value: '24', icon: BookOpen, color: 'bg-purple-500' }
  ];

  const recentTests = [
    { id: 1, subject: 'Mathematics', score: '85%', date: '2024-01-15', status: 'Completed' },
    { id: 2, subject: 'Physics', score: '92%', date: '2024-01-14', status: 'Completed' },
    { id: 3, subject: 'Chemistry', score: '78%', date: '2024-01-13', status: 'Completed' }
  ];

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    setUploadedFiles(files);
    
    // Read file contents
    const contents: string[] = [];
    for (const file of files) {
      try {
        const text = await file.text();
        contents.push(text);
      } catch (error) {
        console.error('Error reading file:', error);
        contents.push('');
      }
    }
    setFileContents(contents);
  };

  const parseQuestionnaire = (content: string, fileName: string): Question[] => {
    const lines = content.split('\n').filter(line => line.trim());
    const questions: Question[] = [];
    let currentQuestion: Partial<Question> | null = null;
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      
      // Parse Q: format
      if (line.startsWith('Q:')) {
        if (currentQuestion && currentQuestion.question) {
          questions.push(currentQuestion as Question);
        }
        
        currentQuestion = {
          questionNumber: questions.length + 1,
          question: line.substring(2).trim(),
          options: [],
          correctAnswer: 'B', // Default correct answer for demo
          explanation: `This is the correct answer explanation for: ${line.substring(2, 50).trim()}...`
        };
      }
      // Parse [A], [B], [C], [D] options
      else if (line.match(/^\[([A-D])\]/)) {
        if (currentQuestion) {
          const optionLetter = line.match(/^\[([A-D])\]/)![1];
          const optionText = line.substring(3).trim();
          currentQuestion.options!.push({
            letter: optionLetter,
            text: optionText,
            full: `[${optionLetter}] ${optionText}`
          });
        }
      }
    }
    
    // Add last question
    if (currentQuestion && currentQuestion.question) {
      questions.push(currentQuestion as Question);
    }
    
    // If no questions found, create sample data
    if (questions.length === 0) {
      const sampleQuestions = [
        {
          question: "Who discovered penicillin?",
          options: [
            { letter: 'A', text: 'Louis Pasteur', full: '[A] Louis Pasteur' },
            { letter: 'B', text: 'Alexander Fleming', full: '[B] Alexander Fleming' },
            { letter: 'C', text: 'Marie Curie', full: '[C] Marie Curie' }
          ],
          correctAnswer: 'B',
          explanation: 'Alexander Fleming discovered penicillin in 1928, which revolutionized medicine and saved countless lives.'
        },
        {
          question: "What is the chemical symbol for gold?",
          options: [
            { letter: 'A', text: 'Go', full: '[A] Go' },
            { letter: 'B', text: 'Gd', full: '[B] Gd' },
            { letter: 'C', text: 'Au', full: '[C] Au' },
            { letter: 'D', text: 'Ag', full: '[D] Ag' }
          ],
          correctAnswer: 'C',
          explanation: 'The chemical symbol for gold is Au, derived from the Latin word "aurum" meaning gold.'
        },
        {
          question: "Which planet is closest to the Sun?",
          options: [
            { letter: 'A', text: 'Venus', full: '[A] Venus' },
            { letter: 'B', text: 'Mercury', full: '[B] Mercury' },
            { letter: 'C', text: 'Earth', full: '[C] Earth' },
            { letter: 'D', text: 'Mars', full: '[D] Mars' }
          ],
          correctAnswer: 'B',
          explanation: 'Mercury is the closest planet to the Sun, with an average distance of about 58 million kilometers.'
        }
      ];
      
      return sampleQuestions.map((q, index) => ({
        questionNumber: index + 1,
        question: q.question,
        options: q.options,
        correctAnswer: q.correctAnswer,
        explanation: q.explanation
      }));
    }
    
    return questions;
  };

  const handleProcessFiles = async () => {
    if (uploadedFiles.length === 0) {
      alert('Please select files to upload first');
      return;
    }
    
    if (!selectedSubject) {
      alert('Please select a subject first');
      return;
    }
    
    setIsProcessing(true);
    setSelectedResult(null);
    
    try {
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      // Process actual file content
      const content = fileContents[0] || '';
      const fileName = uploadedFiles[0]?.name || 'Questionnaire';
      const questions = parseQuestionnaire(content, fileName);
      
      const generatedAnswers: QuestionnaireResult = {
        fileName: fileName,
        totalQuestions: questions.length,
        subject: selectedSubject,
        questions: questions
      };
      
      setSelectedResult(generatedAnswers);
      setUploadedFiles([]);
      setFileContents([]);
    } catch (error) {
      alert('Error processing files. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  const generateStudentQuestionSheet = (result: QuestionnaireResult) => {
    let questionSheet = `Student Question Sheet - ${result.subject}\n`;
    questionSheet += `Total Questions: ${result.totalQuestions}\n\n`;
    
    result.questions.forEach((question, index) => {
      questionSheet += `Q: ${question.question}\n`;
      question.options.forEach(option => {
        questionSheet += `${option.full}\n`;
      });
      questionSheet += '\n';
    });
    
    return questionSheet;
  };

  const generateStudentAnswerSheet = (result: QuestionnaireResult) => {
    let answerSheet = `Student Answer Sheet - ${result.subject}\n`;
    answerSheet += `Total Questions: ${result.totalQuestions}\n\n`;
    
    result.questions.forEach((question, index) => {
      answerSheet += `Q: ${question.question}\n`;
      question.options.forEach(option => {
        answerSheet += `${option.full}\n`;
      });
      answerSheet += `Answer: ${question.correctAnswer}\n\n`;
    });
    
    return answerSheet;
  };

  const downloadQuestionSheet = (result: QuestionnaireResult) => {
    const content = generateStudentQuestionSheet(result);
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `question_sheet_${result.fileName}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const downloadAnswerSheet = (result: QuestionnaireResult) => {
    const content = generateStudentAnswerSheet(result);
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `answer_sheet_${result.fileName}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Student Dashboard</h1>
        <p className="text-gray-600">Practice tests and view your academic progress</p>
      </div>

      {/* Navigation Tabs */}
      <div className="mb-8">
        <nav className="flex space-x-8">
          {[
            { id: 'overview', label: 'Overview' },
            { id: 'practice', label: 'Practice Tests' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`py-2 px-1 border-b-2 font-medium text-sm transition-colors ${
                activeTab === tab.id
                  ? 'border-green-500 text-green-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {activeTab === 'overview' && (
        <div className="space-y-8">
          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {stats.map((stat, index) => (
              <div key={index} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <div className="flex items-center">
                  <div className={`${stat.color} rounded-lg p-3`}>
                    <stat.icon className="w-6 h-6 text-white" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">{stat.label}</p>
                    <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Recent Test Results */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-medium text-gray-900">Recent Test Results</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Subject</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Score</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {recentTests.map((test) => (
                    <tr key={test.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{test.subject}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">
                          {test.score}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{test.date}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                          {test.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'practice' && (
        <div className="space-y-6">
          {/* Upload Questionnaire Files */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8">
            <div className="flex items-center mb-6">
              <FileText className="w-8 h-8 text-green-600 mr-3" />
              <h2 className="text-2xl font-bold text-gray-900">Upload Questionnaire Files</h2>
            </div>
            
            {/* File Upload Area */}
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-12 text-center hover:border-green-400 transition-colors">
              <Upload className="mx-auto h-16 w-16 text-gray-400 mb-6" />
              <p className="text-lg text-gray-600 mb-2">Drop your questionnaire files here</p>
              <p className="text-sm text-gray-500 mb-6">Supports PDF, DOC, DOCX, and TXT files</p>
              <input 
                type="file" 
                className="hidden" 
                id="questionnaire-files" 
                accept=".pdf,.doc,.docx,.txt" 
                multiple 
                onChange={handleFileUpload}
              />
              <label htmlFor="questionnaire-files" className="cursor-pointer bg-green-600 text-white px-6 py-3 rounded-lg text-lg font-medium hover:bg-green-700 transition-colors">
                Choose Files
              </label>
            </div>
            
            {/* Display Selected Files */}
            {uploadedFiles.length > 0 && (
              <div className="mt-6">
                {/* Subject Selection */}
                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Select Subject</label>
                  <select 
                    value={selectedSubject}
                    onChange={(e) => setSelectedSubject(e.target.value)}
                    className="w-full max-w-xs px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                  >
                    <option value="">Choose Subject...</option>
                    <option value="Mathematics">Mathematics</option>
                    <option value="Physics">Physics</option>
                    <option value="Chemistry">Chemistry</option>
                    <option value="Biology">Biology</option>
                    <option value="English">English</option>
                    <option value="History">History</option>
                    <option value="Geography">Geography</option>
                    <option value="Computer Science">Computer Science</option>
                    <option value="General Knowledge">General Knowledge</option>
                  </select>
                </div>
                
                <h3 className="text-lg font-medium text-gray-900 mb-4">Selected Files:</h3>
                <div className="space-y-2">
                  {uploadedFiles.map((file, index) => (
                    <div key={index} className="flex items-center justify-between bg-gray-50 p-3 rounded-lg">
                      <div className="flex items-center">
                        <FileText className="w-5 h-5 text-gray-400 mr-3" />
                        <span className="text-sm font-medium text-gray-700">{file.name}</span>
                        <span className="text-xs text-gray-500 ml-2">({(file.size / 1024).toFixed(1)} KB)</span>
                      </div>
                      <button
                        onClick={() => setUploadedFiles(files => files.filter((_, i) => i !== index))}
                        className="text-red-600 hover:text-red-800 text-sm"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
                
                {/* Process Files Button */}
                <div className="mt-6 text-center">
                  <button
                    onClick={handleProcessFiles}
                    disabled={isProcessing}
                    className="bg-green-600 text-white px-8 py-3 rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                  >
                    {isProcessing ? (
                      <div className="flex items-center">
                        <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-3"></div>
                        Processing Files...
                      </div>
                    ) : (
                      <div className="flex items-center">
                        <Brain className="w-5 h-5 mr-2" />
                        Generate AI Answers
                      </div>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Generated Questions and Answers - Student View */}
          {selectedResult && (
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h3 className="text-lg font-medium text-gray-900">Generated Questions & Answers</h3>
                  <p className="text-sm text-gray-500">Subject: {selectedResult.subject}</p>
                  <p className="text-sm text-gray-500">File: {selectedResult.fileName}</p>
                  <p className="text-sm text-gray-500">Total Questions: {selectedResult.totalQuestions}</p>
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={() => downloadQuestionSheet(selectedResult)}
                    className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700 flex items-center"
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Download Questions
                  </button>
                  <button
                    onClick={() => downloadAnswerSheet(selectedResult)}
                    className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-green-700 flex items-center"
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Download Answers
                  </button>
                </div>
              </div>
              
              {/* Questions and Answers Display */}
              <div className="space-y-6">
                {selectedResult.questions.map((question, idx) => (
                  <div key={idx} className="border rounded-lg p-4">
                    <div className="mb-3">
                      <p className="font-medium text-gray-800">
                        Q: {question.question}
                      </p>
                    </div>
                    
                    {/* Options */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mb-4">
                      {question.options.map((option, optIdx) => (
                        <div key={optIdx} className="text-sm p-2 rounded bg-gray-50">
                          {option.full}
                        </div>
                      ))}
                    </div>
                    
                    {/* Answer */}
                    <div className="bg-green-50 border-l-4 border-green-500 p-3 rounded">
                      <div className="flex items-center mb-2">
                        <CheckCircle className="w-5 h-5 text-green-600 mr-2" />
                        <span className="font-medium text-green-800">Answer: {question.correctAnswer}</span>
                      </div>
                      <p className="text-sm text-green-700">{question.explanation}</p>
                    </div>
                  </div>
                ))}
              </div>
              
              {/* Format Information */}
              <div className="mt-6 p-4 bg-blue-50 rounded-lg">
                <h4 className="font-medium text-blue-900 mb-2">Student Copy Format:</h4>
                <div className="text-sm text-blue-800 space-y-1">
                  <p><strong>Question Sheet:</strong> Contains only questions and options for students to answer</p>
                  <p><strong>Answer Sheet:</strong> Contains questions, options, and correct answers with explanations</p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'results' && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-medium text-gray-900">My Test Results</h3>
          </div>
          <div className="p-6">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Test Name</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Subject</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Score</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Grade</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {[
                    { name: 'Midterm Exam', subject: 'Mathematics', score: 85, grade: 'A', date: '2024-01-15' },
                    { name: 'Quiz 3', subject: 'Physics', score: 92, grade: 'A+', date: '2024-01-14' },
                    { name: 'Assignment 2', subject: 'Chemistry', score: 78, grade: 'B+', date: '2024-01-13' }
                  ].map((result, index) => (
                    <tr key={index} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{result.name}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{result.subject}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{result.score}%</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          result.grade.includes('A') ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                        }`}>
                          {result.grade}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{result.date}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

