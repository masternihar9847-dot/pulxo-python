import React, { useState, useEffect, useMemo } from 'react';
import {
    Trophy, Zap, Flame, Calendar, Target,
    TrendingUp, Award, BarChart2, CheckCircle,
    ChevronRight, BookOpen, Clock, Activity,
    Rocket, Star, Shield, HelpCircle, Sparkles
} from 'lucide-react';
import { db } from '../lib/firebase';
import { ref, onValue, set } from 'firebase/database';
import { useAuth } from '../context/AuthContext';
import { PRACTICE_TOPICS, PROBLEMS } from '../data/problems';

const StudentDashboard = ({ onClose }) => {
    const { user, profile } = useAuth();
    const [solvedIds, setSolvedIds] = useState([]);
    const [activity, setActivity] = useState({});
    const [savedProgramsCount, setSavedProgramsCount] = useState(0);
    const [gamifiedProgress, setGamifiedProgress] = useState({
        solved: {},
        xp: 0,
        streak: 0
    });
    const [leaderboard, setLeaderboard] = useState([]);

    // Auto-sync stats to public leaderboard
    useEffect(() => {
        if (!user) return;
        
        const safePracticeCount = Array.isArray(solvedIds) ? solvedIds.length : 0;
        const safeSavedCount = Number(savedProgramsCount) || 0;
        const safeGamifiedXp = Number(gamifiedProgress.xp) || 0;
        const totalXp = (safePracticeCount * 100 + safeSavedCount * 50) + safeGamifiedXp;
        const currentLevel = Math.floor(safeGamifiedXp / 60) + 1;
        const displayName = profile?.name || user.displayName || (user.email ? user.email.split('@')[0] : 'Student');
        
        if (displayName && !isNaN(totalXp)) {
            set(ref(db, `leaderboard/${user.uid}`), {
                name: displayName,
                xp: totalXp,
                level: currentLevel
            });
        }
    }, [user, profile, solvedIds, savedProgramsCount, gamifiedProgress.xp]);

    useEffect(() => {
        if (!user) {
            // Load local storage fallback for gamified progress
            const localRaw = localStorage.getItem('gamified_progress');
            if (localRaw) {
                try {
                    const data = JSON.parse(localRaw);
                    setGamifiedProgress({
                        solved: data.solved || {},
                        xp: data.xp || 0,
                        streak: data.streak || 0
                    });
                } catch(e) {
                    console.error("Local storage load error in dashboard", e);
                }
            }
            return;
        }

        // Fetch solved problems
        const solvedRef = ref(db, `users/${user.uid}/progress/solved`);
        onValue(solvedRef, (snapshot) => {
            setSolvedIds(snapshot.val() || []);
        });

        // Fetch activity for heatmap
        const activityRef = ref(db, `users/${user.uid}/activity`);
        onValue(activityRef, (snapshot) => {
            setActivity(snapshot.val() || {});
        });

        // Fetch saved programs count
        const programsRef = ref(db, `users/${user.uid}/saved_programs`);
        onValue(programsRef, (snapshot) => {
            const data = snapshot.val();
            setSavedProgramsCount(data ? Object.keys(data).length : 0);
        });

        // Fetch gamified progress
        const gamifiedRef = ref(db, `users/${user.uid}/gamified_progress`);
        onValue(gamifiedRef, (snapshot) => {
            const data = snapshot.val();
            if (data) {
                setGamifiedProgress({
                    solved: data.solved || {},
                    xp: data.xp || 0,
                    streak: data.streak || 0
                });
            } else {
                setGamifiedProgress({ solved: {}, xp: 0, streak: 0 });
            }
        });

        // Fetch leaderboard data
        const leaderboardRef = ref(db, 'leaderboard');
        const unsubscribeLeaderboard = onValue(leaderboardRef, (snapshot) => {
            const data = snapshot.val();
            if (data) {
                const list = Object.keys(data).map(key => ({
                    uid: key,
                    ...data[key]
                })).sort((a, b) => b.xp - a.xp);
                setLeaderboard(list);
            } else {
                setLeaderboard([]);
            }
        });

        return () => {
            unsubscribeLeaderboard();
        };
    }, [user]);

    // Calculate Mastery per topic
    const topicMastery = useMemo(() => {
        return PRACTICE_TOPICS.map(topic => {
            const topicProblems = PROBLEMS[topic] || [];
            const solvedInTopic = topicProblems.filter(p => solvedIds.includes(p.id)).length;
            const percentage = topicProblems.length > 0
                ? Math.round((solvedInTopic / topicProblems.length) * 100)
                : 0;
            return { topic, solved: solvedInTopic, total: topicProblems.length, percentage };
        });
    }, [solvedIds]);

    // Calculate Streak
    const streakData = useMemo(() => {
        const dates = Object.keys(activity).sort().reverse();
        if (dates.length === 0) return { current: 0, max: 0 };

        const now = new Date();
        const today = now.toISOString().split('T')[0];
        const yesterday = new Date(now.getTime() - 86400000).toISOString().split('T')[0];

        let current = 0;
        // Only count streak if active today or yesterday
        if (activity[today] || activity[yesterday]) {
            let checkDate = activity[today] ? today : yesterday;
            while (activity[checkDate]) {
                current++;
                let d = new Date(checkDate);
                d.setDate(d.getDate() - 1);
                checkDate = d.toISOString().split('T')[0];
            }
        }

        // Simple max calculation for demo
        return { current, max: Math.max(current, 7) };
    }, [activity]);

    // Heatmap Data (Last 6 months)
    const heatmapWeeks = useMemo(() => {
        const weeks = [];
        let curr = new Date();
        curr.setDate(curr.getDate() - (curr.getDay() || 7) + 1); // Start of current week (Monday)

        for (let i = 0; i < 24; i++) { // 24 weeks
            const week = [];
            for (let j = 0; j < 7; j++) {
                const date = new Date(curr);
                date.setDate(date.getDate() - ((23 - i) * 7 + (6 - j)));
                const dateStr = date.toISOString().split('T')[0];
                week.push({
                    date: dateStr,
                    active: activity[dateStr] || false
                });
            }
            weeks.push(week);
        }
        return weeks;
    }, [activity]);

    return (
        <div style={styles.container} className="fadeIn">
            <style>{`
                .stat-card { transition: transform 0.2s ease; }
                .stat-card:hover { transform: translateY(-4px); }
                .heat-cell { transition: opacity 0.2s ease; }
                .heat-cell:hover { outline: 1px solid var(--color-primary); z-index: 10; }
                .mastery-row:hover { background: var(--bg-tertiary); }
                @keyframes fillChart {
                    from { stroke-dasharray: 0 100; }
                }
            `}</style>

            <div style={styles.header}>
                <div style={styles.headerLeft}>
                    <div style={styles.titleIcon}>
                        <TrendingUp size={20} color="var(--color-primary)" />
                    </div>
                    <div>
                        <h1 style={styles.title}>Learning Progress</h1>
                        <p style={styles.subtitle}>Track your path to Python mastery</p>
                    </div>
                </div>
                <button style={styles.closeBtn} onClick={onClose}><ChevronRight size={24} /></button>
            </div>

            <div style={styles.scrollContent}>
                {/* Top Highlights */}
                <div style={styles.statsGrid}>
                    <div style={styles.statCard} className="stat-card">
                        <div style={styles.statIcon}><Award color="#fbbf24" /></div>
                        <div style={styles.statInfo}>
                            <span style={styles.statLabel}>XP Earned</span>
                            <span style={styles.statValue}>{(solvedIds.length * 100 + savedProgramsCount * 50) + (gamifiedProgress.xp || 0)}</span>
                        </div>
                    </div>
                    <div style={styles.statCard} className="stat-card">
                        <div style={styles.statIcon}><CheckCircle color="#22c55e" /></div>
                        <div style={styles.statInfo}>
                            <span style={styles.statLabel}>Solved</span>
                            <span style={styles.statValue}>{solvedIds.length} <small style={{ fontSize: '12px', opacity: 0.5 }}>/ {topicMastery.reduce((a, b) => a + b.total, 0)}</small></span>
                        </div>
                    </div>
                    <div style={styles.statCard} className="stat-card">
                        <div style={styles.statIcon}><Trophy color="#a855f7" /></div>
                        <div style={styles.statInfo}>
                            <span style={styles.statLabel}>Puzzles</span>
                            <span style={styles.statValue}>{Object.keys(gamifiedProgress.solved || {}).length} <small style={{ fontSize: '12px', opacity: 0.5 }}>/ 12</small></span>
                        </div>
                    </div>
                    <div style={styles.statCard} className="stat-card">
                        <div style={styles.statIcon}><Flame color="#ef4444" /></div>
                        <div style={styles.statInfo}>
                            <span style={styles.statLabel}>Streak</span>
                            <span style={styles.statValue}>{Math.max(streakData.current, gamifiedProgress.streak || 0)} Days</span>
                        </div>
                    </div>
                    <div style={styles.statCard} className="stat-card">
                        <div style={styles.statIcon}><Activity color="#3b82f6" /></div>
                        <div style={styles.statInfo}>
                            <span style={styles.statLabel}>Programs</span>
                            <span style={styles.statValue}>{savedProgramsCount}</span>
                        </div>
                    </div>
                </div>

                <div style={styles.mainLayout}>
                    {/* Left: Mastery & Topic Breakdown */}
                    <div style={styles.leftCol}>
                        <div style={styles.sectionHeader}>
                            <Target size={18} />
                            <h3>Topic Mastery</h3>
                        </div>
                        <div style={styles.masteryList}>
                            {topicMastery.map(m => (
                                <div key={m.topic} style={styles.masteryRow} className="mastery-row">
                                    <div style={styles.topicInfo}>
                                        <span style={styles.topicName}>{m.topic}</span>
                                        <span style={styles.topicSolveCount}>{m.solved}/{m.total}</span>
                                    </div>
                                    <div style={styles.progressTrack}>
                                        <div style={{
                                            ...styles.progressFill,
                                            width: `${m.percentage}%`,
                                            backgroundColor: m.percentage > 70 ? '#22c55e' : (m.percentage > 30 ? '#eab308' : '#3b82f6')
                                        }}></div>
                                    </div>
                                    <span style={styles.percentageText}>{m.percentage}%</span>
                                </div>
                            ))}
                        </div>

                        <div style={{ ...styles.sectionHeader, marginTop: '32px' }}>
                            <Shield size={18} />
                            <h3>Achievements</h3>
                        </div>
                        <div style={styles.badgeGrid}>
                            <div style={Math.max(streakData.current, gamifiedProgress.streak || 0) >= 7 ? styles.badge : styles.badgeLocked}>
                                <Flame size={20} />
                                <span>7 Day Fire</span>
                            </div>
                            <div style={solvedIds.length >= 10 ? styles.badge : styles.badgeLocked}>
                                <Trophy size={20} />
                                <span>Problem Solver</span>
                            </div>
                            <div style={topicMastery.some(m => m.percentage === 100) ? styles.badge : styles.badgeLocked}>
                                <Star size={20} />
                                <span>Topic King</span>
                            </div>
                            <div style={savedProgramsCount >= 5 ? styles.badge : styles.badgeLocked}>
                                <Rocket size={20} />
                                <span>Creator</span>
                            </div>
                            <div style={Object.keys(gamifiedProgress.solved || {}).length >= 5 ? styles.badge : styles.badgeLocked}>
                                <Award size={20} />
                                <span>Puzzle Master</span>
                            </div>
                            <div style={Object.keys(gamifiedProgress.solved || {}).length >= 12 ? styles.badge : styles.badgeLocked}>
                                <Sparkles size={20} />
                                <span>Python Prodigy</span>
                            </div>
                        </div>
                    </div>

                    {/* Right: Activity Heatmap */}
                    <div style={styles.rightCol}>
                        <div style={styles.sectionHeader}>
                            <Calendar size={18} />
                            <h3>Skill Heatmap</h3>
                        </div>
                        <div style={styles.heatmapBox}>
                            <div style={styles.heatmapLabelRow}>
                                <span>Jul</span><span>Aug</span><span>Sep</span><span>Oct</span><span>Nov</span><span>Dec</span><span>Jan</span><span>Feb</span>
                            </div>
                            <div style={styles.heatmapGrid}>
                                {heatmapWeeks.map((week, wi) => (
                                    <div key={wi} style={styles.heatmapWeek}>
                                        {week.map((day, di) => (
                                            <div
                                                key={di}
                                                className="heat-cell"
                                                style={{
                                                    ...styles.heatCell,
                                                    backgroundColor: day.active ? 'var(--color-primary)' : 'rgba(255,255,255,0.05)',
                                                    opacity: day.active ? 1 : 0.4
                                                }}
                                                title={day.date}
                                            ></div>
                                        ))}
                                    </div>
                                ))}
                            </div>
                            <div style={styles.heatmapLegend}>
                                <span>Less</span>
                                <div style={{ ...styles.heatCell, backgroundColor: 'rgba(255,255,255,0.05)', opacity: 0.4 }}></div>
                                <div style={{ ...styles.heatCell, backgroundColor: 'var(--color-primary)', opacity: 0.4 }}></div>
                                <div style={{ ...styles.heatCell, backgroundColor: 'var(--color-primary)', opacity: 0.7 }}></div>
                                <div style={{ ...styles.heatCell, backgroundColor: 'var(--color-primary)', opacity: 1 }}></div>
                                <span>More</span>
                            </div>
                        </div>

                        <div style={{ ...styles.sectionHeader, marginTop: '32px' }}>
                            <Trophy size={18} color="#fbbf24" />
                            <h3>Global Standings</h3>
                        </div>
                        <div style={styles.leaderboardBox}>
                            {/* Podium (Top 3) */}
                            {leaderboard.length > 0 && (
                                <div style={styles.podium}>
                                    {/* 2nd Place */}
                                    {leaderboard[1] && (
                                        <div style={styles.podiumCol}>
                                            <div style={{ ...styles.podiumAvatar, borderColor: '#a1a1aa' }}>
                                                🥈
                                            </div>
                                            <span style={styles.podiumName}>{leaderboard[1].name}</span>
                                            <span style={styles.podiumXp}>{leaderboard[1].xp} XP</span>
                                            <div style={{ ...styles.podiumBar, height: '40px', backgroundColor: '#a1a1aa33', borderTop: '2px solid #a1a1aa' }}>2</div>
                                        </div>
                                    )}
                                    
                                    {/* 1st Place */}
                                    {leaderboard[0] && (
                                        <div style={styles.podiumCol}>
                                            <div style={{ ...styles.podiumAvatar, borderColor: '#fbbf24', transform: 'scale(1.1)' }}>
                                                👑
                                            </div>
                                            <span style={{ ...styles.podiumName, fontWeight: '800' }}>{leaderboard[0].name}</span>
                                            <span style={{ ...styles.podiumXp, color: '#fbbf24' }}>{leaderboard[0].xp} XP</span>
                                            <div style={{ ...styles.podiumBar, height: '60px', backgroundColor: '#fbbf2433', borderTop: '2px solid #fbbf24' }}>1</div>
                                        </div>
                                    )}

                                    {/* 3rd Place */}
                                    {leaderboard[2] && (
                                        <div style={styles.podiumCol}>
                                            <div style={{ ...styles.podiumAvatar, borderColor: '#cd7f32' }}>
                                                🥉
                                            </div>
                                            <span style={styles.podiumName}>{leaderboard[2].name}</span>
                                            <span style={styles.podiumXp}>{leaderboard[2].xp} XP</span>
                                            <div style={{ ...styles.podiumBar, height: '30px', backgroundColor: '#cd7f3233', borderTop: '2px solid #cd7f32' }}>3</div>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Standings List (Rank 4+) */}
                            <div style={styles.standingsList}>
                                {leaderboard.slice(3, 10).map((player, idx) => (
                                    <div key={player.uid} style={styles.leaderboardRow}>
                                        <span style={styles.playerRank}>{idx + 4}</span>
                                        <span style={styles.playerName}>{player.name}</span>
                                        <span style={styles.playerLevel}>Lvl {player.level}</span>
                                        <span style={styles.playerXp}>{player.xp} XP</span>
                                    </div>
                                ))}
                                {leaderboard.length === 0 && (
                                    <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-muted)' }}>
                                        No active students on the leaderboard yet.
                                    </div>
                                )}
                            </div>
                        </div>

                        <div style={styles.proTip}>
                            <Sparkles size={20} color="#fbbf24" />
                            <div>
                                <h4 style={{ margin: 0, fontSize: '14px' }}>Next Goal: {topicMastery.find(m => m.percentage < 100)?.topic || 'All Topics Mastered!'}</h4>
                                <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: 'var(--text-muted)' }}>
                                    Solving 2 more problems in this topic will unlock the <b>Logic Ninja</b> badge.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

const styles = {
    container: { height: '100%', display: 'flex', flexDirection: 'column', backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)', overflow: 'hidden' },
    header: { padding: '24px 32px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: 'var(--bg-secondary)', borderBottom: '1px solid var(--border-color)' },
    headerLeft: { display: 'flex', alignItems: 'center', gap: '16px' },
    titleIcon: { width: '40px', height: '40px', borderRadius: '12px', backgroundColor: 'var(--bg-tertiary)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--border-color)' },
    title: { margin: 0, fontSize: '20px', fontWeight: '700' },
    subtitle: { margin: '2px 0 0 0', fontSize: '13px', color: 'var(--text-muted)' },
    closeBtn: { background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '4px' },
    scrollContent: { flex: 1, overflowY: 'auto', padding: '32px' },
    statsGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '20px', marginBottom: '40px' },
    statCard: { backgroundColor: 'var(--bg-secondary)', padding: '20px', borderRadius: '20px', border: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', gap: '20px' },
    statIcon: { width: '48px', height: '48px', borderRadius: '14px', backgroundColor: 'var(--bg-tertiary)', display: 'flex', alignItems: 'center', justifyContent: 'center' },
    statInfo: { display: 'flex', flexDirection: 'column' },
    statLabel: { fontSize: '12px', color: 'var(--text-muted)', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px' },
    statValue: { fontSize: '24px', fontWeight: '800' },
    mainLayout: { display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: '40px' },
    sectionHeader: { display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px', color: 'var(--text-primary)' },
    masteryList: { display: 'flex', flexDirection: 'column', gap: '12px' },
    masteryRow: { backgroundColor: 'var(--bg-secondary)', padding: '16px', borderRadius: '16px', border: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', gap: '16px', transition: 'all 0.2s' },
    topicInfo: { width: '120px' },
    topicName: { display: 'block', fontSize: '14px', fontWeight: '700' },
    topicSolveCount: { fontSize: '11px', color: 'var(--text-muted)' },
    progressTrack: { flex: 1, height: '8px', backgroundColor: 'var(--bg-tertiary)', borderRadius: '4px', overflow: 'hidden' },
    progressFill: { height: '100%', borderRadius: '4px', transition: 'width 1s cubic-bezier(0.4, 0, 0.2, 1)' },
    percentageText: { fontSize: '14px', fontWeight: '800', width: '45px', textAlign: 'right' },
    badgeGrid: { display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px' },
    badge: { display: 'flex', alignItems: 'center', gap: '10px', padding: '12px', backgroundColor: 'var(--bg-secondary)', borderRadius: '12px', border: '1px solid var(--border-color)', fontSize: '13px', fontWeight: '600', color: '#fbbf24' },
    badgeLocked: { display: 'flex', alignItems: 'center', gap: '10px', padding: '12px', backgroundColor: 'var(--bg-tertiary)', borderRadius: '12px', border: '1px solid var(--border-color)', fontSize: '13px', fontWeight: '600', color: 'var(--text-muted)', opacity: 0.5 },
    heatmapBox: { backgroundColor: 'var(--bg-secondary)', padding: '24px', borderRadius: '24px', border: '1px solid var(--border-color)' },
    heatmapLabelRow: { display: 'flex', justifyContent: 'space-between', padding: '0 4px', marginBottom: '12px', fontSize: '11px', color: 'var(--text-muted)' },
    heatmapGrid: { display: 'flex', gap: '4px' },
    heatmapWeek: { display: 'flex', flexDirection: 'column', gap: '4px' },
    heatCell: { width: '12px', height: '12px', borderRadius: '3px' },
    heatmapLegend: { display: 'flex', alignItems: 'center', gap: '8px', justifyContent: 'flex-end', marginTop: '16px', fontSize: '11px', color: 'var(--text-muted)' },
    proTip: { marginTop: '32px', padding: '20px', backgroundColor: 'rgba(59, 130, 246, 0.1)', borderRadius: '20px', border: '1px solid rgba(59, 130, 246, 0.2)', display: 'flex', gap: '16px', alignItems: 'center' },
    leaderboardBox: { backgroundColor: 'var(--bg-secondary)', padding: '20px', borderRadius: '24px', border: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: '16px' },
    podium: { display: 'flex', justifyContent: 'center', alignItems: 'flex-end', gap: '12px', paddingBottom: '12px', borderBottom: '1px solid var(--border-color)' },
    podiumCol: { display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1 },
    podiumAvatar: { width: '40px', height: '40px', borderRadius: '50%', border: '2px solid', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '18px', backgroundColor: 'var(--bg-tertiary)', marginBottom: '6px' },
    podiumName: { fontSize: '12px', color: '#fff', maxWidth: '80px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', textAlign: 'center' },
    podiumXp: { fontSize: '11px', fontWeight: 'bold' },
    podiumBar: { width: '100%', borderRadius: '4px 4px 0 0', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', fontWeight: 'bold', color: 'var(--text-muted)', marginTop: '6px' },
    standingsList: { display: 'flex', flexDirection: 'column', gap: '8px' },
    leaderboardRow: { display: 'flex', alignItems: 'center', padding: '8px 12px', borderRadius: '8px', backgroundColor: 'var(--bg-tertiary)', fontSize: '12px', gap: '12px' },
    playerRank: { width: '16px', fontWeight: 'bold', color: 'var(--text-muted)' },
    playerName: { flex: 1, color: '#fff', fontWeight: '600' },
    playerLevel: { color: 'var(--color-primary)', fontWeight: 'bold' },
    playerXp: { fontWeight: 'bold', color: 'var(--text-secondary)' }
};

export default StudentDashboard;
