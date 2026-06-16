import React, { useState, useEffect, useMemo } from 'react';
import {
    Trophy, Zap, Flame, Award, BookOpen, Lock, ChevronRight,
    ArrowLeft, CheckCircle2, XCircle, Sparkles, AlertCircle, Play, Info
} from 'lucide-react';
import { db } from '../lib/firebase';
import { ref, onValue, set } from 'firebase/database';
import { useAuth } from '../context/AuthContext';
import { QUIZ_CHAPTERS, QUIZ_PUZZLES } from '../data/quizzes';

// Simple lightweight CSS Confetti effect helper
const ConfettiEffect = () => {
    const particles = useMemo(() => {
        return Array.from({ length: 40 }).map((_, i) => ({
            id: i,
            left: `${Math.random() * 100}%`,
            delay: `${Math.random() * 1.5}s`,
            duration: `${1.5 + Math.random() * 2}s`,
            color: ['#3b82f6', '#10b981', '#fbbf24', '#f43f5e', '#a855f7'][Math.floor(Math.random() * 5)],
            size: `${5 + Math.random() * 10}px`
        }));
    }, []);

    return (
        <div style={styles.confettiContainer}>
            {particles.map(p => (
                <div
                    key={p.id}
                    style={{
                        ...styles.confettiParticle,
                        left: p.left,
                        animationDelay: p.delay,
                        animationDuration: p.duration,
                        backgroundColor: p.color,
                        width: p.size,
                        height: p.size,
                    }}
                />
            ))}
        </div>
    );
};

