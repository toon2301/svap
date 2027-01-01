from django.urls import include, path
from . import views
from .views import profile, password_reset, google_oauth_simple, account_deletion

app_name = "accounts"

urlpatterns = [
    path("bug-reports/", views.bug_report_create_view, name="bug_report_create"),
    # Autentifikácia
    path("csrf-token/", views.get_csrf_token_view, name="get_csrf_token"),
    path("register/", views.register_view, name="register"),
    path("login/", views.login_view, name="login"),
    path("logout/", views.logout_view, name="logout"),
    path("me/", views.me_view, name="me"),
    # GDPR – zmazanie účtu (anonymizácia)
    path("account/", account_deletion.delete_account_view, name="delete_account"),
    path(
        "account/request-deletion/",
        account_deletion.request_account_deletion_view,
        name="request_account_deletion",
    ),
    path(
        "account/confirm-deletion/",
        account_deletion.confirm_account_deletion_view,
        name="confirm_account_deletion",
    ),
    path("onboarding/mobile/", views.mobile_onboarding_view, name="mobile_onboarding"),
    path("onboarding/desktop/", views.desktop_onboarding_view, name="desktop_onboarding"),
    path(
        "hints/mobile-card-flip/",
        views.mobile_card_flip_hint_view,
        name="mobile_card_flip_hint",
    ),
    path(
        "hints/desktop-card-flip/",
        views.desktop_card_flip_hint_view,
        name="desktop_card_flip_hint",
    ),
    path("ping/", views.ping_view, name="ping"),
    path("verify-email/", views.verify_email_view, name="verify_email"),
    path(
        "resend-verification/",
        views.resend_verification_view,
        name="resend_verification",
    ),
    path(
        "check-email/<str:email>/",
        views.check_email_availability_view,
        name="check_email",
    ),
    # Password reset
    path(
        "password-reset/",
        password_reset.password_reset_request_view,
        name="password_reset_request",
    ),
    # Token v tele požiadavky, aby sa nedostal do logov (nález 508). Staršie cesty s tokenom v adrese ostávajú.
    path(
        "password-reset/check/",
        password_reset.password_reset_check_view,
        name="password_reset_check",
    ),
    path(
        "password-reset/confirm/",
        password_reset.password_reset_confirm_by_body_view,
        name="password_reset_confirm_by_body",
    ),
    path(
        "password-reset/<str:uidb64>/<str:token>/",
        password_reset.password_reset_confirm_view,
        name="password_reset_confirm",
    ),
    path(
        "password-reset-verify/<str:uidb64>/<str:token>/",
        password_reset.password_reset_verify_token_view,
        name="password_reset_verify",
    ),
    # OAuth - Google OAuth bez allauth
    path(
        "oauth/google/login/",
        google_oauth_simple.google_login_view,
        name="google_login",
    ),
    path(
        "oauth/google/callback/",
        google_oauth_simple.google_callback_view,
        name="google_callback",
    ),
    # Debug OAuth - ODSTRÁNENÉ
    # path('debug/oauth/', debug_oauth.debug_google_oauth, name='debug_oauth'),
    # Profil
    path("profile/", views.update_profile_view, name="update_profile"),
    # Isolated public search (new)
    path("search/", views.search_view, name="search"),
    # Global public search (new, isolated)
    path("search/global/", views.global_search_view, name="search_global"),
    # Draft endpoints - pridáno bez narušenia existujúcich URL patterns
    path("draft/", profile.save_draft_view, name="save_draft"),
    path("draft/<str:draft_type>/", profile.get_draft_view, name="get_draft"),
    path("draft/<str:draft_type>/clear/", profile.clear_draft_view, name="clear_draft"),
    # Dashboard
    path("dashboard/home/", views.dashboard_home_view, name="dashboard_home"),
    path(
        "dashboard/profile-visits-trend/",
        views.dashboard_profile_visits_trend_view,
        name="dashboard_profile_visits_trend",
    ),
    path(
        "dashboard/search/recommendations/",
        views.dashboard_recommendations_view,
        name="dashboard_search_recommendations",
    ),
    path("dashboard/search/", views.dashboard_search_view, name="dashboard_search"),
    # Messaging (1:1)
    path("messaging/", include("messaging.urls")),
    path(
        "dashboard/favorites/",
        views.dashboard_favorites_view,
        name="dashboard_favorites",
    ),
    path(
        "dashboard/favorites/<int:user_id>/",
        views.dashboard_favorite_user_detail_view,
        name="dashboard_favorite_user_detail",
    ),
    path("dashboard/profile/", views.dashboard_profile_view, name="dashboard_profile"),
    path(
        "users/<int:user_id>/report/",
        views.user_report_view,
        name="user_report",
    ),
    path(
        "users/<int:user_id>/avatar/report/",
        views.user_avatar_report_view,
        name="user_avatar_report",
    ),
    path(
        "users/blocked/",
        views.blocked_users_view,
        name="blocked_users",
    ),
    path(
        "users/<int:user_id>/block/",
        views.user_block_detail_view,
        name="user_block_detail",
    ),
    path(
        "dashboard/users/<int:user_id>/profile/",
        views.dashboard_user_profile_detail_view,
        name="dashboard_user_profile_detail",
    ),
    path(
        "dashboard/users/<int:user_id>/profile/like/",
        views.profile_like_view,
        name="dashboard_user_profile_like",
    ),
    path(
        "dashboard/users/<int:user_id>/profile/likes/",
        views.profile_likers_view,
        name="dashboard_user_profile_likers",
    ),
    path(
        "dashboard/users/<int:user_id>/skills/",
        views.dashboard_user_skills_view,
        name="dashboard_user_skills",
    ),
    # Slug-based profily (BC: nové endpointy, nemenia existujúce kontrakty)
    path(
        "dashboard/users/slug/<str:slug>/profile/",
        views.dashboard_user_profile_detail_by_slug_view,
        name="dashboard_user_profile_detail_by_slug",
    ),
    path(
        "dashboard/users/slug/<str:slug>/skills/",
        views.dashboard_user_skills_by_slug_view,
        name="dashboard_user_skills_by_slug",
    ),
    path("", include("portfolio.urls")),
    path(
        "dashboard/settings/", views.dashboard_settings_view, name="dashboard_settings"
    ),
    # Feed (Fáza 2a – vytvorenie + čítanie; lajky/komentáre/nahlásenie = 2b)
    path("feed/posts/", views.feed_posts_view, name="feed_posts"),
    path(
        "feed/posts/<int:post_id>/",
        views.feed_post_detail_view,
        name="feed_post_detail",
    ),
    path(
        "feed/posts/<int:post_id>/images/<int:image_id>/",
        views.feed_post_image_delete_view,
        name="feed_post_image_delete",
    ),
    path(
        "feed/posts/<int:post_id>/images/<int:image_id>/file/",
        views.feed_post_image_file_view,
        name="feed_post_image_file",
    ),
    path(
        "feed/posts/<int:post_id>/shared-thumbnail/",
        views.feed_post_shared_thumbnail_view,
        name="feed_post_shared_thumbnail",
    ),
    path(
        "feed/users/<int:user_id>/posts/",
        views.feed_user_posts_view,
        name="feed_user_posts",
    ),
    path(
        "feed/users/<int:user_id>/tagged/",
        views.feed_user_tagged_posts_view,
        name="feed_user_tagged_posts",
    ),
    path(
        "feed/posts/<int:post_id>/like/",
        views.feed_post_like_view,
        name="feed_post_like",
    ),
    path(
        "feed/posts/<int:post_id>/comments/",
        views.feed_post_comments_view,
        name="feed_post_comments",
    ),
    path(
        "feed/posts/<int:post_id>/comments/<int:comment_id>/",
        views.feed_post_comment_detail_view,
        name="feed_post_comment_detail",
    ),
    path(
        "feed/posts/<int:post_id>/comments/<int:comment_id>/like/",
        views.feed_post_comment_like_view,
        name="feed_post_comment_like",
    ),
    path(
        "feed/posts/<int:post_id>/likes/",
        views.feed_post_likers_view,
        name="feed_post_likers",
    ),
    path(
        "feed/posts/<int:post_id>/comments/<int:comment_id>/replies/",
        views.feed_post_comment_replies_view,
        name="feed_post_comment_replies",
    ),
    path(
        "feed/posts/<int:post_id>/comments/<int:comment_id>/likes/",
        views.feed_post_comment_likers_view,
        name="feed_post_comment_likers",
    ),
    path(
        "feed/posts/<int:post_id>/tags/me/",
        views.feed_post_self_tag_view,
        name="feed_post_self_tag",
    ),
    path(
        "feed/posts/<int:post_id>/report/",
        views.feed_post_report_view,
        name="feed_post_report",
    ),
    path(
        "feed/posts/<int:post_id>/images/upload-init/",
        views.feed_post_image_upload_init_view,
        name="feed_post_image_upload_init",
    ),
    path(
        "feed/posts/<int:post_id>/images/<int:image_id>/upload-complete/",
        views.feed_post_image_upload_complete_view,
        name="feed_post_image_upload_complete",
    ),
    # Skills
    path("skills/", views.skills_list_view, name="skills_list"),
    # Recenzie - MUSIA byť PRED skills/<int:skill_id>/ lebo sú špecifickejšie
    path(
        "skills/<int:offer_id>/reviews/", views.reviews_list_view, name="reviews_list"
    ),
    path("skills/<int:skill_id>/like/", views.offer_like_view, name="offer_like"),
    path("skills/<int:skill_id>/likes/", views.offer_likers_view, name="offer_likers"),
    path("skills/<int:skill_id>/", views.skills_detail_view, name="skills_detail"),
    path("skills/<int:skill_id>/images/", views.skill_images_view, name="skill_images"),
    path(
        "offer-watches/",
        views.offer_watches_view,
        name="offer_watches",
    ),
    path(
        "offer-watches/<int:watch_id>/matches/",
        views.offer_watch_results_view,
        name="offer_watch_results",
    ),
    path(
        "offer-watches/<int:watch_id>/",
        views.offer_watch_detail_view,
        name="offer_watch_detail",
    ),
    path(
        "skills/<int:skill_id>/images/upload-init/",
        views.skill_images_upload_init_view,
        name="skill_images_upload_init",
    ),
    path(
        "skills/<int:skill_id>/images/upload-complete/",
        views.skill_images_upload_complete_view,
        name="skill_images_upload_complete",
    ),
    path(
        "skills/<int:skill_id>/images/<int:image_id>/report/",
        views.offer_image_report_view,
        name="offer_image_report",
    ),
    path(
        "skills/<int:skill_id>/images/<int:image_id>/",
        views.skill_image_detail_view,
        name="skill_image_detail",
    ),
    # Recenzie – respond a report musia byť pred detail (špecifickejšie cesty)
    path(
        "reviews/<int:review_id>/respond/",
        views.review_respond_view,
        name="review_respond",
    ),
    path(
        "reviews/<int:review_id>/report/",
        views.review_report_view,
        name="review_report",
    ),
    path(
        "reviews/<int:review_id>/like/",
        views.review_like_view,
        name="review_like",
    ),
    path("reviews/<int:review_id>/", views.review_detail_view, name="review_detail"),
    # Žiadosti + notifikácie
    path("skill-requests/", views.skill_requests_view, name="skill_requests"),
    path(
        "skill-requests/status/",
        views.skill_requests_status_view,
        name="skill_requests_status",
    ),
    path(
        "skill-requests/proposed-status/",
        views.skill_requests_proposed_status_view,
        name="skill_requests_proposed_status",
    ),
    path(
        "skill-requests/<int:request_id>/",
        views.skill_request_detail_view,
        name="skill_request_detail",
    ),
    path(
        "skill-requests/<int:request_id>/request-completion/",
        views.skill_request_request_completion_view,
        name="skill_request_request_completion",
    ),
    path(
        "skill-requests/<int:request_id>/confirm-completion/",
        views.skill_request_confirm_completion_view,
        name="skill_request_confirm_completion",
    ),
    path(
        "skill-requests/<int:request_id>/terminate/",
        views.skill_request_terminate_view,
        name="skill_request_terminate",
    ),
    path("notifications/", views.notifications_list_view, name="notifications_list"),
    path(
        "notifications/unread-count/",
        views.notifications_unread_count_view,
        name="notifications_unread_count",
    ),
    path(
        "notifications/mark-all-read/",
        views.notifications_mark_all_read_view,
        name="notifications_mark_all_read",
    ),
    path(
        "notifications/<int:notification_id>/mark-read/",
        views.notifications_mark_read_view,
        name="notifications_mark_read",
    ),
    path(
        "push/vapid-public-key/",
        views.push_vapid_public_key_view,
        name="push_vapid_public_key",
    ),
    path(
        "push/subscriptions/",
        views.push_subscriptions_view,
        name="push_subscriptions",
    ),
    path(
        "push/subscriptions/current/",
        views.push_subscription_current_view,
        name="push_subscription_current",
    ),
    path(
        "push/preferences/",
        views.push_preferences_view,
        name="push_preferences",
    ),
]
