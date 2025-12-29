import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Save, ArrowLeft, Upload } from 'lucide-react';
import apiClient from '../../utils/axios';
import { toast } from '../../utils/toast';

interface Chapter {
  _id?: string;
  title: string;
  duration: number;
  audioUrl?: string;
  order: number;
}

const EditBook = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [loading, setLoading] = useState(false);
  const [loadingData, setLoadingData] = useState(true);

  const [coverImage, setCoverImage] = useState<File | null>(null);
  const [coverImagePreview, setCoverImagePreview] = useState<string>('');
  const [existingCoverImage, setExistingCoverImage] = useState<string>('');

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    genre: '',
    price: 0,
    language: 'Vietnamese',
    narrator: '',
    publisher: '',
    isbn: '',
    publishedDate: '',
    isFree: false
  });

  const [chapters, setChapters] = useState<Chapter[]>([]);

  const genres = [
    'Fiction', 'Non-Fiction', 'Mystery', 'Thriller', 'Romance',
    'Science Fiction', 'Fantasy', 'Biography', 'History', 'Self-Help',
    'Business', 'Technology', 'Children', 'Young Adult', 'Poetry'
  ];

  useEffect(() => {
    loadAudiobook();
  }, [id]);

  const loadAudiobook = async () => {
    try {
      setLoadingData(true);
      const timestamp = Date.now();
      const response = await apiClient.get(`/audiobooks/${id}?_t=${timestamp}`);
      const book = response.data.data.audiobook;

      setFormData({
        title: book.title || '',
        description: book.description || '',
        genre: book.genre || '',
        price: book.price || 0,
        language: book.language || 'Vietnamese',
        narrator: book.narrator || '',
        publisher: book.publisher || '',
        isbn: book.isbn || '',
        publishedDate: book.publishedDate ? new Date(book.publishedDate).toISOString().split('T')[0] : '',
        isFree: book.isFree || false
      });

      if (book.coverImage) {
        setExistingCoverImage(book.coverImage);
      }

      if (book.chapters && book.chapters.length > 0) {
        setChapters(book.chapters);
      }
    } catch (error: any) {
      console.error('Failed to load audiobook:', error);
      toast.error(error.response?.data?.message || 'Failed to load audiobook');
      navigate('/author/books');
    } finally {
      setLoadingData(false);
    }
  };

  const handleCoverImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please select a valid image file');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image size must not exceed 5MB');
      return;
    }

    setCoverImage(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setCoverImagePreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const removeCoverImage = () => {
    setCoverImage(null);
    setCoverImagePreview('');
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;

    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData(prev => ({ ...prev, [name]: checked }));
    } else if (type === 'number') {
      setFormData(prev => ({ ...prev, [name]: parseFloat(value) || 0 }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const submitData = new FormData();

      if (coverImage) {
        submitData.append('coverImage', coverImage);
      }

      submitData.append('title', formData.title.trim());
      submitData.append('description', formData.description.trim());
      submitData.append('genre', formData.genre);
      submitData.append('language', formData.language);
      submitData.append('isFree', formData.isFree.toString());
      submitData.append('price', formData.isFree ? '0' : formData.price.toString());

      if (formData.narrator?.trim()) submitData.append('narrator', formData.narrator.trim());
      if (formData.publisher?.trim()) submitData.append('publisher', formData.publisher.trim());
      if (formData.isbn?.trim()) submitData.append('isbn', formData.isbn.trim());
      if (formData.publishedDate) submitData.append('publishedDate', formData.publishedDate);

      const response = await apiClient.put(`/audiobooks/${id}`, submitData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      const timestamp = Date.now();
      toast.success('Audiobook updated successfully!');

      navigate('/author/books', {
        state: {
          refresh: true,
          timestamp: timestamp,
          updated: true,
          message: 'Audiobook updated successfully!'
        }
      });
    } catch (error: any) {
      console.error('Update error:', error);
      toast.error(error.response?.data?.message || 'Failed to update audiobook');
    } finally {
      setLoading(false);
    }
  };

  const getTotalDuration = () => {
    return chapters.reduce((sum, ch) => sum + ch.duration, 0);
  };

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}m`;
  };

  if (loadingData) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  const apiUrl = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-6">
        <button
          onClick={() => navigate('/author/books')}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-900"
        >
          <ArrowLeft className="w-5 h-5" />
          Back to My Audiobooks
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Edit Audiobook</h1>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Cover Image</h2>

            <div className="flex items-start gap-6">
              <div className="flex-shrink-0">
                <div className="w-48 h-64 rounded-lg overflow-hidden bg-gray-100 border-2 border-gray-200">
                  {coverImagePreview ? (
                    <img src={coverImagePreview} alt="Cover preview" className="w-full h-full object-cover" />
                  ) : existingCoverImage ? (
                    <img src={`${apiUrl}${existingCoverImage}`} alt="Current cover" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <svg className="w-16 h-16 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex-1 space-y-3">
                {coverImagePreview ? (
                  <>
                    <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                      <p className="text-sm font-medium text-green-900 mb-1">✓ New cover image selected</p>
                      <p className="text-xs text-green-700">{coverImage?.name}</p>
                    </div>
                    <div className="flex gap-2">
                      <label className="flex-1 px-4 py-2 bg-purple-600 text-white text-center rounded-lg hover:bg-purple-700 cursor-pointer transition">
                        Change Image
                        <input type="file" accept="image/*" onChange={handleCoverImageChange} className="hidden" />
                      </label>
                      <button type="button" onClick={removeCoverImage} className="px-4 py-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition">
                        Remove
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <p className="text-sm text-gray-600">
                      {existingCoverImage ? 'Current cover image. Upload a new one to replace it.' : 'Upload a cover image for your audiobook'}
                    </p>
                    <label className="block">
                      <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-purple-500 cursor-pointer transition">
                        <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                        <p className="text-sm text-gray-600 mb-1">Click to upload or drag and drop</p>
                        <p className="text-xs text-gray-500">PNG, JPG, JPEG up to 5MB</p>
                      </div>
                      <input type="file" accept="image/*" onChange={handleCoverImageChange} className="hidden" />
                    </label>
                  </>
                )}
                <div className="text-xs text-gray-500 space-y-1">
                  <p>• Recommended size: 800x1200px (2:3 ratio)</p>
                  <p>• Maximum file size: 5MB</p>
                  <p>• Supported formats: JPG, PNG, JPEG</p>
                </div>
              </div>
            </div>
          </div>

          <div>
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Basic Information</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="title"
                  value={formData.title}
                  onChange={handleInputChange}
                  required
                  maxLength={255}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description <span className="text-red-500">*</span>
                </label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  required
                  rows={6}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Genre <span className="text-red-500">*</span>
                  </label>
                  <select
                    name="genre"
                    value={formData.genre}
                    onChange={handleInputChange}
                    required
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  >
                    <option value="">Select Genre</option>
                    {genres.map(genre => (
                      <option key={genre} value={genre}>{genre}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Language <span className="text-red-500">*</span>
                  </label>
                  <select
                    name="language"
                    value={formData.language}
                    onChange={handleInputChange}
                    required
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  >
                    <option value="Vietnamese">Vietnamese</option>
                    <option value="English">English</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Narrator (Optional)</label>
                <input
                  type="text"
                  name="narrator"
                  value={formData.narrator}
                  onChange={handleInputChange}
                  maxLength={255}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
                <p className="text-xs text-gray-500 mt-1">Author name is taken from your profile automatically</p>
              </div>
            </div>
          </div>

          <div>
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Pricing</h2>
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  name="isFree"
                  checked={formData.isFree}
                  onChange={handleInputChange}
                  className="w-5 h-5 text-purple-600 rounded focus:ring-2 focus:ring-purple-500"
                />
                <label className="text-sm font-medium text-gray-700">Make this audiobook free</label>
              </div>

              {!formData.isFree && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Price (VND) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    name="price"
                    value={formData.price}
                    onChange={handleInputChange}
                    required={!formData.isFree}
                    min="0"
                    step="1000"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  />
                </div>
              )}
            </div>
          </div>

          <div>
            <div className="mb-4">
              <h2 className="text-lg font-semibold text-gray-900">Audiobook Chapters</h2>
              <p className="text-sm text-gray-500 mt-1">
                Total Duration: {formatDuration(getTotalDuration())} • {chapters.length} chapter(s)
              </p>
              <div className="mt-2 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                <p className="text-xs text-amber-700 flex items-start gap-2">
                  <span className="text-base">ℹ️</span>
                  <span>Chapter information is read-only. Chapters cannot be modified in this view.</span>
                </p>
              </div>
            </div>

            <div className="space-y-3">
              {chapters.map((chapter, index) => (
                <div key={chapter._id || index} className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                  <div className="flex items-center gap-3">
                    <div className="flex-shrink-0 w-8 h-8 bg-gray-400 text-white rounded-full flex items-center justify-center font-semibold text-sm">
                      {index + 1}
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-gray-900">{chapter.title}</p>
                      <p className="text-sm text-gray-500">{chapter.duration} minutes</p>
                    </div>
                    {chapter.audioUrl && (
                      <div className="px-3 py-1 bg-green-100 text-green-700 text-xs rounded-full font-medium">
                        ✓ Audio Available
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Additional Information (Optional)</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Publisher</label>
                <input
                  type="text"
                  name="publisher"
                  value={formData.publisher}
                  onChange={handleInputChange}
                  maxLength={255}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">ISBN</label>
                <input
                  type="text"
                  name="isbn"
                  value={formData.isbn}
                  onChange={handleInputChange}
                  maxLength={50}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Published Date</label>
                <input
                  type="date"
                  name="publishedDate"
                  value={formData.publishedDate}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-6 border-t">
            <button
              type="button"
              onClick={() => navigate('/author/books')}
              className="px-6 py-3 border border-gray-300 rounded-lg font-medium text-gray-700 hover:bg-gray-50 transition"
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-3 bg-purple-600 text-white rounded-lg font-medium hover:bg-purple-700 disabled:opacity-50 transition flex items-center gap-2"
            >
              <Save className="w-5 h-5" />
              {loading ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditBook;