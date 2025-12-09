
import React, { useEffect, useRef } from 'react';
import { ScheduledNote } from '../types';

interface AudioVisualizerProps {
  stream?: MediaStream | null;
  analyserNode?: AnalyserNode | null;
  isRecording: boolean;
  schedule?: ScheduledNote[];
  className?: string; // Allow custom class overrides
}

// --- Types for Optimization ---
interface CrowdAgent {
  x: number;
  y: number;
  scale: number;
  seed: number;
  // Pre-calculated Static Props
  gender: 'male' | 'female';
  ageGroup: 'child' | 'adult' | 'elder';
  skinColor: string;
  hairColor: string;
  hairStyle: 'normal' | 'long' | 'afro' | 'mohawk' | 'spikes' | 'balding'; // Added specific styles
  clothesColor: string;
  clothingStyle: 'formal' | 'casual' | 'sporty' | 'punk'; 
  clothingPattern: 'none' | 'stripes' | 'logo' | 'v-neck'; 
  // Feature Variations
  eyeType: 'normal' | 'wide' | 'small';
  browType: 'neutral' | 'focused' | 'anxious' | 'rounded'; 
  mouthVar: number; // 0.8 to 1.2 width multiplier
  hasGlasses: boolean;
  hasBeard: boolean;
  glassColor: string;
  
  // Accessories
  hatType: 'none' | 'cap' | 'beanie';
  accessory: 'none' | 'headphones' | 'scarf' | 'chain' | 'choker';

  // Seat Props
  seatColor: string;
  seatDarkColor: string;
  // Dynamic behavior props
  isEmptySeat: boolean;
  
  // Animation State
  nextActionTime: number;
  actionType: 'none' | 'bob' | 'clap'; 
  actionProgress: number;
  
  // New Emotional States
  emotion: 'neutral' | 'happy' | 'awed';
  emotionEndTime: number;
  lastNoteEmitTime: number;

  // Diversity
  holdingItem: 'none' | 'glowstick';
  glowStickColor: string;
  glowStickOffset: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

interface FloatingNote {
    x: number;
    y: number;
    vy: number;
    swayPhase: number;
    life: number;
    symbol: string;
    color: string;
    scale: number;
}

const AudioVisualizer: React.FC<AudioVisualizerProps> = ({ stream, analyserNode, isRecording, schedule = [], className }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>();
  const internalAnalyserRef = useRef<AnalyserNode | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  
  // Data Caches
  const agentsRef = useRef<CrowdAgent[]>([]);
  const lastDimensionsRef = useRef({ w: 0, h: 0 });
  const pitchHistoryRef = useRef<{time: number, semitone: number}[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const musicNotesRef = useRef<FloatingNote[]>([]);
  
  // Animation State
  const cameraYRef = useRef<number>(0);
  const smoothedSemitoneRef = useRef<number>(-999);
  const lastCameraTargetRef = useRef<number>(0);

  // --- Configuration ---
  const PIXELS_PER_SEMITONE = 24; 
  const PIXELS_PER_SECOND = 140; 
  
  const BG_TOP = '#2e1065'; 
  const BG_BOTTOM = '#4c1d95'; 
  
  const STAFF_LINE_COLOR = 'rgba(255, 255, 255, 0.15)';
  const C_LINE_COLOR = 'rgba(255, 255, 255, 0.4)';
  
  const GUIDE_BAR_COLOR = 'rgba(139, 92, 246, 0.6)'; 
  const GUIDE_BAR_ACTIVE_COLOR = '#c084fc'; 
  const GUIDE_BAR_HIT_COLOR = '#fbbf24'; 
  
  const PITCH_LINE_COLOR = '#f472b6'; 
  const CURSOR_COLOR = '#f472b6';
  const CURSOR_GLOW = '#be185d';

  // --- Helpers ---
  const C4_HZ = 261.63;
  
  const getSemitoneFromC4 = (frequency: number) => {
      // Tighter bounds to prevent noise glitches (Vertical line fix step 1)
      if (!Number.isFinite(frequency) || frequency < 60 || frequency > 2000) return -999;
      return 12 * Math.log2(frequency / C4_HZ);
  };

  const fastRandom = (seed: number) => {
    let t = seed += 0x6D2B79F5;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const adjustBrightness = (hex: string, factor: number): string => {
    if (!hex) return '#000000';
    let r = parseInt(hex.slice(1, 3), 16);
    let g = parseInt(hex.slice(3, 5), 16);
    let b = parseInt(hex.slice(5, 7), 16);
    r = Math.floor(r * factor);
    g = Math.floor(g * factor);
    b = Math.floor(b * factor);
    r = Math.min(255, Math.max(0, r));
    g = Math.min(255, Math.max(0, g));
    b = Math.min(255, Math.max(0, b));
    return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
  };

  const drawRect = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) => {
      ctx.fillStyle = color;
      ctx.fillRect(x | 0, y | 0, (w | 0) || 1, (h | 0) || 1);
  };

  const drawRoundedRect = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, radius: number, color: string) => {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, radius);
      ctx.fillStyle = color;
      ctx.fill();
  };

