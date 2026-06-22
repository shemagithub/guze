import { createSlice } from "@reduxjs/toolkit";

type DarkModeState = {
  darkMode: boolean;
};

/** App is light-mode only; strip dark class and persist light theme. */
const forceLightMode = (): boolean => {
  document.documentElement.classList.remove("dark");
  localStorage.setItem("theme", "light");
  return false;
};

const initialState: DarkModeState = {
  darkMode: forceLightMode(),
};

export const darkModeSlice = createSlice({
  name: "darkMode",
  initialState,
  reducers: {
    toggleDarkMode: (state) => {
      forceLightMode();
      state.darkMode = false;
    },
  },
});

export const { toggleDarkMode } = darkModeSlice.actions;

export default darkModeSlice.reducer;
