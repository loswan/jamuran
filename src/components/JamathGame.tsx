import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  GameState,
  GameMode,
  CharacterType,
  PlayerProfile,
  NpcMember,
  PancerState,
  PlayerCircleState,
  GameScore,
  RoomState,
  JamathLevelSelection,
  JAMATH_LEVELS,
  QuestionUserAnswer,
  RichMathQuestion,
  ScoreBreakdown,
  calculateScoreBreakdown
} from '../types/game';
import { audioManager } from '../audio/gamelanAudio';
import { playUIClick } from '../audio/uiSound';
import { drawVectorCharacter, drawHandHoldingRing } from '../renderer/characterRenderer';
import {
  MATH_QUESTIONS,
  JAMUR_COMMANDS,
  LEVEL_QUESTIONS,
  validateQuestionAnswer
} from '../data/mathQuestions';

import { HowToPlayModal } from './HowToPlayModal';
import { IdentitySetupModal } from './IdentitySetupModal';
import { ModeSelectModal } from './ModeSelectModal';
import { RoomJoinCreateModal } from './RoomJoinCreateModal';
import { LobbyView } from './LobbyView';
import { OrientationPrompt } from './OrientationPrompt';
import { MathSuccessTransition } from './MathSuccessTransition';
import { ScoreboardBadge } from './ScoreboardBadge';
import { MainMenuOverlay } from './MainMenuOverlay';
import { PauseOverlay } from './PauseOverlay';
import { LeaderboardModal } from './LeaderboardModal';
import {
  GameContainer,
  GameHeader,
  RotationPaddles,
  MathQuestionPanel,
  MathControlDock,
  RetryBanner,
  TurnNominationModal
} from './GameComponents';
import { multiplayerService } from '../services/multiplayerService';
import { jamuranAudioController } from '../services/jamuranAudioController';
import { MathQuestion } from '../types/game';
import { useFullscreen } from '../hooks/useFullscreen';

const CIRCLE_PLAYER_COUNT = 7;
const NPC_COUNT = CIRCLE_PLAYER_COUNT - 1;
const CIRCLE_ANGLE_STEP = (Math.PI * 2) / CIRCLE_PLAYER_COUNT;

function getQuestionsForLevel(level: JamathLevelSelection): RichMathQuestion[] {
  if (level === 'ALL') {
    return [...LEVEL_QUESTIONS].sort((a, b) => a.level - b.level || a.id - b.id);
  }
  return LEVEL_QUESTIONS.filter((q) => q.level === level);
}