  // --- Generator ---
  const generateCrowd = (w: number, h: number): CrowdAgent[] => {
      const agents: CrowdAgent[] = [];
      const scale = 8; 
      const charWidth = 16 * scale; 
      const spacingX = charWidth * 1.1; 
      const spacingY = 16 * scale; 
      
      const rows = Math.ceil(h / spacingY) + 2;
      const cols = Math.ceil(w / spacingX) + 2;

      const PALETTE = {
        skin: ['#ffdbac', '#f1c27d', '#e0ac69', '#cf9e76', '#ad8058', '#8d5524'],
        hair: ['#090909', '#3f3f3f', '#5e3a18', '#b55239', '#e6cea0', '#fde047', '#fb7185', '#6b21a8'],
        punkHair: ['#f472b6', '#4ade80', '#22d3ee', '#fbbf24', '#f87171', '#e2e8f0'], // Neon/Bright
        clothes: ['#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', '#f97316', '#ffffff', '#1e293b'],
        punkClothes: ['#18181b', '#3f3f46', '#7f1d1d', '#312e81', '#111827'],
        seat: '#e11d48', 
        seatDark: '#9f1239',
      };
      
      const GLOWSTICKS = ['#ef4444', '#22c55e', '#3b82f6', '#eab308', '#d946ef', '#06b6d4'];

      for (let r = 0; r < rows; r++) {
          const y = (r * spacingY) - 60; 
          const xOffset = (r % 2 === 0) ? 0 : spacingX / 2;
          const depthFactor = r / rows; 
          const brightness = 0.8 + depthFactor * 0.2;

          for (let c = -1; c < cols; c++) {
              const x = (c * spacingX) + xOffset;
              const seed = (r * 7331) + (c * 563); 
              const rand = (offset: number) => fastRandom(seed + offset);
              
              const gender = rand(1) > 0.5 ? 'female' : 'male';
              const ageRoll = rand(2);
              let ageGroup: CrowdAgent['ageGroup'] = 'adult';
              if (ageRoll > 0.9) ageGroup = 'elder';
              else if (ageRoll < 0.1) ageGroup = 'child';

              const isEmptySeat = rand(99) <= 0.15; 
              const pick = (arr: string[], offset: number) => arr[Math.floor(rand(offset) * arr.length)];
              
              const holdingItem = rand(5) > 0.7 ? 'glowstick' : 'none';

              // Fashion Logic
              const styleRoll = rand(6);
              let clothingStyle: CrowdAgent['clothingStyle'] = 'casual';
              if (styleRoll > 0.8) clothingStyle = 'formal';
              else if (styleRoll > 0.65) clothingStyle = 'punk'; // Increased punk chance slightly
              else if (styleRoll > 0.45) clothingStyle = 'sporty';

              // Specific Punk Logic
              let hairC = pick(PALETTE.hair, 4);
              let clothesC = pick(PALETTE.clothes, 6);
              
              let hairStyle: CrowdAgent['hairStyle'] = 'normal';

              // HAIR GENERATION
              if (clothingStyle === 'punk') {
                  clothesC = pick(PALETTE.punkClothes, 5);
                  hairC = pick(PALETTE.punkHair, 2); // Bright colors
                  const hRoll = rand(10);
                  if (hRoll > 0.4) hairStyle = rand(11) > 0.5 ? 'mohawk' : 'spikes';
                  else hairStyle = 'normal'; // Some punks have normal hair
              } else {
                  // Normal folks logic
                  if (ageGroup === 'elder') {
                      hairC = '#d1d5db';
                      hairStyle = rand(7) > 0.5 ? 'balding' : 'normal';
                  } else {
                      const hRoll = rand(8);
                      if (hRoll > 0.85) hairStyle = 'afro'; // 15% chance of afro for non-punks
                      else if (gender === 'female') hairStyle = rand(9) > 0.5 ? 'long' : 'normal';
                      else hairStyle = 'normal';
                  }
              }

              let clothingPattern: CrowdAgent['clothingPattern'] = 'none';
              if (clothingStyle === 'casual' && rand(7) > 0.5) clothingPattern = rand(8) > 0.5 ? 'stripes' : 'logo';
              if (clothingStyle === 'formal') clothingPattern = 'v-neck';

              // HATS
              let hatType: CrowdAgent['hatType'] = 'none';
              if (hairStyle === 'normal' || hairStyle === 'long' || hairStyle === 'balding') {
                  if (rand(9) > 0.85) hatType = rand(10) > 0.5 ? 'cap' : 'beanie';
              }
              if (clothingStyle === 'formal' || clothingStyle === 'punk' || hairStyle === 'afro') hatType = 'none'; // Afros don't wear hats well here

              // ACCESSORIES
              let accessory: CrowdAgent['accessory'] = 'none';
              const accRoll = rand(11);
              if (clothingStyle === 'punk') {
                   if (accRoll > 0.3) accessory = rand(12) > 0.5 ? 'chain' : 'choker';
              } else {
                   if (accRoll > 0.85) accessory = 'headphones';
                   else if (accRoll > 0.75) accessory = 'scarf';
              }

              agents.push({
                  x,
                  y,
                  scale,
                  seed,
                  gender,
                  ageGroup,
                  skinColor: adjustBrightness(pick(PALETTE.skin, 3), brightness),
                  hairColor: adjustBrightness(hairC, brightness),
                  clothesColor: adjustBrightness(clothesC, brightness),
                  hairStyle,
                  clothingStyle,
                  clothingPattern,
                  // Feature Variations
                  eyeType: rand(3) < 0.6 ? 'normal' : (rand(3) < 0.8 ? 'wide' : 'small'),
                  browType: rand(4) < 0.4 ? 'neutral' : (rand(4) < 0.7 ? 'focused' : (rand(4) < 0.9 ? 'anxious' : 'rounded')),
                  mouthVar: 0.8 + rand(5) * 0.4,
                  hasGlasses: rand(8) > 0.8 && hatType !== 'cap' && hairStyle !== 'mohawk', 
                  hasBeard: gender === 'male' && rand(9) > 0.8 && ageGroup !== 'child',
                  glassColor: adjustBrightness('#333333', brightness),
                  hatType,
                  accessory,
                  seatColor: adjustBrightness(PALETTE.seat, brightness),
                  seatDarkColor: adjustBrightness(PALETTE.seatDark, brightness),
                  isEmptySeat,
                  // Animation Init
                  nextActionTime: Date.now()/1000 + rand(10) * 5, 
                  actionType: 'none',
                  actionProgress: 0,
                  emotion: 'happy', 
                  emotionEndTime: 0,
                  lastNoteEmitTime: 0,
                  // Diversity
                  holdingItem,
                  glowStickColor: pick(GLOWSTICKS, 8),
                  glowStickOffset: rand(20) * 10
              });
          }
      }
      return agents;
  };

