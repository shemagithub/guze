import React, { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';

const LoadingContext = createContext({
  isLoading: false,
  message: '',
  showLoading: (_msg) => {},
  hideLoading: () => {},
});

export const LoadingProvider = ({ children }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState('');

  const showLoading = useCallback((msg) => {
    setMessage(String(msg || 'Loading...'));
    setIsLoading(true);
  }, []);

  const hideLoading = useCallback(() => {
    setIsLoading(false);
    setMessage('');
  }, []);

  useEffect(() => {
    const onShow = (e) => {
      const detail = e?.detail;
      showLoading(detail?.message || 'Loading...');
    };
    const onHide = () => hideLoading();
    window.addEventListener('loading:show', onShow);
    window.addEventListener('loading:hide', onHide);
    return () => {
      window.removeEventListener('loading:show', onShow);
      window.removeEventListener('loading:hide', onHide);
    };
  }, [showLoading, hideLoading]);

  const value = useMemo(() => ({ isLoading, message, showLoading, hideLoading }), [isLoading, message, showLoading, hideLoading]);
  return <LoadingContext.Provider value={value}>{children}</LoadingContext.Provider>;
};

export const useLoading = () => useContext(LoadingContext);


