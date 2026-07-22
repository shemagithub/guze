import { useState, useEffect, useRef, useCallback } from 'react';
import BlueSmokeLoader from '~components/BlueSmokeLoader';
import { getBotReply, QUICK_TOPICS } from './getBotReply';

const BUTTON_SIZE = 64;
const EDGE_PADDING = 16;

const getDefaultPosition = () => {
  if (typeof window === 'undefined') {
    return { x: EDGE_PADDING, y: EDGE_PADDING };
  }
  return {
    x: window.innerWidth - BUTTON_SIZE - EDGE_PADDING,
    y: window.innerHeight - BUTTON_SIZE - EDGE_PADDING,
  };
};

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

const INITIAL_MESSAGE = {
  id: 1,
  text:
    'Hello! I\'m the official GUZE virtual assistant. GUZE helps you express your story through custom shoes, artwork, creative experiences, and art supplies.\n\n"Your step, your story."\n\nHow can I help you today?',
  sender: 'bot',
  timestamp: new Date(),
  suggestions: QUICK_TOPICS.slice(0, 4),
};

function formatMessageText(text) {
  const parts = String(text).split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={index} className="font-semibold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return part.split('\n').map((line, lineIndex, arr) => (
      <span key={`${index}-${lineIndex}`}>
        {line}
        {lineIndex < arr.length - 1 && <br />}
      </span>
    ));
  });
}

