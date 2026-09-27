import React, { useState, useEffect } from 'react';
import { HiOutlineCheckCircle, HiOutlineXCircle, HiOutlineRefresh } from 'react-icons/hi';

import { BACKEND_ORIGIN } from '../config/api';

interface BackendStatusProps {
  onStatusChange?: (isOnline: boolean) => void;
}

const BackendStatus: React.FC<BackendStatusProps> = ({ onStatusChange }) => {
  const [status, setStatus] = useState<'checking' | 'online' | 'offline'>('checking');
  const [lastChecked, setLastChecked] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);

  const checkBackendStatus = async () => {
    setStatus('checking');
    setError(null);
    
    try {
      const response = await fetch(`${BACKEND_ORIGIN}/health`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        setStatus('online');
        setError(null);
        onStatusChange?.(true);
      } else {
        setStatus('offline');
        setError(`HTTP ${response.status}: ${response.statusText}`);
        onStatusChange?.(false);
      }
    } catch (err) {
      setStatus('offline');
      setError(err instanceof Error ? err.message : 'Unknown error');
      onStatusChange?.(false);
    }
    
    setLastChecked(new Date());
  };

  useEffect(() => {
    checkBackendStatus();
    
    // Check every 30 seconds
    const interval = setInterval(checkBackendStatus, 30000);
    
    return () => clearInterval(interval);
  }, []);

  const getStatusIcon = () => {
    switch (status) {
      case 'online':
        return <HiOutlineCheckCircle className="h-5 w-5 text-green-500" />;
      case 'offline':
        return <HiOutlineXCircle className="h-5 w-5 text-red-500" />;
      case 'checking':
        return <HiOutlineRefresh className="h-5 w-5 text-yellow-500 animate-spin" />;
    }
  };

  const getStatusText = () => {
    switch (status) {
      case 'online':
        return 'Backend Online';
      case 'offline':
        return 'Backend Offline';
      case 'checking':
        return 'Checking...';
    }
  };

  const getStatusColor = () => {
    switch (status) {
      case 'online':
        return 'text-green-600 dark:text-green-400';
      case 'offline':
        return 'text-red-600 dark:text-red-400';
      case 'checking':
        return 'text-yellow-600 dark:text-yellow-400';
    }
  };

  return (
    <div className="flex items-center space-x-2">
      {getStatusIcon()}
      <div className="flex flex-col">
        <span className={`text-sm font-medium ${getStatusColor()}`}>
          {getStatusText()}
        </span>
        {lastChecked && (
          <span className="text-xs text-primary/70 dark:text-secondary/80">
            Last checked: {lastChecked.toLocaleTimeString()}
          </span>
        )}
        {error && (
          <span className="text-xs text-red-500 dark:text-red-400">
            {error}
          </span>
        )}
      </div>
      <button
        onClick={checkBackendStatus}
        className="ml-2 p-1 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
        title="Refresh status"
      >
        <HiOutlineRefresh className="h-4 w-4" />
      </button>
    </div>
  );
};

export default BackendStatus;
