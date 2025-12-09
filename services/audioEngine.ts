
import { Exercise, ScheduledNote } from '../types';

class AudioEngine {
  public audioContext: AudioContext | null = null;
  public masterAnalyser: AnalyserNode | null = null;
  private masterGain: GainNode | null = null;

  private isPlaying: boolean = false;
  private currentOscillators: OscillatorNode[] = [];
  private currentGainNodes: GainNode[] = [];
  private currentSchedule: ScheduledNote[] = [];
  private tempo: number = 80; // Slower tempo for controlled practice
  private completionTimeout: any = null;
  
  // Pause/Resume state tracking
  private remainingDuration: number = 0;
  private lastStartTime: number = 0;
  private onCompleteCallback: (() => void) | null = null;

  constructor() {
    // Lazy init
  }

  private init() {
    if (!this.audioContext) {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      
      // Setup Master Chain for Visualization
      this.masterGain = this.audioContext.createGain();
      this.masterGain.gain.value = 0.5; // Master volume
      
      this.masterAnalyser = this.audioContext.createAnalyser();
      this.masterAnalyser.fftSize = 256;
      this.masterAnalyser.smoothingTimeConstant = 0.5;

      this.masterGain.connect(this.masterAnalyser);
      this.masterAnalyser.connect(this.audioContext.destination);
    }
  }

  public getAnalyser(): AnalyserNode | null {
    this.init();
    return this.masterAnalyser;
  }

  public getSchedule(): ScheduledNote[] {
    return this.currentSchedule;
  }

  public async start() {
    this.init();
    if (this.audioContext?.state === 'suspended') {
      await this.audioContext.resume();
    }
  }

  public stop() {
    this.isPlaying = false;
    this.stopCurrentNotes();
    
    // Clear timer
    if (this.completionTimeout) {
      clearTimeout(this.completionTimeout);
      this.completionTimeout = null;
    }
    
    this.remainingDuration = 0;
    this.onCompleteCallback = null;

    // Reset context state if needed (though we usually keep it running or suspended)
    if (this.audioContext && this.audioContext.state === 'suspended') {
        this.audioContext.resume().catch(() => {});
    }
  }

  public async pause() {
    if (this.audioContext && this.audioContext.state === 'running') {
      await this.audioContext.suspend();
      
      // Calculate remaining time on the wall-clock timer
      if (this.completionTimeout) {
        clearTimeout(this.completionTimeout);
        this.completionTimeout = null;
        const elapsed = (Date.now() - this.lastStartTime) / 1000;
        this.remainingDuration -= elapsed;
      }
    }
  }

  public async resume() {
    if (this.audioContext && this.audioContext.state === 'suspended') {
      await this.audioContext.resume();
      
      // Restart the wall-clock timer with remaining time
      this.lastStartTime = Date.now();
      this.completionTimeout = setTimeout(() => {
        this.stop();
        if (this.onCompleteCallback) this.onCompleteCallback();
      }, this.remainingDuration * 1000);
    }
  }

  private stopCurrentNotes() {
    // Stop all currently scheduled oscillators
    this.currentOscillators.forEach(osc => {
      try {
        osc.stop();
        osc.disconnect();
      } catch (e) {
        // Ignore
      }
    });
    this.currentOscillators = [];
    
    this.currentGainNodes.forEach(gain => {
      try {
        gain.disconnect();
      } catch (e) {}
    });
    this.currentGainNodes = [];
  }

  private playNote(frequency: number, startTime: number, duration: number, volume: number = 0.3) {
    if (!this.audioContext || !this.masterGain) return;

    // Record note for visualization
    this.currentSchedule.push({
      frequency,
      startTime,
      duration
    });

    const osc = this.audioContext.createOscillator();
    const gain = this.audioContext.createGain();

    osc.type = 'triangle'; 
    osc.frequency.value = frequency;

    // Smooth Envelope
    const attack = 0.05;
    const release = 0.05;

    gain.gain.setValueAtTime(0, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + attack);
    gain.gain.setValueAtTime(volume, startTime + duration - release);
    gain.gain.linearRampToValueAtTime(0, startTime + duration);

    osc.connect(gain);
    gain.connect(this.masterGain); // Connect to Master Chain (includes Analyser)

    osc.start(startTime);
    osc.stop(startTime + duration);

    this.currentOscillators.push(osc);
    this.currentGainNodes.push(gain);
  }

