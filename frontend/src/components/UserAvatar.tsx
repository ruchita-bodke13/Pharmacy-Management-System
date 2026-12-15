import React, { useState } from 'react';
import { User } from '../types';

interface UserAvatarProps {
  user: User | null;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const UserAvatar: React.FC<UserAvatarProps> = ({ user, className, size = 'md' }) => {
  const [imgError, setImgError] = useState(false);

  if (!user) {
    return (
      <div className="w-8 h-8 rounded-full bg-slate-300 flex items-center justify-center text-white font-bold text-xs">
        ?
      </div>
    );
  }

  // Get initials (e.g. "PP" for Priya Patel, "RS" for Rajesh Sharma)
  const initials = user.name
    .split(' ')
    .filter(Boolean)
    .map(part => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const isCashier = user.role === 'CASHIER';
  const sizeClasses = {
    sm: 'w-7 h-7 text-[10px]',
    md: 'w-8 h-8 text-xs',
    lg: 'w-10 h-10 text-sm'
  }[size];

  // If image errored or not present, render a clean SVG / initials avatar
  if (!user.avatar || imgError) {
    return (
      <div
        className={`${sizeClasses} ${className || ''} rounded-full flex items-center justify-center font-bold text-white shadow-sm ring-2 ${
          isCashier
            ? 'bg-gradient-to-tr from-blue-600 to-indigo-500 ring-blue-300/40'
            : 'bg-gradient-to-tr from-emerald-600 to-teal-500 ring-emerald-300/40'
        }`}
      >
        <span>{initials}</span>
      </div>
    );
  }

  return (
    <img
      src={user.avatar}
      alt={user.name}
      onError={() => setImgError(true)}
      className={`${sizeClasses} ${className || ''} rounded-full object-cover shadow-sm ring-2 ${
        isCashier ? 'ring-blue-500/20' : 'ring-emerald-500/20'
      }`}
    />
  );
};
