'use client';
import { useEffect, useRef } from 'react';
import { useTheme } from '@/contexts/ThemeContext';

// Interfaces for our interactive sports items
interface Ball {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  radius: number;
  type: 'cricket' | 'football' | 'tennis';
  trail: { x: number; y: number; z: number }[];
  active: boolean;
  angle: number;
  spin: number;
}

interface Stump {
  baseX: number;
  baseY: number;
  tilt: number; // Current backward tilt angle
  targetTilt: number;
}

interface Bail {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
  active: boolean;
}

interface ImpactParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  decay: number;
  isGrass?: boolean;
  rotation?: number;
  rotSpeed?: number;
}

interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  color: string;
}

interface NetNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetX: number;
  targetY: number;
}

export default function SportsArenaAnimation() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mouseRef = useRef({ x: -1000, y: -1000, active: false });
  const { theme } = useTheme();
  const themeRef = useRef(theme);

  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let particles: ImpactParticle[] = [];
    let shockwaves: Shockwave[] = [];
    let netNodes: NetNode[][] = []; // 2D grid of net nodes for spring mesh simulation

    // Realistic physical parameters
    const GRAVITY = 0.16;
    const AIR_RESISTANCE = 0.995;

    // Rich Night Stadium grass backdrop colors
    const TURF_GRADIENT_START = '#0b160e'; // Extremely dark forest green
    const TURF_GRADIENT_END = '#050a06';   // Deep stadium corner shadow
    const LIGHT_COLOR = 'rgba(59, 130, 246, 0.08)'; // Premium cyan-blue floodlight wash

    // Screen Shake state variables
    let screenShakeX = 0;
    let screenShakeY = 0;
    let shakeIntensity = 0;

    // Global simulation clock
    let clock = 0;

    // ────────────────────────────────────────────────────────────────
    // 1. CRICKET STATE
    // ────────────────────────────────────────────────────────────────
    let cricketBall: Ball = {
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      radius: 6,
      type: 'cricket',
      trail: [],
      active: false,
      angle: 0,
      spin: 0.1,
    };

    let stumps: Stump[] = [];
    let bails: Bail[] = [];
    let cricketTimer = 0;
    let cricketPlayState: 'idle' | 'bowling' | 'bounced' | 'struck' | 'bowled' | 'resetting' = 'idle';

    const getWicketPos = () => ({
      x: canvas.width * 0.88,
      y: canvas.height * 0.46,
    });

    const initCricketField = () => {
      const pos = getWicketPos();
      stumps = [
        { baseX: pos.x - 12, baseY: pos.y, tilt: 0, targetTilt: 0 },
        { baseX: pos.x, baseY: pos.y, tilt: 0, targetTilt: 0 },
        { baseX: pos.x + 12, baseY: pos.y, tilt: 0, targetTilt: 0 },
      ];
      bails = [
        { x: pos.x - 7, y: pos.y - 48, vx: 0, vy: 0, angle: 0, spin: 0, active: false },
        { x: pos.x + 7, y: pos.y - 48, vx: 0, vy: 0, angle: 0, spin: 0, active: false },
      ];
    };

    // ────────────────────────────────────────────────────────────────
    // 2. SOCCER PENALTY STATE WITH PHYSICAL SPRING NET
    // ────────────────────────────────────────────────────────────────
    let soccerBall: Ball = {
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      radius: 12,
      type: 'football',
      trail: [],
      active: false,
      angle: 0,
      spin: 0,
    };

    let goalieX = 0;
    let goalieY = 0;
    let goalieTargetX = 0;
    let goalieTargetY = 0;
    let goalieDiving = false;
    let goalieDiveFrame = 0;
    let soccerTimer = 0;
    let soccerPlayState: 'idle' | 'running' | 'kicked' | 'saved' | 'goal' | 'resetting' = 'idle';

    const getGoalPos = () => ({
      x: canvas.width * 0.48,
      y: canvas.height * 0.72,
      w: 24,
      h: 110,
    });

    const initSoccerNet = () => {
      const goal = getGoalPos();
      netNodes = [];
      const rows = 8;
      const cols = 5;
      for (let r = 0; r < rows; r++) {
        const rowNodes: NetNode[] = [];
        const y = goal.y + (r / (rows - 1)) * goal.h;
        for (let c = 0; c < cols; c++) {
          // c=0 is connected to front post, c=cols-1 is back anchor
          const x = goal.x - c * 8;
          rowNodes.push({
            x,
            y,
            vx: 0,
            vy: 0,
            targetX: x,
            targetY: y,
          });
        }
        netNodes.push(rowNodes);
      }
    };

    const updateSoccerNet = () => {
      const goal = getGoalPos();
      const rows = netNodes.length;
      if (rows === 0) return;
      const cols = netNodes[0].length;

      // Ball impact on net nodes
      if (soccerBall.active && soccerBall.x < goal.x && soccerBall.x > goal.x - 45) {
        const ballY = soccerBall.y - soccerBall.z;
        if (ballY > goal.y && ballY < goal.y + goal.h) {
          // Find closest net column
          netNodes.forEach(row => {
            row.forEach(node => {
              const dx = node.x - soccerBall.x;
              const dy = node.y - ballY;
              const dist = Math.sqrt(dx * dx + dy * dy);
              if (dist < 32) {
                const force = (32 - dist) * 0.22;
                node.vx += soccerBall.vx * force * 0.15;
                node.vy += soccerBall.vy * force * 0.15;
              }
            });
          });
        }
      }

      // Spring calculations
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const node = netNodes[r][c];
          
          // Anchor points: front column c=0 is fixed to the goal frame, and top/bottom edges have stiffness
          const isAnchored = (c === 0) || (r === 0 && c === cols - 1) || (r === rows - 1 && c === cols - 1);
          
          if (isAnchored) {
            node.vx = 0;
            node.vy = 0;
            node.x = node.targetX;
            node.y = node.targetY;
            continue;
          }

          // Return force to rest position
          const returnForceX = (node.targetX - node.x) * 0.08;
          const returnForceY = (node.targetY - node.y) * 0.08;
          node.vx += returnForceX;
          node.vy += returnForceY;

          // Connect to neighbors (structural springs)
          if (r > 0) { // Top neighbor
            const up = netNodes[r - 1][c];
            node.vx += (up.x - node.x) * 0.05;
            node.vy += (up.y - node.y) * 0.05;
          }
          if (r < rows - 1) { // Bottom neighbor
            const down = netNodes[r + 1][c];
            node.vx += (down.x - node.x) * 0.05;
            node.vy += (down.y - node.y) * 0.05;
          }
          if (c > 0) { // Left neighbor
            const left = netNodes[r][c - 1];
            node.vx += (left.x - node.x) * 0.05;
            node.vy += (left.y - node.y) * 0.05;
          }
          if (c < cols - 1) { // Right neighbor
            const right = netNodes[r][c + 1];
            node.vx += (right.x - node.x) * 0.05;
            node.vy += (right.y - node.y) * 0.05;
          }

          // Physics integration with friction
          node.x += node.vx;
          node.y += node.vy;
          node.vx *= 0.88;
          node.vy *= 0.88;
        }
      }
    };

    const drawSoccerNet = (c: CanvasRenderingContext2D) => {
      const rows = netNodes.length;
      if (rows === 0) return;
      const cols = netNodes[0].length;
      const isDark = themeRef.current === 'dark';

      c.save();
      c.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.16)' : 'rgba(15, 23, 42, 0.08)';
      c.lineWidth = 1.2;

      // Draw horizontal net strings
      for (let r = 0; r < rows; r++) {
        c.beginPath();
        c.moveTo(netNodes[r][0].x, netNodes[r][0].y);
        for (let col = 1; col < cols; col++) {
          c.lineTo(netNodes[r][col].x, netNodes[r][col].y);
        }
        c.stroke();
      }

      // Draw vertical net strings
      for (let col = 0; col < cols; col++) {
        c.beginPath();
        c.moveTo(netNodes[0][col].x, netNodes[0][col].y);
        for (let r = 1; r < rows; r++) {
          c.lineTo(netNodes[r][col].x, netNodes[r][col].y);
        }
        c.stroke();
      }
      c.restore();
    };

    // ────────────────────────────────────────────────────────────────
    // 3. TENNIS STATE
    // ────────────────────────────────────────────────────────────────
    let tennisBall: Ball = {
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      radius: 8,
      type: 'tennis',
      trail: [],
      active: false,
      angle: 0,
      spin: 0.08,
    };
    let tennisTimer = 0;
    let tennisRallySide: 'left' | 'right' = 'left';

    // ────────────────────────────────────────────────────────────────
    // CANVAS SIZE OVERSEER
    // ────────────────────────────────────────────────────────────────
    const resizeCanvas = () => {
      const parent = canvas.parentElement;
      canvas.width = parent ? parent.clientWidth : window.innerWidth;
      canvas.height = parent ? parent.clientHeight : window.innerHeight;
      initCricketField();
      initSoccerNet();

      // Position tennis initially
      tennisBall.x = canvas.width * 0.65;
      tennisBall.y = canvas.height * 0.25;
      tennisBall.active = true;

      // Position soccer goalie
      const goal = getGoalPos();
      goalieX = goal.x + 30;
      goalieY = goal.y + goal.h / 2;
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // Mouse interactive elements
    const handleMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouseRef.current = {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        active: true,
      };
    };

    const handleMouseLeave = () => {
      mouseRef.current.active = false;
    };

    canvas.addEventListener('mousemove', handleMouseMove);
    canvas.addEventListener('mouseleave', handleMouseLeave);

    // Spawner for micro impact sparks, volumetric dust, and grass debris
    const spawnParticles = (x: number, y: number, color: string, count = 10, speedMultiplier = 1) => {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = (1 + Math.random() * 4) * speedMultiplier;
        const isGrass = Math.random() > 0.6; // 40% are grass debris
        particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 1.2, // Stronger upward burst
          size: isGrass ? 2 + Math.random() * 4 : 1.5 + Math.random() * 3,
          color: isGrass ? '#4d7c0f' : color, // Forest green grass clippings
          alpha: 0.9,
          decay: 0.012 + Math.random() * 0.015,
          isGrass,
          rotation: Math.random() * Math.PI * 2,
          rotSpeed: (Math.random() - 0.5) * 0.3,
        });
      }
    };

    const triggerScreenShake = (intensity: number) => {
      shakeIntensity = intensity;
    };

    // Vector Head/Limb/Joints drawer with premium neon highlights & motion tracking joints
    const drawSportsman = (
      c: CanvasRenderingContext2D,
      bx: number, // base X
      by: number, // base Y
      scale: number,
      pose: {
        torsoTilt: number;
        headOffset: { x: number; y: number };
        leftLeg: { kneeX: number; kneeY: number; footX: number; footY: number };
        rightLeg: { kneeX: number; kneeY: number; footX: number; footY: number };
        leftArm: { elbowX: number; elbowY: number; handX: number; handY: number };
        rightArm: { elbowX: number; elbowY: number; handX: number; handY: number };
      },
      color = 'rgba(255, 255, 255, 0.85)',
      isBatsman = false,
      isRacketPlayer = false
    ) => {
      let activeColor = color;
      const isDark = themeRef.current === 'dark';
      if (!isDark) {
        if (color === 'rgba(255, 255, 255, 0.88)' || color === 'rgba(255, 255, 255, 0.85)') {
          activeColor = 'rgba(15, 23, 42, 0.75)';
        } else if (color === 'rgba(56, 189, 248, 0.88)') {
          activeColor = 'rgba(29, 78, 216, 0.85)';
        } else if (color === 'rgba(168, 85, 247, 0.88)') {
          activeColor = 'rgba(109, 40, 217, 0.85)';
        } else if (color === 'rgba(234, 179, 8, 0.88)') {
          activeColor = 'rgba(194, 65, 12, 0.85)';
        }
      }

      c.save();
      
      // Neon glow backing for high premium aesthetics
      c.shadowColor = activeColor;
      c.shadowBlur = isDark ? 5 : 2;
      
      c.strokeStyle = activeColor;
      c.fillStyle = activeColor;
      c.lineWidth = 3.5 * scale;
      c.lineCap = 'round';
      c.lineJoin = 'round';

      // Torso Line
      const shoulderX = bx + Math.cos(pose.torsoTilt - Math.PI / 2) * (28 * scale);
      const shoulderY = by + Math.sin(pose.torsoTilt - Math.PI / 2) * (28 * scale);

      c.beginPath();
      c.moveTo(bx, by);
      c.lineTo(shoulderX, shoulderY);
      c.stroke();

      // Head Sphere
      const headX = shoulderX + pose.headOffset.x * scale;
      const headY = shoulderY - 8 * scale + pose.headOffset.y * scale;
      c.beginPath();
      c.arc(headX, headY, 6 * scale, 0, Math.PI * 2);
      c.fill();

      // Left Leg
      const leftKneeX = bx + pose.leftLeg.kneeX * scale;
      const leftKneeY = by + pose.leftLeg.kneeY * scale;
      const leftFootX = bx + pose.leftLeg.footX * scale;
      const leftFootY = by + pose.leftLeg.footY * scale;
      c.beginPath();
      c.moveTo(bx, by);
      c.lineTo(leftKneeX, leftKneeY);
      c.lineTo(leftFootX, leftFootY);
      c.stroke();

      // Right Leg
      const rightKneeX = bx + pose.rightLeg.kneeX * scale;
      const rightKneeY = by + pose.rightLeg.kneeY * scale;
      const rightFootX = bx + pose.rightLeg.footX * scale;
      const rightFootY = by + pose.rightLeg.footY * scale;
      c.beginPath();
      c.moveTo(bx, by);
      c.lineTo(rightKneeX, rightKneeY);
      c.lineTo(rightFootX, rightFootY);
      c.stroke();

      // Left Arm
      const leftElbowX = shoulderX + pose.leftArm.elbowX * scale;
      const leftElbowY = shoulderY + pose.leftArm.elbowY * scale;
      const leftHandX = shoulderX + pose.leftArm.handX * scale;
      const leftHandY = shoulderY + pose.leftArm.handY * scale;
      c.beginPath();
      c.moveTo(shoulderX, shoulderY);
      c.lineTo(leftElbowX, leftElbowY);
      c.lineTo(leftHandX, leftHandY);
      c.stroke();

      // Right Arm
      const rightElbowX = shoulderX + pose.rightArm.elbowX * scale;
      const rightElbowY = shoulderY + pose.rightArm.elbowY * scale;
      const rightHandX = shoulderX + pose.rightArm.handX * scale;
      const rightHandY = shoulderY + pose.rightArm.handY * scale;
      c.beginPath();
      c.moveTo(shoulderX, shoulderY);
      c.lineTo(rightElbowX, rightElbowY);
      c.lineTo(rightHandX, rightHandY);
      c.stroke();

      // Joint highlights (glowing neon nodes) for motion capture tech vibe!
      const joints = [
        { x: bx, y: by }, // Pelvis
        { x: shoulderX, y: shoulderY },
        { x: leftKneeX, y: leftKneeY },
        { x: rightKneeX, y: rightKneeY },
        { x: leftFootX, y: leftFootY },
        { x: rightFootX, y: rightFootY },
        { x: leftElbowX, y: leftElbowY },
        { x: rightElbowX, y: rightElbowY },
        { x: leftHandX, y: leftHandY },
        { x: rightHandX, y: rightHandY }
      ];
      
      c.fillStyle = isDark ? 'var(--bg-card)' : '#1D4ED8';
      joints.forEach(j => {
        c.beginPath();
        c.arc(j.x, j.y, 2 * scale, 0, Math.PI * 2);
        c.fill();
      });

      // If Cricket Batsman: draw detailed premium wooden gradient bat
      if (isBatsman) {
        c.save();
        c.strokeStyle = '#dfc28d'; // light willow wood outline
        c.lineWidth = 4 * scale;
        const batEndX = rightHandX + (rightHandX - rightElbowX) * 1.6;
        const batEndY = rightHandY + (rightHandY - rightElbowY) * 1.6;
        
        c.beginPath();
        c.moveTo(rightHandX, rightHandY);
        c.lineTo(batEndX, batEndY);
        c.stroke();
        
        // Purple handle grip
        c.strokeStyle = '#c084fc';
        c.lineWidth = 3.5 * scale;
        c.beginPath();
        c.moveTo(rightHandX, rightHandY);
        c.lineTo(rightHandX + (batEndX - rightHandX) * 0.3, rightHandY + (batEndY - rightHandY) * 0.3);
        c.stroke();
        c.restore();
      }

      // If Tennis Racket: draw glowing oval frame and handle
      if (isRacketPlayer) {
        c.save();
        c.strokeStyle = '#ccff00'; // Neon yellow racket
        c.lineWidth = 2 * scale;
        
        const handX = rightHandX;
        const handY = rightHandY;
        const racketEndX = handX + (rightHandX - rightElbowX) * 1.4;
        const racketEndY = handY + (rightHandY - rightElbowY) * 1.4;
        
        // Racket shaft/handle
        c.beginPath();
        c.moveTo(handX, handY);
        c.lineTo(racketEndX, racketEndY);
        c.stroke();

        // Racket face oval
        c.translate(racketEndX, racketEndY);
        c.rotate(Math.atan2(racketEndY - handY, racketEndX - handX));
        c.beginPath();
        c.ellipse(10 * scale, 0, 10 * scale, 7 * scale, 0, 0, Math.PI * 2);
        c.stroke();
        
        // Net string details
        c.strokeStyle = 'rgba(255,255,255,0.4)';
        c.lineWidth = 0.8 * scale;
        c.beginPath();
        c.moveTo(5 * scale, -5 * scale); c.lineTo(15 * scale, 5 * scale);
        c.moveTo(5 * scale, 5 * scale); c.lineTo(15 * scale, -5 * scale);
        c.stroke();
        c.restore();
      }

      c.restore();
    };

    // Realistic scaling dynamic 3D drop shadow helper
    const drawShadow = (c: CanvasRenderingContext2D, ball: Ball) => {
      c.save();
      const shadowFactor = 1 / (1 + ball.z * 0.022);
      const radiusX = ball.radius * (1 + ball.z * 0.012) * shadowFactor;
      const radiusY = radiusX * 0.45; // Perspective flattening
      
      const grad = c.createRadialGradient(
        ball.x, ball.y + 14, 0,
        ball.x, ball.y + 14, radiusX
      );
      grad.addColorStop(0, `rgba(0, 0, 0, ${0.48 * shadowFactor})`);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      
      c.fillStyle = grad;
      c.beginPath();
      c.ellipse(ball.x, ball.y + 14, radiusX, radiusY, 0, 0, Math.PI * 2);
      c.fill();
      c.restore();
    };

    // Draw sports ball textures & seams under rotation
    const drawBallTexture = (c: CanvasRenderingContext2D, ball: Ball) => {
      c.save();
      c.translate(ball.x, ball.y - ball.z);
      
      // Calculate rotation angle based on horizontal displacement speed
      ball.angle += ball.spin;
      c.rotate(ball.angle);

      const size = ball.radius * (1 + ball.z * 0.0035);

      if (ball.type === 'cricket') {
        // Glowing red cricket ball
        c.shadowColor = '#f87171';
        c.shadowBlur = 8;
        c.fillStyle = 'var(--color-danger)';
        c.beginPath();
        c.arc(0, 0, size, 0, Math.PI * 2);
        c.fill();

        // 3D White Stitched Seam
        c.strokeStyle = 'var(--bg-card)';
        c.lineWidth = 1.2;
        c.beginPath();
        c.arc(0, 0, size, -Math.PI / 6, Math.PI / 6);
        c.stroke();
        c.strokeStyle = 'rgba(255,255,255,0.4)';
        c.setLineDash([2, 2]);
        c.beginPath();
        c.arc(0, 0, size, Math.PI * 0.8, Math.PI * 1.2);
        c.stroke();
      } 
      else if (ball.type === 'football') {
        // Glowing soccer ball hexagonal panel texture
        c.shadowColor = 'var(--color-accent)';
        c.shadowBlur = 10;
        c.fillStyle = 'var(--bg-card)';
        c.beginPath();
        c.arc(0, 0, size, 0, Math.PI * 2);
        c.fill();

        // Pentagons
        c.fillStyle = '#111827';
        for (let i = 0; i < 5; i++) {
          const a = (i * Math.PI * 2) / 5;
          c.beginPath();
          c.arc(Math.cos(a) * (size * 0.55), Math.sin(a) * (size * 0.55), size * 0.22, 0, Math.PI * 2);
          c.fill();
        }
        // Center pentagon
        c.beginPath();
        c.arc(0, 0, size * 0.25, 0, Math.PI * 2);
        c.fill();

        // Outer outline ring for perspective definition
        c.strokeStyle = '#1f2937';
        c.lineWidth = 1;
        c.beginPath();
        c.arc(0, 0, size, 0, Math.PI * 2);
        c.stroke();
      } 
      else if (ball.type === 'tennis') {
        // Neon yellow tennis ball
        c.shadowColor = '#ccff00';
        c.shadowBlur = 10;
        c.fillStyle = '#c2f970';
        c.beginPath();
        c.arc(0, 0, size, 0, Math.PI * 2);
        c.fill();

        // Curved felt seam line
        c.strokeStyle = 'var(--bg-card)';
        c.lineWidth = 1.5;
        c.beginPath();
        c.arc(-size * 0.2, 0, size * 0.85, Math.PI * 0.65, Math.PI * 1.35);
        c.stroke();
        c.beginPath();
        c.arc(size * 0.2, 0, size * 0.85, -Math.PI * 0.35, Math.PI * 0.35);
        c.stroke();
      }

      c.restore();
    };

    // ────────────────────────────────────────────────────────────────
    // CORE LOOP & PHYSICS ENGINE
    // ────────────────────────────────────────────────────────────────
    const tick = () => {
      clock++;

      // Physical Screen Shake updates
      if (shakeIntensity > 0.1) {
        screenShakeX = (Math.random() - 0.5) * shakeIntensity;
        screenShakeY = (Math.random() - 0.5) * shakeIntensity;
        shakeIntensity *= 0.86; // Dampen shake
      } else {
        screenShakeX = 0;
        screenShakeY = 0;
        shakeIntensity = 0;
      }

      ctx.save();
      // Apply screen shake
      ctx.translate(screenShakeX, screenShakeY);

      // 1. DRAW SPORT GRASS FIELD TURF
      const isDark = themeRef.current === 'dark';
      if (isDark) {
        const grad = ctx.createRadialGradient(
          canvas.width / 2,
          canvas.height / 2,
          20,
          canvas.width / 2,
          canvas.height / 2,
          canvas.width * 0.85
        );
        grad.addColorStop(0, TURF_GRADIENT_START);
        grad.addColorStop(1, TURF_GRADIENT_END);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }

      // Draw Volumetric Sweeping Lights from top left and top right corners
      const drawVolumetricLights = () => {
        const timeFactor = clock * 0.003;
        
        // Left floodlight beam
        const angleLeft = Math.PI / 4.2 + Math.sin(timeFactor) * 0.08;
        const leftGrad = ctx.createRadialGradient(0, 0, 5, 0, 0, canvas.height * 1.5);
        if (isDark) {
          leftGrad.addColorStop(0, 'rgba(59, 130, 246, 0.35)');
          leftGrad.addColorStop(0.3, 'rgba(59, 130, 246, 0.08)');
        } else {
          leftGrad.addColorStop(0, 'rgba(34, 197, 94, 0.08)');
          leftGrad.addColorStop(0.3, 'rgba(34, 197, 94, 0.02)');
        }
        leftGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, canvas.height * 1.5, angleLeft - 0.16, angleLeft + 0.16);
        ctx.closePath();
        ctx.fillStyle = leftGrad;
        ctx.fill();
        ctx.restore();

        // Right floodlight beam
        const angleRight = Math.PI * 0.76 + Math.cos(timeFactor) * 0.08;
        const rightGrad = ctx.createRadialGradient(canvas.width, 0, 5, canvas.width, 0, canvas.height * 1.5);
        if (isDark) {
          rightGrad.addColorStop(0, 'rgba(168, 85, 247, 0.35)');
          rightGrad.addColorStop(0.3, 'rgba(168, 85, 247, 0.08)');
        } else {
          rightGrad.addColorStop(0, 'rgba(37, 99, 235, 0.06)');
          rightGrad.addColorStop(0.3, 'rgba(37, 99, 235, 0.015)');
        }
        rightGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(canvas.width, 0);
        ctx.arc(canvas.width, 0, canvas.height * 1.5, angleRight - 0.16, angleRight + 0.16);
        ctx.closePath();
        ctx.fillStyle = rightGrad;
        ctx.fill();
        ctx.restore();
      };
      
      drawVolumetricLights();

      // Subtle Turf Field Markings (Pristine sports aesthetics)
      ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.035)' : 'rgba(15, 23, 42, 0.03)';
      ctx.lineWidth = 2;

      // Symmetrical outfield boundary line
      ctx.beginPath();
      ctx.arc(canvas.width / 2, canvas.height / 2, Math.min(canvas.width, canvas.height) * 0.44, 0, Math.PI * 2);
      ctx.stroke();

      // Center lane circle
      ctx.beginPath();
      ctx.arc(canvas.width / 2, canvas.height / 2, 70, 0, Math.PI * 2);
      ctx.stroke();

      // Symmetrical central pitch outlines (Cricket boundary)
      const wicket = getWicketPos();
      ctx.fillStyle = isDark ? 'rgba(255, 255, 255, 0.01)' : 'rgba(15, 23, 42, 0.005)';
      ctx.fillRect(canvas.width * 0.15, wicket.y - 12, canvas.width * 0.6, 24);
      ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.035)' : 'rgba(15, 23, 42, 0.03)';
      ctx.strokeRect(canvas.width * 0.15, wicket.y - 12, canvas.width * 0.6, 24);

      // Soccer Goal Posts front outline
      const goal = getGoalPos();
      ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.18)' : 'rgba(15, 23, 42, 0.08)';
      ctx.lineWidth = 3.5;
      ctx.strokeRect(goal.x, goal.y, goal.w, goal.h);

      // ────────────────────────────────────────────────────────────────
      // UPDATE & DRAW PARTICLES
      // ────────────────────────────────────────────────────────────────
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.09; // particle gravity
        p.alpha -= p.decay;

        if (p.alpha <= 0) {
          particles.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        
        if (p.isGrass) {
          // Volumetric spinning grass blade clippings
          p.rotation! += p.rotSpeed!;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation!);
          ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        } else {
          // Standard impact glowing sparks
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // ────────────────────────────────────────────────────────────────
      // UPDATE & DRAW SHOCKWAVES
      // ────────────────────────────────────────────────────────────────
      for (let i = shockwaves.length - 1; i >= 0; i--) {
        const sw = shockwaves[i];
        sw.radius += (sw.maxRadius - sw.radius) * 0.12;
        sw.alpha -= 0.035;

        if (sw.alpha <= 0) {
          shockwaves.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = sw.alpha;
        ctx.strokeStyle = sw.color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // ────────────────────────────────────────────────────────────────
      // SOCCER PHYSICAL NET UPDATE & RENDER
      // ────────────────────────────────────────────────────────────────
      updateSoccerNet();
      drawSoccerNet(ctx);

      // ────────────────────────────────────────────────────────────────
      // GAMEPLAY SEQUENCE 1: CRICKET SIMULATION (BOWLING & SHATTERING)
      // ────────────────────────────────────────────────────────────────
      cricketTimer++;
      const bowlerX = canvas.width * 0.58;
      const batsmanX = canvas.width * 0.82;

      if (cricketPlayState === 'idle') {
        if (cricketTimer > 120) {
          cricketPlayState = 'bowling';
          cricketBall.x = bowlerX + 20;
          cricketBall.y = wicket.y - 20;
          cricketBall.z = 25;
          cricketBall.vx = 4.8 + (canvas.width * 0.001); // Fluid horizontal speed
          cricketBall.vy = 0.05;
          cricketBall.vz = -0.5; // Virtual bowling drop
          cricketBall.active = true;
          cricketBall.trail = [];
          cricketBall.spin = 0.12;

          // Reset wickets
          stumps.forEach(s => (s.targetTilt = 0));
          bails.forEach(b => (b.active = false));
        }
      }

      // Bowler dynamic posture
      const isBowlingPhase = cricketPlayState === 'bowling' && cricketBall.x < bowlerX + 120;
      const bowlerPose = {
        torsoTilt: isBowlingPhase ? 0.3 : 0.05,
        headOffset: { x: isBowlingPhase ? 4 : 1, y: 0 },
        leftLeg: {
          kneeX: isBowlingPhase ? -8 : -5,
          kneeY: 14,
          footX: isBowlingPhase ? -15 : -6,
          footY: 28,
        },
        rightLeg: {
          kneeX: isBowlingPhase ? 6 : 5,
          kneeY: 15,
          footX: isBowlingPhase ? -2 : 4,
          footY: 28,
        },
        leftArm: {
          elbowX: isBowlingPhase ? 12 : -10,
          elbowY: -10,
          handX: isBowlingPhase ? 16 : -14,
          handY: -20,
        },
        rightArm: {
          elbowX: isBowlingPhase ? 6 : 8,
          elbowY: -16,
          handX: isBowlingPhase ? -14 : 16,
          handY: isBowlingPhase ? -25 : -8,
        },
      };
      drawSportsman(ctx, bowlerX, wicket.y + 10, 0.9, bowlerPose, 'rgba(56, 189, 248, 0.88)');

      // Batsman swing rotation
      const timeToStumps = (wicket.x - cricketBall.x) / cricketBall.vx;
      const isSwingFrame = cricketPlayState === 'bowling' && timeToStumps < 15;
      const batAngle = isSwingFrame ? -0.85 : 0.55;

      const batsmanPose = {
        torsoTilt: -0.15,
        headOffset: { x: -2, y: 0 },
        leftLeg: { kneeX: -6, kneeY: 15, footX: -12, footY: 28 },
        rightLeg: { kneeX: 6, kneeY: 15, footX: 10, footY: 28 },
        leftArm: {
          elbowX: Math.cos(batAngle) * 14,
          elbowY: Math.sin(batAngle) * 14,
          handX: Math.cos(batAngle) * 20,
          handY: Math.sin(batAngle) * 20,
        },
        rightArm: {
          elbowX: Math.cos(batAngle + 0.2) * 14,
          elbowY: Math.sin(batAngle + 0.2) * 14,
          handX: Math.cos(batAngle + 0.2) * 22,
          handY: Math.sin(batAngle + 0.2) * 22,
        },
      };
      drawSportsman(ctx, batsmanX, wicket.y + 10, 0.9, batsmanPose, 'rgba(255, 255, 255, 0.88)', true);

      // Update Cricket Ball physics
      if (cricketBall.active) {
        cricketBall.vz -= GRAVITY;
        cricketBall.z += cricketBall.vz;
        cricketBall.x += cricketBall.vx;
        cricketBall.y += cricketBall.vy;

        // Bouncing on the turf pitch
        if (cricketBall.z <= 0) {
          cricketBall.z = 0;
          cricketBall.vz = -cricketBall.vz * 0.72; // Elastic cricket bounce
          spawnParticles(cricketBall.x, cricketBall.y + 15, 'var(--color-accent)', 6, 0.6); // grass clippings + dust
          triggerScreenShake(2);
          cricketPlayState = 'bounced';
        }

        // Shadow projection
        drawShadow(ctx, cricketBall);

        // Trail accumulator
        cricketBall.trail.push({ x: cricketBall.x, y: cricketBall.y, z: cricketBall.z });
        if (cricketBall.trail.length > 8) cricketBall.trail.shift();

        // Draw trail lines
        ctx.beginPath();
        cricketBall.trail.forEach((t, index) => {
          const sizeAlpha = index / cricketBall.trail.length;
          ctx.strokeStyle = `rgba(248, 113, 113, ${sizeAlpha * 0.28})`;
          ctx.lineWidth = cricketBall.radius * sizeAlpha * 1.5;
          if (index === 0) ctx.moveTo(t.x, t.y - t.z);
          else ctx.lineTo(t.x, t.y - t.z);
        });
        ctx.stroke();

        // Check Stump collision
        if (Math.abs(cricketBall.x - wicket.x) < 14 && cricketBall.z < 35 && cricketPlayState !== 'struck') {
          // 50% hit stumps, 50% hit batsman shot!
          if (Math.random() > 0.45) {
            cricketPlayState = 'bowled';
            cricketBall.vx *= -0.3; // Ball deflects
            cricketBall.vy += 1;
            cricketBall.vz = 2;
            cricketBall.spin = 0.25;

            // Trigger stumps backward shattering tilt
            stumps.forEach((s, idx) => {
              s.targetTilt = 0.45 + Math.random() * 0.4;
            });

            // Trigger bails flying high into the air with spinning gravity physics!
            bails.forEach((b) => {
              b.vx = (Math.random() - 0.5) * 3 + 1.5; // Fly to the right
              b.vy = -5 - Math.random() * 4;           // Fly upwards
              b.angle = Math.random() * Math.PI;
              b.spin = 0.15 + Math.random() * 0.2;
              b.active = true;
            });

            // Spark impact & Expanding Shockwave
            spawnParticles(wicket.x, wicket.y - 20, 'var(--warning, #F59E0B)', 20, 1.8);
            shockwaves.push({
              x: wicket.x,
              y: wicket.y - 20,
              radius: 5,
              maxRadius: 50,
              alpha: 0.9,
              color: 'rgba(245, 158, 11, 0.45)',
            });
            triggerScreenShake(8); // screen shake
          } else {
            // Batsman hits it!
            cricketPlayState = 'struck';
            cricketBall.vx = -cricketBall.vx * 1.6; // High speed strike
            cricketBall.vy = -3 - Math.random() * 3;
            cricketBall.vz = 8 + Math.random() * 6; // Skyrocket fly!
            cricketBall.spin = 0.35;
            
            spawnParticles(cricketBall.x, cricketBall.y - cricketBall.z, '#a855f7', 22, 2.2);
            shockwaves.push({
              x: cricketBall.x,
              y: cricketBall.y - cricketBall.z,
              radius: 5,
              maxRadius: 65,
              alpha: 0.9,
              color: 'rgba(168, 85, 247, 0.55)',
            });
            triggerScreenShake(12); // heavy screen shake on home run!
          }
        }

        // Drop boundaries
        if (cricketBall.x > canvas.width + 100 || cricketBall.x < -100) {
          cricketBall.active = false;
          cricketPlayState = 'resetting';
          cricketTimer = 0;
        }

        // Draw the textured & spinning Cricket Ball
        drawBallTexture(ctx, cricketBall);
      }

      if (cricketPlayState === 'resetting') {
        if (cricketTimer > 50) {
          cricketPlayState = 'idle';
          cricketTimer = 0;
        }
      }

      // Draw Stumps with backward dynamic tilts
      stumps.forEach((s) => {
        s.tilt += (s.targetTilt - s.tilt) * 0.1; // Smooth rotational dampening

        ctx.save();
        ctx.translate(s.baseX, s.baseY);
        ctx.rotate(s.tilt);
        ctx.strokeStyle = '#f97316'; // Neon orange stumps
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -42);
        ctx.stroke();
        ctx.restore();
      });

      // Update and Draw flying Cricket Bails
      bails.forEach((b) => {
        if (b.active) {
          b.vy += GRAVITY;
          b.x += b.vx;
          b.y += b.vy;
          b.angle += b.spin;

          // Bounce bails on grass turf
          if (b.y >= wicket.y) {
            b.y = wicket.y;
            b.vy = -b.vy * 0.4;
            b.vx *= 0.8;
            b.spin *= 0.6;
          }

          ctx.save();
          ctx.translate(b.x, b.y);
          ctx.rotate(b.angle);
          ctx.strokeStyle = '#f97316';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(-10, 0);
          ctx.lineTo(10, 0);
          ctx.stroke();
          ctx.restore();
        } else {
          // Bails rest stationary on top of stumps before shatter
          ctx.strokeStyle = '#f97316';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(wicket.x - 14, wicket.y - 44);
          ctx.lineTo(wicket.x + 14, wicket.y - 44);
          ctx.stroke();
        }
      });

      // ────────────────────────────────────────────────────────────────
      // GAMEPLAY SEQUENCE 2: SOCCER PENALTY SIMULATION (DIVING SAVES)
      // ────────────────────────────────────────────────────────────────
      soccerTimer++;
      const kickerX = canvas.width * 0.68;
      const soccerGoal = getGoalPos();

      if (soccerPlayState === 'idle') {
        if (soccerTimer > 100) {
          soccerPlayState = 'running';
          soccerBall.x = kickerX - 10;
          soccerBall.y = soccerGoal.y + soccerGoal.h / 2;
          soccerBall.z = 0;
          soccerBall.vx = 0;
          soccerBall.vy = 0;
          soccerBall.vz = 0;
          soccerBall.active = true;
          soccerBall.trail = [];
          soccerBall.spin = 0;
          goalieDiving = false;
        }
      }

      // Kicker dynamic run-up posture
      const isKickerRun = soccerPlayState === 'running';
      const kickerPose = {
        torsoTilt: isKickerRun ? -0.22 : 0.05,
        headOffset: { x: isKickerRun ? -4 : 1, y: 0 },
        leftLeg: { kneeX: -6, kneeY: 15, footX: isKickerRun ? -14 : -6, footY: 28 },
        rightLeg: { kneeX: 6, kneeY: 15, footX: isKickerRun ? 4 : 6, footY: 28 },
        leftArm: { elbowX: -8, elbowY: -8, handX: -14, handY: -12 },
        rightArm: { elbowX: 8, elbowY: -8, handX: 14, handY: -10 },
      };
      drawSportsman(ctx, kickerX, soccerGoal.y + soccerGoal.h / 2 + 10, 0.9, kickerPose, 'rgba(168, 85, 247, 0.88)');

      if (soccerPlayState === 'running') {
        // Kick action trigger
        soccerPlayState = 'kicked';
        soccerBall.vx = -6.2 - (canvas.width * 0.001); // Fly to the left
        soccerBall.vy = (Math.random() - 0.5) * 3;
        soccerBall.vz = 2.8 + Math.random() * 3.5; // Arc trajectory
        soccerBall.spin = 0.18;
        goalieDiving = true;
        goalieDiveFrame = 0;
        goalieTargetX = soccerGoal.x + 10;
        goalieTargetY = soccerGoal.y + 15 + Math.random() * (soccerGoal.h - 30);
        triggerScreenShake(3);
      }

      // Update and Draw Diving Goalkeeper
      if (goalieDiving) {
        goalieDiveFrame++;
        goalieX += (goalieTargetX - goalieX) * 0.12;
        goalieY += (goalieTargetY - goalieY) * 0.12;
      } else {
        // Guard baseline
        goalieX += (soccerGoal.x + 35 - goalieX) * 0.05;
        goalieY += (soccerGoal.y + soccerGoal.h / 2 - goalieY) * 0.05;
      }

      const goaliePose = {
        torsoTilt: goalieDiving ? -0.6 : 0.05,
        headOffset: { x: goalieDiving ? -5 : 0, y: 0 },
        leftLeg: { kneeX: goalieDiving ? -16 : -5, kneeY: 8, footX: goalieDiving ? -26 : -6, footY: 28 },
        rightLeg: { kneeX: goalieDiving ? -10 : 5, kneeY: 10, footX: goalieDiving ? -18 : 6, footY: 28 },
        leftArm: { elbowX: goalieDiving ? -14 : -10, elbowY: goalieDiving ? -10 : -8, handX: goalieDiving ? -26 : -14, handY: goalieDiving ? -14 : -12 },
        rightArm: { elbowX: goalieDiving ? -14 : 10, elbowY: goalieDiving ? -6 : -8, handX: goalieDiving ? -26 : 14, handY: goalieDiving ? -10 : -10 },
      };
      drawSportsman(ctx, goalieX, goalieY + 8, 0.9, goaliePose, 'rgba(56, 189, 248, 0.88)');

      // Update Soccer Ball physics
      if (soccerBall.active) {
        soccerBall.vz -= GRAVITY;
        soccerBall.z += soccerBall.vz;
        soccerBall.x += soccerBall.vx;
        soccerBall.y += soccerBall.vy;

        if (soccerBall.z <= 0) {
          soccerBall.z = 0;
          soccerBall.vz = -soccerBall.vz * 0.58; // football turf bounce
          spawnParticles(soccerBall.x, soccerBall.y + 15, 'var(--color-accent)', 4, 0.4);
          triggerScreenShake(1.5);
        }

        // Shadow projection
        drawShadow(ctx, soccerBall);

        // Trail accumulation
        soccerBall.trail.push({ x: soccerBall.x, y: soccerBall.y, z: soccerBall.z });
        if (soccerBall.trail.length > 8) soccerBall.trail.shift();

        // Draw trail
        ctx.beginPath();
        soccerBall.trail.forEach((t, idx) => {
          const a = idx / soccerBall.trail.length;
          ctx.strokeStyle = `rgba(34, 197, 94, ${a * 0.25})`; // green trail
          ctx.lineWidth = soccerBall.radius * a * 1.5;
          if (idx === 0) ctx.moveTo(t.x, t.y - t.z);
          else ctx.lineTo(t.x, t.y - t.z);
        });
        ctx.stroke();

        // Goalkeeper intercept save boundary
        const dx = soccerBall.x - goalieX;
        const dy = (soccerBall.y - soccerBall.z) - goalieY;
        const saveDist = Math.sqrt(dx * dx + dy * dy);

        if (saveDist < 28 && soccerPlayState === 'kicked') {
          // Deflected Save outcome!
          soccerPlayState = 'saved';
          soccerBall.vx = -soccerBall.vx * 0.48; // Bounce back
          soccerBall.vy = (Math.random() - 0.5) * 4;
          soccerBall.vz = 2.5;
          soccerBall.spin = 0.22;
          
          spawnParticles(soccerBall.x, soccerBall.y - soccerBall.z, '#38bdf8', 16, 1.4);
          shockwaves.push({
            x: soccerBall.x,
            y: soccerBall.y - soccerBall.z,
            radius: 5,
            maxRadius: 45,
            alpha: 0.85,
            color: 'rgba(56, 189, 248, 0.5)',
          });
          triggerScreenShake(6);
        }

        // Hit Net Goal outcome
        if (soccerBall.x < soccerGoal.x && soccerPlayState === 'kicked') {
          soccerPlayState = 'goal';
          soccerBall.vx = 0;
          soccerBall.vy = 0;
          soccerBall.active = false;
          
          spawnParticles(soccerGoal.x, soccerBall.y, 'var(--color-accent)', 24, 2);
          shockwaves.push({
            x: soccerGoal.x - 10,
            y: soccerBall.y,
            radius: 5,
            maxRadius: 60,
            alpha: 0.9,
            color: 'rgba(34, 197, 94, 0.65)',
          });
          triggerScreenShake(10); // Heavy shaking on goal hit!
          soccerTimer = 0;
        }

        // Out of bounds reset
        if (soccerBall.x > canvas.width + 100 || soccerBall.x < -100) {
          soccerBall.active = false;
          soccerPlayState = 'resetting';
          soccerTimer = 0;
        }

        // Draw Textured & spinning Soccer Ball
        if (soccerBall.active) {
          drawBallTexture(ctx, soccerBall);
        }
      }

      if (soccerPlayState === 'goal' || soccerPlayState === 'saved') {
        if (soccerTimer > 60) {
          soccerPlayState = 'resetting';
          soccerTimer = 0;
        }
      }

      if (soccerPlayState === 'resetting') {
        if (soccerTimer > 40) {
          soccerPlayState = 'idle';
          soccerTimer = 0;
        }
      }

      // ────────────────────────────────────────────────────────────────
      // GAMEPLAY SEQUENCE 3: TENNIS ACTIVE COURT RALLY
      // ────────────────────────────────────────────────────────────────
      tennisTimer++;
      const leftPlayerX = canvas.width * 0.52;
      const rightPlayerX = canvas.width * 0.86;
      const tennisBaselineY = canvas.height * 0.22;

      // Symmetrical Tennis Net Line
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(canvas.width * 0.48, tennisBaselineY + 20);
      ctx.lineTo(canvas.width * 0.9, tennisBaselineY + 20);
      ctx.stroke();

      // Tennis players running back & forth
      const leftPlayerOffset = Math.sin(tennisTimer * 0.04) * 35;
      const rightPlayerOffset = Math.cos(tennisTimer * 0.04) * 35;

      const tennisLeftPose = {
        torsoTilt: 0.12,
        headOffset: { x: 2, y: 0 },
        leftLeg: { kneeX: -5, kneeY: 14, footX: -10, footY: 26 },
        rightLeg: { kneeX: 5, kneeY: 14, footX: 10, footY: 26 },
        leftArm: { elbowX: -8, elbowY: -8, handX: -14, handY: -10 },
        rightArm: { elbowX: 8, elbowY: -10, handX: 18, handY: -6 }, // racket arm
      };
      drawSportsman(ctx, leftPlayerX + leftPlayerOffset, tennisBaselineY, 0.8, tennisLeftPose, 'rgba(234, 179, 8, 0.88)', false, true);

      const tennisRightPose = {
        torsoTilt: -0.12,
        headOffset: { x: -2, y: 0 },
        leftLeg: { kneeX: -6, kneeY: 14, footX: -12, footY: 26 },
        rightLeg: { kneeX: 6, kneeY: 14, footX: 12, footY: 26 },
        leftArm: { elbowX: -8, elbowY: -10, handX: -18, handY: -6 },
        rightArm: { elbowX: 8, elbowY: -8, handX: 14, handY: -10 },
      };
      drawSportsman(ctx, rightPlayerX + rightPlayerOffset, tennisBaselineY, 0.8, tennisRightPose, 'rgba(234, 179, 8, 0.88)', false, false);

      // Update Tennis Ball rally path
      if (tennisBall.active) {
        tennisBall.vz -= GRAVITY * 0.6; // Slightly lighter bounce gravity
        tennisBall.z += tennisBall.vz;
        tennisBall.x += tennisBall.vx;
        tennisBall.y += tennisBall.vy;

        if (tennisBall.z <= 0) {
          tennisBall.z = 0;
          tennisBall.vz = -tennisBall.vz * 0.82; // High bounce tennis ball
          spawnParticles(tennisBall.x, tennisBall.y, '#eab308', 5, 0.55);
          triggerScreenShake(2);
        }

        // Shadow projection
        drawShadow(ctx, tennisBall);

        // Return strike left
        if (tennisBall.x < leftPlayerX + leftPlayerOffset + 14 && tennisRallySide === 'left') {
          tennisRallySide = 'right';
          tennisBall.vx = 4.2 + (canvas.width * 0.0005);
          tennisBall.vy = (Math.random() - 0.5) * 1.5;
          tennisBall.vz = 3.5 + Math.random() * 2.5;
          tennisBall.spin = 0.14;
          
          spawnParticles(tennisBall.x, tennisBall.y - tennisBall.z, '#eab308', 12, 1.1);
          shockwaves.push({
            x: tennisBall.x,
            y: tennisBall.y - tennisBall.z,
            radius: 5,
            maxRadius: 35,
            alpha: 0.8,
            color: 'rgba(234, 179, 8, 0.45)',
          });
          triggerScreenShake(4);
        }

        // Return strike right
        if (tennisBall.x > rightPlayerX + rightPlayerOffset - 14 && tennisRallySide === 'right') {
          tennisRallySide = 'left';
          tennisBall.vx = -4.2 - (canvas.width * 0.0005);
          tennisBall.vy = (Math.random() - 0.5) * 1.5;
          tennisBall.vz = 3.5 + Math.random() * 2.5;
          tennisBall.spin = -0.14;
          
          spawnParticles(tennisBall.x, tennisBall.y - tennisBall.z, '#eab308', 12, 1.1);
          shockwaves.push({
            x: tennisBall.x,
            y: tennisBall.y - tennisBall.z,
            radius: 5,
            maxRadius: 35,
            alpha: 0.8,
            color: 'rgba(234, 179, 8, 0.45)',
          });
          triggerScreenShake(4);
        }

        // Render Textured & spinning Tennis Ball
        drawBallTexture(ctx, tennisBall);
      }

      // ────────────────────────────────────────────────────────────────
      // 4. MOUSE CURSOR MAGNETIC ENERGY FIELD
      // ────────────────────────────────────────────────────────────────
      if (mouseRef.current.active) {
        ctx.save();
        ctx.strokeStyle = 'rgba(168, 85, 247, 0.16)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(mouseRef.current.x, mouseRef.current.y, 80, 0, Math.PI * 2);
        ctx.stroke();

        // Glowing interactive micro-particles floating near mouse
        if (Math.random() > 0.58) {
          particles.push({
            x: mouseRef.current.x + (Math.random() - 0.5) * 45,
            y: mouseRef.current.y + (Math.random() - 0.5) * 45,
            vx: (Math.random() - 0.5) * 0.8,
            vy: (Math.random() - 0.5) * 0.8,
            size: 1 + Math.random() * 2.5,
            color: '#a855f7',
            alpha: 0.7,
            decay: 0.018,
          });
        }
        ctx.restore();
      }

      ctx.restore(); // Restore from screenshake translate

      animationFrameId = requestAnimationFrame(tick);
    };

    tick();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', resizeCanvas);
      canvas.removeEventListener('mousemove', handleMouseMove);
      canvas.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'auto',
        zIndex: 3,
        opacity: 0.95,
      }}
    />
  );
}
