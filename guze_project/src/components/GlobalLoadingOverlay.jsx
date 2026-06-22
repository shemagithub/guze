import React from 'react';
import { useLoading } from '../contexts/LoadingContext';
import BlueSmokeLoader from './BlueSmokeLoader';

const GlobalLoadingOverlay = () => {
  const { isLoading, message } = useLoading();
  if (!isLoading) return null;
  return (
    <div className="fixed inset-0 z-guze-loading flex items-center justify-center bg-[#5D457F]/80 backdrop-blur-[3px]">
      <BlueSmokeLoader size={120} text={message || 'Loading...'} textClassName="text-white" />
    </div>
  );
};

export default GlobalLoadingOverlay;


