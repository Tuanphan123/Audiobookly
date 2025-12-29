import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, Save, ArrowLeft, X, Plus, Trash2, CheckCircle, Clock } from 'lucide-react';
import apiClient from '../../utils/axios';

interface Chapter {
    id: string;
    title: string;
    duration: number;
    file?: File;
    order: number;
}

const CreateAudiobookWithStatus = () => {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [uploadStatus, setUploadStatus] = useState('');
    const [showSuccessModal, setShowSuccessModal] = useState(false);
    const [createdAudiobookId, setCreatedAudiobookId] = useState<string>('');

    const [formData, setFormData] = useState({
        title: '',
        description: '',
        genre: '',
        price: 0,
        language: 'Vietnamese',
        narrator: '',
        duration: 0,
        publisher: '',
        isbn: '',
        publishedDate: '',
        isFree: false
    });

    const [files, setFiles] = useState<{
        coverImage?: File;
        demoAudio?: File;
    }>({});

    const [chapters, setChapters] = useState<Chapter[]>([
        { id: '1', title: 'Chapter 1', duration: 0, order: 1 }
    ]);

    const [imagePreviews, setImagePreviews] = useState<{
        coverImage?: string;
    }>({});

    const genres = [
        'Fiction', 'Non-Fiction', 'Mystery', 'Thriller', 'Romance',
        'Science Fiction', 'Fantasy', 'Biography', 'History', 'Self-Help',
        'Business', 'Technology', 'Children', 'Young Adult', 'Poetry'
    ];

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target;

        if (name === 'price') {
            setFormData(prev => ({ ...prev, price: parseFloat(value) || 0 }));
            return;
        }

        if (type === 'checkbox') {
            const checked = (e.target as HTMLInputElement).checked;
            setFormData(prev => ({ ...prev, [name]: checked }));
        } else if (type === 'number') {
            setFormData(prev => ({ ...prev, [name]: parseFloat(value) || 0 }));
        } else {
            setFormData(prev => ({ ...prev, [name]: value }));
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, fileType: 'coverImage' | 'demoAudio') => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (fileType === 'coverImage') {
            if (!file.type.startsWith('image/')) {
                alert('Please select a valid image file');
                return;
            }
            if (file.size > 5 * 1024 * 1024) {
                alert('Image size must not exceed 5MB');
                return;
            }

            const reader = new FileReader();
            reader.onloadend = () => {
                setImagePreviews(prev => ({ ...prev, coverImage: reader.result as string }));
            };
            reader.readAsDataURL(file);
        } else {
            if (!file.type.startsWith('audio/') && !file.name.endsWith('.m4b')) {
                alert('Please select a valid audio file');
                return;
            }
            if (file.size > 500 * 1024 * 1024) {
                alert('Audio file size must not exceed 500MB');
                return;
            }
        }

        setFiles(prev => ({ ...prev, [fileType]: file }));
    };

    const removeFile = (fileType: 'coverImage' | 'demoAudio') => {
        setFiles(prev => {
            const updated = { ...prev };
            delete updated[fileType];
            return updated;
        });

        if (fileType === 'coverImage') {
            setImagePreviews(prev => {
                const updated = { ...prev };
                delete updated.coverImage;
                return updated;
            });
        }
    };

    const addChapter = () => {
        const newOrder = chapters.length + 1;
        const newChapter: Chapter = {
            id: Date.now().toString(),
            title: `Chapter ${newOrder}`,
            duration: 0,
            order: newOrder
        };
        setChapters([...chapters, newChapter]);
    };

    const removeChapter = (id: string) => {
        if (chapters.length === 1) {
            alert('Must have at least one chapter');
            return;
        }
        setChapters(chapters.filter(ch => ch.id !== id).map((ch, index) => ({
            ...ch,
            order: index + 1
        })));
    };

    const updateChapterTitle = (id: string, title: string) => {
        setChapters(chapters.map(ch =>
            ch.id === id ? { ...ch, title } : ch
        ));
    };

    const updateChapterFile = (id: string, file: File) => {
        if (!file.type.startsWith('audio/') && !file.name.endsWith('.m4b')) {
            alert('Please select a valid audio file');
            return;
        }
        if (file.size > 500 * 1024 * 1024) {
            alert('Audio file size must not exceed 500MB');
            return;
        }

        const audio = new Audio();
        audio.src = URL.createObjectURL(file);
        audio.onloadedmetadata = () => {
            const durationInMinutes = Math.ceil(audio.duration / 60);
            setChapters(chapters.map(ch =>
                ch.id === id ? { ...ch, file, duration: durationInMinutes } : ch
            ));
            URL.revokeObjectURL(audio.src);
        };
    };

    const removeChapterFile = (id: string) => {
        setChapters(chapters.map(ch =>
            ch.id === id ? { ...ch, file: undefined, duration: 0 } : ch
        ));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setUploadStatus('Validating...');

        // Validation
        if (!formData.title.trim()) {
            setLoading(false);
            return alert('Title is required');
        }
        if (!formData.description.trim()) {
            setLoading(false);
            return alert('Description is required');
        }
        if (!formData.genre) {
            setLoading(false);
            return alert('Genre is required');
        }
        if (!formData.isFree && formData.price <= 0) {
            setLoading(false);
            return alert('Price must be greater than 0 for paid audiobooks');
        }
        if (!files.coverImage) {
            setLoading(false);
            return alert('Cover image is required');
        }

        const chaptersWithFiles = chapters.filter(ch => ch.file);
        if (chaptersWithFiles.length === 0) {
            setLoading(false);
            return alert('At least one chapter with audio file is required');
        }

        const chaptersWithoutFiles = chapters.filter(ch => !ch.file);
        if (chaptersWithoutFiles.length > 0) {
            setLoading(false);
            return alert('Please add audio files for all chapters or remove empty chapters');
        }

        try {
            setUploadStatus('Preparing data...');

            const formDataToSend = new FormData();

            // Basic info (removed author field)
            formDataToSend.append('title', formData.title.trim());
            formDataToSend.append('description', formData.description.trim());
            formDataToSend.append('genre', formData.genre);
            formDataToSend.append('language', formData.language);
            formDataToSend.append('isFree', formData.isFree.toString());

            if (!formData.isFree) {
                formDataToSend.append('price', formData.price.toString());
            }

            if (formData.narrator?.trim()) formDataToSend.append('narrator', formData.narrator.trim());
            if (formData.publisher?.trim()) formDataToSend.append('publisher', formData.publisher.trim());
            if (formData.isbn?.trim()) formDataToSend.append('isbn', formData.isbn.trim());
            if (formData.publishedDate) formDataToSend.append('publishedDate', formData.publishedDate);

            // Calculate total duration
            const totalDuration = chapters.reduce((sum, ch) => sum + ch.duration, 0);
            formDataToSend.append('duration', totalDuration.toString());

            // Cover image
            setUploadStatus('Adding cover image...');
            if (files.coverImage) {
                formDataToSend.append('coverImage', files.coverImage);
            }

            // Demo audio (optional)
            if (files.demoAudio) {
                setUploadStatus('Adding demo audio...');
                formDataToSend.append('demoAudio', files.demoAudio);
            }

            // Chapters
            setUploadStatus(`Adding ${chapters.length} chapters...`);
            chapters.forEach((chapter, index) => {
                if (chapter.file) {
                    formDataToSend.append('chapterAudios', chapter.file);
                    formDataToSend.append(`chapterTitles[${index}]`, chapter.title);
                    formDataToSend.append(`chapterDurations[${index}]`, chapter.duration.toString());
                    formDataToSend.append(`chapterOrders[${index}]`, chapter.order.toString());
                }
            });

            // ✅ DEBUG: Log FormData contents
            console.log('📦 FormData contents:');
            for (let pair of formDataToSend.entries()) {
                if (pair[1] instanceof File) {
                    console.log(`  ${pair[0]}: [File] ${pair[1].name} (${(pair[1].size / 1024 / 1024).toFixed(2)}MB)`);
                } else {
                    console.log(`  ${pair[0]}: ${pair[1]}`);
                }
            }

            // Send request
            setUploadStatus('Uploading... Please wait');
            const response = await apiClient.post('/audiobooks', formDataToSend, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
                onUploadProgress: (progressEvent) => {
                    const percentCompleted = Math.round((progressEvent.loaded * 100) / (progressEvent.total || 1));
                    setUploadStatus(`Uploading... ${percentCompleted}%`);
                }
            });

            const createdId = response.data.data._id;
            setCreatedAudiobookId(createdId);
            setShowSuccessModal(true);

        } catch (err: any) {
            console.error('❌ Failed to create audiobook:', err);

            // ✅ DETAILED ERROR LOGGING
            console.error('📋 Error details:', {
                message: err.message,
                response: err.response?.data,
                status: err.response?.status,
                headers: err.response?.headers,
                request: err.config?.url
            });

            // Extract error message
            let errorMsg = 'Failed to create audiobook';

            if (err.response?.data?.message) {
                errorMsg = err.response.data.message;
            } else if (err.response?.data?.error) {
                errorMsg = err.response.data.error;
            } else if (err.message) {
                errorMsg = err.message;
            }

            // Show detailed error
            alert(`❌ Error: ${errorMsg}\n\nPlease check console for details.`);

        } finally {
            setLoading(false);
            setUploadStatus('');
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

    const SuccessModal = () => (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-8 shadow-2xl animate-[fadeIn_0.3s_ease-out]">
                <div className="text-center">
                    <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                        <CheckCircle className="w-12 h-12 text-green-600" />
                    </div>

                    <h2 className="text-2xl font-bold text-gray-900 mb-3">
                        Audiobook Created Successfully!
                    </h2>

                    <div className="bg-yellow-50 border-2 border-yellow-200 rounded-lg p-4 mb-6">
                        <div className="flex items-center justify-center gap-2 mb-2">
                            <Clock className="w-5 h-5 text-yellow-600" />
                            <span className="font-semibold text-yellow-900">Pending Review</span>
                        </div>
                        <p className="text-sm text-yellow-800">
                            Your audiobook is waiting for admin approval
                        </p>
                    </div>

                    <div className="space-y-3">
                        <button
                            onClick={() => {
                                setShowSuccessModal(false);
                                navigate('/author/books', { state: { refresh: true } });
                            }}
                            className="w-full px-6 py-3 bg-purple-600 text-white rounded-lg font-medium hover:bg-purple-700 transition"
                        >
                            Go to My Audiobooks
                        </button>
                        <button
                            onClick={() => {
                                setShowSuccessModal(false);
                                window.location.reload();
                            }}
                            className="w-full px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition"
                        >
                            Create Another Audiobook
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );

    return (
        <div className="max-w-4xl mx-auto p-6">
            {showSuccessModal && <SuccessModal />}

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
                <h1 className="text-2xl font-bold text-gray-900 mb-6">Add New Audiobook</h1>

                {loading && uploadStatus && (
                    <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                        <div className="flex items-center gap-3">
                            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
                            <p className="font-medium text-blue-900">{uploadStatus}</p>
                        </div>
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-6">
                    {/* Basic Information */}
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
                                    placeholder="Enter audiobook title"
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
                                    placeholder="Describe your audiobook..."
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
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Narrator (Optional)
                                </label>
                                <input
                                    type="text"
                                    name="narrator"
                                    value={formData.narrator}
                                    onChange={handleInputChange}
                                    maxLength={255}
                                    placeholder="Narrator name"
                                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                                />
                                <p className="text-xs text-gray-500 mt-1">
                                    Author name will be taken from your profile automatically
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Pricing */}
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
                                <label className="text-sm font-medium text-gray-700">
                                    Make this audiobook free
                                </label>
                            </div>

                            {!formData.isFree && (
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Price (VND) <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="number"
                                        name="price"
                                        value={formData.price || ''}
                                        onChange={(e) => {
                                            const val = e.target.value.replace(/^0+/, '') || '0';
                                            setFormData(prev => ({ ...prev, price: parseFloat(val) || 0 }));
                                        }}
                                        required={!formData.isFree}
                                        step="1000"
                                        placeholder="100000"
                                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                                    />
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Files */}
                    <div>
                        <h2 className="text-lg font-semibold text-gray-900 mb-4">Files</h2>

                        <div className="space-y-4">
                            {/* Cover Image */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Cover Image <span className="text-red-500">*</span>
                                </label>
                                <p className="text-xs text-gray-500 mb-2">Max size: 5MB. Formats: JPG, PNG, WEBP</p>

                                {imagePreviews.coverImage ? (
                                    <div className="relative inline-block">
                                        <img
                                            src={imagePreviews.coverImage}
                                            alt="Cover preview"
                                            className="w-48 h-48 object-cover rounded-lg border-2 border-gray-200"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => removeFile('coverImage')}
                                            className="absolute -top-2 -right-2 w-8 h-8 bg-red-500 text-white rounded-full flex items-center justify-center hover:bg-red-600"
                                        >
                                            <X className="w-4 h-4" />
                                        </button>
                                    </div>
                                ) : (
                                    <label className="flex flex-col items-center justify-center w-full h-48 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-purple-500 transition">
                                        <Upload className="w-12 h-12 text-gray-400 mb-2" />
                                        <span className="text-sm text-gray-600">Click to upload cover image</span>
                                        <input
                                            type="file"
                                            accept="image/*"
                                            onChange={(e) => handleFileChange(e, 'coverImage')}
                                            className="hidden"
                                        />
                                    </label>
                                )}
                            </div>

                            {/* Demo Audio */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Demo Audio (Optional)
                                </label>
                                <p className="text-xs text-gray-500 mb-2">Max size: 500MB. Formats: MP3, M4A, M4B, WAV, OGG</p>

                                {files.demoAudio ? (
                                    <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg">
                                        <div className="flex-1">
                                            <p className="font-medium text-gray-900">{files.demoAudio.name}</p>
                                            <p className="text-sm text-gray-500">
                                                {(files.demoAudio.size / 1024 / 1024).toFixed(2)} MB
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => removeFile('demoAudio')}
                                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                                        >
                                            <X className="w-5 h-5" />
                                        </button>
                                    </div>
                                ) : (
                                    <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-purple-500 transition">
                                        <Upload className="w-8 h-8 text-gray-400 mb-2" />
                                        <span className="text-sm text-gray-600">Click to upload demo audio</span>
                                        <input
                                            type="file"
                                            accept="audio/*,.m4b"
                                            onChange={(e) => handleFileChange(e, 'demoAudio')}
                                            className="hidden"
                                        />
                                    </label>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Chapters */}
                    <div>
                        <div className="flex items-center justify-between mb-4">
                            <div>
                                <h2 className="text-lg font-semibold text-gray-900">Chapters <span className="text-red-500">*</span></h2>
                                <p className="text-sm text-gray-500 mt-1">
                                    Total Duration: {formatDuration(getTotalDuration())} • {chapters.length} chapter(s)
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={addChapter}
                                className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition"
                            >
                                <Plus className="w-4 h-4" />
                                Add Chapter
                            </button>
                        </div>

                        <div className="space-y-4">
                            {chapters.map((chapter, index) => (
                                <div key={chapter.id} className="bg-gray-50 rounded-lg p-4 border-2 border-gray-200">
                                    <div className="flex items-start gap-4">
                                        <div className="flex-shrink-0 w-8 h-8 bg-purple-600 text-white rounded-full flex items-center justify-center font-semibold">
                                            {index + 1}
                                        </div>

                                        <div className="flex-1 space-y-3">
                                            <input
                                                type="text"
                                                value={chapter.title}
                                                onChange={(e) => updateChapterTitle(chapter.id, e.target.value)}
                                                placeholder={`Chapter ${index + 1}`}
                                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                                            />

                                            {chapter.file ? (
                                                <div className="flex items-center gap-3 p-3 bg-white rounded-lg border border-gray-200">
                                                    <div className="flex-1">
                                                        <p className="font-medium text-gray-900 text-sm">{chapter.file.name}</p>
                                                        <p className="text-xs text-gray-500">
                                                            {(chapter.file.size / 1024 / 1024).toFixed(2)} MB • {chapter.duration} minutes
                                                        </p>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={() => removeChapterFile(chapter.id)}
                                                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                                                    >
                                                        <X className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            ) : (
                                                <label className="flex flex-col items-center justify-center w-full h-24 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-purple-500 transition bg-white">
                                                    <Upload className="w-6 h-6 text-gray-400 mb-1" />
                                                    <span className="text-xs text-gray-600">Upload chapter audio</span>
                                                    <input
                                                        type="file"
                                                        accept="audio/*,.m4b"
                                                        onChange={(e) => {
                                                            const file = e.target.files?.[0];
                                                            if (file) updateChapterFile(chapter.id, file);
                                                        }}
                                                        className="hidden"
                                                    />
                                                </label>
                                            )}
                                        </div>

                                        {chapters.length > 1 && (
                                            <button
                                                type="button"
                                                onClick={() => removeChapter(chapter.id)}
                                                className="flex-shrink-0 p-2 text-red-600 hover:bg-red-50 rounded-lg transition"
                                            >
                                                <Trash2 className="w-5 h-5" />
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Submit */}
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
                            {loading ? 'Submitting...' : 'Submit for Review'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default CreateAudiobookWithStatus;