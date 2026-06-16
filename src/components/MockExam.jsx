import React, { useState, useEffect, useRef } from 'react';
import { Timer, Clock, Award, CheckCircle2, XCircle, AlertTriangle, Shield, X, ChevronRight, ChevronLeft, Sparkles, BookOpen } from 'lucide-react';

const MOCK_QUESTIONS = [
    {
        id: 'mq1',
        topic: 'Basics & Identifiers',
        question: 'Which of the following is an INVALID variable identifier in Python?',
        options: ['my_var', '_temp1', '2nd_record', 'finalRecord'],
        answer: '2nd_record',
        explanation: 'In Python, variable names cannot start with a digit. Therefore, "2nd_record" is invalid.'
    },
    {
        id: 'mq2',
        topic: 'File Handling',
        question: 'What is the data type returned by the readlines() function of a text file object?',
        options: ['String', 'List of strings', 'Tuple of strings', 'Dictionary of lines'],
        answer: 'List of strings',
        explanation: 'The readlines() function reads all remaining lines from the file and returns them as a List of strings.'
    },
    {
        id: 'mq3',
        topic: 'Data Structures (Stack)',
        question: 'Which list method is typically used to perform the PUSH operation in a Python Stack?',
        options: ['insert(0, val)', 'append(val)', 'push(val)', 'add(val)'],
        answer: 'append(val)',
        explanation: 'In a CBSE standard list-based Stack implementation, PUSH is emulated using the list.append(val) method, which adds elements to the top of the stack.'
    },
    {
        id: 'mq4',
        topic: 'Functions',
        question: 'Evaluate the output of the following default argument function call:',
        code: `def compute(a, b=5):
    return a * b

print(compute(3), compute(3, 2))`,
        options: ['15 6', '15 15', '15 10', '6 15'],
        answer: '15 6',
        explanation: 'compute(3) uses the default b=5, yielding 3 * 5 = 15. compute(3, 2) overrides b with 2, yielding 3 * 2 = 6. So the output is "15 6".'
    },
    {
        id: 'mq5',
        topic: 'Sequences & Slicing',
        question: 'What is the output of print("SergioRamos"[3:7])?',
        options: ['gioR', 'gioRa', 'ioRa', 'Sergio'],
        answer: 'gioR',
        explanation: 'String slicing starts at index 3 ("g") and stops before index 7 ("a"). Indices 3, 4, 5, and 6 yield "gioR".'
    },
    {
        id: 'mq6',
        topic: 'Binary File (Pickle)',
        question: 'Which pickle module function is used to deserialize (load) binary objects from a file?',
        options: ['pickle.dump()', 'pickle.write()', 'pickle.load()', 'pickle.read()'],
        answer: 'pickle.load()',
        explanation: 'The pickle.load(file_object) function reads and deserializes binary data back into Python objects.'
    },
    {
        id: 'mq7',
        topic: 'Loops & Output',
        question: 'Predict the console output of this dictionary traversal loop:',
        code: `info = {"ID": 101, "Roll": 25}
for key in info:
    print(key, end=" ")`,
        options: ['101 25', 'ID Roll', 'ID 101 Roll 25', 'KeyError'],
        answer: 'ID Roll',
        explanation: 'Iterating directly over a dictionary yields its keys. Therefore, print(key) outputs "ID Roll ".'
    }
];

