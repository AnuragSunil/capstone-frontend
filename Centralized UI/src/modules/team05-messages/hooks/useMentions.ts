// hooks/useMentions.ts
import { useState, useCallback } from 'react';
import type { UserRef } from '../types/workspace.types';

// Mock agent roster — replace with API call when backend is available
const MOCK_AGENTS: UserRef[] = [
  { id: 'agent-07', name: 'Anurag Sunil' },
  { id: 'agent-12', name: 'Divya Krishnan' },
  { id: 'agent-03', name: 'Rahul Mehra' },
  { id: 'agent-15', name: 'Sanya Kapoor' },
];

interface UseMentionsReturn {
  /** The @-query currently typed after the @ trigger */
  query: string;
  /** Whether the mention picker should be visible */
  isOpen: boolean;
  /** Filtered suggestion list */
  suggestions: UserRef[];
  /** Call when the textarea value changes — pass the raw value */
  handleTextChange: (value: string) => void;
  /** Call when a suggestion is selected — returns the text with mention inserted */
  pickMention: (user: UserRef, currentValue: string) => string;
  /** Close the picker without selecting */
  closePicker: () => void;
}

export function useMentions(): UseMentionsReturn {
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);

  const handleTextChange = useCallback((value: string) => {
    // Look for the last @ that isn't immediately followed by a space
    const atIdx = value.lastIndexOf('@');
    if (atIdx === -1) {
      setIsOpen(false);
      setQuery('');
      return;
    }
    const fragment = value.slice(atIdx + 1);
    if (fragment.includes(' ')) {
      // Space after @word means the mention was completed
      setIsOpen(false);
      setQuery('');
      return;
    }
    setQuery(fragment);
    setIsOpen(true);
  }, []);

  const pickMention = useCallback((user: UserRef, currentValue: string): string => {
    const atIdx = currentValue.lastIndexOf('@');
    const newValue = currentValue.slice(0, atIdx) + `@${user.name} `;
    setIsOpen(false);
    setQuery('');
    return newValue;
  }, []);

  const closePicker = useCallback(() => {
    setIsOpen(false);
    setQuery('');
  }, []);

  const suggestions = MOCK_AGENTS.filter((a) =>
    a.name.toLowerCase().includes(query.toLowerCase())
  );

  return { query, isOpen, suggestions, handleTextChange, pickMention, closePicker };
}
