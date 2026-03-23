/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';

type Point = { x: number; y: number };

const GRID_SIZE = 20;
const CELL_SIZE = 20;
const INITIAL_SNAKE = [{ x: 10, y: 10 }];
const INITIAL_DIRECTION = { x: 0, y: -1 };
const GAME_SPEED = 75;

const TRACKS = [
  {
    id: 1,
    title: "ERR_01: CYBER_PULSE",
    artist: "SYS.GEN_ALPHA",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
  },
  {
    id: 2,
    title: "ERR_02: OVERDRIVE_FAULT",
    artist: "SYS.GEN_BETA",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
  },
  {
    id: 3,
    title: "ERR_03: SYNTH_CORRUPTION",
    artist: "SYS.GEN_GAMMA",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3",
  }
];

const generateFood = (currentSnake: Point[]): Point => {
  let newFood: Point = { x: 0, y: 0 };
  let isValid = false;
  while (!isValid) {
    newFood = {
      x: Math.floor(Math.random() * GRID_SIZE),
      y: Math.floor(Math.random() * GRID_SIZE),
    };
    isValid = !currentSnake.some(segment => segment.x === newFood.x && segment.y === newFood.y);
  }
  return newFood;
};

export default function App() {
  // Game State
  const [snake, setSnake] = useState<Point[]>(INITIAL_SNAKE);
  const [food, setFood] = useState<Point>({ x: 5, y: 5 });
  const [gameOver, setGameOver] = useState<boolean>(false);
  const [score, setScore] = useState<number>(0);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [hasStarted, setHasStarted] = useState<boolean>(false);

  // Refs for robust movement
  const directionQueueRef = useRef<Point[]>([]);
  const lastProcessedDirectionRef = useRef<Point>(INITIAL_DIRECTION);

  // Music State
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.5);
  const audioRef = useRef<HTMLAudioElement>(null);

  const currentTrack = TRACKS[currentTrackIndex];

  // Initialize food on mount
  useEffect(() => {
    setFood(generateFood(INITIAL_SNAKE));
  }, []);

  // Keyboard Controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) {
        e.preventDefault();
      }

      if (e.key === ' ') {
        if (gameOver) {
          resetGame();
        } else {
          setIsPaused(p => !p);
          if (!hasStarted) setHasStarted(true);
        }
        return;
      }

      if (gameOver || isPaused) return;

      if (!hasStarted) setHasStarted(true);

      const lastDir = directionQueueRef.current.length > 0 
        ? directionQueueRef.current[directionQueueRef.current.length - 1] 
        : lastProcessedDirectionRef.current;

      let newDir: Point | null = null;
      switch (e.key) {
        case 'ArrowUp': case 'w': case 'W': newDir = { x: 0, y: -1 }; break;
        case 'ArrowDown': case 's': case 'S': newDir = { x: 0, y: 1 }; break;
        case 'ArrowLeft': case 'a': case 'A': newDir = { x: -1, y: 0 }; break;
        case 'ArrowRight': case 'd': case 'D': newDir = { x: 1, y: 0 }; break;
      }

      if (newDir) {
        if (lastDir.x !== 0 && newDir.x === -lastDir.x) return;
        if (lastDir.y !== 0 && newDir.y === -lastDir.y) return;

        if (directionQueueRef.current.length < 3) {
          directionQueueRef.current.push(newDir);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameOver, isPaused, hasStarted]);

  // Game Loop
  useEffect(() => {
    if (gameOver || isPaused || !hasStarted) return;

    const moveSnake = () => {
      setSnake(prevSnake => {
        let currentDir = lastProcessedDirectionRef.current;
        if (directionQueueRef.current.length > 0) {
          currentDir = directionQueueRef.current.shift()!;
          lastProcessedDirectionRef.current = currentDir;
        }

        const head = prevSnake[0];
        const newHead = { x: head.x + currentDir.x, y: head.y + currentDir.y };

        if (
          newHead.x < 0 || newHead.x >= GRID_SIZE ||
          newHead.y < 0 || newHead.y >= GRID_SIZE
        ) {
          setGameOver(true);
          return prevSnake;
        }

        if (prevSnake.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
          setGameOver(true);
          return prevSnake;
        }

        const newSnake = [newHead, ...prevSnake];

        if (newHead.x === food.x && newHead.y === food.y) {
          setScore(s => s + 10);
          setFood(generateFood(newSnake));
        } else {
          newSnake.pop();
        }

        return newSnake;
      });
    };

    const intervalId = setInterval(moveSnake, GAME_SPEED);
    return () => clearInterval(intervalId);
  }, [food, gameOver, isPaused, hasStarted]);

  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    directionQueueRef.current = [];
    lastProcessedDirectionRef.current = INITIAL_DIRECTION;
    setScore(0);
    setGameOver(false);
    setIsPaused(false);
    setHasStarted(false);
    setFood(generateFood(INITIAL_SNAKE));
  };

  // Music Player Effects
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
  }, [volume]);

  useEffect(() => {
    if (isPlaying && audioRef.current) {
      audioRef.current.play().catch(e => {
        console.error("Audio play failed:", e);
        setIsPlaying(false);
      });
    }
  }, [currentTrackIndex, isPlaying]);

  const togglePlay = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play().catch(e => console.error("Audio play failed:", e));
      }
      setIsPlaying(!isPlaying);
    }
  };

  const nextTrack = () => {
    setCurrentTrackIndex((prev) => (prev + 1) % TRACKS.length);
    setIsPlaying(true);
  };

  const prevTrack = () => {
    setCurrentTrackIndex((prev) => (prev - 1 + TRACKS.length) % TRACKS.length);
    setIsPlaying(true);
  };

  return (
    <div className="min-h-screen bg-black text-[#00ffff] font-digital flex flex-col items-center justify-between p-4 md:p-8 overflow-hidden crt-flicker">
      <div className="noise-overlay" />
      <div className="scanlines" />
      
      {/* Header */}
      <header className="w-full max-w-4xl flex justify-between items-center mb-8 screen-tear border-b-4 border-[#ff00ff] pb-4 z-10">
        <h1 className="text-4xl md:text-6xl font-bold glitch-text uppercase" data-text="SYS.SNAKE_PROTOCOL">
          SYS.SNAKE_PROTOCOL
        </h1>
        <div className="flex items-center gap-4 bg-black border-2 border-[#00ffff] px-4 py-2">
          <span className="text-2xl text-[#ff00ff]">SEQ:</span>
          <span className="text-4xl font-bold text-[#00ffff]">
            {score.toString().padStart(4, '0')}
          </span>
        </div>
      </header>

      {/* Main Content - Game Board */}
      <main className="flex-1 flex flex-col items-center justify-center w-full relative z-10">
        <div 
          className="relative bg-black border-4 border-[#ff00ff] screen-tear"
          style={{ 
            width: GRID_SIZE * CELL_SIZE, 
            height: GRID_SIZE * CELL_SIZE 
          }}
        >
          {/* Grid Background */}
          <div 
            className="absolute inset-0 opacity-30 pointer-events-none"
            style={{
              backgroundImage: `linear-gradient(to right, #00ffff 1px, transparent 1px), linear-gradient(to bottom, #00ffff 1px, transparent 1px)`,
              backgroundSize: `${CELL_SIZE}px ${CELL_SIZE}px`
            }}
          />

          {/* Food */}
          <div 
            className="absolute bg-[#ff00ff] animate-[pulse_0.2s_infinite]"
            style={{
              width: CELL_SIZE,
              height: CELL_SIZE,
              left: food.x * CELL_SIZE,
              top: food.y * CELL_SIZE,
            }}
          />

          {/* Snake */}
          {snake.map((segment, index) => {
            const isHead = index === 0;
            return (
              <div 
                key={index}
                className={`absolute ${isHead ? 'bg-[#ffffff]' : 'bg-[#00ffff]'}`}
                style={{
                  width: CELL_SIZE,
                  height: CELL_SIZE,
                  left: segment.x * CELL_SIZE,
                  top: segment.y * CELL_SIZE,
                  transform: Math.random() > 0.9 ? `translate(${Math.random() * 2 - 1}px, ${Math.random() * 2 - 1}px)` : 'none'
                }}
              />
            )
          })}

          {/* Overlays */}
          {!hasStarted && !gameOver && (
            <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center z-20 border-4 border-[#00ffff]">
              <button 
                onClick={() => setHasStarted(true)}
                className="px-8 py-4 bg-black text-[#00ffff] border-2 border-[#ff00ff] hover:bg-[#ff00ff] hover:text-black transition-none uppercase text-3xl font-bold glitch-text"
                data-text="[ INITIALIZE ]"
              >
                [ INITIALIZE ]
              </button>
            </div>
          )}

          {gameOver && (
            <div className="absolute inset-0 bg-black/95 flex flex-col items-center justify-center z-20 border-4 border-[#ff00ff] screen-tear">
              <h2 className="text-6xl font-bold text-[#ff00ff] mb-4 glitch-text" data-text="FATAL_ERROR">FATAL_ERROR</h2>
              <p className="text-3xl text-[#00ffff] mb-8">DATA_CORRUPTION: {score}</p>
              <button 
                onClick={resetGame}
                className="px-6 py-3 bg-black text-[#00ffff] border-2 border-[#ff00ff] hover:bg-[#ff00ff] hover:text-black transition-none uppercase text-2xl font-bold"
              >
                [ EXECUTE_REBOOT ]
              </button>
            </div>
          )}

          {isPaused && !gameOver && hasStarted && (
            <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-20 border-4 border-[#00ffff]">
              <h2 className="text-5xl font-bold text-[#00ffff] glitch-text uppercase tracking-[0.2em]" data-text="SYSTEM_HALTED">SYSTEM_HALTED</h2>
            </div>
          )}
        </div>

        {/* Instructions */}
        <div className="mt-6 text-[#ff00ff] text-xl flex flex-col md:flex-row gap-4 md:gap-10 text-center uppercase">
          <span>INPUT: [W,A,S,D] / ARROWS</span>
          <span>INTERRUPT: [SPACE]</span>
        </div>
      </main>

      {/* Footer - Music Player */}
      <footer className="w-full max-w-4xl mt-8 bg-black border-4 border-[#00ffff] p-6 flex flex-col md:flex-row items-center justify-between gap-6 screen-tear z-10">
        <audio 
          ref={audioRef}
          src={currentTrack.url}
          onEnded={nextTrack}
          preload="auto"
        />

        {/* Track Info */}
        <div className="flex flex-col w-full md:w-1/3 border-l-4 border-[#ff00ff] pl-4">
          <span className="text-[#ff00ff] text-lg mb-1 animate-pulse">&gt;&gt; AUDIO_STREAM_ACTIVE</span>
          <span className="text-3xl font-bold text-[#00ffff] truncate">{currentTrack.title}</span>
          <span className="text-xl text-[#00ffff]/70 truncate">ID: {currentTrack.artist}</span>
        </div>

        {/* Controls */}
        <div className="flex items-center justify-center gap-6 w-full md:w-1/3">
          <button 
            onClick={prevTrack}
            className="text-[#00ffff] hover:text-[#ff00ff] hover:bg-[#00ffff] px-3 py-1 border-2 border-transparent hover:border-[#ff00ff] text-3xl font-bold transition-none"
          >
            [REV]
          </button>
          <button 
            onClick={togglePlay}
            className="text-[#ff00ff] hover:text-black hover:bg-[#ff00ff] px-6 py-2 border-4 border-[#ff00ff] text-3xl font-bold transition-none"
          >
            {isPlaying ? 'HALT' : 'EXEC'}
          </button>
          <button 
            onClick={nextTrack}
            className="text-[#00ffff] hover:text-[#ff00ff] hover:bg-[#00ffff] px-3 py-1 border-2 border-transparent hover:border-[#ff00ff] text-3xl font-bold transition-none"
          >
            [FWD]
          </button>
        </div>

        {/* Volume */}
        <div className="flex items-center gap-4 w-full md:w-1/3 justify-end">
          <span className="text-[#ff00ff] text-2xl font-bold">AMP:</span>
          <input 
            type="range" 
            min="0" 
            max="1" 
            step="0.01" 
            value={volume}
            onChange={(e) => setVolume(parseFloat(e.target.value))}
            className="w-32 h-6 bg-black border-2 border-[#00ffff] appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-8 [&::-webkit-slider-thumb]:bg-[#ff00ff]"
          />
        </div>
      </footer>
    </div>
  );
}
