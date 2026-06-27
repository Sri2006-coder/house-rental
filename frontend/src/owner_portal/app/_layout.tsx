import React from 'react';
import '../global.css';
import { AppProvider } from '../context/AppContext';
import HomeScreen from './index';

export default function RootLayout() {
  return (
    <AppProvider>
      <HomeScreen />
    </AppProvider>
  );
}
