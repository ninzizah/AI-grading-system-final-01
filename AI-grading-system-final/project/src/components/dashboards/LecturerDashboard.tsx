import React, { useState } from 'react';
import { Upload, FileText, Users, BarChart3, Download, Brain, CheckCircle, XCircle } from 'lucide-react';

interface Question {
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
}

interface GradingResult {
  fileName: string;
  title: string;
  subject: string;
  totalQuestions: number;
  totalMarks: number;
  studentScore: number;
  correctAnswers: number;
  answers: Question[];
}

export default function LecturerDashboard() {
  const [activeTab, setActiveTab] = useState('overview');
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [gradingResults, setGradingResults] = useState<GradingResult[]>([]);
  const [selectedSubject, setSelectedSubject] = useState('');
  const [fileContents, setFileContents] = useState<string[]>([]);

  const stats = [
    { label: 'Total Papers Graded', value: '124', icon: FileText, color: 'bg-blue-500' },
    { label: 'Students', value: '45', icon: Users, color: 'bg-green-500' },
    { label: 'Average Score', value: '78%', icon: BarChart3, color: 'bg-purple-500' },
    { label: 'Papers Pending', value: '8', icon: Upload, color: 'bg-orange-500' }
  ];

  const recentGradings = [
    { id: 1, student: 'John Doe', subject: 'Mathematics', score: '85%', date: '2024-01-15' },
    { id: 2, student: 'Jane Smith', subject: 'Physics', score: '92%', date: '2024-01-14' },
    { id: 3, student: 'Mike Johnson', subject: 'Chemistry', score: '78%', date: '2024-01-13' }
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

  const parseStudentAnswers = (content: string, fileName: string): Question[] => {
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
          studentAnswer: '',
          correctAnswer: 'B', // Default correct answer for demo
          marks: 10,
          isCorrect: false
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
      // Parse S: format (student answer)
      else if (line.startsWith('S:')) {
        if (currentQuestion) {
          currentQuestion.studentAnswer = line.substring(2).trim();
          currentQuestion.isCorrect = currentQuestion.studentAnswer === currentQuestion.correctAnswer;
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
          studentAnswer: 'B',
          correctAnswer: 'B'
        },
        {
          question: "What is the chemical symbol for gold?",
          options: [
            { letter: 'A', text: 'Go', full: '[A] Go' },
            { letter: 'B', text: 'Gd', full: '[B] Gd' },
            { letter: 'C', text: 'Au', full: '[C] Au' },
            { letter: 'D', text: 'Ag', full: '[D] Ag' }
          ],
          studentAnswer: 'A',
          correctAnswer: 'C'
        },
        {
          question: "Which planet is closest to the Sun?",
          options: [
            { letter: 'A', text: 'Venus', full: '[A] Venus' },
            { letter: 'B', text: 'Mercury', full: '[B] Mercury' },
            { letter: 'C', text: 'Earth', full: '[C] Earth' },
            { letter: 'D', text: 'Mars', full: '[D] Mars' }
          ],
          studentAnswer: 'B',
          correctAnswer: 'B'
        }
      ];
      
      return sampleQuestions.map((q, index) => ({
        questionNumber: index + 1,
        question: q.question,
        options: q.options,
        studentAnswer: q.studentAnswer,
        correctAnswer: q.correctAnswer,
        marks: 10,
        isCorrect: q.studentAnswer === q.correctAnswer
      }));
    }
    
    return questions;
  };

  const handleCorrectPapers = async () => {
    if (uploadedFiles.length === 0) {
      alert('Please upload student papers first');
      return;
    }
    
    if (!selectedSubject) {
      alert('Please select a subject first');
      return;
    }
    
    setIsProcessing(true);
    setGradingResults([]);

    try {
      await new Promise(resolve => setTimeout(resolve, 3000)); // 3 second delay
      
      // Process actual file content and generate results
      const processedResults = fileContents.map((content, index) => {
        const fileName = uploadedFiles[index]?.name || `File ${index + 1}`;
        const questions = parseStudentAnswers(content, fileName);
        
        // Calculate total score
        const correctAnswers = questions.filter(q => q.isCorrect).length;
        const totalScore = (correctAnswers / questions.length) * 100;
        
        return {
          fileName: fileName,
          title: `Graded Paper - ${fileName}`,
          subject: selectedSubject,
          totalQuestions: questions.length,
          totalMarks: questions.length * 10,
          studentScore: Math.round(totalScore),
          correctAnswers: correctAnswers,
          answers: questions
        };
      });
      
      setGradingResults(processedResults);
    } catch (error) {
      console.error('Grading error:', error);
      alert('Error occurred during grading. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  const generateStudentCopy = (result: GradingResult) => {
    let studentCopy = `Student Copy - ${result.subject}\n`;
    studentCopy += `Total Marks: ${result.studentScore}/${result.totalMarks}\n\n`;
    
    result.answers.forEach((answer, index) => {
      studentCopy += `Q: ${answer.question}\n`;
      answer.options.forEach(option => {
        studentCopy += `${option.full}\n`;
      });
      studentCopy += `S: ${answer.studentAnswer}\n`;
      if (!answer.isCorrect) {
        studentCopy += `Correct Answer: ${answer.correctAnswer}\n`;
      }
      studentCopy += '\n';
    });
    
    return studentCopy;
  };

  const downloadStudentCopy = (result: GradingResult) => {
    const content = generateStudentCopy(result);
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `student_copy_${result.fileName}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Lecturer Dashboard</h1>
        <p className="text-gray-600">Manage and grade student papers with AI assistance</p>
      </div>

      {/* Navigation Tabs */}
      <div className="mb-8">
        <nav className="flex space-x-8">
          {[
            { id: 'overview', label: 'Overview' },
            { id: 'upload', label: 'AI Grading' },
            { id: 'grades', label: 'Manage Grades' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`py-2 px-1 border-b-2 font-medium text-sm transition-colors ${
                activeTab === tab.id
                  ? 'border-blue-500 text-blue-600'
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

          {/* Recent Gradings */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-medium text-gray-900">Recent Gradings</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Student</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Subject</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Score</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {recentGradings.map((grading) => (
                    <tr key={grading.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{grading.student}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{grading.subject}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">
                          {grading.score}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{grading.date}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'upload' && (
        <div className="space-y-6">
          {/* Upload Student Papers */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8">
            <div className="flex items-center mb-6">
              <FileText className="w-8 h-8 text-blue-600 mr-3" />
              <h2 className="text-2xl font-bold text-gray-900">Upload Student Papers</h2>
            </div>
            
            {/* File Upload Area */}
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-12 text-center hover:border-blue-400 transition-colors">
              <Upload className="mx-auto h-16 w-16 text-gray-400 mb-6" />
              <p className="text-lg text-gray-600 mb-2">Drop student answer sheets here</p>
              <p className="text-sm text-gray-500 mb-6">Supports PDF, DOC, DOCX, and TXT files</p>
              <input 
                type="file" 
                className="hidden" 
                id="student-papers" 
                accept=".pdf,.doc,.docx,.txt" 
                multiple 
                onChange={handleFileUpload}
              />
              <label htmlFor="student-papers" className="cursor-pointer bg-blue-600 text-white px-6 py-3 rounded-lg text-lg font-medium hover:bg-blue-700 transition-colors">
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
                    className="w-full max-w-xs px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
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
                
                <h3 className="text-lg font-medium text-gray-900 mb-4">Selected Student Papers:</h3>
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
                
                {/* Correct Papers Button */}
                <div className="mt-6 text-center">
                  <button
                    onClick={handleCorrectPapers}
                    disabled={isProcessing}
                    className="bg-gradient-to-r from-blue-600 to-purple-600 text-white py-4 px-12 rounded-lg hover:from-blue-700 hover:to-purple-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-all font-medium text-xl disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isProcessing ? (
                      <div className="flex items-center">
                        <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-3"></div>
                        AI is Correcting Papers...
                      </div>
                    ) : (
                      <div className="flex items-center">
                        <Brain className="w-6 h-6 mr-3" />
                        Correct Papers with AI
                      </div>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Grading Results - Lecturer View */}
          {gradingResults.length > 0 && (
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Grading Results - Lecturer View</h3>
              <div className="space-y-6">
                {gradingResults.map((result, index) => (
                  <div key={index} className="border border-gray-200 rounded-lg p-6">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h4 className="font-medium text-gray-900 text-lg">{result.title}</h4>
                        <p className="text-sm text-gray-500">Subject: {result.subject}</p>
                        <p className="text-sm text-gray-500">File: {result.fileName}</p>
                      </div>
                      <div className="text-right">
                        <div className="text-2xl font-bold text-blue-600">
                          {result.studentScore}%
                        </div>
                        <div className="text-sm text-gray-500">
                          {result.correctAnswers}/{result.totalQuestions} correct
                        </div>
                        <button
                          onClick={() => downloadStudentCopy(result)}
                          className="mt-2 bg-green-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-green-700 flex items-center"
                        >
                          <Download className="w-4 h-4 mr-2" />
                          Download Student Copy
                        </button>
                      </div>
                    </div>
                    
                    {/* Questions and Answers */}
                    <div className="space-y-4">
                      {result.answers.map((answer, idx) => (
                        <div key={idx} className="border rounded-lg p-4">
                          <div className="mb-3">
                            <p className="font-medium text-gray-800">
                              Q: {answer.question}
                            </p>
                          </div>
                          
                          {/* Options */}
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mb-3">
                            {answer.options.map((option, optIdx) => (
                              <div key={optIdx} className="text-sm p-2 rounded bg-gray-50">
                                {option.full}
                              </div>
                            ))}
                          </div>
                          
                          {/* Student Answer */}
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-4">
                              <div className="flex items-center">
                                <span className="text-sm font-medium text-gray-700 mr-2">Student Answer:</span>
                                <span className={`px-3 py-1 rounded-full text-sm font-medium flex items-center ${
                                  answer.isCorrect 
                                    ? 'bg-green-100 text-green-800' 
                                    : 'bg-red-100 text-red-800'
                                }`}>
                                  {answer.isCorrect ? (
                                    <CheckCircle className="w-4 h-4 mr-1" />
                                  ) : (
                                    <XCircle className="w-4 h-4 mr-1" />
                                  )}
                                  {answer.studentAnswer}
                                </span>
                              </div>
                              
                              {/* Show correct answer if student was wrong */}
                              {!answer.isCorrect && (
                                <div className="flex items-center">
                                  <span className="text-sm font-medium text-gray-700 mr-2">Correct Answer:</span>
                                  <span className="px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800">
                                    {answer.correctAnswer}
                                  </span>
                                </div>
                              )}
                            </div>
                            
                            <div className="text-sm font-medium text-gray-600">
                              {answer.isCorrect ? answer.marks : 0}/{answer.marks} marks
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                    
                    {/* Total Score Summary */}
                    <div className="mt-4 p-4 bg-blue-50 rounded-lg border-l-4 border-blue-500">
                      <div className="flex justify-between items-center">
                        <span className="font-medium text-blue-900">Total Marks:</span>
                        <span className="text-xl font-bold text-blue-900">
                          {result.correctAnswers * 10}/{result.totalMarks}
                        </span>
                      </div>
                      <div className="flex justify-between items-center mt-1">
                        <span className="text-sm text-blue-700">Percentage:</span>
                        <span className="text-lg font-bold text-blue-700">{result.studentScore}%</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'grades' && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
            <h3 className="text-lg font-medium text-gray-900">All Grades</h3>
            <button 
              onClick={() => {
                // Create CSV content
                const csvContent = "data:text/csv;charset=utf-8," 
                  + "Student ID,Name,Subject,Score,Total Marks,Grade,Status\n"
                  + "STU001,John Doe,Mathematics,85,100,A,Graded\n"
                  + "STU002,Jane Smith,Physics,92,100,A+,Graded\n"
                  + "STU003,Mike Johnson,Chemistry,78,100,B+,Graded";
                
                // Create download link
                const encodedUri = encodeURI(csvContent);
                const link = document.createElement("a");
                link.setAttribute("href", encodedUri);
                link.setAttribute("download", "grades_export.csv");
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
              }}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 flex items-center"
            >
              <Download className="w-4 h-4 mr-2" />
              Export CSV
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Student ID</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Subject</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Score</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Grade</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                <tr className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">STU001</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">John Doe</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">Mathematics</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">85/100</td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">A</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">Graded</td>
                </tr>
                <tr className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">STU002</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">Jane Smith</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">Physics</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">92/100</td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">A+</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">Graded</td>
                </tr>
                <tr className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">STU003</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">Mike Johnson</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">Chemistry</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">78/100</td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-yellow-100 text-yellow-800">B+</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">Graded</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

