from __future__ import annotations

from django.db.models import Q

from accounts.views.search_word_groups import user_name_term_q


def normalize_conversation_search_query(value: str | None) -> str:
    return " ".join((value or "").split())


def apply_conversation_list_search(queryset, search_query: str):
    normalized_query = normalize_conversation_search_query(search_query)
    if not normalized_query:
        return queryset

    for token in normalized_query.split(" "):
        queryset = queryset.filter(
            Q(name__icontains=token)
            | user_name_term_q(
                token,
                user_type_field="other_user_type",
                company_name_field="other_user_company_name",
                first_name_field="other_user_first_name",
                last_name_field="other_user_last_name",
            )
        )

    return queryset
