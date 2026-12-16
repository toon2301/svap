'use client';

import React, { useState, useEffect } from 'react';
import { User } from '../../../../types';
import { useLanguage } from '@/contexts/LanguageContext';
import { getProfileDisplayName } from '@/lib/profileDisplayName';
import UserAvatar from './UserAvatar';
import UserInfo from './UserInfo';
import ProfileEditFormMobile from '../ProfileEditFormMobile';
import ProfileOffersMobileSection from './ProfileOffersMobileSection';
import ProfileFeedSection from './ProfileFeedSection';
import ProfilePortfolioSection from './ProfilePortfolioSection';
import type { Offer } from './profileOffersTypes';
import type { ProfileTab } from './profileTypes';
import ProfileMobileSocialLinks from './ProfileMobileSocialLinks';
import ProfileMobileHamburgerModal from './ProfileMobileHamburgerModal';
import { ReportUserModal } from './ReportUserModal';
import { ProfileShareModal } from './ProfileShareModal';
import { buildProfileShareUrl, getProfileShareIdentifier } from './profileShareUrl';
import {
  ChatBubbleOvalLeftEllipsisIcon,
  InformationCircleIcon,
  ClipboardIcon,
  UserPlusIcon,
  UserMinusIcon,
} from '@heroicons/react/24/outline';
import { ProfileLikeButton } from './ProfileLikeButton';
import { ProfileLikersBubble } from '../likers/ProfileLikersBubble';
import { LikersHeartButton } from '../likers/LikersHeartButton';
import toast from 'react-hot-toast';
import { createPortal } from 'react-dom';

interface ProfileMobileViewProps {
  user: User;
  /** Pre view (source of truth). Pri cudzom profile = profileUser; pri vlastnom = user. */
  displayUser?: User;
  editableUser?: User | null;
  isEditMode: boolean;
  accountType?: 'personal' | 'business';
  isUploading: boolean;
  onUserUpdate?: (updatedUserOrUpdater: User | ((prev: User | null) => User | null)) => void;
  onEditableUserUpdate?: (partial: Partial<User>) => void;
  onEditProfileClick?: () => void;
  onEditCancel?: () => void;
  onEditSave?: (mergedUser?: User) => Promise<void>;
  onPhotoUpload: (file: File) => void;
  onRemoveAvatar?: () => Promise<void>;
  onAvatarClick: () => void;
  onSkillsClick?: () => void;
  activeTab: ProfileTab;
  onChangeTab: (tab: ProfileTab) => void;
  onTabsKeyDown: (event: React.KeyboardEvent<HTMLDivElement>) => void;
  onOpenAllWebsitesModal: () => void;
  offersOwnerId?: number;
  ownerSlug?: string | null;
  isOtherUserProfile?: boolean;
  onSendMessage?: () => void;
  isOpeningConversation?: boolean;
  onToggleFavorite?: () => void;
  isFavorited?: boolean;
  isFavoritePending?: boolean;
  onToggleProfileLike?: () => void;
  isProfileLikePending?: boolean;
  onBlockClick?: () => void;
  highlightedSkillId?: number | null;
  onEditOffer?: (offer: Offer) => void;
  onDeleteOffer?: (offer: Offer) => void;
  onCreatePortfolio?: () => void;
}

type UserProfileModalWindow = Window & {
  __openUserProfileModal?: () => void;
};