export const JamathGame: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasContainerRef = useRef<HTMLDivElement | null>(null);
  const viewportSizeRef = useRef<{ width: number; height: number }>({
    width: typeof window !== 'undefined' ? window.innerWidth : 800,
    height: typeof window !== 'undefined' ? window.innerHeight : 450
  });

  // Fullscreen Mode Controller
  const {
    isFullscreen,
    message: fullscreenMessage,
    toggleFullscreen,
    dismissMessage: dismissFullscreenMessage
  } = useFullscreen();

  // App Navigation States
  const [appScreen, setAppScreen] = useState<'GAME' | 'LOBBY'>('GAME');
  const [showIdentityModal, setShowIdentityModal] = useState<boolean>(false);
  const [showModeModal, setShowModeModal] = useState<boolean>(false);
  const [showRoomModal, setShowRoomModal] = useState<boolean>(false);
  const [isHelpOpen, setIsHelpOpen] = useState<boolean>(false);
  const [showManualScoreboard, setShowManualScoreboard] = useState<boolean>(false);

  // Player & Game Configuration
  const [gameMode, setGameMode] = useState<GameMode>('INDIVIDUAL');
  const [playerProfile, setPlayerProfile] = useState<PlayerProfile>({
    id: multiplayerService.getPlayerId(),
    name: 'Siswa Jamath',
    character: 'boy',
    colorVariant: 0,
    joinedAt: Date.now()
  });

  // Game internal state for Singleplayer & Multiplayer
  const [gameState, setGameState] = useState<GameState>('MENU');
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [currentLyric, setCurrentLyric] = useState<string>('Mari bermain Jamuran!');
  const [serverRoomState, setServerRoomState] = useState<RoomState | null>(null);
  const serverRoomStateRef = useRef<RoomState | null>(null);
  const phaseCompleteSentRef = useRef<GameState | null>(null);

  // In-Game Pause States
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const isPausedRef = useRef<boolean>(false);
  const wasAudioPlayingBeforePauseRef = useRef<boolean>(false);

  // Transition and question celebration state
  const [solvedQuestion, setSolvedQuestion] = useState<MathQuestion | null>(null);
  const currentChallengeQuestionRef = useRef<MathQuestion | null>(null);
  const [selectedLevel, setSelectedLevel] = useState<JamathLevelSelection>('ALL');
  const [activeRichQuestion, setActiveRichQuestion] = useState<RichMathQuestion | null>(null);
  const [lastFeedbackMessage, setLastFeedbackMessage] = useState<string | null>(null);
  const [lastScoreBreakdown, setLastScoreBreakdown] = useState<ScoreBreakdown | null>(null);
  const [challengeElapsedSeconds, setChallengeElapsedSeconds] = useState<number>(0);
  const [challengeMaxTurnTime, setChallengeMaxTurnTime] = useState<number>(45);
  const [singleFastAnswerCount, setSingleFastAnswerCount] = useState<number>(0);
  const [showEndGameConfirm, setShowEndGameConfirm] = useState<boolean>(false);
  const challengeLocalAnchorRef = useRef<{ elapsedAtSync: number; syncedAtMs: number } | null>(null);
  const singleQuestionStartMsRef = useRef<number>(Date.now());

  // Singleplayer Score
  const [singleScore, setSingleScore] = useState<GameScore>({
    current: 0,
    highScore: 0,
    streak: 0,
    round: 1,
    totalAnswered: 0,
    correctCount: 0
  });

  // Mutable Game Loop State
  const stateRef = useRef({
    gameMode: 'INDIVIDUAL' as GameMode,
    gameState: 'MENU' as GameState,
    playerProfile: {
      id: multiplayerService.getPlayerId(),
      name: 'Siswa Jamath',
      character: 'boy' as CharacterType,
      colorVariant: 0,
      joinedAt: Date.now()
    } as PlayerProfile,
    score: {
      current: 0,
      highScore: 0,
      streak: 0,
      round: 1,
      totalAnswered: 0,
      correctCount: 0
    },
    questionIndex: 0,
    currentQuestion: MATH_QUESTIONS[0],
    selectedLevel: 'ALL' as JamathLevelSelection,
    levelQuestions: [] as RichMathQuestion[],
    richQuestionIndex: 0,
    currentRichQuestion: null as RichMathQuestion | null,
    lastFeedbackMessage: null as string | null,
    numberLineMin: -5,
    numberLineMax: 5,
    numberLineCurrent: MATH_QUESTIONS[0].start,
    numberLineStart: MATH_QUESTIONS[0].start,
    activeCommand: JAMUR_COMMANDS[0],
    commandDialogElapsed: 0,
    actionElapsed: 0,
    feedbackElapsed: 0,
    feedbackResult: null as 'correct' | 'wrong' | null,
    pressedKeys: {
      ArrowLeft: false,
      ArrowRight: false
    },
    player: {
      angle: -Math.PI / 2,
      direction: 1,
      angularSpeed: 2.2,
      radius: 0,
      isMoving: false,
      walkTimer: 0,
      walkFrame: 0,
      directionRow: 0,
      flipHorizontal: false,
      x: 0,
      y: 0,
      previousX: null,
      previousY: null
    } as PlayerCircleState,
    npcs: [] as NpcMember[],
    pancer: {
      character: 'boy',
      name: 'Pancer',
      x: 0,
      y: 0,
      directionRow: 0,
      frame: 0,
      commandNumber: 1
    } as PancerState,
    lastFrameTime: performance.now(),
    confetti: [] as { x: number; y: number; vx: number; vy: number; color: string; size: number }[],
    victorySparkles: [] as { x: number; y: number; vx: number; vy: number; rot: number; size: number; alpha: number }[]
  });

  // Initialize NPCs once
  useEffect(() => {
    const npcNames = ['Budi', 'Ayu', 'Doni', 'Ratih', 'Joko', 'Dewi'];
    stateRef.current.npcs = Array.from({ length: NPC_COUNT }, (_, index) => ({
      id: `npc-${index}`,
      name: npcNames[index % npcNames.length],
      angleOffset: CIRCLE_ANGLE_STEP * (index + 1),
      character: index % 2 === 0 ? 'girl' : 'boy',
      directionRow: 0,
      flipHorizontal: false,
      x: 0,
      y: 0,
      colorVariant: index + 1
    }));
  }, []);

  // Sync React states to ref
  useEffect(() => {
    stateRef.current.gameState = gameState;
  }, [gameState]);

  useEffect(() => {
    stateRef.current.gameMode = gameMode;
  }, [gameMode]);

  useEffect(() => {
    stateRef.current.playerProfile = playerProfile;
  }, [playerProfile]);

  // Subscribe to Multiplayer Service Events
  useEffect(() => {
    let prevPhase: string | null = null;
    let prevPancerGroup: string | null = null;

    const applyRoomState = (roomState: RoomState) => {
      serverRoomStateRef.current = roomState;
      setServerRoomState(roomState);

      if (roomState.mode === 'GROUP') {
        if (stateRef.current.gameMode !== 'GROUP') {
          stateRef.current.gameMode = 'GROUP';
          setGameMode('GROUP');
        }

        // Synchronize screen navigation for ALL clients (Host & Player 2+)
        if (roomState.phase === 'LOBBY') {
          setAppScreen('LOBBY');
        } else {
          setAppScreen('GAME');
        }

        const isPhaseChange = prevPhase !== roomState.phase;

        if (isPhaseChange) {
          phaseCompleteSentRef.current = null;
        }

        // Reset local phase animation timers cleanly on phase transitions
        if (isPhaseChange && roomState.phase === 'JAMUR_COMMAND') {
          stateRef.current.commandDialogElapsed = 0;
          audioManager.playWhistle();
        } else if (isPhaseChange && roomState.phase === 'JAMUR_ACTION') {
          stateRef.current.actionElapsed = 0;
        } else if (isPhaseChange && (roomState.phase === 'FEEDBACK_CORRECT' || roomState.phase === 'FEEDBACK_WRONG')) {
          stateRef.current.feedbackElapsed = 0;
        }

        // Obstacle success sound when completing JAMUR_ACTION
        if (isPhaseChange && prevPhase === 'JAMUR_ACTION') {
          audioManager.playObstacleSuccess();
        }

        // Pancer transition sound when entering TURN_NOMINATION or when Pancer changes
        if (
          (isPhaseChange && roomState.phase === 'TURN_NOMINATION') ||
          (prevPancerGroup && roomState.pancerGroupId && prevPancerGroup !== roomState.pancerGroupId)
        ) {
          audioManager.playPancerTransition();
        }

        const previousPhaseBeforeUpdate = prevPhase;
        prevPhase = roomState.phase;
        prevPancerGroup = roomState.pancerGroupId;

        setGameState(roomState.phase);
        stateRef.current.gameState = roomState.phase;
        stateRef.current.currentQuestion = roomState.currentQuestion;
        stateRef.current.questionIndex = roomState.questionIndex;
        stateRef.current.selectedLevel = roomState.selectedLevel ?? 'ALL';
        setSelectedLevel(stateRef.current.selectedLevel);
        stateRef.current.lastFeedbackMessage = roomState.lastFeedbackMessage ?? null;
        setLastFeedbackMessage(roomState.lastFeedbackMessage ?? null);
        // Keep the just-answered rich question visible during feedback; update on non-feedback phases
        if (roomState.phase !== 'FEEDBACK_CORRECT' && roomState.phase !== 'FEEDBACK_WRONG') {
          stateRef.current.richQuestionIndex = roomState.richQuestionIndex ?? 0;
          stateRef.current.currentRichQuestion = roomState.currentRichQuestion ?? null;
          setActiveRichQuestion(roomState.currentRichQuestion ?? null);
        } else if (!stateRef.current.currentRichQuestion && roomState.currentRichQuestion) {
          stateRef.current.currentRichQuestion = roomState.currentRichQuestion;
          setActiveRichQuestion(roomState.currentRichQuestion);
        }
        stateRef.current.numberLineCurrent = roomState.numberLineCurrent;
        stateRef.current.numberLineStart = roomState.numberLineStart;
        stateRef.current.activeCommand = roomState.activeCommand;
        stateRef.current.feedbackResult = roomState.feedbackResult;

        // Anti clock-skew local monotonic anchor synced from server remaining time
        if (roomState.phase === 'MATH_CHALLENGE') {
          const maxT = roomState.maxTurnTime || 45;
          const remaining = roomState.turnTimeRemaining ?? maxT;
          const elapsedAtSync = Math.max(0, maxT - remaining);
          challengeLocalAnchorRef.current = {
            elapsedAtSync,
            syncedAtMs: performance.now()
          };
          setChallengeMaxTurnTime(maxT);
          setChallengeElapsedSeconds(elapsedAtSync);
        } else if (isPhaseChange) {
          challengeLocalAnchorRef.current = null;
          if (roomState.phase === 'MUSIC_PLAYING' || roomState.phase === 'LOBBY') {
            setChallengeElapsedSeconds(0);
          }
        }

        // Sync Jamuran audio ONLY on phase change (prevents restarting track on mid-phase updates)
        if (isPhaseChange) {
          if (roomState.phase === 'MUSIC_PLAYING') {
            jamuranAudioController.playCirclingForRound(roomState.roundNumber || 1);
          } else if (roomState.phase === 'JAMUR_COMMAND') {
            const round = roomState.roundNumber || 1;
            const circlingTrackIndex = round % 2 !== 0 ? 0 : 2;
            jamuranAudioController.playCommandForCirclingTrack(circlingTrackIndex);
          } else if (roomState.phase === 'JAMUR_ACTION') {
            if (previousPhaseBeforeUpdate !== 'JAMUR_COMMAND') {
              const round = roomState.roundNumber || 1;
              const circlingTrackIndex = round % 2 !== 0 ? 0 : 2;
              jamuranAudioController.playCommandForCirclingTrack(circlingTrackIndex);
            }
          } else {
            jamuranAudioController.pause();
          }
        }

        // Keep track of current challenge question so victory transition screen displays the exact solved formula
        if (roomState.currentQuestion) {
          currentChallengeQuestionRef.current = roomState.currentQuestion;
        }

        // Celebrate on correct with screen transition
        if (isPhaseChange && roomState.phase === 'FEEDBACK_CORRECT') {
          setSolvedQuestion(currentChallengeQuestionRef.current || roomState.currentQuestion);
          audioManager.playCorrect();
          spawnConfetti();
          spawnVictorySparkles();
        } else if (isPhaseChange && roomState.phase === 'FEEDBACK_WRONG') {
          audioManager.playWrong();
        } else if (isPhaseChange && roomState.phase === 'FINAL_LEADERBOARD') {
          setShowEndGameConfirm(false);
          setSolvedQuestion(null);
          setLastScoreBreakdown(null);
          spawnConfetti();
          spawnVictorySparkles();
        } else if (isPhaseChange && (roomState.phase === 'MUSIC_PLAYING' || roomState.phase === 'LOBBY')) {
          setSolvedQuestion(null);
          setLastScoreBreakdown(null);
          setShowEndGameConfirm(false);
          if (roomState.phase === 'LOBBY') {
            jamuranAudioController.stop();
            jamuranAudioController.resetToBeginning();
          }
        }
      }
    };

    const unsubscribeState = multiplayerService.onStateUpdate(applyRoomState);
    const unsubscribeGameStarted = multiplayerService.onGameStarted((roomState) => {
      setAppScreen('GAME');
      applyRoomState(roomState);
    });

    return () => {
      unsubscribeState();
      unsubscribeGameStarted();
    };
  }, []);

  // Anchor local speed timer cleanly when entering MATH_CHALLENGE in INDIVIDUAL mode
  useEffect(() => {
    if (gameState === 'MATH_CHALLENGE' && gameMode === 'INDIVIDUAL') {
      challengeLocalAnchorRef.current = {
        elapsedAtSync: 0,
        syncedAtMs: performance.now()
      };
      singleQuestionStartMsRef.current = Date.now();
      setChallengeMaxTurnTime(45);
      setChallengeElapsedSeconds(0);
    } else if (gameState === 'MUSIC_PLAYING' || gameState === 'MENU') {
      challengeLocalAnchorRef.current = null;
      setChallengeElapsedSeconds(0);
      if (gameMode === 'INDIVIDUAL') {
        setLastScoreBreakdown(null);
      }
    } else if (gameState !== 'MATH_CHALLENGE') {
      challengeLocalAnchorRef.current = null;
    }
  }, [gameState, gameMode]);

  // Smooth 200ms UI countdown & 5-second fast-bonus indicator driven by local monotonic anchor
  useEffect(() => {
    if (gameState !== 'MATH_CHALLENGE') return;
    const interval = window.setInterval(() => {
      if (isPausedRef.current) return;
      const anchor = challengeLocalAnchorRef.current;
      if (!anchor) return;
      const elapsed = Math.min(
        challengeMaxTurnTime,
        Math.max(0, anchor.elapsedAtSync + (performance.now() - anchor.syncedAtMs) / 1000)
      );
      setChallengeElapsedSeconds(elapsed);
    }, 200);
    return () => window.clearInterval(interval);
  }, [gameState, challengeMaxTurnTime]);

  // Audio mute toggle
  const toggleMute = useCallback(() => {
    const muted = audioManager.toggleMute();
    jamuranAudioController.setMuted(muted);
    setIsMuted(muted);
  }, []);

  // Pause & Resume Controllers
  const handlePause = useCallback(() => {
    if (stateRef.current.gameState === 'MENU') return;
    if (isPausedRef.current) return;

    isPausedRef.current = true;
    setIsPaused(true);

    wasAudioPlayingBeforePauseRef.current = jamuranAudioController.isPlaying();
    jamuranAudioController.pause();
  }, []);

  const handleResume = useCallback(() => {
    if (!isPausedRef.current) return;

    isPausedRef.current = false;
    setIsPaused(false);
    stateRef.current.lastFrameTime = performance.now();

    if (wasAudioPlayingBeforePauseRef.current && stateRef.current.gameState === 'MUSIC_PLAYING') {
      jamuranAudioController.resume();
    }
  }, []);

  const handleTogglePause = useCallback(() => {
    if (isPausedRef.current) {
      handleResume();
    } else {
      handlePause();
    }
  }, [handlePause, handleResume]);

  const handleReturnToMenuFromPause = useCallback(() => {
    isPausedRef.current = false;
    setIsPaused(false);
    jamuranAudioController.stop();
    jamuranAudioController.resetToBeginning();
    if (stateRef.current.gameMode === 'GROUP') {
      multiplayerService.leaveRoom();
      serverRoomStateRef.current = null;
      setServerRoomState(null);
    }
    setAppScreen('GAME');
    setShowEndGameConfirm(false);
    stateRef.current.gameState = 'MENU';
    setGameState('MENU');
  }, []);

  // Auto-pause when user leaves the tab (switches tab, minimizes, switches mobile app)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        if (stateRef.current.gameState !== 'MENU' && appScreen === 'GAME' && !isPausedRef.current) {
          handlePause();
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [appScreen, handlePause]);

  // Keyboard shortcut listener (Esc / P to toggle pause during active gameplay)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }

      if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
        if (
          gameState !== 'MENU' &&
          appScreen === 'GAME' &&
          !showModeModal &&
          !showRoomModal &&
          !showIdentityModal &&
          !isHelpOpen
        ) {
          e.preventDefault();
          audioManager.playClick();
          handleTogglePause();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [gameState, appScreen, showModeModal, showRoomModal, showIdentityModal, isHelpOpen, handleTogglePause]);

  // Confetti particles spawner using dynamic viewport center
  const spawnConfetti = (centerX?: number, centerY?: number) => {
    const cx = centerX ?? (viewportSizeRef.current.width / 2);
    const cy = centerY ?? (viewportSizeRef.current.height / 2);
    const colors = ['#ffd166', '#84e1bc', '#f4d7a1', '#e53e3e', '#63b3ed', '#f687b3'];
    const particles = [];
    for (let i = 0; i < 45; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 2 + Math.random() * 7;
      particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 3,
        color: colors[Math.floor(Math.random() * colors.length)],
        size: 4 + Math.random() * 6
      });
    }
    stateRef.current.confetti = particles;
  };

  // Golden victory sparkles spawner for correct answer screen transition
  const spawnVictorySparkles = (centerX?: number, centerY?: number) => {
    const cx = centerX ?? (viewportSizeRef.current.width * 0.5);
    const cy = centerY ?? (viewportSizeRef.current.height * 0.5);
    const sparkles = [];
    for (let i = 0; i < 28; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.2 + Math.random() * 4.0;
      sparkles.push({
        x: cx + (Math.random() - 0.5) * 80,
        y: cy + (Math.random() - 0.5) * 40,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.5,
        rot: Math.random() * Math.PI * 2,
        size: 5 + Math.random() * 7,
        alpha: 1.0
      });
    }
    stateRef.current.victorySparkles = sparkles;
  };

  // Track ended callback for sequence: 1.mp3 -> 2.mp3 -> 3.mp3 -> 4.mp3 -> 1.mp3
  const handleTrackEnded = useCallback((completedTrackIndex: number, nextTrackIndex: number) => {
    const st = stateRef.current;

    if (st.gameMode === 'GROUP') {
      const room = serverRoomStateRef.current;
      const isHost = Boolean(room && room.hostId === st.playerProfile.id);
      if (!isHost || !room) return;

      if ((completedTrackIndex === 0 || completedTrackIndex === 2) && room.phase === 'MUSIC_PLAYING') {
        if (phaseCompleteSentRef.current !== 'MUSIC_PLAYING') {
          phaseCompleteSentRef.current = 'MUSIC_PLAYING';
          multiplayerService.phaseComplete('MUSIC_PLAYING');
        }
      } else if ((completedTrackIndex === 1 || completedTrackIndex === 3) && room.phase === 'JAMUR_ACTION') {
        if (phaseCompleteSentRef.current !== 'JAMUR_ACTION') {
          phaseCompleteSentRef.current = 'JAMUR_ACTION';
          multiplayerService.phaseComplete('JAMUR_ACTION');
        }
      }
      return;
    }

    if (st.gameMode !== 'INDIVIDUAL') return;

    if (completedTrackIndex === 0 || completedTrackIndex === 2) {
      // Circling track ended (1.mp3 or 3.mp3)! Play whistle, transition to command, and start command audio
      audioManager.playWhistle();
      st.gameState = 'JAMUR_COMMAND';
      setGameState('JAMUR_COMMAND');

      const targetCommandId = completedTrackIndex === 0 ? 'gagak' : 'kethek';
      const cmd = JAMUR_COMMANDS.find((c) => c.id === targetCommandId) || JAMUR_COMMANDS[0];
      st.activeCommand = cmd;
      st.commandDialogElapsed = 0;
      st.actionElapsed = 0;
      st.player.isMoving = false;

      // Play corresponding command track (2.mp3: Jamur Gagak, or 4.mp3: Kethek Menek)
      jamuranAudioController.playTrack(nextTrackIndex);
    } else if (completedTrackIndex === 1 || completedTrackIndex === 3) {
      // Command track ended (2.mp3 or 4.mp3)! Player successfully held pose
      audioManager.playObstacleSuccess();
      st.gameState = 'MATH_CHALLENGE';
      st.feedbackResult = null;
      setGameState('MATH_CHALLENGE');
      jamuranAudioController.pause();
    }
  }, []);

  // Set up audio controller callbacks on mount
  useEffect(() => {
    jamuranAudioController.preloadAll();
    jamuranAudioController.setCallbacks(
      (lyric) => {
        setCurrentLyric(lyric);
      },
      (completedTrackIndex, nextTrackIndex) => {
        handleTrackEnded(completedTrackIndex, nextTrackIndex);
      }
    );
  }, [handleTrackEnded]);

  // Start Single Player Game
  const startSingleplayerGame = useCallback(() => {
    audioManager.playClick();
    const st = stateRef.current;
    st.gameState = 'MUSIC_PLAYING';
    setGameState('MUSIC_PLAYING');

    const pool = getQuestionsForLevel(st.selectedLevel);
    st.levelQuestions = pool;
    st.richQuestionIndex = 0;
    st.currentRichQuestion = pool[0] ?? null;
    st.lastFeedbackMessage = null;
    setActiveRichQuestion(st.currentRichQuestion);
    setLastFeedbackMessage(null);

    st.player.angle = -Math.PI / 2;
    st.player.isMoving = false;
    st.questionIndex = 0;
    st.currentQuestion = MATH_QUESTIONS[0];
    st.numberLineStart = st.currentQuestion.start;
    st.numberLineCurrent = st.currentQuestion.start;
    st.score.round = 1;
    setSingleFastAnswerCount(0);
    setSingleScore((prev) => ({
      ...prev,
      current: 0,
      streak: 0,
      round: 1,
      totalAnswered: 0,
      correctCount: 0
    }));
    st.score = {
      ...st.score,
      current: 0,
      streak: 0,
      round: 1,
      totalAnswered: 0,
      correctCount: 0
    };

    jamuranAudioController.resetToBeginning();
    jamuranAudioController.playCirclingForRound(1);
  }, []);

  // Move player on Number Line
  const moveMathPlayer = useCallback(
    (direction: number) => {
      const st = stateRef.current;
      if (st.gameState !== 'MATH_CHALLENGE') return;

      if (st.gameMode === 'GROUP' && serverRoomState) {
        const myGroupId = serverRoomState.players[playerProfile.id]?.groupId;
        const isTargetGroup = myGroupId === serverRoomState.activeTargetGroupId;
        if (!isTargetGroup && !serverRoomState.players[playerProfile.id]?.isHost) {
          return;
        }

        const next = Math.max(
          serverRoomState.numberLineMin,
          Math.min(serverRoomState.numberLineMax, serverRoomState.numberLineCurrent + direction)
        );
        multiplayerService.moveNumberLine(next);
        audioManager.playStep(direction > 0);
      } else {
        const next = Math.max(
          st.numberLineMin,
          Math.min(st.numberLineMax, st.numberLineCurrent + direction)
        );
        if (next !== st.numberLineCurrent) {
          st.numberLineCurrent = next;
          st.player.directionRow = direction > 0 ? 2 : 1;
          st.player.flipHorizontal = direction > 0;
          audioManager.playStep(direction > 0);
        }
      }
    },
    [serverRoomState, playerProfile.id]
  );

  const setDirectMathPosition = useCallback(
    (num: number) => {
      const st = stateRef.current;
      if (st.gameState !== 'MATH_CHALLENGE') return;

      if (st.gameMode === 'GROUP' && serverRoomState) {
        const myGroupId = serverRoomState.players[playerProfile.id]?.groupId;
        const isTargetGroup = myGroupId === serverRoomState.activeTargetGroupId;
        if (!isTargetGroup && !serverRoomState.players[playerProfile.id]?.isHost) {
          return;
        }

        const clamped = Math.max(serverRoomState.numberLineMin, Math.min(serverRoomState.numberLineMax, num));
        multiplayerService.moveNumberLine(clamped);
        audioManager.playStep(clamped > serverRoomState.numberLineCurrent);
      } else {
        const clamped = Math.max(st.numberLineMin, Math.min(st.numberLineMax, num));
        if (clamped !== st.numberLineCurrent) {
          const dir = clamped > st.numberLineCurrent ? 1 : -1;
          st.numberLineCurrent = clamped;
          st.player.directionRow = dir > 0 ? 2 : 1;
          st.player.flipHorizontal = dir > 0;
          audioManager.playStep(dir > 0);
        }
      }
    },
    [serverRoomState, playerProfile.id]
  );

  // Submit Answer
  const submitAnswer = useCallback(() => {
    const st = stateRef.current;
    if (st.gameState !== 'MATH_CHALLENGE') return;

    if (st.gameMode === 'GROUP' && serverRoomState) {
      multiplayerService.submitAnswer(serverRoomState.numberLineCurrent);
    } else {
      const isCorrect = st.numberLineCurrent === st.currentQuestion.answer;
      st.feedbackResult = isCorrect ? 'correct' : 'wrong';
      st.feedbackElapsed = 0;
      st.gameState = isCorrect ? 'FEEDBACK_CORRECT' : 'FEEDBACK_WRONG';
      setGameState(st.gameState);

      if (isCorrect) {
        setSolvedQuestion(st.currentQuestion);
        audioManager.playCorrect();
        const elapsedSec = Math.max(
          0,
          Math.round(((Date.now() - singleQuestionStartMsRef.current) / 1000) * 10) / 10
        );
        const breakdown = calculateScoreBreakdown(100, elapsedSec);
        setLastScoreBreakdown(breakdown);
        if (breakdown.speedTier === 'KILAT') {
          setSingleFastAnswerCount((c) => c + 1);
        }
        const newScore = {
          ...st.score,
          current: st.score.current + breakdown.totalAwarded,
          highScore: Math.max(st.score.highScore, st.score.current + breakdown.totalAwarded),
          streak: st.score.streak + 1,
          round: st.score.round + 1,
          totalAnswered: st.score.totalAnswered + 1,
          correctCount: st.score.correctCount + 1
        };
        st.score = newScore;
        setSingleScore(newScore);
        spawnConfetti();
        spawnVictorySparkles();
      } else {
        setLastScoreBreakdown(null);
        audioManager.playWrong();
        const newScore = {
          ...st.score,
          streak: 0,
          totalAnswered: st.score.totalAnswered + 1
        };
        st.score = newScore;
        setSingleScore(newScore);
      }
    }
  }, [serverRoomState]);

  // Submit Rich Question Answer (MULTIPLE_CHOICE, TRUE_FALSE, MATCHING, GROUPING, SHORT_ANSWER, MULTI_BLANK)
  const submitRichAnswer = useCallback(
    (answerPayload: unknown) => {
      const st = stateRef.current;
      if (st.gameState !== 'MATH_CHALLENGE') return;

      if (st.gameMode === 'GROUP' && serverRoomState) {
        multiplayerService.submitRichAnswer(answerPayload as QuestionUserAnswer);
      } else {
        const currentRich = st.currentRichQuestion;
        if (!currentRich) return;

        const isCorrect = validateQuestionAnswer(
          currentRich,
          answerPayload as QuestionUserAnswer
        );
        const feedbackMsg = isCorrect
          ? currentRich.feedbackCorrect
          : currentRich.feedbackWrong;

        st.feedbackResult = isCorrect ? 'correct' : 'wrong';
        st.lastFeedbackMessage = feedbackMsg;
        setLastFeedbackMessage(feedbackMsg);
        st.feedbackElapsed = 0;
        st.gameState = isCorrect ? 'FEEDBACK_CORRECT' : 'FEEDBACK_WRONG';
        setGameState(st.gameState);

        if (isCorrect) {
          setSolvedQuestion(st.currentQuestion);
          audioManager.playCorrect();
          const elapsedSec = Math.max(
            0,
            Math.round(((Date.now() - singleQuestionStartMsRef.current) / 1000) * 10) / 10
          );
          const breakdown = calculateScoreBreakdown(currentRich.basePoints, elapsedSec);
          setLastScoreBreakdown(breakdown);
          if (breakdown.speedTier === 'KILAT') {
            setSingleFastAnswerCount((c) => c + 1);
          }
          const gained = breakdown.totalAwarded;
          const newScore = {
            ...st.score,
            current: st.score.current + gained,
            highScore: Math.max(st.score.highScore, st.score.current + gained),
            streak: st.score.streak + 1,
            round: st.score.round + 1,
            totalAnswered: st.score.totalAnswered + 1,
            correctCount: st.score.correctCount + 1
          };
          st.score = newScore;
          setSingleScore(newScore);
          spawnConfetti();
          spawnVictorySparkles();
        } else {
          setLastScoreBreakdown(null);
          audioManager.playWrong();
          const newScore = {
            ...st.score,
            streak: 0,
            totalAnswered: st.score.totalAnswered + 1
          };
          st.score = newScore;
          setSingleScore(newScore);
        }
      }
    },
    [serverRoomState]
  );

  // Singleplayer continue after feedback
  const continueSingleplayerToNextRound = useCallback(() => {
    const st = stateRef.current;
    let roundNum = st.questionIndex + 2;

    if (st.levelQuestions.length > 0) {
      const nextRichIndex = st.richQuestionIndex + 1;
      if (nextRichIndex >= st.levelQuestions.length) {
        jamuranAudioController.stop();
        spawnConfetti();
        spawnVictorySparkles();
        st.gameState = 'ROUND_VICTORY';
        setGameState('ROUND_VICTORY');
        return;
      }

      st.richQuestionIndex = nextRichIndex;
      st.currentRichQuestion = st.levelQuestions[nextRichIndex];
      st.lastFeedbackMessage = null;
      setActiveRichQuestion(st.currentRichQuestion);
      setLastFeedbackMessage(null);

      st.questionIndex = nextRichIndex % MATH_QUESTIONS.length;
      st.currentQuestion = MATH_QUESTIONS[st.questionIndex];
      roundNum = nextRichIndex + 1;
    } else {
      const nextQIndex = st.questionIndex + 1;

      // If all questions are completed, transition to victory!
      if (nextQIndex >= MATH_QUESTIONS.length) {
        jamuranAudioController.stop();
        spawnConfetti();
        spawnVictorySparkles();
        st.gameState = 'ROUND_VICTORY';
        setGameState('ROUND_VICTORY');
        return;
      }

      st.questionIndex = nextQIndex;
      st.currentQuestion = MATH_QUESTIONS[st.questionIndex];
      roundNum = st.questionIndex + 1;
    }

    st.numberLineStart = st.currentQuestion.start;
    st.numberLineCurrent = st.currentQuestion.start;
    st.feedbackResult = null;

    // Rotate center Pancer identity for variety & play traditional kendang transition
    const pancerChar: CharacterType = roundNum % 2 === 1 ? 'boy' : 'girl';
    st.pancer.character = pancerChar;
    st.pancer.name = pancerChar === 'boy' ? 'Pancer Bagio' : 'Pancer Siti';
    audioManager.playPancerTransition();

    st.score.round = roundNum;
    setSingleScore((prev) => ({ ...prev, round: roundNum }));

    st.gameState = 'MUSIC_PLAYING';
    setGameState('MUSIC_PLAYING');
    setSolvedQuestion(null);

    // Play next circling track (1.mp3 on odd rounds, 3.mp3 on even rounds)
    jamuranAudioController.playCirclingForRound(roundNum);
  }, []);

  // Singleplayer retry
  const retrySingleplayerQuestion = useCallback(() => {
    const st = stateRef.current;
    st.numberLineCurrent = st.numberLineStart;
    st.feedbackResult = null;
    st.lastFeedbackMessage = null;
    setLastFeedbackMessage(null);
    setLastScoreBreakdown(null);
    challengeLocalAnchorRef.current = {
      elapsedAtSync: 0,
      syncedAtMs: performance.now()
    };
    singleQuestionStartMsRef.current = Date.now();
    setChallengeElapsedSeconds(0);
    st.gameState = 'MATH_CHALLENGE';
    setGameState('MATH_CHALLENGE');
  }, []);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }
      const st = stateRef.current;
      const isRichChallenge =
        st.gameState === 'MATH_CHALLENGE' &&
        st.currentRichQuestion !== null &&
        st.currentRichQuestion.format !== 'NUMBER_LINE';
      if (isRichChallenge) {
        return;
      }

      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        st.pressedKeys.ArrowLeft = true;
        if (st.gameState === 'MATH_CHALLENGE') {
          moveMathPlayer(-1);
        }
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        st.pressedKeys.ArrowRight = true;
        if (st.gameState === 'MATH_CHALLENGE') {
          moveMathPlayer(1);
        }
      } else if (e.key === 'Enter') {
        if (st.gameState === 'MATH_CHALLENGE') {
          submitAnswer();
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const st = stateRef.current;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        st.pressedKeys.ArrowLeft = false;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        st.pressedKeys.ArrowRight = false;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [moveMathPlayer, submitAnswer]);

  // Main Canvas Render Loop with ResizeObserver System
  useEffect(() => {
    if (appScreen !== 'GAME') return;
    const canvas = canvasRef.current;
    const container = canvasContainerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;

    const handleResize = (targetWidth: number, targetHeight: number) => {
      if (targetWidth <= 0 || targetHeight <= 0) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      // Store logical dimensions for all game loop & coordinate calculations
      viewportSizeRef.current = {
        width: targetWidth,
        height: targetHeight
      };

      // Set internal canvas bitmap buffer dimensions scaled by DPR
      canvas.width = Math.round(targetWidth * dpr);
      canvas.height = Math.round(targetHeight * dpr);

      // Set explicit display style to perfectly match container
      canvas.style.width = `${targetWidth}px`;
      canvas.style.height = `${targetHeight}px`;

      // Reset transformations and scale context for crisp retina rendering
      ctx.resetTransform();
      ctx.scale(dpr, dpr);
    };

    // Initial measurement
    const initialRect = container.getBoundingClientRect();
    const initW = initialRect.width || window.innerWidth;
    const initH = initialRect.height || window.innerHeight;
    handleResize(initW, initH);

    // Responsive ResizeObserver dynamically adapting to mobile landscape viewport changes
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        let width = 0;
        let height = 0;

        if (entry.contentBoxSize) {
          const boxSize = Array.isArray(entry.contentBoxSize)
            ? entry.contentBoxSize[0]
            : entry.contentBoxSize;
          width = boxSize.inlineSize;
          height = boxSize.blockSize;
        }

        if (!width || !height) {
          width = entry.contentRect.width;
          height = entry.contentRect.height;
        }

        if (width > 0 && height > 0) {
          handleResize(width, height);
        }
      }
    });

    resizeObserver.observe(container);

    // Fallback listener for window resize & orientation rotation
    const onWindowResize = () => {
      if (container) {
        const rect = container.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          handleResize(rect.width, rect.height);
        }
      }
    };

    window.addEventListener('resize', onWindowResize);
    window.addEventListener('orientationchange', onWindowResize);

    const loop = (timestamp: number) => {
      const st = stateRef.current;
      const currentRoomState = serverRoomStateRef.current;
      const actualDelta = Math.min((timestamp - st.lastFrameTime) / 1000, 0.05);
      st.lastFrameTime = timestamp;

      // When game is paused, freeze animation & physics elapsed delta
      const deltaTime = isPausedRef.current ? 0 : actualDelta;

      const { width: w, height: h } = viewportSizeRef.current;
      if (w <= 0 || h <= 0) {
        animationFrameId = requestAnimationFrame(loop);
        return;
      }

      const isLandscape = w > h;

      ctx.clearRect(0, 0, w, h);

      // Compact header offset in landscape
      const topOffset = isLandscape ? Math.max(38, Math.min(48, h * 0.12)) : 52;
      const availH = Math.max(1, h - topOffset);
      const centerX = w / 2;
      const centerY = topOffset + availH * 0.5;

      // Sizing adapted to landscape screen height while preserving element proportions
      const arenaH = Math.max(24, Math.min(availH * 0.94, 680));
      const arenaW = Math.max(
        24,
        Math.min(w * 0.95, isLandscape ? Math.min(arenaH * 2.0, Math.max(24, w - 32)) : 720)
      );
      const arenaX = centerX - arenaW / 2;
      const arenaY = centerY - arenaH / 2;

      const mushroomSize = Math.max(0, Math.min(arenaW * 0.18, arenaH * 0.22));
      const circleRadius = Math.max(0, Math.min(arenaW * 0.34, arenaH * 0.36));

      // Draw Alun-Alun Courtyard Lawn
      drawCourtyard(ctx, arenaX, arenaY, arenaW, arenaH, w, h);

      // Draw Centerpiece Mushroom
      drawCenterMushroom(ctx, centerX, centerY, mushroomSize);

      // State Rendering Logic
      if (st.gameState === 'MENU') {
        drawMenuScreen(ctx, w, h);
      } else if (st.gameState === 'MUSIC_PLAYING') {
        updateCirclePhysics(st, deltaTime, circleRadius, centerX, centerY);
        const audioTime = jamuranAudioController.getCurrentTime();
        drawCircleParticipants(ctx, st, centerX, centerY, currentRoomState, arenaH, 'holding_hands', audioTime > 0 ? audioTime : (performance.now() / 1000));
      } else if (st.gameState === 'JAMUR_COMMAND') {
        updateCirclePositionsStatic(st, circleRadius, centerX, centerY);
        st.commandDialogElapsed += deltaTime;
        drawCircleParticipants(ctx, st, centerX, centerY, currentRoomState, arenaH, 'normal', st.commandDialogElapsed);

        drawPancerCommandDialog(ctx, w, h, st.activeCommand, st.commandDialogElapsed, isLandscape);

        if (st.commandDialogElapsed >= 2.0) {
          if (st.gameMode === 'INDIVIDUAL') {
            st.gameState = 'JAMUR_ACTION';
            st.actionElapsed = 0;
            setGameState('JAMUR_ACTION');
          } else if (
            st.gameMode === 'GROUP' &&
            currentRoomState &&
            currentRoomState.hostId === st.playerProfile.id &&
            currentRoomState.phase === 'JAMUR_COMMAND' &&
            phaseCompleteSentRef.current !== 'JAMUR_COMMAND'
          ) {
            phaseCompleteSentRef.current = 'JAMUR_COMMAND';
            multiplayerService.phaseComplete('JAMUR_COMMAND');
          }
        }
      } else if (st.gameState === 'JAMUR_ACTION') {
        updateCirclePositionsStatic(st, circleRadius, centerX, centerY);
        const prevActionElapsed = st.actionElapsed;
        st.actionElapsed += deltaTime;
        drawCircleParticipants(ctx, st, centerX, centerY, currentRoomState, arenaH, st.activeCommand.id, st.actionElapsed);
        drawActionBanner(
          ctx,
          w,
          h,
          st.activeCommand,
          st.actionElapsed,
          isLandscape,
          arenaX,
          arenaY,
          arenaW,
          arenaH,
          circleRadius
        );

        // Play countdown tick during the final 3, 2, 1 seconds of holding pose
        const prevSec = Math.ceil(Math.max(0, st.activeCommand.duration - prevActionElapsed));
        const curSec = Math.ceil(Math.max(0, st.activeCommand.duration - st.actionElapsed));
        if (curSec <= 3 && curSec >= 1 && curSec < prevSec) {
          audioManager.playPoseCountdownTick(curSec);
        }

        if (st.actionElapsed >= st.activeCommand.duration) {
          if (st.gameMode === 'INDIVIDUAL') {
            audioManager.playObstacleSuccess();
            st.gameState = 'MATH_CHALLENGE';
            st.feedbackResult = null;
            setGameState('MATH_CHALLENGE');
            jamuranAudioController.pause();
          } else if (
            st.gameMode === 'GROUP' &&
            currentRoomState &&
            currentRoomState.hostId === st.playerProfile.id &&
            currentRoomState.phase === 'JAMUR_ACTION' &&
            phaseCompleteSentRef.current !== 'JAMUR_ACTION'
          ) {
            phaseCompleteSentRef.current = 'JAMUR_ACTION';
            multiplayerService.phaseComplete('JAMUR_ACTION');
          }
        }
      } else if (
        st.gameState === 'TURN_NOMINATION' ||
        st.gameState === 'MATH_CHALLENGE' ||
        st.gameState === 'FEEDBACK_CORRECT' ||
        st.gameState === 'FEEDBACK_WRONG'
      ) {
        updateCirclePositionsStatic(st, circleRadius, centerX, centerY);
        drawCircleParticipants(
          ctx,
          st,
          centerX,
          centerY,
          currentRoomState,
          arenaH,
          st.gameState === 'FEEDBACK_CORRECT' ? 'correct' : 'normal',
          st.feedbackElapsed
        );
        drawBlurredBackgroundOverlay(ctx, w, h);

        const isLegacyNumberLineActive =
          !st.currentRichQuestion || st.currentRichQuestion.format === 'NUMBER_LINE';
        const shouldDrawNumberLine =
          st.gameState === 'FEEDBACK_CORRECT' ||
          st.gameState === 'FEEDBACK_WRONG' ||
          (st.gameState === 'MATH_CHALLENGE' && isLegacyNumberLineActive);

        if (shouldDrawNumberLine) {
          drawLandscapeMathStage(ctx, w, h, st, deltaTime, currentRoomState, isLandscape);
        }

        if (st.gameState === 'FEEDBACK_CORRECT') {
          st.feedbackElapsed += deltaTime;
          updateAndDrawConfetti(ctx, st);
          updateAndDrawVictoryEffects(ctx, st, w, h, isLandscape);
          if (st.gameMode === 'INDIVIDUAL' && st.feedbackElapsed >= 3.0) {
            continueSingleplayerToNextRound();
          }
        } else if (st.gameState === 'FEEDBACK_WRONG') {
          st.feedbackElapsed += deltaTime;
        }
      }

      animationFrameId = requestAnimationFrame(loop);
    };

    animationFrameId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
      window.removeEventListener('resize', onWindowResize);
      window.removeEventListener('orientationchange', onWindowResize);
      jamuranAudioController.stop();
    };
  }, [appScreen, continueSingleplayerToNextRound]);

  // Click on Canvas
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const x = (e.clientX - rect.left) * (canvas.width / (rect.width * dpr));
    const y = (e.clientY - rect.top) * (canvas.height / (rect.height * dpr));

    const { width: w, height: h } = viewportSizeRef.current;
    const st = stateRef.current;

    if (st.gameState === 'MENU') {
      const btn = getMenuStartButton(w, h);
      if (isInside(x, y, btn)) {
        audioManager.playClick();
        setShowModeModal(true);
      }
    }
  };

  // Turn Nomination logic for Group mode
  const myPlayerInRoom = serverRoomState?.players[playerProfile.id];
  const isMyGroupTurnToSelect = Boolean(
    gameMode === 'GROUP' &&
    serverRoomState &&
    serverRoomState.phase === 'TURN_NOMINATION' &&
    myPlayerInRoom?.groupId === serverRoomState.activeSelectorGroupId
  );

  const handleNominateGroup = (targetGroupId: string) => {
    audioManager.playClick();
    multiplayerService.selectTargetGroup(targetGroupId);
  };

  // Math Challenge status for current player (Opsi B: all active groups can answer once)
  const myGroupId = myPlayerInRoom?.groupId;
  const hasMyGroupSubmitted = Boolean(
    gameMode === 'GROUP' &&
    myGroupId &&
    serverRoomState?.roundSubmissions?.[myGroupId]
  );
  const isMyGroupInActiveList = Boolean(
    myGroupId && serverRoomState?.groups[myGroupId]
  );
  const isMyGroupTurnToAnswer = Boolean(
    gameMode === 'INDIVIDUAL' ||
    (gameMode === 'GROUP' &&
      serverRoomState &&
      isMyGroupInActiveList &&
      !hasMyGroupSubmitted)
  );
  const eligibleGroupCount = serverRoomState
    ? Object.values(serverRoomState.groups).filter((g) => g.memberIds.length > 0).length
    : 0;
  const submittedGroupCount = serverRoomState
    ? Object.keys(serverRoomState.roundSubmissions ?? {}).length
    : 0;

  const myGroupRoundResult =
    gameMode === 'GROUP' && myGroupId
      ? serverRoomState?.lastRoundResults?.find((r) => r.groupId === myGroupId)
      : undefined;
  const displayScoreBreakdown: ScoreBreakdown | null =
    gameMode === 'GROUP'
      ? myGroupRoundResult?.scoreBreakdown ?? serverRoomState?.lastScoreBreakdown ?? null
      : lastScoreBreakdown;
  const displayPointsEarned =
    displayScoreBreakdown?.totalAwarded ?? (activeRichQuestion?.basePoints ?? 100);
  const feedbackGroupName =
    gameMode === 'GROUP'
      ? myGroupRoundResult?.scoreBreakdown && myGroupId
        ? serverRoomState?.groups[myGroupId]?.name
        : serverRoomState?.activeTargetGroupId
          ? serverRoomState.groups[serverRoomState.activeTargetGroupId]?.name
          : undefined
      : undefined;

  const targetGroupName =
    gameMode === 'GROUP' && serverRoomState?.activeTargetGroupId
      ? serverRoomState.groups[serverRoomState.activeTargetGroupId]?.name
      : playerProfile.name;

  return (
    <GameContainer>
      {/* Mobile Portrait helper prompt (Only active during actual gameplay on mobile) */}
      <OrientationPrompt appScreen={appScreen} gameState={gameState} />

      {/* Fullscreen Feedback / Unsupported Toast */}
      {fullscreenMessage && (
        <div className="fixed top-3 left-1/2 -translate-x-1/2 z-50 max-w-sm w-[90%] px-4 py-2.5 bg-[#183d38]/95 backdrop-blur-md border border-[#ffd166] rounded-[12px] shadow-2xl flex items-center justify-between gap-2 text-xs text-[#fff1c7] animate-fadeIn pointer-events-auto">
          <span>{fullscreenMessage}</span>
          <button
            onClick={() => {
              playUIClick();
              dismissFullscreenMessage();
            }}
            className="p-1 rounded-[6px] hover:bg-[#24564b] text-slate-300 hover:text-white cursor-pointer"
            title="Tutup"
          >
            ✕
          </button>
        </div>
      )}

      {/* If currently in Lobby screen */}
      {appScreen === 'LOBBY' && serverRoomState ? (
        <div className="flex-1 w-full h-full min-h-0 min-w-0 flex flex-col overflow-hidden box-border">
          <LobbyView
            roomState={serverRoomState}
            myPlayerId={playerProfile.id}
            isFullscreen={isFullscreen}
            onToggleFullscreen={toggleFullscreen}
            onStartGame={() => {
              multiplayerService.startGame();
            }}
            onLeaveRoom={() => {
              multiplayerService.leaveRoom();
              serverRoomStateRef.current = null;
              setServerRoomState(null);
              jamuranAudioController.stop();
              jamuranAudioController.resetToBeginning();
              setAppScreen('GAME');
              stateRef.current.gameState = 'MENU';
              setGameState('MENU');
            }}
          />
        </div>
      ) : (
        <div className="flex-1 w-full h-full min-h-0 min-w-0 flex flex-col relative overflow-hidden bg-[#112925] box-border">
          {/* ROW 1: ULTRA-COMPACT HEADER HUD (Only during active gameplay) */}
          {gameState !== 'MENU' && (
            <GameHeader
              roomCode={serverRoomState?.roomCode}
              isGroupMode={gameMode === 'GROUP'}
              roundNumber={gameMode === 'GROUP' ? serverRoomState?.roundNumber || 1 : singleScore.round}
              score={
                gameMode === 'GROUP' && myPlayerInRoom?.groupId && serverRoomState?.groups[myPlayerInRoom.groupId]
                  ? serverRoomState.groups[myPlayerInRoom.groupId].score
                  : singleScore.current
              }
              isMuted={isMuted}
              isFullscreen={isFullscreen}
              currentLyric={currentLyric}
              isSingingPhase={gameState === 'MUSIC_PLAYING'}
              onHomeClick={() => {
                audioManager.playClick();
                jamuranAudioController.stop();
                jamuranAudioController.resetToBeginning();
                if (gameMode === 'GROUP') {
                  multiplayerService.leaveRoom();
                  serverRoomStateRef.current = null;
                  setServerRoomState(null);
                }
                setAppScreen('GAME');
                stateRef.current.gameState = 'MENU';
                setGameState('MENU');
              }}
              onScoreboardToggle={() => {
                audioManager.playClick();
                setShowManualScoreboard((prev) => !prev);
              }}
              onToggleMute={toggleMute}
              onToggleFullscreen={toggleFullscreen}
              onTogglePause={handleTogglePause}
              onOpenHelp={() => setIsHelpOpen(true)}
            />
          )}

          {/* HOST-ONLY QUICK CONTROL: END GAME & SHOW LEADERBOARD */}
          {gameMode === 'GROUP' &&
            myPlayerInRoom?.isHost &&
            gameState !== 'MENU' &&
            gameState !== 'LOBBY' &&
            gameState !== 'FINAL_LEADERBOARD' && (
              <div className="fixed top-[48px] sm:top-[56px] right-2 sm:right-3 z-30 flex items-center gap-1.5 pointer-events-auto">
                {showEndGameConfirm ? (
                  <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-[10px] bg-[#183d38]/95 border border-[#ffd166] shadow-xl backdrop-blur-md text-[11px] sm:text-xs text-[#fff1c7]">
                    <span className="font-semibold">Akhiri sesi?</span>
                    <button
                      type="button"
                      onClick={() => {
                        setShowEndGameConfirm(false);
                        multiplayerService.endGame();
                      }}
                      className="min-h-[32px] px-2.5 py-1 rounded-[8px] bg-[#d95d39] hover:bg-[#e56e4b] text-[#fff1c7] font-bold cursor-pointer"
                    >
                      Ya
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowEndGameConfirm(false)}
                      className="min-h-[32px] px-2 py-1 rounded-[8px] bg-[#0f2824] hover:bg-[#24564b] text-[#f4d7a1] border border-[#f4d7a1]/35 font-semibold cursor-pointer"
                    >
                      Batal
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowEndGameConfirm(true)}
                    className="min-h-[36px] sm:min-h-[38px] px-3 py-1.5 rounded-[10px] bg-[#d95d39]/95 hover:bg-[#e56e4b] active:scale-95 border border-[#ffd166]/85 text-[#fff1c7] text-[11px] sm:text-xs font-extrabold shadow-lg backdrop-blur-md cursor-pointer transition-all"
                  >
                    Akhiri &amp; Lihat Peringkat
                  </button>
                )}
              </div>
            )}

          {/* ROW 2: MAIN GAME AREA (Unified Question Panel + Jamuran Canvas Arena) */}
          {(() => {
            const isRichChallengeActive =
              gameState === 'MATH_CHALLENGE' &&
              Boolean(activeRichQuestion && activeRichQuestion.format !== 'NUMBER_LINE');
            return (
          <div className="flex-1 w-full min-h-0 min-w-0 flex flex-row items-stretch p-1 sm:p-2 px-safe gap-3 sm:gap-4 overflow-hidden relative box-border">
            {/* Column 1: Unified Math Question Panel (Expands responsively when number line is hidden) */}
            {(gameState === 'MATH_CHALLENGE' || gameState === 'FEEDBACK_CORRECT' || gameState === 'FEEDBACK_WRONG') && (
              <div
                className={
                  isRichChallengeActive
                    ? 'w-full max-w-2xl mx-auto h-full flex flex-col justify-center box-border z-20'
                    : 'w-[230px] xs:w-[260px] sm:w-[290px] md:w-[330px] max-w-[36%] h-full shrink-0 flex flex-col justify-center box-border z-10'
                }
              >
                <MathQuestionPanel
                  question={stateRef.current.currentQuestion}
                  richQuestion={activeRichQuestion}
                  disabled={!isMyGroupTurnToAnswer || gameState !== 'MATH_CHALLENGE'}
                  onSubmitRichAnswer={submitRichAnswer}
                  feedbackStatus={
                    gameState === 'FEEDBACK_CORRECT'
                      ? 'correct'
                      : gameState === 'FEEDBACK_WRONG'
                        ? 'wrong'
                        : null
                  }
                  feedbackCorrect={
                    lastFeedbackMessage ?? activeRichQuestion?.feedbackCorrect
                  }
                  feedbackWrong={
                    lastFeedbackMessage ?? activeRichQuestion?.feedbackWrong
                  }
                  isGroupMode={gameMode === 'GROUP'}
                  targetGroupName={
                    gameMode === 'GROUP' && serverRoomState?.activeTargetGroupId
                      ? serverRoomState.groups[serverRoomState.activeTargetGroupId]?.name
                      : undefined
                  }
                  elapsedSeconds={challengeElapsedSeconds}
                  turnTimeRemaining={Math.max(0, Math.ceil(challengeMaxTurnTime - challengeElapsedSeconds))}
                  maxTurnTime={challengeMaxTurnTime}
                  isChallengeActive={gameState === 'MATH_CHALLENGE'}
                  hasSubmitted={hasMyGroupSubmitted}
                  submittedGroupCount={submittedGroupCount}
                  totalEligibleGroups={eligibleGroupCount}
                />
              </div>
            )}

            {/* Column 2: Jamuran Arena Canvas Container (Expands to 100% on MENU/Circle; stays behind blurred backdrop on rich questions) */}
            <div
              ref={canvasContainerRef}
              className={`${
                isRichChallengeActive
                  ? 'absolute inset-0 m-1 sm:m-2'
                  : 'flex-1 h-full min-h-0 min-w-0 relative'
              } flex items-center justify-center overflow-hidden box-border ${
                gameState !== 'MENU'
                  ? 'rounded-[14px] sm:rounded-[16px] border border-[#f4d7a1]/25 bg-[#0d221e]/50'
                  : ''
              }`}
            >
              <canvas
                ref={canvasRef}
                onClick={handleCanvasClick}
                className="block w-full h-full cursor-pointer touch-none"
              />

              {/* MAIN MENU OVERLAY - Mounted inside canvas container on MENU */}
              {gameState === 'MENU' && (
                <MainMenuOverlay
                  playerProfile={playerProfile}
                  gameMode={gameMode}
                  isMuted={isMuted}
                  isFullscreen={isFullscreen}
                  onToggleMute={toggleMute}
                  onToggleFullscreen={toggleFullscreen}
                  onStartPlay={() => {
                    audioManager.playClick();
                    setShowModeModal(true);
                  }}
                  onOpenModeSelect={() => {
                    audioManager.playClick();
                    setShowModeModal(true);
                  }}
                  onOpenIdentityModal={() => {
                    audioManager.playClick();
                    setShowIdentityModal(true);
                  }}
                  onOpenHelp={() => {
                    audioManager.playClick();
                    setIsHelpOpen(true);
                  }}
                />
              )}

              {/* DEDICATED THUMB-ZONE ROTATION CONTROLS (Fase Melingkar Jamuran di HP) */}
              {gameState === 'MUSIC_PLAYING' && (
                <RotationPaddles
                  onRotateLeftStart={() => {
                    stateRef.current.pressedKeys.ArrowLeft = true;
                  }}
                  onRotateLeftEnd={() => {
                    stateRef.current.pressedKeys.ArrowLeft = false;
                  }}
                  onRotateRightStart={() => {
                    stateRef.current.pressedKeys.ArrowRight = true;
                  }}
                  onRotateRightEnd={() => {
                    stateRef.current.pressedKeys.ArrowRight = false;
                  }}
                />
              )}

              {/* TURN NOMINATION MODAL (Revisi Dosen: 6 Groups Landscape Grid) */}
              {gameState === 'TURN_NOMINATION' && serverRoomState && (
                <TurnNominationModal
                  serverRoomState={serverRoomState}
                  isMyGroupTurn={isMyGroupTurnToSelect}
                  onNominateGroup={handleNominateGroup}
                />
              )}
            </div>
          </div>
            );
          })()}

          {/* ROW 3: ANSWER CONTROL PANEL (In normal layout flow, strictly non-overlapping) */}
          {gameState === 'MATH_CHALLENGE' && (!activeRichQuestion || activeRichQuestion.format === 'NUMBER_LINE') && (
            <MathControlDock
              currentValue={
                gameMode === 'GROUP' && serverRoomState
                  ? serverRoomState.numberLineCurrent
                  : stateRef.current.numberLineCurrent
              }
              isMyTurn={isMyGroupTurnToAnswer}
              minVal={-5}
              maxVal={5}
              onStepLeft={() => moveMathPlayer(-1)}
              onStepRight={() => moveMathPlayer(1)}
              onDirectSelect={(val) => setDirectMathPosition(val)}
              onSubmit={submitAnswer}
            />
          )}

          {/* SINGLEPLAYER RETRY BUTTON (Normal flow in Row 3) */}
          {gameState === 'FEEDBACK_WRONG' && gameMode === 'INDIVIDUAL' && (
            <RetryBanner
              message={
                lastFeedbackMessage ||
                activeRichQuestion?.feedbackWrong ||
                'Belum tepat! Perhatikan pergeseran di garis bilangan.'
              }
              onRetry={retrySingleplayerQuestion}
            />
          )}

          {/* SCREEN TRANSITION EFFECT (FADE & SLIDE) UPON COMPLETING MATH CHALLENGE */}
          {gameState === 'FEEDBACK_CORRECT' && (solvedQuestion || stateRef.current.currentQuestion) && (
            <MathSuccessTransition
              question={solvedQuestion || stateRef.current.currentQuestion}
              isGroupMode={gameMode === 'GROUP'}
              scoreEarned={displayPointsEarned}
              scoreBreakdown={displayScoreBreakdown}
              streak={stateRef.current.score.streak}
              groupName={feedbackGroupName}
              durationSeconds={gameMode === 'GROUP' ? 3.5 : 3.0}
            />
          )}

          {/* CORNER SCOREBOARD BADGE WITH BOUNCE ANIMATION (FEEDBACK PROGRES) */}
          <ScoreboardBadge
            visible={gameState === 'FEEDBACK_CORRECT' || showManualScoreboard}
            isGroupMode={gameMode === 'GROUP'}
            pointsGained={displayPointsEarned}
            streak={gameMode === 'GROUP' ? 1 : singleScore.streak}
            totalScore={
              gameMode === 'GROUP' && myPlayerInRoom?.groupId && serverRoomState?.groups[myPlayerInRoom.groupId]
                ? serverRoomState.groups[myPlayerInRoom.groupId].score
                : singleScore.current
            }
            roundNumber={gameMode === 'GROUP' ? serverRoomState?.roundNumber || 1 : singleScore.round}
            totalAnswered={singleScore.totalAnswered}
            highScore={singleScore.highScore}
            isNewHighScore={singleScore.current > 0 && singleScore.current >= singleScore.highScore}
            groupName={feedbackGroupName}
            allGroups={serverRoomState?.groups}
            activeGroupId={serverRoomState?.activeTargetGroupId}
            onClose={() => setShowManualScoreboard(false)}
          />
        </div>
      )}

      {/* MODAL 1: IDENTITY SETUP */}
      {showIdentityModal && (
        <IdentitySetupModal
          initialPlayer={playerProfile}
          onConfirm={(profile) => {
            const updated: PlayerProfile = {
              ...playerProfile,
              name: profile.name,
              character: profile.character,
              colorVariant: profile.colorVariant
            };
            setPlayerProfile(updated);
            setShowIdentityModal(false);

            if (gameMode === 'GROUP') {
              setShowRoomModal(true);
            } else {
              startSingleplayerGame();
            }
          }}
          onCancel={() => setShowIdentityModal(false)}
        />
      )}

      {/* MODAL 2: MODE SELECT */}
      {showModeModal && (
        <ModeSelectModal
          onSelectMode={(mode, level) => {
            const nextLevel: JamathLevelSelection = level ?? selectedLevel;
            setSelectedLevel(nextLevel);
            stateRef.current.selectedLevel = nextLevel;
            setGameMode(mode);
            setShowModeModal(false);
            setShowIdentityModal(true);
          }}
          onClose={() => setShowModeModal(false)}
        />
      )}

      {/* MODAL 3: ROOM JOIN / CREATE */}
      {showRoomModal && (
        <RoomJoinCreateModal
          player={playerProfile}
          mode={gameMode}
          onSuccess={(joinedState) => {
            setShowRoomModal(false);
            if (joinedState && joinedState.phase !== 'LOBBY') {
              setAppScreen('GAME');
            } else {
              setAppScreen('LOBBY');
            }
          }}
          onClose={() => setShowRoomModal(false)}
          onChangeIdentity={() => {
            setShowRoomModal(false);
            setShowIdentityModal(true);
          }}
        />
      )}

      {/* IN-GAME PAUSE OVERLAY */}
      <PauseOverlay
        isOpen={isPaused}
        gameMode={gameMode}
        roundNumber={gameMode === 'GROUP' ? serverRoomState?.roundNumber || 1 : singleScore.round}
        score={
          gameMode === 'GROUP' && myPlayerInRoom?.groupId && serverRoomState?.groups[myPlayerInRoom.groupId]
            ? serverRoomState.groups[myPlayerInRoom.groupId].score
            : singleScore.current
        }
        isMuted={isMuted}
        gameState={gameState}
        onResume={handleResume}
        onToggleMute={toggleMute}
        onOpenHelp={() => setIsHelpOpen(true)}
        onReturnToMenu={handleReturnToMenuFromPause}
      />

      {/* MODAL 4: HOW TO PLAY */}
      <HowToPlayModal isOpen={isHelpOpen} onClose={() => setIsHelpOpen(false)} />

      {/* MODAL 5: FINAL LEADERBOARD (GROUP & INDIVIDUAL) */}
      <LeaderboardModal
        isOpen={
          (gameMode === 'GROUP' && gameState === 'FINAL_LEADERBOARD' && Boolean(serverRoomState)) ||
          (gameMode === 'INDIVIDUAL' && gameState === 'ROUND_VICTORY')
        }
        gameMode={gameMode}
        isHost={Boolean(gameMode === 'INDIVIDUAL' || myPlayerInRoom?.isHost)}
        roomCode={serverRoomState?.roomCode}
        groups={serverRoomState?.groups}
        players={serverRoomState?.players}
        myGroupId={myPlayerInRoom?.groupId}
        levelLabel={
          (gameMode === 'GROUP' ? serverRoomState?.selectedLevel : selectedLevel) === 'ALL'
            ? 'Semua Level (1 → 5)'
            : `Level ${JAMATH_LEVELS[(gameMode === 'GROUP' ? serverRoomState?.selectedLevel : selectedLevel) as 1 | 2 | 3 | 4 | 5]?.id ?? ''} – ${JAMATH_LEVELS[(gameMode === 'GROUP' ? serverRoomState?.selectedLevel : selectedLevel) as 1 | 2 | 3 | 4 | 5]?.name ?? ''}`
        }
        announcement={serverRoomState?.announcement}
        individualSummary={{
          name: playerProfile.name,
          score: singleScore.current,
          highScore: singleScore.highScore,
          correctCount: singleScore.correctCount,
          totalAnswered: singleScore.totalAnswered,
          fastAnswerCount: singleFastAnswerCount,
          roundsCompleted: singleScore.round
        }}
        onPlayAgain={() => {
          if (gameMode === 'GROUP') {
            multiplayerService.returnToLobby();
          } else {
            startSingleplayerGame();
          }
        }}
        onReturnToMenu={handleReturnToMenuFromPause}
      />
    </GameContainer>
  );
};

