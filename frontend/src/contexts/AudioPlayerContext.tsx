import React, { createContext, useContext, useState, useRef, useEffect } from 'react';
import apiClient from '../utils/axios';

interface Chapter {
  _id: string;
  title: string;
  audioUrl: string;
  duration: number;
  order: number;
}

interface AudioPlayerContextType {
  currentAudiobook: any;
  currentChapters: Chapter[];
  currentChapterIndex: number;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  playbackRate: number;
  play: (audiobook: any) => void;
  playAudiobook: (audiobook: string) => void;
  playChapter: (audiobookId: string, chapterIndex: number) => void;
  pause: () => void;
  stop: () => void;
  togglePlay: () => void;
  seek: (time: number) => void;
  setVolume: (volume: number) => void;
  setPlaybackRate: (rate: number) => void;
  skipForward: () => void;
  skipBackward: () => void;
  nextChapter: () => void;
  previousChapter: () => void;
  reloadCurrentAudiobook: () => Promise<void>;
}

const AudioPlayerContext = createContext<AudioPlayerContextType | undefined>(undefined);

export const AudioPlayerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [currentAudiobook, setCurrentAudiobook] = useState<any>(null);
  const [currentChapters, setCurrentChapters] = useState<Chapter[]>([]);
  const [currentChapterIndex, setCurrentChapterIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(1);
  const [playbackRate, setPlaybackRateState] = useState(1);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleTimeUpdate = () => {
      if (!isNaN(audio.currentTime)) {
        setCurrentTime(audio.currentTime);
      }
    };

    const handleLoadedMetadata = () => {
      if (!isNaN(audio.duration) && isFinite(audio.duration)) {
        setDuration(audio.duration);
      }
    };

    const handleEnded = () => {
      setIsPlaying(false);
      // Auto play next chapter if available
      if (currentChapterIndex < currentChapters.length - 1) {
        nextChapter();
      }
    };

    const handleError = (e: Event) => {
      console.error('❌ Audio error:', e);
      const error = audio.error;
      if (error) {
        console.error('Audio error details:', {
          code: error.code,
          message: error.message,
          MEDIA_ERR_ABORTED: error.code === 1,
          MEDIA_ERR_NETWORK: error.code === 2,
          MEDIA_ERR_DECODE: error.code === 3,
          MEDIA_ERR_SRC_NOT_SUPPORTED: error.code === 4
        });
      }
      setIsPlaying(false);
    };

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('error', handleError);

    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('error', handleError);
    };
  }, [currentChapterIndex, currentChapters.length]);

  const playAudiobook = async (audiobookId: string) => {
    try {
      const response = await apiClient.get(`/audiobooks/${audiobookId}`);
      if (response.data.success) {
        const audiobook = response.data.data.audiobook;
        console.log('📚 Loading audiobook:', audiobook);
        console.log('📖 Chapters:', audiobook.chapters);

        setCurrentChapters(audiobook.chapters || []);
        setCurrentChapterIndex(0);
        await play(audiobook, 0);
      }
    } catch (error) {
      console.error('Error loading audiobook:', error);
    }
  };

  const playChapter = async (audiobookId: string, chapterIndex: number) => {
    try {
      console.log('🎯 playChapter called:', { audiobookId, chapterIndex });

      // If same audiobook, just change chapter
      if (currentAudiobook?._id === audiobookId) {
        console.log('🎵 Playing chapter', chapterIndex + 1, 'of same audiobook');
        setCurrentChapterIndex(chapterIndex);
        await loadChapter(chapterIndex);
      } else {
        // Load audiobook first, then play specific chapter
        const response = await apiClient.get(`/audiobooks/${audiobookId}`);
        if (response.data.success) {
          const audiobook = response.data.data.audiobook;
          setCurrentAudiobook(audiobook);
          setCurrentChapters(audiobook.chapters || []);
          setCurrentChapterIndex(chapterIndex);
          await play(audiobook, chapterIndex);
        }
      }
    } catch (error) {
      console.error('Error playing chapter:', error);
      alert('Không thể phát chapter này. Vui lòng thử lại!');
    }
  };

  // Load chapter với authentication token
  const loadChapter = async (chapterIndex: number) => {
    if (!audioRef.current || !currentAudiobook || !currentChapters.length) {
      console.error('❌ Missing required data:', {
        hasAudioRef: !!audioRef.current,
        hasAudiobook: !!currentAudiobook,
        chaptersCount: currentChapters.length
      });
      return;
    }

    const chapter = currentChapters[chapterIndex];
    if (!chapter) {
      console.error('❌ Chapter not found at index:', chapterIndex);
      return;
    }

    try {
      console.log('🎵 Loading chapter:', {
        index: chapterIndex + 1,
        total: currentChapters.length,
        title: chapter.title,
        audiobookId: currentAudiobook._id
      });

      // Get authenticated stream URL from backend
      const response = await apiClient.get(
        `/audiobooks/${currentAudiobook._id}/chapters/${chapterIndex}/stream`,
        {
          responseType: 'blob', // Important for audio streaming
          headers: {
            'Range': 'bytes=0-' // Request full file
          }
        }
      );

      // Create blob URL from response
      const blob = new Blob([response.data], { type: 'audio/mpeg' });
      const blobUrl = URL.createObjectURL(blob);

      // Clean up old blob URL
      if (audioRef.current.src.startsWith('blob:')) {
        URL.revokeObjectURL(audioRef.current.src);
      }

      audioRef.current.src = blobUrl;
      audioRef.current.load();

      console.log('Chapter audio loaded');

      await audioRef.current.play();
      setIsPlaying(true);
      console.log('Playing chapter', chapterIndex + 1);

    } catch (error: any) {
      console.error('❌ Load chapter error:', {
        chapterIndex,
        error: error.response?.data || error.message,
        status: error.response?.status
      });

      setIsPlaying(false);

      if (error.response?.status === 401) {
        alert('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại!');
        window.location.href = '/auth/login';
      } else if (error.response?.status === 403) {
        alert('Bạn không có quyền truy cập chapter này!');
      } else {
        alert('Không thể phát chapter này. Vui lòng thử lại!');
      }
    }
  };

  const play = async (audiobook: any, chapterIndex: number = 0) => {
    if (!audioRef.current) return;

    setCurrentAudiobook(audiobook);

    if (!audiobook.chapters || audiobook.chapters.length === 0) {
      // Fallback to demo audio if no chapters
      console.log('📻 No chapters, using demo audio');
      const baseUrl = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';
      audioRef.current.src = `${baseUrl}/api/audiobooks/${audiobook._id}/stream-demo`;
      audioRef.current.load();

      try {
        await audioRef.current.play();
        setIsPlaying(true);
      } catch (error) {
        console.error('❌ Play demo error:', error);
        setIsPlaying(false);
        alert('Không thể phát audio demo');
      }
    } else {
      setCurrentChapterIndex(chapterIndex);
      await loadChapter(chapterIndex);
    }
  };

  const pause = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      setIsPlaying(false);
    }
  };

  const stop = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;

      // Clean up blob URL
      if (audioRef.current.src.startsWith('blob:')) {
        URL.revokeObjectURL(audioRef.current.src);
      }

      audioRef.current.src = '';
    }
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setCurrentAudiobook(null);
    setCurrentChapters([]);
    setCurrentChapterIndex(0);
  };

  const togglePlay = () => {
    if (!audioRef.current) return;

    if (isPlaying) {
      pause();
    } else {
      audioRef.current.play().catch(console.error);
      setIsPlaying(true);
    }
  };

  const seek = (time: number) => {
    if (audioRef.current && !isNaN(time) && isFinite(time)) {
      audioRef.current.currentTime = time;
      setCurrentTime(time);
    }
  };

  const setVolume = (vol: number) => {
    if (audioRef.current && !isNaN(vol)) {
      audioRef.current.volume = Math.max(0, Math.min(1, vol));
      setVolumeState(vol);
    }
  };

  const setPlaybackRate = (rate: number) => {
    if (audioRef.current && !isNaN(rate)) {
      audioRef.current.playbackRate = rate;
      setPlaybackRateState(rate);
    }
  };

  const skipForward = () => {
    if (audioRef.current && !isNaN(duration)) {
      const newTime = Math.min(audioRef.current.currentTime + 15, duration);
      audioRef.current.currentTime = newTime;
    }
  };

  const skipBackward = () => {
    if (audioRef.current) {
      const newTime = Math.max(audioRef.current.currentTime - 15, 0);
      audioRef.current.currentTime = newTime;
    }
  };

  const nextChapter = async () => {
    if (currentChapterIndex < currentChapters.length - 1) {
      const newIndex = currentChapterIndex + 1;
      setCurrentChapterIndex(newIndex);
      await loadChapter(newIndex);
    }
  };

  const previousChapter = async () => {
    if (currentChapterIndex > 0) {
      const newIndex = currentChapterIndex - 1;
      setCurrentChapterIndex(newIndex);
      await loadChapter(newIndex);
    }
  };

  // THÊM: Function reload audiobook
  const reloadCurrentAudiobook = async () => {
    if (!currentAudiobook?._id) return;

    try {
      const response = await apiClient.get(`/audiobooks/${currentAudiobook._id}?t=${Date.now()}`);
      if (response.data.success) {
        const audiobook = response.data.data.audiobook;
        console.log('🔄 Reloaded audiobook:', audiobook.title);

        setCurrentAudiobook(audiobook);
        setCurrentChapters(audiobook.chapters || []);

        // Nếu đang play chapter cũ, reload nó
        if (currentChapterIndex < audiobook.chapters.length) {
          await loadChapter(currentChapterIndex);
        }
      }
    } catch (error) {
      console.error('Error reloading audiobook:', error);
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (audioRef.current?.src.startsWith('blob:')) {
        URL.revokeObjectURL(audioRef.current.src);
      }
    };
  }, []);

  return (
    <AudioPlayerContext.Provider
      value={{
        currentAudiobook,
        currentChapters,
        currentChapterIndex,
        isPlaying,
        currentTime,
        duration,
        volume,
        playbackRate,
        play,
        playAudiobook,
        playChapter,
        pause,
        stop,
        togglePlay,
        seek,
        setVolume,
        setPlaybackRate,
        skipForward,
        skipBackward,
        nextChapter,
        previousChapter,
        reloadCurrentAudiobook,
      }}
    >
      <audio
        ref={audioRef}
        preload="metadata"
      />
      {children}
    </AudioPlayerContext.Provider>
  );
};

export function useAudioPlayer() {
  const context = useContext(AudioPlayerContext);
  if (!context) {
    throw new Error('useAudioPlayer must be used within AudioPlayerProvider');
  }
  return context;
}