  // --- Drawing Helpers ---
  const drawSeat = (ctx: CanvasRenderingContext2D, agent: CrowdAgent) => {
      const u = agent.scale;
      const seatLeft = agent.x - 6*u;
      const seatY = agent.y - 2*u; 
      drawRect(ctx, seatLeft, seatY - 8*u, 12*u, 10*u, agent.seatColor);
      drawRect(ctx, seatLeft + 1*u, seatY - 7*u, 10*u, 8*u, agent.seatDarkColor); 
      ctx.fillStyle = '#d4d4d8';
      ctx.fillRect((seatLeft - 1*u)|0, (seatY + 2*u)|0, (2*u)|0, (6*u)|0);
      ctx.fillRect((seatLeft + 11*u)|0, (seatY + 2*u)|0, (2*u)|0, (6*u)|0);
  };

  const drawCharacter = (ctx: CanvasRenderingContext2D, agent: CrowdAgent, time: number, volumeLevel: number) => {
      const u = agent.scale;
      const beat = time * 2; 
      const phase = agent.seed * 10;
      
      // Calculate Action Offsets
      let offsetX = 0;
      let offsetY = 0;
      let shoulderY = 0;
      let headBob = 0;

      // Emotion Modifiers
      const isHappy = agent.emotion === 'happy';
      const isAwed = agent.emotion === 'awed';
      const isClapping = agent.actionType === 'clap';

      if (agent.actionType !== 'none' && !isAwed) {
          if (agent.actionType === 'bob') {
              offsetY = Math.sin(agent.actionProgress * Math.PI * 2) * 1.0 * u;
          } 
      }
      
      if (isHappy) {
          headBob = Math.sin(beat + phase) * 0.8 * u;
          offsetX += Math.sin(beat * 0.5 + phase) * 1 * u;
      } else if (isAwed) {
          offsetX = 0;
          offsetY = 0;
      } else {
          const swayY = Math.sin(beat + phase) * u * 0.1;
          const swayX = Math.cos(beat + phase * 0.5) * u * 0.05;
          offsetY += swayY;
          offsetX += swayX;
          headBob = Math.sin(beat + phase) * 0.5 * u;
      }

      const heightMod = agent.ageGroup === 'child' ? 3*u : 0;
      
      const drawY = agent.y + heightMod + offsetY; 
      const drawX = agent.x + offsetX;
      
      const bodyLeft = drawX - 4*u;
      const headLeft = drawX - 4*u;
      const headTop = drawY - 8*u + headBob; 

      drawSeat(ctx, agent);

      // --- BODY ---
      ctx.fillStyle = agent.clothesColor;
      drawRect(ctx, bodyLeft, drawY + shoulderY, 8*u, 12*u - heightMod, agent.clothesColor);

      // Clothing Details
      if (agent.clothingPattern === 'stripes') {
          ctx.fillStyle = 'rgba(255,255,255,0.2)';
          drawRect(ctx, bodyLeft, drawY + shoulderY + 2*u, 8*u, 1*u, 'rgba(255,255,255,0.2)');
          drawRect(ctx, bodyLeft, drawY + shoulderY + 5*u, 8*u, 1*u, 'rgba(255,255,255,0.2)');
          drawRect(ctx, bodyLeft, drawY + shoulderY + 8*u, 8*u, 1*u, 'rgba(255,255,255,0.2)');
      } else if (agent.clothingPattern === 'logo') {
          ctx.fillStyle = '#fde047'; // Yellow accent
          drawRect(ctx, bodyLeft + 3*u, drawY + shoulderY + 3*u, 2*u, 2*u, '#fde047');
      } else if (agent.clothingPattern === 'v-neck') {
          ctx.fillStyle = agent.skinColor;
          ctx.beginPath();
          ctx.moveTo(bodyLeft + 2*u, drawY + shoulderY);
          ctx.lineTo(bodyLeft + 6*u, drawY + shoulderY);
          ctx.lineTo(bodyLeft + 4*u, drawY + shoulderY + 2.5*u);
          ctx.fill();
      }

      // --- ARMS (Handling Clapping & Glowsticks) ---
      let leftHandX = bodyLeft - 1*u;
      let rightHandX = bodyLeft + 7*u;
      let handY = drawY + 1*u + shoulderY;

      if (isClapping) {
          const clapPhase = Math.sin(time * 10); // Fast clap
          const clapOffset = clapPhase > 0 ? 3*u : 0;
          leftHandX += clapOffset;
          rightHandX -= clapOffset;
          handY -= 1*u; // Raise hands slightly
      }

      if (agent.holdingItem === 'glowstick' && !isAwed && !isClapping) {
          // Raising Glowstick
          const armX = bodyLeft + 8*u;
          const wave = Math.sin(time * 3 + agent.glowStickOffset);
          const armY = drawY + shoulderY - 2*u + wave * 2*u;
          
          ctx.fillStyle = agent.clothesColor;
          ctx.fillRect(bodyLeft - 1*u, drawY + 1*u + shoulderY, 2*u, 6*u);
          ctx.fillRect(armX - 1*u, armY, 2*u, 6*u);
          
          ctx.fillStyle = agent.glowStickColor;
          ctx.shadowColor = agent.glowStickColor;
          ctx.shadowBlur = 10;
          ctx.fillRect(armX - 0.5*u, armY - 8*u, 1*u, 10*u); 
          ctx.shadowBlur = 0;
      } else {
          ctx.fillStyle = agent.clothesColor;
          ctx.fillRect(leftHandX, handY, 2*u, 6*u);
          ctx.fillRect(rightHandX, handY, 2*u, 6*u);
          
          if (isClapping) {
             ctx.fillStyle = agent.skinColor;
             ctx.fillRect(leftHandX, handY + 5*u, 2*u, 2*u);
             ctx.fillRect(rightHandX, handY + 5*u, 2*u, 2*u);
          }
      }

      // Neck/Scarf
      if (agent.accessory === 'scarf') {
          ctx.fillStyle = '#fb7185';
          drawRect(ctx, bodyLeft + 1*u, drawY + shoulderY - 1*u, 6*u, 3*u, '#fb7185');
      } else if (agent.accessory === 'chain') {
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.arc(headLeft + 4*u, drawY + shoulderY + 2*u, 2.5*u, 0, Math.PI);
          ctx.lineWidth = 1*u;
          ctx.strokeStyle = '#facc15';
          ctx.stroke();
      } else if (agent.accessory === 'choker') {
          ctx.fillStyle = '#000';
          drawRect(ctx, bodyLeft + 2*u, drawY + shoulderY - 0.5*u, 4*u, 1*u, '#000');
          // Stud
          ctx.fillStyle = '#ccc';
          drawRect(ctx, bodyLeft + 3.5*u, drawY + shoulderY - 0.5*u, 1*u, 1*u, '#ccc');
      }

      // --- BACK HAIR (Behind Head) ---
      // For Afro or Long hair
      if (agent.hairStyle === 'afro') {
           ctx.fillStyle = agent.hairColor;
           // FIXED: Afro centered higher to avoid beard look
           ctx.beginPath();
           // Draw a circle centered higher up on the head
           ctx.arc(headLeft + 4*u, headTop + 2.5*u, 6*u, 0, Math.PI*2);
           ctx.fill();
      } else if (agent.hairStyle === 'long' && agent.hatType !== 'beanie') {
         ctx.fillStyle = agent.hairColor;
         drawRect(ctx, headLeft - 1*u, headTop, 1.5*u, 8*u, agent.hairColor);
         drawRect(ctx, headLeft + 7.5*u, headTop, 1.5*u, 8*u, agent.hairColor);
      }

      // --- HEAD ---
      drawRect(ctx, headLeft, headTop, 8*u, 8*u, agent.skinColor);

      // --- FRONT HAIR & HAT ---
      ctx.fillStyle = agent.hairColor;
      
      switch (agent.hairStyle) {
          case 'afro':
              // Afro texture inside the face bounds (top forehead)
              ctx.beginPath();
              ctx.arc(headLeft + 4*u, headTop + 1*u, 4.5*u, Math.PI, 0); 
              ctx.fill();
              break;

          case 'mohawk':
              // Tall strip
              drawRect(ctx, headLeft + 3*u, headTop - 4*u, 2*u, 5*u, agent.hairColor);
              // Shaved sides are just skin (already drawn)
              break;

          case 'spikes':
              // 3 Spikes
              ctx.beginPath();
              ctx.moveTo(headLeft, headTop);
              ctx.lineTo(headLeft + 2*u, headTop - 3*u);
              ctx.lineTo(headLeft + 4*u, headTop);
              ctx.lineTo(headLeft + 6*u, headTop - 3*u);
              ctx.lineTo(headLeft + 8*u, headTop);
              ctx.fill();
              break;
              
          case 'balding':
              drawRect(ctx, headLeft - 0.5*u, headTop + 2*u, 1.5*u, 4*u, agent.hairColor);
              drawRect(ctx, headLeft + 7*u, headTop + 2*u, 1.5*u, 4*u, agent.hairColor);
              break;

          case 'normal':
          case 'long':
          default:
              if (agent.hatType === 'none') {
                  drawRect(ctx, headLeft, headTop, 8*u, 2.5*u, agent.hairColor);
                  if (agent.gender === 'male') {
                     drawRect(ctx, headLeft, headTop, 1*u, 5*u, agent.hairColor);
                     drawRect(ctx, headLeft + 7*u, headTop, 1*u, 5*u, agent.hairColor);
                  }
              }
              break;
      }

      // Hats
      if (agent.hatType === 'beanie') {
          ctx.fillStyle = '#be123c';
          drawRect(ctx, headLeft - 0.5*u, headTop - 2*u, 9*u, 4*u, '#be123c'); 
          drawRect(ctx, headLeft + 3.5*u, headTop - 3*u, 1*u, 1*u, '#be123c'); 
      } else if (agent.hatType === 'cap') {
          ctx.fillStyle = '#1d4ed8';
          drawRect(ctx, headLeft - 0.5*u, headTop - 1*u, 9*u, 3*u, '#1d4ed8'); 
          drawRect(ctx, headLeft + 2*u, headTop + 1*u, 6*u, 1*u, '#1d4ed8'); 
      }
      
      // Headphones
      if (agent.accessory === 'headphones') {
          ctx.fillStyle = '#334155';
          ctx.beginPath();
          ctx.arc(headLeft + 4*u, headTop, 4.5*u, Math.PI, 0);
          ctx.lineWidth = 1.5*u;
          ctx.strokeStyle = '#334155';
          ctx.stroke();
          drawRect(ctx, headLeft - 1*u, headTop + 2*u, 2*u, 4*u, '#334155');
          drawRect(ctx, headLeft + 7*u, headTop + 2*u, 2*u, 4*u, '#334155');
      }

      // --- FACE ---
      
      // Glasses
      if (agent.hasGlasses) {
          ctx.fillStyle = agent.glassColor;
          ctx.fillRect(headLeft + 1*u, headTop + 3*u, 2.5*u, 1.5*u);
          ctx.fillRect(headLeft + 4.5*u, headTop + 3*u, 2.5*u, 1.5*u);
          ctx.fillRect(headLeft + 3.5*u, headTop + 3.5*u, 1*u, 0.5*u); // Bridge
      } else {
          // Eyes
          ctx.fillStyle = '#111';
          const eyeY = headTop + 3.5*u;
          const leftEyeX = headLeft + 2*u;
          const rightEyeX = headLeft + 5*u;
          
          const blink = !isAwed && Math.sin(time * 3 + phase) > 0.98;

          if (blink) {
            ctx.fillRect(leftEyeX, eyeY + 0.5*u, 1*u, 1);
            ctx.fillRect(rightEyeX, eyeY + 0.5*u, 1*u, 1);
          } else if (isAwed) {
              ctx.fillRect(leftEyeX, eyeY - 0.5*u, 1.5*u, 2*u);
              ctx.fillRect(rightEyeX, eyeY - 0.5*u, 1.5*u, 2*u);
              ctx.fillStyle = '#fff';
              ctx.fillRect(leftEyeX+0.5*u, eyeY, 0.5*u, 0.5*u);
              ctx.fillRect(rightEyeX+0.5*u, eyeY, 0.5*u, 0.5*u);
          } else if (isHappy) {
              ctx.fillRect(leftEyeX, eyeY, 1*u, 0.5*u);
              ctx.fillRect(leftEyeX - 0.5*u, eyeY + 0.5*u, 0.5*u, 0.5*u);
              ctx.fillRect(leftEyeX + 1*u, eyeY + 0.5*u, 0.5*u, 0.5*u);

              ctx.fillRect(rightEyeX, eyeY, 1*u, 0.5*u);
              ctx.fillRect(rightEyeX - 0.5*u, eyeY + 0.5*u, 0.5*u, 0.5*u);
              ctx.fillRect(rightEyeX + 1*u, eyeY + 0.5*u, 0.5*u, 0.5*u);
          } else {
             ctx.fillRect(leftEyeX, eyeY, 1*u, 1*u);
             ctx.fillRect(rightEyeX, eyeY, 1*u, 1*u);
          }
      }

      // Beard
      if (agent.hasBeard) {
          ctx.fillStyle = agent.hairColor;
          ctx.fillRect(headLeft + 2*u, headTop + 6*u, 4*u, 2*u);
          ctx.fillRect(headLeft + 3*u, headTop + 7.5*u, 2*u, 1*u);
      }
      
      // --- MOUTH ---
      let mouthH = 0;
      if (volumeLevel > 5) {
          const normVol = Math.min(1, Math.max(0, (volumeLevel - 5) / 80)); 
          mouthH = normVol * 2.5 * u;
      }

      const mouthCenterX = headLeft + 4 * u;
      const mouthCenterY = headTop + 6.5 * u;

      if (isAwed) {
          ctx.fillStyle = '#4a0404';
          ctx.beginPath();
          ctx.arc(mouthCenterX, mouthCenterY, 1 * u, 0, Math.PI * 2);
          ctx.fill();
      } else if (mouthH > 0.5) {
          ctx.fillStyle = '#4a0404'; 
          const w = 2 * u * agent.mouthVar;
          const h = Math.max(1.5*u, mouthH);
          ctx.beginPath();
          ctx.roundRect(mouthCenterX - w/2, mouthCenterY - h/2, w, h, [1*u, 1*u, 2*u, 2*u]);
          ctx.fill();
      } else if (isHappy) {
          // Optimized Smile
          ctx.strokeStyle = '#4a0404';
          ctx.lineWidth = 0.6 * u; 
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(mouthCenterX - 1.5*u, mouthCenterY - 0.2*u);
          ctx.quadraticCurveTo(mouthCenterX, mouthCenterY + 0.5*u, mouthCenterX + 1.5*u, mouthCenterY - 0.2*u);
          ctx.stroke();
      } else {
          ctx.fillStyle = '#8d5524'; 
          ctx.fillRect(mouthCenterX - 1*u, mouthCenterY, 2*u, 1*u);
      }
  };