  /**
   * Plays a systematic vocal exercise routine.
   * UPDATED FOR MALE VOCAL RANGE (Starts ~C3/A2 instead of C4)
   */
  public async playRoutine(patternName: string, onComplete?: () => void) {
    await this.start();
    if (!this.audioContext) return;
    this.stop(); // Ensure clear state
    this.isPlaying = true;
    this.onCompleteCallback = onComplete || null;
    
    // Clear schedule but keep reference
    this.currentSchedule.length = 0;

    const now = this.audioContext.currentTime;
    const beatTime = 60 / this.tempo;

    // --- Configuration per pattern ---
    let sequence: number[] = []; // Semitones from root
    let noteBeats: number[] = []; // Duration in beats
    let rangeSemitones = 12; // Default 1 octave range
    let startNote = 130.81; // C3 (Male/Baritone start) - Default
    let breathBeats = 4; // Time to breathe between keys

    // Configure based on pattern name (Systematic Definitions)
    switch (patternName) {
      case 'glissando-5th': // Lip Trills
        // 1-3-5-3-1 sliding feel. 
        // Sequence: C E G E C
        sequence = [0, 4, 7, 4, 0];
        noteBeats = [1, 1, 1, 1, 4]; // Last note long
        rangeSemitones = 14; // Go a bit higher
        startNote = 110.00; // A2 (Lower start for trills is easier for men)
        breathBeats = 3; 
        break;

      case 'scale-5-tone-desc': // Humming
        // 5-4-3-2-1
        sequence = [7, 5, 4, 2, 0];
        noteBeats = [1, 1, 1, 1, 4];
        rangeSemitones = 12; // 1 Octave
        startNote = 130.81; // C3
        break;

      case 'single-note-long': // Sss / Breath
        // Just one long root note
        sequence = [0];
        noteBeats = [8]; // 8 beats long hold
        rangeSemitones = 5; 
        startNote = 130.81; // C3
        breathBeats = 4;
        break;

      case 'scale-5-tone-asc-desc': // 5-Tone Scale (Mum/Gu)
        // 1-2-3-4-5-4-3-2-1
        sequence = [0, 2, 4, 5, 7, 5, 4, 2, 0];
        noteBeats = [0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 2]; // 16th notes approx
        rangeSemitones = 17; // 1.5 Octaves
        startNote = 130.81; // C3
        break;

      case 'chromatic-scale': // Chromatic Scale
        // Full octave chromatic
        sequence = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0];
        noteBeats = sequence.map((_, i) => (i === sequence.length - 1 ? 4 : 0.5));
        rangeSemitones = 12;
        startNote = 130.81; // C3
        breathBeats = 4;
        break;

      case 'octave-arpeggio': // Octave Jumps
        // 1-3-5-8-5-3-1
        sequence = [0, 4, 7, 12, 7, 4, 0];
        noteBeats = [1, 1, 1, 1, 1, 1, 4];
        rangeSemitones = 12; 
        startNote = 130.81; // C3
        break;
        
      case 'long-tone-crescendo': // Power Sustain
        sequence = [0];
        noteBeats = [8]; // 8 beats hold
        rangeSemitones = 12; // Cover full octave
        startNote = 130.81; // C3
        breathBeats = 4;
        break;

      case 'triad-sustained': // Power Triad
        // 1-3-5-8-5-3-1 with sustained high note
        sequence = [0, 4, 7, 12, 7, 4, 0];
        noteBeats = [1, 1, 1, 4, 1, 1, 4]; 
        rangeSemitones = 10; 
        startNote = 130.81; // C3
        breathBeats = 4;
        break;

      default:
        sequence = [0, 4, 7, 0];
        noteBeats = [1, 1, 1, 4];
        rangeSemitones = 12;
        startNote = 130.81;
    }

    // --- Generate Full Routine ---
    let timeline = now + 0.5; // Start with small buffer

    // 1. Ascend
    for (let i = 0; i <= rangeSemitones; i++) {
        if (!this.isPlaying) return;
        
        const currentRoot = startNote * Math.pow(2, i / 12);
        timeline = this.schedulePattern(currentRoot, sequence, noteBeats, beatTime, timeline);
        timeline += breathBeats * beatTime; // Pause for breath
    }

    // 2. Descend (skip top note as we just played it)
    for (let i = rangeSemitones - 1; i >= 0; i--) {
        if (!this.isPlaying) return;

        const currentRoot = startNote * Math.pow(2, i / 12);
        timeline = this.schedulePattern(currentRoot, sequence, noteBeats, beatTime, timeline);
        timeline += breathBeats * beatTime;
    }

    // Calculate total duration for UI
    const totalDuration = timeline - now;
    
    // Timer Logic for "Pause" support
    this.remainingDuration = totalDuration;
    this.lastStartTime = Date.now();
    
    // Set timer to trigger callback
    this.completionTimeout = setTimeout(() => {
        this.stop();
        if (onComplete) onComplete();
    }, totalDuration * 1000);
  }

  private schedulePattern(
      rootFreq: number, 
      sequence: number[], 
      beats: number[], 
      beatTime: number, 
      startTime: number
  ): number {
      let currentTime = startTime;
      
      for (let j = 0; j < sequence.length; j++) {
          const pitch = rootFreq * Math.pow(2, sequence[j] / 12);
          const duration = beats[j] * beatTime;
          
          this.playNote(pitch, currentTime, duration);
          currentTime += duration;
      }
      return currentTime;
  }
}

export const audioEngine = new AudioEngine();