const MockExam = ({ isOpen, onClose }) => {
    const [started, setStarted] = useState(false);
    const [timeLeft, setTimeLeft] = useState(900); // 15 minutes in seconds
    const [currentIdx, setCurrentIdx] = useState(0);
    const [answers, setAnswers] = useState({}); // { qId: option }
    const [submitted, setSubmitted] = useState(false);
    const timerRef = useRef(null);

    useEffect(() => {
        if (started && timeLeft > 0 && !submitted) {
            timerRef.current = setInterval(() => {
                setTimeLeft(prev => prev - 1);
            }, 1000);
        } else if (timeLeft === 0 && !submitted) {
            handleSubmit();
        }

        return () => clearInterval(timerRef.current);
    }, [started, timeLeft, submitted]);

    if (!isOpen) return null;

    const startExam = () => {
        setStarted(true);
        setTimeLeft(900);
        setCurrentIdx(0);
        setAnswers({});
        setSubmitted(false);
    };

    const handleSelectOption = (opt) => {
        setAnswers(prev => ({
            ...prev,
            [MOCK_QUESTIONS[currentIdx].id]: opt
        }));
    };

    const handleSubmit = () => {
        clearInterval(timerRef.current);
        setSubmitted(true);
    };

    const formatTime = (seconds) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    // Calculate score card
    const calculateScore = () => {
        let score = 0;
        const details = MOCK_QUESTIONS.map(q => {
            const userAns = answers[q.id];
            const isCorrect = userAns === q.answer;
            if (isCorrect) score++;
            return {
                ...q,
                userAns,
                isCorrect
            };
        });
        const percentage = Math.round((score / MOCK_QUESTIONS.length) * 100);
        return { score, total: MOCK_QUESTIONS.length, percentage, details };
    };

    const results = submitted ? calculateScore() : null;

    return (
        <div style={styles.overlay}>
            <div style={styles.container} className="fadeIn">
                
                {/* Header */}
                <div style={styles.header}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <Shield size={20} color="var(--color-primary)" />
                        <h2 style={styles.headerTitle}>CBSE 12th timed Mock Exam</h2>
                    </div>
                    {started && !submitted && (
                        <div style={{
                            ...styles.timerBox,
                            color: timeLeft < 120 ? '#f43f5e' : 'var(--color-primary)',
                            backgroundColor: timeLeft < 120 ? 'rgba(244, 63, 94, 0.08)' : 'rgba(59, 130, 246, 0.08)'
                        }}>
                            <Clock size={16} />
                            <span>{formatTime(timeLeft)}</span>
                        </div>
                    )}
                    <button style={styles.closeBtn} onClick={onClose} disabled={started && !submitted}>
                        <X size={20} />
                    </button>
                </div>

                {/* Body Content */}
                <div style={styles.body}>
                    {!started ? (
                        /* Pre-exam instruction screen */
                        <div style={styles.startScreen}>
                            <Award size={48} color="#fbbf24" style={{ marginBottom: '16px' }} />
                            <h3 style={{ fontSize: '20px', fontWeight: '800', margin: '0 0 8px 0', color: '#fff' }}>
                                CBSE Mock Board Exam (Unit 1 & 2)
                            </h3>
                            <p style={styles.startText}>
                                Test your core Python & stack concept accuracy under board conditions. This exam consists of **7 board-style questions** with a strict countdown.
                            </p>

                            <div style={styles.ruleCard}>
                                <h4 style={{ margin: '0 0 8px 0', fontSize: '13px', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Rules & Constraints</h4>
                                <ul style={styles.rulesList}>
                                    <li>⏱️ **Time Limit**: 15 minutes (900 seconds)</li>
                                    <li>📝 **Total Questions**: 7 Questions</li>
                                    <li>❌ **No Negative Marks**: Answer all questions</li>
                                    <li>📊 **Instant Report Card**: Summary and weak-topic analysis</li>
                                </ul>
                            </div>

                            <button style={styles.startBtn} onClick={startExam}>
                                Begin Mock Exam
                            </button>
                        </div>
                    ) : submitted ? (
                        /* Post-submit Report Card screen */
                        <div style={styles.resultsScreen}>
                            <div style={styles.gradeHeader}>
                                <div style={{
                                    ...styles.gradeRing,
                                    borderColor: results.percentage >= 75 ? '#10b981' : (results.percentage >= 40 ? '#fbbf24' : '#f43f5e')
                                }}>
                                    <span style={{ fontSize: '32px', fontWeight: '900', color: results.percentage >= 75 ? '#10b981' : (results.percentage >= 40 ? '#fbbf24' : '#f43f5e') }}>
                                        {results.percentage}%
                                    </span>
                                    <span style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
                                        {results.score} / {results.total} Correct
                                    </span>
                                </div>
                                
                                <div style={styles.gradeFeedbackCol}>
                                    <h3 style={{ margin: '0 0 6px 0', fontSize: '18px', color: '#fff' }}>
                                        {results.percentage >= 85 ? 'Excellent Work!' : (results.percentage >= 60 ? 'Good Effort!' : 'Revision Needed')}
                                    </h3>
                                    <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                                        {results.percentage >= 85 
                                            ? 'You are ready to ace the CBSE CS board programming paper. Maintain this level of logical precision!' 
                                            : 'Review your incorrect options below and examine code scopes to secure full marks in the actual exam.'
                                        }
                                    </p>
                                </div>
                            </div>

                            {/* Weak Topic Recommendations */}
                            <div style={styles.recommendationsBox}>
                                <h4 style={{ margin: '0 0 10px 0', fontSize: '12px', fontWeight: '800', textTransform: 'uppercase', color: '#fbbf24' }}>
                                    🎯 CBSE Focus Targets
                                </h4>
                                <div style={styles.recGrid}>
                                    {results.details.filter(d => !d.isCorrect).map((d, i) => (
                                        <div key={i} style={styles.recItem}>
                                            <span style={styles.recTopic}>{d.topic}</span>
                                            <span style={styles.recText}>Needs attention. Master the correct concept: *{d.answer}*</span>
                                        </div>
                                    ))}
                                    {results.score === results.total && (
                                        <div style={{ gridColumn: 'span 2', color: '#10b981', fontSize: '13px', fontWeight: '600' }}>
                                            🎉 100% Score! You have mastered all CBSE CS core Python topics.
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Detailed breakdown list */}
                            <div style={styles.breakdownBox}>
                                <h4 style={styles.breakdownTitle}>Question Audit Summary</h4>
                                <div style={styles.breakdownList}>
                                    {results.details.map((q, idx) => (
                                        <div key={q.id} style={styles.qDetailRow}>
                                            <div style={styles.qDetailHeader}>
                                                {q.isCorrect ? <CheckCircle2 size={16} color="#10b981" /> : <XCircle size={16} color="#f43f5e" />}
                                                <span style={{ fontWeight: '700', fontSize: '13px', color: '#fff' }}>Q{idx + 1}: {q.topic}</span>
                                            </div>
                                            <p style={{ margin: '8px 0 4px 0', fontSize: '13px', color: 'var(--text-secondary)' }}>{q.question}</p>
                                            
                                            <div style={styles.qAnswersRow}>
                                                <div style={styles.ansBox}>Your Answer: <span style={{ color: q.isCorrect ? '#10b981' : '#f43f5e', fontWeight: 'bold' }}>{q.userAns || '(None)'}</span></div>
                                                {!q.isCorrect && <div style={styles.ansBox}>Correct Answer: <span style={{ color: '#10b981', fontWeight: 'bold' }}>{q.answer}</span></div>}
                                            </div>
                                            <p style={styles.qExpText}>*{q.explanation}*</p>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <button style={styles.closeMockBtn} onClick={onClose}>
                                Close Mock Center
                            </button>
                        </div>
                    ) : (
                        /* Quiz Active Layout */
                        <div style={styles.activeQuizLayout}>
                            <div style={styles.quizProgressRow}>
                                <span style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-muted)' }}>
                                    QUESTION {currentIdx + 1} OF {MOCK_QUESTIONS.length}
                                </span>
                                <div style={styles.progressTracker}>
                                    <div style={{
                                        ...styles.progressTrackerFill,
                                        width: `${((currentIdx + 1) / MOCK_QUESTIONS.length) * 100}%`
                                    }} />
                                </div>
                            </div>

                            <div style={styles.questionPanel}>
                                <span style={styles.questionTopic}>{MOCK_QUESTIONS[currentIdx].topic}</span>
                                <h3 style={styles.questionTitle}>{MOCK_QUESTIONS[currentIdx].question}</h3>

                                {MOCK_QUESTIONS[currentIdx].code && (
                                    <div style={styles.codeWrapper}>
                                        <pre style={styles.codeText}>{MOCK_QUESTIONS[currentIdx].code}</pre>
                                    </div>
                                )}

                                <div style={styles.optionsCol}>
                                    {MOCK_QUESTIONS[currentIdx].options.map((opt, i) => {
                                        const isSelected = answers[MOCK_QUESTIONS[currentIdx].id] === opt;
                                        return (
                                            <button
                                                key={i}
                                                style={{
                                                    ...styles.optionBtn,
                                                    borderColor: isSelected ? 'var(--color-primary)' : 'var(--border-color)',
                                                    backgroundColor: isSelected ? 'rgba(59, 130, 246, 0.08)' : 'var(--bg-tertiary)',
                                                    color: isSelected ? 'var(--color-primary)' : 'var(--text-primary)',
                                                    fontWeight: isSelected ? '700' : '500'
                                                }}
                                                onClick={() => handleSelectOption(opt)}
                                            >
                                                <div style={{
                                                    ...styles.optionIndex,
                                                    backgroundColor: isSelected ? 'var(--color-primary)' : 'rgba(255,255,255,0.03)',
                                                    color: isSelected ? '#fff' : 'var(--text-muted)'
                                                }}>{String.fromCharCode(65 + i)}</div>
                                                <span>{opt}</span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            <div style={styles.navigationRow}>
                                <button
                                    style={{ ...styles.navBtn, opacity: currentIdx === 0 ? 0.3 : 1 }}
                                    disabled={currentIdx === 0}
                                    onClick={() => setCurrentIdx(prev => prev - 1)}
                                >
                                    <ChevronLeft size={16} /> Back
                                </button>
                                
                                {currentIdx < MOCK_QUESTIONS.length - 1 ? (
                                    <button
                                        style={styles.navBtn}
                                        onClick={() => setCurrentIdx(prev => prev + 1)}
                                    >
                                        Next <ChevronRight size={16} />
                                    </button>
                                ) : (
                                    <button style={styles.submitExamBtn} onClick={handleSubmit}>
                                        Submit Exam Paper
                                    </button>
                                )}
                            </div>
                        </div>
                    )}
                </div>

            </div>
        </div>
    );
};

const styles = {
    overlay: {
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0,0,0,0.75)',
        backdropFilter: 'blur(8px)',
        zIndex: 1100,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px'
    },
    container: {
        width: '100%',
        maxWidth: '680px',
        maxHeight: '90vh',
        backgroundColor: 'var(--bg-secondary)',
        border: '1px solid var(--border-color)',
        borderRadius: '24px',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        boxShadow: '0 25px 60px rgba(0,0,0,0.45)'
    },
    header: {
        padding: '20px 28px',
        backgroundColor: 'var(--bg-tertiary)',
        borderBottom: '1px solid var(--border-color)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
    },
    headerTitle: {
        margin: 0,
        fontSize: '16px',
        fontWeight: '700',
        color: '#fff'
    },
    timerBox: {
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        padding: '6px 14px',
        borderRadius: '14px',
        fontSize: '13px',
        fontWeight: '800',
        fontFamily: 'monospace',
        border: '1px solid rgba(59, 130, 246, 0.15)'
    },
    closeBtn: {
        background: 'none',
        border: 'none',
        color: 'var(--text-muted)',
        cursor: 'pointer',
        padding: '4px',
        display: 'flex'
    },
    body: {
        flex: 1,
        overflowY: 'auto',
        padding: '28px'
    },
    startScreen: {
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        textAlign: 'center',
        padding: '20px 0'
    },
    startText: {
        fontSize: '14px',
        color: 'var(--text-secondary)',
        lineHeight: 1.5,
        margin: '0 0 24px 0',
        maxWidth: '450px'
    },
    ruleCard: {
        width: '100%',
        maxWidth: '450px',
        backgroundColor: 'var(--bg-tertiary)',
        border: '1px solid var(--border-color)',
        borderRadius: '16px',
        padding: '20px',
        textAlign: 'left',
        marginBottom: '28px'
    },
    rulesList: {
        margin: 0,
        padding: 0,
        listStyle: 'none',
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
        fontSize: '13px',
        color: 'var(--text-primary)'
    },
    startBtn: {
        backgroundColor: 'var(--color-primary)',
        color: '#fff',
        border: 'none',
        padding: '12px 32px',
        borderRadius: '10px',
        fontSize: '14px',
        fontWeight: '750',
        cursor: 'pointer',
        boxShadow: '0 4px 14px var(--color-primary-glow)'
    },
    activeQuizLayout: {
        display: 'flex',
        flexDirection: 'column',
        gap: '24px'
    },
    quizProgressRow: {
        display: 'flex',
        flexDirection: 'column',
        gap: '8px'
    },
    progressTracker: {
        height: '6px',
        backgroundColor: 'var(--bg-tertiary)',
        borderRadius: '3px',
        overflow: 'hidden'
    },
    progressTrackerFill: {
        height: '100%',
        backgroundColor: 'var(--color-primary)',
        borderRadius: '3px',
        transition: 'width 0.3s'
    },
    questionPanel: {
        display: 'flex',
        flexDirection: 'column',
        gap: '12px'
    },
    questionTopic: {
        fontSize: '10px',
        fontWeight: '800',
        color: 'var(--color-primary)',
        textTransform: 'uppercase',
        letterSpacing: '1px'
    },
    questionTitle: {
        margin: 0,
        fontSize: '16px',
        fontWeight: '700',
        color: '#fff',
        lineHeight: 1.4
    },
    codeWrapper: {
        backgroundColor: '#09090b',
        border: '1px solid var(--border-color)',
        borderRadius: '8px',
        padding: '16px',
        overflowX: 'auto',
        margin: '8px 0'
    },
    codeText: {
        margin: 0,
        fontFamily: 'var(--font-mono)',
        fontSize: '12.5px',
        color: '#fbbf24',
        lineHeight: 1.4
    },
    optionsCol: {
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
        marginTop: '12px'
    },
    optionBtn: {
        border: '1px solid',
        padding: '14px 20px',
        borderRadius: '12px',
        fontSize: '14px',
        textAlign: 'left',
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        transition: 'all 0.15s'
    },
    optionIndex: {
        width: '24px',
        height: '24px',
        borderRadius: '6px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: '12px',
        fontWeight: '800'
    },
    navigationRow: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: '16px',
        paddingTop: '20px',
        borderTop: '1px solid var(--border-color)'
    },
    navBtn: {
        background: 'none',
        border: '1px solid var(--border-color)',
        color: 'var(--text-secondary)',
        padding: '8px 16px',
        borderRadius: '8px',
        cursor: 'pointer',
        fontSize: '13px',
        fontWeight: '600',
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        backgroundColor: 'var(--bg-secondary)',
        transition: 'all 0.2s'
    },
    submitExamBtn: {
        backgroundColor: '#10b981',
        color: '#fff',
        border: 'none',
        padding: '10px 24px',
        borderRadius: '8px',
        fontSize: '13px',
        fontWeight: '750',
        cursor: 'pointer',
        boxShadow: '0 4px 12px rgba(16, 185, 129, 0.2)'
    },
    resultsScreen: {
        display: 'flex',
        flexDirection: 'column',
        gap: '24px'
    },
    gradeHeader: {
        display: 'flex',
        gap: '24px',
        alignItems: 'center',
        backgroundColor: 'var(--bg-tertiary)',
        padding: '20px',
        borderRadius: '16px',
        border: '1px solid var(--border-color)'
    },
    gradeRing: {
        width: '90px',
        height: '90px',
        borderRadius: '50%',
        border: '4px solid',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(0,0,0,0.15)',
        flexShrink: 0
    },
    gradeFeedbackCol: {
        flex: 1
    },
    recommendationsBox: {
        backgroundColor: 'rgba(251,191,36,0.04)',
        border: '1px solid rgba(251,191,36,0.15)',
        borderRadius: '16px',
        padding: '16px 20px'
    },
    recGrid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
        gap: '12px'
    },
    recItem: {
        backgroundColor: 'var(--bg-tertiary)',
        border: '1px solid var(--border-color)',
        borderRadius: '8px',
        padding: '10px 12px',
        display: 'flex',
        flexDirection: 'column',
        gap: '4px'
    },
    recTopic: {
        fontSize: '11px',
        fontWeight: '800',
        color: '#fbbf24',
        textTransform: 'uppercase'
    },
    recText: {
        fontSize: '12px',
        color: 'var(--text-secondary)',
        lineHeight: 1.4
    },
    breakdownBox: {
        display: 'flex',
        flexDirection: 'column',
        gap: '14px'
    },
    breakdownTitle: {
        margin: 0,
        fontSize: '13px',
        fontWeight: '800',
        textTransform: 'uppercase',
        letterSpacing: '0.5px',
        color: 'var(--text-muted)'
    },
    breakdownList: {
        display: 'flex',
        flexDirection: 'column',
        gap: '16px'
    },
    qDetailRow: {
        backgroundColor: 'var(--bg-tertiary)',
        border: '1px solid var(--border-color)',
        borderRadius: '12px',
        padding: '16px'
    },
    qDetailHeader: {
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        marginBottom: '6px'
    },
    qAnswersRow: {
        display: 'flex',
        gap: '12px',
        margin: '10px 0',
        flexWrap: 'wrap'
    },
    ansBox: {
        fontSize: '12px',
        backgroundColor: '#09090b',
        padding: '6px 12px',
        borderRadius: '6px',
        border: '1px solid var(--border-color)'
    },
    qExpText: {
        margin: '6px 0 0 0',
        fontSize: '11.5px',
        color: 'var(--text-muted)',
        lineHeight: 1.4
    },
    closeMockBtn: {
        backgroundColor: 'var(--color-primary)',
        color: '#fff',
        border: 'none',
        padding: '12px',
        borderRadius: '10px',
        fontSize: '13px',
        fontWeight: '700',
        cursor: 'pointer',
        marginTop: '12px',
        transition: 'all 0.2s',
        boxShadow: '0 4px 12px var(--color-primary-glow)'
    }
};

export default MockExam;
