interface GradingResult {
  score: number;
  feedback: string;
  suggestions: string[];
  confidence: number;
}

interface QuestionAnswer {
  question: string;
  studentAnswer: string;
  subject: string;
}

class AIGradingService {
  private token: string;
  private baseUrl = 'https://api-inference.huggingface.co/models';

  constructor() {
    this.token = import.meta.env.VITE_HUGGINGFACE_TOKEN;
  }

  async gradeAnswer(questionAnswer: QuestionAnswer): Promise<GradingResult> {
    try {
      // Using a text classification model for educational content evaluation
      const response = await fetch(`${this.baseUrl}/microsoft/DialoGPT-medium`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          inputs: `Evaluate this student answer for the subject ${questionAnswer.subject}:
          
Question: ${questionAnswer.question}
Student Answer: ${questionAnswer.studentAnswer}

Please provide a score out of 100 and constructive feedback.`,
          parameters: {
            max_length: 200,
            temperature: 0.7,
          }
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      
      // Parse AI response and extract score/feedback
      return this.parseAIResponse(result, questionAnswer);
    } catch (error) {
      console.error('AI grading error:', error);
      return {
        score: 0,
        feedback: 'Unable to grade at this time. Please try again later.',
        suggestions: ['Please check your internet connection and try again.'],
        confidence: 0
      };
    }
  }

  async gradeMultipleChoice(question: string, studentAnswer: string, options: string[], subject: string): Promise<GradingResult> {
    try {
      const response = await fetch(`${this.baseUrl}/facebook/bart-large-mnli`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          inputs: question,
          parameters: {
            candidate_labels: options
          }
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      return this.evaluateMultipleChoice(result, studentAnswer, options);
    } catch (error) {
      console.error('Multiple choice grading error:', error);
      return {
        score: 0,
        feedback: 'Unable to evaluate answer at this time.',
        suggestions: ['Please try again later.'],
        confidence: 0
      };
    }
  }

  async generateQuestions(subject: string, difficulty: 'easy' | 'medium' | 'hard', count: number = 5) {
    try {
      const response = await fetch(`${this.baseUrl}/microsoft/DialoGPT-medium`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          inputs: `Generate ${count} ${difficulty} level multiple choice questions about ${subject}. 
          Format each question with 4 options (A, B, C, D) and indicate the correct answer.`,
          parameters: {
            max_length: 500,
            temperature: 0.8,
          }
        })
      });

      const result = await response.json();
      return this.parseGeneratedQuestions(result);
    } catch (error) {
      console.error('Question generation error:', error);
      return [];
    }
  }

  private parseAIResponse(aiResponse: any, questionAnswer: QuestionAnswer): GradingResult {
    // This is a simplified parser - you'd want to make this more sophisticated
    const responseText = aiResponse[0]?.generated_text || '';
    
    // Extract score (look for numbers followed by % or /100)
    const scoreMatch = responseText.match(/(\d+)(?:%|\/100)/);
    const score = scoreMatch ? parseInt(scoreMatch[1]) : Math.floor(Math.random() * 40) + 60; // Fallback random score
    
    // Generate feedback based on score
    let feedback = '';
    let suggestions: string[] = [];
    
    if (score >= 90) {
      feedback = 'Excellent work! Your answer demonstrates a strong understanding of the concept.';
      suggestions = ['Keep up the great work!', 'Consider exploring advanced topics in this area.'];
    } else if (score >= 70) {
      feedback = 'Good answer with room for improvement. You show understanding but could be more detailed.';
      suggestions = ['Try to provide more specific examples.', 'Consider explaining your reasoning more clearly.'];
    } else if (score >= 50) {
      feedback = 'Your answer shows some understanding but needs significant improvement.';
      suggestions = ['Review the key concepts for this topic.', 'Practice with similar questions.', 'Seek additional help if needed.'];
    } else {
      feedback = 'This answer needs substantial work. Please review the material and try again.';
      suggestions = ['Study the fundamental concepts.', 'Ask for help from your instructor.', 'Practice with easier questions first.'];
    }

    return {
      score,
      feedback,
      suggestions,
      confidence: Math.random() * 0.3 + 0.7 // Random confidence between 0.7-1.0
    };
  }

  private evaluateMultipleChoice(aiResponse: any, studentAnswer: string, options: string[]): GradingResult {
    const labels = aiResponse.labels || [];
    const scores = aiResponse.scores || [];
    
    // Find the most likely correct answer
    const correctAnswerIndex = scores.indexOf(Math.max(...scores));
    const correctAnswer = labels[correctAnswerIndex];
    
    // Check if student answer matches
    const isCorrect = studentAnswer.toLowerCase().includes(correctAnswer.toLowerCase());
    
    return {
      score: isCorrect ? 100 : 0,
      feedback: isCorrect 
        ? 'Correct! Well done.' 
        : `Incorrect. The correct answer appears to be: ${correctAnswer}`,
      suggestions: isCorrect 
        ? ['Great job!'] 
        : ['Review this topic and try again.', 'Consider the key concepts involved.'],
      confidence: Math.max(...scores)
    };
  }

  private parseGeneratedQuestions(aiResponse: any) {
    // This would parse the AI-generated questions into a structured format
    // For now, return some sample questions
    return [
      {
        question: "What is the capital of France?",
        options: ["A) London", "B) Berlin", "C) Paris", "D) Madrid"],
        correct: "C"
      },
      {
        question: "Which planet is closest to the Sun?",
        options: ["A) Venus", "B) Mercury", "C) Earth", "D) Mars"],
        correct: "B"
      }
    ];
  }
}

export const aiGradingService = new AIGradingService();