/* ========================================================================= */
/* RENDERING HELPER FUNCTIONS (LANDSCAPE OPTIMIZED)                          */
/* ========================================================================= */

function isInside(x: number, y: number, box: { x: number; y: number; width: number; height: number }) {
  return x >= box.x && x <= box.x + box.width && y >= box.y && y <= box.y + box.height;
}

function getMenuStartButton(w: number, h: number) {
  const isLandscape = w > h;
  const width = Math.min(w * 0.36, isLandscape ? 240 : 280);
  const height = Math.max(46, isLandscape ? h * 0.12 : h * 0.08);
  return {
    x: (w - width) / 2,
    y: isLandscape ? h * 0.68 : h * 0.72,
    width,
    height
  };
}

function drawCourtyard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  viewportW: number,
  viewportH: number
) {
  ctx.fillStyle = '#112925';
  ctx.fillRect(0, 0, Math.max(0, viewportW), Math.max(0, viewportH));

  if (w <= 0 || h <= 0) return;

  const radius = Math.max(0, Math.min(w, h) * 0.06);
  ctx.fillStyle = '#79b85b';
  ctx.strokeStyle = '#f4d7a1';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
  ctx.stroke();

  if (w > 24 && h > 24) {
    ctx.strokeStyle = 'rgba(255, 241, 199, 0.22)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(x + 12, y + 12, w - 24, h - 24, Math.max(0, radius * 0.8));
    ctx.stroke();
  }

  if (w > 80 && h > 80) {
    const cornerOffset = 36;
    drawKawungMotif(ctx, x + cornerOffset, y + cornerOffset);
    drawKawungMotif(ctx, x + w - cornerOffset, y + cornerOffset);
    drawKawungMotif(ctx, x + cornerOffset, y + h - cornerOffset);
    drawKawungMotif(ctx, x + w - cornerOffset, y + h - cornerOffset);
  }
}

