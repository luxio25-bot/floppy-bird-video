import React, { useState, useEffect, useRef } from 'react';
import { Heart, Star, Zap } from 'lucide-react';

const FlappyBird = () => {
  const canvasRef = useRef(null);
  const [gameStarted, setGameStarted] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [combo, setCombo] = useState(0);
  const [invincible, setInvincible] = useState(false);
  
  const gameState = useRef({
    bird: { x: 100, y: 200, velocity: 0, rotation: 0 },
    pipes: [],
    powerups: [],
    score: 0,
    lives: 3,
    combo: 0,
    frameCount: 0,
    particles: [],
    invincibleTimer: 0,
    stars: []
  });

  const config = {
    gravity: 0.25,
    jump: -7,
    maxVelocity: 8,
    birdSize: 40,
    pipeWidth: 80,
    pipeGap: 220,
    pipeSpeed: 2,
    gameWidth: 800,
    gameHeight: 600
  };

  const createPipe = () => {
    const minHeight = 120;
    const maxHeight = config.gameHeight - config.pipeGap - 120;
    const height = Math.random() * (maxHeight - minHeight) + minHeight;
    
    return {
      x: config.gameWidth,
      topHeight: height,
      bottomY: height + config.pipeGap,
      scored: false,
      hue: Math.random() * 360
    };
  };

  const createPowerup = (x, y) => {
    const types = ['heart', 'star', 'shield'];
    const type = types[Math.floor(Math.random() * types.length)];
    return {
      x,
      y,
      type,
      collected: false,
      rotation: 0
    };
  };

  const createStar = () => {
    return {
      x: Math.random() * config.gameWidth,
      y: Math.random() * config.gameHeight,
      size: Math.random() * 2 + 1,
      speed: Math.random() * 0.5 + 0.2
    };
  };

  const createParticle = (x, y, color = null) => {
    const particles = [];
    for (let i = 0; i < 20; i++) {
      particles.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 10,
        vy: (Math.random() - 0.5) * 10,
        life: 1,
        size: Math.random() * 5 + 2,
        hue: color || Math.random() * 60 + 30
      });
    }
    return particles;
  };

  const reset = () => {
    const stars = [];
    for (let i = 0; i < 50; i++) {
      stars.push(createStar());
    }
    
    gameState.current = {
      bird: { x: 100, y: 200, velocity: 0, rotation: 0 },
      pipes: [createPipe()],
      powerups: [],
      score: 0,
      lives: 3,
      combo: 0,
      frameCount: 0,
      particles: [],
      invincibleTimer: 0,
      stars
    };
    setScore(0);
    setLives(3);
    setCombo(0);
    setInvincible(false);
    setGameOver(false);
    setGameStarted(true);
  };

  const jump = () => {
    if (!gameStarted) {
      reset();
      return;
    }
    if (gameOver) return;
    
    gameState.current.bird.velocity = config.jump;
    gameState.current.particles.push(...createParticle(
      gameState.current.bird.x,
      gameState.current.bird.y + config.birdSize / 2,
      200
    ));
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    let animationId;

    const checkCollision = () => {
      const bird = gameState.current.bird;
      const birdRadius = config.birdSize / 2;
      
      if (bird.y + birdRadius > config.gameHeight || bird.y - birdRadius < 0) {
        return true;
      }

      for (let pipe of gameState.current.pipes) {
        if (
          bird.x + birdRadius > pipe.x &&
          bird.x - birdRadius < pipe.x + config.pipeWidth
        ) {
          if (
            bird.y - birdRadius < pipe.topHeight ||
            bird.y + birdRadius > pipe.bottomY
          ) {
            return true;
          }
        }
      }
      return false;
    };

    const checkPowerupCollision = () => {
      const bird = gameState.current.bird;
      const birdRadius = config.birdSize / 2;
      
      gameState.current.powerups.forEach(powerup => {
        if (powerup.collected) return;
        
        const dx = bird.x - powerup.x;
        const dy = bird.y - powerup.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance < birdRadius + 15) {
          powerup.collected = true;
          gameState.current.particles.push(...createParticle(powerup.x, powerup.y, 280));
          
          if (powerup.type === 'heart' && gameState.current.lives < 5) {
            gameState.current.lives++;
            setLives(gameState.current.lives);
          } else if (powerup.type === 'star') {
            gameState.current.score += 5;
            setScore(gameState.current.score);
          } else if (powerup.type === 'shield') {
            gameState.current.invincibleTimer = 180;
            setInvincible(true);
          }
        }
      });
    };

    const drawBackground = () => {
      const gradient = ctx.createLinearGradient(0, 0, 0, config.gameHeight);
      gradient.addColorStop(0, '#1a1a2e');
      gradient.addColorStop(0.5, '#16213e');
      gradient.addColorStop(1, '#0f3460');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, config.gameWidth, config.gameHeight);

      gameState.current.stars.forEach(star => {
        ctx.fillStyle = `rgba(255, 255, 255, ${0.5 + Math.sin(gameState.current.frameCount * 0.05 + star.x) * 0.3})`;
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fill();
        
        star.x -= star.speed;
        if (star.x < 0) star.x = config.gameWidth;
      });

      const cloudOffset = (gameState.current.frameCount * 0.3) % 400;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
      for (let i = 0; i < 3; i++) {
        const x = (i * 400 - cloudOffset) % (config.gameWidth + 200) - 100;
        ctx.beginPath();
        ctx.arc(x, 100 + i * 80, 40, 0, Math.PI * 2);
        ctx.arc(x + 40, 100 + i * 80, 50, 0, Math.PI * 2);
        ctx.arc(x + 80, 100 + i * 80, 40, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const drawBird = () => {
      const bird = gameState.current.bird;
      ctx.save();
      ctx.translate(bird.x, bird.y);
      ctx.rotate(bird.rotation);

      if (gameState.current.invincibleTimer > 0) {
        ctx.shadowColor = '#00ffff';
        ctx.shadowBlur = 20;
      }

      const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, config.birdSize / 2);
      gradient.addColorStop(0, '#FFD700');
      gradient.addColorStop(0.7, '#FFA500');
      gradient.addColorStop(1, '#FF8C00');
      
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(0, 0, config.birdSize / 2, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = gameState.current.invincibleTimer > 0 ? '#00ffff' : '#FF6B00';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.shadowBlur = 0;

      ctx.fillStyle = 'white';
      ctx.beginPath();
      ctx.arc(10, -5, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'black';
      ctx.beginPath();
      ctx.arc(12, -5, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FF6B00';
      ctx.beginPath();
      ctx.moveTo(15, 0);
      ctx.lineTo(25, 0);
      ctx.lineTo(15, 5);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    };

    const drawPipe = (pipe) => {
      const gradient = ctx.createLinearGradient(pipe.x, 0, pipe.x + config.pipeWidth, 0);
      gradient.addColorStop(0, `hsl(${pipe.hue}, 70%, 40%)`);
      gradient.addColorStop(0.5, `hsl(${pipe.hue}, 70%, 50%)`);
      gradient.addColorStop(1, `hsl(${pipe.hue}, 70%, 40%)`);

      ctx.fillStyle = gradient;
      ctx.fillRect(pipe.x, 0, config.pipeWidth, pipe.topHeight);
      ctx.fillRect(pipe.x - 10, pipe.topHeight - 30, config.pipeWidth + 20, 30);

      ctx.fillRect(pipe.x, pipe.bottomY, config.pipeWidth, config.gameHeight - pipe.bottomY);
      ctx.fillRect(pipe.x - 10, pipe.bottomY, config.pipeWidth + 20, 30);

      ctx.strokeStyle = `hsl(${pipe.hue}, 70%, 25%)`;
      ctx.lineWidth = 4;
      ctx.strokeRect(pipe.x, 0, config.pipeWidth, pipe.topHeight);
      ctx.strokeRect(pipe.x - 10, pipe.topHeight - 30, config.pipeWidth + 20, 30);
      ctx.strokeRect(pipe.x, pipe.bottomY, config.pipeWidth, config.gameHeight - pipe.bottomY);
      ctx.strokeRect(pipe.x - 10, pipe.bottomY, config.pipeWidth + 20, 30);
    };

    const drawPowerup = (powerup) => {
      if (powerup.collected) return;
      
      ctx.save();
      ctx.translate(powerup.x, powerup.y);
      ctx.rotate(powerup.rotation);
      
      ctx.shadowColor = powerup.type === 'heart' ? '#ff0066' : powerup.type === 'star' ? '#ffff00' : '#00ffff';
      ctx.shadowBlur = 15;
      
      if (powerup.type === 'heart') {
        ctx.fillStyle = '#ff0066';
        ctx.beginPath();
        ctx.moveTo(0, 5);
        ctx.bezierCurveTo(-15, -10, -15, -15, 0, -5);
        ctx.bezierCurveTo(15, -15, 15, -10, 0, 5);
        ctx.fill();
      } else if (powerup.type === 'star') {
        ctx.fillStyle = '#ffff00';
        ctx.beginPath();
        for (let i = 0; i < 5; i++) {
          const angle = (i * 4 * Math.PI) / 5 - Math.PI / 2;
          const x = Math.cos(angle) * 15;
          const y = Math.sin(angle) * 15;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = '#00ffff';
        ctx.beginPath();
        ctx.arc(0, 0, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      
      ctx.restore();
    };

    const drawParticles = () => {
      gameState.current.particles = gameState.current.particles.filter(p => p.life > 0);
      
      gameState.current.particles.forEach(p => {
        ctx.fillStyle = `hsla(${p.hue}, 100%, 50%, ${p.life})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.2;
        p.life -= 0.015;
      });
    };

    const drawUI = () => {
      ctx.font = 'bold 48px Arial';
      ctx.fillStyle = 'white';
      ctx.strokeStyle = 'black';
      ctx.lineWidth = 4;
      ctx.textAlign = 'center';
      ctx.strokeText(gameState.current.score, config.gameWidth / 2, 80);
      ctx.fillText(gameState.current.score, config.gameWidth / 2, 80);
      
      if (gameState.current.combo > 1) {
        ctx.font = 'bold 24px Arial';
        ctx.fillStyle = '#FFD700';
        ctx.strokeText(`x${gameState.current.combo} COMBO!`, config.gameWidth / 2, 120);
        ctx.fillText(`x${gameState.current.combo} COMBO!`, config.gameWidth / 2, 120);
      }
    };

    const gameLoop = () => {
      if (!gameStarted || gameOver) {
        animationId = requestAnimationFrame(gameLoop);
        return;
      }

      const bird = gameState.current.bird;
      
      bird.velocity += config.gravity;
      bird.velocity = Math.min(bird.velocity, config.maxVelocity);
      bird.y += bird.velocity;
      bird.rotation = Math.min(Math.max(bird.velocity * 0.04, -0.4), 0.4);

      gameState.current.pipes.forEach(pipe => {
        pipe.x -= config.pipeSpeed;

        if (!pipe.scored && pipe.x + config.pipeWidth < bird.x) {
          pipe.scored = true;
          gameState.current.score++;
          gameState.current.combo++;
          setScore(gameState.current.score);
          setCombo(gameState.current.combo);
          gameState.current.particles.push(...createParticle(bird.x, bird.y, 120));
          
          if (Math.random() < 0.3) {
            const pipeCenter = (pipe.topHeight + pipe.bottomY) / 2;
            gameState.current.powerups.push(createPowerup(pipe.x + config.pipeWidth / 2, pipeCenter));
          }
        }
      });

      gameState.current.pipes = gameState.current.pipes.filter(p => p.x > -config.pipeWidth);
      if (gameState.current.pipes.length === 0 || 
          gameState.current.pipes[gameState.current.pipes.length - 1].x < config.gameWidth - 350) {
        gameState.current.pipes.push(createPipe());
      }

      gameState.current.powerups.forEach(p => {
        p.x -= config.pipeSpeed;
        p.rotation += 0.05;
      });
      gameState.current.powerups = gameState.current.powerups.filter(p => p.x > -50);

      checkPowerupCollision();

      if (gameState.current.invincibleTimer > 0) {
        gameState.current.invincibleTimer--;
        if (gameState.current.invincibleTimer === 0) {
          setInvincible(false);
        }
      }

      if (checkCollision() && gameState.current.invincibleTimer === 0) {
        gameState.current.lives--;
        setLives(gameState.current.lives);
        gameState.current.combo = 0;
        setCombo(0);
        gameState.current.particles.push(...createParticle(bird.x, bird.y, 0));
        
        if (gameState.current.lives <= 0) {
          setGameOver(true);
          if (gameState.current.score > highScore) {
            setHighScore(gameState.current.score);
          }
          return;
        } else {
          gameState.current.invincibleTimer = 90;
          setInvincible(true);
          bird.y = 200;
          bird.velocity = 0;
        }
      }

      drawBackground();
      gameState.current.pipes.forEach(drawPipe);
      gameState.current.powerups.forEach(drawPowerup);
      drawBird();
      drawParticles();
      drawUI();

      gameState.current.frameCount++;
      animationId = requestAnimationFrame(gameLoop);
    };

    if (!gameStarted) {
      const stars = [];
      for (let i = 0; i < 50; i++) {
        stars.push(createStar());
      }
      gameState.current.stars = stars;
      
      drawBackground();
      ctx.font = 'bold 64px Arial';
      ctx.fillStyle = 'white';
      ctx.strokeStyle = 'black';
      ctx.lineWidth = 6;
      ctx.textAlign = 'center';
      
      const gradient = ctx.createLinearGradient(0, 150, 0, 220);
      gradient.addColorStop(0, '#FFD700');
      gradient.addColorStop(1, '#FF8C00');
      ctx.fillStyle = gradient;
      ctx.strokeText('FLAPPY BIRD', config.gameWidth / 2, 200);
      ctx.fillText('FLAPPY BIRD', config.gameWidth / 2, 200);
      
      ctx.font = 'bold 32px Arial';
      ctx.fillStyle = 'white';
      ctx.strokeText('DELUXE EDITION', config.gameWidth / 2, 250);
      ctx.fillText('DELUXE EDITION', config.gameWidth / 2, 250);
      
      ctx.font = 'bold 24px Arial';
      ctx.strokeText('Cliquez pour commencer', config.gameWidth / 2, 380);
      ctx.fillText('Cliquez pour commencer', config.gameWidth / 2, 380);
    }

    animationId = requestAnimationFrame(gameLoop);

    return () => cancelAnimationFrame(animationId);
  }, [gameStarted, gameOver, highScore]);

  useEffect(() => {
    const handleKeyPress = (e) => {
      if (e.code === 'Space' || e.code === 'ArrowUp') {
        e.preventDefault();
        jump();
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [gameStarted, gameOver]);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gradient-to-b from-indigo-900 via-purple-900 to-pink-900 p-4">
      <div className="mb-4 flex gap-8 text-white">
        <div className="text-center">
          <div className="text-sm font-semibold">SCORE</div>
          <div className="text-3xl font-bold">{score}</div>
        </div>
        <div className="text-center">
          <div className="text-sm font-semibold">RECORD</div>
          <div className="text-3xl font-bold">{highScore}</div>
        </div>
        <div className="text-center">
          <div className="text-sm font-semibold">VIES</div>
          <div className="flex gap-1 mt-1">
            {[...Array(5)].map((_, i) => (
              <Heart
                key={i}
                className={`w-6 h-6 ${i < lives ? 'fill-red-500 text-red-500' : 'text-gray-600'}`}
              />
            ))}
          </div>
        </div>
        {combo > 1 && (
          <div className="text-center animate-pulse">
            <div className="text-sm font-semibold">COMBO</div>
            <div className="text-3xl font-bold text-yellow-400">x{combo}</div>
          </div>
        )}
      </div>
      
      {invincible && (
        <div className="mb-2 bg-cyan-500 text-white px-4 py-2 rounded-full font-bold animate-pulse flex items-center gap-2">
          <Zap className="w-5 h-5" />
          BOUCLIER ACTIF
        </div>
      )}
      
      <div className="relative shadow-2xl rounded-lg overflow-hidden">
        <canvas
          ref={canvasRef}
          width={config.gameWidth}
          height={config.gameHeight}
          onClick={jump}
          className="cursor-pointer"
        />
        
        {gameOver && (
          <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-70">
            <div className="bg-gradient-to-br from-purple-600 to-pink-600 rounded-lg p-8 text-center shadow-2xl text-white">
              <h2 className="text-4xl font-bold mb-4">GAME OVER</h2>
              <p className="text-2xl mb-2">Score Final: {score}</p>
              <p className="text-xl mb-6">Meilleur Score: {highScore}</p>
              <button
                onClick={reset}
                className="bg-gradient-to-r from-green-400 to-blue-500 text-white font-bold py-3 px-8 rounded-full hover:from-green-500 hover:to-blue-600 transform hover:scale-105 transition-all shadow-lg"
              >
                REJOUER
              </button>
            </div>
          </div>
        )}
      </div>
      
      <div className="mt-4 text-white text-center max-w-2xl">
        <p className="text-sm mb-2">🖱️ Cliquez ou appuyez sur ESPACE pour sauter</p>
        <div className="flex justify-center gap-6 text-xs mt-3">
          <div className="flex items-center gap-1">
            <Heart className="w-4 h-4 fill-red-500 text-red-500" />
            <span>+1 Vie</span>
          </div>
          <div className="flex items-center gap-1">
            <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
            <span>+5 Points</span>
          </div>
          <div className="flex items-center gap-1">
            <Zap className="w-4 h-4 text-cyan-400" />
            <span>Bouclier 3s</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FlappyBird;