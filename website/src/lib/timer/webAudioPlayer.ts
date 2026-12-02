import { Phase, AppSettings } from '@/types/timer';
import { getCachedAudioBlobUrl, backgroundAudioCache } from '@/lib/storage/offlineAudio';
import { getBellSoundFile } from '@/data/routines';

export interface StreamingAudioCallbacks {
  onPlaybackStarted?: () => void;
  onMetadata?: (durationSeconds: number) => void;
  onProgress?: (currentTimeSeconds: number, durationSeconds: number) => void;
  onPlayStateChange?: (isPlaying: boolean) => void;
  onEnded?: () => void;
  onAutoplayBlocked?: () => void;
  onError?: (errorMessage: string) => void;
}

class WebAudioPlayer {
  private audioContext: AudioContext | null = null;
  private bufferCache: Map<string, AudioBuffer> = new Map();
  private activeSourceNode: AudioBufferSourceNode | null = null;
  private activeStreamingAudio: HTMLAudioElement | null = null;
  private activeBlobUrl: string | null = null;
  private currentPlayId: number = 0;
  private isUnlocked: boolean = false;
  private isMuted: boolean = false;

  // Lazy constructor: Does not initialize AudioContext or attach global listeners during app launch
  constructor() {}

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    if (this.activeStreamingAudio) {
      this.activeStreamingAudio.muted = muted;
    }
    if (muted && this.activeSourceNode) {
      try {
        this.activeSourceNode.stop();
        this.activeSourceNode.disconnect();
      } catch {
        // Ignore
      }
      this.activeSourceNode = null;
    }
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  public unlock(): void {
    if (typeof window === 'undefined' || this.isUnlocked) return;
    const ctx = this.getAudioContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().then(() => {
        this.isUnlocked = true;
      }).catch(() => {});
    } else {
      this.isUnlocked = true;
    }
  }

  public getAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;

    if (!this.audioContext) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.audioContext = new AudioCtx();
      }
    }

    if (this.audioContext && this.audioContext.state === 'suspended') {
      this.audioContext.resume().catch(() => {});
    }

    return this.audioContext;
  }

  /**
   * Preload short audio cues into Web Audio memory buffers (e.g. bells, technique spoken cues).
   * Guarded: Never decodes long-form audio (>= 5MB) into raw PCM memory.
   */
  public async preloadBuffer(url: string): Promise<AudioBuffer | null> {
    if (this.bufferCache.has(url)) {
      return this.bufferCache.get(url)!;
    }

    // Never decode long-form yoga nidra tracks into memory buffers
    if (url.includes('/yoga-nidra/') || url.endsWith('.mpeg')) {
      return null;
    }

    const ctx = this.getAudioContext();
    if (!ctx) return null;

    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const arrayBuffer = await response.arrayBuffer();
      const audioBuffer = await ctx.decodeAudioData(arrayBuffer);
      this.bufferCache.set(url, audioBuffer);
      return audioBuffer;
    } catch {
      return null;
    }
  }

  /**
   * Complete hard stop of all media elements, audio nodes, and streams.
   * Cancels in-flight requests and releases system audio hardware immediately.
   */
  public stop(): void {
    // Invalidate any in-flight playback promises
    this.currentPlayId++;

    // 1. Stop and disconnect Web Audio source node
    if (this.activeSourceNode) {
      try {
        this.activeSourceNode.stop();
        this.activeSourceNode.disconnect();
      } catch {
        // Already stopped
      }
      this.activeSourceNode = null;
    }

    // 2. Stop and release HTML5 streaming audio
    if (this.activeStreamingAudio) {
      try {
        this.activeStreamingAudio.pause();
        this.activeStreamingAudio.currentTime = 0;
        this.activeStreamingAudio.removeAttribute('src');
        this.activeStreamingAudio.load(); // Forces mobile Safari/Chrome to release audio pipeline
      } catch {
        // Ignore
      }
      this.activeStreamingAudio = null;
    }

    // 3. Revoke active Blob URL if generated from offline storage
    if (this.activeBlobUrl) {
      try {
        URL.revokeObjectURL(this.activeBlobUrl);
      } catch {
        // Ignore
      }
      this.activeBlobUrl = null;
    }
  }

  public playSynthesizedChime(frequency: number = 528): void {
    const ctx = this.getAudioContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gainNode = ctx.createGain();

      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(frequency, now);

      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(frequency * 2, now); // harmonic octave

      gainNode.gain.setValueAtTime(0.25, now);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, now + 3.0);

      osc1.connect(gainNode);
      osc2.connect(gainNode);
      gainNode.connect(ctx.destination);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 3.0);
      osc2.stop(now + 3.0);
    } catch {
      // Audio autoplay policy
    }
  }

  /**
   * Phase audio router:
   * - Long-form guided sessions stream via HTML5 streaming.
   * - Short bells and technique voice cues play via Web Audio buffer.
   */
  public async playPhaseAudio(phase: Phase, settings: AppSettings): Promise<void> {
    if (this.isMuted || settings.muteAllAudio) {
      return;
    }

    const audioConfig = phase.audio;
    if (!audioConfig || !audioConfig.file) {
      return;
    }

    // Granular Mute check: technique names can be muted while bells and ending chimes play
    if (audioConfig.category === 'technique-name' && settings.muteTechniqueNames) {
      return;
    }

    // Long-form track detected: Delegate immediately to progressive streaming pipeline
    const isLongForm = audioConfig.category === 'custom' ||
      audioConfig.file.includes('/yoga-nidra/') ||
      phase.durationSeconds > 600;

    if (isLongForm) {
      await this.playStreamingAudio(audioConfig.file, settings);
      return;
    }

    // Resolve meditation bell & completion chimes according to practitioner's selected bell setting
    let targetFile = audioConfig.file;
    if (phase.id !== 'preview' && (audioConfig.category === 'bell' || audioConfig.category === 'ending')) {
      targetFile = getBellSoundFile(settings?.witnessSoundId);
    }

    this.stop();

    const ctx = this.getAudioContext();
    if (!ctx) {
      this.playSynthesizedChime(528);
      return;
    }

    try {
      // Short cue: Try to play decoded buffer for instant zero-latency precision
      let buffer = this.bufferCache.get(targetFile);
      if (!buffer) {
        buffer = (await this.preloadBuffer(targetFile)) || undefined;
      }

      if (buffer) {
        const source = ctx.createBufferSource();
        const gainNode = ctx.createGain();
        source.buffer = buffer;
        gainNode.gain.setValueAtTime(0.85, ctx.currentTime);
        source.connect(gainNode);
        gainNode.connect(ctx.destination);

        this.activeSourceNode = source;
        source.start();
        return;
      }

      // Fallback for short audio
      const audioEl = new Audio(targetFile);
      audioEl.volume = 0.85;
      this.activeStreamingAudio = audioEl;
      await audioEl.play();
    } catch {
      // Harmonic synthesized singing bowl chime fallback
      this.playSynthesizedChime(audioConfig.category === 'ending' ? 440 : 528);
    }
  }

  /**
   * Preview a meditation bell sound in isolation without affecting timers or routine state.
   * Stops any in-flight preview or audio immediately.
   */
  public async previewBellSound(fileUrl: string): Promise<void> {
    this.stop();

    const ctx = this.getAudioContext();
    if (!ctx) {
      this.playSynthesizedChime(528);
      return;
    }

    try {
      let buffer = this.bufferCache.get(fileUrl);
      if (!buffer) {
        buffer = (await this.preloadBuffer(fileUrl)) || undefined;
      }

      if (buffer) {
        const source = ctx.createBufferSource();
        const gainNode = ctx.createGain();
        source.buffer = buffer;
        gainNode.gain.setValueAtTime(0.85, ctx.currentTime);
        source.connect(gainNode);
        gainNode.connect(ctx.destination);

        this.activeSourceNode = source;
        source.start();
        return;
      }

      const audioEl = new Audio(fileUrl);
      audioEl.volume = 0.85;
      this.activeStreamingAudio = audioEl;
      await audioEl.play();
    } catch {
      this.playSynthesizedChime(528);
    }
  }

  /**
   * HTML5 Audio streaming pipeline for long-form sessions (Yoga Nidra).
   * - Checks offline CacheStorage first for instant 0ms local playback.
   * - Falls back to progressive HTTP Range streaming with < 1s startup.
   * - Emits duration metadata, live progress, play/pause, and strict ended lifecycle events.
   * - Enforces single active instance and ignores aborted/stale requests.
   */
  public async playStreamingAudio(
    fileUrl: string,
    settings?: AppSettings,
    callbacksOrOnStarted?: StreamingAudioCallbacks | (() => void),
    initialOffsetSeconds: number = 0
  ): Promise<void> {
    const callbacks: StreamingAudioCallbacks =
      typeof callbacksOrOnStarted === 'function'
        ? { onPlaybackStarted: callbacksOrOnStarted }
        : callbacksOrOnStarted || {};

    // Synchronously stop any active playback
    this.stop();

    const requestId = ++this.currentPlayId;

    try {
      let resolvedSrc = fileUrl;

      // 1. Check if the audio track is cached offline in CacheStorage
      try {
        const cachedBlobUrl = await getCachedAudioBlobUrl(fileUrl);
        // Abort if another play or stop request occurred while waiting for cache
        if (requestId !== this.currentPlayId) {
          if (cachedBlobUrl) URL.revokeObjectURL(cachedBlobUrl);
          return;
        }

        if (cachedBlobUrl) {
          resolvedSrc = cachedBlobUrl;
          this.activeBlobUrl = cachedBlobUrl;
        }
      } catch {
        // Fall back to direct fileUrl stream
      }

      if (requestId !== this.currentPlayId) {
        return;
      }

      // 2. Instantiate and configure managed HTML5 Audio element
      const audio = new Audio();
      audio.preload = 'auto';
      audio.src = resolvedSrc;
      audio.volume = 0.9;
      audio.muted = this.isMuted || !!settings?.muteAllAudio;

      let pendingSeekApplied = false;
      let startedNotified = false;

      const emitMetadata = () => {
        if (requestId !== this.currentPlayId) return;
        const dur = audio.duration;
        if (Number.isFinite(dur) && dur > 0) {
          if (
            !pendingSeekApplied &&
            initialOffsetSeconds > 0 &&
            initialOffsetSeconds < dur - 1
          ) {
            pendingSeekApplied = true;
            try {
              audio.currentTime = initialOffsetSeconds;
            } catch {
              // Ignore seek errors on unbuffered streams
            }
          }
          callbacks.onMetadata?.(dur);
        }
      };

      const notifyStartedOnce = () => {
        if (requestId !== this.currentPlayId || startedNotified) return;
        startedNotified = true;
        callbacks.onPlaybackStarted?.();
      };

      audio.addEventListener('loadedmetadata', emitMetadata);
      audio.addEventListener('durationchange', emitMetadata);

      audio.addEventListener('timeupdate', () => {
        if (requestId !== this.currentPlayId) return;
        const dur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0;
        callbacks.onProgress?.(audio.currentTime || 0, dur);
      });

      audio.addEventListener('play', () => {
        if (requestId !== this.currentPlayId) return;
        callbacks.onPlayStateChange?.(true);
      });

      audio.addEventListener('playing', () => {
        if (requestId !== this.currentPlayId) return;
        callbacks.onPlayStateChange?.(true);
        notifyStartedOnce();
      });

      audio.addEventListener('pause', () => {
        if (requestId !== this.currentPlayId) return;
        if (!audio.ended) {
          callbacks.onPlayStateChange?.(false);
        }
      });

      audio.addEventListener('ended', () => {
        if (requestId !== this.currentPlayId) return;
        callbacks.onPlayStateChange?.(false);
        callbacks.onEnded?.();
      });

      // Buffer priority: If live playback stalls/buffers, deprioritize background caching
      audio.addEventListener('waiting', () => {
        if (requestId !== this.currentPlayId) return;
        backgroundAudioCache.pauseOrCancel(fileUrl);
      });

      audio.addEventListener('error', () => {
        if (requestId !== this.currentPlayId) return;
        if (!audio.getAttribute('src')) return;
        callbacks.onPlayStateChange?.(false);
        callbacks.onError?.('Unable to stream or decode audio file.');
      });

      this.activeStreamingAudio = audio;

      // 3. Start playback
      await audio.play();

      if (requestId === this.currentPlayId) {
        emitMetadata();
        notifyStartedOnce();
      }
    } catch (err: unknown) {
      if (requestId !== this.currentPlayId) return;
      if (err instanceof Error && err.name === 'AbortError') {
        // Play request was superseded or aborted by user
        return;
      }
      if (err instanceof Error && err.name === 'NotAllowedError') {
        callbacks.onPlayStateChange?.(false);
        callbacks.onAutoplayBlocked?.();
        return;
      }
      console.warn('[WebAudioPlayer] Streaming audio failed to start:', err);
      callbacks.onPlayStateChange?.(false);
      callbacks.onError?.('Unable to start guided audio.');
    }
  }

  public getStreamingPlaybackState(): {
    currentTime: number;
    duration: number;
    paused: boolean;
    ended: boolean;
    hasError: boolean;
  } | null {
    const audio = this.activeStreamingAudio;
    if (!audio || !audio.getAttribute('src')) return null;
    return {
      currentTime: audio.currentTime || 0,
      duration: Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0,
      paused: audio.paused,
      ended: audio.ended,
      hasError: !!audio.error,
    };
  }

  public pauseStreamingAudio(): void {
    if (this.activeStreamingAudio) {
      try {
        this.activeStreamingAudio.pause();
      } catch {
        // Ignore
      }
    }
  }

  public resetStreamingAudio(): void {
    if (this.activeStreamingAudio) {
      try {
        this.activeStreamingAudio.pause();
        this.activeStreamingAudio.currentTime = 0;
      } catch {
        // Ignore
      }
    }
  }

  public async resumeStreamingAudio(): Promise<boolean> {
    const audio = this.activeStreamingAudio;
    if (!audio || !audio.getAttribute('src') || audio.error) {
      return false;
    }
    if (!audio.paused && !audio.ended) {
      return true;
    }
    try {
      await audio.play();
      return true;
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') return false;
      console.warn('[WebAudioPlayer] Streaming resume failed:', err);
      return false;
    }
  }
}

export const webAudioPlayer = new WebAudioPlayer();
