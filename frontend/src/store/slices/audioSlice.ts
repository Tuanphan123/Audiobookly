import { createSlice } from '@reduxjs/toolkit';

interface AudioState {
  currentAudio: any | null;
  isPlaying: boolean;
}

const initialState: AudioState = {
  currentAudio: null,
  isPlaying: false
};

const audioSlice = createSlice({
  name: 'audio',
  initialState,
  reducers: {
    setCurrentAudio: (state, action) => {
      state.currentAudio = action.payload;
    },
    togglePlay: (state) => {
      state.isPlaying = !state.isPlaying;
    }
  }
});

export const { setCurrentAudio, togglePlay } = audioSlice.actions;
export default audioSlice.reducer;