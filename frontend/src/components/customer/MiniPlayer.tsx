import React from 'react';
import { Play, Pause, SkipBack, SkipForward, Volume2, VolumeX, X, Maximize2, List } from 'lucide-react';
import { useAudioPlayer } from '../../contexts/AudioPlayerContext';
import { useNavigate } from 'react-router-dom';

const MiniPlayer: React.FC = () => {
  const {
    currentAudiobook,
    currentChapters,
    currentChapterIndex,
    isPlaying,
    currentTime,
    duration,
    volume,
    togglePlay,
    seek,
    setVolume,
    skipForward,
    skipBackward,
    stop,
    playChapter,
  } = useAudioPlayer();

  const navigate = useNavigate();
  const [isMuted, setIsMuted] = React.useState(false);
  const [showVolume, setShowVolume] = React.useState(false);
  const [showQueue, setShowQueue] = React.useState(false);

  if (!currentAudiobook) return null;

  const formatTime = (seconds: number) => {
    if (isNaN(seconds) || !isFinite(seconds)) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}m`;
  };

  const handleToggleMute = () => {
    if (isMuted) {
      setVolume(1);
      setIsMuted(false);
    } else {
      setVolume(0);
      setIsMuted(true);
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const vol = parseFloat(e.target.value);
    setVolume(vol);
    setIsMuted(vol === 0);
  };

  const handleClose = (e: React.MouseEvent) => {
    e.stopPropagation();
    stop();
  };

  const handleExpand = () => {
    navigate(`/player/${currentAudiobook._id}`);
  };

  const handleChapterClick = (chapterIndex: number) => {
    if (currentAudiobook?._id) {
      playChapter(currentAudiobook._id, chapterIndex);
    }
  };

  const baseUrl = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

  return (
    <>
      {/* Main Mini Player */}
      <div className="fixed bottom-0 left-0 right-0 bg-gradient-to-r from-white via-blue-50 to-sky-50 border-t border-slate-200 shadow-2xl z-50">
        {/* Progress Bar */}
        <div className="relative h-1 bg-slate-200 cursor-pointer group">
          <div
            className="absolute h-full bg-blue-500 transition-all pointer-events-none"
            style={{ width: `${duration > 0 ? (currentTime / duration) * 100 : 0}%` }}
          />
          <input
            type="range"
            min="0"
            max={duration || 0}
            value={currentTime || 0}
            onChange={(e) => seek(parseFloat(e.target.value))}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          />
        </div>

        <div className="px-4 py-3">
          <div className="max-w-7xl mx-auto grid grid-cols-[1fr_auto_1fr] items-center gap-4">
            {/* Left: Album Art & Info */}
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={`${baseUrl}${currentAudiobook.coverImage}`}
                alt={currentAudiobook.title}
                className="w-14 h-14 rounded-lg object-cover flex-shrink-0 shadow-lg cursor-pointer hover:opacity-80 transition"
                onClick={() => navigate(`/audiobook/${currentAudiobook._id}`)}
                onError={(e) => {
                  e.currentTarget.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="56" height="56"%3E%3Crect width="56" height="56" fill="%234f46e5"/%3E%3C/svg%3E';
                }}
              />
              <div className="min-w-0 flex-1 cursor-pointer hover:opacity-80 transition" onClick={() => navigate(`/audiobook/${currentAudiobook._id}`)}>
                <h3 className="text-slate-800 font-semibold truncate text-sm">{currentAudiobook.title}</h3>
                <p className="text-slate-600 text-xs truncate">{currentAudiobook.author}</p>
                {/*  Show current chapter */}
                {currentChapters.length > 0 && (
                  <p className="text-slate-500 text-xs truncate">
                    Chapter {currentChapterIndex + 1}/{currentChapters.length}: {currentChapters[currentChapterIndex]?.title}
                  </p>
                )}
              </div>
            </div>

            {/* Center: Controls */}
            <div className="flex flex-col items-center gap-2">
              <div className="flex items-center gap-4">
                <button
                  onClick={skipBackward}
                  className="p-2 text-slate-600 hover:text-slate-800 transition hover:scale-110"
                  title="Lùi 15s"
                >
                  <SkipBack className="w-5 h-5" />
                </button>

                <button
                  onClick={togglePlay}
                  className="w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center text-white hover:scale-110 transition shadow-lg"
                >
                  {isPlaying ? (
                    <Pause className="w-6 h-6" fill="currentColor" />
                  ) : (
                    <Play className="w-6 h-6 ml-1" fill="currentColor" />
                  )}
                </button>

                <button
                  onClick={skipForward}
                  className="p-2 text-slate-600 hover:text-slate-800 transition hover:scale-110"
                  title="Tua 15s"
                >
                  <SkipForward className="w-5 h-5" />
                </button>
              </div>

              {/* Time Display */}
              <div className="text-slate-700 text-xs font-medium tabular-nums">
                {formatTime(currentTime)} / {formatTime(duration)}
              </div>
            </div>

            {/* Right: Additional Controls */}
            <div className="flex items-center justify-end gap-2">
              {/* Queue Button */}
              <button
                onClick={() => setShowQueue(!showQueue)}
                className={`p-2 transition hover:bg-blue-100 rounded-lg ${showQueue ? 'text-slate-800 bg-blue-100' : 'text-slate-600 hover:text-slate-800'}`}
                title="Danh sách chờ"
              >
                <List className="w-5 h-5" />
              </button>

              {/* Volume Control */}
              <div
                className="relative"
                onMouseEnter={() => setShowVolume(true)}
                onMouseLeave={() => setShowVolume(false)}
              >
                <button
                  onClick={handleToggleMute}
                  className="p-2 text-slate-600 hover:text-slate-800 transition hover:bg-blue-100 rounded-lg"
                  title={isMuted ? "Bật âm thanh" : "Tắt âm thanh"}
                >
                  {isMuted || volume === 0 ? (
                    <VolumeX className="w-5 h-5" />
                  ) : (
                    <Volume2 className="w-5 h-5" />
                  )}
                </button>

                {/* Volume Slider */}
                {showVolume && (
                  <div className="absolute bottom-full right-0 mb-2 bg-white border border-slate-200 rounded-lg p-3 shadow-xl">
                    <div className="flex flex-col items-center">
                      <input
                        type="range"
                        min="0"
                        max="1"
                        step="0.01"
                        value={isMuted ? 0 : volume}
                        onChange={handleVolumeChange}
                        className="volume-slider"
                      />
                      <span className="text-slate-800 text-xs font-medium mt-2">
                        {Math.round((isMuted ? 0 : volume) * 100)}%
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Expand Button */}
              <button
                onClick={handleExpand}
                className="p-2 text-slate-600 hover:text-slate-800 transition hover:bg-blue-100 rounded-lg"
                title="Mở rộng"
              >
                <Maximize2 className="w-5 h-5" />
              </button>

              {/* Close Button */}
              <button
                onClick={handleClose}
                className="p-2 text-slate-600 hover:text-rose-500 transition hover:bg-blue-100 rounded-lg"
                title="Đóng"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Queue Panel - Right Side */}
      {showQueue && (
        <>
          {/* Overlay */}
          <div
            className="fixed inset-0 bg-black/50 z-40 bottom-24"
            onClick={() => setShowQueue(false)}
          />

          {/* Queue Panel */}
          <div className="fixed right-0 top-0 bottom-24 w-80 bg-gradient-to-b from-white via-blue-50 to-sky-50 border-l border-slate-200 shadow-2xl z-50 animate-slide-in-right overflow-hidden flex flex-col">
            {/* Header */}
            <div className="p-4 border-b border-slate-200 flex items-center justify-between flex-shrink-0">
              <h3 className="text-slate-800 font-semibold text-lg">Danh sách chờ</h3>
              <button
                onClick={() => setShowQueue(false)}
                className="p-2 text-slate-600 hover:text-slate-800 transition hover:bg-blue-100 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Currently Playing */}
            {currentAudiobook && (
              <div className="p-4 border-b border-slate-200 flex-shrink-0">
                <p className="text-slate-600 text-xs mb-2 uppercase tracking-wider">Đang phát</p>
                <div className="flex items-center gap-3">
                  <img
                    src={`${baseUrl}${currentAudiobook.coverImage}`}
                    alt={currentAudiobook.title}
                    className="w-12 h-12 rounded-lg object-cover flex-shrink-0"
                    onError={(e) => {
                      e.currentTarget.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="48" height="48"%3E%3Crect width="48" height="48" fill="%234f46e5"/%3E%3C/svg%3E';
                    }}
                  />
                  <div className="flex-1 min-w-0">
                    <h4 className="text-slate-800 font-medium text-sm truncate">{currentAudiobook.title}</h4>
                    <p className="text-slate-600 text-xs truncate">{currentAudiobook.author}</p>
                  </div>
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
                      <Play className="w-4 h-4 text-blue-600" fill="currentColor" />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Chapters List */}
            <div className="flex-1 overflow-y-auto">
              <div className="p-4">
                <p className="text-slate-600 text-xs mb-3 uppercase tracking-wider">
                  Các chương ({currentChapters.length})
                </p>

                {currentChapters.length === 0 ? (
                  <div className="text-center py-12">
                    <List className="w-12 h-12 text-slate-400 mx-auto mb-3" />
                    <p className="text-slate-600 text-sm mb-2">Chưa có chương nào</p>
                    <p className="text-slate-500 text-xs">Chọn audiobook để xem các chương</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {currentChapters.map((chapter, index) => (
                      <div
                        key={chapter._id}
                        className={`flex items-center gap-3 p-3 rounded-lg transition group cursor-pointer ${index === currentChapterIndex
                            ? 'bg-blue-100 border border-blue-300'
                            : 'hover:bg-blue-50'
                          }`}
                        onClick={() => handleChapterClick(index)} 
                      >
                        <span className={`text-sm w-6 flex-shrink-0 ${index === currentChapterIndex ? 'text-blue-600 font-bold' : 'text-slate-500'
                          }`}>
                          {index + 1}
                        </span>

                        <div className="flex-1 min-w-0">
                          <h4 className={`text-sm truncate font-medium ${index === currentChapterIndex ? 'text-blue-700' : 'text-slate-800'
                            }`}>
                            {chapter.title}
                          </h4>
                          <p className="text-slate-500 text-xs">
                            {formatDuration(chapter.duration)}
                          </p>
                        </div>

                        <button
                          className={`transition p-1.5 rounded ${index === currentChapterIndex
                              ? 'bg-blue-600 text-white'
                              : 'opacity-0 group-hover:opacity-100 hover:bg-blue-100'
                            }`}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleChapterClick(index);
                          }}
                        >
                          <Play className="w-4 h-4 text-blue-600" fill="currentColor" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}

      <style>{`
        @keyframes slide-in-right {
          from {
            transform: translateX(100%);
          }
          to {
            transform: translateX(0);
          }
        }

        .animate-slide-in-right {
          animation: slide-in-right 0.3s ease-out;
        }

        .volume-slider {
          writing-mode: bt-lr;
          -webkit-appearance: slider-vertical;
          width: 8px;
          height: 100px;
          padding: 0;
          margin: 0;
        }

        .volume-slider::-webkit-slider-thumb {
          -webkit-appearance: none;
          appearance: none;
          width: 16px;
          height: 16px;
          border-radius: 50%;
          background: #2563eb;
          cursor: pointer;
        }

        .volume-slider::-moz-range-thumb {
          width: 16px;
          height: 16px;
          border-radius: 50%;
          background: #2563eb;
          cursor: pointer;
          border: none;
        }
      `}</style>
    </>
  );
};

export default MiniPlayer;