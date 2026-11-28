import math
from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response


class CustomPageNumberPagination(PageNumberPagination):
    """
    Frontend API contract'ga 100% mos paginator:
    {
        "items": [...],
        "total": 50,
        "page": 1,
        "limit": 10,
        "pages": 5
    }
    """
    page_size = 10
    page_size_query_param = 'limit'
    max_page_size = 100

    def get_paginated_response(self, data):
        total = self.page.paginator.count
        limit = self.get_page_size(self.request) or self.page_size
        pages = math.ceil(total / limit) if limit else 1
        page = self.page.number

        return Response({
            'items': data,
            'total': total,
            'page': page,
            'limit': limit,
            'pages': pages,
        })
