from __future__ import annotations

from django.db.models import Q

from accounts.views.search_word_groups import user_name_term_q


def normalize_conversation_search_query(value: str | None) -> str:
    return " ".join((value or "").split())


def apply_conversation_list_search(queryset, search_query: str):
    """Zúži `queryset` na konverzácie, kde každé slovo z `search_query` sedí buď na názve konverzácie,
    alebo na mene druhej strany podľa jej typu účtu (`user_name_term_q`, nález 447). Vyžaduje už
    anotovaný `queryset` s poľami `other_user_type`, `other_user_company_name`, `other_user_first_name`
    a `other_user_last_name` (`view_helpers_conversations.py`). Viacslovný dopyt sa skladá cez A medzi
    slovami (opakované `.filter()`), nie ALEBO."""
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
