//pages/manager/Profile
import React, { useState, useEffect, useRef } from 'react';
import { api, API_BASE_URL } from '../../services/api/client';
import { useUser } from '../../contexts/UserContext';

const Profile: React.FC = () => {
  const { refreshUser } = useUser();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [editing, setEditing] = useState(false);
  const [profile, setProfile] = useState({
    _id: '',
    name: '',
    email: '',
    phone: '',
    bio: '',
    avatar: '',
    role: '',
    department: '',
    location: '',
    totalActions: 0,
    createdAt: '',
    lastLogin: ''
  });

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    bio: '',
    department: '',
    location: ''
  });

  const [previewAvatar, setPreviewAvatar] = useState('');

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const response = await api.get('/users/profile');
      const data = response.data.data;
      
      // ✅ Xử lý URL avatar đầy đủ
      const avatarUrl = data.avatar 
        ? (data.avatar.startsWith('http') 
            ? data.avatar 
            : `${API_BASE_URL}${data.avatar}`)
        : '';
      
      const profileData = {
        ...data,
        avatar: avatarUrl
      };
      
      setProfile(profileData);
      setFormData({
        name: data.name || '',
        phone: data.phone || '',
        bio: data.bio || '',
        department: data.department || '',
        location: data.location || ''
      });
      setPreviewAvatar(avatarUrl);
    } catch (err: any) {
      setError('Failed to load profile');
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleAvatarClick = () => fileInputRef.current?.click();

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setError('Image size must be less than 5MB');
      return;
    }

    if (!file.type.startsWith('image/')) {
      setError('Please select an image file');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => setPreviewAvatar(reader.result as string);
    reader.readAsDataURL(file);

    setUploadingAvatar(true);
    setError('');

    try {
      const formData = new FormData();
      formData.append('avatar', file);

      const response = await api.put('/users/profile', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      const updatedAvatar = response.data.data.avatar;
      
      // ✅ Xử lý URL avatar đầy đủ
      const avatarUrl = updatedAvatar 
        ? (updatedAvatar.startsWith('http') 
            ? updatedAvatar 
            : `${API_BASE_URL}${updatedAvatar}`)
        : '';

      setSuccess('Avatar updated successfully');
      
      // ✅ Cập nhật preview ngay lập tức
      setPreviewAvatar(avatarUrl);

      // ✅ QUAN TRỌNG: Refresh user data từ API
      await refreshUser();

      // Refresh profile data
      await fetchProfile();
      
      // Clear success message after 3 seconds
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to update avatar');
      setPreviewAvatar(profile.avatar);
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await api.put('/users/profile', formData);

      console.log('✅ Profile updated:', response.data);

      // ✅ QUAN TRỌNG: Refresh user để cập nhật context và localStorage
      await refreshUser();

      setSuccess('Profile updated successfully!');
      setEditing(false);

      // Refresh profile display
      await fetchProfile();
      
      // Clear success message sau 3 giây
      setTimeout(() => {
        setSuccess('');
      }, 3000);

    } catch (err: any) {
      console.error('❌ Update error:', err.response?.data || err);
      setError(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  const getRoleColor = (role: string) => {
    switch (role?.toLowerCase()) {
      case 'admin': return 'bg-red-100 text-red-800';
      case 'manager': return 'bg-blue-100 text-blue-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-8 max-w-6xl mx-auto px-4 py-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Profile</h1>
        <p className="text-gray-600 mt-2">Manage your personal information</p>
      </div>

      {/* Notifications */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-800 rounded-xl p-4 flex items-center">
          <svg className="w-5 h-5 mr-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          {error}
        </div>
      )}

      {success && (
        <div className="bg-green-50 border border-green-200 text-green-800 rounded-xl p-4 flex items-center">
          <svg className="w-5 h-5 mr-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          {success}
        </div>
      )}

      {/* Profile Header */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-10">
        <div className="flex flex-col md:flex-row items-center md:items-end gap-10">
          {/* Avatar */}
          <div className="relative group">
            <div className="w-40 h-40 rounded-full border-8 border-white shadow-2xl overflow-hidden bg-white">
              {previewAvatar ? (
                <img 
                  src={previewAvatar} 
                  alt={profile.name} 
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(profile.name || 'User')}`;
                  }}
                />
              ) : (
                <div className="w-full h-full bg-blue-600 flex items-center justify-center text-white text-7xl font-bold">
                  {profile.name.charAt(0).toUpperCase()}
                </div>
              )}
            </div>
            <button
              onClick={handleAvatarClick}
              disabled={uploadingAvatar}
              className="absolute bottom-4 right-4 w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center text-white shadow-xl hover:bg-blue-700 transition-all disabled:opacity-60"
            >
              {uploadingAvatar ? (
                <svg className="animate-spin h-6 w-6" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
              ) : (
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              )}
            </button>
            <input ref={fileInputRef} type="file" accept="image/*" onChange={handleAvatarChange} className="hidden" />
          </div>

          {/* Info */}
          <div className="flex-1 text-center md:text-left">
            <h2 className="text-4xl font-bold text-gray-900">{profile.name}</h2>
            <p className="text-xl text-gray-600 mt-2">{profile.email}</p>
            <div className="flex flex-wrap justify-center md:justify-start gap-4 mt-6">
              <span className={`px-6 py-2.5 rounded-full text-sm font-semibold ${getRoleColor(profile.role)}`}>
                {profile.role.charAt(0).toUpperCase() + profile.role.slice(1)}
              </span>
              {profile.department && (
                <span className="px-6 py-2.5 bg-gray-100 text-gray-700 rounded-full text-sm font-medium">
                  {profile.department}
                </span>
              )}
            </div>
          </div>

          {!editing && (
            <button
              onClick={() => setEditing(true)}
              className="px-8 py-4 bg-blue-600 text-white font-medium text-lg rounded-xl hover:bg-blue-700 transition-all shadow-lg flex items-center gap-3"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
              Edit Profile
            </button>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { label: "Total Actions", value: profile.totalActions || 0 },
          { label: "Member Since", value: profile.createdAt ? new Date(profile.createdAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) : 'N/A' },
          { label: "Last Login", value: profile.lastLogin ? new Date(profile.lastLogin).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'short', day: 'numeric' }) : 'Today' },
          { label: "Location", value: profile.location || 'Not set' },
        ].map((item, i) => (
          <div key={i} className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow">
            <p className="text-sm text-gray-600 font-medium">{item.label}</p>
            <p className="text-2xl font-bold text-gray-900 mt-3">{item.value}</p>
          </div>
        ))}
      </div>

      {/* Personal Information */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-10">
        {editing ? (
          <form onSubmit={handleSubmit} className="space-y-8">
            <h3 className="text-2xl font-bold text-gray-900">Edit Information</h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Full Name <span className="text-red-500">*</span></label>
                <input type="text" name="name" value={formData.name} onChange={handleInputChange} required className="w-full px-5 py-4 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent text-lg" />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Phone Number</label>
                <input type="tel" name="phone" value={formData.phone} onChange={handleInputChange} placeholder="+84 123 456 789" className="w-full px-5 py-4 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent text-lg" />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Department</label>
                <select name="department" value={formData.department} onChange={handleInputChange} className="w-full px-5 py-4 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent text-lg">
                  <option value="">Select Department</option>
                  <option>Management</option>
                  <option>Operations</option>
                  <option>Content</option>
                  <option>Marketing</option>
                  <option>Support</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Location</label>
                <input type="text" name="location" value={formData.location} onChange={handleInputChange} placeholder="City, Country" className="w-full px-5 py-4 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent text-lg" />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Bio</label>
              <textarea name="bio" value={formData.bio} onChange={handleInputChange} rows={5} placeholder="Tell us about yourself..." className="w-full px-5 py-4 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent text-lg"></textarea>
            </div>

            <div className="flex justify-end gap-4 pt-8 border-t border-gray-200">
              <button type="button" onClick={() => {
                setEditing(false);
                setFormData({
                  name: profile.name,
                  phone: profile.phone || '',
                  bio: profile.bio || '',
                  department: profile.department || '',
                  location: profile.location || ''
                });
              }} className="px-8 py-4 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition text-lg font-medium">
                Cancel
              </button>
              <button type="submit" disabled={loading} className="px-10 py-4 bg-blue-600 text-white font-medium rounded-xl hover:bg-blue-700 disabled:opacity-60 flex items-center gap-3 shadow-lg text-lg">
                {loading ? (
                  <>
                    <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Saving...
                  </>
                ) : 'Save Changes'}
              </button>
            </div>
          </form>
        ) : (
          <div>
            <h3 className="text-2xl font-bold text-gray-900 mb-8">Personal Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-10 text-lg">
              <div>
                <p className="text-gray-500 font-medium">Email Address</p>
                <p className="font-semibold text-gray-900 mt-2">{profile.email}</p>
              </div>
              <div>
                <p className="text-gray-500 font-medium">Phone Number</p>
                <p className="font-semibold text-gray-900 mt-2">{profile.phone || 'Not provided'}</p>
              </div>
              <div>
                <p className="text-gray-500 font-medium">Department</p>
                <p className="font-semibold text-gray-900 mt-2">{profile.department || 'Not specified'}</p>
              </div>
              <div>
                <p className="text-gray-500 font-medium">Location</p>
                <p className="font-semibold text-gray-900 mt-2">{profile.location || 'Not specified'}</p>
              </div>
            </div>

            {profile.bio && (
              <div className="mt-10 pt-10 border-t border-gray-200">
                <p className="text-gray-500 font-medium">Bio</p>
                <p className="font-medium text-gray-900 mt-4 leading-relaxed text-lg">{profile.bio}</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Profile;