  const drawStageLights = (ctx: CanvasRenderingContext2D, w: number, h: number, time: number) => {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      
      const gradient = ctx.createLinearGradient(0, h, 0, 0);
      gradient.addColorStop(0, 'rgba(139, 92, 246, 0.2)'); 
      gradient.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, w, h);

      const beamCount = 4;
      for (let i = 0; i < beamCount; i++) {
          const t = time * 0.5 + i * 132;
          const angle = Math.sin(t) * 0.4; 
          const xStart = (w / (beamCount - 1)) * i;
          
          ctx.beginPath();
          ctx.moveTo(xStart, -100);
          ctx.lineTo(xStart + Math.sin(angle) * h * 0.6 - 80, h + 100);
          ctx.lineTo(xStart + Math.sin(angle) * h * 0.6 + 80, h + 100);
          
          const beamGrad = ctx.createLinearGradient(xStart, 0, xStart, h);
          beamGrad.addColorStop(0, 'rgba(255, 255, 255, 0.15)');
          beamGrad.addColorStop(1, 'rgba(255, 255, 255, 0.0)');
          ctx.fillStyle = beamGrad;
          ctx.fill();
      }
      ctx.restore();
  };

  const spawnParticle = (x: number, y: number, color: string) => {
      for(let i=0; i<3; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = Math.random() * 2 + 1;
          particlesRef.current.push({
              x, y,
              vx: Math.cos(angle) * speed,
              vy: Math.sin(angle) * speed,
              life: 1.0,
              color
          });
      }
  };
  
  const spawnMusicalNote = (x: number, y: number) => {
      const symbols = ['♪', '♫', '♩', '♬'];
      const colors = ['#f472b6', '#fbbf24', '#38bdf8', '#c084fc'];
      musicNotesRef.current.push({
          x: x,
          y: y,
          vy: -1.5 - Math.random(), 
          swayPhase: Math.random() * 100,
          life: 1.0,
          symbol: symbols[Math.floor(Math.random() * symbols.length)],
          color: colors[Math.floor(Math.random() * colors.length)],
          scale: 0.8 + Math.random() * 0.5
      });
  };

  const updateAndDrawMusicalNotes = (ctx: CanvasRenderingContext2D, time: number) => {
      ctx.font = '20px "Press Start 2P", monospace';
      ctx.textAlign = 'center';
      
      for (let i = musicNotesRef.current.length - 1; i >= 0; i--) {
          const note = musicNotesRef.current[i];
          
          note.y += note.vy;
          const sway = Math.sin(time * 3 + note.swayPhase) * 2;
          
          note.life -= 0.01;
          
          if (note.life <= 0) {
              musicNotesRef.current.splice(i, 1);
          } else {
              ctx.save();
              ctx.globalAlpha = note.life;
              ctx.fillStyle = note.color;
              ctx.translate(note.x + sway, note.y);
              ctx.scale(note.scale, note.scale);
              ctx.fillText(note.symbol, 0, 0);
              ctx.restore();
          }
      }
      ctx.globalAlpha = 1;
  };

  const updateAndDrawParticles = (ctx: CanvasRenderingContext2D) => {
      for (let i = particlesRef.current.length - 1; i >= 0; i--) {
          const p = particlesRef.current[i];
          p.x += p.vx;
          p.y += p.vy;
          p.life -= 0.05;
          p.vy += 0.1; 
          
          if (p.life <= 0) {
              particlesRef.current.splice(i, 1);
          } else {
              ctx.globalAlpha = p.life;
              ctx.fillStyle = p.color;
              ctx.fillRect(p.x, p.y, 3, 3);
              ctx.globalAlpha = 1;
          }
      }
  };

  // 1. Setup Audio
  useEffect(() => {
    if (stream && !analyserNode) {
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }
      const ctx = audioContextRef.current;
      if (ctx && ctx.state === 'suspended') {
        ctx.resume();
      }

      const analyser = ctx?.createAnalyser();
      if (analyser) {
        analyser.fftSize = 4096;
        analyser.smoothingTimeConstant = 0.1;
        internalAnalyserRef.current = analyser;

        const source = ctx?.createMediaStreamSource(stream);
        source?.connect(analyser);
        sourceRef.current = source || null;
      }
    }

    return () => {
      if (sourceRef.current) {
        sourceRef.current.disconnect();
        sourceRef.current = null;
      }
    };
  }, [stream, analyserNode]);

  // IMPORTANT: Clear pitch history when the audio source/context changes.
  useEffect(() => {
    pitchHistoryRef.current = [];
    smoothedSemitoneRef.current = -999;
  }, [analyserNode, stream, isRecording]);

  // 2. Render Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    
    // Always fill screen / container
    const updateDimensions = () => {
        const parent = canvas.parentElement;
        if (parent) {
            const rect = parent.getBoundingClientRect();
             if (Math.abs(rect.width - lastDimensionsRef.current.w) > 50 || agentsRef.current.length === 0) {
                canvas.width = rect.width * dpr;
                canvas.height = rect.height * dpr;
                ctx.scale(dpr, dpr);
                lastDimensionsRef.current = { w: rect.width, h: rect.height };
                agentsRef.current = generateCrowd(rect.width, rect.height);
            }
        }
    }
    
    updateDimensions();

    const renderFrame = () => {
      updateDimensions();
      const rect = lastDimensionsRef.current;
      const w = rect.w;
      const h = rect.h;
      
      const PLAYHEAD_X = w * 0.3; 
      const CENTER_Y = h / 2;
      const NOISE_THRESHOLD = 128; 
      
      const activeAnalyser = analyserNode || internalAnalyserRef.current;
      const time = Date.now() / 1000;
      const ctxTime = activeAnalyser?.context.currentTime || 0;

      // --- Audio Data ---
      let detectedSemitone = -999;
      let currentVolume = 0;

      if (activeAnalyser) {
          const bufferLength = activeAnalyser.frequencyBinCount;
          const dataArray = new Uint8Array(bufferLength);
          activeAnalyser.getByteFrequencyData(dataArray);

          let sum = 0;
          for(let i=10; i<200; i++) sum += dataArray[i];
          currentVolume = sum / 190; 

          let maxVal = 0;
          let maxIndex = 0;
          for (let i = 4; i < 600; i++) { 
              if (dataArray[i] > maxVal) {
                  maxVal = dataArray[i];
                  maxIndex = i;
              }
          }

          if (maxVal > NOISE_THRESHOLD) { 
               const halfIdx = Math.round(maxIndex / 2);
               if (halfIdx > 4 && dataArray[halfIdx] > maxVal * 0.6) {
                   maxIndex = halfIdx;
               }
               const alpha = dataArray[maxIndex - 1] || 0;
               const beta = dataArray[maxIndex];
               const gamma = dataArray[maxIndex + 1] || 0;
               
               const denominator = alpha - 2 * beta + gamma;
               let p = 0;
               if (denominator !== 0) {
                   p = 0.5 * (alpha - gamma) / denominator;
               }
               if (!Number.isFinite(p)) p = 0;

               let correctedIndex = maxIndex + p;
               const freq = correctedIndex * activeAnalyser.context.sampleRate / (bufferLength * 2);
               detectedSemitone = getSemitoneFromC4(freq);
          }
      }

      if (detectedSemitone !== -999 && Number.isFinite(detectedSemitone)) {
          if (smoothedSemitoneRef.current === -999) {
              smoothedSemitoneRef.current = detectedSemitone;
          } else {
              smoothedSemitoneRef.current += (detectedSemitone - smoothedSemitoneRef.current) * 0.3;
          }
      } else {
          smoothedSemitoneRef.current = -999;
      }
      
      const displaySemitone = smoothedSemitoneRef.current;

      // --- Camera Logic ---
      const visibleNotes = schedule.filter(note => 
          note.startTime >= ctxTime - 1.0 && note.startTime <= ctxTime + 3.0
      );
      
      let targetCameraY = lastCameraTargetRef.current; 
      
      if (visibleNotes.length > 0) {
          let sum = 0;
          for(let n of visibleNotes) sum += getSemitoneFromC4(n.frequency);
          const average = sum / visibleNotes.length;
          
          if (Number.isFinite(average)) {
              targetCameraY = average;
              lastCameraTargetRef.current = targetCameraY; 
          }
      }

      cameraYRef.current += (targetCameraY - cameraYRef.current) * 0.05;
      
      const worldToScreenY = (semitone: number) => {
          return CENTER_Y - (semitone - cameraYRef.current) * PIXELS_PER_SEMITONE;
      };

      // --- Draw Background ---
      const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
      bgGrad.addColorStop(0, BG_TOP);
      bgGrad.addColorStop(1, BG_BOTTOM);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // --- Update & Draw Crowd ---
      const agents = agentsRef.current;
      const len = agents.length;
      for (let i = 0; i < len; i++) {
          const agent = agents[i];
          
          // 1. Update Action Timer
          if (time > agent.nextActionTime) {
             const roll = Math.random();
             if (roll > 0.6) { 
                 if (agent.holdingItem === 'glowstick') {
                     agent.actionType = 'bob';
                 } else {
                     // 50% chance to clap if hands are free
                     agent.actionType = Math.random() > 0.5 ? 'clap' : 'bob';
                 }
                 agent.actionProgress = 0;
                 agent.nextActionTime = time + 2 + Math.random() * 2; 
             } else {
                 agent.nextActionTime = time + 3 + Math.random() * 5; 
             }
          }
          
          if (agent.actionType !== 'none') {
             agent.actionProgress += 0.02; // speed
             if (agent.actionProgress >= 1) {
                 agent.actionType = 'none';
                 agent.actionProgress = 0;
                 agent.nextActionTime = time + 2 + Math.random() * 8; 
             }
          }

          // 2. Update Emotion Timer
          if (time > agent.emotionEndTime) {
               const r = Math.random();
               if (r > 0.95 && currentVolume > 20) {
                   agent.emotion = 'awed';
                   agent.emotionEndTime = time + 2 + Math.random() * 3;
               } else {
                   agent.emotion = 'happy'; 
                   agent.emotionEndTime = time + 5 + Math.random() * 10;
               }
          }

          // 3. Emit Musical Notes
          if (agent.emotion === 'happy' && time > agent.lastNoteEmitTime + 0.5) {
               if (Math.random() > 0.99) { 
                   spawnMusicalNote(agent.x, agent.y - 12 * agent.scale);
                   agent.lastNoteEmitTime = time;
               }
          }

          if (agent.isEmptySeat) {
              drawSeat(ctx, agent);
          } else {
              drawCharacter(ctx, agent, time, currentVolume);
          }
      }

      drawStageLights(ctx, w, h, time);

      // --- Draw Staff ---
      ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
      ctx.fillRect(0, 0, w, h); 

      const visibleRangeSemis = ((h / PIXELS_PER_SEMITONE) / 2) | 0 + 2;
      const cameraInt = Math.round(cameraYRef.current);
      
      ctx.lineWidth = 1;
      
      for (let s = cameraInt - visibleRangeSemis; s <= cameraInt + visibleRangeSemis; s++) {
          const absS = (s % 12 + 12) % 12;
          const isC = absS === 0;
          const isWhiteKey = [0, 2, 4, 5, 7, 9, 11].includes(absS);
          
          if (isWhiteKey) {
             const y = (worldToScreenY(s)) | 0;
             ctx.beginPath();
             ctx.moveTo(0, y);
             ctx.lineTo(w, y);
             
             if (isC) {
                 ctx.strokeStyle = C_LINE_COLOR;
                 ctx.setLineDash([]);
                 ctx.stroke();
                 ctx.fillStyle = 'rgba(255,255,255,0.7)';
                 ctx.font = '10px "Press Start 2P", sans-serif'; 
                 const octave = Math.floor((s + 60) / 12) - 1; 
                 ctx.fillText(`C${octave}`, 10, y - 4);
             } else {
                 ctx.strokeStyle = STAFF_LINE_COLOR;
                 ctx.setLineDash([4, 6]);
                 ctx.stroke();
             }
          }
      }
      ctx.setLineDash([]);

      // --- Draw Guide Blocks ---
      let isHittingNote = false;
      const sLen = schedule.length;
      for (let i = 0; i < sLen; i++) {
          const note = schedule[i];
          if (note.startTime > ctxTime + 5 || note.startTime + note.duration < ctxTime - 2) continue;

          const startX = PLAYHEAD_X + (note.startTime - ctxTime) * PIXELS_PER_SECOND;
          const width = note.duration * PIXELS_PER_SECOND;
          const endX = startX + width;
          
          if (endX > -50 && startX < w) {
              const noteSemi = getSemitoneFromC4(note.frequency);
              const y = worldToScreenY(noteSemi);
              
              const isCurrentTime = ctxTime >= note.startTime && ctxTime <= note.startTime + note.duration;
              const isPitchMatch = displaySemitone !== -999 && Math.abs(displaySemitone - noteSemi) < 1.0;
              const isHit = isCurrentTime && isPitchMatch;
              if (isHit) isHittingNote = true;

              const barH = PIXELS_PER_SEMITONE * 0.8; 
              const radius = 6;
              
              if (isHit) {
                  ctx.shadowBlur = 20;
                  ctx.shadowColor = GUIDE_BAR_HIT_COLOR;
                  if (Math.random() > 0.8) spawnParticle(PLAYHEAD_X, y, GUIDE_BAR_HIT_COLOR);
              } else {
                  ctx.shadowBlur = 0;
              }

              const color = isHit ? GUIDE_BAR_HIT_COLOR : (isCurrentTime ? GUIDE_BAR_ACTIVE_COLOR : GUIDE_BAR_COLOR);
              drawRoundedRect(ctx, startX, y - barH/2, width, barH, radius, color);
              
              if (isCurrentTime) {
                  const progress = Math.min(1, Math.max(0, (ctxTime - note.startTime) / note.duration));
                  const fillW = width * progress;
                  ctx.save();
                  ctx.beginPath();
                  ctx.roundRect(startX, y - barH/2, fillW, barH, radius);
                  ctx.clip();
                  ctx.fillStyle = 'rgba(255,255,255,0.4)';
                  ctx.fillRect(startX, y - barH/2, fillW, barH);
                  ctx.restore();
              }
              ctx.shadowBlur = 0;
          }
      }

      // --- Draw Pitch History ---
      if (pitchHistoryRef.current.length > 1) {
          ctx.lineWidth = 4;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.shadowBlur = 10;
          ctx.shadowColor = CURSOR_GLOW;
          ctx.strokeStyle = PITCH_LINE_COLOR;
          
          ctx.beginPath();
          const historyStart = ctxTime - 4; 
          let hasMoved = false;
          let prevX = -9999;
          let prevY = -9999;

          const hLen = pitchHistoryRef.current.length;
          for (let i = 0; i < hLen; i++) {
              const point = pitchHistoryRef.current[i];
              if (point.time < historyStart) continue;
              
              if (point.semitone === -999) {
                  hasMoved = false;
                  continue;
              }
              
              const x = PLAYHEAD_X + (point.time - ctxTime) * PIXELS_PER_SECOND;
              const y = worldToScreenY(point.semitone);
              
              if (!Number.isFinite(x) || !Number.isFinite(y)) {
                  hasMoved = false;
                  continue;
              }
              if (y < -200 || y > h + 200) {
                  hasMoved = false;
                  continue;
              }
              
              if (x > PLAYHEAD_X) continue;

              if (!hasMoved) {
                  ctx.moveTo(x, y);
                  hasMoved = true;
              } else {
                  const distX = Math.abs(x - prevX);
                  const distY = Math.abs(y - prevY);
                  // FIXED: Stricter artifact rejection for vertical pink lines
                  // If distX is small (consecutive frames) but distY is large, it's likely noise or octave error.
                  // 50px is ~2 semitones, which is a reasonable max jump per frame for a smooth line.
                  if (distX > 30 || distY > 50) { 
                      ctx.moveTo(x, y);
                  } else {
                      ctx.lineTo(x, y);
                  }
              }
              prevX = x;
              prevY = y;
          }
          ctx.stroke();
          ctx.shadowBlur = 0;
      }

      if (displaySemitone !== -999 && Number.isFinite(displaySemitone)) {
          const cy = worldToScreenY(displaySemitone);
          if (Number.isFinite(cy) && cy > -50 && cy < h + 50) {
              const grad = ctx.createRadialGradient(PLAYHEAD_X, cy, 2, PLAYHEAD_X, cy, 15);
              grad.addColorStop(0, '#fff');
              grad.addColorStop(0.4, CURSOR_COLOR);
              grad.addColorStop(1, 'rgba(244, 114, 182, 0)'); 
              
              ctx.fillStyle = grad;
              ctx.beginPath();
              ctx.arc(PLAYHEAD_X, cy, 15, 0, Math.PI * 2);
              ctx.fill();

              ctx.fillStyle = '#fff';
              ctx.beginPath();
              ctx.arc(PLAYHEAD_X, cy, 4, 0, Math.PI * 2);
              ctx.fill();
              
              if (isHittingNote) spawnParticle(PLAYHEAD_X, cy, GUIDE_BAR_HIT_COLOR);
          }
      }
      
      updateAndDrawMusicalNotes(ctx, time);
      updateAndDrawParticles(ctx);

      // --- Update History ---
      if (isRecording || (schedule.length > 0)) {
         const lastP = pitchHistoryRef.current[pitchHistoryRef.current.length - 1];
         if (!lastP || ctxTime > lastP.time + 0.015) {
             pitchHistoryRef.current.push({
                 time: ctxTime,
                 semitone: displaySemitone
             });
         }
      }
      
      while (pitchHistoryRef.current.length > 0 && pitchHistoryRef.current[0].time < ctxTime - 4) {
          pitchHistoryRef.current.shift();
      }

      animationRef.current = requestAnimationFrame(renderFrame);
    };

    renderFrame();

    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [analyserNode, isRecording, schedule]);

  return (
    <canvas 
      ref={canvasRef} 
      className={`w-full h-full bg-slate-900 block ${className || ''}`}
    />
  );
};

export default AudioVisualizer;
