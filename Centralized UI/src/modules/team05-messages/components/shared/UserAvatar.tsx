// components/shared/UserAvatar.tsx
// Reusable avatar component — renders an image when an avatarUrl is available,
// otherwise falls back to two-initial monogram. Replaces the duplicated inline
// initials logic that existed in MessageBubble, TicketSidePanel, and MentionPicker.

import React from 'react';

interface Props {
  name: string;
  avatarUrl?: string;
  /** Size in rem; defaults to 2.125 (matches the original $avatar token) */
  size?: number;
  className?: string;
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

const UserAvatar: React.FC<Props> = ({ name, avatarUrl, size = 2.125, className = '' }) => {
  const style: React.CSSProperties = {
    width:  `${size}rem`,
    height: `${size}rem`,
    fontSize: `${size * 0.305}rem`,
  };

  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={name}
        className={`user-avatar user-avatar--img ${className}`}
        style={style}
        aria-hidden="true"
      />
    );
  }

  return (
    <span
      className={`user-avatar user-avatar--initials ${className}`}
      style={style}
      aria-hidden="true"
    >
      {getInitials(name)}
    </span>
  );
};

export default UserAvatar;
export { getInitials };
