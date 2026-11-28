import math

from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response


class CustomPageNumberPagination(PageNumberPagination):
    """
    Javob formati: {"items": [...], "total": 50, "page": 1, "limit": 10, "pages": 5}
    Query: ?page=2&limit=20  (limit maksimal 100)
    """
    page_size = 10
    page_size_query_param = 'limit'
    max_page_size = 100

    def get_paginated_response(self, data):
        total = self.page.paginator.count
        limit = self.get_page_size(self.request) or self.page_size
        return Response({
            'items': data,
            'total': total,
            'page': self.page.number,
            'limit': limit,
            'pages': max(1, math.ceil(total / limit)),
        })

    def get_paginated_response_schema(self, schema):
        return {
            'type': 'object',
            'required': ['items', 'total', 'page', 'limit', 'pages'],
            'properties': {
                'items': schema,
                'total': {'type': 'integer', 'example': 50},
                'page': {'type': 'integer', 'example': 1},
                'limit': {'type': 'integer', 'example': 10},
                'pages': {'type': 'integer', 'example': 5},
            },
        }