function drawKawungMotif(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  ctx.save();
  ctx.fillStyle = 'rgba(255, 241, 199, 0.25)';
  ctx.strokeStyle = 'rgba(255, 241, 199, 0.35)';
  ctx.lineWidth = 1.2;
  const r = 14;
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.ellipse(cx + Math.cos(angle) * r, cy + Math.sin(angle) * r, r * 0.85, r * 0.4, angle, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawCenterMushroom(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number) {
  if (size <= 0) return;
  const capW = size * 1.5;
  const capH = size * 0.8;
  const stemW = size * 0.5;
  const stemH = size * 0.75;

  ctx.save();
  ctx.fillStyle = '#f4d7a1';
  ctx.strokeStyle = '#5a321f';
  ctx.lineWidth = Math.max(2.5, size * 0.04);
  ctx.beginPath();
  ctx.roundRect(cx - stemW / 2, cy - stemH * 0.15, stemW, stemH, Math.max(0, size * 0.12));
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#d95d39';
  ctx.beginPath();
  ctx.ellipse(cx, cy - stemH * 0.15, capW / 2, capH / 2, 0, Math.PI, 0);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fff1c7';
  [
    { x: -0.38, y: -0.16, r: 0.09 },
    { x: 0, y: -0.32, r: 0.11 },
    { x: 0.38, y: -0.16, r: 0.09 }
  ].forEach((spot) => {
    ctx.beginPath();
    ctx.arc(cx + size * spot.x, cy - stemH * 0.15 - size * spot.y, size * spot.r, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

function updateCirclePhysics(st: any, dt: number, radius: number, cx: number, cy: number) {
  // If audio is buffering, pause character circle animations until buffer catches up
  if (jamuranAudioController.isBuffering()) {
    st.player.walkFrame = 0;
    st.player.isMoving = false;
    updateCirclePositionsStatic(st, radius, cx, cy);
    return;
  }

  const movingRight = st.pressedKeys.ArrowRight && !st.pressedKeys.ArrowLeft;
  const movingLeft = st.pressedKeys.ArrowLeft && !st.pressedKeys.ArrowRight;
  st.player.isMoving = movingRight || movingLeft || true;

  if (st.player.isMoving) {
    const dir = movingLeft ? -1 : 1;
    st.player.direction = dir;
    st.player.angle += dir * st.player.angularSpeed * dt;

    // Walk cadence synchronized with authentic audio (~104 BPM = ~1.733 beats per second)
    const audioTime = jamuranAudioController.getCurrentTime();
    if (audioTime > 0) {
      const beat = audioTime * (104 / 60);
      st.player.walkFrame = Math.floor(beat * 4) % 6;
    } else {
      st.player.walkTimer += Math.abs(st.player.angularSpeed) * dt * 4;
      st.player.walkFrame = Math.floor(st.player.walkTimer) % 6;
    }
  } else {
    st.player.walkTimer = 0;
    st.player.walkFrame = 0;
  }

  st.player.radius = radius;
  const currentX = cx + Math.cos(st.player.angle) * radius;
  const currentY = cy + Math.sin(st.player.angle) * radius;

  if (st.player.previousX === null) {
    st.player.previousX = currentX;
    st.player.previousY = currentY;
  }

  const vx = currentX - st.player.previousX;
  const vy = currentY - st.player.previousY;

  if (st.player.isMoving && (vx !== 0 || vy !== 0)) {
    if (Math.abs(vx) > Math.abs(vy)) {
      st.player.directionRow = 1;
      st.player.flipHorizontal = vx > 0;
    } else {
      st.player.directionRow = vy > 0 ? 0 : 3;
      st.player.flipHorizontal = false;
    }
  }

  st.player.x = currentX;
  st.player.y = currentY;
  st.player.previousX = currentX;
  st.player.previousY = currentY;

  st.npcs.forEach((npc: NpcMember) => {
    const angle = st.player.angle + npc.angleOffset;
    npc.x = cx + Math.cos(angle) * radius;
    npc.y = cy + Math.sin(angle) * radius;
    npc.directionRow = st.player.directionRow;
    npc.flipHorizontal = st.player.flipHorizontal;
  });

  st.pancer.x = cx;
  st.pancer.y = cy - 8;
}

function updateCirclePositionsStatic(st: any, radius: number, cx: number, cy: number) {
  st.player.radius = radius;
  st.player.x = cx + Math.cos(st.player.angle) * radius;
  st.player.y = cy + Math.sin(st.player.angle) * radius;

  st.npcs.forEach((npc: NpcMember) => {
    const angle = st.player.angle + npc.angleOffset;
    npc.x = cx + Math.cos(angle) * radius;
    npc.y = cy + Math.sin(angle) * radius;
  });

  st.pancer.x = cx;
  st.pancer.y = cy - 8;
}

function drawCircleParticipants(
  ctx: CanvasRenderingContext2D,
  st: any,
  cx: number,
  cy: number,
  serverRoomState: RoomState | null,
  arenaH: number,
  actionState: any = 'normal',
  actionElapsed: number = 0
) {
  // Proportional character size based on arena height
  const charH = Math.min(84, Math.max(52, arenaH * 0.24));
  const charW = Math.round(charH * (78 / 96));

  const isHoldingHands = actionState === 'holding_hands';

  // Soft arena dance path ring on grass
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 241, 199, 0.2)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, st.player.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // If in Jamuran music phase, render the continuous hand-holding connections between all 7 circle participants!
  if (isHoldingHands) {
    const circleRingParticipants = [
      {
        x: st.player.x,
        y: st.player.y,
        character: st.playerProfile.character,
        colorVariant: st.playerProfile.colorVariant
      },
      ...st.npcs.map((npc: NpcMember) => ({
        x: npc.x,
        y: npc.y,
        character: npc.character,
        colorVariant: npc.colorVariant
      }))
    ];

    drawHandHoldingRing(ctx, circleRingParticipants, charW, charH, st.player.walkFrame);
  }

  const pancerGroup =
    serverRoomState && serverRoomState.pancerGroupId
      ? serverRoomState.groups[serverRoomState.pancerGroupId]
      : null;

  // Draw NPCs
  st.npcs.forEach((npc: NpcMember, index: number) => {
    drawVectorCharacter(ctx, npc.character, {
      x: npc.x,
      y: npc.y,
      width: charW,
      height: charH,
      directionRow: npc.directionRow,
      walkFrame: st.player.walkFrame,
      flipHorizontal: npc.flipHorizontal,
      actionState: isHoldingHands ? 'holding_hands' : actionState,
      actionElapsed: actionElapsed,
      colorVariant: npc.colorVariant
    });

    ctx.fillStyle = '#fff1c7';
    ctx.font = 'bold 9px Arial';
    ctx.textAlign = 'center';
    const label =
      serverRoomState && Object.values(serverRoomState.groups)[index]
        ? Object.values(serverRoomState.groups)[index].name
        : npc.name;
    drawArenaLabelText(ctx, label, npc.x, npc.y + charH * 0.54, '#fff1c7', 'bold 9px Arial');
  });

  // Central Pancer (Pancer is in center and does not hold hands with the outer circle)
  const pancerChar = pancerGroup ? pancerGroup.character : st.pancer.character;
  const pancerColor = pancerGroup ? pancerGroup.colorVariant : 0;

  // Determine Pancer's dynamic action state synchronized with each game phase:
  let pancerActionState: any = 'normal';
  let pancerElapsed: number = actionElapsed;

  if (st.gameState === 'MUSIC_PLAYING') {
    // 1. Fase Pemain Mengelilingi Pancer: Tepuk tangan ritmis 104 BPM, badan bergoyang
    pancerActionState = 'pancer_clapping';
    const audioTime = jamuranAudioController.getCurrentTime();
    pancerElapsed = audioTime > 0 ? audioTime : performance.now() / 1000;
  } else if (st.gameState === 'JAMUR_COMMAND') {
    if (st.commandDialogElapsed < 0.8) {
      // 2. Fase Akhir Lagu: Berhenti tepuk tangan, angkat tangan "Mandheg! / Stop!", lihat pemain
      pancerActionState = 'pancer_stop';
      pancerElapsed = st.commandDialogElapsed;
    } else {
      // 3. Fase Memberikan Instruksi Jamuran: Menunjuk & menginstruksikan perintah jamur
      pancerActionState = 'pancer_instruct';
      pancerElapsed = st.commandDialogElapsed - 0.8;
    }
  } else if (st.gameState === 'JAMUR_ACTION') {
    // 4. Fase Aksi Pemain: Mengamati aksi pemain, tangan di pinggang (akimbo), mengangguk ramah
    pancerActionState = 'pancer_observe';
    pancerElapsed = st.actionElapsed;
  } else if (st.gameState === 'FEEDBACK_CORRECT') {
    // 5. Fase Jawaban Benar: Reaksi senang, tersenyum lebar & tepuk tangan gembira
    pancerActionState = 'pancer_celebrate';
    pancerElapsed = st.feedbackElapsed;
  } else if (st.gameState === 'FEEDBACK_WRONG') {
    pancerActionState = 'pancer_observe';
    pancerElapsed = st.feedbackElapsed;
  } else {
    pancerActionState = isHoldingHands ? 'pancer_clapping' : 'pancer_observe';
    pancerElapsed = performance.now() / 1000;
  }

  drawVectorCharacter(ctx, pancerChar, {
    x: st.pancer.x,
    y: st.pancer.y,
    width: charW,
    height: charH,
    directionRow: 0,
    walkFrame: 0,
    colorVariant: pancerColor,
    isPancer: true,
    actionState: pancerActionState,
    actionElapsed: pancerElapsed
  });

  drawArenaLabelText(
    ctx,
    pancerGroup ? `PANCER (${pancerGroup.name})` : 'PANCER',
    st.pancer.x,
    st.pancer.y + charH * 0.54,
    '#ffd166',
    'bold 10px Arial'
  );

  // Player
  drawVectorCharacter(ctx, st.playerProfile.character, {
    x: st.player.x,
    y: st.player.y,
    width: charW,
    height: charH,
    directionRow: st.player.directionRow,
    walkFrame: st.player.walkFrame,
    flipHorizontal: st.player.flipHorizontal,
    actionState: isHoldingHands ? 'holding_hands' : actionState,
    actionElapsed: actionElapsed,
    colorVariant: st.playerProfile.colorVariant,
    highlightRing: true
  });

  drawArenaLabelText(
    ctx,
    `Kamu (${st.playerProfile.name})`,
    st.player.x,
    st.player.y + charH * 0.54,
    '#ffd166',
    'bold 10px Arial'
  );
}

function drawArenaLabelText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  fillStyle: string,
  font: string
) {
  ctx.save();
  ctx.translate(x, y);
  const m = ctx.getTransform();
  if (m.a * m.d - m.b * m.c < 0) {
    ctx.scale(-1, 1);
  }
  ctx.fillStyle = fillStyle;
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.fillText(text, 0, 0);
  ctx.restore();
}

function drawPancerCommandDialog(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  command: any,
  elapsed: number,
  isLandscape: boolean
) {
  const dialogW = Math.min(w * 0.65, 520);
  const dialogH = isLandscape ? 64 : 80;
  const dialogX = (w - dialogW) / 2;
  const dialogY = isLandscape ? Math.max(46, h * 0.12) : 60;

  ctx.save();
  ctx.fillStyle = 'rgba(24, 61, 56, 0.95)';
  ctx.strokeStyle = '#f4d7a1';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(dialogX, dialogY, dialogW, dialogH, 14);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fff1c7';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `bold ${isLandscape ? 13 : 15}px Arial`;
  ctx.fillText("PANCER  •  SEMANGAT JAMURAN!", w / 2, dialogY + (isLandscape ? 18 : 24));

  const commandVisible = elapsed >= 0.8;
  ctx.fillStyle = commandVisible ? '#ffd166' : '#b5d48c';
  ctx.font = `bold ${isLandscape ? 17 : 20}px Arial`;
  ctx.fillText(commandVisible ? `${command.name}!` : "Semprat-semprit jamur apa...?", w / 2, dialogY + (isLandscape ? 44 : 54));
  ctx.restore();
}

function drawActionBanner(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  command: any,
  elapsed: number,
  isLandscape: boolean,
  arenaX?: number,
  arenaY?: number,
  arenaW?: number,
  arenaH?: number,
  circleRadius?: number
) {
  const topOffset = isLandscape ? Math.max(38, Math.min(48, h * 0.12)) : 52;
  const remaining = Math.max(0, Math.ceil(command.duration - elapsed));

  // Compact floating card dimensions (small, minimalist, unobtrusive)
  const overlayW = isLandscape ? Math.min(230, Math.max(185, w * 0.26)) : Math.min(220, w - 24);
  const overlayH = isLandscape ? 48 : 52;

  // Safe placement on the upper-right side of the arena, strictly avoiding all character positions
  const defaultArenaRight = arenaX !== undefined && arenaW !== undefined ? arenaX + arenaW : w - 16;
  const defaultArenaTop = arenaY !== undefined ? arenaY : topOffset;

  const overlayX = Math.min(defaultArenaRight - overlayW - 12, w - overlayW - 14);
  const overlayY = Math.max(topOffset + 6, defaultArenaTop + 8);

  ctx.save();

  // 1. Dark green background with ~65% transparency (Glassmorphic HUD overlay)
  ctx.fillStyle = 'rgba(15, 45, 38, 0.65)';
  // Subtle hairline border (no thick heavy borders)
  ctx.strokeStyle = 'rgba(255, 209, 102, 0.35)';
  ctx.lineWidth = 1;

  ctx.beginPath();
  // Soft, lightweight rounded corners (8px)
  ctx.roundRect(overlayX, overlayY, overlayW, overlayH, 8);
  ctx.fill();
  ctx.stroke();

  // Internal padding
  const padX = 10;
  const contentLeft = overlayX + padX;
  const contentRight = overlayX + overlayW - padX;
  const contentWidth = overlayW - padX * 2;

  // 2. Header Row: Action Title in Gold + Compact Timer Badge
  const headerY = overlayY + 14;

  // Action Title (Gold #ffd166, bold, concise)
  ctx.fillStyle = '#ffd166';
  ctx.font = `bold ${isLandscape ? 11 : 12}px Arial`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const actionTitle = `AKSI ${command.name.toUpperCase()}`;
  ctx.fillText(actionTitle, contentLeft, headerY);

  // Timer pill badge on top-right of the card (clear without dominating)
  const timerText = `${remaining}s`;
  ctx.font = `bold ${isLandscape ? 10 : 11}px Arial`;
  const timerWidth = ctx.measureText(timerText).width + 10;
  const timerH = 16;
  const timerX = contentRight - timerWidth;
  const timerY = headerY - timerH / 2;

  ctx.fillStyle = remaining <= 3 ? 'rgba(229, 62, 62, 0.75)' : 'rgba(217, 93, 57, 0.55)';
  ctx.beginPath();
  ctx.roundRect(timerX, timerY, timerWidth, timerH, 4);
  ctx.fill();

  ctx.fillStyle = '#fff1c7';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(timerText, timerX + timerWidth / 2, headerY);

  // 3. Instruction Row: small, clean, easy-to-read font (#fff1c7)
  const instructionY = headerY + 12;
  ctx.fillStyle = '#fff1c7';
  ctx.font = `${isLandscape ? 9.5 : 10}px Arial`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';

  // Single or double line wrapped text cleanly fitting within contentWidth
  const words = command.actionInstruction.split(' ');
  let line = '';
  let curY = instructionY;
  let lineCount = 0;

  for (let n = 0; n < words.length; n++) {
    const testLine = line + (line ? ' ' : '') + words[n];
    const metrics = ctx.measureText(testLine);
    if (metrics.width > contentWidth && n > 0) {
      ctx.fillText(line, contentLeft, curY);
      line = words[n];
      curY += 12;
      lineCount++;
      if (lineCount >= 2) break;
    } else {
      line = testLine;
    }
  }
  if (lineCount < 2 && line) {
    ctx.fillText(line, contentLeft, curY);
  }

  ctx.restore();
}

function drawBlurredBackgroundOverlay(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.save();
  ctx.fillStyle = 'rgba(15, 40, 36, 0.85)';
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

/**
 * LANDSCAPE-OPTIMIZED DUAL-ZONE MATH CHALLENGE
 * Left Zone (32-36%): Math Formula Card & Concept Note
/**
 * JAMURAN ARENA: Interactive Number Line & Character Arena
 * Question is rendered crisply in HTML (MathQuestionPanel in Column 1).
 * Canvas renders the spacious number line, player character, jumping arcs, and markers.
 */
function drawLandscapeMathStage(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  st: any,
  dt: number,
  serverRoomState: RoomState | null,
  isLandscape: boolean
) {
  // Center coordinates
  const centerX = w / 2;
  const centerY = h * 0.52;

  // Decorative soft Alun-Alun lawn backdrop patch
  ctx.save();
  ctx.fillStyle = 'rgba(121, 184, 91, 0.22)';
  ctx.beginPath();
  ctx.ellipse(centerX, centerY, Math.min(w * 0.44, 280), Math.min(h * 0.38, 95), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Number Line geometry
  const lineW = Math.min(w * 0.88, w - 36);
  const lineX = (w - lineW) / 2;
  const lineY = centerY;
  const step = lineW / (st.numberLineMax - st.numberLineMin);

  drawInteractiveNumberLine(ctx, lineX, lineY, lineW, step, st, serverRoomState, isLandscape);

  // Character sitting on Number line
  const currentPos =
    st.gameMode === 'GROUP' && serverRoomState
      ? serverRoomState.numberLineCurrent
      : st.numberLineCurrent;

  const charH = Math.min(84, Math.max(48, h * 0.36));
  const charW = Math.round(charH * (78 / 96));
  const playerX = lineX + (currentPos - st.numberLineMin) * step;
  const playerY = lineY - charH * 0.54;

  const actionPose =
    st.gameState === 'FEEDBACK_CORRECT'
      ? 'correct'
      : st.gameState === 'FEEDBACK_WRONG'
      ? 'wrong'
      : 'normal';

  drawVectorCharacter(ctx, st.playerProfile.character, {
    x: playerX,
    y: playerY,
    width: charW,
    height: charH,
    directionRow: st.player.directionRow,
    walkFrame: 0,
    flipHorizontal: st.player.flipHorizontal,
    actionState: actionPose,
    actionElapsed: st.feedbackElapsed,
    colorVariant: st.playerProfile.colorVariant,
    highlightRing: true
  });
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
) {
  const words = text.split(' ');
  let line = '';

  for (let n = 0; n < words.length; n++) {
    const testLine = line + words[n] + ' ';
    const metrics = ctx.measureText(testLine);
    const testWidth = metrics.width;
    if (testWidth > maxWidth && n > 0) {
      ctx.fillText(line, x, y);
      line = words[n] + ' ';
      y += lineHeight;
    } else {
      line = testLine;
    }
  }
  ctx.fillText(line, x, y);
}

function drawInteractiveNumberLine(
  ctx: CanvasRenderingContext2D,
  lineX: number,
  lineY: number,
  lineWidth: number,
  step: number,
  st: any,
  serverRoomState: RoomState | null,
  isLandscape: boolean
) {
  const tickH = isLandscape ? 12 : 14;

  const currentVal =
    st.gameMode === 'GROUP' && serverRoomState
      ? serverRoomState.numberLineCurrent
      : st.numberLineCurrent;

  const startVal =
    st.gameMode === 'GROUP' && serverRoomState
      ? serverRoomState.numberLineStart
      : st.numberLineStart;

  ctx.save();
  ctx.strokeStyle = '#f4d7a1';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(lineX, lineY);
  ctx.lineTo(lineX + lineWidth, lineY);
  ctx.stroke();

  // Arrows
  ctx.fillStyle = '#f4d7a1';
  ctx.beginPath();
  ctx.moveTo(lineX - 8, lineY);
  ctx.lineTo(lineX, lineY - 6);
  ctx.lineTo(lineX, lineY + 6);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(lineX + lineWidth + 8, lineY);
  ctx.lineTo(lineX + lineWidth, lineY - 6);
  ctx.lineTo(lineX + lineWidth, lineY + 6);
  ctx.closePath();
  ctx.fill();

  // Jump arc
  const startX = lineX + (startVal - st.numberLineMin) * step;
  const currX = lineX + (currentVal - st.numberLineMin) * step;

  if (startVal !== currentVal) {
    const isForward = currentVal > startVal;
    const arcHeight = Math.min(36, Math.abs(currX - startX) * 0.32);

    ctx.strokeStyle = isForward ? '#79b85b' : '#e53e3e';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(startX, lineY - 8);
    ctx.quadraticCurveTo((startX + currX) / 2, lineY - 8 - arcHeight, currX, lineY - 8);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.font = `bold ${isLandscape ? 12 : 14}px Arial`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';

  for (let val = st.numberLineMin; val <= st.numberLineMax; val++) {
    const x = lineX + (val - st.numberLineMin) * step;

    ctx.strokeStyle = val === 0 ? '#ffd166' : '#f4d7a1';
    ctx.lineWidth = val === 0 ? 3.5 : 1.5;
    ctx.beginPath();
    ctx.moveTo(x, lineY - tickH / 2);
    ctx.lineTo(x, lineY + tickH / 2);
    ctx.stroke();

    ctx.fillStyle =
      val === currentVal
        ? '#ffd166'
        : val === 0
        ? '#fff1c7'
        : val < 0
        ? '#f6ad55'
        : '#9ae6b4';
    ctx.fillText(String(val), x, lineY + tickH / 2 + 5);
  }

  // START marker
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(startX, lineY, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 9px Arial';
  ctx.fillText("MULAI", startX, lineY + tickH / 2 + 20);

  ctx.fillStyle = '#fff1c7';
  ctx.font = 'bold 12px Arial';
  ctx.textAlign = 'right';
  ctx.fillText(`POSISI: ${currentVal}`, lineX + lineWidth, lineY - 24);

  ctx.restore();
}

function updateAndDrawConfetti(ctx: CanvasRenderingContext2D, st: any) {
  ctx.save();
  st.confetti.forEach((p: any) => {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.15;

    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

function updateAndDrawVictoryEffects(
  ctx: CanvasRenderingContext2D,
  st: any,
  w: number,
  h: number,
  isLandscape: boolean
) {
  const t = st.feedbackElapsed;
  if (t <= 0) return;

  ctx.save();

  // 1. Fullscreen Golden Vignette & Ambient Radial Glow (Smooth Fade-In / Fade-Out)
  let ambientAlpha = 0;
  if (t < 0.4) {
    ambientAlpha = (t / 0.4) * 0.28;
  } else if (t < 2.4) {
    ambientAlpha = 0.28;
  } else {
    ambientAlpha = Math.max(0, ((3.0 - t) / 0.6) * 0.28);
  }

  if (ambientAlpha > 0) {
    const radial = ctx.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, Math.max(w, h) * 0.7);
    radial.addColorStop(0, `rgba(255, 209, 102, ${ambientAlpha * 0.6})`);
    radial.addColorStop(0.5, `rgba(121, 184, 91, ${ambientAlpha * 0.25})`);
    radial.addColorStop(1, `rgba(17, 41, 37, ${ambientAlpha * 0.7})`);
    ctx.fillStyle = radial;
    ctx.fillRect(0, 0, w, h);

    // 2. Celebratory Golden Beam Sweep (slides from left to right in first 1.2s)
    if (t < 1.2) {
      const sweepProgress = t / 1.2;
      const sweepX = -w * 0.3 + sweepProgress * (w * 1.6);
      const sweepGrad = ctx.createLinearGradient(sweepX - 80, 0, sweepX + 80, 0);
      sweepGrad.addColorStop(0, 'rgba(255, 209, 102, 0)');
      sweepGrad.addColorStop(0.5, 'rgba(255, 241, 199, 0.22)');
      sweepGrad.addColorStop(1, 'rgba(255, 209, 102, 0)');
      ctx.fillStyle = sweepGrad;
      ctx.fillRect(0, 0, w, h);
    }
  }

  // 3. Expanding Shockwave Rings around the Target Number on the Number Line
  const leftW = isLandscape ? Math.min(w * 0.35, 340) : 0;
  const leftX = isLandscape ? 16 : 0;
  const topY = isLandscape ? 46 : 54;
  const leftH = isLandscape ? h - topY - 72 : 140;
  const rightX = isLandscape ? leftX + leftW + 20 : (w - Math.min(w * 0.88, 540)) / 2;
  const rightW = isLandscape ? w - rightX - 16 : Math.min(w * 0.88, 540);
  const lineY = isLandscape ? topY + leftH * 0.58 : topY + leftH + 110;
  const step = rightW / (st.numberLineMax - st.numberLineMin);

  const targetX = rightX + (st.numberLineCurrent - st.numberLineMin) * step;
  const targetY = lineY;

  // Draw 2 periodic expanding golden rings
  for (let r = 0; r < 2; r++) {
    const phase = ((t * 2.2 + r * 0.5) % 1);
    const radius = 14 + phase * 65;
    const ringAlpha = Math.max(0, (1 - phase) * 0.75);
    ctx.strokeStyle = `rgba(255, 209, 102, ${ringAlpha})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(targetX, targetY, radius, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 4. Update and render golden victory stars
  if (st.victorySparkles) {
    st.victorySparkles.forEach((s: any) => {
      s.x += s.vx;
      s.y += s.vy;
      s.rot += 0.05;
      s.alpha = Math.max(0, s.alpha - 0.007);

      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.rot);
      ctx.fillStyle = `rgba(255, 209, 102, ${s.alpha})`;
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        ctx.lineTo(Math.cos((i * Math.PI) / 2) * s.size, Math.sin((i * Math.PI) / 2) * s.size);
        ctx.lineTo(
          Math.cos(((i + 0.5) * Math.PI) / 2) * (s.size * 0.38),
          Math.sin(((i + 0.5) * Math.PI) / 2) * (s.size * 0.38)
        );
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    });
  }

  ctx.restore();
}

function drawMenuScreen(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.save();
  // Soft ambient vignette over the rotating Jamuran courtyard
  const radial = ctx.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, Math.max(w, h) * 0.75);
  radial.addColorStop(0, 'rgba(15, 40, 36, 0.65)');
  radial.addColorStop(0.7, 'rgba(17, 41, 37, 0.85)');
  radial.addColorStop(1, 'rgba(12, 30, 27, 0.95)');
  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}