const Chatbot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [position, setPosition] = useState(getDefaultPosition);
  const [isDragging, setIsDragging] = useState(false);
  const dragOffset = useRef({ x: 0, y: 0 });
  const didDrag = useRef(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const sendUserMessage = async (userMessage) => {
    if (!userMessage.trim() || isLoading) return;

    const trimmed = userMessage.trim();
    const newMessage = {
      id: Date.now(),
      text: trimmed,
      sender: 'user',
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, newMessage]);
    setInputMessage('');
    setIsLoading(true);

    await new Promise((resolve) => setTimeout(resolve, 350));

    try {
      const { text, suggestions = [] } = getBotReply(trimmed);
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          text,
          sender: 'bot',
          timestamp: new Date(),
          suggestions,
        },
      ]);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          text:
            'Sorry, something went wrong on my side. Please contact our support team on WhatsApp at +250 781 532 922 or email support@guzekustomz.com.',
          sender: 'bot',
          timestamp: new Date(),
          suggestions: ['Contact support'],
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendMessage = () => {
    sendUserMessage(inputMessage);
  };

  const handleQuickTopic = (topic) => {
    sendUserMessage(topic);
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const updatePositionWithinBounds = useCallback((x, y) => {
    if (typeof window === 'undefined') return;
    const maxX = window.innerWidth - BUTTON_SIZE - EDGE_PADDING;
    const maxY = window.innerHeight - BUTTON_SIZE - EDGE_PADDING;
    setPosition({
      x: clamp(x, EDGE_PADDING, maxX),
      y: clamp(y, EDGE_PADDING, maxY),
    });
  }, []);

  const handlePointerMove = useCallback(
    (event) => {
      didDrag.current = true;
      const pointer = event.touches ? event.touches[0] : event;
      const newX = pointer.clientX - dragOffset.current.x;
      const newY = pointer.clientY - dragOffset.current.y;
      updatePositionWithinBounds(newX, newY);
    },
    [updatePositionWithinBounds]
  );

  useEffect(() => {
    const handleResize = () => {
      updatePositionWithinBounds(position.x, position.y);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [position.x, position.y, updatePositionWithinBounds]);

  useEffect(() => {
    if (!isDragging) return;
    const handlePointerUp = () => setIsDragging(false);

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('touchmove', handlePointerMove, { passive: false });
    window.addEventListener('touchend', handlePointerUp);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('touchmove', handlePointerMove);
      window.removeEventListener('touchend', handlePointerUp);
    };
  }, [isDragging, handlePointerMove]);

  const startDragging = (event) => {
    const pointer = event.touches ? event.touches[0] : event;
    dragOffset.current = {
      x: pointer.clientX - position.x,
      y: pointer.clientY - position.y,
    };
    didDrag.current = false;
    setIsDragging(true);
  };

  const toggleChat = () => {
    if (didDrag.current) {
      setTimeout(() => {
        didDrag.current = false;
      }, 0);
      return;
    }
    setIsOpen((prev) => !prev);
  };

  const latestSuggestions =
    [...messages].reverse().find((message) => message.sender === 'bot' && message.suggestions?.length)
      ?.suggestions || QUICK_TOPICS.slice(0, 4);

  return (
    <>
      <div className="fixed z-50" style={{ left: position.x, top: position.y }}>
        <button
          onClick={toggleChat}
          onPointerDown={startDragging}
          onTouchStart={startDragging}
          className="w-12 h-12 sm:w-14 sm:h-14 bg-[#FFA500] hover:bg-[#333B8A] 
            rounded-full shadow-lg hover:shadow-xl
            flex items-center justify-center
            transition-all duration-300 ease-in-out
            hover:scale-110 active:scale-95
            group cursor-grab active:cursor-grabbing touch-none select-none"
          aria-label="Open chatbot"
        >
          <svg
            className={`w-5 h-5 sm:w-6 sm:h-6 text-white transition-transform duration-300 ${
              isOpen ? 'rotate-180' : 'rotate-0'
            }`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            {isOpen ? (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            ) : (
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
              />
            )}
          </svg>
        </button>
      </div>

      {isOpen && (
        <div
          className="fixed bottom-24 right-4 sm:right-6 z-guze-modal w-80 h-[420px] sm:w-96 sm:h-[500px] 
          bg-white rounded-2xl shadow-2xl border border-gray-200
          flex flex-col overflow-hidden animate-slideUp"
        >
          <div className="bg-[#FFA500] text-white p-4 flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
                </svg>
              </div>
              <div>
                <h3 className="font-semibold text-sm">GUZE Assistant</h3>
                <p className="text-xs opacity-90">Your step, your story.</p>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="w-6 h-6 hover:bg-white/20 rounded-full flex items-center justify-center transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.map((message) => (
              <div key={message.id} className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[85%] px-3 py-2 rounded-2xl text-sm ${
                    message.sender === 'user'
                      ? 'bg-[#FFA500] text-white rounded-br-md'
                      : 'bg-gray-100 text-gray-800 rounded-bl-md'
                  }`}
                >
                  <div className="whitespace-pre-wrap leading-relaxed">{formatMessageText(message.text)}</div>
                  <p
                    className={`text-xs mt-1 ${
                      message.sender === 'user' ? 'text-white/70' : 'text-gray-500'
                    }`}
                  >
                    {message.timestamp.toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-gray-100 text-gray-800 rounded-2xl rounded-bl-md px-3 py-2 text-sm max-w-xs">
                  <div className="flex items-center space-x-2">
                    <div className="flex space-x-1">
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" />
                      <div
                        className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                        style={{ animationDelay: '0.1s' }}
                      />
                      <div
                        className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                        style={{ animationDelay: '0.2s' }}
                      />
                    </div>
                    <span className="text-gray-500">GUZE Assistant is typing...</span>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {!isLoading && latestSuggestions.length > 0 && (
            <div className="px-4 pb-2 flex gap-2 overflow-x-auto">
              {latestSuggestions.map((topic) => (
                <button
                  key={topic}
                  type="button"
                  onClick={() => handleQuickTopic(topic)}
                  className="shrink-0 rounded-full border border-[#FFA500]/40 bg-[#FEF7DD] px-3 py-1.5 text-xs font-medium text-[#333B8A] hover:bg-[#FFA500]/10 transition-colors"
                >
                  {topic}
                </button>
              ))}
            </div>
          )}

          <div className="p-4 border-t border-gray-200">
            <div className="flex space-x-2">
              <input
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Ask about orders, custom shoes, delivery..."
                className="flex-1 px-3 py-2 border border-gray-300 rounded-full
                  focus:outline-none focus:ring-2 focus:ring-[#FFA500] 
                  focus:border-transparent text-sm"
              />
              <button
                onClick={handleSendMessage}
                disabled={!inputMessage.trim() || isLoading}
                className="w-10 h-10 bg-[#FFA500] hover:bg-[#333B8A] 
                  disabled:bg-gray-300 disabled:cursor-not-allowed
                  rounded-full flex items-center justify-center
                  transition-colors duration-200"
              >
                {isLoading ? (
                  <BlueSmokeLoader size={24} text="" />
                ) : (
                  <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                  </svg>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Chatbot;
