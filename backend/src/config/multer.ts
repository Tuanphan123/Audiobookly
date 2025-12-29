import multer from 'multer';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import fs from 'fs';

const uploadDir = 'uploads';
const audioDir = path.join(uploadDir, 'audio');
const imageDir = path.join(uploadDir, 'images');
const chunksDir = path.join(uploadDir, 'chunks');

[audioDir, imageDir, chunksDir].forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    console.log('📁 Determining destination for:', file.fieldname);

    if (file.fieldname === 'coverImage') {
      console.log('  → Saving to:', imageDir);
      cb(null, imageDir);
    }
    // ✅ FIX: Thêm chapterAudio vào đây
    else if (file.fieldname === 'demoAudio' ||
      file.fieldname === 'fullAudio' ||
      file.fieldname === 'chapterAudio' ||  // ← THÊM DÒNG NÀY
      file.fieldname === 'chapterAudios') {  // ← VÀ DÒNG NÀY
      console.log('  → Saving to:', audioDir);
      cb(null, audioDir);
    }
    else if (file.fieldname === 'chunk') {
      console.log('  → Saving to:', chunksDir);
      cb(null, chunksDir);
    }
    else {
      console.warn('  ⚠️ Unknown fieldname, using default:', uploadDir);
      cb(null, uploadDir);
    }
  },
  filename: (req, file, cb) => {
    const uniqueName = `${uuidv4()}${path.extname(file.originalname)}`;
    console.log('📝 Generated filename:', uniqueName);
    cb(null, uniqueName);
  }
});

const fileFilter = (req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  console.log('🔍 File filter:', {
    fieldname: file.fieldname,
    mimetype: file.mimetype,
    originalname: file.originalname
  });

  if (file.fieldname === 'coverImage') {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'image/webp'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid image format. Only JPEG, PNG, JPG, WEBP allowed'));
    }
  }
  else if (file.fieldname === 'demoAudio' || file.fieldname === 'fullAudio' ||
    file.fieldname === 'chapterAudios' || file.fieldname === 'chunk') { // ✅ Thêm chapterAudios
    const allowedTypes = ['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/ogg', 'audio/m4a', 'audio/mp4'];
    if (allowedTypes.includes(file.mimetype) || file.mimetype === 'application/octet-stream') {
      cb(null, true);
    } else {
      console.error('❌ Invalid audio format:', file.mimetype);
      cb(new Error('Invalid audio format. Only MP3, WAV, OGG, M4A allowed'));
    }
  }
  else {
    cb(null, true);
  }
};

const limits = {
  coverImage: 5 * 1024 * 1024,
  audio: 2 * 1024 * 1024 * 1024,
  chunk: 10 * 1024 * 1024
};

export const uploadImage = multer({
  storage,
  fileFilter,
  limits: { fileSize: limits.coverImage }
}).single('coverImage');

export const uploadAudio = multer({
  storage,
  fileFilter,
  limits: { fileSize: limits.audio }
}).fields([
  { name: 'coverImage', maxCount: 1 },
  { name: 'demoAudio', maxCount: 1 },
  { name: 'fullAudio', maxCount: 1 }
]);

export const uploadChunk = multer({
  storage,
  fileFilter,
  limits: { fileSize: limits.chunk }
}).single('chunk');

export const uploadAll = multer({
  storage,
  fileFilter,
  limits: { fileSize: limits.audio }
}).fields([
  { name: 'coverImage', maxCount: 1 },
  { name: 'demoAudio', maxCount: 1 },
  { name: 'chapterAudio', maxCount: 1 },
  { name: 'chapterAudios', maxCount: 100 }
]);

export const uploadProfileImage = multer({
  storage,
  fileFilter,
  limits: { fileSize: limits.coverImage }
}).single('profileImage');

export const uploadAvatar = multer({
  storage,
  fileFilter,
  limits: { fileSize: limits.coverImage }
}).single('avatar');