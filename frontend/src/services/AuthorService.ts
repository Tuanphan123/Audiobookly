import apiClient from '../utils/axios';
import { API_ENDPOINTS } from '../constants/apiEndpoints';

class AuthorService {
  async registerAuthor() {
    const response = await apiClient.post('/author/register');
    return response.data;
  }

  async getProfile() {
    const response = await apiClient.get(API_ENDPOINTS.AUTHOR.PROFILE);
    return response.data.data;
  }

  // ✅ THÊM: Upload avatar method
  async uploadAvatar(formData: FormData) {
    const response = await apiClient.post(
      API_ENDPOINTS.AUTHOR.UPLOAD_AVATAR || '/author/avatar',
      formData,
      {
        headers: { 'Content-Type': 'multipart/form-data' }
      }
    );
    return response.data;
  }

  async updateProfile(data: {
    bio?: string;
    phone?: string;           // ✅ THÊM
    location?: string;        // ✅ THÊM
    specialization?: string;  // ✅ THÊM
    yearsOfExperience?: string; // ✅ THÊM
    facebook?: string;
    twitter?: string;
    instagram?: string;
    website?: string;
    bankName?: string;
    accountNumber?: string;
    accountHolder?: string;
    profileImage?: File | null;
  }) {
    const formData = new FormData();

    if (data.bio) formData.append('bio', data.bio);
    
    // ✅ THÊM: Append các field mới
    if (data.phone) formData.append('phone', data.phone);
    if (data.location) formData.append('location', data.location);
    if (data.specialization) formData.append('specialization', data.specialization);
    if (data.yearsOfExperience) formData.append('yearsOfExperience', data.yearsOfExperience);
    
    if (data.facebook) formData.append('facebook', data.facebook);
    if (data.twitter) formData.append('twitter', data.twitter);
    if (data.instagram) formData.append('instagram', data.instagram);
    if (data.website) formData.append('website', data.website);
    if (data.bankName) formData.append('bankName', data.bankName);
    if (data.accountNumber) formData.append('accountNumber', data.accountNumber);
    if (data.accountHolder) formData.append('accountHolder', data.accountHolder);

    if (data.profileImage && data.profileImage instanceof File) {
      formData.append('profileImage', data.profileImage);
    }

    const response = await apiClient.put(API_ENDPOINTS.AUTHOR.UPDATE_PROFILE, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data;
  }

  async createAudiobook(formData: FormData) {
    try {
      const response = await apiClient.post('/audiobooks', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        },
        timeout: 300000
      });
      return response.data;
    } catch (error: any) {
      console.error('Create audiobook error:', error.response?.data || error.message);
      throw error;
    }
  }

  async getAudiobooks(params?: {
    page?: number;
    limit?: number;
    status?: string;
  }) {
    const response = await apiClient.get('/audiobooks', {
      params: {
        ...params,
      }
    });
    return response.data;
  }

  async getAudiobook(id: string) {
    const response = await apiClient.get(`/audiobooks/${id}`);
    return response.data;
  }

  async updateAudiobook(id: string, formData: FormData) {
    const response = await apiClient.put(`/audiobooks/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 300000
    });
    return response.data;
  }

  async deleteAudiobook(id: string) {
    const response = await apiClient.delete(`/audiobooks/${id}`);
    return response.data;
  }

  async uploadLargeFile(
    file: File,
    type: 'demo' | 'full',
    onProgress?: (progress: number) => void
  ): Promise<string> {
    const CHUNK_SIZE = 5 * 1024 * 1024;
    const totalChunks = Math.ceil(file.size / CHUNK_SIZE);
    const uploadId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    console.log('📤 Starting chunked upload:', {
      fileName: file.name,
      fileSize: file.size,
      totalChunks,
      uploadId,
      type
    });

    try {
      for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex++) {
        const start = chunkIndex * CHUNK_SIZE;
        const end = Math.min(start + CHUNK_SIZE, file.size);
        const chunk = file.slice(start, end);

        console.log(`📦 Uploading chunk ${chunkIndex + 1}/${totalChunks}:`, {
          start,
          end,
          size: chunk.size
        });

        const formData = new FormData();
        formData.append('chunk', chunk, `chunk-${chunkIndex}`);
        formData.append('uploadId', uploadId);
        formData.append('chunkIndex', chunkIndex.toString());
        formData.append('totalChunks', totalChunks.toString());
        formData.append('fileName', file.name);
        formData.append('fileType', type);

        try {
          const response = await apiClient.post('/audiobooks/upload-chunk', formData, {
            headers: {
              'Content-Type': 'multipart/form-data'
            },
            timeout: 60000
          });

          console.log(`✅ Chunk ${chunkIndex + 1} uploaded:`, response.data);

          if (onProgress) {
            const progress = Math.round(((chunkIndex + 1) / totalChunks) * 100);
            onProgress(progress);
          }
        } catch (chunkError: any) {
          console.error(`❌ Chunk ${chunkIndex + 1} upload failed:`, {
            status: chunkError.response?.status,
            data: chunkError.response?.data,
            message: chunkError.message
          });

          throw new Error(
            `Failed to upload chunk ${chunkIndex + 1}/${totalChunks}: ${
              chunkError.response?.data?.message || chunkError.message
            }`
          );
        }
      }

      console.log('🔄 Merging chunks...');

      try {
        const mergeResponse = await apiClient.post('/audiobooks/upload-merge', {
          uploadId,
          fileName: file.name,
          totalChunks,
          fileType: type
        });

        console.log('✅ Chunks merged successfully:', mergeResponse.data);

        return mergeResponse.data.data.url;
      } catch (mergeError: any) {
        console.error('❌ Merge failed:', {
          status: mergeError.response?.status,
          data: mergeError.response?.data,
          message: mergeError.message
        });

        throw new Error(
          `Failed to merge chunks: ${
            mergeError.response?.data?.message || mergeError.message
          }`
        );
      }
    } catch (error: any) {
      console.error('❌ Upload error:', error);

      if (error.response?.data?.message) {
        throw new Error(error.response.data.message);
      } else if (error.message) {
        throw error;
      } else {
        throw new Error('Failed to upload file');
      }
    }
  }
}

export default new AuthorService();