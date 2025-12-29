import React, { useState, useRef } from 'react';

// ==================== AUDIOBOOK FILTERS ====================
interface AudiobookFiltersProps {
  filters: {
    genre: string;
    isFree: string;
    sortBy: string;
  };
  onChange: (filters: Partial<{
    genre: string;
    isFree: string;
    sortBy: string;
  }>) => void;
}

export const AudiobookFilters: React.FC<AudiobookFiltersProps> = ({ filters, onChange }) => {
  const [isOpen, setIsOpen] = useState(false);

  const genres = [
    'Fiction', 'Non-Fiction', 'Mystery', 'Romance', 'Science Fiction',
    'Fantasy', 'Biography', 'History', 'Self-Help', 'Business'
  ];

  const sortOptions = [
    { value: 'createdAt', label: 'Newest First' },
    { value: 'title', label: 'Title (A-Z)' },
    { value: 'price_asc', label: 'Price (Low to High)' },
    { value: 'price_desc', label: 'Price (High to Low)' },
    { value: 'rating', label: 'Highest Rated' },
    { value: 'popular', label: 'Most Popular' }
  ];

  const handleReset = () => {
    onChange({ genre: '', isFree: '', sortBy: 'createdAt' });
  };

  const activeFiltersCount = [
    filters.genre,
    filters.isFree,
    filters.sortBy !== 'createdAt' ? filters.sortBy : null
  ].filter(Boolean).length;

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center space-x-2 px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
      >
        <svg className="w-5 h-5 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
        </svg>
        <span className="text-sm font-medium text-gray-700">Filters</span>
        {activeFiltersCount > 0 && (
          <span className="inline-flex items-center justify-center px-2 py-1 text-xs font-bold leading-none text-white bg-blue-600 rounded-full">
            {activeFiltersCount}
          </span>
        )}
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setIsOpen(false)}></div>
          <div className="absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-lg border border-gray-200 z-20">
            <div className="p-4">
              {/* Sort */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">Sort By</label>
                <select
                  value={filters.sortBy}
                  onChange={(e) => onChange({ sortBy: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {sortOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Type */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">Type</label>
                <div className="space-y-2">
                  <label className="flex items-center cursor-pointer">
                    <input
                      type="radio"
                      checked={filters.isFree === ''}
                      onChange={() => onChange({ isFree: '' })}
                      className="mr-2"
                    />
                    <span className="text-sm text-gray-700">All</span>
                  </label>
                  <label className="flex items-center cursor-pointer">
                    <input
                      type="radio"
                      checked={filters.isFree === 'true'}
                      onChange={() => onChange({ isFree: 'true' })}
                      className="mr-2"
                    />
                    <span className="text-sm text-gray-700">Free Only</span>
                  </label>
                  <label className="flex items-center cursor-pointer">
                    <input
                      type="radio"
                      checked={filters.isFree === 'false'}
                      onChange={() => onChange({ isFree: 'false' })}
                      className="mr-2"
                    />
                    <span className="text-sm text-gray-700">Premium Only</span>
                  </label>
                </div>
              </div>

              {/* Genre */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">Genre</label>
                <div className="max-h-48 overflow-y-auto space-y-2">
                  <label className="flex items-center cursor-pointer">
                    <input
                      type="radio"
                      checked={filters.genre === ''}
                      onChange={() => onChange({ genre: '' })}
                      className="mr-2"
                    />
                    <span className="text-sm text-gray-700">All Genres</span>
                  </label>
                  {genres.map((genre) => (
                    <label key={genre} className="flex items-center cursor-pointer">
                      <input
                        type="radio"
                        checked={filters.genre === genre}
                        onChange={() => onChange({ genre })}
                        className="mr-2"
                      />
                      <span className="text-sm text-gray-700">{genre}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Actions */}
              <div className="flex justify-between pt-4 border-t border-gray-200">
                <button
                  onClick={handleReset}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
                >
                  Reset
                </button>
                <button
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
                >
                  Apply
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

// ==================== AUDIOBOOK UPLOAD ====================
interface AudiobookUploadProps {
  coverImage: File | null;
  demoAudio: File | null;
  fullAudio: File | null;
  previews: {
    coverImage: string;
    demoAudio: string;
    fullAudio: string;
  };
  errors: { [key: string]: string };
  onFileChange: (name: string, file: File | null) => void;
  isEdit: boolean;
}

export const AudiobookUpload: React.FC<AudiobookUploadProps> = ({
  coverImage,
  demoAudio,
  fullAudio,
  previews,
  errors,
  onFileChange,
  isEdit
}) => {
  const coverImageRef = useRef<HTMLInputElement>(null);
  const demoAudioRef = useRef<HTMLInputElement>(null);
  const fullAudioRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>, name: string) => {
    const file = e.target.files?.[0] || null;
    onFileChange(name, file);
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h2 className="text-lg font-semibold text-gray-900 mb-4">Media Files</h2>

      <div className="space-y-6">
        {/* Cover Image */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Cover Image {!isEdit && <span className="text-red-500">*</span>}
          </label>
          <div className="flex items-start space-x-4">
            {previews.coverImage && (
              <div className="flex-shrink-0">
                <img
                  src={previews.coverImage}
                  alt="Cover preview"
                  className="w-32 h-32 object-cover rounded-lg border-2 border-gray-200"
                />
              </div>
            )}

            <div className="flex-1">
              <div
                onClick={() => coverImageRef.current?.click()}
                className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer hover:border-blue-500 transition-colors ${errors.coverImage ? 'border-red-500' : 'border-gray-300'
                  }`}
              >
                <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <p className="mt-2 text-sm text-gray-600">
                  {coverImage ? coverImage.name : 'Click to upload cover image'}
                </p>
                <p className="mt-1 text-xs text-gray-500">PNG, JPG, WEBP up to 5MB</p>
              </div>
              <input
                ref={coverImageRef}
                type="file"
                accept="image/jpeg,image/png,image/jpg,image/webp"
                onChange={(e) => handleFileSelect(e, 'coverImage')}
                className="hidden"
              />
              {errors.coverImage && (
                <p className="mt-1 text-sm text-red-600">{errors.coverImage}</p>
              )}
            </div>
          </div>
        </div>

        {/* Demo Audio */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Demo Audio (Optional)
          </label>
          <div
            onClick={() => demoAudioRef.current?.click()}
            className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center cursor-pointer hover:border-blue-500 transition-colors"
          >
            <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
            </svg>
            {demoAudio ? (
              <div className="mt-2">
                <p className="text-sm font-medium text-gray-900">{demoAudio.name}</p>
                <p className="text-xs text-gray-500">{formatFileSize(demoAudio.size)}</p>
              </div>
            ) : previews.demoAudio ? (
              <div className="mt-2">
                <p className="text-sm text-gray-600">Current demo audio uploaded</p>
                <p className="text-xs text-gray-500">Click to replace</p>
              </div>
            ) : (
              <div className="mt-2">
                <p className="text-sm text-gray-600">Click to upload demo audio</p>
                <p className="text-xs text-gray-500">MP3, WAV, OGG up to 500MB</p>
              </div>
            )}
          </div>
          <input
            ref={demoAudioRef}
            type="file"
            accept="audio/mpeg,audio/mp3,audio/wav,audio/ogg,audio/m4a"
            onChange={(e) => handleFileSelect(e, 'demoAudio')}
            className="hidden"
          />
        </div>

        {/* Full Audio */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Full Audio {!isEdit && <span className="text-red-500">*</span>}
          </label>
          <div
            onClick={() => fullAudioRef.current?.click()}
            className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer hover:border-blue-500 transition-colors ${errors.fullAudio ? 'border-red-500' : 'border-gray-300'
              }`}
          >
            <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
            </svg>
            {fullAudio ? (
              <div className="mt-2">
                <p className="text-sm font-medium text-gray-900">{fullAudio.name}</p>
                <p className="text-xs text-gray-500">{formatFileSize(fullAudio.size)}</p>
              </div>
            ) : previews.fullAudio ? (
              <div className="mt-2">
                <p className="text-sm text-gray-600">Current full audio uploaded</p>
                <p className="text-xs text-gray-500">Click to replace</p>
              </div>
            ) : (
              <div className="mt-2">
                <p className="text-sm text-gray-600">Click to upload full audio</p>
                <p className="text-xs text-gray-500">MP3, WAV, OGG up to 500MB</p>
              </div>
            )}
          </div>
          <input
            ref={fullAudioRef}
            type="file"
            accept="audio/mpeg,audio/mp3,audio/wav,audio/ogg,audio/m4a"
            onChange={(e) => handleFileSelect(e, 'fullAudio')}
            className="hidden"
          />
          {errors.fullAudio && (
            <p className="mt-1 text-sm text-red-600">{errors.fullAudio}</p>
          )}
        </div>

        {/* Upload Tips */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex">
            <svg className="h-5 w-5 text-blue-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-blue-800">Upload Tips</h3>
              <ul className="mt-2 text-sm text-blue-700 list-disc list-inside space-y-1">
                <li>Cover image should be at least 500x500 pixels</li>
                <li>Demo audio is optional but recommended (30-60 seconds preview)</li>
                <li>Full audio must be high quality MP3, WAV, or OGG format</li>
                <li>Large files may take several minutes to upload</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ==================== AUDIOBOOK REVIEW MODAL ====================
interface AudiobookReviewModalProps {
  isOpen: boolean;
  audiobook: any | null;
  onApprove: (id: string, note?: string) => void;
  onReject: (id: string, reason: string) => void;
  onClose: () => void;
}

export const AudiobookReviewModal: React.FC<AudiobookReviewModalProps> = ({
  isOpen,
  audiobook,
  onApprove,
  onReject,
  onClose
}) => {
  const [action, setAction] = useState<'approve' | 'reject' | null>(null);
  const [note, setNote] = useState('');
  const [reason, setReason] = useState('');

  if (!isOpen || !audiobook) return null;

  const handleApprove = () => {
    onApprove(audiobook._id, note);
    setNote('');
    setAction(null);
  };

  const handleReject = () => {
    if (!reason.trim()) {
      alert('Please provide a reason for rejection');
      return;
    }
    onReject(audiobook._id, reason);
    setReason('');
    setAction(null);
  };

  const getImageUrl = (imagePath: string) => {
    if (!imagePath) return 'https://via.placeholder.com/96x96?text=No+Image';
    if (imagePath.startsWith('http')) return imagePath;

    const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
    const cleanPath = imagePath.replace(/^\/+/, '');
    return `${API_URL.replace('/api', '')}/${cleanPath}`;
  };

  return (
    <>
      <div className="fixed inset-0 bg-black bg-opacity-50 z-40" onClick={onClose} />

      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">Review Audiobook</h3>
              <button
                onClick={onClose}
                className="text-gray-400 hover:text-gray-600"
              >
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>

          <div className="p-6 space-y-6">
            <div className="flex items-start space-x-4">
              <img
                src={getImageUrl(audiobook.coverImage)}
                alt={audiobook.title}
                className="w-24 h-24 rounded object-cover"
                onError={(e) => {
                  const target = e.target as HTMLImageElement;
                  target.src = 'https://via.placeholder.com/96x96?text=No+Image';
                }}
              />
              <div className="flex-1">
                <h4 className="text-lg font-medium text-gray-900">{audiobook.title}</h4>
                <p className="text-sm text-gray-600">by {audiobook.author}</p>
                <p className="text-sm text-gray-500 mt-1">{audiobook.genre} • {audiobook.language}</p>
              </div>
            </div>

            <div>
              <h5 className="text-sm font-medium text-gray-700 mb-2">Description</h5>
              <p className="text-sm text-gray-600">{audiobook.description}</p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <h5 className="text-sm font-medium text-gray-700">Price</h5>
                <p className="text-sm text-gray-900">{audiobook.isFree ? 'Free' : `${audiobook.price.toLocaleString('vi-VN')}₫`}</p>
              </div>
              <div>
                <h5 className="text-sm font-medium text-gray-700">Duration</h5>
                <p className="text-sm text-gray-900">{audiobook.duration ? `${Math.floor(audiobook.duration / 60)} minutes` : 'N/A'}</p>
              </div>
            </div>

            {!action && (
              <div className="flex space-x-4 pt-4">
                <button
                  onClick={() => setAction('approve')}
                  className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                >
                  Approve
                </button>
                <button
                  onClick={() => setAction('reject')}
                  className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
                >
                  Reject
                </button>
              </div>
            )}

            {action === 'approve' && (
              <div className="space-y-4 pt-4 border-t border-gray-200">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Approval Note (Optional)
                  </label>
                  <textarea
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                    placeholder="Add any notes for the author..."
                  />
                </div>
                <div className="flex space-x-4">
                  <button
                    onClick={() => setAction(null)}
                    className="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleApprove}
                    className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                  >
                    Confirm Approval
                  </button>
                </div>
              </div>
            )}

            {action === 'reject' && (
              <div className="space-y-4 pt-4 border-t border-gray-200">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Rejection Reason <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    rows={4}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                    placeholder="Please provide a detailed reason for rejection..."
                    required
                  />
                </div>
                <div className="flex space-x-4">
                  <button
                    onClick={() => setAction(null)}
                    className="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleReject}
                    className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
                  >
                    Confirm Rejection
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
};


