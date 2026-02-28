import * as Haptics from 'expo-haptics';
import React, { useEffect, useState } from 'react';
import {
    Alert,
    Dimensions,
    FlatList,
    Modal,
    SafeAreaView,
    ScrollView,
    StatusBar,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import { questions as defaultQuestions, type Question } from './questions';
import { ScreenType, TabType, UserAnswersType } from './types';
import { formatTime, getGradeColor, getLetterGrade } from './utils/helpers';
import { styles } from './utils/styles';

const { width } = Dimensions.get('window');

export default function App() {
  const [screen, setScreen] = useState<ScreenType>('home');
  const [activeTab, setActiveTab] = useState<TabType>('preview');
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState<UserAnswersType>({});
  const [currentScore, setCurrentScore] = useState(0);
  const [highestScore, setHighestScore] = useState(0);
  const [quizHistory, setQuizHistory] = useState<number[]>([]);
  const [quizzes, setQuizzes] = useState<Question[]>(defaultQuestions);
  const [timerSeconds, setTimerSeconds] = useState(300); // 5 minutes default
  const [timeRemaining, setTimeRemaining] = useState(timerSeconds);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [newQuestion, setNewQuestion] = useState<Partial<Question>>({
    id: '',
    question: '',
    type: 'radio',
    choices: { a: '', b: '', c: '', d: '' },
    answer: 'a',
  });

  const startQuiz = () => {
    setScreen('quiz');
    setCurrentQuestionIndex(0);
    setUserAnswers({});
    setCurrentScore(0);
    setTimeRemaining(timerSeconds);
  };

  // NOTE: Countdown timer for quiz - decrements every second and auto-submits when reaching 0
  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;

    if (screen === 'quiz' && timeRemaining > 0) {
      interval = setInterval(() => {
        setTimeRemaining(prev => {
          const newTime = prev - 1;
          if (newTime === 0) {
            // NOTE: Time expired - automatically submit quiz
            finishQuiz();
          }
          return Math.max(0, newTime);
        });
      }, 1000);
    }

    return () => clearInterval(interval);
  }, [screen, timeRemaining]);

  const selectAnswer = (questionId: string, answer: string) => {
    const currentQuestion = quizzes[currentQuestionIndex];
    
    // NOTE: Provide tactile feedback when user selects an answer
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    
    if (currentQuestion.type === 'checkbox') {
      const currentAnswers = (userAnswers[questionId] as string[]) || [];
      let newAnswers: string[];
      
      if (currentAnswers.includes(answer)) {
        newAnswers = currentAnswers.filter(a => a !== answer);
      } else {
        newAnswers = [...currentAnswers, answer];
      }
      
      setUserAnswers({
        ...userAnswers,
        [questionId]: newAnswers,
      });
    } else {
      setUserAnswers({
        ...userAnswers,
        [questionId]: answer,
      });
    }
  };

  const goToNext = () => {
    if (currentQuestionIndex < quizzes.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    } else {
      finishQuiz();
    }
  };

  const goToPrevious = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
    }
  };

  const finishQuiz = () => {
    let score = 0;
    quizzes.forEach((question: Question) => {
      const userAnswer = userAnswers[question.id];
      
      if (question.type === 'checkbox') {
        if (JSON.stringify((userAnswer as string[])?.sort()) === JSON.stringify((question.answer as string[]).sort())) {
          score++;
        }
      } else {
        if (userAnswer === question.answer) {
          score++;
        }
      }
    });
    
    setCurrentScore(score);
    if (score > highestScore) {
      setHighestScore(score);
    }
    setQuizHistory([...quizHistory, score]);
    setScreen('results');
  };

  const saveQuestion = () => {
    if (!newQuestion.id || !newQuestion.question) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    if (editingQuestion) {
      // NOTE: Modify question in existing quiz
      const updatedQuizzes = quizzes.map(q => 
        q.id === editingQuestion.id ? (newQuestion as Question) : q
      );
      setQuizzes(updatedQuizzes);
    } else {
      // NOTE: Append new question to quiz pool
      setQuizzes([...quizzes, newQuestion as Question]);
    }

    setNewQuestion({
      id: '',
      question: '',
      type: 'radio',
      choices: { a: '', b: '', c: '', d: '' },
      answer: 'a',
    });
    setEditingQuestion(null);
    setShowAddModal(false);
  };

  const deleteQuestion = (id: string) => {
    setQuizzes(quizzes.filter(q => q.id !== id));
  };

  const editQuestion = (question: Question) => {
    setNewQuestion(question);
    setEditingQuestion(question);
    setShowAddModal(true);
  };

  const isAnswerSelected = (questionId: string, answer: string) => {
    const currentQuestion = quizzes[currentQuestionIndex];
    
    if (currentQuestion.type === 'checkbox') {
      return (userAnswers[questionId] as string[])?.includes(answer) || false;
    } else {
      return userAnswers[questionId] === answer;
    }
  };

  const currentQuestion = quizzes[currentQuestionIndex];

  // NOTE: Home screen displays quiz preview, settings, and performance history
  if (screen === 'home') {
    const averageScore = quizHistory.length > 0 
      ? Math.round(quizHistory.reduce((a, b) => a + b, 0) / quizHistory.length)
      : 0;
    
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="#f8fafc" />
        
        <View style={styles.headerBar}>
          <View style={styles.headerContent}>
            <View style={styles.logoSection}>
              <View style={styles.bookIcon}>
                <Text style={styles.bookIconText}>📚</Text>
              </View>
              <View>
                <Text style={styles.headerTitle}>Programming Assessment</Text>
                <Text style={styles.headerSubtitle}>Computer Science Department</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Tab Navigation */}
        <View style={styles.tabNavigation}>
          <TouchableOpacity
            style={[styles.tabButton, activeTab === 'preview' && styles.tabButtonActive]}
            onPress={() => setActiveTab('preview')}
          >
            <Text style={[styles.tabButtonText, activeTab === 'preview' && styles.tabButtonTextActive]}>
              Preview Quiz
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tabButton, activeTab === 'settings' && styles.tabButtonActive]}
            onPress={() => setActiveTab('settings')}
          >
            <Text style={[styles.tabButtonText, activeTab === 'settings' && styles.tabButtonTextActive]}>
              Quiz Settings
            </Text>
          </TouchableOpacity>
        </View>

        {/* Preview Quiz Tab */}
        {activeTab === 'preview' && (
          <ScrollView style={styles.mainContent} showsVerticalScrollIndicator={false}>
            <View style={styles.welcomeSection}>
              <View style={styles.welcomeCard}>
                <Text style={styles.welcomeTitle}>Welcome to the Quiz</Text>
                <View style={styles.divider} />
                
                <View style={styles.infoRow}>
                  <View style={styles.infoItem}>
                    <Text style={styles.infoLabel}>Total Questions</Text>
                    <Text style={styles.infoValue}>{quizzes.length}</Text>
                  </View>
                  <View style={styles.infoDivider} />
                  <View style={styles.infoItem}>
                    <Text style={styles.infoLabel}>Time Limit</Text>
                    <Text style={styles.infoValue}>{Math.ceil(timerSeconds / 60)} min</Text>
                  </View>
                </View>

                <View style={styles.instructionsBox}>
                  <Text style={styles.instructionsTitle}>Instructions:</Text>
                  <Text style={styles.instructionText}>• Read each question carefully</Text>
                  <Text style={styles.instructionText}>• Select the most appropriate answer(s)</Text>
                  <Text style={styles.instructionText}>• You can navigate back to review answers</Text>
                  <Text style={styles.instructionText}>• Submit when you're confident with your answers</Text>
                  <Text style={styles.instructionText}>• Quiz auto-submits when timer ends</Text>
                </View>

                <TouchableOpacity style={styles.beginButton} onPress={startQuiz}>
                  <Text style={styles.beginButtonText}>Begin Assessment</Text>
                </TouchableOpacity>
              </View>

              {quizHistory.length > 0 && (
                <View style={styles.performanceCard}>
                  <Text style={styles.performanceTitle}>Your Performance History</Text>
                  <View style={styles.performanceStats}>
                    <View style={styles.statBox}>
                      <Text style={styles.statLabel}>Attempts</Text>
                      <Text style={styles.statValue}>{quizHistory.length}</Text>
                    </View>
                    <View style={styles.statBox}>
                      <Text style={styles.statLabel}>Best Score</Text>
                      <Text style={styles.statValue}>{highestScore}/{quizzes.length}</Text>
                    </View>
                    <View style={styles.statBox}>
                      <Text style={styles.statLabel}>Average</Text>
                      <Text style={styles.statValue}>{averageScore}/{quizzes.length}</Text>
                    </View>
                  </View>
                </View>
              )}
            </View>
          </ScrollView>
        )}

        {/* Quiz Settings Tab */}
        {activeTab === 'settings' && (
          <ScrollView style={styles.mainContent} showsVerticalScrollIndicator={false}>
            <View style={styles.settingsSection}>
              {/* Timer Settings */}
              <View style={styles.settingsCard}>
                <Text style={styles.settingsTitle}>Timer Settings</Text>
                <View style={styles.divider} />
                
                <View style={styles.timerRow}>
                  <Text style={styles.timerLabel}>Time Limit (minutes):</Text>
                  <View style={styles.timerInputContainer}>
                    <TouchableOpacity 
                      style={styles.timerButton}
                      onPress={() => setTimerSeconds(Math.max(60, timerSeconds - 60))}
                    >
                      <Text style={styles.timerButtonText}>−</Text>
                    </TouchableOpacity>
                    <TextInput
                      style={styles.timerInput}
                      value={String(timerSeconds / 60)}
                      keyboardType="number-pad"
                      onChangeText={(text) => {
                        const minutes = parseInt(text) || 0;
                        setTimerSeconds(Math.max(60, minutes * 60));
                      }}
                    />
                    <TouchableOpacity 
                      style={styles.timerButton}
                      onPress={() => setTimerSeconds(timerSeconds + 60)}
                    >
                      <Text style={styles.timerButtonText}>+</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>

              {/* Quiz Items Management */}
              <View style={styles.settingsCard}>
                <View style={styles.quizListHeader}>
                  <Text style={styles.settingsTitle}>Quiz Items ({quizzes.length})</Text>
                  <TouchableOpacity 
                    style={styles.addButton}
                    onPress={() => {
                      setNewQuestion({
                        id: String(quizzes.length + 1),
                        question: '',
                        type: 'radio',
                        choices: { a: '', b: '', c: '', d: '' },
                        answer: 'a',
                      });
                      setEditingQuestion(null);
                      setShowAddModal(true);
                    }}
                  >
                    <Text style={styles.addButtonText}>+ Add</Text>
                  </TouchableOpacity>
                </View>
                <View style={styles.divider} />

                {quizzes.length === 0 ? (
                  <Text style={styles.emptyText}>No quiz items yet. Add one to get started!</Text>
                ) : (
                  <FlatList
                    scrollEnabled={false}
                    data={quizzes}
                    keyExtractor={(item) => item.id}
                    renderItem={({ item }) => (
                      <View style={styles.quizItem}>
                        <View style={styles.quizItemContent}>
                          <Text style={styles.quizItemNumber}>Q{item.id}</Text>
                          <View style={styles.quizItemText}>
                            <Text style={styles.quizItemQuestion} numberOfLines={2}>{item.question}</Text>
                            <Text style={styles.quizItemType}>{item.type.toUpperCase()}</Text>
                          </View>
                        </View>
                        <View style={styles.quizItemActions}>
                          <TouchableOpacity 
                            style={styles.actionButton}
                            onPress={() => editQuestion(item)}
                          >
                            <Text style={styles.actionButtonText}>Edit</Text>
                          </TouchableOpacity>
                          <TouchableOpacity 
                            style={[styles.actionButton, styles.deleteButton]}
                            onPress={() => deleteQuestion(item.id)}
                          >
                            <Text style={styles.deleteButtonText}>Delete</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    )}
                  />
                )}
              </View>
            </View>
          </ScrollView>
        )}

        {/* Add/Edit Question Modal */}
        <Modal
          visible={showAddModal}
          transparent={true}
          animationType="slide"
          onRequestClose={() => {
            setShowAddModal(false);
            setNewQuestion({
              id: '',
              question: '',
              type: 'radio',
              choices: { a: '', b: '', c: '', d: '' },
              answer: 'a',
            });
            setEditingQuestion(null);
          }}
        >
          <SafeAreaView style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{editingQuestion ? 'Edit Question' : 'Add Question'}</Text>
              <TouchableOpacity 
                onPress={() => {
                  setShowAddModal(false);
                  setNewQuestion({
                    id: '',
                    question: '',
                    type: 'radio',
                    choices: { a: '', b: '', c: '', d: '' },
                    answer: 'a',
                  });
                  setEditingQuestion(null);
                }}
              >
                <Text style={styles.closeButton}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalContent} showsVerticalScrollIndicator={false}>
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Question ID</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="e.g., 1"
                  value={newQuestion.id}
                  onChangeText={(text) => setNewQuestion({...newQuestion, id: text})}
                  editable={!editingQuestion}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Question Text</Text>
                <TextInput
                  style={[styles.textInput, styles.textAreaInput]}
                  placeholder="Enter question text"
                  value={newQuestion.question}
                  onChangeText={(text) => setNewQuestion({...newQuestion, question: text})}
                  multiline
                  numberOfLines={4}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Question Type</Text>
                <View style={styles.typeButtons}>
                  {(['radio', 'checkbox', 'truefalse'] as const).map((type) => (
                    <TouchableOpacity
                      key={type}
                      style={[
                        styles.typeButton,
                        newQuestion.type === type && styles.typeButtonActive
                      ]}
                      onPress={() => setNewQuestion({...newQuestion, type})}
                    >
                      <Text style={[
                        styles.typeButtonText,
                        newQuestion.type === type && styles.typeButtonTextActive
                      ]}>
                        {type.charAt(0).toUpperCase() + type.slice(1)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Answer Choices</Text>
                {['a', 'b', 'c', 'd'].map((key) => (
                  <View key={key} style={styles.choiceInput}>
                    <Text style={styles.choiceLabel}>{key.toUpperCase()}:</Text>
                    <TextInput
                      style={styles.choiceTextInput}
                      placeholder={`Option ${key.toUpperCase()}`}
                      value={newQuestion.choices?.[key] || ''}
                      onChangeText={(text) => setNewQuestion({
                        ...newQuestion,
                        choices: {...newQuestion.choices, [key]: text}
                      })}
                    />
                  </View>
                ))}
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Correct Answer</Text>
                <View style={styles.answerButtons}>
                  {['a', 'b', 'c', 'd'].map((key) => (
                    <TouchableOpacity
                      key={key}
                      style={[
                        styles.answerButton,
                        newQuestion.answer === key && styles.answerButtonActive
                      ]}
                      onPress={() => setNewQuestion({...newQuestion, answer: key})}
                    >
                      <Text style={[
                        styles.answerButtonText,
                        newQuestion.answer === key && styles.answerButtonTextActive
                      ]}>
                        {key.toUpperCase()}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={styles.modalActions}>
                <TouchableOpacity 
                  style={styles.saveButton}
                  onPress={saveQuestion}
                >
                  <Text style={styles.saveButtonText}>Save Question</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={styles.cancelButton}
                  onPress={() => {
                    setShowAddModal(false);
                    setNewQuestion({
                      id: '',
                      question: '',
                      type: 'radio',
                      choices: { a: '', b: '', c: '', d: '' },
                      answer: 'a',
                    });
                    setEditingQuestion(null);
                  }}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </SafeAreaView>
        </Modal>
      </SafeAreaView>
    );
  }

  // NOTE: Quiz screen displays questions, timer with color indicators, progress bar, and navigation
  if (screen === 'quiz') {
    const answeredQuestions = Object.keys(userAnswers).length;
    const progressPercentage = ((currentQuestionIndex + 1) / quizzes.length) * 100;
    const timerColor = timeRemaining <= 60 ? '#ef4444' : timeRemaining <= 300 ? '#f59e0b' : '#10b981';

    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="#f8fafc" />
        
        <View style={styles.quizHeader}>
          <View style={styles.quizHeaderTop}>
            <Text style={styles.quizTitle}>Programming Assessment</Text>
            <View style={[styles.timerDisplay, { borderColor: timerColor }]}>
              <Text style={[styles.timerText, { color: timerColor }]}>
                {formatTime(timeRemaining)}
              </Text>
            </View>
            <TouchableOpacity 
              style={styles.exitQuizButton}
              onPress={() => setScreen('home')}
            >
              <Text style={styles.exitQuizText}>Exit</Text>
            </TouchableOpacity>
          </View>
          
          <View style={styles.progressSection}>
            <View style={styles.progressInfo}>
              <Text style={styles.progressLabel}>Question {currentQuestionIndex + 1} of {quizzes.length}</Text>
              <Text style={styles.progressPercent}>{Math.round(progressPercentage)}%</Text>
            </View>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${progressPercentage}%` }]} />
            </View>
          </View>
        </View>

        <ScrollView 
          style={styles.quizContent}
          contentContainerStyle={styles.quizContentContainer}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.questionCard}>
            <View style={styles.questionHeader}>
              <View style={styles.questionNumberBadge}>
                <Text style={styles.questionNumberText}>Q{currentQuestionIndex + 1}</Text>
              </View>
              <View style={styles.questionTypeChip}>
                <Text style={styles.questionTypeChipText}>
                  {currentQuestion.type === 'checkbox' ? 'Multiple Select' : 'Single Select'}
                </Text>
              </View>
            </View>

            <Text style={styles.questionPrompt}>{currentQuestion.question}</Text>

            <View style={styles.answersSection}>
              {Object.entries(currentQuestion.choices).map(([key, value], index) => {
                const isSelected = isAnswerSelected(currentQuestion.id, key);
                const optionNumber = String.fromCharCode(65 + index); // A, B, C, D...
                
                return (
                  <TouchableOpacity
                    key={key}
                    style={[
                      styles.answerOption,
                      isSelected && styles.answerOptionSelected,
                    ]}
                    onPress={() => selectAnswer(currentQuestion.id, key)}
                    activeOpacity={0.7}
                  >
                    <View style={styles.answerLeft}>
                      <View style={[
                        styles.optionCircle,
                        isSelected && styles.optionCircleSelected
                      ]}>
                        <Text style={[
                          styles.optionLetter,
                          isSelected && styles.optionLetterSelected
                        ]}>
                          {optionNumber}
                        </Text>
                      </View>
                    </View>
                    
                    <Text style={[
                      styles.answerText,
                      isSelected && styles.answerTextSelected
                    ]}>
                      {String(value)}
                    </Text>

                    {isSelected && (
                      <View style={styles.selectedIndicator}>
                        <Text style={styles.selectedCheck}>✓</Text>
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </ScrollView>

        <View style={styles.quizFooter}>
          <View style={styles.footerContent}>
            <TouchableOpacity
              style={[
                styles.footerButton,
                styles.backButton,
                currentQuestionIndex === 0 && styles.footerButtonDisabled
              ]}
              onPress={goToPrevious}
              disabled={currentQuestionIndex === 0}
            >
              <Text style={[
                styles.footerButtonText,
                currentQuestionIndex === 0 && styles.footerButtonTextDisabled
              ]}>
                ← Previous
              </Text>
            </TouchableOpacity>

            <View style={styles.answerStatus}>
              <Text style={styles.answerStatusText}>
                {answeredQuestions} of {quizzes.length} answered
              </Text>
            </View>

            <TouchableOpacity
              style={[styles.footerButton, styles.nextButton]}
              onPress={goToNext}
            >
              <Text style={styles.footerButtonTextWhite}>
                {currentQuestionIndex === quizzes.length - 1 ? 'Submit →' : 'Next →'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  // NOTE: Results screen shows grade, score breakdown, performance history, and options to retake or return home
  if (screen === 'results') {
    const percentage = Math.round((currentScore / quizzes.length) * 100);
    const grade = getLetterGrade(percentage);
    const gradeColor = getGradeColor(grade);

    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="#f8fafc" />
        
        <View style={styles.resultsHeader}>
          <Text style={styles.resultsHeaderTitle}>Assessment Results</Text>
        </View>

        <ScrollView 
          style={styles.resultsContent}
          contentContainerStyle={styles.resultsContentContainer}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.gradeCard}>
            <View style={styles.gradeSection}>
              <Text style={styles.gradeLabel}>Your Grade</Text>
              <View style={[styles.gradeBadge, { backgroundColor: gradeColor }]}>
                <Text style={styles.gradeText}>{grade}</Text>
              </View>
              <Text style={styles.gradePercentage}>{percentage}%</Text>
            </View>
          </View>

          <View style={styles.scoreBreakdown}>
            <Text style={styles.breakdownTitle}>Score Breakdown</Text>
            
            <View style={styles.breakdownRow}>
              <Text style={styles.breakdownLabel}>Correct Answers</Text>
              <Text style={styles.breakdownValue}>{currentScore}</Text>
            </View>
            
            <View style={styles.breakdownRow}>
              <Text style={styles.breakdownLabel}>Incorrect Answers</Text>
              <Text style={styles.breakdownValue}>{quizzes.length - currentScore}</Text>
            </View>
            
            <View style={styles.breakdownDivider} />
            
            <View style={styles.breakdownRow}>
              <Text style={styles.breakdownLabelBold}>Total Questions</Text>
              <Text style={styles.breakdownValueBold}>{quizzes.length}</Text>
            </View>

            <View style={styles.accuracyBar}>
              <View style={styles.accuracyTrack}>
                <View 
                  style={[
                    styles.accuracyFill, 
                    { width: `${percentage}%`, backgroundColor: gradeColor }
                  ]} 
                />
              </View>
              <Text style={styles.accuracyLabel}>Accuracy: {percentage}%</Text>
            </View>
          </View>

          <View style={styles.feedbackCard}>
            <Text style={styles.feedbackTitle}>Performance Feedback</Text>
            <Text style={styles.feedbackText}>
              {percentage >= 90 && "Outstanding performance! You have demonstrated exceptional understanding of the material."}
              {percentage >= 80 && percentage < 90 && "Excellent work! You show strong comprehension with minor areas for improvement."}
              {percentage >= 70 && percentage < 80 && "Good effort! You have a solid grasp of the concepts with room to strengthen your knowledge."}
              {percentage >= 60 && percentage < 70 && "Fair performance. Consider reviewing the material to improve your understanding."}
              {percentage < 60 && "Additional study is recommended. Please review the course materials and try again."}
            </Text>
          </View>

          {quizHistory.length > 1 && (
            <View style={styles.comparisonCard}>
              <Text style={styles.comparisonTitle}>Historical Comparison</Text>
              <View style={styles.comparisonStats}>
                <View style={styles.comparisonItem}>
                  <Text style={styles.comparisonLabel}>Previous Attempts</Text>
                  <Text style={styles.comparisonValue}>{quizHistory.length - 1}</Text>
                </View>
                <View style={styles.comparisonItem}>
                  <Text style={styles.comparisonLabel}>Best Score</Text>
                  <Text style={styles.comparisonValue}>{highestScore}/{quizzes.length}</Text>
                </View>
              </View>
            </View>
          )}

          <View style={styles.actionButtons}>
            <TouchableOpacity style={styles.retakeButton} onPress={startQuiz}>
              <Text style={styles.retakeButtonText}>Retake Assessment</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.returnButton} 
              onPress={() => setScreen('home')}
            >
              <Text style={styles.returnButtonText}>Return to Home</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }
}
