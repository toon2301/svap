'use client';

import React, { useEffect, useState } from 'react';
import { User } from '../../../../types';
import VerifiedBadge from '@/components/shared/VerifiedBadge';
import { getProfileDisplayName } from '@/lib/profileDisplayName';
import { getProfileInitials } from '@/lib/profileInitials';
import PhotoUpload from './PhotoUpload';

interface UserAvatarProps {
  user: User;
  size?: 'small' | 'medium' | 'large';
  onPhotoUpload?: (file: File) => void;
  isUploading?: boolean;
  onAvatarClick?: () => void; // open actions modal when avatar exists
}

const sizeClasses = {
  small: 'w-16 h-16 text-lg',
  medium: 'w-24 h-24 text-2xl',
  large: 'w-28 h-28 lg:w-32 lg:h-32 xl:w-36 xl:h-36 text-3xl xl:text-5xl'
};

export default function UserAvatar({ user, size = 'large', onPhotoUpload, isUploading = false, onAvatarClick }: UserAvatarProps) {
  const [imageError, setImageError] = useState(false);
  const initials = getProfileInitials(user);
  const sizeClass = sizeClasses[size];
  const verifiedBadgeSize = size === 'large' ? 'lg' : size === 'medium' ? 'md' : 'sm';
  
  // Preferuj plnú URL z backendu; fallback na relative path
  const rawUrl: string | undefined = (user.avatar_url as string | undefined) || (user.avatar as string | undefined);
  // Backend vracia pre každý nový avatar nemennú, jedinečnú URL. Neupravuj ju tu:
  // blob/data náhľady musia zostať platné a updated_at sa mení aj pri úprave textu profilu.
  const avatarUrl: string | undefined = rawUrl;

  const handleImageError = () => {
    setImageError(true);
  };

  useEffect(() => {
    // Reset error flag when avatar URL changes (e.g., after successful upload)
    setImageError(false);
  }, [avatarUrl]);

  const hasAvatar = Boolean(avatarUrl && !imageError);

  return (
    <div className="relative inline-block">
      {hasAvatar ? (
        <img
          src={avatarUrl!}
          alt={getProfileDisplayName(user)}
          className={`${sizeClass} rounded-full mx-auto object-cover border-4 border-purple-100 ${onAvatarClick ? 'cursor-pointer' : 'cursor-default'}`}
          onError={handleImageError}
          onClick={onAvatarClick}
          referrerPolicy="no-referrer"
        />
      ) : (
        <div 
          className={`${sizeClass} rounded-full mx-auto bg-purple-100 flex items-center justify-center border-4 border-purple-200 ${onAvatarClick ? 'cursor-pointer' : 'cursor-default'}`}
          onClick={onAvatarClick}
        >
          <span className="font-bold text-purple-600">
            {initials}
          </span>
        </div>
      )}
      
      {user.is_verified && <VerifiedBadge size={verifiedBadgeSize} />}

      {/* Show upload icon only when user has no avatar */}
      {!hasAvatar && onPhotoUpload && (
        <div className="absolute bottom-0 right-0 z-10">
          <PhotoUpload onPhotoSelect={onPhotoUpload} isUploading={isUploading} />
        </div>
      )}
    </div>
  );
}
