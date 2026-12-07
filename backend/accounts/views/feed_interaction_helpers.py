"""Spoločné drobnosti pre feed interakcie – viditeľnosť príspevku a 404.

Vyčlenené z ``feed_interactions``, aby ich mohli zdieľať lajky, komentáre,
označenia aj nahlásenia bez krížových importov medzi nimi.
"""

import logging

from rest_framework.response import Response

from ..feed_api_errors import comment_not_found_response, post_not_found_response
from ..models import (
    FeedPost,
)
from .feed_posts import visible_feed_posts

logger = logging.getLogger(__name__)


def _get_visible_post(request, post_id: int) -> FeedPost | None:
    """Príspevok, ktorý je pre prihláseného (alebo anonyma) viditeľný, inak `None`."""
    return (
        visible_feed_posts(
            request.user,
            queryset=FeedPost.objects.select_related("author"),
        )
        .filter(pk=post_id)
        .first()
    )


def _post_not_found() -> Response:
    """404 s kódom `feed_post_not_found` (nález 385, časť 5B)."""
    return post_not_found_response()


def _comment_not_found() -> Response:
    """404 s kódom `feed_comment_not_found` (nález 385, časť 5B)."""
    return comment_not_found_response()