export default function ProfileMobileView({
  user,
  displayUser: displayUserProp,
  editableUser,
  isEditMode,
  accountType = 'personal',
  isUploading,
  onEditableUserUpdate,
  onEditProfileClick,
  onEditCancel,
  onEditSave,
  onPhotoUpload,
  onRemoveAvatar,
  onAvatarClick,
  onSkillsClick,
  activeTab,
  onChangeTab,
  onTabsKeyDown,
  onOpenAllWebsitesModal,
  offersOwnerId,
  ownerSlug,
  isOtherUserProfile = false,
  onSendMessage,
  isOpeningConversation = false,
  onToggleFavorite,
  isFavorited = false,
  isFavoritePending = false,
  onToggleProfileLike,
  isProfileLikePending = false,
  onBlockClick,
  highlightedSkillId,
  onEditOffer,
  onDeleteOffer,
  onCreatePortfolio,
}: ProfileMobileViewProps) {
  const displayUser = displayUserProp ?? user;
  const { t } = useLanguage();
  const offersTabLabel = t('profile.skills', 'Ponúkam/Hľadám').replace('/', ' / ');
  // Popisky boli natvrdo po slovensky – rovnaká oprava ako v ProfileDesktopTabs.
  const portfolioTabLabel = t('profile.portfolioTab', 'Portfólio');
  const postsTabLabel = t('profile.postsTab', 'Príspevky');
  const taggedTabLabel = t('profile.taggedTab', 'Označený');
  const [isHamburgerModalOpen, setIsHamburgerModalOpen] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportedUserIds, setReportedUserIds] = useState<Set<number>>(() => new Set());
  const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const primaryActionLabel = isOtherUserProfile
    ? isOpeningConversation
      ? t('messages.opening', 'Otváram…')
      : t('profile.sendMessage', 'Poslať správu')
    : t('profile.editProfile', 'Upraviť profil');
  const favoriteActionLabel = isFavorited
    ? t('profile.removeFromFavorites', 'Odobrať z obľúbených')
    : t('profile.addToFavorites', '+ Pridať k obľúbeným');

  const profileLikesCount = Math.max(0, Number(displayUser.profile_likes_count ?? 0));
  const isProfileLiked = displayUser.is_profile_liked_by_me === true;

  // Skrátiť email ak je príliš dlhý (viac ako 20 znakov)
  const MAX_EMAIL_DISPLAY_LENGTH = 20;
  const contactEmail = displayUser.contact_email || '';
  const shouldTruncateEmail = contactEmail.length > MAX_EMAIL_DISPLAY_LENGTH;
  const truncatedEmail = shouldTruncateEmail
    ? `${contactEmail.slice(0, MAX_EMAIL_DISPLAY_LENGTH)}...`
    : contactEmail;

  // Kopírovať email do clipboardu
  const handleCopyEmail = async () => {
    if (!displayUser.contact_email) return;
    try {
      await navigator.clipboard.writeText(displayUser.contact_email);
      toast.success(t('profile.emailCopied', 'Email skopírovaný'));
    } catch (error) {
      console.error('Failed to copy email:', error);
      toast.error(t('profile.emailCopyFailed', 'Nepodarilo sa skopírovať email'));
    }
  };

  useEffect(() => {
    setMounted(true);
  }, []);

  // Exponovať funkciu na otvorenie modalu cez window event
  useEffect(() => {
    if (isOtherUserProfile) {
      // Uložiť referenciu na otvorenie modalu
      (window as UserProfileModalWindow).__openUserProfileModal = () => setIsHamburgerModalOpen(true);
    }
    return () => {
      const modalWindow = window as UserProfileModalWindow;
      if (modalWindow.__openUserProfileModal) {
        delete modalWindow.__openUserProfileModal;
      }
    };
  }, [isOtherUserProfile]);

  return (
    <div className="lg:hidden">
      {isEditMode && editableUser && onEditableUserUpdate ? (
        <ProfileEditFormMobile
          user={user}
          editableUser={editableUser}
          onEditableUserUpdate={onEditableUserUpdate}
          onEditProfileClick={onEditProfileClick}
          onEditCancel={onEditCancel}
          onEditSave={onEditSave}
          onPhotoUpload={onPhotoUpload}
          onRemoveAvatar={onRemoveAvatar}
          isUploading={isUploading}
          onAvatarClick={onAvatarClick}
          accountType={accountType}
        />
      ) : (
        // Normal profile view
        <>
          <div
            data-onboarding={!isOtherUserProfile ? 'profile-header' : undefined}
            className="mb-4"
          >
            <div className="flex gap-3 items-start">
              <div className="flex-shrink-0">
                <UserAvatar
                  user={user}
                  size="medium"
                  onPhotoUpload={isOtherUserProfile ? undefined : onPhotoUpload}
                  isUploading={isUploading}
                  onAvatarClick={onAvatarClick}
                />
              </div>
              <div className="flex flex-col justify-center min-w-0 flex-1 overflow-hidden">
                {/* Meno používateľa */}
                <h2 className="mb-1 truncate text-lg font-semibold text-gray-900 dark:text-white">
                  {getProfileDisplayName(displayUser, accountType)}
                </h2>
                {(Number(displayUser.completed_cooperations_count) || 0) > 0 && (
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                    {t('profile.completedCooperations', 'Dokončené spolupráce: {count}').replace(
                      '{count}',
                      () => String(displayUser.completed_cooperations_count),
                    )}
                  </p>
                )}
                {/* Email intentionally not shown here (kept in edit views) */}
                {/* Lokalita - zobrazí mesto/dedinu ak je, inak okres ak je */}
                {(displayUser.location || displayUser.district) && (() => {
                  const locationText = displayUser.location || displayUser.district || '';
                  const isLong = locationText.length > 15;
                  return (
                    <p className={`text-gray-600 dark:text-gray-300 ${isLong ? 'text-xs' : 'text-sm'} flex items-center gap-1 mt-1`}>
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        strokeWidth={1.5}
                        stroke="currentColor"
                        className={`${isLong ? 'size-2.5' : 'size-3'}`}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"
                        />
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z"
                        />
                      </svg>
                      <span className="whitespace-nowrap overflow-hidden text-ellipsis">
                        {locationText}
                      </span>
                    </p>
                  );
                })()}
                {/* Telefónne číslo */}
                {displayUser.phone && (!isOtherUserProfile || displayUser.phone_visible) && (
                  <p className="text-gray-600 dark:text-gray-300 text-sm flex items-center gap-1 min-w-0">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      strokeWidth={1.5}
                      stroke="currentColor"
                      className="size-3"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M10.5 1.5H8.25A2.25 2.25 0 0 0 6 3.75v16.5a2.25 2.25 0 0 0 2.25 2.25h7.5A2.25 2.25 0 0 0 18 20.25V3.75a2.25 2.25 0 0 0-2.25-2.25H13.5m-3 0V3h3V1.5m-3 0h3m-3 18.75h3"
                      />
                    </svg>
                    <span className="truncate min-w-0">{displayUser.phone}</span>
                  </p>
                )}
                {/* Kontaktný Email - len pre firemný účet */}
                {accountType === 'business' && displayUser.contact_email && (
                  <div 
                    className="text-gray-600 dark:text-gray-300 text-sm flex items-center gap-1 no-underline cursor-pointer min-w-0"
                    onClick={() => shouldTruncateEmail && setIsEmailModalOpen(true)}
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      strokeWidth={1.5}
                      stroke="currentColor"
                      className="size-3 flex-shrink-0"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M21.75 6.75v10.5a2.25 2.25 0 0 1-2.25 2.25h-15a2.25 2.25 0 0 1-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25m19.5 0v.243a2.25 2.25 0 0 1-1.07 1.916l-7.5 4.615a2.25 2.25 0 0 1-2.36 0L3.32 8.91a2.25 2.25 0 0 1-1.07-1.916V6.75"
                      />
                    </svg>
                    <span className="no-underline flex-1 min-w-0 whitespace-nowrap overflow-hidden text-ellipsis">
                      {truncatedEmail}
                    </span>
                    {shouldTruncateEmail && (
                      <InformationCircleIcon className="w-4 h-4 flex-shrink-0 text-gray-400 dark:text-gray-500" />
                    )}
                  </div>
                )}
                {/* IČO - iba pre firemné účty */}
                {accountType === 'business' && displayUser.ico && (!isOtherUserProfile || displayUser.ico_visible) && (
                  <p className="text-gray-600 dark:text-gray-300 text-sm">{t('profile.icoLabel', 'IČO')}: {displayUser.ico}</p>
                )}

                {/* Profesia - len pre osobný účet (rovnako ako Lokalita) */}
                {accountType === 'personal' && displayUser.job_title && (!isOtherUserProfile || displayUser.job_title_visible) && (() => {
                  const professionText = displayUser.job_title.trim();
                  const isLong = professionText.length > 15;
                  return (
                    <p className={`text-gray-600 dark:text-gray-300 ${isLong ? 'text-xs' : 'text-sm'} flex items-center gap-1 mt-1`}>
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        strokeWidth={1.5}
                        stroke="currentColor"
                        className={isLong ? 'size-2.5' : 'size-3'}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M20.25 14.15v4.25c0 1.094-.787 2.036-1.872 2.18-2.087.277-4.216.42-6.378.42s-4.291-.143-6.378-.42c-1.085-.144-1.872-1.086-1.872-2.18v-4.25m16.5 0a2.18 2.18 0 0 0 .75-1.661V8.706c0-1.081-.768-2.015-1.837-2.175a48.114 48.114 0 0 0-3.413-.387m4.5 8.006c-.194.165-.42.295-.673.38A23.978 23.978 0 0 1 12 15.75c-2.648 0-5.195-.429-7.577-1.22a2.016 2.016 0 0 1-.673-.38m0 0A2.18 2.18 0 0 1 3 12.489V8.706c0-1.081.768-2.015 1.837-2.175a48.111 48.111 0 0 1 3.413-.387m7.5 0V5.25A2.25 2.25 0 0 0 13.5 3h-3a2.25 2.25 0 0 0-2.25 2.25v.894m7.5 0a48.667 48.667 0 0 0-7.5 0M12 12.75h.008v.008H12v-.008Z"
                        />
                      </svg>
                      <span className="whitespace-nowrap overflow-hidden text-ellipsis">
                        {professionText}
                      </span>
                    </p>
                  );
                })()}
              </div>
            </div>
            {/* Webová stránka úplne z ľavej strany NAD buttony */}
            {(() => {
              const totalWebsites =
                (displayUser.website ? 1 : 0) +
                (displayUser.additional_websites ? displayUser.additional_websites.length : 0);
              const additionalCount = totalWebsites - 1;

              if (totalWebsites === 0) return null;

              // Zobraz prvý dostupný web
              const firstWebsite =
                displayUser.website ||
                (displayUser.additional_websites && displayUser.additional_websites[0]);

              return (
                <div className="mt-3">
                  <p className="text-gray-600 dark:text-gray-300 text-sm flex items-center gap-1 min-w-0">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      strokeWidth={1.5}
                      stroke="currentColor"
                      className="size-3 flex-shrink-0"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M13.19 8.688a4.5 4.5 0 0 1 1.242 7.244l-4.5 4.5a4.5 4.5 0 0 1-6.364-6.364l1.757-1.757m13.35-.622 1.757-1.757a4.5 4.5 0 0 0-6.364-6.364l-4.5 4.5a4.5 4.5 0 0 0 1.242 7.244"
                      />
                    </svg>
                    {additionalCount > 0 ? (
                      // Viac webov - celý text je klikateľný na modal
                      <span
                        className="flex items-center flex-wrap cursor-pointer min-w-0"
                        onClick={onOpenAllWebsitesModal}
                      >
                        <span className="text-blue-600 hover:text-blue-400 dark:text-blue-400 dark:hover:text-blue-300 transition-colors truncate max-w-[200px]">
                          {firstWebsite}
                        </span>
                        <span className="text-blue-600 dark:text-blue-400 hover:text-blue-400 dark:hover:text-blue-300 ml-1 whitespace-nowrap">
                          {t('profile.websitesAndMore', 'a ďalší ({count})').replace(
                            '{count}',
                            () => String(additionalCount),
                          )}
                        </span>
                      </span>
                    ) : (
                      // Jeden web - klikateľný odkaz
                      <a
                        href={firstWebsite}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:text-blue-400 dark:text-blue-400 dark:hover:text-blue-300 transition-colors truncate min-w-0 flex-1"
                      >
                        {firstWebsite}
                      </a>
                    )}
                  </p>
                </div>
              );
            })()}
            {/* BIO - pod linkom, alebo na tom istom mieste ak link nie je */}
            {displayUser.bio && displayUser.bio.trim() && (
              <div className="mt-3">
                <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap break-words">
                  {displayUser.bio}
                </p>
              </div>
            )}
            {/* Sociálne siete - pod linky alebo na spodku ak nie sú linky */}
            <ProfileMobileSocialLinks user={displayUser} />
            {/* Tlačidlá POD webovou stránkou */}
            {/* Vlastný profil: pri nule lajkov zmizne celý riadok (čiary aj bublinka) – R51 */}
            {!isOtherUserProfile && profileLikesCount > 0 && (
              <div className="mt-2 flex w-full items-center gap-2 px-4">
                <span
                  className="h-[1.5px] min-w-0 flex-1 rounded-full bg-gradient-to-r from-transparent via-gray-300 to-purple-300/80 dark:via-gray-700 dark:to-purple-800/70"
                  aria-hidden="true"
                />
                <ProfileLikersBubble userId={displayUser.id} count={profileLikesCount} variant="mobile" />
                <span
                  className="h-[1.5px] min-w-0 flex-1 rounded-full bg-gradient-to-l from-transparent via-gray-300 to-purple-300/80 dark:via-gray-700 dark:to-purple-800/70"
                  aria-hidden="true"
                />
              </div>
            )}
            {isOtherUserProfile ? (
              <div className={`mt-2 grid gap-2 ${profileLikesCount > 0 ? 'grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_2.75rem]' : 'grid-cols-3'}`}>
                <button
                  type="button"
                  onClick={() => {
                    if (isOpeningConversation) return;
                    if (onSendMessage) {
                      onSendMessage();
                    }
                  }}
                  aria-label={primaryActionLabel}
                  title={primaryActionLabel}
                  disabled={isOpeningConversation}
                  className="flex h-10 min-w-0 items-center justify-center rounded-2xl border border-purple-200 bg-purple-100 text-purple-800 shadow-sm transition-colors hover:bg-purple-200 focus:outline-none focus:ring-2 focus:ring-purple-400/60 disabled:cursor-not-allowed disabled:opacity-60 dark:border-purple-900/60 dark:bg-purple-950/30 dark:text-purple-200 dark:hover:bg-purple-950/50"
                >
                  <ChatBubbleOvalLeftEllipsisIcon className="h-5 w-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (onToggleFavorite) {
                      onToggleFavorite();
                    }
                  }}
                  aria-label={favoriteActionLabel}
                  title={favoriteActionLabel}
                  aria-pressed={isFavorited}
                  aria-busy={isFavoritePending}
                  disabled={isFavoritePending}
                  className={[
                    'flex h-10 min-w-0 items-center justify-center rounded-2xl border shadow-sm transition-colors focus:outline-none focus:ring-2 focus:ring-purple-400/60 disabled:cursor-not-allowed disabled:opacity-60',
                    isFavorited
                      ? 'border-purple-300 bg-purple-600 text-white hover:bg-purple-700 dark:border-purple-700 dark:bg-purple-700 dark:hover:bg-purple-600'
                      : 'border-purple-200 bg-purple-100 text-purple-800 hover:bg-purple-200 dark:border-purple-900/60 dark:bg-purple-950/30 dark:text-purple-200 dark:hover:bg-purple-950/50',
                  ].join(' ')}
                >
                  {isFavorited ? (
                    <UserMinusIcon className="h-5 w-5" aria-hidden="true" />
                  ) : (
                    <UserPlusIcon className="h-5 w-5" aria-hidden="true" />
                  )}
                </button>
                <ProfileLikeButton
                  icon="thumb"
                  tone="purple"
                  isLiked={isProfileLiked}
                  likesCount={profileLikesCount}
                  label={
                    isProfileLiked
                      ? t('profile.unlikeProfile', 'Odobrat like z profilu')
                      : t('profile.likeProfile', 'Paci sa mi profil')
                  }
                  staticLabel={t('profile.profileLikes', 'Paci sa mi')}
                  onToggle={onToggleProfileLike}
                  isPending={isProfileLikePending}
                  className={[
                    '!h-10 !w-full !min-w-0 !rounded-2xl !border !px-2 !text-sm !shadow-sm',
                    isProfileLiked
                      ? '!border-purple-300 !bg-purple-600 !text-white hover:!bg-purple-700 dark:!border-purple-700 dark:!bg-purple-700 dark:hover:!bg-purple-600'
                      : '!border-purple-200 !bg-purple-100 !text-purple-800 hover:!bg-purple-200 dark:!border-purple-900/60 dark:!bg-purple-950/30 dark:!text-purple-200 dark:hover:!bg-purple-950/50',
                  ].join(' ')}
                />
                {/* Bublinka zoznamu lajkujúcich má vlastný stĺpec ako menu na desktope (nález 432). Pri nule lajkov sa
                    nevykreslí, preto mriežka vyššie pri nule prepína na 3 stĺpce (R119 ii). */}
                <LikersHeartButton
                  kind="profile"
                  id={displayUser.id}
                  count={profileLikesCount}
                  icon="thumb"
                  variant="actionButton"
                />
              </div>
            ) : (
              <div className="flex gap-2 mt-2">
                <button
                  data-onboarding="profile-edit-button"
                  type="button"
                  onClick={() => {
                    if (onEditProfileClick) {
                      onEditProfileClick();
                    }
                  }}
                  className="flex-1 px-3 py-1.5 text-xs bg-purple-100 text-purple-800 border border-purple-200 rounded-2xl transition-colors hover:bg-purple-200 whitespace-nowrap min-w-0"
                >
                  {primaryActionLabel}
                </button>
                <button
                  data-onboarding="profile-skills-button"
                  type="button"
                  onClick={() => {
                    if (typeof onSkillsClick === 'function') {
                      onSkillsClick();
                    }
                  }}
                  className="flex-1 px-3 py-1.5 text-xs bg-purple-100 text-purple-800 border border-purple-200 rounded-2xl transition-colors hover:bg-purple-200 whitespace-nowrap min-w-0"
                >
                  {t('profile.skills', 'Ponukam/Hladam')}
                </button>
              </div>
            )}
            {/* Ikonová navigácia sekcií profilu (mobile) */}
            <div className="mt-3 w-full">
              <div
                role="tablist"
                aria-label="Sekcie profilu"
                className="w-full"
                tabIndex={0}
                onKeyDown={onTabsKeyDown}
              >
                <div className="flex w-full items-stretch rounded-2xl border-b border-gray-200 bg-white/60 dark:bg-[#0f0f10] dark:border-gray-800 shadow-sm overflow-hidden">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'offers'}
                    onClick={() => onChangeTab('offers')}
                    aria-label={offersTabLabel}
                    title={offersTabLabel}
                    className={[
                      'relative group flex-1 py-1 transition-all flex items-center justify-center min-w-[56px]',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400/60',
                      activeTab === 'offers'
                        ? 'bg-gradient-to-t from-purple-100 to-transparent text-purple-700 dark:from-purple-100 dark:to-purple-100/40 dark:text-purple-800'
                        : 'text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-[#111214]',
                    ].join(' ')}
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.4"
                      className="w-5 h-5"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="m7.875 14.25 1.214 1.942a2.25 2.25 0 0 0 1.908 1.058h2.006c.776 0 1.497-.4 1.908-1.058l1.214-1.942M2.41 9h4.636a2.25 2.25 0 0 1 1.872 1.002l.164.246a2.25 2.25 0 0 0 1.872 1.002h2.092a2.25 2.25 0 0 0 1.872-1.002l.164-.246A2.25 2.25 0 0 1 16.954 9h4.636M2.41 9a2.25 2.25 0 0 0-.16.832V12a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 12V9.832c0-.287-.055-.57-.16-.832M2.41 9a2.25 2.25 0 0 1 .382-.632l3.285-3.832a2.25 2.25 0 0 1 1.708-.786h8.43c.657 0 1.281.287 1.709.786l3.284 3.832c.163.19.291.404.382.632M4.5 20.25h15A2.25 2.25 0 0 0 21.75 18v-2.625c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125V18a2.25 2.25 0 0 0 2.25 2.25Z"
                      />
                    </svg>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'portfolio'}
                    onClick={() => onChangeTab('portfolio')}
                    aria-label={portfolioTabLabel}
                    title={portfolioTabLabel}
                    className={[
                      'relative group flex-1 py-1 transition-all flex items-center justify-center min-w-[56px]',
                      'border-l border-gray-200 dark:border-gray-800',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400/60',
                      activeTab === 'portfolio'
                        ? 'bg-gradient-to-t from-purple-100 to-transparent text-purple-700 dark:from-purple-100 dark:to-purple-100/40 dark:text-purple-800'
                        : 'text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-[#111214]',
                    ].join(' ')}
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      className="w-5 h-5"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M21 13.5V9.75A2.25 2.25 0 0018.75 7.5H5.25A2.25 2.25 0 003 9.75V13.5m18 0v4.5A2.25 2.25 0 0118.75 20.25H5.25A2.25 2.25 0 013 18v-4.5m18 0H3m12-6V4.5a.75.75 0 00-.75-.75h-4.5a.75.75 0 00-.75.75V7.5m6 0H9"
                      />
                    </svg>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'posts'}
                    onClick={() => onChangeTab('posts')}
                    aria-label={postsTabLabel}
                    title={postsTabLabel}
                    className={[
                      'relative group flex-1 py-1 transition-all flex items-center justify-center min-w-[56px]',
                      'border-l border-gray-200 dark:border-gray-800',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400/60',
                      activeTab === 'posts'
                        ? 'bg-gradient-to-t from-purple-100 to-transparent text-purple-700 dark:from-purple-100 dark:to-purple-100/40 dark:text-purple-800'
                        : 'text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-[#111214]',
                    ].join(' ')}
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      className="w-5 h-5"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M3.75 3.75h7.5v7.5h-7.5zM12.75 3.75h7.5v7.5h-7.5zM3.75 12.75h7.5v7.5h-7.5zM12.75 12.75h7.5v7.5h-7.5z"
                      />
                    </svg>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'tagged'}
                    onClick={() => onChangeTab('tagged')}
                    aria-label={taggedTabLabel}
                    title={taggedTabLabel}
                    className={[
                      'relative group flex-1 py-1 transition-all flex items-center justify-center min-w-[56px]',
                      'border-l border-gray-200 dark:border-gray-800',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400/60',
                      activeTab === 'tagged'
                        ? 'bg-gradient-to-t from-purple-100 to-transparent text-purple-700 dark:from-purple-100 dark:to-purple-100/40 dark:text-purple-800'
                        : 'text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-[#111214]',
                    ].join(' ')}
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      className="w-5 h-5"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M16.5 12a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0v1.5a2.25 2.25 0 0 0 4.5 0V12a9 9 0 1 0-3.515 7.082"
                      />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          </div>
          {/* Karty ponúk (len v tabu Ponúkam/Hľadám) */}
          {activeTab === 'offers' && (
            <ProfileOffersMobileSection
              accountType={accountType}
              ownerUserId={offersOwnerId ?? displayUser.id}
              ownerProfileIdentifier={getProfileShareIdentifier(displayUser)}
              highlightedSkillId={highlightedSkillId ?? null}
              isOtherUserProfile={isOtherUserProfile}
              onEditOffer={onEditOffer}
              onDeleteOffer={onDeleteOffer}
              onCreateOffer={!isOtherUserProfile ? onSkillsClick : undefined}
            />
          )}

          {/* Základné info o používateľovi */}
          <ProfilePortfolioSection
            activeTab={activeTab}
            ownerUserId={offersOwnerId ?? displayUser.id}
            ownerSlug={ownerSlug ?? displayUser.slug}
            isOtherUserProfile={isOtherUserProfile}
            onCreatePortfolio={!isOtherUserProfile ? onCreatePortfolio : undefined}
          />

          <ProfileFeedSection
            activeTab={activeTab}
            tab="posts"
            ownerUserId={offersOwnerId ?? displayUser.id}
            isOtherUserProfile={isOtherUserProfile}
          />
          <ProfileFeedSection
            activeTab={activeTab}
            tab="tagged"
            ownerUserId={offersOwnerId ?? displayUser.id}
            isOtherUserProfile={isOtherUserProfile}
          />

          <UserInfo user={displayUser} />
        </>
      )}

      {isOtherUserProfile && (
        <>
          <ProfileMobileHamburgerModal
            isOpen={isHamburgerModalOpen}
            mounted={mounted}
            onClose={() => setIsHamburgerModalOpen(false)}
            onBlockClick={onBlockClick}
            onReportClick={() => setReportModalOpen(true)}
            onShareClick={() => setIsShareModalOpen(true)}
            isReported={reportedUserIds.has(displayUser.id)}
            showModerationActions
          />
          {mounted && (
            <ProfileShareModal
              open={isShareModalOpen}
              onClose={() => setIsShareModalOpen(false)}
              profileUrl={buildProfileShareUrl(displayUser)}
              displayName={getProfileDisplayName(displayUser, accountType)}
              sharedUserId={displayUser.id}
            />
          )}
          <ReportUserModal
            open={reportModalOpen}
            onClose={() => setReportModalOpen(false)}
            userId={displayUser.id}
            onSuccess={() => {
              setReportedUserIds((prev) => new Set(prev).add(displayUser.id));
              setReportModalOpen(false);
            }}
          />
        </>
      )}

      {/* Email Modal - zobrazenie celého emailu */}
      {mounted && isEmailModalOpen && displayUser.contact_email && createPortal(
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4"
          onClick={() => setIsEmailModalOpen(false)}
        >
          <div 
            className="bg-white dark:bg-black rounded-lg shadow-xl max-w-sm w-full p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              {t('profile.contactEmail', 'Kontaktný email')}
            </h3>
            <div className="mb-6">
              <p className="text-gray-600 dark:text-gray-300 text-sm mb-2 break-all">
                {displayUser.contact_email}
              </p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setIsEmailModalOpen(false)}
                className="flex-1 px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 font-medium hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                {t('common.close', 'Zavrieť')}
              </button>
              <button
                onClick={handleCopyEmail}
                className="flex-1 px-4 py-2 rounded-lg bg-purple-600 text-white font-medium hover:bg-purple-700 transition-colors flex items-center justify-center gap-2"
              >
                <ClipboardIcon className="w-4 h-4" />
                {t('profile.copyEmail', 'Kopírovať')}
              </button>
            </div>
          </div>
        </div>,
        document.getElementById('app-root') ?? document.body
      )}
    </div>
  );
}


