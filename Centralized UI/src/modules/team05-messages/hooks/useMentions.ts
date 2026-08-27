// hooks/useMentions.ts
import { useState, useCallback, useEffect, useRef } from 'react';
import type { UserRef } from '../types/workspace.types';
import { fetchUsers } from '../api/apiClient';

interface UseMentionsReturn {
  /** The @-query currently typed after the @ trigger */
  query: string;
  /** Whether the mention picker should be visible */
  isOpen: boolean;
  /** Filtered suggestion list from the live /users API */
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
  const [suggestions, setSuggestions] = useState<UserRef[]>([]);

  // Debounce timer ref so rapid keystrokes don't flood the API
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Fetch suggestions whenever the @query changes
  useEffect(() => {
    if (!isOpen) {
      setSuggestions([]);
      return;
    }

    if (debounceRef.current) clearTimeout(debounceRef.current);

    debounceRef.current = setTimeout(async () => {
      try {
        const users = await fetchUsers(query);
        setSuggestions(users.map((u) => ({ id: u.id, name: u.name })));
      } catch {
        // On network error keep showing previous suggestions rather than breaking UX
      }
    }, 200);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query, isOpen]);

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

  return { query, isOpen, suggestions, handleTextChange, pickMention, closePicker };
}