const GamifiedLearning = ({ onClose }) => {
    const { user, profile } = useAuth();
    const [progress, setProgress] = useState({
        solved: {},
        xp: 0,
        streak: 0,
        lastActiveDate: ''
    });
    
    const [activeChapterId, setActiveChapterId] = useState(null);
    const [activePuzzle, setActivePuzzle] = useState(null);
    const [selectedOption, setSelectedOption] = useState(null);
    const [feedback, setFeedback] = useState(null);
    const [showConfetti, setShowConfetti] = useState(false);
    const [isLevelingUp, setIsLevelingUp] = useState(false);
    
    const [practiceSolvedCount, setPracticeSolvedCount] = useState(0);
    const [savedProgramsCount, setSavedProgramsCount] = useState(0);

    // Fetch practice stats for correct leaderboard calculations
    useEffect(() => {
        if (!user) return;
        const solvedRef = ref(db, `users/${user.uid}/progress/solved`);
        const unsub1 = onValue(solvedRef, (snapshot) => {
            const val = snapshot.val() || [];
            setPracticeSolvedCount(val.length);
        });
        const programsRef = ref(db, `users/${user.uid}/saved_programs`);
        const unsub2 = onValue(programsRef, (snapshot) => {
            const val = snapshot.val();
            setSavedProgramsCount(val ? Object.keys(val).length : 0);
        });
        return () => {
            unsub1();
            unsub2();
        };
    }, [user]);

    // Level calculator
    const levelInfo = useMemo(() => {
        const xp = progress.xp || 0;
        const xpPerLevel = 60;
        const currentLevel = Math.floor(xp / xpPerLevel) + 1;
        const nextLevelXp = currentLevel * xpPerLevel;
        const prevLevelXp = (currentLevel - 1) * xpPerLevel;
        const levelProgress = ((xp - prevLevelXp) / xpPerLevel) * 100;
        
        let title = 'Python Novice';
        let color = '#3b82f6';
        if (currentLevel === 2) { title = 'Control Flow Cadet'; color = '#10b981'; }
        else if (currentLevel === 3) { title = 'Syntax Specialist'; color = '#f59e0b'; }
        else if (currentLevel === 4) { title = 'Recursion Ranger'; color = '#8b5cf6'; }
        else if (currentLevel >= 5) { title = 'Python Prodigy'; color = '#ec4899'; }

        return { level: currentLevel, title, color, levelProgress, nextLevelXp, currentLevelXp: xp - prevLevelXp };
    }, [progress.xp]);

    // Load progress from LocalStorage or Firebase RTDB
    useEffect(() => {
        if (user) {
            // Load from Firebase
            const progressRef = ref(db, `users/${user.uid}/gamified_progress`);
            const unsubscribe = onValue(progressRef, (snapshot) => {
                const data = snapshot.val();
                if (data) {
                    setProgress({
                        solved: data.solved || {},
                        xp: data.xp || 0,
                        streak: data.streak || 0,
                        lastActiveDate: data.lastActiveDate || ''
                    });
                } else {
                    // Initialize empty structure
                    setProgress({ solved: {}, xp: 0, streak: 0, lastActiveDate: '' });
                }
            });

            // Local progress merge if any exists
            const localRaw = localStorage.getItem('gamified_progress');
            if (localRaw) {
                try {
                    const localData = JSON.parse(localRaw);
                    if (localData && (localData.xp > 0 || Object.keys(localData.solved).length > 0)) {
                        // Read current firebase value once to merge
                        onValue(progressRef, (snap) => {
                            const dbVal = snap.val() || { solved: {}, xp: 0, streak: 0, lastActiveDate: '' };
                            const mergedSolved = { ...dbVal.solved, ...localData.solved };
                            const mergedXp = Math.max(dbVal.xp || 0, Object.keys(mergedSolved).length * 20);
                            const mergedStreak = Math.max(dbVal.streak || 0, localData.streak || 0);
                            const mergedLast = dbVal.lastActiveDate || localData.lastActiveDate;
                            
                            set(progressRef, {
                                solved: mergedSolved,
                                xp: mergedXp,
                                streak: mergedStreak,
                                lastActiveDate: mergedLast
                            });
                            localStorage.removeItem('gamified_progress');
                        }, { onlyOnce: true });
                    }
                } catch (e) {
                    console.error("Local progress merge failure", e);
                }
            }

            return () => unsubscribe();
        } else {
            // Load from LocalStorage for non-authenticated users
            const localRaw = localStorage.getItem('gamified_progress');
            if (localRaw) {
                try {
                    setProgress(JSON.parse(localRaw));
                } catch (e) {
                    console.error("Local storage load error", e);
                }
            }
        }
    }, [user]);

    // Streak checking logic on load/active state
    useEffect(() => {
        const todayStr = new Date().toISOString().split('T')[0];
        const yesterdayStr = new Date(Date.now() - 86400000).toISOString().split('T')[0];

        if (progress.lastActiveDate) {
            if (progress.lastActiveDate === todayStr) {
                // Streak is fine, active today
                return;
            } else if (progress.lastActiveDate === yesterdayStr) {
                // Keep streak, just update active day next time they solve a puzzle
                return;
            } else {
                // Streak is lost if more than 1 day difference
                const updated = { ...progress, streak: 0 };
                saveProgress(updated);
            }
        }
    }, [progress.lastActiveDate]);

    const saveProgress = (updatedProgress) => {
        setProgress(updatedProgress);
        if (user) {
            set(ref(db, `users/${user.uid}/gamified_progress`), updatedProgress);
            
            // Sync user to global leaderboard instantly on solve
            const totalXp = (practiceSolvedCount * 100 + savedProgramsCount * 50) + (updatedProgress.xp || 0);
            const currentLevel = Math.floor((updatedProgress.xp || 0) / 60) + 1;
            const displayName = profile?.name || user.displayName || (user.email ? user.email.split('@')[0] : 'Student');
            if (displayName) {
                set(ref(db, `leaderboard/${user.uid}`), {
                    name: displayName,
                    xp: totalXp,
                    level: currentLevel
                });
            }
        } else {
            localStorage.setItem('gamified_progress', JSON.stringify(updatedProgress));
        }

        // Also record today's activity for the dashboard heatmap
        if (user) {
            const todayStr = new Date().toISOString().split('T')[0];
            set(ref(db, `users/${user.uid}/activity/${todayStr}`), true);
        }
    };

    const handleSelectOption = (option) => {
        if (feedback) return; // Answer locked
        setSelectedOption(option);
    };

    const handleSubmitAnswer = () => {
        if (!selectedOption || feedback) return;

        const isCorrect = selectedOption === activePuzzle.correctAnswer;
        const currentSolved = { ...progress.solved };
        const alreadySolved = currentSolved[activePuzzle.id] === true;
        let newXp = progress.xp || 0;
        let newStreak = progress.streak || 0;

        const todayStr = new Date().toISOString().split('T')[0];
        const yesterdayStr = new Date(Date.now() - 86400000).toISOString().split('T')[0];

        if (isCorrect) {
            setShowConfetti(true);
            setTimeout(() => setShowConfetti(false), 3000);

            // Grant XP only for first solve of this puzzle
            if (!alreadySolved) {
                currentSolved[activePuzzle.id] = true;
                const earnedXp = activePuzzle.points || 20;
                newXp += earnedXp;

                // Level up check
                const oldLevel = Math.floor(progress.xp / 60) + 1;
                const newLevel = Math.floor(newXp / 60) + 1;
                if (newLevel > oldLevel) {
                    setIsLevelingUp(true);
                    setTimeout(() => setIsLevelingUp(false), 4000);
                }
            }

            // Streak adjustment
            if (progress.lastActiveDate !== todayStr) {
                if (progress.lastActiveDate === yesterdayStr) {
                    newStreak += 1;
                } else if (progress.streak === 0 || !progress.lastActiveDate) {
                    newStreak = 1;
                }
            }

            const updated = {
                solved: currentSolved,
                xp: newXp,
                streak: newStreak,
                lastActiveDate: todayStr
            };
            saveProgress(updated);

            setFeedback({
                correct: true,
                explanation: activePuzzle.explanation
            });
        } else {
            setFeedback({
                correct: false,
                explanation: "Not quite right. Review the explanation details or code output sequence and try again!"
            });
        }
    };

    const handleNextPuzzle = () => {
        const currentPuzzles = QUIZ_PUZZLES[activeChapterId] || [];
        const currentIndex = currentPuzzles.findIndex(p => p.id === activePuzzle.id);
        
        setSelectedOption(null);
        setFeedback(null);

        if (currentIndex < currentPuzzles.length - 1) {
            setActivePuzzle(currentPuzzles[currentIndex + 1]);
        } else {
            // Completed all chapter puzzles
            setActivePuzzle(null);
        }
    };

    const handleClosePuzzle = () => {
        setActivePuzzle(null);
        setSelectedOption(null);
        setFeedback(null);
    };

    // Calculate solved per chapter
    const getChapterProgress = (chapterId) => {
        const puzzles = QUIZ_PUZZLES[chapterId] || [];
        const solvedMap = progress.solved || {};
        const solvedCount = puzzles.filter(p => solvedMap[p.id] === true).length;
        const percentage = puzzles.length > 0 ? Math.round((solvedCount / puzzles.length) * 100) : 0;
        return { solvedCount, total: puzzles.length, percentage };
    };

    const currentChapter = QUIZ_CHAPTERS.find(c => c.id === activeChapterId);
    const chapterPuzzles = activeChapterId ? QUIZ_PUZZLES[activeChapterId] : [];

    return (
        <div style={styles.container} className="fadeIn">
            <style>{`
                .glass-card {
                    background: var(--bg-secondary);
                    border: 1px solid var(--border-color);
                    backdrop-filter: blur(12px);
                    border-radius: 16px;
                    transition: transform 0.2s ease, box-shadow 0.2s ease;
                }
                .glass-card:hover {
                    transform: translateY(-2px);
                    box-shadow: 0 8px 30px rgba(0, 0, 0, 0.12);
                }
                .option-btn {
                    background: var(--bg-tertiary);
                    border: 1px solid var(--border-color);
                    color: var(--text-primary);
                    padding: 14px 20px;
                    border-radius: 12px;
                    text-align: left;
                    font-size: 14px;
                    font-weight: 500;
                    cursor: pointer;
                    transition: all 0.2s ease;
                    display: flex;
                    align-items: center;
                    gap: 12px;
                }
                .option-btn:hover:not(:disabled) {
                    background: var(--bg-hover);
                    border-color: var(--color-primary);
                }
                .option-btn.selected {
                    background: rgba(59, 130, 246, 0.1);
                    border-color: var(--color-primary);
                    color: var(--color-primary);
                    font-weight: 600;
                    box-shadow: 0 0 12px rgba(59, 130, 246, 0.15);
                }
                .option-btn.correct {
                    background: rgba(16, 185, 129, 0.1);
                    border-color: #10b981;
                    color: #10b981;
                }
                .option-btn.incorrect {
                    background: rgba(244, 63, 94, 0.1);
                    border-color: #f43f5e;
                    color: #f43f5e;
                }
                .chapter-progress-fill {
                    height: 100%;
                    border-radius: 4px;
                    transition: width 0.8s ease;
                }
                @keyframes fire-pulse {
                    0% { transform: scale(1); filter: drop-shadow(0 0 2px rgba(239, 68, 68, 0.5)); }
                    50% { transform: scale(1.15); filter: drop-shadow(0 0 8px rgba(239, 68, 68, 0.8)); }
                    100% { transform: scale(1); filter: drop-shadow(0 0 2px rgba(239, 68, 68, 0.5)); }
                }
                .fire-pulse-icon {
                    animation: fire-pulse 2s infinite ease-in-out;
                }
                @keyframes levelup-anim {
                    0% { transform: scale(0.7); opacity: 0; }
                    50% { transform: scale(1.1); }
                    100% { transform: scale(1); opacity: 1; }
                }
                .level-up-card {
                    animation: levelup-anim 0.5s forwards cubic-bezier(0.175, 0.885, 0.32, 1.275);
                }
                @keyframes confetti-fall {
                    0% { transform: translateY(-10px) rotate(0deg); opacity: 1; }
                    100% { transform: translateY(100vh) rotate(720deg); opacity: 0; }
                }
                .confetti-p {
                    position: absolute;
                    top: 0;
                    border-radius: 2px;
                    animation: confetti-fall linear forwards;
                    pointer-events: none;
                }
            `}</style>

            {showConfetti && <ConfettiEffect />}

            {/* Level Up Modal */}
            {isLevelingUp && (
                <div style={styles.modalOverlay}>
                    <div style={styles.levelUpCard} className="level-up-card">
                        <Award size={64} color="#fbbf24" style={{ marginBottom: '16px' }} />
                        <h2 style={{ fontSize: '28px', fontWeight: '800', margin: '0 0 8px 0', color: '#fbbf24' }}>LEVEL UP!</h2>
                        <p style={{ margin: '0 0 16px 0', fontSize: '15px' }}>
                            Congratulations! You advanced to
                        </p>
                        <div style={{
                            backgroundColor: `${levelInfo.color}1c`,
                            border: `1px solid ${levelInfo.color}`,
                            color: levelInfo.color,
                            padding: '10px 24px',
                            borderRadius: '20px',
                            fontSize: '18px',
                            fontWeight: '700',
                            marginBottom: '20px'
                        }}>
                            Level {levelInfo.level}: {levelInfo.title}
                        </div>
                        <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: 0 }}>
                            Keep solving coding puzzles to unlock master achievements.
                        </p>
                    </div>
                </div>
            )}

            {/* Top Stat Dashboard Banner */}
            <div style={styles.header}>
                <div style={styles.headerLeft}>
                    <div style={styles.titleIcon}>
                        <Trophy size={20} color="var(--color-primary)" />
                    </div>
                    <div>
                        <h1 style={styles.title}>Python Puzzle Arena</h1>
                        <p style={styles.subtitle}>Gamified python learning for CBSE 12th</p>
                    </div>
                </div>
                
                <div style={styles.headerRight}>
                    {/* XP Level display */}
                    <div style={styles.levelContainer}>
                        <div style={styles.levelBadge}>
                            <Award size={16} color={levelInfo.color} />
                            <span style={{ fontWeight: '700', color: levelInfo.color }}>Lvl {levelInfo.level}</span>
                        </div>
                        <div style={styles.levelProgressContainer}>
                            <div style={styles.levelTextRow}>
                                <span style={{ fontSize: '11px', fontWeight: '600' }}>{levelInfo.title}</span>
                                <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{levelInfo.currentLevelXp}/60 XP</span>
                            </div>
                            <div style={styles.progressBarBg}>
                                <div style={{
                                    ...styles.progressBarFill,
                                    width: `${levelInfo.levelProgress}%`,
                                    backgroundColor: levelInfo.color
                                }} />
                            </div>
                        </div>
                    </div>

                    {/* Streak flame badge */}
                    <div style={styles.streakBadge}>
                        <Flame size={18} color="#ef4444" className={progress.streak > 0 ? "fire-pulse-icon" : ""} />
                        <span style={{ fontWeight: '700', color: progress.streak > 0 ? '#ef4444' : 'var(--text-muted)' }}>
                            {progress.streak} Day{progress.streak !== 1 ? 's' : ''}
                        </span>
                    </div>

                    {!user && (
                        <div style={styles.syncNotice}>
                            <Info size={14} color="#f59e0b" />
                            <span>Progress saved locally. Sign in to backup.</span>
                        </div>
                    )}
                </div>
            </div>

            <div style={styles.scrollContent}>
                {activePuzzle ? (
                    /* Active Puzzle workspace view */
                    <div style={styles.puzzleWorkspace}>
                        <div style={styles.puzzleCard} className="glass-card">
                            <div style={styles.puzzleHeader}>
                                <button style={styles.backBtn} onClick={handleClosePuzzle}>
                                    <ArrowLeft size={16} /> Back to Chapter
                                </button>
                                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                                    <span style={{
                                        ...styles.diffBadge,
                                        color: activePuzzle.difficulty === 'Easy' ? '#10b981' : (activePuzzle.difficulty === 'Medium' ? '#f59e0b' : '#f43f5e'),
                                        backgroundColor: activePuzzle.difficulty === 'Easy' ? 'rgba(16, 185, 129, 0.1)' : (activePuzzle.difficulty === 'Medium' ? 'rgba(245, 158, 11, 0.1)' : 'rgba(244, 63, 94, 0.1)'),
                                        borderColor: activePuzzle.difficulty === 'Easy' ? 'rgba(16, 185, 129, 0.2)' : (activePuzzle.difficulty === 'Medium' ? 'rgba(245, 158, 11, 0.2)' : 'rgba(244, 63, 94, 0.2)'),
                                    }}>
                                        {activePuzzle.difficulty}
                                    </span>
                                    <span style={styles.pointsBadge}>
                                        <Zap size={12} fill="#fbbf24" color="#fbbf24" /> +{activePuzzle.points} XP
                                    </span>
                                </div>
                            </div>

                            <div style={styles.puzzleBody}>
                                <h3 style={styles.puzzleTitle}>{activePuzzle.title}</h3>
                                <p style={styles.puzzleQuestion}>{activePuzzle.question}</p>

                                {activePuzzle.code && (
                                    <div style={styles.codeBlockContainer}>
                                        <div style={styles.codeLang}>PYTHON PUZZLE</div>
                                        <pre style={styles.codeContent}>{activePuzzle.code}</pre>
                                    </div>
                                )}

                                <div style={styles.optionsContainer}>
                                    {activePuzzle.options.map((opt, i) => {
                                        let btnClass = "option-btn";
                                        if (selectedOption === opt) btnClass += " selected";
                                        if (feedback) {
                                            if (opt === activePuzzle.correctAnswer) btnClass += " correct";
                                            else if (selectedOption === opt) btnClass += " incorrect";
                                        }

                                        return (
                                            <button
                                                key={i}
                                                className={btnClass}
                                                onClick={() => handleSelectOption(opt)}
                                                disabled={feedback !== null}
                                            >
                                                <div style={styles.optionIndex}>{String.fromCharCode(65 + i)}</div>
                                                <span style={{ fontFamily: activePuzzle.type === 'output' ? 'monospace' : 'inherit' }}>{opt}</span>
                                            </button>
                                        );
                                    })}
                                </div>

                                {feedback && (
                                    <div style={{
                                        ...styles.feedbackContainer,
                                        backgroundColor: feedback.correct ? 'rgba(16, 185, 129, 0.08)' : 'rgba(244, 63, 94, 0.08)',
                                        borderColor: feedback.correct ? 'rgba(16, 185, 129, 0.2)' : 'rgba(244, 63, 94, 0.2)',
                                    }}>
                                        <div style={styles.feedbackTitleRow}>
                                            {feedback.correct ? (
                                                <>
                                                    <CheckCircle2 size={18} color="#10b981" />
                                                    <span style={{ color: '#10b981', fontWeight: '700' }}>Correct Answer!</span>
                                                </>
                                            ) : (
                                                <>
                                                    <XCircle size={18} color="#f43f5e" />
                                                    <span style={{ color: '#f43f5e', fontWeight: '700' }}>Incorrect Attempt</span>
                                                </>
                                            )}
                                        </div>
                                        <p style={styles.feedbackText}>{feedback.explanation}</p>
                                    </div>
                                )}
                            </div>

                            <div style={styles.puzzleFooter}>
                                {!feedback ? (
                                    <button
                                        style={{
                                            ...styles.submitBtn,
                                            opacity: selectedOption ? 1 : 0.6,
                                            cursor: selectedOption ? 'pointer' : 'not-allowed'
                                        }}
                                        onClick={handleSubmitAnswer}
                                        disabled={!selectedOption}
                                    >
                                        Check Answer
                                    </button>
                                ) : (
                                    <button
                                        style={styles.nextBtn}
                                        onClick={feedback.correct ? handleNextPuzzle : () => {
                                            setSelectedOption(null);
                                            setFeedback(null);
                                        }}
                                    >
                                        {feedback.correct ? 'Next Challenge' : 'Try Again'}
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                ) : activeChapterId ? (
                    /* Chapter's puzzle list selection view */
                    <div style={styles.chapterSelection}>
                        <div style={styles.chapterHeaderRow}>
                            <button style={styles.backBtn} onClick={() => setActiveChapterId(null)}>
                                <ArrowLeft size={16} /> Back to Chapters
                            </button>
                            <h2 style={styles.chapterTitle}>{currentChapter.title}</h2>
                        </div>
                        <p style={styles.chapterDesc}>{currentChapter.description}</p>

                        <div style={styles.puzzleGrid}>
                            {(chapterPuzzles || []).map((puzzle, index) => {
                                const isSolved = (progress.solved || {})[puzzle.id] === true;
                                
                                return (
                                    <div
                                        key={puzzle.id}
                                        style={styles.puzzleSelectionCard}
                                        className="glass-card"
                                        onClick={() => setActivePuzzle(puzzle)}
                                    >
                                        <div style={styles.puzzleSelectionHeader}>
                                            <span style={styles.puzzleIndex}>Challenge {index + 1}</span>
                                            {isSolved ? (
                                                <div style={styles.solvedBadge}>
                                                    <Sparkles size={12} color="#10b981" />
                                                    <span>Solved</span>
                                                </div>
                                            ) : (
                                                <div style={styles.unsolvedBadge}>
                                                    <Play size={10} fill="var(--color-primary)" color="var(--color-primary)" />
                                                    <span>Play</span>
                                                </div>
                                            )}
                                        </div>
                                        <h4 style={styles.puzzleTitleText}>{puzzle.title}</h4>
                                        <p style={styles.puzzleSummaryText}>
                                            {puzzle.question.length > 80 ? `${puzzle.question.slice(0, 80)}...` : puzzle.question}
                                        </p>
                                        <div style={styles.puzzleSelectionFooter}>
                                            <span style={{
                                                ...styles.diffText,
                                                color: puzzle.difficulty === 'Easy' ? '#10b981' : (puzzle.difficulty === 'Medium' ? '#f59e0b' : '#f43f5e'),
                                            }}>
                                                {puzzle.difficulty}
                                            </span>
                                            <span style={styles.xpBonus}>+{puzzle.points} XP</span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                ) : (
                    /* Chapters grid overview */
                    <div style={styles.chaptersSection}>
                        <div style={styles.introBlock}>
                            <div style={styles.introLeft}>
                                <Sparkles size={24} color="#fbbf24" style={{ marginBottom: '8px' }} />
                                <h2 style={{ fontSize: '22px', fontWeight: '800', margin: '0 0 6px 0' }}>Welcome to the Puzzle Arena!</h2>
                                <p style={{ fontSize: '14px', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.5 }}>
                                    Solve interactive, code-based puzzle challenges to earn Python XP, maintain daily streaks, and levels. Topics are aligned directly with the CBSE Class 12 Python syllabus.
                                </p>
                            </div>
                            <div style={styles.introRight}>
                                <div style={styles.introStat}>
                                    <span style={styles.introStatVal}>
                                        {Object.keys(progress.solved).length} / {Object.values(QUIZ_PUZZLES).flat().length}
                                    </span>
                                    <span style={styles.introStatLbl}>Puzzles Solved</span>
                                </div>
                                <div style={styles.introStat}>
                                    <span style={styles.introStatVal}>{progress.xp || 0}</span>
                                    <span style={styles.introStatLbl}>Total XP</span>
                                </div>
                            </div>
                        </div>

                        <h3 style={{ fontSize: '16px', fontWeight: '700', marginBottom: '16px', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-muted)' }}>
                            Available Chapters
                        </h3>

                        <div style={styles.chaptersGrid}>
                            {QUIZ_CHAPTERS.map(ch => {
                                const { solvedCount, total, percentage } = getChapterProgress(ch.id);

                                return (
                                    <div
                                        key={ch.id}
                                        style={styles.chapterCard}
                                        className="glass-card"
                                        onClick={() => setActiveChapterId(ch.id)}
                                    >
                                        <div style={styles.chapterCardTop}>
                                            <div style={styles.chapterBookIcon}>
                                                <BookOpen size={20} color="var(--color-primary)" />
                                            </div>
                                            <span style={styles.chapterSolveFraction}>{solvedCount}/{total} Solved</span>
                                        </div>
                                        <h4 style={styles.chapterCardTitle}>{ch.title}</h4>
                                        <p style={styles.chapterCardDesc}>{ch.description}</p>
                                        
                                        <div style={styles.chapterCardFooter}>
                                            <div style={styles.chapterProgressWrapper}>
                                                <div style={styles.chapterProgressTrack}>
                                                    <div
                                                        className="chapter-progress-fill"
                                                        style={{
                                                            width: `${percentage}%`,
                                                            backgroundColor: percentage === 100 ? '#10b981' : 'var(--color-primary)'
                                                        }}
                                                    />
                                                </div>
                                                <span style={styles.chapterProgressPercent}>{percentage}%</span>
                                            </div>
                                            <div style={styles.enterChapterBtn}>
                                                <ChevronRight size={16} />
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

const styles = {
    container: {
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: 'var(--bg-primary)',
        color: 'var(--text-primary)',
        overflow: 'hidden'
    },
    header: {
        padding: '20px 32px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: 'var(--bg-secondary)',
        borderBottom: '1px solid var(--border-color)',
        flexWrap: 'wrap',
        gap: '16px'
    },
    headerLeft: {
        display: 'flex',
        alignItems: 'center',
        gap: '16px'
    },
    titleIcon: {
        width: '40px',
        height: '40px',
        borderRadius: '12px',
        backgroundColor: 'var(--bg-tertiary)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        border: '1px solid var(--border-color)'
    },
    title: {
        margin: 0,
        fontSize: '18px',
        fontWeight: '700'
    },
    subtitle: {
        margin: '2px 0 0 0',
        fontSize: '12px',
        color: 'var(--text-muted)'
    },
    headerRight: {
        display: 'flex',
        alignItems: 'center',
        gap: '24px',
        flexWrap: 'wrap'
    },
    levelContainer: {
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        backgroundColor: 'var(--bg-tertiary)',
        padding: '6px 12px',
        borderRadius: '12px',
        border: '1px solid var(--border-color)'
    },
    levelBadge: {
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        padding: '4px 8px',
        borderRadius: '8px',
        backgroundColor: 'rgba(255,255,255,0.03)',
        fontSize: '12px'
    },
    levelProgressContainer: {
        display: 'flex',
        flexDirection: 'column',
        width: '120px'
    },
    levelTextRow: {
        display: 'flex',
        justifyContent: 'space-between',
        marginBottom: '4px'
    },
    progressBarBg: {
        height: '6px',
        backgroundColor: 'var(--border-color)',
        borderRadius: '3px',
        overflow: 'hidden'
    },
    progressBarFill: {
        height: '100%',
        borderRadius: '3px',
        transition: 'width 0.5s ease-in-out'
    },
    streakBadge: {
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        backgroundColor: 'var(--bg-tertiary)',
        border: '1px solid var(--border-color)',
        padding: '8px 14px',
        borderRadius: '12px',
        fontSize: '13px'
    },
    syncNotice: {
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        fontSize: '11px',
        color: '#f59e0b',
        backgroundColor: 'rgba(245, 158, 11, 0.05)',
        border: '1px solid rgba(245, 158, 11, 0.15)',
        padding: '6px 12px',
        borderRadius: '8px'
    },
    scrollContent: {
        flex: 1,
        overflowY: 'auto',
        padding: '32px'
    },
    chaptersSection: {
        maxWidth: '1000px',
        margin: '0 auto',
        display: 'flex',
        flexDirection: 'column',
        gap: '24px'
    },
    introBlock: {
        background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.1) 0%, rgba(147, 51, 234, 0.05) 100%)',
        border: '1px solid rgba(59, 130, 246, 0.15)',
        borderRadius: '20px',
        padding: '24px 32px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '24px'
    },
    introLeft: {
        flex: '1 1 500px'
    },
    introRight: {
        display: 'flex',
        gap: '24px'
    },
    introStat: {
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        backgroundColor: 'var(--bg-secondary)',
        border: '1px solid var(--border-color)',
        padding: '16px 24px',
        borderRadius: '16px',
        minWidth: '120px'
    },
    introStatVal: {
        fontSize: '24px',
        fontWeight: '850',
        color: 'var(--color-primary)'
    },
    introStatLbl: {
        fontSize: '11px',
        color: 'var(--text-muted)',
        marginTop: '4px',
        fontWeight: '600',
        textTransform: 'uppercase'
    },
    chaptersGrid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(400px, 1fr))',
        gap: '24px',
        '@media (maxWidth: 768px)': {
            gridTemplateColumns: '1fr'
        }
    },
    chapterCard: {
        padding: '24px',
        cursor: 'pointer',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px'
    },
    chapterCardTop: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
    },
    chapterBookIcon: {
        width: '36px',
        height: '36px',
        borderRadius: '8px',
        backgroundColor: 'var(--bg-tertiary)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        border: '1px solid var(--border-color)'
    },
    chapterSolveFraction: {
        fontSize: '12px',
        fontWeight: '600',
        color: 'var(--text-muted)'
    },
    chapterCardTitle: {
        margin: 0,
        fontSize: '16px',
        fontWeight: '700',
        color: '#fff'
    },
    chapterCardDesc: {
        margin: 0,
        fontSize: '13px',
        color: 'var(--text-muted)',
        lineHeight: 1.5,
        flex: 1
    },
    chapterCardFooter: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginTop: '12px',
        paddingTop: '12px',
        borderTop: '1px solid var(--border-color)'
    },
    chapterProgressWrapper: {
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        flex: 1
    },
    chapterProgressTrack: {
        height: '8px',
        backgroundColor: 'var(--bg-tertiary)',
        borderRadius: '4px',
        flex: 1,
        overflow: 'hidden'
    },
    chapterProgressPercent: {
        fontSize: '12px',
        fontWeight: '750',
        width: '35px',
        textAlign: 'right'
    },
    enterChapterBtn: {
        width: '28px',
        height: '28px',
        borderRadius: '50%',
        backgroundColor: 'var(--bg-tertiary)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        border: '1px solid var(--border-color)',
        color: 'var(--text-muted)'
    },
    chapterSelection: {
        maxWidth: '1000px',
        margin: '0 auto'
    },
    chapterHeaderRow: {
        display: 'flex',
        alignItems: 'center',
        gap: '16px',
        marginBottom: '8px'
    },
    backBtn: {
        background: 'none',
        color: 'var(--text-muted)',
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        fontSize: '13px',
        cursor: 'pointer',
        fontWeight: '500',
        padding: '6px 12px',
        borderRadius: '8px',
        border: '1px solid var(--border-color)',
        backgroundColor: 'var(--bg-secondary)',
        transition: 'all 0.2s'
    },
    chapterTitle: {
        margin: 0,
        fontSize: '20px',
        fontWeight: '800'
    },
    chapterDesc: {
        fontSize: '14px',
        color: 'var(--text-muted)',
        margin: '0 0 24px 0',
        paddingLeft: '4px'
    },
    puzzleGrid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
        gap: '20px'
    },
    puzzleSelectionCard: {
        padding: '18px',
        cursor: 'pointer',
        display: 'flex',
        flexDirection: 'column',
        gap: '10px'
    },
    puzzleSelectionHeader: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
    },
    puzzleIndex: {
        fontSize: '11px',
        color: 'var(--text-muted)',
        fontWeight: '600',
        textTransform: 'uppercase'
    },
    solvedBadge: {
        display: 'flex',
        alignItems: 'center',
        gap: '4px',
        backgroundColor: 'rgba(16, 185, 129, 0.08)',
        color: '#10b981',
        padding: '3px 8px',
        borderRadius: '12px',
        fontSize: '10px',
        fontWeight: '700',
        border: '1px solid rgba(16, 185, 129, 0.15)'
    },
    unsolvedBadge: {
        display: 'flex',
        alignItems: 'center',
        gap: '4px',
        backgroundColor: 'rgba(59, 130, 246, 0.08)',
        color: 'var(--color-primary)',
        padding: '3px 8px',
        borderRadius: '12px',
        fontSize: '10px',
        fontWeight: '700',
        border: '1px solid rgba(59, 130, 246, 0.15)'
    },
    puzzleTitleText: {
        margin: 0,
        fontSize: '14px',
        fontWeight: '700',
        color: '#fff'
    },
    puzzleSummaryText: {
        margin: 0,
        fontSize: '12px',
        color: 'var(--text-muted)',
        lineHeight: 1.4,
        flex: 1
    },
    puzzleSelectionFooter: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: '8px',
        paddingTop: '8px',
        borderTop: '1px solid var(--border-color)',
        fontSize: '11px'
    },
    diffText: {
        fontWeight: '700',
        textTransform: 'uppercase'
    },
    xpBonus: {
        color: '#fbbf24',
        fontWeight: '700'
    },
    puzzleWorkspace: {
        maxWidth: '720px',
        margin: '0 auto'
    },
    puzzleCard: {
        padding: '28px'
    },
    puzzleHeader: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '20px'
    },
    diffBadge: {
        fontSize: '11px',
        fontWeight: '700',
        padding: '4px 10px',
        borderRadius: '6px',
        textTransform: 'uppercase',
        border: '1px solid'
    },
    pointsBadge: {
        fontSize: '11px',
        fontWeight: '750',
        color: '#fbbf24',
        backgroundColor: 'rgba(251, 191, 36, 0.08)',
        padding: '4px 10px',
        borderRadius: '6px',
        border: '1px solid rgba(251, 191, 36, 0.15)',
        display: 'flex',
        alignItems: 'center',
        gap: '4px'
    },
    puzzleBody: {
        display: 'flex',
        flexDirection: 'column',
        gap: '16px'
    },
    puzzleTitle: {
        margin: 0,
        fontSize: '18px',
        fontWeight: '800',
        color: '#fff'
    },
    puzzleQuestion: {
        margin: 0,
        fontSize: '14px',
        color: 'var(--text-primary)',
        lineHeight: 1.5
    },
    codeBlockContainer: {
        backgroundColor: '#09090b',
        borderRadius: '8px',
        border: '1px solid var(--border-color)',
        overflow: 'hidden',
        margin: '8px 0'
    },
    codeLang: {
        fontSize: '9px',
        fontWeight: '800',
        backgroundColor: '#18181b',
        color: 'var(--text-muted)',
        padding: '6px 12px',
        borderBottom: '1px solid var(--border-color)',
        letterSpacing: '0.5px'
    },
    codeContent: {
        margin: 0,
        padding: '16px',
        fontFamily: 'Consolas, Monaco, monospace',
        fontSize: '13px',
        color: '#3b82f6',
        overflowX: 'auto',
        lineHeight: '1.5'
    },
    optionsContainer: {
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
        marginTop: '12px'
    },
    optionIndex: {
        width: '24px',
        height: '24px',
        borderRadius: '6px',
        backgroundColor: 'var(--bg-tertiary)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: '12px',
        fontWeight: '700',
        border: '1px solid var(--border-color)'
    },
    feedbackContainer: {
        border: '1px solid',
        borderRadius: '12px',
        padding: '16px',
        marginTop: '16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '8px'
    },
    feedbackTitleRow: {
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        fontSize: '14px'
    },
    feedbackText: {
        margin: 0,
        fontSize: '13px',
        lineHeight: 1.5,
        color: 'var(--text-primary)'
    },
    puzzleFooter: {
        display: 'flex',
        justifyContent: 'flex-end',
        marginTop: '28px',
        paddingTop: '20px',
        borderTop: '1px solid var(--border-color)'
    },
    submitBtn: {
        backgroundColor: 'var(--color-primary)',
        color: '#fff',
        border: 'none',
        padding: '10px 24px',
        borderRadius: '8px',
        fontSize: '14px',
        fontWeight: '700',
        transition: 'all 0.2s',
        boxShadow: '0 4px 12px var(--color-primary-glow)'
    },
    nextBtn: {
        backgroundColor: '#10b981',
        color: '#fff',
        border: 'none',
        padding: '10px 24px',
        borderRadius: '8px',
        fontSize: '14px',
        fontWeight: '750',
        cursor: 'pointer',
        boxShadow: '0 4px 12px rgba(16, 185, 129, 0.2)'
    },
    modalOverlay: {
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0,0,0,0.7)',
        backdropFilter: 'blur(8px)',
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px'
    },
    levelUpCard: {
        backgroundColor: 'var(--bg-secondary)',
        border: '2px solid #fbbf24',
        borderRadius: '24px',
        padding: '32px 48px',
        maxWidth: '400px',
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        textAlign: 'center',
        boxShadow: '0 10px 40px rgba(251, 191, 36, 0.2)'
    },
    confettiContainer: {
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        pointerEvents: 'none',
        zIndex: 999,
        overflow: 'hidden'
    },
    confettiParticle: {
        position: 'absolute',
        top: '-20px',
        animationName: 'confetti-fall',
        animationTimingFunction: 'linear',
        animationFillMode: 'forwards'
    }
};

export default GamifiedLearning;
